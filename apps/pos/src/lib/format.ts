import { formatTRY } from '@denoor/shared';

/**
 * Sayi bicimleme ve okuma.
 *
 * Mutfakta miktarlar ondalikli girilir: 0,856 kg un, 1,5 lt sut, 0,25 paket.
 * Kullanici klavyeden hem virgul hem nokta yazabilir (Turkce klavyede sayi
 * tusundaki ayrac virguldur, ek klavyede noktadir) — ikisi de kabul edilir.
 *
 * Gosterimde daima Turkce bicim kullanilir: ondalik ayraci VIRGUL.
 * "6.952 kg" yazmak Turkce okuyanda "alti bin dokuz yuz elli iki" izlenimi
 * birakir; dogrusu "6,952 kg".
 */

/** Metni sayiya cevirir; "1,5" ve "1.5" ayni sonucu verir. Gecersizse null. */
export function parseDecimal(text: string): number | null {
  const normalized = text.trim().replace(',', '.');
  if (normalized === '' || normalized === '.' || normalized === '-') return null;
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

/** Yazim sirasinda gecerli mi — "0," ve "0." yazilirken engellenmemeli */
export function isPartialDecimal(text: string): boolean {
  return /^\d*[.,]?\d*$/.test(text);
}

/** 6.952 -> "6,952" · 0.856 -> "0,856" · 12 -> "12" */
export function formatQty(value: number | string, maxDigits = 3): string {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) return '0';
  return numeric.toLocaleString('tr-TR', { maximumFractionDigits: maxDigits });
}

/** Ondalik degeri girdi kutusunda gosterilecek metne cevirir */
export function toInputText(value: number): string {
  return String(value).replace('.', ',');
}

/**
 * Magaza urununun alis fiyati: bedenlerin hepsi ayniysa tek tutar, farkliysa
 * aralik. Hic girilmemisse null — ekranda yazilmaz.
 */
export function alisYazisi(variants: Array<{ cost: number | null }>): string | null {
  const costs = variants.map((variant) => variant.cost).filter((cost): cost is number => cost != null);
  if (costs.length === 0) return null;
  const enAz = Math.min(...costs);
  const enCok = Math.max(...costs);
  return enAz === enCok ? formatTRY(enAz) : `${formatTRY(enAz)} – ${formatTRY(enCok)}`;
}
