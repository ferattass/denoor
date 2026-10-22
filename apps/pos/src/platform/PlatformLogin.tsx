import { useState, type FormEvent } from 'react';
import { platformApi, platformToken } from './platformApi';

export function PlatformLogin({ onSuccess }: { onSuccess: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await platformApi.post<{ accessToken: string }>('/login', { email, password });
      platformToken.set(result.accessToken);
      onSuccess();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Giriş yapılamadı');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <form className="login__card" onSubmit={submit}>
        <div className="login__brand">Orvia</div>
        <h2 className="login__title">Yönetim Paneli</h2>
        <p className="hint" style={{ textAlign: 'center' }}>
          Bu ekran kafe personeline değil, Orvia ekibine açılır.
        </p>

        <label className="field">
          <span>E-posta</span>
          <input
            className="input"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="username"
            autoFocus
          />
        </label>
        <label className="field">
          <span>Parola</span>
          <input
            className="input"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
          />
        </label>

        {error && <div className="form-error">{error}</div>}

        <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={busy}>
          {busy ? 'Giriliyor...' : 'Giriş'}
        </button>
      </form>
    </div>
  );
}
