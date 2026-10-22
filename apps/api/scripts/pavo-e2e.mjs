/**
 * Pavo uctan uca denemesi — SAHTE Pavo bulutuyla.
 *
 * Gercek cihaz ve Pavo hesabi olmadan butun zinciri oynar:
 * panelden cihaz ekle -> eslestir -> cihazda onay -> kasada kartla odeme ->
 * fis Pavo'dan -> kismi iade -> kalan iade -> anahtar sifreli mi.
 *
 * Betik sahte bulutu kendisi acar (varsayilan 5190). Sunucu ONCEDEN su
 * ayarlarla baslatilmis olmali:
 *   PAVO_ENABLED=true PAVO_BASE_URL=http://localhost:5190/api/
 *   PAVO_APP_TOKEN=APP PAVO_API_KEY=KEY PAVO_SECRET_KEY=<16+ karakter>
 *
 * Kullanim:  node scripts/pavo-e2e.mjs [http://localhost:5180] [platform-parolasi]
 * VERI BOZAR (kafe kasasini yeniden eslestirir) — gercek sunucuda calistirmayin.
 */
import { createServer } from 'node:http';
import { PrismaClient } from '@prisma/client';

const BASE = (process.argv[2] ?? 'http://localhost:5180').replace(/\/$/, '');
const PLATFORM = { email: 'yonetim@denoor.local', password: process.argv[3] ?? 'denoor-degistir' };
const PAVO_PORT = Number(process.env.PAVO_FAKE_PORT ?? 5190);
const SERIAL = 'PAV960000079';
const TERMINAL_KEY = 'terminal-key-GIZLI-123';

const prisma = new PrismaClient();
let failures = 0;

function check(label, condition, detail = '') {
  if (!condition) failures += 1;
  console.log(`  [${condition ? 'OK' : 'HATA'}]${condition ? '  ' : ''} ${label}${detail ? ` — ${detail}` : ''}`);
}

// ------------------------------------------------------------------ sahte bulut

const cloud = { calls: [], links: [], approved: false };

function deviceAnswer(link) {
  const sale = link.body.Request.Sale;
  const items = (sale.AddedSaleItems ?? []).map((item, index) => ({
    Id: link.id * 100 + index + 1,
    Name: item.Name,
    ItemQuantity: item.ItemQuantity,
    UnitPriceAmount: item.UnitPriceAmount,
    TotalPriceAmount: item.TotalPriceAmount,
    VATRate: 10,
  }));
  const total = link.body.PaymentAmount;
  return JSON.stringify({
    HasError: false,
    ErrorCode: null,
    Message: null,
    Data: {
      Id: 5000 + link.id,
      SaleNumber: `SN${link.id}`,
      SaleDate: new Date().toISOString(),
      TotalPrice: total,
      TerminalSerialNo: SERIAL,
      AddedSaleItems: items,
      Taxes: [{ TaxRate: 10, TotalTaxAmount: Math.round((total / 11) * 100) / 100, TotalAmount: total }],
      AddedPayments: [{ PaymentAmount: total, PaymentTypeId: 2, OnlinePayment: { CardNo: '5282********7979' } }],
      FinancialDocuments: [{ InvoiceNo: `EAR2026${String(link.id).padStart(9, '0')}` }],
    },
  });
}

