import net from 'node:net';
import { OkcError, OkcErrorCode } from '../errors';
import { FrameDecoder, encodeFrame } from '../protocol/framing';
import type { OkcTransport, TcpTransportOptions } from './transport';

/**
 * Ethernet/WiFi ile baglanan yazarkasalar icin TCP tasima.
 *
 * Cihaz ayni anda tek islem yurutur; bu yuzden istekler siraya alinir.
 * Aksi halde iki kasiyer ayni anda fis kesmeye kalkarsa cihaz karisir.
 */
export class TcpTransport implements OkcTransport {
  readonly name: string;

  private socket: net.Socket | null = null;
  private readonly decoder = new FrameDecoder();
  private readonly options: Required<TcpTransportOptions>;
  /** Sirali calisma zinciri — istekler ust uste binmez */
  private chain: Promise<unknown> = Promise.resolve();
  private pending: {
    resolve: (value: Buffer) => void;
    reject: (error: unknown) => void;
    timer: NodeJS.Timeout;
  } | null = null;

  constructor(options: TcpTransportOptions) {
    this.options = {
      connectTimeoutMs: 5_000,
      autoReconnect: true,
      ...options,
    };
    this.name = `tcp://${options.host}:${options.port}`;
  }

  isOpen(): boolean {
    return this.socket !== null && !this.socket.destroyed && this.socket.readyState === 'open';
  }

  open(): Promise<void> {
    if (this.isOpen()) return Promise.resolve();

    return new Promise<void>((resolve, reject) => {
      const socket = new net.Socket();
      socket.setNoDelay(true);

      const timer = setTimeout(() => {
        socket.destroy();
        reject(
          new OkcError(
            OkcErrorCode.NOT_CONNECTED,
            `Yazarkasaya ${this.options.connectTimeoutMs} ms icinde baglanilamadi (${this.name})`,
          ),
        );
      }, this.options.connectTimeoutMs);

      socket.once('connect', () => {
        clearTimeout(timer);
        this.socket = socket;
        this.decoder.reset();
        resolve();
      });

      socket.once('error', (error) => {
        clearTimeout(timer);
        this.failPending(
          new OkcError(OkcErrorCode.NOT_CONNECTED, 'Yazarkasa baglantisi koptu', { cause: error }),
        );
        if (this.socket === socket) this.socket = null;
        reject(new OkcError(OkcErrorCode.NOT_CONNECTED, `Baglanti hatasi: ${error.message}`, { cause: error }));
      });

      socket.on('close', () => {
        if (this.socket === socket) this.socket = null;
        this.failPending(new OkcError(OkcErrorCode.NOT_CONNECTED, 'Yazarkasa baglantisi kapandi'));
      });

      socket.on('data', (chunk) => this.onData(chunk));

      socket.connect(this.options.port, this.options.host);
    });
  }

  async close(): Promise<void> {
    const socket = this.socket;
    this.socket = null;
    this.decoder.reset();
    if (!socket) return;
    await new Promise<void>((resolve) => {
      socket.end(() => resolve());
      socket.destroy();
    });
  }

  request(payload: Buffer, timeoutMs: number): Promise<Buffer> {
    // Istekleri zincire ekle: cihaz ayni anda iki belge isleyemez.
    const run = this.chain.then(
      () => this.send(payload, timeoutMs),
      () => this.send(payload, timeoutMs),
    );
    this.chain = run.catch(() => undefined);
    return run;
  }

  private async send(payload: Buffer, timeoutMs: number): Promise<Buffer> {
    if (!this.isOpen()) {
      if (!this.options.autoReconnect) {
        throw new OkcError(OkcErrorCode.NOT_CONNECTED, 'Yazarkasa baglantisi yok');
      }
      await this.open();
    }
    const socket = this.socket;
    if (!socket) throw new OkcError(OkcErrorCode.NOT_CONNECTED, 'Yazarkasa baglantisi yok');

    return new Promise<Buffer>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending = null;
        reject(
          new OkcError(OkcErrorCode.TIMEOUT, `Yazarkasa ${timeoutMs} ms icinde cevap vermedi`, {
            indeterminate: true,
          }),
        );
      }, timeoutMs);

      this.pending = { resolve, reject, timer };

      socket.write(encodeFrame(payload), (error) => {
        if (error) {
          clearTimeout(timer);
          this.pending = null;
          reject(
            new OkcError(OkcErrorCode.NOT_CONNECTED, 'Yazarkasaya veri gonderilemedi', {
              cause: error,
              // Yazma hatasi: veri kismen gitmis olabilir, belge durumu bilinmez.
              indeterminate: true,
            }),
          );
        }
      });
    });
  }

  private onData(chunk: Buffer): void {
    let frames: Buffer[];
    try {
      frames = this.decoder.push(chunk);
    } catch (error) {
      this.failPending(error);
      return;
    }
    for (const frame of frames) {
      const pending = this.pending;
      if (!pending) continue; // istenmeyen/gec gelen cerceve — yok sayilir
      clearTimeout(pending.timer);
      this.pending = null;
      pending.resolve(frame);
    }
  }

  private failPending(error: unknown): void {
    const pending = this.pending;
    if (!pending) return;
    clearTimeout(pending.timer);
    this.pending = null;
    pending.reject(error);
  }
}
