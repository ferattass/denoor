/**
 * Para aritmetigi.
 *
 * Sistemde para HER ZAMAN kurus cinsinden tam sayidir. Ondalikli sayi (float)
 * kullanilmaz — 0.1 + 0.2 !== 0.3 problemi kasada kurus farki olarak geri doner
 * ve gun sonunda kasa tutmaz.
 */

/** Kurus cinsinden tutar. 12345 = 123,45 TL */
export type Kurus = number;

/**
 * KDV oranlari (yuzde).
 * Turkiye'de perakende fiyatlar KDV DAHIL gosterilir; bu yuzden urun fiyati
 * brut kabul edilir ve KDV tutari fiyatin icinden ayristirilir.
 */
export const VAT_RATES = [1, 10, 20] as const;
export type VatRate = (typeof VAT_RATES)[number];

/** Yiyecek-icecek varsayilani */
export const VAT_CAFE: VatRate = 10;
/** Tekstil (cocuk giyim) varsayilani */
export const VAT_STORE: VatRate = 10;
/** Genel oran */
export const VAT_GENERAL: VatRate = 20;

/** Yariyi yukari yuvarlar (0,5 kurus -> 1 kurus). Negatif tutarda simetriktir. */
export function roundHalfUp(value: number): number {
  return value < 0 ? -Math.round(-value) : Math.round(value);
}

/** 123.45 TL -> 12345 kurus */
export function toKurus(tl: number): Kurus {
  return roundHalfUp(tl * 100);
}

/** 12345 kurus -> 123.45 TL (yalnizca gosterim/ihracat icin) */
export function toTL(kurus: Kurus): number {
  return kurus / 100;
}

/** 12345 -> "123,45 ₺" */
export function formatTRY(kurus: Kurus): string {
  const negative = kurus < 0;
  const abs = Math.abs(kurus);
  const lira = Math.floor(abs / 100);
  const cents = abs % 100;
  const liraText = lira.toLocaleString('tr-TR');
  return `${negative ? '-' : ''}${liraText},${String(cents).padStart(2, '0')} ₺`;
}

/**
 * Brut (KDV dahil) tutarin icindeki KDV'yi hesaplar.
 * ornek: 110,00 TL ve %10 -> 10,00 TL KDV
 */
export function vatFromGross(gross: Kurus, rate: VatRate): Kurus {
  return roundHalfUp((gross * rate) / (100 + rate));
}

/** Brut tutarin KDV haric matrahi */
export function netFromGross(gross: Kurus, rate: VatRate): Kurus {
  return gross - vatFromGross(gross, rate);
}

/** Tutarin yuzdesi (iskonto hesabinda kullanilir) */
export function percentOf(amount: Kurus, percent: number): Kurus {
  return roundHalfUp((amount * percent) / 100);
}

/**
 * Bir tutari verilen agirliklara gore kurusu kurusuna boler.
 *
 * Adisyon geneline verilen iskontoyu satirlara dagitirken sart: satirlarin
 * toplami adisyon toplamina birebir esit olmali, yoksa OKC'ye giden fis
 * satirlari ile tahsil edilen tutar tutmaz. Artan kurus, en buyuk agirlikli
 * satirdan baslayarak birer birer dagitilir (largest remainder yontemi).
 */
export function distribute(total: Kurus, weights: readonly number[]): Kurus[] {
  const weightSum = weights.reduce((sum, w) => sum + w, 0);
  if (weightSum <= 0 || total === 0) return weights.map(() => 0);

  const exact = weights.map((w) => (total * w) / weightSum);
  const floored = exact.map((value) => Math.floor(value));
  let remainder = total - floored.reduce((sum, v) => sum + v, 0);

  // Kalan kurusu, ondalik artigi en buyuk olan satirlara sirayla ver.
  const order = exact
    .map((value, index) => ({ index, frac: value - Math.floor(value) }))
    .sort((a, b) => b.frac - a.frac || a.index - b.index);

  const result = [...floored];
  let cursor = 0;
  while (remainder > 0 && order.length > 0) {
    const target = order[cursor % order.length]!;
    result[target.index] = (result[target.index] ?? 0) + 1;
    remainder -= 1;
    cursor += 1;
  }
  return result;
}

/** Tutarlari toplar; bos dizide 0 doner */
export function sum(values: readonly Kurus[]): Kurus {
  return values.reduce((total, value) => total + value, 0);
}
