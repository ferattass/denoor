import { PaymentMethod, toKurus } from '@denoor/shared';
import { describe, expect, it } from 'vitest';
import { OkcError, OkcErrorCode } from '../errors';
import type { OkcSaleRequest } from '../types';
import { PavoUniCloudDriver, pavoReference, type PavoUniCloudOptions } from './pavo-unicloud-driver';

/**
 * Sahte Pavo bulutu.
 *
 * Cihazin davranisi senaryoyla belirlenir: kac yoklamadan sonra ve ne cevap
 * verecegi. Gercek cihaz olmadan cift fis ve belirsizlik dallarini sinamanin
 * tek yolu budur.
 */
type DeviceAnswer =
  | { kind: 'success'; afterPolls: number }
  | { kind: 'error'; afterPolls: number; code: number; message: string }
  | { kind: 'never' };

interface FakeLink {
  id: number;
  reference: string;
  body: Record<string, unknown>;
  polls: number;
  withdrawn: boolean;
}

class FakePavoCloud {
  readonly calls: Array<{ path: string; auth: string | undefined; body: Record<string, unknown> }> = [];
  readonly links: FakeLink[] = [];
  answer: DeviceAnswer = { kind: 'success', afterPolls: 1 };
  /** Bir sonraki CreateLinkRequest talebi olusturur ama cevap yolda kaybolur */
  dropNextCreateResponse = false;
  /** Bir sonraki PaymentLink cagrisi 401 doner */
  expireTokenOnce = false;
  cancelSucceeds = true;
  terminalKeysIssued = 0;
  /** Cihaz ekraninda eslestirme onaylandi mi */
  pairingApproved = false;

  readonly fetch: typeof fetch = async (input, init) => {
    const url = String(input);
    const path = url.replace('https://pavo.test/api/', '');
    const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
    const auth = (init?.headers as Record<string, string> | undefined)?.Authorization;
    this.calls.push({ path, auth, body });

    if (path.startsWith('PaymentLinkIntegration/') && this.expireTokenOnce) {
      this.expireTokenOnce = false;
      return new Response('', { status: 401 });
    }

    switch (path) {
      case 'ApiAuthentication/Authenticate':
        return json({ result: 'OK', accessToken: `access-${body.apiKey as string}` });
      case 'Merchant/TerminalApiKey/CreateTerminalApikeyForUniCloud':
        this.terminalKeysIssued += 1;
        return json({ Success: true, Message: null, Data: 'terminal-key-1' });
      case 'PaymentLinkIntegration/CreateLinkRequest': {
        const link: FakeLink = {
          id: 700 + this.links.length + 1,
          reference: body.PaymentLinkReference as string,
          body,
          polls: 0,
          withdrawn: false,
        };
        this.links.push(link);
        if (this.dropNextCreateResponse) {
          this.dropNextCreateResponse = false;
          throw new TypeError('fetch failed');
        }
        return json({ Success: true, Message: null, Data: { Id: link.id, StatusId: 1 } });
      }
      case 'PaymentLinkIntegration/CheckLinkRequest': {
        const link = this.links.find(
          (item) => item.id === body.PaymentLinkId || item.reference === body.PaymentLinkReference,
        );
        if (!link) return json({ Success: false, Message: 'Kayit bulunamadi', Data: null });
        link.polls += 1;
        return json({ Success: true, Message: null, Data: { Id: link.id, StatusId: 1, Response: this.responseFor(link) } });
      }
      case 'PaymentLinkIntegration/CancelLinkRequest': {
        const link = this.links.find((item) => item.id === body.PaymentLinkId);
        if (link && this.cancelSucceeds) link.withdrawn = true;
        return json({ Success: this.cancelSucceeds, Message: null });
      }
      case 'PaymentLinkIntegration/PairingRequest':
      case 'PaymentLinkIntegration/CheckPairing':
        return json({
          Success: true,
          Message: null,
          Data: {
            Id: 177,
            TargetSerialNo: body.TargetSerialNo,
            IsActive: true,
            IsApproved: this.pairingApproved,
            PairingCode: '529263',
            ApproveTime: this.pairingApproved ? '2026-10-22T12:00:00' : null,
          },
        });
      default:
        return new Response('not found', { status: 404 });
    }
  };

