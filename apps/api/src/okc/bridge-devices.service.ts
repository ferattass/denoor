import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { buildConfig } from './bridge.gateway';
import { BridgeRegistry } from './bridge.registry';

/**
 * Kasa cihazlarinin YAZARKASA ve YAZICI ayarlari.
 *
 * Ayar neden cihaz kaydinda tutulur, ortam degiskeninde degil:
 *
 *  - Sunucu VPS'te ve birden fazla kafeye hizmet ediyor; tek bir `OKC_HOST`
 *    ayarinin karsiligi yok.
 *  - Yazarkasanin IP'si degisince kafeye gidip her bilgisayarda dosya
 *    duzenlenmemeli; panelden tek yerden degistirilmeli.
 *
 * Ayar degisince bagli kopruye ANINDA bildirilir; programi kapatip acmak
 * gerekmez.
 */
@Injectable()
export class BridgeDevicesService {
  private readonly logger = new Logger(BridgeDevicesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly registry: BridgeRegistry,
  ) {}

  /** Cihazlar + ayarlari + su an kopru bagli mi */
  async list() {
    const devices = await this.prisma.device.findMany({
      orderBy: [{ type: 'asc' }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        type: true,
        active: true,
        outletId: true,
        lastSeenAt: true,
        okcConfig: true,
        printerConfig: true,
      },
    });

    const online = new Map(this.registry.list().map((item) => [item.deviceId, item]));
    return devices.map((device) => {
      const bridge = online.get(device.id);
      return {
        ...device,
        bridge: bridge
          ? {
              connected: true,
              connectedAt: bridge.connectedAt,
              agentVersion: bridge.agentVersion,
              okcDriver: bridge.okcDriver,
              printer: bridge.printer,
              hostname: bridge.hostname,
            }
          : { connected: false },
      };
    });
  }

  /**
   * Cihazin yazarkasa/yazici ayarini gunceller.
   *
   * Gonderilmeyen alan DEGISMEZ: yalnizca yaziciyi tanitmak isteyen biri,
   * farkinda olmadan yazarkasa ayarini silmemeli.
   */
  async setConfig(
    deviceId: string,
    input: { okc?: unknown; printer?: unknown },
  ): Promise<{ ok: true; pushedTo: number }> {
    // Isletme siniri Prisma katmaninda uygulanir: baska kafenin cihazi
    // burada zaten bulunamaz.
    const device = await this.prisma.device.findUnique({
      where: { id: deviceId },
      select: { id: true, name: true, okcConfig: true, printerConfig: true },
    });
    if (!device) throw new NotFoundException('Cihaz bulunamadi');

    const data: Prisma.DeviceUpdateInput = {};
    if (input.okc !== undefined) data.okcConfig = input.okc as Prisma.InputJsonValue;
    if (input.printer !== undefined) {
      data.printerConfig = input.printer as Prisma.InputJsonValue;
    }

    const updated = await this.prisma.device.update({
      where: { id: deviceId },
      data,
      select: { okcConfig: true, printerConfig: true },
    });

    const config = buildConfig(updated.okcConfig, updated.printerConfig);
    const pushedTo = this.registry.pushConfig(deviceId, config);
    this.logger.log(
      `Cihaz ayari guncellendi: ${device.name} — yazarkasa ${config.okc.driver}, ` +
        `yazici ${config.printer?.host ?? 'yok'} (${pushedTo} kopruye bildirildi)`,
    );
    return { ok: true, pushedTo };
  }
}
