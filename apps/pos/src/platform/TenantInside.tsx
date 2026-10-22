import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { formatTRY } from '@denoor/shared';
import { Modal } from '../components/Modal';
import { PavoTerminals } from './PavoTerminals';
import { platformApi } from './platformApi';

interface Outlet {
  id: string;
  name: string;
  kind: 'CAFE' | 'STORE';
  code: string | null;
  active: boolean;
  deviceCount: number;
  orderCount: number;
}

interface User {
  id: string;
  name: string;
  role: 'SAHIP' | 'KAFE' | 'MAGAZA' | 'MUTFAK';
  phone: string | null;
  active: boolean;
  hourlyRate: number | null;
  outletIds: string[];
}

interface Device {
  id: string;
  name: string;
  type: string;
  active: boolean;
  lastSeenAt: string | null;
  pairingCode: string | null;
  /** Kodun kac cihaz daha baglayabilecegi */
  pairingUsesLeft: number;
  outletId: string;
  paired: boolean;
}

/** Kod, aksi belirtilmedikce bu kadar cihaz baglar */
const VARSAYILAN_KOD_HAKKI = 10;

interface Inside {
  outlets: Outlet[];
  users: User[];
  devices: Device[];
}

const ROLE_LABEL: Record<string, string> = {
  SAHIP: 'İşletme Sahibi',
  KAFE: 'Kafe',
  MAGAZA: 'Mağaza',
  MUTFAK: 'Mutfak',
};

const DEVICE_LABEL: Record<string, string> = {
  CAFE_REGISTER: 'Kafe Kasası',
  STORE_REGISTER: 'Mağaza Kasası',
  WAITER_TABLET: 'Garson Tableti',
  KITCHEN_PHONE: 'Mutfak Telefonu',
  ADMIN_PANEL: 'Yönetim Paneli',
};

const DEVICE_TYPES = Object.keys(DEVICE_LABEL);

function since(value: string | null): string {
  if (!value) return 'hiç bağlanmadı';
  const dakika = Math.floor((Date.now() - new Date(value).getTime()) / 60000);
  if (dakika < 2) return 'az önce';
  if (dakika < 60) return `${dakika} dk önce`;
  const saat = Math.floor(dakika / 60);
  if (saat < 24) return `${saat} saat önce`;
  return `${Math.floor(saat / 24)} gün önce`;
}

/**
 * Kafenin ICI.
 *
 * "Kafe sahibi hesabinda ne var, personeli kim, hangi cihaz nerede, magazasi
 * var mi" sorularinin tek ekranda cevabi. DENOOR ekibi buradan birim acar,
 * cihaz ekler, PIN sifirlar — musteriyi telefonda gezdirmeden.
 */
