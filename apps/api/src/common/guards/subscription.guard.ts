import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../prisma/prisma.service';
import { runAsSystem } from '../../prisma/tenant-context';
import { SKIP_SUBSCRIPTION_KEY } from '../auth.decorators';

interface CachedState {
  blocked: boolean;
  reason: string | null;
  checkedAt: number;
}

/** Abonelik durumu 60 saniye onbellege alinir; her satista DB'ye gidilmez. */
const CACHE_MS = 60_000;

/**
 * Odemesi durmus isletmede PARA HAREKETI yapilmasini engeller.
 *
 * Kilit yalnizca yazma islemlerine uygulanir; isletme gecmis raporlarina,
 * gun sonuna ve kendi verisine bakmaya devam edebilir. Amac musteriyi
 * verisinden etmek degil, yeni satis yapmasini durdurmaktir.
 *
 * PAST_DUE (odeme gecikti) durumunda kilit YOKTUR — graceDays boyunca
 * calisir, arayuzde uyari cikar. Kilit SUSPENDED/CANCELLED ile gelir.
 */
@Injectable()
export class SubscriptionGuard implements CanActivate {
  private readonly logger = new Logger(SubscriptionGuard.name);
  private readonly cache = new Map<string, CachedState>();

  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const skip = this.reflector.getAllAndOverride<boolean>(SKIP_SUBSCRIPTION_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skip) return true;

    const request = context.switchToHttp().getRequest<{
      method: string;
      auth?: { tenantId: string };
    }>();

    // Okuma serbest: kilitli isletme gecmisine bakabilir.
    if (request.method === 'GET' || request.method === 'HEAD') return true;

    const tenantId = request.auth?.tenantId;
    if (!tenantId) return true; // kimlik yoksa AuthGuard zaten durdurur

    const state = await this.stateOf(tenantId);
    if (state.blocked) {
      throw new ForbiddenException(
        state.reason ?? 'Aboneliginiz durduruldu. Orvia ile iletisime gecin.',
      );
    }
    return true;
  }

  private async stateOf(tenantId: string): Promise<CachedState> {
    const cached = this.cache.get(tenantId);
    if (cached && Date.now() - cached.checkedAt < CACHE_MS) return cached;

    const tenant = await runAsSystem(() =>
      this.prisma.tenant.findUnique({
        where: { id: tenantId },
        select: { status: true, suspendReason: true, name: true },
      }),
    );

    const blocked = tenant?.status === 'SUSPENDED' || tenant?.status === 'CANCELLED';
    const state: CachedState = {
      blocked,
      reason: blocked
        ? (tenant?.suspendReason ??
          'Aboneliginiz durduruldu. Satis yapabilmek icin Orvia ile iletisime gecin.')
        : null,
      checkedAt: Date.now(),
    };
    if (blocked) this.logger.warn(`Kilitli isletmede yazma denemesi: ${tenant?.name ?? tenantId}`);
    this.cache.set(tenantId, state);
    return state;
  }

  /** Platform panelinden kilit acilinca beklemeden etkili olsun diye */
  invalidate(tenantId: string): void {
    this.cache.delete(tenantId);
  }
}
