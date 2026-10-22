/**
 * Barkod kodlayici.
 *
 * Etiket yaziciya giden barkod kagitta OKUNMALI; bu yuzden cizim bir kutuphane
 * tahminine birakilmaz, standardin tablolarindan birebir uretilir. Cikti bir
 * "modul dizisi"dir: "1" siyah cubuk, "0" bosluk. Cizim (SVG) ayri yapilir,
 * boylece kodlayici ekran/yazici olmadan test edilebilir.
 *
 * Uc bicim yeter:
 *  - EAN-13: sistemin urettigi (869...) ve piyasadaki hazir urun barkodlari.
 *  - EAN-8: isletmenin eski stok programindan gelen 8 haneli barkodlar
 *    (86900171 gibi). Rafta bu etiketler var; yeniden basilan etiket de
 *    ayni bicimde olmali.
 *  - Code 128: elle girilmis diger her sey (harfli stok kodu, 12 hane ...).
 *    Barkod okuyucular hepsini ayar gerektirmeden okur.
 */

export type BarkodBicimi = 'EAN13' | 'EAN8' | 'CODE128';

export interface Barkod {
  bicim: BarkodBicimi;
  /** "1" cubuk, "0" bosluk — sessiz bolgeler HARIC */
  moduller: string;
}

// ------------------------------------------------------------- EAN-13 / 8

const EAN_L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const EAN_G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
const EAN_R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];
/** Ilk hane sol yarinin hangi haneleri G tablosundan yazilacagini belirler */
const EAN_PARITE = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

/**
 * 8 ya da 13 haneli ve kontrol hanesi tutuyorsa gecerli EAN'dir.
 * Kontrol hanesinin hemen solundaki hane 3, ondan oncekiler sirayla 1 ve 3
 * ile carpilir; bu kural iki uzunlukta da aynidir.
 */
export function eanGecerliMi(deger: string): boolean {
  if (!/^(\d{8}|\d{13})$/.test(deger)) return false;
  const haneler = [...deger].map(Number);
  const veri = haneler.slice(0, -1);
  const toplam = veri.reduce(
    (acc, hane, index) => acc + hane * ((veri.length - 1 - index) % 2 === 0 ? 3 : 1),
    0,
  );
  return (10 - (toplam % 10)) % 10 === haneler[haneler.length - 1];
}

function ean13(deger: string): string {
  const haneler = [...deger].map(Number);
  const parite = EAN_PARITE[haneler[0]!]!;
  let moduller = '101';
  for (let index = 1; index <= 6; index += 1) {
    const tablo = parite[index - 1] === 'L' ? EAN_L : EAN_G;
    moduller += tablo[haneler[index]!];
  }
  moduller += '01010';
  for (let index = 7; index <= 12; index += 1) moduller += EAN_R[haneler[index]!];
  return `${moduller}101`;
}

/** EAN-8: parite yok; sol dort hane L, sag dort hane R tablosundan */
function ean8(deger: string): string {
  const haneler = [...deger].map(Number);
  let moduller = '101';
  for (let index = 0; index < 4; index += 1) moduller += EAN_L[haneler[index]!];
  moduller += '01010';
  for (let index = 4; index < 8; index += 1) moduller += EAN_R[haneler[index]!];
  return `${moduller}101`;
}

// -------------------------------------------------------------- Code 128

/** Her deger icin cubuk-bosluk genislikleri (106 = STOP) */
const C128 = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112',
];
const START_B = 104;
const START_C = 105;
const STOP = 106;

function genislikten(genislikler: string): string {
  let moduller = '';
  [...genislikler].forEach((genislik, index) => {
    moduller += (index % 2 === 0 ? '1' : '0').repeat(Number(genislik));
  });
  return moduller;
}

/**
 * Tamamen rakamsa ve cift haneliyse C kumesi (her iki hane tek sembol, barkod
 * kisa kalir); aksi halde B kumesi. Karma gecis yapilmaz: etiket genisligi
 * icin kazanci kucuk, hata riski buyuktur.
 */
function code128(deger: string): string | null {
  let degerler: number[];
  if (/^(\d\d)+$/.test(deger)) {
    degerler = [START_C];
    for (let index = 0; index < deger.length; index += 2) {
      degerler.push(Number(deger.slice(index, index + 2)));
    }
  } else {
    degerler = [START_B];
    for (const karakter of deger) {
      const kod = karakter.charCodeAt(0);
      // B kumesi yalnizca 32-126 ASCII'dir; Turkce harf barkoda yazilamaz.
      if (karakter.length !== 1 || kod < 32 || kod > 126) return null;
      degerler.push(kod - 32);
    }
  }
  const kontrol = degerler.reduce((acc, kod, index) => acc + kod * Math.max(1, index), 0) % 103;
  degerler.push(kontrol, STOP);
  return degerler.map((kod) => genislikten(C128[kod]!)).join('');
}

// ------------------------------------------------------------------ genel

/**
 * Barkodun altina yazilan rakamlar.
 *
 * EAN'da rakamlar standart gruplarla yazilir ("8694 5677", "8 690010 002358");
 * gruplu yazim cubuk bloklarina denk gelir, elle okumasi da kolaydir.
 */
export function barkodYazisi(deger: string): string {
  const temiz = deger.trim();
  if (!eanGecerliMi(temiz)) return temiz;
  return temiz.length === 8
    ? `${temiz.slice(0, 4)} ${temiz.slice(4)}`
    : `${temiz[0]} ${temiz.slice(1, 7)} ${temiz.slice(7)}`;
}

/** Kasada okutulan degeri barkoda cevirir; cizilemiyorsa `null` */
export function barkodKodla(deger: string): Barkod | null {
  const temiz = deger.trim();
  if (temiz === '') return null;
  if (eanGecerliMi(temiz)) {
    return temiz.length === 8
      ? { bicim: 'EAN8', moduller: ean8(temiz) }
      : { bicim: 'EAN13', moduller: ean13(temiz) };
  }
  const moduller = code128(temiz);
  return moduller ? { bicim: 'CODE128', moduller } : null;
}
