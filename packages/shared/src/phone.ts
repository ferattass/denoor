/**
 * Telefon numarasi = musterinin kimligi.
 *
 * Ayni kisi kasada bir gun "0555 123 45 67", ertesi gun "+90 555 1234567"
 * yazdirir. Numara ayni kisiyi gostermesine ragmen metin farkli oldugu icin
 * sistemde iki ayri musteri acilir ve 3 yil onceki alisverisi bulunamaz.
 * Bu yuzden numara VERITABANINA hep ayni sekilde (yalin rakam) yazilir;
 * bicim (0555 ... ) yalnizca ekranda uretilir.
 */

/** "+90 (555) 123-45 67" -> "5551234567". Cozulemezse rakamlari dondurur. */
export function normalizeTelefon(raw?: string | null): string | null {
  if (!raw) return null;
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.length === 12 && digits.startsWith('90')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits.length > 0 ? digits : null;
}

/** "5551234567" -> "0555 123 45 67" */
export function formatTelefon(raw?: string | null): string {
  const digits = normalizeTelefon(raw);
  if (!digits) return '';
  if (digits.length !== 10) return digits;
  return `0${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 8)} ${digits.slice(8)}`;
}

/**
 * Aranan metin telefon mu (en az 3 rakam ve harf yok).
 *
 * Arama PARCALI yapilir: kasiyer "0555 123" yazip durur. Numaranin tamami
 * olmadigi icin uzunluga bakilamaz; ulke kodu ve bastaki sifir kosulsuz
 * atilir, kalan parca kayitli numaranin icinde aranir.
 */
export function telefonAramasi(search: string): string | null {
  if (!/\d{3}/.test(search) || /[a-zçğıöşü]/i.test(search)) return null;
  let digits = search.replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('90')) digits = digits.slice(2);
  if (digits.startsWith('0')) digits = digits.slice(1);
  return digits.length > 0 ? digits : null;
}
