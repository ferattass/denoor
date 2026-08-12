import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  Permission,
  calculateOrder,
  effectivePermissions,
  type DiscountInput,
  type PricedLineInput,
  type VatRate,
} from '@denoor/shared';
import { AuditService } from '../common/audit.service';
import type { AuthContext } from '../common/auth.decorators';
import { InventoryService } from '../inventory/inventory.service';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';
import { SettingsService } from '../settings/settings.service';

type Tx = Prisma.TransactionClient;

const orderInclude = {
  lines: { orderBy: { createdAt: 'asc' } },
  table: { select: { id: true, name: true, areaId: true } },
  openedBy: { select: { id: true, name: true } },
  payments: {
    select: {
      id: true,
      method: true,
      amount: true,
      document: { select: { state: true, receiptNo: true } },
    },
  },
} satisfies Prisma.OrderInclude;

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeService,
    private readonly inventory: InventoryService,
    private readonly settings: SettingsService,
    private readonly audit: AuditService,
  ) {}

  // ------------------------------------------------------------- okuma

  /** Masa planinda gosterilecek acik adisyonlar */
  listOpen() {
    return this.prisma.order.findMany({
      where: { status: 'OPEN' },
      include: orderInclude,
      orderBy: { openedAt: 'asc' },
    });
  }

  async get(id: string) {
    const order = await this.prisma.order.findUnique({ where: { id }, include: orderInclude });
    if (!order) throw new NotFoundException('Adisyon bulunamadi');
    return order;
  }

  /** Masa plani: bolgeler, masalar ve uzerlerindeki acik adisyon ozeti */
  async tablePlan() {
    const [areas, orders] = await Promise.all([
      this.prisma.area.findMany({
        where: { active: true },
        orderBy: { sortOrder: 'asc' },
        include: {
          tables: { where: { active: true }, orderBy: { name: 'asc' } },
        },
      }),
      this.prisma.order.findMany({
        where: { status: 'OPEN' },
        select: {
          id: true,
          code: true,
          tableId: true,
          total: true,
          openedAt: true,
          billRequestedAt: true,
          guestCount: true,
          openedBy: { select: { name: true } },
          _count: { select: { lines: true } },
        },
      }),
    ]);

    const byTable = new Map(orders.filter((o) => o.tableId).map((o) => [o.tableId!, o]));
    return areas.map((area) => ({
      id: area.id,
      name: area.name,
      tables: area.tables.map((table) => ({
        id: table.id,
        name: table.name,
        seats: table.seats,
        status: table.status,
        posX: table.posX,
        posY: table.posY,
        order: byTable.get(table.id) ?? null,
      })),
    }));
  }

  /** Mutfak kuyrugu: iletilmis ama henuz servis edilmemis kalemler */
  async kitchenQueue() {
    const lines = await this.prisma.orderLine.findMany({
      where: {
        status: { in: ['SENT', 'READY'] },
        isVoid: false,
        order: { status: 'OPEN' },
      },
      orderBy: { sentAt: 'asc' },
      include: {
        order: {
          select: { id: true, code: true, table: { select: { name: true } } },
        },
      },
    });
    return lines.map((line) => ({
      id: line.id,
      name: line.name,
      quantity: Number(line.quantity),
      note: line.note,
      status: line.status,
      sentAt: line.sentAt,
      waitingMinutes: line.sentAt
        ? Math.floor((Date.now() - line.sentAt.getTime()) / 60_000)
        : 0,
      orderId: line.order.id,
      orderCode: line.order.code,
      tableName: line.order.table?.name ?? 'Paket',
    }));
  }

  // ------------------------------------------------------------- yazma

  /** Masaya yeni adisyon acar; masada acik adisyon varsa onu doner */
  async open(auth: AuthContext, input: { tableId?: string; guestCount?: number; takeaway?: boolean }) {
    if (input.tableId) {
      const existing = await this.prisma.order.findFirst({
        where: { tableId: input.tableId, status: 'OPEN' },
        include: orderInclude,
      });
      if (existing) return existing;
    }

    const order = await this.prisma.$transaction(async (tx) => {
      const code = await this.nextOrderCode(tx);
      const created = await tx.order.create({
        data: {
          code,
          tableId: input.tableId ?? null,
          takeaway: input.takeaway ?? !input.tableId,
          guestCount: input.guestCount ?? 1,
          openedById: auth.userId,
          deviceId: auth.deviceId,
        },
        include: orderInclude,
      });
      if (input.tableId) {
        await tx.cafeTable.update({
          where: { id: input.tableId },
          data: { status: 'OCCUPIED' },
        });
      }
      return created;
    });

    this.realtime.orderUpdated(order);
    this.realtime.tableUpdated({ tableId: order.tableId, status: 'OCCUPIED' });
    return order;
  }

  /** Adisyona kalem ekler. Ayni urun + ayni not varsa adedi artirir. */
  async addLine(
    auth: AuthContext,
    orderId: string,
    input: { productId: string; quantity: number; note?: string },
  ) {
    const order = await this.assertOpen(orderId);

    const product = await this.prisma.product.findUnique({ where: { id: input.productId } });
    if (!product?.active) throw new BadRequestException('Urun bulunamadi veya pasif');

    await this.prisma.$transaction(async (tx) => {
      // Henuz mutfaga iletilmemis ayni kalem varsa birlestir — fis sisirmez.
      const mergeable = await tx.orderLine.findFirst({
        where: {
          orderId,
          productId: product.id,
          status: 'NEW',
          isVoid: false,
          isTreat: false,
          note: input.note ?? null,
        },
      });

      if (mergeable) {
        await tx.orderLine.update({
          where: { id: mergeable.id },
          data: { quantity: mergeable.quantity.plus(input.quantity) },
        });
      } else {
        await tx.orderLine.create({
          data: {
            orderId,
            productId: product.id,
            name: product.name,
            unitPrice: product.price,
            vatRate: product.vatRate,
            quantity: new Prisma.Decimal(input.quantity),
            note: input.note ?? null,
            createdById: auth.userId,
          },
        });
      }
      await this.recalculate(tx, orderId);
    });

    const updated = await this.get(orderId);
    this.realtime.orderUpdated(updated);
    return updated;
  }

  /** Kalem adedini degistirir; 0 verilirse satir iptal edilir */
  async updateLine(
    auth: AuthContext,
    orderId: string,
    lineId: string,
    input: { quantity?: number; note?: string },
  ) {
    await this.assertOpen(orderId);
    const line = await this.prisma.orderLine.findFirst({ where: { id: lineId, orderId } });
    if (!line) throw new NotFoundException('Kalem bulunamadi');

    // Mutfaga iletilmis kalemi azaltmak iptal yetkisi ister: mal hazirlanmis olabilir.
    if (line.status !== 'NEW' && input.quantity !== undefined) {
      await this.assertPermission(auth, Permission.ORDER_VOID_LINE);
    }

    await this.prisma.$transaction(async (tx) => {
      if (input.quantity !== undefined && input.quantity <= 0) {
        await tx.orderLine.update({
          where: { id: lineId },
          data: { isVoid: true, status: 'VOID', voidReason: 'Adet sifirlandi' },
        });
      } else {
        await tx.orderLine.update({
          where: { id: lineId },
          data: {
            ...(input.quantity !== undefined ? { quantity: new Prisma.Decimal(input.quantity) } : {}),
            ...(input.note !== undefined ? { note: input.note } : {}),
          },
        });
      }
      await this.recalculate(tx, orderId);
    });

    const updated = await this.get(orderId);
    this.realtime.orderUpdated(updated);
    if (line.status !== 'NEW') this.realtime.kitchenUpdated({ orderId });
    return updated;
  }

  /** Kalem iptali — sebep zorunlu, denetim kaydina yazilir */
  async voidLine(auth: AuthContext, orderId: string, lineId: string, reason: string) {
    await this.assertOpen(orderId);
    const line = await this.prisma.orderLine.findFirst({ where: { id: lineId, orderId } });
    if (!line) throw new NotFoundException('Kalem bulunamadi');

    await this.prisma.$transaction(async (tx) => {
      await tx.orderLine.update({
        where: { id: lineId },
        data: { isVoid: true, status: 'VOID', voidReason: reason },
      });
      await this.recalculate(tx, orderId);
    });

    await this.audit.record(auth, {
      action: 'order.line.void',
      entity: 'OrderLine',
      entityId: lineId,
      before: { name: line.name, quantity: line.quantity.toString(), gross: line.gross },
      after: { reason },
    });

    const updated = await this.get(orderId);
    this.realtime.orderUpdated(updated);
    this.realtime.kitchenUpdated({ orderId });
    return updated;
  }

  /** Ikram: tahsil edilmez ama maliyet olarak kayitta kalir */
  async treatLine(auth: AuthContext, orderId: string, lineId: string, reason: string) {
    await this.assertOpen(orderId);
    const line = await this.prisma.orderLine.findFirst({ where: { id: lineId, orderId } });
    if (!line) throw new NotFoundException('Kalem bulunamadi');

    await this.prisma.$transaction(async (tx) => {
      await tx.orderLine.update({
        where: { id: lineId },
        data: { isTreat: true, treatReason: reason },
      });
      await this.recalculate(tx, orderId);
    });

    await this.audit.record(auth, {
      action: 'order.line.treat',
      entity: 'OrderLine',
      entityId: lineId,
      before: { name: line.name, gross: line.gross },
      after: { reason },
    });

    const updated = await this.get(orderId);
    this.realtime.orderUpdated(updated);
    return updated;
  }

  /** Adisyonun tamamina iskonto */
  async setDiscount(
    auth: AuthContext,
    orderId: string,
    input: { type: 'PERCENT' | 'AMOUNT'; value: number; reason?: string } | null,
  ) {
    await this.assertOpen(orderId);
    const settings = await this.settings.get();

    if (input?.type === 'PERCENT' && input.value > settings.maxDiscountPercent) {
      throw new ForbiddenException(
        `Iskonto en fazla %${settings.maxDiscountPercent} olabilir. Daha fazlasi icin isletme sahibinden onay alin.`,
      );
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: orderId },
        data: {
          discountType: input?.type ?? null,
          discountValue: input?.value ?? null,
          discountReason: input?.reason ?? null,
        },
      });
      await this.recalculate(tx, orderId);
    });

    await this.audit.record(auth, {
      action: 'order.discount',
      entity: 'Order',
      entityId: orderId,
      after: input,
    });

    const updated = await this.get(orderId);
    this.realtime.orderUpdated(updated);
    return updated;
  }

  /**
   * Yeni kalemleri mutfaga iletir.
   * Ayarlarda acikca izin verilmisse recete malzemeleri stoktan duser.
   */
  async sendToKitchen(auth: AuthContext, orderId: string) {
    await this.assertOpen(orderId);
    const settings = await this.settings.get();

    const sent = await this.prisma.$transaction(async (tx) => {
      const pending = await tx.orderLine.findMany({
        where: { orderId, status: 'NEW', isVoid: false },
      });
      if (pending.length === 0) return [];

      await tx.orderLine.updateMany({
        where: { orderId, status: 'NEW', isVoid: false },
        data: { status: 'SENT', sentAt: new Date() },
      });

      if (settings.autoDeductRecipes) {
        await this.inventory.consumeRecipes(
          tx,
          auth,
          pending
            .filter((line) => line.productId)
            .map((line) => ({ productId: line.productId!, quantity: Number(line.quantity) })),
          orderId,
        );
      }
      return pending;
    });

    const updated = await this.get(orderId);
    this.realtime.orderUpdated(updated);
    this.realtime.kitchenUpdated({ orderId, sentCount: sent.length });
    return { order: updated, sentCount: sent.length };
  }

  /** Mutfak "hazir" veya garson "servis edildi" isaretler */
  async setLineStatus(orderId: string, lineId: string, status: 'READY' | 'SERVED') {
    const line = await this.prisma.orderLine.update({
      where: { id: lineId },
      data: {
        status,
        ...(status === 'READY' ? { readyAt: new Date() } : { servedAt: new Date() }),
      },
    });
    this.realtime.kitchenUpdated({ orderId, lineId, status });
    return line;
  }

  /** Musteri hesap istedi — kasada ve tablette rozet yanar */
  async requestBill(orderId: string) {
    const order = await this.prisma.order.update({
      where: { id: orderId },
      data: { billRequestedAt: new Date() },
      include: orderInclude,
    });
    if (order.tableId) {
      await this.prisma.cafeTable.update({
        where: { id: order.tableId },
        data: { status: 'BILL_REQUESTED' },
      });
    }
    this.realtime.orderUpdated(order);
    this.realtime.tableUpdated({ tableId: order.tableId, status: 'BILL_REQUESTED' });
    return order;
  }

  /** Adisyonu baska masaya tasir */
  async moveTable(auth: AuthContext, orderId: string, targetTableId: string) {
    const order = await this.assertOpen(orderId);
    const busy = await this.prisma.order.findFirst({
      where: { tableId: targetTableId, status: 'OPEN' },
    });
    if (busy) throw new ConflictException('Hedef masada acik adisyon var');

    const updated = await this.prisma.$transaction(async (tx) => {
      if (order.tableId) {
        await tx.cafeTable.update({ where: { id: order.tableId }, data: { status: 'EMPTY' } });
      }
      await tx.cafeTable.update({ where: { id: targetTableId }, data: { status: 'OCCUPIED' } });
      return tx.order.update({
        where: { id: orderId },
        data: { tableId: targetTableId, version: { increment: 1 } },
        include: orderInclude,
      });
    });

    await this.audit.record(auth, {
      action: 'order.move_table',
      entity: 'Order',
      entityId: orderId,
      before: { tableId: order.tableId },
      after: { tableId: targetTableId },
    });

    this.realtime.orderUpdated(updated);
    this.realtime.tableUpdated({ tableId: order.tableId, status: 'EMPTY' });
    this.realtime.tableUpdated({ tableId: targetTableId, status: 'OCCUPIED' });
    return updated;
  }

  /** Adisyonu iptal eder (odeme alinmamis olmali) */
  async cancel(auth: AuthContext, orderId: string, reason: string) {
    const order = await this.assertOpen(orderId);
    const paid = await this.prisma.fiscalDocument.count({
      where: { orderId, state: { in: ['COMPLETED', 'IN_PROGRESS', 'OFFLINE'] } },
    });
    if (paid > 0) {
      throw new ConflictException('Odemesi alinmis adisyon iptal edilemez, iade islemi yapin');
    }

    const cancelled = await this.prisma.$transaction(async (tx) => {
      const result = await tx.order.update({
        where: { id: orderId },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
          cancelReason: reason,
          closedById: auth.userId,
        },
        include: orderInclude,
      });
      if (order.tableId) {
        await tx.cafeTable.update({ where: { id: order.tableId }, data: { status: 'EMPTY' } });
      }
      return result;
    });

    await this.audit.record(auth, {
      action: 'order.cancel',
      entity: 'Order',
      entityId: orderId,
      before: { total: order.total, lineCount: order.lines.length },
      after: { reason },
    });

    this.realtime.orderClosed(cancelled);
    this.realtime.tableUpdated({ tableId: order.tableId, status: 'EMPTY' });
    return cancelled;
  }

  // ------------------------------------------------------------- yardimci

  /**
   * Adisyonun butun tutarlarini yeniden hesaplar.
   *
   * Hesap packages/shared icindeki tek fonksiyondan gecer; kasa ekrani,
   * yazarkasa fisi ve raporlar boylece ayni sayiyi gorur.
   */
  async recalculate(tx: Tx, orderId: string) {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { lines: true },
    });
    if (!order) throw new NotFoundException('Adisyon bulunamadi');

    const inputs: PricedLineInput[] = order.lines.map((line) => ({
      id: line.id,
      name: line.name,
      unitPrice: line.unitPrice,
      quantity: Number(line.quantity),
      vatRate: line.vatRate as VatRate,
      discount:
        line.discountType && line.discountValue !== null
          ? ({ type: line.discountType, value: line.discountValue } satisfies DiscountInput)
          : null,
      isTreat: line.isTreat,
      isVoid: line.isVoid,
    }));

    const orderDiscount: DiscountInput | null =
      order.discountType && order.discountValue !== null
        ? { type: order.discountType, value: order.discountValue }
        : null;

    const totals = calculateOrder(inputs, orderDiscount);

    for (const line of totals.lines) {
      await tx.orderLine.update({
        where: { id: line.id },
        data: {
          grossBeforeDiscount: line.grossBeforeDiscount,
          lineDiscount: line.lineDiscount,
          orderDiscountShare: line.orderDiscountShare,
          gross: line.gross,
          net: line.net,
          vat: line.vat,
        },
      });
    }

    return tx.order.update({
      where: { id: orderId },
      data: {
        subtotal: totals.subtotal,
        lineDiscountTotal: totals.lineDiscountTotal,
        orderDiscountTotal: totals.orderDiscountTotal,
        treatTotal: totals.treatTotal,
        netTotal: totals.netTotal,
        vatTotal: totals.vatTotal,
        total: totals.total,
        vatBreakdown: totals.vatBreakdown as unknown as Prisma.InputJsonValue,
        version: { increment: 1 },
      },
    });
  }

  private async assertOpen(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { lines: true },
    });
    if (!order) throw new NotFoundException('Adisyon bulunamadi');
    if (order.status !== 'OPEN') {
      throw new ConflictException(
        order.status === 'PAID' ? 'Adisyonun odemesi alinmis' : 'Adisyon iptal edilmis',
      );
    }
    return order;
  }

  private async assertPermission(auth: AuthContext, permission: Permission): Promise<void> {
    const settings = await this.settings.get();
    const allowed = effectivePermissions({
      role: auth.role,
      deviceType: auth.deviceType,
      managerCanSeeFinance: settings.managerCanSeeFinance,
    });
    if (!allowed.has(permission)) {
      throw new ForbiddenException('Bu islem icin mudur onayi gerekli');
    }
  }

  /** AD-260810-001 bicimli, gun icinde artan numara */
  private async nextOrderCode(tx: Tx): Promise<string> {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const stamp = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    const count = await tx.order.count({ where: { openedAt: { gte: startOfDay } } });
    return `AD-${stamp}-${String(count + 1).padStart(3, '0')}`;
  }
}
