/**
 * DE NooR menusunu canli sunucuya aktarir.
 *
 *   node deploy-menu.mjs --dry    -> hicbir sey yazmadan ozet verir
 *   node deploy-menu.mjs          -> eski kafe menusunu temizler, yeni menuyu yazar
 *
 * Sunucu bilgileri .env dosyasindan okunur (DEPLOY_SSH_HOST / USER / PASSWORD).
 */
import { readFileSync } from 'node:fs';
import { NodeSSH } from 'node-ssh';

/** .env dosyasini okur; ortam degiskeni zaten varsa ona dokunmaz. */
const loadEnv = () => {
  let raw = '';
  try {
    raw = readFileSync('.env', 'utf8');
  } catch {
    return;
  }
  for (const line of raw.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)$/);
    if (!match) continue;
    const [, key, value] = match;
    if (process.env[key] === undefined) process.env[key] = value.trim();
  }
};

loadEnv();

const host = process.env.DEPLOY_SSH_HOST;
const username = process.env.DEPLOY_SSH_USER;
const password = process.env.DEPLOY_SSH_PASSWORD;

if (!host || !username || !password) {
  console.error(
    'Sunucu bilgileri eksik. .env dosyasina ekleyin:\n' +
      '  DEPLOY_SSH_HOST=...\n  DEPLOY_SSH_USER=...\n  DEPLOY_SSH_PASSWORD=...',
  );
  process.exit(1);
}

const ssh = new NodeSSH();
const dry = process.argv.includes('--dry');

const run = async (cmd, label) => {
  const res = await ssh.execCommand(cmd);
  if (label) console.log(`\n=== ${label} ===`);
  if (res.stdout) console.log(res.stdout);
  if (res.stderr) console.log('[stderr]', res.stderr);
  return res;
};

console.log('1. VPS baglantisi kuruluyor...');
await ssh.connect({ host, username, password });

console.log('2. Menu scripti aktariliyor...');
await ssh.putFile('apps/api/scripts/import-menu.mjs', '/root/denoor/import-menu.mjs');
// Script @prisma/client'i ancak uygulama agacinin icindeyken bulabilir.
await run('docker cp /root/denoor/import-menu.mjs denoor-api:/app/apps/api/import-menu.mjs');

console.log('3. Calistiriliyor...');
await run(
  `docker exec -w /app/apps/api denoor-api node import-menu.mjs --code=KAFE2121 ${dry ? '--dry' : ''}`,
  'SONUC',
);

ssh.dispose();
console.log(dry ? '\nDeneme bitti, veritabani degismedi.' : '\nMenu canlida.');
