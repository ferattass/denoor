import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { currentTenantId, requireTenantId } from '../prisma/tenant-context';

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
  /** Personel iskonto yapabilsin mi (varsayilan hayir) */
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
  maxDiscountPercent: 50,
  autoDeductRecipes: false,
  cashDifferenceWarning: 5_000,
  allowOfflineSales: true,
};

@Injectable()
export class SettingsService {
  private readonly logger = new Logger(SettingsService.name);
  /**
   * Onbellek KAFE BASINA tutulur.
   *
   * Tek bir nesnede tutulsaydi sunucudaki ilk kafenin ayarlari (KDV orani,
   * iskonto tavani, mudurun finans izni) butun kafelere sizardi.
   */
  private readonly cache = new Map<string, AppSettings>();

  constructor(private readonly prisma: PrismaService) {}

  async get(): Promise<AppSettings> {
    const tenantId = requireTenantId();
    const cached = this.cache.get(tenantId);
    if (cached) return cached;

    const rows = await this.prisma.setting.findMany();
    const stored = Object.fromEntries(rows.map((row) => [row.key, row.value]));
    const settings: AppSettings = { ...DEFAULT_SETTINGS, ...(stored as Partial<AppSettings>) };
    this.cache.set(tenantId, settings);
    return settings;
  }

  async update(patch: Partial<AppSettings>): Promise<AppSettings> {
    const tenantId = requireTenantId();
    for (const [key, value] of Object.entries(patch)) {
      await this.prisma.setting.upsert({
        where: { tenantId_key: { tenantId, key } },
        create: { key, value: value as never },
        update: { value: value as never },
      });
    }
    this.cache.delete(tenantId);
    this.logger.log(`Ayarlar guncellendi (${tenantId}): ${Object.keys(patch).join(', ')}`);
    return this.get();
  }

  /** Test ve seed sonrasi onbellegi bosaltmak icin */
  invalidate(): void {
    const tenantId = currentTenantId();
    if (tenantId) this.cache.delete(tenantId);
    else this.cache.clear();
  }
}
