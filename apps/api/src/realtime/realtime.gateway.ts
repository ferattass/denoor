import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { DeviceType } from '@denoor/shared';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Canli senkron.
 *
 * Kasa, garson tableti ve mutfak telefonu ayni masayi ayni anda gorur.
 * Garson tabletten kalem ekledigi anda kasadaki adisyon guncellenir; kasada
 * odeme alinca tablette masa bosalir. Yenile tusuna basmak gerekmez.
 *
 * Odalar: her cihaz tipine ve ilgilendigi konuya gore abone olur.
 */
@WebSocketGateway({
  namespace: '/realtime',
  cors: { origin: true, credentials: true },
  // Yerel agda kablosuz kopmalari sik olur; yeniden baglanma agresif tutulur.
  pingInterval: 10_000,
  pingTimeout: 20_000,
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(RealtimeGateway.name);

  @WebSocketServer()
  private server!: Server;

  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    const token =
      (client.handshake.auth?.token as string | undefined) ??
      client.handshake.headers.authorization?.replace('Bearer ', '');

    try {
      const payload = await this.jwt.verifyAsync<{ sub: string; deviceId: string; type: string }>(
        token ?? '',
      );
      if (payload.type !== 'access') throw new Error('gecersiz anahtar');

      const device = await this.prisma.device.findUnique({ where: { id: payload.deviceId } });
      if (!device?.active) throw new Error('cihaz pasif');

      client.data.userId = payload.sub;
      client.data.deviceId = device.id;
      client.data.deviceType = device.type;

      for (const room of roomsFor(device.type as DeviceType)) {
        await client.join(room);
      }
      this.logger.debug(`Baglandi: ${device.name}`);
    } catch (error) {
      this.logger.warn(`Yetkisiz baglanti reddedildi: ${(error as Error).message}`);
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket): void {
    this.logger.debug(`Ayrildi: ${String(client.data.deviceId ?? 'bilinmeyen')}`);
  }

  /** Belirli odalara olay yayinlar */
  emit(rooms: string | string[], event: string, payload: unknown): void {
    if (!this.server) return;
    this.server.to(rooms).emit(event, payload);
  }
}

/** Cihaz tipine gore hangi yayinlari dinleyecegi */
export function roomsFor(type: DeviceType): string[] {
  switch (type) {
    case DeviceType.CAFE_REGISTER:
      return ['cafe', 'kitchen', 'stock'];
    case DeviceType.WAITER_TABLET:
      return ['cafe', 'kitchen'];
    case DeviceType.KITCHEN_PHONE:
      return ['kitchen', 'stock'];
    case DeviceType.STORE_REGISTER:
      return ['store', 'stock'];
    case DeviceType.ADMIN_PANEL:
      return ['cafe', 'kitchen', 'store', 'stock', 'admin'];
    default:
      return [];
  }
}
