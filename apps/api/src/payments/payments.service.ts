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
import { AccountsService } from '../accounts/accounts.service';
import { AuditService } from '../common/audit.service';
import { settledDocumentFilter } from '../common/payment-states';
import type { AuthContext } from '../common/auth.decorators';
import { OkcService } from '../okc/okc.service';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';
import { SettingsService } from '../settings/settings.service';
import { ShiftsService } from '../shifts/shifts.service';
import { FiscalDocumentService } from './fiscal-document.service';
import { MAX_SPLIT_PEOPLE, splitByLines, splitEqually } from './split';

export interface PaymentPartInput {
  method: PaymentMethod;
  amount: Kurus;
  /** Nakitte musterinin verdigi para */
  tendered?: Kurus;
  installments?: number;
}

/**
 * Hesap bolme bicimi.
 *
 * Bu, `payOrder`'daki `parts` ile KARISTIRILMAMALI: oradaki parcalar tek bir
 * odemenin farkli YONTEMLERIDIR (yarisi nakit, yarisi kart). Buradaki bolme
 * ise KISI bazlidir — ayni adisyonu birden fazla kisi ayri ayri oder, her
 * biri kendi tahsilatini yapar, mali fis en sonda bir kez kesilir.
 */
export type SplitInput =
  /** Esit bolme: `people` kisiye bolunur, `share` kacinci parcanin odendigi (1'den baslar) */
  | { mode: 'EQUAL'; people: number; share: number }
  /** Kalem bazli bolme: secilen kalemler alt hesaba ayrilir, kalani adisyonda kalir */
  | { mode: 'LINES'; lineIds: string[]; quantities?: Record<string, number> };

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
    private readonly fiscal: FiscalDocumentService,
    private readonly shifts: ShiftsService,
    private readonly settings: SettingsService,
    private readonly realtime: RealtimeService,
    private readonly audit: AuditService,
    private readonly accounts: AccountsService,
  ) {}

  /** Odeme parcalarindan cariye yazilacak kisim */
  private accountPart(parts: readonly PaymentPartInput[]): Kurus {
    return sum(parts.filter((part) => part.method === PaymentMethod.ACCOUNT).map((part) => part.amount));
  }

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
    // Cariye yazilacaksa hesap ve borc siniri FIS KESILMEDEN once dogrulanir
    const toAccount = this.accountPart(input.parts);
    if (toAccount > 0) await this.accounts.assertChargeable(order.accountId, toAccount);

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
          outletId: auth.outletId,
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
          outletId: auth.outletId,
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
    // kasaya girer ama tek mali fis cikar. Fis adisyonun TAMAMINI kapsadigi
    // icin cihaza son tahsilat degil, adisyona yapilmis butun odemeler
    // bildirilir (bkz. fiscalPartsFor).
    let result: { state: OkcState; receipt?: OkcReceipt; warning?: string };
    if (isFinalPayment) {
      const fiscalParts = await this.fiscalPartsFor(orderId, input.parts);
      await this.assertFiscalPartsCover(document, fiscalParts, order.total);
      result = await this.fiscal.runSale(document, {
        lines: okcLines,
        discountAmount,
        payments: fiscalParts,
        footerNotes,
      });
    } else {
      result = await this.fiscal.markPartial(document);
    }

    await this.finalizeOrderPayment(auth, orderId, document.id, result.state, shift.id);

    const receipt = await this.buildReceiptView(orderId, document.id);
    this.realtime.paymentUpdated({ orderId, documentId: document.id, state: result.state });

    return {
      documentId: document.id,
      state: result.state,
      receiptNo: result.receipt?.receiptNo ?? null,
      fiscal: await this.okc.isFiscal(),
      warning: result.warning ?? null,
      change: input.parts
        .filter((part) => part.method === PaymentMethod.CASH && part.tendered)
        .reduce((total, part) => total + Math.max(0, (part.tendered ?? 0) - part.amount), 0),
      receipt,
    };
  }

  // --------------------------------------------------------- hesap bolme

  /**
   * Esit bolme onizlemesi.
   *
   * Kasiyer parcalari odemeye baslamadan gorur.
   *
   * Parcalar adisyonun TOPLAMI uzerinden hesaplanir, kalan bakiye uzerinden
   * degil. Sebep: `paySplit` tutari her cagrida yeniden hesaplar; hesap
   * kalan bakiyeye dayansaydi ilk parca odendikten sonra bakiye kuculdugu
   * icin kalan parcalarin tutari da degisir, ekranda gosterilen ile tahsil
   * edilen tutmazdi. Toplam ise odeme boyunca sabittir.
   *
   * Bunun bilinen siniri: hesap bolunmeden once normal (bolunmemis) kismi
   * tahsilat yapildiysa son parca kalandan buyuk kalir ve reddedilir;
   * kasiyer kalani tek hesap olarak tahsil eder.
   */
  async equalSplitPlan(orderId: string, people: number) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, total: true, status: true, guestCount: true },
    });
    if (!order) throw new NotFoundException('Adisyon bulunamadi');
    if (people < 1 || people > MAX_SPLIT_PEOPLE) {
      throw new BadRequestException(`Kisi sayisi 1 ile ${MAX_SPLIT_PEOPLE} arasinda olmali`);
    }

    const paid = await this.paidAmount(orderId);
    const parts = splitEqually(order.total, people);

    return {
      mode: 'EQUAL' as const,
      people,
      total: order.total,
      paid,
      due: Math.max(0, order.total - paid),
      /** Parcalarin toplami her zaman `total` eder — bkz. split.test.ts */
      parts: parts.map((amount, index) => ({ share: index + 1, amount })),
    };
  }

  /**
   * Bolunmus hesabin bir parcasini tahsil eder.
   *
   * Tutari SUNUCU hesaplar; istemciden tutar kabul edilmez. Aksi halde
   * ekrandaki bir yuvarlama hatasi ya da elle degistirilmis istek dogrudan
   * mali kayda girerdi.
   *
   * Tahsilat, mevcut `payOrder` akisindan gecer: ara parcalar belgeyi
   * PENDING birakir, son parca odenince mali fis adisyonun tamami icin bir
   * kez kesilir. Cift fis korumasi (clientRef) aynen calisir.
   */
  async paySplit(
    auth: AuthContext,
    orderId: string,
    input:
      | {
          split: SplitInput;
          method: PaymentMethod;
          tendered?: Kurus;
          installments?: number;
        }
      | { split: SplitInput; parts: PaymentPartInput[] },
  ) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        code: true,
        total: true,
        status: true,
        lines: { select: { id: true, gross: true, isVoid: true, isTreat: true, quantity: true } },
      },
    });
    if (!order) throw new NotFoundException('Adisyon bulunamadi');
    if (order.status === 'CANCELLED') throw new ConflictException('Adisyon iptal edilmis');
    if (order.status === 'PAID') throw new ConflictException('Adisyonun odemesi zaten alinmis');

    const resolved = this.resolveSplitAmount(
      order.total,
      order.lines.map((line) => ({ ...line, quantity: Number(line.quantity) })),
      input.split,
    );
    const { detail } = resolved;
    // Adet adet odemede kurus artiklari kalani bir iki kurus asabilir; son
    // odeyen kalan bakiyeyi oder, adisyon toplami hic asilmaz.
    const amount = Math.min(resolved.amount, order.total - (await this.paidAmount(orderId)));
    if (amount <= 0) {
      throw new BadRequestException('Bolunen parcanin tutari sifirdan buyuk olmali');
    }

    const parts: PaymentPartInput[] =
      'parts' in input
        ? input.parts
        : [
            {
              method: input.method,
              amount,
              ...(input.tendered ? { tendered: input.tendered } : {}),
              ...(input.installments ? { installments: input.installments } : {}),
            },
          ];

    // Bolunecek payin tutari istemciden gelmez; ancak pay kendi icinde birden
    // fazla yonteme ayrildiginda satir tutarlari gelir. Bunlarin toplami
    // sunucunun hesapladigi payla ayni degilse tahsilat kesinlikle baslamaz.
    const partsTotal = sum(parts.map((part) => part.amount));
    if (partsTotal !== amount) {
      throw new BadRequestException(
        `Odeme yontemlerinin toplami bolunen payla ayni olmali. Pay: ${formatTRY(amount)}`,
      );
    }

    const result = await this.payOrder(auth, orderId, {
      parts,
    });

    // Denetim kaydi tahsilattan SONRA yazilir: cihaz reddederse odeme
    // gerceklesmez ve olmamis bir bolme kaydi birakmak isletme sahibini
    // yaniltir. Basarisiz denemeler zaten belge durumunda gorunur.
    await this.audit.record(auth, {
      action: 'payment.split',
      entity: 'Order',
      entityId: orderId,
      after: {
        ...detail,
        amount,
        methods: parts.map((part) => ({ method: part.method, amount: part.amount })),
        state: result.state,
      },
    });

    return result;
  }

  /** Bolme bicimine gore tahsil edilecek tutari uretir */
  private resolveSplitAmount(
    total: Kurus,
    lines: ReadonlyArray<{ id: string; gross: Kurus; isVoid: boolean; isTreat: boolean; quantity: number }>,
    split: SplitInput,
  ): { amount: Kurus; detail: Record<string, unknown> } {
    if (split.mode === 'EQUAL') {
      if (split.people < 1 || split.people > MAX_SPLIT_PEOPLE) {
        throw new BadRequestException(`Kisi sayisi 1 ile ${MAX_SPLIT_PEOPLE} arasinda olmali`);
      }
      if (split.share < 1 || split.share > split.people) {
        throw new BadRequestException('Gecersiz parca numarasi');
      }
      const parts = splitEqually(total, split.people);
      return {
        amount: parts[split.share - 1] ?? 0,
        detail: { mode: 'EQUAL', people: split.people, share: split.share },
      };
    }

    const result = splitByLines(lines, split.lineIds, split.quantities);
    if (result.unknownIds.length > 0) {
      throw new BadRequestException('Secilen kalemlerden bazilari bu adisyonda yok');
    }
    if (result.selected.length === 0) {
      throw new BadRequestException(
        result.unpayableIds.length > 0
          ? 'Secilen kalemler ikram ya da iptal edilmis; tahsil edilecek tutar yok'
          : 'Once odenecek kalemleri secin',
      );
    }
    return {
      amount: result.amount,
      detail: {
        mode: 'LINES',
        lineIds: result.selected,
        lineCount: result.selected.length,
        ...(split.quantities ? { quantities: split.quantities } : {}),
      },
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
    const toAccount = this.accountPart(input.parts);
    if (toAccount > 0) await this.accounts.assertChargeable(sale.accountId, toAccount);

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
          outletId: auth.outletId,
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
          outletId: auth.outletId,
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

    // Magaza satisi tek seferde ve tamamen odenir; parcali tahsilat yok.
    const result = await this.fiscal.runSale(document, {
      lines: okcLines,
      discountAmount: grossBeforeDiscount - sale.total,
      payments: this.toOkcParts(input.parts),
      footerNotes: [`Satis: ${sale.code}`, `Kasiyer: ${auth.userName}`],
    });

    // Fis kesildi (ya da cevrimdisi kaydedildi): stok duser, satis kapanir.
    await onCompleted(shift.id);

    if (toAccount > 0 && sale.accountId) {
      const accountId = sale.accountId;
      await this.prisma.$transaction((tx) =>
        this.accounts.record(tx, auth, {
          accountId,
          type: 'SALE',
          amount: toAccount,
          storeSaleId: saleId,
          documentId: document.id,
          shiftId: shift.id,
        }),
      );
    }

    const cashTotal = sum(
      input.parts.filter((part) => part.method === PaymentMethod.CASH).map((part) => part.amount),
    );
    if (cashTotal > 0) {
      await this.prisma.cashMovement.create({
        data: {
          outletId: auth.outletId,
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
      fiscal: await this.okc.isFiscal(),
      warning: result.warning ?? null,
      change: input.parts
        .filter((part) => part.method === PaymentMethod.CASH && part.tendered)
        .reduce((total, part) => total + Math.max(0, (part.tendered ?? 0) - part.amount), 0),
    };
  }


  /** Odeme parcalarini cihazin bekledigi bicime cevirir */
  private toOkcParts(parts: readonly PaymentPartInput[]): OkcPaymentPart[] {
    return parts.map((part) => ({
      method: part.method,
      amount: part.amount,
      ...(part.installments ? { installments: part.installments } : {}),
    }));
  }

  /**
   * Mali fise yazilacak odeme dokumu.
   *
   * Mali fis adisyonun TAMAMI icin kesilir — butun satirlar cihaza gider.
   * Dolayisiyla fisteki odeme dokumu de adisyonun tamamini karsilamali.
   * Yalnizca son tahsilat gonderilirse (hesap bolundugunde her seferinde
   * boyle olur) fisin satir toplami ile odeme toplami tutmaz; cihaz ya fisi
   * reddeder ya da eksik tutarli mali belge basar.
   *
   * Ayni yontem tek satirda toplanir: uc kisi ayri ayri nakit odediyse fiste
   * uc ayri nakit satiri degil tek "Nakit" satiri gorunur.
   *
   * Not: bu sorgu, o an olusturulmus PENDING belgeye bagli odemeleri de
   * kapsar (PENDING gecerli sayilan durumlardandir) — bu yuzden cagri
   * `fiscal.runSale`'den ONCE yapilmalidir; orasi belgeyi IN_PROGRESS'e
   * cevirir ve kayitlar filtrenin disinda kalirdi.
   */
  private async fiscalPartsFor(
    orderId: string,
    fallback: readonly PaymentPartInput[],
  ): Promise<OkcPaymentPart[]> {
    const rows = await this.prisma.payment.findMany({
      where: { orderId, document: settledDocumentFilter },
      orderBy: { createdAt: 'asc' },
      select: { method: true, amount: true, installments: true },
    });
    if (rows.length === 0) return this.toOkcParts(fallback);

    const merged = new Map<string, OkcPaymentPart>();
    for (const row of rows) {
      const method = row.method as PaymentMethod;
      const key = `${method}|${row.installments ?? 0}`;
      const current = merged.get(key);
      if (current) {
        current.amount += row.amount;
        continue;
      }
      merged.set(key, {
        method,
        amount: row.amount,
        ...(row.installments ? { installments: row.installments } : {}),
      });
    }
    return [...merged.values()];
  }

  /**
   * Fise gidecek odeme toplaminin adisyon toplamiyla birebir tuttugunu
   * dogrular.
   *
   * Normal akista bu her zaman tutar; tutmadigi tek durum iki kasanin ayni
   * adisyonu ayni anda tahsil etmesidir. O durumda YANLIS TUTARLI MALI FIS
   * BASMAKTANSA hic basmamak gerekir: belge FAILED'a cekilir, boylece bu
   * tahsilat bakiyeden dusmez (FAILED gecerli sayilmaz) ve adisyon acik
   * kalir — kasiyer tekrar dener.
   */
  private async assertFiscalPartsCover(
    document: FiscalDocument,
    parts: readonly OkcPaymentPart[],
    orderTotal: Kurus,
  ): Promise<void> {
    const partsTotal = sum(parts.map((part) => part.amount));
    if (partsTotal === orderTotal) return;

    this.logger.error(
      `Fis odeme dokumu adisyon toplamiyla tutmuyor: ${document.clientRef} ` +
        `(fis ${partsTotal}, adisyon ${orderTotal})`,
    );
    await this.prisma.fiscalDocument.update({
      where: { id: document.id },
      data: {
        state: 'FAILED',
        error: `Odeme dokumu adisyon toplamiyla tutmadi (${partsTotal} != ${orderTotal})`,
      },
    });
    throw new ConflictException(
      'Adisyon bu sirada baska bir kasadan degistirilmis. Odeme alinmadi, ekrani yenileyip tekrar deneyin.',
    );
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
      this.prisma.order.findUnique({
        where: { id: orderId },
        select: { total: true, tableId: true, accountId: true },
      }),
      this.paidAmount(orderId),
    ]);
    if (!order) return;

    const cashPayments = await this.prisma.payment.findMany({
      where: { documentId, method: PaymentMethod.CASH },
    });
    const cashTotal = sum(cashPayments.map((payment) => payment.amount));
    const accountPayments = await this.prisma.payment.findMany({
      where: { documentId, method: PaymentMethod.ACCOUNT },
    });
    const accountTotal = sum(accountPayments.map((payment) => payment.amount));

    await this.prisma.$transaction(async (tx) => {
      // Cariye yazilan kisim musterinin borcuna eklenir (kasaya para girmez)
      if (accountTotal > 0 && order.accountId) {
        await this.accounts.record(tx, auth, {
          accountId: order.accountId,
          type: 'SALE',
          amount: accountTotal,
          orderId,
          documentId,
          shiftId,
        });
      }
      if (cashTotal > 0) {
        await tx.cashMovement.create({
          data: {
            outletId: auth.outletId,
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
        vatRate: line.vatRate,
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
      isFiscalDevice: await this.okc.isFiscal(),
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

    // Iade belgesi de COMPLETED olur; orijinal fis yalnizca SATIS belgesidir.
    const original = order.documents.find((doc) => doc.type === 'SALE' && doc.state === 'COMPLETED');
    const priorRefundVendors = order.documents
      .filter((doc) => doc.type === 'REFUND' && doc.state === 'COMPLETED')
      .map((doc) => receiptVendor(doc.raw))
      .filter((vendor): vendor is Record<string, unknown> => vendor !== null);
    const paid = await this.paidAmount(order.id);
    const alreadyRefunded = await this.prisma.refund.aggregate({
      where: { document: { orderId: order.id } },
      _sum: { amount: true },
    });
    const refundable = paid - (alreadyRefunded._sum.amount ?? 0);
    if (input.amount > refundable) {
      throw new BadRequestException(`Iade edilebilir tutar: ${formatTRY(refundable)}`);
    }
    if (input.method === PaymentMethod.ACCOUNT && !order.accountId) {
      throw new BadRequestException('Cari hesabi olmayan adisyonun iadesi cariye yazilamaz');
    }

    const document = await this.prisma.fiscalDocument.create({
      data: {
        outletId: auth.outletId,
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
        // Yalniz tam iptal yapabilen cihaz (Pavo) kismi iadeyi bununla ayirir
        ...(original ? { originalTotal: original.total } : {}),
        ...(receiptVendor(original?.raw) ? { originalVendor: receiptVendor(original?.raw)! } : {}),
        ...(priorRefundVendors.length > 0 ? { priorRefundVendors } : {}),
        lines: order.lines.map((line) => ({
          name: line.name,
          quantity: Number(line.quantity),
          unitPrice: line.unitPrice,
          vatRate: line.vatRate as VatRate,
        })),
        payments: [{ method: input.method, amount: input.amount }],
        reason: input.reason,
      });
      await this.fiscal.saveReceipt(document.id, receipt, 'COMPLETED');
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
          outletId: auth.outletId,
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
            outletId: auth.outletId,
            shiftId: shift.id,
            type: 'REFUND',
            amount: -input.amount,
            reason: `Iade: ${input.reason}`,
            createdById: auth.userId,
          },
        });
      }
      // Cariye iade: para verilmez, musterinin borcu duser
      if (input.method === PaymentMethod.ACCOUNT && order.accountId) {
        await this.accounts.record(tx, auth, {
          accountId: order.accountId,
          type: 'REFUND',
          amount: input.amount,
          orderId: order.id,
          documentId: document.id,
          shiftId: shift.id,
          note: input.reason,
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


  /** Tamamlanmis odemelerin toplami (iadeler dusulmez) */
  private async paidAmount(orderId: string): Promise<Kurus> {
    const result = await this.prisma.payment.aggregate({
      where: {
        orderId,
        document: settledDocumentFilter,
      },
      _sum: { amount: true },
    });
    return result._sum.amount ?? 0;
  }
}

/** Belgede saklanan cihaz cevabindan cihaza ozel kimlikler (OkcReceipt.vendor) */
function receiptVendor(raw: unknown): Record<string, unknown> | null {
  const vendor = (raw as { vendor?: unknown } | null | undefined)?.vendor;
  return vendor && typeof vendor === 'object' ? (vendor as Record<string, unknown>) : null;
}
