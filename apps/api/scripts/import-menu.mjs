/**
 * DE NooR kafe menusu iceri aktarma (fiyat guncellemesi: 21.07.2026)
 *
 * Kullanim:
 *   node scripts/import-menu.mjs                 -> ilk kafe tenantina yazar
 *   node scripts/import-menu.mjs --tenant=slug   -> belirli tenanta yazar
 *   node scripts/import-menu.mjs --dry           -> hicbir sey yazmadan ozet verir
 *   node scripts/import-menu.mjs --code=KAFE2121 -> kasanin eslestirme kodunu ayarlar
 *
 * Eski CAFE menusu temizlenir: siparis gecmisi olan urunler silinemez,
 * onlar pasife alinir; digerleri (ve bos kalan kategoriler) silinir.
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/** TL -> kurus */
const tl = (value) => Math.round(value * 100);

/**
 * Eslestirme kodunun kac cihaz baglayabilecegi. Kod her kullanimda bir hak
 * duser; sahada tek kodla butun tabletler baglanacagi icin pratikte tukenmeyen
 * bir sayi veriyoruz — kod bir daha "kullanilmis" diye yanmaz.
 */
const PAIRING_USES = 999999;

const TR_MAP = {
  ç: 'c', Ç: 'c', ğ: 'g', Ğ: 'g', ı: 'i', I: 'i', İ: 'i',
  ö: 'o', Ö: 'o', ş: 's', Ş: 's', ü: 'u', Ü: 'u',
};

const slugify = (text) =>
  [...text]
    .map((ch) => TR_MAP[ch] ?? ch)
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/**
 * Kategoriler POS ekranindaki sirayla.
 * Urun bicimi: [ad, fiyat(TL)] veya [ad, fiyat(TL), { kitchen: false }]
 */
