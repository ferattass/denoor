import { createECDH, randomBytes } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AuthContext } from '../common/auth.decorators';
import type { Env } from '../config/env';
import type { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from './notifications.service';

function abone(id: string, endpoint: string) {
  const ua = createECDH('prime256v1');
  ua.generateKeys();
  return {
    id,
    tenantId: 't1',
    userId: 'u1',
    endpoint,
    p256dh: ua.getPublicKey().toString('base64url'),
    auth: randomBytes(16).toString('base64url'),
    userAgent: null,
    createdAt: new Date(),
    lastSentAt: null,
  };
}

function kur(subscriptions: ReturnType<typeof abone>[]) {
  const prisma = {
    pushSubscription: {
      findMany: vi.fn().mockResolvedValue(subscriptions),
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({}),
      update: vi.fn().mockResolvedValue({}),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
  };
  const service = new NotificationsService(
    prisma as unknown as PrismaService,
    { JWT_SECRET: 'test-jwt-sirri-yeterince-uzun' } as Env,
  );
  return { prisma, service };
}

const auth = { userId: 'u1', tenantId: 't1' } as AuthContext;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('bildirim servisi', () => {
  it('olu aboneligi (410) siler, calisani isaretler', async () => {
    const canli = abone('a', 'https://fcm.googleapis.com/fcm/send/canli');
    const olu = abone('b', 'https://fcm.googleapis.com/fcm/send/olu');
    const fetchMock = vi.fn(async (url: string) => ({ status: url.endsWith('olu') ? 410 : 201 }));
    vi.stubGlobal('fetch', fetchMock);
    const { prisma, service } = kur([canli, olu]);

    const sonuc = await service.notifyAll('t1', { title: 'x', body: 'y' });

    expect(prisma.pushSubscription.findMany).toHaveBeenCalledWith({ where: { tenantId: 't1' } });

    expect(sonuc).toEqual({ sent: 1, failed: 1 });
    expect(prisma.pushSubscription.deleteMany).toHaveBeenCalledWith({ where: { id: 'b' } });
    expect(prisma.pushSubscription.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'a' } }),
    );
    const [, istek] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const basliklar = istek.headers as Record<string, string>;
    expect(basliklar['Content-Encoding']).toBe('aes128gcm');
    expect(basliklar.Authorization).toMatch(/^vapid t=.+, k=.+$/);
  });

  it('kasa acilis bildirimi hata verse bile cagiran etkilenmez', async () => {
    const { prisma, service } = kur([]);
    prisma.pushSubscription.findMany.mockRejectedValue(new Error('veritabani yok'));

    expect(() =>
      service.shiftOpened({
        tenantId: 't1',
        channel: 'STORE',
        deviceId: 'd1',
        userName: 'Ayşe',
        openedAt: new Date(),
        openingFloat: 100_000,
      }),
    ).not.toThrow();
    // Arkadaki isin reddi yakalanmis olmali (yakalanmasa vitest islenmemis ret hatasi verir)
    await new Promise((resolve) => setTimeout(resolve, 10));
  });

  it('kapanis metni ciro ve sayim farkini icerir', async () => {
    const fetchMock = vi.fn(async () => ({ status: 201 }));
    vi.stubGlobal('fetch', fetchMock);
    const { service } = kur([abone('a', 'https://web.push.apple.com/x')]);
    const spy = vi.spyOn(service, 'notifyAll');

    service.shiftClosed({
      tenantId: 't1',
      channel: 'CAFE',
      deviceId: 'd1',
      userName: 'Ahmet',
      closedAt: new Date(2026, 8, 16, 23, 5),
      salesTotal: 1_234_000,
      difference: -5_000,
    });
    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(spy).toHaveBeenCalledWith('t1', {
      title: '🌙 Kafe kasası kapandı',
      body: 'Ahmet · 23:05 · Ciro 12.340,00 ₺ · Sayım farkı -50,00 ₺',
      tag: 'kasa-d1',
      url: '/panel',
    });
  });

  it('abonelik yalnizca sahibi tarafindan silinir', async () => {
    const { prisma, service } = kur([]);
    await service.unsubscribe(auth, 'https://fcm.googleapis.com/fcm/send/x');
    expect(prisma.pushSubscription.deleteMany).toHaveBeenCalledWith({
      where: { endpoint: 'https://fcm.googleapis.com/fcm/send/x', userId: 'u1' },
    });
  });

  it('bilinmeyen bildirim servisine abonelik kabul edilmez', async () => {
    const { prisma, service } = kur([]);
    await expect(
      service.subscribe(auth, {
        endpoint: 'https://10.0.0.5/push',
        keys: { p256dh: 'x'.repeat(87), auth: 'y'.repeat(22) },
      }),
    ).rejects.toThrow();
    expect(prisma.pushSubscription.create).not.toHaveBeenCalled();
  });
});
