import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { DeviceType, PaymentMethod, Role } from '@denoor/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuditService } from '../common/audit.service';
import type { AuthContext } from '../common/auth.decorators';
import type { PrismaService } from '../prisma/prisma.service';
import type { ShiftsService } from '../shifts/shifts.service';
import { AccountsService } from './accounts.service';

/**
 * Cari hesabin para kurallari: borc siniri fis kesilmeden once, iskonto
 * yetkisi kasada degil sahipte, nakit tahsilat kasaya girer.
 */

const KASIYER = {
  tenantId: 't1',
  outletId: 'o1',
  userId: 'u1',
  userName: 'Kasa',
  role: Role.KAFE,
  deviceId: 'd1',
  deviceType: DeviceType.CAFE_REGISTER,
} as unknown as AuthContext;

const SAHIP = { ...KASIYER, role: Role.SAHIP, deviceType: DeviceType.ADMIN_PANEL } as AuthContext;

let account: Record<string, unknown> | null;
/** findFirst'in dondurecegi kayit: "bu numara zaten var mi" aramasi icin */
let bulunan: Record<string, unknown> | null;
/** create ile gercekten acilan hesaplar */
let acilanlar: Array<Record<string, unknown>>;
let balance: number;
let entries: Array<Record<string, unknown>>;
let cashMoves: Array<Record<string, unknown>>;
let shifts: { requireOpen: ReturnType<typeof vi.fn> };
let service: AccountsService;

beforeEach(() => {
  account = { id: 'a1', name: 'Ahmet Bey', active: true, creditLimit: null, discountPercent: 10 };
  bulunan = null;
  acilanlar = [];
  balance = 0;
  entries = [];
  cashMoves = [];

  const tx = {
    accountEntry: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        entries.push(data);
        return data;
      }),
    },
    cashMovement: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        cashMoves.push(data);
        return data;
      }),
    },
  };
  const prisma = {
    ...tx,
    customerAccount: {
      findUnique: vi.fn(async () => account),
      findFirst: vi.fn(async () => bulunan),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        acilanlar.push(data);
        return { id: 'yeni', ...data };
      }),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({ ...account, ...data })),
    },
    accountEntry: {
      ...tx.accountEntry,
      aggregate: vi.fn(async () => ({ _sum: { amount: balance } })),
    },
    shift: { findFirst: vi.fn(async () => null) },
    $transaction: vi.fn(async (fn: (client: unknown) => unknown) => fn(tx)),
  } as unknown as PrismaService;

  shifts = { requireOpen: vi.fn(async () => ({ id: 's1' })) };
  const audit = { record: vi.fn(async () => undefined) } as unknown as AuditService;
  service = new AccountsService(prisma, shifts as unknown as ShiftsService, audit);
});

describe('cariye yazma kontrolu', () => {
  it('hesap secilmeden cariye yazilamaz', async () => {
    await expect(service.assertChargeable(null, 1000)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('kapali hesaba yazilamaz', async () => {
    account = { ...account, active: false };
    await expect(service.assertChargeable('a1', 1000)).rejects.toBeInstanceOf(ConflictException);
  });

  it('borc siniri asilirsa reddedilir, sinira kadar kabul edilir', async () => {
    account = { ...account, creditLimit: 50_000 };
    balance = 45_000;
    await expect(service.assertChargeable('a1', 5_001)).rejects.toBeInstanceOf(ConflictException);
    await expect(service.assertChargeable('a1', 5_000)).resolves.toBeTruthy();
  });

  it('sinir yoksa her tutar yazilir', async () => {
    balance = 10_000_000;
    await expect(service.assertChargeable('a1', 99_999_999)).resolves.toBeTruthy();
  });
});

describe('hareket yonu', () => {
  it('satis borcu artirir, iade azaltir', async () => {
    const tx = { accountEntry: { create: vi.fn(async ({ data }) => data) } } as never;
    const sale = await service.record(tx, KASIYER, { accountId: 'a1', type: 'SALE', amount: 1200 });
    const refund = await service.record(tx, KASIYER, { accountId: 'a1', type: 'REFUND', amount: 1200 });
    expect(sale.amount).toBe(1200);
    expect(refund.amount).toBe(-1200);
  });
});

describe('hesap acma', () => {
  it('kasiyer iskontolu ya da sinirli hesap acamaz', async () => {
    await expect(
      service.create(KASIYER, { name: 'Ayse', discountPercent: 15 }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await expect(
      service.create(KASIYER, { name: 'Ayse', creditLimit: 100_000 }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('kasiyer duz hesap acabilir, sahip iskonto koyabilir', async () => {
    await expect(service.create(KASIYER, { name: 'Ayse' })).resolves.toMatchObject({ balance: 0 });
    await expect(
      service.create(SAHIP, { name: 'Mehmet', discountPercent: 15 }),
    ).resolves.toMatchObject({ discountPercent: 15 });
  });
});

/**
 * Musteriyi ayirt eden sey TELEFONDUR. Ayni kisi ikinci kez kaydedilirse
 * eski alisverisleri ve iadeleri yeni kaydin altinda gorunmez olur; iade
 * ekrani da "bu musteri bizden almamis" der.
 */
describe('telefon musteriyi ayirt eder', () => {
  it('kayitli numara ikinci kez acilmaz, mevcut musteri doner', async () => {
    bulunan = { id: 'a1', name: 'Ahmet Bey', phone: '5551234567', active: true };
    const sonuc = await service.create(KASIYER, { name: 'Ahmet', phone: '+90 555 123 45 67' });
    expect(sonuc.id).toBe('a1');
    expect(acilanlar).toHaveLength(0);
  });

  it('numara veritabanina tek bicimde yazilir', async () => {
    await service.create(KASIYER, { name: 'Ayse', phone: '0555 987 65 43' });
    expect(acilanlar[0]).toMatchObject({ phone: '5559876543' });
  });

  it('numarasi olan ayni isimli ikinci musteri acilabilir', async () => {
    await expect(
      service.create(KASIYER, { name: 'Ahmet Bey', phone: '0532 111 22 33' }),
    ).resolves.toMatchObject({ phone: '5321112233' });
  });

  it('baskasinin numarasi bir musteriye yazilamaz', async () => {
    bulunan = { id: 'a2', name: 'Veli', phone: '5551234567' };
    await expect(
      service.update(SAHIP, 'a1', { phone: '0555 123 45 67' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});

describe('tahsilat', () => {
  it('nakit tahsilat acik kasa ister ve kasaya girer', async () => {
    await service.collect(KASIYER, 'a1', { amount: 30_000, method: PaymentMethod.CASH });
    expect(shifts.requireOpen).toHaveBeenCalledWith('d1');
    expect(entries[0]).toMatchObject({ type: 'COLLECTION', amount: -30_000, shiftId: 's1' });
    expect(cashMoves[0]).toMatchObject({ type: 'CASH_IN', amount: 30_000, shiftId: 's1' });
  });

  it('kart tahsilati kasaya nakit yazmaz, kasa da istemez', async () => {
    await service.collect(SAHIP, 'a1', { amount: 30_000, method: PaymentMethod.CARD });
    expect(shifts.requireOpen).not.toHaveBeenCalled();
    expect(entries[0]).toMatchObject({ type: 'COLLECTION', amount: -30_000, shiftId: null });
    expect(cashMoves).toHaveLength(0);
  });
});
