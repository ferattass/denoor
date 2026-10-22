import { useState } from 'react';
import { createPortal } from 'react-dom';
import { formatTRY } from '@denoor/shared';
import { Modal } from '../../components/Modal';
import { fisYazdir } from '../../lib/yazdir';
import type { ReceiptView } from '../../lib/types';

/** Fis ustunde odeme adlari — yazarkasa fisindeki kisaltmalarla ayni */
const ODEME_ADI: Record<string, string> = {
  CASH: 'NAKİT',
  CARD: 'K. KARTI',
  MEAL_CARD: 'YEMEK KARTI',
  TRANSFER: 'HAVALE',
  TREAT: 'İKRAM',
  ACCOUNT: 'CARİ HESAP',
};

/** Satir tutarlarinda para isareti tekrar etmez; yalnizca TOPLAM'da durur */
const tutar = (kurus: number) => formatTRY(kurus).replace(/\s*₺\s*/, '');

const adet = (miktar: number) => Number(miktar).toLocaleString('tr-TR', { maximumFractionDigits: 3 });

function Satir({ sol, sag, className }: { sol: string; sag: string; className?: string }) {
  return (
    <div className={`fis__satir${className ? ` ${className}` : ''}`}>
      <span>{sol}</span>
      <span>{sag}</span>
    </div>
  );
}

/**
 * Fisin govdesi.
 *
 * Iki yerde birden kullanilir: ekrandaki onizlemede ve kagida giden blokta.
 * Ikisi ayni bilesen oldugu icin personelin ekranda gordugu ile yazicidan
 * cikan sey ayrisamaz.
 *
 * Duzen isletmenin alistigi yazarkasa bilgi fisini izler (tarih / SAAT /
 * Fis No, urun · KDV orani · tutar, TOPLAM KDV, GENEL TOPLAM, INDIRIM,
 * TOPLAM, odeme, "BILGI FISIDIR"); kafe ve magaza ayni fisi basar.
 * Uygulamanin tablo ve kart siniflari BILEREK kullanilmaz: ekran icin
 * yapilmis golge ve gri tonlar termal kagitta noktali, okunmaz cikiyordu.
 */
