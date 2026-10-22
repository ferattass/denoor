import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuditService } from '../common/audit.service';
import type { AuthContext } from '../common/auth.decorators';
import { PrismaService } from '../prisma/prisma.service';
import { OutletsService } from '../outlets/outlets.service';
import { RealtimeService } from '../realtime/realtime.service';

type Tx = Prisma.TransactionClient;

/** Excel'den gelen tek satir — sutun adlari arayuzde eslestirilir */
export interface StoreImportRow {
  /** Stok Kodu — varyantin sku alanina yazilir */
  stockCode?: string | null;
  /** Stok Adi — urun adi */
  name: string;
  barcode?: string | null;
  /** KDV dahil satis fiyati (kurus) */
  price: number;
  vatRate?: number | null;
  /** Alis maliyeti (kurus) */
  cost?: number | null;
  quantity?: number | null;
  size?: string | null;
  color?: string | null;
  /** Ana Grup — kategori adi */
  category?: string | null;
}

export interface StoreImportResult {
  products: { created: number; updated: number };
  variants: { created: number; updated: number };
  categories: { created: number };
  stockSet: number;
  skipped: Array<{ row: number; reason: string }>;
}

export interface BarkodGuncelleSatiri {
  stockCode: string;
  barcode: string;
  /** Listedeki "Stok Adi" — stok kodunun gercekten ayni urunu gosterdigini dogrulamak icin */
  name?: string | null;
}

/** "AMORE TSHIRT 5-6 yaş" -> ["amore","tshirt","5-6","yaş"] */
function jetonlar(metin: string): string[] {
  return metin
    .toLocaleLowerCase('tr')
    .replace(/[–—]/g, '-')
    .split(/[\s/,()]+/)
    .filter(Boolean);
}

export interface BarkodGuncelleSonuc {
  guncellenecek: number;
  /** Barkodu zaten dosyadakiyle ayni olanlar */
  ayni: number;
  /** Stok kodu sistemde olmayan satirlar — urun acilmaz */
  bulunamayan: Array<{ row: number; stockCode: string }>;
  cakisan: Array<{ row: number; stockCode: string; barcode: string; reason: string }>;
  /** Hucreye birden fazla barkod yazilmis satirlar (ilki alindi) */
  cokluBarkod: number;
  uygulandi: boolean;
}

/** Beden/renk bos gelirse varyant yine de tekil olmali */
const VARSAYILAN_BEDEN = 'Standart';
const VARSAYILAN_RENK = '-';

/**
 * Magaza urunlerini Excel'den aktarir.
 *
 * Isletme urun listesini zaten Excel'de tutuyor: her satir bir BEDEN/RENK,
 * yani sistemdeki bir varyant. Ayni urun adi birden fazla satirda tekrar
 * eder. Bu yuzden aktarim satir satir degil, URUNE GORE GRUPLANARAK yapilir;
 * yoksa her satir icin ayni urun tekrar tekrar acilir.
 *
 * Aktarim TEKRAR EDILEBILIR: ayni dosya ikinci kez yuklenirse yeni urun
 * acilmaz, mevcutlar guncellenir. Sahada dosya duzeltilip tekrar yuklenmesi
 * en sik yapilan sey; her yuklemede stogun ikiye katlanmasi kabul edilemez.
 * Bu yuzden miktar EKLENMEZ, o adede AYARLANIR.
 */
@Injectable()
export class StoreImportService {
  private readonly logger = new Logger(StoreImportService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly outlets: OutletsService,
    private readonly realtime: RealtimeService,
    private readonly audit: AuditService,
  ) {}

