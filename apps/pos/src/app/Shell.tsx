import { useQuery } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { DeviceType, Permission } from '@denoor/shared';
import { api } from '../lib/api';
import type { OkcStatus, Shift } from '../lib/types';
import { useAuth } from './providers';

interface NavEntry {
  to: string;
  label: string;
  icon: string;
  permission?: Permission;
  devices?: DeviceType[];
}

interface NavGroup {
  title: string;
  items: NavEntry[];
}

const GROUPS: NavGroup[] = [
  {
    title: 'Kafe',
    items: [
      { to: '/masalar', label: 'Masa Plani', icon: '▦', devices: [DeviceType.CAFE_REGISTER, DeviceType.WAITER_TABLET] },
      {
        to: '/mutfak',
        label: 'Mutfak',
        icon: '🍳',
        permission: Permission.KITCHEN_QUEUE,
      },
      { to: '/stok', label: 'Mutfak Stogu', icon: '📦', permission: Permission.KITCHEN_CONSUME },
      { to: '/panel/urunler', label: 'Menu / Urunler', icon: '🍽️', permission: Permission.PRODUCT_MANAGE },
      { to: '/panel/malzemeler', label: 'Malzemeler', icon: '🥫', permission: Permission.PRODUCT_MANAGE },
    ],
  },
  {
    title: 'Magaza',
    items: [
      { to: '/magaza/satis', label: 'Satis', icon: '🏷️', permission: Permission.STORE_SELL },
      { to: '/magaza/stok', label: 'Stok', icon: '👕', devices: [DeviceType.STORE_REGISTER, DeviceType.ADMIN_PANEL] },
      { to: '/magaza/iade', label: 'Iade', icon: '↩️', permission: Permission.STORE_RETURN },
      {
        to: '/panel/magaza-urunleri',
        label: 'Urun Tanimlari',
        icon: '🏷️',
        permission: Permission.PRODUCT_MANAGE,
        devices: [DeviceType.STORE_REGISTER, DeviceType.ADMIN_PANEL],
      },
    ],
  },
  {
    title: 'Yonetim',
    items: [
      { to: '/panel', label: 'Ozet', icon: '📊', permission: Permission.REPORT_DAILY },
      { to: '/panel/finans', label: 'Kar / Zarar', icon: '📈', permission: Permission.REPORT_FINANCE },
      { to: '/panel/giderler', label: 'Giderler', icon: '💸', permission: Permission.EXPENSE_MANAGE },
      { to: '/panel/fisler', label: 'Mali Belgeler', icon: '🧾', permission: Permission.REPORT_DAILY },
      { to: '/puantaj', label: 'Puantaj', icon: '⏱️', permission: Permission.STAFF_CLOCK },
      { to: '/panel/kullanicilar', label: 'Kullanicilar', icon: '👥', permission: Permission.USER_MANAGE },
      { to: '/panel/cihazlar', label: 'Cihazlar', icon: '🖥️', permission: Permission.DEVICE_MANAGE },
      { to: '/panel/ayarlar', label: 'Ayarlar', icon: '⚙️', permission: Permission.SETTINGS_MANAGE },
      { to: '/panel/yedek', label: 'Yedek', icon: '💾', permission: Permission.SETTINGS_MANAGE },
      { to: '/panel/kayitlar', label: 'Islem Gunlugu', icon: '📜', permission: Permission.AUDIT_VIEW },
    ],
  },
];

function useClock(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

export function Shell({ children }: { children: ReactNode }) {
  const { session, logout, can, realtime } = useAuth();
  const now = useClock();

  const okc = useQuery({
    queryKey: ['okc', 'status'],
    queryFn: () => api.get<OkcStatus>('/okc/status'),
    refetchInterval: 60_000,
  });

  const shift = useQuery({
    queryKey: ['shift', 'current'],
    queryFn: () => api.get<Shift | null>('/shifts/current'),
    refetchInterval: 60_000,
  });

  if (!session) return null;

  const visibleGroups = GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      if (item.devices && !item.devices.includes(session.device.type)) return false;
      if (item.permission && !can(item.permission)) return false;
      return true;
    }),
  })).filter((group) => group.items.length > 0);

  const okcOk = okc.data?.online === true && okc.data.paperOk;

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar__brand">
          <span>☕</span>
          <span>DENOOR</span>
        </div>
        <div className="topbar__who">
          <strong>{session.user.name}</strong>
          <span>{session.device.name}</span>
        </div>
        <div className="topbar__clock">
          <strong className="num">{now.toLocaleTimeString('tr-TR')}</strong>
          <span>
            {now.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
          </span>
        </div>
        <div className="topbar__actions">
          <button type="button" className="btn btn--ghost" onClick={logout} title="Oturumu kapat">
            🔒
          </button>
        </div>
      </header>

      <div className="body">
        <nav className="sidebar">
          {visibleGroups.map((group) => (
            <div key={group.title}>
              <div className="sidebar__group">{group.title}</div>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/panel'}
                  className={({ isActive }) => `navitem${isActive ? ' navitem--active' : ''}`}
                >
                  <span className="navitem__icon">{item.icon}</span>
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}

          {can(Permission.SHIFT_CLOSE) && (
            <NavLink to="/gun-sonu" className="navitem navitem--accent">
              <span className="navitem__icon">🧾</span>
              <span>Gun Sonu</span>
            </NavLink>
          )}
        </nav>

        <main className="main">{children}</main>
      </div>

      <footer className="statusbar">
        <span className="statusbar__item">
          <i className={`dot ${realtime === 'online' ? 'dot--ok' : 'dot--bad'}`} />
          Sunucu: {realtime === 'online' ? 'bagli' : 'baglanti yok'}
        </span>
        <span className="statusbar__item">
          <i className={`dot ${okcOk ? 'dot--ok' : okc.data?.online ? 'dot--warn' : 'dot--bad'}`} />
          Yazarkasa: {okc.data?.online ? (okc.data.paperOk ? 'hazir' : 'kagit bitti') : 'cevrimdisi'}
        </span>
        {okc.data && !okc.data.fiscal && (
          <span className="statusbar__item">
            <i className="dot dot--warn" />
            Sahte cihaz — fis mali degil
          </span>
        )}
        <span className="statusbar__item">
          <i className={`dot ${shift.data ? 'dot--ok' : 'dot--warn'}`} />
          Kasa: {shift.data ? 'acik' : 'kapali'}
        </span>
      </footer>
    </div>
  );
}
