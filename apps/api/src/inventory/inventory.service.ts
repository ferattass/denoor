import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma, type StockMoveType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { requireTenantId } from '../prisma/tenant-context';
import { OutletsService } from '../outlets/outlets.service';
import { RealtimeService } from '../realtime/realtime.service';
import type { AuthContext } from '../common/auth.decorators';

export interface StockMoveInput {
  ingredientId: string;
  type: StockMoveType;
  /** Artis pozitif, azalis negatif */
  quantity: Prisma.Decimal | number;
  note?: string;
  orderId?: string;
  unitCost?: number;
}

type Tx = Prisma.TransactionClient;

/** Malzeme tanimi. Miktar burada degil, birimin stok satirinda tutulur. */
export interface IngredientInput {
  name: string;
  kind?: 'CONSUMABLE' | 'EQUIPMENT';
  unit: 'KG' | 'G' | 'L' | 'ML' | 'PCS' | 'PACK';
  criticalQty?: number;
  /** Birim maliyet kurus */
  unitCost?: number;
  supplier?: string;
  imageUrl?: string;
  openingQty?: number;
}

/**
 * Mutfak stogu.
 *
 * Her hareket "oncesi/sonrasi" ile yazilir. Boylece stok bugun tutmuyorsa
 * hangi hareketin bozdugu tek bakista gorulur; miktar sonradan yeniden
 * hesaplanmaz, tarihce hep dogru kalir.
 */
@Injectable()
export class InventoryService {
  private readonly logger = new Logger(InventoryService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeService,
    private readonly outlets: OutletsService,
  ) {}

  /**
   * Malzeme listesi — miktarlar VERILEN BIRIME aittir.
   * Malzemenin tanimi isletme genelindedir, miktari birime gore degisir.
   */
  async list(outletId: string, kind?: 'CONSUMABLE' | 'EQUIPMENT') {
    const rows = await this.prisma.ingredient.findMany({
      where: { active: true, ...(kind ? { kind } : {}) },
      orderBy: { name: 'asc' },
      include: { stocks: { where: { outletId }, take: 1 } },
    });

    return rows.map(({ stocks, ...ingredient }) => ({
      ...ingredient,
      currentQty: stocks[0]?.currentQty ?? new Prisma.Decimal(0),
      criticalQty: stocks[0]?.criticalQty ?? new Prisma.Decimal(0),
    }));
  }

  /** Yeni malzeme tanimi. Acilis miktari VERILEN BIRIME yazilir. */
  createIngredient(outletId: string, input: IngredientInput) {
    return this.prisma.$transaction((tx) => this.createIngredientIn(tx, outletId, input));
  }

  /**
   * Malzeme tanimini ACIK BIR ISLEM ICINDE acar. Mal kabul, listede olmayan
   * malzemeyi kendi isleminin icinde tanimlar; ayri islem acilsa fis ile
   * tanim birbirinden kopabilirdi.
   */
  private async createIngredientIn(tx: Tx, outletId: string, input: IngredientInput) {
    const ingredient = await tx.ingredient.create({
      data: {
        name: input.name,
        kind: input.kind ?? 'CONSUMABLE',
        unit: input.unit,
        unitCost: input.unitCost ?? 0,
        supplier: input.supplier ?? null,
        imageUrl: input.imageUrl ?? null,
      },
    });

    // Tanim isletme geneli, miktar birime ait: yeni malzeme butun kafe
    // birimlerinde 0 ile acilir, acilis miktari yalnizca bu birime yazilir.
    await this.outlets.attachIngredientToOutlets(ingredient.id, input.criticalQty ?? 0, tx);
    await tx.ingredientStock.update({
      where: { outletId_ingredientId: { outletId, ingredientId: ingredient.id } },
      data: { currentQty: input.openingQty ?? 0, criticalQty: input.criticalQty ?? 0 },
    });

    return {
      ...ingredient,
      currentQty: new Prisma.Decimal(input.openingQty ?? 0),
      criticalQty: new Prisma.Decimal(input.criticalQty ?? 0),
    };
  }

  /**
   * Mal kabulde listede olmayan malzeme (yeni bir surup, yeni bir bardak).
   * Ayni adda kayit varsa — pasife alinmis olsa bile — yenisi ACILMAZ:
   * "Surup" iki kere listelenirse stok da rapor da ikiye bolunur.
   */
  private async resolveNewIngredient(
    tx: Tx,
    outletId: string,
    input: { name: string; kind?: 'CONSUMABLE' | 'EQUIPMENT'; unit: IngredientInput['unit']; criticalQty?: number },
  ): Promise<string> {
    const name = input.name.trim();
    const existing = await tx.ingredient.findFirst({
      where: { name: { equals: name, mode: 'insensitive' } },
    });

    if (existing) {
      if (!existing.active) {
        await tx.ingredient.update({ where: { id: existing.id }, data: { active: true } });
      }
      return existing.id;
    }

    const created = await this.createIngredientIn(tx, outletId, {
      name,
      kind: input.kind,
      unit: input.unit,
      criticalQty: input.criticalQty,
    });
    return created.id;
  }

