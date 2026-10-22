import { Injectable } from '@nestjs/common';
import type { Kurus } from '@denoor/shared';
import { PrismaService } from '../prisma/prisma.service';
import { requireTenantId } from '../prisma/tenant-context';
import type { DateRange } from './date-range';
import { utcSinir } from './sql-time';

/**
 * Malzeme bazinda stok denetimi.
 *
 * Isletme sahibi kafeye gelmeden su soruyu cevaplamak icin bakar:
 * "ne aldik, ne kullandik, ne doktuk, sayimda ne eksik cikti?"
 *
 * Kritik ayrim — CONSUMPTION ile WASTE ayni sey degildir:
 *   CONSUMPTION  recete geregi kullanildi. Beklenen gider, satisin karsiligi var.
 *   WASTE        doküldü/bozuldu. Karsiligi YOK — dogrudan zarar.
 *   COUNT_ADJUST sayim farki. Eksi cikan kayiptir (calinma/kayit disi kullanim),
 *                arti cikan ise onceki bir kaydin hatali oldugunu gosterir.
 *
 * Bu ucu tek "stok azaldi" rakaminda toplamak, sahibin gormek istedigi seyi
 * tam olarak gizler: normal kullanim ile kayip birbirine karisir.
 */
export interface StockAuditRow {
  ingredientId: string;
  name: string;
  unit: string;
  /** Birim maliyet (kurus) */
  unitCost: Kurus;
  /** Mal kabul — donem icinde giren */
  purchased: number;
  /** Recete geregi kullanilan (beklenen gider) */
  consumed: number;
  /** Fire — dokulen/bozulan */
  wasted: number;
  /** Sayimda EKSIK cikan (kayip) */
  countShort: number;
  /** Sayimda FAZLA cikan (onceki kayit hatasi) */
  countOver: number;
  /** Su anki stok */
  currentQty: number;
  /** Kritik esik */
  criticalQty: number;
  /** Fire + sayim eksigi — karsiligi olmayan kayip (kurus) */
  lossValue: Kurus;
  /** Stok durumu: tukendi / kritik / normal */
  durum: 'TUKENDI' | 'KRITIK' | 'NORMAL';
}

export interface StockAuditReport {
  from: string;
  to: string;
  rows: StockAuditRow[];
  ozet: {
    /** Fire degeri (kurus) */
    wasteValue: Kurus;
    /** Sayim eksigi degeri (kurus) */
    shortValue: Kurus;
    /** Ikisinin toplami — donemin karsiliksiz kaybi */
    lossValue: Kurus;
    /** Mal kabul degeri (kurus) */
    purchaseValue: Kurus;
    tukenenSayisi: number;
    kritikSayisi: number;
  };
}

interface RawRow {
  ingredientId: string;
  name: string;
  unit: string;
  unitCost: number;
  purchased: string | null;
  consumed: string | null;
  wasted: string | null;
  countShort: string | null;
  countOver: string | null;
  currentQty: string | null;
  criticalQty: string | null;
}

const say = (value: string | null): number => (value === null ? 0 : Number(value));

@Injectable()
export class StockAuditService {
  constructor(private readonly prisma: PrismaService) {}

