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
import { ACCOUNT_DISCOUNT_PREFIX, AccountsService } from '../accounts/accounts.service';
import { AuditService } from '../common/audit.service';
import type { AuthContext } from '../common/auth.decorators';
import { nextDailyCode } from '../common/daily-code';
import { InventoryService } from '../inventory/inventory.service';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';
import { SettingsService } from '../settings/settings.service';

type Tx = Prisma.TransactionClient;

const masaSirasi = new Intl.Collator('tr', { numeric: true, sensitivity: 'base' });

const orderInclude = {
  lines: { orderBy: { createdAt: 'asc' } },
  table: { select: { id: true, name: true, areaId: true } },
  openedBy: { select: { id: true, name: true } },
  account: { select: { id: true, name: true, discountPercent: true } },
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
    private readonly accounts: AccountsService,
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
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        include: {
          tables: { where: { active: true } },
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
      // Dogal siralama: B2, B10'dan once gelsin (alfabetik siralama tersini yapar)
      tables: [...area.tables].sort((a, b) => masaSirasi.compare(a.name, b.name)).map((table) => ({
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
          outletId: auth.outletId,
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
            outletId: auth.outletId,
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
    // Iskonto sinirsiz (isletme karari): tutari asan iskonto zaten tutara esitlenir
    await this.assertOpen(orderId);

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
   * Adisyona cari hesap secer (null: kaldirir).
   *
   * Hesabin ozel iskontosu adisyon geneli iskonto olarak uygulanir ve sebebi
   * "Cari: <ad>" yazilir; hesap kaldirilinca yalnizca bu iskonto duser, elle
   * verilmis iskontoya dokunulmaz. Odeme alinmaya baslanmis adisyonda hesap
   * degismez: toplam degisirse alinmis tahsilatla fis tutmaz.
   */
  async setAccount(auth: AuthContext, orderId: string, accountId: string | null) {
    const order = await this.assertOpen(orderId);
    await this.assertNotPaid(orderId, order.code);

    const account = accountId ? await this.accounts.discountFor(accountId) : null;
    const accountDiscount = order.discountReason?.startsWith(ACCOUNT_DISCOUNT_PREFIX) ?? false;
    const discount =
      account && account.discountPercent > 0
        ? {
            discountType: 'PERCENT' as const,
            discountValue: account.discountPercent,
            discountReason: `${ACCOUNT_DISCOUNT_PREFIX}${account.name}`,
          }
        : accountDiscount
          ? { discountType: null, discountValue: null, discountReason: null }
          : {};

    await this.prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: orderId },
        data: { accountId: account?.id ?? null, ...discount },
      });
      await this.recalculate(tx, orderId);
    });

    await this.audit.record(auth, {
      action: 'order.account',
      entity: 'Order',
      entityId: orderId,
      before: { accountId: order.accountId },
      after: { accountId: account?.id ?? null, discountPercent: account?.discountPercent ?? 0 },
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

  /**
   * Adisyonu baska masaya tasir.
   *
   * Musteri yer degistirdiginde kullanilir. Hedef masa doluysa reddedilir;
   * iki adisyonun ayni masada gorunmesi masa planini yalan soyler hale
   * getirir ve kasiyer yanlis hesabi tahsil eder.
   */
  async moveTable(auth: AuthContext, orderId: string, targetTableId: string) {
    const order = await this.assertOpen(orderId);
    if (order.tableId === targetTableId) {
      throw new BadRequestException('Adisyon zaten bu masada');
    }

    const target = await this.assertUsableTable(auth, targetTableId);
    const busy = await this.prisma.order.findFirst({
      where: { tableId: targetTableId, status: 'OPEN' },
      select: { code: true },
    });
    if (busy) {
      throw new ConflictException(
        `Hedef masada acik adisyon var (${busy.code}). Tasimak yerine birlestirin.`,
      );
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (order.tableId) {
        await tx.cafeTable.update({ where: { id: order.tableId }, data: { status: 'EMPTY' } });
      }
      await tx.cafeTable.update({ where: { id: targetTableId }, data: { status: 'OCCUPIED' } });
      return tx.order.update({
        where: { id: orderId },
        data: {
          tableId: targetTableId,
          // Paket adisyon masaya oturtulduysa artik paket servis degildir
          takeaway: false,
          version: { increment: 1 },
        },
        include: orderInclude,
      });
    });

    await this.audit.record(auth, {
      action: 'order.move_table',
      entity: 'Order',
      entityId: orderId,
      before: { tableId: order.tableId },
      after: { tableId: targetTableId, tableName: target.name },
    });

    this.realtime.orderUpdated(updated);
    this.realtime.tableUpdated({ tableId: order.tableId, status: 'EMPTY' });
    this.realtime.tableUpdated({ tableId: targetTableId, status: 'OCCUPIED' });
    return updated;
  }

  /**
   * Iki acik adisyonu tek adisyonda toplar.
   *
   * "Yan masaya gectiler, hesap tek olsun" durumu. Kaynak adisyonun kalemleri
   * hedefe tasinir, kaynak iptal edilir ve masasi bosalir.
   *
   * Odeme alinmis adisyon birlestirilemez: tahsilat belgeye ve adisyona
   * baglidir; kalemleri baska adisyona tasimak o tahsilatin karsiligini
   * ortadan kaldirir ve mali fis ile adisyon birbirini tutmaz. Kismi tahsilat
   * da odemedir — o da reddedilir.
   */
  async mergeOrders(auth: AuthContext, sourceOrderId: string, targetOrderId: string) {
    if (sourceOrderId === targetOrderId) {
      throw new BadRequestException('Adisyon kendisiyle birlestirilemez');
    }

    const [source, target] = await Promise.all([
      this.assertOpen(sourceOrderId),
      this.assertOpen(targetOrderId),
    ]);

    // Birim siniri: baska birimin masasindaki adisyon birlestirilemez.
    // Satis, kasa ve stok birime yazilir; kalemleri birim disina tasimak
    // iki birimin cirosunu birbirine karistirir.
    if (source.outletId !== target.outletId || target.outletId !== auth.outletId) {
      throw new BadRequestException('Yalnizca ayni birimdeki adisyonlar birlestirilebilir');
    }

    await Promise.all([
      this.assertNotPaid(sourceOrderId, source.code),
      this.assertNotPaid(targetOrderId, target.code),
    ]);

    // Kaynaktaki adisyon geneli iskontosu hedefe tasinamaz: hedefin kendi
    // iskontosu olabilir ve iki iskonto tek adisyonda birlestirilemez.
    // Sessizce dusurulurse musteri hak ettiginden fazlasini oder.
    if (source.discountType && source.discountValue !== null) {
      throw new ConflictException(
        `${source.code} uzerinde iskonto var. Once iskontoyu kaldirin, birlestirdikten sonra tekrar uygulayin.`,
      );
    }

    const moving = source.lines.filter((line) => !line.isVoid);
    if (moving.length === 0) {
      throw new BadRequestException('Kaynak adisyonda tasinacak kalem yok');
    }

    await this.prisma.$transaction(async (tx) => {
      // Iptal satirlari kaynakta kalir: onlar kaynagin gecmisidir, hedefin
      // fisinde gorunmemeli. Hesaba zaten girmiyorlar.
      await tx.orderLine.updateMany({
        where: { orderId: sourceOrderId, isVoid: false },
        data: { orderId: targetOrderId },
      });

      await tx.order.update({
        where: { id: sourceOrderId },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
          cancelReason: `${target.code} ile birlestirildi`,
          closedById: auth.userId,
        },
      });

      // Kisi sayilari toplanir; esit bolme bunu varsayilan olarak kullanir.
      await tx.order.update({
        where: { id: targetOrderId },
        data: { guestCount: Math.min(50, target.guestCount + source.guestCount) },
      });

      if (source.tableId) {
        await tx.cafeTable.update({ where: { id: source.tableId }, data: { status: 'EMPTY' } });
      }

      // Toplamlar tek yerden (packages/shared/pricing) yeniden hesaplanir:
      // kaynak sifirlanir, hedef buyur.
      await this.recalculate(tx, sourceOrderId);
      await this.recalculate(tx, targetOrderId);
    });

    await this.audit.record(auth, {
      action: 'order.merge',
      entity: 'Order',
      entityId: targetOrderId,
      before: {
        sourceCode: source.code,
        sourceTotal: source.total,
        targetTotal: target.total,
        movedLines: moving.length,
      },
      after: { sourceOrderId, targetOrderId, targetCode: target.code },
    });

    const [merged, cancelled] = await Promise.all([this.get(targetOrderId), this.get(sourceOrderId)]);

    this.realtime.orderUpdated(merged);
    this.realtime.orderClosed(cancelled);
    this.realtime.tableUpdated({ tableId: source.tableId, status: 'EMPTY' });
    this.realtime.tableUpdated({ tableId: target.tableId, status: 'OCCUPIED' });
    this.realtime.kitchenUpdated({ orderId: targetOrderId });

    return { order: merged, mergedFrom: source.code, movedLines: moving.length };
  }

  /**
   * Adisyonu iptal eder (odeme alinmamis olmali).
   *
   * Aktif kalemi olmayan (bos) adisyonlarda sebep opsiyoneldir —
   * kasiyer masayi yanlis actiysa neden sorup isini yavaslatmaya gerek yok.
   * Kalem varsa sebep zorunludur: denetimde neden iptal edildigi gorunmeli.
   */
  async cancel(auth: AuthContext, orderId: string, reason: string) {
    const order = await this.assertOpen(orderId);

    const activeLines = order.lines.filter((line) => !line.isVoid);
    if (activeLines.length > 0 && reason.trim().length < 2) {
      throw new BadRequestException('Kalemi olan adisyonun iptali icin sebep yazilmali');
    }

    const paid = await this.prisma.fiscalDocument.count({
      where: { orderId, state: { in: ['COMPLETED', 'IN_PROGRESS', 'OFFLINE'] } },
    });
    if (paid > 0) {
      throw new ConflictException('Odemesi alinmis adisyon iptal edilemez, iade islemi yapin');
    }

    const cancelReason = activeLines.length === 0 ? 'Bos adisyon kapatildi' : reason;

    const cancelled = await this.prisma.$transaction(async (tx) => {
      const result = await tx.order.update({
        where: { id: orderId },
        data: {
          status: 'CANCELLED',
          cancelledAt: new Date(),
          cancelReason,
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
      after: { reason: cancelReason },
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

  /**
   * Hedef masanin gercekten kullanilabilir oldugunu dogrular.
   *
   * Isletme siniri sorgu katmaninda otomatik uygulanir ama BIRIM siniri
   * uygulanmaz: ayni isletmenin magaza birimindeki bir masaya kafe
   * adisyonu tasinabilirdi. Birim kontrolu bu yuzden elle yapilir.
   */
  private async assertUsableTable(auth: AuthContext, tableId: string) {
    const table = await this.prisma.cafeTable.findUnique({
      where: { id: tableId },
      select: { id: true, name: true, outletId: true, active: true },
    });
    if (!table) throw new NotFoundException('Masa bulunamadi');
    if (!table.active) throw new BadRequestException('Masa pasif durumda');
    if (table.outletId !== auth.outletId) {
      throw new BadRequestException('Baska birimin masasi secilemez');
    }
    return table;
  }

  /**
   * Adisyona tahsilat yapilmadigini dogrular.
   *
   * FAILED disindaki her belge para demektir: PENDING kismi tahsilat,
   * OFFLINE fissiz alinmis tahsilat, IN_PROGRESS ise sonucu belirsiz —
   * cihaz fis basmis olabilir. Ucu de birlestirmeyi engeller.
   */
  private async assertNotPaid(orderId: string, code: string): Promise<void> {
    const documents = await this.prisma.fiscalDocument.count({
      where: { orderId, state: { not: 'FAILED' } },
    });
    if (documents > 0) {
      throw new ConflictException(
        `${code} icin odeme alinmis. Odemesi olan adisyon birlestirilemez.`,
      );
    }
  }

  private async assertPermission(auth: AuthContext, permission: Permission): Promise<void> {
    const allowed = effectivePermissions({
      role: auth.role,
      deviceType: auth.deviceType,
    });
    if (!allowed.has(permission)) {
      throw new ForbiddenException(`Bu islem bu cihazda yapilamaz (${auth.role})`);
    }
  }

  /** AD-260810-001 bicimli, gun icinde artan numara */
  private async nextOrderCode(tx: Tx): Promise<string> {
    return nextDailyCode('AD', (since) =>
      tx.order.count({ where: { openedAt: { gte: since } } }),
    );
  }
}
