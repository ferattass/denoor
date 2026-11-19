import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  PaymentMethod,
  calculateOrder,
  telefonAramasi,
  type DiscountInput,
  type PricedLineInput,
  type VatRate,
} from '@denoor/shared';
import { AccountsService } from '../accounts/accounts.service';
import { AuditService } from '../common/audit.service';
import type { AuthContext } from '../common/auth.decorators';
import { nextDailyCode } from '../common/daily-code';
import { PrismaService } from '../prisma/prisma.service';
import { requireTenantId } from '../prisma/tenant-context';
import { OutletsService } from '../outlets/outlets.service';
import { RealtimeService } from '../realtime/realtime.service';
import { ShiftsService } from '../shifts/shifts.service';

type Tx = Prisma.TransactionClient;

/**
 * Iade ekraninin bir satis icin ihtiyac duydugu her sey.
 *
 * Tek yerde durur; yoksa musteri gecmisinden acilan satista "kalan adet"
 * hesabi son satislar listesindekinden farkli cikar.
 */
const SATIS_DETAYI = {
  lines: true,
  createdBy: { select: { name: true } },
  account: { select: { id: true, name: true, phone: true } },
  documents: { select: { state: true, receiptNo: true } },
  returns: {
    select: {
      id: true,
      createdAt: true,
      type: true,
      reason: true,
      total: true,
      createdBy: { select: { name: true } },
      lines: { select: { variantId: true, quantity: true } },
    },
    orderBy: { createdAt: 'desc' },
  },
} satisfies Prisma.StoreSaleInclude;

/** Beden/renk yazilmadiysa — Excel aktarimiyla ayni degerler */
const VARSAYILAN_BEDEN = 'Standart';
const VARSAYILAN_RENK = '-';

export interface StoreSaleLineInput {
  /** Barkod okutulduysa */
  barcode?: string;
  /** Ekrandan secildiyse */
  variantId?: string;
  quantity: number;
  discount?: { type: 'PERCENT' | 'AMOUNT'; value: number } | null;
}

/**
 * Ust kat magaza satisi.
 *
 * Kafeden farki: masa yok, barkod var ve stok ADET bazli varyanttan duser
 * (beden + renk). Stok dusumu odeme TAMAMLANINCA yapilir; yarim kalan
 * satista mal rafta gorunmeye devam eder.
 */
@Injectable()
export class StoreService {
  private readonly logger = new Logger(StoreService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeService,
    private readonly audit: AuditService,
    private readonly outlets: OutletsService,
    private readonly shifts: ShiftsService,
    private readonly accounts: AccountsService,
  ) {}

  /** Barkod okutuldugunda kasada gorunecek bilgi — adet BU BIRIMDEN okunur */
  async findByBarcode(outletId: string, barcode: string) {
    const variant = await this.prisma.storeVariant.findFirst({
      where: { barcode: barcode.trim() },
      include: {
        product: { select: { id: true, name: true, price: true, vatRate: true } },
        stocks: { where: { outletId }, take: 1 },
      },
    });
    if (!variant) throw new NotFoundException('Bu barkod sistemde kayitli degil');
    return {
      variantId: variant.id,
      productId: variant.product.id,
      name: variant.product.name,
      size: variant.size,
      color: variant.color,
      barcode: variant.barcode,
      price: variant.price ?? variant.product.price,
      // Pazarlikta alt sinir: kasiyer alis fiyatinin altina inmesin
      cost: variant.cost,
      vatRate: variant.product.vatRate,
      stock: variant.stocks[0]?.stock ?? 0,
    };
  }

  /**
   * Stok matrisi: urun x beden x renk — adetler VERILEN BIRIME aittir.
   * Birim verilmezse (yonetim, magaza disi cihaz) butun birimler toplanir.
   */
  async stockMatrix(outletId?: string) {
    const products = await this.prisma.storeProduct.findMany({
      where: { active: true },
      orderBy: { name: 'asc' },
      include: {
        category: { select: { id: true, name: true } },
        variants: {
          where: { active: true },
          orderBy: [{ size: 'asc' }, { color: 'asc' }],
          include: { stocks: { where: outletId ? { outletId } : {} } },
        },
      },
    });

    return products.map((product) => {
      const sizes = [...new Set(product.variants.map((variant) => variant.size))];
      const colors = [...new Set(product.variants.map((variant) => variant.color))];
      return {
        id: product.id,
        name: product.name,
        category: product.category?.name ?? null,
        price: product.price,
        vatRate: product.vatRate,
        imageUrl: product.imageUrl,
        sizes,
        colors,
        totalStock: product.variants.reduce((total, variant) => total + toplamStok(variant.stocks), 0),
        variants: product.variants.map((variant) => {
          const stock = toplamStok(variant.stocks);
          const critical = variant.stocks.reduce((sum, row) => sum + row.criticalStock, 0);
          return {
            id: variant.id,
            size: variant.size,
            color: variant.color,
            barcode: variant.barcode,
            // Eski stok programindaki kod (P00030): personel urunu bununla da arar
            sku: variant.sku,
            price: variant.price ?? product.price,
            cost: variant.cost,
            stock,
            critical: stock <= critical,
            criticalStock: critical,
          };
        }),
      };
    });
  }

