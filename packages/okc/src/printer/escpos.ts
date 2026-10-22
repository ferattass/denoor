import { PrinterError, PrinterErrorCode, type PrinterBlock, type PrinterJob } from './types';

/**
 * ESC/POS kodlayici.
 *
 * Termal yazicilarin ortak dili. Bicimlendirme (kalin, ortala, iki kat)
 * metnin icine gomulu kontrol baytlariyla anlatilir.
 *
 * Burasi SAF bir donusturucudur: girdi bir `PrinterJob`, cikti baytlardir.
 * Ag, seri port, hata yonetimi yok — bu yuzden cihaz olmadan test edilebilir.
 */

const ESC = 0x1b;
const GS = 0x1d;
const LF = 0x0a;

/** Turkce karakterler icin PC857 (Latin-5) kod sayfasi */
export const CODEPAGE_PC857 = 13;

/**
 * Turkce harflerin PC857 karsiliklari.
 *
 * Yazicilar varsayilan olarak Turkce bilmez; kod sayfasi secilmeden Turkce
 * harf gonderilirse fiste anlamsiz isaret cikar. Tabloda olmayan her harf
 * ASCII karsiligina indirgenir (asagidaki FALLBACK) — musteri "SUTLAC"
 * okur, bozuk kare gormez.
 */
const PC857: Record<string, number> = {
  ç: 0x87,
  Ç: 0x80,
  ğ: 0xa7,
  Ğ: 0xa6,
  ı: 0x8d,
  İ: 0x98,
  ö: 0x94,
  Ö: 0x99,
  ş: 0x9f,
  Ş: 0x9e,
  ü: 0x81,
  Ü: 0x9a,
};

/** Kod sayfasi da tutmazsa: harfi ASCII'ye indir */
const FALLBACK: Record<string, string> = {
  ç: 'c',
  Ç: 'C',
  ğ: 'g',
  Ğ: 'G',
  ı: 'i',
  İ: 'I',
  ö: 'o',
  Ö: 'O',
  ş: 's',
  Ş: 'S',
  ü: 'u',
  Ü: 'U',
};

export interface EscPosOptions {
  /** Kagit genisligi karakter olarak: 58 mm ~ 32, 80 mm ~ 48 */
  columns?: number;
  /** Kod sayfasi destegi olmayan basit yazicilarda kapatilir */
  useCodepage?: boolean;
  /** Kesme komutu desteklenmiyorsa kapatilir */
  supportsCut?: boolean;
}

const DEFAULTS: Required<EscPosOptions> = {
  columns: 42,
  useCodepage: true,
  supportsCut: true,
};

/** Tek satir metni yaziciya gidecek baytlara cevirir */
export function encodeText(text: string, useCodepage: boolean): Buffer {
  const bytes: number[] = [];
  for (const char of text) {
    const mapped = useCodepage ? PC857[char] : undefined;
    if (mapped !== undefined) {
      bytes.push(mapped);
      continue;
    }
    const plain = FALLBACK[char] ?? char;
    for (let index = 0; index < plain.length; index += 1) {
      const code = plain.charCodeAt(index);
      // Tablo disinda kalan her sey (emoji, Cince ...) soru isaretine dusurulur
      bytes.push(code < 0x80 ? code : 0x3f);
    }
  }
  return Buffer.from(bytes);
}

/** "Filtre Kahve ......... 170,00" — iki sutunu kagit genisligine yayar */
export function layoutColumns(left: string, right: string, columns: number): string {
  const gap = columns - left.length - right.length;
  if (gap >= 1) return `${left}${' '.repeat(gap)}${right}`;

  // Sigmiyorsa soldaki ad kirpilir; tutar ASLA kirpilmaz.
  const room = Math.max(0, columns - right.length - 1);
  return `${left.slice(0, room)} ${right}`.slice(0, columns);
}

function align(value: 'left' | 'center' | 'right' | undefined): Buffer {
  const code = value === 'center' ? 1 : value === 'right' ? 2 : 0;
  return Buffer.from([ESC, 0x61, code]);
}

function bold(on: boolean): Buffer {
  return Buffer.from([ESC, 0x45, on ? 1 : 0]);
}

function size(width: 1 | 2, height: 1 | 2): Buffer {
  // GS ! n : ust 4 bit genislik, alt 4 bit yukseklik
  const n = ((width - 1) << 4) | (height - 1);
  return Buffer.from([GS, 0x21, n]);
}

