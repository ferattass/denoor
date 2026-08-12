import { BadRequestException, ConflictException, Injectable, Logger } from '@nestjs/common';
import { Prisma, type Shift } from '@prisma/client';
import { SalesChannel, sum, type Kurus } from '@denoor/shared';
import { AuditService } from '../common/audit.service';
import type { AuthContext } from '../common/auth.decorators';
import { OkcService } from '../okc/okc.service';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';
import { SettingsService } from '../settings/settings.service';

/**
 * Vardiya = bir kasanin acilisindan gun sonuna kadar olan donem.
 *
 * Butun satislar, iadeler ve kasa hareketleri bir vardiyaya baglanir. Gun
 * sonunda "kasada olmasi gereken" ile "sayilan" karsilastirilir; fark varsa
 * kim actiysa onun adiyla kayda gecer.
 */
@Injectable()
export class ShiftsService {
  private readonly logger = new Logger(ShiftsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly okc: OkcService,
    private readonly realtime: RealtimeService,
    private readonly settings: SettingsService,
    private readonly audit: AuditService,
  ) {}

  /** Cihazda acik vardiya; yoksa null */
  current(deviceId: string) {
    return this.prisma.shift.findFirst({
      where: { deviceId, status: 'OPEN' },
      include: {
        openedBy: { select: { id: true, name: true } },
        _count: { select: { orders: true, payments: true } },
      },
    });
  }

  /**
   * Odeme alabilmek icin acik vardiya sarttir.
   * Aksi halde gun sonunda hangi paranin hangi vardiyaya ait oldugu bilinmez.
   */
  async requireOpen(deviceId: string): Promise<Shift> {
    const shift = await this.prisma.shift.findFirst({ where: { deviceId, status: 'OPEN' } });
    if (!shift) {
      throw new ConflictException('Once vardiya (kasa) acilmali. Kasa acilisi yapin.');
    }
    return shift;
  }

  async open(auth: AuthContext, input: { openingFloat: number; channel?: SalesChannel }) {
    const existing = await this.prisma.shift.findFirst({
      where: { deviceId: auth.deviceId, status: 'OPEN' },
    });
    if (existing) throw new ConflictException('Bu kasada zaten acik vardiya var');

    const channel =
      input.channel ?? (auth.deviceType === 'STORE_REGISTER' ? SalesChannel.STORE : SalesChannel.CAFE);

    const shift = await this.prisma.$transaction(async (tx) => {
      const created = await tx.shift.create({
        data: {
          deviceId: auth.deviceId,
          channel,
          openingFloat: input.openingFloat,
          openedById: auth.userId,
        },
      });
      if (input.openingFloat > 0) {
        await tx.cashMovement.create({
          data: {
            shiftId: created.id,
            type: 'OPENING_FLOAT',
            amount: input.openingFloat,
            reason: 'Kasa acilis parasi',
            createdById: auth.userId,
          },
        });
      }
      return created;
    });

    await this.audit.record(auth, {
      action: 'shift.open',
      entity: 'Shift',
      entityId: shift.id,
      after: { openingFloat: input.openingFloat },
    });
    this.realtime.shiftUpdated({ shiftId: shift.id, status: 'OPEN', deviceId: auth.deviceId });
    return shift;
  }

  /** Kasaya elle para giris/cikisi (bozukluk, tedarikci odemesi, avans) */
  async addCashMovement(
    auth: AuthContext,
    input: { type: 'CASH_IN' | 'CASH_OUT'; amount: number; reason: string },
  ) {
    const shift = await this.requireOpen(auth.deviceId);
    const signed = input.type === 'CASH_IN' ? Math.abs(input.amount) : -Math.abs(input.amount);

    const movement = await this.prisma.cashMovement.create({
      data: {
        shiftId: shift.id,
        type: input.type,
        amount: signed,
        reason: input.reason,
        createdById: auth.userId,
      },
    });

    await this.audit.record(auth, {
      action: `cash.${input.type.toLowerCase()}`,
      entity: 'CashMovement',
      entityId: movement.id,
      after: { amount: signed, reason: input.reason },
    });
    this.realtime.shiftUpdated({ shiftId: shift.id, cashMovement: movement.id });
    return movement;
  }

  /**
   * Vardiya ozeti — X raporunun sistem tarafi.
   * Kasada olmasi gereken nakit buradan cikar.
   */
  async summary(shiftId: string) {
    const shift = await this.prisma.shift.findUnique({
      where: { id: shiftId },
      include: { openedBy: { select: { name: true } }, closedBy: { select: { name: true } } },
    });
    if (!shift) throw new BadRequestException('Vardiya bulunamadi');

    const [payments, movements, expenses, orderStats, storeStats] = await Promise.all([
      this.prisma.payment.groupBy({
        by: ['method'],
        where: { shiftId },
        _sum: { amount: true },
        _count: { _all: true },
      }),
      this.prisma.cashMovement.findMany({ where: { shiftId } }),
      this.prisma.expense.aggregate({ where: { shiftId }, _sum: { amount: true } }),
      this.prisma.order.aggregate({
        where: { shiftId, status: 'PAID' },
        _sum: { total: true, orderDiscountTotal: true, lineDiscountTotal: true, treatTotal: true },
        _count: { _all: true },
      }),
      this.prisma.storeSale.aggregate({
        where: { shiftId, status: 'PAID' },
        _sum: { total: true },
        _count: { _all: true },
      }),
    ]);

    const byMethod = payments.map((row) => ({
      method: row.method,
      amount: row._sum.amount ?? 0,
      count: row._count._all,
    }));

    const cashSales = byMethod.find((row) => row.method === 'CASH')?.amount ?? 0;
    const manualIn = sum(
      movements.filter((m) => m.type === 'CASH_IN').map((m) => m.amount as Kurus),
    );
    const manualOut = sum(
      movements.filter((m) => m.type === 'CASH_OUT').map((m) => m.amount as Kurus),
    );
    const expenseTotal = expenses._sum.amount ?? 0;

    // Kasada olmasi gereken = acilis + nakit satis + elle girisler - elle cikislar - kasadan odenen gider
    const expectedCash = shift.openingFloat + cashSales + manualIn + manualOut - expenseTotal;

    return {
      shift,
      byMethod,
      totals: {
        openingFloat: shift.openingFloat,
        cashSales,
        manualIn,
        manualOut: Math.abs(manualOut),
        expenses: expenseTotal,
        expectedCash,
        salesTotal: (orderStats._sum.total ?? 0) + (storeStats._sum.total ?? 0),
        discountTotal:
          (orderStats._sum.orderDiscountTotal ?? 0) + (orderStats._sum.lineDiscountTotal ?? 0),
        treatTotal: orderStats._sum.treatTotal ?? 0,
        orderCount: orderStats._count._all,
        storeSaleCount: storeStats._count._all,
      },
    };
  }

