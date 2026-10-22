import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { NavLink, Route, Routes } from 'react-router-dom';
import { FleetScreen } from './FleetScreen';
import { NewTenant } from './NewTenant';
import { PlatformLogin } from './PlatformLogin';
import { TenantDetail } from './TenantDetail';
import { platformApi, platformToken } from './platformApi';
import './platform.css';

interface PlatformUser {
  userId: string;
  name: string;
  email: string;
  role: string;
}

const ROLE_LABEL: Record<string, string> = {
  OWNER: 'Yönetici',
  SUPPORT: 'Destek',
  BILLING: 'Muhasebe',
};

/**
 * Orvia ekibinin paneli — kafe arayuzunden tamamen ayri bir agac.
 *
 * Kasa oturumuyla iliskisi yoktur: kendi anahtarini saklar, kendi girisini
 * yapar. Ayni tarayicida bir kafe kasasi acik olsa bile ikisi karismaz.
 */
export function PlatformApp() {
  const [signedIn, setSignedIn] = useState(() => platformToken.get() !== null);

  // Platform paneli kafe uygulamasiyla ayni sayfadan acilir; sekme adi Orvia olsun
  useEffect(() => {
    const onceki = document.title;
    document.title = 'Orvia Yönetim';
    return () => {
      document.title = onceki;
    };
  }, []);

  const me = useQuery({
    queryKey: ['platform', 'me'],
    queryFn: () => platformApi.get<PlatformUser>('/me'),
    enabled: signedIn,
    retry: false,
  });

  if (!signedIn || me.isError) {
    return (
      <PlatformLogin
        onSuccess={() => {
          setSignedIn(true);
          void me.refetch();
        }}
      />
    );
  }

  return (
    <div className="app app--platform">
      <header className="topbar topbar--platform">
        <div className="topbar__brand">
          <span>◈</span>
          <span>Orvia Yönetim</span>
        </div>
        <nav className="topnav">
          <NavLink to="/platform" end className={({ isActive }) => `topnav__item${isActive ? ' topnav__item--active' : ''}`}>
            Isletmeler
          </NavLink>
          <NavLink to="/platform/yeni" className={({ isActive }) => `topnav__item${isActive ? ' topnav__item--active' : ''}`}>
            Yeni kafe
          </NavLink>
        </nav>
        <div className="topbar__who">
          <strong>{me.data?.name ?? '...'}</strong>
          <span>{ROLE_LABEL[me.data?.role ?? ''] ?? me.data?.role}</span>
        </div>
        <div className="topbar__actions">
          <button
            type="button"
            className="btn btn--ghost"
            title="Cikis"
            onClick={() => {
              platformToken.clear();
              setSignedIn(false);
            }}
          >
            🔒
          </button>
        </div>
      </header>

      <main className="main main--platform">
        <Routes>
          <Route path="/" element={<FleetScreen />} />
          <Route path="/yeni" element={<NewTenant />} />
          <Route path="/kafe/:id" element={<TenantDetail />} />
        </Routes>
      </main>
    </div>
  );
}
