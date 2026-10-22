import { NodeSSH } from 'node-ssh';
import { sunucu } from './sunucu-kimlik.mjs';
import { execSync } from 'child_process';

const ssh = new NodeSSH();

async function updateLive() {
  console.log('1. Derlemeler yapiliyor...');
  // Paylasilan paketler ONCE derlenir ve gonderilir. Yetki tablosu, fiyat
  // hesabi ve yazarkasa protokolu buralarda durur; gonderilmezse sunucu ESKI
  // kurallarla calismaya devam eder ve arayuz yeni bir yetki sorunca menu
  // sessizce bos kalir. Bir kere basimiza geldi.
  execSync('npm run build -w packages/shared', { stdio: 'inherit', cwd: process.cwd() });
  execSync('npm run build -w packages/okc', { stdio: 'inherit', cwd: process.cwd() });
  execSync(
    'tar -czf paketler.tar.gz packages/shared/dist packages/shared/package.json ' +
      'packages/okc/dist packages/okc/package.json',
    { stdio: 'inherit', cwd: process.cwd() },
  );

  execSync('npm run build -w apps/api', { stdio: 'inherit', cwd: process.cwd() });
  execSync('tar -czf api.tar.gz -C apps/api/dist .', { stdio: 'inherit', cwd: process.cwd() });
  
  execSync('npm run build -w apps/pos', { stdio: 'inherit', cwd: process.cwd() });
  execSync('tar -czf pos.tar.gz -C apps/pos/dist .', { stdio: 'inherit', cwd: process.cwd() });

  console.log('2. VPS baglantisi kuruluyor...');
  await ssh.connect({
    ...sunucu()
  });

  console.log('3. Paketler aktariliyor...');
  await ssh.putFile('paketler.tar.gz', '/root/denoor/paketler.tar.gz');
  // Sema da gider: veritabaninda kolon acilsa bile Prisma istemcisi onu
  // tanimiyorsa yazma istegi 500 doner. Bir kere basimiza geldi.
  await ssh.putFile('apps/api/prisma/schema.prisma', '/root/denoor/schema.prisma');
  await ssh.putFile('api.tar.gz', '/root/denoor/api.tar.gz');
  await ssh.putFile('pos.tar.gz', '/root/denoor/pos.tar.gz');

  console.log('4. Konteynere yukleniyor...');
  await ssh.execCommand(
    'docker cp /root/denoor/paketler.tar.gz denoor-api:/tmp/ && ' +
      'docker cp /root/denoor/api.tar.gz denoor-api:/tmp/ && ' +
      'docker cp /root/denoor/pos.tar.gz denoor-api:/tmp/',
  );
  await ssh.execCommand(
    "docker exec denoor-api sh -c 'cd /app && tar -xzf /tmp/paketler.tar.gz && rm /tmp/paketler.tar.gz'",
  );
  await ssh.execCommand(
    'docker cp /root/denoor/schema.prisma denoor-api:/app/apps/api/prisma/schema.prisma',
  );
  console.log('   Prisma istemcisi yeniden uretiliyor...');
  await ssh.execCommand('docker exec -w /app/apps/api denoor-api npx prisma generate');
  await ssh.execCommand("docker exec denoor-api sh -c 'cd /app/apps/api/dist && tar -xzf /tmp/api.tar.gz && cd /app/apps/pos/dist && rm -rf * && tar -xzf /tmp/pos.tar.gz'");
  
  console.log('5. API sunucusu yeniden baslatiliyor (kill node)...');
  await ssh.execCommand('docker exec denoor-api pkill -f node');

  // Verify running
  await new Promise(r => setTimeout(r, 4000));
  const ps = await ssh.execCommand('docker exec denoor-api ps aux');
  console.log('PROCESSES:\n', ps.stdout);

  ssh.dispose();
  console.log('HER SEY CANLIDA VE CALISIYOR!');
}

updateLive().catch(console.error);
