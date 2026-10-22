/**
 * DENOOR — Docker OLMADAN kurulum.
 *
 * `kur.mjs` Docker ister; Docker Desktop kurulumu tek basina yarim saat yer.
 * Bu dosya ayni sistemi Docker'siz kurar: PostgreSQL dogrudan Windows'a
 * kurulur, sunucu Node ile calisir, arayuzu de ayni surec servis eder.
 *
 * Cift tiklanan dosya `KUR-YEREL.bat`; o da buraya gelir.
 *
 * Adimlar:
 *   1. Node ve PostgreSQL var mi (yoksa sessiz kurulum denenir)
 *   2. .env uretilir, sifreler rastgele doldurulur
 *   3. veritabani olusturulur, tablolar kurulur, baslangic verisi yuklenir
 *   4. sunucu baslatilir ve Windows acilisina eklenir
 */
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const API_DIR = join(ROOT, 'apps', 'api');
const ENV_DOSYA = join(ROOT, '.env');
const ORNEK_ENV = join(ROOT, '.env.example');
const GOREV_ADI = 'DENOOR';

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
    shell: dosya === 'npm' || dosya === 'npx',
    ...secenek,
  });
}

function parolaUret(uzunluk = 32) {
  return randomBytes(uzunluk * 2)
    .toString('base64')
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, uzunluk);
}

function yerelIp() {
  const adaylar = [];
  for (const [ad, arayuzler] of Object.entries(networkInterfaces())) {
    for (const arayuz of arayuzler ?? []) {
      if (arayuz.family !== 'IPv4' || arayuz.internal) continue;
      adaylar.push({ ip: arayuz.address, oncelik: /ethernet|eth|lan/i.test(ad) ? 0 : 1 });
    }
  }
  adaylar.sort((a, b) => a.oncelik - b.oncelik);
  return adaylar[0]?.ip ?? null;
}

// ------------------------------------------------------------- PostgreSQL

/** Kurulu PostgreSQL'in bin klasoru; bulunamazsa null. */
function pgBinBul() {
  // PATH uzerinde mi?
  if (komut('psql', ['--version'], { stdio: 'ignore' }).status === 0) return '';

  // Varsayilan kurulum yerleri: C:\Program Files\PostgreSQL\<surum>\bin
  for (const kok of ['C:\\Program Files\\PostgreSQL', 'C:\\Program Files (x86)\\PostgreSQL']) {
    if (!existsSync(kok)) continue;
    const surumler = readdirSync(kok)
      .filter((ad) => /^\d+$/.test(ad))
      .sort((a, b) => Number(b) - Number(a));
    for (const surum of surumler) {
      const bin = join(kok, surum, 'bin');
      if (existsSync(join(bin, 'psql.exe'))) return bin;
    }
  }
  return null;
}

/** USB'ye konmus PostgreSQL kurulum dosyasi (varsa) sessizce kurulur. */
function pgKur(superParola) {
  const adaylar = readdirSync(ROOT).filter((ad) =>
    /^postgresql-.*windows-x64\.exe$/i.test(ad),
  );
  if (adaylar.length === 0) {
    hata('PostgreSQL kurulu degil ve kurulum dosyasi bulunamadi.');
    hata('Yapilacak: https://www.postgresql.org/download/windows/ adresinden');
    hata('"postgresql-16-....-windows-x64.exe" indirin, bu klasore koyun,');
    hata('sonra bu dosyayi tekrar calistirin.');
    hata(`Klasor: ${ROOT}`);
    return false;
  }

  const kurucu = join(ROOT, adaylar[0]);
  bilgi(`PostgreSQL kuruluyor: ${adaylar[0]}`);
  bilgi('bu adim birkac dakika surer, pencereyi kapatmayin');

  const sonuc = komut(kurucu, [
    '--mode', 'unattended',
    '--unattendedmodeui', 'minimal',
    '--superpassword', superParola,
    '--serverport', '5432',
    '--disable-components', 'stackbuilder,pgAdmin',
  ], { stdio: 'inherit', timeout: 15 * 60 * 1000 });

  if (sonuc.status !== 0) {
    hata('PostgreSQL kurulumu basarisiz. Kurulum dosyasini elle calistirmayi deneyin.');
    return false;
  }
  return true;
}

/** Veritabani ve kullanici yoksa olusturur. */
function veritabaniHazirla(bin, superParola, kullanici, parola, veritabani) {
  const psql = bin ? join(bin, 'psql.exe') : 'psql';
  const ortam = { ...process.env, PGPASSWORD: superParola };
  const calistir = (sql) =>
    komut(psql, ['-U', 'postgres', '-h', '127.0.0.1', '-p', '5432', '-tAc', sql], { env: ortam });

  const varMi = calistir(`select 1 from pg_roles where rolname='${kullanici}'`);
  if (varMi.status !== 0) {
    hata('PostgreSQL sunucusuna baglanilamadi.');
    hata((varMi.stderr || '').trim());
    return false;
  }
  if ((varMi.stdout || '').trim() !== '1') {
    bilgi(`veritabani kullanicisi olusturuluyor: ${kullanici}`);
    const olustur = calistir(
      `create role "${kullanici}" with login password '${parola}' createdb`,
    );
    if (olustur.status !== 0) {
      hata((olustur.stderr || '').trim());
      return false;
    }
  }

  const dbVarMi = calistir(`select 1 from pg_database where datname='${veritabani}'`);
  if ((dbVarMi.stdout || '').trim() !== '1') {
    bilgi(`veritabani olusturuluyor: ${veritabani}`);
    const olustur = calistir(`create database "${veritabani}" owner "${kullanici}"`);
    if (olustur.status !== 0) {
      hata((olustur.stderr || '').trim());
      return false;
    }
  }
  return true;
}