const MENU = [
  {
    name: 'Espresso Bar',
    color: '#6F4E37',
    products: [
      ['Ristretto', 220],
      ['Espresso', 220],
      ['Espresso Machiato', 250],
      ['Cortado', 280],
      ['Piccolo', 280],
      ['Cappuccino', 300],
      ['Affogato', 370],
      ['Flat White', 300],
      ['Cafe Latte', 300],
      ['Americano', 275],
    ],
  },
  {
    name: 'Special Kahveler',
    color: '#8B5E3C',
    products: [
      ['Red Eye', 330],
      ['Black Eye', 360],
      ['Orange Cold Brew', 320],
      ['Americano Honey Lemon', 320],
      ['Toffee Nut Coffee', 320],
      ['Vanilla Latte', 320],
      ['Pumpkin Spice Coffee', 320],
      ['Salted Caramel Latte', 320],
      ['Cafe Mocha', 320],
      ['Creme Brulee Latte', 320],
      ['Spanish Latte', 320],
      ['Hazelnut Latte', 320],
      ['Chia Tea Latte', 320],
      ['Cinnamon Latte', 320],
      ['Strawberry Latte', 320],
      ['Nutella Latte', 360],
      ['Lotus Latte', 360],
      ['Fıstık Latte', 360],
    ],
  },
  {
    name: 'Ice Espresso Bar',
    color: '#4A90A4',
    products: [
      ['Ice Red Eye', 370],
      ['Ice Black Eye', 390],
      ['Ice Americano', 320],
      ['Ice Filitre', 320],
      ['Ice Latte', 360],
      ['Ice Caramel Latte', 360],
      ['Ice Salted Caramel Latte', 360],
      ['Ice Toffee Nut Latte', 360],
      ['Ice Coconut', 360],
      ['Ice Mocha', 360],
      ['Ice Chia Tea Latte', 360],
      ['Ice Vanilla Latte', 360],
      ['Ice Spice Latte', 360],
      ['Ice Hazelnut', 360],
      ['Ice Nutella Latte', 400],
      ['Ice Lotus Latte', 400],
      ['Ice Fıstık Latte', 400],
    ],
  },
  {
    name: 'Brew Bar',
    color: '#A9744F',
    products: [
      ['Filtre Kahve', 275],
      ['V60 Single', 350],
      ['V60 Double', 600],
      ['Chemex Single', 350],
      ['Chemex Double', 600],
      ['Syphon Single', 350],
      ['Syphon Double', 600],
      ['Aeropress Single', 350],
      ['Aeropress Double', 600],
    ],
  },
  {
    name: 'Geleneksel Kahveler',
    color: '#7B3F00',
    products: [
      ['Türk Kahvesi Single', 220],
      ['Türk Kahvesi Double', 270],
      ['Menengiç Kahvesi Single', 260],
      ['Menengiç Kahvesi Double', 310],
      ['DeNoor Kahvesi Single', 260],
      ['DeNoor Kahvesi Double', 310],
      ['Damla Sakızlı Türk Kahvesi Single', 260],
      ['Damla Sakızlı Türk Kahvesi Double', 310],
      ['Dibek Kahvesi Single', 260],
      ['Dibek Kahvesi Double', 310],
    ],
  },
  {
    name: 'Moringa Bar',
    color: '#5C8A3C',
    products: [
      ['Moringa Latte Hot', 340],
      ['Moringa Latte Ice', 380],
      ['Strawberry Moringa Latte Hot', 350],
      ['Strawberry Moringa Latte Ice', 390],
      ['Mango Moringa Latte Hot', 350],
      ['Mango Moringa Latte Ice', 390],
      ['Coconut Moringa Latte Hot', 350],
      ['Coconut Moringa Latte Ice', 390],
    ],
  },
  {
    name: 'Frappe',
    color: '#B07D62',
    products: [
      ['Klasik Frappe', 340],
      ['Çikolata Frappe', 350],
      ['Vanilya Frappe', 350],
      ['Karamel Frappe', 350],
    ],
  },
  {
    name: 'Milkshake',
    color: '#E8A0A0',
    products: [
      ['Çikolatalı Milkshake', 360],
      ['Çilekli Milkshake', 360],
      ['Vanilyalı Milkshake', 360],
      ['Karamel Milkshake', 360],
      ['Karadut Milkshake', 360],
      ['Muz Milkshake', 360],
      ['Lotus Shake', 380],
      ['Pistachio Shake', 380],
    ],
  },
  {
    name: 'Frozen',
    color: '#6FB7D1',
    products: [
      ['Çilek Frozen', 380],
      ['Limon Frozen', 380],
      ['Böğürtlen Frozen', 380],
      ['Mango Frozen', 380],
      ['Karadut Frozen', 380],
      ['Kivi Frozen', 380],
      ['Karpuz Frozen', 380],
      ['Elma Frozen', 380],
      ['Orman Meyveli Frozen', 380],
      ['Çarkıfelek Meyveli Frozen', 380],
    ],
  },
  {
    name: 'Refreshing Bar',
    color: '#3FA796',
    products: [
      ['Cool Lime', 370],
      ['Berry Hibiscus', 370],
      ['Rushberry Fizz', 370],
      ['Blue Dream', 370],
      ['Island Rush Blue', 370],
      ['Daddy Chill', 370],
      ['Iced Peach Lime', 370],
      ['Apple Honey Lime', 370],
      ['Espresso Base Moctail', 380],
      ['Denoor Green', 380],
    ],
  },
  {
    name: 'Limonatalar',
    color: '#E3C447',
    products: [
      ['Klasik Limonata', 310],
      ['Nane-Zencefil Limonata', 330],
      ['Çilek Limonata', 330],
      ['Elma Limonata', 330],
      ['Nane Limonata', 330],
    ],
  },
  {
    name: 'Çaylar',
    color: '#C0392B',
    products: [
      ['Siyah Çay Single', 75],
      ['Siyah Çay Double', 100],
    ],
  },
  {
    name: 'El Yapımı Soğuk Çaylar',
    color: '#E07B39',
    products: [
      ['Şeftali Soğuk Çay', 330],
      ['Mango Soğuk Çay', 330],
      ['Karpuz Soğuk Çay', 330],
      ['Şeftali-Limon Soğuk Çay', 330],
      ['Mango-Limon Soğuk Çay', 330],
    ],
  },
  {
    name: 'Herbal Bar',
    color: '#7FA65C',
    products: [
      ['Adaçayı Single', 300],
      ['Adaçayı Double', 375],
      ['Ihlamur Single', 300],
      ['Ihlamur Double', 375],
      ['Melisa Single', 300],
      ['Melisa Double', 375],
      ['Rezene Single', 300],
      ['Rezene Double', 375],
      ['Elma Çayı Single', 300],
      ['Elma Çayı Double', 375],
      ['Papatya Single', 300],
      ['Papatya Double', 375],
      ['Kuşburnu Single', 300],
      ['Kuşburnu Double', 375],
      ['Yeşil Çay Single', 300],
      ['Yeşil Çay Double', 375],
      ['Matcha Single', 350],
      ['Matcha Double', 450],
      ['Elma & Tarçın Single', 300],
      ['Elma & Tarçın Double', 375],
      ['Nane & Limon Single', 300],
      ['Nane & Limon Double', 375],
      ['Kış Çayı Single', 320],
      ['Kış Çayı Double', 400],
      ['Orman Meyveli Kış Çayı Single', 320],
      ['Orman Meyveli Kış Çayı Double', 400],
      ['House Blend No:01 Single', 350],
      ['House Blend No:01 Double', 450],
      ['House Blend No:02 Single', 350],
      ['House Blend No:02 Double', 450],
      ['House Blend No:03 Single', 350],
      ['House Blend No:03 Double', 450],
    ],
  },
  {
    name: 'Originally',
    color: '#A0522D',
    products: [
      ['Sıcak Çikolata', 350],
      ['Beyaz Sıcak Çikolata', 350],
      ['Salep', 350],
    ],
  },
  {
    name: 'Soğuk İçecekler',
    color: '#4F8FCF',
    products: [
      ['San Pellegrino', 160, { kitchen: false }],
      ['Perrier', 200, { kitchen: false }],
      ['Su', 75, { kitchen: false }],
      ['Churchill', 220, { kitchen: false }],
      ['Nostaljik Gazoz', 100, { kitchen: false }],
      ['Avoya Sade Soda', 100, { kitchen: false }],
      ['Avoya Meyveli Soda', 120, { kitchen: false }],
    ],
  },
  {
    name: 'Tatlılar',
    color: '#D98BAF',
    products: [
      ['Tramisu', 350],
      ['Cream Puff', 275],
      ['Paris Brest', 410],
      ['Snickers Pasta', 450],
      ['Polka', 425],
      ['Tower', 425],
      ['Fıstıklı Cookies', 295],
      ['St. Honore', 390],
      ['DE NooR CUP', 450],
      ['De Noor Hazelnut CUP', 450],
    ],
  },
  {
    name: 'Aparatifler',
    color: '#C9A227',
    products: [
      ['Anadolu Sandviç', 400],
      ['Akdeniz Sandviç', 400],
      ['Avakadolu Sandviç', 420],
      ['Acai Bowl', 450],
    ],
  },
];

