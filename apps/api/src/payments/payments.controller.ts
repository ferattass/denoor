import { BadRequestException, Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { PaymentMethod, Permission } from '@denoor/shared';
import { z } from 'zod';
import { CurrentUser, RequirePermission, type AuthContext } from '../common/auth.decorators';
import { zodBody } from '../common/zod-validation.pipe';
import { FiscalDocumentService } from './fiscal-document.service';
import { PaymentsService } from './payments.service';
import { MAX_SPLIT_PEOPLE } from './split';

const partSchema = z.object({
  method: z.nativeEnum(PaymentMethod),
  /** Kurus */
  amount: z.number().int().positive(),
  tendered: z.number().int().positive().optional(),
  installments: z.number().int().min(1).max(12).optional(),
});

const paySchema = z.object({
  parts: z.array(partSchema).min(1, 'En az bir odeme satiri gerekli'),
});

/**
 * Hesap bolme.
 *
 * Dikkat: burada TUTAR ALINMAZ. Kasiyer hangi parcayi odedigini soyler,
 * tutari sunucu hesaplar. Istemciden tutar kabul edilse ekrandaki bir
 * yuvarlama hatasi dogrudan mali kayda girerdi.
 */
const splitSchema = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('EQUAL'),
    people: z.number().int().min(1).max(MAX_SPLIT_PEOPLE),
    /** Kacinci parca odeniyor (1'den baslar) */
    share: z.number().int().min(1).max(MAX_SPLIT_PEOPLE),
  }),
  z.object({
    mode: z.literal('LINES'),
    lineIds: z.array(z.string().min(1)).min(1, 'En az bir kalem secilmeli'),
    /** Kalem id -> kac adedi odeniyor (verilmeyen kalemin tamami) */
    quantities: z.record(z.string(), z.number().int().positive()).optional(),
  }),
]);

/** Sorgu dizesinden gelen kisi sayisi — "3" gibi metin gelir */
const peopleQuerySchema = z.coerce.number().int().min(1).max(MAX_SPLIT_PEOPLE);

const paySplitSchema = z.union([
  // Eski istemciler ve tek yontemli tahsilat.
  z.object({
    split: splitSchema,
    method: z.nativeEnum(PaymentMethod),
    tendered: z.number().int().positive().optional(),
    installments: z.number().int().min(1).max(12).optional(),
  }),
  // Bir kisinin payi da kendi icinde bolunebilir: bir kismi nakit, kalani kart.
  // Tutarlar paySplit icinde sunucunun hesapladigi payla birebir dogrulanir.
  z.object({
    split: splitSchema,
    parts: z.array(partSchema).min(2, 'Karma odemede en az iki odeme satiri gerekli'),
  }),
]);

const refundSchema = z.object({
  orderId: z.string().min(1),
  amount: z.number().int().positive(),
  method: z.nativeEnum(PaymentMethod),
  reason: z.string().min(2, 'Iade sebebi yazilmali').max(200),
});

@Controller('payments')
export class PaymentsController {
  constructor(
    private readonly payments: PaymentsService,
    private readonly fiscal: FiscalDocumentService,
  ) {}

  @Get('order/:orderId/balance')
  balance(@Param('orderId') orderId: string) {
    return this.payments.balance(orderId);
  }

  @Get('order/:orderId/receipt')
  receipt(@Param('orderId') orderId: string) {
    return this.payments.buildReceiptView(orderId);
  }

  @Post('order/:orderId')
  @RequirePermission(Permission.PAYMENT_TAKE)
  pay(
    @CurrentUser() auth: AuthContext,
    @Param('orderId') orderId: string,
    @Body(zodBody(paySchema)) body: z.infer<typeof paySchema>,
  ) {
    return this.payments.payOrder(auth, orderId, body);
  }

  /** Esit bolme onizlemesi: "3 kisiyiz" -> parcalar ne kadar tutuyor */
  @Get('order/:orderId/split')
  @RequirePermission(Permission.PAYMENT_TAKE)
  splitPlan(@Param('orderId') orderId: string, @Query('people') people?: string) {
    // Sayiya cevrilemeyen deger NaN olur ve araligi kontrol eden if'leri
    // sessizce gecerdi; burada acikca dogrulanir.
    const parsed = peopleQuerySchema.safeParse(people);
    if (!parsed.success) {
      throw new BadRequestException(`Kisi sayisi 1 ile ${MAX_SPLIT_PEOPLE} arasinda olmali`);
    }
    return this.payments.equalSplitPlan(orderId, parsed.data);
  }

  /** Bolunmus hesabin bir parcasini tahsil eder */
  @Post('order/:orderId/split')
  @RequirePermission(Permission.PAYMENT_TAKE)
  paySplit(
    @CurrentUser() auth: AuthContext,
    @Param('orderId') orderId: string,
    @Body(zodBody(paySplitSchema)) body: z.infer<typeof paySplitSchema>,
  ) {
    return this.payments.paySplit(auth, orderId, body);
  }

  @Post('refund')
  @RequirePermission(Permission.PAYMENT_REFUND)
  refund(
    @CurrentUser() auth: AuthContext,
    @Body(zodBody(refundSchema)) body: z.infer<typeof refundSchema>,
  ) {
    return this.payments.refund(auth, body);
  }

  /** Fisi bekleyen (cevrimdisi alinmis) odemeler */
  @Get('pending')
  @RequirePermission(Permission.REPORT_DAILY)
  pending() {
    return this.payments.pendingFiscalDocuments();
  }

  /** Askida kalmis belgeleri cihaza sorarak cozer */
  @Post('resolve-pending')
  @RequirePermission(Permission.REPORT_Z)
  resolve() {
    return this.fiscal.resolvePending();
  }
}
