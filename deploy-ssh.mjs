import { NodeSSH } from 'node-ssh';
import { sunucu } from './sunucu-kimlik.mjs';
import { readFileSync } from 'fs';
import { execSync } from 'child_process';
import { resolve } from 'path';

const ssh = new NodeSSH();

async function deploy() {
  console.log('1. Derlemeler basliyor...');
  execSync('npm run build -w apps/api', { stdio: 'inherit', cwd: process.cwd() });
  execSync('tar -czf api.tar.gz -C apps/api/dist .', { stdio: 'inherit', cwd: process.cwd() });
  
  execSync('npm run build -w apps/pos', { stdio: 'inherit', cwd: process.cwd() });
  execSync('tar -czf pos.tar.gz -C apps/pos/dist .', { stdio: 'inherit', cwd: process.cwd() });

  console.log('2. Sunucuya baglaniliyor...');
  await ssh.connect({
    ...sunucu()
  });

  console.log('3. Dosyalar yukleniyor...');
  await ssh.putFile(resolve('api.tar.gz'), '/root/denoor/api.tar.gz');
  await ssh.putFile(resolve('pos.tar.gz'), '/root/denoor/pos.tar.gz');

  console.log('4. Sunucudaki sistem sifirlaniyor ve canliya aliniyor...');
  const result = await ssh.execCommand(
    "docker cp /root/denoor/api.tar.gz denoor-api:/tmp/ && docker cp /root/denoor/pos.tar.gz denoor-api:/tmp/ && docker exec denoor-api sh -c 'cd /app/apps/api/dist && tar -xzf /tmp/api.tar.gz && rm /tmp/api.tar.gz && npx prisma db push --force-reset && npx prisma db seed && cd /app/apps/pos/dist && rm -rf * && tar -xzf /tmp/pos.tar.gz && rm /tmp/pos.tar.gz' && docker restart denoor-api"
  );
  
  console.log('STDOUT:', result.stdout);
  if (result.stderr) console.error('STDERR:', result.stderr);

  ssh.dispose();
  console.log('ISLEM TAMAMLANDI! SISTEM SIFIRLANDI VE CANLIYA ALINDI!');
}

deploy().catch(err => {
  console.error(err);
  process.exit(1);
});
