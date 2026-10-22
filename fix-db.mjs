import { NodeSSH } from 'node-ssh';
import { sunucu } from './sunucu-kimlik.mjs';
const ssh = new NodeSSH();

async function fix() {
  await ssh.connect({
    ...sunucu()
  });

  console.log('1. Veritabani tamamen siliniyor (DROP SCHEMA)...');
  await ssh.execCommand('docker exec denoor-db psql -U denoor -d denoor -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"');

  console.log('2. denoor-api konteyneri yeniden baslatiliyor (migrate deploy yapacak)...');
  await ssh.execCommand('docker restart denoor-api');
  
  // Wait 10 seconds for it to start and migrate
  await new Promise(r => setTimeout(r, 10000));

  console.log('3. API konteynerine baslangic verisi yukleniyor (seed)...');
  const res = await ssh.execCommand('docker exec denoor-api npx prisma db seed');
  console.log(res.stdout);
  console.error(res.stderr);

  ssh.dispose();
  console.log('SISTEM DUZELTILDI VE CALISIYOR!');
}

fix().catch(console.error);
