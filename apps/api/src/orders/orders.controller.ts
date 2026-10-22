import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { Permission } from '@denoor/shared';
import { z } from 'zod';
import { CurrentUser, RequirePermission, type AuthContext } from '../common/auth.decorators';
import { zodBody } from '../common/zod-validation.pipe';
import { MAX_BULK_TABLES, TablesService } from '../tables/tables.service';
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

/** Bos adisyonda sebep zorunlu degil — kasiyerin isini yavaslatan gereksiz adim */
const cancelSchema = z.object({
  reason: z.string().max(200).optional().default(''),
});

const discountSchema = z.object({
  type: z.enum(['PERCENT', 'AMOUNT']),
  value: z.number().min(0),
  reason: z.string().max(200).optional(),
});

const accountSchema = z.object({
  accountId: z.string().min(1).nullable(),
});

const lineStatusSchema = z.object({
  status: z.enum(['READY', 'SERVED']),
});

const moveSchema = z.object({
  tableId: z.string().min(1),
});

const createTableSchema = z.object({
  name: z.string().trim().min(1, 'Masa adi gerekli').max(30),
  areaId: z.string().min(1, 'Bolge secilmeli'),
  seats: z.number().int().min(1).max(50).optional(),
});

/** Toplu masa: "5 masa, 09'dan" gibi — adlari arayuz uretir, sunucu dogrular */
const bulkTablesSchema = z.object({
  areaId: z.string().min(1, 'Bolge secilmeli'),
  names: z.array(z.string().trim().min(1).max(30)).min(1).max(MAX_BULK_TABLES),
  seats: z.number().int().min(1).max(50).optional(),
});

const updateTableSchema = z.object({
  name: z.string().trim().min(1).max(30).optional(),
  areaId: z.string().min(1).optional(),
  seats: z.number().int().min(1).max(50).optional(),
  active: z.boolean().optional(),
});

const createAreaSchema = z.object({
  name: z.string().trim().min(1, 'Bolge adi gerekli').max(40),
});

const updateAreaSchema = z.object({
  name: z.string().trim().min(1).max(40).optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
});

/** Bu adisyonun kalemlerinin tasinacagi hedef adisyon */
const mergeSchema = z.object({
  targetOrderId: z.string().min(1),
});

@Controller('orders')
export class OrdersController {
  constructor(
    private readonly orders: OrdersService,
    private readonly tables: TablesService,
  ) {}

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

  /** Cari hesap sec/kaldir — hesabin iskontosu otomatik uygulanir */
  @Post(':id/account')
  @RequirePermission(Permission.ACCOUNT_USE)
  setAccount(
    @CurrentUser() auth: AuthContext,
    @Param('id') id: string,
    @Body(zodBody(accountSchema)) body: z.infer<typeof accountSchema>,
  ) {
    return this.orders.setAccount(auth, id, body.accountId);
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

  /**
   * Bu adisyonu baska bir adisyonla birlestirir.
   * `:id` kaynaktir — kalemleri hedefe tasinir ve kendisi iptal olur.
   */
  @Post(':id/merge')
  @RequirePermission(Permission.ORDER_MOVE_TABLE)
  merge(
    @CurrentUser() auth: AuthContext,
    @Param('id') id: string,
    @Body(zodBody(mergeSchema)) body: z.infer<typeof mergeSchema>,
  ) {
    return this.orders.mergeOrders(auth, id, body.targetOrderId);
  }

  @Post(':id/cancel')
  @RequirePermission(Permission.ORDER_CANCEL)
  cancel(
    @CurrentUser() auth: AuthContext,
    @Param('id') id: string,
    @Body(zodBody(cancelSchema)) body: z.infer<typeof cancelSchema>,
  ) {
    return this.orders.cancel(auth, id, body.reason);
  }

  @Post('tables')
  @RequirePermission(Permission.TABLE_MANAGE)
  createTable(
    @CurrentUser() auth: AuthContext,
    @Body(zodBody(createTableSchema)) body: z.infer<typeof createTableSchema>,
  ) {
    return this.tables.createTable(auth, body);
  }

  @Post('tables/bulk')
  @RequirePermission(Permission.TABLE_MANAGE)
  createTables(@Body(zodBody(bulkTablesSchema)) body: z.infer<typeof bulkTablesSchema>) {
    return this.tables.createTables(body);
  }

  @Patch('tables/:id')
  @RequirePermission(Permission.TABLE_MANAGE)
  updateTable(
    @Param('id') id: string,
    @Body(zodBody(updateTableSchema)) body: z.infer<typeof updateTableSchema>,
  ) {
    return this.tables.updateTable(id, body);
  }

  @Delete('tables/:id')
  @RequirePermission(Permission.TABLE_MANAGE)
  deleteTable(@Param('id') id: string) {
    return this.tables.deleteTable(id);
  }

  @Post('areas')
  @RequirePermission(Permission.TABLE_MANAGE)
  createArea(
    @CurrentUser() auth: AuthContext,
    @Body(zodBody(createAreaSchema)) body: z.infer<typeof createAreaSchema>,
  ) {
    return this.tables.createArea(auth, body);
  }

  @Patch('areas/:id')
  @RequirePermission(Permission.TABLE_MANAGE)
  updateArea(
    @Param('id') id: string,
    @Body(zodBody(updateAreaSchema)) body: z.infer<typeof updateAreaSchema>,
  ) {
    return this.tables.updateArea(id, body);
  }

  @Delete('areas/:id')
  @RequirePermission(Permission.TABLE_MANAGE)
  deleteArea(@Param('id') id: string) {
    return this.tables.deleteArea(id);
  }
}