/** QR kod: GS ( k komut ailesi, model 2 */
function qr(value: string, moduleSize: number, useCodepage: boolean): Buffer {
  const data = encodeText(value, useCodepage);
  const length = data.length + 3;
  return Buffer.concat([
    // model 2
    Buffer.from([GS, 0x28, 0x6b, 0x04, 0x00, 0x31, 0x41, 0x32, 0x00]),
    // modul boyutu
    Buffer.from([GS, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x43, Math.min(16, Math.max(1, moduleSize))]),
    // hata duzeltme seviyesi M
    Buffer.from([GS, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x45, 0x31]),
    // veriyi tampona yaz
    Buffer.from([GS, 0x28, 0x6b, length & 0xff, (length >> 8) & 0xff, 0x31, 0x50, 0x30]),
    data,
    // tamponu bas
    Buffer.from([GS, 0x28, 0x6b, 0x03, 0x00, 0x31, 0x51, 0x30]),
  ]);
}

function encodeBlock(block: PrinterBlock, options: Required<EscPosOptions>): Buffer {
  switch (block.type) {
    case 'text': {
      const parts = [align(block.align)];
      if (block.bold) parts.push(bold(true));
      if (block.width === 2 || block.height === 2) {
        parts.push(size(block.width ?? 1, block.height ?? 1));
      }
      // Cok satirli metin de tek blok olarak gonderilebilsin
      for (const line of block.text.split('\n')) {
        parts.push(encodeText(line, options.useCodepage), Buffer.from([LF]));
      }
      if (block.width === 2 || block.height === 2) parts.push(size(1, 1));
      if (block.bold) parts.push(bold(false));
      return Buffer.concat(parts);
    }
    case 'columns': {
      const line = layoutColumns(block.left, block.right, options.columns);
      const parts = [align('left')];
      if (block.bold) parts.push(bold(true));
      parts.push(encodeText(line, options.useCodepage), Buffer.from([LF]));
      if (block.bold) parts.push(bold(false));
      return Buffer.concat(parts);
    }
    case 'line': {
      const char = (block.char ?? '-').slice(0, 1) || '-';
      return Buffer.concat([
        align('left'),
        encodeText(char.repeat(options.columns), options.useCodepage),
        Buffer.from([LF]),
      ]);
    }
    case 'feed':
      return Buffer.from(new Array(Math.min(16, Math.max(0, block.lines))).fill(LF));
    case 'qr':
      return Buffer.concat([align('center'), qr(block.value, block.size ?? 6, options.useCodepage)]);
    default: {
      const exhaustive: never = block;
      throw new PrinterError(
        PrinterErrorCode.INVALID_JOB,
        `Bilinmeyen cikti blogu: ${JSON.stringify(exhaustive)}`,
      );
    }
  }
}

/** Para cekmecesi darbesi — cekmece genelde yaziciya baglidir */
export function drawerPulse(): Buffer {
  return Buffer.from([ESC, 0x70, 0x00, 0x19, 0xfa]);
}

export function encodeJob(job: PrinterJob, options: EscPosOptions = {}): Buffer {
  const settings = { ...DEFAULTS, ...options };
  if (job.blocks.length === 0) {
    throw new PrinterError(PrinterErrorCode.INVALID_JOB, 'Bos cikti gonderildi');
  }

  const parts: Buffer[] = [
    // ESC @ : yaziciyi bilinen bir duruma getir. Onceki isten kalan "kalin"
    // ayari bu fise sizmasin.
    Buffer.from([ESC, 0x40]),
  ];
  if (settings.useCodepage) {
    parts.push(Buffer.from([ESC, 0x74, CODEPAGE_PC857]));
  }

  const copies = Math.min(5, Math.max(1, job.copies ?? 1));
  for (let copy = 0; copy < copies; copy += 1) {
    for (const block of job.blocks) parts.push(encodeBlock(block, settings));
    // Kesiciye kadar kagidi ilerlet; aksi halde son satirlar kesicinin altinda kalir
    parts.push(Buffer.from([LF, LF, LF]));
    if (job.cut !== false && settings.supportsCut) {
      // GS V 66 0 : besle ve kismi kes
      parts.push(Buffer.from([GS, 0x56, 0x42, 0x00]));
    }
  }

  if (job.openDrawer) parts.push(drawerPulse());
  return Buffer.concat(parts);
}
