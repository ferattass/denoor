import { Logger } from '@nestjs/common';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { DeviceType } from '@denoor/shared';
import {
  BRIDGE_NAMESPACE,
  BridgeEvent,
  type BridgeCommand,
  type BridgeConfig,
  type BridgeHello,
  type BridgeResponse,
} from '@denoor/okc';
import { z } from 'zod';
import { hashDeviceToken } from '../common/crypto';
import { PrismaService } from '../prisma/prisma.service';
import { runAsSystem } from '../prisma/tenant-context';
import { BridgeRegistry } from './bridge.registry';

/**
 * KOPRU KAPISI.
 *
 * Kafedeki kasa programi buraya baglanir. Baglantiyi HER ZAMAN kafe kurar;
 * sunucu kafeye dogru hicbir baglanti acmaz. Bu yuzden kafede port acmak,
 * sabit IP almak ya da guvenlik duvarini delmek gerekmez — evdeki modemin
 * arkasindaki bir bilgisayar da kopru olabilir.
 *
 * GUVENLIK: baglanti CIHAZ ANAHTARI ile dogrulanir. Anahtar hangi cihaza
 * aitse, komutlar da yalnizca o cihazin isletmesi ve birimi icin gonderilir.
 * Boylece bir kafenin koprusune baska bir kafenin fisi kestirilemez.
 *
 * Kullanici oturumu (JWT) BILEREK kullanilmaz: kopru bir insan degil, bir
 * makinedir; kimse giris yapmadan da fis kesebilmelidir.
 */
@WebSocketGateway({
  namespace: BRIDGE_NAMESPACE,
  cors: { origin: true, credentials: true },
  // Kafenin interneti dalgalidir; kopmayi erken fark edip yeniden baglanmak
  // istiyoruz. Sessizce olu kalan bir kopru, fissiz satis demektir.
  pingInterval: 10_000,
  pingTimeout: 20_000,
})
export class BridgeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(BridgeGateway.name);

  @WebSocketServer()
  private server!: Server;

  constructor(
    private readonly prisma: PrismaService,
    private readonly registry: BridgeRegistry,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    const token = readToken(client);
    if (!token) {
      this.reject(client, 'cihaz anahtari gonderilmedi');
      return;
    }

    // Cihaz anahtari butun sistemde benzersizdir; hangi kafeye ait oldugunu
    // bulmak icin tek bir okuma sinir disinda yapilir (bkz. DevicesService).
    const device = await runAsSystem(() =>
      this.prisma.device.findUnique({
        where: { tokenHash: hashDeviceToken(token) },
        select: {
          id: true,
          name: true,
          type: true,
          active: true,
          tenantId: true,
          outletId: true,
          okcConfig: true,
          printerConfig: true,
        },
      }),
    ).catch(() => null);

    if (!device) {
      this.reject(client, 'cihaz taninmadi');
      return;
    }
    if (!device.active) {
      this.reject(client, `cihaz pasif: ${device.name}`);
      return;
    }
    if (!BRIDGE_DEVICE_TYPES.includes(device.type as DeviceType)) {
      // Garson tabletinde yazarkasa yok; oradan gelen bir kopru, yanlis
      // kurulmus bir cihaz ya da kotu niyet demektir.
      this.reject(client, `bu cihaz tipi kopru olamaz: ${device.type}`);
      return;
    }

    client.data.deviceId = device.id;
    client.data.tenantId = device.tenantId;
    client.data.outletId = device.outletId;

    this.registry.register({
      socketId: client.id,
      deviceId: device.id,
      deviceName: device.name,
      tenantId: device.tenantId,
      outletId: device.outletId ?? '',
      connectedAt: new Date(),
      deliver: (command: BridgeCommand) => client.emit(BridgeEvent.COMMAND, command),
      sendConfig: (config: BridgeConfig) => client.emit(BridgeEvent.CONFIG, config),
      disconnect: () => client.disconnect(true),
    });

    // Yazarkasa ve yazici ayarlari CIHAZ KAYDINDAN gelir: IP degisince
    // kafeye gidip her bilgisayarda dosya duzenlenmez, panelden degistirilir.
    client.emit(BridgeEvent.CONFIG, buildConfig(device.okcConfig, device.printerConfig));

    void this.prisma.device
      .update({ where: { id: device.id }, data: { lastSeenAt: new Date() } })
      .catch(() => undefined);
  }

  handleDisconnect(client: Socket): void {
    this.registry.unregister(client.id, 'baglanti kapandi');
  }

  /** Kopru kendini tanitir: hangi surumde, elinde hangi cihazlar var */
  @SubscribeMessage(BridgeEvent.HELLO)
  onHello(client: Socket, payload: BridgeHello): void {
    if (!client.data.deviceId) return;
    this.registry.setHello(client.id, payload);
  }

  /** Komutun cevabi */
  @SubscribeMessage(BridgeEvent.RESPONSE)
  onResponse(client: Socket, payload: BridgeResponse): void {
    if (!client.data.deviceId) return;
    if (!payload || typeof payload.id !== 'string') return;
    this.registry.settle(client.id, payload);
  }

  private reject(client: Socket, reason: string): void {
    this.logger.warn(`Kopru baglantisi reddedildi: ${reason}`);
    client.emit(BridgeEvent.CONFIG, { error: reason });
    client.disconnect(true);
  }
}

