import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Modal } from '../components/Modal';
import { platformApi } from './platformApi';

interface PavoTerminal {
  id: string;
  outletId: string;
  label: string;
  merchantUid: string;
  serialNo: string;
  active: boolean;
  paired: boolean;
  pairingCode: string | null;
  pairedAt: string | null;
  hasTerminalKey: boolean;
}

const EMPTY_FORM = { outletId: '', label: 'Kasa Pavo', merchantUid: '', serialNo: '' };

/**
 * Birimlerin Pavo (Android POS) cihazlari.
 *
 * Akis: cihazi tanimla -> "Eslestir" ile kod uret -> kodu Pavo cihazinin
 * ekraninda onayla. Onay gelene kadar birimin fisleri eski yoldan gider;
 * onaydan sonra o birimin butun mali fisleri Pavo cihazindan cikar.
 */
export function PavoTerminals({
  tenantId,
  outlets,
}: {
  tenantId: string;
  outlets: Array<{ id: string; name: string }>;
}) {
  const client = useQueryClient();
  const queryKey = ['platform', 'pavo', tenantId];
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [pairing, setPairing] = useState<PavoTerminal | null>(null);

  const terminals = useQuery({
    queryKey,
    queryFn: () => platformApi.get<PavoTerminal[]>(`/tenants/${tenantId}/pavo`),
  });
  const refresh = () => void client.invalidateQueries({ queryKey });

  const create = useMutation({
    mutationFn: () => platformApi.post<PavoTerminal>(`/tenants/${tenantId}/pavo`, form),
    onSuccess: () => {
      setFormOpen(false);
      setForm(EMPTY_FORM);
      refresh();
    },
  });

  const pair = useMutation({
    mutationFn: (terminal: PavoTerminal) =>
      platformApi.post<PavoTerminal>(`/tenants/${tenantId}/pavo/${terminal.id}/pair`, {}),
    onSuccess: (terminal) => {
      setPairing(terminal);
      refresh();
    },
  });

  const deactivate = useMutation({
    mutationFn: (terminal: PavoTerminal) =>
      platformApi.post<PavoTerminal>(`/tenants/${tenantId}/pavo/${terminal.id}/deactivate`, {}),
    onSuccess: refresh,
  });

  const outletName = (id: string) => outlets.find((outlet) => outlet.id === id)?.name ?? '—';
  const list = terminals.data ?? [];

  return (
    <>
      <div className="section-title">
        Pavo cihazları ({list.length})
        <button
          type="button"
          className="btn btn--primary btn--sm"
          onClick={() => {
            setForm({ ...EMPTY_FORM, outletId: outlets[0]?.id ?? '' });
            setFormOpen(true);
          }}
        >
          + Pavo cihazı ekle
        </button>
      </div>
      <p className="hint">
        Eşleşmiş Pavo cihazı olan birimin mali fişleri o cihazdan çıkar; ödeme cihazda alınır.
        Birimde tek aktif Pavo cihazı olabilir.
      </p>
      {terminals.isError && (
        <div className="form-error">{(terminals.error as Error).message}</div>
      )}

      <table className="table">
        <thead>
          <tr>
            <th>Cihaz</th>
            <th>Birim</th>
            <th>İşyeri (MerchantUid)</th>
            <th>Durum</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {list.map((terminal) => (
            <tr key={terminal.id}>
              <td>
                <strong>{terminal.label}</strong>
                <div className="fleet-sub">{terminal.serialNo}</div>
              </td>
              <td>{outletName(terminal.outletId)}</td>
              <td><code className="code">{terminal.merchantUid}</code></td>
              <td>
                {!terminal.active ? (
                  <span className="badge badge--muted">pasif</span>
                ) : terminal.paired ? (
                  <span className="badge badge--ok">eşleşti — fişler Pavo'dan</span>
                ) : (
                  <span className="badge badge--warn">eşleşme bekliyor</span>
                )}
              </td>
              <td>
                {terminal.active && (
                  <div className="row-actions">
                    <button
                      type="button"
                      className="btn btn--sm"
                      onClick={() => pair.mutate(terminal)}
                      disabled={pair.isPending}
                    >
                      {terminal.paired ? 'Yeniden eşleştir' : 'Eşleştir'}
                    </button>
                    <button
                      type="button"
                      className="btn btn--sm btn--danger"
                      onClick={() => {
                        if (window.confirm(`${terminal.label} devreden çıkarılsın mı? Birimin fişleri eski yoldan gider.`)) {
                          deactivate.mutate(terminal);
                        }
                      }}
                      disabled={deactivate.isPending}
                    >
                      Pasifleştir
                    </button>
                  </div>
                )}
              </td>
            </tr>
          ))}
          {list.length === 0 && (
            <tr><td colSpan={5} className="muted">Pavo cihazı tanımlı değil</td></tr>
          )}
        </tbody>
      </table>
      {pair.isError && <div className="form-error">{(pair.error as Error).message}</div>}

      {formOpen && (
        <Modal title="Pavo cihazı ekle" onClose={() => setFormOpen(false)}>
          <label className="field">
            <span>Hangi birimde</span>
            <select
              className="input"
              value={form.outletId}
              onChange={(e) => setForm({ ...form, outletId: e.target.value })}
            >
              {outlets.map((outlet) => (
                <option key={outlet.id} value={outlet.id}>{outlet.name}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Ad (cihaz ekranında görünür)</span>
            <input
              className="input"
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
            />
          </label>
          <label className="field">
            <span>İşyeri kimliği (MerchantUid) *</span>
            <input
              className="input"
              value={form.merchantUid}
              onChange={(e) => setForm({ ...form, merchantUid: e.target.value.trim() })}
              placeholder="Pavo portalındaki işyeri kimliği"
              autoFocus
            />
          </label>
          <label className="field">
            <span>Cihaz seri no *</span>
            <input
              className="input"
              value={form.serialNo}
              onChange={(e) => setForm({ ...form, serialNo: e.target.value.trim().toUpperCase() })}
              placeholder="PAV960000079"
            />
          </label>
          <div className="row-actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => create.mutate()}
              disabled={create.isPending || !form.outletId || !form.merchantUid || form.serialNo.length < 6}
            >
              Ekle
            </button>
            <button type="button" className="btn" onClick={() => setFormOpen(false)}>Vazgeç</button>
          </div>
          {create.isError && <div className="form-error">{(create.error as Error).message}</div>}
        </Modal>
      )}

      {pairing && (
        <PairingModal
          tenantId={tenantId}
          terminal={pairing}
          onClose={() => {
            setPairing(null);
            refresh();
          }}
        />
      )}
    </>
  );
}

/** Kodu gosterir ve cihazdan onay gelene kadar birkac saniyede bir sorar */
function PairingModal({
  tenantId,
  terminal,
  onClose,
}: {
  tenantId: string;
  terminal: PavoTerminal;
  onClose: () => void;
}) {
  const [current, setCurrent] = useState(terminal);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (current.paired) return;
    const timer = setInterval(() => {
      platformApi
        .post<PavoTerminal>(`/tenants/${tenantId}/pavo/${terminal.id}/check`, {})
        .then((next) => {
          setCurrent(next);
          setError(null);
        })
        .catch((reason: Error) => setError(reason.message));
    }, 5_000);
    return () => clearInterval(timer);
  }, [current.paired, tenantId, terminal.id]);

  return (
    <Modal title={`${terminal.label} — eşleştirme`} onClose={onClose}>
      {current.paired ? (
        <p className="hint">
          <strong>Eşleşme tamamlandı.</strong> Bu birimin mali fişleri artık Pavo cihazından çıkacak.
        </p>
      ) : (
        <>
          <p className="hint">
            Pavo cihazında ({terminal.serialNo}) gelen eşleştirme isteğini bu kodla onaylayın.
            Onay gelince bu pencere kendiliğinden güncellenir.
          </p>
          <div className="pairing-code">{current.pairingCode ?? '—'}</div>
        </>
      )}
      {error && <div className="form-error">{error}</div>}
      <div className="row-actions">
        <button type="button" className="btn btn--primary" onClick={onClose}>
          {current.paired ? 'Tamam' : 'Kapat'}
        </button>
      </div>
    </Modal>
  );
}
