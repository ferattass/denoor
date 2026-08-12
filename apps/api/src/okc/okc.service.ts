import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import {
  OkcError,
  createOkcDriver,
  type OkcConfig,
  type OkcDriver,
  type OkcRecovery,
  type OkcRefundRequest,
  type OkcReport,
  type OkcSaleRequest,
  type OkcStatus,
  type OkcReceipt,
} from '@denoor/okc';
import { ENV } from '../config/env.module';
import type { Env } from '../config/env';
import { RealtimeService } from '../realtime/realtime.service';

/**
 * Yazarkasa baglantisini yoneten servis.
 *
 * Cihaz kablosu cikarilip takilabilir, elektrik gidebilir; bu yuzden baglanti
 * tek seferlik degil, surekli izlenir. Durum degisince tum kasalara yayin
 * yapilir ve ekranda "yazarkasa cevrimdisi" rozeti yanar.
 */
@Injectable()
export class OkcService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OkcService.name);
  private readonly driver: OkcDriver;
  private lastStatus: OkcStatus | null = null;
  private watchTimer: NodeJS.Timeout | null = null;

  constructor(
    @Inject(ENV) private readonly env: Env,
    private readonly realtime: RealtimeService,
  ) {
    this.driver = createOkcDriver(this.buildConfig(), (event, detail) =>
      this.logger.debug(`${event} ${detail ? JSON.stringify(detail) : ''}`),
    );
  }

  async onModuleInit(): Promise<void> {
    // Cihaz bagli degilse sunucu yine de acilir: siparis alinmaya devam eder,
    // yalnizca fis kesilemez. Kafeyi durdurmak en kotu secenektir.
    try {
      await this.driver.connect();
      this.logger.log(`Yazarkasa baglandi (${this.driver.name})`);
    } catch (error) {
      this.logger.warn(`Yazarkasaya baglanilamadi: ${(error as Error).message}`);
    }
    this.watchTimer = setInterval(() => void this.refreshStatus(), 30_000);
    void this.refreshStatus();
  }

  async onModuleDestroy(): Promise<void> {
    if (this.watchTimer) clearInterval(this.watchTimer);
    await this.driver.disconnect().catch(() => undefined);
  }

  get name(): string {
    return this.driver.name;
  }

  /** Mali fis kesilebiliyor mu — mock surucude fis MALI DEGILDIR */
  get isFiscal(): boolean {
    return this.env.OKC_DRIVER !== 'mock';
  }

  async status(force = false): Promise<OkcStatus> {
    if (!force && this.lastStatus) return this.lastStatus;
    return this.refreshStatus();
  }

  async sale(request: OkcSaleRequest): Promise<OkcReceipt> {
    await this.ensureConnected();
    return this.driver.sale(request);
  }

  async refund(request: OkcRefundRequest): Promise<OkcReceipt> {
    await this.ensureConnected();
    return this.driver.refund(request);
  }

  /** Cevapsiz kalan belgenin akibetini sorar */
  async recover(clientRef: string): Promise<OkcRecovery> {
    await this.ensureConnected();
    return this.driver.recover(clientRef);
  }

  async xReport(): Promise<OkcReport> {
    await this.ensureConnected();
    return this.driver.xReport();
  }

  async zReport(): Promise<OkcReport> {
    await this.ensureConnected();
    return this.driver.zReport();
  }

  async openDrawer(): Promise<void> {
    await this.ensureConnected();
    await this.driver.openDrawer();
  }

  private async ensureConnected(): Promise<void> {
    if (this.driver.isConnected()) return;
    await this.driver.connect();
  }

  private async refreshStatus(): Promise<OkcStatus> {
    let status: OkcStatus;
    try {
      if (!this.driver.isConnected()) await this.driver.connect();
      status = await this.driver.status();
    } catch (error) {
      const message = error instanceof OkcError ? error.userMessage : (error as Error).message;
      status = {
        online: false,
        paperOk: false,
        fiscalDayOpen: false,
        lastZNo: null,
        deviceTime: null,
        device: null,
        error: message,
      };
    }

    const changed =
      this.lastStatus?.online !== status.online ||
      this.lastStatus?.paperOk !== status.paperOk ||
      this.lastStatus?.fiscalDayOpen !== status.fiscalDayOpen;

    this.lastStatus = status;
    if (changed) {
      this.logger.log(
        `Yazarkasa durumu: ${status.online ? 'cevrimici' : 'cevrimdisi'}${status.error ? ` — ${status.error}` : ''}`,
      );
      this.realtime.okcStatus({ ...status, driver: this.driver.name, fiscal: this.isFiscal });
    }
    return status;
  }

  private buildConfig(): OkcConfig {
    if (this.env.OKC_DRIVER === 'gmp3-tcp') {
      return {
        driver: 'gmp3-tcp',
        host: this.env.OKC_HOST!,
        port: this.env.OKC_PORT!,
        timeoutMs: this.env.OKC_TIMEOUT_MS,
        paymentTimeoutMs: this.env.OKC_PAYMENT_TIMEOUT_MS,
      };
    }
    return { driver: 'mock', options: { latencyMs: 150 } };
  }
}
