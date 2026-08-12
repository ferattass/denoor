/**
 * Yedekten geri yukleme.
 *
 * Sifreli yedegi acar ve veritabanina geri yazar. VARSAYILAN OLARAK MEVCUT
 * VERIYI SILER (pg_restore --clean), bu yuzden onay bayragi ister.
 *
 * Kullanim:
 *   node --env-file=.env scripts/restore.mjs                      # yedekleri listeler
 *   node --env-file=.env scripts/restore.mjs <dosya> --yes        # geri yukler
 *   node --env-file=.env scripts/restore.mjs <dosya> --to-file x  # sadece cozer
 *
 * Ayni parola (BACKUP_PASSPHRASE) olmadan yedek acilamaz.
 */
import { spawn } from 'node:child_process';
import { readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { decryptFile } from '../dist/src/backup/backup.crypto.js';

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const option = (name) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 ? args[index + 1] : undefined;
};
/** Bayrak olmayan ilk deger: geri yuklenecek dosya (--to-file'in degeri sayilmaz) */
const target = (() => {
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === '--to-file') {
      index += 1;
      continue;
    }
    if (!args[index].startsWith('--')) return args[index];
  }
  return undefined;
})();

const dir = resolve(process.env.BACKUP_DIR ?? './infra/backups');
const passphrase = process.env.BACKUP_PASSPHRASE;
const databaseUrl = process.env.BACKUP_DATABASE_URL ?? process.env.DATABASE_URL;

function fail(message) {
  console.error(`\n  HATA: ${message}\n`);
  process.exit(1);
}

async function listBackups() {
  let names = [];
  try {
    names = (await readdir(dir)).filter((name) => name.endsWith('.dump.enc')).sort().reverse();
  } catch {
    fail(`Yedek klasoru okunamadi: ${dir}`);
  }
  if (names.length === 0) fail(`${dir} icinde yedek yok`);

  console.log(`\n  Yedekler (${dir}):\n`);
  for (const name of names) {
    const info = await stat(join(dir, name));
    console.log(`    ${name}  ${(info.size / 1024 / 1024).toFixed(1)} MB  ${info.mtime.toLocaleString('tr-TR')}`);
  }
  console.log(`\n  Geri yuklemek icin:  node --env-file=.env scripts/restore.mjs ${names[0]} --yes\n`);
}

function run(command, commandArgs) {
  return new Promise((done, reject) => {
    const child = spawn(command, commandArgs, { stdio: ['ignore', 'inherit', 'inherit'] });
    child.on('error', (error) => reject(new Error(`"${command}" calistirilamadi: ${error.message}`)));
    child.on('close', (code) => (code === 0 ? done() : reject(new Error(`${command} hata verdi (${code})`))));
  });
}

async function main() {
  if (!target) {
    await listBackups();
    return;
  }
  if (!passphrase) fail('BACKUP_PASSPHRASE tanimli degil; yedek acilamaz');

  const source = target.includes('/') || target.includes('\\') ? resolve(target) : join(dir, target);
  await stat(source).catch(() => fail(`Yedek bulunamadi: ${source}`));

  const plain = option('to-file') ? resolve(option('to-file')) : join(tmpdir(), `denoor-restore-${process.pid}.dump`);
  console.log(`\n  Cozuluyor: ${source}`);
  try {
    await decryptFile(source, plain, passphrase);
  } catch (error) {
    await rm(plain, { force: true });
    fail(`Yedek acilamadi (parola yanlis veya dosya bozuk): ${error.message}`);
  }
  console.log(`  Cozuldu:   ${plain}`);

  if (option('to-file')) {
    console.log('\n  Yalnizca cozuldu, veritabanina dokunulmadi.\n');
    return;
  }

  if (!flag('yes')) {
    await rm(plain, { force: true });
    fail('Bu islem mevcut veritabaninin uzerine yazar. Onaylamak icin --yes ekleyin');
  }
  if (!databaseUrl) fail('DATABASE_URL tanimli degil');

  console.log('  Geri yukleniyor (mevcut tablolar silinip yazilacak)...\n');
  try {
    const command = (process.env.BACKUP_PGRESTORE ?? 'pg_restore').split(' ').filter(Boolean);
    await run(command[0], [
      ...command.slice(1),
      '--clean',
      '--if-exists',
      '--no-owner',
      '--no-privileges',
      `--dbname=${databaseUrl}`,
      plain,
    ]);
  } finally {
    if (!option('to-file')) await rm(plain, { force: true });
  }

  console.log('\n  Geri yukleme tamam. Sunucuyu yeniden baslatin.\n');
}

main().catch((error) => fail(error.message));
