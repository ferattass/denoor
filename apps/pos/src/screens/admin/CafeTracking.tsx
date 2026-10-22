import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { formatTRY } from '@denoor/shared';
import { BarChart } from '../../components/BarChart';
import { api } from '../../lib/api';
import type { DashboardReport, StaffPerfRow, TableReport } from '../../lib/types';

/**
 * Kafe Takibi — sahibin alt kat kafeyi tek ekrandan gormesi.
 *
 * "Bugun kac adisyon, ne kadar ciro, hangi saat yogun, hangi masa calisiyor,
 * personel ne kadar iskonto/ikram yapmis (kacak kontrolu)". Masa ve personel
 * dokumu ayni panelde ayri raporlar olarak da var; burasi ozet gorunumdur.
 */
const lira = (kurus: number): string => `${Math.round(kurus / 100).toLocaleString('tr-TR')}₺`;

const PAYMENT_LABEL: Record<string, string> = {
  CASH: 'Nakit',
  CARD: 'Kart',
  MEAL_CARD: 'Yemek kartı',
  ON_ACCOUNT: 'Açık hesap',
};

export function CafeTracking() {
  const dashboard = useQuery({
    queryKey: ['reports', 'dashboard'],
    queryFn: () => api.get<DashboardReport>('/reports/dashboard'),
  });
  const tables = useQuery({
    queryKey: ['reports', 'tables'],
    queryFn: () => api.get<TableReport>('/reports/tables'),
  });
  const staff = useQuery({
    queryKey: ['reports', 'staff-performance'],
    queryFn: () => api.get<StaffPerfRow[]>('/reports/staff-performance'),
  });

  const today = dashboard.data?.today;
  const hours = dashboard.data?.hourly ?? [];
  const first = Math.min(8, ...hours.map((point) => point.hour));
  const last = Math.max(22, ...hours.map((point) => point.hour));
  const hourBars = Array.from({ length: last - first + 1 }, (_, index) => {
    const hour = first + index;
    const point = hours.find((item) => item.hour === hour);
    return {
      label: String(hour).padStart(2, '0'),
      value: point?.revenue ?? 0,
      hint: `${hour}:00 — ${point?.orders ?? 0} adisyon, ${formatTRY(point?.revenue ?? 0)}`,
    };
  });

  const activeTables = (tables.data?.tables ?? [])
    .filter((row) => row.visits > 0)
    .sort((a, b) => b.revenue - a.revenue);

  return (
    <div className="content">
      <div className="page-head">
        <div>
          <h1>☕ Kafe Takibi</h1>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>
            <Link to="/panel" style={{ color: 'var(--text-muted)' }}>
              ← Panele dön
            </Link>
          </p>
        </div>
        {dashboard.isFetching && <span className="badge badge--navy">yenileniyor</span>}
      </div>

      <div className="stat-grid">
        <div className="stat">
          <div className="stat__label">Bugün kafe cirosu</div>
          <div className="stat__value">{formatTRY(today?.cafeRevenue ?? 0)}</div>
          <div className="stat__hint">Toplam {formatTRY(today?.revenue ?? 0)}</div>
        </div>
        <div className="stat">
          <div className="stat__label">Adisyon</div>
          <div className="stat__value">{today?.orders ?? 0}</div>
          <div className="stat__hint">{today?.guests ?? 0} misafir</div>
        </div>
        <div className="stat">
          <div className="stat__label">Ortalama adisyon</div>
          <div className="stat__value">{formatTRY(today?.avgTicket ?? 0)}</div>
          <div className="stat__hint">Kişi başı ortalama</div>
        </div>
        <div className="stat">
          <div className="stat__label">İskonto + ikram</div>
          <div className="stat__value" style={{ color: (today?.discounts ?? 0) + (today?.treats ?? 0) > 0 ? 'var(--orange-dark)' : 'var(--text)' }}>
            {formatTRY((today?.discounts ?? 0) + (today?.treats ?? 0))}
          </div>
          <div className="stat__hint">
            İskonto {formatTRY(today?.discounts ?? 0)} · İkram {formatTRY(today?.treats ?? 0)}
          </div>
        </div>
        <div className="stat">
          <div className="stat__label">Açık adisyon</div>
          <div className="stat__value">{dashboard.data?.attention.openOrders ?? 0}</div>
          <div className="stat__hint">Şu an masada</div>
        </div>
      </div>

      <div className="card card__body">
        <p className="section-title">Saatlik yoğunluk</p>
        <BarChart bars={hourBars} format={lira} tone="navy" emptyText="Bugün kapanmış adisyon yok" />
      </div>

      <div className="cards-2">
        <div className="card card__body">
          <p className="section-title">Çalışan masalar</p>
          {tables.isLoading ? (
            <div className="empty">Yükleniyor...</div>
          ) : activeTables.length === 0 ? (
            <div className="empty">Bugün henüz masa açılmadı</div>
          ) : (
            activeTables.slice(0, 15).map((row) => (
              <div className="kv" key={row.tableId}>
                <span>
                  {row.areaName ? `${row.areaName} · ` : ''}
                  {row.tableName}
                  <span style={{ color: 'var(--text-muted)' }}> · {row.visits} kez</span>
                </span>
                <span className="num">{formatTRY(row.revenue)}</span>
              </div>
            ))
          )}
        </div>

        <div className="card card__body">
          <p className="section-title">Ödeme yöntemi</p>
          {(dashboard.data?.byPaymentMethod ?? []).length === 0 ? (
            <div className="empty">Bugün tahsilat yok</div>
          ) : (
            (dashboard.data?.byPaymentMethod ?? []).map((row) => (
              <div className="kv" key={row.method}>
                <span>
                  {PAYMENT_LABEL[row.method] ?? row.method}
                  <span style={{ color: 'var(--text-muted)' }}> · {row.count} işlem</span>
                </span>
                <span className="num">{formatTRY(row.amount)}</span>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="card card__body">
        <p className="section-title">Personel performansı (bu ay)</p>
        {staff.isLoading ? (
          <div className="empty">Yükleniyor...</div>
        ) : (staff.data ?? []).length === 0 ? (
          <div className="empty">Bu dönemde kapanmış adisyon yok</div>
        ) : (
          (staff.data ?? []).map((row) => (
            <div className="kv" key={row.userId}>
              <span>
                {row.userName}
                <span style={{ color: 'var(--text-muted)' }}> · {row.orders} adisyon</span>
                {row.givenAwayPercent > 0 && (
                  <span style={{ color: row.givenAwayPercent >= 10 ? 'var(--red)' : 'var(--orange-dark)' }}>
                    {' '}
                    · %{row.givenAwayPercent} iskonto/ikram
                  </span>
                )}
              </span>
              <span className="num">{formatTRY(row.revenue)}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