  /** Kritik stoktaki varyantlar — VERILEN BIRIMDE, siparis verilmesi gerekenler */
  lowStock(outletId?: string) {
    return this.prisma.$queryRaw<
      Array<{ id: string; name: string; size: string; color: string; stock: number }>
      // Ham SQL isletme korumasindan gecmez; sinir elle yazilir.
    >`SELECT v.id, p.name, v.size, v.color, s.stock
      FROM "VariantStock" s
      JOIN "StoreVariant" v ON v.id = s."variantId"
      JOIN "StoreProduct" p ON p.id = v."productId"
      WHERE s."tenantId" = ${requireTenantId()}
        AND (${outletId ?? null}::text IS NULL OR s."outletId" = ${outletId ?? null})
        AND v.active = true AND s.stock <= s."criticalStock"
      ORDER BY s.stock ASC, p.name ASC`;
  }

  // ------------------------------------------------------- urun yonetimi

  /** Yonetim ekrani: pasifler dahil butun magaza urunleri */
  listProductsForAdmin() {
    return this.prisma.storeProduct.findMany({
      orderBy: [{ active: 'desc' }, { name: 'asc' }],
      include: {
        category: { select: { id: true, name: true } },
        variants: { orderBy: [{ size: 'asc' }, { color: 'asc' }] },
      },
    });
  }

  /**
   * Urunu ilk bedeni/rengiyle birlikte acar.
   *
   * Varyantsiz urunun barkodu olmaz, kasada okutulamaz. Bu yuzden urun ve ilk
   * varyant tek islemde acilir; barkod verilmezse EAN-13 uyumlu barkod uretilir.
   */
  async createProduct(outletId: string | null, input: {
    name: string;
    categoryId?: string;
    price: number;
    vatRate?: number;
    imageUrl?: string | null;
    size?: string;
    color?: string;
    barcode?: string;
    stock?: number;
    criticalStock?: number;
    cost?: number;
  }) {
    const barcode = await this.resolveBarcode(input.barcode);
    return this.prisma.$transaction(async (tx) => {
      const product = await tx.storeProduct.create({
        data: {
          name: input.name,
          categoryId: input.categoryId ?? null,
          price: input.price,
          vatRate: input.vatRate ?? 10,
          imageUrl: input.imageUrl ?? null,
        },
      });
      const variant = await this.insertVariant(tx, outletId, {
        productId: product.id,
        size: input.size?.trim() || VARSAYILAN_BEDEN,
        color: input.color?.trim() || VARSAYILAN_RENK,
        barcode,
        stock: input.stock,
        criticalStock: input.criticalStock,
        cost: input.cost,
      });
      return { ...product, variants: [variant] };
    });
  }

  async updateProduct(
    id: string,
    input: Partial<{
      name: string;
      categoryId: string | null;
      price: number;
      vatRate: number;
      imageUrl: string | null;
      active: boolean;
      cost: number | null;
    }>,
  ) {
    const product = await this.prisma.storeProduct.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Urun bulunamadi');
    const { cost, ...data } = input;
    if (cost === undefined) return this.prisma.storeProduct.update({ where: { id }, data });

    // Alis fiyati beden basina tutulur; urun ekranindan girilen deger
    // butun bedenlere yazilir.
    return this.prisma.$transaction(async (tx) => {
      await tx.storeVariant.updateMany({ where: { productId: id }, data: { cost } });
      return tx.storeProduct.update({ where: { id }, data });
    });
  }

  /**
   * Varyant ekler. Barkod verilmezse EAN-13 uyumlu bir barkod uretilir;
   * boylece isletme kendi etiketini basip okutabilir.
   */
  async createVariant(outletId: string | null, input: {
    productId: string;
    size: string;
    color: string;
    barcode?: string;
    price?: number;
    stock?: number;
    criticalStock?: number;
    cost?: number;
  }) {
    const product = await this.prisma.storeProduct.findUnique({ where: { id: input.productId } });
    if (!product) throw new NotFoundException('Urun bulunamadi');

    const barcode = await this.resolveBarcode(input.barcode);
    return this.prisma.$transaction((tx) => this.insertVariant(tx, outletId, { ...input, barcode }));
  }

  /** Verilen barkodu dogrular; bossa yenisini uretir */
  private async resolveBarcode(input?: string): Promise<string> {
    const barcode = input?.trim() || (await this.nextBarcode());
    const existing = await this.prisma.storeVariant.findFirst({ where: { barcode } });
    if (existing) throw new ConflictException('Bu barkod baska bir urunde kayitli');
    return barcode;
  }

