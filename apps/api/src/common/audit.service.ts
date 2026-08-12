import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthContext } from './auth.decorators';

export interface AuditInput {
  action: string;
  entity?: string;
  entityId?: string;
  before?: unknown;
  after?: unknown;
}

/**
 * Denetim izi.
 *
 * Iskonto, ikram, satir iptali, kasadan para cikisi, puantaj duzeltmesi —
 * paranin kaybolabilecegi her yerde KIMIN, NE ZAMAN, HANGI CIHAZDAN yaptigi
 * yazilir. Isletme sahibinin en cok isine yarayacak kayit budur.
 *
 * Kayit yazilamazsa asil islem iptal edilmez; log'a dusulur.
 */
@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  async record(auth: AuthContext | null, input: AuditInput): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          userId: auth?.userId ?? null,
          deviceId: auth?.deviceId ?? null,
          action: input.action,
          entity: input.entity ?? null,
          entityId: input.entityId ?? null,
          before: (input.before as never) ?? undefined,
          after: (input.after as never) ?? undefined,
        },
      });
    } catch (error) {
      this.logger.error(`Denetim kaydi yazilamadi: ${input.action}`, error as Error);
    }
  }
}