  async report(range: DateRange, outletId?: string): Promise<StockAuditReport> {
    const tenantId = requireTenantId();

    // Hareketler ve anlik stok TEK sorguda birlestirilir: malzeme basina ayri
    // sorgu atmak 100 malzemede 100 gidis-donus demekti.
    //
    // Miktarlar isaretli tutulur (azalis negatif), bu yuzden fire ve tuketim
    // ABS ile pozitife cevrilir; sayim farki ise isaretine gore eksik/fazla
    // olarak IKI AYRI sutuna ayrilir.
    const rows = await this.prisma.$queryRaw<RawRow[]>`
      SELECT
        i.id                                                       AS "ingredientId",
        i.name                                                     AS "name",
        i.unit::text                                               AS "unit",
        i."unitCost"                                               AS "unitCost",
        COALESCE(SUM(m.quantity)  FILTER (WHERE m.type = 'PURCHASE'), 0)                     AS "purchased",
        COALESCE(SUM(ABS(m.quantity)) FILTER (WHERE m.type = 'CONSUMPTION'), 0)              AS "consumed",
        COALESCE(SUM(ABS(m.quantity)) FILTER (WHERE m.type = 'WASTE'), 0)                    AS "wasted",
        COALESCE(SUM(ABS(m.quantity)) FILTER (WHERE m.type = 'COUNT_ADJUST' AND m.quantity < 0), 0) AS "countShort",
        COALESCE(SUM(m.quantity)      FILTER (WHERE m.type = 'COUNT_ADJUST' AND m.quantity > 0), 0) AS "countOver",
        COALESCE(MAX(s."currentQty"), 0)                           AS "currentQty",
        COALESCE(MAX(s."criticalQty"), 0)                          AS "criticalQty"
      FROM "Ingredient" i
      LEFT JOIN "StockMove" m
        ON m."ingredientId" = i.id
       AND m."tenantId" = ${tenantId}
       AND m."createdAt" >= ${utcSinir(range.from)}::timestamptz AT TIME ZONE 'UTC'
       AND m."createdAt" <  ${utcSinir(range.to)}::timestamptz AT TIME ZONE 'UTC'
       AND (${outletId ?? null}::text IS NULL OR m."outletId" = ${outletId ?? null})
      LEFT JOIN "IngredientStock" s
        ON s."ingredientId" = i.id
       AND s."tenantId" = ${tenantId}
       AND (${outletId ?? null}::text IS NULL OR s."outletId" = ${outletId ?? null})
      WHERE i."tenantId" = ${tenantId}
        AND i.active = true
      GROUP BY i.id, i.name, i.unit, i."unitCost"
      ORDER BY i.name`;

    const satirlar: StockAuditRow[] = rows.map((r) => {
      const wasted = say(r.wasted);
      const countShort = say(r.countShort);
      const currentQty = say(r.currentQty);
      const criticalQty = say(r.criticalQty);
      const unitCost = r.unitCost as Kurus;

      return {
        ingredientId: r.ingredientId,
        name: r.name,
        unit: r.unit,
        unitCost,
        purchased: say(r.purchased),
        consumed: say(r.consumed),
        wasted,
        countShort,
        countOver: say(r.countOver),
        currentQty,
        criticalQty,
        lossValue: Math.round((wasted + countShort) * unitCost) as Kurus,
        durum: stokDurumu(currentQty, criticalQty),
      };
    });

    return {
      from: range.from.toISOString(),
      to: range.to.toISOString(),
      // Hareketi olmayan ve stogu normal olan malzeme raporu doldurur;
      // sahibi "bir sey olmus" satirlari gormek ister.
      rows: satirlar.filter(
        (row) =>
          row.purchased > 0 ||
          row.consumed > 0 ||
          row.wasted > 0 ||
          row.countShort > 0 ||
          row.countOver > 0 ||
          row.durum !== 'NORMAL',
      ),
      ozet: {
        wasteValue: toplamDeger(satirlar, (r) => r.wasted * r.unitCost),
        shortValue: toplamDeger(satirlar, (r) => r.countShort * r.unitCost),
        lossValue: toplamDeger(satirlar, (r) => (r.wasted + r.countShort) * r.unitCost),
        purchaseValue: toplamDeger(satirlar, (r) => r.purchased * r.unitCost),
        tukenenSayisi: satirlar.filter((r) => r.durum === 'TUKENDI').length,
        kritikSayisi: satirlar.filter((r) => r.durum === 'KRITIK').length,
      },
    };
  }
}

/**
 * Stok durumu.
 *
 * Kritik esik 0 ise "kritik" kavrami tanimlanmamis demektir; boyle bir
 * malzeme yalnizca gercekten bitince uyari verir.
 */
export function stokDurumu(currentQty: number, criticalQty: number): StockAuditRow['durum'] {
  if (currentQty <= 0) return 'TUKENDI';
  if (criticalQty > 0 && currentQty <= criticalQty) return 'KRITIK';
  return 'NORMAL';
}

function toplamDeger(rows: StockAuditRow[], sec: (row: StockAuditRow) => number): Kurus {
  return Math.round(rows.reduce((toplam, row) => toplam + sec(row), 0)) as Kurus;
}
