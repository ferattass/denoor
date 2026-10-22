import { Inject, Injectable } from '@nestjs/common';
import type { Env } from '../config/env';
import { ENV } from '../config/env.module';
import { PrismaService } from '../prisma/prisma.service';
import { requireTenantId } from '../prisma/tenant-context';
import type { ExportReport, ExportColumn } from './csv.util';
import type { DateRange } from './reports.service';
import { ReportsService } from './reports.service';
import { TablesReportService } from './tables.service';

/** Disa aktarilabilen rapor turleri — arayuzdeki secim listesiyle birebir */
export const EXPORT_TYPES = [
  'gunluk',
  'satislar',
  'urunler',
  'finans',
  'masalar',
  'personel',
  'stok',
  'fisler',
  'sayim',
] as const;

export type ExportType = (typeof EXPORT_TYPES)[number];

/** Bu turler REPORT_FINANCE ister (kar/zarar ve stok degeri); geri kalani REPORT_DAILY yeter */
export const EXPORT_FINANCE_TYPES: ReadonlySet<ExportType> = new Set(['finans', 'stok', 'sayim']);

const ODEME_ADI: Record<string, string> = {
  CASH: 'Nakit',
  CARD: 'Kredi karti',
  MEAL_CARD: 'Yemek karti',
  TRANSFER: 'Havale',
  TREAT: 'Ikram',
  ACCOUNT: 'Cari (veresiye)',
};

interface GunlukSatirRaw {
  day: Date;
  cafeRevenue: bigint;
  cafeOrders: bigint;
  storeRevenue: bigint;
  storeOrders: bigint;
  expenses: bigint;
}

interface UrunSatirRaw {
  name: string;
  quantity: number;
  revenue: bigint;
}

/**
 * Rapor disa aktarma — mevcut rapor servislerinin (ReportsService,
 * TablesReportService) uzerine ince bir katman.
 *
 * Amac tek: ekranda gorunen rakami, muhasebeciye e-postayla/USB ile
 * gonderilebilecek bir Excel/CSV dosyasina ve yazdirilabilir bir on izlemeye
 * cevirmek. Hesaplama mantigi burada TEKRARLANMAZ — ciro, kar, masa/personel
 * rakamlari hep ReportsService/TablesReportService'ten gelir; boylece panel
 * ekrani ile disa aktarilan dosya farkli rakam soylemez.
 */
