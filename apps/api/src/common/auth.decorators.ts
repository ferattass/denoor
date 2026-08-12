import { ExecutionContext, SetMetadata, createParamDecorator } from '@nestjs/common';
import type { DeviceType, Permission, Role } from '@denoor/shared';

/** Giris yapmis kullanicinin istek boyunca tasidigi kimlik */
export interface AuthContext {
  userId: string;
  userName: string;
  role: Role;
  deviceId: string;
  deviceName: string;
  deviceType: DeviceType;
}

export const PUBLIC_KEY = 'denoor:public';
export const PERMISSIONS_KEY = 'denoor:permissions';

/** Giris istemeyen uc nokta (login, cihaz eslestirme, saglik kontrolu) */
export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(PUBLIC_KEY, true);

/**
 * Uc noktayi yetkiye baglar. Yetki rol VE cihazin kesisiminden hesaplanir;
 * kural packages/shared icindedir, sunucu ve arayuz ayni kurali kullanir.
 */
export const RequirePermission = (...permissions: Permission[]): MethodDecorator & ClassDecorator =>
  SetMetadata(PERMISSIONS_KEY, permissions);

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthContext => {
    const request = context.switchToHttp().getRequest<{ auth?: AuthContext }>();
    if (!request.auth) throw new Error('AuthGuard calismadan CurrentUser kullanilamaz');
    return request.auth;
  },
);
