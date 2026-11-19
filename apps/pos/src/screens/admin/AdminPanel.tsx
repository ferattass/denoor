import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Permission, formatTRY } from '@denoor/shared';
import { useAuth } from '../../app/providers';
import { api } from '../../lib/api';
import type { DashboardReport } from '../../lib/types';
import { OpenTablesLive } from './OpenTablesLive';
import { OrderList } from './OrderList';

/**
 * Yonetim panosunun giris ekrani.
 *
 * Isletme sahibi girince ilk bunu gorur: uc birim (magaza, kafe, mutfak) icin
 * birer kutu. Her kutu DEKOR degil, o birimin bugunku bir rakamini tasir —
 * "bugun ne oldu" sorusunun cevabi tiklamadan once goruntude durur.
 */
const StoreIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 9l1.5-5h15L21 9" />
    <path d="M3 9v11h18V9" />
    <path d="M3 9a2.5 2.5 0 005 0 2.5 2.5 0 005 0 2.5 2.5 0 005 0 2.5 2.5 0 004 0" />
    <path d="M9 20v-6h6v6" />
  </svg>
);

const CafeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 8h13v5a5 5 0 01-5 5H9a5 5 0 01-5-5V8z" />
    <path d="M17 9h2.5a2.5 2.5 0 010 5H17" />
    <path d="M8 2.5c-.6.8-.6 1.7 0 2.5M12 2.5c-.6.8-.6 1.7 0 2.5" />
    <path d="M3 21h16" />
  </svg>
);

const KitchenIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6 11h12v6a3 3 0 01-3 3H9a3 3 0 01-3-3v-6z" />
    <path d="M4 11h16" />
    <path d="M8 11V8a4 4 0 018 0v3" />
    <path d="M12 4V2.5" />
  </svg>
);

export function AdminPanel() {
  const { session, can } = useAuth();
  // Kasada oturan kisi yalnizca kendi tarafinin kutusunu gorur: magaza
  // tezgahinda kafe ve mutfak kutusu cikmaz. Yonetim hepsini gorur.
  const kafeGorur = can(Permission.REPORT_CAFE);
  const magazaGorur = can(Permission.STORE_COUNT);

  const dashboard = useQuery({
    queryKey: ['reports', 'dashboard'],
    queryFn: () => api.get<DashboardReport>('/reports/dashboard'),
  });

  const today = dashboard.data?.today;
  const critical = dashboard.data?.attention.criticalStock ?? 0;

  return (
    <div className="content">
      <div className="page-head">
        <div>
          <h1>Merhaba, {session?.user.name}</h1>
          <p style={{ color: 'var(--text-muted)', margin: '2px 0 0' }}>
            İşletmenin bugünkü durumu. Ayrıntı için bir birim seçin.
          </p>
        </div>
        {dashboard.isFetching && <span className="badge badge--navy">yenileniyor</span>}
      </div>

      <div className="tiles">
        {magazaGorur && (
        <Link to="/panel/magaza-takibi" className="tile tile--store">
          <div className="tile__head">
            <span className="tile__icon">
              <StoreIcon />
            </span>
            <h2 className="tile__title">Mağaza</h2>
          </div>
          <p className="tile__desc">Satışlar, ürün ve beden durumu, ciro.</p>
          <div className="tile__foot">
            <div className="tile__metric">
              <b>{formatTRY(today?.storeRevenue ?? 0)}</b>
              <span>Bugün</span>
            </div>
            <span className="tile__go">Takibi aç →</span>
          </div>
        </Link>
        )}

        {kafeGorur && (
        <Link to="/panel/kafe-takibi" className="tile tile--cafe">
          <div className="tile__head">
            <span className="tile__icon">
              <CafeIcon />
            </span>
            <h2 className="tile__title">Kafe</h2>
          </div>
          <p className="tile__desc">Adisyonlar, masalar, saatlik yoğunluk, tahsilat.</p>
          <div className="tile__foot">
            <div className="tile__metric">
              <b>{formatTRY(today?.cafeRevenue ?? 0)}</b>
              <span>{today?.orders ?? 0} adisyon</span>
            </div>
            <span className="tile__go">Takibi aç →</span>
          </div>
        </Link>
        )}

        {kafeGorur && (
        <Link to="/panel/mutfak-takibi" className="tile tile--kitchen">
          <div className="tile__head">
            <span className="tile__icon">
              <KitchenIcon />
            </span>
            <h2 className="tile__title">Mutfak</h2>
          </div>
          <p className="tile__desc">Stok girişleri, fireler, kritik malzemeler.</p>
          <div className="tile__foot">
            <div className="tile__metric">
              <b style={{ color: critical > 0 ? 'var(--red)' : undefined }}>{critical}</b>
              <span>Kritik malzeme</span>
            </div>
            <span className="tile__go">Takibi aç →</span>
          </div>
        </Link>
        )}
      </div>

      {/* Masalarda su an ne var + bugunun siparisleri icerikleriyle */}
      {kafeGorur && <OpenTablesLive />}
      <OrderList kafeGorur={kafeGorur} magazaGorur={magazaGorur} />
    </div>
  );
}
