import { formatTRY } from '@denoor/shared';

/**
 * Rapor disa aktarma yardimcisi — CSV (Excel) ve on izleme (arayuz) uretimi.
 *
 * Excel'in Turkce yerel ayari noktali virgulu ALAN AYRACI, virgulu ONDALIK
 * AYRACI olarak bekler. Ingilizce varsayilanlarla (virgul ayrac, nokta
 * ondalik) uretilen bir CSV, Excel'de tek sutuna sikisir ve tutarlar metin
 * gibi gorunur — toplanamaz, sirlanamaz. Butun raporlar bu yuzden TEK
 * yerden, bu dosyadan gecer; her raporda ayrac/ondalik/BOM tekrar
 * yazilmaz:
 *
 *   - Alan ayraci  : NOKTALI VIRGUL (;)
 *   - Ondalik ayraci: VIRGUL (,)
 *   - Dosya basi   : UTF-8 BOM (Turkce karakterler Excel'de bozuk cikmasin)
 */

/**
 * 'code': barkod/stok kodu gibi rakamdan olusan METIN. Excel 13 haneli
 * barkodu sayi sanip 8,69E+12 yapar ve bastaki sifirlari siler; bu yuzden
 * yalnizca rakamdan olusan degerler ="..." olarak yazilir (formul degil,
 * sabit metin — icinde calisacak bir sey yok).
 */
export type ExportColumnType = 'text' | 'money' | 'number' | 'date' | 'datetime' | 'code';

export interface ExportColumn {
  key: string;
  label: string;
  type: ExportColumnType;
  /** 'number' turunde ondalik basamak sayisi (sayimlarda 0, miktarlarda 2-3) */
  decimals?: number;
}

/** Bir hucrenin ham degeri — bicimlendirme sutun turune gore burada yapilir */
export type ExportCellValue = string | number | Date | null | undefined;

export interface ExportSection {
  /** Birden fazla bolumlu raporlarda (orn. stok) bolum basligi */
  heading?: string;
  columns: ExportColumn[];
  rows: Array<Record<string, ExportCellValue>>;
}

export interface ExportReport {
  /** Yazdirma ekraninda ve dosya adinda kullanilan baslik */
  title: string;
  sections: ExportSection[];
}

const BOM = '﻿';
const DELIMITER = ';';

/**
 * Excel'in hucreyi FORMUL sanmasini onler.
 *
 * Urun adi, gider aciklamasi, iptal sebebi gibi alanlari isletme kendisi
 * yazar. Bir hucre `=`, `+`, `-` ya da `@` ile basliyorsa Excel onu formul
 * kabul eder ve dosya acilinca CALISTIRIR. Rapor cogu zaman baskasinin
 * bilgisayarinda acilir (DENOOR ekibinde ya da musterinin muhasebecisinde),
 * yani zarar veriyi yazanda degil dosyayi acanda olur.
 *
 * Tirnak icine almak YETMEZ: tirnak CSV ayracidir, hucrenin icerigi yine
 * `=1+1` olarak okunur. Bu yuzden basina tek tirnak konur; Excel bunu
 * "metin olarak oku" isareti sayar ve ekranda gostermez.
 */
function neutralizeFormula(text: string): string {
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
}

