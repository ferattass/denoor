import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import type { DeviceType, Role } from '@denoor/shared';
import { useAuth, useToast } from '../app/providers';
import { ApiError, api } from '../lib/api';

const ROLE_LABEL: Record<Role, string> = {
  SAHIP: 'İşletme Sahibi',
  KAFE: 'Kafe',
  MAGAZA: 'Mağaza',
  MUTFAK: 'Mutfak',
};

/**
 * Cihaz kimligi. Ayni adres kasada, tablette ve mutfak telefonunda acildigi
 * icin giris ekrani "burasi neresi" sorusunu ilk satirda cevaplamak zorunda.
 * Alt satir o cihazda ne yapilabildigini soyler; yetki karisikligi da boylece
 * PIN girilmeden once goruluyor.
 */
const DEVICE_LABEL: Record<DeviceType, { title: string; note: string }> = {
  CAFE_REGISTER: { title: 'Kafe Kasasi', note: 'Adisyon, odeme, fis' },
  STORE_REGISTER: { title: 'Magaza Kasasi', note: 'Barkodlu satis, iade' },
  WAITER_TABLET: { title: 'Garson Tableti', note: 'Siparis alir, odeme ALMAZ' },
  KITCHEN_PHONE: { title: 'Mutfak Telefonu', note: 'Mutfak kuyrugu, stok' },
  ADMIN_PANEL: { title: 'Yonetim Paneli', note: 'Raporlar, ayarlar' },
};

interface Candidate {
  id: string;
  name: string;
  role: Role;
}

interface DeviceInfo {
  name: string;
  type: DeviceType;
  outlet: string | null;
}

/** /auth/users cevabi: once burasi neresi, sonra kim giriyor */
interface LoginOptions {
  device: DeviceInfo;
  tenant?: { name: string };
  users: Candidate[];
}

/** Ad -> bas harfler; avatar yerine gecer, fotograf yuklemeye gerek yok */
function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase('tr-TR') ?? '')
    .join('');
}

/**
 * PIN ekrani — TEK SORU, TEK ADIM.
 *
 * Once "kim giriyor", secildikten SONRA tus takimi. Ikisi ayni anda ekranda
 * durunca kasiyer nereye basacagini sasiriyordu; ayrica telefonda ikisi birden
 * sigmiyor ve keypad ekran disinda kaliyordu.
 */
export function PinLogin() {
  const { login, resetDevice } = useAuth();
  const toast = useToast();
  const [userId, setUserId] = useState<string | null>(null);
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);

  const users = useQuery({
    queryKey: ['auth', 'users'],
    queryFn: () => api.get<LoginOptions>('/auth/users'),
    retry: 0,
  });

  const device = users.data?.device ?? null;
  // Cihaz hangi kafeye bagliysa onun adi; cevap gelmeden urun adi
  const isletme = users.data?.tenant?.name ?? 'DENOOR';
  const list = users.data?.users ?? [];
  const selected = list.find((user) => user.id === userId) ?? null;

  useEffect(() => {
    // Tek kisi varsa kisi secme adimini hic gosterme
    if (list.length === 1 && !userId) setUserId(list[0]!.id);
  }, [list, userId]);

  useEffect(() => {
    if (pin.length !== 4 || !userId || busy) return;
    setBusy(true);
    void (async () => {
      try {
        await login(userId, pin);
      } catch (error) {
        toast.show(error instanceof ApiError ? error.message : 'Giriş yapılamadı', 'error');
        setPin('');
      } finally {
        setBusy(false);
      }
    })();
  }, [pin, userId, busy, login, toast]);

  const unpair = () => {
    if (confirm('Bu cihazın sistemle bağlantısı kesilecek ve yeniden eşleştirme kodu istenecek. Emin misiniz?')) {
      resetDevice();
    }
  };

  if (users.isError) {
    return (
      <div className="login">
        <div className="login__card">
          <div className="login__brand">☕ {isletme}</div>
          <p className="login__hint">
            Bu cihazın kaydı silinmiş olabilir. Yeniden eşleştirmeniz gerekiyor.
          </p>
          <button type="button" className="btn btn--primary btn--block btn--lg" onClick={resetDevice}>
            Yeniden eşleştir
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="login">
      <div className="login__card">
        <div className="login__brand">☕ {isletme}</div>

        {/* Hangi cihazdayiz — PIN'den once cevaplanmasi gereken ilk soru. */}
        {device && (
          <div className={`login__device login__device--${device.type.toLowerCase()}`}>
            <div className="login__device-main">
              <strong>{DEVICE_LABEL[device.type]?.title ?? device.type}</strong>
              <span>{DEVICE_LABEL[device.type]?.note}</span>
            </div>
            <div className="login__device-meta">
              {device.outlet && <b>{device.outlet}</b>}
              {/* Cihazin adi tipinden farkliysa goster; "Yonetim Paneli /
                  Yonetim Paneli" gibi bos bir tekrar olusmasin. */}
              {device.name !== DEVICE_LABEL[device.type]?.title && <span>{device.name}</span>}
            </div>
          </div>
        )}

        {!selected ? (
          <>
            <div className="login__title">Kim giriş yapıyor?</div>
            <div className="userlist">
              {list.map((user) => (
                <button
                  key={user.id}
                  type="button"
                  className="usercard"
                  onClick={() => {
                    setUserId(user.id);
                    setPin('');
                  }}
                >
                  <i className="usercard__avatar" aria-hidden="true">
                    {initials(user.name)}
                  </i>
                  <strong>{user.name}</strong>
                  <span className={`rolebadge rolebadge--${user.role.toLowerCase()}`}>
                    {ROLE_LABEL[user.role]}
                  </span>
                </button>
              ))}
              {users.isLoading && <div className="empty">Yükleniyor...</div>}
            </div>
          </>
        ) : (
          <>
            <div className="login__who">
              <i className="usercard__avatar" aria-hidden="true">
                {initials(selected.name)}
              </i>
              <div className="login__who-text">
                <strong>{selected.name}</strong>
                <span className={`rolebadge rolebadge--${selected.role.toLowerCase()}`}>
                  {ROLE_LABEL[selected.role]}
                </span>
              </div>
              {list.length > 1 && (
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => {
                    setUserId(null);
                    setPin('');
                  }}
                >
                  Degistir
                </button>
              )}
            </div>

            <div className="pindots" aria-label="PIN">
              {[0, 1, 2, 3].map((index) => (
                <i key={index} className={pin.length > index ? 'on' : ''} />
              ))}
            </div>

            <div className="keypad">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((key) => (
                <button
                  key={key}
                  type="button"
                  disabled={busy}
                  onClick={() => setPin((current) => (current + key).slice(0, 4))}
                >
                  {key}
                </button>
              ))}
              <button
                type="button"
                className="keypad__aux"
                onClick={() => setPin('')}
                aria-label="Temizle"
              >
                C
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setPin((current) => (current + '0').slice(0, 4))}
              >
                0
              </button>
              <button
                type="button"
                className="keypad__aux"
                onClick={() => setPin((current) => current.slice(0, -1))}
                aria-label="Sil"
              >
                ←
              </button>
            </div>
          </>
        )}
      </div>

      {/* Cihaz eslestirmesini bozmak nadiren ve bilerek yapilir; bu yuzden
          kartin disinda, kucuk ve tek satir. */}
      <button type="button" className="login__unpair" onClick={unpair}>
        Cihaz eşleştirmesini sıfırla
      </button>
    </div>
  );
}
