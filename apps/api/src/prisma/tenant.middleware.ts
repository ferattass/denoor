import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { NextFunction, Request, Response } from 'express';
import { hashDeviceToken } from '../common/crypto';
import { PrismaService } from './prisma.service';
import { runAsPlatform, runAsSystem, runAsTenant } from './tenant-context';

/**
 * Her istegin hangi kafeye ait oldugunu belirler.
 *
 * Bu middleware guard'lardan ONCE calisir; boylece AuthGuard'in kendi
 * sorgulari da dogru isletmeyle sinirli olur. Isletme su sirayla bulunur:
 *
 *  1. JWT icindeki tenantId (giris yapmis her istek)
 *  2. x-device-token basligi (giris ekrani: kullanici listesi, login)
 *
 * Ikisi de yoksa baglam kurulmaz — isletme verisine dokunan sorgu
 * "Isletme baglami yok" hatasiyla durur; sessizce butun kafelere acilmaz.
 */
@Injectable()
export class TenantMiddleware implements NestMiddleware {
  private readonly logger = new Logger(TenantMiddleware.name);

  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async use(request: Request, _response: Response, next: NextFunction): Promise<void> {
    // Platform paneli (DENOOR ekibi) isletme icine degil, isletme listesine bakar.
    if (this.isPlatformRequest(request)) {
      runAsPlatform(next);
      return;
    }

    const tenantId = await this.resolveTenantId(request);
    if (!tenantId) {
      next();
      return;
    }

    (request as Request & { tenantId?: string }).tenantId = tenantId;
    runAsTenant(tenantId, next);
  }

  /**
   * Platform istegi iki isaretten anlasilir: yol ve token turu.
   *
   * Yalnizca yola bakmak yetmez — middleware Express'e alt yol olarak
   * baglandiginda `req.path` kirpilabilir; bu yuzden tam adres (originalUrl)
   * kullanilir, ayrica token turu ikinci kanit olarak degerlendirilir.
   */
  private isPlatformRequest(request: Request): boolean {
    const path = request.originalUrl || request.url || '';
    if (path.startsWith('/api/platform') || path.startsWith('/platform')) return true;

    const header = request.headers.authorization ?? '';
    if (!header.startsWith('Bearer ')) return false;
    try {
      const payload = this.jwt.verify<{ type?: string }>(header.slice(7));
      return payload.type === 'platform';
    } catch {
      return false;
    }
  }

  private async resolveTenantId(request: Request): Promise<string | null> {
    const header = request.headers.authorization ?? '';
    if (header.startsWith('Bearer ')) {
      try {
        const payload = await this.jwt.verifyAsync<{ tenantId?: string }>(header.slice(7));
        if (payload.tenantId) return payload.tenantId;
      } catch {
        // Gecersiz/suresi dolmus token: baglam kurulmaz, AuthGuard 401 dondurur.
        return null;
      }
    }

    const deviceToken = request.headers['x-device-token'];
    if (typeof deviceToken === 'string' && deviceToken.length > 0) {
      // Cihaz anahtari butun sistemde benzersizdir; hangi kafeye ait oldugunu
      // bulmak icin sinir disina tek bir okuma yapilir.
      const device = await runAsSystem(() =>
        this.prisma.device.findUnique({
          where: { tokenHash: hashDeviceToken(deviceToken) },
          select: { tenantId: true, active: true },
        }),
      );
      if (device?.active) return device.tenantId;
    }

    return null;
  }
}
