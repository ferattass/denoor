import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { PaymentMethod, formatTRY } from '@denoor/shared';
import { useToast } from '../../app/providers';
import { DecimalInput, decimalValue } from '../../components/DecimalInput';
import { Modal } from '../../components/Modal';
import { ApiError, api } from '../../lib/api';
import type { PaymentResult, StoreProductRow } from '../../lib/types';

interface CartLine {
  variantId: string;
  barcode: string;
  name: string;
  size: string;
  color: string;
  price: number;
  quantity: number;
  stock: number;
}

const METHOD_LABEL: Record<string, string> = {
  CASH: 'Nakit',
  CARD: 'Kredi Karti',
  MEAL_CARD: 'Yemek Karti',
  TRANSFER: 'Havale',
};

/**
 * Magaza kasasi.
 *
 * Barkod okuyucu klavye gibi davranir: okuttugu kod input'a yazilir ve Enter
 * gonderir. Bu yuzden odak barkod kutusunda tutulur; kasiyer hicbir seye
 * tiklamadan arka arkaya urun okutabilir.
 */
export function StoreSale() {
  const client = useQueryClient();
  const toast = useToast();
  const barcodeRef = useRef<HTMLInputElement>(null);
  const [barcode, setBarcode] = useState('');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [pickProduct, setPickProduct] = useState<StoreProductRow | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>(PaymentMethod.CARD);
  const [tendered, setTendered] = useState('');

  const products = useQuery({
    queryKey: ['store-stock'],
    queryFn: () => api.get<StoreProductRow[]>('/store/stock'),
  });

  useEffect(() => {
    barcodeRef.current?.focus();
  }, [cart.length]);

  const fail = (error: unknown) =>
    toast.show(error instanceof ApiError ? error.message : 'Islem yapilamadi', 'error');

  const addToCart = (line: Omit<CartLine, 'quantity'>) => {
    setCart((current) => {
      const existing = current.find((item) => item.variantId === line.variantId);
      if (existing) {
        if (existing.quantity >= existing.stock) {
          toast.show(`Stokta ${existing.stock} adet var`, 'warn');
          return current;
        }
        return current.map((item) =>
          item.variantId === line.variantId ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }
      return [...current, { ...line, quantity: 1 }];
    });
  };

  const scan = useMutation({
    mutationFn: (code: string) =>
      api.get<{
        variantId: string;
        name: string;
        size: string;
        color: string;
        barcode: string;
        price: number;
        stock: number;
      }>(`/store/barcode/${encodeURIComponent(code)}`),
    onSuccess: (variant) => {
      if (variant.stock <= 0) {
        toast.show(`${variant.name} ${variant.size} stokta yok`, 'warn');
        return;
      }
      addToCart(variant);
      setBarcode('');
    },
    onError: (error) => {
      fail(error);
      setBarcode('');
    },
  });

  const total = cart.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const tenderedKurus = tendered.trim() ? Math.round(decimalValue(tendered) * 100) : 0;
  const change = method === PaymentMethod.CASH ? Math.max(0, tenderedKurus - total) : 0;

  const checkout = useMutation({
    mutationFn: async () => {
      const sale = await api.post<{ id: string; total: number }>('/store/sales', {
        lines: cart.map((line) => ({ variantId: line.variantId, quantity: line.quantity })),
      });
      return api.post<PaymentResult>(`/store/sales/${sale.id}/pay`, {
        parts: [
          {
            method,
            amount: sale.total,
            ...(method === PaymentMethod.CASH && tenderedKurus > 0 ? { tendered: tenderedKurus } : {}),
          },
        ],
      });
    },
    onSuccess: (result) => {
      toast.show(
        result.state === 'COMPLETED'
          ? `Satis tamam · fis no ${result.receiptNo}`
          : (result.warning ?? 'Satis kaydedildi'),
        result.state === 'COMPLETED' ? 'success' : 'warn',
      );
      setCart([]);
      setPayOpen(false);
      setTendered('');
      void client.invalidateQueries({ queryKey: ['store-stock'] });
    },
    onError: fail,
  });

  return (
    <div className="pos">
      <div className="pos__menu">
        <div className="field" style={{ marginBottom: 0 }}>
          <input
            ref={barcodeRef}
            className="input"
            style={{ height: 56, fontSize: 20 }}
            placeholder="Barkod okutun veya yazin"
            value={barcode}
            onChange={(event) => setBarcode(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && barcode.trim()) scan.mutate(barcode.trim());
            }}
            autoComplete="off"
          />
        </div>

        <div className="product-grid">
          {(products.data ?? []).map((product) => (
            <button
              key={product.id}
              type="button"
              className="product-card"
              disabled={product.totalStock === 0}
              style={product.totalStock === 0 ? { opacity: 0.4 } : undefined}
              onClick={() => setPickProduct(product)}
            >
              <div
                className="product-card__art"
                style={
                  product.imageUrl
                    ? { background: `center/cover no-repeat url(${product.imageUrl})`, height: 88 }
                    : { background: 'var(--mint)' }
                }
              >
                {!product.imageUrl && '👕'}
              </div>
              <div className="product-card__body">
                <div className="product-card__name">{product.name}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {product.totalStock === 0 ? 'Tukendi' : `${product.totalStock} adet`}
                </div>
                <div className="product-card__price">{formatTRY(product.price)}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <aside className="ticket ticket--open">
        <div className="ticket__head">
          <div className="ticket__title">
            <span>Sepet</span>
            <span className="badge badge--navy">{cart.length} kalem</span>
          </div>
        </div>

        <div className="ticket__lines">
          {cart.length === 0 && (
            <div className="empty">
              <div className="empty__icon">🏷️</div>
              Barkod okutun
            </div>
          )}
          {cart.map((line) => (
            <div key={line.variantId} className="ticket-line">
              <div className="ticket-line__top">
                <span>{line.name}</span>
                <span className="num">{formatTRY(line.price * line.quantity)}</span>
              </div>
              <div className="ticket-line__unit">
                {line.size} · {line.color} · {formatTRY(line.price)}
              </div>
              <div className="ticket-line__actions">
                <div className="qty">
                  <button
                    type="button"
                    onClick={() =>
                      setCart((current) =>
                        current
                          .map((item) =>
                            item.variantId === line.variantId
                              ? { ...item, quantity: item.quantity - 1 }
                              : item,
                          )
                          .filter((item) => item.quantity > 0),
                      )
                    }
                  >
                    −
                  </button>
                  <span className="num">{line.quantity}</span>
                  <button
                    type="button"
                    onClick={() =>
                      line.quantity < line.stock
                        ? setCart((current) =>
                            current.map((item) =>
                              item.variantId === line.variantId
                                ? { ...item, quantity: item.quantity + 1 }
                                : item,
                            ),
                          )
                        : toast.show(`Stokta ${line.stock} adet var`, 'warn')
                    }
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  className="iconbtn iconbtn--danger"
                  style={{ marginLeft: 'auto' }}
                  onClick={() =>
                    setCart((current) => current.filter((item) => item.variantId !== line.variantId))
                  }
                >
                  🗑
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="totals">
          <div className="totals__grand">
            <span>Toplam</span>
            <b className="num">{formatTRY(total)}</b>
          </div>
        </div>

        <div className="ticket__actions">
          <button
            type="button"
            className="btn btn--accent btn--block btn--lg"
            disabled={cart.length === 0}
            onClick={() => setPayOpen(true)}
          >
            Odeme Al
          </button>
        </div>
      </aside>

      {pickProduct && (
        <Modal title={pickProduct.name} onClose={() => setPickProduct(null)}>
          <div className="section-title">Beden ve renk</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 8 }}>
            {pickProduct.variants.map((variant) => (
              <button
                key={variant.id}
                type="button"
                className="btn"
                disabled={variant.stock === 0}
                style={{ flexDirection: 'column', minHeight: 62, gap: 2 }}
                onClick={() => {
                  addToCart({
                    variantId: variant.id,
                    barcode: variant.barcode,
                    name: pickProduct.name,
                    size: variant.size,
                    color: variant.color,
                    price: variant.price,
                    stock: variant.stock,
                  });
                  setPickProduct(null);
                }}
              >
                <span>
                  {variant.size} · {variant.color}
                </span>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {variant.stock === 0 ? 'Tukendi' : `${variant.stock} adet`}
                </span>
              </button>
            ))}
          </div>
        </Modal>
      )}

      {payOpen && (
        <Modal
          title="Odeme Al"
          onClose={() => setPayOpen(false)}
          locked={checkout.isPending}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setPayOpen(false)}>
                Vazgec
              </button>
              <button
                type="button"
                className="btn btn--send btn--lg"
                disabled={checkout.isPending}
                onClick={() => checkout.mutate()}
              >
                {checkout.isPending ? 'Yazarkasa bekleniyor...' : `${formatTRY(total)} tahsil et`}
              </button>
            </>
          }
        >
          <div className="totals__grand" style={{ marginBottom: 14 }}>
            <span>Odenecek</span>
            <b>{formatTRY(total)}</b>
          </div>

          <div className="chiprow" style={{ marginBottom: 14 }}>
            {Object.values(PaymentMethod)
              .filter((value) => value !== PaymentMethod.TREAT)
              .map((value) => (
                <button
                  key={value}
                  type="button"
                  className={`chip${method === value ? ' chip--active' : ''}`}
                  onClick={() => setMethod(value)}
                >
                  {METHOD_LABEL[value] ?? value}
                </button>
              ))}
          </div>

          {method === PaymentMethod.CASH && (
            <>
              <div className="field">
                <label htmlFor="tendered">Alinan para (TL)</label>
                <DecimalInput id="tendered" value={tendered} onChange={setTendered} suffix="₺" />
              </div>
              {change > 0 && (
                <div className="totals__row">
                  <span>Para ustu</span>
                  <strong style={{ fontSize: 18 }}>{formatTRY(change)}</strong>
                </div>
              )}
            </>
          )}
        </Modal>
      )}
    </div>
  );
}
