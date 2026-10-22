/**
 * DENOOR — kafedeki bilgisayara URETIM kurulumu.
 *
 * `baslat.bat` gelistirme icindir (Vite dev sunucusu, her acilista derleme).
 * Bu dosya isletmenin gercek kurulumudur: sistem Docker icinde calisir,
 * elektrik gidip gelince kendi kalkar, pencere kapansa bile durmaz.
 *
 * Cift tiklanan dosya `KUR.bat`; o da buraya gelir.
 *
 * Yaptigi is:
 *   1. Docker var mi diye bakar
 *   2. .env yoksa uretir ve sifreleri RASTGELE doldurur
 *   3. imaji derler, veritabani + sunucuyu ayaga kaldirir
 *   4. veritabani bossa baslangic verisini yukler
 *   5. kasalarin baglanacagi ag adresini ekrana yazar
 */
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const COMPOSE_DOSYA = 'infra/docker-compose.prod.yml';
const ENV_DOSYA = join(ROOT, '.env');
const ORNEK_ENV = join(ROOT, '.env.example');
const KONTEYNER_DB = 'denoor-db';
const KONTEYNER_API = 'denoor-api';

const MAVI = '\x1b[36m';
const KIRMIZI = '\x1b[31m';
const YESIL = '\x1b[32m';
const SARI = '\x1b[33m';
const GRI = '\x1b[90m';
const SIFIRLA = '\x1b[0m';

const bilgi = (m) => console.log(`${MAVI}[kurulum]${SIFIRLA} ${m}`);
const hata = (m) => console.error(`${KIRMIZI}[kurulum]${SIFIRLA} ${m}`);
const bekle = (ms) => new Promise((coz) => setTimeout(coz, ms));

function komut(dosya, argumanlar, secenek = {}) {
  return spawnSync(dosya, argumanlar, {
    cwd: ROOT,
    encoding: 'utf8',
    shell: dosya === 'npm',
    ...secenek,
  });
}

/** Docker Compose bu makinede hangi bicimde kurulu? */
function composeBul() {
  if (komut('docker', ['compose', 'version'], { stdio: 'ignore' }).status === 0) {
    return ['docker', ['compose']];
  }
  if (komut('docker-compose', ['--version'], { stdio: 'ignore' }).status === 0) {
    return ['docker-compose', []];
  }
  return null;
}

let compose = null;
function composeCalistir(argumanlar, secenek = {}) {
  const [dosya, onEk] = compose;
  return komut(dosya, [...onEk, '--env-file', '.env', '-f', COMPOSE_DOSYA, ...argumanlar], secenek);
}

/** Parola uretir. Kabuk ve .env ayristirmasini bozan karakterler yoktur. */
function parolaUret(uzunluk = 32) {
  return randomBytes(uzunluk * 2)
    .toString('base64')
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, uzunluk);
}

/** Bu makinenin yerel agdaki IP'si — kasalar bu adrese baglanacak. */
function yerelIp() {
  const adaylar = [];
  for (const [ad, arayuzler] of Object.entries(networkInterfaces())) {
    for (const arayuz of arayuzler ?? []) {
      if (arayuz.family !== 'IPv4' || arayuz.internal) continue;
      // Kabloyu WiFi'a tercih et: mini PC switch'e kabloyla baglanir.
      const kabloMu = /ethernet|eth|lan/i.test(ad);
      adaylar.push({ ip: arayuz.address, oncelik: kabloMu ? 0 : 1 });
    }
  }
  adaylar.sort((a, b) => a.oncelik - b.oncelik);
  return adaylar[0]?.ip ?? null;
}

/**
 * .env hazirlar. Zaten varsa DOKUNULMAZ — isletmenin ayarlari ve yedek
 * parolasi ustune yazilmamali. Yoksa ornekten uretilir ve uc kritik sir
 * rastgele doldurulur; boylece kimse "denoor123" gibi bir parola birakmaz.
 */
function envHazirla() {
  if (existsSync(ENV_DOSYA)) {
    bilgi('.env zaten var, dokunulmuyor');
    const icerik = readFileSync(ENV_DOSYA, 'utf8');
    const eksik = ['POSTGRES_PASSWORD', 'JWT_SECRET', 'BACKUP_PASSPHRASE'].filter((anahtar) =>
      new RegExp(`^\\s*${anahtar}\\s*=\\s*$`, 'm').test(icerik),
    );
    if (eksik.length > 0) {
      hata(`.env icinde bos birakilmis zorunlu alanlar var: ${eksik.join(', ')}`);
      hata('Bunlari doldurmadan sistem baslamaz.');
      return false;
    }
    return true;
  }

  if (!existsSync(ORNEK_ENV)) {
    hata('.env.example bulunamadi; depo eksik indirilmis olabilir.');
    return false;
  }

  bilgi('.env olusturuluyor, sifreler rastgele uretiliyor');
  copyFileSync(ORNEK_ENV, ENV_DOSYA);
  let icerik = readFileSync(ENV_DOSYA, 'utf8');

  const yedekParolasi = parolaUret(40);
  const sirlar = {
    POSTGRES_PASSWORD: parolaUret(32),
    JWT_SECRET: parolaUret(48),
    BACKUP_PASSPHRASE: yedekParolasi,
  };
  for (const [anahtar, deger] of Object.entries(sirlar)) {
    icerik = icerik.replace(new RegExp(`^\\s*${anahtar}\\s*=.*$`, 'm'), `${anahtar}=${deger}`);
  }
  // Uretimde yedek acik olmali; ornek dosyada kapali geliyor.
  icerik = icerik.replace(/^\s*BACKUP_ENABLED\s*=.*$/m, 'BACKUP_ENABLED=true');
  writeFileSync(ENV_DOSYA, icerik, 'utf8');

  console.log('');
  console.log(`${SARI}  ============================================================${SIFIRLA}`);
  console.log(`${SARI}   YEDEK SIFRELEME PAROLASI${SIFIRLA}`);
  console.log('');
  console.log(`   ${yedekParolasi}`);
  console.log('');
  console.log(`${SARI}   Bu parola KAYBOLURSA yedekler bir daha acilamaz.${SIFIRLA}`);
  console.log(`${SARI}   Simdi bir yere yazin: telefon notu, kasa cekmecesi, e-posta.${SIFIRLA}`);
  console.log(`${GRI}   (.env dosyasinda da duruyor ama o dosya bu makinede.${SIFIRLA}`);
  console.log(`${GRI}    Makine bozulursa yedeginiz var ama parolaniz olmaz.)${SIFIRLA}`);
  console.log(`${SARI}  ============================================================${SIFIRLA}`);
  console.log('');
  return true;
}

