import net from 'node:net';
import { encodeJob, drawerPulse, type EscPosOptions } from './escpos';
import {
  PrinterError,
  PrinterErrorCode,
  type PrinterDriver,
  type PrinterJob,
  type PrinterResult,
  type PrinterStatus,
} from './types';

export interface NetworkPrinterOptions extends EscPosOptions {
  host: string;
  /** Termal yazicilarin ham cikti portu neredeyse her zaman 9100'dur */
  port?: number;
  connectTimeoutMs?: number;
  writeTimeoutMs?: number;
  name?: string;
}

/**
 * Ethernet/WiFi termal yazici (RAW / JetDirect, port 9100).
 *
 * Her is icin baglanti acilir ve kapatilir. Surekli acik soket daha hizli
 * gorunur ama kafede yazici sik sik kapanip aciliyor; kalici soket bir kere
 * koptugunda sessizce olur ve fis basilmaz. Is basina baglanmak, her isin
 * kendi hatasini kendisi vermesini saglar.
 */
export class NetworkPrinter implements PrinterDriver {
  readonly name: string;

  private readonly host: string;
  private readonly port: number;
  private readonly connectTimeoutMs: number;
  private readonly writeTimeoutMs: number;
  private readonly escpos: EscPosOptions;

  constructor(options: NetworkPrinterOptions) {
    this.host = options.host;
    this.port = options.port ?? 9100;
    this.connectTimeoutMs = options.connectTimeoutMs ?? 4_000;
    this.writeTimeoutMs = options.writeTimeoutMs ?? 8_000;
    this.escpos = {
      ...(options.columns !== undefined ? { columns: options.columns } : {}),
      ...(options.useCodepage !== undefined ? { useCodepage: options.useCodepage } : {}),
      ...(options.supportsCut !== undefined ? { supportsCut: options.supportsCut } : {}),
    };
    this.name = options.name ?? `escpos://${this.host}:${this.port}`;
  }

  async status(): Promise<PrinterStatus> {
    try {
      const socket = await this.open();
      socket.destroy();
      return { name: this.name, online: true, paperOk: true };
    } catch (error) {
      const message =
        error instanceof PrinterError ? error.userMessage : (error as Error).message;
      // Kagit durumu ancak cift yonlu okuma ile ogrenilir; RAW portta cogu
      // yazici cevap vermez. Bilmedigimizi "sorun yok" diye gostermeyiz.
      return { name: this.name, online: false, paperOk: false, error: message };
    }
  }

  async print(job: PrinterJob): Promise<PrinterResult> {
    const payload = encodeJob(job, this.escpos);
    await this.write(payload);
    return { jobRef: job.jobRef, printedAt: new Date(), printer: this.name };
  }

  async openDrawer(): Promise<void> {
    await this.write(drawerPulse());
  }

  async close(): Promise<void> {
    // Kalici soket tutulmuyor; kapatilacak bir sey yok.
  }

  private open(): Promise<net.Socket> {
    return new Promise<net.Socket>((resolve, reject) => {
      const socket = new net.Socket();
      const timer = setTimeout(() => {
        socket.destroy();
        reject(
          new PrinterError(
            PrinterErrorCode.NOT_CONNECTED,
            `Yaziciya ${this.connectTimeoutMs} ms icinde baglanilamadi (${this.name})`,
          ),
        );
      }, this.connectTimeoutMs);

      socket.once('connect', () => {
        clearTimeout(timer);
        resolve(socket);
      });
      socket.once('error', (error) => {
        clearTimeout(timer);
        socket.destroy();
        reject(
          new PrinterError(PrinterErrorCode.NOT_CONNECTED, `Yazici hatasi: ${error.message}`, {
            cause: error,
          }),
        );
      });
      socket.connect(this.port, this.host);
    });
  }

  private async write(payload: Buffer): Promise<void> {
    const socket = await this.open();
    try {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => {
          reject(
            new PrinterError(
              PrinterErrorCode.TIMEOUT,
              `Yazici ${this.writeTimeoutMs} ms icinde veriyi almadi`,
            ),
          );
        }, this.writeTimeoutMs);

        socket.write(payload, (error) => {
          if (error) {
            clearTimeout(timer);
            reject(
              new PrinterError(PrinterErrorCode.NOT_CONNECTED, 'Yaziciya veri gonderilemedi', {
                cause: error,
              }),
            );
            return;
          }
          // Baytlar cikti; yazici bunlari kagida dokerken soketi kapatiyoruz.
          // `end` cagrisi tamponun bosaldigini garanti eder.
          socket.end(() => {
            clearTimeout(timer);
            resolve();
          });
        });
      });
    } finally {
      socket.destroy();
    }
  }
}

/**
 * Yazici tanimli degilken kullanilan surucu.
 *
 * Sessizce basariya donmek en kotu secenektir: kasiyer fisin ciktigini sanir.
 * Bu yuzden acikca "yazici tanimli degil" hatasi verir.
 */
export class MissingPrinter implements PrinterDriver {
  readonly name = 'yok';

  async status(): Promise<PrinterStatus> {
    return { name: this.name, online: false, paperOk: false, error: 'Yazici tanimli degil' };
  }

  print(): Promise<PrinterResult> {
    return Promise.reject(
      new PrinterError(PrinterErrorCode.NOT_CONFIGURED, 'Bu kasada tanimli yazici yok'),
    );
  }

  openDrawer(): Promise<void> {
    return Promise.reject(
      new PrinterError(PrinterErrorCode.NOT_CONFIGURED, 'Bu kasada tanimli yazici yok'),
    );
  }

  async close(): Promise<void> {
    // yapacak bir sey yok
  }
}

/** Gelistirme ve test icin: basilan isleri hafizada tutar */
export class MemoryPrinter implements PrinterDriver {
  readonly name = 'bellek';
  readonly jobs: PrinterJob[] = [];
  /** Cekmece kac kez acildi — testte dogrulanir */
  drawerOpens = 0;

  constructor(private readonly options: { paperOk?: boolean; failWith?: PrinterError } = {}) {}

  async status(): Promise<PrinterStatus> {
    return { name: this.name, online: true, paperOk: this.options.paperOk ?? true };
  }

  async print(job: PrinterJob): Promise<PrinterResult> {
    if (this.options.failWith) throw this.options.failWith;
    this.jobs.push(job);
    return { jobRef: job.jobRef, printedAt: new Date(), printer: this.name };
  }

  async openDrawer(): Promise<void> {
    this.drawerOpens += 1;
  }

  async close(): Promise<void> {
    // yapacak bir sey yok
  }
}