  private async insertVariant(tx: Tx, outletId: string | null, input: {
    productId: string;
    size: string;
    color: string;
    barcode: string;
    price?: number;
    stock?: number;
    criticalStock?: number;
    cost?: number;
  }) {
    const variant = await tx.storeVariant.create({
      data: {
        productId: input.productId,
        size: input.size,
        color: input.color,
        barcode: input.barcode,
        price: input.price ?? null,
        cost: input.cost ?? null,
      },
    });

    // Tanim isletme geneli; adet birime ait. Yeni varyant butun magaza
    // birimlerinde 0 ile acilir, acilis adedi yalnizca bu birime yazilir.
    await this.outlets.attachVariantToOutlets(variant.id, input.criticalStock ?? 2, tx);
    if (outletId) {
      await tx.variantStock.update({
        where: { outletId_variantId: { outletId, variantId: variant.id } },
        data: { stock: input.stock ?? 0, criticalStock: input.criticalStock ?? 2 },
      });
    }

    return { ...variant, stock: input.stock ?? 0, criticalStock: input.criticalStock ?? 2 };
  }

  async updateVariant(
    id: string,
    input: Partial<{
      size: string;
      color: string;
      barcode: string;
      price: number | null;
      cost: number | null;
      criticalStock: number;
      active: boolean;
    }>,
  ) {
    const variant = await this.prisma.storeVariant.findUnique({ where: { id } });
    if (!variant) throw new NotFoundException('Varyant bulunamadi');
    if (input.barcode && input.barcode !== variant.barcode) {
      const clash = await this.prisma.storeVariant.findFirst({ where: { barcode: input.barcode } });
      if (clash) throw new ConflictException('Bu barkod baska bir urunde kayitli');
    }
    // Stok buradan degistirilmez; hareket birakmadan stok oynatmak izini bozar.
    return this.prisma.storeVariant.update({ where: { id }, data: input });
  }

  /** Isletmeye ozel EAN-13 barkod uretir (869 ulke onekiyle) */
  async nextBarcode(): Promise<string> {
    // Sayac sayimdan baslar ama silinen urunlerden sonra dolu numaralara
    // denk gelebilir; butun barkodlar bir kez okunup bos numara aranir.
    const taken = new Set(
      (await this.prisma.storeVariant.findMany({ select: { barcode: true } })).map((row) => row.barcode),
    );
    for (let n = taken.size; n <= taken.size * 2 + 1; n += 1) {
      const body = `869${String(1_000_000 + n).padStart(9, '0')}`.slice(0, 12);
      const barcode = body + eanCheckDigit(body);
      if (!taken.has(barcode)) return barcode;
    }
    throw new ConflictException('Barkod uretilemedi, elle girin');
  }

  /**
   * Sepeti kaydeder ve toplamlari hesaplar.
   * Odeme ayri adimdir; boylece fis kesilemezse satis PAID olmaz.
   */
  async createSale(
    auth: AuthContext,
    input: { lines: StoreSaleLineInput[]; discount?: DiscountInput | null; accountId?: string | null },
  ) {
    if (input.lines.length === 0) throw new BadRequestException('Sepet bos');

    // Cari hesap secildiyse ve kasiyer elle sepet iskontosu vermediyse
    // hesabin ozel iskontosu uygulanir.
    const account = input.accountId ? await this.accounts.discountFor(input.accountId) : null;
    const discount =
      input.discount ??
      (account && account.discountPercent > 0
        ? { type: 'PERCENT' as const, value: account.discountPercent }
        : null);

    return this.prisma.$transaction(async (tx) => {
      const resolved = await Promise.all(
        input.lines.map(async (line) => {
          const variant = await this.resolveVariant(tx, auth.outletId, line);
          if (variant.stock < line.quantity) {
            throw new ConflictException(
              `${variant.product.name} ${variant.size}/${variant.color} icin stok yetersiz (kalan ${variant.stock})`,
            );
          }
          return { line, variant };
        }),
      );

      const sale = await tx.storeSale.create({
        data: {
          outletId: auth.outletId,
          code: await this.nextSaleCode(tx),
          discountType: discount?.type ?? null,
          discountValue: discount?.value ?? null,
          accountId: account?.id ?? null,
          createdById: auth.userId,
          deviceId: auth.deviceId,
          lines: {
            create: resolved.map(({ line, variant }) => ({
              outletId: auth.outletId,
              variantId: variant.id,
              name: variant.product.name,
              size: variant.size,
              color: variant.color,
              barcode: variant.barcode,
              unitPrice: variant.price ?? variant.product.price,
              vatRate: variant.product.vatRate,
              quantity: line.quantity,
              discountType: line.discount?.type ?? null,
              discountValue: line.discount?.value ?? null,
            })),
          },
        },
        include: { lines: true },
      });

      return this.recalculate(tx, sale.id);
    });
  }

