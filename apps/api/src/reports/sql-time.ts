/**
 * Ham SQL'de tarih siniri.
 *
 * Veritabanindaki zaman sutunlari `timestamp without time zone` ve UTC duvar
 * saatini tutuyor (Prisma varsayilani). Prisma'nin SORGU KURUCUSU sutunun
 * tipini semadan bildigi icin karsilastirmayi dogru yapar; ama `$queryRaw`'da
 * tip bilgisi yoktur ve JS `Date` parametresi `timestamptz` olarak gider.
 * Postgres o zaman sutunu OTURUM SAAT DILIMINDE (Europe/Istanbul) yorumlar ve
 * karsilastirma saat farki kadar kayar — Turkiye'de 3 saat.
 *
 * Somut sonucu suydu: gece yarisindan sonraki ilk 3 saatte girilen her kayit
 * "bugun" raporunda gorunmuyordu.
 *
 * Bu yuzden ham sorgularda sinir ACIKCA UTC'ye cevrilir:
 *
 *     WHERE m."createdAt" >= ${utcSinir(from)}::timestamptz AT TIME ZONE 'UTC'
 *
 * `::timestamptz` metni bir ana cevirir, `AT TIME ZONE 'UTC'` oani sutunla
 * ayni bicime — saat tasimayan UTC degerine — indirir.
 */
export function utcSinir(date: Date): string {
  return date.toISOString();
}
