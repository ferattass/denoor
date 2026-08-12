import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { Permission } from '@denoor/shared';
import { z } from 'zod';
import { CurrentUser, RequirePermission, type AuthContext } from '../common/auth.decorators';
import { zodBody } from '../common/zod-validation.pipe';
import { ShiftsService } from './shifts.service';

const openSchema = z.object({
  /** Kasada bulunan baslangic parasi (kurus) */
  openingFloat: z.number().int().min(0),
});

const closeSchema = z.object({
  /** Sayilan nakit (kurus) */
  countedCash: z.number().int().min(0),
  notes: z.string().max(500).optional(),
  /** Acik adisyon uyarisini gecmek icin (mudur karari) */
  force: z.boolean().optional(),
});

const cashSchema = z.object({
  type: z.enum(['CASH_IN', 'CASH_OUT']),
  amount: z.number().int().positive(),
  reason: z.string().min(2, 'Sebep yazilmali').max(200),
});

@Controller('shifts')
export class ShiftsController {
  constructor(private readonly shifts: ShiftsService) {}

  /** Bu cihazdaki acik vardiya */
  @Get('current')
  current(@CurrentUser() auth: AuthContext) {
    return this.shifts.current(auth.deviceId);
  }

  @Get()
  @RequirePermission(Permission.REPORT_DAILY)
  list(@Query('limit') limit?: string) {
    return this.shifts.list(limit ? Number(limit) : 30);
  }

  @Get(':id/summary')
  @RequirePermission(Permission.REPORT_DAILY)
  summary(@Param('id') id: string) {
    return this.shifts.summary(id);
  }

  @Post('open')
  @RequirePermission(Permission.SHIFT_OPEN)
  open(@CurrentUser() auth: AuthContext, @Body(zodBody(openSchema)) body: z.infer<typeof openSchema>) {
    return this.shifts.open(auth, body);
  }

  @Post('close')
  @RequirePermission(Permission.SHIFT_CLOSE)
  close(@CurrentUser() auth: AuthContext, @Body(zodBody(closeSchema)) body: z.infer<typeof closeSchema>) {
    return this.shifts.close(auth, body);
  }

  @Post('cash-movement')
  @RequirePermission(Permission.CASH_MOVEMENT)
  cash(@CurrentUser() auth: AuthContext, @Body(zodBody(cashSchema)) body: z.infer<typeof cashSchema>) {
    return this.shifts.addCashMovement(auth, body);
  }

  /** Gun kapanmadan ara rapor */
  @Get('x-report')
  @RequirePermission(Permission.REPORT_X)
  xReport(@CurrentUser() auth: AuthContext) {
    return this.shifts.xReport(auth);
  }
}
