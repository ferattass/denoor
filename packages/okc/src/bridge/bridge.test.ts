import { PaymentMethod, toKurus } from '@denoor/shared';
import { describe, expect, it } from 'vitest';
import { MockOkcDriver } from '../drivers/mock-driver';
import { OkcError, OkcErrorCode } from '../errors';
import { encodeJob, encodeText, layoutColumns } from '../printer/escpos';
import { MemoryPrinter, MissingPrinter } from '../printer/network-printer';
import { PrinterError, PrinterErrorCode, type PrinterJob } from '../printer/types';
import type { OkcDriver, OkcSaleRequest } from '../types';
import { BridgeAgent } from './bridge-agent';
import { BridgeOkcDriver, BridgePrinter, type BridgeLink } from './bridge-driver';
import {
  BridgeCommandKind,
  isDocumentCommand,
  parseCommand,
  type BridgeCommand,
  type BridgeResponse,
} from './protocol';

const sale = (clientRef: string): OkcSaleRequest => ({
  clientRef,
  lines: [
    { name: 'Filtre Kahve', quantity: 2, unitPrice: toKurus(85), vatRate: 10 },
    { name: 'Cheesecake', quantity: 1, unitPrice: toKurus(180), vatRate: 10 },
  ],
  payments: [{ method: PaymentMethod.CASH, amount: toKurus(350) }],
});

const printJob = (jobRef: string): PrinterJob => ({
  jobRef,
  blocks: [
    { type: 'text', text: 'DENOOR', align: 'center', bold: true },
    { type: 'line' },
    { type: 'columns', left: 'Filtre Kahve x2', right: '170,00' },
  ],
  cut: true,
});

/**
 * Sunucu ile kopru arasindaki kanalin testteki karsiligi.
 *
 * Mesajlar JSON'dan gecirilir; gercek hayatta da oyle tasiniyor. Boylece
 * "tarih tel uzerinde metne donuyor" gibi sinsi hatalar testte yakalanir.
 */
class SahteKanal implements BridgeLink {
  readonly name = 'sahte-kopru';
  connected = true;
  /** Cevabi bilerek dusur: kopru sustu / ag koptu senaryosu */
  cevapDusur = false;
  /** Cevabin kimligini bozarak yanlis eslesme senaryosu uret */
  kimligiBoz = false;
  readonly gonderilen: BridgeCommand[] = [];

  constructor(private readonly agent: BridgeAgent) {}

  isConnected(): boolean {
    return this.connected;
  }

  async send(command: BridgeCommand): Promise<BridgeResponse> {
    this.gonderilen.push(command);
    const wire = JSON.parse(JSON.stringify(command)) as unknown;
    const response = await this.agent.handle(wire);

    if (this.cevapDusur) {
      // Sunucu tarafindaki kayit defterinin (BridgeRegistry) yaptigi sey:
      // cevapsiz kalan belge komutu AKIBETI BILINMEZ sayilir.
      throw new OkcError(OkcErrorCode.TIMEOUT, 'Kopru cevap vermedi', {
        indeterminate: isDocumentCommand(command.kind),
      });
    }
    const round = JSON.parse(JSON.stringify(response)) as BridgeResponse;
    return this.kimligiBoz ? { ...round, id: 'baska-komut' } : round;
  }
}

async function kur(options: { printer?: MemoryPrinter | MissingPrinter } = {}) {
  const cihaz = new MockOkcDriver({ latencyMs: 0 });
  await cihaz.connect();
  const agent = new BridgeAgent({
    okc: cihaz,
    printer: options.printer ?? new MemoryPrinter(),
    minTimeoutMs: 20,
  });
  const kanal = new SahteKanal(agent);
  const okc = new BridgeOkcDriver({ link: kanal, timeoutMs: 500, paymentTimeoutMs: 500 });
  const yazici = new BridgePrinter(kanal, 500);
  return { cihaz, agent, kanal, okc, yazici };
}

