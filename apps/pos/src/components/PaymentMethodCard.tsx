import { formatTRY } from '@denoor/shared';
import type { PaymentMethodRow } from '../lib/types';

export const PAYMENT_LABEL: Record<string, string> = {
  CASH: 'Nakit',
  CARD: 'Kart',
  MEAL_CARD: 'Yemek kartı',
  TRANSFER: 'Havale',
  TREAT: 'İkram',
  ACCOUNT: 'Cari',
};

/**
 * Odeme yontemi dokumu — kafe ve magaza takip ekranlarinda ayni kart.
 * Cariye yazilan satis buraya girmez; tahsil edildiginde alindigi
 * yontemin (nakit/kart/havale) satirina eklenir. Cariye yazilan tutar
 * bilgi olarak altta gosterilir.
 */
export function PaymentMethodCard(props: { rows: PaymentMethodRow[]; onAccount?: number }) {
  const total = props.rows.reduce((sum, row) => sum + row.amount, 0);
  return (
    <div className="card card__body">
      <p className="section-title">Ödeme yöntemi</p>
      {props.rows.length === 0 ? (
        <div className="empty">Bugün tahsilat yok</div>
      ) : (
        <>
          {props.rows.map((row) => (
            <div className="kv" key={row.method}>
              <span>
                {PAYMENT_LABEL[row.method] ?? row.method}
                <span style={{ color: 'var(--text-muted)' }}> · {row.count} işlem</span>
              </span>
              <span className="num">{formatTRY(row.amount)}</span>
            </div>
          ))}
          <div className="kv" style={{ fontWeight: 700 }}>
            <span>Toplam</span>
            <span className="num">{formatTRY(total)}</span>
          </div>
        </>
      )}
      {(props.onAccount ?? 0) !== 0 && (
        <div className="kv" style={{ color: 'var(--text-muted)' }}>
          <span>Cariye yazılan (tahsil edilince ciroya girer)</span>
          <span className="num">{formatTRY(props.onAccount ?? 0)}</span>
        </div>
      )}
    </div>
  );
}
