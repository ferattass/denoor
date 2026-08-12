import { PaymentMethod, type Kurus, calculateOrder, sum } from '@denoor/shared';
import { OkcError, OkcErrorCode } from '../errors';
import type {
  OkcDriver,
  OkcRecovery,
  OkcRefundRequest,
  OkcReport,
  OkcSaleRequest,
  OkcStatus,
  OkcVatTotal,
  OkcReceipt,
} from '../types';

export interface MockOkcOptions {
  /** Cihazin cevap suresi taklidi (ms) */
  latencyMs?: number;
  /** Baslangic Z numarasi */
  startZNo?: number;
  /** Kagit durumu */
  paperOk?: boolean;
  /** Test icin: her N. satista TIMEOUT uret (0 = kapali) */
  failEveryNthSale?: number;
  /** Cihazin saatini kaydirarak saat uyusmazligi senaryosu denemek icin */
  clockSkewMs?: number;
  now?: () => Date;
}

/**
 * Gercek cihaz gelene kadar tum sistemi calistiran sahte yazarkasa.
 *
 * Sadece "her seye tamam diyen" bir taklit degil: fis numarasi uretir, Z
 * sayaclarini tutar, ayni clientRef ile ikinci kez fis kesmeyi reddeder ve
 * istenirse cevapsiz kalma (timeout) senaryosunu uretir. Boylece odeme
 * akisindaki kurtarma mantigi cihaz olmadan da gercekten test edilir.
 */
export class MockOkcDriver implements OkcDriver {
  readonly name = 'mock';

  private connected = false;
  private fiscalDayOpen = true;
  private zNo: number;
  private receiptCounter = 0;
  private saleCounter = 0;
  private readonly options: Required<Omit<MockOkcOptions, 'now'>> & { now: () => Date };
  /** clientRef -> kesilen fis. Idempotency ve recover() bunun uzerinden calisir. */
  private readonly documents = new Map<string, OkcReceipt>();
  /** Z raporundan bu yana biriken satislar */
  private dayReceipts: OkcReceipt[] = [];

  constructor(options: MockOkcOptions = {}) {
    this.options = {
      latencyMs: options.latencyMs ?? 120,
      startZNo: options.startZNo ?? 41,
      paperOk: options.paperOk ?? true,
      failEveryNthSale: options.failEveryNthSale ?? 0,
      clockSkewMs: options.clockSkewMs ?? 0,
      now: options.now ?? (() => new Date()),
    };
    this.zNo = this.options.startZNo;
  }

  async connect(): Promise<void> {
    await this.delay();
    this.connected = true;
  }

  async disconnect(): Promise<void> {
    this.connected = false;
  }

  isConnected(): boolean {
    return this.connected;
  }

  async ping(): Promise<boolean> {
    return this.connected;
  }

  async status(): Promise<OkcStatus> {
    await this.delay();
    return {
      online: this.connected,
      paperOk: this.options.paperOk,
      fiscalDayOpen: this.fiscalDayOpen,
      lastZNo: this.zNo,
      deviceTime: new Date(this.options.now().getTime() + this.options.clockSkewMs),
      device: {
        vendor: 'DENOOR',
        model: 'Sahte YN OKC',
        serialNumber: 'MOCK00000001',
        firmware: 'mock-1.0',
      },
    };
  }

  async sale(request: OkcSaleRequest): Promise<OkcReceipt> {
    this.assertReady();

    // Idempotency: ayni referans ikinci kez gelirse yeni fis KESILMEZ.
    const existing = this.documents.get(request.clientRef);
    if (existing) return existing;

    this.saleCounter += 1;
    await this.delay();

    if (
      this.options.failEveryNthSale > 0 &&
      this.saleCounter % this.options.failEveryNthSale === 0
    ) {
      // Fis basildi ama cevap kayboldu senaryosu: belge kaydedilir, hata atilir.
      const lost = this.buildReceipt(request);
      this.documents.set(request.clientRef, lost);
      this.dayReceipts.push(lost);
      throw new OkcError(OkcErrorCode.TIMEOUT, 'Sahte cihaz: cevap kayboldu', { indeterminate: true });
    }

    const receipt = this.buildReceipt(request);
    this.documents.set(request.clientRef, receipt);
    this.dayReceipts.push(receipt);
    return receipt;
  }

  async refund(request: OkcRefundRequest): Promise<OkcReceipt> {
    this.assertReady();
    const existing = this.documents.get(request.clientRef);
    if (existing) return existing;

    await this.delay();
    const total = -sum(request.payments.map((payment) => payment.amount));
    this.receiptCounter += 1;
    const receipt: OkcReceipt = {
      clientRef: request.clientRef,
      receiptNo: `IADE-${String(this.receiptCounter).padStart(6, '0')}`,
      zNo: this.zNo,
      ekuNo: 'MOCK-EKU',
      deviceSerial: 'MOCK00000001',
      printedAt: this.options.now(),
      total,
      vatTotals: this.vatTotalsOf(request.lines, null, -1),
      payments: request.payments.map((payment) => ({ ...payment, amount: -payment.amount })),
    };
    this.documents.set(request.clientRef, receipt);
    this.dayReceipts.push(receipt);
    return receipt;
  }

