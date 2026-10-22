import { useEffect, useState } from 'react';
import { formatTRY } from '@denoor/shared';
import { ISLETME_ADI_KEY } from '../app/providers';

/** Kasada giris yapilmis kafenin adi; yoksa urun adi */
function isletmeAdiOku(): string {
  try {
    return localStorage.getItem(ISLETME_ADI_KEY) || 'DENOOR';
  } catch {
    return 'DENOOR';
  }
}

/**
 * Musteri ekraninin okudugu alanlar.
 *
 * Kafe adisyonu (Order) bu bicimi zaten tasir; magaza kasasi da sepetini ayni
 * bicimde gonderir. Ekran hangi kasadan geldigini bilmek zorunda degildir.
 */
export interface CfdSiparis {
  /** Magazada satis kaydedilmeden once kod yoktur */
  code: string | null;
  lines: Array<{ id: string; name: string; quantity: number | string; gross: number; isVoid?: boolean }>;
  payments: Array<{ amount: number; document?: { state: string } | null }>;
  subtotal: number;
  total: number;
  lineDiscountTotal: number;
  orderDiscountTotal: number;
}

export function CustomerDisplay() {
  const [order, setOrder] = useState<CfdSiparis | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<'pending' | 'success'>('pending');
  const [isletmeAdi, setIsletmeAdi] = useState(isletmeAdiOku);

  // Kasa ayni tarayicida baska bir kafeyle giris yaparsa ad da guncellenir
  useEffect(() => {
    const guncelle = (event: StorageEvent) => {
      if (event.key === ISLETME_ADI_KEY) setIsletmeAdi(isletmeAdiOku());
    };
    window.addEventListener('storage', guncelle);
    return () => window.removeEventListener('storage', guncelle);
  }, []);

  useEffect(() => {
    const channel = new BroadcastChannel('denoor_cfd');

    channel.onmessage = (event) => {
      if (event.data.type === 'ORDER_UPDATED') {
        setOrder(event.data.payload);
        setPaymentStatus('pending');
      } else if (event.data.type === 'PAYMENT_SUCCESS') {
        setPaymentStatus('success');
      } else if (event.data.type === 'CLEAR') {
        setOrder(null);
        setPaymentStatus('pending');
      }
    };

    return () => {
      channel.close();
    };
  }, []);

  // Kasa uygulamasi pencereyi zaten tam ekran acar. Duz tarayicida tam ekran
  // ancak bir dokunusla verilebilir: ekrana bir kez dokunmak yeter.
  useEffect(() => {
    const tamEkran = () => {
      if (!document.fullscreenElement) {
        void document.documentElement.requestFullscreen?.().catch(() => undefined);
      }
    };
    document.addEventListener('pointerdown', tamEkran);
    return () => document.removeEventListener('pointerdown', tamEkran);
  }, []);

  if (!order || order.lines.length === 0) {
    return (
      <div className="cfd cfd--idle">
        <div className="cfd__logo">{isletmeAdi}</div>
        <div className="cfd__welcome">Hosgeldiniz</div>
        <div className="cfd__subtitle">Siparişiniz buraya yansıyacaktır</div>
      </div>
    );
  }

  if (paymentStatus === 'success') {
    return (
      <div className="cfd cfd--success">
        <div className="cfd__icon">✅</div>
        <div className="cfd__welcome">Tesekkur Ederiz!</div>
        <div className="cfd__subtitle">Ödemeniz başarıyla alındı. Afiyet olsun.</div>
      </div>
    );
  }

  const lines = order.lines.filter(l => !l.isVoid);
  const paid = order.payments.reduce((total, p) => (p.document?.state === 'FAILED' ? total : total + p.amount), 0);
  const due = Math.max(0, order.total - paid);

  return (
    <div className="cfd">
      <div className="cfd__main">
        <div className="cfd__header">
          <div className="cfd__logo">{isletmeAdi}</div>
          {order.code && <div className="cfd__orderno">Siparis {order.code}</div>}
        </div>

        <div className="cfd__lines">
          {lines.map((line) => (
            <div key={line.id} className="cfd-line">
              <div className="cfd-line__qty">{Number(line.quantity)}x</div>
              <div className="cfd-line__name">{line.name}</div>
              <div className="cfd-line__price">{formatTRY(line.gross)}</div>
            </div>
          ))}
        </div>

        <div className="cfd__footer">
          <div className="cfd-totals">
            <div className="cfd-totals__row">
              <span>Ara Toplam</span>
              <span>{formatTRY(order.subtotal)}</span>
            </div>
            {(order.lineDiscountTotal + order.orderDiscountTotal) > 0 && (
              <div className="cfd-totals__row cfd-totals__row--discount">
                <span>İskonto</span>
                <span>-{formatTRY(order.lineDiscountTotal + order.orderDiscountTotal)}</span>
              </div>
            )}
            <div className="cfd-totals__grand">
              <span>ÖDENECEK TUTAR</span>
              <strong>{formatTRY(due)}</strong>
            </div>
          </div>
        </div>
      </div>
      <div className="cfd__side">
        {/* Buraya sonradan donen urun fotograflari veya QR kod eklenebilir */}
        <div className="cfd__promo">
          <div className="cfd__promo-text">Afiyet Olsun</div>
        </div>
      </div>
    </div>
  );
}
