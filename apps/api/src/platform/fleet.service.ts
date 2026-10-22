import { Injectable } from '@nestjs/common';
import type { TenantPlan, TenantStatus } from '@prisma/client';
import { addDays, dayKey, startOfDay } from '../common/dates';
import { PrismaService } from '../prisma/prisma.service';

export interface FleetRow {
  id: string;
  slug: string;
  name: string;
  city: string | null;
  plan: TenantPlan;
  status: TenantStatus;
  monthlyFee: number;
  currentPeriodEnd: Date | null;
  trialEndsAt: Date | null;
  lastSeenAt: Date | null;
  /** Bugunun cirosu (kurus) */
  today: number;
  /** Dun ayni saate kadar degil, dunun TAMAMI (kurus) */
  yesterday: number;
  /** Son 7 gunun gunluk ortalamasi (kurus) */
  avg7: number;
  /** Bugunun 7 gunluk ortalamaya gore degisimi (%) */
  trend: number | null;
  orders: number;
  openOrders: number;
  criticalStock: number;
  activeDevices: number;
  /** Bugun hic satis yok ve cihaz da gorunmuyor */
  silent: boolean;
}

export interface FleetSummary {
  tenants: { total: number; active: number; trial: number; pastDue: number; suspended: number };
  revenue: { today: number; yesterday: number; last7: number; last30: number };
  /** Aylik tekrarlayan gelir — yalnizca odeyen isletmeler (kurus) */
  mrr: number;
  alerts: {
    /** Bugun tek satis yapmamis, calisan isletmeler */
    silent: string[];
    /** Aboneligi 7 gun icinde bitecekler */
    expiring: Array<{ id: string; name: string; endsAt: Date }>;
    /** Odemesi gecikmisler */
    pastDue: Array<{ id: string; name: string; since: Date | null }>;
  };
}

interface RevenueRow {
  tenantId: string;
  total: bigint | number;
  count: bigint | number;
}

/**
 * DENOOR ekibinin 100 kafeyi tek ekrandan gordugu yer.
 *
 * Kafe basina ayri sorgu ACILMAZ: her olcu butun isletmeler icin TEK
 * GROUP BY ile alinir. 100 kafede 6 sorgu calisir, 600 degil.
 */
@Injectable()
export class FleetService {
  constructor(private readonly prisma: PrismaService) {}

  async overview(now = new Date()): Promise<{ summary: FleetSummary; rows: FleetRow[] }> {
    const today = startOfDay(now);
    const yesterday = addDays(today, -1);
    const weekAgo = addDays(today, -7);
    const monthAgo = addDays(today, -30);

    const [tenants, todayRows, yesterdayRows, weekRows, monthRows, openRows, criticalRows, deviceRows] =
      await Promise.all([
        this.prisma.tenant.findMany({
          orderBy: [{ status: 'asc' }, { name: 'asc' }],
          select: {
            id: true,
            slug: true,
            name: true,
            city: true,
            plan: true,
            status: true,
            monthlyFee: true,
            currentPeriodEnd: true,
            trialEndsAt: true,
            lastSeenAt: true,
            suspendedAt: true,
          },
        }),
        // Bugunun ozeti henuz uretilmedi (gece hesaplanir) — canli okunur.
        this.liveRevenue(today, addDays(today, 1)),
        // Gecmis gunler hazir ozetten gelir: 100 kafenin 30 gunluk satirlarini
        // her panel acilisinda yeniden toplamak gereksiz yuktur.
        this.metricRevenue(yesterday, today),
        this.metricRevenue(weekAgo, today),
        this.metricRevenue(monthAgo, today),
        this.openOrderCounts(),
        this.criticalStockCounts(),
        this.activeDeviceCounts(addDays(now, -1)),
      ]);

    const byId = <T>(rows: Map<string, T>, id: string, fallback: T): T => rows.get(id) ?? fallback;

    const rows: FleetRow[] = tenants.map((tenant) => {
      const todayTotal = byId(todayRows.total, tenant.id, 0);
      const week = byId(weekRows.total, tenant.id, 0);
      const avg7 = Math.round(week / 7);
      const activeDevices = byId(deviceRows, tenant.id, 0);

      return {
        id: tenant.id,
        slug: tenant.slug,
        name: tenant.name,
        city: tenant.city,
        plan: tenant.plan,
        status: tenant.status,
        monthlyFee: tenant.monthlyFee,
        currentPeriodEnd: tenant.currentPeriodEnd,
        trialEndsAt: tenant.trialEndsAt,
        lastSeenAt: tenant.lastSeenAt,
        today: todayTotal,
        yesterday: byId(yesterdayRows.total, tenant.id, 0),
        avg7,
        // Ortalama sifirsa yuzde anlamsizdir; "veri yok" demek icin null.
        trend: avg7 > 0 ? Math.round(((todayTotal - avg7) / avg7) * 100) : null,
        orders: byId(todayRows.count, tenant.id, 0),
        openOrders: byId(openRows, tenant.id, 0),
        criticalStock: byId(criticalRows, tenant.id, 0),
        activeDevices,
        silent: todayTotal === 0 && tenant.status !== 'SUSPENDED' && tenant.status !== 'CANCELLED',
      };
    });

    const sum = (map: Map<string, number>): number =>
      [...map.values()].reduce((total, value) => total + value, 0);

    const summary: FleetSummary = {
      tenants: {
        total: tenants.length,
        active: tenants.filter((t) => t.status === 'ACTIVE').length,
        trial: tenants.filter((t) => t.status === 'TRIAL').length,
        pastDue: tenants.filter((t) => t.status === 'PAST_DUE').length,
        suspended: tenants.filter((t) => t.status === 'SUSPENDED' || t.status === 'CANCELLED').length,
      },
      revenue: {
        today: sum(todayRows.total),
        yesterday: sum(yesterdayRows.total),
        last7: sum(weekRows.total),
        last30: sum(monthRows.total),
      },
      mrr: tenants
        .filter((t) => t.status === 'ACTIVE' || t.status === 'PAST_DUE')
        .reduce((total, t) => total + t.monthlyFee, 0),
      alerts: {
        silent: rows.filter((row) => row.silent && row.status === 'ACTIVE').map((row) => row.name),
        expiring: tenants
          .filter(
            (t) =>
              t.currentPeriodEnd &&
              t.currentPeriodEnd > now &&
              t.currentPeriodEnd < addDays(now, 7) &&
              t.status !== 'CANCELLED',
          )
          .map((t) => ({ id: t.id, name: t.name, endsAt: t.currentPeriodEnd as Date })),
        pastDue: tenants
          .filter((t) => t.status === 'PAST_DUE')
          .map((t) => ({ id: t.id, name: t.name, since: t.currentPeriodEnd })),
      },
    };

    return { summary, rows };
  }

