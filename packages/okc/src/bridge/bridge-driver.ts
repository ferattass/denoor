import { OkcError, OkcErrorCode } from '../errors';
import { PrinterError, PrinterErrorCode } from '../printer/types';
import type {
  PrinterDriver,
  PrinterJob,
  PrinterResult,
  PrinterStatus,
} from '../printer/types';
import type {
  OkcDriver,
  OkcRecovery,
  OkcRefundRequest,
  OkcReport,
  OkcSaleRequest,
  OkcStatus,
  OkcReceipt,
} from '../types';
import {
  BridgeCommandKind,
  decodeResult,
  fromWireError,
  isDocumentCommand,
  newCommand,
  type BridgeCommand,
  type BridgePayload,
  type BridgeResponse,
  type BridgeResult,
} from './protocol';

/**
 * Koprunun sunucu tarafindaki ucu.
 *
 * Tasima (socket.io, test icin sahte kanal) buradan AYRI tutuldu: sunucu
 * `BridgeLink`i socket.io ile, testler bellek ici bir kanal ile uygular.
 */
export interface BridgeLink {
  /** Loglarda gorunen hedef adi, orn. "kafe-kasa (Merkez)" */
  readonly name: string;
  /** Kafedeki kopru su an bagli mi */
  isConnected(): boolean;
  /**
   * Komutu kopruye gonderir ve cevabini bekler.
   *
   * SOZLESME: bu cagri reddedilirse hatanin `indeterminate` degeri DOGRU
   * olmalidir. Komut kopruye HIC gitmediyse false, gittikten sonra baglanti
   * koptuysa/zaman asimina ugradiysa true. Sunucunun cift fis kesmemesi
   * bu ayrima baglidir.
   */
  send(command: BridgeCommand): Promise<BridgeResponse>;
}

export interface BridgeOkcDriverOptions {
  link: BridgeLink;
  /** Normal komutlar icin sure asimi */
  timeoutMs?: number;
  /** Kart odemesi cihazda musteriyi bekler; cok daha uzun */
  paymentTimeoutMs?: number;
  logger?: (event: string, detail?: unknown) => void;
}

const NOT_CONNECTED_MESSAGE =
  'Kafedeki kopru bagli degil; yazarkasaya ulasilamiyor. (DENOOR kasa programi acik mi?)';

/**
 * Sunucudaki yazarkasa surucusu — komutlari kafedeki kopruye tasir.
 *
 * `Gmp3Driver` ile ayni arayuzu uygular; POS ve odeme kodu ikisini
 * birbirinden ayirt etmez. Fark yalnizca komutun nereye gittigidir:
 * TCP soketi yerine kafedeki Electron uygulamasina.
 *
 * KOPRU YOKSA NE OLUR:
 * `NOT_CONNECTED` + `indeterminate: false` hatasi verilir. Odeme katmani
 * bunu zaten taniyor ve `allowOfflineSales` ayarina gore ya satisi
 * "fisi bekliyor" olarak kaydediyor ya da reddediyor. Burada yeni bir
 * davranis UYDURULMAZ; yalnizca dogru hata sinifi uretilir.
 */
export class BridgeOkcDriver implements OkcDriver {
  readonly name = 'bridge';

  private readonly link: BridgeLink;
  private readonly timeoutMs: number;
  private readonly paymentTimeoutMs: number;
  private readonly log: (event: string, detail?: unknown) => void;

  constructor(options: BridgeOkcDriverOptions) {
    this.link = options.link;
    this.timeoutMs = options.timeoutMs ?? 15_000;
    this.paymentTimeoutMs = options.paymentTimeoutMs ?? 120_000;
    this.log = options.logger ?? (() => undefined);
  }

