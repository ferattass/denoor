import { useQuery } from '@tanstack/react-query';
import { Permission, formatTRY } from '@denoor/shared';
import { useAuth } from '../../app/providers';
import { api } from '../../lib/api';
import type { DailyReport } from '../../lib/types';

interface TopProduct {
  name: string;
  quantity: number;
  revenue: number;
  orders: number;
}

interface PendingDocument {
  id: string;
  state: string;
  total: number;
  createdAt: string;
  order: { code: string } | null;
  createdBy: { name: string };
}

const METHOD_LABEL: Record<string, string> = {
  CASH: 'Nakit',
  CARD: 'Kredi Karti',
  MEAL_CARD: 'Yemek Karti',
  TRANSFER: 'Havale',
};

export function AdminPanel() {
  const { can } = useAuth();

  const daily = useQuery({
    queryKey: ['reports', 'daily'],
    queryFn: () => api.get<DailyReport>('/reports/daily'),
    refetchInterval: 60_000,
  });

  const top = useQuery({
    queryKey: ['reports', 'top'],
    queryFn: () => api.get<TopProduct[]>('/reports/top-products?limit=8'),
  });

  const stockValue = useQuery({
    queryKey: ['reports', 'stock-value'],
    queryFn: () => api.get<{ kitchenValue: number; storeValue: number; total: number; storeUnits: number }>(
      '/reports/stock-value',
    ),
    enabled: can(Permission.REPORT_FINANCE),
  });

  const pending = useQuery({
    queryKey: ['payments', 'pending'],
    queryFn: () => api.get<PendingDocument[]>('/payments/pending'),
    refetchInterval: 60_000,
  });

  const critical = useQuery({
    queryKey: ['inventory', 'critical'],
    queryFn: () => api.get<Array<{ id: string; name: string; currentQty: string; unit: string }>>(
      '/inventory/critical',
    ),
  });

  const report = daily.data;

  return (
    <div className="content">
      <div className="page-head">
        <h1>Gunluk Ozet</h1>
        <span className="badge">{new Date().toLocaleDateString('tr-TR')}</span>
      </div>

      <div className="stat-grid">
        <div className="stat">
          <div className="stat__label">Toplam Ciro</div>
          <div className="stat__value">{formatTRY(report?.revenue.total ?? 0)}</div>
          <div className="stat__hint">
            Kafe {formatTRY(report?.revenue.cafe ?? 0)} · Magaza {formatTRY(report?.revenue.store ?? 0)}
          </div>
        </div>
        <div className="stat">
          <div className="stat__label">Satis Adedi</div>
          <div className="stat__value">
            {(report?.counts.cafeOrders ?? 0) + (report?.counts.storeSales ?? 0)}
          </div>
          <div className="stat__hint">{report?.counts.openOrders ?? 0} acik adisyon</div>
        </div>
        <div className="stat">
          <div className="stat__label">Gider</div>
          <div className="stat__value">{formatTRY(report?.expenses ?? 0)}</div>
        </div>
        {can(Permission.REPORT_FINANCE) && (
          <div className="stat">
            <div className="stat__label">Kaba Kar</div>
            <div className="stat__value">{formatTRY(report?.grossProfit ?? 0)}</div>
            <div className="stat__hint">Ciro - gider</div>
          </div>
        )}
        {can(Permission.REPORT_FINANCE) && stockValue.data && (
          <div className="stat">
            <div className="stat__label">Stok Degeri</div>
            <div className="stat__value">{formatTRY(stockValue.data.total)}</div>
            <div className="stat__hint">
              Mutfak {formatTRY(stockValue.data.kitchenValue)} · magaza {stockValue.data.storeUnits} adet
            </div>
          </div>
        )}
        <div className="stat">
          <div className="stat__label">Iskonto + Ikram</div>
          <div className="stat__value">
            {formatTRY((report?.discounts ?? 0) + (report?.treats ?? 0))}
          </div>
        </div>
      </div>

      {(pending.data ?? []).length > 0 && (
        <>
          <div className="section-title">Fisi bekleyen odemeler</div>
          <table className="table" style={{ marginBottom: 18 }}>
            <thead>
              <tr>
                <th>Adisyon</th>
                <th>Kasiyer</th>
                <th>Durum</th>
                <th className="num">Tutar</th>
              </tr>
            </thead>
            <tbody>
              {(pending.data ?? []).map((document) => (
                <tr key={document.id}>
                  <td>{document.order?.code ?? 'Magaza'}</td>
                  <td>{document.createdBy.name}</td>
                  <td>
                    <span className="badge badge--warn">
                      {document.state === 'OFFLINE' ? 'Yazarkasa cevrimdisiydi' : document.state}
                    </span>
                  </td>
                  <td className="num">{formatTRY(document.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {(critical.data ?? []).length > 0 && (
        <>
          <div className="section-title">Kritik stok</div>
          <div className="chiprow" style={{ marginBottom: 18 }}>
            {(critical.data ?? []).map((item) => (
              <span key={item.id} className="chip" style={{ borderColor: 'var(--red)' }}>
                {item.name}: {Number(item.currentQty)}
              </span>
            ))}
          </div>
        </>
      )}

      <div className="section-title">Odeme turune gore</div>
      <table className="table" style={{ marginBottom: 18, maxWidth: 520 }}>
        <thead>
          <tr>
            <th>Tur</th>
            <th className="num">Adet</th>
            <th className="num">Tutar</th>
          </tr>
        </thead>
        <tbody>
          {(report?.byPaymentMethod ?? []).map((row) => (
            <tr key={row.method}>
              <td>{METHOD_LABEL[row.method] ?? row.method}</td>
              <td className="num">{row.count}</td>
              <td className="num">{formatTRY(row.amount)}</td>
            </tr>
          ))}
          {(report?.byPaymentMethod ?? []).length === 0 && (
            <tr>
              <td colSpan={3} style={{ color: 'var(--text-muted)' }}>
                Bugun odeme yok
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="section-title">En cok satanlar (son 30 gun)</div>
      <table className="table">
        <thead>
          <tr>
            <th>Urun</th>
            <th className="num">Adet</th>
            <th className="num">Ciro</th>
          </tr>
        </thead>
        <tbody>
          {(top.data ?? []).map((row) => (
            <tr key={row.name}>
              <td>{row.name}</td>
              <td className="num">{row.quantity}</td>
              <td className="num">{formatTRY(row.revenue)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
