import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { Prisma, TenantPlan, TenantStatus } from '@prisma/client';
import { generatePairingCode, hashPin } from '../common/crypto';
import { normalizePairingUses } from '../devices/devices.service';
import { PrismaService } from '../prisma/prisma.service';
import { runAsSystem, runAsTenant } from '../prisma/tenant-context';
import type { PlatformContext } from './platform.decorators';
import { addDays, dayKey, startOfDay } from '../common/dates';

export interface CreateTenantInput {
  name: string;
  slug?: string;
  city?: string;
  phone?: string;
  email?: string;
  plan?: TenantPlan;
  monthlyFee?: number;
  trialDays?: number;
  /** Isletme sahibinin adi ve PIN'i — ilk yonetici hesabi */
  ownerName?: string;
  ownerPin?: string;
  /** Birim adlari — bos birakilirsa "Kafe" / "Magaza" */
  cafeName?: string;
  /** Isletmenin magazasi var mi (yoksa yalnizca kafe birimi acilir) */
  withStore?: boolean;
  storeName?: string;
}

/**
 * Yeni kafeye verilen standart cihaz seti.
 * `store: true` olanlar magaza birimine, digerleri kafe birimine baglanir.
 */
const STARTER_DEVICES = [
  { name: 'Kafe Kasasi', type: 'CAFE_REGISTER' as const, store: false },
  { name: 'Magaza Kasasi', type: 'STORE_REGISTER' as const, store: true },
  { name: 'Garson Tableti', type: 'WAITER_TABLET' as const, store: false },
  { name: 'Mutfak Telefonu', type: 'KITCHEN_PHONE' as const, store: false },
  { name: 'Yonetim Paneli', type: 'ADMIN_PANEL' as const, store: false },
];

const STARTER_CATEGORIES = [
  { name: 'Sicak Icecek', channel: 'CAFE' as const, sortOrder: 1 },
  { name: 'Soguk Icecek', channel: 'CAFE' as const, sortOrder: 2 },
  { name: 'Tatli', channel: 'CAFE' as const, sortOrder: 3 },
  { name: 'Firin', channel: 'CAFE' as const, sortOrder: 4 },
];

/**
 * Isletme (kafe) yonetimi — DENOOR ekibinin kullandigi islemler.
 *
 * Abonelikle ilgili her degisiklik SubscriptionEvent'e yazilir; "bu kafe
 * ne zaman kilitlendi, kim acti, ne kadar odedi" sorusu sonradan
 * hatirlanmaya degil kayda dayanir.
 */
