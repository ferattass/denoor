import { PaymentMethod, toKurus } from '@denoor/shared';
import { describe, expect, it } from 'vitest';
import { MockOkcDriver } from './drivers/mock-driver';
import { OkcError, OkcErrorCode } from './errors';
import { FrameDecoder, decodeFrame, encodeFrame } from './protocol/framing';
import type { OkcSaleRequest } from './types';

const sale = (clientRef: string): OkcSaleRequest => ({
  clientRef,
  lines: [
    { name: 'Filtre Kahve', quantity: 2, unitPrice: toKurus(85), vatRate: 10 },
    { name: 'Cheesecake', quantity: 1, unitPrice: toKurus(180), vatRate: 10 },
  ],
  payments: [{ method: PaymentMethod.CASH, amount: toKurus(350) }],
});

describe('cerceveleme', () => {
  it('kodlanan cerceve aynen cozulur', () => {
    const body = Buffer.from('{"command":"STATUS"}', 'utf8');
    const decoded = decodeFrame(encodeFrame(body));
    expect(decoded?.body.toString('utf8')).toBe(body.toString('utf8'));
  });

  it('yarim gelen cerceve tamamlanana kadar beklenir', () => {
    const frame = encodeFrame(Buffer.from('merhaba', 'utf8'));
    const decoder = new FrameDecoder();
    expect(decoder.push(frame.subarray(0, 4))).toHaveLength(0);
    const frames = decoder.push(frame.subarray(4));
    expect(frames).toHaveLength(1);
    expect(frames[0]?.toString('utf8')).toBe('merhaba');
  });

  it('tek pakette gelen iki cerceve ayrilir', () => {
    const chunk = Buffer.concat([
      encodeFrame(Buffer.from('bir', 'utf8')),
      encodeFrame(Buffer.from('iki', 'utf8')),
    ]);
    const frames = new FrameDecoder().push(chunk);
    expect(frames.map((f) => f.toString('utf8'))).toEqual(['bir', 'iki']);
  });

  it('bozuk LRC sessizce kabul edilmez', () => {
    const frame = encodeFrame(Buffer.from('veri', 'utf8'));
    frame[frame.length - 1] = (frame[frame.length - 1]! ^ 0xff) & 0xff;
    expect(() => new FrameDecoder().push(frame)).toThrow(OkcError);
  });
});

describe('sahte yazarkasa', () => {
  it('satis fisi keser ve KDV dokumu dondurur', async () => {
    const okc = new MockOkcDriver({ latencyMs: 0 });
    await okc.connect();
    const receipt = await okc.sale(sale('odeme-1'));
    expect(receipt.receiptNo).toBe('000001');
    expect(receipt.total).toBe(toKurus(350));
    expect(receipt.vatTotals[0]?.rate).toBe(10);
  });

  it('ayni referansla ikinci kez fis KESMEZ', async () => {
    // Cift fis, mali acidan geri alinamaz bir hatadir. Idempotency sart.
    const okc = new MockOkcDriver({ latencyMs: 0 });
    await okc.connect();
    const first = await okc.sale(sale('odeme-2'));
    const second = await okc.sale(sale('odeme-2'));
    expect(second.receiptNo).toBe(first.receiptNo);
  });

  it('cevapsiz kalan satis kurtarma ile bulunur', async () => {
    // Fis basildi ama cevap kayboldu: recover() belgeyi bulmali,
    // yeniden satis gonderilmemeli.
    const okc = new MockOkcDriver({ latencyMs: 0, failEveryNthSale: 1 });
    await okc.connect();

    await expect(okc.sale(sale('odeme-3'))).rejects.toMatchObject({
      code: OkcErrorCode.TIMEOUT,
      indeterminate: true,
    });

    const recovery = await okc.recover('odeme-3');
    expect(recovery.found).toBe(true);
    if (recovery.found) expect(recovery.receipt.total).toBe(toKurus(350));
  });

  it('hic gonderilmemis referans icin kurtarma bos doner', async () => {
    const okc = new MockOkcDriver({ latencyMs: 0 });
    await okc.connect();
    expect(await okc.recover('olmayan')).toEqual({ found: false, reason: 'NOT_PRINTED' });
  });

  it('kagit bitince satis reddedilir ve belge olusmaz', async () => {
    const okc = new MockOkcDriver({ latencyMs: 0 });
    await okc.connect();
    okc.setPaper(false);
    await expect(okc.sale(sale('odeme-4'))).rejects.toMatchObject({
      code: OkcErrorCode.PAPER_OUT,
      indeterminate: false,
    });
    expect(await okc.recover('odeme-4')).toEqual({ found: false, reason: 'NOT_PRINTED' });
  });

  it('mali gun kapaliyken satis yapilmaz', async () => {
    const okc = new MockOkcDriver({ latencyMs: 0 });
    await okc.connect();
    okc.closeFiscalDay();
    await expect(okc.sale(sale('odeme-5'))).rejects.toMatchObject({
      code: OkcErrorCode.FISCAL_DAY_CLOSED,
    });
  });

  it('Z raporu gun toplamini verir ve sayaci sifirlar', async () => {
    const okc = new MockOkcDriver({ latencyMs: 0 });
    await okc.connect();
    await okc.sale(sale('z-1'));
    await okc.sale(sale('z-2'));

    const x = await okc.xReport();
    expect(x.totals.receiptCount).toBe(2);
    expect(x.totals.gross).toBe(toKurus(700));

    const z = await okc.zReport();
    expect(z.totals.gross).toBe(toKurus(700));

    const afterZ = await okc.xReport();
    expect(afterZ.totals.receiptCount).toBe(0);
    expect((await okc.status()).lastZNo).toBe((z.reportNo ?? 0) + 1);
  });

  it('bagli degilken islem yapilmaz', async () => {
    const okc = new MockOkcDriver({ latencyMs: 0 });
    await expect(okc.sale(sale('kapali'))).rejects.toMatchObject({
      code: OkcErrorCode.NOT_CONNECTED,
    });
  });
});