describe('kopru protokolu — komut/cevap eslesmesi', () => {
  it('durum sorgusu tel uzerinden gidip tarihiyle geri doner', async () => {
    const { okc, kanal } = await kur();
    const status = await okc.status();

    expect(kanal.gonderilen[0]?.kind).toBe(BridgeCommandKind.OKC_STATUS);
    expect(status.online).toBe(true);
    // JSON tarih tasimaz; protokol geri cevirmezse burada string kalirdi.
    expect(status.deviceTime).toBeInstanceOf(Date);
    expect(status.device?.serialNumber).toBe('MOCK00000001');
  });

  it('satis fisi kopru uzerinden kesilir ve alanlari korunur', async () => {
    const { okc } = await kur();
    const receipt = await okc.sale(sale('odeme-1'));

    expect(receipt.receiptNo).toBe('000001');
    expect(receipt.total).toBe(toKurus(350));
    expect(receipt.printedAt).toBeInstanceOf(Date);
    expect(receipt.vatTotals[0]?.rate).toBe(10);
  });

  it('X ve Z raporu kopruden gecer', async () => {
    const { okc } = await kur();
    await okc.sale(sale('rapor-1'));

    const x = await okc.xReport();
    expect(x.totals.receiptCount).toBe(1);
    expect(x.printedAt).toBeInstanceOf(Date);

    const z = await okc.zReport();
    expect(z.type).toBe('Z');
    expect(z.totals.gross).toBe(toKurus(350));
  });

  it('cevap baska bir komuta aitse KABUL EDILMEZ', async () => {
    // Yanlis eslesme, baskasinin fisini bizim fisimiz sanmak demektir.
    const { okc, kanal } = await kur();
    kanal.kimligiBoz = true;
    await expect(okc.sale(sale('karisik'))).rejects.toMatchObject({
      code: OkcErrorCode.PROTOCOL_ERROR,
      indeterminate: true,
    });
  });

  it('taninmayan komut koprude reddedilir', () => {
    expect(() => parseCommand({ id: 'a', kind: 'okc.formatla' })).toThrow(OkcError);
    expect(() => parseCommand({ kind: BridgeCommandKind.OKC_STATUS })).toThrow(OkcError);
  });
});

describe('kopru protokolu — cift fis korumasi', () => {
  it('ayni clientRef ikinci kez gelirse cihaza YENI SATIS gitmez', async () => {
    const { okc, cihaz } = await kur();
    const first = await okc.sale(sale('odeme-2'));
    const second = await okc.sale(sale('odeme-2'));

    expect(second.receiptNo).toBe(first.receiptNo);
    // Cihaz sayacini kontrol et: ikinci fis kesilseydi 000002 olurdu.
    const x = await cihaz.xReport();
    expect(x.totals.receiptCount).toBe(1);
  });

  it('ayni referansla es zamanli iki istek tek fis keser', async () => {
    const { okc, cihaz } = await kur();
    const [a, b] = await Promise.all([okc.sale(sale('yaris')), okc.sale(sale('yaris'))]);

    expect(a.receiptNo).toBe(b.receiptNo);
    expect((await cihaz.xReport()).totals.receiptCount).toBe(1);
  });

  it('cevapsiz kalan satis kurtarma ile bulunur, yeniden kesilmez', async () => {
    const { okc, kanal, cihaz } = await kur();

    // Fis cihazda basilir ama cevap yolda kaybolur.
    kanal.cevapDusur = true;
    await expect(okc.sale(sale('odeme-3'))).rejects.toMatchObject({
      code: OkcErrorCode.TIMEOUT,
      indeterminate: true,
    });

    kanal.cevapDusur = false;
    const recovery = await okc.recover('odeme-3');
    expect(recovery.found).toBe(true);
    if (recovery.found) {
      expect(recovery.receipt.total).toBe(toKurus(350));
      expect(recovery.receipt.printedAt).toBeInstanceOf(Date);
    }
    expect((await cihaz.xReport()).totals.receiptCount).toBe(1);
  });

  it('hic kesilmemis belge icin kurtarma bos doner', async () => {
    const { okc } = await kur();
    expect(await okc.recover('olmayan')).toEqual({ found: false, reason: 'NOT_PRINTED' });
  });

  it('kopru kendi sure asimina ugrasa bile fis unutulmaz', async () => {
    // Cihaz yavas: kopru vazgecer, ama arka planda fis basilir. Kurtarma
    // sorusuna "evet bastim" cevabi verilebilmelidir.
    const yavasCihaz = new MockOkcDriver({ latencyMs: 60 });
    await yavasCihaz.connect();
    const agent = new BridgeAgent({ okc: yavasCihaz, minTimeoutMs: 5 });
    const kanal = new SahteKanal(agent);
    // Yalnizca SATIS komutunun suresi kisa; kurtarma sorusuna normal sure.
    const okc = new BridgeOkcDriver({ link: kanal, timeoutMs: 500, paymentTimeoutMs: 5 });

    await expect(okc.sale(sale('yavas-1'))).rejects.toMatchObject({
      code: OkcErrorCode.TIMEOUT,
      indeterminate: true,
    });

    await new Promise((resolve) => setTimeout(resolve, 150));
    const recovery = await okc.recover('yavas-1');
    expect(recovery.found).toBe(true);
  });
});

