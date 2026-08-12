import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import type { Role } from '@denoor/shared';
import { useAuth, useToast } from '../app/providers';
import { ApiError, api } from '../lib/api';

const ROLE_LABEL: Record<Role, string> = {
  ADMIN: 'Isletme Sahibi',
  MANAGER: 'Mudur',
  STAFF: 'Personel',
};

interface Candidate {
  id: string;
  name: string;
  role: Role;
}

/**
 * PIN ekrani.
 *
 * Once kim oldugu secilir, sonra PIN girilir. Boylece 4 haneli PIN'ler
 * kullanicilar arasinda cakismaz ve yanlis kisinin adina islem yapilmaz.
 */
export function PinLogin() {
  const { login, resetDevice } = useAuth();
  const toast = useToast();
  const [userId, setUserId] = useState<string | null>(null);
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);

  const users = useQuery({
    queryKey: ['auth', 'users'],
    queryFn: () => api.get<Candidate[]>('/auth/users'),
    retry: 0,
  });

  useEffect(() => {
    // Tek kisi varsa dogrudan secili gelsin
    if (users.data?.length === 1 && !userId) setUserId(users.data[0]!.id);
  }, [users.data, userId]);

  useEffect(() => {
    if (pin.length !== 4 || !userId || busy) return;
    setBusy(true);
    void (async () => {
      try {
        await login(userId, pin);
      } catch (error) {
        toast.show(error instanceof ApiError ? error.message : 'Giris yapilamadi', 'error');
        setPin('');
      } finally {
        setBusy(false);
      }
    })();
  }, [pin, userId, busy, login, toast]);

  if (users.isError) {
    return (
      <div className="login">
        <div className="login__card">
          <h2 className="modal__title">Cihaz taninmadi</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
            Bu cihazin kaydi silinmis olabilir. Yeniden eslestirmeniz gerekiyor.
          </p>
          <button type="button" className="btn btn--primary btn--block" onClick={resetDevice}>
            Yeniden eslestir
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="login">
      <div className="topbar__brand" style={{ fontSize: 22 }}>
        <span>☕</span>
        <span>DENOOR</span>
      </div>

      <div className="login__card">
        <div className="section-title">Kim giris yapiyor</div>
        <div className="userlist">
          {(users.data ?? []).map((user) => (
            <button
              key={user.id}
              type="button"
              aria-pressed={userId === user.id}
              onClick={() => {
                setUserId(user.id);
                setPin('');
              }}
            >
              {user.name}
              <span>{ROLE_LABEL[user.role]}</span>
            </button>
          ))}
        </div>

        <div className="section-title">PIN</div>
        <div className="pindots">
          {[0, 1, 2, 3].map((index) => (
            <i key={index} className={pin.length > index ? 'on' : ''} />
          ))}
        </div>

        <div className="keypad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((key) => (
            <button
              key={key}
              type="button"
              disabled={!userId}
              onClick={() => setPin((current) => (current + key).slice(0, 4))}
            >
              {key}
            </button>
          ))}
          <button type="button" onClick={() => setPin('')}>
            C
          </button>
          <button
            type="button"
            disabled={!userId}
            onClick={() => setPin((current) => (current + '0').slice(0, 4))}
          >
            0
          </button>
          <button type="button" onClick={() => setPin((current) => current.slice(0, -1))}>
            ←
          </button>
        </div>

        {!userId && (
          <p style={{ color: 'var(--text-muted)', fontSize: 12, textAlign: 'center', marginBottom: 0 }}>
            Once yukaridan adinizi secin
          </p>
        )}
      </div>
    </div>
  );
}
