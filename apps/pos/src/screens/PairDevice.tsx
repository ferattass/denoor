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
      toast.show('Cihaz bağlandı', 'success');
    } catch (error) {
      toast.show(error instanceof ApiError ? error.message : 'Cihaz bağlanamadı', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <form className="login__card" onSubmit={submit}>
        <div className="login__brand">DENOOR</div>
        <div className="login__title">Cihazı bağlayın</div>
        <p className="login__hint">
          Yönetim panelinden aldığınız eşleştirme kodunu girin. Bu işlem cihaz başına
          bir kez yapılır.
        </p>

        <input
          id="pair-code"
          className="input input--code"
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          placeholder="ÖRNEK: KAFE01"
          autoComplete="off"
          autoCapitalize="characters"
          aria-label="Eslestirme kodu"
        />

        <button
          type="submit"
          className="btn btn--primary btn--block btn--lg"
          disabled={busy || code.trim().length < 4}
        >
          {busy ? 'Bağlanıyor...' : 'Cihazı kaydet'}
        </button>
      </form>
    </div>
  );
}
