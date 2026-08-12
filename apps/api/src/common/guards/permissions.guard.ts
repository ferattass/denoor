import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { effectivePermissions, type Permission } from '@denoor/shared';
import { SettingsService } from '../../settings/settings.service';
import { PERMISSIONS_KEY, type AuthContext } from '../auth.decorators';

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
    if (!required?.length) return true;

    const request = context.switchToHttp().getRequest<{ auth?: AuthContext }>();
    const auth = request.auth;
    if (!auth) throw new ForbiddenException('Yetki bilgisi okunamadi');

    const settings = await this.settings.get();
    const allowed = effectivePermissions({
      role: auth.role,
      deviceType: auth.deviceType,
      managerCanSeeFinance: settings.managerCanSeeFinance,
    });

    const missing = required.filter((permission) => !allowed.has(permission));
    if (missing.length > 0) {
      throw new ForbiddenException(
        `Bu islem icin yetkiniz yok (${auth.role} / ${auth.deviceName}). Mudurden onay alin.`,
      );
    }
    return true;
  }
}