@Injectable()
export class TenantsService {
  private readonly logger = new Logger(TenantsService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Yeni kafe acar ve calisir hale getirir (kullanici + cihazlar + menu iskeleti) */
  async create(actor: PlatformContext, input: CreateTenantInput) {
    const slug = (input.slug ?? slugify(input.name)).trim();
    if (!/^[a-z0-9-]{3,40}$/.test(slug)) {
      throw new BadRequestException('Kisa ad yalnizca kucuk harf, rakam ve tire icerebilir (3-40)');
    }

    const clash = await runAsSystem(() => this.prisma.tenant.findUnique({ where: { slug } }));
    if (clash) throw new BadRequestException(`"${slug}" kisa adi kullaniliyor`);

    const trialDays = input.trialDays ?? 14;
    const now = new Date();

    // Kafe ya TAMAMEN acilir ya da hic acilmaz. Yarim kalan bir kayit
    // ("kisa ad kullaniliyor" diyen ama girilemeyen kafe) en kotu sonuctur.
    const { tenant, pairingCodes } = await this.prisma.$transaction(
      async (tx) => {
        const created = await tx.tenant.create({
          data: {
            slug,
            name: input.name,
            city: input.city ?? null,
            phone: input.phone ?? null,
            email: input.email ?? null,
            plan: input.plan ?? 'TRIAL',
            status: trialDays > 0 ? 'TRIAL' : 'ACTIVE',
            trialEndsAt: trialDays > 0 ? addDays(now, trialDays) : null,
            monthlyFee: input.monthlyFee ?? 0,
            activatedAt: trialDays > 0 ? null : now,
          },
        });

        const codes = await runAsTenant(created.id, () => this.provision(tx, input));

        await tx.subscriptionEvent.create({
          data: {
            tenantId: created.id,
            type: trialDays > 0 ? 'TRIAL_STARTED' : 'CREATED',
            plan: created.plan,
            note:
              trialDays > 0
                ? `${input.name} acildi (${trialDays} gun deneme)`
                : `${input.name} acildi`,
            createdById: actor.userId,
          },
        });

        return { tenant: created, pairingCodes: codes };
      },
      { timeout: 20_000 },
    );

    this.logger.log(`Yeni isletme: ${tenant.name} (${tenant.slug}) — ${actor.email}`);
    return { tenant, pairingCodes };
  }

  /**
   * Yeni kafeyi calisir hale getirir.
   * Bos bir veritabaniyla teslim edilen kafe ilk gun satis yapamaz; bu
   * yuzden yonetici hesabi, cihazlar ve menu iskeleti hazir gelir.
   */
  private async provision(tx: Prisma.TransactionClient, input: CreateTenantInput) {
    const pin = input.ownerPin ?? '1111';
    const { hash, salt } = hashPin(pin);

    await tx.user.create({
      data: {
        name: input.ownerName ?? 'Isletme Sahibi',
        role: 'SAHIP',
        pinHash: hash,
        pinSalt: salt,
      },
    });

    // Her isletme en az bir birimle acilir. Magazasi olmayan isletme de
    // magaza birimini bos birakir; sonradan panelden acilir/kapatilir.
    const cafe = await tx.outlet.create({
      data: { name: input.cafeName ?? 'Kafe', kind: 'CAFE', code: 'KAFE', sortOrder: 1 },
    });
    const store = input.withStore
      ? await tx.outlet.create({
          data: { name: input.storeName ?? 'Magaza', kind: 'STORE', code: 'MGZ', sortOrder: 2 },
        })
      : null;

    const codes: Array<{ device: string; code: string; outlet: string }> = [];
    for (const device of STARTER_DEVICES) {
      // Magaza acilmadiysa magaza kasasi da verilmez.
      if (device.store && !store) continue;
      const outlet = device.store && store ? store : cafe;
      const code = generatePairingCode();
      await tx.device.create({
        data: { name: device.name, type: device.type, outletId: outlet.id, pairingCode: code },
      });
      codes.push({ device: device.name, code, outlet: outlet.name });
    }

    await tx.category.createMany({ data: STARTER_CATEGORIES });

    const area = await tx.area.create({
      data: { name: 'Salon', sortOrder: 1, outletId: cafe.id },
    });
    await tx.cafeTable.createMany({
      data: Array.from({ length: 8 }, (_, index) => ({
        outletId: cafe.id,
        areaId: area.id,
        name: String(index + 1).padStart(2, '0'),
        seats: 4,
      })),
    });

    return {
      ownerPin: pin,
      devices: codes,
      outlets: [cafe, ...(store ? [store] : [])].map((o) => ({ id: o.id, name: o.name, kind: o.kind })),
    };
  }

  async list(filter?: { status?: TenantStatus; search?: string }) {
    const where: Prisma.TenantWhereInput = {};
    if (filter?.status) where.status = filter.status;
    if (filter?.search) {
      where.OR = [
        { name: { contains: filter.search, mode: 'insensitive' } },
        { slug: { contains: filter.search, mode: 'insensitive' } },
        { city: { contains: filter.search, mode: 'insensitive' } },
      ];
    }
    return this.prisma.tenant.findMany({ where, orderBy: { name: 'asc' } });
  }

  /** Tek kafenin kunyesi + son 30 gunun ozeti + abonelik gecmisi */
  async detail(tenantId: string) {
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new NotFoundException('Isletme bulunamadi');

    const since = addDays(startOfDay(new Date()), -30);
    const [metrics, events, counts] = await Promise.all([
      this.prisma.tenantMetricDaily.findMany({
        where: { tenantId, day: { gte: dayKey(since) } },
        orderBy: { day: 'asc' },
      }),
      this.prisma.subscriptionEvent.findMany({
        where: { tenantId },
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: { createdBy: { select: { name: true } } },
      }),
      runAsTenant(tenantId, async () => ({
        users: await this.prisma.user.count({ where: { active: true } }),
        devices: await this.prisma.device.count({ where: { active: true } }),
        products: await this.prisma.product.count({ where: { active: true } }),
        openOrders: await this.prisma.order.count({ where: { status: 'OPEN' } }),
      })),
    ]);

    return { tenant, metrics, events, counts };
  }

  /**
   * Kafenin ICI: birimler, personel, cihazlar.
   *
   * Platform panelinde "bu isletmede ne var" sorusunun cevabi. Isletme
   * baglami acilarak okunur; DENOOR ekibi kafenin kendi verisini gorur ama
   * kafe baska kafenin verisini goremez.
   */
  async inside(tenantId: string) {
    await this.prisma.tenant.findUniqueOrThrow({ where: { id: tenantId } });

    return runAsTenant(tenantId, async () => {
      const [outlets, users, devices] = await Promise.all([
        this.prisma.outlet.findMany({
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
          include: {
            _count: { select: { devices: true, orders: true, storeSales: true } },
          },
        }),
        this.prisma.user.findMany({
          orderBy: [{ role: 'asc' }, { name: 'asc' }],
          select: {
            id: true,
            name: true,
            role: true,
            phone: true,
            active: true,
            hourlyRate: true,
            createdAt: true,
            outletUsers: { select: { outletId: true } },
          },
        }),
        this.prisma.device.findMany({
          orderBy: [{ type: 'asc' }, { name: 'asc' }],
          select: {
            id: true,
            name: true,
            type: true,
            active: true,
            lastSeenAt: true,
            pairingCode: true,
            pairingUsesLeft: true,
            tokenHash: true,
            outletId: true,
          },
        }),
      ]);

      return {
        outlets: outlets.map((outlet) => ({
          id: outlet.id,
          name: outlet.name,
          kind: outlet.kind,
          code: outlet.code,
          active: outlet.active,
          deviceCount: outlet._count.devices,
          orderCount: outlet._count.orders + outlet._count.storeSales,
        })),
        users: users.map(({ outletUsers, ...user }) => ({
          ...user,
          // Bos liste = kisitlama yok, butun birimlerde calisabilir
          outletIds: outletUsers.map((row) => row.outletId),
        })),
        devices: devices.map(({ tokenHash, ...device }) => ({
          ...device,
          /** Cihaz sisteme baglanmis mi (anahtar almis mi) */
          paired: tokenHash !== null,
        })),
      };
    });
  }

  /** Isletmeye yeni birim acar (ikinci magaza, yeni sube) */
  async addOutlet(
    tenantId: string,
    actor: PlatformContext,
    input: { name: string; kind: 'CAFE' | 'STORE'; code?: string },
  ) {
    const outlet = await runAsTenant(tenantId, async () => {
      const clash = await this.prisma.outlet.findFirst({ where: { name: input.name.trim() } });
      if (clash) throw new BadRequestException(`"${input.name}" adinda bir birim zaten var`);

      const last = await this.prisma.outlet.findFirst({ orderBy: { sortOrder: 'desc' } });
      const created = await this.prisma.outlet.create({
        data: {
          name: input.name.trim(),
          kind: input.kind,
          code: input.code?.trim() || null,
          sortOrder: (last?.sortOrder ?? 0) + 1,
        },
      });

      // Yeni birim isletmenin mevcut urun tanimlariyla 0 stokla acilir.
      if (input.kind === 'CAFE') {
        const ingredients = await this.prisma.ingredient.findMany({ select: { id: true } });
        if (ingredients.length > 0) {
          await this.prisma.ingredientStock.createMany({
            data: ingredients.map((item) => ({ outletId: created.id, ingredientId: item.id })),
            skipDuplicates: true,
          });
        }
      } else {
        const variants = await this.prisma.storeVariant.findMany({ select: { id: true } });
        if (variants.length > 0) {
          await this.prisma.variantStock.createMany({
            data: variants.map((item) => ({ outletId: created.id, variantId: item.id })),
            skipDuplicates: true,
          });
        }
      }

      return created;
    });

    await this.audit(actor, tenantId, 'outlet.create', { name: outlet.name, kind: outlet.kind });
    this.logger.log(`Yeni birim: ${outlet.name} (${outlet.kind}) — isletme ${tenantId}`);
    return outlet;
  }

  /**
   * Birime cihaz ekler ve eslestirme kodu uretir.
   * Kodun kac cihaz baglayacagini cagiran belirler (girmezse varsayilan).
   */
  async addDevice(
    tenantId: string,
    actor: PlatformContext,
    input: { name: string; type: string; outletId: string; pairingUses?: number },
  ) {
    const pairingUsesLeft = normalizePairingUses(input.pairingUses);
    const result = await runAsTenant(tenantId, async () => {
      const outlet = await this.prisma.outlet.findUnique({ where: { id: input.outletId } });
      if (!outlet) throw new NotFoundException('Birim bu isletmede yok');
      const code = generatePairingCode();
      const device = await this.prisma.device.create({
        data: {
          name: input.name.trim(),
          type: input.type as never,
          outletId: input.outletId,
          pairingCode: code,
          pairingUsesLeft,
        },
      });
      return { device, pairingCode: code, pairingUsesLeft };
    });

    await this.audit(actor, tenantId, 'device.create', { name: input.name, pairingUsesLeft });
    return result;
  }

  /** Cihazi sifirlar: yeni eslestirme kodu verir, eski anahtari gecersiz kilar */
  async resetDevice(
    tenantId: string,
    actor: PlatformContext,
    deviceId: string,
    pairingUses?: number,
  ) {
    const pairingUsesLeft = normalizePairingUses(pairingUses);
    const result = await runAsTenant(tenantId, async () => {
      const code = generatePairingCode();
      await this.prisma.device.update({
        where: { id: deviceId },
        data: { pairingCode: code, pairingUsesLeft, tokenHash: null, active: true },
      });
      return { pairingCode: code, pairingUsesLeft };
    });
    await this.audit(actor, tenantId, 'device.reset', { deviceId, pairingUsesLeft });
    return result;
  }

  /** Personelin PIN'ini sifirlar — sahibi unuttugunda destek bunu kullanir */
  async resetPin(tenantId: string, actor: PlatformContext, userId: string, pin: string) {
    const { hash, salt } = hashPin(pin);
    await runAsTenant(tenantId, () =>
      this.prisma.user.update({ where: { id: userId }, data: { pinHash: hash, pinSalt: salt } }),
    );
    await this.audit(actor, tenantId, 'user.reset-pin', { userId });
    this.logger.warn(`PIN sifirlandi: kullanici ${userId} — ${actor.email}`);
    return { ok: true };
  }

  /** Kunye guncelleme (isim, sehir, iletisim) */
  async update(tenantId: string, actor: PlatformContext, patch: Prisma.TenantUpdateInput) {
    // Abonelik alanlari buradan degistirilmez; onlarin kendi ucu ve kaydi var.
    const safe: Prisma.TenantUpdateInput = { ...patch };
    delete safe.status;
    delete safe.plan;
    delete safe.currentPeriodEnd;

    const tenant = await this.prisma.tenant.update({ where: { id: tenantId }, data: safe });
    await this.audit(actor, tenantId, 'tenant.update', patch);
    return tenant;
  }

  /** Abonelik yenileme / odeme kaydi */
  async renew(
    tenantId: string,
    actor: PlatformContext,
    input: { months: number; amount?: number; plan?: TenantPlan; note?: string },
  ) {
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new NotFoundException('Isletme bulunamadi');

    const now = new Date();
    // Suresi dolmamissa uzerine eklenir; dolmussa bugunden baslar.
    const base =
      tenant.currentPeriodEnd && tenant.currentPeriodEnd > now ? tenant.currentPeriodEnd : now;
    const periodEnd = new Date(base);
    periodEnd.setMonth(periodEnd.getMonth() + input.months);

    const updated = await this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        status: 'ACTIVE',
        plan: input.plan ?? tenant.plan,
        currentPeriodStart: tenant.currentPeriodStart ?? now,
        currentPeriodEnd: periodEnd,
        activatedAt: tenant.activatedAt ?? now,
        suspendedAt: null,
        suspendReason: null,
        ...(input.amount !== undefined ? { monthlyFee: Math.round(input.amount / input.months) } : {}),
      },
    });

    await this.record(tenantId, actor, {
      type: 'PAYMENT_RECEIVED',
      amount: input.amount ?? null,
      plan: updated.plan,
      periodStart: base,
      periodEnd,
      note: input.note ?? `${input.months} ay yenilendi`,
    });

    return updated;
  }

  /** Kilitleme — satis durur, gecmis okunabilir kalir */
  async suspend(tenantId: string, actor: PlatformContext, reason: string) {
    const tenant = await this.prisma.tenant.update({
      where: { id: tenantId },
      data: { status: 'SUSPENDED', suspendedAt: new Date(), suspendReason: reason },
    });
    await this.record(tenantId, actor, { type: 'SUSPENDED', note: reason });
    this.logger.warn(`Isletme kilitlendi: ${tenant.name} — ${reason} (${actor.email})`);
    return tenant;
  }

  async resume(tenantId: string, actor: PlatformContext, note?: string) {
    const tenant = await this.prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new NotFoundException('Isletme bulunamadi');

    const now = new Date();
    const stillPaid = tenant.currentPeriodEnd !== null && tenant.currentPeriodEnd > now;
    const updated = await this.prisma.tenant.update({
      where: { id: tenantId },
      data: {
        // Odeme suresi gecmisse acilir ama "gecikmis" olarak isaretlenir.
        status: stillPaid ? 'ACTIVE' : 'PAST_DUE',
        suspendedAt: null,
        suspendReason: null,
      },
    });
    await this.record(tenantId, actor, { type: 'RESUMED', note: note ?? 'Kilit acildi' });
    return updated;
  }

  async cancel(tenantId: string, actor: PlatformContext, reason: string) {
    const tenant = await this.prisma.tenant.update({
      where: { id: tenantId },
      data: { status: 'CANCELLED', suspendedAt: new Date(), suspendReason: reason },
    });
    await this.record(tenantId, actor, { type: 'CANCELLED', note: reason });
    return tenant;
  }

  /** Abonelik gunlugune yazar */
  private async record(
    tenantId: string,
    actor: PlatformContext,
    entry: {
      type: Prisma.SubscriptionEventCreateInput['type'];
      amount?: number | null;
      plan?: TenantPlan;
      periodStart?: Date;
      periodEnd?: Date;
      note?: string;
    },
  ) {
    await this.prisma.subscriptionEvent.create({
      data: {
        tenantId,
        type: entry.type,
        amount: entry.amount ?? null,
        plan: entry.plan ?? null,
        periodStart: entry.periodStart ?? null,
        periodEnd: entry.periodEnd ?? null,
        note: entry.note ?? null,
        createdById: actor.userId,
      },
    });
  }

  async audit(actor: PlatformContext, tenantId: string, action: string, after: unknown) {
    await this.prisma.platformAuditLog.create({
      data: { userId: actor.userId, tenantId, action, after: after as Prisma.InputJsonValue },
    });
  }
}

/**
 * "Kahve Duragi Antep" -> "kahve-duragi-antep"
 *
 * Turkce harfler once acikca cevrilir, kalan aksanlar Unicode ayristirmasiyla
 * atilir. Boylece "Durağı" -> "duragi" olur; harfin sessizce silinip
 * "dura" kalmasi gibi bir sonuc cikmaz.
 */
export function slugify(value: string): string {
  const map: Record<string, string> = {
    ç: 'c', Ç: 'c', ğ: 'g', Ğ: 'g', ı: 'i', I: 'i', İ: 'i',
    ö: 'o', Ö: 'o', ş: 's', Ş: 's', ü: 'u', Ü: 'u',
  };
  return [...value]
    .map((char) => map[char] ?? char)
    .join('')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}
