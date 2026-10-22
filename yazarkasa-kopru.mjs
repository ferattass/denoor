/**
 * Yazarkasa koprusunu kapatir.
 *
 * Sunucu `OKC_BRIDGE=true` ile calisiyordu: her fis komutu kafedeki kasa
 * programina gonderiliyor, program acik degilse "yazarkasaya baglanilamadi"
 * hatasi cikiyordu. Ortada gercek bir yazarkasa yok (surucu zaten mock),
 * yani kopru bugun yalnizca bir engel.
 *
 * Kapatilinca sunucu kendi icindeki sahte surucuyu kullanir: odeme aninda
 * beklemez, tahsilat kaydedilir, cikan fis MALI DEGILDIR.
 *
 * Gercek cihaz baglandiginda tek yapilacak: prod.env icinde OKC_BRIDGE=true.
 */
import { NodeSSH } from 'node-ssh';
import { sunucu } from './sunucu-kimlik.mjs';

// Kullanim:  node yazarkasa-kopru.mjs kapat   (varsayilan)
//            node yazarkasa-kopru.mjs ac      (gercek cihaz baglaninca)
const ac = process.argv[2] === 'ac';

const ssh = new NodeSSH();
await ssh.connect(sunucu());
const c = async (komut) => {
  const r = await ssh.execCommand(komut);
  return ((r.stdout ?? '') + (r.stderr ?? '')).trim();
};

const damga = new Date().toISOString().replace(/[:.]/g, '-');
console.log('1) prod.env yedegi:', await c(`cp /root/denoor/prod.env /root/denoor/prod.env.${damga} && echo /root/denoor/prod.env.${damga}`));

console.log(ac ? '2) Kopru aciliyor...' : '2) Kopru kapatiliyor...');
await c(
  ac
    ? "sed -i 's/^OKC_BRIDGE=false/OKC_BRIDGE=true/' /root/denoor/prod.env"
    : "sed -i 's/^OKC_BRIDGE=true/OKC_BRIDGE=false/' /root/denoor/prod.env",
);
console.log(await c("grep -n '^OKC' /root/denoor/prod.env"));

// Compose butun dosyayi yorumlar; caddy servisi SITE_HOST ister. Ayar
// dosyasinda yoksa eklenir, yoksa "up" hic calismaz.
if (!(await c('grep -c "^SITE_HOST=" /root/denoor/prod.env')).startsWith('1')) {
  await c('echo "SITE_HOST=denoor.2-29-12-50.sslip.io" >> /root/denoor/prod.env');
  console.log('   SITE_HOST eklendi');
}

console.log('3) Konteyner yeni ayarla ayaga kaldiriliyor...');
console.log(
  await c(
    'cd /root/denoor/infra && set -a && . /root/denoor/prod.env && set +a && ' + 'docker compose --env-file /root/denoor/prod.env -f docker-compose.prod.yml up -d --no-deps --force-recreate api 2>&1 | tail -6',
  ),
);

await new Promise((bekle) => setTimeout(bekle, 8000));
console.log('4) Kontrol:');
console.log('OKC ayarlari:', await c('docker exec denoor-api sh -c "env | grep OKC"'));
console.log(await c('docker logs denoor-api --tail 6 2>&1'));

ssh.dispose();
