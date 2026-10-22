import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { Prisma, type FiscalDocument, type OkcState } from '@prisma/client';
import { OkcError, OkcErrorCode, type OkcLine, type OkcPaymentPart, type OkcReceipt } from '@denoor/okc';
import type { Kurus } from '@denoor/shared';
import { runWithOkcTarget } from '../okc/okc-context';
import { OkcService } from '../okc/okc.service';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';

/** Yazarkasa cagrisinin belgeye islenmis sonucu */
export interface FiscalOutcome {
  state: OkcState;
  receipt?: OkcReceipt;
  warning?: string;
}

/**
 * Mali belgenin yasam dongusu — belgeyi yazarkasaya gonderme, cevapsizlikta
 * kurtarma ve sonucu kaydetme.
 *
 * Tahsilat mantigindan (PaymentsService) ayri tutulur cunku buradaki tek kural
 * her seyin onunde gelir: YAZARKASADAN CEVAP GELMEZSE YENIDEN SATIS
 * GONDERILMEZ. Cevapsizlik "fis kesilmedi" demek degildir; fis basilmis ama
 * cevap yolda kaybolmus olabilir. Bu yuzden cihaza "bu referansla belge kestin
 * mi?" diye sorulur (recover). Cift mali fis geri alinamayan bir hatadir.
 *
 * Bu kurali tahsilat hesabiyla ayni dosyada tutmak, ileride odeme akisina
 * dokunan birinin farkinda olmadan buraya da dokunmasi demekti.
 */
@Injectable()
export class FiscalDocumentService {
  private readonly logger = new Logger(FiscalDocumentService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly okc: OkcService,
    private readonly settings: SettingsService,
  ) {}

  /**
   * Yazarkasaya satis gonderir ve sonucu belgeye isler.
   * Hicbir dalda istisna disari sizmaz: kasiyer her durumda ne oldugunu gorur.
   */
  async runSale(
    document: FiscalDocument,
    payload: {
      lines: OkcLine[];
      discountAmount: Kurus;
      /** Fiste gorunecek odeme dokumu — satir toplamiyla birebir tutmali */
      payments: OkcPaymentPart[];
      footerNotes: string[];
    },
  ): Promise<{ state: OkcState; receipt?: OkcReceipt; warning?: string }> {
    const settings = await this.settings.get();
    const okcParts = payload.payments;

    await this.prisma.fiscalDocument.update({
      where: { id: document.id },
      data: { state: 'IN_PROGRESS' },
    });

    try {
      const receipt = await this.okc.sale({
        clientRef: document.clientRef,
        lines: payload.lines,
        ...(payload.discountAmount > 0
          ? { discount: { type: 'AMOUNT' as const, value: payload.discountAmount, description: 'Iskonto' } }
          : {}),
        payments: okcParts,
        footerNotes: [...payload.footerNotes, ...settings.receiptFooter],
      });

      await this.saveReceipt(document.id, receipt, 'COMPLETED');
      return { state: 'COMPLETED', receipt };
    } catch (error) {
      return this.handleSaleFailure(document, error, settings.allowOfflineSales);
    }
  }

