import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Permission, formatTRY } from '@denoor/shared';
import { useAuth, useToast } from '../../app/providers';
import { Modal } from '../../components/Modal';
import { ApiError, api } from '../../lib/api';
import type { StoreProductRow } from '../../lib/types';

/**
 * Stok matrisi.
 *
 * Beden satir, renk sutun. Kritik stoktaki hucre kirmizi olur — hangi
 * bedenin bittigi tek bakista gorunur, siparis buna gore verilir.
 */
export function StoreStock() {
  const client = useQueryClient();
  const toast = useToast();
  const { can } = useAuth();
  const [adjust, setAdjust] = useState<{ variantId: string; label: string; stock: number } | null>(null);
  const [delta, setDelta] = useState('1');
  const [note, setNote] = useState('');

  const products = useQuery({
    queryKey: ['store-stock'],
    queryFn: () => api.get<StoreProductRow[]>('/store/stock'),
  });

  const save = useMutation({
    mutationFn: () =>
      api.post('/store/stock/adjust', {
        variantId: adjust!.variantId,
        quantity: Number(delta),
        note,
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['store-stock'] });
      toast.show('Stok guncellendi', 'success');
      setAdjust(null);
      setNote('');
      setDelta('1');
    },
    onError: (error) =>
      toast.show(error instanceof ApiError ? error.message : 'Guncellenemedi', 'error'),
  });

  const list = products.data ?? [];
  const totalUnits = list.reduce((sum, product) => sum + product.totalStock, 0);

  return (
    <div className="content">
      <div className="page-head">
        <h1>Magaza Stogu</h1>
        <span className="badge badge--navy">{totalUnits} adet</span>
      </div>

      {list.map((product) => (
        <div key={product.id} className="card" style={{ padding: 14, marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <strong>{product.name}</strong>
            <span className="badge">{product.category ?? 'Kategorisiz'}</span>
            <span className="num" style={{ marginLeft: 'auto', fontWeight: 700 }}>
              {formatTRY(product.price)}
            </span>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Beden</th>
                  {product.colors.map((color) => (
                    <th key={color} className="num">
                      {color}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {product.sizes.map((size) => (
                  <tr key={size}>
                    <td>{size}</td>
                    {product.colors.map((color) => {
                      const variant = product.variants.find(
                        (item) => item.size === size && item.color === color,
                      );
                      if (!variant) return <td key={color} className="num">–</td>;
                      return (
                        <td key={color} className="num">
                          <button
                            type="button"
                            disabled={!can(Permission.STORE_STOCK_EDIT)}
                            className={`badge ${
                              variant.stock === 0
                                ? 'badge--danger'
                                : variant.critical
                                  ? 'badge--warn'
                                  : ''
                            }`}
                            style={{ minWidth: 44, minHeight: 30, justifyContent: 'center' }}
                            onClick={() =>
                              setAdjust({
                                variantId: variant.id,
                                label: `${product.name} · ${size} · ${color}`,
                                stock: variant.stock,
                              })
                            }
                          >
                            {variant.stock}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {adjust && (
        <Modal
          title="Stok Duzeltme"
          onClose={() => setAdjust(null)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setAdjust(null)}>
                Vazgec
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={note.trim().length < 2 || Number(delta) === 0 || save.isPending}
                onClick={() => save.mutate()}
              >
                Kaydet
              </button>
            </>
          }
        >
          <p style={{ marginTop: 0 }}>
            <strong>{adjust.label}</strong>
            <br />
            <span style={{ color: 'var(--text-muted)' }}>Mevcut: {adjust.stock} adet</span>
          </p>

          <div className="chiprow" style={{ marginBottom: 12 }}>
            {['-5', '-1', '1', '5', '10'].map((value) => (
              <button
                key={value}
                type="button"
                className={`chip${delta === value ? ' chip--active' : ''}`}
                onClick={() => setDelta(value)}
              >
                {Number(value) > 0 ? `+${value}` : value}
              </button>
            ))}
          </div>

          <div className="field">
            <label htmlFor="delta">Degisim (adet)</label>
            <input
              id="delta"
              className="input"
              inputMode="numeric"
              value={delta}
              onChange={(event) => setDelta(event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="note">Sebep</label>
            <input
              id="note"
              className="input"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Sayim farki, transfer, kayip..."
            />
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
            Yeni stok: {adjust.stock + (Number(delta) || 0)} adet
          </p>
        </Modal>
      )}
    </div>
  );
}
