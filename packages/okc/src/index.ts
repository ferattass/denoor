export * from './types';
export * from './errors';
export * from './protocol/framing';
export * from './protocol/gmp3-codec';
export * from './transport/transport';
export { TcpTransport } from './transport/tcp';
export { MockOkcDriver, type MockOkcOptions } from './drivers/mock-driver';
export { Gmp3Driver, type Gmp3DriverOptions } from './drivers/gmp3-driver';

import { MockOkcDriver, type MockOkcOptions } from './drivers/mock-driver';
import { Gmp3Driver } from './drivers/gmp3-driver';
import { TcpTransport } from './transport/tcp';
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
      /** Ethernet/WiFi ile bagli GMP-3 yazarkasa */
      driver: 'gmp3-tcp';
      host: string;
      port: number;
      timeoutMs?: number;
      paymentTimeoutMs?: number;
      departmentByVat?: Record<number, number>;
    };

export function createOkcDriver(
  config: OkcConfig,
  logger?: (event: string, detail?: unknown) => void,
): OkcDriver {
  switch (config.driver) {
    case 'mock':
      return new MockOkcDriver(config.options);
    case 'gmp3-tcp':
      return new Gmp3Driver({
        transport: new TcpTransport({ host: config.host, port: config.port }),
        ...(config.timeoutMs ? { timeoutMs: config.timeoutMs } : {}),
        ...(config.paymentTimeoutMs ? { paymentTimeoutMs: config.paymentTimeoutMs } : {}),
        ...(config.departmentByVat ? { departmentByVat: config.departmentByVat } : {}),
        ...(logger ? { logger } : {}),
      });
    default: {
      const exhaustive: never = config;
      throw new Error(`Bilinmeyen yazarkasa surucusu: ${JSON.stringify(exhaustive)}`);
    }
  }
}
