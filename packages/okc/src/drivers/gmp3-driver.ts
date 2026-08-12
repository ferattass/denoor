import { PaymentMethod, type Kurus, type VatRate } from '@denoor/shared';
import { OkcError, OkcErrorCode } from '../errors';
import {
  GMP3_OK,
  JsonGmp3Codec,
  type Gmp3Codec,
  type Gmp3Command,
  type Gmp3Response,
} from '../protocol/gmp3-codec';
import type { OkcTransport } from '../transport/transport';
import type {
  OkcDriver,
  OkcLine,
  OkcRecovery,
  OkcRefundRequest,
  OkcReport,
  OkcSaleRequest,
  OkcStatus,
  OkcReceipt,
  OkcVatTotal,
} from '../types';

export interface Gmp3DriverOptions {
  transport: OkcTransport;
  codec?: Gmp3Codec;
  /** Normal komutlar icin sure asimi */
  timeoutMs?: number;
  /** Kart odemesi cihazda musteriyi bekler; bu yuzden cok daha uzun */
  paymentTimeoutMs?: number;
  /**
   * KDV orani -> cihazdaki departman numarasi.
   * Cihaz kurulumunda departmanlar bu oranlara gore tanimlanir.
   */
  departmentByVat?: Record<number, number>;
  logger?: (event: string, detail?: unknown) => void;
}

const DEFAULT_DEPARTMENTS: Record<number, number> = { 1: 1, 10: 2, 20: 3 };

/**
 * Gercek yazarkasa surucusu.
 *
 * Belge akisi bilerek tek bir yerde toplandi:
 *   SALE_OPEN -> SALE_ITEM* -> SALE_DISCOUNT? -> SALE_PAYMENT* -> SALE_CLOSE
 *
 * Akisin ortasinda hata olursa acik belge cihazda asili kalmasin diye
 * SALE_ABORT gonderilir. Cevapsizlik (timeout) halinde ise ABORT DEGIL,
 * cagiran tarafa `indeterminate` hata verilir: belge basilmis olabilir,
 * karar recover() ile verilir.
 */
export class Gmp3Driver implements OkcDriver {
  readonly name = 'gmp3';

  private readonly transport: OkcTransport;
  private readonly codec: Gmp3Codec;
  private readonly timeoutMs: number;
  private readonly paymentTimeoutMs: number;
  private readonly departmentByVat: Record<number, number>;
  private readonly log: (event: string, detail?: unknown) => void;
  private connected = false;

  constructor(options: Gmp3DriverOptions) {
    this.transport = options.transport;
    this.codec = options.codec ?? new JsonGmp3Codec();
    this.timeoutMs = options.timeoutMs ?? 15_000;
    this.paymentTimeoutMs = options.paymentTimeoutMs ?? 120_000;
    this.departmentByVat = options.departmentByVat ?? DEFAULT_DEPARTMENTS;
    this.log = options.logger ?? (() => undefined);
  }

  async connect(): Promise<void> {
    await this.transport.open();
    this.connected = true;
    this.log('okc.connected', { transport: this.transport.name });
  }

  async disconnect(): Promise<void> {
    this.connected = false;
    await this.transport.close();
  }

  isConnected(): boolean {
    return this.connected && this.transport.isOpen();
  }

  async ping(): Promise<boolean> {
    try {
      await this.send({ command: 'PING' }, 3_000);
      return true;
    } catch {
      return false;
    }
  }

  async status(): Promise<OkcStatus> {
    try {
      const response = await this.send({ command: 'STATUS' }, this.timeoutMs);
      const data = response.data ?? {};
      return {
        online: true,
        paperOk: data.paperOk !== false,
        fiscalDayOpen: data.fiscalDayOpen !== false,
        lastZNo: typeof data.lastZNo === 'number' ? data.lastZNo : null,
        deviceTime: typeof data.deviceTime === 'string' ? new Date(data.deviceTime) : null,
        device: {
          vendor: String(data.vendor ?? 'bilinmiyor'),
          model: String(data.model ?? 'bilinmiyor'),
          serialNumber: String(data.serialNumber ?? ''),
          ...(data.firmware ? { firmware: String(data.firmware) } : {}),
        },
      };
    } catch (error) {
      const message = error instanceof OkcError ? error.userMessage : 'Cihaz durumu okunamadi';
      return {
        online: false,
        paperOk: false,
        fiscalDayOpen: false,
        lastZNo: null,
        deviceTime: null,
        device: null,
        error: message,
      };
    }
  }