describe('kopru protokolu — gec gelen fis', () => {
  /** Yavas basan ve KENDI kurtarmasini desteklemeyen cihaz */
  function unutkanCihaz(gecikmeMs: number): OkcDriver {
    let sayac = 0;
    const yok = (): never => {
      throw new OkcError(OkcErrorCode.UNKNOWN, 'desteklenmiyor');
    };
    return {
      name: 'unutkan',
      connect: async () => undefined,
      disconnect: async () => undefined,
      isConnected: () => true,
      ping: async () => true,
      status: async () => ({
        online: true,
        paperOk: true,
        fiscalDayOpen: true,
        lastZNo: 1,
        deviceTime: new Date(),
        device: null,
      }),
      sale: async (request) => {
        await new Promise((resolve) => setTimeout(resolve, gecikmeMs));
        sayac += 1;
        return {
          clientRef: request.clientRef,
          receiptNo: String(sayac).padStart(6, '0'),
          zNo: 1,
          deviceSerial: 'UNUTKAN01',
          printedAt: new Date(),
          total: 350_00,
          vatTotals: [],
          payments: request.payments,
        };
      },
      refund: async () => yok(),
      // Cihazin kendi kurtarma sorgusu yok: tek kanit koprunun hafizasi.
      recover: async () => ({ found: false, reason: 'UNKNOWN_REF' }),
      xReport: async () => yok(),
      zReport: async () => yok(),
      openDrawer: async () => undefined,
    };
  }

  it('sure asimindan SONRA basilan fis unutulmaz', async () => {
    // Kopru beklemekten vazgecer ama cihaz isini bitirir. O fis kaybolursa
    // sunucu ayni satisi ikinci kez kesmeye kalkardi.
    const agent = new BridgeAgent({ okc: unutkanCihaz(80), minTimeoutMs: 5 });
    const kanal = new SahteKanal(agent);
    const okc = new BridgeOkcDriver({ link: kanal, timeoutMs: 500, paymentTimeoutMs: 5 });

    await expect(okc.sale(sale('gec-1'))).rejects.toMatchObject({
      code: OkcErrorCode.TIMEOUT,
      indeterminate: true,
    });

    await new Promise((resolve) => setTimeout(resolve, 200));
    const recovery = await okc.recover('gec-1');
    expect(recovery.found).toBe(true);
    if (recovery.found) expect(recovery.receipt.receiptNo).toBe('000001');
  });
});