  async importRows(
    auth: AuthContext,
    rows: StoreImportRow[],
    options: { outletId?: string } = {},
  ): Promise<StoreImportResult> {
    if (rows.length === 0) throw new BadRequestException('Aktarilacak satir yok');

    const outletId = options.outletId ?? auth.outletId;
    const sonuc: StoreImportResult = {
      products: { created: 0, updated: 0 },
      variants: { created: 0, updated: 0 },
      categories: { created: 0 },
      stockSet: 0,
      skipped: [],
    };

    // Barkod uretimi icin mevcut barkodlar bir kez okunur. Her satirda
    // veritabanina sormak binlerce satirda aktarimi dakikalara cikarir.
    const mevcutBarkodlar = new Set(
      (await this.prisma.storeVariant.findMany({ select: { barcode: true } })).map(
        (row) => row.barcode,
      ),
    );
    let barkodSayaci = mevcutBarkodlar.size + 1;

    const barkodUret = (): string => {
      for (let deneme = 0; deneme < 100_000; deneme += 1) {
        const govde = `869${String(1_000_000 + barkodSayaci).padStart(9, '0')}`.slice(0, 12);
        barkodSayaci += 1;
        const aday = govde + eanCheckDigit(govde);
        if (!mevcutBarkodlar.has(aday)) {
          mevcutBarkodlar.add(aday);
          return aday;
        }
      }
      throw new BadRequestException('Barkod uretilemedi');
    };

    // --- satirlari urune gore grupla
    const gruplar = new Map<
      string,
      { name: string; category: string | null; price: number; vatRate: number; rows: Array<{ row: StoreImportRow; index: number }> }
    >();

    rows.forEach((row, index) => {
      const name = (row.name ?? '').trim();
      if (!name) {
        sonuc.skipped.push({ row: index + 1, reason: 'Urun adi bos' });
        return;
      }
      if (!Number.isFinite(row.price) || row.price <= 0) {
        sonuc.skipped.push({ row: index + 1, reason: `${name}: fiyat gecersiz` });
        return;
      }

      const category = (row.category ?? '').trim() || null;
      const anahtar = `${name.toLocaleLowerCase('tr')}|${(category ?? '').toLocaleLowerCase('tr')}`;
      const grup = gruplar.get(anahtar);
      if (grup) {
        grup.rows.push({ row, index });
        return;
      }
      gruplar.set(anahtar, {
        name,
        category,
        price: Math.round(row.price),
        vatRate: Number.isFinite(row.vatRate) && row.vatRate ? Math.round(row.vatRate) : 10,
        rows: [{ row, index }],
      });
    });

    // --- kategoriler
    const kategoriIdleri = new Map<string, string>();
    for (const grup of gruplar.values()) {
      if (!grup.category || kategoriIdleri.has(grup.category)) continue;
      const mevcut = await this.prisma.category.findFirst({
        where: { name: grup.category, channel: 'STORE' },
      });
      if (mevcut) {
        kategoriIdleri.set(grup.category, mevcut.id);
        continue;
      }
      const yeni = await this.prisma.category.create({
        data: { name: grup.category, channel: 'STORE' },
      });
      kategoriIdleri.set(grup.category, yeni.id);
      sonuc.categories.created += 1;
    }

    // --- urunler ve varyantlar
    for (const grup of gruplar.values()) {
      const categoryId = grup.category ? (kategoriIdleri.get(grup.category) ?? null) : null;

      await this.prisma.$transaction(
        async (tx) => {
          const mevcutUrun = await tx.storeProduct.findFirst({ where: { name: grup.name } });
          const urun = mevcutUrun
            ? await tx.storeProduct.update({
                where: { id: mevcutUrun.id },
                data: { price: grup.price, vatRate: grup.vatRate, categoryId, active: true },
              })
            : await tx.storeProduct.create({
                data: { name: grup.name, price: grup.price, vatRate: grup.vatRate, categoryId },
              });
          if (mevcutUrun) sonuc.products.updated += 1;
          else sonuc.products.created += 1;

          for (const { row, index } of grup.rows) {
            const size = (row.size ?? '').trim() || VARSAYILAN_BEDEN;
            const color = (row.color ?? '').trim() || VARSAYILAN_RENK;
            const barkod = (row.barcode ?? '').trim();

            const mevcutVaryant = await tx.storeVariant.findFirst({
              where: { productId: urun.id, size, color },
            });

            // Barkod baska bir urunde kayitliysa satir atlanir; ayni barkodu
            // iki urune vermek kasada yanlis urun okutur.
            if (barkod) {
              const cakisma = await tx.storeVariant.findFirst({ where: { barcode: barkod } });
              if (cakisma && cakisma.id !== mevcutVaryant?.id) {
                sonuc.skipped.push({
                  row: index + 1,
                  reason: `${grup.name}: ${barkod} barkodu baska bir urunde kayitli`,
                });
                continue;
              }
            }

            const veri = {
              sku: (row.stockCode ?? '').trim() || null,
              cost: Number.isFinite(row.cost) && row.cost ? Math.round(row.cost) : null,
              // Ayni adli urunun farkli fiyatli bedeni (pantolonlu takim 3.450,
              // elbise 2.650) kendi fiyatini tasir; yoksa hepsi ilk satirin
              // fiyatindan satiliyordu.
              price: Math.round(row.price) !== grup.price ? Math.round(row.price) : null,
              active: true,
            };

            const varyant = mevcutVaryant
              ? await tx.storeVariant.update({
                  where: { id: mevcutVaryant.id },
                  data: { ...veri, ...(barkod ? { barcode: barkod } : {}) },
                })
              : await tx.storeVariant.create({
                  data: {
                    productId: urun.id,
                    size,
                    color,
                    barcode: barkod || barkodUret(),
                    ...veri,
                  },
                });
            if (mevcutVaryant) sonuc.variants.updated += 1;
            else sonuc.variants.created += 1;

            if (!mevcutVaryant) {
              await this.outlets.attachVariantToOutlets(varyant.id, 2, tx);
            }

            // Miktar verilmisse stok O ADEDE AYARLANIR (eklenmez). Fark bir
            // stok hareketi olarak yazilir; sayim izi bozulmasin.
            if (row.quantity !== null && row.quantity !== undefined && Number.isFinite(row.quantity)) {
              const hedef = Math.max(0, Math.round(row.quantity));
              await this.stogaAyarla(tx, auth, outletId, varyant.id, hedef, grup.name);
              sonuc.stockSet += 1;
            }
          }
        },
        { timeout: 120_000, maxWait: 15_000 },
      );
    }

    await this.audit.record(auth, {
      action: 'store.import',
      entity: 'StoreProduct',
      entityId: outletId,
      after: {
        satir: rows.length,
        urunAcilan: sonuc.products.created,
        urunGuncellenen: sonuc.products.updated,
        varyantAcilan: sonuc.variants.created,
        atlanan: sonuc.skipped.length,
      },
    });

    this.logger.log(
      `Excel aktarimi: ${rows.length} satir, ${sonuc.products.created} yeni urun, ` +
        `${sonuc.variants.created} yeni varyant, ${sonuc.skipped.length} atlanan`,
    );
    this.realtime.stockChanged({ reason: 'store-import', outletId });
    return sonuc;
  }

