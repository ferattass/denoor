import { BadRequestException, Inject, Injectable, Logger } from '@nestjs/common';
import type { PushSubscription } from '@prisma/client';
import { formatTRY } from '@denoor/shared';
import type { AuthContext } from '../common/auth.decorators';
import type { Env } from '../config/env';
import { ENV } from '../config/env.module';
import { PrismaService } from '../prisma/prisma.service';
import { deriveVapidKeys, isAllowedPushEndpoint, sendWebPush, type VapidKeys } from './webpush';

/** Service worker'in gosterdigi bildirim (apps/pos/public/sw.js ile ayni sekil) */
export interface PushMessage {
  title: string;
  body: string;
  /** Ayni etiketli bildirim oncekinin yerine gecer */
  tag?: string;
  /** Bildirime dokununca acilacak sayfa */
  url?: string;
}

const KANAL_ADI: Record<string, string> = { CAFE: 'Kafe', STORE: 'Mağaza' };

/** Apple gecersiz `sub` iceren VAPID istegini reddeder; gecerli bir mailto yeter */
const VAPID_SUBJECT = 'mailto:bildirim@denoor.app';

/**
 * Isletme sahibinin telefonuna bildirim.
 *
 * Kasa acilinca ve kapaninca sahibi haberdar olur; sabah acilis yapilmadan
 * satis yapildigi ancak boyle fark edilir. Bildirim hicbir zaman kasa
 * islemini bekletmez ya da bozmaz: gonderilemezse yalnizca loglanir.
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private readonly keys: VapidKeys;

  constructor(
    private readonly prisma: PrismaService,
    @Inject(ENV) env: Env,
  ) {
    this.keys = deriveVapidKeys(env.JWT_SECRET);
  }

  get publicKey(): string {
    return this.keys.publicKeyText;
  }

  /** Bu tarayiciyi kaydeder; ayni adres tekrar gelirse anahtarlari yenilenir */
  async subscribe(
    auth: AuthContext,
    input: { endpoint: string; keys: { p256dh: string; auth: string } },
    userAgent?: string,
  ) {
    if (!isAllowedPushEndpoint(input.endpoint)) {
      throw new BadRequestException('Bu tarayicinin bildirim servisi desteklenmiyor');
    }
    const data = {
      userId: auth.userId,
      p256dh: input.keys.p256dh,
      auth: input.keys.auth,
      userAgent: userAgent?.slice(0, 300) ?? null,
    };
    // upsert yerine bul-guncelle: isletme siniri where'e eklenerek uygulanir
    const existing = await this.prisma.pushSubscription.findFirst({
      where: { endpoint: input.endpoint },
      select: { id: true },
    });
    if (existing) {
      await this.prisma.pushSubscription.update({ where: { id: existing.id }, data });
    } else {
      await this.prisma.pushSubscription.create({ data: { ...data, endpoint: input.endpoint } });
    }
    return { ok: true };
  }

  /** Yalnizca kendi kaydi: ayni isletmedeki baskasinin telefonu kapatilamasin */
  async unsubscribe(auth: AuthContext, endpoint: string) {
    await this.prisma.pushSubscription.deleteMany({ where: { endpoint, userId: auth.userId } });
    return { ok: true };
  }

  /** "Test bildirimi gonder" — yalnizca isteyen kisinin telefonlarina */
  async sendTest(auth: AuthContext) {
    const subscriptions = await this.prisma.pushSubscription.findMany({
      where: { userId: auth.userId },
    });
    if (subscriptions.length === 0) {
      throw new BadRequestException('Bu hesapta bildirim acilmis bir telefon yok');
    }
    return this.deliver(subscriptions, {
      title: '🔔 DENOOR bildirimi çalışıyor',
      body: 'Kasa açılış ve kapanışları bu telefona gelecek.',
      tag: 'denoor-test',
      url: '/panel/ayarlar',
    });
  }

  /** Kasa acildi. Bekletmez: bildirim arkada gider. */
  shiftOpened(input: {
    tenantId: string;
    channel: string;
    deviceId: string;
    userName: string;
    openedAt: Date;
    openingFloat: number;
  }): void {
    this.inBackground('kasa acilisi', () =>
      this.notifyAll(input.tenantId, {
        title: `☀️ ${KANAL_ADI[input.channel] ?? 'Kasa'} kasası açıldı`,
        body: [input.userName, saat(input.openedAt), `Açılış parası ${formatTRY(input.openingFloat)}`].join(
          ' · ',
        ),
        tag: `kasa-${input.deviceId}`,
        url: '/panel',
      }),
    );
  }

  /** Kasa kapandi (gun sonu). Bekletmez. */
  shiftClosed(input: {
    tenantId: string;
    channel: string;
    deviceId: string;
    userName: string;
    closedAt: Date;
    salesTotal: number;
    difference: number;
  }): void {
    const fark =
      input.difference === 0
        ? 'Kasa tuttu'
        : `Sayım farkı ${input.difference > 0 ? '+' : ''}${formatTRY(input.difference)}`;
    this.inBackground('kasa kapanisi', () =>
      this.notifyAll(input.tenantId, {
        title: `🌙 ${KANAL_ADI[input.channel] ?? 'Kasa'} kasası kapandı`,
        body: [input.userName, saat(input.closedAt), `Ciro ${formatTRY(input.salesTotal)}`, fark].join(
          ' · ',
        ),
        tag: `kasa-${input.deviceId}`,
        url: '/panel',
      }),
    );
  }

  /**
   * Isletmenin butun kayitli telefonlarina.
   *
   * tenantId ACIKCA verilir: istek baglaminda sorgu katmani zaten sinirlar,
   * ama bu cagri bir gun "system" baglamindaki bir gece isinden gelirse
   * filtresiz sorgu butun kafelerin telefonlarina bildirim atardi.
   */
  async notifyAll(tenantId: string, message: PushMessage) {
    const subscriptions = await this.prisma.pushSubscription.findMany({ where: { tenantId } });
    return this.deliver(subscriptions, message);
  }

  /**
   * Arkada calistirir.
   *
   * Cagri istek baglami icindeyken BASLATILIR: Prisma sorgulari tembel oldugu
   * icin isletme baglami, fonksiyonun icindeki her await'e tasinir. Hata
   * kasa islemine sizmaz.
   */
  private inBackground(label: string, task: () => Promise<unknown>): void {
    void task().catch((error: unknown) => {
      this.logger.error(`Bildirim gonderilemedi (${label}): ${(error as Error).message}`);
    });
  }

  private async deliver(subscriptions: PushSubscription[], message: PushMessage) {
    const results = await Promise.all(
      subscriptions.map((subscription) => this.deliverOne(subscription, message)),
    );
    return {
      sent: results.filter(Boolean).length,
      failed: results.filter((ok) => !ok).length,
    };
  }

  private async deliverOne(subscription: PushSubscription, message: PushMessage): Promise<boolean> {
    try {
      const status = await sendWebPush(subscription, message, this.keys, { subject: VAPID_SUBJECT });
      if (status === 404 || status === 410) {
        // Telefon bildirimi kapatmis ya da tarayici verisini silmis: kayit olu
        await this.prisma.pushSubscription.deleteMany({ where: { id: subscription.id } });
        return false;
      }
      if (status < 200 || status >= 300) {
        this.logger.warn(`Bildirim servisi ${status} dondu (${new URL(subscription.endpoint).host})`);
        return false;
      }
      await this.prisma.pushSubscription.updateMany({
        where: { id: subscription.id },
        data: { lastSentAt: new Date() },
      });
      return true;
    } catch (error) {
      this.logger.warn(`Bildirim gonderilemedi: ${(error as Error).message}`);
      return false;
    }
  }
}

function saat(date: Date): string {
  return date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}
