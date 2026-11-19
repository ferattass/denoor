import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { PaymentMethod, Permission } from '@denoor/shared';
import { z } from 'zod';
import { CurrentUser, RequirePermission, type AuthContext } from '../common/auth.decorators';
import { isManagement, scopedOutlet, targetOutlet } from '../common/outlet-scope';
import { zodBody } from '../common/zod-validation.pipe';
import { PaymentsService } from '../payments/payments.service';
import { StoreImportService } from './store-import.service';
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
  /** Cari hesap: iskontosu uygulanir, "Cari" ile odenebilir */
  accountId: z.string().min(1).nullish(),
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

// Iade edilecek satis ZORUNLU: musterinin odedigi tutar ancak o satistan
// okunur. Satissiz iade, bugunku etiket fiyatindan para geri vermek demektir.
const returnSchema = z.object({
  originalSaleId: z.string().min(1, 'Iade edilecek satis secilmeli'),
  type: z.enum(['RETURN', 'EXCHANGE']).default('RETURN'),
  reason: z.string().min(2, 'Iade sebebi yazilmali').max(200),
  method: z.nativeEnum(PaymentMethod).optional(),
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

/** Musterisiz eski satisi bir musteriye baglamak icin */
const saleCustomerSchema = z.object({
  accountId: z.string().min(1, 'Musteri secilmeli'),
});

const productSchema = z.object({
  name: z.string().min(2, 'Urun adi en az 2 karakter'),
  categoryId: z.string().optional(),
  /** Kurus */
  price: z.number().int().positive(),
  vatRate: z.number().int().optional(),
  imageUrl: z.string().max(300).nullish(),
});

/** Yeni urun ilk bedeni/rengiyle acilir; barkod bossa sistem uretir */
const productCreateSchema = productSchema.extend({
  size: z.string().max(64).optional(),
  color: z.string().max(64).optional(),
  barcode: z.string().max(64).optional(),
  stock: z.number().int().min(0).optional(),
  criticalStock: z.number().int().min(0).optional(),
  /** Alis fiyati, kurus */
  cost: z.number().int().min(0).optional(),
});

const productUpdateSchema = productSchema.partial().extend({
  active: z.boolean().optional(),
  categoryId: z.string().nullable().optional(),
  imageUrl: z.string().max(300).nullable().optional(),
  /** Alis fiyati, kurus — urunun butun bedenlerine yazilir */
  cost: z.number().int().min(0).nullable().optional(),
});

const variantSchema = z.object({
  productId: z.string().min(1),
  size: z.string().min(1, 'Beden yazilmali'),
  color: z.string().min(1, 'Renk yazilmali'),
  barcode: z.string().max(64).optional(),
  price: z.number().int().positive().optional(),
  stock: z.number().int().min(0).optional(),
  criticalStock: z.number().int().min(0).optional(),
  cost: z.number().int().min(0).optional(),
});

const variantUpdateSchema = z.object({
  size: z.string().min(1).optional(),
  color: z.string().min(1).optional(),
  barcode: z.string().max(64).optional(),
  price: z.number().int().positive().nullable().optional(),
  cost: z.number().int().min(0).nullable().optional(),
  criticalStock: z.number().int().min(0).optional(),
  active: z.boolean().optional(),
});

/**
 * Excel aktarim satiri.
 *
 * Tutarlar KURUS olarak gelir; ceviriyi arayuz yapar, cunku Excel'de ondalik
 * ayraci noktadan da virgulden de olabiliyor ve bu ayrim orada cozulur.
 */
const importRowSchema = z.object({
  stockCode: z.string().max(64).nullish(),
  name: z.string().min(1).max(200),
  barcode: z.string().max(64).nullish(),
  price: z.number().int().positive(),
  vatRate: z.number().int().min(0).max(100).nullish(),
  cost: z.number().int().min(0).nullish(),
  quantity: z.number().int().min(0).max(999_999).nullish(),
  size: z.string().max(64).nullish(),
  color: z.string().max(64).nullish(),
  category: z.string().max(120).nullish(),
});

const importSchema = z.object({
  // Tek istekte sinir: cok uzun islem veritabanini kilitli tutar. Arayuz
  // dosyayi parcalara bolup sirayla gonderir ve ilerlemeyi gosterir.
  rows: z.array(importRowSchema).min(1).max(500, 'Tek seferde en fazla 500 satir'),
  outletId: z.string().optional(),
});

/** Yalnizca stok kodu + barkod: satir kucuk, butun liste tek istekte gider */
const barkodGuncelleSchema = z.object({
  rows: z
    .array(
      z.object({
        stockCode: z.string().min(1).max(64),
        barcode: z.string().min(1).max(200),
        name: z.string().max(300).nullish(),
      }),
    )
    .min(1)
    .max(5000, 'Tek seferde en fazla 5000 satir'),
  dry: z.boolean().default(false),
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
    private readonly importer: StoreImportService,
  ) {}

  /** Barkod okutuldugunda — adet kasanin bulundugu birimden okunur */
  @Get('barcode/:barcode')
  barcode(@CurrentUser() auth: AuthContext, @Param('barcode') barcode: string) {
    return this.store.findByBarcode(auth.outletId, barcode);
  }

  /** Stok matrisi. Yonetim ekrani `?outletId=` ile baska birime bakabilir. */
  /**
   * Stok hangi birimden okunacak?
   *
   * Magaza tezgahi kendi biriminin stogunu gorur. Yonetim cihazi ise cogu
   * zaman KAFE birimine bagli; eskiden ona da kendi birimi verilirdi ve kafede
   * magaza stogu olmadigi icin butun urunler "0 adet / kritik" gorunurdu.
   * Magaza disindaki bir cihazdan bakan yonetim birim secmediyse butun
   * magaza birimlerinin toplami doner (undefined = hepsi).
   */
  private stokBirimi(auth: AuthContext, outletId?: string): string | undefined {
    const istenen = scopedOutlet(auth, outletId);
    if (istenen) return istenen;
    if (isManagement(auth) && auth.outletKind !== 'STORE') return undefined;
    return targetOutlet(auth, outletId);
  }

  @Get('stock')
  stock(@CurrentUser() auth: AuthContext, @Query('outletId') outletId?: string) {
    return this.store.stockMatrix(this.stokBirimi(auth, outletId));
  }

  @Get('stock/low')
  lowStock(@CurrentUser() auth: AuthContext, @Query('outletId') outletId?: string) {
    return this.store.lowStock(this.stokBirimi(auth, outletId));
  }

  /** Son satislar. Tezgah kendi birimini gorur; yonetim `?outletId=` ile secer. */
  @Get('sales')
  @RequirePermission(Permission.REPORT_DAILY)
  sales(
    @CurrentUser() auth: AuthContext,
    @Query('limit') limit?: string,
    @Query('outletId') outletId?: string,
  ) {
    return this.store.listSales(limit ? Number(limit) : 50, targetOutlet(auth, outletId));
  }

  /**
   * Eski satis arama: fis no, urun adi, barkod ya da musteri.
   *
   * ':id' yolundan ONCE durmali; yoksa Nest "search" kelimesini satis
   * numarasi sanip 404 doner.
   */
  @Get('sales/search')
  @RequirePermission(Permission.STORE_RETURN)
  searchSales(
    @CurrentUser() auth: AuthContext,
    @Query('q') q?: string,
    @Query('outletId') outletId?: string,
  ) {
    return this.store.searchSales({ q, outletId: targetOutlet(auth, outletId) });
  }

  /**
   * Magaza musterileri. Varsayilan: yalnizca alisverisi olanlar (iade
   * ekrani). `?tumu=1` musteri defteri icin yeni acilmislari da katar.
   */
  @Get('customers')
  @RequirePermission(Permission.STORE_RETURN)
  customers(
    @CurrentUser() auth: AuthContext,
    @Query('search') search?: string,
    @Query('outletId') outletId?: string,
    @Query('tumu') tumu?: string,
  ) {
    return this.store.listCustomers({
      search,
      outletId: targetOutlet(auth, outletId),
      tumu: tumu === '1',
    });
  }

  /** Musterinin butun satislari ve iadeleri — tarih siniri yok */
  @Get('customers/:id')
  @RequirePermission(Permission.STORE_RETURN)
  customerHistory(
    @CurrentUser() auth: AuthContext,
    @Param('id') id: string,
    @Query('outletId') outletId?: string,
  ) {
    return this.store.customerHistory(id, targetOutlet(auth, outletId));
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
  async pay(
    @CurrentUser() auth: AuthContext,
    @Param('id') id: string,
    @Body(zodBody(paySchema)) body: z.infer<typeof paySchema>,
  ) {
    // Stok teyidi PARA ALINMADAN once: sonra bakilirsa fis kesilmis olur.
    await this.store.assertStockAvailable(auth, id);
    return this.payments.paySale(auth, id, body, (shiftId) =>
      this.store.completeSale(auth, id, shiftId),
    );
  }

  /** Yonetim ekrani: pasifler dahil butun urunler ve varyantlari */
  @Get('products')
  @RequirePermission(Permission.STORE_PRODUCT_MANAGE)
  products() {
    return this.store.listProductsForAdmin();
  }

  @Post('products')
  @RequirePermission(Permission.STORE_PRODUCT_MANAGE)
  createProduct(
    @CurrentUser() auth: AuthContext,
    @Body(zodBody(productCreateSchema)) body: z.infer<typeof productCreateSchema>,
    @Query('outletId') outletId?: string,
  ) {
    return this.store.createProduct(targetOutlet(auth, outletId), body);
  }

  @Patch('products/:id')
  @RequirePermission(Permission.STORE_PRODUCT_MANAGE)
  updateProduct(
    @Param('id') id: string,
    @Body(zodBody(productUpdateSchema)) body: z.infer<typeof productUpdateSchema>,
  ) {
    return this.store.updateProduct(id, body);
  }

  @Post('variants')
  @RequirePermission(Permission.STORE_PRODUCT_MANAGE)
  createVariant(
    @CurrentUser() auth: AuthContext,
    @Body(zodBody(variantSchema)) body: z.infer<typeof variantSchema>,
    @Query('outletId') outletId?: string,
  ) {
    return this.store.createVariant(targetOutlet(auth, outletId), body);
  }

  @Patch('variants/:id')
  @RequirePermission(Permission.STORE_PRODUCT_MANAGE)
  updateVariant(
    @Param('id') id: string,
    @Body(zodBody(variantUpdateSchema)) body: z.infer<typeof variantUpdateSchema>,
  ) {
    return this.store.updateVariant(id, body);
  }

  /** Etiket basmak icin yeni barkod onerisi */
  @Get('next-barcode')
  @RequirePermission(Permission.STORE_PRODUCT_MANAGE)
  nextBarcode() {
    return this.store.nextBarcode().then((barcode) => ({ barcode }));
  }

  /** Fisiyle gelen musterinin numarasi iade aninda satisa yazilabilsin */
  @Patch('sales/:id/customer')
  @RequirePermission(Permission.STORE_RETURN)
  attachCustomer(
    @CurrentUser() auth: AuthContext,
    @Param('id') id: string,
    @Body(zodBody(saleCustomerSchema)) body: z.infer<typeof saleCustomerSchema>,
  ) {
    return this.store.attachCustomer(auth, id, body.accountId);
  }

  @Post('returns')
  @RequirePermission(Permission.STORE_RETURN)
  createReturn(
    @CurrentUser() auth: AuthContext,
    @Body(zodBody(returnSchema)) body: z.infer<typeof returnSchema>,
  ) {
    return this.store.createReturn(auth, body);
  }

  /**
   * Excel'den toplu urun aktarimi.
   *
   * Ayni dosya ikinci kez yuklenirse yeni urun acilmaz, mevcutlar guncellenir
   * ve stok dosyadaki adede AYARLANIR (eklenmez) — saha dosyayi duzeltip
   * tekrar yukluyor, her yuklemede stogun katlanmasi kabul edilemez.
   */
  @Post('products/import')
  @RequirePermission(Permission.STORE_PRODUCT_MANAGE)
  importProducts(
    @CurrentUser() auth: AuthContext,
    @Body(zodBody(importSchema)) body: z.infer<typeof importSchema>,
  ) {
    return this.importer.importRows(auth, body.rows, {
      ...(body.outletId ? { outletId: targetOutlet(auth, body.outletId) } : {}),
    });
  }

  /** Excel'den yalnizca barkod: urunler stok koduyla eslestirilir (dry = onizleme) */
  @Post('products/barcodes')
  @RequirePermission(Permission.STORE_PRODUCT_MANAGE)
  updateBarcodes(
    @CurrentUser() auth: AuthContext,
    @Body(zodBody(barkodGuncelleSchema)) body: z.infer<typeof barkodGuncelleSchema>,
  ) {
    return this.importer.barkodlariGuncelle(auth, body.rows, { dry: body.dry });
  }

  @Post('stock/adjust')
  @RequirePermission(Permission.STORE_STOCK_EDIT)
  adjust(@CurrentUser() auth: AuthContext, @Body(zodBody(adjustSchema)) body: z.infer<typeof adjustSchema>) {
    return this.store.adjustStock(auth, body);
  }
}
