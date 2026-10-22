import { randomUUID } from 'node:crypto';
import { OkcError, OkcErrorCode } from '../errors';
import { PrinterError, PrinterErrorCode } from '../printer/types';
import type { PrinterJob, PrinterResult, PrinterStatus } from '../printer/types';
import type {
  OkcRecovery,
  OkcRefundRequest,
  OkcReport,
  OkcSaleRequest,
  OkcStatus,
  OkcReceipt,
} from '../types';

/**
 * KOPRU PROTOKOLU — sunucu ile kafedeki kasa arasindaki komut dili.
 *
 * NEDEN VAR: sunucu buluttaki bir VPS'e tasindi. VPS, kafenin yerel agindaki
 * (192.168.x.x) yazarkasaya ve termal yaziciya ULASAMAZ. Bu yuzden komut
 * yonunu tersine ceviririz:
 *
 *   VPS  ──"su fisi kes"──>  kafedeki kopru (Electron)  ──TCP──>  yazarkasa
 *   VPS  <────"fis no"────   kafedeki kopru             <────     yazarkasa
 *
 * Baglantiyi HER ZAMAN kopru kurar (giden baglanti). Boylece kafede port
 * acmak, sabit IP almak ya da guvenlik duvari delmek gerekmez.
 *
 * TASARIM KURALI (yazarkasa katmaninin ayni kurali):
 * Mali fis geri alinamaz. Bu yuzden cevapsiz kalan her belge komutu
 * `indeterminate` sayilir; asla yeniden gonderilmez, once `okc.recover`
 * ile "bu referansla belge kestin mi?" diye sorulur.
 */

/** Protokol surumu. Kopru ile sunucu farkli surumdeyse el sikismada anlasilir. */
export const BRIDGE_PROTOCOL_VERSION = 1;

/** Socket.io ad alani — normal canli senkron (/realtime) ile karismasin */
export const BRIDGE_NAMESPACE = '/kopru';

/** Socket.io olay adlari */
export const BridgeEvent = {
  /** Kopru -> sunucu: baglandim, elimde su cihazlar var */
  HELLO: 'kopru:merhaba',
  /** Sunucu -> kopru: yazarkasa/yazici ayarlarin bunlar */
  CONFIG: 'kopru:ayar',
  /** Sunucu -> kopru: su komutu calistir */
  COMMAND: 'kopru:komut',
  /** Kopru -> sunucu: komutun sonucu */
  RESPONSE: 'kopru:cevap',
  /** Kopru -> sunucu: istenmeden gonderilen durum bilgisi (kagit bitti vb.) */
  STATUS: 'kopru:durum',
} as const;

export const BridgeCommandKind = {
  OKC_STATUS: 'okc.status',
  OKC_SALE: 'okc.sale',
  OKC_REFUND: 'okc.refund',
  OKC_RECOVER: 'okc.recover',
  OKC_X_REPORT: 'okc.xReport',
  OKC_Z_REPORT: 'okc.zReport',
  OKC_OPEN_DRAWER: 'okc.openDrawer',
  OKC_PING: 'okc.ping',
  PRINTER_PRINT: 'printer.print',
  PRINTER_STATUS: 'printer.status',
} as const;
export type BridgeCommandKind = (typeof BridgeCommandKind)[keyof typeof BridgeCommandKind];

/**
 * Belge ureten komutlar.
 *
 * Bu ikisinde "cevap gelmedi" ile "islem olmadi" AYNI SEY DEGILDIR: fis
 * basilmis ama cevap kaybolmus olabilir. Kopru ya da ag koptugunda bu
 * komutlar her zaman `indeterminate` hata ile biter.
 */
export const DOCUMENT_COMMANDS: readonly BridgeCommandKind[] = [
  BridgeCommandKind.OKC_SALE,
  BridgeCommandKind.OKC_REFUND,
];

export function isDocumentCommand(kind: BridgeCommandKind): boolean {
  return DOCUMENT_COMMANDS.includes(kind);
}

