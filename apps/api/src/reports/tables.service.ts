import { Inject, Injectable } from '@nestjs/common';
import { addDays, startOfDay } from '../common/dates';
import { utcSinir } from './sql-time';
import type { Env } from '../config/env';
import { ENV } from '../config/env.module';
import { PrismaService } from '../prisma/prisma.service';
import { requireTenantId } from '../prisma/tenant-context';

export interface TableRow {
  tableId: string;
  tableName: string;
  areaName: string;
  /** Kac kez acilip kapandi */
  visits: number;
  /** Toplam ciro (kurus) */
  revenue: number;
  /** Ortalama hesap (kurus) */
  avgTicket: number;
  /** Ortalama oturma suresi (dakika) */
  avgMinutes: number;
  /** En uzun oturma (dakika) */
  maxMinutes: number;
  /** Toplam agirlanan kisi */
  guests: number;
  /** Kisi basi ortalama harcama (kurus) */
  perGuest: number;
  /** Masanin bir saatte urettigi ciro (kurus) — masa verimliligi */
  revenuePerHour: number;
}

interface RawTableRow {
  tableId: string;
  tableName: string;
  areaName: string;
  visits: bigint;
  revenue: bigint;
  guests: bigint;
  totalMinutes: number;
  maxMinutes: number;
}

interface RawStaffRow {
  userId: string;
  userName: string;
  orders: bigint;
  revenue: bigint;
  guests: bigint;
  discounts: bigint;
  treats: bigint;
  voids: bigint;
  avgMinutes: number;
}

/**
 * Masa ve personel davranis raporlari.
 *
 * "Ciro ne kadar" sorusunu her POS cevaplar. Isletmeyi yoneten kisinin
 * gercekten ihtiyaci olan sorular bunlar:
 *   - Hangi masa ne kadar oturuyor, saat basina ne kazandiriyor
 *   - Hangi garson kac adisyon aciyor, ne kadar iskonto yapiyor
 *   - Gun icinde hangi saatte doluyoruz
 *
 * Butun sureler adisyonun ACILDIGI ve KAPANDIGI andan hesaplanir; ayri bir
 * "oturma suresi" alani tutulmaz, boylece gecmis veriler de raporlanabilir.
 */
