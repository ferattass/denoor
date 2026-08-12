import { formatTRY } from '@denoor/shared';
import { Modal } from '../../components/Modal';
import type { ReceiptView } from '../../lib/types';

const METHOD_LABEL: Record<string, string> = {
  CASH: 'Nakit',
  CARD: 'Kredi Karti',
  MEAL_CARD: 'Yemek Karti',
  TRANSFER: 'Havale',
  TREAT: 'Ikram',
};

/**
 * Fis onizlemesi.
 *
 * Mali fis yazarkasadan cikar; bu ekran bilgi fisidir. Cihaz sahte surucuyle
 * calisiyorsa bu acikca yazilir — kimse elindeki cikti mali sanmasin.
 */
export function ReceiptModal({ receipt, onClose }: { receipt: ReceiptView; onClose: () => void }) {
  return (
    <Modal
      title="Fis"
      onClose={onClose}
      actions={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Kapat
          </button>
          <button type="button" className="btn btn--primary" onClick={() => window.print()}>
            🖨 Yazdir
          </button>
        </>
      }
    >
      <div style={{ fontFamily: 'ui-monospace, monospace', fontSize: 13 }}>
        <div style={{ textAlign: 'center', marginBottom: 12 }}>
          <div style={{ fontWeight: 700, fontSize: 16 }}>{receipt.businessName}</div>
          <div style={{ color: 'var(--text-muted)' }}>
            {receipt.tableName} · {receipt.orderCode}
          </div>
          {receipt.closedAt && (
            <div style={{ color: 'var(--text-muted)' }}>
              {new Date(receipt.closedAt).toLocaleString('tr-TR')}
            </div>
          )}
        </div>

        <table className="table" style={{ boxShadow: 'none' }}>
          <tbody>
            {receipt.lines.map((line, index) => (
              <tr key={`${line.name}-${index}`}>
                <td>
                  {line.quantity} × {line.name}
                  {line.isTreat && <span className="badge badge--new" style={{ marginLeft: 6 }}>Ikram</span>}
                </td>
                <td className="num">{formatTRY(line.gross)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="totals" style={{ border: 'none' }}>
          <div className="totals__row">
            <span>Ara toplam</span>
            <strong>{formatTRY(receipt.subtotal)}</strong>
          </div>
          {receipt.discountTotal > 0 && (
            <div className="totals__row totals__row--discount">
              <span>Iskonto</span>
              <strong>-{formatTRY(receipt.discountTotal)}</strong>
            </div>
          )}
          {receipt.treatTotal > 0 && (
            <div className="totals__row">
              <span>Ikram</span>
              <strong>{formatTRY(receipt.treatTotal)}</strong>
            </div>
          )}
          {receipt.vatBreakdown?.map((bucket) => (
            <div className="totals__row" key={bucket.rate}>
              <span>KDV %{bucket.rate}</span>
              <strong>{formatTRY(bucket.vat)}</strong>
            </div>
          ))}
          <div className="totals__grand">
            <span>Toplam</span>
            <b>{formatTRY(receipt.total)}</b>
          </div>
        </div>

        <div style={{ marginTop: 10 }}>
          {receipt.payments.map((payment, index) => (
            <div className="totals__row" key={index}>
              <span>{METHOD_LABEL[payment.method] ?? payment.method}</span>
              <strong>{formatTRY(payment.amount)}</strong>
            </div>
          ))}
          {receipt.payments.some((payment) => (payment.changeGiven ?? 0) > 0) && (
            <div className="totals__row">
              <span>Para ustu</span>
              <strong>
                {formatTRY(
                  receipt.payments.reduce((total, payment) => total + (payment.changeGiven ?? 0), 0),
                )}
              </strong>
            </div>
          )}
        </div>

        {receipt.fiscal?.receiptNo && (
          <div style={{ marginTop: 12, textAlign: 'center', color: 'var(--text-muted)' }}>
            Fis No: {receipt.fiscal.receiptNo}
            {receipt.fiscal.zNo ? ` · Z: ${receipt.fiscal.zNo}` : ''}
            {receipt.fiscal.deviceSerial ? ` · ${receipt.fiscal.deviceSerial}` : ''}
          </div>
        )}

        {!receipt.isFiscalDevice && (
          <div
            className="badge badge--warn"
            style={{ display: 'block', textAlign: 'center', marginTop: 12, padding: 8 }}
          >
            Sahte yazarkasa — bu cikti mali fis degildir
          </div>
        )}

        <div style={{ marginTop: 12, textAlign: 'center', color: 'var(--text-muted)' }}>
          {receipt.footer.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </div>
      </div>
    </Modal>
  );
}
