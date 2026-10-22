import { OkcError, OkcErrorCode } from '../errors';
import { MissingPrinter } from '../printer/network-printer';
import { PrinterError, PrinterErrorCode } from '../printer/types';
import type { PrinterDriver, PrinterJob, PrinterResult } from '../printer/types';
import type { OkcDriver, OkcRecovery, OkcRefundRequest, OkcSaleRequest, OkcReceipt } from '../types';
import {
  BRIDGE_PROTOCOL_VERSION,
  BridgeCommandKind,
  errorResponse,
  isDocumentCommand,
  okResponse,
  parseCommand,
  type BridgeCommand,
  type BridgeHello,
  type BridgeResponse,
  type BridgeResult,
} from './protocol';

export interface BridgeAgentOptions {
  /** Kafedeki yerel yazarkasa surucusu (gmp3-tcp ya da mock) */
  okc: OkcDriver;
  /** Kafedeki termal yazici; yoksa "tanimli degil" hatasi uretilir */
  printer?: PrinterDriver | null;
  agentVersion?: string;
  hostname?: string;
  logger?: (event: string, detail?: unknown) => void;
  /** Belge sonuclarinin hatirlanma suresi (varsayilan 24 saat) */
  documentMemoryMs?: number;
  /** En fazla kac belge hatirlanir */
  documentMemorySize?: number;
  /**
   * Komutun tasidigi sure asimi bunun altindaysa bu deger kullanilir.
   * Kazara gonderilen "50 ms" gibi bir deger cihaza sans tanimazdi.
   */
  minTimeoutMs?: number;
  now?: () => number;
}

interface DocumentEntry {
  at: number;
  /** Cihazin dondugu fis — varsa belge KESINLIKLE basilmistir */
  receipt?: OkcReceipt;
  /** Halen cihazda islenen istek */
  inFlight?: Promise<OkcReceipt>;
}

/**
 * KOPRUNUN KAFE TARAFI.
 *
 * Sunucudan gelen komutu alir, yerel agdaki yazarkasaya/yaziciya uygular ve
 * sonucu geri gonderir. Electron'a bilerek BAGLI DEGILDIR: burada pencere,
 * ipc ya da soket yok. Boylece cihaz olmadan, tarayici olmadan, tamamen
 * bellek icinde test edilebilir.
 *
 * IKI KORUMA BURADA YASAR:
 *
 * 1. CIFT FIS. Ayni `clientRef` ile ikinci kez satis komutu gelirse cihaza
 *    YENI BIR SATIS GONDERILMEZ; ilk sonucun kendisi dondurulur. Sunucu ile
 *    kopru arasindaki baglanti koptugunda sunucu komutu tekrar gonderebilir
 *    (ya da ayni belge elle tekrar denenebilir) — o an bu tablo devreye girer.
 *
 * 2. SIRA. Yazarkasa ayni anda tek belge isler. Komutlar tek sirada
 *    calistirilir; iki kasiyer ayni anda odeme alsa bile cihaz karismaz.
 */
export class BridgeAgent {
  private okc: OkcDriver;
  private printer: PrinterDriver;
  private readonly log: (event: string, detail?: unknown) => void;
  private readonly agentVersion: string;
  private readonly hostname: string | undefined;
  private readonly documentMemoryMs: number;
  private readonly documentMemorySize: number;
  private readonly minTimeoutMs: number;
  private readonly now: () => number;

  /** clientRef -> belge sonucu. Cift fisin tek gercek onlemi. */
  private readonly documents = new Map<string, DocumentEntry>();
  /** jobRef -> cikti sonucu. Ayni fisi iki kez basip kagit harcamamak icin. */
  private readonly printJobs = new Map<string, PrinterResult>();
  /** Yazarkasa komutlarinin sirali calisma zinciri */
  private queue: Promise<unknown> = Promise.resolve();
  /** Yazici ayri bir cihaz: kendi sirasi var, yazarkasayi bekletmez */
  private printerQueue: Promise<unknown> = Promise.resolve();

