export interface DateRange {
  from: Date;
  to: Date;
}

const DEFAULT_DAYS = 30;

/**
 * Rapor tarih araligi.
 *
 * Panel tarih vermeden de rapor isteyebilir; o zaman "son 30 gun" gosterilir.
 * Bitis tarihi yalnizca gun olarak gelirse (2026-08-11) gunun tamami sayilir,
 * yoksa o gunun satislari raporda gorunmez ve "rakam tutmuyor" denir.
 */
export function resolveRange(from?: string, to?: string, now: Date = new Date()): DateRange {
  const end = to ? endOf(to) : now;
  const start = from ? startOf(from) : new Date(end.getTime() - DEFAULT_DAYS * 24 * 60 * 60 * 1000);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new Error('Tarih araligi cozulemedi');
  }
  // Ters verilmis aralik bos rapor doner; kullanici bunu hata sanmasin diye duzeltilir.
  return start <= end ? { from: start, to: end } : { from: end, to: start };
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** "2026-08-01" -> o gunun basi (yerel saat); tam zaman verilmisse oldugu gibi */
function startOf(value: string): Date {
  const parsed = new Date(value);
  if (DATE_ONLY.test(value)) parsed.setHours(0, 0, 0, 0);
  return parsed;
}

/** "2026-08-11" -> o gunun sonu; tam zaman verilmisse oldugu gibi */
function endOf(value: string): Date {
  const parsed = new Date(value);
  if (DATE_ONLY.test(value)) parsed.setHours(23, 59, 59, 999);
  return parsed;
}