  /**
   * Baglantiyi kopru kurar, sunucu degil.
   *
   * Bu yuzden `connect()` bir sey YAPMAZ: sunucunun "bagla" diyebilecegi bir
   * taraf yok. Hata, komut gonderilirken uretilir; boylece odeme akisi
   * hatayi dogru yerde (satisin icinde) gorur.
   */
  async connect(): Promise<void> {
    this.log('bridge.connect', { link: this.link.name, connected: this.link.isConnected() });
  }

  async disconnect(): Promise<void> {
    // Soketin sahibi sunucu degil; kapatilacak bir sey yok.
  }

  isConnected(): boolean {
    return this.link.isConnected();
  }

  async ping(): Promise<boolean> {
    if (!this.link.isConnected()) return false;
    try {
      return await this.call(BridgeCommandKind.OKC_PING, null, 5_000);
    } catch {
      return false;
    }
  }

  /** Durum sorgusu ASLA patlamaz: rozet icin kullanilir, satisi durdurmaz */
  async status(): Promise<OkcStatus> {
    if (!this.link.isConnected()) {
      // Rozetin altindaki metin dogrudan personele gorunur; "yazarkasa
      // kapali" demek yanlis yere baktirir, sorun kafedeki kasa programinda.
      return {
        online: false,
        paperOk: false,
        fiscalDayOpen: false,
        lastZNo: null,
        deviceTime: null,
        device: null,
        error: NOT_CONNECTED_MESSAGE,
      };
    }
    try {
      return await this.call(BridgeCommandKind.OKC_STATUS, null, this.timeoutMs);
    } catch (error) {
      const message =
        error instanceof OkcError || error instanceof PrinterError
          ? error.userMessage
          : (error as Error).message;
      return {
        online: false,
        paperOk: false,
        fiscalDayOpen: false,
        lastZNo: null,
        deviceTime: null,
        device: null,
        error: message,
      };
    }
  }

  sale(request: OkcSaleRequest): Promise<OkcReceipt> {
    return this.call(BridgeCommandKind.OKC_SALE, request, this.paymentTimeoutMs);
  }

  refund(request: OkcRefundRequest): Promise<OkcReceipt> {
    return this.call(BridgeCommandKind.OKC_REFUND, request, this.paymentTimeoutMs);
  }

  recover(clientRef: string): Promise<OkcRecovery> {
    return this.call(BridgeCommandKind.OKC_RECOVER, { clientRef }, this.timeoutMs);
  }

  xReport(): Promise<OkcReport> {
    return this.call(BridgeCommandKind.OKC_X_REPORT, null, this.timeoutMs);
  }

  zReport(): Promise<OkcReport> {
    // Z raporu cihazda uzun surer (gun sonu sayaclari)
    return this.call(BridgeCommandKind.OKC_Z_REPORT, null, Math.max(this.timeoutMs, 60_000));
  }

  async openDrawer(): Promise<void> {
    await this.call(BridgeCommandKind.OKC_OPEN_DRAWER, null, this.timeoutMs);
  }

  private async call<K extends BridgeCommandKind>(
    kind: K,
    payload: BridgePayload<K>,
    timeoutMs: number,
  ): Promise<BridgeResult<K>> {
    const command = newCommand(kind, payload, timeoutMs);

    // Kopru hic bagli degilse komut YOLA CIKMAZ. Bu ayrim kritiktir:
    // yola cikmamis bir satis "fis kesilmedi" demektir (cevrimdisi satis
    // guvenle kaydedilir), yolda kaybolan satis ise "bilinmiyor" demektir.
    if (!this.link.isConnected()) {
      throw new OkcError(OkcErrorCode.NOT_CONNECTED, NOT_CONNECTED_MESSAGE, {
        indeterminate: false,
      });
    }

    let response: BridgeResponse;
    try {
      response = await this.link.send(command);
    } catch (error) {
      throw this.normalize(error, kind);
    }

    if (response.id !== command.id) {
      // Kanal yanlis cevabi eslestirmis. Belge komutunda bu, baskasinin
      // fisini bizim fisimiz sanmak demektir; kabul edilemez.
      throw new OkcError(
        OkcErrorCode.PROTOCOL_ERROR,
        `Kopru cevabi baska bir komuta ait (${response.id} != ${command.id})`,
        { indeterminate: isDocumentCommand(kind) },
      );
    }

    if (!response.ok) {
      const error = fromWireError(response.error);
      this.log('bridge.error', { kind, code: response.error.code });
      throw error;
    }

    return decodeResult(kind, response.result);
  }

