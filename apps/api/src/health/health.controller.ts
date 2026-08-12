import { Controller, Get } from '@nestjs/common';
import { Public } from '../common/auth.decorators';
import { PrismaService } from '../prisma/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  /** Kurulum sonrasi "sistem ayakta mi" kontrolu — izleme icin de kullanilir */
  @Public()
  @Get()
  async check() {
    const startedAt = Date.now();
    let database = false;
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      database = true;
    } catch {
      database = false;
    }
    return {
      status: database ? 'ok' : 'degraded',
      database,
      uptimeSeconds: Math.round(process.uptime()),
      responseMs: Date.now() - startedAt,
      time: new Date().toISOString(),
    };
  }
}
