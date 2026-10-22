/**
 * DENOOR — tek pencereden baslatma.
 *
 * Bu pencere acikken sistem calisir: veritabani (Docker), sunucu ve arayuz.
 * Pencere kapaninca ya da Ctrl+C ile ucu birlikte durur; yarim calisan bir
 * sistem birakilmaz. Ilk calistirmada eksik olan ne varsa tamamlanir:
 * paketler kurulur, derlenir, tablolar olusturulur ve veritabani bossa
 * baslangic verisi yuklenir.
 *
 * Cift tiklanan dosya `baslat.bat`; o da buraya gelir.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createConnection } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const API_DIR = join(ROOT, 'apps', 'api');
const POS_DIR = join(ROOT, 'apps', 'pos');
const COMPOSE_DOSYA = 'infra/docker-compose.yml';
const KONTEYNER = 'denoor-db';
/** Arayuz portu vite.config.ts icinde sabittir. */
const WEB_PORT = 5190;

const MAVI = '\x1b[36m';
const KIRMIZI = '\x1b[31m';
const YESIL = '\x1b[32m';
const MOR = '\x1b[35m';
const GRI = '\x1b[90m';
const SIFIRLA = '\x1b[0m';

const bilgi = (mesaj) => console.log(`${MAVI}[denoor]${SIFIRLA} ${mesaj}`);
const hata = (mesaj) => console.error(`${KIRMIZI}[denoor]${SIFIRLA} ${mesaj}`);
const bekle = (ms) => new Promise((coz) => setTimeout(coz, ms));