  private responseFor(link: FakeLink): string | null {
    if (link.withdrawn) return null;
    const answer = this.answer;
    if (answer.kind === 'never' || link.polls < answer.afterPolls) return null;
    if (answer.kind === 'error') {
      return JSON.stringify({ HasError: true, ErrorCode: answer.code, Message: answer.message, Data: null });
    }
    const sale = (link.body.Request as { Sale: Record<string, unknown> }).Sale;
    return JSON.stringify({
      HasError: false,
      ErrorCode: null,
      Message: null,
      Data: {
        Id: 9000 + link.id,
        SaleNumber: `SN${link.id}`,
        AddedSaleItems: ((sale.AddedSaleItems as Array<Record<string, unknown>> | undefined) ?? []).map(
          (item, index) => ({
            Id: 100 * link.id + index + 1,
            Name: item.Name,
            ItemQuantity: item.ItemQuantity,
            UnitPriceAmount: item.UnitPriceAmount,
            TotalPriceAmount: item.TotalPriceAmount,
            VATRate: 10,
          }),
        ),
        SaleDate: '2026-10-22T12:00:00',
        TotalPrice: sale.TotalPrice ?? link.body.PaymentAmount,
        TerminalSerialNo: 'PAV960000079',
        Taxes: [{ TaxRate: 10, TotalTaxAmount: 31.82, TotalAmount: 350 }],
        AddedPayments: [
          {
            PaymentAmount: 350,
            PaymentTypeId: 2,
            PaymentMediatorId: 2,
            OnlinePayment: { CardNo: '5282********7979', AuthorizationCode: '743203', AcquirerName: 'Test Bankasi' },
          },
        ],
        FinancialDocuments: [{ InvoiceNo: 'API2026000000184' }],
      },
    });
  }

  created(): Array<Record<string, unknown>> {
    return this.calls.filter((call) => call.path.endsWith('CreateLinkRequest')).map((call) => call.body);
  }
}

function json(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
}

/** Sanal saat: bekleme aninda gecer, testler saniyelerce beklemez */
function driverWith(cloud: FakePavoCloud, overrides: Partial<PavoUniCloudOptions> = {}) {
  let clock = 0;
  const savedKeys: string[] = [];
  const driver = new PavoUniCloudDriver({
    baseUrl: 'https://pavo.test/api/',
    appToken: 'APP',
    apiKey: 'KEY',
    merchantUid: 'MERCHANT',
    serialNo: 'PAV960000079',
    sourceFingerprint: 'orvia-test',
    terminalReference: 'Kasa-1',
    refererApp: 'Orvia',
    refererAppVersion: '1.2.0',
    paymentTimeoutMs: 60_000,
    pollIntervalsMs: [3_000],
    fetch: cloud.fetch,
    sleep: async (ms) => {
      clock += ms;
    },
    now: () => clock,
    onTerminalApiKey: (key) => {
      savedKeys.push(key);
    },
    ...overrides,
  });
  return { driver, savedKeys };
}

const sale = (clientRef: string, overrides: Partial<OkcSaleRequest> = {}): OkcSaleRequest => ({
  clientRef,
  lines: [
    { name: 'Filtre Kahve', quantity: 2, unitPrice: toKurus(85), vatRate: 10 },
    { name: 'Cheesecake', quantity: 1, unitPrice: toKurus(180), vatRate: 10 },
  ],
  payments: [{ method: PaymentMethod.CARD, amount: toKurus(350) }],
  ...overrides,
});