  /**
   * Yalnizca barkodlari gunceller — STOK KODU ile eslestirerek.
   *
   * Urunler sisteme barkodsuz bir listeden aktarildi ve sistem her birine
   * kendi barkodunu uretti; rafta ise eski stok programinin 8 haneli
   * etiketleri var (86900171). Isletmenin barkod listesinde urun adi beden ve
   * renkle birlesik yaziyor, ada gore eslestirmek yanlis urune barkod verir.
   * Stok kodu (P00030) iki listede de aynidir; eslestirme ONUNLA yapilir.
   *
   * Urun, fiyat ve stok DEGISMEZ; listede olup sistemde olmayan urun acilmaz.
   * `dry` ile once ne olacagi gosterilir, sonra uygulanir.
   */
  async barkodlariGuncelle(
    auth: AuthContext,
    rows: BarkodGuncelleSatiri[],
    options: { dry: boolean },
  ): Promise<BarkodGuncelleSonuc> {
    const varyantlar = await this.prisma.storeVariant.findMany({
      select: { id: true, sku: true, barcode: true, size: true, color: true, product: { select: { name: true } } },
    });
    const stokKoduIle = new Map<string, typeof varyantlar>();
    for (const varyant of varyantlar) {
      const kod = varyant.sku?.trim();
      if (!kod) continue;
      stokKoduIle.set(kod, [...(stokKoduIle.get(kod) ?? []), varyant]);
    }
    const barkodSahibi = new Map(varyantlar.map((varyant) => [varyant.barcode, varyant.id]));

    const sonuc: BarkodGuncelleSonuc = {
      guncellenecek: 0,
      ayni: 0,
      bulunamayan: [],
      cakisan: [],
      cokluBarkod: 0,
      uygulandi: false,
    };
    const yapilacak: Array<{ id: string; barcode: string }> = [];

    rows.forEach((row, index) => {
      const kod = row.stockCode.trim();
      // "86902281,86943260": ayni urune iki barkod yazilmis; ilki alinir.
      const barkodlar = row.barcode.split(/[,;\s]+/).map((parca) => parca.trim()).filter(Boolean);
      const barkod = barkodlar[0];
      if (!kod || !barkod) return;
      if (barkodlar.length > 1) sonuc.cokluBarkod += 1;

      const eslesen = stokKoduIle.get(kod) ?? [];
      if (eslesen.length === 0) {
        sonuc.bulunamayan.push({ row: index + 1, stockCode: kod });
        return;
      }
      if (eslesen.length > 1) {
        // Ayni barkod iki varyanta verilemez; hangisi oldugu bilinmiyor.
        sonuc.cakisan.push({ row: index + 1, stockCode: kod, barcode: barkod, reason: 'stok kodu birden fazla bedende' });
        return;
      }
      const varyant = eslesen[0]!;
      // Stok kodu kaymis bir listede kod BASKA urunu gosterir (sahada oldu:
      // P00260 sistemde "11-12 yas", listede "12M PINK DRESS"). Listedeki ad
      // urunun adini, bedenini ve rengini icermiyorsa barkod yazilmaz.
      if (row.name) {
        const listede = new Set(jetonlar(row.name));
        const beklenen = [
          ...jetonlar(varyant.product.name),
          ...(varyant.size.toLocaleLowerCase('tr') === 'standart' ? [] : jetonlar(varyant.size)),
          ...(varyant.color === '-' ? [] : jetonlar(varyant.color)),
        ].filter((jeton) => jeton !== 'yaş' && jeton !== 'yas');
        if (!beklenen.every((jeton) => listede.has(jeton))) {
          sonuc.cakisan.push({
            row: index + 1,
            stockCode: kod,
            barcode: barkod,
            reason: `stok kodu listede başka ürünü gösteriyor (${row.name})`,
          });
          return;
        }
      }
      if (varyant.barcode === barkod) {
        sonuc.ayni += 1;
        return;
      }
      const sahip = barkodSahibi.get(barkod);
      if (sahip && sahip !== varyant.id) {
        sonuc.cakisan.push({ row: index + 1, stockCode: kod, barcode: barkod, reason: 'barkod baska urunde kayitli' });
        return;
      }
      barkodSahibi.delete(varyant.barcode);
      barkodSahibi.set(barkod, varyant.id);
      varyant.barcode = barkod;
      yapilacak.push({ id: varyant.id, barcode: barkod });
    });

    sonuc.guncellenecek = yapilacak.length;
    if (options.dry || yapilacak.length === 0) return sonuc;

    await this.prisma.$transaction(
      async (tx) => {
        for (const is of yapilacak) {
          await tx.storeVariant.update({ where: { id: is.id }, data: { barcode: is.barcode } });
        }
      },
      { timeout: 120_000, maxWait: 15_000 },
    );
    sonuc.uygulandi = true;

    await this.audit.record(auth, {
      action: 'store.barcode-import',
      entity: 'StoreVariant',
      entityId: auth.outletId,
      after: {
        satir: rows.length,
        guncellenen: yapilacak.length,
        bulunamayan: sonuc.bulunamayan.length,
        cakisan: sonuc.cakisan.length,
      },
    });
    this.logger.log(
      `Barkod guncelleme: ${rows.length} satir, ${yapilacak.length} guncellendi, ` +
        `${sonuc.bulunamayan.length} bulunamadi, ${sonuc.cakisan.length} cakisti`,
    );
    this.realtime.stockChanged({ reason: 'store-barcode-import', outletId: auth.outletId });
    return sonuc;
  }

  private async stogaAyarla(
    tx: Tx,
    auth: AuthContext,
    outletId: string,
    variantId: string,
    hedef: number,
    urunAdi: string,
  ): Promise<void> {
    const stock = await this.outlets.variantStock(tx, outletId, variantId);
    if (stock.stock === hedef) return;

    await tx.variantStock.update({ where: { id: stock.id }, data: { stock: hedef } });
    await tx.storeStockMove.create({
      data: {
        outletId,
        variantId,
        type: 'COUNT_ADJUST',
        quantity: hedef - stock.stock,
        beforeQty: stock.stock,
        afterQty: hedef,
        note: `Excel aktarimi: ${urunAdi}`,
        createdById: auth.userId,
      },
    });
  }
}

/**
 * EAN-13 kontrol hanesi.
 * Soldan saga tek konumlar 1, cift konumlar 3 ile carpilir; toplamin 10'a
 * tamamlayani kontrol hanesidir.
 */
function eanCheckDigit(body: string): string {
  let sum = 0;
  for (let index = 0; index < body.length; index += 1) {
    const digit = Number(body[index]);
    sum += index % 2 === 0 ? digit : digit * 3;
  }
  return String((10 - (sum % 10)) % 10);
}
