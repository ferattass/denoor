/**
 * Uctan uca duman testi.
 *
 * Gercek sunucuya gercek HTTP istekleri atar ve bir gunun tamamini oynar:
 * cihaz eslestirme -> giris -> kasa acilisi -> masa -> siparis -> mutfak ->
 * iskonto -> odeme -> mali fis -> stok dusumu -> gun sonu.
 *
 * Kullanim:  node scripts/smoke.mjs [http://localhost:5180]
 */
import { PrismaClient } from '@prisma/client';

const BASE = (process.argv[2] ?? 'http://localhost:5180').replace(/\/$/, '');

/**
 * Test hesaplari — prisma/seed.ts ile AYNI olmali.
 *
 * Daha once PIN'ler dosyanin icine dagilmisti; seed degisince duman testi
 * "PIN hatali" diye durdu ve hata gercek bir arizaya benzedigi icin zaman
 * kaybettirdi. Tek yerde durunca uyumsuzluk ilk bakista gorulur.
 */
const HESAP = {
  /** Kafe kasasinin TEK hesabi — gun boyu acik kalir */
  kafe: { userId: 'u-kafe', pin: '3333' },
  /** Magaza tezgahi */
  magaza: { userId: 'u-magaza', pin: '4444' },
  /** Mutfak personeli — stok hareketi bu kisiye yazilir */
  mutfak: { userId: 'u-mutfak1', pin: '5555' },
};
const prisma = new PrismaClient();

const money = (kurus) =>
  `${(kurus / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} TL`;

let deviceToken = null;
let accessToken = null;
let failures = 0;

function log(step, detail = '') {
  console.log(`  ${step}${detail ? ` — ${detail}` : ''}`);
}

