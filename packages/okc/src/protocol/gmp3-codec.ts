import { OkcError, OkcErrorCode } from '../errors';

/**
 * GMP-3 mesaj kodlayicisi.
 *
 * Yeni Nesil OKC'lerde satis uygulamasi ile mali birim arasindaki akis
 * (satis ac -> kalem ekle -> odeme -> belge kapat -> mali bilgiler) her
 * ureticide aynidir; DEGISEN sey mesajlarin baytlara nasil donustugudur.
 * Ingenico JSON/XML, bazi cihazlar TLV kullanir.
 *
 * Bu yuzden akis `Gmp3Driver` icinde sabit, kodlama ise buradaki arayuzde
 * degistirilebilir. Cihaz secilip uretici dokumani/SDK'si eline gectiginde
 * yalnizca yeni bir Codec yazilir — surucu, tasima ve POS kodu aynen kalir.
 */
export interface Gmp3Command {
  /** Komut adi: STATUS, SALE_OPEN, SALE_ITEM, SALE_PAYMENT, SALE_CLOSE, ... */
  command: string;
  /** Komuta ait alanlar */
  params?: Record<string, unknown>;
  /** Idempotency/eslestirme referansi */
  ref?: string;
}

export interface Gmp3Response {
  /** Cihazin dondugu durum kodu; "0000" basari kabul edilir */
  status: string;
  /** Hata metni */
  message?: string;
  data?: Record<string, unknown>;
}

export interface Gmp3Codec {
  readonly name: string;
  encode(command: Gmp3Command): Buffer;
  decode(payload: Buffer): Gmp3Response;
  /** Cihazin durum kodunu ortak hata sinifina cevirir */
  toErrorCode(status: string): OkcErrorCode;
}

/** Cihazin basari kodu */
export const GMP3_OK = '0000';

/**
 * Varsayilan kodlayici: UTF-8 JSON.
 *
 * Gelistirme ve sahte cihaz sunucusu icin kullanilir; JSON kabul eden
 * cihazlarda dogrudan da calisir.
 */
export class JsonGmp3Codec implements Gmp3Codec {
  readonly name = 'json';

  encode(command: Gmp3Command): Buffer {
    return Buffer.from(JSON.stringify(command), 'utf8');
  }

  decode(payload: Buffer): Gmp3Response {
    const text = payload.toString('utf8');
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      throw new OkcError(OkcErrorCode.PROTOCOL_ERROR, 'Cihaz cevabi cozulemedi', { cause: error });
    }
    if (typeof parsed !== 'object' || parsed === null || !('status' in parsed)) {
      throw new OkcError(OkcErrorCode.PROTOCOL_ERROR, 'Cihaz cevabinda durum kodu yok');
    }
    return parsed as Gmp3Response;
  }

  toErrorCode(status: string): OkcErrorCode {
    // Kodlar uretici dokumanindan doldurulur; bilinmeyen kod UNKNOWN olur.
    switch (status) {
      case '1001':
        return OkcErrorCode.DEVICE_BUSY;
      case '1002':
        return OkcErrorCode.PAPER_OUT;
      case '1003':
        return OkcErrorCode.FISCAL_DAY_CLOSED;
      case '2001':
        return OkcErrorCode.PAYMENT_DECLINED;
      case '2002':
        return OkcErrorCode.CANCELLED_BY_USER;
      case '3001':
        return OkcErrorCode.INVALID_REQUEST;
      default:
        return OkcErrorCode.UNKNOWN;
    }
  }
}
