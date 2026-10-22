import {
  CallHandler,
  ConflictException,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import type { Request } from 'express';
import { Observable, from, of, switchMap, tap } from 'rxjs';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthContext } from './auth.decorators';

/** Cihazin gonderdigi islem numarasi bu baslikta gelir */
export const CLIENT_REF_HEADER = 'x-client-ref';

/**
 * Ayni islemin iki kez yazilmasini onler.
 *
 * Cevrimdisi kuyruk, cevabini alamadigi istegi TEKRAR gonderir — baglanti
 * yarida koptuysa satisin gecip gecmedigi cihazdan bilinemez. Tekrar gelen
 * istek yeniden islenirse ayni adisyon iki kez yazilir, stok iki kez duser.
 *
 * Bu yuzden her yazma istegi bir `x-client-ref` tasir:
 *   * ilk gelisinde islenir ve cevap saklanir
 *   * ayni referans tekrar gelirse SAKLANAN CEVAP doner, is yeniden yapilmaz
 *
 * Referans yoksa (cevrimici arayuz, panel) hicbir sey degismez.
 */
@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  private readonly logger = new Logger('Idempotency');

  constructor(private readonly prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<
      Request & { auth?: AuthContext }
    >();

    // Yalnizca yazma islemleri; okuma zaten tekrarlanabilir.
    if (request.method === 'GET' || request.method === 'HEAD') return next.handle();

    const header = request.headers[CLIENT_REF_HEADER];
    const clientRef = typeof header === 'string' ? header.trim() : '';
    if (clientRef.length === 0) return next.handle();

    const auth = request.auth;

    // Kimligi olmayan istekte idempotency UYGULANMAZ.
    //
    // Saklanan cevap bir isletmenin verisidir. Kimin adina saklandigi belli
    // degilse ayni islem numarasiyla gelen baska bir istege o cevap
    // donebilirdi. Sorgu katmani zaten isletme siniri koyuyor ama bu kod
    // baskasinin API cevabini dondurebilecek kadar kritik; siniri burada
    // da acikca yaziyoruz (platform baglaminda sorgu katmani filtre koymaz).
    const tenantId = auth?.tenantId;
    if (!tenantId) return next.handle();

    const route = `${request.method} ${request.route?.path ?? request.path}`;

    return from(this.prisma.clientRequest.findFirst({ where: { tenantId, clientRef } })).pipe(
      switchMap((existing) => {
        if (existing) {
          // Ayni referansin baska bir uca gonderilmesi cihazda karisiklik
          // demektir; sessizce kabul etmek yerine acikca reddedilir.
          if (existing.route !== route) {
            throw new ConflictException(
              'Bu islem numarasi baska bir islem icin kullanilmis',
            );
          }
          this.logger.log(`Tekrar eden istek, saklanan cevap donduruldu: ${route}`);
          return of(existing.response ?? null);
        }

        return next.handle().pipe(
          tap((response) => {
            // Kayit basarisiz olsa bile satisi bozmayiz; en kotu ihtimalle
            // ayni istek bir kez daha islenir.
            void this.prisma.clientRequest
              .create({
                data: {
                  // tenantId acikca yazilir: kaydin hangi isletmeye ait
                  // oldugu sorgu katmanina birakilmaz.
                  tenantId,
                  clientRef,
                  route,
                  response: (response ?? null) as never,
                  ...(auth.outletId ? { outletId: auth.outletId } : {}),
                  ...(auth.deviceId ? { deviceId: auth.deviceId } : {}),
                  ...(auth.userId ? { userId: auth.userId } : {}),
                },
              })
              .catch((error: unknown) => {
                this.logger.warn(`Islem numarasi kaydedilemedi: ${String(error)}`);
              });
          }),
        );
      }),
    );
  }
}