function check(label, condition, detail = '') {
  if (condition) {
    console.log(`  [OK]   ${label}${detail ? ` — ${detail}` : ''}`);
  } else {
    failures += 1;
    console.log(`  [HATA] ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

async function api(method, path, body) {
  const response = await fetch(`${BASE}/api${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(deviceToken ? { 'X-Device-Token': deviceToken } : {}),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) {
    const error = new Error(data?.message ?? `${response.status} ${path}`);
    error.status = response.status;
    error.body = data;
    throw error;
  }
  return data;
}

async function main() {
  console.log(`\nDENOOR duman testi — ${BASE}\n`);

  // Bu test VERI BOZAR: cihaz anahtarini sifirlar, acik vardiyayi kapatir,
  // acik adisyonlari iptal eder. Gercek kasada asla calistirilmamali.
  if (process.env.NODE_ENV === 'production' && process.env.SMOKE_FORCE !== '1') {
    console.error(
      'DURDURULDU: NODE_ENV=production. Bu test veriyi bozar. '
        + 'Gercekten isteniyorsa SMOKE_FORCE=1 verin.',
    );
    process.exit(2);
  }

  // Cihaz daha once eslestirilmisse anahtari bilmiyoruz; test icin sifirla.
  console.log('# Hazirlik');
  await prisma.device.update({
    where: { id: 'd-cafe' },
    data: { tokenHash: null, pairingCode: 'KAFE01', active: true },
  });
  log('kafe kasasi eslestirmeye hazir');

  // Onceki calistirmadan kalan acik adisyon testi sessizce bozar: POST /orders
  // masada acik adisyon varsa YENISINI ACMAZ, mevcudu doner (dogru davranis).
  // Test eski satirlarin uzerine ekleyince sabit beklentiler tutmaz ve her
  // calistirmada sahte hata verir. Temiz sayfadan basla.
  const stale = await prisma.order.updateMany({
    where: { status: 'OPEN' },
    data: { status: 'CANCELLED' },
  });
  await prisma.cafeTable.updateMany({
    where: { status: { not: 'EMPTY' } },
    data: { status: 'EMPTY' },
  });
  if (stale.count > 0) log(`${stale.count} acik adisyon iptal edildi (onceki calistirmadan)`);

  console.log('\n# Cihaz ve giris');
  const paired = await api('POST', '/devices/pair', { pairingCode: 'KAFE01' });
  deviceToken = paired.deviceToken;
  check('cihaz eslestirildi', Boolean(deviceToken), paired.device.name);

  const options = await api('GET', '/auth/users');
  const users = options.users;
  // Kasada TEK hesap gorunmeli: kasiyer her acilista listeden kendini aramaz.
  check(
    'kafe kasasinda tek hesap listelenir',
    users.length === 1 && users[0].role === 'KAFE',
    `${users.length} hesap — ${users.map((u) => u.name).join(', ')}`,
  );
  check(
    'giris ekrani cihazi taniyor',
    options.device?.type === 'CAFE_REGISTER',
    `${options.device?.name} / ${options.device?.type}`,
  );

  const login = await api('POST', '/auth/login', HESAP.kafe);
  accessToken = login.accessToken;
  check('kafe girisi', login.user.role === 'KAFE', login.user.name);

  // Garson tabletinde odeme yetkisi OLMAMALI; kafe kasasinda olmali.
  check('kasada odeme yetkisi var', login.permissions.includes('payment.take'));
  check('kasada gun sonu yetkisi var', login.permissions.includes('report.z'));

  console.log('\n# Yazarkasa');
  const okc = await api('GET', '/okc/status');
  check('yazarkasa cevrimici', okc.online === true, `${okc.driver} / ${okc.device?.model ?? '-'}`);
  if (!okc.fiscal) log('UYARI', 'sahte surucu — basilan fis MALI DEGILDIR');

  console.log('\n# Kasa acilisi');
  const currentShift = await api('GET', '/shifts/current');
  if (currentShift) {
    log('acik vardiya bulundu, kapatiliyor');
    await api('POST', '/shifts/close', { countedCash: 0, force: true }).catch(() => undefined);
  }
  const shift = await api('POST', '/shifts/open', { openingFloat: 100_000 });
  check('vardiya acildi', shift.status === 'OPEN', `acilis ${money(shift.openingFloat)}`);

  console.log('\n# Siparis');
  const plan = await api('GET', '/orders/table-plan');
  const table = plan[0].tables[0];
  check('masa plani geldi', plan.length >= 1, `${plan.length} bolge, ilk masa ${table.name}`);

  const menu = await api('GET', '/products/menu');
  const findProduct = (name) =>
    menu.flatMap((category) => category.products).find((product) => product.name === name);
  const cay = findProduct('Ince Belli Cay');
  const cheesecake = findProduct('San Sebastian Cheesecake');
  const kahve = findProduct('Turk Kahvesi');
  check('menu geldi', Boolean(cay && cheesecake && kahve), `${menu.length} kategori`);

  const order = await api('POST', '/orders', { tableId: table.id, guestCount: 3 });
  check('adisyon acildi', order.status === 'OPEN', order.code);

  await api('POST', `/orders/${order.id}/lines`, { productId: cay.id, quantity: 3 });
  await api('POST', `/orders/${order.id}/lines`, { productId: cheesecake.id, quantity: 2 });
  const withCoffee = await api('POST', `/orders/${order.id}/lines`, {
    productId: kahve.id,
    quantity: 1,
    note: 'Orta sekerli',
  });
  // 3x25 + 2x120 + 1x45 = 360 TL
  check('adisyon toplami dogru', withCoffee.total === 36_000, money(withCoffee.total));
  check('KDV icerden hesaplandi', withCoffee.vatTotal === 3_273, money(withCoffee.vatTotal));

  // Ayni urunu tekrar ekleyince yeni satir acilmamali, adet artmali.
  const merged = await api('POST', `/orders/${order.id}/lines`, { productId: cay.id, quantity: 1 });
  const cayLines = merged.lines.filter((line) => line.name === 'Ince Belli Cay');
  check('ayni urun birlestirildi', cayLines.length === 1, `adet ${Number(cayLines[0].quantity)}`);

  console.log('\n# Mutfak ve stok');
  const beforeStock = await api('GET', '/inventory');
  const cayStockBefore = Number(beforeStock.find((i) => i.name === 'Cay').currentQty);

  const sent = await api('POST', `/orders/${order.id}/send-kitchen`);
  check('mutfaga iletildi', sent.sentCount >= 3, `${sent.sentCount} kalem`);

  const queue = await api('GET', '/orders/kitchen');
  check('mutfak kuyrugunda gorunuyor', queue.length >= 3, `${queue.length} kalem bekliyor`);

  const afterStock = await api('GET', '/inventory');
  const cayStockAfter = Number(afterStock.find((i) => i.name === 'Cay').currentQty);
  // 4 cay x 0.006 kg = 0.024 kg
  check(
    'recete stoktan dustu',
    Math.abs(cayStockBefore - cayStockAfter - 0.024) < 0.0001,
    `${cayStockBefore} -> ${cayStockAfter} kg`,
  );

  console.log('\n# Iskonto ve odeme');
  const discounted = await api('POST', `/orders/${order.id}/discount`, {
    type: 'PERCENT',
    value: 10,
    reason: 'Sadik musteri',
  });
  // 385 TL uzerinden %10 -> 346.50
  check('iskonto uygulandi', discounted.total === 34_650, money(discounted.total));

  const lineSum = discounted.lines
    .filter((line) => !line.isVoid)
    .reduce((total, line) => total + line.gross, 0);
  check('satir toplami adisyon toplamina esit', lineSum === discounted.total, money(lineSum));

  const balance = await api('GET', `/payments/order/${order.id}/balance`);
  check('kalan bakiye dogru', balance.due === discounted.total, money(balance.due));

  const payment = await api('POST', `/payments/order/${order.id}`, {
    parts: [{ method: 'CASH', amount: balance.due, tendered: 40_000 }],
  });
  check('mali fis kesildi', payment.state === 'COMPLETED', `fis no ${payment.receiptNo}`);
  check('para ustu dogru', payment.change === 40_000 - balance.due, money(payment.change));

  const paidOrder = await api('GET', `/orders/${order.id}`);
  check('adisyon kapandi', paidOrder.status === 'PAID');

  const planAfter = await api('GET', '/orders/table-plan');
  const tableAfter = planAfter[0].tables.find((t) => t.id === table.id);
  check('masa bosaldi', tableAfter.status === 'EMPTY' && tableAfter.order === null);

  console.log('\n# Fis ciktisi');
  const receipt = await api('GET', `/payments/order/${order.id}/receipt`);
  check('fis olustu', receipt.fiscal?.receiptNo === payment.receiptNo, receipt.fiscal?.receiptNo);
  check('fis toplami dogru', receipt.total === discounted.total, money(receipt.total));

  console.log('\n# Yetki kontrolu');
  // Kasada mudur yok: iskonto kasanin kendi isi. Kontrol yetkiyle degil
  // TAVANLA saglanir — ayardaki yuzde asilirsa sunucu reddeder.
  check('kasa iskonto yapabilir', login.permissions.includes('order.discount'));
  const order2 = await api('POST', '/orders', { tableId: plan[0].tables[1].id });
  await api('POST', `/orders/${order2.id}/discount`, { type: 'PERCENT', value: 10 });
  check('tavanin altindaki iskonto gecti', true);

  let tavanRed = false;
  try {
    await api('POST', `/orders/${order2.id}/discount`, { type: 'PERCENT', value: 99 });
  } catch (error) {
    tavanRed = error.status === 403;
  }
  check('tavani asan iskonto sunucuda engellendi', tavanRed);

  // Kafe hesabi mutfak stogunu dusuremez: stok kime yazildigi onemli.
  check('kasada mutfak stok yetkisi yok', !login.permissions.includes('kitchen.consume'));
  await api('POST', `/orders/${order2.id}/cancel`, { reason: 'Test temizligi' });

  console.log('\n# Magaza (ust kat)');
  const cafeDeviceToken = deviceToken;
  const cafeAccessToken = accessToken;

  await prisma.device.update({
    where: { id: 'd-store' },
    data: { tokenHash: null, pairingCode: 'MAGAZA01', active: true },
  });
  const storePaired = await api('POST', '/devices/pair', { pairingCode: 'MAGAZA01' });
  deviceToken = storePaired.deviceToken;
  accessToken = null;
  const storeLogin = await api('POST', '/auth/login', HESAP.magaza);
  accessToken = storeLogin.accessToken;
  check('magaza kasasi acildi', storeLogin.device.type === 'STORE_REGISTER', storeLogin.device.name);
  check(
    'magaza kasasinda adisyon yetkisi YOK',
    !storeLogin.permissions.includes('order.create'),
  );

  const storeShift = await api('GET', '/shifts/current');
  if (storeShift) await api('POST', '/shifts/close', { countedCash: 0, force: true }).catch(() => undefined);
  await api('POST', '/shifts/open', { openingFloat: 50_000 });

  const matrix = await api('GET', '/store/stock');
  const product = matrix.find((item) => item.variants.some((variant) => variant.stock > 1));
  const variant = product.variants.find((item) => item.stock > 1);
  check('stok matrisi geldi', matrix.length >= 5, `${matrix.length} urun`);

  const scanned = await api('GET', `/store/barcode/${variant.barcode}`);
  check('barkod okundu', scanned.variantId === variant.id, `${scanned.name} ${scanned.size}/${scanned.color}`);

  const storeSale = await api('POST', '/store/sales', {
    lines: [{ barcode: variant.barcode, quantity: 1 }],
  });
  check('magaza satisi olusturuldu', storeSale.total === scanned.price, money(storeSale.total));

  const storePayment = await api('POST', `/store/sales/${storeSale.id}/pay`, {
    parts: [{ method: 'CARD', amount: storeSale.total }],
  });
  check('magaza fisi kesildi', storePayment.state === 'COMPLETED', `fis no ${storePayment.receiptNo}`);

  const matrixAfter = await api('GET', '/store/stock');
  const variantAfter = matrixAfter
    .flatMap((item) => item.variants)
    .find((item) => item.id === variant.id);
  check('varyant stogu dustu', variantAfter.stock === variant.stock - 1, `${variant.stock} -> ${variantAfter.stock}`);

  const storeReturn = await api('POST', '/store/returns', {
    originalSaleId: storeSale.id,
    type: 'RETURN',
    reason: 'Beden olmadi',
    lines: [{ variantId: variant.id, quantity: 1, restock: true }],
  });
  const matrixAfterReturn = await api('GET', '/store/stock');
  const variantReturned = matrixAfterReturn
    .flatMap((item) => item.variants)
    .find((item) => item.id === variant.id);
  check('iade stoga geri girdi', variantReturned.stock === variant.stock, `${variantReturned.stock} adet`);
  check('iade tutari dogru', storeReturn.total === scanned.price, money(storeReturn.total));

  await api('POST', '/shifts/close', { countedCash: 50_000, force: true });

  console.log('\n# Puantaj');
  deviceToken = cafeDeviceToken;
  accessToken = cafeAccessToken;
  const clockIn = await api('POST', '/staff/clock-in', {});
  check('mesai baslatildi', clockIn.status === 'OPEN');
  const activeStaff = await api('GET', '/staff/active');
  check('iceridekiler listelendi', activeStaff.length >= 1, `${activeStaff.length} kisi`);
  const clockOut = await api('POST', '/staff/clock-out', { breakMinutes: 0 });
  check('mesai bitirildi', clockOut.status === 'CLOSED');

  console.log('\n# Gider ve raporlar');
  // Gunluk rapor gun icindeki TUM giderleri toplar; ayni gun ikinci kez
  // calistirilirsa onceki gider de icindedir. Bu yuzden mutlak tutara degil,
  // bu testin ekledigi FARKA bakilir.
  const beforeExpense = (await api('GET', '/reports/daily')).expenses;
  await api('POST', '/expenses', {
    category: 'Hal/Manav',
    description: 'Portakal',
    amount: 25_000,
    method: 'CASH',
  });
  const daily = await api('GET', '/reports/daily');
  check('gunluk ciro raporu', daily.revenue.total > 0, `kafe ${money(daily.revenue.cafe)} + magaza ${money(daily.revenue.store)}`);
  check(
    'gider rapora dustu',
    daily.expenses - beforeExpense === 25_000,
    money(daily.expenses - beforeExpense),
  );

  const topProducts = await api('GET', '/reports/top-products');
  check('en cok satanlar geldi', topProducts.length >= 1, topProducts[0]?.name ?? '-');

  // --- REGRESYON: fisi kesilemeyen tahsilat kasaya girmemeli ---------------
  // Yazarkasa hata verirse belge FAILED olur ve tahsilat gecersiz sayilir:
  // adisyonun bakiyesi yeniden acilir, kasiyer tekrar tahsil eder. O halde
  // kasa beklentisi de o parayi saymamali. Bir donem iki yer ayri liste
  // kullandigi icin kasa gun sonunda o tutar kadar EKSIK cikiyordu.
  console.log('');
  console.log('# Basarisiz fis kasaya girmemeli');
  const xBefore = await api('GET', '/shifts/x-report');
  await prisma.fiscalDocument.update({
    where: { id: payment.documentId },
    data: { state: 'FAILED' },
  });
  const xFailed = await api('GET', '/shifts/x-report');
  check(
    'FAILED belge kasa beklentisinden dusuldu',
    xBefore.totals.cashSales - xFailed.totals.cashSales === discounted.total,
    `${money(xBefore.totals.cashSales)} -> ${money(xFailed.totals.cashSales)}`,
  );
  const dueAfterFail = await api('GET', `/payments/order/${order.id}/balance`);
  check(
    'bakiye hesabi da ayni sonucu veriyor',
    dueAfterFail.due === discounted.total,
    money(dueAfterFail.due),
  );
  // Belgeyi geri al ki gun sonu kontrolleri bozulmasin.
  await prisma.fiscalDocument.update({
    where: { id: payment.documentId },
    data: { state: 'COMPLETED' },
  });

  console.log('\n# Gun sonu');
  const xReport = await api('GET', '/shifts/x-report');
  check('X raporu alindi', xReport.totals.cashSales === discounted.total, money(xReport.totals.cashSales));
  // acilis 1.000 + nakit satis 346,50 - kasadan odenen gider 250
  check(
    'kasada olmasi gereken dogru',
    xReport.totals.expectedCash === 100_000 + discounted.total - 25_000,
    money(xReport.totals.expectedCash),
  );

  const dayEnd = await api('POST', '/shifts/close', {
    countedCash: xReport.totals.expectedCash,
    notes: 'Duman testi',
  });
  check('vardiya kapandi', dayEnd.shift.status === 'CLOSED');
  check('kasa farki yok', dayEnd.difference === 0, money(dayEnd.difference));
  check('Z raporu alindi', Boolean(dayEnd.deviceReport), `Z no ${dayEnd.shift.zReportNo ?? '-'}`);

  console.log(
    `\n${failures === 0 ? 'TUM ADIMLAR GECTI' : `${failures} ADIM BASARISIZ`}\n`,
  );
  process.exitCode = failures === 0 ? 0 : 1;
}

main()
  .catch((error) => {
    console.error('\nTest hatasi:', error.message, error.body ?? '');
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
