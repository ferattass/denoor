/**
 * Baslangic verisi.
 *
 * Idempotenttir: tekrar tekrar calistirilabilir, var olan kayitlari gunceller.
 * Gercek kurulumda kullanicilar/urunler buradan baslar, isletme kendi
 * duzenlemesini yonetim panelinden yapar.
 */
import { PrismaClient, type Prisma } from '@prisma/client';
import { hashPin } from '../src/common/crypto';
import { tenantExtension } from '../src/prisma/tenant.extension';
import { runAsSystem, runAsTenant } from '../src/prisma/tenant-context';

// Sunucudaki ile AYNI sorgu katmani kullanilir: boylece seed sirasinda
// tenantId'yi tek tek yazmak gerekmez ve isletme sinirinin gercekten
// calistigi her kurulumda dogrulanmis olur.
const prisma = new PrismaClient().$extends(tenantExtension());

/** Baslangic kafesi. Ikinci bir kafe icin platform panelinden "Yeni kafe" kullanilir. */
const TENANT_SLUG = process.env.SEED_TENANT_SLUG ?? 'denoor-merkez';
const TENANT_NAME = process.env.SEED_TENANT_NAME ?? 'DENOOR';

/** DENOOR ekibinin ilk yonetici hesabi (platform paneli girisi) */
const PLATFORM_EMAIL = process.env.SEED_PLATFORM_EMAIL ?? 'yonetim@denoor.local';
const PLATFORM_PASSWORD = process.env.SEED_PLATFORM_PASSWORD ?? 'denoor-degistir';

/** TL -> kurus */
const tl = (value: number): number => Math.round(value * 100);

const CAFE_VAT = 10;
const STORE_VAT = 10;

async function seedSettings(): Promise<void> {
  const settings: Record<string, Prisma.InputJsonValue> = {
    businessName: 'DENOOR',
    receiptFooter: ['Bizi tercih ettiginiz icin tesekkurler', 'Afiyet olsun'],
    maxDiscountPercent: 50,
    autoDeductRecipes: true,
    cashDifferenceWarning: tl(50),
  };
  const tenantId = await tenantIdBySlug();
  for (const [key, value] of Object.entries(settings)) {
    await prisma.setting.upsert({
      where: { tenantId_key: { tenantId, key } },
      create: { key, value },
      update: { value },
    });
  }
}

/**
 * Baslangic birimleri: alt katta kafe, ust katta magaza.
 * Isletmenin baska subeleri varsa panelden eklenir.
 */
/**
 * Birim id'leri seed calisirken belirlenir.
 *
 * Sabit id kullanilamaz: goc sirasinda birimler zaten olusmus olabilir
 * ("Kafe" adi isletme icinde benzersizdir). Bu yuzden ADA gore aranir,
 * yoksa acilir. Boylece seed hem bos kuruluma hem gocmus kuruluma uyar.
 */
let OUTLET_CAFE = '';
let OUTLET_STORE = '';

async function seedOutlets(): Promise<void> {
  const outlets = [
    { name: 'Kafe', kind: 'CAFE' as const, code: 'KAFE', sortOrder: 1 },
    { name: 'Magaza', kind: 'STORE' as const, code: 'MGZ', sortOrder: 2 },
  ];

  for (const outlet of outlets) {
    const existing = await prisma.outlet.findFirst({ where: { name: outlet.name } });
    const saved = existing
      ? await prisma.outlet.update({
          where: { id: existing.id },
          data: { kind: outlet.kind, code: outlet.code },
        })
      : await prisma.outlet.create({ data: outlet });

    if (outlet.kind === 'CAFE') OUTLET_CAFE = saved.id;
    else OUTLET_STORE = saved.id;
  }
}

