import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { PaymentMethod, Permission } from '@denoor/shared';
import { z } from 'zod';
import { CurrentUser, RequirePermission, type AuthContext } from '../common/auth.decorators';
import { zodBody } from '../common/zod-validation.pipe';
import { ExpensesService } from './expenses.service';

const createSchema = z.object({
  category: z.string().min(2, 'Kategori yazilmali'),
  description: z.string().max(200).optional(),
  /** Kurus */
  amount: z.number().int().positive(),
  method: z.nativeEnum(PaymentMethod).default(PaymentMethod.CASH),
  documentNo: z.string().max(50).optional(),
  paidAt: z.coerce.date().optional(),
});

@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expenses: ExpensesService) {}

  @Get()
  @RequirePermission(Permission.EXPENSE_MANAGE)
  list(
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('category') category?: string,
    @Query('limit') limit?: string,
  ) {
    return this.expenses.list({
      ...(from ? { from: new Date(from) } : {}),
      ...(to ? { to: new Date(to) } : {}),
      ...(category ? { category } : {}),
      ...(limit ? { limit: Number(limit) } : {}),
    });
  }

  @Get('categories')
  @RequirePermission(Permission.EXPENSE_MANAGE)
  categories() {
    return this.expenses.categories();
  }

  @Post()
  @RequirePermission(Permission.EXPENSE_MANAGE)
  create(@CurrentUser() auth: AuthContext, @Body(zodBody(createSchema)) body: z.infer<typeof createSchema>) {
    return this.expenses.create(auth, body);
  }
}
