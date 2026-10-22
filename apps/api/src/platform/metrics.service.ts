import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { CronJob } from 'cron';
import type { Env } from '../config/env';
import { ENV } from '../config/env.module';
import { PrismaService } from '../prisma/prisma.service';
import { runAsPlatform } from '../prisma/tenant-context';
import { addDays, dayKey, startOfDay } from '../common/dates';

interface DayRow {
  tenantId: string;
  cafeRevenue: bigint | number;
  storeRevenue: bigint | number;
  orderCount: bigint | number;
  storeSaleCount: bigint | number;
  guestCount: bigint | number;
  discountTotal: bigint | number;
  treatTotal: bigint | number;
  expenses: bigint | number;
  materialCost: bigint | number;
  refundTotal: bigint | number;
  cashDiff: bigint | number;
  laborMinutes: bigint | number;
  laborCost: bigint | number;
}

const n = (value: bigint | number | null): number => (value === null ? 0 : Number(value));

/**
 * Gunluk ozet uretimi ve abonelik saati.
 *
 * 100 kafenin 365 gunluk gecmisini her panel acilisinda canli hesaplamak
 * mumkun degil; gece bir kez hesaplanip TenantMetricDaily'e yazilir.
 */
@Injectable()
export class MetricsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('Metrics');
  private job: CronJob | null = null;

  constructor(
    private readonly prisma: PrismaService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  onModuleInit(): void {
    // Yedekten sonra calissin diye 03:15; ikisi ayni anda diske yuklenmesin.
    this.job = new CronJob(
      '15 3 * * *',
      () => {
        void this.nightly().catch((error: unknown) => {
          this.logger.error(`Gece ozeti alinamadi: ${String(error)}`);
        });
      },
      null,
      true,
      this.env.TZ,
    );
    this.logger.log(`Gece ozeti planlandi: 03:15 (${this.env.TZ})`);
  }

  onModuleDestroy(): void {
    this.job?.stop();
  }

  /** Dunun ozetini yazar ve abonelikleri ilerletir */
  async nightly(): Promise<void> {
    await runAsPlatform(async () => {
      const yesterday = addDays(startOfDay(new Date()), -1);
      const written = await this.computeDay(yesterday);
      const changed = await this.advanceSubscriptions();
      this.logger.log(
        `Gece ozeti: ${written} isletme gunu yazildi, ${changed} abonelik durumu degisti`,
      );
    });
  }

  /**
   * Bir gunun ozetini butun isletmeler icin hesaplar.
   * Elle de cagrilabilir (gecmisi doldurmak icin).
   */
  async computeDay(day: Date): Promise<number> {
    const from = startOfDay(day);
    const to = addDays(from, 1);

    const rows = await this.prisma.$queryRaw<DayRow[]>`
      WITH t AS (SELECT id FROM "Tenant"),
      kafe AS (
        SELECT "tenantId",
               COALESCE(SUM(total), 0) AS revenue,
               COUNT(*) AS orders,
               COALESCE(SUM("guestCount"), 0) AS guests,
               COALESCE(SUM("orderDiscountTotal" + "lineDiscountTotal"), 0) AS discount,
               COALESCE(SUM("treatTotal"), 0) AS treat
        FROM "Order"
        WHERE status = 'PAID' AND "closedAt" >= ${from} AND "closedAt" < ${to}
        GROUP BY "tenantId"
      ),
      magaza AS (
        SELECT "tenantId",
               COALESCE(SUM(total), 0) AS revenue,
               COUNT(*) AS sales,
               COALESCE(SUM("orderDiscountTotal" + "lineDiscountTotal"), 0) AS discount
        FROM "StoreSale"
        WHERE status = 'PAID' AND "closedAt" >= ${from} AND "closedAt" < ${to}
        GROUP BY "tenantId"
      ),
      gider AS (
        SELECT "tenantId", COALESCE(SUM(amount), 0) AS total
        FROM "Expense" WHERE "paidAt" >= ${from} AND "paidAt" < ${to}
        GROUP BY "tenantId"
      ),
      malzeme AS (
        SELECT "tenantId", COALESCE(SUM(ABS(quantity) * "unitCost"), 0)::bigint AS cost
        FROM "StockMove"
        WHERE type IN ('CONSUMPTION', 'WASTE') AND "createdAt" >= ${from} AND "createdAt" < ${to}
        GROUP BY "tenantId"
      ),
      iade AS (
        SELECT "tenantId", COALESCE(SUM(amount), 0) AS total
        FROM "Refund" WHERE "createdAt" >= ${from} AND "createdAt" < ${to}
        GROUP BY "tenantId"
      ),
      kasa AS (
        SELECT "tenantId", COALESCE(SUM(difference), 0) AS diff
        FROM "Shift"
        WHERE status = 'CLOSED' AND "closedAt" >= ${from} AND "closedAt" < ${to}
        GROUP BY "tenantId"
      ),
      mesai AS (
        SELECT a."tenantId",
               COALESCE(SUM(
                 GREATEST(0,
                   EXTRACT(EPOCH FROM (a."clockOutAt" - a."clockInAt")) / 60 - a."breakMinutes"
                 )
               ), 0)::bigint AS minutes,
               COALESCE(SUM(
                 GREATEST(0,
                   EXTRACT(EPOCH FROM (a."clockOutAt" - a."clockInAt")) / 60 - a."breakMinutes"
                 ) * COALESCE(u."hourlyRate", 0) / 60
               ), 0)::bigint AS cost
        FROM "Attendance" a
        JOIN "User" u ON u.id = a."userId"
        WHERE a."clockOutAt" IS NOT NULL
          AND a."clockInAt" >= ${from} AND a."clockInAt" < ${to}
        GROUP BY a."tenantId"
      )
      SELECT t.id AS "tenantId",
             COALESCE(kafe.revenue, 0)          AS "cafeRevenue",
             COALESCE(magaza.revenue, 0)        AS "storeRevenue",
             COALESCE(kafe.orders, 0)           AS "orderCount",
             COALESCE(magaza.sales, 0)          AS "storeSaleCount",
             COALESCE(kafe.guests, 0)           AS "guestCount",
             COALESCE(kafe.discount, 0) + COALESCE(magaza.discount, 0) AS "discountTotal",
             COALESCE(kafe.treat, 0)            AS "treatTotal",
             COALESCE(gider.total, 0)           AS "expenses",
             COALESCE(malzeme.cost, 0)          AS "materialCost",
             COALESCE(iade.total, 0)            AS "refundTotal",
             COALESCE(kasa.diff, 0)             AS "cashDiff",
             COALESCE(mesai.minutes, 0)         AS "laborMinutes",
             COALESCE(mesai.cost, 0)            AS "laborCost"
      FROM t
      LEFT JOIN kafe   ON kafe."tenantId"   = t.id
      LEFT JOIN magaza ON magaza."tenantId" = t.id
      LEFT JOIN gider  ON gider."tenantId"  = t.id
      LEFT JOIN malzeme ON malzeme."tenantId" = t.id
      LEFT JOIN iade   ON iade."tenantId"   = t.id
      LEFT JOIN kasa   ON kasa."tenantId"   = t.id
      LEFT JOIN mesai  ON mesai."tenantId"  = t.id`;

    for (const row of rows) {
      const cafeRevenue = n(row.cafeRevenue);
      const storeRevenue = n(row.storeRevenue);
      const revenue = cafeRevenue + storeRevenue;
      const expenses = n(row.expenses);
      const materialCost = n(row.materialCost);
      const orderCount = n(row.orderCount);
      const storeSaleCount = n(row.storeSaleCount);
      const tickets = orderCount + storeSaleCount;

      const data = {
        cafeRevenue,
        storeRevenue,
        revenue,
        expenses,
        materialCost,
        profit: revenue - expenses - materialCost,
        orderCount,
        storeSaleCount,
        guestCount: n(row.guestCount),
        avgTicket: tickets > 0 ? Math.round(revenue / tickets) : 0,
        discountTotal: n(row.discountTotal),
        treatTotal: n(row.treatTotal),
        voidTotal: 0,
        refundTotal: n(row.refundTotal),
        cashDiff: n(row.cashDiff),
        laborMinutes: n(row.laborMinutes),
        laborCost: n(row.laborCost),
        activeDeviceCount: 0,
        computedAt: new Date(),
      };

      await this.prisma.tenantMetricDaily.upsert({
        where: { tenantId_day: { tenantId: row.tenantId, day: dayKey(from) } },
        create: { tenantId: row.tenantId, day: dayKey(from), ...data },
        update: data,
      });
    }

    return rows.length;
  }

  /**
   * Abonelik saati: denemesi biten PAST_DUE olur, odemesi graceDays'i
   * asan SUSPENDED olur. Kilit elle degil takvimle gelir.
   */
  async advanceSubscriptions(now = new Date()): Promise<number> {
    const tenants = await this.prisma.tenant.findMany({
      where: { status: { in: ['TRIAL', 'ACTIVE', 'PAST_DUE'] } },
      select: {
        id: true,
        name: true,
        status: true,
        trialEndsAt: true,
        currentPeriodEnd: true,
        graceDays: true,
      },
    });

    let changed = 0;
    for (const tenant of tenants) {
      let next: 'PAST_DUE' | 'SUSPENDED' | null = null;
      let note = '';

      if (tenant.status === 'TRIAL' && tenant.trialEndsAt && tenant.trialEndsAt <= now) {
        next = 'PAST_DUE';
        note = 'Deneme suresi doldu';
      } else if (
        tenant.status === 'ACTIVE' &&
        tenant.currentPeriodEnd &&
        tenant.currentPeriodEnd <= now
      ) {
        next = 'PAST_DUE';
        note = 'Odeme donemi doldu';
      } else if (tenant.status === 'PAST_DUE') {
        const deadline = tenant.currentPeriodEnd ?? tenant.trialEndsAt;
        if (deadline && addDays(deadline, tenant.graceDays) <= now) {
          next = 'SUSPENDED';
          note = `Odeme ${tenant.graceDays} gundur yapilmadi`;
        }
      }

      if (!next) continue;

      await this.prisma.tenant.update({
        where: { id: tenant.id },
        data: {
          status: next,
          ...(next === 'SUSPENDED' ? { suspendedAt: now, suspendReason: note } : {}),
        },
      });
      await this.prisma.subscriptionEvent.create({
        data: {
          tenantId: tenant.id,
          type: next === 'SUSPENDED' ? 'SUSPENDED' : 'PAYMENT_MISSED',
          note,
        },
      });
      this.logger.warn(`${tenant.name}: ${tenant.status} -> ${next} (${note})`);
      changed += 1;
    }

    return changed;
  }
}
