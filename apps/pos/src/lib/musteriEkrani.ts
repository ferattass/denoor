/**
 * Musteri ekrani penceresi.
 *
 * Kasiyer "Musteri Ekrani"na bastiginda pencere IKINCI EKRANDA, cercevesiz ve
 * tam ekran acilmali. Pencereyi surukleyip F11'e basmak sahada unutulur ve
 * musteri kasanin masaustunu gorur.
 *
 * Kasa uygulamasi (Electron) `window.open` ozelliklerini pencereye aynen
 * gecirir: left/top konumu, frame=no ve fullscreen=yes calisir. Ikinci ekranin
 * yerini tarayicinin ekran listesi (getScreenDetails) verir; Electron bu izni
 * sormadan verir. Boylece kasalara kurulu programa dokunmadan, yalnizca sunucu
 * guncellenerek calisir.
 *
 * Pencere ikinci ekranin TAMAMINI kaplayacak boyutta istenir: tam ekran bir
 * sebeple uygulanmasa bile cercevesiz pencere o ekrani zaten kaplar; Windows
 * tam ekrani pencerenin en cok ortustugu ekrana uyguladigi icin de yanlis
 * ekrana kacmaz.
 *
 * Duz tarayicida (Chrome) tam ekran komutla verilemez; musteri ekranina bir kez
 * dokunmak yeter (bkz. CustomerDisplay).
 */

interface Ekran {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface EkranListesi {
  screens: Ekran[];
  currentScreen: Ekran;
}

declare global {
  interface Window {
    /** Window Management API — TypeScript'in DOM tanimlarinda henuz yok */
    getScreenDetails?: () => Promise<EkranListesi>;
  }
}

const ADRES = '/musteri-ekrani';
const PENCERE_ADI = 'CustomerDisplay';

const ayniEkran = (a: Ekran, b: Ekran) =>
  a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height;

async function ikinciEkran(): Promise<Ekran | null> {
  if (typeof window.getScreenDetails !== 'function') return null;
  try {
    const { screens, currentScreen } = await window.getScreenDetails();
    return screens.find((ekran) => !ayniEkran(ekran, currentScreen)) ?? null;
  } catch {
    // Izin verilmedi ya da API yok: ikinci ekran bilinmiyor demektir.
    return null;
  }
}

/**
 * Musteri ekranini acar.
 *
 * @returns ikinci ekran bulunup orada acildiysa `true`. Ikinci ekran yoksa
 * pencere kucuk acilir ve `false` doner: tam ekran bir musteri penceresi
 * kasanin kendi ekranini kapatir, kasiyer satis yapamaz.
 */
export async function musteriEkraniniAc(): Promise<boolean> {
  const ekran = await ikinciEkran();
  if (!ekran) {
    window.open(ADRES, PENCERE_ADI, 'width=1280,height=720,autoHideMenuBar=yes');
    return false;
  }
  window.open(
    ADRES,
    PENCERE_ADI,
    [
      `left=${ekran.left}`,
      `top=${ekran.top}`,
      `width=${ekran.width}`,
      `height=${ekran.height}`,
      'frame=no',
      'fullscreen=yes',
      'autoHideMenuBar=yes',
    ].join(','),
  );
  return true;
}
