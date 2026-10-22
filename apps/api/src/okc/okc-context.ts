import { AsyncLocalStorage } from 'node:async_hooks';
import { currentTenantId } from '../prisma/tenant-context';
import type { BridgeTarget } from './bridge.registry';

/**
 * Yazarkasa komutunun HANGI birime gidecegi.
 *
 * Sunucu kafedeyken tek bir yazarkasa vardi; sunucu VPS'e tasininca birden
 * fazla kafenin (ve bir kafenin birden fazla biriminin) koprusu ayni sunucuya
 * baglanir. "Bu satisin fisi hangi cihazdan cikacak" sorusunun cevabi artik
 * ayarlardan degil, istegin kendisinden gelmelidir.
 *
 * Baglam istegin basinda kurulur (bkz. okc-context.middleware.ts) ve odeme
 * akisinin icinden gecerek surucuye ulasir. Boylece odeme kodunda tek satir
 * degisiklik yapmadan yonlendirme mumkun olur.
 */
export interface OkcRequestTarget extends BridgeTarget {
  deviceId: string;
}

const storage = new AsyncLocalStorage<OkcRequestTarget>();

export function runWithOkcTarget<T>(target: OkcRequestTarget, fn: () => T): T {
  return storage.run(target, fn);
}

/**
 * Gecerli komutun hedefi.
 *
 * Istek baglami yoksa (acilis kurtarmasi, gece isleri) yalnizca isletme
 * bilinir; birim bos birakilir. Kayit defteri bu durumda isletmenin TEK
 * koprusunu kullanir, birden fazlaysa komutu gondermez.
 */
export function currentOkcTarget(): OkcRequestTarget | undefined {
  const target = storage.getStore();
  if (target) return target;

  const tenantId = currentTenantId();
  if (!tenantId) return undefined;
  return { tenantId, outletId: '', deviceId: '' };
}