  /**
   * Satis hatasini cozer.
   *
   * KURAL: "cevrimdisi satisa izin ver" acikken TAHSILAT HICBIR KOSULDA
   * KAYBOLMAZ. Musteri parayi odedi; yazarkasanin cevap verip vermemesi
   * bunu degistirmez. Belge "fis bekliyor" (OFFLINE) olarak kaydedilir,
   * para kasa hesabina girer ve fis Mali Belgeler ekraninda bekleyenler
   * listesinde durur.
   *
   * Cevapsizlik halinde once kurtarma sorgulanir: cihaz fisi basmis
   * olabilir, o zaman fis numarasi yakalanir ve belge COMPLETED olur.
   * Kurtarma da sonuc vermezse belge yine OFFLINE kalir — "belki basildi,
   * belki basilmadi" belirsizligi yuzunden odemeyi silmek, kasayi o tutar
   * kadar eksige dusurur ve kasiyeri sorumlu birakir.
   *
   * Izin KAPALIYSA eski davranis surer: fis kesilemiyorsa tahsilat da
   * yapilmaz ve cagiran taraf hata alir.
   */
  private async handleSaleFailure(
    document: FiscalDocument,
    error: unknown,
    allowOffline: boolean,
  ): Promise<{ state: OkcState; receipt?: OkcReceipt; warning?: string }> {
    const okcError = error instanceof OkcError ? error : null;
    const message = okcError?.userMessage ?? (error as Error).message;

    if (okcError?.indeterminate) {
      this.logger.warn(`Yazarkasa cevapsiz kaldi, kurtarma deneniyor: ${document.clientRef}`);
      const recovered = await this.tryRecover(document);
      if (recovered) {
        return {
          state: 'COMPLETED',
          receipt: recovered,
          warning: 'Cihaz cevap vermedi ama fis basilmis. Fis numarasi kaydedildi.',
        };
      }
    }

    if (!allowOffline) {
      await this.prisma.fiscalDocument.update({
        where: { id: document.id },
        data: { state: 'FAILED', error: message },
      });
      throw new ServiceUnavailableException(
        okcError?.indeterminate
          ? 'Yazarkasa cevap vermedi ve fis kesilmedi. Odeme kaydedilmedi, tekrar deneyin.'
          : message,
      );
    }

    await this.prisma.fiscalDocument.update({
      where: { id: document.id },
      data: { state: 'OFFLINE', error: message },
    });
    this.logger.warn(`Fissiz satis kaydedildi: ${document.clientRef} — ${message}`);
    return {
      state: 'OFFLINE',
      warning: 'Odeme alindi. Mali fis kesilemedi, yazarkasa baglaninca kesilecek.',
    };
  }


  /** Ara tahsilat: kasaya girer, mali fis sonraki odemede kesilir */
  async markPartial(
    document: FiscalDocument,
  ): Promise<{ state: OkcState; receipt?: OkcReceipt; warning: string }> {
    await this.prisma.fiscalDocument.update({
      where: { id: document.id },
      data: { state: 'PENDING', error: null },
    });
    return {
      state: 'PENDING',
      warning: 'Parcali tahsilat alindi. Mali fis, bakiye kapaninca kesilecek.',
    };
  }

  /** Cihazda belge var mi diye sorar; varsa kaydeder */
  private async tryRecover(document: FiscalDocument): Promise<OkcReceipt | null> {
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        const recovery = await this.okc.recover(document.clientRef);
        await this.prisma.fiscalDocument.update({
          where: { id: document.id },
          data: { recoveryAttempts: { increment: 1 } },
        });
        if (recovery.found) {
          await this.saveReceipt(document.id, recovery.receipt, 'COMPLETED');
          return recovery.receipt;
        }
        return null;
      } catch (error) {
        this.logger.warn(`Kurtarma denemesi ${attempt} basarisiz: ${(error as Error).message}`);
        await new Promise((resolve) => setTimeout(resolve, 1_000 * attempt));
      }
    }
    return null;
  }

  async saveReceipt(documentId: string, receipt: OkcReceipt, state: OkcState) {
    return this.prisma.fiscalDocument.update({
      where: { id: documentId },
      data: {
        state,
        receiptNo: receipt.receiptNo,
        zNo: receipt.zNo,
        ekuNo: receipt.ekuNo ?? null,
        deviceSerial: receipt.deviceSerial,
        printedAt: receipt.printedAt,
        raw: receipt as unknown as Prisma.InputJsonValue,
        error: null,
      },
    });
  }

  /**
   * Askida kalmis belgeleri cozmeye calisir.
   * Sunucu yeniden baslatildiginda ve elle tetiklendiginde calisir.
   */
  async resolvePending(): Promise<{ checked: number; recovered: number }> {
    const stuck = await this.prisma.fiscalDocument.findMany({
      where: { state: 'IN_PROGRESS' },
      orderBy: { createdAt: 'asc' },
      take: 50,
    });

    let recovered = 0;
    for (const document of stuck) {
      // Acilista istek baglami yok; belge KENDI birimine sorulmali. Yoksa
      // birimi Pavo'ya bagli bir belge yanlis cihazda aranir.
      const receipt = await runWithOkcTarget(
        { tenantId: document.tenantId, outletId: document.outletId, deviceId: document.deviceId ?? '' },
        () => this.tryRecover(document),
      );
      if (receipt) {
        recovered += 1;
        this.logger.log(`Askida kalan belge kurtarildi: ${document.clientRef}`);
      } else {
        await this.prisma.fiscalDocument.update({
          where: { id: document.id },
          data: { state: 'FAILED', error: 'Kurtarma sonucu: belge cihazda bulunamadi' },
        });
      }
    }
    return { checked: stuck.length, recovered };
  }
}
