import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { formatTRY } from '@denoor/shared';
import { PAYMENT_LABEL } from '../../components/PaymentMethodCard';
import { RangeFilter, useRange } from '../../components/RangeFilter';
import { api } from '../../lib/api';

interface OrderLineRow {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  gross: number;
  discount: number;
  isTreat: boolean;
  treatReason: string | null;
  isVoid: boolean;
  voidReason: string | null;
  note: string | null;
  addedBy: string | null;
}

interface OrderRow {
  id: string;
  channel: 'CAFE' | 'STORE';
  code: string;
  status: 'PAID' | 'CANCELLED' | 'OPEN';
  place: string;
  outletName: string;
  staff: string;
  closedBy: string | null;
  customer: string | null;
  guestCount: number | null;
  startedAt: string;
  at: string;
  cancelReason: string | null;
  total: number;
  discount: number;
  discountReason: string | null;
  treat: number;
  payments: Array<{ method: string; amount: number }>;
  lines: OrderLineRow[];
}

type Filtre = 'hepsi' | 'kafe' | 'magaza' | 'iptal';

const saat = (iso: string) =>
  new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
const gun = (iso: string) => new Date(iso).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' });
const adet = (value: number) => value.toLocaleString('tr-TR', { maximumFractionDigits: 3 });

function odemeYazisi(payments: OrderRow['payments']): string {
  const toplam = new Map<string, number>();
  for (const p of payments) toplam.set(p.method, (toplam.get(p.method) ?? 0) + p.amount);
  return [...toplam.entries()].map(([m, a]) => `${PAYMENT_LABEL[m] ?? m} ${formatTRY(a)}`).join(' + ');
}

/**
 * Siparisler — kafe adisyonlari ve magaza satislari tek listede, icerigiyle.
 *
 * Satira dokununca siparisin tamami acilir: kalemler, kim ekledi, iptal
 * edilenler (ustu cizili, sebebiyle), ikramlar, iskonto ve odeme dagilimi.
 */
