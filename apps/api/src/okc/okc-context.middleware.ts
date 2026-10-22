import { Injectable, NestMiddleware } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { NextFunction, Request, Response } from 'express';
import { hashDeviceToken } from '../common/crypto';
import { PrismaService } from '../prisma/prisma.service';
import { runAsSystem } from '../prisma/tenant-context';
import { runWithOkcTarget, type OkcRequestTarget } from './okc-context';

/**
 * Istegi yapan cihazin BIRIMINI yazarkasa baglamina koyar.
 *
 * Neden ayri bir middleware: kimlik dogrulama (AuthGuard) istegin birimini
 * `request.auth` icine yaziyor ama bunu yalnizca denetleyicilere veriyor.
 * Yazarkasa surucusu ise odeme servisinin derinlerinden cagriliyor ve oraya
 * yeni bir parametre gecirmek butun odeme akisini degistirmek demek. Baglam,
 * o akisa dokunmadan ayni bilgiyi tasir.
 *
 * TenantMiddleware ile ayni deseni kullanir; farki, isletmenin yaninda
 * BIRIMI de tasimasidir.
 */
@Injectable()
export class OkcContextMiddleware implements NestMiddleware {
  /**
   * Cihaz -> birim onbellegi.
   *
   * Her istekte veritabanina gitmemek icin. Cihazin birimi neredeyse hic
   * degismez; degistiginde de en fazla bu sure kadar eski bilgi kullanilir.
   */
  private readonly cache = new Map<string, { target: OkcRequestTarget; at: number }>();
  private static readonly CACHE_MS = 5 * 60 * 1_000;

  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async use(request: Request, _response: Response, next: NextFunction): Promise<void> {
    const target = await this.resolve(request);
    if (!target) {
      next();
      return;
    }
    runWithOkcTarget(target, next);
  }

  private async resolve(request: Request): Promise<OkcRequestTarget | null> {
    const header = request.headers.authorization ?? '';
    if (header.startsWith('Bearer ')) {
      try {
        const payload = await this.jwt.verifyAsync<{ deviceId?: string; type?: string }>(
          header.slice(7),
        );
        if (payload.type === 'access' && payload.deviceId) {
          return this.byDeviceId(payload.deviceId);
        }
      } catch {
        // Gecersiz token: AuthGuard zaten 401 dondurecek, burada susuyoruz.
        return null;
      }
    }

    const deviceToken = request.headers['x-device-token'];
    if (typeof deviceToken === 'string' && deviceToken.length > 0) {
      return this.byTokenHash(hashDeviceToken(deviceToken));
    }
    return null;
  }

  private async byDeviceId(deviceId: string): Promise<OkcRequestTarget | null> {
    return this.lookup(`id:${deviceId}`, async () => {
      const device = await this.prisma.device.findUnique({
        where: { id: deviceId },
        select: { id: true, tenantId: true, outletId: true, active: true },
      });
      if (!device) return null;
      return { ...device, outletId: device.outletId ?? '' };
    });
  }

  private async byTokenHash(tokenHash: string): Promise<OkcRequestTarget | null> {
    return this.lookup(`token:${tokenHash}`, async () => {
      const device = await this.prisma.device.findUnique({
        where: { tokenHash },
        select: { id: true, tenantId: true, outletId: true, active: true },
      });
      if (!device) return null;
      return { ...device, outletId: device.outletId ?? '' };
    });
  }

  private async lookup(
    key: string,
    read: () => Promise<{
      id: string;
      tenantId: string;
      outletId: string;
      active: boolean;
    } | null>,
  ): Promise<OkcRequestTarget | null> {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.at < OkcContextMiddleware.CACHE_MS) return cached.target;

    // Cihazin hangi kafeye ait oldugu, isletme baglami kurulmadan once
    // bilinemez; bu tek okuma bilerek sinir disindadir (bkz. TenantMiddleware).
    const device = await runAsSystem(read).catch(() => null);
    if (!device?.active) return null;

    const target: OkcRequestTarget = {
      tenantId: device.tenantId,
      outletId: device.outletId,
      deviceId: device.id,
    };
    this.cache.set(key, { target, at: Date.now() });
    return target;
  }
}