@Injectable()
export class ExportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reports: ReportsService,
    private readonly tables: TablesReportService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  private get timezone(): string {
    return this.env.TZ;
  }

  async build(type: ExportType, range: DateRange, outletId?: string): Promise<ExportReport> {
    switch (type) {
      case 'gunluk':
        return this.gunlukRaporu(range, outletId);
      case 'satislar':
        return this.satislarRaporu(range, outletId);
      case 'urunler':
        return this.urunlerRaporu(range, outletId);
      case 'finans':
        return this.finansRaporu(range);
      case 'masalar':
        return this.masalarRaporu(range, outletId);
      case 'personel':
        return this.personelRaporu(range, outletId);
      case 'stok':
        return this.stokRaporu(outletId);
      case 'fisler':
        return this.fislerRaporu(range);
      case 'sayim':
        return this.sayimListesi(outletId);
    }
  }

  /** Gun gun ciro/gider/kar — muhasebecinin ay sonunda istedigi ilk tablo */
  private async gunlukRaporu(range: DateRange, outletId?: string): Promise<ExportReport> {
    const tenantId = requireTenantId();
    const tz = this.timezone;
    const rows = await this.prisma.$queryRaw<GunlukSatirRaw[]>`
      WITH days AS (
        SELECT generate_series(${range.from}::date, ${range.to}::date, '1 day')::date AS day
      )
      SELECT
        days.day,
        COALESCE((SELECT SUM(o.total) FROM "Order" o
                  WHERE o."tenantId" = ${tenantId} AND o.status = 'PAID'
                    AND (o."closedAt" AT TIME ZONE 'UTC' AT TIME ZONE ${tz})::date = days.day
                    AND (${outletId ?? null}::text IS NULL OR o."outletId" = ${outletId ?? null})), 0) AS "cafeRevenue",
        COALESCE((SELECT COUNT(*) FROM "Order" o
                  WHERE o."tenantId" = ${tenantId} AND o.status = 'PAID'
                    AND (o."closedAt" AT TIME ZONE 'UTC' AT TIME ZONE ${tz})::date = days.day
                    AND (${outletId ?? null}::text IS NULL OR o."outletId" = ${outletId ?? null})), 0) AS "cafeOrders",
        COALESCE((SELECT SUM(s.total) FROM "StoreSale" s
                  WHERE s."tenantId" = ${tenantId} AND s.status = 'PAID'
                    AND (s."closedAt" AT TIME ZONE 'UTC' AT TIME ZONE ${tz})::date = days.day
                    AND (${outletId ?? null}::text IS NULL OR s."outletId" = ${outletId ?? null})), 0) AS "storeRevenue",
        COALESCE((SELECT COUNT(*) FROM "StoreSale" s
                  WHERE s."tenantId" = ${tenantId} AND s.status = 'PAID'
                    AND (s."closedAt" AT TIME ZONE 'UTC' AT TIME ZONE ${tz})::date = days.day
                    AND (${outletId ?? null}::text IS NULL OR s."outletId" = ${outletId ?? null})), 0) AS "storeOrders",
        COALESCE((SELECT SUM(e.amount) FROM "Expense" e
                  WHERE e."tenantId" = ${tenantId}
                    AND (e."paidAt" AT TIME ZONE 'UTC' AT TIME ZONE ${tz})::date = days.day
                    AND (${outletId ?? null}::text IS NULL OR e."outletId" = ${outletId ?? null})), 0) AS expenses
      FROM days
      ORDER BY days.day`;

    const columns: ExportColumn[] = [
      { key: 'date', label: 'Tarih', type: 'date' },
      { key: 'cafeRevenue', label: 'Kafe Cirosu', type: 'money' },
      { key: 'storeRevenue', label: 'Magaza Cirosu', type: 'money' },
      { key: 'totalRevenue', label: 'Toplam Ciro', type: 'money' },
      { key: 'orders', label: 'Adisyon/Satis Sayisi', type: 'number' },
      { key: 'expenses', label: 'Gider', type: 'money' },
      { key: 'profit', label: 'Kar', type: 'money' },
    ];

    const gunler = rows.map((row) => {
      const cafeRevenue = Number(row.cafeRevenue);
      const storeRevenue = Number(row.storeRevenue);
      const expenses = Number(row.expenses);
      const totalRevenue = cafeRevenue + storeRevenue;
      return {
        date: row.day,
        cafeRevenue,
        storeRevenue,
        totalRevenue,
        orders: Number(row.cafeOrders) + Number(row.storeOrders),
        expenses,
        profit: totalRevenue - expenses,
      };
    });

    const toplam = gunler.reduce(
      (acc, row) => ({
        cafeRevenue: acc.cafeRevenue + row.cafeRevenue,
        storeRevenue: acc.storeRevenue + row.storeRevenue,
        totalRevenue: acc.totalRevenue + row.totalRevenue,
        orders: acc.orders + row.orders,
        expenses: acc.expenses + row.expenses,
        profit: acc.profit + row.profit,
      }),
      { cafeRevenue: 0, storeRevenue: 0, totalRevenue: 0, orders: 0, expenses: 0, profit: 0 },
    );

    return {
      title: 'Gunluk Ozet',
      sections: [{ columns, rows: [...gunler, { date: 'TOPLAM', ...toplam }] }],
    };
  }

  /** Kapanmis adisyon ve magaza satislarinin dokumu — kafe ve magaza birlikte */
  private async satislarRaporu(range: DateRange, outletId?: string): Promise<ExportReport> {
    const [orders, storeSales] = await Promise.all([
      this.prisma.order.findMany({
        where: {
          status: 'PAID',
          closedAt: { gte: range.from, lte: range.to },
          ...(outletId ? { outletId } : {}),
        },
        orderBy: { closedAt: 'asc' },
        select: {
          code: true,
          closedAt: true,
          guestCount: true,
          subtotal: true,
          lineDiscountTotal: true,
          orderDiscountTotal: true,
          treatTotal: true,
          vatTotal: true,
          total: true,
          table: { select: { name: true } },
          openedBy: { select: { name: true } },
          closedBy: { select: { name: true } },
          payments: { select: { method: true } },
          _count: { select: { lines: true } },
        },
      }),
      this.prisma.storeSale.findMany({
        where: {
          status: 'PAID',
          closedAt: { gte: range.from, lte: range.to },
          ...(outletId ? { outletId } : {}),
        },
        orderBy: { closedAt: 'asc' },
        select: {
          code: true,
          closedAt: true,
          subtotal: true,
          lineDiscountTotal: true,
          orderDiscountTotal: true,
          vatTotal: true,
          total: true,
          createdBy: { select: { name: true } },
          payments: { select: { method: true } },
          _count: { select: { lines: true } },
        },
      }),
    ]);

    const odemeMetni = (payments: Array<{ method: string }>): string =>
      [...new Set(payments.map((payment) => ODEME_ADI[payment.method] ?? payment.method))].join(' + ') || '-';

    const kafeSatirlari = orders.map((order) => ({
      tarih: order.closedAt as Date,
      kanal: 'Kafe',
      belgeNo: order.code,
      masa: order.table?.name ?? '-',
      misafir: order.guestCount,
      kalem: order._count.lines,
      araToplam: order.subtotal,
      iskonto: order.lineDiscountTotal + order.orderDiscountTotal,
      ikram: order.treatTotal,
      kdv: order.vatTotal,
      toplam: order.total,
      odeme: odemeMetni(order.payments),
      acan: order.openedBy.name,
      kapatan: order.closedBy?.name ?? '-',
    }));

    const magazaSatirlari = storeSales.map((sale) => ({
      tarih: sale.closedAt as Date,
      kanal: 'Magaza',
      belgeNo: sale.code,
      masa: '-',
      misafir: 0,
      kalem: sale._count.lines,
      araToplam: sale.subtotal,
      iskonto: sale.lineDiscountTotal + sale.orderDiscountTotal,
      ikram: 0,
      kdv: sale.vatTotal,
      toplam: sale.total,
      odeme: odemeMetni(sale.payments),
      acan: sale.createdBy.name,
      kapatan: sale.createdBy.name,
    }));

    const satirlar = [...kafeSatirlari, ...magazaSatirlari].sort(
      (a, b) => a.tarih.getTime() - b.tarih.getTime(),
    );

    const columns: ExportColumn[] = [
      { key: 'tarih', label: 'Tarih Saat', type: 'datetime' },
      { key: 'kanal', label: 'Kanal', type: 'text' },
      { key: 'belgeNo', label: 'Belge No', type: 'text' },
      { key: 'masa', label: 'Masa', type: 'text' },
      { key: 'misafir', label: 'Misafir', type: 'number' },
      { key: 'kalem', label: 'Kalem', type: 'number' },
      { key: 'araToplam', label: 'Ara Toplam', type: 'money' },
      { key: 'iskonto', label: 'Iskonto', type: 'money' },
      { key: 'ikram', label: 'Ikram', type: 'money' },
      { key: 'kdv', label: 'KDV', type: 'money' },
      { key: 'toplam', label: 'Toplam', type: 'money' },
      { key: 'odeme', label: 'Odeme', type: 'text' },
      { key: 'acan', label: 'Acan', type: 'text' },
      { key: 'kapatan', label: 'Kapatan', type: 'text' },
    ];

    const toplam = satirlar.reduce(
      (acc, row) => ({
        araToplam: acc.araToplam + row.araToplam,
        iskonto: acc.iskonto + row.iskonto,
        ikram: acc.ikram + row.ikram,
        kdv: acc.kdv + row.kdv,
        toplam: acc.toplam + row.toplam,
      }),
      { araToplam: 0, iskonto: 0, ikram: 0, kdv: 0, toplam: 0 },
    );

    return {
      title: 'Satis Listesi',
      sections: [{ columns, rows: [...satirlar, { tarih: 'TOPLAM', kanal: '', belgeNo: '', masa: '', misafir: '', kalem: '', ...toplam, odeme: '', acan: '', kapatan: '' }] }],
    };
  }

  /** Urun bazli satis dokumu — kafe menusu + magaza urunleri birlikte */
  private async urunlerRaporu(range: DateRange, outletId?: string): Promise<ExportReport> {
    const tenantId = requireTenantId();

    const [kafeUrunleri, magazaUrunleri] = await Promise.all([
      this.prisma.$queryRaw<UrunSatirRaw[]>`
        SELECT l.name,
               SUM(l.quantity)::float AS quantity,
               SUM(l.gross) AS revenue
        FROM "OrderLine" l
        JOIN "Order" o ON o.id = l."orderId"
        WHERE o."tenantId" = ${tenantId}
          AND (${outletId ?? null}::text IS NULL OR o."outletId" = ${outletId ?? null})
          AND o.status = 'PAID'
          AND o."closedAt" BETWEEN ${range.from} AND ${range.to}
          AND l."isVoid" = false
        GROUP BY l.name
        ORDER BY revenue DESC`,
      this.prisma.$queryRaw<UrunSatirRaw[]>`
        SELECT l.name,
               SUM(l.quantity)::float AS quantity,
               SUM(l.gross) AS revenue
        FROM "StoreSaleLine" l
        JOIN "StoreSale" s ON s.id = l."saleId"
        WHERE s."tenantId" = ${tenantId}
          AND (${outletId ?? null}::text IS NULL OR s."outletId" = ${outletId ?? null})
          AND s.status = 'PAID'
          AND s."closedAt" BETWEEN ${range.from} AND ${range.to}
        GROUP BY l.name
        ORDER BY revenue DESC`,
    ]);

    const satir = (kanal: string) => (row: UrunSatirRaw) => {
      const adet = Number(row.quantity);
      const ciro = Number(row.revenue);
      return {
        kanal,
        urun: row.name,
        adet,
        ciro,
        ortalamaFiyat: adet > 0 ? Math.round(ciro / adet) : 0,
      };
    };

    const satirlar = [...kafeUrunleri.map(satir('Kafe')), ...magazaUrunleri.map(satir('Magaza'))].sort(
      (a, b) => b.ciro - a.ciro,
    );

    const columns: ExportColumn[] = [
      { key: 'kanal', label: 'Kanal', type: 'text' },
      { key: 'urun', label: 'Urun', type: 'text' },
      { key: 'adet', label: 'Adet', type: 'number', decimals: 2 },
      { key: 'ciro', label: 'Ciro', type: 'money' },
      { key: 'ortalamaFiyat', label: 'Ortalama Fiyat', type: 'money' },
    ];

    const toplamAdet = satirlar.reduce((sum, row) => sum + row.adet, 0);
    const toplamCiro = satirlar.reduce((sum, row) => sum + row.ciro, 0);

    return {
      title: 'Urun Satis Dokumu',
      sections: [
        {
          columns,
          rows: [
            ...satirlar,
            {
              kanal: '',
              urun: 'TOPLAM',
              adet: toplamAdet,
              ciro: toplamCiro,
              ortalamaFiyat: toplamAdet > 0 ? Math.round(toplamCiro / toplamAdet) : 0,
            },
          ],
        },
      ],
    };
  }

  /** Kar/zarar — ReportsService.finance() rakamlarinin tablo hali */
  private async finansRaporu(range: DateRange): Promise<ExportReport> {
    const finans = await this.reports.finance(range);

    const ciroColumns: ExportColumn[] = [
      { key: 'alan', label: 'Alan', type: 'text' },
      { key: 'tutar', label: 'Tutar', type: 'money' },
    ];

    return {
      title: 'Kar / Zarar',
      sections: [
        {
          heading: 'Ciro',
          columns: ciroColumns,
          rows: [
            { alan: 'Kafe', tutar: finans.revenue.cafe },
            { alan: 'Magaza', tutar: finans.revenue.store },
            { alan: 'Toplam', tutar: finans.revenue.total },
            { alan: 'Matrah (KDV haric)', tutar: finans.revenue.net },
            { alan: 'KDV', tutar: finans.revenue.vat },
          ],
        },
        {
          heading: 'Giderler',
          columns: [
            { key: 'kategori', label: 'Kategori', type: 'text' },
            { key: 'tutar', label: 'Tutar', type: 'money' },
          ],
          rows: [
            ...finans.expenses.byCategory.map((row) => ({ kategori: row.category, tutar: row.amount })),
            { kategori: 'TOPLAM', tutar: finans.expenses.total },
          ],
        },
        {
          heading: 'Ozet',
          columns: ciroColumns,
          rows: [
            { alan: 'Toplam Ciro', tutar: finans.revenue.total },
            { alan: 'Toplam Gider', tutar: finans.expenses.total },
            { alan: 'Malzeme Maliyeti', tutar: finans.materialCost },
            { alan: 'Kar', tutar: finans.profit },
          ],
        },
      ],
    };
  }

  /** Masa bazli kullanim — TablesReportService.tables() */
  private async masalarRaporu(range: DateRange, outletId?: string): Promise<ExportReport> {
    const satirlar = await this.tables.tables(range.from, range.to, outletId);

    const columns: ExportColumn[] = [
      { key: 'tableName', label: 'Masa', type: 'text' },
      { key: 'areaName', label: 'Alan', type: 'text' },
      { key: 'visits', label: 'Ziyaret', type: 'number' },
      { key: 'revenue', label: 'Ciro', type: 'money' },
      { key: 'avgTicket', label: 'Ortalama Hesap', type: 'money' },
      { key: 'avgMinutes', label: 'Ortalama Sure (dk)', type: 'number' },
      { key: 'maxMinutes', label: 'En Uzun Sure (dk)', type: 'number' },
      { key: 'guests', label: 'Misafir', type: 'number' },
      { key: 'perGuest', label: 'Kisi Basi', type: 'money' },
      { key: 'revenuePerHour', label: 'Saatlik Ciro', type: 'money' },
    ];

    const toplamCiro = satirlar.reduce((sum, row) => sum + row.revenue, 0);
    const toplamZiyaret = satirlar.reduce((sum, row) => sum + row.visits, 0);

    return {
      title: 'Masa Raporu',
      sections: [
        {
          columns,
          rows: [
            // TableRow'un index imzasi yok; Record<string, ExportCellValue>
            // bekleyen satirlara donusturmek icin her alan tek tek kopyalanir.
            ...satirlar.map((row) => ({
              tableName: row.tableName,
              areaName: row.areaName,
              visits: row.visits,
              revenue: row.revenue,
              avgTicket: row.avgTicket,
              avgMinutes: row.avgMinutes,
              maxMinutes: row.maxMinutes,
              guests: row.guests,
              perGuest: row.perGuest,
              revenuePerHour: row.revenuePerHour,
            })),
            {
              tableName: 'TOPLAM',
              areaName: '',
              visits: toplamZiyaret,
              revenue: toplamCiro,
              avgTicket: toplamZiyaret > 0 ? Math.round(toplamCiro / toplamZiyaret) : 0,
              avgMinutes: '',
              maxMinutes: '',
              guests: satirlar.reduce((sum, row) => sum + row.guests, 0),
              perGuest: '',
              revenuePerHour: '',
            },
          ],
        },
      ],
    };
  }

  /** Personel performansi — TablesReportService.staff() */
  private async personelRaporu(range: DateRange, outletId?: string): Promise<ExportReport> {
    const satirlar = await this.tables.staff(range.from, range.to, outletId);

    const columns: ExportColumn[] = [
      { key: 'userName', label: 'Personel', type: 'text' },
      { key: 'orders', label: 'Adisyon', type: 'number' },
      { key: 'revenue', label: 'Ciro', type: 'money' },
      { key: 'avgTicket', label: 'Ortalama Hesap', type: 'money' },
      { key: 'discounts', label: 'Iskonto', type: 'money' },
      { key: 'treats', label: 'Ikram', type: 'money' },
      { key: 'voidedLines', label: 'Iptal Satir', type: 'number' },
      { key: 'avgMinutes', label: 'Ortalama Sure (dk)', type: 'number' },
      { key: 'givenAwayPercent', label: 'Iskonto+Ikram (%)', type: 'number' },
    ];

    const toplamCiro = satirlar.reduce((sum, row) => sum + row.revenue, 0);
    const toplamAdisyon = satirlar.reduce((sum, row) => sum + row.orders, 0);

    return {
      title: 'Personel Performansi',
      sections: [
        {
          columns,
          rows: [
            ...satirlar.map((row) => ({
              userName: row.userName,
              orders: row.orders,
              revenue: row.revenue,
              avgTicket: row.avgTicket,
              discounts: row.discounts,
              treats: row.treats,
              voidedLines: row.voidedLines,
              avgMinutes: row.avgMinutes,
              givenAwayPercent: row.givenAwayPercent,
            })),
            {
              userName: 'TOPLAM',
              orders: toplamAdisyon,
              revenue: toplamCiro,
              avgTicket: toplamAdisyon > 0 ? Math.round(toplamCiro / toplamAdisyon) : 0,
              discounts: satirlar.reduce((sum, row) => sum + row.discounts, 0),
              treats: satirlar.reduce((sum, row) => sum + row.treats, 0),
              voidedLines: satirlar.reduce((sum, row) => sum + row.voidedLines, 0),
              avgMinutes: '',
              givenAwayPercent: '',
            },
          ],
        },
      ],
    };
  }

  /** Stok degeri + kritik seviyedeki malzeme/urun listesi */
  private async stokRaporu(outletId?: string): Promise<ExportReport> {
    const [deger, mutfakKritik, magazaKritik] = await Promise.all([
      this.reports.stockValue(outletId),
      this.prisma.ingredientStock.findMany({
        where: {
          ...(outletId ? { outletId } : {}),
          ingredient: { active: true },
          currentQty: { lte: this.prisma.ingredientStock.fields.criticalQty },
        },
        include: { ingredient: true, outlet: { select: { name: true } } },
        orderBy: { currentQty: 'asc' },
      }),
      this.prisma.variantStock.findMany({
        where: {
          ...(outletId ? { outletId } : {}),
          variant: { active: true },
          stock: { lte: this.prisma.variantStock.fields.criticalStock },
        },
        include: {
          variant: { include: { product: { select: { name: true } } } },
          outlet: { select: { name: true } },
        },
        orderBy: { stock: 'asc' },
      }),
    ]);

    return {
      title: 'Stok Raporu',
      sections: [
        {
          heading: 'Stok Degeri',
          columns: [
            { key: 'alan', label: 'Alan', type: 'text' },
            { key: 'tutar', label: 'Tutar', type: 'money' },
          ],
          rows: [
            { alan: 'Mutfak', tutar: deger.kitchenValue },
            { alan: 'Magaza', tutar: deger.storeValue },
            { alan: 'Toplam', tutar: deger.total },
          ],
        },
        {
          heading: 'Kritik Stok — Mutfak',
          columns: [
            { key: 'birim', label: 'Birim', type: 'text' },
            { key: 'malzeme', label: 'Malzeme', type: 'text' },
            { key: 'olcu', label: 'Olcu Birimi', type: 'text' },
            { key: 'mevcut', label: 'Mevcut', type: 'number', decimals: 3 },
            { key: 'kritik', label: 'Kritik Seviye', type: 'number', decimals: 3 },
            { key: 'birimMaliyet', label: 'Birim Maliyet', type: 'money' },
            { key: 'toplamDeger', label: 'Toplam Deger', type: 'money' },
          ],
          rows: mutfakKritik.map((row) => {
            const mevcut = row.currentQty.toNumber();
            const unitCost = row.ingredient.unitCost;
            return {
              birim: row.outlet.name,
              malzeme: row.ingredient.name,
              olcu: row.ingredient.unit,
              mevcut,
              kritik: row.criticalQty.toNumber(),
              birimMaliyet: unitCost,
              toplamDeger: Math.round(mevcut * unitCost),
            };
          }),
        },
        {
          heading: 'Kritik Stok — Magaza',
          columns: [
            { key: 'birim', label: 'Birim', type: 'text' },
            { key: 'urun', label: 'Urun', type: 'text' },
            { key: 'mevcut', label: 'Mevcut Adet', type: 'number' },
            { key: 'kritik', label: 'Kritik Adet', type: 'number' },
          ],
          rows: magazaKritik.map((row) => ({
            birim: row.outlet.name,
            urun: `${row.variant.product.name} ${row.variant.size}/${row.variant.color}`.trim(),
            mevcut: row.stock,
            kritik: row.criticalStock,
          })),
        },
      ],
    };
  }

  /**
   * Sayim listesi — aktif BUTUN magaza varyantlari ve mutfak malzemeleri,
   * birim birim, sistemdeki adetle. "Sayilan" sutunu bos birakilir; sayim
   * ekibi doldurur, fark Excel'de hesaplanir. Stok kaydi hic acilmamis
   * varyant da (adet 0) listede yer alir — sayimda rafta cikabilir.
   */
  private async sayimListesi(outletId?: string): Promise<ExportReport> {
    const [outlets, variants, ingredients] = await Promise.all([
      this.prisma.outlet.findMany({
        where: { active: true, ...(outletId ? { id: outletId } : {}) },
        select: { id: true, name: true, kind: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.storeVariant.findMany({
        where: { active: true, product: { active: true } },
        include: {
          product: { select: { name: true, brand: true, price: true, category: { select: { name: true } } } },
          stocks: { select: { outletId: true, stock: true } },
        },
      }),
      this.prisma.ingredient.findMany({
        where: { active: true },
        include: { stocks: { select: { outletId: true, currentQty: true } } },
        orderBy: { name: 'asc' },
      }),
    ]);

    const collator = new Intl.Collator('tr', { numeric: true });
    variants.sort(
      (a, b) =>
        collator.compare(a.product.category?.name ?? '', b.product.category?.name ?? '') ||
        collator.compare(a.product.name, b.product.name) ||
        collator.compare(a.color, b.color) ||
        collator.compare(a.size, b.size),
    );

    const magazalar = outlets.filter((outlet) => outlet.kind === 'STORE');
    const mutfaklar = outlets.filter((outlet) => outlet.kind === 'CAFE');

    const magazaSatirlari = magazalar.flatMap((outlet) =>
      variants.map((variant) => ({
        birim: outlet.name,
        kategori: variant.product.category?.name ?? '',
        urun: variant.product.name,
        marka: variant.product.brand ?? '',
        beden: variant.size,
        renk: variant.color,
        barkod: variant.barcode,
        stokKodu: variant.sku ?? '',
        alis: variant.cost,
        satis: variant.price ?? variant.product.price,
        sistem: variant.stocks.find((stock) => stock.outletId === outlet.id)?.stock ?? 0,
        sayilan: '',
        fark: '',
      })),
    );

    const mutfakSatirlari = mutfaklar.flatMap((outlet) =>
      ingredients.map((ingredient) => ({
        birim: outlet.name,
        malzeme: ingredient.name,
        olcu: ingredient.unit,
        birimMaliyet: ingredient.unitCost,
        sistem: ingredient.stocks.find((stock) => stock.outletId === outlet.id)?.currentQty.toNumber() ?? 0,
        sayilan: '',
        fark: '',
      })),
    );

    const sections: ExportReport['sections'] = [];
    if (magazalar.length > 0) {
      sections.push({
        heading: 'Magaza Urunleri',
        columns: [
          { key: 'birim', label: 'Birim', type: 'text' },
          { key: 'kategori', label: 'Kategori', type: 'text' },
          { key: 'urun', label: 'Urun', type: 'text' },
          { key: 'marka', label: 'Marka', type: 'text' },
          { key: 'beden', label: 'Beden', type: 'text' },
          { key: 'renk', label: 'Renk', type: 'text' },
          { key: 'barkod', label: 'Barkod', type: 'code' },
          { key: 'stokKodu', label: 'Stok Kodu', type: 'code' },
          { key: 'alis', label: 'Alis Fiyati', type: 'money' },
          { key: 'satis', label: 'Satis Fiyati', type: 'money' },
          { key: 'sistem', label: 'Sistem Stogu', type: 'number' },
          { key: 'sayilan', label: 'Sayilan', type: 'text' },
          { key: 'fark', label: 'Fark', type: 'text' },
        ],
        rows: magazaSatirlari,
      });
    }
    if (mutfaklar.length > 0 && ingredients.length > 0) {
      sections.push({
        heading: 'Mutfak Malzemeleri',
        columns: [
          { key: 'birim', label: 'Birim', type: 'text' },
          { key: 'malzeme', label: 'Malzeme', type: 'text' },
          { key: 'olcu', label: 'Olcu Birimi', type: 'text' },
          { key: 'birimMaliyet', label: 'Birim Maliyet', type: 'money' },
          { key: 'sistem', label: 'Sistem Miktari', type: 'number', decimals: 3 },
          { key: 'sayilan', label: 'Sayilan', type: 'text' },
          { key: 'fark', label: 'Fark', type: 'text' },
        ],
        rows: mutfakSatirlari,
      });
    }

    return { title: 'Sayim Listesi', sections };
  }

  /** Yazarkasa gecmisi — ReportsService.fiscalDocuments() */
  private async fislerRaporu(range: DateRange): Promise<ExportReport> {
    const belgeler = await this.reports.fiscalDocuments(range);

    const columns: ExportColumn[] = [
      { key: 'tarih', label: 'Tarih Saat', type: 'datetime' },
      { key: 'tur', label: 'Tur', type: 'text' },
      { key: 'belgeNo', label: 'Fis No', type: 'text' },
      { key: 'zNo', label: 'Z No', type: 'number' },
      { key: 'kaynak', label: 'Adisyon/Satis', type: 'text' },
      { key: 'durum', label: 'Durum', type: 'text' },
      { key: 'odeme', label: 'Odeme', type: 'text' },
      { key: 'tutar', label: 'Tutar', type: 'money' },
      { key: 'cihaz', label: 'Cihaz Seri No', type: 'text' },
      { key: 'olusturan', label: 'Olusturan', type: 'text' },
      { key: 'hata', label: 'Hata', type: 'text' },
    ];

    const toplamTutar = belgeler.reduce((sum, row) => sum + row.total, 0);

    return {
      title: 'Mali Belgeler',
      sections: [
        {
          columns,
          rows: [
            ...belgeler.map((row) => ({
              tarih: row.createdAt as Date,
              tur: row.type === 'REFUND' ? 'Iade' : 'Satis',
              belgeNo: row.receiptNo ?? '-',
              zNo: row.zNo ?? '',
              kaynak: row.order?.code ?? row.storeSale?.code ?? '-',
              durum: row.state,
              // Iade belgesinde para refunds ile geri verilir
              odeme:
                [
                  ...new Set(
                    (row.payments.length > 0 ? row.payments : row.refunds).map(
                      (part) => ODEME_ADI[part.method] ?? part.method,
                    ),
                  ),
                ].join(' + ') || '-',
              tutar: row.total,
              cihaz: row.deviceSerial ?? '-',
              olusturan: row.createdBy.name,
              hata: row.error ?? '',
            })),
            {
              tarih: 'TOPLAM',
              tur: '',
              belgeNo: '',
              zNo: '',
              kaynak: '',
              durum: '',
              odeme: '',
              tutar: toplamTutar,
              cihaz: '',
              olusturan: '',
              hata: '',
            },
          ],
        },
      ],
    };
  }
}
