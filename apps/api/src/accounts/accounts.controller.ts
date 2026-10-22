import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { Permission } from '@denoor/shared';
import { z } from 'zod';
import { CurrentUser, RequirePermission, type AuthContext } from '../common/auth.decorators';
import { zodBody } from '../common/zod-validation.pipe';
import { AccountsService, COLLECTION_METHODS } from './accounts.service';

const accountSchema = z.object({
  name: z.string().trim().min(2, 'Hesap adi en az 2 karakter').max(120),
  phone: z.string().max(40).nullish(),
  taxNo: z.string().max(20).nullish(),
  note: z.string().max(300).nullish(),
  discountPercent: z.number().int().min(0).max(100).optional(),
  /** Kurus; bos = sinir yok */
  creditLimit: z.number().int().min(0).nullish(),
});

const accountUpdateSchema = accountSchema.partial().extend({
  active: z.boolean().optional(),
});

const collectSchema = z.object({
  /** Kurus */
  amount: z.number().int().positive(),
  method: z.enum(COLLECTION_METHODS),
  note: z.string().max(200).optional(),
});

const adjustSchema = z.object({
  /** Kurus; arti borc ekler, eksi borc dusurur */
  amount: z.number().int().refine((value) => value !== 0, 'Tutar sifir olamaz'),
  note: z.string().trim().min(2, 'Aciklama yazilmali').max(200),
});

@Controller('accounts')
export class AccountsController {
  constructor(private readonly accounts: AccountsService) {}

  @Get()
  @RequirePermission(Permission.ACCOUNT_USE)
  list(@Query('search') search?: string, @Query('all') all?: string) {
    return this.accounts.list({ search, includeInactive: all === '1' });
  }

  @Get(':id')
  @RequirePermission(Permission.ACCOUNT_USE)
  get(@Param('id') id: string) {
    return this.accounts.get(id);
  }

  @Post()
  @RequirePermission(Permission.ACCOUNT_USE)
  create(@CurrentUser() auth: AuthContext, @Body(zodBody(accountSchema)) body: z.infer<typeof accountSchema>) {
    return this.accounts.create(auth, body);
  }

  @Patch(':id')
  @RequirePermission(Permission.ACCOUNT_MANAGE)
  update(
    @CurrentUser() auth: AuthContext,
    @Param('id') id: string,
    @Body(zodBody(accountUpdateSchema)) body: z.infer<typeof accountUpdateSchema>,
  ) {
    return this.accounts.update(auth, id, body);
  }

  /** Tahsilat: nakit kasaya girer */
  @Post(':id/collect')
  @RequirePermission(Permission.ACCOUNT_USE)
  collect(
    @CurrentUser() auth: AuthContext,
    @Param('id') id: string,
    @Body(zodBody(collectSchema)) body: z.infer<typeof collectSchema>,
  ) {
    return this.accounts.collect(auth, id, body);
  }

  /** Elle duzeltme / eski programdan devreden borc */
  @Post(':id/adjust')
  @RequirePermission(Permission.ACCOUNT_MANAGE)
  adjust(
    @CurrentUser() auth: AuthContext,
    @Param('id') id: string,
    @Body(zodBody(adjustSchema)) body: z.infer<typeof adjustSchema>,
  ) {
    return this.accounts.adjust(auth, id, body);
  }
}
