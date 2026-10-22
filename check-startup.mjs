import { NodeSSH } from 'node-ssh';
import { sunucu } from './sunucu-kimlik.mjs';
const ssh = new NodeSSH();

async function check() {
  await ssh.connect({
    ...sunucu()
  });

  const result = await ssh.execCommand('cat /root/denoor/apps/api/package.json');
  console.log('package.json:', result.stdout);
  
  const compose = await ssh.execCommand('cat /root/denoor/infra/docker-compose.prod.yml');
  console.log('compose:', compose.stdout);

  ssh.dispose();
}

check().catch(console.error);
