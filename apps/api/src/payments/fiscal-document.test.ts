import { ServiceUnavailableException } from '@nestjs/common';
import { OkcError, OkcErrorCode, type OkcReceipt } from '@denoor/okc';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { OkcService } from '../okc/okc.service';
import type { PrismaService } from '../prisma/prisma.service';
import type { SettingsService } from '../settings/settings.service';
import { FiscalDocumentService } from './fiscal-document.service';

/**
 * Mali belgenin en kritik kurali: YAZARKASADAN CEVAP GELMEZSE YENIDEN SATIS
 * GONDERILMEZ. Cift mali fis geri alinamaz — bu yuzden testler "kac kez
 * sale() cagrildi" sorusunu her cevapsizlik dalinda ayri ayri sorar.
 */

const RECEIPT: OkcReceipt = {
  receiptNo: 'F-0001',
  zNo: 12,
  ekuNo: 'EKU-1',
  deviceSerial: 'TEST-CIHAZ',
  printedAt: new Date('2026-08-10T10:00:00Z'),
} as unknown as OkcReceipt;

const DOCUMENT = { id: 'belge-1', clientRef: 'ref-1' } as never;

const PAYLOAD = { lines: [], discountAmount: 0, payments: [], footerNotes: [] } as never;

let updates: Array<Record<string, unknown>>;
let prisma: PrismaService;
let okc: { sale: ReturnType<typeof vi.fn>; recover: ReturnType<typeof vi.fn> };

function serviceWith(allowOfflineSales: boolean): FiscalDocumentService {
  const settings = {
    get: async () => ({ receiptFooter: [], allowOfflineSales }),
  } as unknown as SettingsService;
  return new FiscalDocumentService(prisma, okc as unknown as OkcService, settings);
}

/** Belgenin en son yazilan durumu */
const lastState = () => updates.at(-1)?.state;

beforeEach(() => {
  updates = [];
  prisma = {
    fiscalDocument: {
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        updates.push(data);
        return data;
      }),
      findMany: vi.fn(async () => []),
    },
  } as unknown as PrismaService;
  okc = { sale: vi.fn(), recover: vi.fn() };
});

describe('mali belge — basarili satis', () => {
  it('fis bilgileri belgeye islenir', async () => {
    okc.sale.mockResolvedValue(RECEIPT);

    const result = await serviceWith(false).runSale(DOCUMENT, PAYLOAD);

    expect(result.state).toBe('COMPLETED');
    expect(result.receipt).toBe(RECEIPT);
    expect(updates.at(-1)).toMatchObject({ state: 'COMPLETED', receiptNo: 'F-0001', zNo: 12 });
  });

  it('cihaza once IN_PROGRESS yazilir — cokme halinde belge askida gorunur', async () => {
    okc.sale.mockResolvedValue(RECEIPT);
    await serviceWith(false).runSale(DOCUMENT, PAYLOAD);
    expect(updates[0]).toMatchObject({ state: 'IN_PROGRESS' });
  });
});

describe('mali belge — cihaz cevap vermezse', () => {
  const timeout = () =>
    new OkcError(OkcErrorCode.TIMEOUT, 'cevap yok', { indeterminate: true });

  it('satis TEKRAR gonderilmez, cihaza belge sorulur', async () => {
    okc.sale.mockRejectedValue(timeout());
    okc.recover.mockResolvedValue({ found: false });

    await expect(serviceWith(false).runSale(DOCUMENT, PAYLOAD)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );

    expect(okc.sale).toHaveBeenCalledTimes(1);
    expect(okc.recover).toHaveBeenCalledWith('ref-1');
  });

  it('fis cihazda basilmissa kurtarilir ve tamamlanmis sayilir', async () => {
    okc.sale.mockRejectedValue(timeout());
    okc.recover.mockResolvedValue({ found: true, receipt: RECEIPT });

    const result = await serviceWith(false).runSale(DOCUMENT, PAYLOAD);

    expect(result.state).toBe('COMPLETED');
    expect(result.warning).toContain('fis basilmis');
    expect(okc.sale).toHaveBeenCalledTimes(1);
    expect(lastState()).toBe('COMPLETED');
  });

  it('belge cihazda da yoksa FAILED yazilir ve odeme kaydedilmez', async () => {
    okc.sale.mockRejectedValue(timeout());
    okc.recover.mockResolvedValue({ found: false });

    await expect(serviceWith(false).runSale(DOCUMENT, PAYLOAD)).rejects.toThrow(
      /fis kesilmedi/i,
    );
    expect(lastState()).toBe('FAILED');
  });
});