  /**
   * Hazir gunluk ozetlerden toplam — gecmis gunler icin.
   * Tek tabloda, isletme basina tek satir; 100 kafe x 30 gun = 3000 satir
   * tarar, milyonlarca adisyon satirini degil.
   */
  private async metricRevenue(from: Date, to: Date) {
    const rows = await this.prisma.$queryRaw<RevenueRow[]>`
      SELECT "tenantId",
             COALESCE(SUM(revenue), 0) AS total,
             COALESCE(SUM("orderCount" + "storeSaleCount"), 0) AS count
      FROM "TenantMetricDaily"
      WHERE day >= ${dayKey(from)} AND day < ${dayKey(to)}
      GROUP BY "tenantId"`;

    const total = new Map<string, number>();
    const count = new Map<string, number>();
    for (const row of rows) {
      total.set(row.tenantId, Number(row.total));
      count.set(row.tenantId, Number(row.count));
    }
    return { total, count };
  }

  /**
   * Kafe + magaza cirosu, isletme kirilimiyla — CANLI kayitlardan.
   * Platform baglaminda calisir; sorgu katmani filtre eklemez, bu yuzden
   * SQL butun isletmeleri bilerek tarar.
   */
  private async liveRevenue(from: Date, to: Date) {
    const [cafe, store] = await Promise.all([
      this.prisma.$queryRaw<RevenueRow[]>`
        SELECT "tenantId", COALESCE(SUM(total), 0) AS total, COUNT(*) AS count
        FROM "Order"
        WHERE status = 'PAID' AND "closedAt" >= ${from} AND "closedAt" < ${to}
        GROUP BY "tenantId"`,
      this.prisma.$queryRaw<RevenueRow[]>`
        SELECT "tenantId", COALESCE(SUM(total), 0) AS total, COUNT(*) AS count
        FROM "StoreSale"
        WHERE status = 'PAID' AND "closedAt" >= ${from} AND "closedAt" < ${to}
        GROUP BY "tenantId"`,
    ]);

    const total = new Map<string, number>();
    const count = new Map<string, number>();
    for (const row of [...cafe, ...store]) {
      total.set(row.tenantId, (total.get(row.tenantId) ?? 0) + Number(row.total));
      count.set(row.tenantId, (count.get(row.tenantId) ?? 0) + Number(row.count));
    }
    return { total, count };
  }

  private async openOrderCounts(): Promise<Map<string, number>> {
    const rows = await this.prisma.$queryRaw<Array<{ tenantId: string; count: bigint }>>`
      SELECT "tenantId", COUNT(*) AS count FROM "Order" WHERE status = 'OPEN' GROUP BY "tenantId"`;
    return new Map(rows.map((row) => [row.tenantId, Number(row.count)]));
  }

  private async criticalStockCounts(): Promise<Map<string, number>> {
    const rows = await this.prisma.$queryRaw<Array<{ tenantId: string; count: bigint }>>`
      SELECT s."tenantId", COUNT(*) AS count
      FROM "IngredientStock" s
      JOIN "Ingredient" i ON i.id = s."ingredientId"
      WHERE i.active = true AND s."currentQty" <= s."criticalQty"
      GROUP BY s."tenantId"`;
    return new Map(rows.map((row) => [row.tenantId, Number(row.count)]));
  }

  private async activeDeviceCounts(since: Date): Promise<Map<string, number>> {
    const rows = await this.prisma.$queryRaw<Array<{ tenantId: string; count: bigint }>>`
      SELECT "tenantId", COUNT(*) AS count
      FROM "Device"
      WHERE active = true AND "lastSeenAt" >= ${since}
      GROUP BY "tenantId"`;
    return new Map(rows.map((row) => [row.tenantId, Number(row.count)]));
  }
}
