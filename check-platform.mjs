import { NodeSSH } from 'node-ssh';
import { sunucu } from './sunucu-kimlik.mjs';
const ssh = new NodeSSH();

async function checkPlatformUser() {
  await ssh.connect({
    ...sunucu()
  });

  const res = await ssh.execCommand('docker exec denoor-db psql -U denoor -d denoor -c "SELECT id, email, role FROM \\"PlatformAdmin\\";"');
  console.log('PlatformAdmin table:', res.stdout);

  // If PlatformAdmin doesn't exist, check User table
  const res2 = await ssh.execCommand('docker exec denoor-db psql -U denoor -d denoor -c "SELECT id, name, role FROM \\"User\\";"');
  console.log('User table:', res2.stdout);

  // Check what tables exist
  const res3 = await ssh.execCommand('docker exec denoor-db psql -U denoor -d denoor -c "\\dt"');
  console.log('Tables:', res3.stdout);

  ssh.dispose();
}

checkPlatformUser().catch(console.error);