/**
 * Baslangic kadrosu.
 *
 * Roller istasyona gore: kafede TEK hesap vardir (kasa gun boyu acik kalir),
 * mutfak ve magazada kisi secilir cunku stok hareketi ve puantaj kisiye
 * yazilir. Isletme sahipleri kasada gorunmez; uzaktan yonetim panelinden
 * baglanir.
 */
async function seedUsers(): Promise<void> {
  const people = [
    { id: 'u-sahip1', name: 'Isletme Sahibi 1', role: 'SAHIP' as const, pin: '1111', hourlyRate: 0 },
    { id: 'u-sahip2', name: 'Isletme Sahibi 2', role: 'SAHIP' as const, pin: '2222', hourlyRate: 0 },
    { id: 'u-kafe', name: 'Kafe', role: 'KAFE' as const, pin: '3333', hourlyRate: 0 },
    { id: 'u-magaza', name: 'Magaza', role: 'MAGAZA' as const, pin: '4444', hourlyRate: tl(150) },
    { id: 'u-mutfak1', name: 'Mutfak 1', role: 'MUTFAK' as const, pin: '5555', hourlyRate: tl(160) },
    { id: 'u-mutfak2', name: 'Mutfak 2', role: 'MUTFAK' as const, pin: '6666', hourlyRate: tl(160) },
  ];

  for (const person of people) {
    const { hash, salt } = hashPin(person.pin);
    await prisma.user.upsert({
      where: { id: person.id },
      create: {
        id: person.id,
        name: person.name,
        role: person.role,
        pinHash: hash,
        pinSalt: salt,
        hourlyRate: person.hourlyRate,
      },
      // PIN sifirlamak icin seed tekrar calistirilabilir
      update: { name: person.name, role: person.role, pinHash: hash, pinSalt: salt },
    });
  }

  // Eski surumlerden kalan ornek hesaplar giris ekranini doldurmasin.
  // SILINMEZ, pasife alinir: gecmis adisyon ve puantaj kayitlari bu
  // kullanicilara bagli, silinirse rapor gecmisi kopar.
  const eskiOrnekHesaplar = [
    'u-yonetim', 'u-kerem', 'u-kasa', 'u-garson', 'u-komi', 'u-mutfak',
    'u-serkan', 'u-ahmet', 'u-ayse', 'u-mehmet',
  ];
  await prisma.user.updateMany({
    where: { id: { in: eskiOrnekHesaplar } },
    data: { active: false },
  });
}

/** Baslangic cihazlarinin eslestirme kodu kac cihaz baglar */
const BASLANGIC_KOD_HAKKI = 10;

async function seedDevices(): Promise<void> {
  const devices = [
    { id: 'd-cafe', name: 'Kafe Kasasi', type: 'CAFE_REGISTER' as const, pairingCode: 'KAFE01', outletId: OUTLET_CAFE },
    { id: 'd-store', name: 'Magaza Kasasi', type: 'STORE_REGISTER' as const, pairingCode: 'MAGAZA01', outletId: OUTLET_STORE },
    { id: 'd-tablet', name: 'Garson Tableti', type: 'WAITER_TABLET' as const, pairingCode: 'TABLET01', outletId: OUTLET_CAFE },
    { id: 'd-kitchen', name: 'Mutfak Telefonu', type: 'KITCHEN_PHONE' as const, pairingCode: 'MUTFAK01', outletId: OUTLET_CAFE },
    { id: 'd-admin', name: 'Yonetim Paneli', type: 'ADMIN_PANEL' as const, pairingCode: 'YONETIM01', outletId: OUTLET_CAFE },
  ];

  for (const device of devices) {
    const existing = await prisma.device.findUnique({ where: { id: device.id } });
    // Eslestirilmis cihazin anahtarini bozma; yalnizca adi guncelle.
    if (existing?.tokenHash) {
      await prisma.device.update({ where: { id: device.id }, data: { name: device.name } });
      continue;
    }
    // Kod tek kullanimlik degil: baslangicta 10 cihaz baglar, yonetim
    // panelden bu sayiyi degistirebilir.
    await prisma.device.upsert({
      where: { id: device.id },
      create: { ...device, pairingUsesLeft: BASLANGIC_KOD_HAKKI },
      update: {
        name: device.name,
        type: device.type,
        pairingCode: device.pairingCode,
        pairingUsesLeft: BASLANGIC_KOD_HAKKI,
        outletId: device.outletId,
      },
    });
  }
}

