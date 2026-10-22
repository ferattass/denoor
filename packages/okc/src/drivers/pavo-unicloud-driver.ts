import { createHash } from 'node:crypto';
import { PaymentMethod, toKurus, toTL, type Kurus, type VatRate } from '@denoor/shared';
import { OkcError, OkcErrorCode } from '../errors';
import type {
  OkcDriver,
  OkcPaymentPart,
  OkcReceipt,
  OkcRecovery,
  OkcRefundRequest,
  OkcReport,
  OkcSaleRequest,
  OkcStatus,
  OkcVatTotal,
} from '../types';

/**
 * Pavo (OverPay) Android POS — UniCloud surucusu.
 *
 * Diger suruculerden farki: cihaz bizim agimizda degil. Sunucu satisi Pavo'nun
 * bulutuna "odeme talebi" (PaymentLink) olarak birakir, cihaz bulutu 10 sn'de
 * bir yoklar, musteri odemeyi CIHAZDA yapar, sonuc yine buluttan okunur.
 * Yani sale() bir istek-cevap degil, "birak ve bekle" akisidir.
 *
 * Cift fis kurali burada da aynidir: cevap gelmezse yeni talep birakilmaz.
 * Her talep bizim clientRef'imizden TURETILEN sabit bir referansla birakilir
 * (PaymentLinkReference + OrderNo); recover() ayni referansla buluta sorar.
 *
 * Belge: PAVO/docs (UniCloud Web Servisleri, Cloud - UniCloud Methodlar).
 */

export interface PavoUniCloudOptions {
  /** Ornek: https://unicloud.overtech.com.tr/api */
  baseUrl: string;
  /** Yazilim evine (bize) Pavo'nun verdigi kimlik — tum kafeler icin ortak */
  appToken: string;
  apiKey: string;
  /** Kafenin Pavo'daki isyeri kimligi */
  merchantUid: string;
  /** Kafedeki POS cihazinin seri numarasi */
  serialNo: string;
  /** Daha once uretilmis cihaz anahtari; yoksa connect() uretir */
  terminalApiKey?: string;
  /** Uretilen cihaz anahtarini kalici kaydetmek icin (sifreli saklanir) */
  onTerminalApiKey?: (key: string) => void | Promise<void>;
  /** Eslestirmede kullanilan, uygulamamiza ait kalici kimlik */
  sourceFingerprint: string;
  /** Talebin hangi kasadan geldigi — cihaz ekraninda gorunur */
  terminalReference: string;
  /** Pavo'nun onayladigi uygulama adi */
  refererApp: string;
  refererAppVersion: string;
  /** Cihaz ekraninda gorunen kisa ad */
  applicationName?: string;
  /** KDV orani -> Pavo vergi grubu kodu. Pavo ile teyit edilmeli. */
  taxGroupByVat?: Partial<Record<VatRate, string>>;
  /** GIB birim kodu; kafe urunleri adet */
  unitCode?: string;
  /**
   * Odeme yontemi -> cihazdaki odeme araci (Mediator) numarasi.
   * Verilmezse odeme araci cihaz ekraninda kasiyere sorulur.
   */
  mediatorByMethod?: Partial<Record<PaymentMethod, number>>;
  /** Tek HTTP isteginin suresi */
  requestTimeoutMs?: number;
  /** Musterinin cihazda odemeyi bitirmesi icin taninan sure */
  paymentTimeoutMs?: number;
  /** Sonuc yoklama araliklari (son deger tekrar eder) */
  pollIntervalsMs?: number[];
  /**
   * Cihaz anahtarinin nasil kullanilacagi — belge iki farkli sey soyluyor:
   *  'bearer' : terminalApiKey dogrudan Authorization basligina konur
   *  'reauth' : appToken + terminalApiKey ile yeniden Authenticate edilir
   * Pavo teyit edene kadar varsayilan gecis rehberindeki 'bearer'.
   */
  terminalAuth?: 'bearer' | 'reauth';
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  logger?: (event: string, detail?: unknown) => void;
}

/** Pavo PaymentLink kaydi (CheckLinkRequest Data) */
interface PavoLink {
  Id: number;
  StatusId?: number;
  Response?: string | null;
  ResponseTime?: string | null;
}

/** Cihazin satis cevabi — Data icinde satis */
interface PavoSaleResponse {
  HasError: boolean;
  ErrorCode: number | null;
  Message: string | null;
  Data?: PavoSaleData | null;
}

