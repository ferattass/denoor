import { Global, MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { BridgeDevicesService } from './bridge-devices.service';
import { BridgeGateway } from './bridge.gateway';
import { RoutedBridgeLink } from './bridge.link';
import { BridgeRegistry } from './bridge.registry';
import { OkcContextMiddleware } from './okc-context.middleware';
import { OkcController } from './okc.controller';
import { OkcService } from './okc.service';
import { PavoTerminalsService } from './pavo-terminals.service';
import { PrintingService } from './printing.service';

@Global()
@Module({
  controllers: [OkcController],
  providers: [
    BridgeRegistry,
    RoutedBridgeLink,
    BridgeGateway,
    BridgeDevicesService,
    OkcService,
    PavoTerminalsService,
    PrintingService,
  ],
  exports: [OkcService, PavoTerminalsService, PrintingService, BridgeRegistry],
})
export class OkcModule implements NestModule {
  /**
   * Her istegin hangi BIRIME ait oldugunu yazarkasa baglamina koyar.
   *
   * Ara katman burada baglanir, `app.module.ts` icinde degil: yonlendirme
   * yazarkasa katmaninin isidir ve o katmanla birlikte tasinabilmelidir.
   * Baglam kurulmazsa hicbir sey bozulmaz; yalnizca isletmede birden fazla
   * kopru varsa hangisine gidilecegi belirsiz kalir.
   */
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(OkcContextMiddleware).forRoutes('*');
  }
}