async function seedTables(): Promise<void> {
  const areas = [
    { id: 'a-salon', name: 'Salon', sortOrder: 1, count: 8, prefix: '' },
    { id: 'a-bahce', name: 'Bahce', sortOrder: 2, count: 5, prefix: 'B' },
    { id: 'a-ustkat', name: 'Ust Kat', sortOrder: 3, count: 4, prefix: 'U' },
  ];

  for (const area of areas) {
    await prisma.area.upsert({
      where: { id: area.id },
      create: { id: area.id, name: area.name, sortOrder: area.sortOrder, outletId: OUTLET_CAFE },
      update: { name: area.name, sortOrder: area.sortOrder },
    });

    for (let index = 1; index <= area.count; index += 1) {
      const name = area.prefix ? `${area.prefix}${index}` : String(index).padStart(2, '0');
      const id = `t-${area.id}-${index}`;
      await prisma.cafeTable.upsert({
        where: { id },
        create: {
          id,
          outletId: OUTLET_CAFE,
          areaId: area.id,
          name,
          seats: 4,
          posX: ((index - 1) % 4) * 25,
          posY: Math.floor((index - 1) / 4) * 30,
        },
        update: { name, areaId: area.id },
      });
    }
  }
}

interface SeedProduct {
  id: string;
  name: string;
  price: number;
  isKitchen?: boolean;
}

async function seedCafeMenu(): Promise<void> {
  const menu: Array<{ id: string; name: string; sortOrder: number; products: SeedProduct[] }> = [
    {
      id: 'c-sicak',
      name: 'Sicak Icecekler',
      sortOrder: 1,
      products: [
        { id: 'p-cay', name: 'Ince Belli Cay', price: 25 },
        { id: 'p-turk-kahve', name: 'Turk Kahvesi', price: 45 },
        { id: 'p-filtre', name: 'Filtre Kahve', price: 55 },
        { id: 'p-latte', name: 'Latte', price: 70 },
        { id: 'p-salep', name: 'Salep', price: 60 },
        { id: 'p-bitki', name: 'Bitki Cayi', price: 40 },
      ],
    },
    {
      id: 'c-soguk',
      name: 'Soguk Icecekler',
      sortOrder: 2,
      products: [
        { id: 'p-portakal', name: 'Taze Sikma Portakal', price: 65 },
        { id: 'p-limonata', name: 'Limonata', price: 55 },
        { id: 'p-ice-latte', name: 'Ice Latte', price: 75 },
        { id: 'p-soda', name: 'Soda', price: 25, isKitchen: false },
        { id: 'p-ayran', name: 'Ayran', price: 30, isKitchen: false },
      ],
    },
    {
      id: 'c-pasta',
      name: 'Pastalar',
      sortOrder: 3,
      products: [
        { id: 'p-sansebastian', name: 'San Sebastian Cheesecake', price: 120 },
        { id: 'p-cikolatali', name: 'Cikolatali Pasta', price: 110 },
        { id: 'p-cheesecake', name: 'Cheesecake', price: 115 },
        { id: 'p-tiramisu', name: 'Tiramisu', price: 105 },
        { id: 'p-havuclu', name: 'Havuclu Kek', price: 85 },
      ],
    },
    {
      id: 'c-firin',
      name: 'Firin',
      sortOrder: 4,
      products: [
        { id: 'p-simit', name: 'Gevrek Simit', price: 15 },
        { id: 'p-pogaca', name: 'Pogaca', price: 25 },
        { id: 'p-acma', name: 'Acma', price: 20 },
        { id: 'p-kruvasan', name: 'Kruvasan', price: 45 },
      ],
    },
    {
      id: 'c-kahvalti',
      name: 'Kahvalti',
      sortOrder: 5,
      products: [
        { id: 'p-serpme', name: 'Serpme Kahvalti', price: 350 },
        { id: 'p-menemen', name: 'Menemen', price: 140 },
        { id: 'p-omlet', name: 'Omlet', price: 110 },
      ],
    },
  ];

  for (const category of menu) {
    await prisma.category.upsert({
      where: { id: category.id },
      create: {
        id: category.id,
        name: category.name,
        channel: 'CAFE',
        sortOrder: category.sortOrder,
      },
      update: { name: category.name, sortOrder: category.sortOrder },
    });

    for (const [index, product] of category.products.entries()) {
      await prisma.product.upsert({
        where: { id: product.id },
        create: {
          id: product.id,
          categoryId: category.id,
          name: product.name,
          price: tl(product.price),
          vatRate: CAFE_VAT,
          isKitchen: product.isKitchen ?? true,
          sortOrder: index,
        },
        update: {
          name: product.name,
          price: tl(product.price),
          categoryId: category.id,
          sortOrder: index,
        },
      });
    }
  }
}