interface PavoSaleData {
  /** Pavo'nun satis kimligi — kismi iadede RelatedSaleId */
  Id?: number;
  SaleNumber?: string;
  SaleDate?: string;
  TotalPrice?: number;
  TerminalSerialNo?: string;
  Taxes?: Array<{ TaxRate: number; TotalTaxAmount: number; TotalAmount: number }>;
  AddedPayments?: Array<{
    PaymentAmount: number;
    PaymentTypeId?: number;
    PaymentMediatorId?: number;
    OnlinePayment?: { CardNo?: string; AuthorizationCode?: string; AcquirerName?: string } | null;
  }>;
  FinancialDocuments?: Array<{ InvoiceNo?: string; DocumentNo?: string }>;
  AddedSaleItems?: Array<{
    Id?: number;
    Name?: string;
    ItemQuantity?: number;
    UnitPriceAmount?: number;
    TotalPriceAmount?: number;
    VATRate?: number;
  }>;
}

/** OkcReceipt.vendor icinde saklanan Pavo kimlikleri */
interface PavoSaleVendor {
  pavo: 'sale';
  saleId: number;
  items: Array<{ id: number; name: string; quantity: number; unitPrice: Kurus; total: Kurus; vatRate: number }>;
}

interface PavoReturnVendor {
  pavo: 'return';
  returned: Array<{ itemId: number; amount: Kurus }>;
}

interface PavoPairingData {
  Id: number;
  IsActive?: boolean;
  IsApproved?: boolean;
  PairingCode?: string | null;
  ApproveTime?: string | null;
}

/** Eslestirme kaydinin bizim tarafta ihtiyac duyulan hali */
export interface PavoPairing {
  pairingId: number;
  pairingCode: string | null;
  approved: boolean;
  active: boolean;
  approvedAt: Date | null;
}

function toPairing(
  body: { Success?: boolean; Message?: string | null; Data?: PavoPairingData | null },
  failure: string,
): PavoPairing {
  if (!body.Success || !body.Data) {
    throw new OkcError(OkcErrorCode.INVALID_REQUEST, `${failure}: ${body.Message ?? 'bilinmeyen hata'}`);
  }
  const data = body.Data;
  return {
    pairingId: data.Id,
    pairingCode: data.PairingCode ?? null,
    approved: data.IsApproved === true,
    active: data.IsActive !== false,
    approvedAt: data.ApproveTime ? new Date(data.ApproveTime) : null,
  };
}

const DEFAULT_TAX_GROUPS: Record<VatRate, string> = { 1: 'KDV1', 10: 'KDV10', 20: 'KDV20' };
const DEFAULT_POLL_MS = [3_000, 3_000, 5_000, 5_000, 10_000];

/** Pavo'ya giden referans: clientRef'ten turetilir, boyu ve alfabesi sabittir */
export function pavoReference(clientRef: string): string {
  return createHash('sha256').update(clientRef).digest('hex').slice(0, 20).toUpperCase();
}

export class PavoUniCloudDriver implements OkcDriver {
  readonly name = 'pavo-unicloud';

  private readonly opts: Required<
    Pick<
      PavoUniCloudOptions,
      'requestTimeoutMs' | 'paymentTimeoutMs' | 'pollIntervalsMs' | 'terminalAuth' | 'unitCode'
    >
  > &
    PavoUniCloudOptions;
  private readonly http: typeof fetch;
  private readonly sleep: (ms: number) => Promise<void>;
  private readonly now: () => number;
  private terminalApiKey: string | undefined;
  /** PaymentLink cagrilarinda kullanilan yetki (cihaz anahtari ya da ikinci token) */
  private linkToken: string | null = null;
  /** Ayni anda tek talep — cihaz da zaten sirayla isler */
  private queue: Promise<unknown> = Promise.resolve();

  constructor(options: PavoUniCloudOptions) {
    this.opts = {
      requestTimeoutMs: 15_000,
      paymentTimeoutMs: 180_000,
      pollIntervalsMs: DEFAULT_POLL_MS,
      terminalAuth: 'bearer',
      unitCode: 'C62',
      ...options,
      baseUrl: options.baseUrl.replace(/\/+$/, ''),
    };
    this.http = options.fetch ?? fetch;
    this.sleep = options.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
    this.now = options.now ?? Date.now;
    this.terminalApiKey = options.terminalApiKey;
  }

  async connect(): Promise<void> {
    await this.authorize();
  }

  async disconnect(): Promise<void> {
    this.linkToken = null;
  }

  isConnected(): boolean {
    return this.linkToken !== null;
  }

