import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { effectivePermissions, type Permission } from '@denoor/shared';
import { SettingsService } from '../../settings/settings.service';
import { ANY_PERMISSION_KEY, PERMISSIONS_KEY, type AuthContext } from '../auth.decorators';

/**
 * Yetki kontrolu. Kural motoru packages/shared icinde; burada yalnizca
 * calistiriliyor. Boylece arayuzdeki "buton gorunmesin" mantigi ile
 * sunucudaki "istegi reddet" mantigi bir daha ayrisamaz.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly settings: SettingsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<Permission[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const herhangi = this.reflector.getAllAndOverride<Permission[]>(ANY_PERMISSION_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required?.length && !herhangi?.length) return true;

    const request = context.switchToHttp().getRequest<{ auth?: AuthContext }>();
    const auth = request.auth;
    if (!auth) throw new ForbiddenException('Yetki bilgisi okunamadi');

    const settings = await this.settings.get();
    const allowed = effectivePermissions({
      role: auth.role,
      deviceType: auth.deviceType,
    });

    const missing = (required ?? []).filter((permission) => !allowed.has(permission));
    const herhangiVar = !herhangi?.length || herhangi.some((permission) => allowed.has(permission));
    if (missing.length > 0 || !herhangiVar) {
      throw new ForbiddenException(
        `Bu islem bu cihazda yapilamaz (${auth.role} / ${auth.deviceName}). Isletme sahibine bildirin.`,
      );
    }
    return true;
  }
}
