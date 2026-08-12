import { OkcError, OkcErrorCode } from '../errors';

/**
 * Cerceveleme (framing).
 *
 * Seri port ve TCP akis tabanlidir: gonderilen mesaj parca parca gelebilir ya
 * da iki mesaj tek pakette birlesebilir. Nerede bittigini bilmek icin her mesaj
 * bir cerceveye sarilir:
 *
 *   STX | UZUNLUK(2, big-endian) | GOVDE | ETX | LRC
 *
 * LRC, UZUNLUK'tan ETX'e kadar olan baytlarin XOR'udur; hatli kabloda bozulan
 * paketi sessizce kabul etmemek icin vardir.
 *
 * NOT: Cerceve duzeni uretici dokumanina gore degisebilir. Cihaz secildiginde
 * degistirilecek TEK yer burasidir; ustundeki protokol ve surucu aynen kalir.
 */
export const STX = 0x02;
export const ETX = 0x03;
export const ACK = 0x06;
export const NAK = 0x15;

/** Cerceve basligi + kuyrugu icin sabit bayt sayisi */
const OVERHEAD = 1 /* STX */ + 2 /* LEN */ + 1 /* ETX */ + 1 /* LRC */;

export const MAX_FRAME_BODY = 0xffff;

export function lrc(bytes: Buffer): number {
  let value = 0;
  for (const byte of bytes) value ^= byte;
  return value & 0xff;
}

export function encodeFrame(body: Buffer): Buffer {
  if (body.length > MAX_FRAME_BODY) {
    throw new OkcError(OkcErrorCode.INVALID_REQUEST, `Cerceve govdesi cok buyuk: ${body.length} bayt`);
  }
  const frame = Buffer.allocUnsafe(body.length + OVERHEAD);
  frame[0] = STX;
  frame.writeUInt16BE(body.length, 1);
  body.copy(frame, 3);
  frame[3 + body.length] = ETX;
  // LRC: uzunluk alanindan ETX'e kadar
  frame[4 + body.length] = lrc(frame.subarray(1, 4 + body.length));
  return frame;
}

export interface DecodedFrame {
  body: Buffer;
  /** Cerceveyle birlikte tuketilen toplam bayt sayisi */
  consumed: number;
}

/**
 * Tampondaki ilk tam cerceveyi cozer.
 * Cerceve henuz tamamlanmadiysa null doner (daha fazla bayt beklenir).
 */
export function decodeFrame(buffer: Buffer): DecodedFrame | null {
  const start = buffer.indexOf(STX);
  if (start < 0) return null;

  if (buffer.length < start + 3) return null;
  const length = buffer.readUInt16BE(start + 1);
  const total = length + OVERHEAD;
  if (buffer.length < start + total) return null;

  const etxIndex = start + 3 + length;
  if (buffer[etxIndex] !== ETX) {
    throw new OkcError(OkcErrorCode.PROTOCOL_ERROR, 'Cerceve sonu (ETX) beklenen yerde degil');
  }

  const expected = lrc(buffer.subarray(start + 1, etxIndex + 1));
  const actual = buffer[etxIndex + 1];
  if (expected !== actual) {
    throw new OkcError(
      OkcErrorCode.PROTOCOL_ERROR,
      `LRC uyusmadi (beklenen ${expected}, gelen ${actual})`,
    );
  }

  return {
    body: buffer.subarray(start + 3, etxIndex),
    consumed: start + total,
  };
}

/**
 * Akistan gelen baytlari biriktirip tamamlanan cerceveleri veren yardimci.
 * TCP ve seri tasima ikisi de bunu kullanir.
 */
export class FrameDecoder {
  // Not: @types/node 22 ile Buffer generic oldu; TCP'den gelen parca ile
  // Buffer.alloc ciktisinin tipi ayrisiyor. Ortak ust tip acikca yazilir.
  private buffer: Buffer<ArrayBufferLike> = Buffer.alloc(0);

  push(chunk: Buffer<ArrayBufferLike>): Buffer[] {
    this.buffer = this.buffer.length === 0 ? chunk : Buffer.concat([this.buffer, chunk]);
    const frames: Buffer[] = [];

    for (;;) {
      let decoded: DecodedFrame | null;
      try {
        decoded = decodeFrame(this.buffer);
      } catch (error) {
        // Bozuk cerceve: tamponu temizle ki hata sonsuza kadar tekrarlanmasin.
        this.buffer = Buffer.alloc(0);
        throw error;
      }
      if (!decoded) break;
      frames.push(Buffer.from(decoded.body));
      this.buffer = this.buffer.subarray(decoded.consumed);
    }
    return frames;
  }

  reset(): void {
    this.buffer = Buffer.alloc(0);
  }

  get pending(): number {
    return this.buffer.length;
  }
}