  constructor(options: BridgeAgentOptions) {
    this.okc = options.okc;
    this.printer = options.printer ?? new MissingPrinter();
    this.log = options.logger ?? (() => undefined);
    this.agentVersion = options.agentVersion ?? '1.0.0';
    this.hostname = options.hostname;
    this.documentMemoryMs = options.documentMemoryMs ?? 24 * 60 * 60 * 1_000;
    this.documentMemorySize = options.documentMemorySize ?? 500;
    this.minTimeoutMs = options.minTimeoutMs ?? 1_000;
    this.now = options.now ?? (() => Date.now());
  }

  /** Sunucuya baglanirken gonderilen tanitim bilgisi */
  hello(): BridgeHello {
    return {
      protocol: BRIDGE_PROTOCOL_VERSION,
      agentVersion: this.agentVersion,
      okcDriver: this.okc.name,
      printer: this.printer instanceof MissingPrinter ? null : this.printer.name,
      ...(this.hostname ? { hostname: this.hostname } : {}),
    };
  }

  /** Ayarlar sunucudan gelince cihazlar degistirilir; belge hafizasi KALIR */
  setDevices(devices: { okc?: OkcDriver; printer?: PrinterDriver | null }): void {
    if (devices.okc) this.okc = devices.okc;
    if (devices.printer !== undefined) this.printer = devices.printer ?? new MissingPrinter();
  }

  get okcDriverName(): string {
    return this.okc.name;
  }

  async close(): Promise<void> {
    await this.okc.disconnect().catch(() => undefined);
    await this.printer.close().catch(() => undefined);
  }

  /**
   * Sunucudan gelen ham mesaji isler.
   * ISTISNA SIZDIRMAZ: her durumda bir cevap nesnesi doner, cunku sunucu
   * cevapsiz kalirsa belgeyi "akibeti bilinmiyor" saymak zorunda kalir.
   */
  async handle(raw: unknown): Promise<BridgeResponse> {
    let command: BridgeCommand;
    try {
      command = parseCommand(raw);
    } catch (error) {
      // Kimligi bile okunamayan mesaja anlamli cevap veremeyiz.
      this.log('kopru.gecersiz-komut', { error: (error as Error).message });
      const id = typeof (raw as { id?: unknown })?.id === 'string' ? (raw as { id: string }).id : '';
      return {
        v: BRIDGE_PROTOCOL_VERSION,
        id,
        kind: BridgeCommandKind.OKC_PING,
        ok: false,
        error: {
          family: 'okc',
          code: OkcErrorCode.PROTOCOL_ERROR,
          message: (error as Error).message,
          userMessage: 'Kopruye anlasilmayan bir komut geldi.',
          indeterminate: false,
        },
      };
    }

    try {
      const result = await this.execute(command);
      return okResponse(command, result as BridgeResult<BridgeCommandKind>);
    } catch (error) {
      this.log('kopru.komut-hatasi', {
        kind: command.kind,
        error: (error as Error).message,
      });
      return errorResponse(command, error);
    }
  }

  private async execute(command: BridgeCommand): Promise<unknown> {
    switch (command.kind) {
      case BridgeCommandKind.OKC_PING:
        return this.okc.ping().catch(() => false);

      case BridgeCommandKind.OKC_STATUS:
        return this.runOkc(command, () => this.okc.status());

      case BridgeCommandKind.OKC_SALE:
        return this.document(command.payload as OkcSaleRequest, command, (request) =>
          this.okc.sale(request),
        );

      case BridgeCommandKind.OKC_REFUND:
        return this.document(command.payload as OkcRefundRequest, command, (request) =>
          this.okc.refund(request),
        );

      case BridgeCommandKind.OKC_RECOVER:
        return this.recover(command, String((command.payload as { clientRef?: string })?.clientRef));

      case BridgeCommandKind.OKC_X_REPORT:
        return this.runOkc(command, () => this.okc.xReport());

      case BridgeCommandKind.OKC_Z_REPORT:
        return this.runOkc(command, () => this.okc.zReport());

      case BridgeCommandKind.OKC_OPEN_DRAWER:
        // Cekmece cogu kurulumda yaziciya baglidir; once yazarkasayi
        // deneriz, o beceremezse yaziciyi. Cekmece acilmayan kasa,
        // kasiyerin isini durdurur.
        //
        // Baglanti tazeleme bilerek KAPALI: yazarkasa hic acilamiyorsa bile
        // yaziciya bagli cekmece calisabilmeli.
        return this.runOkc(
          command,
          async () => {
            try {
              if (!this.okc.isConnected()) await this.okc.connect();
              await this.okc.openDrawer();
            } catch (error) {
              await this.printer.openDrawer().catch(() => {
                throw error;
              });
            }
            return null;
          },
          { yazarkasayiAc: false },
        );

      case BridgeCommandKind.PRINTER_STATUS:
        return this.printer.status();

      case BridgeCommandKind.PRINTER_PRINT:
        return this.print(command.payload as PrinterJob);

      default: {
        const exhaustive: never = command.kind;
        throw new OkcError(
          OkcErrorCode.PROTOCOL_ERROR,
          `Koprude karsiligi olmayan komut: ${String(exhaustive)}`,
        );
      }
    }
  }

