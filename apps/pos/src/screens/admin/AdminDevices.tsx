import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { DeviceType } from '@denoor/shared';
import { useToast } from '../../app/providers';
import { Modal } from '../../components/Modal';
import { ApiError, api } from '../../lib/api';

interface DeviceRow {
  id: string;
  name: string;
  type: DeviceType;
  active: boolean;
  lastSeenAt: string | null;
  pairingCode: string | null;
  /** Kodun kac cihaz daha baglayabilecegi */
  pairingUsesLeft: number;
  tokenHash: string | null;
}

/** Yonetim baska bir sayi girmezse kod bu kadar cihaz baglar */
const VARSAYILAN_KOD_HAKKI = 10;
const EN_COK_KOD_HAKKI = 50;

const TYPE_LABEL: Record<DeviceType, string> = {
  CAFE_REGISTER: 'Kafe Kasası',
  STORE_REGISTER: 'Mağaza Kasası',
  WAITER_TABLET: 'Garson Tableti',
  KITCHEN_PHONE: 'Mutfak Telefonu',
  ADMIN_PANEL: 'Yönetim Paneli',
};

export function AdminDevices() {
  const client = useQueryClient();
  const toast = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState<{ name: string; type: DeviceType; pairingUses: number }>({
    name: '',
    type: DeviceType.WAITER_TABLET,
    pairingUses: VARSAYILAN_KOD_HAKKI,
  });
  const [code, setCode] = useState<{ kod: string; hak: number } | null>(null);
  // Yeni kod verilirken de hak sorulur; kod bir cihazda yanip kalmasin diye.
  const [yeniKodIcin, setYeniKodIcin] = useState<string | null>(null);
  const [yeniKodHakki, setYeniKodHakki] = useState(VARSAYILAN_KOD_HAKKI);
  const [okcOpen, setOkcOpen] = useState<string | null>(null);
  const [okcIp, setOkcIp] = useState<string>('');
  // Marka, tel uzerindeki bicimi belirler. Cihaz akisi ayni oldugu icin
  // baska hicbir ayar degismez.
  const [okcDriver, setOkcDriver] = useState<'gmp3-tcp' | 'propay-tcp'>('gmp3-tcp');
  const [okcPort, setOkcPort] = useState<string>('');

  const devices = useQuery({
    queryKey: ['devices'],
    queryFn: () => api.get<DeviceRow[]>('/devices'),
  });

  const fail = (error: unknown) =>
    toast.show(error instanceof ApiError ? error.message : 'İşlem yapılamadı', 'error');

  const create = useMutation({
    mutationFn: () =>
      api.post<{ pairingCode: string; pairingUsesLeft: number }>('/devices', form),
    onSuccess: (result) => {
      void client.invalidateQueries({ queryKey: ['devices'] });
      setAddOpen(false);
      setForm({ name: '', type: DeviceType.WAITER_TABLET, pairingUses: VARSAYILAN_KOD_HAKKI });
      setCode({ kod: result.pairingCode, hak: result.pairingUsesLeft });
    },
    onError: fail,
  });

  const regenerate = useMutation({
    mutationFn: (input: { id: string; pairingUses: number }) =>
      api.post<{ pairingCode: string; pairingUsesLeft: number }>(
        `/devices/${input.id}/pairing-code`,
        { pairingUses: input.pairingUses },
      ),
    onSuccess: (result) => {
      void client.invalidateQueries({ queryKey: ['devices'] });
      setYeniKodIcin(null);
      setCode({ kod: result.pairingCode, hak: result.pairingUsesLeft });
    },
    onError: fail,
  });

  const deactivate = useMutation({
    mutationFn: (id: string) => api.post(`/devices/${id}/deactivate`),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['devices'] });
      toast.show('Cihaz devre dışı bırakıldı', 'success');
    },
    onError: fail,
  });

  const saveOkc = useMutation({
    mutationFn: (id: string) =>
      api.post(`/devices/${id}/okc-config`, {
        driver: okcDriver,
        host: okcIp.trim(),
        ...(okcPort.trim() ? { port: Number(okcPort.trim()) } : {}),
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['devices'] });
      toast.show('POS IP ayarı kaydedildi', 'success');
      setOkcOpen(null);
    },
    onError: fail,
  });

  return (
    <div className="content">
      <div className="page-head">
        <h1>Cihazlar</h1>
        <button
          type="button"
          className="btn btn--primary"
          style={{ marginLeft: 'auto' }}
          onClick={() => setAddOpen(true)}
        >
          + Cihaz Ekle
        </button>
      </div>

      <table className="table">
        <thead>
          <tr>
            <th>Cihaz</th>
            <th>Tur</th>
            <th>Durum</th>
            <th>Son görülme</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {(devices.data ?? []).map((device) => (
            <tr key={device.id}>
              <td>{device.name}</td>
              <td>{TYPE_LABEL[device.type]}</td>
              <td>
                {!device.active ? (
                  <span className="badge badge--danger">Pasif</span>
                ) : (
                  <span style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap' }}>
                    {device.tokenHash && <span className="badge badge--new">Bağlı</span>}
                    {device.pairingCode ? (
                      <span className="badge badge--warn">
                        Kod: {device.pairingCode} · {device.pairingUsesLeft} cihaz
                      </span>
                    ) : (
                      !device.tokenHash && <span className="badge">Kod bitti</span>
                    )}
                  </span>
                )}
              </td>
              <td>
                {device.lastSeenAt ? new Date(device.lastSeenAt).toLocaleString('tr-TR') : '—'}
              </td>
              <td style={{ display: 'flex', gap: 6 }}>
                {device.active && (
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={() => {
                      setOkcOpen(device.id);
                      setOkcIp('');
                      setOkcPort('');
                      setOkcDriver('gmp3-tcp');
                    }}
                  >
                    POS IP
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => {
                    setYeniKodIcin(device.id);
                    setYeniKodHakki(VARSAYILAN_KOD_HAKKI);
                  }}
                >
                  Yeni kod
                </button>
                {device.active && (
                  <button
                    type="button"
                    className="btn btn--danger"
                    onClick={() => deactivate.mutate(device.id)}
                  >
                    Kapat
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {addOpen && (
        <Modal
          title="Yeni Cihaz"
          onClose={() => setAddOpen(false)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setAddOpen(false)}>
                Vazgeç
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={form.name.trim().length < 2}
                onClick={() => create.mutate()}
              >
                Olustur
              </button>
            </>
          }
        >
          <div className="field">
            <label htmlFor="dname">Cihaz adı</label>
            <input
              id="dname"
              className="input"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="Garson Tableti 2"
            />
          </div>
          <div className="field">
            <label htmlFor="dtype">Tur</label>
            <select
              id="dtype"
              className="input"
              value={form.type}
              onChange={(event) => setForm({ ...form, type: event.target.value as DeviceType })}
            >
              {Object.values(DeviceType).map((type) => (
                <option key={type} value={type}>
                  {TYPE_LABEL[type]}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="duses">Kod kaç cihaz bağlasın</label>
            <input
              id="duses"
              className="input"
              type="number"
              min={1}
              max={EN_COK_KOD_HAKKI}
              value={form.pairingUses}
              onChange={(event) =>
                setForm({ ...form, pairingUses: Number(event.target.value) })
              }
            />
            <small style={{ opacity: 0.7 }}>
              Kod, bu sayı kadar cihaz bağlayana dek geçerli kalır. Yanlış cihaza girilirse
              ya da tablet değişirse yeni kod almanız gerekmez.
            </small>
          </div>
        </Modal>
      )}

      {yeniKodIcin && (
        <Modal
          title="Yeni Eslestirme Kodu"
          onClose={() => setYeniKodIcin(null)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setYeniKodIcin(null)}>
                Vazgeç
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={regenerate.isPending}
                onClick={() =>
                  regenerate.mutate({ id: yeniKodIcin, pairingUses: yeniKodHakki })
                }
              >
                Kod Ver
              </button>
            </>
          }
        >
          <p style={{ marginTop: 0 }}>
            Yeni kod verilince cihazın eski anahtarı düşer; cihaz yeniden eşleştirilir.
          </p>
          <div className="field">
            <label htmlFor="dnewuses">Kod kaç cihaz bağlasın</label>
            <input
              id="dnewuses"
              className="input"
              type="number"
              min={1}
              max={EN_COK_KOD_HAKKI}
              value={yeniKodHakki}
              onChange={(event) => setYeniKodHakki(Number(event.target.value))}
            />
          </div>
        </Modal>
      )}

      {code && (
        <Modal
          title="Eslestirme Kodu"
          onClose={() => setCode(null)}
          actions={
            <button type="button" className="btn btn--primary" onClick={() => setCode(null)}>
              Tamam
            </button>
          }
        >
          <p style={{ marginTop: 0 }}>
            Bu kodu cihazın ekranına girin. Kod <strong>{code.hak} cihaz</strong> bağlayabilir;
            her bağlanan cihazda hak bir azalır, bitince kod düşer.
          </p>
          <div
            style={{
              fontSize: 34,
              fontWeight: 700,
              letterSpacing: '0.2em',
              textAlign: 'center',
              padding: '18px 0',
            }}
          >
            {code.kod}
          </div>
        </Modal>
      )}

      {okcOpen && (
        <Modal
          title="Fiziksel POS Ayari"
          onClose={() => setOkcOpen(null)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setOkcOpen(null)}>
                Vazgeç
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={saveOkc.isPending}
                onClick={() => saveOkc.mutate(okcOpen)}
              >
                Kaydet
              </button>
            </>
          }
        >
          <div className="field">
            <label>Yazarkasa markası</label>
            <div className="chiprow">
              <button
                type="button"
                className={`chip${okcDriver === 'gmp3-tcp' ? ' chip--active' : ''}`}
                onClick={() => setOkcDriver('gmp3-tcp')}
              >
                GMP-3
              </button>
              <button
                type="button"
                className={`chip${okcDriver === 'propay-tcp' ? ' chip--active' : ''}`}
                onClick={() => setOkcDriver('propay-tcp')}
              >
                Propay P1000
              </button>
            </div>
            <p className="hint">
              Marka yalnızca cihazla konuşma biçimini değiştirir; fiş akışı ikisinde de aynıdır.
            </p>
          </div>

          <div className="field">
            <label htmlFor="okcip">Yazarkasa IP adresi</label>
            <input
              id="okcip"
              className="input"
              value={okcIp}
              onChange={(e) => setOkcIp(e.target.value)}
              placeholder="Orn: 192.168.1.150"
            />
          </div>

          <div className="field">
            <label htmlFor="okcport">Port</label>
            <input
              id="okcport"
              className="input"
              inputMode="numeric"
              value={okcPort}
              onChange={(e) => setOkcPort(e.target.value)}
              placeholder="Boş bırakılırsa 7500"
            />
            <p className="hint">
              Cihaz aynı yerel ağda olmalı. Bağlantı kurulamazsa sistem sahte cihaza düşer ve
              kesilen fiş MALİ OLMAZ.
            </p>
          </div>
        </Modal>
      )}
    </div>
  );
}
