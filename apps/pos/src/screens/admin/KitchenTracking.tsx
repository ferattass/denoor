import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { formatTRY } from '@denoor/shared';
import { api } from '../../lib/api';
import type { Ingredient, StockMoveRow, StockValue } from '../../lib/types';

/**
 * Mutfak Takibi — sahibin mutfak stogunu ve "kim ne girdi/dustu" izini
 * gormesi. Malzeme sayimi ve mal kabul mutfak telefonunda yapilir; burasi
 * sahibin denetim ekrani: kritik malzeme, depo degeri, son hareketler.
 */
const MOVE_LABEL: Record<StockMoveRow['type'], { text: string; tone: string }> = {
  PURCHASE: { text: 'Mal kabul', tone: 'var(--green-mid)' },
  CONSUMPTION: { text: 'Tüketim', tone: 'var(--text-muted)' },
  WASTE: { text: 'Fire', tone: 'var(--red)' },
  COUNT_ADJUST: { text: 'Sayım düzeltme', tone: 'var(--orange-dark)' },
  SALE: { text: 'Satış', tone: 'var(--text-muted)' },
  RETURN: { text: 'İade', tone: 'var(--green-mid)' },
  TRANSFER: { text: 'Transfer', tone: 'var(--navy)' },
};

function fmtQty(value: string): string {
  const num = Number(value);
  if (Number.isNaN(num)) return value;
  return num.toLocaleString('tr-TR', { maximumFractionDigits: 3 });
}

export function KitchenTracking() {
  const ingredients = useQuery({
    queryKey: ['inventory', 'list'],
    queryFn: () => api.get<Ingredient[]>('/inventory'),
  });
  const stockValue = useQuery({
    queryKey: ['reports', 'stock-value'],
    queryFn: () => api.get<StockValue>('/reports/stock-value'),
  });
  const history = useQuery({
    queryKey: ['inventory', 'history'],
    queryFn: () => api.get<StockMoveRow[]>('/inventory/history?limit=40'),
  });

  const { critical, consumables } = useMemo(() => {
    const rows = ingredients.data ?? [];
    const critical = rows
      .filter((row) => Number(row.currentQty) <= Number(row.criticalQty))
      .sort((a, b) => Number(a.currentQty) - Number(b.currentQty));
    const consumables = rows.filter((row) => row.kind === 'CONSUMABLE').length;
    return { critical, consumables };
  }, [ingredients.data]);

  return (
    <div className="content">
      <div className="page-head">
        <div>
          <h1>🍳 Mutfak Takibi</h1>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>
            <Link to="/panel" style={{ color: 'var(--text-muted)' }}>
              ← Panele dön
            </Link>
          </p>
        </div>
        {(ingredients.isFetching || history.isFetching) && (
          <span className="badge badge--navy">yenileniyor</span>
        )}
      </div>

      <div className="stat-grid">
        <div className="stat">
          <div className="stat__label">Mutfak deposu değeri</div>
          <div className="stat__value" style={{ fontSize: 22 }}>
            {formatTRY(stockValue.data?.kitchenValue ?? 0)}
          </div>
          <div className="stat__hint">{consumables} tüketilen malzeme</div>
        </div>
        <div className="stat">
          <div className="stat__label">Kritik malzeme</div>
          <div className="stat__value" style={{ color: critical.length > 0 ? 'var(--red)' : 'var(--green-mid)' }}>
            {critical.length}
          </div>
          <div className="stat__hint">Kritik seviyenin altında</div>
        </div>
        <div className="stat">
          <div className="stat__label">Toplam kalem</div>
          <div className="stat__value">{(ingredients.data ?? []).length}</div>
          <div className="stat__hint">Malzeme + demirbaş</div>
        </div>
      </div>

      <div className="cards-2">
        <div className="card card__body">
          <p className="section-title">Bitmek üzere olan malzemeler</p>
          {ingredients.isLoading ? (
            <div className="empty">Yükleniyor...</div>
          ) : critical.length === 0 ? (
            <div className="empty">Tüm malzemeler yeterli seviyede</div>
          ) : (
            critical.map((row) => (
              <div className="kv" key={row.id}>
                <span>
                  {row.name}
                  <span style={{ color: 'var(--text-muted)' }}> · kritik {fmtQty(row.criticalQty)} {row.unit}</span>
                </span>
                <span
                  className="num"
                  style={{ color: Number(row.currentQty) <= 0 ? 'var(--red)' : 'var(--orange-dark)' }}
                >
                  {fmtQty(row.currentQty)} {row.unit}
                </span>
              </div>
            ))
          )}
        </div>

        <div className="card card__body">
          <p className="section-title">Tüm malzeme durumu</p>
          {ingredients.isLoading ? (
            <div className="empty">Yükleniyor...</div>
          ) : (ingredients.data ?? []).length === 0 ? (
            <div className="empty">Malzeme tanımlı değil</div>
          ) : (
            [...(ingredients.data ?? [])]
              .sort((a, b) => Number(a.currentQty) - Number(b.currentQty))
              .map((row) => {
                const low = Number(row.currentQty) <= Number(row.criticalQty);
                return (
                  <div className="kv" key={row.id}>
                    <span>
                      {row.name}
                      <span style={{ color: 'var(--text-muted)' }}>
                        {' '}
                        · {row.kind === 'EQUIPMENT' ? 'demirbaş' : 'malzeme'}
                      </span>
                    </span>
                    <span className="num" style={{ color: low ? 'var(--orange-dark)' : 'var(--text)' }}>
                      {fmtQty(row.currentQty)} {row.unit}
                    </span>
                  </div>
                );
              })
          )}
        </div>
      </div>

      <div className="card card__body">
        <p className="section-title">Son stok hareketleri — kim, ne, ne kadar</p>
        {history.isLoading ? (
          <div className="empty">Yükleniyor...</div>
        ) : (history.data ?? []).length === 0 ? (
          <div className="empty">Henüz stok hareketi yok</div>
        ) : (
          (history.data ?? []).map((move) => {
            const meta = MOVE_LABEL[move.type];
            const qty = Number(move.quantity);
            return (
              <div className="kv" key={move.id}>
                <span>
                  <span style={{ color: meta.tone, fontWeight: 700 }}>{meta.text}</span>
                  {' · '}
                  {move.ingredient.name}
                  <span style={{ color: 'var(--text-muted)' }}>
                    {' '}
                    · {move.createdBy?.name ?? 'sistem'} ·{' '}
                    {new Date(move.createdAt).toLocaleString('tr-TR', {
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </span>
                <span className="num" style={{ color: qty < 0 ? 'var(--red)' : 'var(--green-mid)' }}>
                  {qty > 0 ? '+' : ''}
                  {fmtQty(move.quantity)} {move.ingredient.unit}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
