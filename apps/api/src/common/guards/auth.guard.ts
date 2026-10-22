import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { DeviceType, Role } from '@denoor/shared';
import { PrismaService } from '../../prisma/prisma.service';
import { PUBLIC_KEY, type AuthContext } from '../auth.decorators';

interface AccessTokenPayload {
  sub: string;
  deviceId: string;
  tenantId: string;
  outletId?: string;
  type: 'access' | 'refresh';
}

/**
 * Her istekte hem KULLANICI hem CIHAZ dogrulanir.
 *
 * Kullanici pasife alindiginda ya da cihaz sistemden dusuruldugunde elindeki
 * token aninda gecersiz olur — kayip tablet icin tek onlem budur.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
      auth?: AuthContext;
    }>();

    const header = request.headers.authorization ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) throw new UnauthorizedException('Oturum bulunamadi, tekrar giris yapin');

    let payload: AccessTokenPayload;
    try {
      payload = await this.jwt.verifyAsync<AccessTokenPayload>(token);
    } catch {
      throw new UnauthorizedException('Oturum suresi doldu, tekrar giris yapin');
    }
    if (payload.type !== 'access') {
      throw new UnauthorizedException('Gecersiz oturum anahtari');
    }

    const [user, device] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: payload.sub } }),
      this.prisma.device.findUnique({
        where: { id: payload.deviceId },
        include: { outlet: { select: { id: true, name: true, kind: true, active: true } } },
      }),
    ]);

    let outlet = device?.outlet;
    if (!outlet && payload.outletId) {
      outlet = await this.prisma.outlet.findUnique({
        where: { id: payload.outletId },
        select: { id: true, name: true, kind: true, active: true }
      });
    }

    if (!user?.active) throw new UnauthorizedException('Kullanici pasif durumda');
    if (!device?.active) throw new UnauthorizedException('Cihaz sistemden dusurulmus');
    if (!outlet?.active) {
      throw new UnauthorizedException('Bu cihazin bagli oldugu birim kapali');
    }

    request.auth = {
      tenantId: user.tenantId,
      outletId: outlet.id,
      outletName: outlet.name,
      outletKind: outlet.kind as 'CAFE' | 'STORE',
      userId: user.id,
      userName: user.name,
      role: user.role as Role,
      deviceId: device.id,
      deviceName: device.name,
      deviceType: device.type as DeviceType,
    };

    // Cihazin canli oldugunu isaretle (yonetim panelinde "son gorulme")
    void this.prisma.device
      .update({ where: { id: device.id }, data: { lastSeenAt: new Date() } })
      .catch(() => undefined);

    return true;
  }
}