describe('Pavo UniCloud yetkilendirme', () => {
  it('cihaz anahtarini bir kez uretir, saklatir ve PaymentLink cagrilarinda kullanir', async () => {
    const cloud = new FakePavoCloud();
    const { driver, savedKeys } = driverWith(cloud);

    await driver.sale(sale('SALE-1'));
    await driver.sale(sale('SALE-2'));

    expect(cloud.terminalKeysIssued).toBe(1);
    expect(savedKeys).toEqual(['terminal-key-1']);
    const keyCall = cloud.calls.find((call) => call.path.includes('TerminalApiKey'));
    expect(keyCall?.auth).toBe('Bearer access-KEY');
    expect(keyCall?.body).toEqual({ MerchantUid: 'MERCHANT', SerialNo: 'PAV960000079' });
    const linkCalls = cloud.calls.filter((call) => call.path.startsWith('PaymentLinkIntegration/'));
    expect(linkCalls.every((call) => call.auth === 'Bearer terminal-key-1')).toBe(true);
  });

  it('kayitli anahtar varsa yeniden uretmez', async () => {
    const cloud = new FakePavoCloud();
    const { driver } = driverWith(cloud, { terminalApiKey: 'stored-key' });
    await driver.sale(sale('SALE-1'));
    expect(cloud.terminalKeysIssued).toBe(0);
    expect(cloud.calls[0]?.auth).toBe('Bearer stored-key');
  });

  it("'reauth' modunda cihaz anahtariyla ikinci token alir", async () => {
    const cloud = new FakePavoCloud();
    const { driver } = driverWith(cloud, { terminalAuth: 'reauth' });
    await driver.sale(sale('SALE-1'));
    const link = cloud.calls.find((call) => call.path.endsWith('CreateLinkRequest'));
    expect(link?.auth).toBe('Bearer access-terminal-key-1');
  });

  it('401 alinca yetkiyi bir kez yenileyip ayni istegi tekrarlar', async () => {
    const cloud = new FakePavoCloud();
    const { driver } = driverWith(cloud, { terminalApiKey: 'stored-key' });
    cloud.expireTokenOnce = true;
    const receipt = await driver.sale(sale('SALE-1'));
    expect(receipt.receiptNo).toBe('SN701');
    // Reddedilen anahtarin yerine yenisi uretildi
    expect(cloud.terminalKeysIssued).toBe(1);
    // 401 alan CreateLinkRequest talep olusturmadi; tekrarinda tek talep var.
    expect(cloud.links).toHaveLength(1);
  });
});

