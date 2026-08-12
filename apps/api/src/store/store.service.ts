import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { calculateOrder, type DiscountInput, type PricedLineInput, type VatRate } from '@denoor/shared';
import { AuditService } from '../common/audit.service';
import type { AuthContext } from '../common/auth.decorators';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeService } from '../realtime/realtime.service';

type Tx = Prisma.TransactionClient;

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
  ) {}

  /** Barkod okutuldugunda kasada gorunecek bilgi */
  async findByBarcode(barcode: string) {
    const variant = await this.prisma.storeVariant.findUnique({
      where: { barcode: barcode.trim() },
      include: { product: { select: { id: true, name: true, price: true, vatRate: true } } },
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
      vatRate: variant.product.vatRate,
      stock: variant.stock,
    };
  }

  /** Stok matrisi: urun x beden x renk */
  async stockMatrix() {
    const products = await this.prisma.storeProduct.findMany({
      where: { active: true },
      orderBy: { name: 'asc' },
      include: {
        category: { select: { id: true, name: true } },
        variants: { where: { active: true }, orderBy: [{ size: 'asc' }, { color: 'asc' }] },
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
        totalStock: product.variants.reduce((total, variant) => total + variant.stock, 0),
        variants: product.variants.map((variant) => ({
          id: variant.id,
          size: variant.size,
          color: variant.color,
          barcode: variant.barcode,
          price: variant.price ?? product.price,
          stock: variant.stock,
          critical: variant.stock <= variant.criticalStock,
        })),
      };
    });
  }

  /** Kritik stoktaki varyantlar — siparis verilmesi gerekenler */
  lowStock() {
    return this.prisma.$queryRaw<
      Array<{ id: string; name: string; size: string; color: string; stock: number }>
    >`SELECT v.id, p.name, v.size, v.color, v.stock
      FROM "StoreVariant" v
      JOIN "StoreProduct" p ON p.id = v."productId"
      WHERE v.active = true AND v.stock <= v."criticalStock"
      ORDER BY v.stock ASC, p.name ASC`;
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

  createProduct(input: {
    name: string;
    categoryId?: string;
    price: number;
    vatRate?: number;
    imageUrl?: string;
  }) {
    return this.prisma.storeProduct.create({
      data: {
        name: input.name,
        categoryId: input.categoryId ?? null,
        price: input.price,
        vatRate: input.vatRate ?? 10,
        imageUrl: input.imageUrl ?? null,
      },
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
    }>,
  ) {
    const product = await this.prisma.storeProduct.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Urun bulunamadi');
    return this.prisma.storeProduct.update({ where: { id }, data: input });
  }

  /**
   * Varyant ekler. Barkod verilmezse EAN-13 uyumlu bir barkod uretilir;
   * boylece isletme kendi etiketini basip okutabilir.
   */
  async createVariant(input: {
    productId: string;
    size: string;
    color: string;
    barcode?: string;
    price?: number;
    stock?: number;
    criticalStock?: number;
  }) {
    const product = await this.prisma.storeProduct.findUnique({ where: { id: input.productId } });
    if (!product) throw new NotFoundException('Urun bulunamadi');

    const barcode = input.barcode?.trim() || (await this.nextBarcode());
    const existing = await this.prisma.storeVariant.findUnique({ where: { barcode } });
    if (existing) throw new ConflictException('Bu barkod baska bir urunde kayitli');

    return this.prisma.storeVariant.create({
      data: {
        productId: input.productId,
        size: input.size,
        color: input.color,
        barcode,
        price: input.price ?? null,
        stock: input.stock ?? 0,
        criticalStock: input.criticalStock ?? 2,
      },
    });
  }

  async updateVariant(
    id: string,
    input: Partial<{
      size: string;
      color: string;
      barcode: string;
      price: number | null;
      criticalStock: number;
      active: boolean;
    }>,
  ) {
    const variant = await this.prisma.storeVariant.findUnique({ where: { id } });
    if (!variant) throw new NotFoundException('Varyant bulunamadi');
    if (input.barcode && input.barcode !== variant.barcode) {
      const clash = await this.prisma.storeVariant.findUnique({ where: { barcode: input.barcode } });
      if (clash) throw new ConflictException('Bu barkod baska bir urunde kayitli');
    }
    // Stok buradan degistirilmez; hareket birakmadan stok oynatmak izini bozar.
    return this.prisma.storeVariant.update({ where: { id }, data: input });
  }

  /** Isletmeye ozel EAN-13 barkod uretir (869 ulke onekiyle) */
  async nextBarcode(): Promise<string> {
    const count = await this.prisma.storeVariant.count();
    for (let attempt = 0; attempt < 50; attempt += 1) {
      const body = `869${String(1_000_000 + count + attempt).padStart(9, '0')}`.slice(0, 12);
      const barcode = body + eanCheckDigit(body);
      const clash = await this.prisma.storeVariant.findUnique({ where: { barcode } });
      if (!clash) return barcode;
    }
    throw new ConflictException('Barkod uretilemedi, elle girin');
  }

  /**
   * Sepeti kaydeder ve toplamlari hesaplar.
   * Odeme ayri adimdir; boylece fis kesilemezse satis PAID olmaz.
   */
  async createSale(
    auth: AuthContext,
    input: { lines: StoreSaleLineInput[]; discount?: DiscountInput | null },
  ) {
    if (input.lines.length === 0) throw new BadRequestException('Sepet bos');

    return this.prisma.$transaction(async (tx) => {
      const resolved = await Promise.all(
        input.lines.map(async (line) => {
          const variant = await this.resolveVariant(tx, line);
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
          code: await this.nextSaleCode(tx),
          discountType: input.discount?.type ?? null,
          discountValue: input.discount?.value ?? null,
          createdById: auth.userId,
          deviceId: auth.deviceId,
          lines: {
            create: resolved.map(({ line, variant }) => ({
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

  /** Odeme tamamlandiginda cagirilir: stok duser, satis kapanir */
  async completeSale(auth: AuthContext, saleId: string, shiftId: string) {
    const sale = await this.prisma.storeSale.findUnique({
      where: { id: saleId },
      include: { lines: true },
    });
    if (!sale) throw new NotFoundException('Satis bulunamadi');
    if (sale.status === 'PAID') return sale;

    const completed = await this.prisma.$transaction(async (tx) => {
      for (const line of sale.lines) {
        if (!line.variantId) continue;
        const variant = await tx.storeVariant.findUnique({ where: { id: line.variantId } });
        if (!variant) continue;

        const after = variant.stock - line.quantity;
        await tx.storeVariant.update({ where: { id: variant.id }, data: { stock: after } });
        await tx.storeStockMove.create({
          data: {
            variantId: variant.id,
            type: 'SALE',
            quantity: -line.quantity,
            beforeQty: variant.stock,
            afterQty: after,
            note: `Satis ${sale.code}`,
            createdById: auth.userId,
          },
        });
      }

      return tx.storeSale.update({
        where: { id: saleId },
        data: { status: 'PAID', closedAt: new Date(), shiftId },
        include: { lines: true },
      });
    });

    this.realtime.storeSale({ saleId, code: sale.code, total: sale.total });
    this.realtime.stockChanged({ reason: 'store-sale', saleId });
    return completed;
  }

  /**
   * Iade / degisim.
   * Defolu mal "restock: false" ile geri alinir; stoga eklenmez.
   */
  async createReturn(
    auth: AuthContext,
    input: {
      originalSaleId?: string;
      type: 'RETURN' | 'EXCHANGE';
      reason: string;
      lines: Array<{ variantId: string; quantity: number; restock?: boolean }>;
    },
  ) {
    if (input.lines.length === 0) throw new BadRequestException('Iade kalemi yok');

    const result = await this.prisma.$transaction(async (tx) => {
      let total = 0;
      const lines: Array<{
        variantId: string;
        quantity: number;
        unitPrice: number;
        total: number;
        restock: boolean;
      }> = [];

      for (const line of input.lines) {
        const variant = await tx.storeVariant.findUnique({
          where: { id: line.variantId },
          include: { product: true },
        });
        if (!variant) throw new NotFoundException('Varyant bulunamadi');

        const unitPrice = variant.price ?? variant.product.price;
        const lineTotal = unitPrice * line.quantity;
        total += lineTotal;
        lines.push({
          variantId: variant.id,
          quantity: line.quantity,
          unitPrice,
          total: lineTotal,
          restock: line.restock ?? true,
        });

        if (line.restock ?? true) {
          const after = variant.stock + line.quantity;
          await tx.storeVariant.update({ where: { id: variant.id }, data: { stock: after } });
          await tx.storeStockMove.create({
            data: {
              variantId: variant.id,
              type: 'RETURN',
              quantity: line.quantity,
              beforeQty: variant.stock,
              afterQty: after,
              note: `Iade: ${input.reason}`,
              createdById: auth.userId,
            },
          });
        }
      }

      return tx.storeReturn.create({
        data: {
          originalSaleId: input.originalSaleId ?? null,
          type: input.type,
          reason: input.reason,
          total,
          createdById: auth.userId,
          lines: { create: lines },
        },
        include: { lines: true },
      });
    });

    await this.audit.record(auth, {
      action: 'store.return',
      entity: 'StoreReturn',
      entityId: result.id,
      after: { total: result.total, type: input.type, reason: input.reason },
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

      const after = variant.stock + input.quantity;
      if (after < 0) throw new BadRequestException('Stok negatife dusemez');

      await tx.storeVariant.update({ where: { id: variant.id }, data: { stock: after } });
      return tx.storeStockMove.create({
        data: {
          variantId: variant.id,
          type: 'COUNT_ADJUST',
          quantity: input.quantity,
          beforeQty: variant.stock,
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

  listSales(limit = 50) {
    return this.prisma.storeSale.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        lines: true,
        createdBy: { select: { name: true } },
        documents: { select: { state: true, receiptNo: true } },
      },
    });
  }

  async getSale(id: string) {
    const sale = await this.prisma.storeSale.findUnique({
      where: { id },
      include: { lines: true, payments: true, documents: true },
    });
    if (!sale) throw new NotFoundException('Satis bulunamadi');
    return sale;
  }

  // ------------------------------------------------------------- yardimci

  private async resolveVariant(tx: Tx, line: StoreSaleLineInput) {
    const variant = line.variantId
      ? await tx.storeVariant.findUnique({
          where: { id: line.variantId },
          include: { product: true },
        })
      : line.barcode
        ? await tx.storeVariant.findUnique({
            where: { barcode: line.barcode.trim() },
            include: { product: true },
          })
        : null;

    if (!variant) throw new NotFoundException('Urun bulunamadi (barkod veya varyant gecersiz)');
    if (!variant.active) throw new BadRequestException('Bu urun satista degil');
    return variant;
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

  private async nextSaleCode(tx: Tx): Promise<string> {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const stamp = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    const count = await tx.storeSale.count({ where: { createdAt: { gte: startOfDay } } });
    return `SA-${stamp}-${String(count + 1).padStart(3, '0')}`;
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