  /** Malzeme bilgisi guncelleme — miktar buradan DEGISTIRILMEZ, hareketle degisir */
  async updateIngredient(
    outletId: string,
    id: string,
    input: Partial<{
      name: string;
      kind: 'CONSUMABLE' | 'EQUIPMENT';
      unit: 'KG' | 'G' | 'L' | 'ML' | 'PCS' | 'PACK';
      criticalQty: number;
      unitCost: number;
      supplier: string | null;
      imageUrl: string | null;
      active: boolean;
    }>,
  ) {
    const ingredient = await this.prisma.ingredient.findUnique({ where: { id } });
    if (!ingredient) throw new NotFoundException('Malzeme bulunamadi');

    const { criticalQty, ...definition } = input;

    // Kritik seviye birime ozeldir: merkez sube ile kucuk sube ayni esikte
    // calismak zorunda degil.
    if (criticalQty !== undefined) {
      await this.prisma.ingredientStock.upsert({
        where: { outletId_ingredientId: { outletId, ingredientId: id } },
        create: { outletId, ingredientId: id, criticalQty },
        update: { criticalQty },
      });
    }

    return this.prisma.ingredient.update({ where: { id }, data: definition });
  }

  /** Kritik seviyenin altina dusmus malzemeler — VERILEN BIRIMDE */
  async critical(outletId: string) {
    const rows = await this.prisma.$queryRaw<
      Array<{
        id: string;
        name: string;
        kind: string;
        currentQty: Prisma.Decimal;
        criticalQty: Prisma.Decimal;
        unit: string;
      }>
      // Ham SQL sorgu katmanindaki isletme korumasindan gecmez; sinir burada
      // elle yazilir.
    >`SELECT i.id, i.name, i.kind, s."currentQty", s."criticalQty", i.unit
      FROM "IngredientStock" s
      JOIN "Ingredient" i ON i.id = s."ingredientId"
      WHERE s."tenantId" = ${requireTenantId()}
        AND s."outletId" = ${outletId}
        AND i.active = true
        AND s."currentQty" <= s."criticalQty"
      ORDER BY (s."currentQty" - s."criticalQty") ASC`;
    return rows;
  }