  /**
   * Odeme ALINMADAN once stok hala yerinde mi?
   *
   * Sepet kurulurken stoga bakiliyor, ama arada zaman geciyor: ayni son
   * urunu iki kasa ayni anda satabilir ya da cevrimdisi kuyrukta bekleyen
   * bir satis gec gonderilebilir. Kontrol odemeden ONCE yapilir; sonra
   * yapilirsa para alinmis, fis kesilmis olur ve geri donusu zordur.
   */
  async assertStockAvailable(auth: AuthContext, saleId: string): Promise<void> {
    const sale = await this.prisma.storeSale.findUnique({
      where: { id: saleId },
      include: { lines: true },
    });
    if (!sale) throw new NotFoundException('Satis bulunamadi');
    if (sale.status === 'PAID') return;

    // Ayni varyant sepette birden fazla satirda olabilir; toplam istenen adet.
    const istenen = new Map<string, { quantity: number; name: string }>();
    for (const line of sale.lines) {
      if (!line.variantId) continue;
      const onceki = istenen.get(line.variantId);
      istenen.set(line.variantId, {
        quantity: (onceki?.quantity ?? 0) + line.quantity,
        name: `${line.name} ${line.size ?? ''}/${line.color ?? ''}`.trim(),
      });
    }

    for (const [variantId, kalem] of istenen) {
      const stock = await this.prisma.variantStock.findUnique({
        where: { outletId_variantId: { outletId: auth.outletId, variantId } },
      });
      const mevcut = stock?.stock ?? 0;
      if (mevcut < kalem.quantity) {
        throw new ConflictException(
          `${kalem.name} icin stok yetersiz (kalan ${mevcut}, istenen ${kalem.quantity})`,
        );
      }
    }
  }

  /**
   * Odeme tamamlandiginda cagirilir: stok duser, satis kapanir.
   *
   * "Zaten odenmis mi" kontrolu islemin ICINDE, tek bir kosullu guncellemeyle
   * yapilir. Disarida yapilirsa ayni odeme iki kez gelirse (kopru tekrar
   * gonderir, cevrimdisi kuyruk yeniden dener) iki istek de kontrolden gecer
   * ve stok IKI KEZ duser. Guncelleme satiri kilitledigi icin ikinci istek
   * bos doner.
   */
  async completeSale(auth: AuthContext, saleId: string, shiftId: string) {
    const completed = await this.prisma.$transaction(async (tx) => {
      // Satisi once KAPAT: kazanan tek istek olur, stogu yalnizca o duser.
      const kapatildi = await tx.storeSale.updateMany({
        where: { id: saleId, status: { not: 'PAID' } },
        data: { status: 'PAID', closedAt: new Date(), shiftId },
      });
      if (kapatildi.count === 0) return null;

      const sale = await tx.storeSale.findUnique({
        where: { id: saleId },
        include: { lines: true },
      });
      if (!sale) throw new NotFoundException('Satis bulunamadi');

      for (const line of sale.lines) {
        if (!line.variantId) continue;

        // Adet varyantin kendisinden degil, satisin yapildigi BIRIMDEN duser.
        const stock = await this.outlets.variantStock(tx, auth.outletId, line.variantId);
        const after = stock.stock - line.quantity;
        if (after < 0) {
          // Odeme alinmis, mal dukkandan cikmis. Rakami sifira yuvarlamak
          // farki gizler; oldugu gibi yazilir ve uyari birakilir — eksi stok
          // "burada sayim gerekiyor" demektir.
          this.logger.warn(
            `Stok eksiye dustu: ${line.name} (${sale.code}), ${stock.stock} - ${line.quantity}`,
          );
        }
        await tx.variantStock.update({ where: { id: stock.id }, data: { stock: after } });
        await tx.storeStockMove.create({
          data: {
            outletId: auth.outletId,
            variantId: line.variantId,
            type: 'SALE',
            quantity: -line.quantity,
            beforeQty: stock.stock,
            afterQty: after,
            note: `Satis ${sale.code}`,
            createdById: auth.userId,
          },
        });
      }

      return sale;
    });

    // Ikinci (tekrar eden) istek: satis zaten kapali, hicbir sey yapilmadi.
    if (!completed) {
      return this.prisma.storeSale.findUniqueOrThrow({
        where: { id: saleId },
        include: { lines: true },
      });
    }

    this.realtime.storeSale({ saleId, code: completed.code, total: completed.total });
    this.realtime.stockChanged({ reason: 'store-sale', saleId });
    return completed;
  }

