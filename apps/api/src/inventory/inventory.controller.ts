import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Permission } from '@denoor/shared';
import { z } from 'zod';
import { CurrentUser, RequirePermission, type AuthContext } from '../common/auth.decorators';
import { zodBody } from '../common/zod-validation.pipe';
import { InventoryService } from './inventory.service';

const consumeSchema = z.object({
  ingredientId: z.string().min(1),
  quantity: z.number().positive('Miktar sifirdan buyuk olmali'),
  note: z.string().max(200).optional(),
});

const produceSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().positive('Adet sifirdan buyuk olmali').max(1000),
  note: z.string().max(200).optional(),
});

const wasteSchema = z.object({
  ingredientId: z.string().min(1),
  quantity: z.number().positive(),
  reason: z.string().min(2, 'Fire sebebi yazilmali').max(200),
});

/**
 * Mal kabul kalemi. Malzeme ya listeden secilir ya da tam burada tanimlanir:
 * tedarikci listede olmayan bir sey birakinca (yeni bir surup gibi) mal
 * kabul beklemesin, tanimi da bu ekran acsin.
 */
const receiveLineSchema = z
  .object({
    ingredientId: z.string().min(1).optional(),
    newIngredient: z
      .object({
        name: z.string().min(2, 'Malzeme adi en az 2 karakter').max(80),
        kind: z.enum(['CONSUMABLE', 'EQUIPMENT']).optional(),
        unit: z.enum(['KG', 'G', 'L', 'ML', 'PCS', 'PACK']),
        criticalQty: z.number().min(0).optional(),
      })
      .optional(),
    quantity: z.number().positive(),
    /** Birim maliyet kurus cinsinden */
    unitCost: z.number().int().min(0),
  })
  .refine((line) => Boolean(line.ingredientId) || Boolean(line.newIngredient), {
    message: 'Malzeme secilmeli ya da yeni malzeme tanimlanmali',
  });

const receiveSchema = z.object({
  supplier: z.string().min(2, 'Tedarikci adi yazilmali'),
  documentNo: z.string().max(50).optional(),
  note: z.string().max(200).optional(),
  lines: z.array(receiveLineSchema).min(1, 'En az bir kalem girilmeli'),
});

const ingredientSchema = z.object({
  name: z.string().min(2, 'Malzeme adi en az 2 karakter'),
  /** Sarf malzemesi mi, demirbas mi (fincan/tabak) */
  kind: z.enum(['CONSUMABLE', 'EQUIPMENT']).optional(),
  unit: z.enum(['KG', 'G', 'L', 'ML', 'PCS', 'PACK']),
  criticalQty: z.number().min(0).optional(),
  /** Birim maliyet kurus */
  unitCost: z.number().int().min(0).optional(),
  supplier: z.string().max(100).optional(),
  imageUrl: z.string().max(300).optional(),
  openingQty: z.number().min(0).optional(),
});

const ingredientUpdateSchema = ingredientSchema.partial().extend({
  active: z.boolean().optional(),
  supplier: z.string().max(100).nullable().optional(),
  imageUrl: z.string().max(300).nullable().optional(),
});

const countSchema = z.object({
  note: z.string().max(200).optional(),
  lines: z
    .array(z.object({ ingredientId: z.string().min(1), countedQty: z.number().min(0) }))
    .min(1),
});

@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  /**
   * Malzeme listesi. Miktarlar cihazin bulundugu birime aittir; yonetim
   * ekrani `?outletId=` ile baska bir birime bakabilir.
   */
  @Get()
  list(
    @CurrentUser() auth: AuthContext,
    @Query('kind') kind?: 'CONSUMABLE' | 'EQUIPMENT',
    @Query('outletId') outletId?: string,
  ) {
    return this.inventory.list(outletId ?? auth.outletId, kind);
  }

  /** Kritik seviyedeki malzemeler — mutfak ekraninin uyari seridi */
  @Get('critical')
  critical(@CurrentUser() auth: AuthContext, @Query('outletId') outletId?: string) {
    return this.inventory.critical(outletId ?? auth.outletId);
  }

  @Get('history')
  history(
    @Query('ingredientId') ingredientId?: string,
    @Query('limit') limit?: string,
    @Query('outletId') outletId?: string,
  ) {
    return this.inventory.history(ingredientId, limit ? Number(limit) : 100, outletId);
  }

  @Post('ingredients')
  @RequirePermission(Permission.PRODUCT_MANAGE)
  createIngredient(
    @CurrentUser() auth: AuthContext,
    @Body(zodBody(ingredientSchema)) body: z.infer<typeof ingredientSchema>,
    @Query('outletId') outletId?: string,
  ) {
    return this.inventory.createIngredient(outletId ?? auth.outletId, body);
  }

  @Patch('ingredients/:id')
  @RequirePermission(Permission.PRODUCT_MANAGE)
  updateIngredient(
    @Param('id') id: string,
    @CurrentUser() auth: AuthContext,
    @Body(zodBody(ingredientUpdateSchema)) body: z.infer<typeof ingredientUpdateSchema>,
    @Query('outletId') outletId?: string,
  ) {
    return this.inventory.updateIngredient(outletId ?? auth.outletId, id, body);
  }

  @Post('consume')
  @RequirePermission(Permission.KITCHEN_CONSUME)
  consume(
    @CurrentUser() auth: AuthContext,
    @Body(zodBody(consumeSchema)) body: z.infer<typeof consumeSchema>,
  ) {
    return this.inventory.consume(auth, body);
  }

  /** Recetesi tanimli urunler — mutfak uretim ekrani */
  @Get('producible')
  @RequirePermission(Permission.KITCHEN_CONSUME)
  producible() {
    return this.inventory.producible();
  }

  /** Urun uretildi: recetedeki malzemeler stoktan duser */
  @Post('produce')
  @RequirePermission(Permission.KITCHEN_CONSUME)
  produce(
    @CurrentUser() auth: AuthContext,
    @Body(zodBody(produceSchema)) body: z.infer<typeof produceSchema>,
  ) {
    return this.inventory.produce(auth, body);
  }

  @Post('waste')
  @RequirePermission(Permission.KITCHEN_WASTE)
  waste(@CurrentUser() auth: AuthContext, @Body(zodBody(wasteSchema)) body: z.infer<typeof wasteSchema>) {
    return this.inventory.waste(auth, body);
  }

  @Post('receive')
  @RequirePermission(Permission.KITCHEN_RECEIVE)
  receive(
    @CurrentUser() auth: AuthContext,
    @Body(zodBody(receiveSchema)) body: z.infer<typeof receiveSchema>,
  ) {
    return this.inventory.receive(auth, body);
  }

  @Post('count')
  @RequirePermission(Permission.KITCHEN_COUNT)
  count(@CurrentUser() auth: AuthContext, @Body(zodBody(countSchema)) body: z.infer<typeof countSchema>) {
    return this.inventory.count(auth, body);
  }
}
