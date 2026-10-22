import { ExecutionContext, SetMetadata, createParamDecorator } from '@nestjs/common';
import type { DeviceType, Permission, Role } from '@denoor/shared';

/** Giris yapmis kullanicinin istek boyunca tasidigi kimlik */
export interface AuthContext {
  /** Kullanicinin bagli oldugu isletme (kafe) */
  tenantId: string;
  /**
   * Cihazin bulundugu birim (kafe salonu, magaza...).
   * Satis, kasa ve STOK hep bu birime yazilir; yonetim ekranlari
   * istedigi birime bakabilir.
   */
  outletId: string;
  outletName: string;
  outletKind: 'CAFE' | 'STORE';
  userId: string;
  userName: string;
  role: Role;
  deviceId: string;
  deviceName: string;
  deviceType: DeviceType;
}

export const PUBLIC_KEY = 'denoor:public';
export const PERMISSIONS_KEY = 'denoor:permissions';
export const ANY_PERMISSION_KEY = 'denoor:any-permission';
export const SKIP_SUBSCRIPTION_KEY = 'denoor:skip-subscription';

/** Giris istemeyen uc nokta (login, cihaz eslestirme, saglik kontrolu) */
export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(PUBLIC_KEY, true);

/**
 * Abonelik kilidini atlar.
 *
 * Kilitli isletme de mesai kapatabilmeli, gun sonu yapabilmeli ve yedek
 * alabilmeli; aksi halde musteri kendi verisine hapsolur.
 */
export const SkipSubscriptionCheck = (): MethodDecorator & ClassDecorator =>
  SetMetadata(SKIP_SUBSCRIPTION_KEY, true);

/**
 * Uc noktayi yetkiye baglar. Yetki rol VE cihazin kesisiminden hesaplanir;
 * kural packages/shared icindedir, sunucu ve arayuz ayni kurali kullanir.
 */
export const RequirePermission = (...permissions: Permission[]): MethodDecorator & ClassDecorator =>
  SetMetadata(PERMISSIONS_KEY, permissions);

/**
 * Sayilan yetkilerden HERHANGI BIRI yeterlidir.
 *
 * `RequirePermission` hepsini birden ister; bazi uc noktalar ise birden
 * fazla rolun ayni kapidan gectigi yerlerdir. Gorsel yukleme boyledir:
 * kafe menusunu duzenleyen de magaza rafini duzenleyen de fotograf yukler,
 * ama biri digerinin katalogunu yonetemez.
 */
export const RequireAnyPermission = (
  ...permissions: Permission[]
): MethodDecorator & ClassDecorator => SetMetadata(ANY_PERMISSION_KEY, permissions);

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthContext => {
    const request = context.switchToHttp().getRequest<{ auth?: AuthContext }>();
    if (!request.auth) throw new Error('AuthGuard calismadan CurrentUser kullanilamaz');
    return request.auth;
  },
);
