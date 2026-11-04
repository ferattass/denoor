import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { formatTRY } from '@denoor/shared';
import { PaymentMethodCard } from '../../components/PaymentMethodCard';
import { api } from '../../lib/api';
import type { DashboardReport, StockValue, StoreProductRow } from '../../lib/types';

/**
 * Magaza Takibi — isletme sahibinin ust kat perakendeyi tek ekrandan gormesi.
 *
 * Bu ekran YALNIZCA OKUR; satis/iade kasada yapilir. Sahibin sorulari:
 * "bugun ne sattim, deponun degeri ne, hangi bedenler bitmek uzere,
 * hangi urunler hic kalmadi". Hepsi mevcut rapor uclarindan beslenir;
 * kasadaki rakamla ayni kaynak, iki ekran farkli sey soylemez.
 */
export function StoreTracking() {
  const dashboard = useQuery({
    queryKey: ['reports', 'dashboard'],
    queryFn: () => api.get<DashboardReport>('/reports/dashboard'),
  });
  const stockValue = useQuery({
    queryKey: ['reports', 'stock-value'],
    queryFn: () => api.get<StockValue>('/reports/stock-value'),
  });
  const products = useQuery({
    queryKey: ['store', 'stock'],
    queryFn: () => api.get<StoreProductRow[]>('/store/stock'),
  });

  const today = dashboard.data?.today;

  // Bedene kadar in: hangi varyant kritik (kalan <= 0 veya isaretli), hangi
  // urun tamamen tukendi. Sahibin "neyi siparis etmeliyim" karari burada.
  const { critical, outOfStock, totalUnits, catalog } = useMemo(() => {
    const rows = products.data ?? [];
    const critical: Array<{ product: string; label: string; stock: number }> = [];
    let outOfStock = 0;
    let totalUnits = 0;
    for (const product of rows) {
      totalUnits += product.totalStock;
      if (product.totalStock <= 0) outOfStock += 1;
      for (const variant of product.variants) {
        if (variant.critical) {
          critical.push({
            product: product.name,
            label: [variant.size, variant.color].filter(Boolean).join(' · ') || 'Tek',
            stock: variant.stock,
          });
        }
      }
    }
    critical.sort((a, b) => a.stock - b.stock);
    return { critical, outOfStock, totalUnits, catalog: rows.length };
  }, [products.data]);

  return (
    <div className="content">
      <div className="page-head">
        <div>
          <h1>🏬 Mağaza Takibi</h1>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>
            <Link to="/panel" style={{ color: 'var(--text-muted)' }}>
              ← Panele dön
            </Link>
          </p>
        </div>
        {(dashboard.isFetching || products.isFetching) && (
          <span className="badge badge--navy">yenileniyor</span>
        )}
      </div>

      <div className="stat-grid">
        <div className="stat">
          <div className="stat__label">Bugün mağaza cirosu</div>
          <div className="stat__value">{formatTRY(today?.storeRevenue ?? 0)}</div>
          <div className="stat__hint">Kafe dahil toplam {formatTRY(today?.revenue ?? 0)}</div>
        </div>
        <div className="stat">
          <div className="stat__label">Depodaki mal değeri</div>
          <div className="stat__value" style={{ fontSize: 22 }}>
            {formatTRY(stockValue.data?.storeValue ?? 0)}
          </div>
          <div className="stat__hint">{stockValue.data?.storeUnits ?? totalUnits} adet ürün</div>
        </div>
        <div className="stat">
          <div className="stat__label">Biten ürün</div>
          <div className="stat__value" style={{ color: outOfStock > 0 ? 'var(--red)' : 'var(--green-mid)' }}>
            {outOfStock}
          </div>
          <div className="stat__hint">{catalog} üründen stoğu sıfır olan</div>
        </div>
        <div className="stat">
          <div className="stat__label">Kritik beden</div>
          <div className="stat__value" style={{ color: critical.length > 0 ? 'var(--orange-dark)' : 'var(--green-mid)' }}>
            {critical.length}
          </div>
          <div className="stat__hint">Azalan / biten varyant</div>
        </div>
      </div>

      <div className="cards-2">
        <PaymentMethodCard
          rows={dashboard.data?.byPaymentMethodChannel?.store ?? []}
          onAccount={today?.storeOnAccount}
        />
      </div>

      <div className="cards-2">
        <div className="card card__body">
          <p className="section-title">Bitmek üzere olan bedenler</p>
          {products.isLoading ? (
            <div className="empty">Yükleniyor...</div>
          ) : critical.length === 0 ? (
            <div className="empty">Tüm bedenler yeterli seviyede</div>
          ) : (
            critical.slice(0, 20).map((row, index) => (
              <div className="kv" key={`${row.product}-${row.label}-${index}`}>
                <span>
                  {row.product}
                  <span style={{ color: 'var(--text-muted)' }}> · {row.label}</span>
                </span>
                <span className="num" style={{ color: row.stock <= 0 ? 'var(--red)' : 'var(--orange-dark)' }}>
                  {row.stock} adet
                </span>
              </div>
            ))
          )}
        </div>

        <div className="card card__body">
          <p className="section-title">En çok satan mağaza ürünleri (bugün)</p>
          {(today?.orders ?? 0) === 0 && (dashboard.data?.topProducts.length ?? 0) === 0 ? (
            <div className="empty">Bugün mağaza satışı yok</div>
          ) : (
            (dashboard.data?.topProducts ?? []).slice(0, 12).map((row) => (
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

      <div className="card card__body">
        <p className="section-title">Ürün kataloğu ve toplam stok</p>
        {products.isLoading ? (
          <div className="empty">Yükleniyor...</div>
        ) : (products.data ?? []).length === 0 ? (
          <div className="empty">Mağaza ürünü tanımlı değil</div>
        ) : (
          [...(products.data ?? [])]
            .sort((a, b) => a.totalStock - b.totalStock)
            .map((product) => (
              <div className="kv" key={product.id}>
                <span>
                  {product.name}
                  {product.category && (
                    <span style={{ color: 'var(--text-muted)' }}> · {product.category}</span>
                  )}
                </span>
                <span
                  className="num"
                  style={{ color: product.totalStock <= 0 ? 'var(--red)' : 'var(--text)' }}
                >
                  {product.totalStock} adet
                </span>
              </div>
            ))
        )}
      </div>
    </div>
  );
}
