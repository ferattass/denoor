import { Logger, Module, type OnApplicationBootstrap } from '@nestjs/common';
import { AccountsModule } from '../accounts/accounts.module';
import { PrismaService } from '../prisma/prisma.service';
import { runAsSystem, runAsTenant } from '../prisma/tenant-context';
import { ShiftsModule } from '../shifts/shifts.module';
import { FiscalDocumentService } from './fiscal-document.service';
import { PaymentsController } from './payments.controller';
import { PaymentsService } from './payments.service';

@Module({
  imports: [ShiftsModule, AccountsModule],
  controllers: [PaymentsController],
  providers: [PaymentsService, FiscalDocumentService],
  exports: [PaymentsService, FiscalDocumentService],
})
export class PaymentsModule implements OnApplicationBootstrap {
  private readonly logger = new Logger(PaymentsModule.name);

  constructor(
    private readonly fiscal: FiscalDocumentService,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Sunucu elektrik kesintisi ya da cokme sonrasi acildiginda, "cihaza
   * gonderildi ama cevabi alinamadi" durumunda kalmis belgeler ilk is olarak
   * cozulur. Aksi halde kasa bu belgeleri gun sonunda karsisinda bulur.
   *
   * Kurtarma her isletme icin AYRI calisir: belgeler ve yazarkasa kafeye
   * ozeldir, hepsi tek torbada islenemez.
   */
  async onApplicationBootstrap(): Promise<void> {
    const tenants = await runAsSystem(() =>
      this.prisma.tenant.findMany({
        where: { status: { notIn: ['CANCELLED'] } },
        select: { id: true, name: true },
      }),
    );

    for (const tenant of tenants) {
      try {
        const result = await runAsTenant(tenant.id, () => this.fiscal.resolvePending());
        if (result.checked > 0) {
          this.logger.log(
            `${tenant.name}: askida kalan ${result.checked} belge kontrol edildi, ` +
              `${result.recovered} tanesi kurtarildi`,
          );
        }
      } catch (error) {
        // Bir kafenin yazarkasasi cevap vermiyorsa digerleri yine kontrol edilsin.
        this.logger.warn(
          `${tenant.name}: askidaki belgeler kontrol edilemedi — ${(error as Error).message}`,
        );
      }
    }
  }
}