/** CSV alaninda ayrac/tirnak/satirbasi varsa tirnak icine alir, yoksa dokunmaz */
function escapeCsvField(text: string): string {
  if (text.includes(DELIMITER) || text.includes('"') || text.includes('\n') || text.includes('\r')) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/** Kurus -> Turkce ondalikli TL metni. Orn: 123456 -> "1.234,56" */
export function kurusToExcelNumber(kurus: number): string {
  return (kurus / 100).toLocaleString('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** Duz sayi -> Turkce ondalikli metin. decimals=0 ise tam sayi olarak yazar */
export function numberToExcel(value: number, decimals = 0): string {
  return value.toLocaleString('tr-TR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function dateToText(value: Date): string {
  return value.toLocaleDateString('tr-TR');
}

function datetimeToText(value: Date): string {
  return `${value.toLocaleDateString('tr-TR')} ${value.toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
}

/**
 * Bir hucreyi CSV'ye yazilacak metne cevirir.
 *
 * Toplam satirlarinda metin sutununa (orn. "TOPLAM") duz yazi, tarih
 * sutununa ise Date NESNESI degil string konulur — bu yuzden 'date' ve
 * 'datetime' turlerinde deger Date degilse oldugu gibi yazidir.
 */
function cellToCsv(value: ExportCellValue, column: ExportColumn): string {
  if (value === null || value === undefined || value === '') return '';
  switch (column.type) {
    case 'money':
      return kurusToExcelNumber(Number(value));
    case 'number':
      return numberToExcel(Number(value), column.decimals ?? 0);
    case 'date':
      return value instanceof Date ? dateToText(value) : String(value);
    case 'datetime':
      return value instanceof Date ? datetimeToText(value) : String(value);
    case 'code': {
      const text = String(value);
      return /^\d+$/.test(text) ? `="${text}"` : neutralizeFormula(text);
    }
    default:
      // Yalnizca METIN hucresi zararsizlastirilir. Tutar/tarih zaten
      // bicimlenmis sayidir; eksi tutar da `-` ile baslar ve tek tirnak
      // eklenirse Excel'de toplanamaz hale gelirdi.
      return neutralizeFormula(String(value));
  }
}

/** Ayni hucre, arayuzdeki on izleme icin — tutarlar sembollu ve okunakli */
function cellToPreview(value: ExportCellValue, column: ExportColumn): string {
  if (value === null || value === undefined || value === '') return '';
  switch (column.type) {
    case 'money':
      return formatTRY(Number(value));
    case 'number':
      return numberToExcel(Number(value), column.decimals ?? 0);
    case 'date':
      return value instanceof Date ? dateToText(value) : String(value);
    case 'datetime':
      return value instanceof Date ? datetimeToText(value) : String(value);
    default:
      return String(value);
  }
}

/** Bir raporu, Excel'in Turkce yerelinde dogru acacagi CSV metnine cevirir */
export function reportToCsv(report: ExportReport): string {
  const lines: string[] = [];

  report.sections.forEach((section, index) => {
    // Bolumler arasina bos satir konur; Excel bunu ayri bir tablo gibi okur.
    if (index > 0) lines.push('');
    if (section.heading) lines.push(escapeCsvField(neutralizeFormula(section.heading)));

    lines.push(section.columns.map((column) => escapeCsvField(column.label)).join(DELIMITER));
    for (const row of section.rows) {
      const cells = section.columns.map((column) => escapeCsvField(cellToCsv(row[column.key], column)));
      lines.push(cells.join(DELIMITER));
    }
  });

  return BOM + lines.join('\r\n') + '\r\n';
}

/** Arayuzdeki on izleme icin JSON'a cevrilmis rapor */
export interface ExportPreview {
  title: string;
  sections: Array<{
    heading?: string;
    columns: Array<{ key: string; label: string; type: ExportColumnType }>;
    rows: Array<Record<string, string>>;
  }>;
}

export function reportToPreview(report: ExportReport): ExportPreview {
  return {
    title: report.title,
    sections: report.sections.map((section) => ({
      heading: section.heading,
      columns: section.columns.map((column) => ({
        key: column.key,
        label: column.label,
        type: column.type,
      })),
      rows: section.rows.map((row) => {
        const out: Record<string, string> = {};
        for (const column of section.columns) {
          out[column.key] = cellToPreview(row[column.key], column);
        }
        return out;
      }),
    })),
  };
}

/**
 * Dosya adi: denoor-<tur>-<gun>.csv
 *
 * `toISOString()` KULLANILMAZ: UTC'ye cevirir ve Turkiye saatinde gece
 * yarisina yakin uretilen raporlarda dosya adi bir gun GERI kayar (bkz.
 * common/dates.ts). Yerel takvim gunu dogrudan alinir.
 */
export function exportFileName(type: string, from: Date, to?: Date): string {
  const pad = (value: number): string => String(value).padStart(2, '0');
  const gun = (date: Date): string =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

  const bas = gun(from);
  if (!to) return `denoor-${type}-${bas}.csv`;

  // Bitis, araligin SON GUNUNUN sonudur (ornegin 22 Agustos 00:00). Dosya
  // adinda bir gun geri alinir ki "21 Agustos'a kadar" olan rapor
  // "22 Agustos" gorunmesin.
  const sonGun = new Date(to.getTime() - 1);
  const bit = gun(sonGun);

  // Tek gunluk raporda iki tarih yazmak gurultudur.
  if (bas === bit) return `denoor-${type}-${bas}.csv`;

  // Araliktan uretilen raporda yalnizca baslangici yazmak yaniltir:
  // "denoor-gunluk-2026-07-22.csv" aslinda 22 Temmuz - 21 Agustos raporudur.
  return `denoor-${type}-${bas}_${bit}.csv`;
}
