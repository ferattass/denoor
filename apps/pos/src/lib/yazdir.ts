/**
 * Yazdirma.
 *
 * Kasada calisan personel "Yazdir"a bastiginda onune tarayicinin yazdirma
 * penceresi cikmamali: hedef yazici, kopya sayisi, kagit yonu gibi sorular
 * her fiste tekrar sorulursa sira birikir. Kasa uygulamasi (Electron) bu
 * yuzden ciktiyi dogrudan yaziciya gonderir.
 *
 * Ayni arayuz tarayicida da acilabilir (telefon, uzaktan bakan yonetici).
 * Orada dogrudan yazdirma mumkun degildir; tarayicinin kendi penceresine
 * dusulur. Kod her iki durumda da ayni cagriyi yapar.
 */

/** Etiket kagidinin olcusu — etiket yazicisinin surucusundeki kagitla ayni olmali */
export interface EtiketBoyutu {
  genislikMm: number;
  yukseklikMm: number;
}

interface KasaKoprusu {
  yazdir?: () => Promise<{ ok: boolean; mesaj: string | null }>;
  /** Kasa programi 1.1.0 ve sonrasi: ayri secilmis etiket yazicisina sorusuz basar */
  etiketYazdir?: (boyut: EtiketBoyutu) => Promise<{ ok: boolean; mesaj: string | null }>;
  kopruVar?: boolean;
}

declare global {
  interface Window {
    denoor?: KasaKoprusu;
  }
}

/** Kasa uygulamasinda miyiz? (tarayicida bu nesne yoktur) */
export function kasaUygulamasi(): boolean {
  return typeof window !== 'undefined' && typeof window.denoor?.yazdir === 'function';
}

async function gonder(): Promise<{ ok: boolean; mesaj: string | null }> {
  const yazdir = window.denoor?.yazdir;
  if (!yazdir) {
    window.print();
    return { ok: true, mesaj: null };
  }
  return yazdir();
}

/**
 * Fis ciktisi.
 *
 * Sayfanin tamami degil yalnizca fis basilir. Ayrim `yazdirma-fis` sinifiyla
 * yapilir (bkz. styles.css): sinif duruyorken uygulama ekrani gizlenir,
 * gizli duran fis bloku gorunur olur. Sinif is bitince MUTLAKA kaldirilir,
 * aksi halde sonraki rapor ciktisi da bos cikar.
 */
export async function fisYazdir(): Promise<{ ok: boolean; mesaj: string | null }> {
  document.body.classList.add('yazdirma-fis');
  try {
    return await gonder();
  } finally {
    document.body.classList.remove('yazdirma-fis');
  }
}

/** Etiketler yazdirma penceresi acilmadan mi basilacak? (eski kasa programinda hayir) */
export function etiketSessizMi(): boolean {
  return typeof window !== 'undefined' && typeof window.denoor?.etiketYazdir === 'function';
}

/**
 * Barkod etiketi ciktisi.
 *
 * Fis ile ayni yaziciya GITMEZ: fis yazicisi 80 mm termal rulodur, etiket
 * yazicisi yapiskanli etiket. Kasa programi etiketi kendi sectigi etiket
 * yazicisina, sayfa olcusunu de vererek basar.
 *
 * Etiket yazdirma kopru fonksiyonu olmayan eski kasa programinda (ve
 * tarayicida) yazdirma penceresi acilir; etiket yazicisi orada bir kez secilir.
 * Sayfa olcusu `@page` ile verilir ki pencere A4 onermesin.
 */
export async function etiketYazdir(
  boyut: EtiketBoyutu,
): Promise<{ ok: boolean; mesaj: string | null }> {
  const sayfa = document.createElement('style');
  sayfa.textContent = `@page { size: ${boyut.genislikMm}mm ${boyut.yukseklikMm}mm; margin: 0; }`;
  document.head.appendChild(sayfa);
  document.body.classList.add('yazdirma-etiket');
  try {
    const sessiz = window.denoor?.etiketYazdir;
    if (sessiz) return await sessiz(boyut);
    window.print();
    return { ok: true, mesaj: null };
  } finally {
    document.body.classList.remove('yazdirma-etiket');
    // Kalirsa sonraki fis de etiket olcusunde basilir.
    sayfa.remove();
  }
}
