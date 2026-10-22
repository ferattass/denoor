/**
 * Gun icinde artan belge numarasi: AD-260810-001, SA-260810-001.
 *
 * Numara ISLETME gunune gore verilir; gece yarisi 001'e doner. Sayac o gun
 * icinde olusmus kayitlarin sayisindan turetilir ve cagri ayni islemin (tx)
 * icinde yapilir — boylece es zamanli iki satis ayni numarayi almaz.
 *
 * Gun basi burada `startOfDay` ile hesaplanir: yerel takvim gunu, saat 00:00.
 * Elle `new Date(y, m, d)` yazilirsa gun kavrami raporlardakinden ayrisir ve
 * gece yarisina yakin satislar yanlis gune dusier.
 */
import { startOfDay } from './dates';

/** Numaranin gun damgasi: 10 Agustos 2026 -> "260810" */
export function dayStamp(date: Date): string {
  return (
    String(date.getFullYear()).slice(2) +
    String(date.getMonth() + 1).padStart(2, '0') +
    String(date.getDate()).padStart(2, '0')
  );
}

export function formatDailyCode(prefix: string, date: Date, sequence: number): string {
  return `${prefix}-${dayStamp(date)}-${String(sequence).padStart(3, '0')}`;
}

/**
 * Sıradaki numarayi uretir.
 *
 * @param prefix    belge onu — adisyon "AD", magaza satisi "SA"
 * @param countSince o gun basindan beri olusmus kayit sayisini donen sorgu
 */
export async function nextDailyCode(
  prefix: string,
  countSince: (since: Date) => Promise<number>,
  now: Date = new Date(),
): Promise<string> {
  const count = await countSince(startOfDay(now));
  return formatDailyCode(prefix, now, count + 1);
}
