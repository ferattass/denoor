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
import { loadBridgeSettings, type BridgeSettings } from './bridge-config';
import { RoutedBridgeLink } from './bridge.link';
import { BridgeRegistry, type BridgeSummary } from './bridge.registry';
import { currentOkcTarget } from './okc-context';
import { PavoTerminalsService } from './pavo-terminals.service';

/**
 * Yazarkasa baglantisini yoneten servis.
 *
 * Iki farkli kurulum ayni arayuzun arkasinda durur:
 *
 *  1. SUNUCU KAFEDE (mock / gmp3-tcp)
 *     Yazarkasa ayni yerel agda; sunucu dogrudan TCP ile konusur. Baglanti
 *     surekli izlenir, durum degisince kasalara yayin yapilir.
 *
 *  2. SUNUCU VPS'TE (bridge)
 *     Yazarkasa kafedeki 192.168.x.x aginda; VPS oraya ULASAMAZ. Komutlar
 *     kafedeki kopruye gonderilir. Burada "baglanti izleme" anlamsizdir:
 *     baglantiyi kopru kurar, sunucu yalnizca gelip gittigini gorur.
 *
 * Bunlarin ONUNDE Pavo durur: istegin biriminde eslesmis bir Pavo cihazi
 * varsa fis o cihaza (Pavo bulutu uzerinden) gider, yoksa yukaridaki yol.
 */