function ReceiptBody({ receipt }: { receipt: ReceiptView }) {
  const zaman = new Date(receipt.closedAt ?? receipt.openedAt);
  const tarih = zaman
    .toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' })
    .replace(/\./g, '/');
  const saat = zaman.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  const fisNo = receipt.fiscal?.receiptNo ?? null;
  const oranlar = receipt.vatBreakdown ?? [];
  const kdvToplam = oranlar.reduce((total, bucket) => total + bucket.vat, 0);
  const paraUstu = receipt.payments.reduce((total, payment) => total + (payment.changeGiven ?? 0), 0);
  // "Bilgi fisidir" zaten buyuk yaziliyor; ayar dosyasindaki ayni cumle tekrar basilmasin.
  const altYazilar = receipt.footer.filter((line) => !/bilgi\s+fi[sş]i/i.test(line));
  const tesekkurVar = altYazilar.some((line) => /te[sş]ekk[uü]r/i.test(line));

  return (
    <div className="fis">
      <div className="fis__marka">{receipt.businessName}</div>
      {receipt.tableName && <div className="fis__bilgi">{receipt.tableName}</div>}

      <div className="fis__ust">
        <Satir sol={tarih} sag={`SAAT ${saat}`} />
        <Satir sol={`Fiş No: ${fisNo ?? receipt.orderCode}`} sag={fisNo ? receipt.orderCode : ''} />
      </div>

      <div className="fis__cizgi" />

      {receipt.lines.map((line, index) => (
        <div className="fis__kalem" key={`${line.name}-${index}`}>
          <span className="fis__kalem-ad">
            {line.name}
            {line.isTreat ? ' (İkram)' : ''}
          </span>
          <span className="fis__kalem-kdv">{line.vatRate != null ? `%${line.vatRate}` : ''}</span>
          <span className="fis__kalem-tutar">{tutar(line.gross)}</span>
          {line.quantity !== 1 && (
            <span className="fis__birim">
              {adet(line.quantity)} x {tutar(line.unitPrice)}
            </span>
          )}
        </div>
      ))}

      <div className="fis__cizgi fis__cizgi--duz" />

      {kdvToplam > 0 && <Satir sol="TOPLAM KDV" sag={tutar(kdvToplam)} />}
      {oranlar.length > 1 &&
        oranlar.map((bucket) => (
          <Satir
            key={bucket.rate}
            className="fis__satir--ince"
            sol={`KDV %${bucket.rate}`}
            sag={tutar(bucket.vat)}
          />
        ))}
      <Satir sol="GENEL TOPLAM" sag={tutar(receipt.subtotal)} />
      {receipt.treatTotal > 0 && <Satir sol="İKRAM" sag={tutar(receipt.treatTotal)} />}
      {receipt.discountTotal > 0 && <Satir sol="İNDİRİM" sag={tutar(receipt.discountTotal)} />}

      <div className="fis__toplam">
        <span>TOPLAM</span>
        <span>{formatTRY(receipt.total)}</span>
      </div>

      {receipt.payments.map((payment, index) => (
        <Satir
          key={index}
          sol={ODEME_ADI[payment.method] ?? payment.method}
          sag={tutar(payment.amount)}
        />
      ))}
      {paraUstu > 0 && <Satir sol="PARA ÜSTÜ" sag={tutar(paraUstu)} />}

      <div className="fis__bilgi-fisi">BİLGİ FİŞİDİR</div>
      {!tesekkurVar && <div className="fis__foot">Teşekkür ederiz</div>}
      {altYazilar.map((line) => (
        <div className="fis__foot" key={line}>
          {line}
        </div>
      ))}
    </div>
  );
}

/**
 * Fis onizlemesi.
 *
 * Mali fis yazarkasadan cikar; bu ekran bilgi fisidir. Cihaz sahte surucuyle
 * calisiyorsa bu acikca yazilir — kimse elindeki cikti mali sanmasin.
 *
 * "Yazdir" tek dokunustur: kasa uygulamasinda cikti dogrudan yaziciya gider,
 * arada hedef/kopya sorulmaz. Fisin kagida giden kopyasi ekrandakinden ayri
 * bir blok olarak govdenin sonuna asilir; boylece kagida yalnizca fis basilir,
 * arkadaki satis ekrani sayfalarca bos kagit harcamaz.
 */
export function ReceiptModal({ receipt, onClose }: { receipt: ReceiptView; onClose: () => void }) {
  const [hata, setHata] = useState<string | null>(null);
  const [basiliyor, setBasiliyor] = useState(false);

  async function yazdir() {
    setBasiliyor(true);
    setHata(null);
    try {
      const sonuc = await fisYazdir();
      if (!sonuc.ok) setHata(sonuc.mesaj ?? 'Yazici yanit vermedi.');
    } catch {
      setHata('Yazdirma baslatilamadi.');
    } finally {
      setBasiliyor(false);
    }
  }

  return (
    <>
      <Modal
        title="Fis"
        onClose={onClose}
        actions={
          <>
            <button type="button" className="btn" onClick={onClose}>
              Kapat
            </button>
            <button type="button" className="btn btn--primary" disabled={basiliyor} onClick={yazdir}>
              {basiliyor ? 'Yazdırılıyor…' : '🖨 Yazdır'}
            </button>
          </>
        }
      >
        <ReceiptBody receipt={receipt} />
        {hata && (
          <div className="fis__hata">Fis yazdirilamadi: {hata}</div>
        )}
      </Modal>

      {createPortal(
        <div className="fis-cikti" aria-hidden="true">
          <ReceiptBody receipt={receipt} />
        </div>,
        document.body,
      )}
    </>
  );
}