  // --- belge komutlari (satis / iade) ---------------------------------------

  /**
   * Satis ve iade ortak yolu.
   *
   * Once hafizaya bakilir: ayni referans daha once BASILDIYSA cihaza
   * dokunulmaz. Halen islemdeyse ayni bekleyise katilinir — iki es zamanli
   * istek tek fis keser.
   */
  private async document<R extends { clientRef: string }>(
    request: R,
    command: BridgeCommand,
    run: (request: R) => Promise<OkcReceipt>,
  ): Promise<OkcReceipt> {
    const clientRef = request?.clientRef;
    if (typeof clientRef !== 'string' || clientRef === '') {
      throw new OkcError(OkcErrorCode.INVALID_REQUEST, 'Belge komutunda clientRef yok', {
        indeterminate: false,
      });
    }

    this.forgetOldDocuments();
    const known = this.documents.get(clientRef);
    if (known?.receipt) {
      this.log('kopru.belge-tekrari', { clientRef, receiptNo: known.receipt.receiptNo });
      return known.receipt;
    }
    if (known?.inFlight) {
      this.log('kopru.belge-bekleniyor', { clientRef });
      return known.inFlight;
    }

    const entry: DocumentEntry = { at: this.now() };
    // `started` cihazin GERCEK cevabidir; `guarded` ise komutun sure asimina
    // bagli cevabidir. Ikisi bilerek ayri:
    //
    // Sunucuya sure asiminda hata doneriz (guarded) ama cihaz cevabini
    // beklemeye devam ederiz (started). Cihaz gec de olsa "bastim" derse fis
    // hafizaya girer ve kurtarma sorusuna "evet, su numarayla bastim" cevabi
    // verilebilir. Aksi halde basilmis bir fis kayip sayilir ve ayni satis
    // ikinci kez kesilebilirdi.
    const { started, guarded } = this.queueOkc(command, () => run(request));

    void started.then(
      (receipt) => {
        entry.receipt = receipt;
        entry.at = this.now();
        delete entry.inFlight;
      },
      () => {
        // Cihaz "olmadi" dedi: basarisiz belge hatirlanmaz, kasiyer tekrar
        // denedigi zaman cihaza gercekten gitmeli.
        this.documents.delete(clientRef);
      },
    );

    entry.inFlight = guarded;
    this.documents.set(clientRef, entry);
    return guarded;
  }

  /**
   * Cevapsiz kalan belgenin akibetini sorar.
   *
   * Once CIHAZA sorulur — asil kayit orada. Cihaz susarsa ya da "yok" derse
   * ama bizde o referansin fisi duruyorsa, ELIMIZDEKI FIS dondurulur:
   * elimizdeki fis, cihazin daha once "bastim" dedigi fistir. Bunu gizlemek
   * sunucunun ayni satisi bir daha kesmesine yol acardi.
   */
  private async recover(command: BridgeCommand, clientRef: string): Promise<OkcRecovery> {
    const remembered = this.documents.get(clientRef)?.receipt;
    try {
      const recovery = await this.runOkc(command, () => this.okc.recover(clientRef));
      if (recovery.found) return recovery;
      if (remembered) {
        this.log('kopru.kurtarma-hafizadan', { clientRef, receiptNo: remembered.receiptNo });
        return { found: true, receipt: remembered };
      }
      return recovery;
    } catch (error) {
      if (remembered) {
        this.log('kopru.kurtarma-hafizadan', { clientRef, receiptNo: remembered.receiptNo });
        return { found: true, receipt: remembered };
      }
      throw error;
    }
  }

