/**
 * Yalnizca arayuzu (apps/pos) canliya alir.
 *
 * update-live.mjs hem API'yi hem arayuzu gonderir ve sonunda node surecini
 * oldurup yeniden baslatir. Sadece ekran/CSS degistiginde bu gereksiz bir
 * risktir: satis suruyorken API'yi yeniden baslatmak acik adisyonlari olan
 * kasalari bir sureligine kopartir. Bu betik API'ye DOKUNMAZ, konteyneri
 * yeniden baslatmaz; yalnizca statik arayuz paketini degistirir.
 *
 * Once canlidaki paketin yedegi konteyner icine alinir: cikti bozulursa
 * geri donulecek yer bellidir.
 */
import { readFileSync } from 'node:fs';
import { sunucu } from './sunucu-kimlik.mjs';
import { execSync } from 'node:child_process';
import { NodeSSH } from 'node-ssh';

// Sifreyi ikinci bir dosyaya kopyalamamak icin update-live.mjs'ten okunur.
console.log('1) Arayuz derleniyor...');
execSync('npm run build -w apps/pos', { stdio: 'inherit' });
execSync('tar -czf pos.tar.gz -C apps/pos/dist .', { stdio: 'inherit' });

const ssh = new NodeSSH();
await ssh.connect(sunucu());

const c = async (komut) => {
  const r = await ssh.execCommand(komut);
  if (r.stderr) console.log('[hata]', r.stderr);
  return r.stdout;
};

const damga = new Date().toISOString().replace(/[:.]/g, '-');
const yedek = `/tmp/pos-yedek-${damga}.tar.gz`;

console.log('2) Canlidaki arayuzun yedegi aliniyor...');
await c(`docker exec denoor-api sh -c "cd /app/apps/pos/dist && tar -czf ${yedek} ."`);
console.log(await c(`docker exec denoor-api ls -la ${yedek}`));

console.log('3) Yeni paket aktariliyor...');
await ssh.putFile('pos.tar.gz', '/root/denoor/pos-yeni.tar.gz');
await c('docker cp /root/denoor/pos-yeni.tar.gz denoor-api:/tmp/pos-yeni.tar.gz');

console.log('4) Aciliyor...');
await c('docker exec denoor-api sh -c "cd /app/apps/pos/dist && rm -rf ./* && tar -xzf /tmp/pos-yeni.tar.gz"');

console.log('5) Kontrol...');
console.log(await c('docker exec denoor-api ls /app/apps/pos/dist /app/apps/pos/dist/assets'));

ssh.dispose();
console.log(`\nArayuz canlida. Geri donmek gerekirse yedek: ${yedek} (denoor-api konteyneri icinde)`);
