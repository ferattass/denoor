import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Permission, formatTRY } from '@denoor/shared';
import { useAuth, useToast } from '../../app/providers';
import { DecimalInput, decimalValue } from '../../components/DecimalInput';
import { Thumb } from '../../components/ImagePicker';
import { ProductThumb } from '../../components/ProductThumb';
import { Modal, ReasonPrompt } from '../../components/Modal';
import { ApiError, api } from '../../lib/api';
import { formatQty, toInputText } from '../../lib/format';
import type { MenuCategory, Order, PaymentResult, ReceiptView } from '../../lib/types';
import { PaymentModal } from './PaymentModal';
import { CariSecici } from '../../components/CariSecici';
import { ReceiptModal } from './ReceiptModal';
import { SiparisFisi } from './SiparisFisi';
import { fisYazdir } from '../../lib/yazdir';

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
  const [cariOpen, setCariOpen] = useState(false);
  const [discountValue, setDiscountValue] = useState('10');
  const [discountType, setDiscountType] = useState<'PERCENT' | 'AMOUNT'>('PERCENT');
  const [reasonFor, setReasonFor] = useState<{ kind: 'void' | 'treat' | 'cancel'; lineId?: string } | null>(null);
  const [reason, setReason] = useState('');
  // Tartili urunlerde adet ondalikli olabilir (0,856 kg pasta gibi)
  const [editQty, setEditQty] = useState<{ lineId: string; name: string; text: string } | null>(null);
  const [siparisBasiliyor, setSiparisBasiliyor] = useState(false);

  const cfdChannel = useMemo(() => new BroadcastChannel('denoor_cfd'), []);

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
    toast.show(error instanceof ApiError ? error.message : 'İşlem yapılamadı', 'error');

  const refresh = () => {
    void client.invalidateQueries({ queryKey: ['order', orderId] });
    void client.invalidateQueries({ queryKey: ['table-plan'] });
  };

  /**
   * Sunucudan donen guncel adisyoni ekrana yansitir.
   *
   * Cevrimdisiyken sunucu cevap veremez; islem kuyruga alinir ve buraya
   * QueuedResult duser. O durumda ekrandaki adisyona dokunulmaz — kasiyer
   * ust seritteki "bekleyen islem" sayacindan durumu gorur.
   */
  const applyOrder = (data: Order | unknown) => {
    if (data && typeof data === 'object' && 'queued' in data) {
      toast.show('Bağlantı yok — işlem kuyruğa alındı', 'warn');
      return;
    }
    client.setQueryData(['order', orderId], data as Order);
  };

  const addLine = useMutation({
    mutationFn: (productId: string) =>
      api.offlinePost<Order>(
        `/orders/${orderId}/lines`,
        { productId, quantity: 1 },
        'Adisyona kalem eklendi',
      ),
    onSuccess: (data) => applyOrder(data),
    onError: fail,
  });

  const setQuantity = useMutation({
    mutationFn: (input: { lineId: string; quantity: number }) =>
      api.offlinePatch<Order>(
        `/orders/${orderId}/lines/${input.lineId}`,
        { quantity: input.quantity },
        'Adet değiştirildi',
      ),
    onSuccess: (data) => applyOrder(data),
    onError: fail,
  });

  const voidLine = useMutation({
    mutationFn: (input: { lineId: string; reason: string }) =>
      api.offlinePost<Order>(
        `/orders/${orderId}/lines/${input.lineId}/void`,
        { reason: input.reason },
        'Kalem iptali',
      ),
    onSuccess: (data) => {
      applyOrder(data);
      toast.show('Kalem iptal edildi', 'success');
    },
    onError: fail,
  });

  const treatLine = useMutation({
    mutationFn: (input: { lineId: string; reason: string }) =>
      api.offlinePost<Order>(
        `/orders/${orderId}/lines/${input.lineId}/treat`,
        { reason: input.reason },
        'İkram',
      ),
    onSuccess: (data) => {
      applyOrder(data);
      toast.show('İkram edildi', 'success');
    },
    onError: fail,
  });

  const sendKitchen = useMutation({
    mutationFn: () => api.post<{ order: Order; sentCount: number }>(`/orders/${orderId}/send-kitchen`),
    onSuccess: (result) => {
      client.setQueryData(['order', orderId], result.order);
      toast.show(
        result.sentCount > 0 ? `${result.sentCount} kalem mutfağa iletildi` : 'İletilecek yeni kalem yok',
        result.sentCount > 0 ? 'success' : 'info',
      );
    },
    onError: fail,
  });

  /** AMOUNT degeri KURUS olarak gider */
  const setDiscount = useMutation({
    mutationFn: (input: { type: 'PERCENT' | 'AMOUNT'; value: number }) =>
      api.post<Order>(`/orders/${orderId}/discount`, { ...input, reason: 'Kasa iskontosu' }),
    onSuccess: (data) => {
      client.setQueryData(['order', orderId], data);
      setDiscountOpen(false);
      toast.show('İskonto uygulandı', 'success');
    },
    onError: fail,
  });

  /** Cari hesap sec/kaldir — hesabin iskontosunu sunucu uygular */
  const setAccount = useMutation({
    mutationFn: (accountId: string | null) =>
      api.post<Order>(`/orders/${orderId}/account`, { accountId }),
    onSuccess: (data) => {
      client.setQueryData(['order', orderId], data);
      setCariOpen(false);
      toast.show(
        data.account
          ? `${data.account.name} seçildi${data.account.discountPercent > 0 ? ` · %${data.account.discountPercent} iskonto` : ''}`
          : 'Cari hesap kaldırıldı',
        'success',
      );
    },
    onError: fail,
  });

  /** Fiyatsiz siparis fisi; kagida giden blok asagida <SiparisFisi /> */
  async function siparisFisiYazdir() {
    setSiparisBasiliyor(true);
    try {
      const sonuc = await fisYazdir();
      if (!sonuc.ok) toast.show(`Sipariş fişi yazdırılamadı: ${sonuc.mesaj ?? 'yazıcı yanıt vermedi'}`, 'error');
    } catch {
      toast.show('Yazdırma başlatılamadı', 'error');
    } finally {
      setSiparisBasiliyor(false);
    }
  }

  const clearDiscount = useMutation({
    mutationFn: () => api.post<Order>(`/orders/${orderId}/discount/clear`),
    onSuccess: (data) => client.setQueryData(['order', orderId], data),
    onError: fail,
  });

  const requestBill = useMutation({
    mutationFn: () => api.post<Order>(`/orders/${orderId}/request-bill`),
    onSuccess: (data) => {
      client.setQueryData(['order', orderId], data);
      toast.show('Kasaya hesap istendi bilgisi gönderildi', 'success');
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

  useEffect(() => {
    if (data) {
      cfdChannel.postMessage({ type: 'ORDER_UPDATED', payload: data });
    } else {
      cfdChannel.postMessage({ type: 'CLEAR' });
    }
  }, [data, cfdChannel]);

  // Masa ekranindan cikilinca musteri ekrani son adisyonda (ya da "odeme
  // alindi"da) asili kalmasin; hos geldiniz ekranina doner.
  useEffect(() => () => cfdChannel.postMessage({ type: 'CLEAR' }), [cfdChannel]);

  if (order.isLoading) return <div className="content empty">Adisyon yükleniyor...</div>;
  if (!data) return <div className="content empty">Adisyon bulunamadı</div>;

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
            Tümü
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
              <ProductThumb name={product.name} imageUrl={product.imageUrl} variant="card" />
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
            {data.billRequestedAt && <span className="badge badge--new">Hesap İstendi</span>}
            {closed && <span className="badge badge--warn">{data.status === 'PAID' ? 'Ödendi' : 'İptal'}</span>}
          </div>
        </div>

        <div className="ticket__lines">
          {lines.length === 0 && (
            <div className="empty">
              <div className="empty__icon">🧾</div>
              Soldan ürün seçin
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
                    {line.isTreat && <span className="badge badge--new" style={{ marginLeft: 6 }}>İkram</span>}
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
          {data.account && (
            <div className="totals__row">
              <span>👤 Cari</span>
              <strong>{data.account.name}</strong>
            </div>
          )}
          <div className="totals__row">
            <span>Ara toplam</span>
            <strong className="num">{formatTRY(data.subtotal)}</strong>
          </div>
          {data.lineDiscountTotal + data.orderDiscountTotal > 0 && (
            <div className="totals__row totals__row--discount">
              <span>İskonto</span>
              <strong className="num">
                -{formatTRY(data.lineDiscountTotal + data.orderDiscountTotal)}
              </strong>
            </div>
          )}
          {data.treatTotal > 0 && (
            <div className="totals__row">
              <span>İkram</span>
              <strong className="num">{formatTRY(data.treatTotal)}</strong>
            </div>
          )}
          <div className="totals__row">
            <span>KDV</span>
            <strong className="num">{formatTRY(data.vatTotal)}</strong>
          </div>
          {paid > 0 && (
            <div className="totals__row">
              <span>Ödenen</span>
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
                    🍴 Mutfağa İlet
                  </button>
                )}
                <button
                  type="button"
                  className="btn"
                  disabled={lines.length === 0 || siparisBasiliyor}
                  onClick={() => void siparisFisiYazdir()}
                >
                  {siparisBasiliyor ? 'Yazdırılıyor…' : '🧾 Sipariş Fişi'}
                </button>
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
                      İskontoyu kaldır
                    </button>
                  ) : (
                    <button type="button" className="btn" onClick={() => setDiscountOpen(true)}>
                      İskonto
                    </button>
                  ))}
                {can(Permission.ACCOUNT_USE) && (
                  <button
                    type="button"
                    className={`btn${data.account ? ' btn--primary' : ''}`}
                    disabled={paid > 0}
                    title={paid > 0 ? 'Ödeme alınmaya başlanmış adisyonun hesabı değişmez' : undefined}
                    onClick={() => setCariOpen(true)}
                  >
                    👤 {data.account ? data.account.name : 'Cari'}
                  </button>
                )}
                {can(Permission.ORDER_CANCEL) && (
                  <button
                    type="button"
                    className="btn btn--danger"
                    onClick={() => {
                      // Bos adisyonda sebep sormadan direkt kapat
                      if (lines.length === 0) {
                        cancelOrder.mutate('');
                        return;
                      }
                      setReason('');
                      setReasonFor({ kind: 'cancel' });
                    }}
                  >
                    {lines.length === 0 ? 'Masayı kapat' : 'Adisyonu iptal et'}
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
                🧾 Fişi göster
              </button>
              <button type="button" className="btn btn--primary btn--block" onClick={() => navigate('/masalar')}>
                Masa planına dön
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
            if (result.state === 'COMPLETED') {
              cfdChannel.postMessage({ type: 'PAYMENT_SUCCESS' });
            }
            toast.show(
              result.state === 'COMPLETED'
                ? `Fis kesildi${result.receiptNo ? ` · No ${result.receiptNo}` : ''}`
                : 'Ödeme kaydedildi',
              result.state === 'COMPLETED' ? 'success' : 'warn',
            );
            refresh();
          }}
        />
      )}

      {receipt && <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />}
      {/* Odeme fisi aciksa o basilsin; ikisi ayni anda kagida dusmesin */}
      {!closed && !receipt && <SiparisFisi order={data} />}

      {cariOpen && (
        <CariSecici
          selectedId={data.account?.id ?? null}
          onSelect={(account) => setAccount.mutate(account?.id ?? null)}
          onClose={() => setCariOpen(false)}
        />
      )}

      {discountOpen && (
        <Modal
          title="Iskonto"
          onClose={() => setDiscountOpen(false)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setDiscountOpen(false)}>
                Vazgeç
              </button>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() =>
                  setDiscount.mutate(
                    discountType === 'PERCENT'
                      ? { type: 'PERCENT', value: Number(discountValue) }
                      : { type: 'AMOUNT', value: Math.round(decimalValue(discountValue) * 100) },
                  )
                }
                disabled={setDiscount.isPending || decimalValue(discountValue) <= 0}
              >
                Uygula
              </button>
            </>
          }
        >
          <div className="chiprow" style={{ marginBottom: 12 }}>
            {(['PERCENT', 'AMOUNT'] as const).map((type) => (
              <button
                key={type}
                type="button"
                className={`chip${discountType === type ? ' chip--active' : ''}`}
                onClick={() => {
                  setDiscountType(type);
                  setDiscountValue(type === 'PERCENT' ? '10' : '');
                }}
              >
                {type === 'PERCENT' ? 'Yüzde (%)' : 'Tutar (₺)'}
              </button>
            ))}
          </div>
          {discountType === 'PERCENT' ? (
            <>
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
                <label htmlFor="discount">Yüzde</label>
                <input
                  id="discount"
                  className="input"
                  inputMode="numeric"
                  value={discountValue}
                  onChange={(event) => setDiscountValue(event.target.value)}
                />
              </div>
            </>
          ) : (
            <div className="field">
              <label htmlFor="discount">İndirim tutarı</label>
              <DecimalInput
                id="discount"
                value={discountValue}
                onChange={setDiscountValue}
                suffix="₺"
                placeholder="0"
              />
            </div>
          )}
        </Modal>
      )}

      {editQty && (
        <Modal
          title={editQty.name}
          onClose={() => setEditQty(null)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setEditQty(null)}>
                Vazgeç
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
              Tartıyla satılan ürünlerde ondalık girilebilir: 0,856 · 1,25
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
                ? 'İkram et'
                : 'Adisyonu iptal et'
          }
          label="Sebep"
          confirmLabel={reasonFor.kind === 'treat' ? 'İkram et' : 'İptal et'}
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
