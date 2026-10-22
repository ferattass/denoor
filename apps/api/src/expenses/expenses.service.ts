import { Injectable } from '@nestjs/common';
import type { PaymentMethod } from '@denoor/shared';
import { AuditService } from '../common/audit.service';
import type { AuthContext } from '../common/auth.decorators';
import { PrismaService } from '../prisma/prisma.service';
import { ShiftsService } from '../shifts/shifts.service';

/**
 * Giderler.
 *
 * Kasadan nakit odenen gider ayni zamanda bir kasa hareketidir; yoksa gun
 * sonunda kasa eksik cikar ve kimse sebebini bulamaz.
 */
@Injectable()
export class ExpensesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly shifts: ShiftsService,
    private readonly audit: AuditService,
  ) {}

  list(input: { from?: Date; to?: Date; category?: string; limit?: number }) {
    return this.prisma.expense.findMany({
      where: {
        ...(input.from || input.to
          ? { paidAt: { ...(input.from ? { gte: input.from } : {}), ...(input.to ? { lte: input.to } : {}) } }
          : {}),
        ...(input.category ? { category: input.category } : {}),
      },
      orderBy: { paidAt: 'desc' },
      take: input.limit ?? 100,
      include: { paidBy: { select: { name: true } } },
    });
  }

  async create(
    auth: AuthContext,
    input: {
      category: string;
      description?: string;
      amount: number;
      method: PaymentMethod;
      documentNo?: string;
      paidAt?: Date;
    },
  ) {
    // Nakit gider kasadan cikar; vardiya acik olmali ki kasa hesabi tutsun.
    const shift = input.method === 'CASH' ? await this.shifts.requireOpen(auth.deviceId) : null;

    const expense = await this.prisma.$transaction(async (tx) => {
      const created = await tx.expense.create({
        data: {
          category: input.category,
          description: input.description ?? null,
          amount: input.amount,
          method: input.method,
          documentNo: input.documentNo ?? null,
          paidAt: input.paidAt ?? new Date(),
          paidById: auth.userId,
          shiftId: shift?.id ?? null,
        },
      });

      if (shift) {
        await tx.cashMovement.create({
          data: {
            outletId: auth.outletId,
            shiftId: shift.id,
            type: 'EXPENSE',
            amount: -Math.abs(input.amount),
            reason: `${input.category}${input.description ? ` — ${input.description}` : ''}`,
            createdById: auth.userId,
          },
        });
      }
      return created;
    });

    await this.audit.record(auth, {
      action: 'expense.create',
      entity: 'Expense',
      entityId: expense.id,
      after: { amount: input.amount, category: input.category, method: input.method },
    });
    return expense;
  }

  /** Gider kategorileri — arayuzde oneri olarak gosterilir */
  async categories() {
    const rows = await this.prisma.expense.groupBy({
      by: ['category'],
      _count: { _all: true },
      orderBy: { _count: { category: 'desc' } },
      take: 30,
    });
    const defaults = ['Hal/Manav', 'Toptanci', 'Elektrik', 'Su', 'Dogalgaz', 'Kira', 'Personel', 'Bakim', 'Diger'];
    const used = rows.map((row) => row.category);
    return [...new Set([...used, ...defaults])];
  }
}
