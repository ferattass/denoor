import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Permission, Role } from '@denoor/shared';
import { z } from 'zod';
import { CurrentUser, RequirePermission, type AuthContext } from '../common/auth.decorators';
import { zodBody } from '../common/zod-validation.pipe';
import { StaffService } from './staff.service';

const clockInSchema = z.object({ note: z.string().max(200).optional() });
const clockOutSchema = z.object({ breakMinutes: z.number().int().min(0).max(480).optional() });

const adjustSchema = z.object({
  clockInAt: z.coerce.date().optional(),
  clockOutAt: z.coerce.date().optional(),
  breakMinutes: z.number().int().min(0).max(480).optional(),
  note: z.string().max(200).optional(),
});

const createUserSchema = z.object({
  name: z.string().min(2),
  role: z.nativeEnum(Role),
  pin: z.string().regex(/^\d{4,6}$/, 'PIN 4-6 haneli olmali'),
  phone: z.string().max(20).optional(),
  /** Saatlik ucret (kurus) */
  hourlyRate: z.number().int().min(0).optional(),
});

const updateUserSchema = createUserSchema.partial().extend({ active: z.boolean().optional() });

@Controller('staff')
export class StaffController {
  constructor(private readonly staff: StaffService) {}

  /** Mesai baslat — herkes kendi hesabindan */
  @Post('clock-in')
  @RequirePermission(Permission.STAFF_CLOCK)
  clockIn(@CurrentUser() auth: AuthContext, @Body(zodBody(clockInSchema)) body: z.infer<typeof clockInSchema>) {
    return this.staff.clockIn(auth, body.note);
  }

  @Post('clock-out')
  @RequirePermission(Permission.STAFF_CLOCK)
  clockOut(
    @CurrentUser() auth: AuthContext,
    @Body(zodBody(clockOutSchema)) body: z.infer<typeof clockOutSchema>,
  ) {
    return this.staff.clockOut(auth, body.breakMinutes ?? 0);
  }

  @Get('me/current')
  myCurrent(@CurrentUser() auth: AuthContext) {
    return this.staff.myCurrent(auth.userId);
  }

  /** Su an iceride kimler var */
  @Get('active')
  active() {
    return this.staff.activeNow();
  }

  @Get('timesheet')
  timesheet(
    @CurrentUser() auth: AuthContext,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('userId') userId?: string,
  ) {
    const now = new Date();
    return this.staff.timesheet(auth, {
      from: from ? new Date(from) : new Date(now.getFullYear(), now.getMonth(), 1),
      to: to ? new Date(to) : now,
      ...(userId ? { userId } : {}),
    });
  }

  @Patch('timesheet/:id')
  @RequirePermission(Permission.STAFF_TIMESHEET_EDIT)
  adjust(
    @CurrentUser() auth: AuthContext,
    @Param('id') id: string,
    @Body(zodBody(adjustSchema)) body: z.infer<typeof adjustSchema>,
  ) {
    return this.staff.adjust(auth, id, body);
  }

  @Get('users')
  @RequirePermission(Permission.USER_MANAGE)
  users() {
    return this.staff.listUsers();
  }

  @Post('users')
  @RequirePermission(Permission.USER_MANAGE)
  createUser(
    @CurrentUser() auth: AuthContext,
    @Body(zodBody(createUserSchema)) body: z.infer<typeof createUserSchema>,
  ) {
    return this.staff.createUser(auth, body);
  }

  @Patch('users/:id')
  @RequirePermission(Permission.USER_MANAGE)
  updateUser(
    @CurrentUser() auth: AuthContext,
    @Param('id') id: string,
    @Body(zodBody(updateUserSchema)) body: z.infer<typeof updateUserSchema>,
  ) {
    return this.staff.updateUser(auth, id, body);
  }
}
