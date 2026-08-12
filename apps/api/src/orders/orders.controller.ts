import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { Permission } from '@denoor/shared';
import { z } from 'zod';
import { CurrentUser, RequirePermission, type AuthContext } from '../common/auth.decorators';
import { zodBody } from '../common/zod-validation.pipe';
import { OrdersService } from './orders.service';

const openSchema = z.object({
  tableId: z.string().optional(),
  guestCount: z.number().int().min(1).max(50).optional(),
  takeaway: z.boolean().optional(),
});

const addLineSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().positive().max(999),
  note: z.string().max(200).optional(),
});

const updateLineSchema = z.object({
  quantity: z.number().min(0).max(999).optional(),
  note: z.string().max(200).optional(),
});

const reasonSchema = z.object({
  reason: z.string().min(2, 'Sebep yazilmali').max(200),
});

const discountSchema = z.object({
  type: z.enum(['PERCENT', 'AMOUNT']),
  value: z.number().min(0),
  reason: z.string().max(200).optional(),
});

const lineStatusSchema = z.object({
  status: z.enum(['READY', 'SERVED']),
});

const moveSchema = z.object({
  tableId: z.string().min(1),
});

@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get('open')
  listOpen() {
    return this.orders.listOpen();
  }

  /** Masa plani ekrani tek istekte doluyor */
  @Get('table-plan')
  tablePlan() {
    return this.orders.tablePlan();
  }

  @Get('kitchen')
  @RequirePermission(Permission.KITCHEN_QUEUE)
  kitchen() {
    return this.orders.kitchenQueue();
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.orders.get(id);
  }

  @Post()
  @RequirePermission(Permission.ORDER_CREATE)
  open(@CurrentUser() auth: AuthContext, @Body(zodBody(openSchema)) body: z.infer<typeof openSchema>) {
    return this.orders.open(auth, body);
  }

  @Post(':id/lines')
  @RequirePermission(Permission.ORDER_EDIT)
  addLine(
    @CurrentUser() auth: AuthContext,
    @Param('id') id: string,
    @Body(zodBody(addLineSchema)) body: z.infer<typeof addLineSchema>,
  ) {
    return this.orders.addLine(auth, id, body);
  }

  @Patch(':id/lines/:lineId')
  @RequirePermission(Permission.ORDER_EDIT)
  updateLine(
    @CurrentUser() auth: AuthContext,
    @Param('id') id: string,
    @Param('lineId') lineId: string,
    @Body(zodBody(updateLineSchema)) body: z.infer<typeof updateLineSchema>,
  ) {
    return this.orders.updateLine(auth, id, lineId, body);
  }

  @Post(':id/lines/:lineId/void')
  @RequirePermission(Permission.ORDER_VOID_LINE)
  voidLine(
    @CurrentUser() auth: AuthContext,
    @Param('id') id: string,
    @Param('lineId') lineId: string,
    @Body(zodBody(reasonSchema)) body: z.infer<typeof reasonSchema>,
  ) {
    return this.orders.voidLine(auth, id, lineId, body.reason);
  }

  @Post(':id/lines/:lineId/treat')
  @RequirePermission(Permission.ORDER_TREAT)
  treatLine(
    @CurrentUser() auth: AuthContext,
    @Param('id') id: string,
    @Param('lineId') lineId: string,
    @Body(zodBody(reasonSchema)) body: z.infer<typeof reasonSchema>,
  ) {
    return this.orders.treatLine(auth, id, lineId, body.reason);
  }

  @Post(':id/lines/:lineId/status')
  @RequirePermission(Permission.KITCHEN_QUEUE)
  setLineStatus(
    @Param('id') id: string,
    @Param('lineId') lineId: string,
    @Body(zodBody(lineStatusSchema)) body: z.infer<typeof lineStatusSchema>,
  ) {
    return this.orders.setLineStatus(id, lineId, body.status);
  }

  @Post(':id/discount')
  @RequirePermission(Permission.ORDER_DISCOUNT)
  setDiscount(
    @CurrentUser() auth: AuthContext,
    @Param('id') id: string,
    @Body(zodBody(discountSchema)) body: z.infer<typeof discountSchema>,
  ) {
    return this.orders.setDiscount(auth, id, body);
  }

  @Post(':id/discount/clear')
  @RequirePermission(Permission.ORDER_DISCOUNT)
  clearDiscount(@CurrentUser() auth: AuthContext, @Param('id') id: string) {
    return this.orders.setDiscount(auth, id, null);
  }

  @Post(':id/send-kitchen')
  @RequirePermission(Permission.ORDER_SEND_KITCHEN)
  sendToKitchen(@CurrentUser() auth: AuthContext, @Param('id') id: string) {
    return this.orders.sendToKitchen(auth, id);
  }

  @Post(':id/request-bill')
  @RequirePermission(Permission.ORDER_REQUEST_BILL)
  requestBill(@Param('id') id: string) {
    return this.orders.requestBill(id);
  }

  @Post(':id/move-table')
  @RequirePermission(Permission.ORDER_MOVE_TABLE)
  moveTable(
    @CurrentUser() auth: AuthContext,
    @Param('id') id: string,
    @Body(zodBody(moveSchema)) body: z.infer<typeof moveSchema>,
  ) {
    return this.orders.moveTable(auth, id, body.tableId);
  }

  @Post(':id/cancel')
  @RequirePermission(Permission.ORDER_CANCEL)
  cancel(
    @CurrentUser() auth: AuthContext,
    @Param('id') id: string,
    @Body(zodBody(reasonSchema)) body: z.infer<typeof reasonSchema>,
  ) {
    return this.orders.cancel(auth, id, body.reason);
  }
}