describe('Pavo UniCloud satis', () => {
  it('Sale modelini dogru kurar ve fis bilgisini cevaptan okur', async () => {
    const cloud = new FakePavoCloud();
    const { driver } = driverWith(cloud);

    const receipt = await driver.sale(sale('SALE-ORDER-1'));

    const [created] = cloud.created();
    const reference = pavoReference('SALE-ORDER-1');
    expect(created).toMatchObject({
      LinkType: 'P',
      RequestedMethod: 'P',
      PaymentLinkReference: reference,
      TargetSerialNo: 'PAV960000079',
      SourceTerminalReference: 'Kasa-1',
      PaymentAmount: 350,
      PushNow: true,
    });
    const saleBody = (created?.Request as { Sale: Record<string, unknown> }).Sale;
    expect(saleBody).toMatchObject({
      IntegrationSaleType: 1,
      MainDocumentType: 1,
      OrderNo: reference,
      RefererApp: 'Orvia',
      RefererAppVersion: '1.2.0',
      GrossPrice: 350,
      TotalPrice: 350,
    });
    expect(saleBody.AddedSaleItems).toEqual([
      {
        Name: 'Filtre Kahve',
        IsGeneric: false,
        UnitCode: 'C62',
        TaxGroupCode: 'KDV10',
        ItemQuantity: 2,
        UnitPriceAmount: 85,
        GrossPriceAmount: 170,
        TotalPriceAmount: 170,
      },
      {
        Name: 'Cheesecake',
        IsGeneric: false,
        UnitCode: 'C62',
        TaxGroupCode: 'KDV10',
        ItemQuantity: 1,
        UnitPriceAmount: 180,
        GrossPriceAmount: 180,
        TotalPriceAmount: 180,
      },
    ]);
    // Odeme araci eslemesi verilmedi: cihaz kasiyere sorar.
    expect(saleBody.PaymentInformations).toBeUndefined();

    expect(receipt).toMatchObject({
      clientRef: 'SALE-ORDER-1',
      receiptNo: 'SN701',
      ekuNo: 'API2026000000184',
      deviceSerial: 'PAV960000079',
      total: toKurus(350),
      payments: [{ method: PaymentMethod.CARD, amount: toKurus(350) }],
      cardSlip: { bank: 'Test Bankasi', maskedPan: '5282********7979', authCode: '743203' },
    });
    expect(receipt.vatTotals[0]).toEqual({ rate: 10, gross: 35_000, vat: 3_182, net: 31_818 });
  });

  it('sepet indirimini PriceEffect olarak gonderir; odeme indirimli toplamla tutmali', async () => {
    const cloud = new FakePavoCloud();
    const { driver } = driverWith(cloud);
    await driver.sale(
      sale('SALE-DISC', {
        discount: { type: 'AMOUNT', value: toKurus(50) },
        payments: [{ method: PaymentMethod.CASH, amount: toKurus(300) }],
      }),
    );
    const saleBody = (cloud.created()[0]?.Request as { Sale: Record<string, unknown> }).Sale;
    expect(saleBody).toMatchObject({ GrossPrice: 350, TotalPrice: 300, PriceEffect: { Type: 2, Amount: 50 } });
    expect(cloud.created()[0]?.PaymentAmount).toBe(300);
  });

  it('kurus yuvarlamasi: 3 x 33,33 TL = 99,99 TL', async () => {
    const cloud = new FakePavoCloud();
    const { driver } = driverWith(cloud);
    await driver.sale(
      sale('SALE-ROUND', {
        lines: [{ name: 'Kurabiye', quantity: 3, unitPrice: 3_333, vatRate: 10 }],
        payments: [{ method: PaymentMethod.CASH, amount: 9_999 }],
      }),
    );
    const saleBody = (cloud.created()[0]?.Request as { Sale: Record<string, unknown> }).Sale;
    expect(saleBody).toMatchObject({ GrossPrice: 99.99, TotalPrice: 99.99 });
  });

  it('odeme araci eslemesi tamsa PaymentInformations gonderir', async () => {
    const cloud = new FakePavoCloud();
    const { driver } = driverWith(cloud, { mediatorByMethod: { CASH: 1, CARD: 2 } });
    await driver.sale(
      sale('SALE-SPLIT', {
        payments: [
          { method: PaymentMethod.CASH, amount: toKurus(100) },
          { method: PaymentMethod.CARD, amount: toKurus(250) },
        ],
      }),
    );
    const saleBody = (cloud.created()[0]?.Request as { Sale: Record<string, unknown> }).Sale;
    expect(saleBody.PaymentInformations).toEqual([
      { Mediator: 1, Amount: 100, CurrencyCode: 'TRY' },
      { Mediator: 2, Amount: 250, CurrencyCode: 'TRY' },
    ]);
  });

  it('tutmayan odeme toplamini buluta hic gondermez', async () => {
    const cloud = new FakePavoCloud();
    const { driver } = driverWith(cloud);
    await expect(
      driver.sale(sale('SALE-BAD', { payments: [{ method: PaymentMethod.CASH, amount: toKurus(10) }] })),
    ).rejects.toMatchObject({ code: OkcErrorCode.INVALID_REQUEST });
    expect(cloud.links).toHaveLength(0);
  });

  it('cihazin kesin hatasi belirsiz SAYILMAZ (satis yapilmadi)', async () => {
    const cloud = new FakePavoCloud();
    cloud.answer = { kind: 'error', afterPolls: 1, code: 20, message: 'Cihaz meşgul' };
    const { driver } = driverWith(cloud);
    const error = await driver.sale(sale('SALE-BUSY')).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(OkcError);
    expect(error).toMatchObject({ code: OkcErrorCode.DEVICE_BUSY, deviceCode: '20', indeterminate: false });
  });

  it('129 (tekrarlanan OrderNo) belirsiz sayilir', async () => {
    const cloud = new FakePavoCloud();
    cloud.answer = { kind: 'error', afterPolls: 1, code: 129, message: 'Order No ayni' };
    const { driver } = driverWith(cloud);
    await expect(driver.sale(sale('SALE-129'))).rejects.toMatchObject({ indeterminate: true });
  });

  it('cihaz sure icinde cevap vermezse belirsiz zaman asimi doner', async () => {
    const cloud = new FakePavoCloud();
    cloud.answer = { kind: 'never' };
    const { driver } = driverWith(cloud);
    await expect(driver.sale(sale('SALE-SLOW'))).rejects.toMatchObject({
      code: OkcErrorCode.TIMEOUT,
      indeterminate: true,
    });
    expect(cloud.links).toHaveLength(1);
  });

  it('talep olustu ama cevap kayboldu: belirsiz hata, ikinci talep YOK', async () => {
    const cloud = new FakePavoCloud();
    cloud.dropNextCreateResponse = true;
    const { driver } = driverWith(cloud);
    await expect(driver.sale(sale('SALE-LOST'))).rejects.toMatchObject({ indeterminate: true });
    expect(cloud.links).toHaveLength(1);
  });
});