async function seedIngredients(): Promise<void> {
  const ingredients: Array<{
    id: string;
    name: string;
    kind?: 'CONSUMABLE' | 'EQUIPMENT';
    unit: 'KG' | 'G' | 'L' | 'ML' | 'PCS' | 'PACK';
    currentQty: number;
    criticalQty: number;
    unitCost: number;
  }> = [
    { id: 'i-un', name: 'Un', unit: 'KG' as const, currentQty: 3.5, criticalQty: 5, unitCost: tl(32) },
    { id: 'i-seker', name: 'Toz Seker', unit: 'KG' as const, currentQty: 12, criticalQty: 5, unitCost: tl(38) },
    { id: 'i-yag', name: 'Aycicek Yagi', unit: 'L' as const, currentQty: 9, criticalQty: 4, unitCost: tl(78) },
    { id: 'i-tereyagi', name: 'Tereyagi', unit: 'KG' as const, currentQty: 2.4, criticalQty: 2, unitCost: tl(420) },
    { id: 'i-sut', name: 'Sut', unit: 'L' as const, currentQty: 4, criticalQty: 6, unitCost: tl(34) },
    { id: 'i-yumurta', name: 'Yumurta', unit: 'PCS' as const, currentQty: 180, criticalQty: 60, unitCost: tl(7) },
    { id: 'i-kakao', name: 'Kakao', unit: 'KG' as const, currentQty: 1.8, criticalQty: 1, unitCost: tl(310) },
    { id: 'i-santi', name: 'Krem Santi', unit: 'L' as const, currentQty: 6, criticalQty: 3, unitCost: tl(145) },
    { id: 'i-labne', name: 'Labne Peyniri', unit: 'KG' as const, currentQty: 5.5, criticalQty: 3, unitCost: tl(260) },
    { id: 'i-cay', name: 'Cay', unit: 'KG' as const, currentQty: 7, criticalQty: 3, unitCost: tl(290) },
    { id: 'i-kahve', name: 'Kahve Cekirdegi', unit: 'KG' as const, currentQty: 0.4, criticalQty: 1, unitCost: tl(850) },
    { id: 'i-filtre', name: 'Filtre Kahve', unit: 'KG' as const, currentQty: 2.2, criticalQty: 1, unitCost: tl(620) },
    { id: 'i-portakal', name: 'Portakal', unit: 'KG' as const, currentQty: 14, criticalQty: 8, unitCost: tl(45) },
    // Demirbas: tukenmez, yalnizca kirilinca/kaybolunca duser
    { id: 'i-bardak', name: 'Cam Bardak', kind: 'EQUIPMENT' as const, unit: 'PCS' as const, currentQty: 96, criticalQty: 40, unitCost: tl(28) },
    { id: 'i-fincan', name: 'Fincan', kind: 'EQUIPMENT' as const, unit: 'PCS' as const, currentQty: 34, criticalQty: 40, unitCost: tl(65) },
    { id: 'i-tabak', name: 'Servis Tabagi', kind: 'EQUIPMENT' as const, unit: 'PCS' as const, currentQty: 60, criticalQty: 30, unitCost: tl(45) },
    { id: 'i-karton', name: 'Karton Bardak', unit: 'PCS' as const, currentQty: 420, criticalQty: 200, unitCost: tl(4) },
    { id: 'i-pecete', name: 'Pecete', unit: 'PACK' as const, currentQty: 18, criticalQty: 8, unitCost: tl(42) },
    { id: 'i-pipet', name: 'Pipet', unit: 'PACK' as const, currentQty: 7, criticalQty: 4, unitCost: tl(35) },
  ];

  for (const item of ingredients) {
    const { currentQty, criticalQty, ...definition } = item;

    await prisma.ingredient.upsert({
      where: { id: definition.id },
      create: definition,
      update: {
        name: definition.name,
        kind: definition.kind ?? 'CONSUMABLE',
        unit: definition.unit,
        unitCost: definition.unitCost,
      },
    });

    // Miktar tanimda degil, KAFE BIRIMINDE durur. Var olan stok EZILMEZ:
    // gercek miktar stok hareketleriyle degisir.
    await prisma.ingredientStock.upsert({
      where: { outletId_ingredientId: { outletId: OUTLET_CAFE, ingredientId: definition.id } },
      create: { outletId: OUTLET_CAFE, ingredientId: definition.id, currentQty, criticalQty },
      update: { criticalQty },
    });
  }
}

