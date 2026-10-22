import { NodeSSH } from 'node-ssh';
import { sunucu } from './sunucu-kimlik.mjs';
const ssh = new NodeSSH();

async function seed() {
  await ssh.connect({
    ...sunucu()
  });

  const res = await ssh.execCommand('docker exec denoor-api npx prisma db seed');
  console.log('SEED STDOUT:', res.stdout);
  console.log('SEED STDERR:', res.stderr);

  ssh.dispose();
}

seed().catch(console.error);