async function pickTenant(slug) {
  if (slug) {
    const tenant = await prisma.tenant.findUnique({ where: { slug } });
    if (!tenant) throw new Error(`Tenant bulunamadi: ${slug}`);
    return tenant;
  }
  const tenants = await prisma.tenant.findMany({
    where: { isGroup: false },
    orderBy: { createdAt: 'asc' },
  });
  if (tenants.length === 0) throw new Error('Sistemde kafe tenanti yok.');
  if (tenants.length > 1) {
    console.log('Birden fazla tenant var, ilki secildi. Digerleri icin --tenant=slug kullan:');
    tenants.forEach((t) => console.log(`  - ${t.slug} (${t.name})`));
  }
  return tenants[0];
}

async function clearOldMenu(tenantId, dry) {
  const oldCategories = await prisma.category.findMany({
    where: { tenantId, channel: 'CAFE' },
    include: { products: { select: { id: true, name: true } } },
  });
  const oldProductIds = oldCategories.flatMap((c) => c.products.map((p) => p.id));

  if (oldProductIds.length === 0) {
    return { deleted: 0, archived: 0, categoriesRemoved: 0 };
  }

  const usedLines = await prisma.orderLine.findMany({
    where: { productId: { in: oldProductIds } },
    select: { productId: true },
    distinct: ['productId'],
  });
  const usedIds = new Set(usedLines.map((l) => l.productId).filter(Boolean));
  const removableIds = oldProductIds.filter((id) => !usedIds.has(id));

  console.log(
    `Eski menu: ${oldProductIds.length} urun, ${usedIds.size} tanesinin siparis gecmisi var (pasife alinacak).`,
  );
  if (dry) return { deleted: removableIds.length, archived: usedIds.size, categoriesRemoved: 0 };

  await prisma.recipeItem.deleteMany({ where: { productId: { in: removableIds } } });
  await prisma.product.deleteMany({ where: { id: { in: removableIds } } });
  if (usedIds.size > 0) {
    await prisma.product.updateMany({
      where: { id: { in: [...usedIds] } },
      data: { active: false, sortOrder: 999 },
    });
  }

  // Bos kalan eski kategorileri sil, urunu kalanlari pasife al.
  let categoriesRemoved = 0;
  for (const category of oldCategories) {
    const remaining = await prisma.product.count({ where: { categoryId: category.id } });
    if (remaining === 0) {
      await prisma.category.delete({ where: { id: category.id } });
      categoriesRemoved += 1;
    } else {
      await prisma.category.update({
        where: { id: category.id },
        data: { active: false, sortOrder: 999 },
      });
    }
  }

  return { deleted: removableIds.length, archived: usedIds.size, categoriesRemoved };
}