async function seedRecipes(): Promise<void> {
  const recipes = [
    { productId: 'p-cay', ingredientId: 'i-cay', quantity: 0.006 },
    { productId: 'p-turk-kahve', ingredientId: 'i-kahve', quantity: 0.014 },
    { productId: 'p-filtre', ingredientId: 'i-filtre', quantity: 0.018 },
    { productId: 'p-latte', ingredientId: 'i-kahve', quantity: 0.016 },
    { productId: 'p-latte', ingredientId: 'i-sut', quantity: 0.2 },
    { productId: 'p-ice-latte', ingredientId: 'i-kahve', quantity: 0.016 },
    { productId: 'p-ice-latte', ingredientId: 'i-sut', quantity: 0.15 },
    { productId: 'p-ice-latte', ingredientId: 'i-pipet', quantity: 0.02 },
    { productId: 'p-salep', ingredientId: 'i-sut', quantity: 0.25 },
    { productId: 'p-portakal', ingredientId: 'i-portakal', quantity: 0.4 },
    { productId: 'p-menemen', ingredientId: 'i-yumurta', quantity: 3 },
    { productId: 'p-menemen', ingredientId: 'i-yag', quantity: 0.02 },
    { productId: 'p-omlet', ingredientId: 'i-yumurta', quantity: 2 },
    { productId: 'p-omlet', ingredientId: 'i-tereyagi', quantity: 0.015 },
    { productId: 'p-sansebastian', ingredientId: 'i-labne', quantity: 0.12 },
    { productId: 'p-sansebastian', ingredientId: 'i-seker', quantity: 0.04 },
    { productId: 'p-sansebastian', ingredientId: 'i-yumurta', quantity: 1 },
    { productId: 'p-cikolatali', ingredientId: 'i-kakao', quantity: 0.03 },
    { productId: 'p-cikolatali', ingredientId: 'i-un', quantity: 0.06 },
  ];

  for (const recipe of recipes) {
    await prisma.recipeItem.upsert({
      where: {
        productId_ingredientId: {
          productId: recipe.productId,
          ingredientId: recipe.ingredientId,
        },
      },
      create: recipe,
      update: { quantity: recipe.quantity },
    });
  }
}