/** Komutun tasidigi yuk ve donecegi sonucun tip esleme tablosu */
export interface BridgeCommandMap {
  [BridgeCommandKind.OKC_STATUS]: { payload: null; result: OkcStatus };
  [BridgeCommandKind.OKC_SALE]: { payload: OkcSaleRequest; result: OkcReceipt };
  [BridgeCommandKind.OKC_REFUND]: { payload: OkcRefundRequest; result: OkcReceipt };
  [BridgeCommandKind.OKC_RECOVER]: { payload: { clientRef: string }; result: OkcRecovery };
  [BridgeCommandKind.OKC_X_REPORT]: { payload: null; result: OkcReport };
  [BridgeCommandKind.OKC_Z_REPORT]: { payload: null; result: OkcReport };
  [BridgeCommandKind.OKC_OPEN_DRAWER]: { payload: null; result: null };
  [BridgeCommandKind.OKC_PING]: { payload: null; result: boolean };
  [BridgeCommandKind.PRINTER_PRINT]: { payload: PrinterJob; result: PrinterResult };
  [BridgeCommandKind.PRINTER_STATUS]: { payload: null; result: PrinterStatus };
}

export type BridgePayload<K extends BridgeCommandKind> = BridgeCommandMap[K]['payload'];
export type BridgeResult<K extends BridgeCommandKind> = BridgeCommandMap[K]['result'];

export interface BridgeCommand<K extends BridgeCommandKind = BridgeCommandKind> {
  v: number;
  /** Cevabin hangi komuta ait oldugunu bulmanin TEK yolu */
  id: string;
  kind: K;
  payload: unknown;
  /** Kopru bu sureyi asarsa kendi tarafinda vazgecer ve hata doner */
  timeoutMs: number;
  /** ISO tarih — gecikmeyi olcmek ve cok eski komutu atmak icin */
  sentAt: string;
}

/** Tel uzerinde tasinan hata. Sinif bilgisi kaybolmasin diye `family` var. */
export interface BridgeWireError {
  family: 'okc' | 'printer';
  code: string;
  message: string;
  userMessage: string;
  deviceCode?: string;
  /** true ise belgenin cihazda olusup olusmadigi BILINMIYOR */
  indeterminate: boolean;
}

export type BridgeResponse<K extends BridgeCommandKind = BridgeCommandKind> =
  | { v: number; id: string; kind: K; ok: true; result: unknown }
  | { v: number; id: string; kind: K; ok: false; error: BridgeWireError };

/** Kopru baglanirken kendini tanitir */
export interface BridgeHello {
  protocol: number;
  /** Kopru uygulamasinin surumu (loglarda ve panelde gorunur) */
  agentVersion: string;
  /**
   * Koprunun kullandigi yazarkasa surucusu.
   * 'mock' ise basilan sey MALI FIS DEGILDIR; panel bunu acikca yazar.
   */
  okcDriver: string;
  /** Yazici tanimli mi, adi ne */
  printer: string | null;
  /** Kafedeki bilgisayarin adi — hangi kasa oldugunu ayirt etmek icin */
  hostname?: string;
}

/** Kopruye gonderilen cihaz ayarlari (sunucudaki Device kaydindan uretilir) */
export interface BridgeConfig {
  okc:
    | { driver: 'mock' }
    | {
        /** TCP ile bagli gercek yazarkasa; marka yalnizca bicimi degistirir */
        driver: 'gmp3-tcp' | 'propay-tcp';
        host: string;
        port: number;
        timeoutMs?: number;
        paymentTimeoutMs?: number;
      };
  printer: {
    host: string;
    port?: number;
    columns?: number;
    useCodepage?: boolean;
    supportsCut?: boolean;
  } | null;
}

// --- komut/cevap uretimi ---------------------------------------------------

