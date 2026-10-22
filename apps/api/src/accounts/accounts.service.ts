import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  Permission,
  PaymentMethod,
  effectivePermissions,
  formatTRY,
  normalizeTelefon,
  telefonAramasi,
  type Kurus,
} from '@denoor/shared';
import { AuditService } from '../common/audit.service';
import type { AuthContext } from '../common/auth.decorators';
import { PrismaService } from '../prisma/prisma.service';
import { ShiftsService } from '../shifts/shifts.service';

type Tx = Prisma.TransactionClient;

/** Tahsilat nasil alinabilir — cariye tahsilat yine cariye yazilamaz */
export const COLLECTION_METHODS = [
  PaymentMethod.CASH,
  PaymentMethod.CARD,
  PaymentMethod.TRANSFER,
] as const;
export type CollectionMethod = (typeof COLLECTION_METHODS)[number];

/** Adisyon/satis iskontosunun cari hesaptan geldigini isaretler */
export const ACCOUNT_DISCOUNT_PREFIX = 'Cari: ';

export interface AccountInput {
  name: string;
  phone?: string | null;
  taxNo?: string | null;
  note?: string | null;
  discountPercent?: number;
  creditLimit?: number | null;
}

/**
 * Cari hesap (veresiye).
 *
 * Bakiye ayri bir kolonda TUTULMAZ, hareketlerin toplamidir: arti tutar
 * musterinin borcu, eksi tutar tahsilat/iade. Kolon tutulsaydi bir gun
 * hareketle bakiye ayrisir ve kimse hangisinin dogru oldugunu bilemezdi.
 *
 * Satis aninda mali fis YINE kesilir (odeme turu "cari"); tahsilat ise fis
 * degildir, sadece borcu kapatir. Nakit tahsilat kasaya girer ve gun sonu
 * sayiminda gorunur.
 */
