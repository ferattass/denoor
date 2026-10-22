import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Permission } from '@denoor/shared';
import { z } from 'zod';
import { CurrentUser, RequirePermission, type AuthContext } from '../common/auth.decorators';
import { zodBody } from '../common/zod-validation.pipe';
import { OutletsService } from './outlets.service';

const outletSchema = z.object({
  name: z.string().min(2, 'Birim adi en az 2 karakter').max(60),
  kind: z.enum(['CAFE', 'STORE']),
  code: z.string().max(12).optional(),
  address: z.string().max(200).optional(),
  phone: z.string().max(30).optional(),
});

const updateSchema = outletSchema.partial().extend({
  active: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

const assignSchema = z.object({
  outletIds: z.array(z.string()),
});

@Controller('outlets')
export class OutletsController {
  constructor(private readonly outlets: OutletsService) {}

  /** Birim listesi — cihaz secici ve rapor filtreleri bunu kullanir */
  @Get()
  list(@Query('all') all?: string) {
    return all === '1' ? this.outlets.listWithCounts() : this.outlets.list();
  }

  /** Oturumun acik oldugu birim — arayuz ust seritte gosterir */
  @Get('current')
  current(@CurrentUser() auth: AuthContext) {
    return { id: auth.outletId, name: auth.outletName, kind: auth.outletKind };
  }

  @Post()
  @RequirePermission(Permission.SETTINGS_MANAGE)
  create(@Body(zodBody(outletSchema)) body: z.infer<typeof outletSchema>) {
    return this.outlets.create(body);
  }

  @Patch(':id')
  @RequirePermission(Permission.SETTINGS_MANAGE)
  update(@Param('id') id: string, @Body(zodBody(updateSchema)) body: z.infer<typeof updateSchema>) {
    return this.outlets.update(id, body);
  }

  /** Birimi kapatir (silmez — gecmis raporlar yerinde kalir) */
  @Post(':id/close')
  @RequirePermission(Permission.SETTINGS_MANAGE)
  close(@Param('id') id: string) {
    return this.outlets.close(id);
  }

  @Get('users/:userId')
  @RequirePermission(Permission.USER_MANAGE)
  userOutlets(@Param('userId') userId: string) {
    return this.outlets.userOutlets(userId);
  }

  /** Personeli birimlere atar. Bos liste = butun birimlerde calisabilir. */
  @Post('users/:userId')
  @RequirePermission(Permission.USER_MANAGE)
  assign(
    @Param('userId') userId: string,
    @Body(zodBody(assignSchema)) body: z.infer<typeof assignSchema>,
  ) {
    return this.outlets.setUserOutlets(userId, body.outletIds);
  }
}