async function seedStore(): Promise<void> {
  const categories = [
    { id: 's-kiz', name: 'Kiz Cocuk', sortOrder: 1 },
    { id: 's-erkek', name: 'Erkek Cocuk', sortOrder: 2 },
    { id: 's-bebek', name: 'Bebek', sortOrder: 3 },
    { id: 's-dis', name: 'Dis Giyim', sortOrder: 4 },
    { id: 's-aksesuar', name: 'Aksesuar', sortOrder: 5 },
  ];

  for (const category of categories) {
    await prisma.category.upsert({
      where: { id: category.id },
      create: { ...category, channel: 'STORE' },
      update: { name: category.name, sortOrder: category.sortOrder },
    });
  }

  const products = [
    {
      id: 'sp-papatya',
      name: 'Papatya Elbise',
      categoryId: 's-kiz',
      price: 449.9,
      sizes: ['2 Yas', '3 Yas', '4 Yas', '5 Yas', '6 Yas'],
      colors: ['Kirmizi', 'Sari', 'Beyaz'],
    },
    {
      id: 'sp-denim',
      name: 'Denim Tulum',
      categoryId: 's-erkek',
      price: 599.9,
      sizes: ['1 Yas', '2 Yas', '3 Yas', '4 Yas'],
      colors: ['Mavi', 'Acik Mavi'],
    },
    {
      id: 'sp-sweat',
      name: 'Kapusonlu Sweat',
      categoryId: 's-erkek',
      price: 379.9,
      sizes: ['4 Yas', '5 Yas', '6 Yas', '7 Yas', '8 Yas'],
      colors: ['Lacivert', 'Gri', 'Yesil'],
    },
    {
      id: 'sp-body',
      name: "Bebek Body 5'li",
      categoryId: 's-bebek',
      price: 299.9,
      sizes: ['0-3 Ay', '3-6 Ay', '6-9 Ay', '9-12 Ay'],
      colors: ['Karisik'],
    },
    {
      id: 'sp-mont',
      name: 'Puf Mont',
      categoryId: 's-dis',
      price: 899.9,
      sizes: ['3 Yas', '4 Yas', '5 Yas', '6 Yas'],
      colors: ['Pembe', 'Lacivert'],
    },
    {
      id: 'sp-bere',
      name: 'Ponpon Bere',
      categoryId: 's-aksesuar',
      price: 149.9,
      sizes: ['Tek Beden'],
      colors: ['Krem', 'Bordo', 'Mavi'],
    },
  ];

  // Barkod ve stok deterministik uretilir ki seed her calistiginda ayni olsun.
  let barcodeCounter = 8_690_000_000_000;

  for (const product of products) {
    await prisma.storeProduct.upsert({
      where: { id: product.id },
      create: {
        id: product.id,
        name: product.name,
        categoryId: product.categoryId,
        price: tl(product.price),
        vatRate: STORE_VAT,
      },
      update: { name: product.name, price: tl(product.price), categoryId: product.categoryId },
    });

    for (const [sizeIndex, size] of product.sizes.entries()) {
      for (const [colorIndex, color] of product.colors.entries()) {
        barcodeCounter += 1;
        const id = `${product.id}-${sizeIndex}-${colorIndex}`;
        // Bazi beden/renkler bilerek stoksuz — "stoksuz beden kapali" akisi
        // gercek veriyle denenebilsin.
        const stock = (sizeIndex + colorIndex) % 7 === 0 ? 0 : 2 + ((sizeIndex * 3 + colorIndex) % 9);
        await prisma.storeVariant.upsert({
          where: { id },
          create: {
            id,
            productId: product.id,
            size,
            color,
            barcode: String(barcodeCounter),
          },
          update: { size, color },
        });

        // Adet MAGAZA BIRIMINDE durur; var olan adet ezilmez.
        await prisma.variantStock.upsert({
          where: { outletId_variantId: { outletId: OUTLET_STORE, variantId: id } },
          create: { outletId: OUTLET_STORE, variantId: id, stock, criticalStock: 2 },
          update: { criticalStock: 2 },
        });
      }
    }
  }
}

