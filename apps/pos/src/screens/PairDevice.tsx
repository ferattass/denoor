import { useState } from 'react';
import { useAuth, useToast } from '../app/providers';
import { ApiError } from '../lib/api';

/**
 * Cihazi sisteme baglar.
 *
 * Kasa/tablet basina bir kez yapilir: yonetim panelinden alinan kod girilir,
 * cihaz kalici anahtarini alir ve bir daha sorulmaz.
 */
export function PairDevice() {
  const { pairDevice } = useAuth();
  const toast = useToast();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (code.trim().length < 4) return;
    setBusy(true);
    try {
      await pairDevice(code.trim().toUpperCase());
      toast.show('Cihaz baglandi', 'success');
    } catch (error) {
      toast.show(error instanceof ApiError ? error.message : 'Cihaz baglanamadi', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <div className="topbar__brand" style={{ fontSize: 22 }}>
        <span>☕</span>
        <span>DENOOR</span>
      </div>

      <form className="login__card" onSubmit={submit}>
        <h2 className="modal__title">Cihazi baglayin</h2>
        <p style={{ color: 'var(--text-muted)', marginTop: 0, fontSize: 13 }}>
          Yonetim panelinden aldiginiz eslestirme kodunu girin. Bu islem cihaz basina
          bir kez yapilir.
        </p>

        <div className="field">
          <label htmlFor="pair-code">Eslestirme kodu</label>
          <input
            id="pair-code"
            className="input"
            value={code}
            onChange={(event) => setCode(event.target.value.toUpperCase())}
            placeholder="ORNEK: KAFE01"
            autoComplete="off"
            autoCapitalize="characters"
            style={{ fontSize: 22, letterSpacing: '0.18em', textAlign: 'center', height: 56 }}
          />
        </div>

        <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={busy}>
          {busy ? 'Baglaniyor...' : 'Baglan'}
        </button>
      </form>
    </div>
  );
}
