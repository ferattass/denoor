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

const wasteSchema = z.object({
  ingredientId: z.string().min(1),
  quantity: z.number().positive(),
  reason: z.string().min(2, 'Fire sebebi yazilmali').max(200),
});

const receiveSchema = z.object({
  supplier: z.string().min(2, 'Tedarikci adi yazilmali'),
  documentNo: z.string().max(50).optional(),
  note: z.string().max(200).optional(),
  lines: z
    .array(
      z.object({
        ingredientId: z.string().min(1),
        quantity: z.number().positive(),
        /** Birim maliyet kurus cinsinden */
        unitCost: z.number().int().min(0),
      }),
    )
    .min(1, 'En az bir kalem girilmeli'),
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

  /** kind verilmezse sarf + demirbas birlikte doner */
  @Get()
  list(@Query('kind') kind?: 'CONSUMABLE' | 'EQUIPMENT') {
    return this.inventory.list(kind);
  }

  /** Kritik seviyedeki malzemeler — mutfak ekraninin uyari seridi */
  @Get('critical')
  critical() {
    return this.inventory.critical();
  }

  @Get('history')
  history(@Query('ingredientId') ingredientId?: string, @Query('limit') limit?: string) {
    return this.inventory.history(ingredientId, limit ? Number(limit) : 100);
  }

  @Post('ingredients')
  @RequirePermission(Permission.PRODUCT_MANAGE)
  createIngredient(@Body(zodBody(ingredientSchema)) body: z.infer<typeof ingredientSchema>) {
    return this.inventory.createIngredient(body);
  }

  @Patch('ingredients/:id')
  @RequirePermission(Permission.PRODUCT_MANAGE)
  updateIngredient(
    @Param('id') id: string,
    @Body(zodBody(ingredientUpdateSchema)) body: z.infer<typeof ingredientUpdateSchema>,
  ) {
    return this.inventory.updateIngredient(id, body);
  }

  @Post('consume')
  @RequirePermission(Permission.KITCHEN_CONSUME)
  consume(
    @CurrentUser() auth: AuthContext,
    @Body(zodBody(consumeSchema)) body: z.infer<typeof consumeSchema>,
  ) {
    return this.inventory.consume(auth, body);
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