function sistemiKaldir() {
  bilgi('imaj derleniyor ve sistem baslatiliyor (ilk seferde birkac dakika surer)');
  const sonuc = composeCalistir(['up', '-d', '--build'], { stdio: 'inherit' });
  if (sonuc.status !== 0) {
    hata('sistem baslatilamadi. Yukaridaki mesajlara bakin.');
    return false;
  }
  return true;
}

async function saglikBekle(port) {
  for (let deneme = 0; deneme < 120; deneme += 1) {
    try {
      const cevap = await fetch(`http://127.0.0.1:${port}/api/health`, {
        signal: AbortSignal.timeout(2000),
      });
      if (cevap.ok && (await cevap.json()).status === 'ok') return true;
    } catch {
      // henuz ayakta degil
    }
    await bekle(1000);
  }
  return false;
}

/** Baslangic verisi yalnizca veritabani bombosken yuklenir. */
function gerekirseVeriYukle(pgUser, pgDb) {
  const sayim = komut('docker', [
    'exec', KONTEYNER_DB,
    'psql', '-U', pgUser, '-d', pgDb, '-tAc', 'select count(*) from "User"',
  ]);
  if (sayim.status !== 0 || (sayim.stdout || '').trim() !== '0') {
    bilgi('veritabaninda veri var, baslangic verisi atlandi');
    return true;
  }

  bilgi('veritabani bos, baslangic verisi yukleniyor');
  const sonuc = komut(
    'docker',
    ['exec', KONTEYNER_API, 'node', 'apps/api/dist/prisma/seed.js'],
    { stdio: 'inherit' },
  );
  if (sonuc.status !== 0) {
    hata('baslangic verisi yuklenemedi.');
    return false;
  }
  return true;
}

function envOku() {
  const deger = {};
  if (!existsSync(ENV_DOSYA)) return deger;
  for (const satir of readFileSync(ENV_DOSYA, 'utf8').split(/\r?\n/)) {
    const eslesme = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(satir);
    if (eslesme) deger[eslesme[1]] = eslesme[2].trim().replace(/^["']|["']$/g, '');
  }
  return deger;
}

async function main() {
  console.log('');
  console.log(`${MAVI}  DENOOR${SIFIRLA} - isletme kurulumu`);
  console.log(`${GRI}  Sistem Docker icinde calisir; bu pencereyi kapatsaniz da durmaz.${SIFIRLA}`);
  console.log('');

  if (komut('docker', ['info', '--format', '{{.ServerVersion}}'], { stdio: 'ignore' }).status !== 0) {
    hata("Docker calismiyor. Docker Desktop'i baslatip bu dosyayi tekrar acin.");
    return 1;
  }
  compose = composeBul();
  if (!compose) {
    hata('Docker Compose bulunamadi. Docker Desktop kurulumunu kontrol edin.');
    return 1;
  }

  if (!envHazirla()) return 1;
  if (!sistemiKaldir()) return 1;

  const env = envOku();
  const port = Number(env.API_PORT || 5180);

  bilgi('sunucunun hazir olmasi bekleniyor');
  if (!(await saglikBekle(port))) {
    hata('Sunucu yanit vermedi. `docker logs denoor-api` cikisina bakin.');
    return 1;
  }
  if (!gerekirseVeriYukle(env.POSTGRES_USER || 'denoor', env.POSTGRES_DB || 'denoor')) return 1;

  const ip = yerelIp();
  const adres = ip ? `http://${ip}:${port}` : `http://localhost:${port}`;

  console.log('');
  console.log(`${YESIL}  ============================================================${SIFIRLA}`);
  console.log(`${YESIL}   DENOOR kuruldu ve calisiyor${SIFIRLA}`);
  console.log('');
  console.log(`   Kasa, tablet ve mutfak bu adrese baglanir:`);
  console.log(`${YESIL}   ${adres}${SIFIRLA}`);
  console.log('');
  console.log(`${GRI}   Bu makine kapanmadigi surece sistem calisir; elektrik${SIFIRLA}`);
  console.log(`${GRI}   gidip gelirse konteynerler kendi kalkar.${SIFIRLA}`);
  console.log('');
  console.log(`   Siradaki adimlar:`);
  console.log(`   1. Bu makineye ag ayarlarindan SABIT IP verin (${ip ?? 'orn. 192.168.1.10'})`);
  console.log(`   2. Kasalarda KASA.bat calistirip yukaridaki adresi girin`);
  console.log(`   3. Yonetim > Cihazlar'dan her cihaz icin eslestirme kodu uretin`);
  console.log(`   4. Yedek parolasini bir yere yazdiginizdan emin olun`);
  console.log(`${GRI}   Ayrinti: infra/KURULUM.md${SIFIRLA}`);
  console.log(`${YESIL}  ============================================================${SIFIRLA}`);
  console.log('');
  return 0;
}

process.exit(await main());
