/**
 * Personel rollerini adlarina gore duzeltir.
 *
 * Rol, kullanicinin hangi ekranlari gorecegini belirler:
 *   SAHIP  -> her sey (yalnizca yonetim paneli cihazindan girer)
 *   KAFE   -> masa plani, adisyon, odeme
 *   MUTFAK -> mutfak kuyrugu ve malzeme (masa gormez)
 *   MAGAZA -> magaza satis ve magaza stogu
 *
 * Kullanim:
 *   node scripts/fix-roles.mjs --list   -> mevcut roller
 *   node scripts/fix-roles.mjs --apply  -> adlara gore duzeltir
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/** Ada gore rol: ilk eslesen kazanir. */
const RULES = [
  [/sahip|patron|isletme/i, 'SAHIP'],
  [/mutfak|asci|aşçı|barista/i, 'MUTFAK'],
  [/magaza|mağaza|market/i, 'MAGAZA'],
  [/garson|kasa|komi|servis/i, 'KAFE'],
];

const roleFor = (name) => RULES.find(([pattern]) => pattern.test(name))?.[1] ?? null;

async function main() {
  const apply = process.argv.includes('--apply');
  const users = await prisma.user.findMany({
    orderBy: { name: 'asc' },
    select: { id: true, name: true, role: true, active: true },
  });

  console.log('Ad'.padEnd(24) + 'Simdi'.padEnd(10) + 'Olmasi gereken');
  let changes = 0;
  for (const user of users) {
    const target = roleFor(user.name);
    const mark = target && target !== user.role ? '  <-- degisecek' : '';
    if (mark) changes += 1;
    console.log(user.name.padEnd(24) + user.role.padEnd(10) + (target ?? user.role) + mark);
    if (apply && target && target !== user.role) {
      await prisma.user.update({ where: { id: user.id }, data: { role: target } });
    }
  }

  if (changes === 0) console.log('\nDegisiklik gerekmiyor.');
  else if (apply) console.log(`\n${changes} kullanicinin rolu duzeltildi.`);
  else console.log(`\n${changes} kullanici degisecek. Uygulamak icin --apply ekleyin.`);
}

main()
  .catch((error) => {
    console.error('HATA:', error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
