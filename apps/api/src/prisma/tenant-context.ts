import { AsyncLocalStorage } from 'node:async_hooks';

/**
 * Istegin hangi isletme (kafe) adina calistigi.
 *
 * `tenant`   — normal kullanim. Butun sorgular bu isletmeyle sinirlanir.
 * `platform` — DENOOR ekibi. Isletme LISTESINE bakar; isletme icine yazamaz.
 * `system`   — seed, gece isleri, gocler. Sinir yok, yalnizca sunucu icinden.
 */
export type TenantScope =
  | { kind: 'tenant'; tenantId: string }
  | { kind: 'platform' }
  | { kind: 'system' };

const storage = new AsyncLocalStorage<TenantScope>();

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as PromiseLike<unknown>).then === 'function'
  );
}

/**
 * Baglam icindeki isi FIILEN baslatir.
 *
 * Prisma sorgulari TEMBELDIR: `prisma.x.findMany()` bir soz doner ama
 * `.then()` cagrilana kadar veritabanina gitmez. `runAsX(() => prisma...)`
 * yazildiginda sorgu, baglam kapandiktan SONRA — disarida `await` edildigi
 * anda — calisir ve "isletme baglami yok" hatasi verir.
 *
 * Bu yuzden sozu daha baglam acikken zincire aliyoruz. Senkron degerler
 * oldugu gibi geri doner.
 */
function start<T>(value: T): T {
  return (isThenable(value) ? Promise.resolve(value) : value) as T;
}

/** Verilen isletme adina calistir — icindeki her sorgu o isletmeyle sinirlidir */
export function runAsTenant<T>(tenantId: string, fn: () => T): T {
  return storage.run({ kind: 'tenant', tenantId }, () => start(fn()));
}

/** DENOOR ekibi adina calistir */
export function runAsPlatform<T>(fn: () => T): T {
  return storage.run({ kind: 'platform' }, () => start(fn()));
}

/**
 * Sinir tanimadan calistir.
 *
 * Yalnizca seed, gece raporu, cihaz eslestirme ve goc islerinde kullanilir.
 * Kullanicidan gelen bir filtreyle ASLA birlestirilmez — birlestirilirse bir
 * kafe digerinin verisini gorur.
 */
export function runAsSystem<T>(fn: () => T): T {
  return storage.run({ kind: 'system' }, () => start(fn()));
}

export function currentScope(): TenantScope | undefined {
  return storage.getStore();
}

/** Sorgunun ait oldugu isletme; platform/system baglaminda undefined doner */
export function currentTenantId(): string | undefined {
  const scope = storage.getStore();
  return scope?.kind === 'tenant' ? scope.tenantId : undefined;
}

/** Isletme baglami zorunlu olan yerlerde — yoksa aciklayici hata verir */
export function requireTenantId(): string {
  const tenantId = currentTenantId();
  if (!tenantId) {
    throw new Error(
      'Isletme baglami yok: bu islem bir kafeye bagli calismali (runAsTenant kullanin)',
    );
  }
  return tenantId;
}