export function newCommand<K extends BridgeCommandKind>(
  kind: K,
  payload: BridgePayload<K>,
  timeoutMs: number,
): BridgeCommand<K> {
  return {
    v: BRIDGE_PROTOCOL_VERSION,
    id: randomUUID(),
    kind,
    payload: payload as unknown,
    timeoutMs,
    sentAt: new Date().toISOString(),
  };
}

export function okResponse<K extends BridgeCommandKind>(
  command: BridgeCommand<K>,
  result: BridgeResult<K>,
): BridgeResponse<K> {
  return { v: BRIDGE_PROTOCOL_VERSION, id: command.id, kind: command.kind, ok: true, result };
}

export function errorResponse<K extends BridgeCommandKind>(
  command: BridgeCommand<K>,
  error: unknown,
): BridgeResponse<K> {
  return {
    v: BRIDGE_PROTOCOL_VERSION,
    id: command.id,
    kind: command.kind,
    ok: false,
    error: toWireError(error, isDocumentCommand(command.kind)),
  };
}

// --- hata donusumu ---------------------------------------------------------

export function toWireError(error: unknown, documentCommand = false): BridgeWireError {
  if (error instanceof OkcError) {
    return {
      family: 'okc',
      code: error.code,
      message: error.message,
      userMessage: error.userMessage,
      ...(error.deviceCode ? { deviceCode: error.deviceCode } : {}),
      indeterminate: error.indeterminate,
    };
  }
  if (error instanceof PrinterError) {
    return {
      family: 'printer',
      code: error.code,
      message: error.message,
      userMessage: error.userMessage,
      // Kagit israfi geri alinamaz degildir; fis kesme gibi degerlendirilmez.
      indeterminate: false,
    };
  }

  // Taninmayan hata. Belge komutuysa AKIBETI BILINMEZ sayilir: cihaza
  // ulasip ulasmadigini bilmiyoruz, korkak davranmak dogrudur.
  const message = error instanceof Error ? error.message : String(error);
  return {
    family: 'okc',
    code: documentCommand ? OkcErrorCode.TIMEOUT : OkcErrorCode.UNKNOWN,
    message,
    userMessage: documentCommand
      ? 'Yazarkasa cevap vermedi. Fisin basilip basilmadigi kontrol ediliyor.'
      : 'Yazarkasa hatasi.',
    indeterminate: documentCommand,
  };
}

/** Tel uzerindeki hatayi tekrar sinifina cevirir */
export function fromWireError(wire: BridgeWireError): OkcError | PrinterError {
  if (wire.family === 'printer') {
    const code = (Object.values(PrinterErrorCode) as string[]).includes(wire.code)
      ? (wire.code as PrinterErrorCode)
      : PrinterErrorCode.UNKNOWN;
    return new PrinterError(code, wire.message);
  }
  const code = (Object.values(OkcErrorCode) as string[]).includes(wire.code)
    ? (wire.code as OkcErrorCode)
    : OkcErrorCode.UNKNOWN;
  return new OkcError(code, wire.message, {
    ...(wire.deviceCode ? { deviceCode: wire.deviceCode } : {}),
    indeterminate: wire.indeterminate,
  });
}

// --- sonuc serilestirme ----------------------------------------------------
//
// JSON tarih tasimaz: `new Date()` ISO metne doner, karsi tarafta geri
// cevrilmezse `printedAt.getTime is not a function` diye kasada patlar.
// Bu yuzden tarih tasiyan her sonucun donusumu ACIKCA yazilir.

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    throw new OkcError(OkcErrorCode.PROTOCOL_ERROR, 'Kopruden beklenmeyen cevap geldi');
  }
  return value as Record<string, unknown>;
}

