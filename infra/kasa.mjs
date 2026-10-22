/**
 * DENOOR — kasa/tablet cihazini POS ekranina baglar.
 *
 * Kasa bilgisayarina program KURULMAZ: ekranin tamami tarayicidan gelir.
 * Bu dosya tarayiciyi "kiosk" modunda acar — adres cubugu, sekmeler ve
 * menuler gorunmez, personel yanlislikla baska yere gidemez.
 *
 * Ilk calistirmada sunucunun adresi sorulur ve `infra/kasa-adresi.txt`
 * dosyasina yazilir; sonraki acilislarda dogrudan baglanir.
 *
 * Cift tiklanan dosya `KASA.bat`; o da buraya gelir.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline/promises';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ADRES_DOSYA = join(ROOT, 'infra', 'kasa-adresi.txt');

const MAVI = '\x1b[36m';
const KIRMIZI = '\x1b[31m';
const YESIL = '\x1b[32m';
const GRI = '\x1b[90m';
const SIFIRLA = '\x1b[0m';

const bilgi = (m) => console.log(`${MAVI}[kasa]${SIFIRLA} ${m}`);
const hata = (m) => console.error(`${KIRMIZI}[kasa]${SIFIRLA} ${m}`);

/** Kurulu tarayicilardan ilk bulunani; kiosk modu ucunde de ayni. */
const TARAYICILAR = [
  ['Chrome', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'],
  ['Chrome', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'],
  ['Edge', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'],
  ['Edge', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'],
];

function tarayiciBul() {
  for (const [ad, yol] of TARAYICILAR) {
    if (existsSync(yol)) return { ad, yol };
  }
  return null;
}

/** "192.168.1.10" -> "http://192.168.1.10:5180" */
function adresiDuzelt(girdi) {
  let adres = girdi.trim().replace(/\/+$/, '');
  if (adres === '') return null;
  if (!/^https?:\/\//i.test(adres)) adres = `http://${adres}`;
  // Port yazilmamissa varsayilani ekle (https ise dokunma: tunel arkasindadir)
  if (/^http:\/\/[^/:]+$/i.test(adres)) adres = `${adres}:5180`;
  return adres;
}

async function adresSor() {
  console.log('');
  console.log('  Sunucunun adresi nedir?');
  console.log(`${GRI}  Kafedeki bilgisayarda KUR.bat calistirdiginizda ekrana yazilmisti.${SIFIRLA}`);
  console.log(`${GRI}  Ornek: 192.168.1.10${SIFIRLA}`);
  console.log('');
  const okuyucu = createInterface({ input: process.stdin, output: process.stdout });
  const cevap = await okuyucu.question('  Adres: ');
  okuyucu.close();
  return adresiDuzelt(cevap);
}

/** Sunucu gercekten orada mi? Yanlis adresle kiosk acmak personeli bogar. */
async function erisimVarMi(adres) {
  try {
    const cevap = await fetch(`${adres}/api/health`, { signal: AbortSignal.timeout(4000) });
    return cevap.ok;
  } catch {
    return false;
  }
}

async function main() {
  console.log('');
  console.log(`${MAVI}  DENOOR${SIFIRLA} - kasa ekrani`);
  console.log('');

  let adres = existsSync(ADRES_DOSYA) ? adresiDuzelt(readFileSync(ADRES_DOSYA, 'utf8')) : null;

  if (adres && !(await erisimVarMi(adres))) {
    hata(`Kayitli adrese ulasilamadi: ${adres}`);
    hata('Sunucu kapali olabilir ya da adres degismis olabilir.');
    adres = null;
  }

  while (!adres) {
    const aday = await adresSor();
    if (!aday) continue;
    bilgi(`deneniyor: ${aday}`);
    if (await erisimVarMi(aday)) {
      adres = aday;
      writeFileSync(ADRES_DOSYA, adres, 'utf8');
      bilgi('adres kaydedildi, bir daha sorulmayacak');
    } else {
      hata('Bu adreste DENOOR bulunamadi.');
      hata('Ayni WiFi/ag uzerinde misiniz? Sunucu acik mi?');
    }
  }

  const tarayici = tarayiciBul();
  if (!tarayici) {
    hata('Chrome ya da Edge bulunamadi.');
    hata(`Tarayicidan su adresi elle acabilirsiniz: ${adres}`);
    return 1;
  }

  console.log('');
  console.log(`${YESIL}  ${tarayici.ad} tam ekran aciliyor: ${adres}${SIFIRLA}`);
  console.log(`${GRI}  Kapatmak icin: Alt+F4${SIFIRLA}`);
  console.log('');

  // --kiosk: adres cubugu ve sekmeler yok.
  // --user-data-dir: cihaz anahtari bu profilde durur; personel baska
  //   pencerede gezinse bile kasa oturumu etkilenmez.
  spawn(
    tarayici.yol,
    [
      '--kiosk',
      '--no-first-run',
      '--disable-features=TranslateUI',
      `--user-data-dir=${join(ROOT, 'infra', 'kasa-profili')}`,
      adres,
    ],
    { detached: true, stdio: 'ignore' },
  ).unref();

  return 0;
}

process.exit(await main());