async function importMenu(tenantId, dry) {
  let categoryCount = 0;
  let productCount = 0;

  for (const [categoryIndex, category] of MENU.entries()) {
    const categoryId = `cat-${slugify(category.name)}`;
    if (!dry) {
      await prisma.category.upsert({
        where: { id: categoryId },
        create: {
          id: categoryId,
          tenantId,
          name: category.name,
          channel: 'CAFE',
          sortOrder: (categoryIndex + 1) * 10,
          color: category.color,
          active: true,
        },
        update: {
          name: category.name,
          channel: 'CAFE',
          sortOrder: (categoryIndex + 1) * 10,
          color: category.color,
          active: true,
        },
      });
    }
    categoryCount += 1;

    for (const [productIndex, [name, price, options]] of category.products.entries()) {
      const productId = `prd-${slugify(category.name)}-${slugify(name)}`;
      const data = {
        tenantId,
        categoryId,
        name,
        price: tl(price),
        vatRate: 10,
        isKitchen: options?.kitchen !== false,
        sortOrder: (productIndex + 1) * 10,
        active: true,
      };
      if (!dry) {
        await prisma.product.upsert({
          where: { id: productId },
          create: { id: productId, ...data },
          update: data,
        });
      }
      productCount += 1;
    }
  }

  return { categoryCount, productCount };
}

/** Kasanin eslestirme kodunu sabitler; cihaz yoksa acar. */
async function setPairingCode(tenantId, rawCode, dry) {
  const code = rawCode.trim().toUpperCase();
  const register = await prisma.device.findFirst({
    where: { tenantId, type: 'CAFE_REGISTER' },
    orderBy: { createdAt: 'asc' },
  });

  if (dry) {
    console.log(`Eslestirme kodu ${code} olacak (${register ? register.name : 'yeni kasa acilacak'}).`);
    return code;
  }

  // Kod butun kafelerde benzersiz: baska cihazda duruyorsa once bosaltilir.
  await prisma.device.updateMany({
    where: { pairingCode: code, NOT: { id: register?.id ?? '' } },
    data: { pairingCode: null },
  });

  if (register) {
    await prisma.device.update({
      where: { id: register.id },
      data: { pairingCode: code, pairingUsesLeft: PAIRING_USES, active: true },
    });
    console.log(`Eslestirme kodu ayarlandi: ${code} -> ${register.name}`);
  } else {
    const outlet = await prisma.outlet.findFirst({ where: { tenantId } });
    const created = await prisma.device.create({
      data: {
        tenantId,
        outletId: outlet?.id ?? null,
        name: 'Kafe Kasa',
        type: 'CAFE_REGISTER',
        pairingCode: code,
        pairingUsesLeft: PAIRING_USES,
        active: true,
      },
    });
    console.log(`Yeni kasa acildi: ${created.name}, eslestirme kodu ${code}`);
  }
  return code;
}

async function main() {
  const args = process.argv.slice(2);
  const dry = args.includes('--dry');
  const tenantArg = args.find((a) => a.startsWith('--tenant='))?.split('=')[1];
  const codeArg = args.find((a) => a.startsWith('--code='))?.split('=')[1];

  const tenant = await pickTenant(tenantArg);
  console.log(`Hedef tenant: ${tenant.name} (${tenant.slug})${dry ? ' [DENEME]' : ''}`);

  const cleared = await clearOldMenu(tenant.id, dry);
  const imported = await importMenu(tenant.id, dry);
  const pairingCode = codeArg ? await setPairingCode(tenant.id, codeArg, dry) : null;

  console.log('--- Ozet ---');
  console.log(`Silinen eski urun     : ${cleared.deleted}`);
  console.log(`Pasife alinan urun    : ${cleared.archived}`);
  console.log(`Silinen eski kategori : ${cleared.categoriesRemoved}`);
  console.log(`Eklenen kategori      : ${imported.categoryCount}`);
  console.log(`Eklenen urun          : ${imported.productCount}`);
  if (pairingCode) console.log(`Kasa eslestirme kodu  : ${pairingCode}`);
  if (dry) console.log('Deneme modu: veritabaninda degisiklik yapilmadi.');
}

main()
  .catch((error) => {
    console.error('HATA:', error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
