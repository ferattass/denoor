import { Logger, Module, type OnApplicationBootstrap } from '@nestjs/common';
import { ShiftsModule } from '../shifts/shifts.module';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';

@Module({
  imports: [ShiftsModule],
  controllers: [PaymentsController],
  providers: [PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule implements OnApplicationBootstrap {
  private readonly logger = new Logger(PaymentsModule.name);

  constructor(private readonly payments: PaymentsService) {}

  /**
   * Sunucu elektrik kesintisi ya da cokme sonrasi acildiginda, "cihaza
   * gonderildi ama cevabi alinamadi" durumunda kalmis belgeler ilk is olarak
   * cozulur. Aksi halde kasa bu belgeleri gun sonunda karsisinda bulur.
   */
  async onApplicationBootstrap(): Promise<void> {
    try {
      const result = await this.payments.resolvePending();
      if (result.checked > 0) {
        this.logger.log(
          `Askida kalan ${result.checked} belge kontrol edildi, ${result.recovered} tanesi kurtarildi`,
        );
      }
    } catch (error) {
      this.logger.warn(`Askidaki belgeler kontrol edilemedi: ${(error as Error).message}`);
    }
  }
}
