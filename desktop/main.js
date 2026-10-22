/**
 * DENOOR kasa uygulamasi.
 *
 * Kasa bilgisayarina kurulan tek dosya. Iki isi vardir:
 *
 *  1. EKRAN — DENOOR arayuzunu tam ekran gosterir; adres cubugu, sekme ve
 *     menu yoktur, personel baska yere gidemez.
 *
 *  2. KOPRU — sunucu artik kafede degil, buluttaki bir VPS'te calisiyor
 *     olabilir. VPS kafenin yerel agindaki yazarkasaya ve termal yaziciya
 *     ULASAMAZ. Bu program aradaki koprudur: sunucudan "su fisi kes" komutunu
 *     alir, yerel agdaki cihaza iletir, sonucu geri gonderir. (bkz. kopru.js)
 *
 * Sunucu bu programin icinde DEGILDIR: program yalnizca sunucuya baglanir.
 * Bu yuzden guncelleme tek yerden yapilir, kasalara tek tek gidilmez.
 *
 * Ilk acilista sunucunun adresi sorulur ve kullanicinin ayar klasorune
 * yazilir; sonraki acilislarda dogrudan baglanir.
 */
const { app, BrowserWindow, dialog, globalShortcut, ipcMain } = require('electron');
const { autoUpdater } = require('electron-updater');
const { appendFileSync, existsSync, readFileSync, statSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { Kopru } = require('./kopru');

/**
 * Kurulumdan cikan varsayilan sunucu.
 *
 * Kasa ilk acilista adres SORMAZ; dogrudan buraya baglanir. Sahada
 * numaratorden bir alan adi yazdirmak zaman kaybiydi ve yanlis yazilan
 * tek harf kasayi acilmaz hale getiriyordu.
 *
 * Baska bir sunucuya baglanmak gerekirse Ctrl+Shift+A ile adres degistirilir;
 * girilen adres kullanicinin ayar dosyasina yazilir ve bundan sonra o
 * kullanilir. Yani varsayilan yalnizca BASLANGIC noktasidir.
 */
const VARSAYILAN_ADRES = 'https://denoor.2-29-12-50.sslip.io';

const AYAR_DOSYA = join(app.getPath('userData'), 'adres.txt');
const GUNLUK_DOSYA = join(app.getPath('userData'), 'kopru.log');
const YAZICI_DOSYA = join(app.getPath('userData'), 'yazici.txt');
const ETIKET_DOSYA = join(app.getPath('userData'), 'etiket.txt');

let pencere = null;
let aktifAdres = null;
let cihazAnahtari = null;

/**
 * Kopru gunlugu.
 *
 * "Fis cikmiyor" cagrisi geldiginde bakilacak ilk yer burasidir; bu yuzden
 * ekranda degil DISKTE tutulur. Dosya buyuyunce basa sarilir: kasa
 * bilgisayarinin diskini bir kayit dosyasi doldurmamali.
 */
function gunluk(mesaj) {
  const satir = `${new Date().toISOString()} ${mesaj}\n`;
  try {
    if (existsSync(GUNLUK_DOSYA) && statSync(GUNLUK_DOSYA).size > 2_000_000) {
      writeFileSync(GUNLUK_DOSYA, satir, 'utf8');
      return;
    }
    appendFileSync(GUNLUK_DOSYA, satir, 'utf8');
  } catch {
    // Gunluk yazilamiyorsa kasa yine de calismali.
  }
}

const kopru = new Kopru(gunluk);

/** "192.168.1.10" -> "http://192.168.1.10:5180" */
function adresiDuzelt(girdi) {
  let adres = String(girdi ?? '').trim().replace(/\/+$/, '');
  if (adres === '') return null;
  if (!/^https?:\/\//i.test(adres)) adres = `http://${adres}`;
  // Port yazilmamissa varsayilani ekle. https ise dokunma: tunel arkasindadir.
  if (/^http:\/\/[^/:]+$/i.test(adres)) adres = `${adres}:5180`;
  return adres;
}

function adresOku() {
  if (!existsSync(AYAR_DOSYA)) return adresiDuzelt(VARSAYILAN_ADRES);
  return adresiDuzelt(readFileSync(AYAR_DOSYA, 'utf8')) ?? adresiDuzelt(VARSAYILAN_ADRES);
}

function adresYaz(adres) {
  writeFileSync(AYAR_DOSYA, adres, 'utf8');
}

/** Sunucu gercekten orada mi? Yanlis adresle acmak personeli bogar. */
async function erisimVarMi(adres) {
  try {
    const cevap = await fetch(`${adres}/api/health`, { signal: AbortSignal.timeout(4000) });
    return cevap.ok;
  } catch {
    return false;
  }
}

function pencereAc() {
  /**
   * Normal pencere, tam ekran acilir.
   *
   * Once kiosk kipindeydi: ne baslik cubugu ne kapatma dugmesi vardi.
   * Sahada bu, ekrani kucultup arkadaki bir belgeye bakmayi bile
   * imkansiz kiliyordu. Simdi pencere kucultulup tasinabiliyor; yine de
   * ekran tam kaplanmis geliyor, menu cubugu yok ve F11 ile tam ekrana
   * gecilebiliyor.
   */
  pencere = new BrowserWindow({
    show: false,
    width: 1366,
    height: 820,
    minWidth: 1024,
    minHeight: 640,
    autoHideMenuBar: true,
    backgroundColor: '#101615',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: join(__dirname, 'preload.js'),
    },
  });
  pencere.setMenu(null);
  pencere.maximize();
  pencere.once('ready-to-show', () => pencere.show());
  pencere.on('closed', () => {
    pencere = null;
  });
  return pencere;
}

/** Ilk kurulum ekrani: adres sorar, dogrular, kaydeder. */
function kurulumGoster() {
  pencere.loadFile(join(__dirname, 'kurulum.html'));
}

async function baglan(adres) {
  aktifAdres = adres;
  kopru.ayarla(adres, cihazAnahtari);
  guncellemeBaslat(adres);
  await pencere.loadURL(adres);
}

/**
 * Sunucuya ulasilamayinca personelin onunde bos ekran kalmasin: ne oldugu
 * ve ne yapilacagi yazili bir uyari cikar.
 */
function baglantiHatasi(adres) {
  const secim = dialog.showMessageBoxSync(pencere, {
    type: 'warning',
    title: 'DENOOR',
    message: 'Sunucuya ulasilamadi',
    detail:
      `Adres: ${adres}\n\n` +
      'Kontrol edin:\n' +
      '- Sunucu (kafedeki mini PC ya da bulut sunucusu) acik mi?\n' +
      '- Bu cihazin internet/ag baglantisi var mi?\n' +
      '- Adres degismis olabilir mi?',
    buttons: ['Tekrar dene', 'DENOOR sunucusuna don', 'Adresi degistir', 'Kapat'],
    defaultId: 0,
    cancelId: 3,
  });
  return secim;
}

/**
 * Yazdirma.
 *
 * Kasada "Yazdir"a basildiginda hedef/kopya/kagit soran pencere ACILMAZ:
 * cikti dogrudan yaziciya gider. Sebep saha: yogun saatte her fis icin
 * pencere kapatmak sirayi uzatiyor, personel de yanlislikla A4 yaziciyi
 * secebiliyor.
 *
 * Hedef yazici sirasiyla: daha once secilmis yazici, yoksa Windows'un
 * varsayilan yazicisi. Secilen yazici sokulmus/silinmisse sessizce
 * varsayilana dusulur — fis cikmamasindansa baska yazicidan ciksin.
 */

/**
 * Yazici rolleri.
 *
 * Magazada iki ayri yazici olur: fis yazicisi ve barkod etiket yazicisi.
 * Secim her bilgisayarin kendi ayar klasorunde durur, sunucuda degil:
 * yazicinin Windows'taki adi o bilgisayara ozeldir.
 *
 * Etiket icin Windows varsayilanina DUSULMEZ: varsayilan genelde fis ya da
 * A4 yazicisidir; etiket oraya giderse rulo bosa harcanir. Etiket yazicisi
 * secilmeden etiket basilmaz.
 */
const YAZICI_ROLLERI = {
  fis: {
    dosya: YAZICI_DOSYA,
    baslik: 'fis yazicisi',
    soru: 'Fisler hangi yazicidan ciksin?',
    kisayol: 'Ctrl+Shift+Y',
    varsayilanaDusebilir: true,
  },
  etiket: {
    dosya: ETIKET_DOSYA,
    baslik: 'etiket yazicisi',
    soru: 'Barkod etiketleri hangi yazicidan ciksin?',
    kisayol: 'Ctrl+Shift+E',
    varsayilanaDusebilir: false,
  },
};

function secimOku(rol) {
  try {
    const ad = readFileSync(YAZICI_ROLLERI[rol].dosya, 'utf8').trim();
    return ad === '' ? null : ad;
  } catch {
    return null;
  }
}

function secimYaz(rol, ad) {
  try {
    writeFileSync(YAZICI_ROLLERI[rol].dosya, ad ?? '', 'utf8');
  } catch {
    // Ayar yazilamiyorsa fis varsayilan yaziciyla devam eder, etiket yeniden sorar.
  }
}

/**
 * Gercek kagida basmayan sahte yazicilar.
 *
 * Bunlara "sessizce" basmak mumkun degildir: Windows dosya kaydetme
 * penceresi acar. Personel bunu "yazdirma ekrani yine geldi" diye gorur ve
 * sorunun yazicida oldugunu anlamaz. Bu yuzden once biz soyluyoruz.
 */
function sahteYaziciMi(ad) {
  return /print to pdf|xps document writer|onenote|fax|pdfcreator|save as pdf/i.test(ad ?? '');
}

function sahteYaziciUyarisi(ad, rol) {
  const { baslik, kisayol } = YAZICI_ROLLERI[rol];
  return (
    `Cikti "${ad}" yazicisina gidiyor; bu gercek bir yazici degil, ` +
    `bu yuzden Windows dosya kaydetme penceresi aciyor. ` +
    `${kisayol} ile ${baslik}ni secin.`
  );
}

/** Sayfayi soru sormadan yaziciya gonderir */
function sessizBas(secenekler, gidecek, tur) {
  return new Promise((cevapla) => {
    pencere.webContents.print(secenekler, (basildi, sebep) => {
      // Basarili ciktiyi da yaziyoruz: "cikmadi" cagrisinda ilk bakilacak
      // yer burasi ve ciktinin HANGI yaziciya gittigi orada yazili olmali.
      gunluk(basildi ? `${tur} basildi -> ${gidecek}` : `${tur} basilamadi (${gidecek}): ${sebep}`);
      cevapla({ ok: basildi, mesaj: basildi ? null : (sebep ?? 'Yazici yanit vermedi') });
    });
  });
}

ipcMain.handle('yazdir', async () => {
  if (!pencere) return { ok: false, mesaj: 'Pencere kapali' };

  const yazicilar = await pencere.webContents.getPrintersAsync();
  const tercih = secimOku('fis');
  let hedef = null;
  if (tercih) {
    hedef = yazicilar.some((yazici) => yazici.name === tercih) ? tercih : null;
    if (!hedef) gunluk(`Secili yazici bulunamadi (${tercih}), varsayilana dusuldu`);
  }

  // Hedef secilmemisse Windows varsayilani kullanilacak; adini bilelim ki
  // gunluge yazabilelim ve sahte yaziciysa uyarabilelim.
  const varsayilan = yazicilar.find((yazici) => yazici.isDefault)?.name ?? null;
  const gidecek = hedef ?? varsayilan;

  if (!gidecek) {
    gunluk('Yazdirilamadi: bu bilgisayarda kurulu yazici yok');
    return { ok: false, mesaj: 'Bu bilgisayarda kurulu yazici yok.' };
  }

  if (sahteYaziciMi(gidecek)) {
    gunluk(`Yazdirma durduruldu: hedef sahte yazici (${gidecek})`);
    return { ok: false, mesaj: sahteYaziciUyarisi(gidecek, 'fis') };
  }

  const secenekler = {
    silent: true,
    printBackground: false,
    margins: { marginType: 'none' },
  };
  if (hedef) secenekler.deviceName = hedef;

  return sessizBas(secenekler, gidecek, 'Fis');
});

/**
 * Barkod etiketi.
 *
 * Kagit boyutu yazicinin varsayilanindan DEGIL, sayfanin istedigi etiket
 * olcusunden gelir: surucude kagit boyutu yanlis birakilmis bir yazici her
 * etiketin arasina bos etiket atar ya da barkodu iki etikete boler.
 */
ipcMain.handle('etiket-yazdir', async (_olay, boyut) => {
  if (!pencere) return { ok: false, mesaj: 'Pencere kapali' };

  const genislikMm = Number(boyut?.genislikMm);
  const yukseklikMm = Number(boyut?.yukseklikMm);
  const gecerli =
    Number.isFinite(genislikMm) && genislikMm >= 10 && genislikMm <= 120 &&
    Number.isFinite(yukseklikMm) && yukseklikMm >= 10 && yukseklikMm <= 300;
  if (!gecerli) {
    gunluk(`Etiket basilmadi: gecersiz olcu ${JSON.stringify(boyut)}`);
    return {
      ok: false,
      mesaj: `Gecersiz etiket olcusu (${boyut?.genislikMm} x ${boyut?.yukseklikMm} mm)`,
    };
  }

  const yazicilar = await pencere.webContents.getPrintersAsync();
  let hedef = secimOku('etiket');
  if (hedef && !yazicilar.some((yazici) => yazici.name === hedef)) {
    gunluk(`Secili etiket yazicisi bulunamadi (${hedef}), yeniden soruluyor`);
    hedef = null;
  }
  if (!hedef) {
    // Ilk etikette ya da yazici sokulmusse: kasiyer yazdirmayi yarida
    // birakmasin, secim burada yapilsin ve ayni istek basilsin.
    hedef = await yaziciSec('etiket');
    if (!hedef) return { ok: false, mesaj: 'Etiket yazıcısı seçilmedi (Ctrl+Shift+E)' };
    if (!pencere) return { ok: false, mesaj: 'Pencere kapali' };
  }

  if (sahteYaziciMi(hedef)) {
    gunluk(`Etiket durduruldu: hedef sahte yazici (${hedef})`);
    return { ok: false, mesaj: sahteYaziciUyarisi(hedef, 'etiket') };
  }

  return sessizBas(
    {
      silent: true,
      deviceName: hedef,
      printBackground: false,
      margins: { marginType: 'none' },
      // Electron sayfa boyutunu mikron olarak ister.
      pageSize: { width: Math.round(genislikMm * 1000), height: Math.round(yukseklikMm * 1000) },
    },
    hedef,
    `Etiket (${genislikMm}x${yukseklikMm} mm)`,
  );
});

/**
 * Yazici secim penceresi (fis: Ctrl+Shift+Y, etiket: Ctrl+Shift+E).
 *
 * Pencere ASENKRON acilir: ayni surec yazarkasa koprusunu de calistiriyor;
 * personel listeye bakarken gelen fis komutu beklememeli.
 *
 * @returns secilen yazicinin adi; "Windows varsayilani" secildiyse '';
 *          vazgecildiyse ya da hic yazici yoksa null
 */
async function yaziciSec(rol) {
  const { baslik, soru, varsayilanaDusebilir } = YAZICI_ROLLERI[rol];
  const yazicilar = await pencere.webContents.getPrintersAsync();
  if (yazicilar.length === 0) {
    void dialog.showMessageBox(pencere, {
      type: 'warning',
      title: `DENOOR — ${baslik}`,
      message: 'Bu bilgisayarda kurulu yazici yok',
      detail: 'Yaziciyi Windows ayarlarindan ekleyip tekrar deneyin.',
      buttons: ['Kapat'],
    });
    return null;
  }

  const secili = secimOku(rol);
  const butonlar = yazicilar.map((yazici) => (yazici.name === secili ? `${yazici.name} ✓` : yazici.name));
  if (varsayilanaDusebilir) butonlar.push('Windows varsayilani');
  butonlar.push('Vazgec');
  const vazgec = butonlar.length - 1;

  let detay = 'Henuz secilmedi.';
  if (secili) detay = `Su an secili: ${secili}`;
  else if (varsayilanaDusebilir) detay = 'Su an Windows varsayilan yazicisi kullaniliyor.';

  const { response: secim } = await dialog.showMessageBox(pencere, {
    type: 'question',
    title: `DENOOR — ${baslik}`,
    message: soru,
    detail: detay,
    buttons: butonlar,
    cancelId: vazgec,
  });

  if (secim === vazgec) return null;
  if (varsayilanaDusebilir && secim === vazgec - 1) {
    secimYaz(rol, '');
    gunluk(`${baslik}: Windows varsayilani`);
    return '';
  }
  const ad = yazicilar[secim].name;
  secimYaz(rol, ad);
  gunluk(`${baslik} secildi: ${ad}`);
  return ad;
}

/** Teknisyen icin: kopru gercekten calisiyor mu, tek bakista gorunsun */
function kopruDurumuGoster() {
  const durum = kopru.durum();
  dialog.showMessageBox(pencere, {
    type: durum.bagli ? 'info' : 'warning',
    title: 'DENOOR — yazarkasa koprusu',
    message: durum.bagli ? 'Kopru calisiyor' : 'Kopru bagli degil',
    detail:
      `Surum      : ${app.getVersion()}\n` +
      `Durum      : ${durum.mesaj}\n` +
      `Sunucu     : ${durum.adres ?? '-'}\n` +
      `Yazarkasa  : ${durum.yazarkasa ?? '-'}\n` +
      `Yazici     : ${durum.yazici ?? '-'}\n` +
      `Son komut  : ${durum.sonKomut ?? '-'}\n` +
      `Son hata   : ${durum.sonHata ?? '-'}\n\n` +
      `Kayit dosyasi:\n${GUNLUK_DOSYA}`,
    buttons: ['Kapat'],
  });
}

/**
 * Otomatik guncelleme.
 *
 * Arayuz zaten sunucudan geliyor; ama bu programin kendisi (kopru,
 * yazdirma) degisince her kasaya gidip kurulum yapmak gerekiyordu. Artik
 * program sunucudaki /guncelleme/ klasorune bakar ve yeni surumu ARKA
 * PLANDA indirir.
 *
 * Kurulum kasiyerin elinden satisi almamali: indirme bitince sorulur;
 * "Kapaninca kur" denirse program kapatildiginda kendiliginden kurulur.
 *
 * Kaynak adres aktif sunucudan turetilir: baska bir sunucuya bagli kurulum
 * guncellemeyi de kendi sunucusundan alir.
 */
const GUNCELLEME_ARALIGI_MS = 6 * 60 * 60 * 1_000;
let guncellemeZamanlayici = null;
let guncellemeSoruldu = false;

function guncellemeyiHazirla() {
  // Gelistirmede (electron .) kurulu surum yoktur; kontrol anlamsiz hata basar.
  if (!app.isPackaged) return;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  // Hatalar yalnizca gunluge: internetsiz kasada ekrana uyari yagmamali.
  autoUpdater.logger = {
    info: (mesaj) => gunluk(`guncelleme: ${mesaj}`),
    warn: (mesaj) => gunluk(`guncelleme uyari: ${mesaj}`),
    error: (mesaj) => gunluk(`guncelleme hata: ${mesaj}`),
    debug: () => undefined,
  };
  autoUpdater.on('update-downloaded', (bilgi) => guncellemeHazir(bilgi.version));
}

function guncellemeBaslat(adres) {
  if (!app.isPackaged || !adres) return;
  autoUpdater.setFeedURL({ provider: 'generic', url: `${adres}/guncelleme/` });
  guncellemeDenetle();
  if (!guncellemeZamanlayici) {
    guncellemeZamanlayici = setInterval(guncellemeDenetle, GUNCELLEME_ARALIGI_MS);
  }
}

function guncellemeDenetle() {
  // Hata logger ile gunluge zaten yazilir; burada yalnizca yutulur.
  Promise.resolve(autoUpdater.checkForUpdates()).catch(() => undefined);
}

function guncellemeHazir(surum) {
  gunluk(`Yeni surum indirildi: ${surum}`);
  // 6 saatlik kontrol ayni surumu yeniden "hazir" bildirir; bir kez sorulur.
  if (guncellemeSoruldu || !pencere) return;
  guncellemeSoruldu = true;

  // Asenkron: soru ekranda dururken kopru fis komutlarini islemeye devam eder.
  void dialog
    .showMessageBox(pencere, {
      type: 'info',
      title: 'DENOOR — guncelleme',
      message: `Yeni surum hazir (${surum})`,
      detail:
        'Satis ortasindaysaniz "Kapaninca kur" deyin; program kapatildiginda ' +
        'kendiliginden kurulur.',
      buttons: ['Simdi yeniden baslat', 'Kapaninca kur'],
      defaultId: 1,
      cancelId: 1,
    })
    .then(({ response }) => {
      if (response === 0) {
        gunluk(`Guncelleme kuruluyor: ${surum}`);
        autoUpdater.quitAndInstall(true, true);
      } else {
        gunluk(`Guncelleme kapanista kurulacak: ${surum}`);
      }
    });
}

async function baslat() {
  pencereAc();

  let adres = adresOku();

  while (true) {
    if (!adres) {
      kurulumGoster();
      return; // gerisini kurulum sayfasindan gelen ipc surdurur
    }

    if (await erisimVarMi(adres)) {
      await baglan(adres);
      return;
    }
    const secim = baglantiHatasi(adres);
    if (secim === 1) {
      // Yanlis adres girilmis olabilir: kurulumdan cikan sunucuya don.
      adresYaz(adresiDuzelt(VARSAYILAN_ADRES));
      adres = adresiDuzelt(VARSAYILAN_ADRES);
    } else if (secim === 2) {
      adres = null;
    } else if (secim === 3) {
      app.quit();
      return;
    }
  }
}

// Kurulum sayfasindan gelen adres denemesi
ipcMain.handle('adres-dene', async (_olay, girdi) => {
  const adres = adresiDuzelt(girdi);
  if (!adres) return { ok: false, mesaj: 'Adres bos olamaz.' };
  if (!(await erisimVarMi(adres))) {
    // Hata mesaji ne oldugunu degil NE YAPILACAGINI soylemeli. En sik iki
    // sebep: ekrandaki ornek adresin oldugu gibi girilmesi ve sunucunun
    // kapali olmasi. Ayni bilgisayarda deneniyorsa cevap her zaman ayni:
    // localhost. Bu yuzden onu acikca yaziyoruz.
    const ayniMakine = /^https?:\/\/(localhost|127\.0\.0\.1)/i.test(adres);
    return {
      ok: false,
      mesaj: ayniMakine
        ? `${adres} adresinde DENOOR yok. Sunucu calisiyor mu?`
        : `${adres} adresinde DENOOR bulunamadi. Sunucu bu bilgisayardaysa `
          + `"localhost" yazin; degilse sunucunun adresini ve ayni agda `
          + `oldugunuzu kontrol edin.`,
    };
  }
  adresYaz(adres);
  await baglan(adres);
  return { ok: true };
});

/**
 * Cihaz anahtarini arayuzden alir.
 *
 * Anahtar, kasa ilk eslestirildiginde tarayicinin hafizasina yaziliyor.
 * Kopru ayni anahtari kullanir: ayri bir kurulum adimi, ikinci bir sifre ya
 * da elle kopyalama YOKTUR. Kasa eslestirilir eslestirilmez kopru de baglanir.
 */
ipcMain.on('kopru-anahtar', (_olay, anahtar) => {
  const yeni = typeof anahtar === 'string' && anahtar.length > 0 ? anahtar : null;
  if (yeni === cihazAnahtari) return;
  cihazAnahtari = yeni;
  gunluk(yeni ? 'Cihaz anahtari alindi, kopru baglaniyor' : 'Cihaz anahtari yok');
  kopru.ayarla(aktifAdres, cihazAnahtari);
});

ipcMain.handle('kopru-durum', () => kopru.durum());

app.whenReady().then(() => {
  gunluk(
    `DENOOR kasa acildi (surum ${app.getVersion()}, kopru ${kopru.kullanilabilir ? 'hazir' : 'YUKLENEMEDI'})`,
  );
  guncellemeyiHazirla();
  // Kiosk modunda personel yanlislikla cikamasin; ama teknisyen icin kapi acik.
  globalShortcut.register('Control+Shift+Q', () => app.quit());
  // Adresi degistirmek gerekirse (sunucu tasindi, IP degisti)
  globalShortcut.register('Control+Shift+A', () => {
    if (pencere) kurulumGoster();
  });
  // Kopru tanisi
  globalShortcut.register('Control+Shift+K', () => {
    if (pencere) kopruDurumuGoster();
  });
  // Tam ekran: yogun saatte butun ekran satis olsun isteyen icin
  globalShortcut.register('F11', () => {
    if (pencere) pencere.setFullScreen(!pencere.isFullScreen());
  });
  // Fis yazicisini degistirmek gerekirse (yeni yazici takildi, varsayilan yanlis)
  globalShortcut.register('Control+Shift+Y', () => {
    if (pencere) void yaziciSec('fis');
  });
  // Etiket yazicisini secmek/degistirmek icin
  globalShortcut.register('Control+Shift+E', () => {
    if (pencere) void yaziciSec('etiket');
  });
  void baslat();
});

app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => {
  kopru.kapat();
  globalShortcut.unregisterAll();
});