  async sale(request: OkcSaleRequest): Promise<OkcReceipt> {
    this.assertConnected();
    let opened = false;
    try {
      await this.send(
        {
          command: 'SALE_OPEN',
          ref: request.clientRef,
          params: {
            ...(request.customer ? { customer: request.customer } : {}),
            ...(request.footerNotes?.length ? { footerNotes: request.footerNotes } : {}),
          },
        },
        this.timeoutMs,
      );
      opened = true;

      for (const line of request.lines) {
        await this.send(
          { command: 'SALE_ITEM', ref: request.clientRef, params: this.itemParams(line) },
          this.timeoutMs,
        );
      }

      if (request.discount) {
        await this.send(
          {
            command: 'SALE_DISCOUNT',
            ref: request.clientRef,
            params: {
              type: request.discount.type,
              value: request.discount.value,
              description: request.discount.description ?? 'Iskonto',
            },
          },
          this.timeoutMs,
        );
      }

      for (const payment of request.payments) {
        await this.send(
          {
            command: 'SALE_PAYMENT',
            ref: request.clientRef,
            params: {
              method: payment.method,
              amount: payment.amount,
              ...(payment.installments ? { installments: payment.installments } : {}),
            },
          },
          // Kart odemesinde musteri sifre girer; kisa sure asimi burada yanlis olur.
          payment.method === PaymentMethod.CARD ? this.paymentTimeoutMs : this.timeoutMs,
        );
      }

      const closed = await this.send(
        { command: 'SALE_CLOSE', ref: request.clientRef },
        this.paymentTimeoutMs,
      );
      return this.toReceipt(request.clientRef, closed, request);
    } catch (error) {
      // Cevapsizlik: belge basilmis olabilir. Iptal ETME — kurtarmaya birak.
      if (error instanceof OkcError && error.indeterminate) {
        this.log('okc.sale.indeterminate', { clientRef: request.clientRef, code: error.code });
        throw error;
      }
      if (opened) await this.abortQuietly(request.clientRef);
      throw error;
    }
  }

  async refund(request: OkcRefundRequest): Promise<OkcReceipt> {
    this.assertConnected();
    let opened = false;
    try {
      await this.send(
        {
          command: 'REFUND_OPEN',
          ref: request.clientRef,
          params: {
            originalReceiptNo: request.originalReceiptNo,
            ...(request.originalZNo ? { originalZNo: request.originalZNo } : {}),
            ...(request.reason ? { reason: request.reason } : {}),
          },
        },
        this.timeoutMs,
      );
      opened = true;

      for (const line of request.lines) {
        await this.send(
          { command: 'REFUND_ITEM', ref: request.clientRef, params: this.itemParams(line) },
          this.timeoutMs,
        );
      }
      for (const payment of request.payments) {
        await this.send(
          {
            command: 'REFUND_PAYMENT',
            ref: request.clientRef,
            params: { method: payment.method, amount: payment.amount },
          },
          this.paymentTimeoutMs,
        );
      }

      const closed = await this.send(
        { command: 'REFUND_CLOSE', ref: request.clientRef },
        this.paymentTimeoutMs,
      );
      return this.toReceipt(request.clientRef, closed, request);
    } catch (error) {
      if (error instanceof OkcError && error.indeterminate) throw error;
      if (opened) await this.abortQuietly(request.clientRef);
      throw error;
    }
  }

  async recover(clientRef: string): Promise<OkcRecovery> {
    this.assertConnected();
    const response = await this.send({ command: 'DOC_QUERY', ref: clientRef }, this.timeoutMs);
    const data = response.data ?? {};
    if (data.found === true) {
      return { found: true, receipt: this.toReceipt(clientRef, response) };
    }
    return { found: false, reason: data.knownRef === false ? 'UNKNOWN_REF' : 'NOT_PRINTED' };
  }

  async xReport(): Promise<OkcReport> {
    this.assertConnected();
    const response = await this.send({ command: 'REPORT_X' }, this.paymentTimeoutMs);
    return this.toReport('X', response);
  }

  async zReport(): Promise<OkcReport> {
    this.assertConnected();
    const response = await this.send({ command: 'REPORT_Z' }, this.paymentTimeoutMs);
    return this.toReport('Z', response);
  }

