/**
 * Sunucu erisim bilgileri — TEK KAYNAK.
 *
 * Bilgiler `.env.deploy` dosyasindan okunur. O dosya `.gitignore` icindedir
 * (`.env.*` kurali), yani depoya girmez. Sebep basit: bu bilgilerle sunucuya
 * root olarak baglanilir; depo GitHub'a gonderildiginde sifre de gider ve
 * geri alinamaz — silsen bile gecmiste kalir.
 *
 * Yeni bir kurulum icin `.env.deploy` soyle olmali:
 *
 *   DEPLOY_HOST=1.2.3.4
 *   DEPLOY_USER=root
 *   DEPLOY_PASSWORD=...
 *
 * Ortam degiskeni de kullanilabilir; CI/CD'de dosya yerine onlar tanimlanir.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const KOK = dirname(fileURLToPath(import.meta.url));
const DOSYA = join(KOK, '.env.deploy');

function dosyadanOku() {
  if (!existsSync(DOSYA)) return {};
  const satirlar = readFileSync(DOSYA, 'utf8').split('\n');
  const deger = {};
  for (const satir of satirlar) {
    const temiz = satir.trim();
    if (temiz === '' || temiz.startsWith('#')) continue;
    const ayrac = temiz.indexOf('=');
    if (ayrac < 0) continue;
    deger[temiz.slice(0, ayrac).trim()] = temiz
      .slice(ayrac + 1)
      .trim()
      .replace(/^["']|["']$/g, '');
  }
  return deger;
}

/**
 * SSH baglanti bilgileri.
 *
 * Eksikse ACIK bir hata verir: sessizce bos parolayla baglanmaya calisip
 * "baglanti reddedildi" demek, sorunu bulmayi zorlastirir.
 */
export function sunucu() {
  const dosya = dosyadanOku();
  const host = process.env.DEPLOY_HOST ?? dosya.DEPLOY_HOST;
  const username = process.env.DEPLOY_USER ?? dosya.DEPLOY_USER;
  const password = process.env.DEPLOY_PASSWORD ?? dosya.DEPLOY_PASSWORD;

  const eksik = [
    ['DEPLOY_HOST', host],
    ['DEPLOY_USER', username],
    ['DEPLOY_PASSWORD', password],
  ]
    .filter(([, deger]) => !deger)
    .map(([ad]) => ad);

  if (eksik.length > 0) {
    throw new Error(
      `Sunucu bilgileri eksik: ${eksik.join(', ')}.\n` +
        `Proje kokune .env.deploy dosyasi olusturun:\n` +
        `  DEPLOY_HOST=...\n  DEPLOY_USER=root\n  DEPLOY_PASSWORD=...\n` +
        `(Bu dosya .gitignore icindedir, depoya girmez.)`,
    );
  }

  return { host, username, password };
}

/**
 * Uretim sunucusunun .env icerigi icin gereken sirlar.
 *
 * Bunlar da `.env.deploy` icinde durur. Onceden `deploy.mjs` dosyasinin
 * icine gomuluydu: veritabani parolasi, JWT anahtari, panel parolasi ve
 * yedek sifresi. Depoya bir kere girerlerse gecmisten silinemezler ve o
 * anahtarla alinmis butun yedekler acilabilir hale gelir.
 */
export function uretimSirlari() {
  const dosya = dosyadanOku();
  const oku = (ad) => process.env[ad] ?? dosya[ad];

  const gerekli = [
    'POSTGRES_USER',
    'POSTGRES_PASSWORD',
    'POSTGRES_DB',
    'JWT_SECRET',
    'SEED_PLATFORM_EMAIL',
    'SEED_PLATFORM_PASSWORD',
    'BACKUP_PASSPHRASE',
  ];
  const deger = {};
  const eksik = [];
  for (const ad of gerekli) {
    const v = oku(ad);
    if (!v) eksik.push(ad);
    deger[ad] = v;
  }
  if (eksik.length > 0) {
    throw new Error(
      `Uretim ayarlari eksik: ${eksik.join(', ')}.
` +
        `.env.deploy dosyasina ekleyin (bu dosya .gitignore icindedir).`,
    );
  }
  return deger;
}