  /**
   * Iade / degisim.
   *
   * Iade HER ZAMAN bir satisa baglanir. Sebebi para: iade tutari bugunku
   * etiket fiyatindan degil, musterinin o gun GERCEKTEN ODEDIGI tutardan
   * hesaplanir. Indirimle satilmis mal tam fiyattan geri odenirse aradaki
   * fark her iadede kasadan cikar ve hicbir raporda gorunmez.
   *
   * Ayni sebeple iade adedi, o satista satilan adetten ve daha once iade
   * edilenden fazla olamaz: satilmamis mal "iade" edilip stok ve kasa
   * sisirilemesin.
   *
   * Nakit iade kasadan PARA CIKARIR; vardiyaya negatif bir kasa hareketi
   * yazilir. Yazilmazsa gun sonunda sayim iade tutari kadar eksik cikar ve
   * kasiyer aciktan sorumlu tutulur.
   *
   * Degisim de ayni yoldan gecer: eski mal iade edilir (para geri yazilir),
   * yeni mal normal satis olarak okutulur. Kasaya net etki aradaki farktir;
   * boylece hem stok hem kasa dogru kalir.
   *
   * Defolu mal `restock: false` ile geri alinir; stoga eklenmez.
   */
  async createReturn(
    auth: AuthContext,
    input: {
      originalSaleId: string;
      type: 'RETURN' | 'EXCHANGE';
      reason: string;
      /** Para nasil geri verildi; nakitse kasadan duser */
      method?: PaymentMethod;
      lines: Array<{ variantId: string; quantity: number; restock?: boolean }>;
    },
  ) {
    if (input.lines.length === 0) throw new BadRequestException('Iade kalemi yok');

    const method = input.method ?? PaymentMethod.CASH;
    const shift = await this.shifts.requireOpen(auth.deviceId);

    const result = await this.prisma.$transaction(async (tx) => {
      const sale = await tx.storeSale.findUnique({
        where: { id: input.originalSaleId },
        include: { lines: true },
      });
      if (!sale) throw new NotFoundException('Iade edilecek satis bulunamadi');
      if (sale.status !== 'PAID') {
        throw new BadRequestException('Odemesi tamamlanmamis satis iade edilemez');
      }
      if (method === PaymentMethod.ACCOUNT && !sale.accountId) {
        throw new BadRequestException('Cari hesabi olmayan satisin iadesi cariye yazilamaz');
      }

      // Ayni satistan daha once ne iade edilmis? Iki kez iade edilmesin.
      const gecmis = await tx.storeReturnLine.groupBy({
        by: ['variantId'],
        where: { storeReturn: { originalSaleId: sale.id } },
        _sum: { quantity: true },
      });
      const oncekiIade = new Map(gecmis.map((row) => [row.variantId, row._sum.quantity ?? 0]));

      let total = 0;
      const lines: Array<{
        variantId: string;
        quantity: number;
        unitPrice: number;
        total: number;
        restock: boolean;
      }> = [];

      for (const line of input.lines) {
        if (line.quantity < 1) throw new BadRequestException('Iade adedi en az 1 olmali');

        const satirlar = sale.lines.filter((row) => row.variantId === line.variantId);
        if (satirlar.length === 0) {
          throw new BadRequestException(`${sale.code} numarali satista bu urun yok`);
        }

        const satilan = satirlar.reduce((toplam, row) => toplam + row.quantity, 0);
        const kalan = satilan - (oncekiIade.get(line.variantId) ?? 0);
        if (line.quantity > kalan) {
          throw new BadRequestException(
            kalan > 0
              ? `${satirlar[0]!.name} icin iade edilebilir adet: ${kalan}`
              : `${satirlar[0]!.name} bu satista zaten tamamen iade edilmis`,
          );
        }

        // Odenen birim tutar: satir indirimi ve sepet indirimi payi
        // dusuldukten SONRAKI tutarin satilan adete bolunmusu.
        const odenen = satirlar.reduce((toplam, row) => toplam + row.gross, 0);
        const unitPrice = Math.round(odenen / satilan);
        const lineTotal = unitPrice * line.quantity;
        total += lineTotal;

        lines.push({
          variantId: line.variantId,
          quantity: line.quantity,
          unitPrice,
          total: lineTotal,
          restock: line.restock ?? true,
        });

        if (line.restock ?? true) {
          // Mal iade edildigi BIRIMIN rafina geri girer.
          const stock = await this.outlets.variantStock(tx, auth.outletId, line.variantId);
          const after = stock.stock + line.quantity;
          await tx.variantStock.update({ where: { id: stock.id }, data: { stock: after } });
          await tx.storeStockMove.create({
            data: {
              outletId: auth.outletId,
              variantId: line.variantId,
              type: 'RETURN',
              quantity: line.quantity,
              beforeQty: stock.stock,
              afterQty: after,
              note: `Iade ${sale.code}: ${input.reason}`,
              createdById: auth.userId,
            },
          });
        }
      }

      const created = await tx.storeReturn.create({
        data: {
          outletId: auth.outletId,
          originalSaleId: sale.id,
          type: input.type,
          reason: input.reason,
          total,
          shiftId: shift.id,
          createdById: auth.userId,
          lines: { create: lines.map((line) => ({ ...line, outletId: auth.outletId })) },
        },
        include: { lines: true },
      });

      // Cariye iade: para verilmez, musterinin borcu duser
      if (method === PaymentMethod.ACCOUNT && sale.accountId && total > 0) {
        await this.accounts.record(tx, auth, {
          accountId: sale.accountId,
          type: 'REFUND',
          amount: total,
          storeSaleId: sale.id,
          shiftId: shift.id,
          note: `Iade: ${input.reason}`,
        });
      }

      // Para nakit geri verildiyse kasadan cikti; vardiya bunu bilmeli.
      if (method === PaymentMethod.CASH && total > 0) {
        await tx.cashMovement.create({
          data: {
            outletId: auth.outletId,
            shiftId: shift.id,
            type: 'REFUND',
            amount: -total,
            reason: `Magaza iadesi ${sale.code}: ${input.reason}`,
            createdById: auth.userId,
          },
        });
      }

      return created;
    });

    await this.audit.record(auth, {
      action: 'store.return',
      entity: 'StoreReturn',
      entityId: result.id,
      after: {
        total: result.total,
        type: input.type,
        reason: input.reason,
        method,
        originalSaleId: input.originalSaleId,
      },
    });
    this.realtime.stockChanged({ reason: 'store-return', returnId: result.id });
    return result;
  }