/** .env dosyasini okur; yoksa bos doner. */
function envOku(dosya) {
  const deger = {};
  if (!existsSync(dosya)) return deger;
  for (const satir of readFileSync(dosya, 'utf8').split(/\r?\n/)) {
    const eslesme = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(satir);
    if (eslesme) deger[eslesme[1]] = eslesme[2].trim().replace(/^["']|["']$/g, '');
  }
  return deger;
}

const env = envOku(join(ROOT, '.env'));
const API_PORT = Number(env.API_PORT || 5180);
const PG_USER = env.POSTGRES_USER || 'denoor';
const PG_DB = env.POSTGRES_DB || 'denoor';

/** Kisa suren yardimci komutlar. `npm` bir .cmd oldugu icin kabuk ister. */
function komut(dosya, argumanlar, secenek = {}) {
  return spawnSync(dosya, argumanlar, {
    cwd: ROOT,
    encoding: 'utf8',
    shell: dosya === 'npm',
    ...secenek,
  });
}

/** Port dinleniyor mu — sistem zaten acik mi diye bakmak icin. */
function portDolu(port) {
  return new Promise((coz) => {
    const baglanti = createConnection({ host: '127.0.0.1', port });
    const bitir = (sonuc) => {
      baglanti.destroy();
      coz(sonuc);
    };
    baglanti.setTimeout(1000);
    baglanti.on('connect', () => bitir(true));
    baglanti.on('timeout', () => bitir(false));
    baglanti.on('error', () => bitir(false));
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

// ---------------------------------------------------------------- kapanis

const cocuklar = new Map();
let kapaniyor = false;

/**
 * Her cikis yolu buraya gelir: Ctrl+C, pencerenin kapatilmasi (Windows bunu
 * SIGHUP olarak gonderir) ya da cocuklardan birinin olmesi.
 */
function kapat(kod) {
  if (kapaniyor) return;
  kapaniyor = true;
  console.log('');
  bilgi('kapatiliyor...');

  for (const [ad, cocuk] of cocuklar) {
    if (cocuk.exitCode !== null || cocuk.signalCode !== null) continue;
    bilgi(`${ad} durduruluyor`);
    // /T alt sureclerle birlikte kapatir (vite'in esbuild sureci gibi).
    komut('taskkill', ['/PID', String(cocuk.pid), '/T', '/F'], { stdio: 'ignore' });
  }

  if (compose) {
    bilgi('veritabani durduruluyor');
    // `stop` konteyneri ve veriyi birakir, yalnizca durdurur: sonraki acilis hizli olur.
    composeCalistir(['stop', '-t', '5', 'db'], { stdio: 'ignore' });
  }

  bilgi('sistem kapandi.');
  process.exit(kod);
}

for (const sinyal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) {
  process.on(sinyal, () => kapat(0));
}
process.on('exit', () => kapat(0));

// ---------------------------------------------------------------- adimlar

/** Cocuk sureclerin ciktisini etiketleyerek tek pencereye doker. */
function ciktiBagla(cocuk, etiket, renk) {
  const yaz = (akis, veri) => {
    for (const satir of veri.toString().split(/\r?\n/)) {
      if (satir.trim() !== '') akis.write(`${renk}[${etiket}]${SIFIRLA} ${satir}\n`);
    }
  };
  cocuk.stdout?.on('data', (veri) => yaz(process.stdout, veri));
  cocuk.stderr?.on('data', (veri) => yaz(process.stderr, veri));
}

async function veritabaniAc() {
  bilgi('veritabani baslatiliyor');
  const sonuc = composeCalistir(['up', '-d', 'db']);
  if (sonuc.status !== 0) {
    hata('veritabani baslatilamadi:');
    hata((sonuc.stderr || sonuc.stdout || '').trim());
    return false;
  }

  // Healthcheck 10 saniyede bir kostugu icin dogrudan pg_isready sorulur.
  for (let deneme = 0; deneme < 90; deneme += 1) {
    const hazir = komut(
      'docker',
      ['exec', KONTEYNER, 'pg_isready', '-U', PG_USER, '-d', PG_DB, '-q'],
      { stdio: 'ignore' },
    );
    if (hazir.status === 0) {
      bilgi(`veritabani hazir ${GRI}(${KONTEYNER})${SIFIRLA}`);
      return true;
    }
    await bekle(1000);
  }
  hata('veritabani 90 saniyede hazir olmadi. `docker logs denoor-db` cikisina bakin.');
  return false;
}

function kurulumTamamla() {
  if (!existsSync(join(ROOT, 'node_modules', '@nestjs'))) {
    bilgi('paketler kuruluyor (ilk calistirma, birkac dakika surebilir)');
    if (komut('npm', ['install'], { stdio: 'inherit' }).status !== 0) {
      hata('npm install basarisiz.');
      return false;
    }
  }

  const derlenmis = [
    join(ROOT, 'packages', 'shared', 'dist', 'index.js'),
    join(ROOT, 'packages', 'okc', 'dist', 'index.js'),
    join(API_DIR, 'dist', 'src', 'main.js'),
    join(API_DIR, 'dist', 'prisma', 'seed.js'),
  ];
  if (!derlenmis.every(existsSync)) {
    bilgi('paketler derleniyor');
    if (komut('npm', ['run', 'build'], { stdio: 'inherit' }).status !== 0) {
      hata('derleme basarisiz.');
      return false;
    }
  }
  return true;
}

function tablolariGuncelle() {
  bilgi('veritabani semasi guncelleniyor');
  const sonuc = komut(
    process.execPath,
    [join(ROOT, 'node_modules', 'prisma', 'build', 'index.js'), 'migrate', 'deploy'],
    { cwd: API_DIR, env: { ...process.env, DATABASE_URL: env.DATABASE_URL ?? process.env.DATABASE_URL } },
  );
  if (sonuc.status !== 0) {
    hata('migration uygulanamadi:');
    hata((sonuc.stderr || sonuc.stdout || '').trim());
    return false;
  }
  return true;
}

/**
 * Baslangic verisi yalnizca veritabani bombosken yuklenir. Seed idempotent
 * olsa da PIN'leri ve urunleri sifirlar; isletmenin panelden yaptigi
 * duzenlemeler her acilista geri alinmasin.
 */
function gerekirseVeriYukle() {
  const sayim = komut('docker', [
    'exec', KONTEYNER,
    'psql', '-U', PG_USER, '-d', PG_DB, '-tAc', 'select count(*) from "User"',
  ]);
  if (sayim.status !== 0 || (sayim.stdout || '').trim() !== '0') return true;

  bilgi('veritabani bos, baslangic verisi yukleniyor');
  const sonuc = komut(process.execPath, [join(API_DIR, 'dist', 'prisma', 'seed.js')], {
    cwd: API_DIR,
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: env.DATABASE_URL ?? process.env.DATABASE_URL },
  });
  if (sonuc.status !== 0) {
    hata('baslangic verisi yuklenemedi.');
    return false;
  }
  return true;
}

function servisleriBaslat() {
  const sunucu = spawn(
    process.execPath,
    ['--env-file-if-exists=.env', '--enable-source-maps', join('dist', 'src', 'main.js')],
    { cwd: API_DIR },
  );
  ciktiBagla(sunucu, 'sunucu', YESIL);
  cocuklar.set('sunucu', sunucu);

  const arayuz = spawn(process.execPath, [join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js')], {
    cwd: POS_DIR,
  });
  ciktiBagla(arayuz, 'arayuz', MOR);
  cocuklar.set('arayuz', arayuz);

  for (const [ad, cocuk] of cocuklar) {
    cocuk.on('exit', (kod) => {
      if (kapaniyor) return;
      hata(`${ad} beklenmedik sekilde kapandi (kod ${kod}). Sistem durduruluyor.`);
      kapat(1);
    });
    cocuk.on('error', (sebep) => {
      if (kapaniyor) return;
      hata(`${ad} baslatilamadi: ${sebep.message}`);
      kapat(1);
    });
  }
}

async function saglikBekle() {
  for (let deneme = 0; deneme < 60; deneme += 1) {
    if (kapaniyor) return false;
    try {
      const cevap = await fetch(`http://127.0.0.1:${API_PORT}/api/health`, {
        signal: AbortSignal.timeout(2000),
      });
      if (cevap.ok) {
        const govde = await cevap.json();
        if (govde.status === 'ok') return true;
      }
    } catch {
      // henuz ayakta degil
    }
    await bekle(1000);
  }
  return false;
}

function tarayiciAc(adres) {
  // `start` bir kabuk komutu; cmd uzerinden cagrilir ve pencereye baglanmaz.
  spawn('cmd', ['/c', 'start', '', adres], { detached: true, stdio: 'ignore' }).unref();
}

// ---------------------------------------------------------------- akis

async function main() {
  console.log('');
  console.log(`${MAVI}  DENOOR${SIFIRLA} - kafe + magaza yonetim sistemi`);
  console.log(`${GRI}  Bu pencere acik kaldigi surece sistem calisir.${SIFIRLA}`);
  console.log('');

  if (komut('docker', ['info', '--format', '{{.ServerVersion}}'], { stdio: 'ignore' }).status !== 0) {
    hata('Docker calismiyor. Docker Desktop\'i baslatip bu dosyayi tekrar acin.');
    return 1;
  }

  compose = composeBul();
  if (!compose) {
    hata('Docker Compose bulunamadi. Docker Desktop kurulumunu kontrol edin.');
    return 1;
  }

  for (const port of [API_PORT, WEB_PORT]) {
    if (await portDolu(port)) {
      hata(`Port ${port} kullanimda — DENOOR zaten acik gorunuyor.`);
      hata('Once digerini kapatin, sonra bu dosyayi tekrar acin.');
      return 1;
    }
  }

  if (!(await veritabaniAc())) return 1;
  if (!kurulumTamamla()) return 1;
  if (!tablolariGuncelle()) return 1;
  if (!gerekirseVeriYukle()) return 1;

  servisleriBaslat();

  if (!(await saglikBekle())) {
    hata('Sunucu yanit vermedi. Yukaridaki [sunucu] satirlarina bakin.');
    return 1;
  }

  const adres = `http://localhost:${WEB_PORT}`;
  console.log('');
  console.log(`${YESIL}  ============================================${SIFIRLA}`);
  console.log(`${YESIL}   DENOOR calisiyor${SIFIRLA}`);
  console.log(`   Arayuz  : ${adres}`);
  console.log(`   Sunucu  : http://localhost:${API_PORT}/api`);
  console.log(`${GRI}   Ayni WiFi'daki kasa/tablet icin yukaridaki${SIFIRLA}`);
  console.log(`${GRI}   [arayuz] Network adresini kullanin.${SIFIRLA}`);
  console.log(`${GRI}   Kapatmak icin bu pencereyi kapatin (ya da Ctrl+C).${SIFIRLA}`);
  console.log(`${YESIL}  ============================================${SIFIRLA}`);
  console.log('');
  tarayiciAc(adres);
  return null; // cocuklar calistigi surece burada kalinir
}

const kod = await main();
if (kod !== null) kapat(kod);