  history(ingredientId?: string, limit = 100, outletId?: string) {
    return this.prisma.stockMove.findMany({
      where: {
        ...(ingredientId ? { ingredientId } : {}),
        ...(outletId ? { outletId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        ingredient: { select: { name: true, unit: true } },
        createdBy: { select: { name: true } },
      },
    });
  }

  /**
   * Tek bir stok hareketi uygular ve malzemenin anlik miktarini gunceller.
   * Ayni islem icinde birden fazla hareket varsa (recete dusumu) ayni
   * transaction gecirilir.
   */
  async applyMove(tx: Tx, auth: AuthContext, input: StockMoveInput) {
    const ingredient = await tx.ingredient.findUnique({ where: { id: input.ingredientId } });
    if (!ingredient) throw new NotFoundException('Malzeme bulunamadi');

    // Miktar malzemenin kendisinde degil, CIHAZIN BULUNDUGU BIRIMDE tutulur.
    const stock = await this.outlets.ingredientStock(tx, auth.outletId, ingredient.id);

    const delta = new Prisma.Decimal(input.quantity);
    const before = stock.currentQty;
    const after = before.plus(delta);

    const move = await tx.stockMove.create({
      data: {
        outletId: auth.outletId,
        ingredientId: ingredient.id,
        type: input.type,
        quantity: delta,
        beforeQty: before,
        afterQty: after,
        unitCost: input.unitCost ?? ingredient.unitCost,
        note: input.note ?? null,
        orderId: input.orderId ?? null,
        createdById: auth.userId,
        deviceId: auth.deviceId,
      },
    });

    await tx.ingredientStock.update({
      where: { id: stock.id },
      data: { currentQty: after },
    });

    return {
      move,
      ingredient: { ...ingredient, currentQty: after, criticalQty: stock.criticalQty },
      /// Bu hareketle kritik seviyeye dustu mu
      becameCritical:
        before.greaterThan(stock.criticalQty) && after.lessThanOrEqualTo(stock.criticalQty),
    };
  }

  /** Mutfak telefonundan "kullandim" girisi */
  async consume(auth: AuthContext, input: { ingredientId: string; quantity: number; note?: string }) {
    const result = await this.prisma.$transaction((tx) =>
      this.applyMove(tx, auth, {
        ingredientId: input.ingredientId,
        type: 'CONSUMPTION',
        quantity: -Math.abs(input.quantity),
        ...(input.note ? { note: input.note } : {}),
      }),
    );
    this.broadcast(result);
    return result.ingredient;
  }

  /** Fire / bozulma */
  async waste(auth: AuthContext, input: { ingredientId: string; quantity: number; reason: string }) {
    const result = await this.prisma.$transaction((tx) =>
      this.applyMove(tx, auth, {
        ingredientId: input.ingredientId,
        type: 'WASTE',
        quantity: -Math.abs(input.quantity),
        note: input.reason,
      }),
    );
    this.broadcast(result);
    return result.ingredient;
  }

  /** Mal kabul — birden fazla kalem tek belgede */
  async receive(
    auth: AuthContext,
    input: {
      supplier: string;
      documentNo?: string;
      note?: string;
      lines: Array<{
        ingredientId?: string;
        /** Listede olmayan malzeme mal kabul sirasinda tanimlanir */
        newIngredient?: {
          name: string;
          kind?: 'CONSUMABLE' | 'EQUIPMENT';
          unit: IngredientInput['unit'];
          criticalQty?: number;
        };
        quantity: number;
        unitCost: number;
      }>;
    },
  ) {
    return this.prisma.$transaction(async (tx) => {
      // Once malzemeler netlesir: listeden secilen aynen gecer, yeni tanim
      // burada acilir. Fis her zaman gercek bir malzeme id'siyle yazilir.
      const lines: Array<{ ingredientId: string; quantity: number; unitCost: number }> = [];
      for (const line of input.lines) {
        const ingredientId =
          line.ingredientId ??
          (line.newIngredient
            ? await this.resolveNewIngredient(tx, auth.outletId, line.newIngredient)
            : undefined);
        if (!ingredientId) throw new BadRequestException('Malzeme secilmeli');
        lines.push({ ingredientId, quantity: line.quantity, unitCost: line.unitCost });
      }

      const total = lines.reduce(
        (sum, line) => sum + Math.round(line.quantity * line.unitCost),
        0,
      );

      const receipt = await tx.goodsReceipt.create({
        data: {
          outletId: auth.outletId,
          supplier: input.supplier,
          documentNo: input.documentNo ?? null,
          note: input.note ?? null,
          total,
          receivedById: auth.userId,
          lines: {
            create: lines.map((line) => ({
              outletId: auth.outletId,
              ingredientId: line.ingredientId,
              quantity: line.quantity,
              unitCost: line.unitCost,
              total: Math.round(line.quantity * line.unitCost),
            })),
          },
        },
        include: { lines: true },
      });

      for (const line of lines) {
        await this.applyMove(tx, auth, {
          ingredientId: line.ingredientId,
          type: 'PURCHASE',
          quantity: Math.abs(line.quantity),
          unitCost: line.unitCost,
          note: `Mal kabul: ${input.supplier}`,
        });
        // Alis fiyati degistiyse birim maliyeti guncelle (son alis fiyati).
        // Fiyat girilmediyse eskisi korunur: bos birakilan alan bilinen
        // maliyeti sifirlamamali, yoksa kar/zarar yanlis cikar.
        if (line.unitCost > 0) {
          await tx.ingredient.update({
            where: { id: line.ingredientId },
            data: { unitCost: line.unitCost },
          });
        }
      }

      this.realtime.stockChanged({ reason: 'purchase', receiptId: receipt.id });
      return receipt;
    });
  }

  /** Gun sonu sayimi — sistem ile fiili arasindaki fark duzeltilir */
  async count(
    auth: AuthContext,
    input: { note?: string; lines: Array<{ ingredientId: string; countedQty: number }> },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const countLines: Array<{
        ingredientId: string;
        expectedQty: Prisma.Decimal;
        countedQty: Prisma.Decimal;
        difference: Prisma.Decimal;
      }> = [];

      for (const line of input.lines) {
        const ingredient = await tx.ingredient.findUnique({ where: { id: line.ingredientId } });
        if (!ingredient) continue;

        // Sayim BU BIRIMIN stoguna gore yapilir; baska subenin deposu karismaz.
        const stock = await this.outlets.ingredientStock(tx, auth.outletId, ingredient.id);
        const counted = new Prisma.Decimal(line.countedQty);
        const difference = counted.minus(stock.currentQty);
        countLines.push({
          ingredientId: ingredient.id,
          expectedQty: stock.currentQty,
          countedQty: counted,
          difference,
        });

        if (!difference.isZero()) {
          await this.applyMove(tx, auth, {
            ingredientId: ingredient.id,
            type: 'COUNT_ADJUST',
            quantity: difference,
            note: 'Sayim duzeltmesi',
          });
        }
      }

      const record = await tx.stockCount.create({
        data: {
          outletId: auth.outletId,
          countedById: auth.userId,
          note: input.note ?? null,
          lines: { create: countLines.map((line) => ({ ...line, outletId: auth.outletId })) },
        },
        include: { lines: true },
      });

      this.realtime.stockChanged({ reason: 'count', countId: record.id });
      return record;
    });
  }

