/**
 * Personel rollerini canlida duzeltir ve mutfak/magaza cihaz kodlarini verir.
 *
 *   node deploy-roles.mjs           -> mevcut rolleri listeler
 *   node deploy-roles.mjs --apply   -> rolleri duzeltir, cihaz kodlarini yazar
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

const apply = process.argv.includes('--apply');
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
for (const name of ['fix-roles.mjs', 'set-device-code.mjs']) {
  await ssh.putFile(`apps/api/scripts/${name}`, `/root/denoor/${name}`);
  await run(`docker cp /root/denoor/${name} denoor-api:/app/apps/api/${name}`);
}

await run(
  `docker exec -w /app/apps/api denoor-api node fix-roles.mjs ${apply ? '--apply' : '--list'}`,
  'ROLLER',
);

if (apply) {
  const codes = [
    ['KITCHEN_PHONE', 'MUTFAK2121'],
    ['WAITER_TABLET', 'GARSON2121'],
    ['STORE_REGISTER', 'MAGAZA2121'],
  ];
  for (const [type, code] of codes) {
    await run(
      `docker exec -w /app/apps/api denoor-api node set-device-code.mjs --type=${type} --code=${code}`,
      code,
    );
  }
}

ssh.dispose();
console.log(apply ? '\nRoller ve kodlar hazir.' : '\nListe bu. Uygulamak icin --apply ekleyin.');
