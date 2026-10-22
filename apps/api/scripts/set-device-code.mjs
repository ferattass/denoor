/**
 * Bir cihaz tipinin eslestirme kodunu sabitler ve kodu tukenmez yapar.
 *
 *   node scripts/set-device-code.mjs --type=ADMIN_PANEL --code=YONETIM8319
 *   node scripts/set-device-code.mjs --type=CAFE_REGISTER --code=KAFE2121
 *
 * Kod her kullanimda bir hak duser; sahada tek kodla birden fazla cihaz
 * baglanacagi icin pratikte tukenmeyen bir hak veriyoruz.
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const PAIRING_USES = 999999;

const TYPE_NAMES = {
  CAFE_REGISTER: 'Kafe Kasasi',
  STORE_REGISTER: 'Magaza Kasasi',
  WAITER_TABLET: 'Garson Tableti',
  KITCHEN_PHONE: 'Mutfak Telefonu',
  ADMIN_PANEL: 'Yonetim Paneli',
};

async function main() {
  const args = process.argv.slice(2);
  const type = args.find((a) => a.startsWith('--type='))?.split('=')[1];
  const rawCode = args.find((a) => a.startsWith('--code='))?.split('=')[1];

  if (!type || !TYPE_NAMES[type]) {
    console.error(`--type sunlardan biri olmali: ${Object.keys(TYPE_NAMES).join(', ')}`);
    process.exit(1);
  }
  if (!rawCode) {
    console.error('--code=KOD gerekiyor.');
    process.exit(1);
  }
  const code = rawCode.trim().toUpperCase();

  const tenant = await prisma.tenant.findFirst({
    where: { isGroup: false },
    orderBy: { createdAt: 'asc' },
  });
  if (!tenant) throw new Error('Sistemde kafe kaydi yok.');

  const device = await prisma.device.findFirst({
    where: { tenantId: tenant.id, type },
    orderBy: { createdAt: 'asc' },
  });

  // Kod butun kafelerde benzersiz: baska cihazda duruyorsa once bosaltilir.
  await prisma.device.updateMany({
    where: { pairingCode: code, NOT: { id: device?.id ?? '' } },
    data: { pairingCode: null },
  });

  if (device) {
    await prisma.device.update({
      where: { id: device.id },
      data: { pairingCode: code, pairingUsesLeft: PAIRING_USES, active: true },
    });
    console.log(`${device.name}: eslestirme kodu ${code} (tukenmez)`);
  } else {
    const outlet = await prisma.outlet.findFirst({ where: { tenantId: tenant.id } });
    const created = await prisma.device.create({
      data: {
        tenantId: tenant.id,
        outletId: outlet?.id ?? null,
        name: TYPE_NAMES[type],
        type,
        pairingCode: code,
        pairingUsesLeft: PAIRING_USES,
        active: true,
      },
    });
    console.log(`${created.name} acildi: eslestirme kodu ${code} (tukenmez)`);
  }
}

main()
  .catch((error) => {
    console.error('HATA:', error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