let cachedTenantId: string | null = null;

/** Baslangic kafesini olusturur (varsa gunceller) ve id'sini doner */
async function ensureTenant(): Promise<string> {
  const tenant = await runAsSystem(() =>
    prisma.tenant.upsert({
      where: { slug: TENANT_SLUG },
      create: {
        slug: TENANT_SLUG,
        name: TENANT_NAME,
        plan: 'PRO',
        status: 'ACTIVE',
        activatedAt: new Date(),
      },
      update: { name: TENANT_NAME },
    }),
  );
  cachedTenantId = tenant.id;
  return tenant.id;
}

async function tenantIdBySlug(): Promise<string> {
  if (cachedTenantId) return cachedTenantId;
  return ensureTenant();
}

/** DENOOR ekibinin platform paneline girecegi ilk hesap */
async function seedPlatformUser(): Promise<void> {
  const { hash, salt } = hashPin(PLATFORM_PASSWORD);
  await runAsSystem(() =>
    prisma.platformUser.upsert({
      where: { email: PLATFORM_EMAIL },
      create: {
        email: PLATFORM_EMAIL,
        name: 'Sistem Yoneticisi',
        passwordHash: hash,
        passwordSalt: salt,
        role: 'OWNER',
      },
      update: { passwordHash: hash, passwordSalt: salt, role: 'OWNER' },
    }),
  );
}

async function main(): Promise<void> {
  console.log('DENOOR baslangic verisi yukleniyor...');
  const tenantId = await ensureTenant();
  await seedPlatformUser();
  // Bundan sonraki her sorgu baslangic kafesiyle sinirli calisir.
  return runAsTenant(tenantId, () => seedTenantData());
}

async function seedTenantData(): Promise<void> {
  await seedSettings();
  await seedOutlets();
  await seedUsers();
  await seedDevices();
  await seedTables();
  await seedCafeMenu();
  await seedIngredients();
  await seedRecipes();
  await seedStore();

  const [users, devices, tables, products, ingredients, variants] = await Promise.all([
    prisma.user.count(),
    prisma.device.count(),
    prisma.cafeTable.count(),
    prisma.product.count(),
    prisma.ingredient.count(),
    prisma.storeVariant.count(),
  ]);

  console.log('Hazir.');
  console.table({
    kullanici: users,
    cihaz: devices,
    masa: tables,
    urun: products,
    malzeme: ingredients,
    'magaza varyanti': variants,
  });
  console.log(`\nCihaz eslestirme kodlari (her biri ${BASLANGIC_KOD_HAKKI} cihaz baglar):`);
  console.log('  Kafe Kasasi     KAFE01');
  console.log('  Magaza Kasasi   MAGAZA01');
  console.log('  Garson Tableti  TABLET01');
  console.log('  Mutfak Telefonu MUTFAK01');
  console.log('  Yonetim Paneli  YONETIM01');
  console.log('\nPIN kodlari:');
  console.log('  Isletme Sahibi 1 / 2   1111 / 2222   (yalnizca Yonetim Paneli cihazinda)');
  console.log('  Kafe                   3333          (kafe kasasi ve garson tableti)');
  console.log('  Magaza                 4444');
  console.log('  Mutfak 1 / 2           5555 / 6666');
  console.log(`\nPlatform paneli: ${PLATFORM_EMAIL} / ${PLATFORM_PASSWORD}`);
  console.log('  (uretimde SEED_PLATFORM_PASSWORD ile degistirin)');
}

main()
  .catch((error) => {
    console.error('Seed hatasi:', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
