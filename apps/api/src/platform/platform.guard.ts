import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { PlatformRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { runAsSystem } from '../prisma/tenant-context';
import {
  PLATFORM_PUBLIC_KEY,
  PLATFORM_ROLES_KEY,
  type PlatformContext,
} from './platform.decorators';

interface PlatformTokenPayload {
  sub: string;
  type: 'platform';
}

/**
 * Platform panelinin kapisi.
 *
 * Kafe personelinin token'i buraya GECMEZ: kasa token'inin `type` alani
 * 'access', platform token'inin 'platform'dur. Boylece bir kafe calisani
 * eline gecen anahtarla butun isletmelerin listesine ulasamaz.
 */
@Injectable()
export class PlatformGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(PLATFORM_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
      platform?: PlatformContext;
    }>();

    const header = request.headers.authorization ?? '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) throw new UnauthorizedException('Platform oturumu bulunamadi');

    let payload: PlatformTokenPayload;
    try {
      payload = await this.jwt.verifyAsync<PlatformTokenPayload>(token);
    } catch {
      throw new UnauthorizedException('Platform oturumu doldu, tekrar giris yapin');
    }
    if (payload.type !== 'platform') {
      throw new UnauthorizedException('Bu anahtar platform paneli icin gecerli degil');
    }

    const user = await runAsSystem(() =>
      this.prisma.platformUser.findUnique({ where: { id: payload.sub } }),
    );
    if (!user?.active) throw new UnauthorizedException('Hesap pasif durumda');

    const required = this.reflector.getAllAndOverride<PlatformRole[]>(PLATFORM_ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (required?.length && !required.includes(user.role)) {
      throw new ForbiddenException('Bu islem icin yetkiniz yok');
    }

    request.platform = {
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    };
    return true;
  }
}