@Injectable()
export class AccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly shifts: ShiftsService,
    private readonly audit: AuditService,
  ) {}

  // ------------------------------------------------------------- okuma

  async list(input: { search?: string; includeInactive?: boolean }) {
    const search = input.search?.trim();
    // Kasiyer "0555 123" yazar, kayitta "5551234567" durur: aramadaki
    // bosluk/parantez/0 onekini atmadan numara asla eslesmez.
    const telefon = search ? telefonAramasi(search) : null;
    const accounts = await this.prisma.customerAccount.findMany({
      where: {
        ...(input.includeInactive ? {} : { active: true }),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { phone: { contains: telefon ?? search } },
              ],
            }
          : {}),
      },
      orderBy: [{ active: 'desc' }, { name: 'asc' }],
    });
    const balances = await this.balances(accounts.map((account) => account.id));
    return accounts.map((account) => ({ ...account, balance: balances.get(account.id) ?? 0 }));
  }

  async get(id: string) {
    const account = await this.prisma.customerAccount.findUnique({ where: { id } });
    if (!account) throw new NotFoundException('Cari hesap bulunamadi');

    const [entries, balance] = await Promise.all([
      this.prisma.accountEntry.findMany({
        where: { accountId: id },
        orderBy: { createdAt: 'desc' },
        take: 300,
        include: { createdBy: { select: { name: true } } },
      }),
      this.balanceOf(id),
    ]);

    // Hareketin hangi adisyon/satisa ait oldugu ekstrede kodla gorunsun
    const orderIds = entries.flatMap((entry) => (entry.orderId ? [entry.orderId] : []));
    const saleIds = entries.flatMap((entry) => (entry.storeSaleId ? [entry.storeSaleId] : []));
    const [orders, sales] = await Promise.all([
      orderIds.length
        ? this.prisma.order.findMany({ where: { id: { in: orderIds } }, select: { id: true, code: true } })
        : [],
      saleIds.length
        ? this.prisma.storeSale.findMany({ where: { id: { in: saleIds } }, select: { id: true, code: true } })
        : [],
    ]);
    const codes = new Map([...orders, ...sales].map((row) => [row.id, row.code]));

    return {
      ...account,
      balance,
      entries: entries.map((entry) => ({
        ...entry,
        code: codes.get(entry.orderId ?? entry.storeSaleId ?? '') ?? null,
      })),
    };
  }

  async balanceOf(accountId: string, db: Tx | PrismaService = this.prisma): Promise<Kurus> {
    const result = await db.accountEntry.aggregate({
      where: { accountId },
      _sum: { amount: true },
    });
    return result._sum.amount ?? 0;
  }

  private async balances(ids: string[]): Promise<Map<string, Kurus>> {
    if (ids.length === 0) return new Map();
    const rows = await this.prisma.accountEntry.groupBy({
      by: ['accountId'],
      where: { accountId: { in: ids } },
      _sum: { amount: true },
    });
    return new Map(rows.map((row) => [row.accountId, row._sum.amount ?? 0]));
  }

  // ------------------------------------------------------------- yonetim

  /**
   * Yeni hesap. Kasada da acilabilir; ama iskonto ve borc siniri kalici
   * indirim/kredi demektir, onlari yalnizca yonetim yetkisi koyar.
   */
  async create(auth: AuthContext, input: AccountInput) {
    const manage = this.can(auth, Permission.ACCOUNT_MANAGE);
    if (!manage && ((input.discountPercent ?? 0) > 0 || input.creditLimit != null)) {
      throw new ForbiddenException('Iskonto ve borc sinirini yalnizca isletme sahibi belirleyebilir');
    }

    // Numara varsa musteri ZATEN kayitlidir diye bakilir: ayni numarayi ikinci
    // kez acmak, kisinin eski alisverislerini ve iadelerini gorunmez yapar.
    const phone = normalizeTelefon(input.phone);
    if (phone) {
      const mevcut = await this.prisma.customerAccount.findFirst({ where: { phone } });
      if (mevcut) {
        if (!mevcut.active) {
          await this.prisma.customerAccount.update({ where: { id: mevcut.id }, data: { active: true } });
        }
        return { ...mevcut, active: true, balance: await this.balanceOf(mevcut.id) };
      }
    } else {
      // Numarasiz musteride ayirt edici tek sey ad kaldigi icin ad tekrar edemez
      await this.assertNameFree(input.name);
    }

    const account = await this.prisma.customerAccount.create({
      data: {
        name: input.name.trim(),
        phone,
        taxNo: input.taxNo?.trim() || null,
        note: input.note?.trim() || null,
        discountPercent: input.discountPercent ?? 0,
        creditLimit: input.creditLimit ?? null,
      },
    });
    await this.audit.record(auth, {
      action: 'account.create',
      entity: 'CustomerAccount',
      entityId: account.id,
      after: account,
    });
    return { ...account, balance: 0 };
  }

  async update(auth: AuthContext, id: string, input: Partial<AccountInput> & { active?: boolean }) {
    const before = await this.prisma.customerAccount.findUnique({ where: { id } });
    if (!before) throw new NotFoundException('Cari hesap bulunamadi');
    if (input.name && input.name.trim() !== before.name && !before.phone && !input.phone) {
      await this.assertNameFree(input.name, id);
    }

    const phone = input.phone !== undefined ? normalizeTelefon(input.phone) : undefined;
    if (phone && phone !== before.phone) {
      const clash = await this.prisma.customerAccount.findFirst({ where: { phone, id: { not: id } } });
      if (clash) {
        throw new ConflictException(`Bu telefon zaten "${clash.name}" musterisine kayitli`);
      }
    }

    const account = await this.prisma.customerAccount.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(phone !== undefined ? { phone } : {}),
        ...(input.taxNo !== undefined ? { taxNo: input.taxNo?.trim() || null } : {}),
        ...(input.note !== undefined ? { note: input.note?.trim() || null } : {}),
        ...(input.discountPercent !== undefined ? { discountPercent: input.discountPercent } : {}),
        ...(input.creditLimit !== undefined ? { creditLimit: input.creditLimit } : {}),
        ...(input.active !== undefined ? { active: input.active } : {}),
      },
    });
    await this.audit.record(auth, {
      action: 'account.update',
      entity: 'CustomerAccount',
      entityId: id,
      before,
      after: account,
    });
    return account;
  }

  /**
   * Tahsilat: musteri borcunu oder.
   *
   * Nakit tahsilat kasaya girer — bugunun acik kasasi sarttir, yoksa gun
   * sonu sayimi tahsilat kadar fazla cikar. Kart/havale kasaya girmez ama
   * acik kasa varsa o vardiyaya baglanir (gun sonunda gorulsun diye).
   */
  async collect(
    auth: AuthContext,
    accountId: string,
    input: { amount: Kurus; method: CollectionMethod; note?: string },
  ) {
    const account = await this.prisma.customerAccount.findUnique({ where: { id: accountId } });
    if (!account) throw new NotFoundException('Cari hesap bulunamadi');

    const shift =
      input.method === PaymentMethod.CASH
        ? await this.shifts.requireOpen(auth.deviceId)
        : await this.prisma.shift.findFirst({ where: { deviceId: auth.deviceId, status: 'OPEN' } });

    const entry = await this.prisma.$transaction(async (tx) => {
      const created = await tx.accountEntry.create({
        data: {
          outletId: auth.outletId,
          accountId,
          type: 'COLLECTION',
          amount: -input.amount,
          method: input.method,
          shiftId: shift?.id ?? null,
          note: input.note?.trim() || null,
          createdById: auth.userId,
        },
      });
      if (input.method === PaymentMethod.CASH && shift) {
        await tx.cashMovement.create({
          data: {
            outletId: auth.outletId,
            shiftId: shift.id,
            type: 'CASH_IN',
            amount: input.amount,
            reason: `Cari tahsilat: ${account.name}`,
            createdById: auth.userId,
          },
        });
      }
      return created;
    });

    await this.audit.record(auth, {
      action: 'account.collect',
      entity: 'CustomerAccount',
      entityId: accountId,
      after: { amount: input.amount, method: input.method, note: input.note },
    });
    return { entry, balance: await this.balanceOf(accountId) };
  }

  /** Elle duzeltme — eski programdan devreden borc (acilis bakiyesi) dahil */
  async adjust(auth: AuthContext, accountId: string, input: { amount: Kurus; note: string }) {
    const account = await this.prisma.customerAccount.findUnique({ where: { id: accountId } });
    if (!account) throw new NotFoundException('Cari hesap bulunamadi');
    if (input.amount === 0) throw new BadRequestException('Tutar sifir olamaz');

    const entry = await this.prisma.accountEntry.create({
      data: {
        outletId: auth.outletId,
        accountId,
        type: 'ADJUSTMENT',
        amount: input.amount,
        note: input.note.trim(),
        createdById: auth.userId,
      },
    });
    await this.audit.record(auth, {
      action: 'account.adjust',
      entity: 'CustomerAccount',
      entityId: accountId,
      after: { amount: input.amount, note: input.note },
    });
    return { entry, balance: await this.balanceOf(accountId) };
  }

  // ------------------------------------------------- odeme akisindan cagrilir

  /**
   * Cariye yazilmadan ONCE: hesap acik mi, borc siniri asiliyor mu?
   * Fis kesildikten sonra reddetmek para alinmamis mali belge birakir.
   */
  async assertChargeable(accountId: string | null, amount: Kurus) {
    if (!accountId) {
      throw new BadRequestException('Cariye yazmak icin once cari hesap secin');
    }
    const account = await this.prisma.customerAccount.findUnique({ where: { id: accountId } });
    if (!account) throw new NotFoundException('Cari hesap bulunamadi');
    if (!account.active) throw new ConflictException(`${account.name} hesabi kapali`);

    if (account.creditLimit !== null) {
      const balance = await this.balanceOf(accountId);
      if (balance + amount > account.creditLimit) {
        throw new ConflictException(
          `${account.name} borc sinirini asiyor. Sinir ${formatTRY(account.creditLimit)}, ` +
            `mevcut borc ${formatTRY(balance)}.`,
        );
      }
    }
    return account;
  }

  /** Cariye yazilan satis / iade hareketi */
  async record(
    tx: Tx,
    auth: AuthContext,
    input: {
      accountId: string;
      type: 'SALE' | 'REFUND';
      amount: Kurus;
      orderId?: string;
      storeSaleId?: string;
      documentId?: string;
      shiftId?: string;
      note?: string;
    },
  ) {
    return tx.accountEntry.create({
      data: {
        outletId: auth.outletId,
        accountId: input.accountId,
        type: input.type,
        amount: input.type === 'SALE' ? Math.abs(input.amount) : -Math.abs(input.amount),
        method: PaymentMethod.ACCOUNT,
        orderId: input.orderId ?? null,
        storeSaleId: input.storeSaleId ?? null,
        documentId: input.documentId ?? null,
        shiftId: input.shiftId ?? null,
        note: input.note ?? null,
        createdById: auth.userId,
      },
    });
  }

  /** Secilen hesabin iskontosu (hesap yoksa/pasifse hata) */
  async discountFor(accountId: string) {
    const account = await this.prisma.customerAccount.findUnique({ where: { id: accountId } });
    if (!account) throw new NotFoundException('Cari hesap bulunamadi');
    if (!account.active) throw new ConflictException(`${account.name} hesabi kapali`);
    return account;
  }

  private can(auth: AuthContext, permission: Permission): boolean {
    return effectivePermissions({ role: auth.role, deviceType: auth.deviceType }).has(permission);
  }

  /** Ayni adla iki hesap, kasada yanlis kisiye borc yazdirir */
  private async assertNameFree(name: string, exceptId?: string) {
    const clash = await this.prisma.customerAccount.findFirst({
      where: {
        name: { equals: name.trim(), mode: 'insensitive' },
        ...(exceptId ? { id: { not: exceptId } } : {}),
      },
    });
    if (clash) {
      throw new ConflictException(
        `"${clash.name}" adinda bir hesap zaten var. Ayirt etmek icin soyad ya da not ekleyin.`,
      );
    }
  }
}
