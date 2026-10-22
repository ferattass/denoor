/**
 * Yeni migration'i canliya tasir ve uygular.
 *
 * `update-live.mjs` yalnizca DERLENMIS KODU kopyalar, migration tasimaz.
 * Sema degisen her guncellemede once bu betik calisir: migration klasoru
 * konteynere kopyalanir ve `prisma migrate deploy` ile uygulanir. Ters
 * sirada yapilirsa yeni kod olmayan kolona/indekse bakar ve 500 doner.
 *
 * Kullanim:
 *   node deploy-migration.mjs                 -> uygulanmamis migration'lari gonderir
 *   node deploy-migration.mjs 20260921120000_musteri_telefon_kimlik
 *
 * Once YEDEK alin: veritabanina yazan bir islemdir.
 *   ssh root@<sunucu> "docker exec denoor-db pg_dump -U denoor -d denoor | gzip > /root/yedek/<ad>.sql.gz"
 */
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { NodeSSH } from 'node-ssh';
import { sunucu } from './sunucu-kimlik.mjs';

const YEREL = 'apps/api/prisma/migrations';
const UZAK = '/app/apps/api/prisma/migrations';

const ssh = new NodeSSH();

async function calistir(komut, { sessiz = false } = {}) {
  if (!sessiz) console.log(`\n$ ${komut}`);
  const sonuc = await ssh.execCommand(komut);
  if (sonuc.stdout && !sessiz) console.log(sonuc.stdout);
  if (sonuc.stderr && !sessiz) console.log(sonuc.stderr);
  return sonuc;
}

async function run() {
  const istenen = process.argv[2];

  const yerelKlasorler = readdirSync(YEREL)
    .filter((ad) => statSync(join(YEREL, ad)).isDirectory())
    .sort();

  console.log('1. Sunucuya baglaniliyor...');
  await ssh.connect({ ...sunucu(), readyTimeout: 30000 });

  const uzakListe = await calistir(`docker exec denoor-api ls ${UZAK}`, { sessiz: true });
  const uzaktakiler = new Set(uzakListe.stdout.split('\n').map((satir) => satir.trim()));

  const gonderilecek = istenen
    ? [istenen]
    : yerelKlasorler.filter((ad) => !uzaktakiler.has(ad));

  if (gonderilecek.length === 0) {
    console.log('Sunucuda eksik migration yok.');
    ssh.dispose();
    return;
  }

  console.log(`2. Gonderilecek: ${gonderilecek.join(', ')}`);
  for (const ad of gonderilecek) {
    await calistir(`mkdir -p /root/denoor/migrations/${ad}`, { sessiz: true });
    await ssh.putFile(join(YEREL, ad, 'migration.sql'), `/root/denoor/migrations/${ad}/migration.sql`);
    await calistir(`docker cp /root/denoor/migrations/${ad} denoor-api:${UZAK}/${ad}`);
  }

  console.log('3. Migration uygulaniyor (prisma migrate deploy)...');
  const sonuc = await calistir('docker exec -w /app/apps/api denoor-api npx prisma migrate deploy');

  console.log(
    sonuc.code === 0
      ? '\nTAMAM. Simdi kodu gonderin: node update-live.mjs'
      : `\nMIGRATION BASARISIZ (cikis ${sonuc.code}). Kodu GONDERMEYIN, once hataya bakin.`,
  );
  ssh.dispose();
}

run().catch((hata) => {
  console.error('Hata:', hata);
  process.exitCode = 1;
});