describe('Pavo UniCloud kurtarma', () => {
  it('kaybolan cevaptan sonra cihaz satisi tamamladiysa fisi bulur', async () => {
    const cloud = new FakePavoCloud();
    cloud.dropNextCreateResponse = true;
    const { driver } = driverWith(cloud);
    await driver.sale(sale('SALE-REC')).catch(() => undefined);

    const recovery = await driver.recover('SALE-REC');
    expect(recovery).toMatchObject({ found: true, receipt: { receiptNo: 'SN701', clientRef: 'SALE-REC' } });
    expect(cloud.created()).toHaveLength(1);
  });

  it('hic olusmamis talep icin bilinmeyen referans der', async () => {
    const cloud = new FakePavoCloud();
    const { driver } = driverWith(cloud);
    await expect(driver.recover('SALE-NONE')).resolves.toEqual({ found: false, reason: 'UNKNOWN_REF' });
  });

  it('bekleyen talebi geri cekebildiyse "basilmadi" der', async () => {
    const cloud = new FakePavoCloud();
    cloud.answer = { kind: 'never' };
    const { driver } = driverWith(cloud);
    await driver.sale(sale('SALE-WD')).catch(() => undefined);

    await expect(driver.recover('SALE-WD')).resolves.toEqual({ found: false, reason: 'NOT_PRINTED' });
    expect(cloud.links[0]?.withdrawn).toBe(true);
  });

  it('bekleyen talep geri cekilemezse belirsizlik surer (hata firlatir)', async () => {
    const cloud = new FakePavoCloud();
    cloud.answer = { kind: 'never' };
    cloud.cancelSucceeds = false;
    const { driver } = driverWith(cloud);
    await driver.sale(sale('SALE-STUCK')).catch(() => undefined);

    await expect(driver.recover('SALE-STUCK')).rejects.toMatchObject({ indeterminate: true });
  });

  it('cihazin kesin hata verdigi talep "basilmadi" sayilir', async () => {
    const cloud = new FakePavoCloud();
    cloud.answer = { kind: 'error', afterPolls: 1, code: 194, message: 'Cihaz hazır değil' };
    const { driver } = driverWith(cloud);
    await driver.sale(sale('SALE-NR')).catch(() => undefined);
    await expect(driver.recover('SALE-NR')).resolves.toEqual({ found: false, reason: 'NOT_PRINTED' });
  });
});

