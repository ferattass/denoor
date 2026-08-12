import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Permission, formatTRY } from '@denoor/shared';
import { useAuth, useToast } from '../../app/providers';
import { DecimalInput, decimalValue } from '../../components/DecimalInput';
import { Thumb } from '../../components/ImagePicker';
import { Modal, ReasonPrompt } from '../../components/Modal';
import { ApiError, api } from '../../lib/api';
import { formatQty, toInputText } from '../../lib/format';
import type { MenuCategory, Order, PaymentResult, ReceiptView } from '../../lib/types';
import { PaymentModal } from './PaymentModal';
import { ReceiptModal } from './ReceiptModal';

const ALL = '__all__';

export function OrderScreen() {
  const { orderId = '' } = useParams();
  const navigate = useNavigate();
  const client = useQueryClient();
  const toast = useToast();
  const { can } = useAuth();

  const [categoryId, setCategoryId] = useState<string>(ALL);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [receipt, setReceipt] = useState<ReceiptView | null>(null);
  const [discountOpen, setDiscountOpen] = useState(false);
  const [discountValue, setDiscountValue] = useState('10');
  const [reasonFor, setReasonFor] = useState<{ kind: 'void' | 'treat' | 'cancel'; lineId?: string } | null>(null);
  const [reason, setReason] = useState('');
  // Tartili urunlerde adet ondalikli olabilir (0,856 kg pasta gibi)
  const [editQty, setEditQty] = useState<{ lineId: string; name: string; text: string } | null>(null);

  const order = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => api.get<Order>(`/orders/${orderId}`),
    enabled: Boolean(orderId),
  });

  const menu = useQuery({
    queryKey: ['menu'],
    queryFn: () => api.get<MenuCategory[]>('/products/menu'),
    staleTime: 5 * 60_000,
  });

  const fail = (error: unknown) =>
    toast.show(error instanceof ApiError ? error.message : 'Islem yapilamadi', 'error');

  const refresh = () => {
    void client.invalidateQueries({ queryKey: ['order', orderId] });
    void client.invalidateQueries({ queryKey: ['table-plan'] });
  };

  const addLine = useMutation({
    mutationFn: (productId: string) =>
      api.post<Order>(`/orders/${orderId}/lines`, { productId, quantity: 1 }),
    onSuccess: (data) => client.setQueryData(['order', orderId], data),
    onError: fail,
  });

  const setQuantity = useMutation({
    mutationFn: (input: { lineId: string; quantity: number }) =>
      api.patch<Order>(`/orders/${orderId}/lines/${input.lineId}`, { quantity: input.quantity }),
    onSuccess: (data) => client.setQueryData(['order', orderId], data),
    onError: fail,
  });

  const voidLine = useMutation({
    mutationFn: (input: { lineId: string; reason: string }) =>
      api.post<Order>(`/orders/${orderId}/lines/${input.lineId}/void`, { reason: input.reason }),
    onSuccess: (data) => {
      client.setQueryData(['order', orderId], data);
      toast.show('Kalem iptal edildi', 'success');
    },
    onError: fail,
  });

  const treatLine = useMutation({
    mutationFn: (input: { lineId: string; reason: string }) =>
      api.post<Order>(`/orders/${orderId}/lines/${input.lineId}/treat`, { reason: input.reason }),
    onSuccess: (data) => {
      client.setQueryData(['order', orderId], data);
      toast.show('Ikram edildi', 'success');
    },
    onError: fail,
  });

  const sendKitchen = useMutation({
    mutationFn: () => api.post<{ order: Order; sentCount: number }>(`/orders/${orderId}/send-kitchen`),
    onSuccess: (result) => {
      client.setQueryData(['order', orderId], result.order);
      toast.show(
        result.sentCount > 0 ? `${result.sentCount} kalem mutfaga iletildi` : 'Iletilecek yeni kalem yok',
        result.sentCount > 0 ? 'success' : 'info',
      );
    },
    onError: fail,
  });

  const setDiscount = useMutation({
    mutationFn: (percent: number) =>
      api.post<Order>(`/orders/${orderId}/discount`, {
        type: 'PERCENT',
        value: percent,
        reason: 'Kasa iskontosu',
      }),
    onSuccess: (data) => {
      client.setQueryData(['order', orderId], data);
      setDiscountOpen(false);
      toast.show('Iskonto uygulandi', 'success');
    },
    onError: fail,
  });

  const clearDiscount = useMutation({
    mutationFn: () => api.post<Order>(`/orders/${orderId}/discount/clear`),
    onSuccess: (data) => client.setQueryData(['order', orderId], data),
    onError: fail,
  });

  const requestBill = useMutation({
    mutationFn: () => api.post<Order>(`/orders/${orderId}/request-bill`),
    onSuccess: (data) => {
      client.setQueryData(['order', orderId], data);
      toast.show('Kasaya hesap istendi bilgisi gonderildi', 'success');
    },
    onError: fail,
  });

  const cancelOrder = useMutation({
    mutationFn: (input: string) => api.post<Order>(`/orders/${orderId}/cancel`, { reason: input }),
    onSuccess: () => {
      refresh();
      toast.show('Adisyon iptal edildi', 'success');
      navigate('/masalar');
    },
    onError: fail,
  });

  const data = order.data;
  const lines = useMemo(() => (data?.lines ?? []).filter((line) => !line.isVoid), [data]);
  const hasNewLines = lines.some((line) => line.status === 'NEW');
  const products = useMemo(() => {
    const categories = menu.data ?? [];
    if (categoryId === ALL) return categories.flatMap((category) => category.products);
    return categories.find((category) => category.id === categoryId)?.products ?? [];
  }, [menu.data, categoryId]);

  if (order.isLoading) return <div className="content empty">Adisyon yukleniyor...</div>;
  if (!data) return <div className="content empty">Adisyon bulunamadi</div>;

  const paid = data.payments.reduce(
    (total, payment) => (payment.document?.state === 'FAILED' ? total : total + payment.amount),
    0,
  );
  const due = Math.max(0, data.total - paid);
  const closed = data.status !== 'OPEN';
  const openMinutes = Math.floor((Date.now() - new Date(data.openedAt).getTime()) / 60_000);

  return (
    <div className="pos">
      <div className="pos__menu">
        <div className="chiprow">
          <button
            type="button"
            className={`chip${categoryId === ALL ? ' chip--active' : ''}`}
            onClick={() => setCategoryId(ALL)}
          >
            Tumu
          </button>
          {(menu.data ?? []).map((category) => (
            <button
              key={category.id}
              type="button"
              className={`chip${categoryId === category.id ? ' chip--active' : ''}`}
              style={category.imageUrl ? { paddingLeft: 8 } : undefined}
              onClick={() => setCategoryId(category.id)}
            >
              {category.imageUrl && (
                <Thumb url={category.imageUrl} size={28} radius={999} />
              )}
              {category.name}
            </button>
          ))}
        </div>

        <div className="product-grid">
          {products.map((product) => (
            <button
              key={product.id}
              type="button"
              className="product-card"
              disabled={closed || addLine.isPending}
              onClick={() => addLine.mutate(product.id)}
            >
              <div
                className="product-card__art"
                style={
                  product.imageUrl
                    ? { background: `center/cover no-repeat url(${product.imageUrl})`, height: 88 }
                    : undefined
                }
              >
                {!product.imageUrl && (product.isKitchen ? '☕' : '🥤')}
              </div>
              <div className="product-card__body">
                <div className="product-card__name">{product.name}</div>
                <div className="product-card__price">{formatTRY(product.price)}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <aside className={`ticket${drawerOpen ? ' ticket--open' : ''}`}>
        <button type="button" className="ticket__handle" onClick={() => setDrawerOpen((open) => !open)}>
          <span>
            {lines.length} kalem · {data.table?.name ?? 'Paket'}
          </span>
          <span className="num">{formatTRY(data.total)}</span>
        </button>

        <div className="ticket__head">
          <div className="ticket__title">
            <span>{data.table?.name ?? 'Paket Servis'}</span>
            <span className={`badge ${openMinutes > 90 ? 'badge--danger' : 'badge--navy'}`}>
              {openMinutes} dk
            </span>
          </div>
          <div className="ticket__meta">
            <span>{data.openedBy.name}</span>
            <span>{data.code}</span>
            {data.billRequestedAt && <span className="badge badge--new">Hesap Istendi</span>}
            {closed && <span className="badge badge--warn">{data.status === 'PAID' ? 'Odendi' : 'Iptal'}</span>}
          </div>
        </div>

        <div className="ticket__lines">
          {lines.length === 0 && (
            <div className="empty">
              <div className="empty__icon">🧾</div>
              Soldan urun secin
            </div>
          )}

          {lines.map((line) => {
            const quantity = Number(line.quantity);
            return (
              <div
                key={line.id}
                className={`ticket-line${line.status === 'NEW' ? ' ticket-line--new' : ''}`}
              >
                <div className="ticket-line__top">
                  <span>
                    {line.name}
                    {line.status === 'NEW' && <span className="badge badge--new" style={{ marginLeft: 6 }}>Yeni</span>}
                    {line.isTreat && <span className="badge badge--new" style={{ marginLeft: 6 }}>Ikram</span>}
                  </span>
                  <span className="num">{formatTRY(line.gross)}</span>
                </div>
                <div className="ticket-line__unit num">
                  {formatTRY(line.unitPrice)} / adet
                  {line.orderDiscountShare > 0 && ` · iskonto -${formatTRY(line.orderDiscountShare)}`}
                </div>
                {line.note && <div className="ticket-line__note">{line.note}</div>}

                {!closed && (
                  <div className="ticket-line__actions">
                    <div className="qty">
                      <button
                        type="button"
                        onClick={() => setQuantity.mutate({ lineId: line.id, quantity: quantity - 1 })}
                      >
                        −
                      </button>
                      <button
                        type="button"
                        className="num"
                        title="Ondalikli adet girmek icin dokunun"
                        style={{ minWidth: 44, fontWeight: 700 }}
                        onClick={() =>
                          setEditQty({
                            lineId: line.id,
                            name: line.name,
                            text: toInputText(quantity),
                          })
                        }
                      >
                        {formatQty(quantity)}
                      </button>
                      <button
                        type="button"
                        onClick={() => setQuantity.mutate({ lineId: line.id, quantity: quantity + 1 })}
                      >
                        +
                      </button>
                    </div>

                    {can(Permission.ORDER_TREAT) && !line.isTreat && (
                      <button
                        type="button"
                        className="iconbtn"
                        title="Ikram et"
                        onClick={() => {
                          setReason('');
                          setReasonFor({ kind: 'treat', lineId: line.id });
                        }}
                      >
                        🎁
                      </button>
                    )}

                    <button
                      type="button"
                      className="iconbtn iconbtn--danger"
                      title="Kalemi sil"
                      style={{ marginLeft: 'auto' }}
                      onClick={() => {
                        if (line.status === 'NEW') {
                          setQuantity.mutate({ lineId: line.id, quantity: 0 });
                          return;
                        }
                        setReason('');
                        setReasonFor({ kind: 'void', lineId: line.id });
                      }}
                    >
                      🗑
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="totals">
          <div className="totals__row">
            <span>Ara toplam</span>
            <strong className="num">{formatTRY(data.subtotal)}</strong>
          </div>
          {data.lineDiscountTotal + data.orderDiscountTotal > 0 && (
            <div className="totals__row totals__row--discount">
              <span>Iskonto</span>
              <strong className="num">
                -{formatTRY(data.lineDiscountTotal + data.orderDiscountTotal)}
              </strong>
            </div>
          )}
          {data.treatTotal > 0 && (
            <div className="totals__row">
              <span>Ikram</span>
              <strong className="num">{formatTRY(data.treatTotal)}</strong>
            </div>
          )}
          <div className="totals__row">
            <span>KDV</span>
            <strong className="num">{formatTRY(data.vatTotal)}</strong>
          </div>
          {paid > 0 && (
            <div className="totals__row">
              <span>Odenen</span>
              <strong className="num">{formatTRY(paid)}</strong>
            </div>
          )}
          <div className="totals__grand">
            <span>{paid > 0 ? 'Kalan' : 'Genel Toplam'}</span>
            <b className="num">{formatTRY(paid > 0 ? due : data.total)}</b>
          </div>
        </div>

        <div className="ticket__actions">
          {!closed && (
            <>
              <div className="ticket__actions-row">
                {can(Permission.ORDER_SEND_KITCHEN) && (
                  <button
                    type="button"
                    className="btn btn--send"
                    disabled={!hasNewLines || sendKitchen.isPending}
                    onClick={() => sendKitchen.mutate()}
                  >
                    🍴 Mutfaga Ilet
                  </button>
                )}
                {can(Permission.ORDER_REQUEST_BILL) && !data.billRequestedAt && (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => requestBill.mutate()}
                    disabled={lines.length === 0}
                  >
                    🖐 Hesap
                  </button>
                )}
              </div>

              <div className="ticket__actions-row">
                {can(Permission.ORDER_DISCOUNT) &&
                  (data.orderDiscountTotal > 0 ? (
                    <button type="button" className="btn btn--danger" onClick={() => clearDiscount.mutate()}>
                      Iskontoyu kaldir
                    </button>
                  ) : (
                    <button type="button" className="btn" onClick={() => setDiscountOpen(true)}>
                      % Iskonto
                    </button>
                  ))}
                {can(Permission.ORDER_CANCEL) && (
                  <button
                    type="button"
                    className="btn btn--danger"
                    onClick={() => {
                      setReason('');
                      setReasonFor({ kind: 'cancel' });
                    }}
                  >
                    Adisyonu iptal et
                  </button>
                )}
              </div>

              {can(Permission.PAYMENT_TAKE) && (
                <button
                  type="button"
                  className="btn btn--accent btn--block btn--lg"
                  disabled={lines.length === 0 || due <= 0}
                  onClick={() => setPayOpen(true)}
                >
                  Odeme Al · {formatTRY(due)}
                </button>
              )}
            </>
          )}

          {closed && (
            <>
              <button
                type="button"
                className="btn btn--block"
                onClick={async () => {
                  try {
                    setReceipt(await api.get<ReceiptView>(`/payments/order/${orderId}/receipt`));
                  } catch (error) {
                    fail(error);
                  }
                }}
              >
                🧾 Fisi goster
              </button>
              <button type="button" className="btn btn--primary btn--block" onClick={() => navigate('/masalar')}>
                Masa planina don
              </button>
            </>
          )}
        </div>
      </aside>

      {payOpen && (
        <PaymentModal
          order={data}
          due={due}
          onClose={() => setPayOpen(false)}
          onPaid={(result: PaymentResult) => {
            setPayOpen(false);
            if (result.receipt) setReceipt(result.receipt);
            toast.show(
              result.state === 'COMPLETED'
                ? `Fis kesildi${result.receiptNo ? ` · No ${result.receiptNo}` : ''}`
                : 'Odeme kaydedildi',
              result.state === 'COMPLETED' ? 'success' : 'warn',
            );
            refresh();
          }}
        />
      )}

      {receipt && <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />}

      {discountOpen && (
        <Modal
          title="Iskonto"
          onClose={() => setDiscountOpen(false)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setDiscountOpen(false)}>
                Vazgec
              </button>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => setDiscount.mutate(Number(discountValue))}
                disabled={setDiscount.isPending}
              >
                Uygula
              </button>
            </>
          }
        >
          <div className="chiprow" style={{ marginBottom: 12 }}>
            {[5, 10, 15, 20, 25, 50].map((percent) => (
              <button
                key={percent}
                type="button"
                className={`chip${discountValue === String(percent) ? ' chip--active' : ''}`}
                onClick={() => setDiscountValue(String(percent))}
              >
                %{percent}
              </button>
            ))}
          </div>
          <div className="field">
            <label htmlFor="discount">Yuzde</label>
            <input
              id="discount"
              className="input"
              inputMode="numeric"
              value={discountValue}
              onChange={(event) => setDiscountValue(event.target.value)}
            />
          </div>
        </Modal>
      )}

      {editQty && (
        <Modal
          title={editQty.name}
          onClose={() => setEditQty(null)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setEditQty(null)}>
                Vazgec
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={decimalValue(editQty.text) <= 0}
                onClick={() => {
                  setQuantity.mutate({
                    lineId: editQty.lineId,
                    quantity: decimalValue(editQty.text),
                  });
                  setEditQty(null);
                }}
              >
                Uygula
              </button>
            </>
          }
        >
          <div className="section-title">Adet / miktar</div>
          <div className="chiprow" style={{ marginBottom: 12 }}>
            {['0,25', '0,5', '0,856', '1', '1,5', '2'].map((value) => (
              <button
                key={value}
                type="button"
                className={`chip${editQty.text === value ? ' chip--active' : ''}`}
                onClick={() => setEditQty({ ...editQty, text: value })}
              >
                {value}
              </button>
            ))}
          </div>
          <div className="field">
            <DecimalInput
              value={editQty.text}
              onChange={(text) => setEditQty({ ...editQty, text })}
              autoFocus
            />
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Tartiyla satilan urunlerde ondalik girilebilir: 0,856 · 1,25
            </span>
          </div>
        </Modal>
      )}

      {reasonFor && (
        <ReasonPrompt
          title={
            reasonFor.kind === 'void'
              ? 'Kalemi iptal et'
              : reasonFor.kind === 'treat'
                ? 'Ikram et'
                : 'Adisyonu iptal et'
          }
          label="Sebep"
          confirmLabel={reasonFor.kind === 'treat' ? 'Ikram et' : 'Iptal et'}
          value={reason}
          onChange={setReason}
          onClose={() => setReasonFor(null)}
          onConfirm={() => {
            if (reasonFor.kind === 'void' && reasonFor.lineId) {
              voidLine.mutate({ lineId: reasonFor.lineId, reason });
            } else if (reasonFor.kind === 'treat' && reasonFor.lineId) {
              treatLine.mutate({ lineId: reasonFor.lineId, reason });
            } else if (reasonFor.kind === 'cancel') {
              cancelOrder.mutate(reason);
            }
            setReasonFor(null);
          }}
        />
      )}
    </div>
  );
}
