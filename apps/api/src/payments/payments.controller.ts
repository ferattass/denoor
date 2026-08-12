import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { PaymentMethod, Permission } from '@denoor/shared';
import { z } from 'zod';
import { CurrentUser, RequirePermission, type AuthContext } from '../common/auth.decorators';
import { zodBody } from '../common/zod-validation.pipe';
import { PaymentsService } from './payments.service';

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

const refundSchema = z.object({
  orderId: z.string().min(1),
  amount: z.number().int().positive(),
  method: z.nativeEnum(PaymentMethod),
  reason: z.string().min(2, 'Iade sebebi yazilmali').max(200),
});

@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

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
    return this.payments.resolvePending();
  }
}