  async recover(clientRef: string): Promise<OkcRecovery> {
    await this.delay();
    const receipt = this.documents.get(clientRef);
    return receipt ? { found: true, receipt } : { found: false, reason: 'NOT_PRINTED' };
  }

  async xReport(): Promise<OkcReport> {
    this.assertReady();
    await this.delay();
    return this.buildReport('X');
  }

  async zReport(): Promise<OkcReport> {
    this.assertReady();
    await this.delay();
    const report = this.buildReport('Z');
    // Z alindi: sayaclar sifirlanir, yeni mali gun acilir.
    this.zNo += 1;
    this.dayReceipts = [];
    this.fiscalDayOpen = true;
    return report;
  }

  async openDrawer(): Promise<void> {
    this.assertReady();
    await this.delay();
  }

  // --- test yardimcilari -------------------------------------------------

  /** Testte kagit bitti senaryosu */
  setPaper(ok: boolean): void {
    this.options.paperOk = ok;
  }

  /** Testte mali gunu kapatir — satis reddedilir, Z gerekir */
  closeFiscalDay(): void {
    this.fiscalDayOpen = false;
  }

  // --- ic yardimcilar ----------------------------------------------------

  private assertReady(): void {
    if (!this.connected) {
      throw new OkcError(OkcErrorCode.NOT_CONNECTED, 'Sahte cihaz bagli degil');
    }
    if (!this.options.paperOk) {
      throw new OkcError(OkcErrorCode.PAPER_OUT, 'Sahte cihazda kagit bitti', { indeterminate: false });
    }
    if (!this.fiscalDayOpen) {
      throw new OkcError(OkcErrorCode.FISCAL_DAY_CLOSED, 'Mali gun kapali, Z raporu gerekli', {
        indeterminate: false,
      });
    }
  }

  private buildReceipt(request: OkcSaleRequest): OkcReceipt {
    this.receiptCounter += 1;
    const total = sum(request.payments.map((payment) => payment.amount));
    const hasCard = request.payments.some((payment) => payment.method === PaymentMethod.CARD);
    return {
      clientRef: request.clientRef,
      receiptNo: String(this.receiptCounter).padStart(6, '0'),
      zNo: this.zNo,
      ekuNo: 'MOCK-EKU',
      deviceSerial: 'MOCK00000001',
      printedAt: this.options.now(),
      total,
      vatTotals: this.vatTotalsOf(request.lines, request.discount ?? null, 1),
      payments: request.payments,
      ...(hasCard
        ? {
            cardSlip: {
              bank: 'Sahte Banka',
              maskedPan: '4242 **** **** 4242',
              authCode: String(100000 + this.receiptCounter),
            },
          }
        : {}),
    };
  }

  /** Fisteki KDV dokumunu, uygulamanin kendi hesabiyla ayni yerden uretir */
  private vatTotalsOf(
    lines: OkcSaleRequest['lines'],
    discount: OkcSaleRequest['discount'],
    sign: 1 | -1,
  ): OkcVatTotal[] {
    const totals = calculateOrder(
      lines.map((line, index) => ({
        id: String(index),
        name: line.name,
        unitPrice: line.unitPrice,
        quantity: line.quantity,
        vatRate: line.vatRate,
      })),
      discount ? { type: discount.type, value: discount.value } : null,
    );
    return totals.vatBreakdown.map((bucket) => ({
      rate: bucket.rate,
      net: bucket.net * sign,
      vat: bucket.vat * sign,
      gross: bucket.gross * sign,
    }));
  }

  private buildReport(type: 'X' | 'Z'): OkcReport {
    const byPayment = new Map<PaymentMethod, { amount: Kurus; count: number }>();
    const vatMap = new Map<number, OkcVatTotal>();

    for (const receipt of this.dayReceipts) {
      for (const payment of receipt.payments) {
        const bucket = byPayment.get(payment.method) ?? { amount: 0, count: 0 };
        bucket.amount += payment.amount;
        bucket.count += 1;
        byPayment.set(payment.method, bucket);
      }
      for (const vat of receipt.vatTotals) {
        const bucket = vatMap.get(vat.rate) ?? { rate: vat.rate, net: 0, vat: 0, gross: 0 };
        bucket.net += vat.net;
        bucket.vat += vat.vat;
        bucket.gross += vat.gross;
        vatMap.set(vat.rate, bucket);
      }
    }

    return {
      type,
      ...(type === 'Z' ? { reportNo: this.zNo } : {}),
      printedAt: this.options.now(),
      totals: {
        gross: sum(this.dayReceipts.map((receipt) => receipt.total)),
        vatTotals: [...vatMap.values()].sort((a, b) => a.rate - b.rate),
        byPayment: [...byPayment.entries()].map(([method, bucket]) => ({
          method,
          amount: bucket.amount,
          count: bucket.count,
        })),
        receiptCount: this.dayReceipts.length,
      },
      rawText: `${type} RAPORU (sahte cihaz) — ${this.dayReceipts.length} fis`,
    };
  }

  private delay(): Promise<void> {
    if (this.options.latencyMs <= 0) return Promise.resolve();
    return new Promise((resolve) => setTimeout(resolve, this.options.latencyMs));
  }
}
