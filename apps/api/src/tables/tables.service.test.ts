import { BadRequestException, ConflictException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service';
import { TablesService } from './tables.service';

/**
 * Masa duzeni kasada yapiliyor; hatanin ne oldugunu soylemesi ve gecmisi
 * olan masanin kaybolmamasi en onemli iki kural.
 */

const SALON = { id: 'salon', name: 'Salon', outletId: 'kafe', active: true };

let tables: Array<{ id: string; name: string; areaId: string; active: boolean; seats: number }>;
let orders: Array<{ tableId: string; status: string }>;
let service: TablesService;
let prisma: {
  cafeTable: Record<string, ReturnType<typeof vi.fn>>;
  area: Record<string, ReturnType<typeof vi.fn>>;
  order: Record<string, ReturnType<typeof vi.fn>>;
  $transaction: ReturnType<typeof vi.fn>;
};

beforeEach(() => {
  tables = [
    { id: 't1', name: '01', areaId: 'salon', active: true, seats: 4 },
    { id: 't9', name: '09', areaId: 'salon', active: false, seats: 2 },
  ];
  orders = [];
  prisma = {
    area: { findUnique: vi.fn(async () => SALON) },
    cafeTable: {
      findMany: vi.fn(async ({ where }) => tables.filter((t) => t.areaId === where.areaId && where.name.in.includes(t.name))),
      findUnique: vi.fn(async ({ where }) => tables.find((t) => t.id === where.id) ?? null),
      create: vi.fn(async ({ data }) => ({ id: `yeni-${data.name}`, ...data })),
      update: vi.fn(async ({ where, data }) => ({ ...tables.find((t) => t.id === where.id), ...data })),
      delete: vi.fn(async ({ where }) => ({ id: where.id })),
    },
    order: {
      count: vi.fn(async ({ where }) =>
        orders.filter((o) => o.tableId === where.tableId && (!where.status || o.status === where.status)).length,
      ),
    },
    $transaction: vi.fn(async (fn: (tx: unknown) => unknown) => fn(prisma)),
  };
  service = new TablesService(prisma as unknown as PrismaService);
});

describe('masa ekleme', () => {
  it('ayni bolgede ayni adli masa anlasilir hatayla reddedilir', async () => {
    await expect(service.createTables({ areaId: 'salon', names: ['01'] })).rejects.toThrow(
      /Salon bolgesinde 01 adli masa zaten var/,
    );
  });

  it('listede tekrar eden ad reddedilir', async () => {
    await expect(service.createTables({ areaId: 'salon', names: ['10', '10'] })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('kaldirilmis ayni adli masa geri acilir, yenisi olusturulmaz', async () => {
    const [masa] = await service.createTables({ areaId: 'salon', names: ['09'] });
    expect(prisma.cafeTable.create).not.toHaveBeenCalled();
    expect(masa).toMatchObject({ id: 't9', active: true });
  });

  it('toplu ekleme hepsini ayni bolgeye yazar', async () => {
    const eklenen = await service.createTables({ areaId: 'salon', names: [' 10', '11 ', '12'], seats: 2 });
    expect(eklenen.map((t) => t.name)).toEqual(['10', '11', '12']);
    expect(prisma.cafeTable.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ name: '10', areaId: 'salon', outletId: 'kafe', seats: 2 }),
    });
  });
});

describe('masa kaldirma', () => {
  it('acik adisyonlu masa kaldirilamaz', async () => {
    orders = [{ tableId: 't1', status: 'OPEN' }];
    await expect(service.deleteTable('t1')).rejects.toBeInstanceOf(ConflictException);
  });

  it('gecmisi olan masa silinmez, arsive alinir', async () => {
    orders = [{ tableId: 't1', status: 'PAID' }];
    await expect(service.deleteTable('t1')).resolves.toEqual({ id: 't1', removed: 'archived' });
    expect(prisma.cafeTable.delete).not.toHaveBeenCalled();
  });

  it('hic kullanilmamis masa tamamen silinir', async () => {
    await expect(service.deleteTable('t1')).resolves.toEqual({ id: 't1', removed: 'deleted' });
  });
});
