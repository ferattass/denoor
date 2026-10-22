import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useToast } from '../../app/providers';
import { DecimalInput, decimalValue } from '../../components/DecimalInput';
import { Modal } from '../../components/Modal';
import { ProductThumb } from '../../components/ProductThumb';
import { ApiError, api } from '../../lib/api';
import { formatQty } from '../../lib/format';
import type { Ingredient } from '../../lib/types';

interface Producible {
  id: string;
  name: string;
  sku: string | null;
  imageUrl: string | null;
  recipe: Array<{
    quantity: string;
    ingredient: { id: string; name: string; unit: Ingredient['unit'] };
  }>;
}

const UNIT_LABEL: Record<Ingredient['unit'], string> = {
  KG: 'kg',
  G: 'g',
  L: 'lt',
  ML: 'ml',
  PCS: 'adet',
  PACK: 'paket',
};

/**
 * Mutfak uretimi.
 *
 * Bir urun yapildiginda (holka pasta, kurabiye tepsisi) kodu ya da adi
 * girilir, adet secilir; recetedeki malzemeler stoktan duser. Satistan
 * bagimsizdir: pasta bugun yapilip yarin dilim dilim satilabilir.
 */
export function ProductionPanel() {
  const client = useQueryClient();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Producible | null>(null);
  const [amount, setAmount] = useState('1');

  const products = useQuery({
    queryKey: ['producible'],
    queryFn: () => api.get<Producible[]>('/inventory/producible'),
  });
  const stock = useQuery({
    queryKey: ['inventory'],
    queryFn: () => api.get<Ingredient[]>('/inventory'),
  });

  const produce = useMutation({
    mutationFn: (input: { productId: string; quantity: number }) =>
      api.offlinePost('/inventory/produce', input, 'Üretim'),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['inventory'] });
      toast.show('Üretim kaydedildi, malzemeler stoktan düştü', 'success');
      setSelected(null);
      setSearch('');
    },
    onError: (error) =>
      toast.show(error instanceof ApiError ? error.message : 'İşlem yapılamadı', 'error'),
  });

  const all = products.data ?? [];
  const query = search.trim().toLocaleLowerCase('tr');
  const visible = query
    ? all.filter(
        (product) =>
          product.name.toLocaleLowerCase('tr').includes(query) ||
          product.sku?.toLocaleLowerCase('tr').includes(query),
      )
    : all;

  const open = (product: Producible) => {
    setSelected(product);
    setAmount('1');
  };

  // Enter: kod birebir tutuyorsa ya da tek sonuc kaldiysa dogrudan acilir
  const pick = () => {
    const exact = all.find((product) => product.sku?.toLocaleLowerCase('tr') === query);
    const target = exact ?? (visible.length === 1 ? visible[0] : undefined);
    if (target) open(target);
  };

  const quantity = decimalValue(amount);
  const currentQty = (ingredientId: string) =>
    Number(stock.data?.find((item) => item.id === ingredientId)?.currentQty ?? 0);

  return (
    <>
      <input
        className="input"
        type="search"
        autoFocus
        style={{ marginBottom: 12 }}
        placeholder="Ürün kodu veya adı yazın, Enter..."
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') pick();
        }}
      />

      {products.isSuccess && all.length === 0 && (
        <div className="empty">
          <div className="empty__icon">📋</div>
          Reçetesi tanımlı ürün yok. Panel → Ürünler'den ürüne reçete ekleyin.
        </div>
      )}
      {query && all.length > 0 && visible.length === 0 && (
        <div className="empty">
          <div className="empty__icon">🔎</div>
          Bu kod/isimde reçeteli ürün yok
        </div>
      )}

      {visible.map((product) => (
        <button
          key={product.id}
          type="button"
          className="stock-row"
          style={{ width: '100%', textAlign: 'left' }}
          onClick={() => open(product)}
        >
          <ProductThumb name={product.name} imageUrl={product.imageUrl} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600 }}>{product.name}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {product.sku ? `Kod: ${product.sku} · ` : ''}
              {product.recipe.length} malzeme
            </div>
          </div>
        </button>
      ))}

      {selected && (
        <Modal
          title={`${selected.name} — Üretim`}
          onClose={() => setSelected(null)}
          actions={
            <>
              <button type="button" className="btn btn--lg btn--block" onClick={() => setSelected(null)}>
                VAZGEÇ
              </button>
              <button
                type="button"
                className="btn btn--lg btn--block btn--send"
                disabled={quantity <= 0 || produce.isPending}
                onClick={() => produce.mutate({ productId: selected.id, quantity })}
              >
                ÜRETİLDİ — STOKTAN DÜŞ
              </button>
            </>
          }
        >
          <div className="section-title">Kaç adet yapıldı?</div>
          <div className="chiprow" style={{ marginBottom: 12 }}>
            {['1', '2', '3', '5', '10'].map((value) => (
              <button
                key={value}
                type="button"
                className={`chip ${amount === value ? 'chip--active' : ''}`}
                style={{ padding: '14px 20px', fontSize: 16 }}
                onClick={() => setAmount(value)}
              >
                {value}
              </button>
            ))}
          </div>
          <div className="field">
            <DecimalInput value={amount} onChange={setAmount} suffix="adet" />
          </div>

          <div className="section-title">Stoktan düşecek</div>
          <table className="table">
            <thead>
              <tr>
                <th>Malzeme</th>
                <th className="num">Düşülecek</th>
                <th className="num">Kalan</th>
              </tr>
            </thead>
            <tbody>
              {selected.recipe.map((line) => {
                const need = Number(line.quantity) * quantity;
                const left = currentQty(line.ingredient.id) - need;
                const unit = UNIT_LABEL[line.ingredient.unit];
                return (
                  <tr key={line.ingredient.id}>
                    <td>{line.ingredient.name}</td>
                    <td className="num">
                      {formatQty(need)} {unit}
                    </td>
                    <td className="num" style={left < 0 ? { color: 'var(--red)' } : undefined}>
                      {formatQty(left)} {unit}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Modal>
      )}
    </>
  );
}