  /** Mutfak uretim ekrani: recetesi tanimli urunler ve malzemeleri */
  producible() {
    return this.prisma.product.findMany({
      where: { active: true, recipe: { some: {} } },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        sku: true,
        imageUrl: true,
        recipe: {
          select: {
            quantity: true,
            ingredient: { select: { id: true, name: true, unit: true } },
          },
        },
      },
    });
  }

  /**
   * Uretim: mutfakta bir urun yapildi (ornegin bir holka pasta), recetesindeki
   * malzemeler adet kadar stoktan duser. Satistan bagimsizdir.
   */
  async produce(auth: AuthContext, input: { productId: string; quantity: number; note?: string }) {
    const product = await this.prisma.product.findUnique({
      where: { id: input.productId },
      select: { name: true, _count: { select: { recipe: true } } },
    });
    if (!product) throw new NotFoundException('Urun bulunamadi');
    if (product._count.recipe === 0) {
      throw new BadRequestException(`${product.name} icin recete tanimli degil`);
    }

    const note = `Uretim: ${input.quantity} x ${product.name}${input.note ? ` — ${input.note}` : ''}`;
    await this.prisma.$transaction((tx) =>
      this.consumeRecipes(tx, auth, [{ productId: input.productId, quantity: input.quantity }], undefined, note),
    );
    return { ok: true };
  }

  /**
   * Recetesi olan urunler mutfaga iletildiginde (ya da uretildiginde)
   * malzemeyi otomatik duser. Recetesi olmayan urun sessizce atlanir.
   */
  async consumeRecipes(
    tx: Tx,
    auth: AuthContext,
    items: Array<{ productId: string; quantity: number }>,
    orderId?: string,
    note = 'Recete dusumu',
  ): Promise<void> {
    if (items.length === 0) return;

    const recipes = await tx.recipeItem.findMany({
      where: { productId: { in: items.map((item) => item.productId) } },
    });
    if (recipes.length === 0) return;

    // Ayni malzeme birden fazla urunde geciyorsa tek harekette topla.
    const totals = new Map<string, Prisma.Decimal>();
    for (const item of items) {
      for (const recipe of recipes.filter((r) => r.productId === item.productId)) {
        const current = totals.get(recipe.ingredientId) ?? new Prisma.Decimal(0);
        totals.set(recipe.ingredientId, current.plus(recipe.quantity.times(item.quantity)));
      }
    }

    for (const [ingredientId, quantity] of totals) {
      const result = await this.applyMove(tx, auth, {
        ingredientId,
        type: 'CONSUMPTION',
        quantity: quantity.negated(),
        note,
        ...(orderId ? { orderId } : {}),
      });
      if (result.becameCritical) {
        this.realtime.stockCritical({
          ingredientId,
          name: result.ingredient.name,
          currentQty: result.ingredient.currentQty.toString(),
          unit: result.ingredient.unit,
        });
      }
    }
    this.realtime.stockChanged({ reason: 'recipe', ...(orderId ? { orderId } : {}) });
  }

  private broadcast(result: Awaited<ReturnType<InventoryService['applyMove']>>): void {
    this.realtime.stockChanged({
      ingredientId: result.ingredient.id,
      name: result.ingredient.name,
      currentQty: result.ingredient.currentQty.toString(),
      unit: result.ingredient.unit,
    });
    if (result.becameCritical) {
      this.logger.warn(`Kritik stok: ${result.ingredient.name}`);
      this.realtime.stockCritical({
        ingredientId: result.ingredient.id,
        name: result.ingredient.name,
        currentQty: result.ingredient.currentQty.toString(),
        criticalQty: result.ingredient.criticalQty.toString(),
        unit: result.ingredient.unit,
      });
    }
  }
}
