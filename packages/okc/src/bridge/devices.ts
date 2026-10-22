import { Gmp3Driver } from '../drivers/gmp3-driver';
import { MockOkcDriver } from '../drivers/mock-driver';
import { PropayCodec } from '../protocol/propay-codec';
import { MissingPrinter, NetworkPrinter } from '../printer/network-printer';
import type { PrinterDriver } from '../printer/types';
import { TcpTransport } from '../transport/tcp';
import type { OkcDriver } from '../types';
import type { BridgeConfig } from './protocol';

/**
 * Sunucudan gelen ayara gore kafedeki YEREL cihazlari kurar.
 *
 * Ayarin sunucudan gelmesi bilincli bir tercih: yazarkasanin IP'si degisince
 * kafeye gidip her kasada dosya duzenlenmez, yonetim panelinden tek yerden
 * degistirilir ve kopru yeni ayari ilk baglantida alir.
 */
export function createBridgeDevices(
  config: BridgeConfig,
  logger?: (event: string, detail?: unknown) => void,
): { okc: OkcDriver; printer: PrinterDriver } {
  // Gercek cihazlarin tamami ayni surucuyu ve ayni belge akisini kullanir;
  // markalar arasindaki tek fark tel uzerindeki bayt bicimidir, o da codec'e
  // verilir. Yeni bir marka eklemek = yeni bir codec yazmak.
  const okc: OkcDriver =
    config.okc.driver === 'gmp3-tcp' || config.okc.driver === 'propay-tcp'
      ? new Gmp3Driver({
          transport: new TcpTransport({ host: config.okc.host, port: config.okc.port }),
          ...(config.okc.driver === 'propay-tcp' ? { codec: new PropayCodec() } : {}),
          ...(config.okc.timeoutMs ? { timeoutMs: config.okc.timeoutMs } : {}),
          ...(config.okc.paymentTimeoutMs
            ? { paymentTimeoutMs: config.okc.paymentTimeoutMs }
            : {}),
          ...(logger ? { logger } : {}),
        })
      : new MockOkcDriver({ latencyMs: 80 });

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

  return { okc, printer };
}