function toDate(value: unknown): Date | null {
  if (value instanceof Date) return value;
  if (typeof value !== 'string' || value === '') return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function requireDate(value: unknown, field: string): Date {
  const date = toDate(value);
  if (!date) {
    throw new OkcError(OkcErrorCode.PROTOCOL_ERROR, `Kopru cevabinda ${field} tarihi okunamadi`);
  }
  return date;
}

function receiptFromWire(raw: unknown): OkcReceipt {
  const value = asRecord(raw);
  return {
    ...(value as unknown as OkcReceipt),
    printedAt: requireDate(value.printedAt, 'printedAt'),
  };
}

function statusFromWire(raw: unknown): OkcStatus {
  const value = asRecord(raw);
  return {
    ...(value as unknown as OkcStatus),
    deviceTime: toDate(value.deviceTime),
  };
}

function reportFromWire(raw: unknown): OkcReport {
  const value = asRecord(raw);
  return {
    ...(value as unknown as OkcReport),
    printedAt: requireDate(value.printedAt, 'printedAt'),
  };
}

function recoveryFromWire(raw: unknown): OkcRecovery {
  const value = asRecord(raw);
  if (value.found === true) return { found: true, receipt: receiptFromWire(value.receipt) };
  const reason = value.reason === 'UNKNOWN_REF' ? 'UNKNOWN_REF' : 'NOT_PRINTED';
  return { found: false, reason };
}

function printerResultFromWire(raw: unknown): PrinterResult {
  const value = asRecord(raw);
  return {
    ...(value as unknown as PrinterResult),
    printedAt: requireDate(value.printedAt, 'printedAt'),
  };
}

/**
 * Tel uzerinden gelen sonucu tipli degere cevirir.
 *
 * Tek giris noktasi olmasi bilerek: yeni bir komut eklendiginde tarih
 * donusumunu unutmak burada derleme hatasi verir.
 */
export function decodeResult<K extends BridgeCommandKind>(kind: K, raw: unknown): BridgeResult<K> {
  switch (kind) {
    case BridgeCommandKind.OKC_STATUS:
      return statusFromWire(raw) as BridgeResult<K>;
    case BridgeCommandKind.OKC_SALE:
    case BridgeCommandKind.OKC_REFUND:
      return receiptFromWire(raw) as BridgeResult<K>;
    case BridgeCommandKind.OKC_RECOVER:
      return recoveryFromWire(raw) as BridgeResult<K>;
    case BridgeCommandKind.OKC_X_REPORT:
    case BridgeCommandKind.OKC_Z_REPORT:
      return reportFromWire(raw) as BridgeResult<K>;
    case BridgeCommandKind.OKC_OPEN_DRAWER:
      return null as BridgeResult<K>;
    case BridgeCommandKind.OKC_PING:
      return (raw === true) as BridgeResult<K>;
    case BridgeCommandKind.PRINTER_PRINT:
      return printerResultFromWire(raw) as BridgeResult<K>;
    case BridgeCommandKind.PRINTER_STATUS:
      return asRecord(raw) as unknown as BridgeResult<K>;
    default:
      throw new OkcError(OkcErrorCode.PROTOCOL_ERROR, `Bilinmeyen kopru komutu: ${String(kind)}`);
  }
}

/** Gelen mesajin gercekten bir komut oldugunu dogrular (kopru tarafinda) */
export function parseCommand(raw: unknown): BridgeCommand {
  const value = asRecord(raw);
  const kind = value.kind;
  if (typeof value.id !== 'string' || value.id === '') {
    throw new OkcError(OkcErrorCode.PROTOCOL_ERROR, 'Kopru komutunda kimlik yok');
  }
  if (
    typeof kind !== 'string' ||
    !(Object.values(BridgeCommandKind) as string[]).includes(kind)
  ) {
    throw new OkcError(OkcErrorCode.PROTOCOL_ERROR, `Bilinmeyen kopru komutu: ${String(kind)}`);
  }
  const timeoutMs = typeof value.timeoutMs === 'number' ? value.timeoutMs : 15_000;
  return {
    v: typeof value.v === 'number' ? value.v : BRIDGE_PROTOCOL_VERSION,
    id: value.id,
    kind: kind as BridgeCommandKind,
    payload: value.payload ?? null,
    timeoutMs,
    sentAt: typeof value.sentAt === 'string' ? value.sentAt : new Date().toISOString(),
  };
}
