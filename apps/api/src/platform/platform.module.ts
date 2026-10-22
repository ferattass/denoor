import { Module } from '@nestjs/common';
import { FleetService } from './fleet.service';
import { MetricsService } from './metrics.service';
import { PlatformAuthService } from './platform-auth.service';
import { PlatformController } from './platform.controller';
import { PlatformGuard } from './platform.guard';
import { TenantsService } from './tenants.service';

/**
 * DENOOR ekibinin katmani: isletme acma, abonelik, filo gorunumu.
 * Isletme modulleriyle veri paylasmaz; yalnizca Tenant tablosu uzerinden
 * onlara bakar.
 */
@Module({
  controllers: [PlatformController],
  providers: [PlatformAuthService, PlatformGuard, TenantsService, FleetService, MetricsService],
  exports: [MetricsService, TenantsService],
})
export class PlatformModule {}
