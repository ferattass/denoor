/** Yazarkasa katmaninin uretebilecegi hata sinifları */
export const OkcErrorCode = {
  /** Cihaza baglanti yok */
  NOT_CONNECTED: 'NOT_CONNECTED',
  /** Cihaz cevap vermedi — belge durumu BILINMIYOR, kurtarma gerekir */
  TIMEOUT: 'TIMEOUT',
  /** Cihaz baska bir islemle mesgul */
  DEVICE_BUSY: 'DEVICE_BUSY',
  /** Kagit bitti */
  PAPER_OUT: 'PAPER_OUT',
  /** Mali gun kapali / Z raporu bekliyor */
  FISCAL_DAY_CLOSED: 'FISCAL_DAY_CLOSED',
  /** Banka karti reddedildi */
  PAYMENT_DECLINED: 'PAYMENT_DECLINED',
  /** Kullanici cihaz uzerinden iptal etti */
  CANCELLED_BY_USER: 'CANCELLED_BY_USER',
  /** Cerceve/CRC bozuk, beklenmeyen cevap */
  PROTOCOL_ERROR: 'PROTOCOL_ERROR',
  /** Istek cihaz tarafindan gecersiz bulundu */
  INVALID_REQUEST: 'INVALID_REQUEST',
  UNKNOWN: 'UNKNOWN',
} as const;
export type OkcErrorCode = (typeof OkcErrorCode)[keyof typeof OkcErrorCode];

export class OkcError extends Error {
  readonly code: OkcErrorCode;
  /** Cihazin dondurdugu ham hata kodu (destek ekibi icin) */
  readonly deviceCode?: string;
  /**
   * true ise belgenin cihazda olusup olusmadigi BILINMIYOR.
   * Bu durumda kesinlikle yeniden satis gonderilmez; once recover() cagrilir.
   */
  readonly indeterminate: boolean;

  constructor(
    code: OkcErrorCode,
    message: string,
    options?: { deviceCode?: string; indeterminate?: boolean; cause?: unknown },
  ) {
    super(message, options?.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = 'OkcError';
    this.code = code;
    this.deviceCode = options?.deviceCode;
    this.indeterminate = options?.indeterminate ?? code === OkcErrorCode.TIMEOUT;
  }

  /** Kasiyere gosterilecek Turkce mesaj */
  get userMessage(): string {
    switch (this.code) {
      case OkcErrorCode.NOT_CONNECTED:
        return 'Yazarkasaya baglanilamadi. Kablo ve cihaz acik mi kontrol edin.';
      case OkcErrorCode.TIMEOUT:
        return 'Yazarkasa cevap vermedi. Fisin basilip basilmadigi kontrol ediliyor.';
      case OkcErrorCode.DEVICE_BUSY:
        return 'Yazarkasa mesgul. Cihazdaki islemi bitirip tekrar deneyin.';
      case OkcErrorCode.PAPER_OUT:
        return 'Yazarkasada kagit bitti. Rulo takip tekrar deneyin.';
      case OkcErrorCode.FISCAL_DAY_CLOSED:
        return 'Mali gun kapali. Once Z raporu alinmali.';
      case OkcErrorCode.PAYMENT_DECLINED:
        return 'Kart odemesi reddedildi. Baska kart veya nakit deneyin.';
      case OkcErrorCode.CANCELLED_BY_USER:
        return 'Islem cihaz uzerinden iptal edildi.';
      default:
        return 'Yazarkasa hatasi. Fis kesilmedi, tekrar deneyin.';
    }
  }
}
