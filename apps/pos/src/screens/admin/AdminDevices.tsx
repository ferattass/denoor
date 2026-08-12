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
  tokenHash: string | null;
}

const TYPE_LABEL: Record<DeviceType, string> = {
  CAFE_REGISTER: 'Kafe Kasasi',
  STORE_REGISTER: 'Magaza Kasasi',
  WAITER_TABLET: 'Garson Tableti',
  KITCHEN_PHONE: 'Mutfak Telefonu',
  ADMIN_PANEL: 'Yonetim Paneli',
};

export function AdminDevices() {
  const client = useQueryClient();
  const toast = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState<{ name: string; type: DeviceType }>({
    name: '',
    type: DeviceType.WAITER_TABLET,
  });
  const [code, setCode] = useState<string | null>(null);

  const devices = useQuery({
    queryKey: ['devices'],
    queryFn: () => api.get<DeviceRow[]>('/devices'),
  });

  const fail = (error: unknown) =>
    toast.show(error instanceof ApiError ? error.message : 'Islem yapilamadi', 'error');

  const create = useMutation({
    mutationFn: () => api.post<{ pairingCode: string }>('/devices', form),
    onSuccess: (result) => {
      void client.invalidateQueries({ queryKey: ['devices'] });
      setAddOpen(false);
      setForm({ name: '', type: DeviceType.WAITER_TABLET });
      setCode(result.pairingCode);
    },
    onError: fail,
  });

  const regenerate = useMutation({
    mutationFn: (id: string) => api.post<{ pairingCode: string }>(`/devices/${id}/pairing-code`),
    onSuccess: (result) => {
      void client.invalidateQueries({ queryKey: ['devices'] });
      setCode(result.pairingCode);
    },
    onError: fail,
  });

  const deactivate = useMutation({
    mutationFn: (id: string) => api.post(`/devices/${id}/deactivate`),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['devices'] });
      toast.show('Cihaz devre disi birakildi', 'success');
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
            <th>Son gorulme</th>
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
                ) : device.tokenHash ? (
                  <span className="badge badge--new">Bagli</span>
                ) : (
                  <span className="badge badge--warn">Kod: {device.pairingCode}</span>
                )}
              </td>
              <td>
                {device.lastSeenAt ? new Date(device.lastSeenAt).toLocaleString('tr-TR') : '—'}
              </td>
              <td style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => regenerate.mutate(device.id)}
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
                Vazgec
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
            <label htmlFor="dname">Cihaz adi</label>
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
          <p style={{ marginTop: 0 }}>Bu kodu cihazin ekranina girin. Kod tek kullanimliktir.</p>
          <div
            style={{
              fontSize: 34,
              fontWeight: 700,
              letterSpacing: '0.2em',
              textAlign: 'center',
              padding: '18px 0',
            }}
          >
            {code}
          </div>
        </Modal>
      )}
    </div>
  );
}
