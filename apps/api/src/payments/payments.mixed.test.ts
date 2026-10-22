import { BadRequestException } from '@nestjs/common';
import { PaymentMethod } from '@denoor/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthContext } from '../common/auth.decorators';
import { PaymentsService } from './payments.service';

describe('bolunmus payda karma odeme', () => {
  const auth = {
    userId: 'user-1',
    userName: 'Kasiyer',
    deviceId: 'device-1',
    deviceName: 'Kasa',
    outletId: 'outlet-1',
    tenantId: 'tenant-1',
  } as AuthContext;

  let service: PaymentsService;
  let prisma: {
    order: { findUnique: ReturnType<typeof vi.fn> };
    payment: { aggregate: ReturnType<typeof vi.fn> };
  };
  let audit: { record: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prisma = {
      order: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'order-1',
          code: 'A-1',
          total: 10_000,
          status: 'OPEN',
          lines: [],
        }),
      },
      payment: { aggregate: vi.fn().mockResolvedValue({ _sum: { amount: 0 } }) },
    };
    audit = { record: vi.fn().mockResolvedValue(undefined) };

    service = new PaymentsService(
      prisma as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      audit as never,
      {} as never,
    );
  });

  it('bir kisinin payini nakit ve kart olarak tek tahsilata aktarir', async () => {
    const payOrder = vi.spyOn(service, 'payOrder').mockResolvedValue({ state: 'PENDING' } as never);

    await service.paySplit(auth, 'order-1', {
      split: { mode: 'EQUAL', people: 2, share: 1 },
      parts: [
        { method: PaymentMethod.CASH, amount: 2_000 },
        { method: PaymentMethod.CARD, amount: 3_000 },
      ],
    });

    expect(payOrder).toHaveBeenCalledWith(auth, 'order-1', {
      parts: [
        { method: PaymentMethod.CASH, amount: 2_000 },
        { method: PaymentMethod.CARD, amount: 3_000 },
      ],
    });
    expect(audit.record).toHaveBeenCalledWith(
      auth,
      expect.objectContaining({
        after: expect.objectContaining({
          amount: 5_000,
          methods: [
            { method: PaymentMethod.CASH, amount: 2_000 },
            { method: PaymentMethod.CARD, amount: 3_000 },
          ],
        }),
      }),
    );
  });

  it('istemcinin odeme satirlari sunucunun hesapladigi payi tutmuyorsa reddeder', async () => {
    const payOrder = vi.spyOn(service, 'payOrder').mockResolvedValue({ state: 'PENDING' } as never);

    await expect(
      service.paySplit(auth, 'order-1', {
        split: { mode: 'EQUAL', people: 2, share: 1 },
        parts: [
          { method: PaymentMethod.CASH, amount: 2_000 },
          { method: PaymentMethod.CARD, amount: 2_000 },
        ],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(payOrder).not.toHaveBeenCalled();
  });

  it('tek yontemli eski istek bicimini korur', async () => {
    const payOrder = vi.spyOn(service, 'payOrder').mockResolvedValue({ state: 'PENDING' } as never);

    await service.paySplit(auth, 'order-1', {
      split: { mode: 'EQUAL', people: 2, share: 2 },
      method: PaymentMethod.CARD,
    });

    expect(payOrder).toHaveBeenCalledWith(auth, 'order-1', {
      parts: [{ method: PaymentMethod.CARD, amount: 5_000 }],
    });
  });
});
