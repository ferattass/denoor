import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma, type StockMoveType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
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
  ) {}

  list(kind?: 'CONSUMABLE' | 'EQUIPMENT') {
    return this.prisma.ingredient.findMany({
      where: { active: true, ...(kind ? { kind } : {}) },
      orderBy: { name: 'asc' },
    });
  }

  /** Yeni malzeme tanimi */
  createIngredient(input: {
    name: string;
    kind?: 'CONSUMABLE' | 'EQUIPMENT';
    unit: 'KG' | 'G' | 'L' | 'ML' | 'PCS' | 'PACK';
    criticalQty?: number;
    unitCost?: number;
    supplier?: string;
    imageUrl?: string;
    openingQty?: number;
  }) {
    return this.prisma.ingredient.create({
      data: {
        name: input.name,
        kind: input.kind ?? 'CONSUMABLE',
        unit: input.unit,
        criticalQty: input.criticalQty ?? 0,
        unitCost: input.unitCost ?? 0,
        supplier: input.supplier ?? null,
        imageUrl: input.imageUrl ?? null,
        currentQty: input.openingQty ?? 0,
      },
    });
  }

  /** Malzeme bilgisi guncelleme — miktar buradan DEGISTIRILMEZ, hareketle degisir */
  async updateIngredient(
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
    return this.prisma.ingredient.update({ where: { id }, data: input });
  }

  /** Kritik seviyenin altina dusmus malzemeler — mutfak ve yonetim uyarisi */
  async critical() {
    const rows = await this.prisma.$queryRaw<
      Array<{
        id: string;
        name: string;
        kind: string;
        currentQty: Prisma.Decimal;
        criticalQty: Prisma.Decimal;
        unit: string;
      }>
    >`SELECT id, name, kind, "currentQty", "criticalQty", unit
      FROM "Ingredient"
      WHERE active = true AND "currentQty" <= "criticalQty"
      ORDER BY ("currentQty" - "criticalQty") ASC`;
    return rows;
  }

  history(ingredientId?: string, limit = 100) {
    return this.prisma.stockMove.findMany({
      where: ingredientId ? { ingredientId } : {},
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

    const delta = new Prisma.Decimal(input.quantity);
    const before = ingredient.currentQty;
    const after = before.plus(delta);

    const move = await tx.stockMove.create({
      data: {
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

    await tx.ingredient.update({
      where: { id: ingredient.id },
      data: { currentQty: after },
    });

    return {
      move,
      ingredient: { ...ingredient, currentQty: after },
      /// Bu hareketle kritik seviyeye dustu mu
      becameCritical: before.greaterThan(ingredient.criticalQty) && after.lessThanOrEqualTo(ingredient.criticalQty),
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
      lines: Array<{ ingredientId: string; quantity: number; unitCost: number }>;
    },
  ) {
    return this.prisma.$transaction(async (tx) => {
      const total = input.lines.reduce(
        (sum, line) => sum + Math.round(line.quantity * line.unitCost),
        0,
      );

      const receipt = await tx.goodsReceipt.create({
        data: {
          supplier: input.supplier,
          documentNo: input.documentNo ?? null,
          note: input.note ?? null,
          total,
          receivedById: auth.userId,
          lines: {
            create: input.lines.map((line) => ({
              ingredientId: line.ingredientId,
              quantity: line.quantity,
              unitCost: line.unitCost,
              total: Math.round(line.quantity * line.unitCost),
            })),
          },
        },
        include: { lines: true },
      });

      for (const line of input.lines) {
        await this.applyMove(tx, auth, {
          ingredientId: line.ingredientId,
          type: 'PURCHASE',
          quantity: Math.abs(line.quantity),
          unitCost: line.unitCost,
          note: `Mal kabul: ${input.supplier}`,
        });
        // Alis fiyati degistiyse birim maliyeti guncelle (son alis fiyati)
        await tx.ingredient.update({
          where: { id: line.ingredientId },
          data: { unitCost: line.unitCost },
        });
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
        const counted = new Prisma.Decimal(line.countedQty);
        const difference = counted.minus(ingredient.currentQty);
        countLines.push({
          ingredientId: ingredient.id,
          expectedQty: ingredient.currentQty,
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
          countedById: auth.userId,
          note: input.note ?? null,
          lines: { create: countLines },
        },
        include: { lines: true },
      });

      this.realtime.stockChanged({ reason: 'count', countId: record.id });
      return record;
    });
  }

  /**
   * Recetesi olan urunler mutfaga iletildiginde malzemeyi otomatik duser.
   * Recetesi olmayan urun sessizce atlanir.
   */
  async consumeRecipes(
    tx: Tx,
    auth: AuthContext,
    items: Array<{ productId: string; quantity: number }>,
    orderId: string,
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
        note: 'Recete dusumu',
        orderId,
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
    this.realtime.stockChanged({ reason: 'recipe', orderId });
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