describe('Pavo UniCloud iptal', () => {
  it('tam iptali SaleNumber ile C talebi olarak gonderir', async () => {
    const cloud = new FakePavoCloud();
    const { driver } = driverWith(cloud);
    await driver.refund({
      clientRef: 'REFUND-1',
      originalReceiptNo: 'SN701',
      originalTotal: toKurus(350),
      lines: [],
      payments: [{ method: PaymentMethod.CARD, amount: toKurus(350) }],
    });
    const [created] = cloud.created();
    expect(created).toMatchObject({ RequestedMethod: 'C', PaymentAmount: 350 });
    expect((created?.Request as { Sale: Record<string, unknown> }).Sale).toMatchObject({
      IntegrationSaleType: 0,
      SaleNumber: 'SN701',
    });
  });

  it('kismi iadeyi reddeder', async () => {
    const cloud = new FakePavoCloud();
    const { driver } = driverWith(cloud);
    await expect(
      driver.refund({
        clientRef: 'REFUND-2',
        originalReceiptNo: 'SN701',
        originalTotal: toKurus(350),
        lines: [],
        payments: [{ method: PaymentMethod.CARD, amount: toKurus(100) }],
      }),
    ).rejects.toMatchObject({ code: OkcErrorCode.INVALID_REQUEST });
    expect(cloud.links).toHaveLength(0);
  });
});

describe('Pavo UniCloud siralama', () => {
  it('ayni anda gelen iki satis buluta sirayla gider', async () => {
    const cloud = new FakePavoCloud();
    const { driver } = driverWith(cloud);
    await Promise.all([driver.sale(sale('SALE-A')), driver.sale(sale('SALE-B'))]);
    const order = cloud.calls
      .filter((call) => call.path.startsWith('PaymentLinkIntegration/'))
      .map((call) => call.path.split('/')[1]);
    // A tamamen bitmeden (cevabi okunmadan) B'nin talebi birakilmamali.
    expect(order).toEqual(['CreateLinkRequest', 'CheckLinkRequest', 'CreateLinkRequest', 'CheckLinkRequest']);
  });

  it('referans clientRef ile sabittir ve 20 karakterdir', () => {
    expect(pavoReference('SALE-x-1')).toBe(pavoReference('SALE-x-1'));
    expect(pavoReference('SALE-x-1')).not.toBe(pavoReference('SALE-x-2'));
    expect(pavoReference('SALE-x-1')).toMatch(/^[0-9A-F]{20}$/);
  });
});

describe('Pavo UniCloud eslestirme', () => {
  it('eslestirme talebi acar, kodu verir ve onayi yoklar', async () => {
    const cloud = new FakePavoCloud();
    const { driver } = driverWith(cloud);

    const pairing = await driver.pair('outlet-1');
    expect(pairing).toMatchObject({ pairingId: 177, pairingCode: '529263', approved: false });
    const request = cloud.calls.find((call) => call.path.endsWith('PairingRequest'));
    expect(request?.body).toEqual({
      SourceFingerPrint: 'orvia-test',
      TargetSerialNo: 'PAV960000079',
      ApplicationName: 'Orvia',
      SourceReference: 'outlet-1',
    });

    cloud.pairingApproved = true;
    const checked = await driver.checkPairing(177);
    expect(checked.approved).toBe(true);
    expect(checked.approvedAt).toBeInstanceOf(Date);
    expect(cloud.calls.at(-1)?.body).toEqual({ PairingId: 177, TargetSerialNo: 'PAV960000079' });
  });
});