  /** Elle stok duzeltme (sayim, transfer, kayip) */
  async adjustStock(
    auth: AuthContext,
    input: { variantId: string; quantity: number; note: string },
  ) {
    const result = await this.prisma.$transaction(async (tx) => {
      const variant = await tx.storeVariant.findUnique({ where: { id: input.variantId } });
      if (!variant) throw new NotFoundException('Varyant bulunamadi');

      const stock = await this.outlets.variantStock(tx, auth.outletId, variant.id);
      const after = stock.stock + input.quantity;
      if (after < 0) throw new BadRequestException('Stok negatife dusemez');

      await tx.variantStock.update({ where: { id: stock.id }, data: { stock: after } });
      return tx.storeStockMove.create({
        data: {
          outletId: auth.outletId,
          variantId: variant.id,
          type: 'COUNT_ADJUST',
          quantity: input.quantity,
          beforeQty: stock.stock,
          afterQty: after,
          note: input.note,
          createdById: auth.userId,
        },
      });
    });

    await this.audit.record(auth, {
      action: 'store.stock_adjust',
      entity: 'StoreVariant',
      entityId: input.variantId,
      after: { quantity: input.quantity, note: input.note },
    });
    this.realtime.stockChanged({ reason: 'store-adjust', variantId: input.variantId });
    return result;
  }

  /**
   * Son satislar. Birim verilirse yalnizca o birimin satislari.
   *
   * Ikinci bir magaza subesi acildiginda her sube yalnizca kendi satisini
   * gormeli; yoksa AVM subesinin kasiyeri merkezin cirosunu okur.
   */
  listSales(limit = 50, outletId?: string) {
    return this.prisma.storeSale.findMany({
      where: outletId ? { outletId } : {},
      orderBy: { createdAt: 'desc' },
      take: limit,
      // Iade ekrani daha once iade edileni dusup kalan adedi gostersin;
      // tamamen iade edilmis satis listede tekrar gorunmesin.
      include: SATIS_DETAYI,
    });
  }

  async getSale(id: string) {
    const sale = await this.prisma.storeSale.findUnique({
      where: { id },
      // Iade ekrani musteri sayfasindan dogrudan bir satisla acilabiliyor;
      // kalan adet hesabi icin daha once yapilmis iadeler de gelmeli.
      include: { ...SATIS_DETAYI, payments: true, documents: true },
    });
    if (!sale) throw new NotFoundException('Satis bulunamadi');
    return sale;
  }

  // ------------------------------------------------------------- musteri

  /**
   * Magaza musteri listesi - iade ekraninin baslangic noktasi.
   *
   * Iade "hangi satistan?" diye degil "hangi musteri?" diye baslar: musteri
   * elindeki urunle gelir, fisi cogu zaman yoktur ama telefonunu bilir.
   * Bu yuzden liste musteriden satisa dogru acilir ve TARIH SINIRI YOKTUR;
   * uc yil onceki alisveris de burada bulunur.
   *
   * Satisi olmayan cari hesaplar listeye girmez: magaza kasiyerini yalnizca
   * bu magazadan alisveris yapmis kisiler ilgilendirir.
   */
  async listCustomers(input: {
    search?: string;
    outletId?: string;
    limit?: number;
    /**
     * Musteri defteri: henuz alisverisi olmayan kayitlar da gelsin. Iade
     * ekraninda ise yalnizca alisveris yapmislar listelenir; kasiyerin
     * onune bu magazadan hic mal almamis kisi cikmasi isini yavaslatir.
     */
    tumu?: boolean;
  }) {
    const search = input.search?.trim();
    const telefon = search ? telefonAramasi(search) : null;

    let accountIds: string[] | null = null;
    if (search) {
      const eslesen = await this.prisma.customerAccount.findMany({
        where: {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { phone: { contains: telefon ?? search } },
          ],
        },
        select: { id: true },
        take: 300,
      });
      accountIds = eslesen.map((account) => account.id);
      if (accountIds.length === 0) return [];
    }

