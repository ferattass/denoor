import { describe, expect, it } from 'vitest';
import { TENANT_SCOPED_MODELS, scopeArgs } from './tenant.extension';
import { requireTenantId, runAsPlatform, runAsSystem, runAsTenant } from './tenant-context';

const T = 'kafe-a';

describe('isletme siniri', () => {
  it('butun isletme tablolari kapsama alinmis', () => {
    // Yeni bir tablo eklenip tenantId unutulursa bu liste kucululur.
    for (const model of ['Order', 'Payment', 'Product', 'User', 'Shift', 'Expense', 'AuditLog']) {
      expect(TENANT_SCOPED_MODELS.has(model), `${model} isletmeye bagli degil`).toBe(true);
    }
    expect(TENANT_SCOPED_MODELS.has('Tenant')).toBe(false);
    expect(TENANT_SCOPED_MODELS.has('PlatformUser')).toBe(false);
  });

  describe('okuma', () => {
    it('findMany where filtresine isletmeyi ekler', () => {
      const args = scopeArgs('Order', 'findMany', { where: { status: 'PAID' } }, T);
      expect(args).toEqual({ where: { status: 'PAID', tenantId: T } });
    });

    it('where hic verilmemisse bile filtre koyar', () => {
      expect(scopeArgs('Order', 'findMany', undefined, T)).toEqual({ where: { tenantId: T } });
      expect(scopeArgs('Product', 'count', {}, T)).toEqual({ where: { tenantId: T } });
    });

    it('id ile tekil okumada da sinir uygulanir', () => {
      // Baska kafenin adisyon id'si tahmin edilse bile kayit gelmez.
      const args = scopeArgs('Order', 'findUnique', { where: { id: 'baskasinin-id' } }, T);
      expect(args).toEqual({ where: { id: 'baskasinin-id', tenantId: T } });
    });

    it('groupBy ve aggregate icin de gecerli', () => {
      expect(scopeArgs('Payment', 'groupBy', { by: ['method'] }, T)).toMatchObject({
        where: { tenantId: T },
      });
      expect(scopeArgs('Order', 'aggregate', { _sum: { total: true } }, T)).toMatchObject({
        where: { tenantId: T },
      });
    });
  });

  describe('yazma', () => {
    it('create verisine isletmeyi yazar', () => {
      const args = scopeArgs('Product', 'create', { data: { name: 'Latte' } }, T);
      expect(args).toEqual({ data: { name: 'Latte', tenantId: T } });
    });

    it('createMany icindeki her satira yazar', () => {
      const args = scopeArgs('Product', 'createMany', { data: [{ name: 'A' }, { name: 'B' }] }, T);
      expect(args).toEqual({
        data: [
          { name: 'A', tenantId: T },
          { name: 'B', tenantId: T },
        ],
      });
    });

    it('ic ice yazmada alt satirlara da yazar', () => {
      // Adisyon + satirlari tek islemde olusur; satirlar bagsiz kalamaz.
      const args = scopeArgs(
        'Order',
        'create',
        { data: { code: 'AD-1', lines: { create: [{ name: 'Cay' }, { name: 'Simit' }] } } },
        T,
      ) as { data: { tenantId: string; lines: { create: Array<{ tenantId: string }> } } };

      expect(args.data.tenantId).toBe(T);
      expect(args.data.lines.create.map((line) => line.tenantId)).toEqual([T, T]);
    });

    it('ic ice createMany ve connectOrCreate de kapsanir', () => {
      const args = scopeArgs(
        'Order',
        'create',
        {
          data: {
            code: 'AD-2',
            lines: { createMany: { data: [{ name: 'Kek' }] } },
            table: { connectOrCreate: { where: { id: 'm1' }, create: { name: 'Masa 1' } } },
          },
        },
        T,
      ) as {
        data: {
          lines: { createMany: { data: Array<{ tenantId: string }> } };
          table: { connectOrCreate: { create: { tenantId: string } } };
        };
      };

      expect(args.data.lines.createMany.data[0]?.tenantId).toBe(T);
      expect(args.data.table.connectOrCreate.create.tenantId).toBe(T);
    });

    it('guncellemede kaydin isletmesi degistirilemez', () => {
      // update.data'ya tenantId yazilmaz: kayit baska kafeye tasinamaz.
      const args = scopeArgs('Product', 'update', { where: { id: 'p1' }, data: { price: 100 } }, T);
      expect(args).toEqual({ where: { id: 'p1', tenantId: T }, data: { price: 100 } });
    });

    it('silme de isletmeyle sinirli', () => {
      expect(scopeArgs('Product', 'delete', { where: { id: 'p1' } }, T)).toEqual({
        where: { id: 'p1', tenantId: T },
      });
      expect(scopeArgs('Product', 'deleteMany', {}, T)).toEqual({ where: { tenantId: T } });
    });

    it('upsert hem where hem create tarafini baglar', () => {
      const args = scopeArgs(
        'Setting',
        'upsert',
        { where: { tenantId_key: { tenantId: T, key: 'x' } }, create: { key: 'x' }, update: {} },
        T,
      ) as { where: Record<string, unknown>; create: { tenantId: string } };

      expect(args.where.tenantId).toBe(T);
      expect(args.create.tenantId).toBe(T);
    });
  });

  describe('baglam', () => {
    it('isletme baglaminda id okunur', () => {
      expect(runAsTenant('kafe-b', () => requireTenantId())).toBe('kafe-b');
    });

    it('ic ice baglamlar birbirine karismaz', () => {
      const disaridan = runAsTenant('kafe-a', () => {
        const icerden = runAsTenant('kafe-b', () => requireTenantId());
        expect(icerden).toBe('kafe-b');
        return requireTenantId();
      });
      expect(disaridan).toBe('kafe-a');
    });

    it('baglam yokken isletme verisi istenirse hata verir', () => {
      // Sessizce butun kafelere acilmaktansa durmasi gerekir.
      expect(() => requireTenantId()).toThrow(/Isletme baglami yok/);
    });

    it('platform ve sistem baglaminda isletme id yoktur', () => {
      expect(() => runAsPlatform(() => requireTenantId())).toThrow();
      expect(() => runAsSystem(() => requireTenantId())).toThrow();
    });

    it('tembel sorgu baglam kapandiktan sonra da dogru isletmede calisir', async () => {
      // Prisma sorgusu .then() cagrilana kadar veritabanina gitmez. Baglam
      // yardimcisi sozu icerde zincire almazsa, sorgu disarida "baglam yok"
      // hatasiyla patlar. Tembel bir sozle bunu taklit ediyoruz.
      let okunan: string | undefined;
      const tembelSorgu = {
        then(resolve: (value: string) => void) {
          okunan = requireTenantId(); // gercek sorgunun calistigi an
          resolve('tamam');
        },
      };

      const sonuc = await runAsTenant('kafe-c', () => tembelSorgu as unknown as Promise<string>);

      expect(sonuc).toBe('tamam');
      expect(okunan).toBe('kafe-c');
    });

    it('senkron deger baglamdan aynen doner', () => {
      expect(runAsTenant('kafe-d', () => 42)).toBe(42);
    });
  });
});
