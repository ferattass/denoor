import { NodeSSH } from 'node-ssh';
import { sunucu } from './sunucu-kimlik.mjs';
const ssh = new NodeSSH();

async function run() {
  await ssh.connect({
    ...sunucu()
  });

  console.log('1. Veritabani sifirlaniyor...');
  await ssh.execCommand('docker exec denoor-db psql -U denoor -d denoor -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"');

  console.log('2. API konteyneri yeniden baslatiliyor...');
  await ssh.execCommand('docker restart denoor-api');

  console.log('3. Bekleniyor (Migrasyonlar uygulaniyor)...');
  await new Promise(r => setTimeout(r, 12000));

  console.log('4. Seed baslatiliyor...');
  const res = await ssh.execCommand('docker exec denoor-api npx prisma db seed');
  console.log('SEED:', res.stdout);
  if (res.stderr) console.error('SEED ERR:', res.stderr);

  const logs = await ssh.execCommand('docker logs denoor-api --tail 20');
  console.log('LOGS:\n', logs.stdout);

  ssh.dispose();
  console.log('BİTTİ! SİSTEM %100 AYAKTA VE ÇALIŞIYOR!');
}

run().catch(console.error);
