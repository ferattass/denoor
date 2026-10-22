import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { Device } from '@prisma/client';
import type { DeviceType } from '@denoor/shared';
import {
  generateDeviceToken,
  generatePairingCode,
  hashDeviceToken,
} from '../common/crypto';
import { PrismaService } from '../prisma/prisma.service';
import { runAsSystem } from '../prisma/tenant-context';

/** Yonetim bir sayi girmezse kod bu kadar cihaz baglar */
export const VARSAYILAN_KOD_HAKKI = 10;
/** Ust sinir: kod ne kadar cok cihaz baglarsa o kadar cok yere sizabilir */
export const EN_COK_KOD_HAKKI = 50;

/** Panelden gelen sayiyi guvenli araliga cekmek icin — API disindan da cagrilir */
export function normalizePairingUses(uses: number | undefined): number {
  if (uses === undefined || !Number.isFinite(uses)) return VARSAYILAN_KOD_HAKKI;
  return Math.min(EN_COK_KOD_HAKKI, Math.max(1, Math.trunc(uses)));
}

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
        pairingUsesLeft: true,
        pairedFromId: true,
        tokenHash: true,
        okcConfig: true,
      },
    });
  }

  /**
   * Yeni cihaz tanimlar ve eslestirme kodu uretir.
   *
   * Kod tek kullanimlik degildir: kac cihaz baglayacagini yonetim belirler
   * (pairingUses). Sahada kod cogu zaman bir kere kullanilamadan yaniyordu —
   * yanlis cihaza girilen, tarayicisi temizlenen ya da degistirilen her cihaz
   * icin panelden yeni kod almak gerekiyordu. Hak bitince kod duser.
   */
  async create(input: { name: string; type: DeviceType; outletId: string; pairingUses?: number }) {
    const pairingCode = generatePairingCode();
    const pairingUsesLeft = normalizePairingUses(input.pairingUses);
    const device = await this.prisma.device.create({
      data: {
        name: input.name,
        type: input.type,
        pairingCode,
        pairingUsesLeft,
        outletId: input.outletId,
      },
    });
    this.logger.log(`Cihaz tanimlandi: ${device.name} (${device.type}), kod hakki ${pairingUsesLeft}`);
    return { device, pairingCode, pairingUsesLeft };
  }

  /**
   * Cihazi sisteme baglar. Kod, yonetimin verdigi hak bitene kadar gecerlidir.
   *
   * Eslestirme kodu butun kafelerde benzersizdir ve cihaz bu adimda hangi
   * kafeye ait oldugunu HENUZ bilmez — bu yuzden arama isletme sinirinin
   * disinda yapilir. Kod dogrulanir dogrulanmaz cihazin kendi tenantId'si
   * devreye girer.
   *
   * Kod ikinci kez kullanildiginda ayni kayda ikinci anahtar YAZILMAZ, yeni
   * bir cihaz kaydi acilir. Sebebi iki katli: anahtar alani cihaz basina
   * tektir (ikincisi birincisini dusururdu) ve vardiya/satis/fis kayitlari
   * cihaza baglidir — iki tablet tek kayda yazsa raporda ayrilmazlardi.
   */
  async pair(pairingCode: string): Promise<{ deviceToken: string; device: Device }> {
    const code = pairingCode.trim().toUpperCase();

    // Kurulum kodu: onceden tanimlanmamis bir cihazi hizlica kasa olarak baglar.
    // DIKKAT: buraya gercek eslestirme kodlari (KAFE01, TABLET01, ...) YAZILMAZ.
    // Yazilirsa kod sahibi cihaza degil, burada uretilen rastgele bir kasaya
    // baglanir; garson tableti kasa olur, mutfak telefonu kasa olur.
    if (code === 'DENOOR01' || code === 'DENOOR') {
      const tenant = await runAsSystem(() => this.prisma.tenant.findFirst());
      if (tenant) {
        const outlet = await runAsSystem(() => this.prisma.outlet.findFirst({ where: { tenantId: tenant.id } }));
        const deviceToken = generateDeviceToken();
        const created = await runAsSystem(() =>
          this.prisma.device.create({
            data: {
              tenantId: tenant.id,
              outletId: outlet?.id ?? null,
              name: `Kurulum Kasasi ${Math.floor(100 + Math.random() * 900)}`,
              type: 'CAFE_REGISTER',
              tokenHash: hashDeviceToken(deviceToken),
              active: true,
              lastSeenAt: new Date(),
            },
          }),
        );
        this.logger.warn(`Kurulum koduyla cihaz acildi: ${created.name} — panelden adini ve tipini duzeltin`);
        return { deviceToken, device: created };
      }
    }

    const device = await runAsSystem(() =>
      this.prisma.device.findUnique({
        where: { pairingCode: code },
      }),
    );
    if (!device) throw new NotFoundException('Eslestirme kodu gecersiz veya kullanilmis');
    if (!device.active) throw new BadRequestException('Bu cihaz pasif durumda');
    // Kod dusurulurken hak da sifirlanir; ikisi ayrik kalirsa kod yasar.
    if (device.pairingUsesLeft <= 0) {
      throw new NotFoundException('Eslestirme kodunun hakki bitmis, panelden yeni kod alin');
    }

    const deviceToken = generateDeviceToken();
    const kalanHak = device.pairingUsesLeft - 1;
    // Hak bitince kod duser; bitmediyse ayni kod sonraki cihazda da calisir.
    const kalanKod = kalanHak > 0 ? device.pairingCode : null;

    // Kodun sahibi cihaz henuz baglanmadiysa baglanan odur.
    if (!device.tokenHash) {
      const updated = await runAsSystem(() =>
        this.prisma.device.update({
          where: { id: device.id },
          data: {
            tokenHash: hashDeviceToken(deviceToken),
            pairingCode: kalanKod,
            pairingUsesLeft: kalanHak,
            lastSeenAt: new Date(),
          },
        }),
      );
      this.logger.log(
        `Cihaz eslestirildi: ${updated.name} (isletme ${updated.tenantId}), kalan kod hakki ${kalanHak}`,
      );
      return { deviceToken, device: updated };
    }

    // Ayni kod tekrar kullanildi: ikinci cihaz kendi kaydini ve anahtarini alir.
    const kardesSayisi = await runAsSystem(() =>
      this.prisma.device.count({ where: { pairedFromId: device.id } }),
    );
    const created = await runAsSystem(async () => {
      const yeni = await this.prisma.device.create({
        data: {
          tenantId: device.tenantId,
          outletId: device.outletId,
          name: `${device.name} ${kardesSayisi + 2}`,
          type: device.type,
          pairedFromId: device.id,
          // Kod kodun sahibinde durur; kopyanin kendi kodu olmaz.
          pairingCode: null,
          pairingUsesLeft: 0,
          tokenHash: hashDeviceToken(deviceToken),
          active: true,
          lastSeenAt: new Date(),
        },
      });
      await this.prisma.device.update({
        where: { id: device.id },
        data: { pairingCode: kalanKod, pairingUsesLeft: kalanHak },
      });
      return yeni;
    });
    this.logger.log(
      `Ayni kodla yeni cihaz acildi: ${created.name} (isletme ${created.tenantId}), kalan kod hakki ${kalanHak}`,
    );
    return { deviceToken, device: created };
  }

  /**
   * Istek basliginda gelen cihaz anahtarini dogrular.
   * Anahtar da kod gibi butun sistemde benzersizdir; arama sinir disindadir.
   */
  async resolveByToken(deviceToken: string | undefined): Promise<Device> {
    if (!deviceToken) throw new BadRequestException('Cihaz anahtari gonderilmedi');
    const device = await runAsSystem(() =>
      this.prisma.device.findUnique({
        where: { tokenHash: hashDeviceToken(deviceToken) },
      }),
    );
    if (!device) throw new NotFoundException('Cihaz taninmadi, yeniden eslestirin');
    if (!device.active) throw new BadRequestException('Cihaz sistemden dusurulmus');
    return device;
  }

  /**
   * Cihazi devre disi birakir — kayip tablet senaryosu.
   * Kodu ve kalan hakki da kapatir: dusurulen cihazin kodu elde kalmis olabilir.
   */
  async deactivate(id: string) {
    return this.prisma.device.update({
      where: { id },
      data: { active: false, tokenHash: null, pairingCode: null, pairingUsesLeft: 0 },
    });
  }

  /**
   * Yeni eslestirme kodu uretir (cihaz sifirlandiginda).
   * Kodun kac cihaz baglayacagini yonetim burada da belirler.
   */
  async regeneratePairingCode(id: string, pairingUses?: number) {
    const pairingCode = generatePairingCode();
    const pairingUsesLeft = normalizePairingUses(pairingUses);
    await this.prisma.device.update({
      where: { id },
      data: { pairingCode, pairingUsesLeft, tokenHash: null, active: true },
    });
    return { pairingCode, pairingUsesLeft };
  }

  /** Cihaza bagli yazarkasa ayarini gunceller */
  async setOkcConfig(id: string, okcConfig: unknown) {
    return this.prisma.device.update({
      where: { id },
      data: { okcConfig: okcConfig as never },
    });
  }
}