export function OrderList({ kafeGorur, magazaGorur }: { kafeGorur: boolean; magazaGorur: boolean }) {
  const { preset, range, choose, edit, query } = useRange('bugün');
  const [filtre, setFiltre] = useState<Filtre>('hepsi');
  const [acik, setAcik] = useState<string | null>(null);

  const orders = useQuery({
    queryKey: ['reports', 'orders', query],
    queryFn: () => api.get<OrderRow[]>(`/reports/orders?${query}`),
    refetchInterval: 60_000,
  });

  const rows = useMemo(() => {
    const all = orders.data ?? [];
    switch (filtre) {
      case 'kafe':
        return all.filter((r) => r.channel === 'CAFE' && r.status !== 'CANCELLED');
      case 'magaza':
        return all.filter((r) => r.channel === 'STORE');
      case 'iptal':
        return all.filter((r) => r.status === 'CANCELLED' || r.lines.some((l) => l.isVoid));
      default:
        return all;
    }
  }, [orders.data, filtre]);

  const toplam = rows.filter((r) => r.status === 'PAID').reduce((sum, r) => sum + r.total, 0);
  const tekGun = range.from === range.to;
  const iptalSayisi = (orders.data ?? []).filter(
    (r) => r.status === 'CANCELLED' || r.lines.some((l) => l.isVoid),
  ).length;

  const secenekler: Array<[Filtre, string]> = [
    ['hepsi', 'Hepsi'],
    ...(kafeGorur ? ([['kafe', '☕ Kafe']] as Array<[Filtre, string]>) : []),
    ...(magazaGorur ? ([['magaza', '🧺 Mağaza']] as Array<[Filtre, string]>) : []),
    ['iptal', `İptaller${iptalSayisi ? ` (${iptalSayisi})` : ''}`],
  ];

  return (
    <div className="card card__body">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
        <p className="section-title" style={{ margin: 0 }}>
          Siparişler
        </p>
        <span style={{ color: 'var(--text-muted)' }}>
          {rows.length} sipariş · <b style={{ color: 'var(--text)' }}>{formatTRY(toplam)}</b>
        </span>
      </div>

      <div style={{ margin: '10px 0' }}>
        <RangeFilter preset={preset} range={range} onChoose={choose} onEdit={edit} />
      </div>

      <div className="chiprow" style={{ marginBottom: 10 }}>
        {secenekler.map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`chip chip--navy${filtre === key ? ' chip--active' : ''}`}
            onClick={() => setFiltre(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {orders.isLoading ? (
        <div className="empty">Yükleniyor...</div>
      ) : orders.isError ? (
        <div className="empty">Siparişler alınamadı</div>
      ) : rows.length === 0 ? (
        <div className="empty">Bu aralıkta sipariş yok</div>
      ) : (
        <div style={{ display: 'grid', gap: 6 }}>
          {rows.map((row) => {
            const goster = acik === row.id;
            const iptal = row.status === 'CANCELLED';
            const silinen = row.lines.filter((l) => l.isVoid).length;
            return (
              <div key={row.id} style={{ border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
                <button
                  type="button"
                  onClick={() => setAcik(goster ? null : row.id)}
                  style={{
                    all: 'unset',
                    boxSizing: 'border-box',
                    cursor: 'pointer',
                    display: 'flex',
                    width: '100%',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '10px 12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <span>
                    <span style={{ color: 'var(--text-muted)' }}>
                      {tekGun ? '' : `${gun(row.at)} `}
                      {saat(row.at)}
                    </span>{' '}
                    {row.channel === 'CAFE' ? '☕' : '🧺'} <b>{row.place}</b>
                    <span style={{ color: 'var(--text-muted)' }}>
                      {' '}
                      · {row.staff}
                      {row.customer ? ` · ${row.customer}` : ''}
                    </span>
                    {iptal && <span style={{ color: 'var(--red)' }}> · İPTAL</span>}
                    {!iptal && silinen > 0 && (
                      <span style={{ color: 'var(--red)' }}> · {silinen} kalem silindi</span>
                    )}
                    {row.treat > 0 && <span style={{ color: 'var(--orange-dark)' }}> · ikram</span>}
                    {row.discount > 0 && <span style={{ color: 'var(--orange-dark)' }}> · iskonto</span>}
                  </span>
                  <span className="num">
                    <b style={iptal ? { textDecoration: 'line-through', color: 'var(--text-muted)' } : undefined}>
                      {formatTRY(row.total)}
                    </b>{' '}
                    {goster ? '▾' : '▸'}
                  </span>
                </button>

                {goster && (
                  <div style={{ padding: '0 12px 12px', borderTop: '1px dashed var(--border)' }}>
                    <p style={{ color: 'var(--text-muted)', margin: '8px 0', fontSize: 13 }}>
                      {row.code} · {row.outletName}
                      {row.channel === 'CAFE' &&
                        ` · açılış ${saat(row.startedAt)}${row.guestCount ? ` · ${row.guestCount} kişi` : ''}`}
                      {row.closedBy && row.closedBy !== row.staff ? ` · kapatan ${row.closedBy}` : ''}
                    </p>

                    {row.lines.map((line) => (
                      <div className="kv" key={line.id} style={line.isVoid ? { opacity: 0.6 } : undefined}>
                        <span>
                          <span style={line.isVoid ? { textDecoration: 'line-through' } : undefined}>
                            {adet(line.quantity)} × {line.name}
                          </span>
                          <span style={{ color: 'var(--text-muted)' }}> · {formatTRY(line.unitPrice)}</span>
                          {line.isVoid && (
                            <span style={{ color: 'var(--red)' }}>
                              {' '}
                              · silindi{line.voidReason ? `: ${line.voidReason}` : ''}
                            </span>
                          )}
                          {line.isTreat && (
                            <span style={{ color: 'var(--orange-dark)' }}>
                              {' '}
                              · ikram{line.treatReason ? `: ${line.treatReason}` : ''}
                            </span>
                          )}
                          {line.discount > 0 && (
                            <span style={{ color: 'var(--orange-dark)' }}> · −{formatTRY(line.discount)}</span>
                          )}
                          {line.note && <span style={{ color: 'var(--text-muted)' }}> · {line.note}</span>}
                          {line.addedBy && line.addedBy !== row.staff && (
                            <span style={{ color: 'var(--text-muted)' }}> · {line.addedBy}</span>
                          )}
                        </span>
                        <span className="num">{line.isVoid || line.isTreat ? '—' : formatTRY(line.gross)}</span>
                      </div>
                    ))}

                    {row.discount > 0 && (
                      <div className="kv">
                        <span style={{ color: 'var(--orange-dark)' }}>
                          İskonto{row.discountReason ? ` (${row.discountReason})` : ''}
                        </span>
                        <span className="num">−{formatTRY(row.discount)}</span>
                      </div>
                    )}
                    {row.treat > 0 && (
                      <div className="kv">
                        <span style={{ color: 'var(--orange-dark)' }}>İkram edilen</span>
                        <span className="num">{formatTRY(row.treat)}</span>
                      </div>
                    )}
                    <div className="kv">
                      <b>Toplam</b>
                      <b className="num">{formatTRY(row.total)}</b>
                    </div>
                    {iptal ? (
                      <p style={{ color: 'var(--red)', margin: '6px 0 0' }}>
                        Adisyon iptal edildi{row.cancelReason ? `: ${row.cancelReason}` : ''}
                      </p>
                    ) : (
                      row.payments.length > 0 && (
                        <p style={{ color: 'var(--text-muted)', margin: '6px 0 0' }}>
                          Ödeme: {odemeYazisi(row.payments)}
                        </p>
                      )
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