describe('Pavo UniCloud kismi iade', () => {
  async function soldReceipt(cloud: FakePavoCloud) {
    const { driver } = driverWith(cloud);
    const receipt = await driver.sale(sale('SALE-1'));
    return { driver, receipt };
  }

  it('satis cevabindan Pavo satis ve kalem kimliklerini saklar', async () => {
    const { receipt } = await soldReceipt(new FakePavoCloud());
    expect(receipt.vendor).toEqual({
      pavo: 'sale',
      saleId: 9701,
      items: [
        { id: 70101, name: 'Filtre Kahve', quantity: 2, unitPrice: toKurus(85), total: toKurus(170), vatRate: 10 },
        { id: 70102, name: 'Cheesecake', quantity: 1, unitPrice: toKurus(180), total: toKurus(180), vatRate: 10 },
      ],
    });
  });

  it('tutari kalemlere sirayla dagitir (PartialReturn, 6)', async () => {
    const cloud = new FakePavoCloud();
    const { driver, receipt } = await soldReceipt(cloud);

    const refund = await driver.refund({
      clientRef: 'REFUND-1',
      originalReceiptNo: receipt.receiptNo,
      originalTotal: receipt.total,
      originalVendor: receipt.vendor!,
      lines: [],
      payments: [{ method: PaymentMethod.CARD, amount: toKurus(200) }],
    });

    const body = cloud.created()[1]!;
    expect(body.RequestedMethod).toBe('C');
    expect(body.PaymentAmount).toBe(200);
    const request = (body.Request as { Sale: Record<string, unknown> }).Sale;
    expect(request.IntegrationSaleType).toBe(6);
    expect(request.RelatedSaleId).toBe(9701);
    expect(request.AddedSaleItems).toEqual([
      expect.objectContaining({ RelatedSaleItemId: 70101, ItemQuantity: 2, ReturnAmount: 170, TotalPriceAmount: 170 }),
      expect.objectContaining({ RelatedSaleItemId: 70102, ItemQuantity: 0.167, ReturnAmount: 30, TaxGroupCode: 'KDV10' }),
    ]);
    expect(refund.vendor).toEqual({
      pavo: 'return',
      returned: [
        { itemId: 70101, amount: toKurus(170) },
        { itemId: 70102, amount: toKurus(30) },
      ],
    });
  });

  it('onceki iadeleri duser, kalani asan iadeyi buluta gondermez', async () => {
    const cloud = new FakePavoCloud();
    const { driver, receipt } = await soldReceipt(cloud);
    const prior = { pavo: 'return', returned: [{ itemId: 70101, amount: toKurus(170) }] };

    await driver.refund({
      clientRef: 'REFUND-2',
      originalReceiptNo: receipt.receiptNo,
      originalTotal: receipt.total,
      originalVendor: receipt.vendor!,
      priorRefundVendors: [prior],
      lines: [],
      payments: [{ method: PaymentMethod.CARD, amount: toKurus(180) }],
    });
    const items = (cloud.created()[1]!.Request as { Sale: { AddedSaleItems: Array<Record<string, unknown>> } }).Sale
      .AddedSaleItems;
    // Kalan tutar tam satisa esit olsa da once iade yapildigi icin iptal DEGIL kismi iade
    expect(items).toEqual([expect.objectContaining({ RelatedSaleItemId: 70102, ItemQuantity: 1, ReturnAmount: 180 })]);

    await expect(
      driver.refund({
        clientRef: 'REFUND-3',
        originalReceiptNo: receipt.receiptNo,
        originalTotal: receipt.total,
        originalVendor: receipt.vendor!,
        priorRefundVendors: [prior],
        lines: [],
        payments: [{ method: PaymentMethod.CARD, amount: toKurus(200) }],
      }),
    ).rejects.toMatchObject({ code: OkcErrorCode.INVALID_REQUEST });
    expect(cloud.created()).toHaveLength(2);
  });

  it('cihaz iadeyi almazsa talep geri cekilir ve kesin hata doner', async () => {
    const cloud = new FakePavoCloud();
    const { driver, receipt } = await soldReceipt(cloud);
    cloud.answer = { kind: 'never' };

    const error = await driver
      .refund({
        clientRef: 'REFUND-4',
        originalReceiptNo: receipt.receiptNo,
        originalTotal: receipt.total,
        lines: [],
        payments: [{ method: PaymentMethod.CARD, amount: receipt.total }],
      })
      .catch((reason: OkcError) => reason);
    expect(error).toBeInstanceOf(OkcError);
    expect((error as OkcError).indeterminate).toBe(false);
    expect(cloud.links[1]?.withdrawn).toBe(true);
  });

  it('iade geri cekilemezse belirsiz hata doner', async () => {
    const cloud = new FakePavoCloud();
    const { driver, receipt } = await soldReceipt(cloud);
    cloud.answer = { kind: 'never' };
    cloud.cancelSucceeds = false;

    await expect(
      driver.refund({
        clientRef: 'REFUND-5',
        originalReceiptNo: receipt.receiptNo,
        lines: [],
        payments: [{ method: PaymentMethod.CARD, amount: receipt.total }],
      }),
    ).rejects.toMatchObject({ code: OkcErrorCode.TIMEOUT, indeterminate: true });
  });
});