describe('kopru protokolu — kopru yokken davranis', () => {
  it('kopru bagli degilse NOT_CONNECTED verilir ve akibet BILINIR', async () => {
    // Bu ayrim kritik: komut yola cikmadigi icin fis KESILMEDI. Odeme
    // katmani bunu gorunce allowOfflineSales ayarina gore satisi
    // "fisi bekliyor" olarak kaydeder.
    const { okc, kanal, cihaz } = await kur();
    kanal.connected = false;

    await expect(okc.sale(sale('kopuk-1'))).rejects.toMatchObject({
      code: OkcErrorCode.NOT_CONNECTED,
      indeterminate: false,
    });
    expect(kanal.gonderilen).toHaveLength(0);
    expect((await cihaz.xReport()).totals.receiptCount).toBe(0);
  });

  it('kopru yokken durum sorgusu patlamaz, cevrimdisi doner', async () => {
    const { okc, kanal } = await kur();
    kanal.connected = false;

    const status = await okc.status();
    expect(status.online).toBe(false);
    expect(status.error).toContain('kopru');
    expect(await okc.ping()).toBe(false);
  });

  it('komut gonderildikten SONRA kopan kopru asla NOT_CONNECTED sayilmaz', async () => {
    // Yola cikmis bir satis icin "baglanti yok" demek, basilmis olabilecek
    // bir fisi yok saymak ve ilerde ikinci kez kesmek demektir.
    const kopanKanal: BridgeLink = {
      name: 'kopan',
      isConnected: () => true,
      send: (command) =>
        Promise.reject(
          new OkcError(OkcErrorCode.TIMEOUT, 'Kopru baglantisi koptu', {
            indeterminate: isDocumentCommand(command.kind),
          }),
        ),
    };
    const okc = new BridgeOkcDriver({ link: kopanKanal });

    await expect(okc.sale(sale('kopuk-2'))).rejects.toMatchObject({
      code: OkcErrorCode.TIMEOUT,
      indeterminate: true,
    });
    // Belge uretmeyen komutta ayni sertlik gerekmez.
    await expect(okc.xReport()).rejects.toMatchObject({ indeterminate: false });
  });

  it('kanaldan gelen beklenmeyen hata belge komutunda korkak yorumlanir', async () => {
    const bozukKanal: BridgeLink = {
      name: 'bozuk',
      isConnected: () => true,
      send: () => Promise.reject(new Error('soket patladi')),
    };
    const okc = new BridgeOkcDriver({ link: bozukKanal });
    await expect(okc.sale(sale('bozuk-1'))).rejects.toMatchObject({
      code: OkcErrorCode.TIMEOUT,
      indeterminate: true,
    });
  });
});

describe('kopru protokolu — cihaz hatalari', () => {
  it('kagit bittiginde hata sinifi ve indeterminate degeri korunur', async () => {
    const { okc, cihaz } = await kur();
    cihaz.setPaper(false);

    await expect(okc.sale(sale('kagit'))).rejects.toMatchObject({
      code: OkcErrorCode.PAPER_OUT,
      indeterminate: false,
    });
    // Belge olusmadigi icin kurtarma da bos donmeli.
    expect(await okc.recover('kagit')).toEqual({ found: false, reason: 'NOT_PRINTED' });
  });

  it('mali gun kapaliyken satis reddedilir', async () => {
    const { okc, cihaz } = await kur();
    cihaz.closeFiscalDay();
    await expect(okc.sale(sale('z-bekliyor'))).rejects.toMatchObject({
      code: OkcErrorCode.FISCAL_DAY_CLOSED,
      indeterminate: false,
    });
  });

  it('basarisiz belge hatirlanmaz; kasiyer tekrar deneyebilir', async () => {
    const { okc, cihaz } = await kur();
    cihaz.setPaper(false);
    await expect(okc.sale(sale('tekrar'))).rejects.toMatchObject({
      code: OkcErrorCode.PAPER_OUT,
    });

    cihaz.setPaper(true);
    const receipt = await okc.sale(sale('tekrar'));
    expect(receipt.receiptNo).toBe('000001');
  });
});

describe('kopru protokolu — yazici', () => {
  it('cikti kopru uzerinden kafedeki yaziciya gider', async () => {
    const bellek = new MemoryPrinter();
    const { yazici } = await kur({ printer: bellek });

    const result = await yazici.print(printJob('fis-1'));
    expect(result.jobRef).toBe('fis-1');
    expect(result.printedAt).toBeInstanceOf(Date);
    expect(bellek.jobs).toHaveLength(1);
  });

  it('ayni jobRef ikinci kez gelirse kagit harcanmaz', async () => {
    const bellek = new MemoryPrinter();
    const { yazici } = await kur({ printer: bellek });

    await yazici.print(printJob('fis-2'));
    const tekrar = await yazici.print(printJob('fis-2'));
    expect(tekrar.duplicate).toBe(true);
    expect(bellek.jobs).toHaveLength(1);
  });

  it('yazici tanimli degilse sessizce basarili donmez', async () => {
    const { yazici } = await kur({ printer: new MissingPrinter() });
    await expect(yazici.print(printJob('fis-3'))).rejects.toBeInstanceOf(PrinterError);
    await expect(yazici.print(printJob('fis-3'))).rejects.toMatchObject({
      code: PrinterErrorCode.NOT_CONFIGURED,
    });
  });

  it('kopru yokken cikti hatasi acikca verilir', async () => {
    const { yazici, kanal } = await kur();
    kanal.connected = false;
    await expect(yazici.print(printJob('fis-4'))).rejects.toMatchObject({
      code: PrinterErrorCode.NOT_CONNECTED,
    });
  });
});