  // --- yazici ---------------------------------------------------------------

  private async print(job: PrinterJob): Promise<PrinterResult> {
    if (!job || typeof job.jobRef !== 'string' || job.jobRef === '') {
      throw new PrinterError(PrinterErrorCode.INVALID_JOB, 'Cikti isinde jobRef yok');
    }
    const done = this.printJobs.get(job.jobRef);
    if (done) return { ...done, duplicate: true };

    // Iki cikti ust uste binerse bazi yazicilarda satirlar birbirine karisir.
    const started = this.printerQueue.then(
      () => this.printer.print(job),
      () => this.printer.print(job),
    );
    this.printerQueue = started.catch(() => undefined);

    const result = await started;
    this.printJobs.set(job.jobRef, result);
    // Yazici hafizasi kucuk tutulur: fis ciktisi tekrari mali bir risk degil,
    // yalnizca kagit israfidir.
    if (this.printJobs.size > 200) {
      const oldest = this.printJobs.keys().next();
      if (!oldest.done) this.printJobs.delete(oldest.value);
    }
    return result;
  }

  // --- ortak yardimcilar ----------------------------------------------------

  /** Sure asimi korumali tek cevap isteyen komutlar icin kisayol */
  private runOkc<T>(
    command: BridgeCommand,
    run: () => Promise<T>,
    options: { yazarkasayiAc?: boolean } = {},
  ): Promise<T> {
    return this.queueOkc(command, run, options).guarded;
  }

  /**
   * Yazarkasa komutunu SIRAYLA calistirir ve iki ayri soz doner:
   *
   *   started — cihazin gercek cevabi. Sure asimindan SONRA gelse bile
   *             kaybolmaz; cagiran taraf bunu hafizaya yazabilir.
   *   guarded — komutun tasidigi sure asimina bagli cevap. Sunucu bunu bekler.
   *
   * Ayrim sirf zarafet degil: cihazi ortada birakip "iptal" demek, basilmis
   * bir fisi yok saymak olurdu. Sure asimi yalnizca BEKLEMEYI bitirir,
   * cihazdaki islemi degil.
   */
  private queueOkc<T>(
    command: BridgeCommand,
    run: () => Promise<T>,
    options: { yazarkasayiAc?: boolean } = {},
  ): { started: Promise<T>; guarded: Promise<T> } {
    // Cihaz kablosu cikip takilmis olabilir; her komuttan once baglanti
    // tazelenir. Baglanti kurulamazsa hata NOT_CONNECTED olur (indeterminate
    // DEGIL): komut cihaza hic gitmedi, satis guvenle cevrimdisi kaydedilir.
    const task = async (): Promise<T> => {
      if (options.yazarkasayiAc !== false && !this.okc.isConnected()) {
        await this.okc.connect();
      }
      return run();
    };
    const started = this.queue.then(task, task);
    this.queue = started.catch(() => undefined);

    const deadline = Math.max(this.minTimeoutMs, command.timeoutMs);
    const guarded = new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(
          new OkcError(
            OkcErrorCode.TIMEOUT,
            `Yazarkasa ${deadline} ms icinde cevap vermedi (kopru)`,
            { indeterminate: isDocumentCommand(command.kind) },
          ),
        );
      }, deadline);

      started.then(
        (value) => {
          clearTimeout(timer);
          resolve(value);
        },
        (error) => {
          clearTimeout(timer);
          reject(error);
        },
      );
    });

    return { started, guarded };
  }

  /** Hafizayi sinirli tutar: eski belgeler dusurulur */
  private forgetOldDocuments(): void {
    const limit = this.now() - this.documentMemoryMs;
    for (const [ref, entry] of this.documents) {
      if (entry.inFlight) continue;
      if (entry.at < limit) this.documents.delete(ref);
    }

    // Map ekleme sirasini korur; en eskiden basa dogru dusuruluruz.
    // Halen islemde olan belge ASLA unutulmaz, sayiyi assa bile.
    let excess = this.documents.size - this.documentMemorySize;
    if (excess <= 0) return;
    for (const [ref, entry] of this.documents) {
      if (excess <= 0) break;
      if (entry.inFlight) continue;
      this.documents.delete(ref);
      excess -= 1;
    }
  }
}
