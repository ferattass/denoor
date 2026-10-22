/**
 * Fis / mutfak yazicisi sozlesmesi.
 *
 * Yazarkasa ile ayni felsefe: uygulamanin geri kalani yalnizca bu arayuzu
 * tanir. Yazici Epson mu, Xprinter mi, USB mi Ethernet mi — degisen tek sey
 * bu arayuzun uygulamasidir.
 *
 * ONEMLI: burada basilan sey MALI FIS DEGILDIR. Mali fis yalnizca yazarkasadan
 * cikar (bkz. `OkcDriver`). Bu yazici adisyon ozeti, mutfak fisi ve kasa
 * raporu gibi mali olmayan ciktilar icindir.
 */

export const PrinterErrorCode = {
  /** Yaziciya baglanilamadi (kapali, kablo cikmis, IP degismis) */
  NOT_CONNECTED: 'NOT_CONNECTED',
  /** Yazici cevap vermedi */
  TIMEOUT: 'TIMEOUT',
  /** Kagit bitti */
  PAPER_OUT: 'PAPER_OUT',
  /** Kapak acik */
  COVER_OPEN: 'COVER_OPEN',
  /** Gonderilen is gecersiz (bos blok listesi, cok uzun metin ...) */
  INVALID_JOB: 'INVALID_JOB',
  /** Bu kasada tanimli yazici yok */
  NOT_CONFIGURED: 'NOT_CONFIGURED',
  UNKNOWN: 'UNKNOWN',
} as const;
export type PrinterErrorCode = (typeof PrinterErrorCode)[keyof typeof PrinterErrorCode];

export class PrinterError extends Error {
  readonly code: PrinterErrorCode;

  constructor(code: PrinterErrorCode, message: string, options?: { cause?: unknown }) {
    super(message, options?.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = 'PrinterError';
    this.code = code;
  }

  /** Kasiyere gosterilecek Turkce mesaj */
  get userMessage(): string {
    switch (this.code) {
      case PrinterErrorCode.NOT_CONNECTED:
        return 'Yaziciya ulasilamadi. Fisi Yonetim > Fisler ekranindan tekrar basabilirsiniz.';
      case PrinterErrorCode.TIMEOUT:
        return 'Yazici cevap vermedi. Kagit sikismis olabilir.';
      case PrinterErrorCode.PAPER_OUT:
        return 'Yazicida kagit bitti. Rulo takip tekrar deneyin.';
      case PrinterErrorCode.COVER_OPEN:
        return 'Yazicinin kapagi acik. Kapatip tekrar deneyin.';
      case PrinterErrorCode.NOT_CONFIGURED:
        return 'Bu kasada tanimli yazici yok. Yonetim > Cihazlar ekranindan tanimlayin.';
      default:
        return 'Yazici hatasi. Cikti alinamadi.';
    }
  }
}

export type PrinterAlign = 'left' | 'center' | 'right';

/**
 * Ciktinin yapi taslari.
 *
 * Sunucu bicimlendirmeyi degil, ANLAMI gonderir; ESC/POS baytlarina cevirme
 * isi kafedeki kopruye birakilir. Boylece yazici modeli degisince sunucu
 * kodu degismez.
 */
export type PrinterBlock =
  | {
      type: 'text';
      text: string;
      align?: PrinterAlign;
      bold?: boolean;
      /** 1 = normal, 2 = iki kat genis */
      width?: 1 | 2;
      /** 1 = normal, 2 = iki kat yuksek */
      height?: 1 | 2;
    }
  /** Solda ad, sagda tutar — kagit genisligine gore noktalarla doldurulur */
  | { type: 'columns'; left: string; right: string; bold?: boolean }
  /** Kesik cizgi ayirac */
  | { type: 'line'; char?: string }
  | { type: 'feed'; lines: number }
  | { type: 'qr'; value: string; size?: number };

export interface PrinterJob {
  /**
   * Bu ciktinin benzersiz referansi.
   *
   * Yazarkasadaki `clientRef` ile ayni gorevi gorur: kopru ayni referansi
   * ikinci kez gorurse KAGIDI TEKRAR HARCAMAZ, onceki sonucu doner.
   */
  jobRef: string;
  /**
   * Hangi yazici — kasadaki fis yazicisi mi, mutfaktaki mi.
   *
   * NOT: su an kopruye TEK yazici tanitiliyor; iki rol de ayni yaziciya
   * gider. Mutfak yazicisi ayri tanimlanmaya baslandiginda yonlendirme
   * `BridgeAgent` icinde bu alana bakarak yapilir.
   */
  role?: 'RECEIPT' | 'KITCHEN';
  blocks: PrinterBlock[];
  /** Sonunda kagidi kes */
  cut?: boolean;
  /** Ciktidan sonra para cekmecesini ac (nakit odeme) */
  openDrawer?: boolean;
  /** Kac kopya (mutfak + bar icin 2 olabilir) */
  copies?: number;
}

export interface PrinterResult {
  jobRef: string;
  printedAt: Date;
  /** Isi hangi yazici basti — loglarda gorunur */
  printer: string;
  /** Ayni referans daha once basildigi icin tekrar basilmadi */
  duplicate?: boolean;
}

export interface PrinterStatus {
  name: string;
  online: boolean;
  paperOk: boolean;
  error?: string;
}

export interface PrinterDriver {
  readonly name: string;
  status(): Promise<PrinterStatus>;
  print(job: PrinterJob): Promise<PrinterResult>;
  /** Para cekmecesi genelde yaziciya baglidir, yazarkasaya degil */
  openDrawer(): Promise<void>;
  close(): Promise<void>;
}