  async ping(): Promise<boolean> {
    try {
      await this.authorize();
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Bulut cihazin kagidini ve mali gununu bize soylemiyor; o kontrolleri
   * cihaz kendisi yapar. Biz yalnizca buluta erisip yetki alabildigimizi
   * bildiririz.
   */
  async status(): Promise<OkcStatus> {
    try {
      await this.authorize();
      return {
        online: true,
        paperOk: true,
        fiscalDayOpen: true,
        lastZNo: null,
        deviceTime: null,
        device: { vendor: 'Pavo', model: 'UniCloud', serialNumber: this.opts.serialNo },
      };
    } catch (error) {
      return {
        online: false,
        paperOk: false,
        fiscalDayOpen: false,
        lastZNo: null,
        deviceTime: null,
        device: null,
        error: error instanceof OkcError ? error.userMessage : (error as Error).message,
      };
    }
  }

  sale(request: OkcSaleRequest): Promise<OkcReceipt> {
    return this.serial(() => this.runSale(request));
  }

  refund(request: OkcRefundRequest): Promise<OkcReceipt> {
    return this.serial(() => this.runRefund(request));
  }

  recover(clientRef: string): Promise<OkcRecovery> {
    return this.serial(() => this.runRecover(clientRef));
  }

  async xReport(): Promise<OkcReport> {
    throw new OkcError(OkcErrorCode.INVALID_REQUEST, 'Pavo cihazinda X raporu cihaz uzerinden alinir');
  }

  async zReport(): Promise<OkcReport> {
    throw new OkcError(OkcErrorCode.INVALID_REQUEST, 'Pavo cihazinda Z raporu cihaz uzerinden alinir');
  }

  /** Para cekmecesi cihaza bagli degil; sessizce gecilir */
  async openDrawer(): Promise<void> {}

  // ---------------------------------------------------------------- eslestirme

  /**
   * Cihazla eslestirme talebi acar. Donen kod cihaz ekraninda onaylanir;
   * onaylanana kadar cihaz bizim taleplerimizi (LinkType P) almaz.
   */
  async pair(sourceReference?: string): Promise<PavoPairing> {
    const body = await this.callLink<{ Success?: boolean; Message?: string | null; Data?: PavoPairingData | null }>(
      'PaymentLinkIntegration/PairingRequest',
      {
        SourceFingerPrint: this.opts.sourceFingerprint,
        TargetSerialNo: this.opts.serialNo,
        ApplicationName: this.opts.applicationName ?? this.opts.refererApp,
        ...(sourceReference ? { SourceReference: sourceReference } : {}),
      },
    );
    return toPairing(body, 'Pavo eslestirme talebi acilamadi');
  }

  async checkPairing(pairingId: number): Promise<PavoPairing> {
    const body = await this.callLink<{ Success?: boolean; Message?: string | null; Data?: PavoPairingData | null }>(
      'PaymentLinkIntegration/CheckPairing',
      { PairingId: pairingId, TargetSerialNo: this.opts.serialNo },
    );
    return toPairing(body, 'Pavo eslestirme durumu okunamadi');
  }

  // ---------------------------------------------------------------- satis

  private async runSale(request: OkcSaleRequest): Promise<OkcReceipt> {
    const sale = this.buildSale(request);
    const reference = pavoReference(request.clientRef);
    const amount = sale.TotalPrice as number;

    const link = await this.createLink({
      reference,
      method: 'P',
      amount,
      sale: { ...sale, IntegrationSaleType: 1, OrderNo: reference },
    });
    const response = await this.waitForResponse(link.Id, reference);
    return this.toReceipt(request.clientRef, response, amount);
  }

  /**
   * Iade.
   *  - Satisin TAMAMI: satis iptali (CancelSale, IntegrationSaleType 0).
   *  - Bir kismi: kalem bazli kismi iade (PartialReturn, 6). Tutar orijinal
   *    kalemlere sirayla dagitilir; daha once iade edilen kisim dusulur.
   *
   * Iadede FiscalDocumentService'in kurtarma akisi yok; bu yuzden sure dolarsa
   * talep burada geri cekilir. Geri cekilemezse belirsiz hata firlatilir.
   */
  private async runRefund(request: OkcRefundRequest): Promise<OkcReceipt> {
    const total = request.payments.reduce((acc, part) => acc + part.amount, 0);
    const prior: PavoReturnVendor[] = (request.priorRefundVendors ?? []).filter(isReturnVendor);
    const isFull =
      request.originalTotal === undefined || (total === request.originalTotal && prior.length === 0);

    let sale: Record<string, unknown>;
    let returned: PavoReturnVendor['returned'] = [];
    if (isFull) {
      sale = {
        IntegrationSaleType: 0,
        RefererApp: this.opts.refererApp,
        RefererAppVersion: this.opts.refererAppVersion,
        SaleNumber: request.originalReceiptNo,
        ...(request.reason ? { CancelReason: request.reason.slice(0, 100) } : {}),
      };
    } else {
      const original = request.originalVendor;
      if (!isSaleVendor(original)) {
        throw new OkcError(
          OkcErrorCode.INVALID_REQUEST,
          'Bu satisin Pavo kalem bilgisi yok; kismi iade yapilamaz, satisin tamami iptal edilebilir',
        );
      }
      const plan = this.planPartialReturn(original, prior, total);
      returned = plan.returned;
      sale = {
        IntegrationSaleType: 6,
        RefererApp: this.opts.refererApp,
        RefererAppVersion: this.opts.refererAppVersion,
        RelatedSaleId: original.saleId,
        AddedSaleItems: plan.items,
      };
    }

    const reference = pavoReference(request.clientRef);
    const link = await this.createLink({ reference, method: 'C', amount: toTL(total), sale });
    let response: PavoSaleResponse;
    try {
      response = await this.waitForResponse(link.Id, reference);
    } catch (error) {
      if (!(error instanceof OkcError) || !error.indeterminate) throw error;
      response = await this.settle(link.Id, reference);
    }
    const receipt = this.toReceipt(request.clientRef, response, toTL(total));
    if (isFull) return receipt;
    const vendor: PavoReturnVendor = { pavo: 'return', returned };
    return { ...receipt, vendor: vendor as unknown as Record<string, unknown> };
  }

  /** Iade tutarini orijinal kalemlere sirayla dagitir */
  private planPartialReturn(
    original: PavoSaleVendor,
    prior: PavoReturnVendor[],
    amount: Kurus,
  ): { items: Array<Record<string, unknown>>; returned: PavoReturnVendor['returned'] } {
    const taxGroups = { ...DEFAULT_TAX_GROUPS, ...this.opts.taxGroupByVat };
    const already = new Map<number, Kurus>();
    for (const entry of prior.flatMap((vendor) => vendor.returned)) {
      already.set(entry.itemId, (already.get(entry.itemId) ?? 0) + entry.amount);
    }

    let remaining = amount;
    const items: Array<Record<string, unknown>> = [];
    const returned: PavoReturnVendor['returned'] = [];
    for (const item of original.items) {
      if (remaining <= 0) break;
      const available = item.total - (already.get(item.id) ?? 0);
      if (available <= 0) continue;
      const take = Math.min(remaining, available);
      const taxGroupCode = taxGroups[item.vatRate as VatRate];
      if (!taxGroupCode) {
        throw new OkcError(OkcErrorCode.INVALID_REQUEST, `KDV %${item.vatRate} icin Pavo vergi grubu tanimli degil`);
      }
      // Kalemin tamami donuyorsa adedi de tamdir; bir kismiysa oranli adet.
      const quantity =
        take === item.total
          ? item.quantity
          : Math.max(0.001, Math.round((item.quantity * take * 1000) / item.total) / 1000);
      items.push({
        RelatedSaleItemId: item.id,
        Name: item.name,
        ItemQuantity: quantity,
        UnitPriceAmount: toTL(item.unitPrice),
        TotalPriceAmount: toTL(take),
        ReturnAmount: toTL(take),
        TaxGroupCode: taxGroupCode,
        UnitCode: this.opts.unitCode,
      });
      returned.push({ itemId: item.id, amount: take });
      remaining -= take;
    }

    if (remaining > 0) {
      throw new OkcError(
        OkcErrorCode.INVALID_REQUEST,
        `Iade tutari satisin iade edilebilir kismini (${toTL(amount - remaining)} TL) asiyor`,
      );
    }
    return { items, returned };
  }

  /**
   * Suresi dolan iade talebinin sonucunu netlestirir: once geri cekmeyi
   * dener; bu arada cihaz cevap verdiyse o cevap kullanilir.
   */
  private async settle(linkId: number, reference: string): Promise<PavoSaleResponse> {
    const withdrawn = await this.cancelLink(linkId, reference);
    const again = await this.checkLink({ PaymentLinkId: linkId }).catch(() => null);
    const late = again ? parseLinkResponse(again) : null;
    if (late) return late;
    if (withdrawn) {
      throw new OkcError(OkcErrorCode.TIMEOUT, 'Pavo cihazi iadeyi zamaninda almadi; talep geri cekildi, iade yapilmadi', {
        indeterminate: false,
      });
    }
    throw new OkcError(
      OkcErrorCode.TIMEOUT,
      'Pavo iade talebi hala cihazda bekliyor; cihazdan kontrol edin, tekrar gondermeyin',
      { indeterminate: true },
    );
  }

  /**
   * Cevapsiz kalan talebin akibeti.
   *
   * Talep bulutta hala cevapsiz bekliyorsa "basilmadi" DIYEMEYIZ: cihaz onu
   * birazdan alabilir. Once talebi geri cekmeyi deneriz; geri cekildiyse
   * artik basilamaz ve "basilmadi" demek guvenlidir. Geri cekilemediyse durum
   * belirsizdir ve hata firlatilir — cagiran yeni satis gondermemelidir.
   */
  private async runRecover(clientRef: string): Promise<OkcRecovery> {
    const reference = pavoReference(clientRef);
    const link = await this.checkLink({ PaymentLinkReference: reference });
    if (!link) return { found: false, reason: 'UNKNOWN_REF' };

    const response = parseLinkResponse(link);
    if (response) return this.recoveryFrom(clientRef, response);

    const withdrawn = await this.cancelLink(link.Id, reference);
    // Geri cekme ile cihazin talebi almasi yarisabilir: son bir kez bak.
    const again = await this.checkLink({ PaymentLinkId: link.Id });
    const late = again ? parseLinkResponse(again) : null;
    if (late) return this.recoveryFrom(clientRef, late);
    if (withdrawn) return { found: false, reason: 'NOT_PRINTED' };

    throw new OkcError(
      OkcErrorCode.TIMEOUT,
      'Pavo talebi hala cihazda bekliyor; sonuc netlesmeden yeni satis gonderilmemeli',
      { indeterminate: true },
    );
  }

  private recoveryFrom(clientRef: string, response: PavoSaleResponse): OkcRecovery {
    if (response.HasError) {
      // 129: ayni OrderNo ile satis zaten var — "basilmadi" demek yanlis olur
      if (response.ErrorCode === REPEATED_ORDER_NO) throw pavoError(response);
      return { found: false, reason: 'NOT_PRINTED' };
    }
    const total = response.Data?.TotalPrice ?? 0;
    return { found: true, receipt: this.toReceipt(clientRef, response, total) };
  }

  // ---------------------------------------------------------------- istek kurma

  /** Bizim satisimizi Pavo Sale modeline cevirir; tutar tutarliligini once biz denetleriz */
  private buildSale(request: OkcSaleRequest): Record<string, unknown> {
    if (request.lines.length === 0) {
      throw new OkcError(OkcErrorCode.INVALID_REQUEST, 'Fiste en az bir kalem olmali');
    }
    const taxGroups = { ...DEFAULT_TAX_GROUPS, ...this.opts.taxGroupByVat };

    const items = request.lines.map((line) => {
      const taxGroupCode = taxGroups[line.vatRate];
      if (!taxGroupCode) {
        throw new OkcError(OkcErrorCode.INVALID_REQUEST, `KDV %${line.vatRate} icin Pavo vergi grubu tanimli degil`);
      }
      const lineTotal: Kurus = Math.round(line.quantity * line.unitPrice);
      return {
        Name: line.name.slice(0, 40),
        IsGeneric: false,
        UnitCode: this.opts.unitCode,
        TaxGroupCode: taxGroupCode,
        ItemQuantity: line.quantity,
        UnitPriceAmount: toTL(line.unitPrice),
        GrossPriceAmount: toTL(lineTotal),
        TotalPriceAmount: toTL(lineTotal),
        ...(line.barcode ? { Barcode: line.barcode } : {}),
        _kurus: lineTotal,
      };
    });

    const gross: Kurus = items.reduce((acc, item) => acc + item._kurus, 0);
    const discount = discountKurus(request, gross);
    const total = gross - discount;
    const paid = request.payments.reduce((acc, part) => acc + part.amount, 0);
    if (paid !== total) {
      throw new OkcError(
        OkcErrorCode.INVALID_REQUEST,
        `Odeme toplami (${toTL(paid)}) fis toplamiyla (${toTL(total)}) tutmuyor`,
      );
    }

    const sale: Record<string, unknown> = {
      MainDocumentType: 1,
      RefererApp: this.opts.refererApp,
      RefererAppVersion: this.opts.refererAppVersion,
      GrossPrice: toTL(gross),
      TotalPrice: toTL(total),
      CurrencyCode: 'TRY',
      AddedSaleItems: items.map(({ _kurus, ...item }) => item),
    };
    if (discount > 0) sale.PriceEffect = { Type: 2, Amount: toTL(discount) };

    const payments = this.paymentInformations(request.payments);
    if (payments) sale.PaymentInformations = payments;
    return sale;
  }

  /** Tum odeme yontemleri eslenmisse odemeyi biz belirleriz, yoksa cihaz sorar */
  private paymentInformations(parts: OkcPaymentPart[]): Array<Record<string, unknown>> | null {
    const map = this.opts.mediatorByMethod;
    if (!map) return null;
    const mapped = parts.map((part) => ({ part, mediator: map[part.method] }));
    if (mapped.some((entry) => entry.mediator === undefined)) return null;
    return mapped.map(({ part, mediator }) => ({
      Mediator: mediator,
      Amount: toTL(part.amount),
      CurrencyCode: 'TRY',
    }));
  }

  // ---------------------------------------------------------------- bulut cagrilari

  private async createLink(input: {
    reference: string;
    method: 'P' | 'C';
    amount: number;
    sale: Record<string, unknown>;
  }): Promise<PavoLink> {
    let body: { Success?: boolean; Message?: string | null; Data?: PavoLink | null };
    try {
      body = await this.callLink('PaymentLinkIntegration/CreateLinkRequest', {
        LinkType: 'P',
        RequestedMethod: input.method,
        SourceFingerPrint: this.opts.sourceFingerprint,
        SourceTerminalReference: this.opts.terminalReference,
        PaymentLinkReference: input.reference,
        TargetSerialNo: this.opts.serialNo,
        PaymentAmount: input.amount,
        CurrencyCode: 'TRY',
        ...(this.opts.applicationName ? { ApplicationName: this.opts.applicationName } : {}),
        PushNow: true,
        Request: { Sale: input.sale },
      });
    } catch (error) {
      // Istek gitti mi gitmedi mi bilmiyoruz: talep bulutta olusmus olabilir.
      if (error instanceof OkcError && error.code !== OkcErrorCode.TIMEOUT) throw error;
      throw new OkcError(OkcErrorCode.TIMEOUT, 'Pavo bulutundan cevap alinamadi', {
        indeterminate: true,
        cause: error,
      });
    }
    if (!body.Success || !body.Data?.Id) {
      throw new OkcError(
        OkcErrorCode.INVALID_REQUEST,
        `Pavo odeme talebini kabul etmedi: ${body.Message ?? 'bilinmeyen hata'}`,
      );
    }
    this.log('link-created', { id: body.Data.Id, reference: input.reference });
    return body.Data;
  }

  /** Cihaz cevap verene ya da sure dolana kadar talebi yoklar */
  private async waitForResponse(linkId: number, reference: string): Promise<PavoSaleResponse> {
    const deadline = this.now() + this.opts.paymentTimeoutMs;
    let attempt = 0;
    while (this.now() < deadline) {
      const intervals = this.opts.pollIntervalsMs;
      await this.sleep(intervals[Math.min(attempt, intervals.length - 1)] ?? 5_000);
      attempt += 1;
      let link: PavoLink | null;
      try {
        link = await this.checkLink({ PaymentLinkId: linkId });
      } catch (error) {
        // Yoklama hatasi satisi bozmaz; sure dolana kadar denemeye devam.
        this.log('poll-failed', { linkId, error: (error as Error).message });
        continue;
      }
      const response = link ? parseLinkResponse(link) : null;
      if (response) {
        this.log('link-answered', { linkId, hasError: response.HasError, code: response.ErrorCode });
        return response;
      }
    }
    throw new OkcError(OkcErrorCode.TIMEOUT, `Pavo cihazi ${reference} talebini zamaninda sonuclandirmadi`, {
      indeterminate: true,
    });
  }

  private async checkLink(query: { PaymentLinkId?: number; PaymentLinkReference?: string }): Promise<PavoLink | null> {
    const body = await this.callLink<{ Success?: boolean; Data?: PavoLink | null }>(
      'PaymentLinkIntegration/CheckLinkRequest',
      query,
    );
    return body.Success && body.Data ? body.Data : null;
  }

  /** Cihazin henuz almadigi talebi kuyruktan kaldirir */
  private async cancelLink(linkId: number, reference: string): Promise<boolean> {
    try {
      const body = await this.callLink<{ Success?: boolean }>('PaymentLinkIntegration/CancelLinkRequest', {
        PaymentLinkId: linkId,
        PaymentLinkReference: reference,
      });
      return body.Success === true;
    } catch {
      return false;
    }
  }

  /** PaymentLink cagrisi; yetki dusmusse bir kez yenilenip tekrar denenir */
  private async callLink<T>(path: string, payload: unknown): Promise<T> {
    const token = await this.authorize();
    try {
      return await this.post<T>(path, payload, token);
    } catch (error) {
      if (!(error instanceof UnauthorizedError)) throw error;
      this.linkToken = null;
      // 'bearer' modunda token cihaz anahtarinin kendisidir: reddedildiyse
      // anahtar gecersizdir, yenisi uretilmelidir.
      if (this.opts.terminalAuth === 'bearer') this.terminalApiKey = undefined;
      return this.post<T>(path, payload, await this.authorize());
    }
  }

  /**
   * Cift asamali yetki:
   *  1) appToken + apiKey -> accessToken
   *  2) accessToken + merchantUid + serialNo -> terminalApiKey (cihaza ozel)
   *  3) 'reauth' modunda appToken + terminalApiKey -> ikinci accessToken
   */
  private async authorize(): Promise<string> {
    if (this.linkToken) return this.linkToken;

    if (!this.terminalApiKey) {
      const access = await this.authenticate(this.opts.apiKey);
      const body = await this.post<{ Success?: boolean; Message?: string | null; Data?: string | null }>(
        'Merchant/TerminalApiKey/CreateTerminalApikeyForUniCloud',
        { MerchantUid: this.opts.merchantUid, SerialNo: this.opts.serialNo },
        access,
      );
      if (!body.Success || !body.Data) {
        throw new OkcError(
          OkcErrorCode.NOT_CONNECTED,
          `Pavo cihaz anahtari uretilemedi: ${body.Message ?? 'isyeri/seri no hatali olabilir'}`,
        );
      }
      this.terminalApiKey = body.Data;
      await this.opts.onTerminalApiKey?.(body.Data);
    }

    this.linkToken =
      this.opts.terminalAuth === 'reauth'
        ? await this.authenticate(this.terminalApiKey)
        : this.terminalApiKey;
    return this.linkToken;
  }

  private async authenticate(apiKey: string): Promise<string> {
    const body = await this.post<{ accessToken?: string }>('ApiAuthentication/Authenticate', {
      appToken: this.opts.appToken,
      apiKey,
    });
    if (!body.accessToken) {
      throw new OkcError(OkcErrorCode.NOT_CONNECTED, 'Pavo kimlik dogrulamasi basarisiz');
    }
    return body.accessToken;
  }

  private async post<T>(path: string, payload: unknown, token?: string): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.opts.requestTimeoutMs);
    let response: Response;
    try {
      response = await this.http(`${this.opts.baseUrl}/${path}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
    } catch (error) {
      throw new OkcError(OkcErrorCode.TIMEOUT, `Pavo bulutuna ulasilamadi (${path})`, {
        indeterminate: true,
        cause: error,
      });
    } finally {
      clearTimeout(timer);
    }
    if (response.status === 401) throw new UnauthorizedError(path);
    const text = await response.text();
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new OkcError(OkcErrorCode.PROTOCOL_ERROR, `Pavo beklenmeyen cevap dondu (${path}, HTTP ${response.status})`);
    }
  }

  // ---------------------------------------------------------------- cevap cozme

  private toReceipt(clientRef: string, response: PavoSaleResponse, fallbackTotal: number): OkcReceipt {
    if (response.HasError) throw pavoError(response);
    const data = response.Data ?? {};
    const saleNumber = data.SaleNumber;
    if (!saleNumber) {
      throw new OkcError(OkcErrorCode.PROTOCOL_ERROR, 'Pavo cevabinda satis numarasi yok', {
        indeterminate: true,
      });
    }

    const vatTotals: OkcVatTotal[] = (data.Taxes ?? []).map((tax) => {
      const gross = toKurus(tax.TotalAmount);
      const vat = toKurus(tax.TotalTaxAmount);
      return { rate: tax.TaxRate as VatRate, net: gross - vat, vat, gross };
    });
    const payments: OkcPaymentPart[] = (data.AddedPayments ?? []).map((payment) => ({
      method: payment.PaymentTypeId === 1 ? PaymentMethod.CASH : PaymentMethod.CARD,
      amount: toKurus(payment.PaymentAmount),
    }));
    const card = data.AddedPayments?.find((payment) => payment.OnlinePayment)?.OnlinePayment;
    const vendor = saleVendor(data);

    return {
      clientRef,
      // Iptal ve iadede Pavo satis numarasini ister; fis numarasi olarak o saklanir.
      receiptNo: saleNumber,
      zNo: 0,
      ...(data.FinancialDocuments?.[0]?.InvoiceNo ? { ekuNo: data.FinancialDocuments[0].InvoiceNo } : {}),
      deviceSerial: data.TerminalSerialNo ?? this.opts.serialNo,
      printedAt: data.SaleDate ? new Date(data.SaleDate) : new Date(this.now()),
      total: toKurus(data.TotalPrice ?? fallbackTotal),
      vatTotals,
      payments,
      ...(card
        ? {
            cardSlip: {
              ...(card.AcquirerName ? { bank: card.AcquirerName } : {}),
              ...(card.CardNo ? { maskedPan: card.CardNo } : {}),
              ...(card.AuthorizationCode ? { authCode: card.AuthorizationCode } : {}),
            },
          }
        : {}),
      ...(vendor ? { vendor: vendor as unknown as Record<string, unknown> } : {}),
    };
  }

  private serial<T>(task: () => Promise<T>): Promise<T> {
    const run = this.queue.then(task, task);
    this.queue = run.catch(() => undefined);
    return run;
  }

  private log(event: string, detail?: unknown): void {
    this.opts.logger?.(event, detail);
  }
}

class UnauthorizedError extends Error {
  constructor(path: string) {
    super(`Pavo yetkisi reddedildi (${path})`);
  }
}

/**
 * CheckLinkRequest cevabindaki cihaz yanitini cozer.
 * Belgede iki bicim var: Data.Response bir JSON METNI ya da dogrudan nesne.
 */
export function parseLinkResponse(link: PavoLink | (PavoLink & PavoSaleResponse)): PavoSaleResponse | null {
  const raw = (link as { Response?: unknown }).Response;
  if (typeof raw === 'string' && raw.trim() !== '') {
    try {
      return JSON.parse(raw) as PavoSaleResponse;
    } catch {
      throw new OkcError(OkcErrorCode.PROTOCOL_ERROR, 'Pavo cihaz cevabi cozulemedi', { indeterminate: true });
    }
  }
  if (raw && typeof raw === 'object') return raw as PavoSaleResponse;
  return null;
}

/** Satis cevabindan kismi iade icin gereken kimlikler; kalem Id'si yoksa tutulmaz */
function saleVendor(data: PavoSaleData): PavoSaleVendor | null {
  if (!data.Id || !data.AddedSaleItems?.length) return null;
  const items = data.AddedSaleItems.filter((item) => item.Id && item.TotalPriceAmount);
  if (items.length !== data.AddedSaleItems.length) return null;
  return {
    pavo: 'sale',
    saleId: data.Id,
    items: items.map((item) => ({
      id: item.Id!,
      name: (item.Name ?? 'Urun').slice(0, 40),
      quantity: item.ItemQuantity ?? 1,
      unitPrice: toKurus(item.UnitPriceAmount ?? item.TotalPriceAmount!),
      total: toKurus(item.TotalPriceAmount!),
      vatRate: item.VATRate ?? 0,
    })),
  };
}

function isSaleVendor(value: unknown): value is PavoSaleVendor {
  return (value as PavoSaleVendor | undefined)?.pavo === 'sale';
}

function isReturnVendor(value: Record<string, unknown>): value is Record<string, unknown> & PavoReturnVendor {
  return value.pavo === 'return';
}

function discountKurus(request: OkcSaleRequest, gross: Kurus): Kurus {
  const discount = request.discount;
  if (!discount || discount.value <= 0) return 0;
  if (discount.type === 'AMOUNT') return Math.min(discount.value, gross);
  return Math.round((gross * discount.value) / 100);
}

/** Belgedeki hata kodlari (Bilgilendirme > Hata Kodlari) */
const REPEATED_ORDER_NO = 129;

/** Cihazin kesin hata cevabini (satis YAPILMADI) bizim hata sinifimiza cevirir */
function pavoError(response: PavoSaleResponse): OkcError {
  const code = response.ErrorCode ?? 0;
  const message = response.Message ?? `Pavo hata kodu ${code}`;
  if (code === REPEATED_ORDER_NO) {
    return new OkcError(OkcErrorCode.TIMEOUT, message, { deviceCode: String(code), indeterminate: true });
  }
  // 20 cihaz mesgul, 30 devam eden satis, 90 slip yaziliyor;
  // 194 cihaz hazir degil, 95/96 cevrimdisi yetkisi yok, 218 ag yok
  const mapped =
    code === 20 || code === 30 || code === 90
      ? OkcErrorCode.DEVICE_BUSY
      : code === 194 || code === 95 || code === 96 || code === 218
        ? OkcErrorCode.NOT_CONNECTED
        : OkcErrorCode.INVALID_REQUEST;
  return new OkcError(mapped, message, { deviceCode: String(code), indeterminate: false });
}
