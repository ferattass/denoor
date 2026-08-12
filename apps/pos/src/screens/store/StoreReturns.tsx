import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { formatTRY } from '@denoor/shared';
import { useToast } from '../../app/providers';
import { ApiError, api } from '../../lib/api';
import type { StoreProductRow } from '../../lib/types';

/**
 * Iade / degisim.
 *
 * Defolu mal "tekrar satilamaz" isaretlenirse stoga geri girmez; boylece
 * raftaki adet ile sistemdeki adet ayrisamaz.
 */
export function StoreReturns() {
  const client = useQueryClient();
  const toast = useToast();
  const [variantId, setVariantId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [reason, setReason] = useState('');
  const [restock, setRestock] = useState(true);
  const [type, setType] = useState<'RETURN' | 'EXCHANGE'>('RETURN');

  const products = useQuery({
    queryKey: ['store-stock'],
    queryFn: () => api.get<StoreProductRow[]>('/store/stock'),
  });

  const submit = useMutation({
    mutationFn: () =>
      api.post<{ id: string; total: number }>('/store/returns', {
        type,
        reason,
        lines: [{ variantId, quantity: Number(quantity), restock }],
      }),
    onSuccess: (result) => {
      toast.show(`Iade kaydedildi · ${formatTRY(result.total)}`, 'success');
      void client.invalidateQueries({ queryKey: ['store-stock'] });
      setVariantId('');
      setReason('');
      setQuantity('1');
    },
    onError: (error) =>
      toast.show(error instanceof ApiError ? error.message : 'Iade kaydedilemedi', 'error'),
  });

  const options = (products.data ?? []).flatMap((product) =>
    product.variants.map((variant) => ({
      id: variant.id,
      label: `${product.name} · ${variant.size} · ${variant.color}`,
      price: variant.price,
    })),
  );
  const selected = options.find((option) => option.id === variantId);

  return (
    <div className="content">
      <div className="page-head">
        <h1>Iade / Degisim</h1>
      </div>

      <div className="card" style={{ padding: 18, maxWidth: 560 }}>
        <div className="chiprow" style={{ marginBottom: 14 }}>
          <button
            type="button"
            className={`chip chip--navy${type === 'RETURN' ? ' chip--active' : ''}`}
            onClick={() => setType('RETURN')}
          >
            Iade
          </button>
          <button
            type="button"
            className={`chip chip--navy${type === 'EXCHANGE' ? ' chip--active' : ''}`}
            onClick={() => setType('EXCHANGE')}
          >
            Degisim
          </button>
        </div>

        <div className="field">
          <label htmlFor="variant">Urun</label>
          <select
            id="variant"
            className="input"
            value={variantId}
            onChange={(event) => setVariantId(event.target.value)}
          >
            <option value="">Seciniz</option>
            {options.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="qty">Adet</label>
          <input
            id="qty"
            className="input"
            inputMode="numeric"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="reason">Sebep</label>
          <input
            id="reason"
            className="input"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Beden olmadi, defolu, begenmedi..."
          />
        </div>

        <label
          style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, marginBottom: 12 }}
        >
          <input
            type="checkbox"
            checked={restock}
            onChange={(event) => setRestock(event.target.checked)}
            style={{ width: 20, height: 20 }}
          />
          <span>Mal tekrar satilabilir (stoga geri girsin)</span>
        </label>

        {selected && (
          <div className="totals__row" style={{ marginBottom: 12 }}>
            <span>Iade tutari</span>
            <strong className="num">{formatTRY(selected.price * Number(quantity || 0))}</strong>
          </div>
        )}

        <button
          type="button"
          className="btn btn--primary btn--block btn--lg"
          disabled={!variantId || reason.trim().length < 2 || submit.isPending}
          onClick={() => submit.mutate()}
        >
          Iadeyi kaydet
        </button>
      </div>
    </div>
  );
}
