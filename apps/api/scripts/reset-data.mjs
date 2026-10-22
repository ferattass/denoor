/**
 * Sahaya teslim oncesi temizlik: butun islem verilerini siler.
 *
 * SILINIR : adisyonlar, odemeler, fisler, iadeler, magaza satislari, vardiyalar,
 *           kasa hareketleri, Z raporlari, stok hareketleri, sayimlar, puantaj,
 *           giderler, denetim kayitlari, gunluk metrikler.
 * KALIR   : menu (kategori/urun/recete), malzeme ve magaza urun tanimlari,
 *           kullanicilar, masalar, ayarlar, kafe kaydi.
 * SIFIRLANIR: masa durumlari (hepsi bos), malzeme ve magaza stok miktarlari.
 *
 * Kullanim:
 *   node scripts/reset-data.mjs --dry            -> ne silinecegini sayar, dokunmaz
 *   node scripts/reset-data.mjs --yes            -> siler
 *   node scripts/reset-data.mjs --yes --devices  -> fazladan acilmis cihaz
 *                                                   kayitlarini da temizler
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/** Silme sirasi onemli: once cocuk kayitlar. */
const TABLES = [
  ['Iade', () => prisma.refund],
  ['Odeme', () => prisma.payment],
  ['Mali belge', () => prisma.fiscalDocument],
  ['Adisyon satiri', () => prisma.orderLine],
  ['Adisyon', () => prisma.order],
  ['Magaza satis satiri', () => prisma.storeSaleLine],
  ['Magaza satis', () => prisma.storeSale],
  ['Magaza iade satiri', () => prisma.storeReturnLine],
  ['Magaza iade', () => prisma.storeReturn],
  ['Magaza stok hareketi', () => prisma.storeStockMove],
  ['Stok hareketi', () => prisma.stockMove],
  ['Mal kabul satiri', () => prisma.goodsReceiptLine],
  ['Mal kabul', () => prisma.goodsReceipt],
  ['Sayim satiri', () => prisma.stockCountLine],
  ['Sayim', () => prisma.stockCount],
  ['Kasa hareketi', () => prisma.cashMovement],
  ['Z raporu', () => prisma.zReport],
  ['Vardiya', () => prisma.shift],
  ['Puantaj', () => prisma.attendance],
  ['Gider', () => prisma.expense],
  ['Denetim kaydi', () => prisma.auditLog],
  ['Gunluk metrik', () => prisma.tenantMetricDaily],
  ['Istemci istegi', () => prisma.clientRequest],
];

async function main() {
  const args = process.argv.slice(2);
  const dry = args.includes('--dry');
  const cleanDevices = args.includes('--devices');

  if (!dry && !args.includes('--yes')) {
    console.error('Guvenlik icin --yes gerekiyor. Once --dry ile bakin.');
    process.exit(1);
  }

  console.log(dry ? '--- DENEME (hicbir sey silinmez) ---' : '--- TEMIZLIK BASLIYOR ---');

  for (const [label, model] of TABLES) {
    const count = await model().count();
    if (dry) {
      if (count > 0) console.log(`${label.padEnd(22)}: ${count} kayit silinecek`);
      continue;
    }
    if (count > 0) {
      await model().deleteMany({});
      console.log(`${label.padEnd(22)}: ${count} kayit silindi`);
    }
  }

  // Masalar bosalir
  const busyTables = await prisma.cafeTable.count({ where: { NOT: { status: 'EMPTY' } } });
  if (!dry && busyTables > 0) {
    await prisma.cafeTable.updateMany({ where: {}, data: { status: 'EMPTY' } });
  }
  console.log(`Masa durumu           : ${busyTables} masa bosaltil${dry ? 'acak' : 'di'}`);

  // Stok miktarlari sifirlanir; kritik esikler tanim oldugu icin kalir
  if (!dry) {
    await prisma.ingredientStock.updateMany({ where: {}, data: { currentQty: 0 } });
    await prisma.variantStock.updateMany({ where: {}, data: { stock: 0 } });
  }
  console.log(`Stok miktarlari       : sifirlan${dry ? 'acak' : 'di'}`);

  // Adisyon gecmisi yuzunden silinemeyip pasife alinmis eski urunler artik gidebilir
  const leftovers = await prisma.product.findMany({
    where: { active: false },
    select: { id: true, name: true },
  });
  if (leftovers.length > 0) {
    if (!dry) {
      const ids = leftovers.map((p) => p.id);
      await prisma.recipeItem.deleteMany({ where: { productId: { in: ids } } });
      await prisma.product.deleteMany({ where: { id: { in: ids } } });
      const emptyCategories = await prisma.category.findMany({
        where: { active: false, products: { none: {} } },
        select: { id: true },
      });
      if (emptyCategories.length > 0) {
        await prisma.category.deleteMany({
          where: { id: { in: emptyCategories.map((c) => c.id) } },
        });
      }
    }
    console.log(`Pasif eski urun       : ${leftovers.length} tanesi silin${dry ? 'ecek' : 'di'}`);
  }

  if (cleanDevices) {
    // Ayni kodla acilan kopya cihazlar: her tipten en eski kayit kalir.
    const devices = await prisma.device.findMany({ orderBy: { createdAt: 'asc' } });
    const keep = new Set();
    const drop = [];
    for (const device of devices) {
      if (keep.has(device.type)) drop.push(device);
      else keep.add(device.type);
    }
    if (drop.length > 0) {
      if (!dry) await prisma.device.deleteMany({ where: { id: { in: drop.map((d) => d.id) } } });
      console.log(`Kopya cihaz kaydi     : ${drop.length} tanesi silin${dry ? 'ecek' : 'di'}`);
      if (!dry) console.log('  (bagli ekranlar kodu yeniden girecek)');
    }
  }

  console.log(dry ? '--- Deneme bitti ---' : '--- Sistem temiz ---');
}

main()
  .catch((error) => {
    console.error('HATA:', error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