/** Yalnizca kasa bilgisayarlari kopru olabilir */
const BRIDGE_DEVICE_TYPES: readonly DeviceType[] = [
  DeviceType.CAFE_REGISTER,
  DeviceType.STORE_REGISTER,
];

function readToken(client: Socket): string | null {
  const fromAuth = client.handshake.auth?.deviceToken;
  if (typeof fromAuth === 'string' && fromAuth.length > 0) return fromAuth;
  const header = client.handshake.headers['x-device-token'];
  if (typeof header === 'string' && header.length > 0) return header;
  return null;
}

/**
 * Cihaz kaydindaki serbest JSON ayarlari dogrular.
 *
 * Elle girilmis eksik bir ayar yuzunden koprunun cokmesi, kafenin fis
 * kesememesi demektir; bu yuzden hatali ayar sessizce "mock"a duser ve
 * kayitlarda gorunur.
 */
const okcConfigSchema = z
  .object({
    driver: z.enum(['mock', 'gmp3-tcp', 'propay-tcp']).default('mock'),
    host: z.string().min(1).optional(),
    port: z.coerce.number().int().positive().optional(),
    timeoutMs: z.coerce.number().int().positive().optional(),
    paymentTimeoutMs: z.coerce.number().int().positive().optional(),
  })
  .partial({ driver: true });

const printerConfigSchema = z.object({
  host: z.string().min(1),
  port: z.coerce.number().int().positive().optional(),
  columns: z.coerce.number().int().positive().optional(),
  useCodepage: z.boolean().optional(),
  supportsCut: z.boolean().optional(),
});

export function buildConfig(okcRaw: unknown, printerRaw: unknown): BridgeConfig {
  const okcParsed = okcConfigSchema.safeParse(okcRaw ?? {});
  const tcpCihaz =
    okcParsed.success &&
    (okcParsed.data.driver === 'gmp3-tcp' || okcParsed.data.driver === 'propay-tcp') &&
    okcParsed.data.host;
  const okc: BridgeConfig['okc'] =
    okcParsed.success && tcpCihaz && okcParsed.data.host
      ? {
          driver: okcParsed.data.driver as 'gmp3-tcp' | 'propay-tcp',
          host: okcParsed.data.host,
          port: okcParsed.data.port ?? 7500,
          ...(okcParsed.data.timeoutMs ? { timeoutMs: okcParsed.data.timeoutMs } : {}),
          ...(okcParsed.data.paymentTimeoutMs
            ? { paymentTimeoutMs: okcParsed.data.paymentTimeoutMs }
            : {}),
        }
      : { driver: 'mock' };

  const printerParsed = printerConfigSchema.safeParse(printerRaw ?? undefined);
  const printer: BridgeConfig['printer'] = printerParsed.success
    ? {
        host: printerParsed.data.host,
        ...(printerParsed.data.port ? { port: printerParsed.data.port } : {}),
        ...(printerParsed.data.columns ? { columns: printerParsed.data.columns } : {}),
        ...(printerParsed.data.useCodepage !== undefined
          ? { useCodepage: printerParsed.data.useCodepage }
          : {}),
        ...(printerParsed.data.supportsCut !== undefined
          ? { supportsCut: printerParsed.data.supportsCut }
          : {}),
      }
    : null;

  return { okc, printer };
}
