import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { Device } from '@prisma/client';
import type { DeviceType } from '@denoor/shared';
import {
  generateDeviceToken,
  generatePairingCode,
  hashDeviceToken,
} from '../common/crypto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DevicesService {
  private readonly logger = new Logger(DevicesService.name);

  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.device.findMany({
      orderBy: [{ type: 'asc' }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        type: true,
        active: true,
        lastSeenAt: true,
        pairingCode: true,
        tokenHash: true,
        okcConfig: true,
      },
    });
  }

  /**
   * Yeni cihaz tanimlar ve bir kerelik eslestirme kodu uretir.
   * Kod cihazda girildiginde kalici anahtar verilir ve kod duser.
   */
  async create(input: { name: string; type: DeviceType }) {
    const pairingCode = generatePairingCode();
    const device = await this.prisma.device.create({
      data: { name: input.name, type: input.type, pairingCode },
    });
    this.logger.log(`Cihaz tanimlandi: ${device.name} (${device.type})`);
    return { device, pairingCode };
  }

  /** Cihazi sisteme baglar; kod tek kullanimliktir */
  async pair(pairingCode: string): Promise<{ deviceToken: string; device: Device }> {
    const device = await this.prisma.device.findUnique({
      where: { pairingCode: pairingCode.trim().toUpperCase() },
    });
    if (!device) throw new NotFoundException('Eslestirme kodu gecersiz veya kullanilmis');
    if (!device.active) throw new BadRequestException('Bu cihaz pasif durumda');

    const deviceToken = generateDeviceToken();
    const updated = await this.prisma.device.update({
      where: { id: device.id },
      data: {
        tokenHash: hashDeviceToken(deviceToken),
        pairingCode: null,
        lastSeenAt: new Date(),
      },
    });
    this.logger.log(`Cihaz eslestirildi: ${updated.name}`);
    return { deviceToken, device: updated };
  }

  /** Istek basliginda gelen cihaz anahtarini dogrular */
  async resolveByToken(deviceToken: string | undefined): Promise<Device> {
    if (!deviceToken) throw new BadRequestException('Cihaz anahtari gonderilmedi');
    const device = await this.prisma.device.findUnique({
      where: { tokenHash: hashDeviceToken(deviceToken) },
    });
    if (!device) throw new NotFoundException('Cihaz taninmadi, yeniden eslestirin');
    if (!device.active) throw new BadRequestException('Cihaz sistemden dusurulmus');
    return device;
  }

  /** Cihazi devre disi birakir — kayip tablet senaryosu */
  async deactivate(id: string) {
    return this.prisma.device.update({
      where: { id },
      data: { active: false, tokenHash: null },
    });
  }

  /** Yeni eslestirme kodu uretir (cihaz sifirlandiginda) */
  async regeneratePairingCode(id: string) {
    const pairingCode = generatePairingCode();
    await this.prisma.device.update({
      where: { id },
      data: { pairingCode, tokenHash: null, active: true },
    });
    return { pairingCode };
  }

  /** Cihaza bagli yazarkasa ayarini gunceller */
  async setOkcConfig(id: string, okcConfig: unknown) {
    return this.prisma.device.update({
      where: { id },
      data: { okcConfig: okcConfig as never },
    });
  }
}
