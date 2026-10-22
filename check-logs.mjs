import { NodeSSH } from 'node-ssh';
import { sunucu } from './sunucu-kimlik.mjs';
const ssh = new NodeSSH();

async function check() {
  await ssh.connect({
    ...sunucu()
  });

  const result = await ssh.execCommand('docker logs denoor-api --tail 50');
  console.log(result.stdout);
  console.error(result.stderr);
  
  const status = await ssh.execCommand('docker ps -a | grep denoor-api');
  console.log('STATUS:', status.stdout);

  ssh.dispose();
}

check().catch(console.error);