/** Hic acilamayan yazarkasa — kablo cikmis, cihaz kapali */
function olmayanCihaz(): OkcDriver {
  const yok = (): never => {
    throw new OkcError(OkcErrorCode.NOT_CONNECTED, 'Cihaz kapali');
  };
  return {
    name: 'yok',
    connect: async () => yok(),
    disconnect: async () => undefined,
    isConnected: () => false,
    ping: async () => false,
    status: async () => ({
      online: false,
      paperOk: false,
      fiscalDayOpen: false,
      lastZNo: null,
      deviceTime: null,
      device: null,
    }),
    sale: async () => yok(),
    refund: async () => yok(),
    recover: async () => ({ found: false, reason: 'NOT_PRINTED' }),
    xReport: async () => yok(),
    zReport: async () => yok(),
    openDrawer: async () => yok(),
  };
}

describe('kopru protokolu — para cekmecesi', () => {
  it('yazarkasa acilamiyorsa cekmece yaziciya baglidir', async () => {
    // Cekmece cogu kurulumda YAZICIYA baglidir. Yazarkasa kapaliyken
    // "cekmece acilamaz" demek kasiyerin isini bosuna durdururdu.
    const bellek = new MemoryPrinter();
    const agent = new BridgeAgent({ okc: olmayanCihaz(), printer: bellek, minTimeoutMs: 20 });
    const kanal = new SahteKanal(agent);
    const okc = new BridgeOkcDriver({ link: kanal, timeoutMs: 200 });

    await okc.openDrawer();
    expect(bellek.drawerOpens).toBe(1);
  });

  it('yazici da yoksa asil hata gizlenmez', async () => {
    const agent = new BridgeAgent({
      okc: olmayanCihaz(),
      printer: new MissingPrinter(),
      minTimeoutMs: 20,
    });
    const kanal = new SahteKanal(agent);
    const okc = new BridgeOkcDriver({ link: kanal, timeoutMs: 200 });

    await expect(okc.openDrawer()).rejects.toMatchObject({
      code: OkcErrorCode.NOT_CONNECTED,
    });
  });
});

describe('ESC/POS kodlayici', () => {
  it('iki sutunu kagit genisligine yayar', () => {
    expect(layoutColumns('Kahve', '170,00', 20)).toBe('Kahve         170,00');
    // Sigmayan ad kirpilir, tutar ASLA kirpilmaz
    const dar = layoutColumns('Cok Uzun Bir Urun Adi', '1.234,00', 16);
    expect(dar).toHaveLength(16);
    expect(dar.endsWith('1.234,00')).toBe(true);
  });

  it('Turkce harfler kod sayfasina cevrilir', () => {
    const bytes = encodeText('Sutlac ğüş', true);
    // PC857: g-yumusak 0xa7, u-umlaut 0x81, s-cedilla 0x9f
    expect([...bytes.subarray(bytes.length - 3)]).toEqual([0xa7, 0x81, 0x9f]);
  });

  it('kod sayfasi kapaliyken ASCII karsiligina duser', () => {
    expect(encodeText('şeker', false).toString('ascii')).toBe('seker');
  });

  it('is baslangicta yaziciyi sifirlar ve sonunda keser', () => {
    const bytes = encodeJob(printJob('fis-5'));
    expect([...bytes.subarray(0, 2)]).toEqual([0x1b, 0x40]); // ESC @
    expect(bytes.includes(Buffer.from([0x1d, 0x56, 0x42, 0x00]))).toBe(true); // GS V B
  });

  it('bos cikti reddedilir', () => {
    expect(() => encodeJob({ jobRef: 'bos', blocks: [] })).toThrow(PrinterError);
  });
});