  /** X raporu: gun kapanmadan ara toplam. Cihazdan da alinir. */
  async xReport(auth: AuthContext) {
    const shift = await this.requireOpen(auth.deviceId);
    const summary = await this.summary(shift.id);

    let device: unknown = null;
    try {
      device = await this.okc.xReport();
    } catch (error) {
      this.logger.warn(`Cihazdan X raporu alinamadi: ${(error as Error).message}`);
    }
    return { ...summary, device };
  }

  /**
   * Gun sonu.
   *
   * Once acik adisyon kalmadigi dogrulanir (yoksa ciro eksik cikar), sonra
   * cihazdan Z raporu alinir ve kasa sayimi kaydedilir.
   */
  async close(auth: AuthContext, input: { countedCash: number; notes?: string; force?: boolean }) {
    const shift = await this.requireOpen(auth.deviceId);

    const openOrders = await this.prisma.order.count({
      where: { status: 'OPEN', ...(shift.channel === 'CAFE' ? {} : {}) },
    });
    if (openOrders > 0 && !input.force) {
      throw new ConflictException(
        `${openOrders} adet acik adisyon var. Once hesaplarini kapatin veya iptal edin.`,
      );
    }

    const pendingDocs = await this.prisma.fiscalDocument.count({
      where: { shiftId: shift.id, state: { in: ['PENDING', 'IN_PROGRESS'] } },
    });
    if (pendingDocs > 0 && !input.force) {
      throw new ConflictException(
        `${pendingDocs} odemenin yazarkasa durumu belirsiz. Once bunlari cozun.`,
      );
    }

    const summary = await this.summary(shift.id);
    const expectedCash = summary.totals.expectedCash;
    const difference = input.countedCash - expectedCash;

    // Cihazdan Z raporu — mali gunu kapatir. Basarisiz olsa bile vardiya
    // kapanir; rapor sonradan elle alinabilir, kasa kayitlari kaybolmaz.
    let deviceReport: Awaited<ReturnType<OkcService['zReport']>> | null = null;
    let deviceError: string | null = null;
    try {
      deviceReport = await this.okc.zReport();
    } catch (error) {
      deviceError = (error as Error).message;
      this.logger.error(`Z raporu alinamadi: ${deviceError}`);
    }

    const closed = await this.prisma.$transaction(async (tx) => {
      await tx.cashMovement.create({
        data: {
          shiftId: shift.id,
          type: 'CLOSING_COUNT',
          amount: 0,
          reason: `Sayim: ${input.countedCash} / beklenen: ${expectedCash}`,
          createdById: auth.userId,
        },
      });

      if (deviceReport) {
        await tx.zReport.upsert({
          where: { shiftId: shift.id },
          create: {
            shiftId: shift.id,
            reportNo: deviceReport.reportNo ?? null,
            printedAt: deviceReport.printedAt,
            totals: deviceReport.totals as unknown as Prisma.InputJsonValue,
            rawText: deviceReport.rawText ?? null,
          },
          update: {
            reportNo: deviceReport.reportNo ?? null,
            totals: deviceReport.totals as unknown as Prisma.InputJsonValue,
          },
        });
      }

      return tx.shift.update({
        where: { id: shift.id },
        data: {
          status: 'CLOSED',
          closedAt: new Date(),
          closedById: auth.userId,
          countedCash: input.countedCash,
          expectedCash,
          difference,
          notes: input.notes ?? null,
          zReportNo: deviceReport?.reportNo ?? null,
        },
      });
    });

    const settings = await this.settings.get();
    await this.audit.record(auth, {
      action: 'shift.close',
      entity: 'Shift',
      entityId: shift.id,
      after: { countedCash: input.countedCash, expectedCash, difference, zReportNo: closed.zReportNo },
    });
    this.realtime.shiftUpdated({ shiftId: shift.id, status: 'CLOSED' });

    return {
      shift: closed,
      summary: summary.totals,
      byMethod: summary.byMethod,
      difference,
      /** Fark esigi asildiysa arayuz kirmizi uyari gosterir */
      differenceWarning: Math.abs(difference) >= settings.cashDifferenceWarning,
      deviceReport,
      deviceError,
    };
  }

  /** Gecmis vardiyalar — yonetim panelindeki gun sonu listesi */
  list(limit = 30) {
    return this.prisma.shift.findMany({
      orderBy: { openedAt: 'desc' },
      take: limit,
      include: {
        device: { select: { name: true, type: true } },
        openedBy: { select: { name: true } },
        closedBy: { select: { name: true } },
      },
    });
  }
}