  /**
   * Kanaldan gelen ham hatayi surucu hatasina cevirir.
   *
   * Kanal zaten dogru sinifi urettiyse dokunulmaz. Beklenmeyen bir hata
   * (soket kutuphanesinden gelen bir istisna gibi) belge komutunda
   * KORKAK yorumlanir: akibet bilinmiyor kabul edilir.
   */
  private normalize(error: unknown, kind: BridgeCommandKind): Error {
    if (error instanceof OkcError) {
      if (isDocumentCommand(kind) && !error.indeterminate && error.code === OkcErrorCode.TIMEOUT) {
        return new OkcError(error.code, error.message, { indeterminate: true });
      }
      return error;
    }
    if (error instanceof PrinterError) return error;

    const message = error instanceof Error ? error.message : String(error);
    return new OkcError(
      isDocumentCommand(kind) ? OkcErrorCode.TIMEOUT : OkcErrorCode.UNKNOWN,
      `Kopru hatasi: ${message}`,
      { indeterminate: isDocumentCommand(kind), cause: error },
    );
  }
}

/**
 * Termal yazicinin sunucu tarafindaki ucu.
 *
 * Ayni kopruyu kullanir; fis ciktisi da kafedeki yaziciya ayni yoldan gider.
 */
export class BridgePrinter implements PrinterDriver {
  readonly name = 'bridge';

  constructor(
    private readonly link: BridgeLink,
    private readonly timeoutMs = 20_000,
  ) {}

  async status(): Promise<PrinterStatus> {
    if (!this.link.isConnected()) {
      return { name: this.name, online: false, paperOk: false, error: NOT_CONNECTED_MESSAGE };
    }
    try {
      const command = newCommand(BridgeCommandKind.PRINTER_STATUS, null, this.timeoutMs);
      const response = await this.link.send(command);
      if (!response.ok || response.id !== command.id) {
        return { name: this.name, online: false, paperOk: false, error: 'Yazici durumu okunamadi' };
      }
      return decodeResult(BridgeCommandKind.PRINTER_STATUS, response.result);
    } catch (error) {
      return {
        name: this.name,
        online: false,
        paperOk: false,
        error: (error as Error).message,
      };
    }
  }

  async print(job: PrinterJob): Promise<PrinterResult> {
    if (!this.link.isConnected()) {
      throw new PrinterError(PrinterErrorCode.NOT_CONNECTED, NOT_CONNECTED_MESSAGE);
    }
    const command = newCommand(BridgeCommandKind.PRINTER_PRINT, job, this.timeoutMs);
    const response = await this.link.send(command);
    if (response.id !== command.id) {
      throw new PrinterError(PrinterErrorCode.UNKNOWN, 'Kopru cevabi baska bir isle eslesti');
    }
    if (!response.ok) throw fromWireError(response.error);
    return decodeResult(BridgeCommandKind.PRINTER_PRINT, response.result);
  }

  async openDrawer(): Promise<void> {
    if (!this.link.isConnected()) {
      throw new PrinterError(PrinterErrorCode.NOT_CONNECTED, NOT_CONNECTED_MESSAGE);
    }
    const command = newCommand(BridgeCommandKind.OKC_OPEN_DRAWER, null, this.timeoutMs);
    const response = await this.link.send(command);
    if (!response.ok) throw fromWireError(response.error);
  }

  async close(): Promise<void> {
    // Soketin sahibi kopru; kapatilacak bir sey yok.
  }
}
