import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Isletme ayarlari (kafe adi, KDV oranlari, mudurun finans gorme izni,
 * kritik stok uyarisi, fis dipnotu ...).
 *
 * Her istekte veritabanina gitmemek icin bellekte tutulur; degisiklik
 * yapildiginda onbellek tazelenir.
 */
export interface AppSettings {
  businessName: string;
  /** Fis altina basilacak notlar */
  receiptFooter: string[];
  /** Mudur kar/zarar ve maas bilgisini gorebilsin mi */
  managerCanSeeFinance: boolean;
  /** Personel iskonto yapabilsin mi (varsayilan hayir) */
  staffCanDiscount: boolean;
  /** Adisyona uygulanabilecek en yuksek iskonto yuzdesi */
  maxDiscountPercent: number;
  /** Recetesi olan urun satilinca mutfak stogu otomatik dussun mu */
  autoDeductRecipes: boolean;
  /** Gun sonu kasa farkinda uyari esigi (kurus) */
  cashDifferenceWarning: number;
  /**
   * Yazarkasa cevrimdisiyken satisa izin verilsin mi.
   *
   * Acik: kafe calismaya devam eder, odeme "fissiz" olarak kaydedilir ve
   * yonetim panelinde bekleyen fis listesine duser.
   * Kapali: yazarkasa olmadan tahsilat yapilamaz.
   */
  allowOfflineSales: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  businessName: 'DENOOR',
  receiptFooter: ['Bizi tercih ettiginiz icin tesekkurler'],
  managerCanSeeFinance: false,
  staffCanDiscount: false,
  maxDiscountPercent: 50,
  autoDeductRecipes: false,
  cashDifferenceWarning: 5_000,
  allowOfflineSales: true,
};

@Injectable()
export class SettingsService {
  private readonly logger = new Logger(SettingsService.name);
  private cache: AppSettings | null = null;

  constructor(private readonly prisma: PrismaService) {}

  async get(): Promise<AppSettings> {
    if (this.cache) return this.cache;

    const rows = await this.prisma.setting.findMany();
    const stored = Object.fromEntries(rows.map((row) => [row.key, row.value]));
    this.cache = { ...DEFAULT_SETTINGS, ...(stored as Partial<AppSettings>) };
    return this.cache;
  }

  async update(patch: Partial<AppSettings>): Promise<AppSettings> {
    for (const [key, value] of Object.entries(patch)) {
      await this.prisma.setting.upsert({
        where: { key },
        create: { key, value: value as never },
        update: { value: value as never },
      });
    }
    this.cache = null;
    this.logger.log(`Ayarlar guncellendi: ${Object.keys(patch).join(', ')}`);
    return this.get();
  }

  /** Test ve seed sonrasi onbellegi bosaltmak icin */
  invalidate(): void {
    this.cache = null;
  }
}
