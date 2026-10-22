import type { Kurus, PaymentMethod, VatRate } from '@denoor/shared';

/**
 * Yazarkasa (OKC) surucu sozlesmesi.
 *
 * Uygulamanin geri kalani bu arayuzden baskasini tanimaz. Ingenico, Hugin,
 * Beko, Profilo — hangisi alinirsa alinsin yalnizca bu arayuzun yeni bir
 * uygulamasi yazilir, POS kodu degismez.
 *
 * TASARIM KURALI: mali fis kesmek geri alinamaz bir istir. Bu yuzden her satis
 * bizim urettigimiz benzersiz bir `clientRef` ile gonderilir. Cevap gelmezse
 * ASLA yeniden satis gonderilmez; once recover(clientRef) ile cihaza
 * "bu belgeyi kestin mi?" diye sorulur. Cift fis kesilmesinin tek onlemi budur.
 */

export interface OkcDeviceInfo {
  vendor: string;
  model: string;
  /** Cihazin mali seri numarasi (fis uzerinde yazar) */
  serialNumber: string;
  /** Yazilim/protokol surumu */
  firmware?: string;
}

export interface OkcStatus {
  online: boolean;
  /** Kagit var mi */
  paperOk: boolean;
  /** Mali gun acik mi — kapaliysa satis yapilamaz, Z gerekir */
  fiscalDayOpen: boolean;
  /** Son alinan Z raporu numarasi */
  lastZNo: number | null;
  /** Cihazin kendi saati — kasa saatiyle uyusmazsa fis saati yanlis olur */
  deviceTime: Date | null;
  device: OkcDeviceInfo | null;
  /** Cihaz bir hata durumundaysa aciklamasi */
  error?: string;
}

export interface OkcLine {
  /** Fise basilacak ad (cihazlar genelde 20-40 karakter kabul eder) */
  name: string;
  /** Adet veya kilo — ondalikli olabilir */
  quantity: number;
  /** KDV DAHIL birim fiyat (kurus) */
  unitPrice: Kurus;
  vatRate: VatRate;
  /** Cihazdaki departman numarasi (KDV orani ile eslesir) */
  departmentNo?: number;
  barcode?: string;
}

export interface OkcDiscount {
  type: 'PERCENT' | 'AMOUNT';
  value: number;
  description?: string;
}

export interface OkcPaymentPart {
  method: PaymentMethod;
  amount: Kurus;
  /** Kart odemesinde taksit sayisi */
  installments?: number;
}

export interface OkcSaleRequest {
  /**
   * Bizim urettigimiz benzersiz referans (odeme kaydinin id'si).
   * Idempotency anahtaridir; ayni referansla ikinci kez fis kesilmez.
   */
  clientRef: string;
  lines: OkcLine[];
  /** Fisin tamamina uygulanan iskonto */
  discount?: OkcDiscount | null;
  payments: OkcPaymentPart[];
  /** Fis ustune basilacak notlar (masa no, garson adi vb.) */
  footerNotes?: string[];
  /** Musteri vergi bilgisi (kurumsal fis istenirse) */
  customer?: {
    title?: string;
    taxNumber?: string;
    taxOffice?: string;
  };
}

export interface OkcVatTotal {
  rate: VatRate;
  net: Kurus;
  vat: Kurus;
  gross: Kurus;
}

/** Cihazin mali fis kestigine dair kanit — veritabanina aynen yazilir */
export interface OkcReceipt {
  clientRef: string;
  /** Cihazin verdigi fis numarasi */
  receiptNo: string;
  /** Ait oldugu Z raporu numarasi */
  zNo: number;
  /** Elektronik kayit unitesi numarasi */
  ekuNo?: string;
  /** Cihazin mali seri numarasi */
  deviceSerial: string;
  /** Cihazin bastigi tarih-saat */
  printedAt: Date;
  total: Kurus;
  vatTotals: OkcVatTotal[];
  payments: OkcPaymentPart[];
  /** Kart odemesi varsa banka slip bilgisi */
  cardSlip?: {
    bank?: string;
    maskedPan?: string;
    authCode?: string;
    installments?: number;
  };
  /**
   * Cihaza ozel kimlikler (ornek: Pavo satis ve kalem Id'leri). Kismi iade
   * bunlarsiz yapilamaz; belgeyle birlikte saklanir ve iadede geri verilir.
   */
  vendor?: Record<string, unknown>;
}

export interface OkcRefundRequest {
  clientRef: string;
  /** Iade edilecek orijinal fis numarasi */
  originalReceiptNo: string;
  originalZNo?: number;
  /**
   * Orijinal fisin toplami. Yalnizca tam iptal destekleyen cihazlar (Pavo)
   * kismi iadeyi bununla ayirt eder.
   */
  originalTotal?: Kurus;
  /** Orijinal fisin `vendor` bilgisi (OkcReceipt.vendor) */
  originalVendor?: Record<string, unknown>;
  /** Ayni fise daha once yapilmis iadelerin `vendor` bilgileri — kalan tutar icin */
  priorRefundVendors?: Array<Record<string, unknown>>;
  lines: OkcLine[];
  payments: OkcPaymentPart[];
  reason?: string;
}

export interface OkcReport {
  type: 'X' | 'Z';
  /** Z raporunda cihazin verdigi numara */
  reportNo?: number;
  printedAt: Date;
  /** Cihazin sayaclarindan okunan toplamlar — kasa mutabakati icin */
  totals: {
    gross: Kurus;
    vatTotals: OkcVatTotal[];
    byPayment: Array<{ method: PaymentMethod; amount: Kurus; count: number }>;
    receiptCount: number;
  };
  /** Cihazin bastigi ham rapor metni (arsivlenir) */
  rawText?: string;
}

/** recover() sonucu: cihazda o referansla belge var mi, yok mu */
export type OkcRecovery =
  | { found: true; receipt: OkcReceipt }
  | { found: false; reason: 'NOT_PRINTED' | 'UNKNOWN_REF' };

export interface OkcDriver {
  /** Surucunun tanimlayici adi — loglarda ve ayarlarda gorunur */
  readonly name: string;

  connect(): Promise<void>;
  disconnect(): Promise<void>;
  isConnected(): boolean;

  /** Cihaz hazir mi, kagit var mi, mali gun acik mi */
  status(): Promise<OkcStatus>;

  /** Mali satis fisi keser. Basarili donerse fis BASILMISTIR. */
  sale(request: OkcSaleRequest): Promise<OkcReceipt>;

  /** Iade/iptal fisi */
  refund(request: OkcRefundRequest): Promise<OkcReceipt>;

  /**
   * Cevapsiz kalan bir belgenin akibetini sorar.
   * Timeout sonrasi ilk yapilacak is budur.
   */
  recover(clientRef: string): Promise<OkcRecovery>;

  xReport(): Promise<OkcReport>;
  zReport(): Promise<OkcReport>;

  /** Para cekmecesini acar (nakit odemede) */
  openDrawer(): Promise<void>;

  /** Baglanti canli mi — saglik kontrolu icin */
  ping(): Promise<boolean>;
}

/** Surucu olaylari — arayuzde "cihaz cevrimdisi" rozeti gostermek icin */
export interface OkcDriverEvents {
  statusChanged: (status: OkcStatus) => void;
  /** Cihazdan gelen bilgilendirme metni (ekranda gosterilir) */
  message: (text: string) => void;
}
