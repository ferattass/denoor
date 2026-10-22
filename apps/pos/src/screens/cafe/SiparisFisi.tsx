import { createPortal } from 'react-dom';
import { formatQty } from '../../lib/format';
import type { Order } from '../../lib/types';

/**
 * Sipariş fişi — fiyatsız.
 *
 * Ödeme fişinden önce hazırlık noktalarına (mutfak, bar…) verilen kâğıt:
 * yalnızca masa, ürün, adet ve not yazar. Para yazmaz ki müşteriye
 * "hesap" diye verilmesin. Ekranda görünmez; `fisYazdir` sırasında basılır
 * (bkz. lib/yazdir.ts ve styles.css .fis-cikti).
 */
export function SiparisFisi({ order }: { order: Order }) {
  const zaman = new Date();
  const tarih = zaman
    .toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' })
    .replace(/\./g, '/');
  const saat = zaman.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  const kalemler = order.lines.filter((line) => !line.isVoid);

  return createPortal(
    <div className="fis-cikti" aria-hidden="true">
      <div className="fis">
        <div className="fis__marka">SİPARİŞ</div>
        <div className="fis__siparis-masa">{order.table?.name ?? 'Paket Servis'}</div>

        <div className="fis__ust">
          <div className="fis__satir">
            <span>{tarih}</span>
            <span>SAAT {saat}</span>
          </div>
          <div className="fis__satir">
            <span>{order.openedBy.name}</span>
            <span>{order.code}</span>
          </div>
        </div>

        <div className="fis__cizgi" />

        {kalemler.map((line) => (
          <div className="fis__siparis-kalem" key={line.id}>
            <span className="fis__siparis-adet">{formatQty(Number(line.quantity))} x</span>
            <span>
              {line.name}
              {line.isTreat ? ' (İkram)' : ''}
              {line.note && <span className="fis__siparis-not">{line.note}</span>}
            </span>
          </div>
        ))}

        <div className="fis__cizgi fis__cizgi--duz" />
        <div className="fis__foot">Ödeme fişi değildir</div>
      </div>
    </div>,
    document.body,
  );
}