export function TenantInside({ tenantId }: { tenantId: string }) {
  const client = useQueryClient();
  const [outletOpen, setOutletOpen] = useState(false);
  const [deviceOpen, setDeviceOpen] = useState(false);
  const [pinFor, setPinFor] = useState<User | null>(null);
  const [yeniKod, setYeniKod] = useState<{ ad: string; kod: string; hak: number } | null>(null);

  const [outletForm, setOutletForm] = useState({ name: '', kind: 'STORE' as 'CAFE' | 'STORE', code: '' });
  const [deviceForm, setDeviceForm] = useState({
    name: '',
    type: 'CAFE_REGISTER',
    outletId: '',
    pairingUses: VARSAYILAN_KOD_HAKKI,
  });
  const [pin, setPin] = useState('');

  const inside = useQuery({
    queryKey: ['platform', 'inside', tenantId],
    queryFn: () => platformApi.get<Inside>(`/tenants/${tenantId}/inside`),
  });

  const tazele = () => {
    void client.invalidateQueries({ queryKey: ['platform', 'inside', tenantId] });
    void client.invalidateQueries({ queryKey: ['platform', 'tenant', tenantId] });
  };

  const addOutlet = useMutation({
    mutationFn: () =>
      platformApi.post(`/tenants/${tenantId}/outlets`, {
        name: outletForm.name,
        kind: outletForm.kind,
        ...(outletForm.code ? { code: outletForm.code } : {}),
      }),
    onSuccess: () => {
      setOutletOpen(false);
      setOutletForm({ name: '', kind: 'STORE', code: '' });
      tazele();
    },
  });

  const addDevice = useMutation({
    mutationFn: () =>
      platformApi.post<{ pairingCode: string; pairingUsesLeft: number }>(
        `/tenants/${tenantId}/devices`,
        deviceForm,
      ),
    onSuccess: (data) => {
      setDeviceOpen(false);
      setYeniKod({ ad: deviceForm.name, kod: data.pairingCode, hak: data.pairingUsesLeft });
      setDeviceForm({
        name: '',
        type: 'CAFE_REGISTER',
        outletId: '',
        pairingUses: VARSAYILAN_KOD_HAKKI,
      });
      tazele();
    },
  });

  const resetDevice = useMutation({
    mutationFn: (device: Device) =>
      platformApi
        .post<{ pairingCode: string; pairingUsesLeft: number }>(
          `/tenants/${tenantId}/devices/${device.id}/reset`,
          { pairingUses: VARSAYILAN_KOD_HAKKI },
        )
        .then((data) => ({ ...data, ad: device.name })),
    onSuccess: (data) => {
      setYeniKod({ ad: data.ad, kod: data.pairingCode, hak: data.pairingUsesLeft });
      tazele();
    },
  });

  const resetPin = useMutation({
    mutationFn: () => platformApi.post(`/tenants/${tenantId}/users/${pinFor!.id}/pin`, { pin }),
    onSuccess: () => {
      setPinFor(null);
      setPin('');
    },
  });

  if (inside.isLoading) return <div className="empty">Yükleniyor...</div>;
  if (!inside.data) return <div className="empty">Bilgi alınamadı.</div>;

  const { outlets, users, devices } = inside.data;
  const birimAdi = (id: string) => outlets.find((o) => o.id === id)?.name ?? '—';

  return (
    <div className="inside">
      {/* ---------------------------------------------------------- birimler */}
      <div className="section-title">
        Birimler
        <button type="button" className="btn btn--primary btn--sm" onClick={() => setOutletOpen(true)}>
          + Birim ekle
        </button>
      </div>
      <p className="hint">
        Her birimin kendi kasası, kendi stoğu ve kendi gün sonu vardır. Menü ve personel
        işletme genelinde ortaktır.
      </p>

      <div className="outlet-grid">
        {outlets.map((outlet) => (
          <div key={outlet.id} className={`outlet-card${outlet.active ? '' : ' outlet-card--off'}`}>
            <div className="outlet-card__top">
              <span className="outlet-card__icon">{outlet.kind === 'CAFE' ? '☕' : '🏷️'}</span>
              <div>
                <strong>{outlet.name}</strong>
                <div className="fleet-sub">
                  {outlet.kind === 'CAFE' ? 'Kafe' : 'Mağaza'}
                  {outlet.code ? ` · ${outlet.code}` : ''}
                </div>
              </div>
            </div>
            <div className="outlet-card__stats">
              <span>{outlet.deviceCount} cihaz</span>
              <span>{outlet.orderCount} satis</span>
              {!outlet.active && <span className="flag flag--bad">kapalı</span>}
            </div>
          </div>
        ))}
      </div>

      {/* --------------------------------------------------------- personel */}
      <div className="section-title">Personel ({users.length})</div>
      <table className="table">
        <thead>
          <tr>
            <th>Ad</th>
            <th>Rol</th>
            <th>Çalıştığı birim</th>
            <th className="num">Saat ücreti</th>
            <th>Durum</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id}>
              <td>
                <strong>{user.name}</strong>
                {user.phone && <div className="fleet-sub">{user.phone}</div>}
              </td>
              <td>
                <span className={`badge${user.role === 'SAHIP' ? ' badge--info' : ''}`}>
                  {ROLE_LABEL[user.role] ?? user.role}
                </span>
              </td>
              <td>
                {user.outletIds.length === 0 ? (
                  <span className="muted">hepsi</span>
                ) : (
                  user.outletIds.map((id) => birimAdi(id)).join(', ')
                )}
              </td>
              <td className="num">{user.hourlyRate ? formatTRY(user.hourlyRate) : '—'}</td>
              <td>
                {user.active ? (
                  <span className="badge badge--ok">aktif</span>
                ) : (
                  <span className="badge badge--muted">pasif</span>
                )}
              </td>
              <td>
                <button type="button" className="btn btn--sm" onClick={() => setPinFor(user)}>
                  PIN sıfırla
                </button>
              </td>
            </tr>
          ))}
          {users.length === 0 && (
            <tr><td colSpan={6} className="muted">Henüz personel yok</td></tr>
          )}
        </tbody>
      </table>

      {/* ---------------------------------------------------------- cihazlar */}
      <div className="section-title">
        Cihazlar ({devices.length})
        <button
          type="button"
          className="btn btn--primary btn--sm"
          onClick={() => {
            setDeviceForm({
              name: '',
              type: 'CAFE_REGISTER',
              outletId: outlets[0]?.id ?? '',
              pairingUses: VARSAYILAN_KOD_HAKKI,
            });
            setDeviceOpen(true);
          }}
        >
          + Cihaz ekle
        </button>
      </div>
      <table className="table">
        <thead>
          <tr>
            <th>Cihaz</th>
            <th>Tur</th>
            <th>Birim</th>
            <th>Durum</th>
            <th>Son bağlantı</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {devices.map((device) => (
            <tr key={device.id}>
              <td><strong>{device.name}</strong></td>
              <td>{DEVICE_LABEL[device.type] ?? device.type}</td>
              <td>{birimAdi(device.outletId)}</td>
              <td>
                {!device.active ? (
                  <span className="badge badge--bad">düşürüldü</span>
                ) : device.paired ? (
                  <span className="badge badge--ok">bağlı</span>
                ) : null}
                {device.active && device.pairingCode && (
                  <span className="badge badge--warn">
                    kod: <code className="code">{device.pairingCode}</code> ·{' '}
                    {device.pairingUsesLeft} cihaz
                  </span>
                )}
              </td>
              <td className="muted">{since(device.lastSeenAt)}</td>
              <td>
                <button
                  type="button"
                  className="btn btn--sm"
                  onClick={() => resetDevice.mutate(device)}
                  disabled={resetDevice.isPending}
                  title="Yeni eslestirme kodu uretir, eski anahtari gecersiz kilar"
                >
                  Sıfırla
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* ---------------------------------------------------- Pavo cihazlari */}
      <PavoTerminals tenantId={tenantId} outlets={outlets} />

      {/* ------------------------------------------------------------ modallar */}
      {outletOpen && (
        <Modal title="Yeni birim" onClose={() => setOutletOpen(false)}>
          <p className="hint">
            İkinci mağaza, yeni şube veya ayri bir kat. Açılan birim işletmenin mevcut
            ürün tanımlarıyla, <strong>0 stokla</strong> baslar.
          </p>
          <label className="field">
            <span>Birim adı *</span>
            <input
              className="input"
              value={outletForm.name}
              onChange={(e) => setOutletForm({ ...outletForm, name: e.target.value })}
              placeholder="AVM Magaza"
              autoFocus
            />
          </label>
          <label className="field">
            <span>Türü</span>
            <select
              className="input"
              value={outletForm.kind}
              onChange={(e) =>
                setOutletForm({ ...outletForm, kind: e.target.value as 'CAFE' | 'STORE' })
              }
            >
              <option value="CAFE">Kafe (masalı servis, mutfak, reçete)</option>
              <option value="STORE">Mağaza (barkodlu perakende)</option>
            </select>
          </label>
          <label className="field">
            <span>Kısa kod (fiste görünür)</span>
            <input
              className="input"
              value={outletForm.code}
              onChange={(e) => setOutletForm({ ...outletForm, code: e.target.value })}
              placeholder="AVM1"
            />
          </label>
          <div className="row-actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => addOutlet.mutate()}
              disabled={addOutlet.isPending || outletForm.name.trim().length < 2}
            >
              Birimi ac
            </button>
            <button type="button" className="btn" onClick={() => setOutletOpen(false)}>Vazgeç</button>
          </div>
          {addOutlet.isError && (
            <div className="form-error">{(addOutlet.error as Error).message}</div>
          )}
        </Modal>
      )}

      {deviceOpen && (
        <Modal title="Yeni cihaz" onClose={() => setDeviceOpen(false)}>
          <label className="field">
            <span>Cihaz adı *</span>
            <input
              className="input"
              value={deviceForm.name}
              onChange={(e) => setDeviceForm({ ...deviceForm, name: e.target.value })}
              placeholder="2. Kasa"
              autoFocus
            />
          </label>
          <label className="field">
            <span>Türü</span>
            <select
              className="input"
              value={deviceForm.type}
              onChange={(e) => setDeviceForm({ ...deviceForm, type: e.target.value })}
            >
              {DEVICE_TYPES.map((type) => (
                <option key={type} value={type}>{DEVICE_LABEL[type]}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Hangi birimde</span>
            <select
              className="input"
              value={deviceForm.outletId}
              onChange={(e) => setDeviceForm({ ...deviceForm, outletId: e.target.value })}
            >
              {outlets.map((outlet) => (
                <option key={outlet.id} value={outlet.id}>{outlet.name}</option>
              ))}
            </select>
          </label>
          <label>
            Kod kaç cihaz bağlasın
            <input
              type="number"
              min={1}
              max={50}
              value={deviceForm.pairingUses}
              onChange={(e) =>
                setDeviceForm({ ...deviceForm, pairingUses: Number(e.target.value) })
              }
            />
          </label>
          <div className="row-actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => addDevice.mutate()}
              disabled={addDevice.isPending || deviceForm.name.trim().length < 2}
            >
              Ekle ve kod üret
            </button>
            <button type="button" className="btn" onClick={() => setDeviceOpen(false)}>Vazgeç</button>
          </div>
        </Modal>
      )}

      {yeniKod && (
        <Modal title="Eslestirme kodu" onClose={() => setYeniKod(null)}>
          <p className="hint">
            <strong>{yeniKod.ad}</strong> icin uretildi. Kod <strong>{yeniKod.hak} cihaz</strong>{' '}
            baglayabilir; her baglanan cihazda hak bir azalir, bitince kod duser.
            Bu pencere kapaninca kod bir daha gosterilmez.
          </p>
          <div className="pairing-code">{yeniKod.kod}</div>
          <div className="row-actions">
            <button type="button" className="btn btn--primary" onClick={() => setYeniKod(null)}>
              Not aldım
            </button>
          </div>
        </Modal>
      )}

      {pinFor && (
        <Modal title={`${pinFor.name} — PIN sıfırla`} onClose={() => setPinFor(null)}>
          <p className="hint">
            Yeni PIN'i musteriye telefonda soyleyin; ilk giristen sonra kendisi
            degistirebilir.
          </p>
          <label className="field">
            <span>Yeni PIN (4-6 hane)</span>
            <input
              className="input"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              inputMode="numeric"
              autoFocus
            />
          </label>
          <div className="row-actions">
            <button
              type="button"
              className="btn btn--danger"
              onClick={() => resetPin.mutate()}
              disabled={resetPin.isPending || pin.length < 4}
            >
              Sıfırla
            </button>
            <button type="button" className="btn" onClick={() => setPinFor(null)}>Vazgeç</button>
          </div>
          {resetPin.isSuccess && <div className="hint">PIN değiştirildi.</div>}
        </Modal>
      )}
    </div>
  );
}