describe('mali belge — cihaza baglanilamazsa', () => {
  const offline = () => new OkcError(OkcErrorCode.NOT_CONNECTED, 'baglanti yok');

  it('fissiz satisa izin yoksa satis reddedilir', async () => {
    okc.sale.mockRejectedValue(offline());

    await expect(serviceWith(false).runSale(DOCUMENT, PAYLOAD)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    expect(lastState()).toBe('FAILED');
    expect(okc.recover).not.toHaveBeenCalled();
  });

  it('izin varsa tahsilat alinir, fis sonraya birakilir', async () => {
    okc.sale.mockRejectedValue(offline());

    const result = await serviceWith(true).runSale(DOCUMENT, PAYLOAD);

    expect(result.state).toBe('OFFLINE');
    expect(result.receipt).toBeUndefined();
    expect(result.warning).toContain('fis');
  });

  /**
   * Musteri parayi odedi. Cihazin cevap verip vermemesi bunu degistirmez:
   * tahsilat kaybolursa gun sonunda kasa o tutar kadar eksik cikar ve
   * kasiyer aciktan sorumlu tutulur.
   */
  it('izin varsa cevapsizlikta bile tahsilat kaybolmaz', async () => {
    okc.sale.mockRejectedValue(
      new OkcError(OkcErrorCode.TIMEOUT, 'cihaz cevap vermedi', { indeterminate: true }),
    );
    okc.recover.mockResolvedValue({ found: false });

    const result = await serviceWith(true).runSale(DOCUMENT, PAYLOAD);

    expect(okc.recover).toHaveBeenCalled();
    expect(result.state).toBe('OFFLINE');
    expect(lastState()).toBe('OFFLINE');
  });

  it('izin yoksa cevapsizlikta odeme kaydedilmez', async () => {
    okc.sale.mockRejectedValue(
      new OkcError(OkcErrorCode.TIMEOUT, 'cihaz cevap vermedi', { indeterminate: true }),
    );
    okc.recover.mockResolvedValue({ found: false });

    await expect(serviceWith(false).runSale(DOCUMENT, PAYLOAD)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
    expect(lastState()).toBe('FAILED');
  });
});

describe('mali belge — ara tahsilat', () => {
  it('bakiye kapanmadan fis kesilmez', async () => {
    const result = await serviceWith(false).markPartial(DOCUMENT);

    expect(result.state).toBe('PENDING');
    expect(okc.sale).not.toHaveBeenCalled();
    expect(updates.at(-1)).toMatchObject({ state: 'PENDING', error: null });
  });
});

describe('mali belge — askidakileri cozme', () => {
  it('kurtarilamayan belge FAILED olarak kapatilir', async () => {
    prisma.fiscalDocument.findMany = vi.fn(async () => [DOCUMENT]) as never;
    okc.recover.mockResolvedValue({ found: false });

    const result = await serviceWith(false).resolvePending();

    expect(result).toEqual({ checked: 1, recovered: 0 });
    expect(lastState()).toBe('FAILED');
  });

  it('cihazda bulunan belge kurtarilir', async () => {
    prisma.fiscalDocument.findMany = vi.fn(async () => [DOCUMENT]) as never;
    okc.recover.mockResolvedValue({ found: true, receipt: RECEIPT });

    const result = await serviceWith(false).resolvePending();

    expect(result).toEqual({ checked: 1, recovered: 1 });
    expect(lastState()).toBe('COMPLETED');
  });
});
