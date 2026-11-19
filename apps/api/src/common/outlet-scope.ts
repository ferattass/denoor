import { Permission, effectivePermissions } from '@denoor/shared';
import type { AuthContext } from './auth.decorators';

/**
 * Istek hangi birime bakacak?
 *
 * Kasada oturan kisi YALNIZCA kendi birimini gorur: magaza tezgahi kafenin
 * cirosunu, kafe kasasi magazanin satisini gormez. `?outletId=` ile baska
 * birim istemek yalnizca yonetimin (kar/zarar yetkisi olanin) hakkidir;
 * yonetim birim vermezse butun isletme toplanir.
 *
 * Bu kural tek yerde durur; birimi istemciden alan her uc noktada kullanilir.
 */
export function scopedOutlet(auth: AuthContext, requested?: string): string | undefined {
  return isManagement(auth) ? requested : auth.outletId;
}

/** Yonetim mi (kar/zarar yetkisi): baska birime bakabilir, birim vermezse hepsi */
export function isManagement(auth: AuthContext): boolean {
  return effectivePermissions({
    role: auth.role,
    deviceType: auth.deviceType,
  }).has(Permission.REPORT_FINANCE);
}

/** Islem mutlaka bir birimde yapilacaksa (stok, urun): yonetim secer, digerleri kendi birimi */
export function targetOutlet(auth: AuthContext, requested?: string): string {
  return scopedOutlet(auth, requested) ?? auth.outletId;
}