    const gruplar = await this.prisma.storeSale.groupBy({
      by: ['accountId'],
      where: {
        status: 'PAID',
        accountId: accountIds ? { in: accountIds } : { not: null },
        ...(input.outletId ? { outletId: input.outletId } : {}),
      },
      _count: { _all: true },
      _sum: { total: true },
      _max: { createdAt: true },
      orderBy: { _max: { createdAt: 'desc' } },
      take: input.limit ?? 60,
    });

    const satisliIds = gruplar.flatMap((grup) => (grup.accountId ? [grup.accountId] : []));

    // Defter gorunumunde liste HESAPLARDAN kurulur; satis ozeti uzerine
    // eklenir. Yeni acilan musteri ilk satisini yapana kadar kaybolmasin.
    const satissizlar = input.tumu
      ? await this.prisma.customerAccount.findMany({
          where: {
            active: true,
            id: { notIn: satisliIds.length > 0 ? satisliIds : ['-'] },
            ...(accountIds ? { id: { in: accountIds } } : {}),
          },
          select: { id: true },
          orderBy: { name: 'asc' },
          take: input.limit ?? 60,
        })
      : [];

    const ids = [...satisliIds, ...satissizlar.map((account) => account.id)];
    if (ids.length === 0) return [];

    const [accounts, iadeler] = await Promise.all([
      this.prisma.customerAccount.findMany({
        where: { id: { in: ids } },
        select: { id: true, name: true, phone: true, discountPercent: true, active: true },
      }),
      // Iade sayisi satisa gore az oldugu icin gruplamak yerine okunup burada toplanir
      this.prisma.storeReturn.findMany({
        where: { originalSale: { is: { accountId: { in: ids } } } },
        select: { total: true, createdAt: true, originalSale: { select: { accountId: true } } },
      }),
    ]);

    const hesaplar = new Map(accounts.map((account) => [account.id, account]));
    const iadeOzet = new Map<string, { count: number; total: number; last: Date | null }>();
    for (const iade of iadeler) {
      const id = iade.originalSale?.accountId;
      if (!id) continue;
      const onceki = iadeOzet.get(id) ?? { count: 0, total: 0, last: null };
      iadeOzet.set(id, {
        count: onceki.count + 1,
        total: onceki.total + iade.total,
        last: !onceki.last || iade.createdAt > onceki.last ? iade.createdAt : onceki.last,
      });
    }

    const ozet = new Map(gruplar.map((grup) => [grup.accountId ?? '', grup]));

