/**
 * Kendi kendine guncelleme.
 *
 * Arayuz sunucudan servis edilir, ama acik duran bir kasa yuklendigi sürümü
 * kapanana kadar kullanir. Sabah acilan kasa aksama kadar sabahki koddan
 * calisir; duzeltilmis bir hata sahaya bir gun gec iner.
 *
 * Bu modul sunucudaki paketin degisip degismedigine bakar ve degistiyse
 * sayfayi yeniler. Yenileme KASA BOSTAYKEN yapilir — satisin ortasinda ekran
 * sifirlanmaz. Bosta sayilmanin uc sarti var:
 *
 *  1. Ekranda acik bir pencere (odeme, fis, onay) YOK.
 *  2. Personel bir suredir ekrana dokunmamis.
 *  3. Cevrimdisi kuyrugu bos — gonderilmeyi bekleyen satis yok.
 *
 * Kuyruk zaten tarayicinin kalici deposunda durur, yenileme onu silmez;
 * yine de bekleyen is varken yenilemek gereksiz bir risktir.
 */
import { queueCount } from './offline';

/** Sunucuya ne siklikta sorulur */
const AG_KONTROL_MS = 2 * 60_000;
/** Bosta miyiz diye ne siklikta bakilir */
const TIK_MS = 20_000;
/** Son dokunustan sonra kac saniye gecerse "kasa bosta" sayilir */
const BOSTA_ESIGI_MS = 60_000;

/**
 * Sayfanin SU AN calistirdigi paketin adi.
 *
 * Dosya adinda derleme ozeti vardir (index-DvGsyxO7.js), yani ad degistiyse
 * kod da degismistir. Gelistirme sunucusunda (vite) boyle bir dosya yoktur;
 * o durumda null doner ve kontrol hic baslamaz.
 */
function yuklenenPaket(): string | null {
  const betik = document.querySelector<HTMLScriptElement>('script[src*="/assets/index-"]');
  if (!betik) return null;
  try {
    return new URL(betik.src, location.href).pathname;
  } catch {
    return null;
  }
}

/** Sunucunun su an dagittigi paketin adi */
async function sunucudakiPaket(): Promise<string | null> {
  try {
    const cevap = await fetch('/index.html', { cache: 'no-store' });
    if (!cevap.ok) return null;
    const eslesme = (await cevap.text()).match(/\/assets\/index-[A-Za-z0-9_-]+\.js/);
    return eslesme ? eslesme[0] : null;
  } catch {
    // Internet yoksa guncelleme de yoktur; sessizce gecilir.
    return null;
  }
}

async function mesgulMu(sonHareket: number): Promise<boolean> {
  if (document.querySelector('.modal-backdrop')) return true;
  if (Date.now() - sonHareket < BOSTA_ESIGI_MS) return true;
  try {
    if ((await queueCount()) > 0) return true;
  } catch {
    // Kuyruk okunamiyorsa temkinli davranip beklemeyi surdururuz.
    return true;
  }
  return false;
}

/**
 * Izlemeyi baslatir. Geri donen fonksiyon izlemeyi durdurur.
 */
export function guncellemeyiIzle(): () => void {
  const yuklenen = yuklenenPaket();
  if (!yuklenen) return () => undefined;

  let sonHareket = Date.now();
  let sonKontrol = Date.now();
  let bekleyen: string | null = null;
  let durduruldu = false;

  const hareket = () => {
    sonHareket = Date.now();
  };
  const olaylar = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;
  for (const olay of olaylar) window.addEventListener(olay, hareket, { passive: true });

  const tik = async () => {
    if (durduruldu) return;

    if (!bekleyen && Date.now() - sonKontrol >= AG_KONTROL_MS) {
      sonKontrol = Date.now();
      const sunucu = await sunucudakiPaket();
      if (sunucu && sunucu !== yuklenen) {
        bekleyen = sunucu;
        console.info(`[DENOOR] Yeni surum hazir (${sunucu}); kasa bosaldiginda yenilenecek.`);
      }
    }

    if (!bekleyen || durduruldu) return;
    if (await mesgulMu(sonHareket)) return;

    console.info('[DENOOR] Yeni surume geciliyor.');
    location.reload();
  };

  const zamanlayici = window.setInterval(() => void tik(), TIK_MS);

  return () => {
    durduruldu = true;
    window.clearInterval(zamanlayici);
    for (const olay of olaylar) window.removeEventListener(olay, hareket);
  };
}
