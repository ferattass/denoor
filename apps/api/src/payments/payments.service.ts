import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Prisma, type FiscalDocument, type OkcState } from '@prisma/client';
import { OkcError, OkcErrorCode, type OkcLine, type OkcPaymentPart, type OkcReceipt } from '@denoor/okc';
import { PaymentMethod, formatTRY, sum, type Kurus, type VatRate } from '@denoor/shared';
import { AuditService } from '../common/audit.service';
import type { AuthContext } from '../common/auth.decorators';
import { OkcService } from '../okc/okc.service';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';
import { SettingsService } from '../settings/settings.service';
import { ShiftsService } from '../shifts/shifts.service';

export interface PaymentPartInput {
  method: PaymentMethod;
  amount: Kurus;
  /** Nakitte musterinin verdigi para */
  tendered?: Kurus;
  installments?: number;
}

/**
 * Odeme ve mali fis.
 *
 * En kritik kural: YAZARKASADAN CEVAP GELMEZSE YENIDEN SATIS GONDERILMEZ.
 * Cevapsizlik "fis kesilmedi" demek degildir — fis basilmis ama cevap yolda
 * kaybolmus olabilir. Bu durumda cihaza "bu referansla belge kestin mi?" diye
 * sorulur (recover). Cift mali fis geri alinamayan bir hatadir.
 */