    return ids.flatMap((id) => {
      const account = hesaplar.get(id);
      if (!account) return [];
      const grup = ozet.get(id);
      const iade = iadeOzet.get(id);
      return [
        {
          id: account.id,
          name: account.name,
          phone: account.phone,
          discountPercent: account.discountPercent,
          active: account.active,
          saleCount: grup?._count._all ?? 0,
          totalSpent: grup?._sum.total ?? 0,
          lastSaleAt: grup?._max.createdAt ?? null,
          returnCount: iade?.count ?? 0,
          returnTotal: iade?.total ?? 0,
          lastReturnAt: iade?.last ?? null,
        },
      ];
    });
  }

  /**
   * Bir musterinin butun magaza gecmisi.
   *
   * Liste tarihle kisitlanmaz: iade hakkini sistem degil isletme kapatir,
   * kasiyer "uc yil once almistim" diyen musteriyi ekranda gorebilmeli.
   */
  async customerHistory(accountId: string, outletId?: string) {
    const customer = await this.prisma.customerAccount.findUnique({
      where: { id: accountId },
      select: { id: true, name: true, phone: true, discountPercent: true, note: true },
    });
    if (!customer) throw new NotFoundException('Musteri bulunamadi');

    const sales = await this.prisma.storeSale.findMany({
      where: { accountId, status: 'PAID', ...(outletId ? { outletId } : {}) },
      orderBy: { createdAt: 'desc' },
      include: SATIS_DETAYI,
    });

    return { customer, sales };
  }

  /**
   * Musterisi kaydedilmemis eski satisi bir musteriye baglar.
   *
   * Fisiyle gelen musteri iade sirasinda bulunur; numarasi o an yazilirsa
   * bir dahaki sefere aramadan gorunur. Yalniz BOS satislar baglanabilir:
   * cariye yazilmis satisin sahibi degistirilirse borc baska kisinin
   * ekstresinde kalir ve bakiye ile hareket ayrisir.
   */
  async attachCustomer(auth: AuthContext, saleId: string, accountId: string) {
    const sale = await this.prisma.storeSale.findUnique({
      where: { id: saleId },
      select: { id: true, code: true, accountId: true, payments: { select: { method: true } } },
    });
    if (!sale) throw new NotFoundException('Satis bulunamadi');
    if (sale.accountId) {
      throw new BadRequestException('Bu satisin musterisi zaten kayitli');
    }
    if (sale.payments.some((payment) => payment.method === PaymentMethod.ACCOUNT)) {
      throw new BadRequestException('Cariye yazilmis satisin musterisi degistirilemez');
    }

    const account = await this.prisma.customerAccount.findUnique({
      where: { id: accountId },
      select: { id: true, name: true, phone: true },
    });
    if (!account) throw new NotFoundException('Musteri bulunamadi');

    await this.prisma.storeSale.update({ where: { id: saleId }, data: { accountId } });
    await this.audit.record(auth, {
      action: 'store.sale.customer',
      entity: 'StoreSale',
      entityId: saleId,
      after: { code: sale.code, accountId, name: account.name },
    });
    return { id: saleId, account };
  }

  /**
   * Fis no, urun adi, barkod ya da musteri adiyla eski satis arama.
   *
   * Musterisi kaydedilmemis (nakit, isim alinmamis) satis listeden
   * bulunamaz; elindeki fisin numarasi ya da urunun barkoduyla bulunur.
   */
  async searchSales(input: { q?: string; outletId?: string; limit?: number }) {
    const q = input.q?.trim();
    if (!q || q.length < 2) return [];
    const telefon = telefonAramasi(q);

    return this.prisma.storeSale.findMany({
      where: {
        status: 'PAID',
        ...(input.outletId ? { outletId: input.outletId } : {}),
        OR: [
          { code: { contains: q, mode: 'insensitive' } },
          { account: { is: { name: { contains: q, mode: 'insensitive' } } } },
          ...(telefon ? [{ account: { is: { phone: { contains: telefon } } } }] : []),
          { lines: { some: { name: { contains: q, mode: 'insensitive' } } } },
          { lines: { some: { barcode: { contains: q } } } },
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: input.limit ?? 50,
      include: SATIS_DETAYI,
    });
  }

  // ------------------------------------------------------------- yardimci

  /**
   * Sepetteki satiri gercek varyanta cevirir ve BU BIRIMDEKI adedini ekler.
   * Stok kontrolu her zaman satisin yapildigi birim uzerinden olur.
   */
  private async resolveVariant(tx: Tx, outletId: string, line: StoreSaleLineInput) {
    const include = { product: true, stocks: { where: { outletId }, take: 1 } } as const;
    const variant = line.variantId
      ? await tx.storeVariant.findUnique({ where: { id: line.variantId }, include })
      : line.barcode
        ? await tx.storeVariant.findFirst({ where: { barcode: line.barcode.trim() }, include })
        : null;

    if (!variant) throw new NotFoundException('Urun bulunamadi (barkod veya varyant gecersiz)');
    if (!variant.active) throw new BadRequestException('Bu urun satista degil');
    return { ...variant, stock: variant.stocks[0]?.stock ?? 0 };
  }

  /** Toplamlari kafe ile AYNI hesap fonksiyonundan uretir */
  async recalculate(tx: Tx, saleId: string) {
    const sale = await tx.storeSale.findUnique({ where: { id: saleId }, include: { lines: true } });
    if (!sale) throw new NotFoundException('Satis bulunamadi');

    const inputs: PricedLineInput[] = sale.lines.map((line) => ({
      id: line.id,
      name: line.name,
      unitPrice: line.unitPrice,
      quantity: line.quantity,
      vatRate: line.vatRate as VatRate,
      discount:
        line.discountType && line.discountValue !== null
          ? { type: line.discountType, value: line.discountValue }
          : null,
    }));

    const totals = calculateOrder(
      inputs,
      sale.discountType && sale.discountValue !== null
        ? { type: sale.discountType, value: sale.discountValue }
        : null,
    );

    for (const line of totals.lines) {
      await tx.storeSaleLine.update({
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

    return tx.storeSale.update({
      where: { id: saleId },
      data: {
        subtotal: totals.subtotal,
        lineDiscountTotal: totals.lineDiscountTotal,
        orderDiscountTotal: totals.orderDiscountTotal,
        netTotal: totals.netTotal,
        vatTotal: totals.vatTotal,
        total: totals.total,
        vatBreakdown: totals.vatBreakdown as unknown as Prisma.InputJsonValue,
      },
      include: { lines: true },
    });
  }

  /** SA-260810-001 bicimli, gun icinde artan numara */
  private async nextSaleCode(tx: Tx): Promise<string> {
    return nextDailyCode('SA', (since) =>
      tx.storeSale.count({ where: { createdAt: { gte: since } } }),
    );
  }
}


/**
 * EAN-13 kontrol hanesi.
 * Soldan saga tek konumlar 1, cift konumlar 3 ile carpilir; toplamin 10'a
 * tamamlayani kontrol hanesidir. Barkod okuyucular bu haneyi dogrular.
 */
function eanCheckDigit(body: string): string {
  let sum = 0;
  for (let index = 0; index < body.length; index += 1) {
    const digit = Number(body[index]);
    sum += index % 2 === 0 ? digit : digit * 3;
  }
  return String((10 - (sum % 10)) % 10);
}

/** Varyantin birim stoklarinin toplami (tek birim sorgulandiysa o birimin stogu) */
function toplamStok(rows: Array<{ stock: number }>): number {
  return rows.reduce((sum, row) => sum + row.stock, 0);
}
