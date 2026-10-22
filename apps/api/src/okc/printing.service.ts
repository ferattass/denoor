import { Injectable, Logger } from '@nestjs/common';
import {
  BridgePrinter,
  MissingPrinter,
  NetworkPrinter,
  PrinterError,
  PrinterErrorCode,
  type PrinterDriver,
  type PrinterJob,
  type PrinterResult,
  type PrinterStatus,
} from '@denoor/okc';
import { PrismaService } from '../prisma/prisma.service';
import { runAsSystem } from '../prisma/tenant-context';
import { loadBridgeSettings, type BridgeSettings } from './bridge-config';
import { buildConfig } from './bridge.gateway';
import { RoutedBridgeLink } from './bridge.link';
import { currentOkcTarget } from './okc-context';

/**
 * Fis / mutfak yazicisi servisi.
 *
 * Yazarkasa ile ayni ikilik burada da var:
 *
 *  - Sunucu KAFEDE ise yazici ayni yerel agdadir, dogrudan basilir.
 *  - Sunucu VPS'te ise yaziciya ancak kafedeki kopru uzerinden ulasilir.
 *
 * Cikti MALI FIS DEGILDIR; mali fis yalnizca yazarkasadan cikar. Bu yuzden
 * bir ciktinin kaybolmasi telafi edilebilir bir olaydir ve satisi durdurmaz.
 */
@Injectable()
export class PrintingService {
  private readonly logger = new Logger(PrintingService.name);
  private readonly bridge: BridgeSettings;
  private readonly bridgePrinter: BridgePrinter;
  /** Yerel kurulumda cihaz basina yazici; ayar degisince tazelenir */
  private readonly local = new Map<string, { printer: PrinterDriver; at: number }>();
  private static readonly LOCAL_CACHE_MS = 5 * 60 * 1_000;

  constructor(
    private readonly prisma: PrismaService,
    link: RoutedBridgeLink,
  ) {
    this.bridge = loadBridgeSettings();
    this.bridgePrinter = new BridgePrinter(link);
  }

  async print(job: PrinterJob): Promise<PrinterResult> {
    const printer = await this.resolve();
    const result = await printer.print(job);
    this.logger.debug(`Cikti basildi: ${job.jobRef} (${result.printer})`);
    return result;
  }

  async status(): Promise<PrinterStatus> {
    const printer = await this.resolve();
    return printer.status();
  }

  async openDrawer(): Promise<void> {
    const printer = await this.resolve();
    await printer.openDrawer();
  }

  private async resolve(): Promise<PrinterDriver> {
    if (this.bridge.enabled) return this.bridgePrinter;

    // Yerel kurulum: yazici ayari, istegi yapan kasanin cihaz kaydindadir.
    const target = currentOkcTarget();
    if (!target?.deviceId) {
      throw new PrinterError(
        PrinterErrorCode.NOT_CONFIGURED,
        'Cikti isteginin hangi kasadan geldigi belirlenemedi',
      );
    }

    const cached = this.local.get(target.deviceId);
    if (cached && Date.now() - cached.at < PrintingService.LOCAL_CACHE_MS) return cached.printer;

    const device = await runAsSystem(() =>
      this.prisma.device.findUnique({
        where: { id: target.deviceId },
        select: { printerConfig: true },
      }),
    ).catch(() => null);

    const config = buildConfig(null, device?.printerConfig ?? null);
    const printer: PrinterDriver = config.printer
      ? new NetworkPrinter({
          host: config.printer.host,
          ...(config.printer.port ? { port: config.printer.port } : {}),
          ...(config.printer.columns ? { columns: config.printer.columns } : {}),
          ...(config.printer.useCodepage !== undefined
            ? { useCodepage: config.printer.useCodepage }
            : {}),
          ...(config.printer.supportsCut !== undefined
            ? { supportsCut: config.printer.supportsCut }
            : {}),
        })
      : new MissingPrinter();

    this.local.set(target.deviceId, { printer, at: Date.now() });
    return printer;
  }
}