@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly okc: OkcService,
    private readonly shifts: ShiftsService,
    private readonly settings: SettingsService,
    private readonly realtime: RealtimeService,
    private readonly audit: AuditService,
  ) {}

  /** Adisyonun odenmemis bakiyesi */
  async balance(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, total: true, status: true },
    });
    if (!order) throw new NotFoundException('Adisyon bulunamadi');

    const paid = await this.paidAmount(orderId);
    return {
      total: order.total,
      paid,
      due: Math.max(0, order.total - paid),
      status: order.status,
    };
  }

  /**
   * Adisyonun odemesini alir ve mali fisi keser.
   * Parcali odeme desteklenir: yarisi nakit, yarisi kart tek fise girer.
   */
  async payOrder(auth: AuthContext, orderId: string, input: { parts: PaymentPartInput[] }) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { lines: true, table: { select: { id: true, name: true } } },
    });
    if (!order) throw new NotFoundException('Adisyon bulunamadi');
    if (order.status === 'CANCELLED') throw new ConflictException('Adisyon iptal edilmis');
    if (order.status === 'PAID') throw new ConflictException('Adisyonun odemesi zaten alinmis');
    if (order.lines.filter((line) => !line.isVoid).length === 0) {
      throw new BadRequestException('Bos adisyonun odemesi alinamaz');
    }

    const shift = await this.shifts.requireOpen(auth.deviceId);
    const paid = await this.paidAmount(orderId);
    const due = order.total - paid;
    const requested = sum(input.parts.map((part) => part.amount));

    if (requested <= 0) throw new BadRequestException('Odeme tutari sifirdan buyuk olmali');
    if (requested > due) {
      throw new BadRequestException(
        `Odeme tutari kalan bakiyeyi asiyor. Kalan: ${formatTRY(due)}`,
      );
    }

    // Yazarkasaya gidecek satirlar: ikram ve iptaller haric, urun fiyatlariyla.
    // Iskontolar tek kalemde toplanip cihaza "iskonto" olarak bildirilir;
    // boylece cihazin toplami bizim toplamimizla birebir tutar.
    const sellable = order.lines.filter((line) => !line.isVoid && !line.isTreat);
    const okcLines: OkcLine[] = sellable.map((line) => ({
      name: line.name,
      quantity: Number(line.quantity),
      unitPrice: line.unitPrice,
      vatRate: line.vatRate as VatRate,
    }));
    const grossBeforeDiscount = sum(sellable.map((line) => line.grossBeforeDiscount));
    const discountAmount = grossBeforeDiscount - order.total;

    const isFinalPayment = requested === due;
    const footerNotes = [
      order.table ? `Masa: ${order.table.name}` : 'Paket servis',
      `Adisyon: ${order.code}`,
      `Kasiyer: ${auth.userName}`,
    ];

    const document = await this.prisma.$transaction(async (tx) => {
      const created = await tx.fiscalDocument.create({
        data: {
          type: 'SALE',
          clientRef: `SALE-${orderId}-${Date.now()}`,
          orderId,
          total: requested,
          state: 'PENDING',
          createdById: auth.userId,
          deviceId: auth.deviceId,
          shiftId: shift.id,
        },
      });

      await tx.payment.createMany({
        data: input.parts.map((part) => ({
          documentId: created.id,
          orderId,
          method: part.method,
          amount: part.amount,
          tendered: part.tendered ?? null,
          changeGiven:
            part.method === PaymentMethod.CASH && part.tendered
              ? Math.max(0, part.tendered - part.amount)
              : null,
          installments: part.installments ?? null,
          createdById: auth.userId,
          deviceId: auth.deviceId,
          shiftId: shift.id,
        })),
      });

      return created;
    });

    // Parcali odemede fis yalnizca SON odemede kesilir; ara tahsilatlar
    // kasaya girer ama tek mali fis cikar.
    const result = isFinalPayment
      ? await this.runFiscalSale(document, {
          lines: okcLines,
          discountAmount,
          parts: input.parts,
          footerNotes,
        })
      : await this.markPartial(document);

    await this.finalizeOrderPayment(auth, orderId, document.id, result.state, shift.id);

    const receipt = await this.buildReceiptView(orderId, document.id);
    this.realtime.paymentUpdated({ orderId, documentId: document.id, state: result.state });

    return {
      documentId: document.id,
      state: result.state,
      receiptNo: result.receipt?.receiptNo ?? null,
      fiscal: this.okc.isFiscal,
      warning: result.warning ?? null,
      change: input.parts
        .filter((part) => part.method === PaymentMethod.CASH && part.tendered)
        .reduce((total, part) => total + Math.max(0, (part.tendered ?? 0) - part.amount), 0),
      receipt,
    };
  }

  /**
   * Magaza satisinin odemesi.
   *
   * Kafeyle ayni mali belge motorunu kullanir; farki masa yerine sepet
   * olmasi ve odeme tamamlaninca varyant stogunun dusmesidir.
   */
  async paySale(
    auth: AuthContext,
    saleId: string,
    input: { parts: PaymentPartInput[] },
    onCompleted: (shiftId: string) => Promise<unknown>,
  ) {
    const sale = await this.prisma.storeSale.findUnique({
      where: { id: saleId },
      include: { lines: true },
    });
    if (!sale) throw new NotFoundException('Satis bulunamadi');
    if (sale.status === 'PAID') throw new ConflictException('Satisin odemesi zaten alinmis');
    if (sale.lines.length === 0) throw new BadRequestException('Bos satisin odemesi alinamaz');

    const shift = await this.shifts.requireOpen(auth.deviceId);
    const requested = sum(input.parts.map((part) => part.amount));
    if (requested !== sale.total) {
      throw new BadRequestException(
        `Odeme tutari satis tutariyla ayni olmali. Tutar: ${formatTRY(sale.total)}`,
      );
    }

    const okcLines: OkcLine[] = sale.lines.map((line) => ({
      name: `${line.name} ${line.size ?? ''} ${line.color ?? ''}`.trim(),
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      vatRate: line.vatRate as VatRate,
      ...(line.barcode ? { barcode: line.barcode } : {}),
    }));
    const grossBeforeDiscount = sum(sale.lines.map((line) => line.grossBeforeDiscount));

    const document = await this.prisma.$transaction(async (tx) => {
      const created = await tx.fiscalDocument.create({
        data: {
          type: 'SALE',
          clientRef: `STORE-${saleId}-${Date.now()}`,
          storeSaleId: saleId,
          total: requested,
          state: 'PENDING',
          createdById: auth.userId,
          deviceId: auth.deviceId,
          shiftId: shift.id,
        },
      });
      await tx.payment.createMany({
        data: input.parts.map((part) => ({
          documentId: created.id,
          storeSaleId: saleId,
          method: part.method,
          amount: part.amount,
          tendered: part.tendered ?? null,
          changeGiven:
            part.method === PaymentMethod.CASH && part.tendered
              ? Math.max(0, part.tendered - part.amount)
              : null,
          installments: part.installments ?? null,
          createdById: auth.userId,
          deviceId: auth.deviceId,
          shiftId: shift.id,
        })),
      });
      return created;
    });

    const result = await this.runFiscalSale(document, {
      lines: okcLines,
      discountAmount: grossBeforeDiscount - sale.total,
      parts: input.parts,
      footerNotes: [`Satis: ${sale.code}`, `Kasiyer: ${auth.userName}`],
    });

    // Fis kesildi (ya da cevrimdisi kaydedildi): stok duser, satis kapanir.
    await onCompleted(shift.id);

    const cashTotal = sum(
      input.parts.filter((part) => part.method === PaymentMethod.CASH).map((part) => part.amount),
    );
    if (cashTotal > 0) {
      await this.prisma.cashMovement.create({
        data: {
          shiftId: shift.id,
          type: 'SALE',
          amount: cashTotal,
          reason: `Magaza satisi ${sale.code}`,
          createdById: auth.userId,
        },
      });
      await this.okc.openDrawer().catch(() => undefined);
    }

    await this.audit.record(auth, {
      action: 'store.payment',
      entity: 'StoreSale',
      entityId: saleId,
      after: { documentId: document.id, state: result.state, total: requested },
    });
    this.realtime.paymentUpdated({ saleId, documentId: document.id, state: result.state });

    return {
      documentId: document.id,
      state: result.state,
      receiptNo: result.receipt?.receiptNo ?? null,
      fiscal: this.okc.isFiscal,
      warning: result.warning ?? null,
      change: input.parts
        .filter((part) => part.method === PaymentMethod.CASH && part.tendered)
        .reduce((total, part) => total + Math.max(0, (part.tendered ?? 0) - part.amount), 0),
    };
  }

  /**
   * Yazarkasaya satis gonderir ve sonucu belgeye isler.
   * Hicbir dalda istisna disari sizmaz: kasiyer her durumda ne oldugunu gorur.
   */
  private async runFiscalSale(
    document: FiscalDocument,
    payload: {
      lines: OkcLine[];
      discountAmount: Kurus;
      parts: PaymentPartInput[];
      footerNotes: string[];
    },
  ): Promise<{ state: OkcState; receipt?: OkcReceipt; warning?: string }> {
    const settings = await this.settings.get();
    const okcParts: OkcPaymentPart[] = payload.parts.map((part) => ({
      method: part.method,
      amount: part.amount,
      ...(part.installments ? { installments: part.installments } : {}),
    }));

    await this.prisma.fiscalDocument.update({
      where: { id: document.id },
      data: { state: 'IN_PROGRESS' },
    });

    try {
      const receipt = await this.okc.sale({
        clientRef: document.clientRef,
        lines: payload.lines,
        ...(payload.discountAmount > 0
          ? { discount: { type: 'AMOUNT' as const, value: payload.discountAmount, description: 'Iskonto' } }
          : {}),
        payments: okcParts,
        footerNotes: [...payload.footerNotes, ...settings.receiptFooter],
      });

      await this.saveReceipt(document.id, receipt, 'COMPLETED');
      return { state: 'COMPLETED', receipt };
    } catch (error) {
      return this.handleSaleFailure(document, error, settings.allowOfflineSales);
    }
  }

  /**
   * Satis hatasini sinifına gore cozer.
   *  - Cevapsizlik  -> kurtarma sorgusu
   *  - Baglanti yok -> (izin varsa) fissiz kaydet
   *  - Diger        -> basarisiz
   */
  private async handleSaleFailure(
    document: FiscalDocument,
    error: unknown,
    allowOffline: boolean,
  ): Promise<{ state: OkcState; receipt?: OkcReceipt; warning?: string }> {
    const okcError = error instanceof OkcError ? error : null;

    if (okcError?.indeterminate) {
      this.logger.warn(`Yazarkasa cevapsiz kaldi, kurtarma deneniyor: ${document.clientRef}`);
      const recovered = await this.tryRecover(document);
      if (recovered) {
        return {
          state: 'COMPLETED',
          receipt: recovered,
          warning: 'Cihaz cevap vermedi ama fis basilmis. Fis numarasi kaydedildi.',
        };
      }
      await this.prisma.fiscalDocument.update({
        where: { id: document.id },
        data: {
          state: 'FAILED',
          error: 'Cihaz cevap vermedi; belge bulunamadi. Fis KESILMEDI.',
        },
      });
      throw new ServiceUnavailableException(
        'Yazarkasa cevap vermedi ve fis kesilmedi. Odeme kaydedilmedi, tekrar deneyin.',
      );
    }

    if (okcError?.code === OkcErrorCode.NOT_CONNECTED) {
      if (!allowOffline) {
        await this.prisma.fiscalDocument.update({
          where: { id: document.id },
          data: { state: 'FAILED', error: okcError.userMessage },
        });
        throw new ServiceUnavailableException(okcError.userMessage);
      }
      // Kafe durmasin: tahsilat kaydedilir, fis cihaz gelince kesilir.
      await this.prisma.fiscalDocument.update({
        where: { id: document.id },
        data: { state: 'OFFLINE', error: okcError.userMessage },
      });
      this.logger.warn(`Fissiz satis kaydedildi: ${document.clientRef}`);
      return {
        state: 'OFFLINE',
        warning: 'Yazarkasa cevrimdisi. Odeme alindi, mali fis cihaz baglaninca kesilecek.',
      };
    }

    const message = okcError?.userMessage ?? (error as Error).message;
    await this.prisma.fiscalDocument.update({
      where: { id: document.id },
      data: { state: 'FAILED', error: message },
    });
    throw new ServiceUnavailableException(message);
  }

  /** Ara tahsilat: kasaya girer, mali fis sonraki odemede kesilir */
  private async markPartial(
    document: FiscalDocument,
  ): Promise<{ state: OkcState; receipt?: OkcReceipt; warning: string }> {
    await this.prisma.fiscalDocument.update({
      where: { id: document.id },
      data: { state: 'PENDING', error: null },
    });
    return {
      state: 'PENDING',
      warning: 'Parcali tahsilat alindi. Mali fis, bakiye kapaninca kesilecek.',
    };
  }

  /** Cihazda belge var mi diye sorar; varsa kaydeder */
  private async tryRecover(document: FiscalDocument): Promise<OkcReceipt | null> {
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        const recovery = await this.okc.recover(document.clientRef);
        await this.prisma.fiscalDocument.update({
          where: { id: document.id },
          data: { recoveryAttempts: { increment: 1 } },
        });
        if (recovery.found) {
          await this.saveReceipt(document.id, recovery.receipt, 'COMPLETED');
          return recovery.receipt;
        }
        return null;
      } catch (error) {
        this.logger.warn(`Kurtarma denemesi ${attempt} basarisiz: ${(error as Error).message}`);
        await new Promise((resolve) => setTimeout(resolve, 1_000 * attempt));
      }
    }
    return null;
  }

  private async saveReceipt(documentId: string, receipt: OkcReceipt, state: OkcState) {
    return this.prisma.fiscalDocument.update({
      where: { id: documentId },
      data: {
        state,
        receiptNo: receipt.receiptNo,
        zNo: receipt.zNo,
        ekuNo: receipt.ekuNo ?? null,
        deviceSerial: receipt.deviceSerial,
        printedAt: receipt.printedAt,
        raw: receipt as unknown as Prisma.InputJsonValue,
        error: null,
      },
    });
  }

  /**
   * Odeme tamamlandiysa adisyonu kapatir, masayi bosaltir ve nakit ise
   * kasa hareketini yazar.
   */
  private async finalizeOrderPayment(
    auth: AuthContext,
    orderId: string,
    documentId: string,
    state: OkcState,
    shiftId: string,
  ): Promise<void> {
    // Fis kesilmediyse (FAILED) adisyon acik kalir.
    if (state === 'FAILED') return;

    const [order, paid] = await Promise.all([
      this.prisma.order.findUnique({ where: { id: orderId }, select: { total: true, tableId: true } }),
      this.paidAmount(orderId),
    ]);
    if (!order) return;

    const cashPayments = await this.prisma.payment.findMany({
      where: { documentId, method: PaymentMethod.CASH },
    });
    const cashTotal = sum(cashPayments.map((payment) => payment.amount));

    await this.prisma.$transaction(async (tx) => {
      if (cashTotal > 0) {
        await tx.cashMovement.create({
          data: {
            shiftId,
            type: 'SALE',
            amount: cashTotal,
            reason: 'Nakit satis',
            createdById: auth.userId,
          },
        });
      }

      if (paid >= order.total) {
        await tx.order.update({
          where: { id: orderId },
          data: {
            status: 'PAID',
            closedAt: new Date(),
            closedById: auth.userId,
            shiftId,
          },
        });
        if (order.tableId) {
          await tx.cafeTable.update({
            where: { id: order.tableId },
            data: { status: 'EMPTY' },
          });
        }
      }
    });

    if (paid >= order.total) {
      const closed = await this.prisma.order.findUnique({
        where: { id: orderId },
        include: { table: true },
      });
      this.realtime.orderClosed(closed);
      this.realtime.tableUpdated({ tableId: order.tableId, status: 'EMPTY' });
    }

    if (cashTotal > 0) {
      await this.okc.openDrawer().catch(() => undefined);
    }

    await this.audit.record(auth, {
      action: 'payment.take',
      entity: 'Order',
      entityId: orderId,
      after: { documentId, state, paid },
    });
  }

  /** Fis ciktisi icin gereken her sey — yazici bunu basar */
  async buildReceiptView(orderId: string, documentId?: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        lines: { where: { isVoid: false } },
        table: { select: { name: true } },
        payments: true,
        documents: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!order) throw new NotFoundException('Adisyon bulunamadi');

    const settings = await this.settings.get();
    const document = documentId
      ? order.documents.find((doc) => doc.id === documentId)
      : order.documents[0];

    return {
      businessName: settings.businessName,
      orderCode: order.code,
      tableName: order.table?.name ?? 'Paket',
      openedAt: order.openedAt,
      closedAt: order.closedAt,
      lines: order.lines.map((line) => ({
        name: line.name,
        quantity: Number(line.quantity),
        unitPrice: line.unitPrice,
        gross: line.gross,
        isTreat: line.isTreat,
      })),
      subtotal: order.subtotal,
      discountTotal: order.lineDiscountTotal + order.orderDiscountTotal,
      treatTotal: order.treatTotal,
      total: order.total,
      vatBreakdown: order.vatBreakdown,
      payments: order.payments.map((payment) => ({
        method: payment.method,
        amount: payment.amount,
        tendered: payment.tendered,
        changeGiven: payment.changeGiven,
      })),
      fiscal: document
        ? {
            state: document.state,
            receiptNo: document.receiptNo,
            zNo: document.zNo,
            printedAt: document.printedAt,
            deviceSerial: document.deviceSerial,
          }
        : null,
      footer: settings.receiptFooter,
      /** mock surucude fis MALI DEGILDIR — arayuz bunu acikca yazar */
      isFiscalDevice: this.okc.isFiscal,
    };
  }

  /**
   * Iade.
   * Iade de mali bir belgedir; yazarkasadan iade fisi cikar.
   */
  async refund(
    auth: AuthContext,
    input: { orderId: string; amount: Kurus; method: PaymentMethod; reason: string },
  ) {
    const shift = await this.shifts.requireOpen(auth.deviceId);
    const order = await this.prisma.order.findUnique({
      where: { id: input.orderId },
      include: { lines: { where: { isVoid: false, isTreat: false } }, documents: true },
    });
    if (!order) throw new NotFoundException('Adisyon bulunamadi');

    const original = order.documents.find((doc) => doc.state === 'COMPLETED');
    const paid = await this.paidAmount(order.id);
    const alreadyRefunded = await this.prisma.refund.aggregate({
      where: { document: { orderId: order.id } },
      _sum: { amount: true },
    });
    const refundable = paid - (alreadyRefunded._sum.amount ?? 0);
    if (input.amount > refundable) {
      throw new BadRequestException(`Iade edilebilir tutar: ${formatTRY(refundable)}`);
    }

    const document = await this.prisma.fiscalDocument.create({
      data: {
        type: 'REFUND',
        clientRef: `REFUND-${order.id}-${Date.now()}`,
        orderId: order.id,
        total: -input.amount,
        state: 'PENDING',
        createdById: auth.userId,
        deviceId: auth.deviceId,
        shiftId: shift.id,
      },
    });

    try {
      const receipt = await this.okc.refund({
        clientRef: document.clientRef,
        originalReceiptNo: original?.receiptNo ?? 'BILINMIYOR',
        ...(original?.zNo ? { originalZNo: original.zNo } : {}),
        lines: order.lines.map((line) => ({
          name: line.name,
          quantity: Number(line.quantity),
          unitPrice: line.unitPrice,
          vatRate: line.vatRate as VatRate,
        })),
        payments: [{ method: input.method, amount: input.amount }],
        reason: input.reason,
      });
      await this.saveReceipt(document.id, receipt, 'COMPLETED');
    } catch (error) {
      const message = error instanceof OkcError ? error.userMessage : (error as Error).message;
      await this.prisma.fiscalDocument.update({
        where: { id: document.id },
        data: { state: 'FAILED', error: message },
      });
      throw new ServiceUnavailableException(message);
    }

    const refund = await this.prisma.$transaction(async (tx) => {
      const created = await tx.refund.create({
        data: {
          documentId: document.id,
          amount: input.amount,
          method: input.method,
          reason: input.reason,
          createdById: auth.userId,
          shiftId: shift.id,
        },
      });
      if (input.method === PaymentMethod.CASH) {
        await tx.cashMovement.create({
          data: {
            shiftId: shift.id,
            type: 'REFUND',
            amount: -input.amount,
            reason: `Iade: ${input.reason}`,
            createdById: auth.userId,
          },
        });
      }
      return created;
    });

    await this.audit.record(auth, {
      action: 'payment.refund',
      entity: 'Order',
      entityId: order.id,
      after: { amount: input.amount, method: input.method, reason: input.reason },
    });
    this.realtime.paymentUpdated({ orderId: order.id, refundId: refund.id });
    return refund;
  }

  /** Yazarkasa cevrimdisiyken alinmis, fisi bekleyen odemeler */
  pendingFiscalDocuments() {
    return this.prisma.fiscalDocument.findMany({
      where: { state: { in: ['OFFLINE', 'IN_PROGRESS', 'PENDING'] } },
      orderBy: { createdAt: 'asc' },
      include: {
        order: { select: { code: true, total: true } },
        createdBy: { select: { name: true } },
        payments: { select: { method: true, amount: true } },
      },
    });
  }

  /**
   * Askida kalmis belgeleri cozmeye calisir.
   * Sunucu yeniden baslatildiginda ve elle tetiklendiginde calisir.
   */
  async resolvePending(): Promise<{ checked: number; recovered: number }> {
    const stuck = await this.prisma.fiscalDocument.findMany({
      where: { state: 'IN_PROGRESS' },
      orderBy: { createdAt: 'asc' },
      take: 50,
    });

    let recovered = 0;
    for (const document of stuck) {
      const receipt = await this.tryRecover(document);
      if (receipt) {
        recovered += 1;
        this.logger.log(`Askida kalan belge kurtarildi: ${document.clientRef}`);
      } else {
        await this.prisma.fiscalDocument.update({
          where: { id: document.id },
          data: { state: 'FAILED', error: 'Kurtarma sonucu: belge cihazda bulunamadi' },
        });
      }
    }
    return { checked: stuck.length, recovered };
  }

  /** Tamamlanmis odemelerin toplami (iadeler dusulmez) */
  private async paidAmount(orderId: string): Promise<Kurus> {
    const result = await this.prisma.payment.aggregate({
      where: {
        orderId,
        document: { state: { in: ['COMPLETED', 'OFFLINE', 'PENDING'] } },
      },
      _sum: { amount: true },
    });
    return result._sum.amount ?? 0;
  }
}
