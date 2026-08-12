import { useQuery } from '@tanstack/react-query';
import { formatTRY } from '@denoor/shared';
import { BarChart } from '../../components/BarChart';
import { RangeFilter, useRange } from '../../components/RangeFilter';
import { api } from '../../lib/api';
import type { FinanceReport, HourlyPoint, RevenuePoint, TopProduct } from '../../lib/types';

/**
 * Kar / zarar ekrani.
 *
 * Kar burada "ciro - gider - malzeme maliyeti" olarak gosterilir; kasa
 * ekranindaki ciro ile ayni kaynaktan (kapanmis satislar) beslenir, boylece
 * iki ekran farkli rakam soylemez. Yalnizca REPORT_FINANCE yetkisi olan
 * gorur — varsayilan olarak isletme sahibi.
 */
const lira = (kurus: number): string =>
  `${Math.round(kurus / 100).toLocaleString('tr-TR')}₺`;

export function AdminFinance() {
  const { preset, range, choose, edit, query } = useRange('ay');

  const finance = useQuery({
    queryKey: ['reports', 'finance', query],
    queryFn: () => api.get<FinanceReport>(`/reports/finance?${query}`),
  });
  const series = useQuery({
    queryKey: ['reports', 'revenue-series', query],
    queryFn: () => api.get<RevenuePoint[]>(`/reports/revenue-series?${query}`),
  });
  const hourly = useQuery({
    queryKey: ['reports', 'hourly', query],
    queryFn: () => api.get<HourlyPoint[]>(`/reports/hourly?${query}`),
  });
  const top = useQuery({
    queryKey: ['reports', 'top-products', query],
    queryFn: () => api.get<TopProduct[]>(`/reports/top-products?${query}&limit=10`),
  });
  const stock = useQuery({
    queryKey: ['reports', 'stock-value'],
    queryFn: () => api.get<{ kitchenValue: number; storeValue: number; total: number }>('/reports/stock-value'),
  });

  const data = finance.data;
  const profit = data?.profit ?? 0;

  const dayBars = (series.data ?? []).map((point) => ({
    label: new Date(point.day).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' }),
    value: point.cafe + point.store,
    hint: `${new Date(point.day).toLocaleDateString('tr-TR')} — kafe ${formatTRY(point.cafe)}, magaza ${formatTRY(point.store)}`,
  }));

  // Tek saatte satis olsa bile gunun tamami cizilir; yoksa tek sutun butun
  // genisligi kaplar ve "yogunluk" hissi kaybolur.
  const hours = hourly.data ?? [];
  const first = Math.min(8, ...hours.map((point) => point.hour));
  const last = Math.max(23, ...hours.map((point) => point.hour));
  const hourBars = Array.from({ length: last - first + 1 }, (_, index) => {
    const hour = first + index;
    const point = hours.find((item) => item.hour === hour);
    return {
      label: String(hour).padStart(2, '0'),
      value: point?.revenue ?? 0,
      hint: `${hour}:00 — ${point?.orders ?? 0} adisyon, ${formatTRY(point?.revenue ?? 0)}`,
    };
  });

  return (
    <div className="content">
      <div className="page-head">
        <h1>Kar / Zarar</h1>
        {finance.isFetching && <span className="badge badge--navy">yenileniyor</span>}
      </div>

      <RangeFilter preset={preset} range={range} onChoose={choose} onEdit={edit} />

      <div className="stat-grid">
        <div className="stat">
          <div className="stat__label">Ciro</div>
          <div className="stat__value">{formatTRY(data?.revenue.total ?? 0)}</div>
          <div className="stat__hint">
            Kafe {formatTRY(data?.revenue.cafe ?? 0)} · Magaza {formatTRY(data?.revenue.store ?? 0)}
          </div>
        </div>
        <div className="stat">
          <div className="stat__label">Gider</div>
          <div className="stat__value">{formatTRY(data?.expenses.total ?? 0)}</div>
          <div className="stat__hint">{data?.expenses.byCategory.length ?? 0} kategori</div>
        </div>
        <div className="stat">
          <div className="stat__label">Malzeme maliyeti</div>
          <div className="stat__value">{formatTRY(data?.materialCost ?? 0)}</div>
          <div className="stat__hint">Tuketilen + zayi olan</div>
        </div>
        <div className="stat">
          <div className="stat__label">Kar</div>
          <div className="stat__value" style={{ color: profit < 0 ? 'var(--red)' : 'var(--green-mid)' }}>
            {formatTRY(profit)}
          </div>
          <div className="stat__hint">Ciro − gider − malzeme</div>
        </div>
        <div className="stat">
          <div className="stat__label">Depodaki mal</div>
          {/* Depo degeri alti haneyi asabilir; kartta tasmasin */}
          <div className="stat__value" style={{ fontSize: 22 }}>
            {formatTRY(stock.data?.total ?? 0)}
          </div>
          <div className="stat__hint">
            Mutfak {formatTRY(stock.data?.kitchenValue ?? 0)} · Magaza {formatTRY(stock.data?.storeValue ?? 0)}
          </div>
        </div>
        <div className="stat">
          <div className="stat__label">KDV</div>
          <div className="stat__value">{formatTRY(data?.revenue.vat ?? 0)}</div>
          <div className="stat__hint">Matrah {formatTRY(data?.revenue.net ?? 0)}</div>
        </div>
      </div>

      <div className="cards-2">
        <div className="card card__body">
          <p className="section-title">Gunluk ciro</p>
          <BarChart bars={dayBars} format={lira} />
        </div>
        <div className="card card__body">
          <p className="section-title">Saatlik yogunluk</p>
          <BarChart bars={hourBars} format={lira} tone="navy" emptyText="Bu aralikta kapanmis adisyon yok" />
        </div>
      </div>

      <div className="cards-2">
        <div className="card card__body">
          <p className="section-title">Giderler</p>
          {(data?.expenses.byCategory ?? []).length === 0 ? (
            <div className="empty">Gider girilmemis</div>
          ) : (
            [...(data?.expenses.byCategory ?? [])]
              .sort((a, b) => b.amount - a.amount)
              .map((row) => (
                <div className="kv" key={row.category}>
                  <span>{row.category}</span>
                  <span className="num">{formatTRY(row.amount)}</span>
                </div>
              ))
          )}
        </div>

        <div className="card card__body">
          <p className="section-title">En cok satanlar</p>
          {(top.data ?? []).length === 0 ? (
            <div className="empty">Satis yok</div>
          ) : (
            (top.data ?? []).map((row) => (
              <div className="kv" key={row.name}>
                <span>
                  {row.name}
                  <span style={{ color: 'var(--text-muted)' }}> · {row.quantity.toLocaleString('tr-TR')} adet</span>
                </span>
                <span className="num">{formatTRY(row.revenue)}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
