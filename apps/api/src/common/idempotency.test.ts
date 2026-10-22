import { describe, expect, it, vi } from 'vitest';
import { of } from 'rxjs';
import { ConflictException } from '@nestjs/common';
import { IdempotencyInterceptor, CLIENT_REF_HEADER } from './idempotency.interceptor';

/**
 * Cevrimdisi kuyrugun guvenligi buna dayanir: kopan baglanti yuzunden ayni
 * satis iki kez gonderilirse sunucu ikincisini ISLEMEMELIDIR.
 */

type Kayit = { tenantId: string; clientRef: string; route: string; response: unknown };

function kur(kayitlar: Kayit[] = []) {
  const olusturulan: Kayit[] = [];
  const prisma = {
    clientRequest: {
      // Gercek sorgu gibi davranir: tenantId de eslesmek ZORUNDA.
      findFirst: vi.fn(async ({ where }: { where: { tenantId: string; clientRef: string } }) =>
        kayitlar.find(
          (row) => row.clientRef === where.clientRef && row.tenantId === where.tenantId,
        ) ?? null,
      ),
      create: vi.fn(async ({ data }: { data: Kayit }) => {
        olusturulan.push(data);
        return data;
      }),
    },
  };
  return { interceptor: new IdempotencyInterceptor(prisma as never), prisma, olusturulan };
}

function istek(method: string, path: string, clientRef?: string, tenantId: string | null = 'kafe-a') {
  return {
    switchToHttp: () => ({
      getRequest: () => ({
        method,
        path,
        route: { path },
        headers: clientRef ? { [CLIENT_REF_HEADER]: clientRef } : {},
        auth: tenantId
          ? { tenantId, outletId: 'o1', deviceId: 'd1', userId: 'u1' }
          : undefined,
      }),
    }),
  } as never;
}

const sonuc = (value: unknown) => ({ handle: () => of(value) });

async function calistir(observable: { subscribe: unknown } | never): Promise<unknown> {
  return new Promise((resolve, reject) => {
    (observable as { subscribe: (o: unknown) => void }).subscribe({
      next: resolve,
      error: reject,
    });
  });
}

describe('ayni islem iki kez yazilmaz', () => {
  it('islem numarasi yoksa hicbir sey degismez', async () => {
    const { interceptor, prisma } = kur();
    const cikti = await calistir(
      await interceptor.intercept(istek('POST', '/orders'), sonuc({ id: 'a1' })),
    );

    expect(cikti).toEqual({ id: 'a1' });
    expect(prisma.clientRequest.findFirst).not.toHaveBeenCalled();
  });

  it('okuma istekleri kayda alinmaz', async () => {
    const { interceptor, prisma } = kur();
    await calistir(await interceptor.intercept(istek('GET', '/orders', 'ref-1'), sonuc([])));
    expect(prisma.clientRequest.findFirst).not.toHaveBeenCalled();
  });

  it('ilk gonderimde islenir ve cevap saklanir', async () => {
    const { interceptor, olusturulan } = kur();
    const cikti = await calistir(
      await interceptor.intercept(istek('POST', '/orders', 'ref-1'), sonuc({ id: 'a1' })),
    );

    expect(cikti).toEqual({ id: 'a1' });
    // Kayit arka planda yazilir; mikro gorevlerin bitmesini bekle.
    await new Promise((resolve) => setImmediate(resolve));
    expect(olusturulan).toHaveLength(1);
    expect(olusturulan[0]?.clientRef).toBe('ref-1');
  });

  it('ayni numara tekrar gelirse IS YENIDEN YAPILMAZ, ilk cevap doner', async () => {
    const { interceptor } = kur([
      { tenantId: 'kafe-a', clientRef: 'ref-1', route: 'POST /orders', response: { id: 'a1', code: 'AD-001' } },
    ]);

    const calisti = vi.fn(() => of({ id: 'BASKA' }));
    const cikti = await calistir(
      await interceptor.intercept(istek('POST', '/orders', 'ref-1'), { handle: calisti }),
    );

    expect(cikti).toEqual({ id: 'a1', code: 'AD-001' });
    expect(calisti, 'tekrar eden istek yeniden islenmemeli').not.toHaveBeenCalled();
  });

  it('BASKA ISLETMENIN cevabi donmez — ayni numara olsa bile', async () => {
    // Kafe A'nin sakli cevabi var; ayni numarayla Kafe B istek gonderiyor.
    const { interceptor } = kur([
      { tenantId: 'kafe-a', clientRef: 'ref-1', route: 'POST /orders', response: { id: 'A-GIZLI' } },
    ]);

    const calisti = vi.fn(() => of({ id: 'B-KENDI' }));
    const cikti = await calistir(
      await interceptor.intercept(istek('POST', '/orders', 'ref-1', 'kafe-b'), { handle: calisti }),
    );

    expect(cikti, 'baska isletmenin cevabi sizmamali').toEqual({ id: 'B-KENDI' });
    expect(calisti, 'Kafe B kendi istegini islemeli').toHaveBeenCalled();
  });

  it('kayit AKTIF ISLETMEYE yazilir', async () => {
    const { interceptor, olusturulan } = kur();
    await calistir(
      await interceptor.intercept(istek('POST', '/orders', 'ref-9', 'kafe-c'), sonuc({ id: 'x' })),
    );
    await new Promise((resolve) => setImmediate(resolve));
    expect(olusturulan[0]?.tenantId).toBe('kafe-c');
  });

  it('kimlik yoksa idempotency uygulanmaz', async () => {
    const { interceptor, prisma } = kur();
    const calisti = vi.fn(() => of({ ok: true }));
    await calistir(
      await interceptor.intercept(istek('POST', '/orders', 'ref-1', null), { handle: calisti }),
    );

    // Kimin adina saklanacagi belli olmadigi icin ne aranir ne yazilir.
    expect(prisma.clientRequest.findFirst).not.toHaveBeenCalled();
    expect(calisti).toHaveBeenCalled();
  });

  it('ayni numara baska bir uca gonderilirse reddedilir', async () => {
    const { interceptor } = kur([
      { tenantId: 'kafe-a', clientRef: 'ref-1', route: 'POST /orders', response: { id: 'a1' } },
    ]);

    await expect(
      calistir(await interceptor.intercept(istek('POST', '/payments/order/1', 'ref-1'), sonuc({}))),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