  async openDrawer(): Promise<void> {
    this.assertConnected();
    await this.send({ command: 'DRAWER_OPEN' }, this.timeoutMs);
  }

  // --- ic yardimcilar ----------------------------------------------------

  private assertConnected(): void {
    if (!this.isConnected()) {
      throw new OkcError(OkcErrorCode.NOT_CONNECTED, 'Yazarkasa bagli degil');
    }
  }

  private itemParams(line: OkcLine): Record<string, unknown> {
    return {
      name: line.name.slice(0, 40),
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      vatRate: line.vatRate,
      department: line.departmentNo ?? this.departmentByVat[line.vatRate] ?? 1,
      ...(line.barcode ? { barcode: line.barcode } : {}),
    };
  }

  private async send(command: Gmp3Command, timeoutMs: number): Promise<Gmp3Response> {
    const payload = this.codec.encode(command);
    this.log('okc.tx', { command: command.command, ref: command.ref });
    const raw = await this.transport.request(payload, timeoutMs);
    const response = this.codec.decode(raw);
    this.log('okc.rx', { command: command.command, status: response.status });

    if (response.status !== GMP3_OK) {
      throw new OkcError(
        this.codec.toErrorCode(response.status),
        response.message ?? `Cihaz hatasi (${response.status})`,
        { deviceCode: response.status, indeterminate: false },
      );
    }
    return response;
  }

  /** Acik belgeyi kapatmaya calisir; basarisiz olursa sessizce gecer */
  private async abortQuietly(clientRef: string): Promise<void> {
    try {
      await this.send({ command: 'DOC_ABORT', ref: clientRef }, this.timeoutMs);
      this.log('okc.aborted', { clientRef });
    } catch (error) {
      this.log('okc.abort.failed', { clientRef, error });
    }
  }

  private toReceipt(
    clientRef: string,
    response: Gmp3Response,
    request?: OkcSaleRequest | OkcRefundRequest,
  ): OkcReceipt {
    const data = response.data ?? {};
    const receiptNo = data.receiptNo;
    if (typeof receiptNo !== 'string' && typeof receiptNo !== 'number') {
      throw new OkcError(OkcErrorCode.PROTOCOL_ERROR, 'Cihaz fis numarasi dondurmedi');
    }
    return {
      clientRef,
      receiptNo: String(receiptNo),
      zNo: Number(data.zNo ?? 0),
      ...(data.ekuNo ? { ekuNo: String(data.ekuNo) } : {}),
      deviceSerial: String(data.deviceSerial ?? ''),
      printedAt: typeof data.printedAt === 'string' ? new Date(data.printedAt) : new Date(),
      total: Number(data.total ?? 0) as Kurus,
      vatTotals: this.toVatTotals(data.vatTotals),
      payments: request?.payments ?? [],
      ...(data.cardSlip ? { cardSlip: data.cardSlip as OkcReceipt['cardSlip'] } : {}),
    };
  }

  private toVatTotals(input: unknown): OkcVatTotal[] {
    if (!Array.isArray(input)) return [];
    return input.map((item) => {
      const bucket = item as Record<string, unknown>;
      return {
        rate: Number(bucket.rate ?? 0) as VatRate,
        net: Number(bucket.net ?? 0),
        vat: Number(bucket.vat ?? 0),
        gross: Number(bucket.gross ?? 0),
      };
    });
  }

  private toReport(type: 'X' | 'Z', response: Gmp3Response): OkcReport {
    const data = response.data ?? {};
    const totals = (data.totals ?? {}) as Record<string, unknown>;
    return {
      type,
      ...(data.reportNo !== undefined ? { reportNo: Number(data.reportNo) } : {}),
      printedAt: typeof data.printedAt === 'string' ? new Date(data.printedAt) : new Date(),
      totals: {
        gross: Number(totals.gross ?? 0),
        vatTotals: this.toVatTotals(totals.vatTotals),
        byPayment: Array.isArray(totals.byPayment)
          ? totals.byPayment.map((item) => {
              const entry = item as Record<string, unknown>;
              return {
                method: String(entry.method) as PaymentMethod,
                amount: Number(entry.amount ?? 0),
                count: Number(entry.count ?? 0),
              };
            })
          : [],
        receiptCount: Number(totals.receiptCount ?? 0),
      },
      ...(data.rawText ? { rawText: String(data.rawText) } : {}),
    };
  }
}
