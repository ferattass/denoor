import { Inject, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import type { Kurus } from "@denoor/shared";
import { addDays, startOfDay } from "../common/dates";
import { PrismaService } from "../prisma/prisma.service";
import { requireTenantId } from "../prisma/tenant-context";
import { settledDocumentFilter } from "../common/payment-states";
import type { Env } from "../config/env";
import { ENV } from "../config/env.module";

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
  constructor(
    private readonly prisma: PrismaService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  /**
   * Raporlarin gun ve saat sinirlarinda kullanilan saat dilimi.
   * Sunucu ayarindan gelir; kafeler ayni ulkededir, isletme basina
   * ayrilmasi gerekirse Tenant.timezone alani hazir duruyor.
   */
  private get timezone(): string {
    return this.env.TZ;
  }

  /** Gunluk ozet — yonetim panelinin ust seridi */
  async daily(date: Date, outletId?: string) {
    const from = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const to = new Date(from.getTime() + 24 * 60 * 60 * 1000);
    // Birim verilmezse butun isletme toplanir (sahibin bakisi); verilirse
    // yalnizca o birim (kasanin bakisi).
    const birim = outletId ? { outletId } : {};

    const [cafe, store, payments, expenses, openOrders, treats, cari] =
      await Promise.all([
        this.prisma.order.aggregate({
          where: { status: "PAID", closedAt: { gte: from, lt: to }, ...birim },
          _sum: { total: true, netTotal: true, vatTotal: true },
          _count: { _all: true },
        }),
        this.prisma.storeSale.aggregate({
          where: { status: "PAID", closedAt: { gte: from, lt: to }, ...birim },
          _sum: { total: true, netTotal: true, vatTotal: true },
          _count: { _all: true },
        }),
        this.paymentBreakdown(from, to, outletId),
        this.prisma.expense.aggregate({
          where: { paidAt: { gte: from, lt: to }, ...birim },
          _sum: { amount: true },
        }),
        this.prisma.order.count({ where: { status: "OPEN", ...birim } }),
        this.prisma.order.aggregate({
          where: { status: "PAID", closedAt: { gte: from, lt: to }, ...birim },
          _sum: {
            treatTotal: true,
            orderDiscountTotal: true,
            lineDiscountTotal: true,
          },
        }),
        this.accountAdjust(from, to, outletId),
      ]);

    // Cariye yazilan satis ciro degildir; tahsil edildigi gun ciroya girer
    const cafeTotal =
      (cafe._sum.total ?? 0) - cari.cafeOnAccount + cari.cafeCollected;
    const storeTotal =
      (store._sum.total ?? 0) - cari.storeOnAccount + cari.storeCollected;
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
      byPaymentMethod: payments.all,
      onAccount: cari.cafeOnAccount + cari.storeOnAccount,
      collected: cari.cafeCollected + cari.storeCollected,
      expenses: expenseTotal,
      discounts:
        (treats._sum.orderDiscountTotal ?? 0) +
        (treats._sum.lineDiscountTotal ?? 0),
      treats: treats._sum.treatTotal ?? 0,
      /** Kaba kar: ciro - gider. Malzeme maliyeti ayri raporda. */
      grossProfit: cafeTotal + storeTotal - expenseTotal,
    };
  }

  /**
   * Yonetim panelinin ana ekrani — TEK istekte.
   *
   * Eski panel "bugun 12.400 TL" diyordu ve bu rakam tek basina bir sey
   * anlatmiyordu: iyi mi kotu mu belli degildi. Burada her olcu KIYASLA
   * birlikte gelir (dun, gecen hafta ayni gun, 7 gun ortalamasi) ve "neye
   * bakmam gerekiyor" sorusunun cevabi ayri bir bolumde toplanir.
   */
  async dashboard(date: Date, outletId?: string) {
    // outletId verilmezse butun birimler toplanir (isletme sahibinin bakisi);
    // verilirse yalnizca o birim (kasanin bakisi).
    const birim = outletId ? { outletId } : {};
    const today = startOfDay(date);
    const tomorrow = addDays(today, 1);
    const yesterday = addDays(today, -1);
    const lastWeekSameDay = addDays(today, -7);
    const weekStart = addDays(today, -7);

    const [
      bugun,
      dun,
      gecenHafta,
      sonYediGun,
      saatlik,
      odemeler,
      enCokSatan,
      acikAdisyon,
      kritikStok,
      bekleyenFis,
      vardiya,
      mesai,
    ] = await Promise.all([
      this.dayTotals(today, tomorrow, outletId),
      this.dayTotals(yesterday, today, outletId),
      this.dayTotals(lastWeekSameDay, addDays(lastWeekSameDay, 1), outletId),
      this.dayTotals(weekStart, today, outletId),
      this.hourlyDistribution({ from: today, to: tomorrow }, outletId),
      this.paymentBreakdown(today, tomorrow, outletId),
      this.topProducts({ from: today, to: tomorrow }, 8, outletId),
      this.prisma.order.count({ where: { status: "OPEN", ...birim } }),
      this.criticalStockCount(outletId),
      this.prisma.fiscalDocument.count({
        where: {
          state: { in: ["PENDING", "IN_PROGRESS", "OFFLINE", "FAILED"] },
          ...birim,
        },
      }),
      this.prisma.shift.findMany({
        where: { status: "OPEN", ...birim },
        select: {
          id: true,
          channel: true,
          openingFloat: true,
          openedAt: true,
          outletId: true,
        },
      }),
      this.laborToday(today, tomorrow, outletId),
    ]);

    const gider = await this.prisma.expense.aggregate({
      where: { paidAt: { gte: today, lt: tomorrow }, ...birim },
      _sum: { amount: true },
    });
    const giderToplam = gider._sum.amount ?? 0;

    const ortalamaGunluk = Math.round(sonYediGun.revenue / 7);

    return {
      date: today,
      /** Bugunun ozeti + kiyas noktalari */
      today: {
        ...bugun,
        expenses: giderToplam,
        profit: bugun.revenue - giderToplam,
      },
      compare: {
        yesterday: dun,
        lastWeekSameDay: gecenHafta,
        avg7: {
          revenue: ortalamaGunluk,
          orders: Math.round(sonYediGun.orders / 7),
          guests: Math.round(sonYediGun.guests / 7),
          avgTicket: sonYediGun.avgTicket,
        },
      },
      hourly: saatlik.map((row) => ({
        hour: row.hour,
        orders: Number(row.orders),
        revenue: Number(row.revenue),
      })),
      byPaymentMethod: odemeler.all,
      /** Kanal bazinda odeme yontemi: kafe ve magaza takip ekranlari icin */
      byPaymentMethodChannel: { cafe: odemeler.cafe, store: odemeler.store },
      topProducts: enCokSatan.map((row) => ({
        name: row.name,
        quantity: Number(row.quantity),
        revenue: Number(row.revenue),
      })),
      /** "Simdi neye bakmaliyim" — panelin en ustune cikan sinyaller */
      attention: {
        openOrders: acikAdisyon,
        criticalStock: kritikStok,
        pendingReceipts: bekleyenFis,
        openShifts: vardiya.length,
        noShiftOpen: vardiya.length === 0,
      },
      labor: mesai,
    };
  }

  /**
   * Cari (veresiye) duzeltmesi.
   *
   * Cariye yazilan satis o gun kasaya para getirmez; ciroya TAHSILAT
   * yapildigi gun girer. Bu yuzden aralik icindeki ACCOUNT odemeleri
   * cirodan dusulur, aralik icindeki tahsilatlar (tahsilati alan birimin
   * kanalina gore) eklenir. Tahsilat yontemi (nakit/kart/havale) ayrica
   * doner ki odeme yontemi dokumune de yansisin.
   */
  private async accountAdjust(from: Date, to: Date, outletId?: string) {
    const birim = outletId ? { outletId } : {};
    const [cafeAccount, storeAccount, collections, outlets] = await Promise.all([
      this.prisma.payment.aggregate({
        where: {
          method: "ACCOUNT",
          orderId: { not: null },
          createdAt: { gte: from, lt: to },
          ...birim,
        },
        _sum: { amount: true },
      }),
      this.prisma.payment.aggregate({
        where: {
          method: "ACCOUNT",
          storeSaleId: { not: null },
          createdAt: { gte: from, lt: to },
          ...birim,
        },
        _sum: { amount: true },
      }),
      this.prisma.accountEntry.groupBy({
        by: ["outletId", "method"],
        where: { type: "COLLECTION", createdAt: { gte: from, lt: to }, ...birim },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      this.prisma.outlet.findMany({ select: { id: true, kind: true } }),
    ]);

    const kind = new Map(outlets.map((outlet) => [outlet.id, outlet.kind]));
    const byMethod = {
      CAFE: new Map<string, { amount: number; count: number }>(),
      STORE: new Map<string, { amount: number; count: number }>(),
    };
    let cafeCollected = 0;
    let storeCollected = 0;
    for (const row of collections) {
      // Tahsilat kaydi eksi tutulur (borc azalir); ciroya arti girer
      const amount = -(row._sum.amount ?? 0);
      const channel = kind.get(row.outletId) === "STORE" ? "STORE" : "CAFE";
      if (channel === "STORE") storeCollected += amount;
      else cafeCollected += amount;
      const method = row.method ?? "CASH";
      const current = byMethod[channel].get(method) ?? { amount: 0, count: 0 };
      current.amount += amount;
      current.count += row._count._all;
      byMethod[channel].set(method, current);
    }

    return {
      cafeOnAccount: cafeAccount._sum.amount ?? 0,
      storeOnAccount: storeAccount._sum.amount ?? 0,
      cafeCollected,
      storeCollected,
      collectionsByMethod: byMethod,
    };
  }

  /**
   * Odeme yontemi dokumu — kafe, magaza ve toplam.
   * Cari (ACCOUNT) para getirmedigi icin listede yer almaz; cari
   * tahsilatlari alindigi yontemin satirina eklenir.
   */
  private async paymentBreakdown(from: Date, to: Date, outletId?: string) {
    const birim = outletId ? { outletId } : {};
    const kanal = (filter: { orderId?: { not: null }; storeSaleId?: { not: null } }) =>
      this.prisma.payment.groupBy({
        by: ["method"],
        where: {
          createdAt: { gte: from, lt: to },
          method: { not: "ACCOUNT" },
          ...filter,
          ...birim,
        },
        _sum: { amount: true },
        _count: { _all: true },
      });
    const [cafe, store, cari] = await Promise.all([
      kanal({ orderId: { not: null } }),
      kanal({ storeSaleId: { not: null } }),
      this.accountAdjust(from, to, outletId),
    ]);

    type Row = { method: string; amount: number; count: number };
    const topla = (
      rows: typeof cafe,
      collections: Map<string, { amount: number; count: number }>,
    ): Row[] => {
      const map = new Map<string, Row>();
      for (const row of rows) {
        map.set(row.method, {
          method: row.method,
          amount: row._sum.amount ?? 0,
          count: row._count._all,
        });
      }
      for (const [method, value] of collections) {
        const current = map.get(method) ?? { method, amount: 0, count: 0 };
        current.amount += value.amount;
        current.count += value.count;
        map.set(method, current);
      }
      return [...map.values()]
        .filter((row) => row.amount !== 0 || row.count > 0)
        .sort((a, b) => b.amount - a.amount);
    };

    const cafeRows = topla(cafe, cari.collectionsByMethod.CAFE);
    const storeRows = topla(store, cari.collectionsByMethod.STORE);
    const all = new Map<string, Row>();
    for (const row of [...cafeRows, ...storeRows]) {
      const current = all.get(row.method) ?? { method: row.method, amount: 0, count: 0 };
      current.amount += row.amount;
      current.count += row.count;
      all.set(row.method, current);
    }

    return {
      all: [...all.values()].sort((a, b) => b.amount - a.amount),
      cafe: cafeRows,
      store: storeRows,
    };
  }

  /** Bir gun/aralik icin kafe + magaza toplami */
  private async dayTotals(from: Date, to: Date, outletId?: string) {
    const birim = outletId ? { outletId } : {};
    const [cafe, store, cari] = await Promise.all([
      this.prisma.order.aggregate({
        where: { status: "PAID", closedAt: { gte: from, lt: to }, ...birim },
        _sum: {
          total: true,
          guestCount: true,
          treatTotal: true,
          orderDiscountTotal: true,
          lineDiscountTotal: true,
        },
        _count: { _all: true },
      }),
      this.prisma.storeSale.aggregate({
        where: { status: "PAID", closedAt: { gte: from, lt: to }, ...birim },
        _sum: {
          total: true,
          orderDiscountTotal: true,
          lineDiscountTotal: true,
        },
        _count: { _all: true },
      }),
      this.accountAdjust(from, to, outletId),
    ]);

    const cafeSales = cafe._sum.total ?? 0;
    const storeSales = store._sum.total ?? 0;
    // Ciro = kapanan satis - cariye yazilan + bugun tahsil edilen cari
    const cafeTotal = cafeSales - cari.cafeOnAccount + cari.cafeCollected;
    const storeTotal = storeSales - cari.storeOnAccount + cari.storeCollected;
    const revenue = cafeTotal + storeTotal;
    const orders = cafe._count._all + store._count._all;

    return {
      revenue,
      cafeRevenue: cafeTotal,
      storeRevenue: storeTotal,
      /** Cariye yazilan (henuz tahsil edilmemis) satis — ciroya dahil degil */
      onAccount: cari.cafeOnAccount + cari.storeOnAccount,
      cafeOnAccount: cari.cafeOnAccount,
      storeOnAccount: cari.storeOnAccount,
      /** Bu aralikta tahsil edilen cari borc — ciroya dahil */
      collected: cari.cafeCollected + cari.storeCollected,
      orders,
      guests: cafe._sum.guestCount ?? 0,
      /** Ortalama adisyon/fis tutari — "sepet buyuklugu" (cari dahil satis) */
      avgTicket: orders > 0 ? Math.round((cafeSales + storeSales) / orders) : 0,
      discounts:
        (cafe._sum.orderDiscountTotal ?? 0) +
        (cafe._sum.lineDiscountTotal ?? 0) +
        (store._sum.orderDiscountTotal ?? 0) +
        (store._sum.lineDiscountTotal ?? 0),
      treats: cafe._sum.treatTotal ?? 0,
    };
  }

  /** Kritik seviyedeki malzeme sayisi — birim verilmezse butun birimler */
  private async criticalStockCount(outletId?: string): Promise<number> {
    return this.prisma.ingredientStock.count({
      where: {
        ...(outletId ? { outletId } : {}),
        ingredient: { active: true },
        currentQty: { lte: this.prisma.ingredientStock.fields.criticalQty },
      },
    });
  }

  /** Bugun calisan personel ve mesai maliyeti */
  private async laborToday(from: Date, to: Date, outletId?: string) {
    const rows = await this.prisma.$queryRaw<
      Array<{ people: bigint; minutes: number; cost: bigint }>
    >`
      SELECT COUNT(DISTINCT a."userId") AS people,
             COALESCE(SUM(
               GREATEST(0, EXTRACT(EPOCH FROM (COALESCE(a."clockOutAt", now()) - a."clockInAt")) / 60
                        - a."breakMinutes")
             ), 0)::float AS minutes,
             COALESCE(SUM(
               GREATEST(0, EXTRACT(EPOCH FROM (COALESCE(a."clockOutAt", now()) - a."clockInAt")) / 60
                        - a."breakMinutes") * COALESCE(u."hourlyRate", 0) / 60
             ), 0)::bigint AS cost
      FROM "Attendance" a
      JOIN "User" u ON u.id = a."userId"
      WHERE a."tenantId" = ${requireTenantId()}
        AND (${outletId ?? null}::text IS NULL OR a."outletId" = ${outletId ?? null})
        AND a."clockInAt" >= ${from} AND a."clockInAt" < ${to}`;

    const row = rows[0];
    return {
      people: Number(row?.people ?? 0),
      minutes: Math.round(Number(row?.minutes ?? 0)),
      cost: Number(row?.cost ?? 0),
    };
  }

  /** Gun gun ciro — grafik icin */
  async revenueSeries(range: DateRange, outletId?: string) {
    const tenantId = requireTenantId();
    const birim = outletId ?? null;
    return this.prisma.$queryRaw<
      Array<{ day: Date; cafe: bigint; store: bigint }>
    >`
      WITH days AS (
        SELECT generate_series(${range.from}::date, ${range.to}::date, '1 day')::date AS day
      )
      SELECT
        days.day,
        COALESCE((SELECT SUM(o.total) FROM "Order" o
                  WHERE o."tenantId" = ${tenantId}
                    AND o.status = 'PAID'
                    AND (${birim}::text IS NULL OR o."outletId" = ${birim})
                    AND (o."closedAt" AT TIME ZONE 'UTC' AT TIME ZONE ${this.timezone})::date = days.day), 0)
        - COALESCE((SELECT SUM(p.amount) FROM "Payment" p
                  WHERE p."tenantId" = ${tenantId}
                    AND p.method = 'ACCOUNT' AND p."orderId" IS NOT NULL
                    AND (${birim}::text IS NULL OR p."outletId" = ${birim})
                    AND (p."createdAt" AT TIME ZONE 'UTC' AT TIME ZONE ${this.timezone})::date = days.day), 0)
        - COALESCE((SELECT SUM(e.amount) FROM "AccountEntry" e
                  JOIN "Outlet" ot ON ot.id = e."outletId"
                  WHERE e."tenantId" = ${tenantId}
                    AND e.type = 'COLLECTION' AND ot.kind <> 'STORE'
                    AND (${birim}::text IS NULL OR e."outletId" = ${birim})
                    AND (e."createdAt" AT TIME ZONE 'UTC' AT TIME ZONE ${this.timezone})::date = days.day), 0) AS cafe,
        COALESCE((SELECT SUM(s.total) FROM "StoreSale" s
                  WHERE s."tenantId" = ${tenantId}
                    AND s.status = 'PAID'
                    AND (${birim}::text IS NULL OR s."outletId" = ${birim})
                    AND (s."closedAt" AT TIME ZONE 'UTC' AT TIME ZONE ${this.timezone})::date = days.day), 0)
        - COALESCE((SELECT SUM(p.amount) FROM "Payment" p
                  WHERE p."tenantId" = ${tenantId}
                    AND p.method = 'ACCOUNT' AND p."storeSaleId" IS NOT NULL
                    AND (${birim}::text IS NULL OR p."outletId" = ${birim})
                    AND (p."createdAt" AT TIME ZONE 'UTC' AT TIME ZONE ${this.timezone})::date = days.day), 0)
        - COALESCE((SELECT SUM(e.amount) FROM "AccountEntry" e
                  JOIN "Outlet" ot ON ot.id = e."outletId"
                  WHERE e."tenantId" = ${tenantId}
                    AND e.type = 'COLLECTION' AND ot.kind = 'STORE'
                    AND (${birim}::text IS NULL OR e."outletId" = ${birim})
                    AND (e."createdAt" AT TIME ZONE 'UTC' AT TIME ZONE ${this.timezone})::date = days.day), 0) AS store
      FROM days
      ORDER BY days.day`;
  }

  /** En cok satan urunler */
  async topProducts(range: DateRange, limit = 20, outletId?: string) {
    return this.prisma.$queryRaw<
      Array<{ name: string; quantity: number; revenue: bigint; orders: bigint }>
    >`
      SELECT l.name,
             SUM(l.quantity)::float AS quantity,
             SUM(l.gross) AS revenue,
             COUNT(DISTINCT l."orderId") AS orders
      FROM "OrderLine" l
      JOIN "Order" o ON o.id = l."orderId"
      WHERE o."tenantId" = ${requireTenantId()}
        AND (${outletId ?? null}::text IS NULL OR o."outletId" = ${outletId ?? null})
        AND o.status = 'PAID'
        AND o."closedAt" BETWEEN ${range.from} AND ${range.to}
        AND l."isVoid" = false
      GROUP BY l.name
      ORDER BY revenue DESC
      LIMIT ${limit}`;
  }

  /**
   * Urun bazli kafe satislari: secilen aralikta HER urun, limitsiz.
   *
   * Ikram satirlari ciroya girmez ama mutfaktan cikan adettir; ayri sutunda
   * gosterilir ki "kac tane yapildi" sorusu da cevaplansin.
   */
  async cafeProductSales(range: DateRange, outletId?: string) {
    const rows = await this.prisma.$queryRaw<
      Array<{
        name: string;
        category: string | null;
        quantity: number;
        treated: number;
        revenue: bigint;
        orders: bigint;
      }>
    >`
      SELECT l.name,
             MAX(c.name) AS category,
             SUM(CASE WHEN l."isTreat" THEN 0 ELSE l.quantity END)::float AS quantity,
             SUM(CASE WHEN l."isTreat" THEN l.quantity ELSE 0 END)::float AS treated,
             SUM(l.gross) AS revenue,
             COUNT(DISTINCT l."orderId") AS orders
      FROM "OrderLine" l
      JOIN "Order" o ON o.id = l."orderId"
      LEFT JOIN "Product" p ON p.id = l."productId"
      LEFT JOIN "Category" c ON c.id = p."categoryId"
      WHERE o."tenantId" = ${requireTenantId()}
        AND (${outletId ?? null}::text IS NULL OR o."outletId" = ${outletId ?? null})
        AND o.status = 'PAID'
        AND o."closedAt" BETWEEN ${range.from} AND ${range.to}
        AND l."isVoid" = false
      GROUP BY l.name
      ORDER BY revenue DESC, l.name`;
    return rows.map((row) => ({
      name: row.name,
      category: row.category,
      quantity: row.quantity,
      treated: row.treated,
      revenue: Number(row.revenue),
      orders: Number(row.orders),
    }));
  }

  /**
   * Urun bazli magaza satislari: beden/renk kirilimiyla, iadeler dusulmus.
   *
   * Iade, iadenin YAPILDIGI gune yazilir (kasadan o gun cikti). Boylece
   * rapordaki net tutar ayni araligin kasa hareketleriyle tutar.
   */
  async storeProductSales(range: DateRange, outletId?: string) {
    const tenantId = requireTenantId();
    const birim = outletId ?? null;
    const [sales, returns] = await Promise.all([
      this.prisma.$queryRaw<
        Array<{
          variantId: string | null;
          name: string;
          size: string | null;
          color: string | null;
          barcode: string | null;
          category: string | null;
          quantity: number;
          revenue: bigint;
          sales: bigint;
        }>
      >`
        SELECT l."variantId",
               l.name, l.size, l.color,
               MAX(l.barcode) AS barcode,
               MAX(c.name) AS category,
               SUM(l.quantity)::float AS quantity,
               SUM(l.gross) AS revenue,
               COUNT(DISTINCT l."saleId") AS sales
        FROM "StoreSaleLine" l
        JOIN "StoreSale" s ON s.id = l."saleId"
        LEFT JOIN "StoreVariant" v ON v.id = l."variantId"
        LEFT JOIN "StoreProduct" p ON p.id = v."productId"
        LEFT JOIN "Category" c ON c.id = p."categoryId"
        WHERE s."tenantId" = ${tenantId}
          AND (${birim}::text IS NULL OR s."outletId" = ${birim})
          AND s.status = 'PAID'
          AND s."closedAt" BETWEEN ${range.from} AND ${range.to}
        GROUP BY l."variantId", l.name, l.size, l.color`,
      this.prisma.$queryRaw<
        Array<{
          variantId: string;
          name: string;
          size: string | null;
          color: string | null;
          barcode: string | null;
          category: string | null;
          quantity: number;
          amount: bigint;
        }>
      >`
        SELECT rl."variantId",
               p.name, v.size, v.color, v.barcode,
               c.name AS category,
               SUM(rl.quantity)::float AS quantity,
               SUM(rl.total) AS amount
        FROM "StoreReturnLine" rl
        JOIN "StoreReturn" r ON r.id = rl."returnId"
        JOIN "StoreVariant" v ON v.id = rl."variantId"
        JOIN "StoreProduct" p ON p.id = v."productId"
        LEFT JOIN "Category" c ON c.id = p."categoryId"
        WHERE r."tenantId" = ${tenantId}
          AND (${birim}::text IS NULL OR r."outletId" = ${birim})
          AND r."createdAt" BETWEEN ${range.from} AND ${range.to}
        GROUP BY rl."variantId", p.name, v.size, v.color, v.barcode, c.name`,
    ]);

    type Row = {
      name: string;
      size: string | null;
      color: string | null;
      barcode: string | null;
      category: string | null;
      quantity: number;
      revenue: number;
      sales: number;
      returnedQuantity: number;
      returnedAmount: number;
    };
    const rows = new Map<string, Row>();
    // Ayni varyant satista farkli adla gecmis olabilir (urun adi sonradan
    // duzeltildi); anahtar varyanttir, ad ilk gorulenden alinir.
    const anahtar = (
      variantId: string | null,
      name: string,
      size: string | null,
      color: string | null,
    ) => variantId ?? `${name}|${size ?? ""}|${color ?? ""}`;

    for (const row of sales) {
      const key = anahtar(row.variantId, row.name, row.size, row.color);
      const mevcut = rows.get(key);
      if (mevcut) {
        mevcut.quantity += row.quantity;
        mevcut.revenue += Number(row.revenue);
        mevcut.sales += Number(row.sales);
      } else {
        rows.set(key, {
          name: row.name,
          size: row.size,
          color: row.color,
          barcode: row.barcode,
          category: row.category,
          quantity: row.quantity,
          revenue: Number(row.revenue),
          sales: Number(row.sales),
          returnedQuantity: 0,
          returnedAmount: 0,
        });
      }
    }
    for (const row of returns) {
      const mevcut = rows.get(row.variantId);
      if (mevcut) {
        mevcut.returnedQuantity += row.quantity;
        mevcut.returnedAmount += Number(row.amount);
      } else {
        // Araliktan once satilmis, aralikta iade edilmis
        rows.set(row.variantId, {
          name: row.name,
          size: row.size,
          color: row.color,
          barcode: row.barcode,
          category: row.category,
          quantity: 0,
          revenue: 0,
          sales: 0,
          returnedQuantity: row.quantity,
          returnedAmount: Number(row.amount),
        });
      }
    }

    return [...rows.values()]
      .map((row) => ({
        ...row,
        netQuantity: row.quantity - row.returnedQuantity,
        netRevenue: row.revenue - row.returnedAmount,
      }))
      .sort(
        (a, b) =>
          b.netRevenue - a.netRevenue || a.name.localeCompare(b.name, "tr"),
      );
  }

  /**
   * Masalarda SU AN ne var: acik her adisyon, kalemleriyle birlikte.
   *
   * Isletme sahibi uzaktan "hangi masada ne yeniyor, ne kadar tuttu, ne
   * kadari odendi, mutfakta ne bekliyor" sorusunu buradan cevaplar. Iptal
   * edilen kalemler gosterilmez; ikram ayrica isaretlenir.
   */
  async openTables(outletId?: string) {
    const orders = await this.prisma.order.findMany({
      where: { status: "OPEN", ...(outletId ? { outletId } : {}) },
      orderBy: { openedAt: "asc" },
      select: {
        id: true,
        code: true,
        total: true,
        guestCount: true,
        takeaway: true,
        openedAt: true,
        billRequestedAt: true,
        table: { select: { name: true, area: { select: { name: true } } } },
        outlet: { select: { name: true } },
        openedBy: { select: { name: true } },
        lines: {
          where: { isVoid: false },
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            name: true,
            quantity: true,
            gross: true,
            isTreat: true,
            status: true,
            note: true,
            createdAt: true,
          },
        },
        payments: {
          where: { document: settledDocumentFilter },
          select: { amount: true },
        },
      },
    });
    return orders.map((order) => {
      const paid = order.payments.reduce((sum, p) => sum + p.amount, 0);
      return {
        id: order.id,
        code: order.code,
        tableName: order.table?.name ?? null,
        areaName: order.table?.area?.name ?? null,
        outletName: order.outlet.name,
        takeaway: order.takeaway,
        guestCount: order.guestCount,
        openedBy: order.openedBy.name,
        openedAt: order.openedAt,
        billRequestedAt: order.billRequestedAt,
        total: order.total,
        paid,
        due: Math.max(0, order.total - paid),
        lines: order.lines.map((line) => ({
          id: line.id,
          name: line.name,
          quantity: Number(line.quantity),
          gross: line.gross,
          isTreat: line.isTreat,
          status: line.status,
          note: line.note,
          createdAt: line.createdAt,
        })),
      };
    });
  }

  /**
   * Gunun siparisleri: kapanan/iptal edilen kafe adisyonlari ve magaza
   * satislari, kalemleriyle birlikte. Sahibin "bugun kim neyi, kime, kac
   * liraya satti, nasil odendi" sorusunun tek tek cevabi.
   *
   * Iptal edilen kalemler de doner (isVoid): kacak kontrolu icin silinen
   * urunun gorunmesi gerekir.
   */
  async orderList(range: DateRange, outletId?: string) {
    const birim = outletId ? { outletId } : {};
    const odeme = {
      where: { document: settledDocumentFilter },
      select: { method: true, amount: true },
    } as const;
    const [cafe, store] = await Promise.all([
      this.prisma.order.findMany({
        where: {
          ...birim,
          OR: [
            { status: "PAID", closedAt: { gte: range.from, lte: range.to } },
            {
              status: "CANCELLED",
              cancelledAt: { gte: range.from, lte: range.to },
            },
          ],
        },
        orderBy: { openedAt: "desc" },
        take: 500,
        select: {
          id: true,
          code: true,
          status: true,
          takeaway: true,
          guestCount: true,
          openedAt: true,
          closedAt: true,
          cancelledAt: true,
          cancelReason: true,
          total: true,
          lineDiscountTotal: true,
          orderDiscountTotal: true,
          treatTotal: true,
          discountReason: true,
          table: { select: { name: true, area: { select: { name: true } } } },
          outlet: { select: { name: true } },
          openedBy: { select: { name: true } },
          closedBy: { select: { name: true } },
          account: { select: { name: true } },
          lines: {
            orderBy: { createdAt: "asc" },
            select: {
              id: true,
              name: true,
              quantity: true,
              unitPrice: true,
              gross: true,
              lineDiscount: true,
              isTreat: true,
              treatReason: true,
              isVoid: true,
              voidReason: true,
              note: true,
              createdBy: { select: { name: true } },
            },
          },
          payments: odeme,
        },
      }),
      this.prisma.storeSale.findMany({
        where: {
          ...birim,
          status: "PAID",
          closedAt: { gte: range.from, lte: range.to },
        },
        orderBy: { closedAt: "desc" },
        take: 500,
        select: {
          id: true,
          code: true,
          createdAt: true,
          closedAt: true,
          total: true,
          lineDiscountTotal: true,
          orderDiscountTotal: true,
          outlet: { select: { name: true } },
          createdBy: { select: { name: true } },
          account: { select: { name: true } },
          lines: {
            select: {
              id: true,
              name: true,
              size: true,
              color: true,
              quantity: true,
              unitPrice: true,
              gross: true,
              lineDiscount: true,
            },
          },
          payments: odeme,
        },
      }),
    ]);

    const rows = [
      ...cafe.map((o) => ({
        id: o.id,
        channel: "CAFE" as const,
        code: o.code,
        status: o.status,
        place: o.takeaway
          ? "Paket"
          : o.table
            ? `${o.table.area?.name ? `${o.table.area.name} · ` : ""}${o.table.name}`
            : "Masasız",
        outletName: o.outlet.name,
        staff: o.openedBy.name,
        closedBy: o.closedBy?.name ?? null,
        customer: o.account?.name ?? null,
        guestCount: o.guestCount,
        startedAt: o.openedAt,
        at: o.closedAt ?? o.cancelledAt ?? o.openedAt,
        cancelReason: o.cancelReason,
        total: o.total,
        discount: o.lineDiscountTotal + o.orderDiscountTotal,
        discountReason: o.discountReason,
        treat: o.treatTotal,
        payments: o.payments,
        lines: o.lines.map((l) => ({
          id: l.id,
          name: l.name,
          quantity: Number(l.quantity),
          unitPrice: l.unitPrice,
          gross: l.gross,
          discount: l.lineDiscount,
          isTreat: l.isTreat,
          treatReason: l.treatReason,
          isVoid: l.isVoid,
          voidReason: l.voidReason,
          note: l.note,
          addedBy: l.createdBy.name,
        })),
      })),
      ...store.map((s) => ({
        id: s.id,
        channel: "STORE" as const,
        code: s.code,
        status: "PAID" as const,
        place: "Mağaza",
        outletName: s.outlet.name,
        staff: s.createdBy.name,
        closedBy: null,
        customer: s.account?.name ?? null,
        guestCount: null,
        startedAt: s.createdAt,
        at: s.closedAt ?? s.createdAt,
        cancelReason: null,
        total: s.total,
        discount: s.lineDiscountTotal + s.orderDiscountTotal,
        discountReason: null,
        treat: 0,
        payments: s.payments,
        lines: s.lines.map((l) => ({
          id: l.id,
          name: [l.name, l.size, l.color].filter(Boolean).join(" · "),
          quantity: l.quantity,
          unitPrice: l.unitPrice,
          gross: l.gross,
          discount: l.lineDiscount,
          isTreat: false,
          treatReason: null,
          isVoid: false,
          voidReason: null,
          note: null,
          addedBy: null,
        })),
      })),
    ];
    return rows.sort((a, b) => b.at.getTime() - a.at.getTime());
  }

  /**
   * Kafede secilen aralikta HIC satilmayan aktif urunler.
   * "Menude duruyor ama kimse almiyor" listesi; son satis tarihiyle.
   */
  async cafeUnsold(range: DateRange, outletId?: string) {
    const birim = outletId ?? null;
    const rows = await this.prisma.$queryRaw<
      Array<{
        id: string;
        name: string;
        price: number;
        category: string | null;
        lastSoldAt: Date | null;
      }>
    >`
      SELECT p.id, p.name, p.price, c.name AS category,
             (SELECT MAX(o."closedAt")
                FROM "OrderLine" l JOIN "Order" o ON o.id = l."orderId"
               WHERE l."productId" = p.id AND o.status = 'PAID'
                 AND l."isVoid" = false
                 AND (${birim}::text IS NULL OR o."outletId" = ${birim})) AS "lastSoldAt"
      FROM "Product" p
      JOIN "Category" c ON c.id = p."categoryId"
      WHERE p."tenantId" = ${requireTenantId()}
        AND p.active = true
        AND c.active = true
        AND NOT EXISTS (
          SELECT 1 FROM "OrderLine" l JOIN "Order" o ON o.id = l."orderId"
           WHERE l."productId" = p.id AND o.status = 'PAID'
             AND l."isVoid" = false
             AND (${birim}::text IS NULL OR o."outletId" = ${birim})
             AND o."closedAt" BETWEEN ${range.from} AND ${range.to})
      ORDER BY c."sortOrder", c.name, p."sortOrder", p.name`;
    return rows;
  }

  /**
   * Magazada secilen aralikta HIC satilmayan aktif urunler.
   * Stokta bekleyen mal en ustte: rafta yatan para onlar.
   */
  async storeUnsold(range: DateRange, outletId?: string) {
    const birim = outletId ?? null;
    const rows = await this.prisma.$queryRaw<
      Array<{
        id: string;
        name: string;
        price: number;
        category: string | null;
        stock: number;
        lastSoldAt: Date | null;
      }>
    >`
      SELECT p.id, p.name, p.price, c.name AS category,
             COALESCE((SELECT SUM(vs.stock)
                         FROM "VariantStock" vs
                         JOIN "StoreVariant" v ON v.id = vs."variantId"
                        WHERE v."productId" = p.id AND v.active = true
                          AND (${birim}::text IS NULL OR vs."outletId" = ${birim})), 0)::int AS stock,
             (SELECT MAX(s."closedAt")
                FROM "StoreSaleLine" l
                JOIN "StoreSale" s ON s.id = l."saleId"
                JOIN "StoreVariant" v ON v.id = l."variantId"
               WHERE v."productId" = p.id AND s.status = 'PAID'
                 AND (${birim}::text IS NULL OR s."outletId" = ${birim})) AS "lastSoldAt"
      FROM "StoreProduct" p
      LEFT JOIN "Category" c ON c.id = p."categoryId"
      WHERE p."tenantId" = ${requireTenantId()}
        AND p.active = true
        AND NOT EXISTS (
          SELECT 1 FROM "StoreSaleLine" l
            JOIN "StoreSale" s ON s.id = l."saleId"
            JOIN "StoreVariant" v ON v.id = l."variantId"
           WHERE v."productId" = p.id AND s.status = 'PAID'
             AND (${birim}::text IS NULL OR s."outletId" = ${birim})
             AND s."closedAt" BETWEEN ${range.from} AND ${range.to})
      ORDER BY stock DESC, p.name`;
    return rows;
  }

  /**
   * Saat bazli yogunluk — personel planlamasi icin.
   *
   * Tarihler veritabaninda UTC saklanir. Duz `EXTRACT(HOUR ...)` UTC saati
   * verir ve Turkiye'de sabah 09:00'daki satis raporda 06:00 gorunur; bu da
   * "en yogun saat" bilgisini üç saat kaydirir. Bu yuzden once UTC olarak
   * etiketleyip isletmenin saatine ceviriyoruz.
   */
  async hourlyDistribution(range: DateRange, outletId?: string) {
    return this.prisma.$queryRaw<
      Array<{ hour: number; orders: bigint; revenue: bigint }>
    >`
      SELECT EXTRACT(
               HOUR FROM (o."closedAt" AT TIME ZONE 'UTC' AT TIME ZONE ${this.timezone})
             )::int AS hour,
             COUNT(*) AS orders,
             SUM(o.total) AS revenue
      FROM "Order" o
      WHERE o."tenantId" = ${requireTenantId()}
        AND (${outletId ?? null}::text IS NULL OR o."outletId" = ${outletId ?? null})
        AND o.status = 'PAID' AND o."closedAt" BETWEEN ${range.from} AND ${range.to}
      GROUP BY hour
      ORDER BY hour`;
  }

  /** Kar/zarar: ciro - gider - malzeme maliyeti */
  async finance(range: DateRange) {
    const [cafe, store, expensesByCategory, consumption, cari] = await Promise.all([
      this.prisma.order.aggregate({
        where: { status: "PAID", closedAt: { gte: range.from, lte: range.to } },
        _sum: { total: true, netTotal: true, vatTotal: true },
      }),
      this.prisma.storeSale.aggregate({
        where: { status: "PAID", closedAt: { gte: range.from, lte: range.to } },
        _sum: { total: true, netTotal: true, vatTotal: true },
      }),
      this.prisma.expense.groupBy({
        by: ["category"],
        where: { paidAt: { gte: range.from, lte: range.to } },
        _sum: { amount: true },
      }),
      this.prisma.$queryRaw<Array<{ cost: bigint }>>`
        SELECT COALESCE(SUM(ABS(m.quantity) * m."unitCost"), 0)::bigint AS cost
        FROM "StockMove" m
        WHERE m."tenantId" = ${requireTenantId()}
          AND m.type IN ('CONSUMPTION', 'WASTE')
          AND m."createdAt" BETWEEN ${range.from} AND ${range.to}`,
      // Aralik bitisi dahil (lte); accountAdjust "lt" kullandigi icin 1 ms ekle
      this.accountAdjust(range.from, new Date(range.to.getTime() + 1)),
    ]);

    // Cariye yazilan satis tahsil edilene kadar ciro sayilmaz
    const cafeRevenue =
      (cafe._sum.total ?? 0) - cari.cafeOnAccount + cari.cafeCollected;
    const storeRevenue =
      (store._sum.total ?? 0) - cari.storeOnAccount + cari.storeCollected;
    const revenue = cafeRevenue + storeRevenue;
    const expenseTotal = expensesByCategory.reduce(
      (sum, row) => sum + (row._sum.amount ?? 0),
      0,
    );
    const materialCost = Number(consumption[0]?.cost ?? 0);

    return {
      range,
      revenue: {
        total: revenue,
        cafe: cafeRevenue,
        store: storeRevenue,
        onAccount: cari.cafeOnAccount + cari.storeOnAccount,
        collected: cari.cafeCollected + cari.storeCollected,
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

  /** Depodaki malin parasal degeri — birim verilmezse butun birimler */
  async stockValue(outletId?: string) {
    const tenantId = requireTenantId();
    const [kitchen, store] = await Promise.all([
      // Stok artik birim basina tutulur; deger butun birimlerin toplamidir.
      this.prisma.$queryRaw<Array<{ value: bigint }>>`
        SELECT COALESCE(SUM(s."currentQty" * i."unitCost"), 0)::bigint AS value
        FROM "IngredientStock" s
        JOIN "Ingredient" i ON i.id = s."ingredientId"
        WHERE s."tenantId" = ${tenantId}
          AND (${outletId ?? null}::text IS NULL OR s."outletId" = ${outletId ?? null})
          AND i.active = true`,
      this.prisma.$queryRaw<Array<{ value: bigint; units: bigint }>>`
        SELECT COALESCE(SUM(vs.stock * COALESCE(v.price, p.price)), 0)::bigint AS value,
               COALESCE(SUM(vs.stock), 0)::bigint AS units
        FROM "VariantStock" vs
        JOIN "StoreVariant" v ON v.id = vs."variantId"
        JOIN "StoreProduct" p ON p.id = v."productId"
        WHERE vs."tenantId" = ${tenantId}
          AND (${outletId ?? null}::text IS NULL OR vs."outletId" = ${outletId ?? null})
          AND v.active = true`,
    ]);

    return {
      kitchenValue: Number(kitchen[0]?.value ?? 0) as Kurus,
      storeValue: Number(store[0]?.value ?? 0) as Kurus,
      storeUnits: Number(store[0]?.units ?? 0),
      total: (Number(kitchen[0]?.value ?? 0) +
        Number(store[0]?.value ?? 0)) as Kurus,
    };
  }

  /** Denetim kayitlari — kim neyi degistirdi */
  auditLog(input: { limit?: number; action?: string }) {
    return this.prisma.auditLog.findMany({
      where: input.action ? { action: { startsWith: input.action } } : {},
      orderBy: { createdAt: "desc" },
      take: input.limit ?? 100,
      include: {
        user: { select: { name: true, role: true } },
        device: { select: { name: true } },
      },
    });
  }

  /** Yazarkasa gecmisi — mali belge listesi */
  fiscalDocuments(range: DateRange, outletId?: string) {
    return this.prisma.fiscalDocument.findMany({
      where: {
        createdAt: { gte: range.from, lte: range.to },
        ...(outletId ? { outletId } : {}),
      },
      orderBy: { createdAt: "desc" },
      include: {
        order: { select: { code: true } },
        storeSale: { select: { code: true } },
        createdBy: { select: { name: true } },
        // Kartla mi nakitle mi alindi: bolunmus odemede birden fazla satir olur
        payments: { select: { method: true, amount: true } },
        refunds: { select: { method: true, amount: true } },
      },
    });
  }

  /** Sayilari JSON'a cevirirken bigint sorunu olmasin diye */
  static toNumber(value: bigint | number | Prisma.Decimal | null): number {
    if (value === null) return 0;
    if (typeof value === "number") return value;
    if (typeof value === "bigint") return Number(value);
    return Number(value.toString());
  }
}