@Injectable()
export class TablesReportService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  /** Masa bazli kullanim raporu */
  async tables(from: Date, to: Date, outletId?: string): Promise<TableRow[]> {
    const rows = await this.prisma.$queryRaw<RawTableRow[]>`
      SELECT t.id AS "tableId",
             t.name AS "tableName",
             a.name AS "areaName",
             COUNT(o.id) AS visits,
             COALESCE(SUM(o.total), 0) AS revenue,
             COALESCE(SUM(o."guestCount"), 0) AS guests,
             COALESCE(SUM(EXTRACT(EPOCH FROM (o."closedAt" - o."openedAt")) / 60), 0) AS "totalMinutes",
             COALESCE(MAX(EXTRACT(EPOCH FROM (o."closedAt" - o."openedAt")) / 60), 0) AS "maxMinutes"
      FROM "CafeTable" t
      JOIN "Area" a ON a.id = t."areaId"
      LEFT JOIN "Order" o
        ON o."tableId" = t.id
       AND o.status = 'PAID'
       AND o."closedAt" >= ${utcSinir(from)}::timestamptz AT TIME ZONE 'UTC' AND o."closedAt" < ${utcSinir(to)}::timestamptz AT TIME ZONE 'UTC'
      WHERE t."tenantId" = ${requireTenantId()}
        AND (${outletId ?? null}::text IS NULL OR t."outletId" = ${outletId ?? null})
      GROUP BY t.id, t.name, a.name
      ORDER BY revenue DESC, t.name ASC`;

    return rows.map((row) => {
      const visits = Number(row.visits);
      const revenue = Number(row.revenue);
      const guests = Number(row.guests);
      const totalMinutes = Number(row.totalMinutes);
      const avgMinutes = visits > 0 ? Math.round(totalMinutes / visits) : 0;

      return {
        tableId: row.tableId,
        tableName: row.tableName,
        areaName: row.areaName,
        visits,
        revenue,
        avgTicket: visits > 0 ? Math.round(revenue / visits) : 0,
        avgMinutes,
        maxMinutes: Math.round(Number(row.maxMinutes)),
        guests,
        perGuest: guests > 0 ? Math.round(revenue / guests) : 0,
        // Masa bos beklerken para kazandirmaz; bu yuzden olcu "acik gecen
        // saat basina ciro". Iki masa ayni ciroyu yapsa bile daha kisa
        // surede yapan daha verimlidir.
        revenuePerHour: totalMinutes > 0 ? Math.round(revenue / (totalMinutes / 60)) : 0,
      };
    });
  }

  /** Personel (garson/kasiyer) performansi */
  async staff(from: Date, to: Date, outletId?: string) {
    const rows = await this.prisma.$queryRaw<RawStaffRow[]>`
      SELECT u.id AS "userId",
             u.name AS "userName",
             COUNT(o.id) AS orders,
             COALESCE(SUM(o.total), 0) AS revenue,
             COALESCE(SUM(o."guestCount"), 0) AS guests,
             COALESCE(SUM(o."orderDiscountTotal" + o."lineDiscountTotal"), 0) AS discounts,
             COALESCE(SUM(o."treatTotal"), 0) AS treats,
             COALESCE((
               SELECT COUNT(*) FROM "OrderLine" l
               WHERE l."orderId" IN (
                 SELECT o2.id FROM "Order" o2
                 WHERE o2."closedById" = u.id AND o2.status = 'PAID'
                   AND o2."closedAt" >= ${utcSinir(from)}::timestamptz AT TIME ZONE 'UTC' AND o2."closedAt" < ${utcSinir(to)}::timestamptz AT TIME ZONE 'UTC'
               ) AND l."isVoid" = true
             ), 0) AS voids,
             COALESCE(AVG(EXTRACT(EPOCH FROM (o."closedAt" - o."openedAt")) / 60), 0) AS "avgMinutes"
      FROM "User" u
      LEFT JOIN "Order" o
        ON o."closedById" = u.id
       AND o.status = 'PAID'
       AND o."closedAt" >= ${utcSinir(from)}::timestamptz AT TIME ZONE 'UTC' AND o."closedAt" < ${utcSinir(to)}::timestamptz AT TIME ZONE 'UTC'
       AND (${outletId ?? null}::text IS NULL OR o."outletId" = ${outletId ?? null})
      WHERE u."tenantId" = ${requireTenantId()} AND u.active = true
      GROUP BY u.id, u.name
      HAVING COUNT(o.id) > 0
      ORDER BY revenue DESC`;

    return rows.map((row) => {
      const orders = Number(row.orders);
      const revenue = Number(row.revenue);
      return {
        userId: row.userId,
        userName: row.userName,
        orders,
        revenue,
        guests: Number(row.guests),
        avgTicket: orders > 0 ? Math.round(revenue / orders) : 0,
        discounts: Number(row.discounts),
        treats: Number(row.treats),
        voidedLines: Number(row.voids),
        avgMinutes: Math.round(Number(row.avgMinutes)),
        /** Iskonto + ikramin ciroya orani (%) — kacak kontrolu */
        givenAwayPercent:
          revenue > 0
            ? Math.round(((Number(row.discounts) + Number(row.treats)) / revenue) * 100)
            : 0,
      };
    });
  }

  /**
   * Gun icinde saat saat doluluk — personel planlamasi icin.
   * Saat cevrimi isletmenin saatine gore yapilir (UTC kaymasi olmaz).
   */
  async hourlyOccupancy(from: Date, to: Date, outletId?: string) {
    const rows = await this.prisma.$queryRaw<
      Array<{ hour: number; orders: bigint; revenue: bigint; guests: bigint; avgMinutes: number }>
    >`
      SELECT EXTRACT(
               HOUR FROM (o."openedAt" AT TIME ZONE 'UTC' AT TIME ZONE ${this.env.TZ})
             )::int AS hour,
             COUNT(*) AS orders,
             COALESCE(SUM(o.total), 0) AS revenue,
             COALESCE(SUM(o."guestCount"), 0) AS guests,
             COALESCE(AVG(EXTRACT(EPOCH FROM (o."closedAt" - o."openedAt")) / 60), 0) AS "avgMinutes"
      FROM "Order" o
      WHERE o."tenantId" = ${requireTenantId()}
        AND (${outletId ?? null}::text IS NULL OR o."outletId" = ${outletId ?? null})
        AND o.status = 'PAID'
        AND o."closedAt" >= ${utcSinir(from)}::timestamptz AT TIME ZONE 'UTC' AND o."closedAt" < ${utcSinir(to)}::timestamptz AT TIME ZONE 'UTC'
      GROUP BY hour
      ORDER BY hour`;

    return rows.map((row) => ({
      hour: row.hour,
      orders: Number(row.orders),
      revenue: Number(row.revenue),
      guests: Number(row.guests),
      avgMinutes: Math.round(Number(row.avgMinutes)),
    }));
  }

  /**
   * Bir masanin tek tek ziyaretleri — "bu masa bugun kac kez doldu,
   * her seferinde ne kadar oturdu, ne odedi".
   */
  async tableVisits(tableId: string, from: Date, to: Date) {
    const orders = await this.prisma.order.findMany({
      where: { tableId, status: 'PAID', closedAt: { gte: from, lt: to } },
      orderBy: { openedAt: 'asc' },
      select: {
        id: true,
        code: true,
        openedAt: true,
        closedAt: true,
        guestCount: true,
        total: true,
        orderDiscountTotal: true,
        lineDiscountTotal: true,
        treatTotal: true,
        openedBy: { select: { name: true } },
        closedBy: { select: { name: true } },
        _count: { select: { lines: true } },
      },
    });

    return orders.map((order) => {
      const minutes =
        order.closedAt !== null
          ? Math.round((order.closedAt.getTime() - order.openedAt.getTime()) / 60_000)
          : 0;
      return {
        id: order.id,
        code: order.code,
        openedAt: order.openedAt,
        closedAt: order.closedAt,
        minutes,
        guests: order.guestCount,
        lineCount: order._count.lines,
        total: order.total,
        discounts: order.orderDiscountTotal + order.lineDiscountTotal,
        treats: order.treatTotal,
        openedBy: order.openedBy.name,
        closedBy: order.closedBy?.name ?? null,
      };
    });
  }

  /** Gunluk / aylik ozet — ayni fonksiyon, farkli aralik */
  async summary(from: Date, to: Date, outletId?: string) {
    const [tables, staff, hourly] = await Promise.all([
      this.tables(from, to, outletId),
      this.staff(from, to, outletId),
      this.hourlyOccupancy(from, to, outletId),
    ]);

    const kullanilan = tables.filter((row) => row.visits > 0);
    const toplamZiyaret = kullanilan.reduce((sum, row) => sum + row.visits, 0);
    const toplamCiro = kullanilan.reduce((sum, row) => sum + row.revenue, 0);
    const toplamDakika = kullanilan.reduce((sum, row) => sum + row.avgMinutes * row.visits, 0);
    const enYogun = hourly.reduce(
      (best, row) => (row.orders > (best?.orders ?? 0) ? row : best),
      null as { hour: number; orders: number } | null,
    );

    return {
      range: { from, to },
      tables,
      staff,
      hourly,
      totals: {
        tablesUsed: kullanilan.length,
        tablesIdle: tables.length - kullanilan.length,
        visits: toplamZiyaret,
        revenue: toplamCiro,
        avgTicket: toplamZiyaret > 0 ? Math.round(toplamCiro / toplamZiyaret) : 0,
        avgMinutes: toplamZiyaret > 0 ? Math.round(toplamDakika / toplamZiyaret) : 0,
        /** Masa basina gunluk devir sayisi */
        turnsPerTable:
          kullanilan.length > 0
            ? Math.round((toplamZiyaret / kullanilan.length) * 10) / 10
            : 0,
        busiestHour: enYogun?.hour ?? null,
      },
    };
  }
}

/** Rapor uclarinda kullanilan varsayilan aralik: bugun */
export function todayRange(now = new Date()): { from: Date; to: Date } {
  const from = startOfDay(now);
  return { from, to: addDays(from, 1) };
}
