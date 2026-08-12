import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { PaymentMethod, Permission } from '@denoor/shared';
import { z } from 'zod';
import { CurrentUser, RequirePermission, type AuthContext } from '../common/auth.decorators';
import { zodBody } from '../common/zod-validation.pipe';
import { PaymentsService } from '../payments/payments.service';
import { StoreService } from './store.service';

const lineSchema = z
  .object({
    barcode: z.string().optional(),
    variantId: z.string().optional(),
    quantity: z.number().int().positive().max(999),
    discount: z
      .object({ type: z.enum(['PERCENT', 'AMOUNT']), value: z.number().min(0) })
      .nullable()
      .optional(),
  })
  .refine((line) => line.barcode ?? line.variantId, {
    message: 'Barkod veya urun secimi gerekli',
  });

const saleSchema = z.object({
  lines: z.array(lineSchema).min(1, 'Sepet bos'),
  discount: z
    .object({ type: z.enum(['PERCENT', 'AMOUNT']), value: z.number().min(0) })
    .nullable()
    .optional(),
});

const paySchema = z.object({
  parts: z
    .array(
      z.object({
        method: z.nativeEnum(PaymentMethod),
        amount: z.number().int().positive(),
        tendered: z.number().int().positive().optional(),
        installments: z.number().int().min(1).max(12).optional(),
      }),
    )
    .min(1),
});

const returnSchema = z.object({
  originalSaleId: z.string().optional(),
  type: z.enum(['RETURN', 'EXCHANGE']).default('RETURN'),
  reason: z.string().min(2, 'Iade sebebi yazilmali').max(200),
  lines: z
    .array(
      z.object({
        variantId: z.string().min(1),
        quantity: z.number().int().positive(),
        restock: z.boolean().optional(),
      }),
    )
    .min(1),
});

const productSchema = z.object({
  name: z.string().min(2, 'Urun adi en az 2 karakter'),
  categoryId: z.string().optional(),
  /** Kurus */
  price: z.number().int().positive(),
  vatRate: z.number().int().optional(),
  imageUrl: z.string().max(300).optional(),
});

const productUpdateSchema = productSchema.partial().extend({
  active: z.boolean().optional(),
  categoryId: z.string().nullable().optional(),
  imageUrl: z.string().max(300).nullable().optional(),
});

const variantSchema = z.object({
  productId: z.string().min(1),
  size: z.string().min(1, 'Beden yazilmali'),
  color: z.string().min(1, 'Renk yazilmali'),
  barcode: z.string().max(32).optional(),
  price: z.number().int().positive().optional(),
  stock: z.number().int().min(0).optional(),
  criticalStock: z.number().int().min(0).optional(),
});

const variantUpdateSchema = z.object({
  size: z.string().min(1).optional(),
  color: z.string().min(1).optional(),
  barcode: z.string().max(32).optional(),
  price: z.number().int().positive().nullable().optional(),
  criticalStock: z.number().int().min(0).optional(),
  active: z.boolean().optional(),
});

const adjustSchema = z.object({
  variantId: z.string().min(1),
  /** Artis pozitif, azalis negatif */
  quantity: z.number().int(),
  note: z.string().min(2).max(200),
});

@Controller('store')
export class StoreController {
  constructor(
    private readonly store: StoreService,
    private readonly payments: PaymentsService,
  ) {}

  /** Barkod okutuldugunda */
  @Get('barcode/:barcode')
  barcode(@Param('barcode') barcode: string) {
    return this.store.findByBarcode(barcode);
  }

  @Get('stock')
  stock() {
    return this.store.stockMatrix();
  }

  @Get('stock/low')
  lowStock() {
    return this.store.lowStock();
  }

  @Get('sales')
  @RequirePermission(Permission.REPORT_DAILY)
  sales(@Query('limit') limit?: string) {
    return this.store.listSales(limit ? Number(limit) : 50);
  }

  @Get('sales/:id')
  sale(@Param('id') id: string) {
    return this.store.getSale(id);
  }

  /** Sepeti kaydeder, toplamlari hesaplar (odeme ayri adim) */
  @Post('sales')
  @RequirePermission(Permission.STORE_SELL)
  createSale(@CurrentUser() auth: AuthContext, @Body(zodBody(saleSchema)) body: z.infer<typeof saleSchema>) {
    return this.store.createSale(auth, body);
  }

  /** Odemeyi alir, mali fisi keser ve stogu duser */
  @Post('sales/:id/pay')
  @RequirePermission(Permission.PAYMENT_TAKE, Permission.STORE_SELL)
  pay(
    @CurrentUser() auth: AuthContext,
    @Param('id') id: string,
    @Body(zodBody(paySchema)) body: z.infer<typeof paySchema>,
  ) {
    return this.payments.paySale(auth, id, body, (shiftId) =>
      this.store.completeSale(auth, id, shiftId),
    );
  }

  /** Yonetim ekrani: pasifler dahil butun urunler ve varyantlari */
  @Get('products')
  @RequirePermission(Permission.PRODUCT_MANAGE)
  products() {
    return this.store.listProductsForAdmin();
  }

  @Post('products')
  @RequirePermission(Permission.PRODUCT_MANAGE)
  createProduct(@Body(zodBody(productSchema)) body: z.infer<typeof productSchema>) {
    return this.store.createProduct(body);
  }

  @Patch('products/:id')
  @RequirePermission(Permission.PRODUCT_MANAGE)
  updateProduct(
    @Param('id') id: string,
    @Body(zodBody(productUpdateSchema)) body: z.infer<typeof productUpdateSchema>,
  ) {
    return this.store.updateProduct(id, body);
  }

  @Post('variants')
  @RequirePermission(Permission.PRODUCT_MANAGE)
  createVariant(@Body(zodBody(variantSchema)) body: z.infer<typeof variantSchema>) {
    return this.store.createVariant(body);
  }

  @Patch('variants/:id')
  @RequirePermission(Permission.PRODUCT_MANAGE)
  updateVariant(
    @Param('id') id: string,
    @Body(zodBody(variantUpdateSchema)) body: z.infer<typeof variantUpdateSchema>,
  ) {
    return this.store.updateVariant(id, body);
  }

  /** Etiket basmak icin yeni barkod onerisi */
  @Get('next-barcode')
  @RequirePermission(Permission.PRODUCT_MANAGE)
  nextBarcode() {
    return this.store.nextBarcode().then((barcode) => ({ barcode }));
  }

  @Post('returns')
  @RequirePermission(Permission.STORE_RETURN)
  createReturn(
    @CurrentUser() auth: AuthContext,
    @Body(zodBody(returnSchema)) body: z.infer<typeof returnSchema>,
  ) {
    return this.store.createReturn(auth, body);
  }

  @Post('stock/adjust')
  @RequirePermission(Permission.STORE_STOCK_EDIT)
  adjust(@CurrentUser() auth: AuthContext, @Body(zodBody(adjustSchema)) body: z.infer<typeof adjustSchema>) {
    return this.store.adjustStock(auth, body);
  }
}