@Injectable()
export class OkcService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OkcService.name);
  private readonly driver: OkcDriver;
  private readonly bridge: BridgeSettings;
  private lastStatus: OkcStatus | null = null;
  private watchTimer: NodeJS.Timeout | null = null;
  private unsubscribeBridge: (() => void) | null = null;

  constructor(
    @Inject(ENV) private readonly env: Env,
    private readonly realtime: RealtimeService,
    private readonly registry: BridgeRegistry,
    private readonly link: RoutedBridgeLink,
    private readonly pavo: PavoTerminalsService,
  ) {
    this.bridge = loadBridgeSettings();
    this.driver = createOkcDriver(this.buildConfig(), (event, detail) =>
      this.logger.debug(`${event} ${detail ? JSON.stringify(detail) : ''}`),
    );
  }

  async onModuleInit(): Promise<void> {
    if (this.bridge.enabled) {
      // Kopru modunda sunucunun baglanacagi bir cihaz yok. Durum, kopru
      // gelip gittikce ogrenilir; her 30 saniyede bir "hangi kafeye?"
      // sorusunun cevabi olmayan bir sorgu atmanin anlami olmaz.
      this.logger.log('Yazarkasa kopru modunda: komutlar kafedeki kasa programina gonderilecek');
      this.unsubscribeBridge = this.registry.onChange((change) => {
        this.logger.log(
          `Kopru ${change.kind === 'connected' ? 'baglandi' : 'ayrildi'}: ${change.deviceName}`,
        );
        // Yayin yalnizca koprunun ait oldugu kafeye gider.
        this.realtime.okcStatusFor(change.tenantId, {
          driver: this.driver.name,
          bridge: change.kind === 'connected',
          tenantId: change.tenantId,
          outletId: change.outletId,
          deviceName: change.deviceName,
          online: change.kind === 'connected',
        });
      });
      return;
    }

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
    this.unsubscribeBridge?.();
    await this.driver.disconnect().catch(() => undefined);
  }

  get name(): string {
    return this.driver.name;
  }

  /** Sunucu kafede degil de VPS'te mi calisiyor */
  get isBridge(): boolean {
    return this.bridge.enabled;
  }

  /**
   * Mali fis kesilebiliyor mu — mock surucude fis MALI DEGILDIR.
   *
   * Kopru modunda cevabi sunucu degil KOPRU bilir: kafedeki cihaz gercek mi,
   * sahte mi. Kopru henuz tanitmadiysa "mali degil" deriz; olmayan bir
   * yetkinligi varmis gibi gostermek, olani gizlemekten daha kotudur.
   */
  async isFiscal(): Promise<boolean> {
    if (await this.pavo.driverFor(currentOkcTarget())) return true;
    if (this.bridge.enabled) {
      const driver = this.registry.okcDriverOf(currentOkcTarget());
      return driver !== null && driver !== 'mock';
    }
    return this.env.OKC_DRIVER !== 'mock';
  }

  /** Bu istegin biriminde bagli kopruler (yonetim ekrani ve tani icin) */
  bridges(): BridgeSummary[] {
    const target = currentOkcTarget();
    if (!target) return [];
    return this.registry.list(
      target.outletId ? { tenantId: target.tenantId, outletId: target.outletId } : undefined,
    ).filter((item) => item.tenantId === target.tenantId);
  }

  /** Bu istegin biriminde kullanilan surucunun adi */
  async driverName(): Promise<string> {
    return (await this.pavo.driverFor(currentOkcTarget()))?.name ?? this.driver.name;
  }

  async status(force = false): Promise<OkcStatus> {
    const pavo = await this.pavo.driverFor(currentOkcTarget());
    if (pavo) return pavo.status();
    // Kopru modunda durum kafeye ozeldir; tek bir onbellekte tutulamaz.
    if (this.bridge.enabled) return this.driver.status();
    if (!force && this.lastStatus) return this.lastStatus;
    return this.refreshStatus();
  }

  async sale(request: OkcSaleRequest): Promise<OkcReceipt> {
    const pavo = await this.pavo.driverFor(currentOkcTarget());
    if (pavo) return pavo.sale(request);
    await this.ensureConnected();
    return this.driver.sale(request);
  }

  async refund(request: OkcRefundRequest): Promise<OkcReceipt> {
    const pavo = await this.pavo.driverFor(currentOkcTarget());
    if (pavo) return pavo.refund(request);
    await this.ensureConnected();
    return this.driver.refund(request);
  }

  /**
   * Cevapsiz kalan belgenin akibetini sorar.
   *
   * Kopru modunda kisa bir sans taniriz: sunucu yeni acildiysa (askidaki
   * belgeler ilk is olarak kontrol edilir) kafedeki kasa programi henuz
   * baglanmamis olabilir. Kurtarma bir OKUMA islemidir; beklemek cihazda
   * hicbir sey degistirmez. Satis ise ASLA beklemez.
   */
  async recover(clientRef: string): Promise<OkcRecovery> {
    const pavo = await this.pavo.driverFor(currentOkcTarget());
    if (pavo) return pavo.recover(clientRef);
    if (this.bridge.enabled) {
      await this.registry.waitFor(currentOkcTarget(), this.bridge.recoverWaitMs);
    }
    await this.ensureConnected();
    return this.driver.recover(clientRef);
  }

  async xReport(): Promise<OkcReport> {
    const pavo = await this.pavo.driverFor(currentOkcTarget());
    if (pavo) return pavo.xReport();
    await this.ensureConnected();
    return this.driver.xReport();
  }

  async zReport(): Promise<OkcReport> {
    const pavo = await this.pavo.driverFor(currentOkcTarget());
    if (pavo) return pavo.zReport();
    await this.ensureConnected();
    return this.driver.zReport();
  }

  async openDrawer(): Promise<void> {
    if (await this.pavo.driverFor(currentOkcTarget())) return;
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
      this.realtime.localOkcStatus({ ...status, driver: this.driver.name, fiscal: await this.isFiscal() });
    }
    return status;
  }

  private buildConfig(): OkcConfig {
    if (this.bridge.enabled) {
      return {
        driver: 'bridge',
        link: this.link,
        timeoutMs: this.bridge.timeoutMs,
        paymentTimeoutMs: this.bridge.paymentTimeoutMs,
      };
    }
    // TCP ile dogrudan bagli cihazlar: tasima ve akis ayni, yalnizca tel
    // uzerindeki bicim (codec) ayrisir; onu paket kendi secer.
    if (this.env.OKC_DRIVER === 'gmp3-tcp' || this.env.OKC_DRIVER === 'propay-tcp') {
      return {
        driver: this.env.OKC_DRIVER,
        host: this.env.OKC_HOST!,
        port: this.env.OKC_PORT!,
        timeoutMs: this.env.OKC_TIMEOUT_MS,
        paymentTimeoutMs: this.env.OKC_PAYMENT_TIMEOUT_MS,
      };
    }
    return { driver: 'mock', options: { latencyMs: 150 } };
  }
}
