export * from './types';
export * from './errors';
export * from './protocol/framing';
export * from './protocol/gmp3-codec';
export * from './transport/transport';
export { TcpTransport } from './transport/tcp';
export { MockOkcDriver, type MockOkcOptions } from './drivers/mock-driver';
export { Gmp3Driver, type Gmp3DriverOptions } from './drivers/gmp3-driver';
export {
  PavoUniCloudDriver,
  pavoReference,
  parseLinkResponse,
  type PavoUniCloudOptions,
  type PavoPairing,
} from './drivers/pavo-unicloud-driver';

// --- fis / mutfak yazicisi
export * from './printer/types';
export {
  encodeJob,
  encodeText,
  layoutColumns,
  drawerPulse,
  CODEPAGE_PC857,
  type EscPosOptions,
} from './printer/escpos';
export {
  NetworkPrinter,
  MissingPrinter,
  MemoryPrinter,
  type NetworkPrinterOptions,
} from './printer/network-printer';

// --- kopru (VPS <-> kafe)
export * from './bridge/protocol';
export {
  BridgeOkcDriver,
  BridgePrinter,
  type BridgeLink,
  type BridgeOkcDriverOptions,
} from './bridge/bridge-driver';
export { BridgeAgent, type BridgeAgentOptions } from './bridge/bridge-agent';
export { createBridgeDevices } from './bridge/devices';

import { MockOkcDriver, type MockOkcOptions } from './drivers/mock-driver';
import { Gmp3Driver } from './drivers/gmp3-driver';
import { PropayCodec } from './protocol/propay-codec';
import type { Gmp3Codec } from './protocol/gmp3-codec';
import { TcpTransport } from './transport/tcp';
import { BridgeOkcDriver, type BridgeLink } from './bridge/bridge-driver';
import type { OkcDriver } from './types';

/**
 * Yazarkasa ayari. Ortam degiskenlerinden okunur; cihaz degisince yalnizca
 * bu ayar degisir, kod degismez.
 */
export type OkcConfig =
  | {
      /** Cihaz yokken/gelistirmede: her sey calisir, mali fis basilmaz */
      driver: 'mock';
      options?: MockOkcOptions;
    }
  | {
      /** Ethernet/WiFi ile bagli GMP-3 yazarkasa (sunucu ile AYNI yerel agda) */
      driver: 'gmp3-tcp';
      host: string;
      port: number;
      timeoutMs?: number;
      paymentTimeoutMs?: number;
      departmentByVat?: Record<number, number>;
    }
  | {
      /** Ethernet/WiFi ile bagli Propay P1000 yazarkasa */
      driver: 'propay-tcp';
      host: string;
      port: number;
      timeoutMs?: number;
      paymentTimeoutMs?: number;
      departmentByVat?: Record<number, number>;
    }
  | {
      /**
       * Sunucu buluttaysa (VPS) kullanilir: yazarkasa kafedeki yerel agda,
       * sunucu ise disarida. Komut, kafedeki kopruye gonderilir.
       */
      driver: 'bridge';
      link: BridgeLink;
      timeoutMs?: number;
      paymentTimeoutMs?: number;
    };

/** TCP ile bagli yazarkasalarin ortak ayarlari — protokol yalnizca codec'te ayrisir */
type TcpOkcConfig = Extract<OkcConfig, { driver: 'gmp3-tcp' | 'propay-tcp' }>;

/**
 * TCP yazarkasa surucusu.
 *
 * GMP-3 ve Propay ayni tasima ve ayni surucu akisini kullanir; aralarindaki
 * tek fark tel uzerindeki bayt bicimidir, o da codec'e verilir. Bu yuzden
 * yeni bir marka eklemek yalnizca yeni bir codec yazmak demektir.
 */
function createTcpDriver(
  config: TcpOkcConfig,
  codec: Gmp3Codec | undefined,
  logger?: (event: string, detail?: unknown) => void,
): OkcDriver {
  return new Gmp3Driver({
    transport: new TcpTransport({ host: config.host, port: config.port }),
    ...(codec ? { codec } : {}),
    ...(config.timeoutMs ? { timeoutMs: config.timeoutMs } : {}),
    ...(config.paymentTimeoutMs ? { paymentTimeoutMs: config.paymentTimeoutMs } : {}),
    ...(config.departmentByVat ? { departmentByVat: config.departmentByVat } : {}),
    ...(logger ? { logger } : {}),
  });
}

export function createOkcDriver(
  config: OkcConfig,
  logger?: (event: string, detail?: unknown) => void,
): OkcDriver {
  switch (config.driver) {
    case 'mock':
      return new MockOkcDriver(config.options);
    case 'gmp3-tcp':
      return createTcpDriver(config, undefined, logger);
    case 'propay-tcp':
      return createTcpDriver(config, new PropayCodec(), logger);
    case 'bridge':
      return new BridgeOkcDriver({
        link: config.link,
        ...(config.timeoutMs ? { timeoutMs: config.timeoutMs } : {}),
        ...(config.paymentTimeoutMs ? { paymentTimeoutMs: config.paymentTimeoutMs } : {}),
        ...(logger ? { logger } : {}),
      });
    default: {
      const exhaustive: never = config;
      throw new Error(`Bilinmeyen yazarkasa surucusu: ${JSON.stringify(exhaustive)}`);
    }
  }
}
