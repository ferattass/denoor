/**
 * Canli sistemi teslime hazirlar: butun islem verilerini siler ve cihaz
 * eslestirme kodlarini sabitler. Menu, kullanicilar ve masalar kalir.
 *
 *   node deploy-reset.mjs --dry            -> ne silinecegini gosterir
 *   node deploy-reset.mjs --yes            -> siler
 *   node deploy-reset.mjs --yes --devices  -> kopya cihaz kayitlarini da siler
 *
 * Sunucu bilgileri .env dosyasindan okunur (DEPLOY_SSH_HOST / USER / PASSWORD).
 */
import { readFileSync } from 'node:fs';
import { NodeSSH } from 'node-ssh';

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
  console.error('Sunucu bilgileri eksik. .env icine DEPLOY_SSH_HOST / USER / PASSWORD ekleyin.');
  process.exit(1);
}

const args = process.argv.slice(2);
const dry = args.includes('--dry');
const flags = [dry ? '--dry' : '--yes', args.includes('--devices') ? '--devices' : '']
  .filter(Boolean)
  .join(' ');

const ssh = new NodeSSH();

const run = async (cmd, label) => {
  const res = await ssh.execCommand(cmd);
  if (label) console.log(`\n=== ${label} ===`);
  if (res.stdout) console.log(res.stdout);
  if (res.stderr) console.log('[stderr]', res.stderr);
  return res;
};

console.log('1. VPS baglantisi kuruluyor...');
await ssh.connect({ host, username, password });

console.log('2. Scriptler aktariliyor...');
for (const name of ['reset-data.mjs', 'set-device-code.mjs']) {
  await ssh.putFile(`apps/api/scripts/${name}`, `/root/denoor/${name}`);
  await run(`docker cp /root/denoor/${name} denoor-api:/app/apps/api/${name}`);
}

console.log('3. Temizlik...');
await run(`docker exec -w /app/apps/api denoor-api node reset-data.mjs ${flags}`, 'TEMIZLIK');

if (!dry) {
  console.log('4. Cihaz kodlari...');
  await run(
    'docker exec -w /app/apps/api denoor-api node set-device-code.mjs --type=CAFE_REGISTER --code=KAFE2121',
    'KASA KODU',
  );
  await run(
    'docker exec -w /app/apps/api denoor-api node set-device-code.mjs --type=ADMIN_PANEL --code=YONETIM8319',
    'YONETIM KODU',
  );
}

ssh.dispose();
console.log(dry ? '\nDeneme bitti, veritabani degismedi.' : '\nSistem temiz ve teslime hazir.');
