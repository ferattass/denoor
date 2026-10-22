/**
 * Gun sinirlari.
 *
 * Iki farkli "gun" kavrami vardir ve karistirilmasi rapor kaymasina yol acar:
 *
 *  1. ZAMAN ARALIGI  — "21 Agustos 00:00'dan 22 Agustos 00:00'a kadar".
 *     Isletmenin saatine gore hesaplanir (startOfDay/addDays). Veritabanindaki
 *     timestamp alanlariyla (closedAt, createdAt) karsilastirmak icin kullanilir.
 *
 *  2. GUN ETIKETI    — "21 Agustos" gunu. Saat tasimaz (Prisma'da @db.Date).
 *     Buraya yerel gun basi YAZILAMAZ: Turkiye'de 21 Agustos 00:00, UTC'de
 *     20 Agustos 21:00'dir ve tarih bir gun geri kayar. dayKey() bunu onler.
 */

/** Verilen anin, isletme saatine gore gununun basi */
export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * Kasa gunu bu saatte doner. Gece yarisindan sonra kapanan kafe 00:30'da
 * hala dunku kasayla satis yapabilmeli; sabah 05:00'ten sonra ise dunden
 * acik kalan kasa yeni gunun satisini almamali.
 */
export const KASA_GUNU_DONUM_SAATI = 5;

/** Iki an ayni kasa gununde mi */
export function sameRegisterDay(a: Date, b: Date): boolean {
  const kaydir = (date: Date) =>
    startOfDay(new Date(date.getTime() - KASA_GUNU_DONUM_SAATI * 3_600_000)).getTime();
  return kaydir(a) === kaydir(b);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/**
 * @db.Date alanlarina yazilacak/sorgulanacak gun etiketi.
 *
 * Yerel takvim gununu alir ve saat tasimayan bir degere cevirir; boylece
 * "21 Agustos" her zaman 21 Agustos olarak kaydedilir.
 */
export function dayKey(date: Date): Date {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
}
