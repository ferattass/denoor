import { OkcError, OkcErrorCode } from '../errors';
import type { Gmp3Codec, Gmp3Command, Gmp3Response } from './gmp3-codec';

/**
 * Propay P1000 ECR haberlesme iskeleti.
 * 
 * Gercek entegrasyon yapilacaginda cihazla TCP/IP uzerinden XML veya ozel 
 * byte array formatinda konusulacaktir. Su an iskelet olarak hazirlanmistir.
 */
export class PropayCodec implements Gmp3Codec {
  readonly name = 'propay';

  encode(command: Gmp3Command): Buffer {
    // TODO: Propay protokolune gore encode edilecek (XML veya TLV olabilir)
    // Su an icin cihaz bekletme komutu
    return Buffer.from(JSON.stringify(command), 'utf8');
  }

  decode(payload: Buffer): Gmp3Response {
    // TODO: Propay yanit formatini decode et.
    const text = payload.toString('utf8');
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      throw new OkcError(OkcErrorCode.PROTOCOL_ERROR, 'Propay cevabi cozulemedi', { cause: error });
    }
    
    // Basari durumu varsayilan '0000' olarak kullaniliyor.
    return {
      status: (parsed as any)?.status || '0000',
      message: (parsed as any)?.message,
      data: (parsed as any)?.data
    };
  }

  toErrorCode(status: string): OkcErrorCode {
    switch (status) {
      // TODO: Propay dokumanindaki kodlara gore eslestirilecek.
      case '1001': return OkcErrorCode.DEVICE_BUSY;
      case '1002': return OkcErrorCode.PAPER_OUT;
      case '1003': return OkcErrorCode.FISCAL_DAY_CLOSED;
      default: return OkcErrorCode.UNKNOWN;
    }
  }
}
