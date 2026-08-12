import { randomBytes } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MAGIC, decryptFile, encryptFile, encryptStream } from './backup.crypto';

/**
 * Yedek sifrelemesi.
 *
 * Buradaki asil soru "sifreleniyor mu" degil, **geri acilabiliyor mu**:
 * acilamayan yedek, yedek degildir.
 */
let dir: string;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'denoor-backup-'));
});

afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('yedek sifreleme', () => {
  it('sifreleyip geri acinca ayni veri cikar', async () => {
    const source = join(dir, 'kaynak.dump');
    const sealed = join(dir, 'kaynak.dump.enc');
    const restored = join(dir, 'geri.dump');
    const data = randomBytes(256 * 1024);
    await writeFile(source, data);

    await encryptFile(source, sealed, 'cok-gizli-parola');
    await decryptFile(sealed, restored, 'cok-gizli-parola');

    expect(await readFile(restored)).toEqual(data);
  });

  it('sifreli dosyada duz veri gorunmez', async () => {
    const sealed = join(dir, 'akis.enc');
    await encryptStream(Readable.from([Buffer.from('MUSTERI ADI SOYADI 5551112233')]), sealed, 'parola-1234');

    const raw = await readFile(sealed);
    expect(raw.subarray(0, MAGIC.length)).toEqual(MAGIC);
    expect(raw.toString('latin1')).not.toContain('MUSTERI');
  });

  it('yanlis parolayla acilmaz', async () => {
    const sealed = join(dir, 'yanlis.enc');
    await encryptStream(Readable.from([randomBytes(1024)]), sealed, 'dogru-parola');

    await expect(decryptFile(sealed, join(dir, 'olmaz.dump'), 'yanlis-parola')).rejects.toThrow();
  });

  it('bozulmus yedek sessizce yarim yazilmaz', async () => {
    const sealed = join(dir, 'bozuk.enc');
    await encryptStream(Readable.from([randomBytes(4096)]), sealed, 'parola-1234');

    // Tek bayti degistirmek bile GCM etiketini gecersiz kilar.
    const raw = await readFile(sealed);
    raw[raw.length - 40] ^= 0xff;
    await writeFile(sealed, raw);

    await expect(decryptFile(sealed, join(dir, 'olmaz2.dump'), 'parola-1234')).rejects.toThrow();
  });

  it('baska bir dosyayi yedek sanmaz', async () => {
    const notBackup = join(dir, 'rastgele.bin');
    await writeFile(notBackup, randomBytes(1024));

    await expect(decryptFile(notBackup, join(dir, 'olmaz3.dump'), 'parola-1234')).rejects.toThrow(
      /DENOOR yedegi degil/,
    );
  });

  it('cok kucuk dosyayi eksik sayar', async () => {
    const tiny = join(dir, 'kucuk.enc');
    await writeFile(tiny, Buffer.alloc(8));

    await expect(decryptFile(tiny, join(dir, 'olmaz4.dump'), 'parola-1234')).rejects.toThrow(/eksik|bozuk/);
  });
});