const server = createServer((request, response) => {
  let raw = '';
  request.on('data', (chunk) => (raw += chunk));
  request.on('end', () => {
    const path = request.url.replace(/^\/api\//, '');
    const body = raw ? JSON.parse(raw) : {};
    const auth = request.headers.authorization;
    cloud.calls.push({ path, auth, body });
    const send = (data, status = 200) => {
      response.writeHead(status, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify(data));
    };

    if (path.startsWith('PaymentLinkIntegration/') && auth !== `Bearer ${TERMINAL_KEY}`) {
      return send({ message: 'yetkisiz' }, 401);
    }
    switch (path) {
      case 'ApiAuthentication/Authenticate':
        return send({ accessToken: `access-${body.apiKey}` });
      case 'Merchant/TerminalApiKey/CreateTerminalApikeyForUniCloud':
        return send({ Success: true, Data: TERMINAL_KEY });
      case 'PaymentLinkIntegration/PairingRequest':
      case 'PaymentLinkIntegration/CheckPairing':
        return send({
          Success: true,
          Data: {
            Id: 177,
            IsActive: true,
            IsApproved: cloud.approved,
            PairingCode: '529263',
            ApproveTime: cloud.approved ? new Date().toISOString() : null,
          },
        });
      case 'PaymentLinkIntegration/CreateLinkRequest': {
        const link = { id: 700 + cloud.links.length + 1, reference: body.PaymentLinkReference, body, polls: 0 };
        cloud.links.push(link);
        return send({ Success: true, Data: { Id: link.id, StatusId: 1 } });
      }
      case 'PaymentLinkIntegration/CheckLinkRequest': {
        const link = cloud.links.find((l) => l.id === body.PaymentLinkId || l.reference === body.PaymentLinkReference);
        if (!link) return send({ Success: false, Message: 'yok', Data: null });
        link.polls += 1;
        // Cihaz ikinci yoklamada cevap verir (musteri karti okutmus olur)
        return send({ Success: true, Data: { Id: link.id, StatusId: 1, Response: link.polls >= 2 ? deviceAnswer(link) : null } });
      }
      case 'PaymentLinkIntegration/CancelLinkRequest':
        return send({ Success: true });
      default:
        return send({ message: 'yok' }, 404);
    }
  });
});

// ------------------------------------------------------------------ istemci

async function call(method, path, body, token, deviceToken) {
  const response = await fetch(`${BASE}/api${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(deviceToken ? { 'X-Device-Token': deviceToken } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${data?.message ?? text}`);
  return data;
}

async function main() {
  await new Promise((resolve) => server.listen(PAVO_PORT, resolve));
  console.log(`\nPavo uctan uca — sunucu ${BASE}, sahte bulut :${PAVO_PORT}\n`);

  console.log('# Panel: cihaz ekle ve eslestir');
  const { accessToken: platformToken } = await call('POST', '/platform/login', PLATFORM);
  const tenants = await call('GET', '/platform/tenants', undefined, platformToken);
  const tenant = (tenants.items ?? tenants)[0];
  const inside = await call('GET', `/platform/tenants/${tenant.id}/inside`, undefined, platformToken);
  const cafe = inside.outlets.find((outlet) => outlet.kind === 'CAFE');

  // Onceki calistirmadan kalan kayit varsa temizle
  await prisma.pavoTerminal.deleteMany({ where: { serialNo: SERIAL } });
  const terminal = await call(
    'POST',
    `/platform/tenants/${tenant.id}/pavo`,
    { outletId: cafe.id, label: 'Kasa Pavo', merchantUid: 'MERCHANT-1', serialNo: SERIAL },
    platformToken,
  );
  check('cihaz tanimlandi', terminal.serialNo === SERIAL && !terminal.paired);

  const pairing = await call('POST', `/platform/tenants/${tenant.id}/pavo/${terminal.id}/pair`, {}, platformToken);
  check('eslestirme kodu geldi', pairing.pairingCode === '529263' && !pairing.paired);
  const before = await call('POST', `/platform/tenants/${tenant.id}/pavo/${terminal.id}/check`, {}, platformToken);
  check('onaydan once eslesmemis', before.paired === false);
  cloud.approved = true;
  const after = await call('POST', `/platform/tenants/${tenant.id}/pavo/${terminal.id}/check`, {}, platformToken);
  check('cihazda onaydan sonra eslesti', after.paired === true);

  console.log('\n# Kasa: kartla odeme Pavo cihazindan');
  await prisma.device.update({ where: { id: 'd-cafe' }, data: { tokenHash: null, pairingCode: 'KAFE01', active: true } });
  await prisma.order.updateMany({ where: { status: 'OPEN' }, data: { status: 'CANCELLED' } });
  await prisma.cafeTable.updateMany({ where: { status: { not: 'EMPTY' } }, data: { status: 'EMPTY' } });
  const { deviceToken } = await call('POST', '/devices/pair', { pairingCode: 'KAFE01' });
  const login = await call('POST', '/auth/login', { userId: 'u-kafe', pin: '3333' }, undefined, deviceToken);
  const token = login.accessToken;
  const api = (method, path, body) => call(method, path, body, token, deviceToken);

  const okc = await api('GET', '/okc/status');
  check('kasa Pavo surucusunu goruyor', okc.driver === 'pavo-unicloud' && okc.fiscal === true, okc.driver);

  const shift = await api('GET', '/shifts/current');
  if (shift) await api('POST', '/shifts/close', { countedCash: 0, force: true }).catch(() => undefined);
  await api('POST', '/shifts/open', { openingFloat: 0 });

  const plan = await api('GET', '/orders/table-plan');
  const menu = await api('GET', '/products/menu');
  const product = (name) => menu.flatMap((c) => c.products).find((p) => p.name === name);
  const order = await api('POST', '/orders', { tableId: plan[0].tables[0].id });
  await api('POST', `/orders/${order.id}/lines`, { productId: product('Ince Belli Cay').id, quantity: 2 });
  await api('POST', `/orders/${order.id}/lines`, { productId: product('San Sebastian Cheesecake').id, quantity: 1 });
  const balance = await api('GET', `/payments/order/${order.id}/balance`);

  const started = Date.now();
  const payment = await api('POST', `/payments/order/${order.id}`, { parts: [{ method: 'CARD', amount: balance.due }] });
  check('fis Pavo cihazindan kesildi', payment.state === 'COMPLETED' && /^SN\d+$/.test(payment.receiptNo ?? ''), `${payment.receiptNo}, ${Date.now() - started} ms`);
  const sale = cloud.links.at(-1).body;
  check('tutar buluta dogru gitti', Math.round(sale.PaymentAmount * 100) === balance.due, `${sale.PaymentAmount} TL`);
  check('satir sayisi dogru', sale.Request.Sale.AddedSaleItems.length === 2);

  const document = await prisma.fiscalDocument.findFirst({ where: { orderId: order.id, type: 'SALE' } });
  check('belgede Pavo satis kimligi saklandi', document?.raw?.vendor?.pavo === 'sale', `saleId ${document?.raw?.vendor?.saleId}`);
  check('e-Arsiv numarasi kaydedildi', Boolean(document?.ekuNo), document?.ekuNo ?? '-');

  console.log('\n# Iade');
  const partialAmount = 1_000;
  await api('POST', '/payments/refund', { orderId: order.id, amount: partialAmount, method: 'CARD', reason: 'Test kismi iade' });
  const partial = cloud.links.at(-1).body;
  check('kismi iade PartialReturn olarak gitti', partial.RequestedMethod === 'C' && partial.Request.Sale.IntegrationSaleType === 6,
    `RelatedSaleId ${partial.Request.Sale.RelatedSaleId}`);

  const rest = balance.due - partialAmount;
  await api('POST', '/payments/refund', { orderId: order.id, amount: rest, method: 'CARD', reason: 'Test kalan iade' });
  const second = cloud.links.at(-1).body.Request.Sale;
  const returned = second.AddedSaleItems.reduce((sum, item) => sum + Math.round(item.ReturnAmount * 100), 0);
  check('kalan iade onceki iadeyi dusup gitti', second.IntegrationSaleType === 6 && returned === rest, `${returned / 100} TL`);

  await api('POST', '/payments/refund', { orderId: order.id, amount: 1, method: 'CARD', reason: 'Fazla iade' })
    .then(() => check('iade edilebilir tutari asan iade reddedildi', false))
    .catch(() => check('iade edilebilir tutari asan iade reddedildi', true));

  console.log('\n# Guvenlik');
  const stored = await prisma.pavoTerminal.findUnique({ where: { serialNo: SERIAL } });
  check('cihaz anahtari sifreli saklandi', stored.terminalApiKeyEnc?.startsWith('v1:') && !stored.terminalApiKeyEnc.includes(TERMINAL_KEY));
  const listed = await call('GET', `/platform/tenants/${tenant.id}/pavo`, undefined, platformToken);
  check('panel cevabinda anahtar yok', !JSON.stringify(listed).includes(TERMINAL_KEY) && !JSON.stringify(listed).includes('v1:'));

  console.log('\n# Temizlik');
  await call('POST', `/platform/tenants/${tenant.id}/pavo/${terminal.id}/deactivate`, {}, platformToken);
  check('cihaz pasiflestirildi', true);

  console.log(failures === 0 ? '\nHepsi gecti.\n' : `\n${failures} kontrol BASARISIZ.\n`);
}

main()
  .catch((error) => {
    failures += 1;
    console.error('\nDURDU:', error.message);
  })
  .finally(async () => {
    server.close();
    await prisma.$disconnect();
    process.exit(failures === 0 ? 0 : 1);
  });
