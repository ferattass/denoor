import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Kurus } from '@denoor/shared';
import { PrismaService } from '../prisma/prisma.service';

export interface DateRange {
  from: Date;
  to: Date;
}

/**
 * Yonetim raporlari.
 *
 * Butun tutarlar mali belgelerden ve kapanmis satislardan uretilir; acik
 * adisyonlar ciroya girmez. Boylece gun icinde bakilan rakam ile gun sonu
 * raporu birbirini tutar.
 */
@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Gunluk ozet — yonetim panelinin ust seridi */
  async daily(date: Date) {
    const from = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const to = new Date(from.getTime() + 24 * 60 * 60 * 1000);

    const [cafe, store, payments, expenses, openOrders, treats] = await Promise.all([
      this.prisma.order.aggregate({
        where: { status: 'PAID', closedAt: { gte: from, lt: to } },
        _sum: { total: true, netTotal: true, vatTotal: true },
        _count: { _all: true },
      }),
      this.prisma.storeSale.aggregate({
        where: { status: 'PAID', closedAt: { gte: from, lt: to } },
        _sum: { total: true, netTotal: true, vatTotal: true },
        _count: { _all: true },
      }),
      this.prisma.payment.groupBy({
        by: ['method'],
        where: { createdAt: { gte: from, lt: to } },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      this.prisma.expense.aggregate({
        where: { paidAt: { gte: from, lt: to } },
        _sum: { amount: true },
      }),
      this.prisma.order.count({ where: { status: 'OPEN' } }),
      this.prisma.order.aggregate({
        where: { status: 'PAID', closedAt: { gte: from, lt: to } },
        _sum: { treatTotal: true, orderDiscountTotal: true, lineDiscountTotal: true },
      }),
    ]);

    const cafeTotal = cafe._sum.total ?? 0;
    const storeTotal = store._sum.total ?? 0;
    const expenseTotal = expenses._sum.amount ?? 0;

    return {
      date: from,
      revenue: {
        cafe: cafeTotal,
        store: storeTotal,
        total: cafeTotal + storeTotal,
        net: (cafe._sum.netTotal ?? 0) + (store._sum.netTotal ?? 0),
        vat: (cafe._sum.vatTotal ?? 0) + (store._sum.vatTotal ?? 0),
      },
      counts: {
        cafeOrders: cafe._count._all,
        storeSales: store._count._all,
        openOrders,
      },
      byPaymentMethod: payments.map((row) => ({
        method: row.method,
        amount: row._sum.amount ?? 0,
        count: row._count._all,
      })),
      expenses: expenseTotal,
      discounts:
        (treats._sum.orderDiscountTotal ?? 0) + (treats._sum.lineDiscountTotal ?? 0),
      treats: treats._sum.treatTotal ?? 0,
      /** Kaba kar: ciro - gider. Malzeme maliyeti ayri raporda. */
      grossProfit: cafeTotal + storeTotal - expenseTotal,
    };
  }

  /** Gun gun ciro — grafik icin */
  async revenueSeries(range: DateRange) {
    return this.prisma.$queryRaw<Array<{ day: Date; cafe: bigint; store: bigint }>>`
      WITH days AS (
        SELECT generate_series(${range.from}::date, ${range.to}::date, '1 day')::date AS day
      )
      SELECT
        days.day,
        COALESCE((SELECT SUM(o.total) FROM "Order" o
                  WHERE o.status = 'PAID' AND o."closedAt"::date = days.day), 0) AS cafe,
        COALESCE((SELECT SUM(s.total) FROM "StoreSale" s
                  WHERE s.status = 'PAID' AND s."closedAt"::date = days.day), 0) AS store
      FROM days
      ORDER BY days.day`;
  }

  /** En cok satan urunler */
  async topProducts(range: DateRange, limit = 20) {
    return this.prisma.$queryRaw<
      Array<{ name: string; quantity: number; revenue: bigint; orders: bigint }>
    >`
      SELECT l.name,
             SUM(l.quantity)::float AS quantity,
             SUM(l.gross) AS revenue,
             COUNT(DISTINCT l."orderId") AS orders
      FROM "OrderLine" l
      JOIN "Order" o ON o.id = l."orderId"
      WHERE o.status = 'PAID'
        AND o."closedAt" BETWEEN ${range.from} AND ${range.to}
        AND l."isVoid" = false
      GROUP BY l.name
      ORDER BY revenue DESC
      LIMIT ${limit}`;
  }

  /** Saat bazli yogunluk — personel planlamasi icin */
  async hourlyDistribution(range: DateRange) {
    return this.prisma.$queryRaw<Array<{ hour: number; orders: bigint; revenue: bigint }>>`
      SELECT EXTRACT(HOUR FROM o."closedAt")::int AS hour,
             COUNT(*) AS orders,
             SUM(o.total) AS revenue
      FROM "Order" o
      WHERE o.status = 'PAID' AND o."closedAt" BETWEEN ${range.from} AND ${range.to}
      GROUP BY hour
      ORDER BY hour`;
  }

  /** Kar/zarar: ciro - gider - malzeme maliyeti */
  async finance(range: DateRange) {
    const [cafe, store, expensesByCategory, consumption] = await Promise.all([
      this.prisma.order.aggregate({
        where: { status: 'PAID', closedAt: { gte: range.from, lte: range.to } },
        _sum: { total: true, netTotal: true, vatTotal: true },
      }),
      this.prisma.storeSale.aggregate({
        where: { status: 'PAID', closedAt: { gte: range.from, lte: range.to } },
        _sum: { total: true, netTotal: true, vatTotal: true },
      }),
      this.prisma.expense.groupBy({
        by: ['category'],
        where: { paidAt: { gte: range.from, lte: range.to } },
        _sum: { amount: true },
      }),
      this.prisma.$queryRaw<Array<{ cost: bigint }>>`
        SELECT COALESCE(SUM(ABS(m.quantity) * m."unitCost"), 0)::bigint AS cost
        FROM "StockMove" m
        WHERE m.type IN ('CONSUMPTION', 'WASTE')
          AND m."createdAt" BETWEEN ${range.from} AND ${range.to}`,
    ]);

    const revenue = (cafe._sum.total ?? 0) + (store._sum.total ?? 0);
    const expenseTotal = expensesByCategory.reduce((sum, row) => sum + (row._sum.amount ?? 0), 0);
    const materialCost = Number(consumption[0]?.cost ?? 0);

    return {
      range,
      revenue: {
        total: revenue,
        cafe: cafe._sum.total ?? 0,
        store: store._sum.total ?? 0,
        net: (cafe._sum.netTotal ?? 0) + (store._sum.netTotal ?? 0),
        vat: (cafe._sum.vatTotal ?? 0) + (store._sum.vatTotal ?? 0),
      },
      expenses: {
        total: expenseTotal,
        byCategory: expensesByCategory.map((row) => ({
          category: row.category,
          amount: row._sum.amount ?? 0,
        })),
      },
      materialCost,
      profit: revenue - expenseTotal - materialCost,
    };
  }

  /** Depodaki malin parasal degeri */
  async stockValue() {
    const [kitchen, store] = await Promise.all([
      this.prisma.$queryRaw<Array<{ value: bigint }>>`
        SELECT COALESCE(SUM("currentQty" * "unitCost"), 0)::bigint AS value
        FROM "Ingredient" WHERE active = true`,
      this.prisma.$queryRaw<Array<{ value: bigint; units: bigint }>>`
        SELECT COALESCE(SUM(v.stock * COALESCE(v.price, p.price)), 0)::bigint AS value,
               COALESCE(SUM(v.stock), 0)::bigint AS units
        FROM "StoreVariant" v
        JOIN "StoreProduct" p ON p.id = v."productId"
        WHERE v.active = true`,
    ]);

    return {
      kitchenValue: Number(kitchen[0]?.value ?? 0) as Kurus,
      storeValue: Number(store[0]?.value ?? 0) as Kurus,
      storeUnits: Number(store[0]?.units ?? 0),
      total: (Number(kitchen[0]?.value ?? 0) + Number(store[0]?.value ?? 0)) as Kurus,
    };
  }

  /** Denetim kayitlari — kim neyi degistirdi */
  auditLog(input: { limit?: number; action?: string }) {
    return this.prisma.auditLog.findMany({
      where: input.action ? { action: { startsWith: input.action } } : {},
      orderBy: { createdAt: 'desc' },
      take: input.limit ?? 100,
      include: {
        user: { select: { name: true, role: true } },
        device: { select: { name: true } },
      },
    });
  }

  /** Yazarkasa gecmisi — mali belge listesi */
  fiscalDocuments(range: DateRange) {
    return this.prisma.fiscalDocument.findMany({
      where: { createdAt: { gte: range.from, lte: range.to } },
      orderBy: { createdAt: 'desc' },
      include: {
        order: { select: { code: true } },
        storeSale: { select: { code: true } },
        createdBy: { select: { name: true } },
      },
    });
  }

  /** Sayilari JSON'a cevirirken bigint sorunu olmasin diye */
  static toNumber(value: bigint | number | Prisma.Decimal | null): number {
    if (value === null) return 0;
    if (typeof value === 'number') return value;
    if (typeof value === 'bigint') return Number(value);
    return Number(value.toString());
  }
}
