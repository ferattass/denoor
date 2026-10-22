import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { tenantExtension } from './tenant.extension';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      log: [
        { emit: 'event', level: 'warn' },
        { emit: 'event', level: 'error' },
      ],
    });

    // Isletme sinirini sorgu katmanina baglar: bundan sonra `prisma.order`,
    // `prisma.payment` gibi butun erisimler otomatik olarak aktif kafeyle
    // sinirlanir. `$extends` yeni bir nesne dondurdugu icin constructor'dan
    // onu donduruyoruz; sinif metodlari (onModuleInit vb.) korunur.
    // DIKKAT: $queryRaw bu korumanin disindadir — orada tenantId elle yazilir.
    return this.$extends(tenantExtension()) as unknown as PrismaService;
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
    this.logger.log('Veritabani baglantisi kuruldu');
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