// ------------------------------------------------------------- .env

function envOku() {
  const deger = {};
  if (!existsSync(ENV_DOSYA)) return deger;
  for (const satir of readFileSync(ENV_DOSYA, 'utf8').split(/\r?\n/)) {
    const eslesme = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(satir);
    if (eslesme) deger[eslesme[1]] = eslesme[2].trim().replace(/^["']|["']$/g, '');
  }
  return deger;
}

function envYaz(degisiklikler) {
  let icerik = readFileSync(ENV_DOSYA, 'utf8');
  for (const [anahtar, deger] of Object.entries(degisiklikler)) {
    const desen = new RegExp(`^\\s*${anahtar}\\s*=.*$`, 'm');
    if (desen.test(icerik)) icerik = icerik.replace(desen, `${anahtar}=${deger}`);
    else icerik += `\n${anahtar}=${deger}`;
  }
  writeFileSync(ENV_DOSYA, icerik, 'utf8');
}

/** .env hazirlar ve uretilen yedek parolasini doner (yeni olusturulduysa). */
function envHazirla(dbParola) {
  if (existsSync(ENV_DOSYA)) {
    bilgi('.env zaten var, yalnizca veritabani adresi guncelleniyor');
    return null;
  }
  bilgi('.env olusturuluyor, sifreler rastgele uretiliyor');
  copyFileSync(ORNEK_ENV, ENV_DOSYA);

  const yedekParolasi = parolaUret(40);
  envYaz({
    POSTGRES_PASSWORD: dbParola,
    JWT_SECRET: parolaUret(48),
    BACKUP_PASSPHRASE: yedekParolasi,
    BACKUP_ENABLED: 'true',
  });
  return yedekParolasi;
}

// ------------------------------------------------------------- uygulama

function bagimliliklarHazir() {
  if (!existsSync(join(ROOT, 'node_modules', '@nestjs'))) {
    bilgi('paketler kuruluyor (internet gerekir, birkac dakika surer)');
    if (komut('npm', ['install'], { stdio: 'inherit' }).status !== 0) {
      hata('npm install basarisiz. Internet baglantisini kontrol edin.');
      return false;
    }
  }
  const derlenmis = [
    join(ROOT, 'packages', 'shared', 'dist', 'index.js'),
    join(ROOT, 'packages', 'okc', 'dist', 'index.js'),
    join(API_DIR, 'dist', 'src', 'main.js'),
    join(ROOT, 'apps', 'pos', 'dist', 'index.html'),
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

function tablolariKur(databaseUrl) {
  bilgi('tablolar kuruluyor');
  const sonuc = komut(
    process.execPath,
    [join(ROOT, 'node_modules', 'prisma', 'build', 'index.js'), 'migrate', 'deploy'],
    { cwd: API_DIR, env: { ...process.env, DATABASE_URL: databaseUrl }, stdio: 'inherit' },
  );
  return sonuc.status === 0;
}

function gerekirseVeriYukle(databaseUrl) {
  const sayim = komut(
    process.execPath,
    ['-e', `const{PrismaClient}=require('@prisma/client');new PrismaClient().user.count().then(n=>{console.log(n);process.exit(0)}).catch(()=>process.exit(1))`],
    { cwd: API_DIR, env: { ...process.env, DATABASE_URL: databaseUrl } },
  );
  if (sayim.status === 0 && (sayim.stdout || '').trim() !== '0') {
    bilgi('veritabaninda veri var, baslangic verisi atlandi');
    return true;
  }
  bilgi('baslangic verisi yukleniyor');
  const sonuc = komut(process.execPath, [join(API_DIR, 'dist', 'prisma', 'seed.js')], {
    cwd: API_DIR,
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: 'inherit',
  });
  return sonuc.status === 0;
}

/**
 * Sunucuyu Windows acilisinda kendiliginden baslatir.
 * Docker'in `restart: always` karsiligi: elektrik gidip gelince sistem doner.
 */
function acilisaEkle() {
  const komutSatiri = `"${process.execPath}" "${join(API_DIR, 'dist', 'src', 'main.js')}"`;
  komut('schtasks', ['/delete', '/tn', GOREV_ADI, '/f'], { stdio: 'ignore' });
  const sonuc = komut('schtasks', [
    '/create', '/tn', GOREV_ADI,
    '/tr', komutSatiri,
    '/sc', 'onstart',
    '/ru', 'SYSTEM',
    '/rl', 'HIGHEST',
    '/f',
  ]);
  if (sonuc.status !== 0) {
    hata('Otomatik baslatma eklenemedi (yonetici olarak calistirmak gerekebilir).');
    hata('Sistem yine de calisir; bilgisayar yeniden baslarsa elle acmalisiniz.');
    return false;
  }
  bilgi('bilgisayar acilisinda kendiliginden baslayacak');
  return true;
}

function sunucuBaslat(databaseUrl) {
  const cocuk = spawn(process.execPath, [join(API_DIR, 'dist', 'src', 'main.js')], {
    cwd: API_DIR,
    env: { ...process.env, DATABASE_URL: databaseUrl, NODE_ENV: 'production' },
    detached: true,
    stdio: 'ignore',
  });
  cocuk.unref();
}

async function saglikBekle(port) {
  for (let deneme = 0; deneme < 90; deneme += 1) {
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

// ------------------------------------------------------------- akis

async function main() {
  console.log('');
  console.log(`${MAVI}  DENOOR${SIFIRLA} - kurulum (Docker'siz)`);
  console.log(`${GRI}  PostgreSQL dogrudan bu bilgisayara kurulur.${SIFIRLA}`);
  console.log('');

  if (!existsSync(ORNEK_ENV)) {
    hata('.env.example bulunamadi; proje klasoru eksik kopyalanmis.');
    return 1;
  }

  // 1) PostgreSQL
  let bin = pgBinBul();
  const superParola = parolaUret(24);
  if (bin === null) {
    if (!pgKur(superParola)) return 1;
    bin = pgBinBul();
    if (bin === null) {
      hata('PostgreSQL kuruldu ama bulunamadi. Bilgisayari yeniden baslatip tekrar deneyin.');
      return 1;
    }
  } else {
    bilgi('PostgreSQL zaten kurulu');
  }

  // 2) .env
  const mevcut = envOku();
  const dbParola = mevcut.POSTGRES_PASSWORD || parolaUret(32);
  const yedekParolasi = envHazirla(dbParola);

  const kullanici = mevcut.POSTGRES_USER || 'denoor';
  const veritabani = mevcut.POSTGRES_DB || 'denoor';
  const databaseUrl = `postgresql://${kullanici}:${dbParola}@127.0.0.1:5432/${veritabani}?schema=public`;
  envYaz({ DATABASE_URL: databaseUrl, BACKUP_DATABASE_URL: databaseUrl });

  // PostgreSQL yeni kurulduysa superuser parolasi bizde; kurulu geldiyse
  // veritabani zaten vardir ve bu adim atlanabilir.
  if (!veritabaniHazirla(bin, superParola, kullanici, dbParola, veritabani)) {
    hata('Veritabani hazirlanamadi.');
    hata('PostgreSQL onceden kuruluysa "postgres" parolasini bilmemiz gerekir;');
    hata('bu durumda veritabanini elle olusturup .env icindeki DATABASE_URL satirini duzeltin.');
    return 1;
  }

  // 3) uygulama
  if (!bagimliliklarHazir()) return 1;
  if (!tablolariKur(databaseUrl)) return 1;
  if (!gerekirseVeriYukle(databaseUrl)) return 1;

  // 4) calistir
  const port = Number(mevcut.API_PORT || 5180);
  envYaz({ WEB_DIST: join(ROOT, 'apps', 'pos', 'dist') });
  bilgi('sunucu baslatiliyor');
  sunucuBaslat(databaseUrl);
  if (!(await saglikBekle(port))) {
    hata('Sunucu yanit vermedi.');
    return 1;
  }
  acilisaEkle();

  if (yedekParolasi) {
    console.log('');
    console.log(`${SARI}  ============================================================${SIFIRLA}`);
    console.log(`${SARI}   YEDEK SIFRELEME PAROLASI${SIFIRLA}`);
    console.log('');
    console.log(`   ${yedekParolasi}`);
    console.log('');
    console.log(`${SARI}   KAYBOLURSA yedekler bir daha acilamaz. Simdi bir yere yazin.${SIFIRLA}`);
    console.log(`${SARI}  ============================================================${SIFIRLA}`);
  }

  const ip = yerelIp();
  const adres = ip ? `http://${ip}:${port}` : `http://localhost:${port}`;
  console.log('');
  console.log(`${YESIL}  ============================================================${SIFIRLA}`);
  console.log(`${YESIL}   DENOOR kuruldu ve calisiyor${SIFIRLA}`);
  console.log('');
  console.log(`   Kasa, tablet ve mutfak bu adrese baglanir:`);
  console.log(`${YESIL}   ${adres}${SIFIRLA}`);
  console.log('');
  console.log(`   1. Bu bilgisayara ag ayarlarindan SABIT IP verin`);
  console.log(`   2. Kasalarda KASA.bat calistirip bu adresi girin`);
  console.log(`   3. Eslestirme kodlari: KAFE01 MAGAZA01 TABLET01 MUTFAK01 YONETIM01`);
  console.log(`${YESIL}  ============================================================${SIFIRLA}`);
  console.log('');
  return 0;
}

process.exit(await main());
