import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { open, stat } from 'node:fs/promises';
import { once } from 'node:events';
import type { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

/**
 * Yedek dosyasi sifreleme.
 *
 * Yedek, isletmenin butun ciro ve musteri verisidir; buluta veya bir USB
 * bellege cikacaksa duz durmamali. Dosya sunucudan cikmadan once AES-256-GCM
 * ile sifrelenir: GCM ayni zamanda butunluk de dogrular, yani tek bit bozulmus
 * bir yedek geri yuklenirken sessizce yarim veri yazmaz, hata verir.
 *
 * Dosya duzeni:
 *   [ "DNBK1\n" (6) ][ tuz (16) ][ IV (12) ][ sifreli veri ... ][ etiket (16) ]
 *
 * Anahtar, parolodan scrypt ile uretilir. PAROLA KAYBOLURSA YEDEK ACILAMAZ.
 */
export const MAGIC = Buffer.from('DNBK1\n');
const SALT_LENGTH = 16;
const IV_LENGTH = 12;
const TAG_LENGTH = 16;
const KEY_LENGTH = 32;
const SCRYPT_COST = 16_384;
export const HEADER_LENGTH = MAGIC.length + SALT_LENGTH + IV_LENGTH;

function deriveKey(passphrase: string, salt: Buffer): Buffer {
  return scryptSync(passphrase, salt, KEY_LENGTH, { N: SCRYPT_COST });
}

/** Akisi (ornegin pg_dump ciktisini) dogrudan sifreleyerek diske yazar */
export async function encryptStream(
  source: Readable,
  targetPath: string,
  passphrase: string,
): Promise<void> {
  const salt = randomBytes(SALT_LENGTH);
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv('aes-256-gcm', deriveKey(passphrase, salt), iv);

  const target = createWriteStream(targetPath);
  target.write(Buffer.concat([MAGIC, salt, iv]));

  // Dosya kapanmadan once dogrulama etiketi eklenecegi icin `end: false`.
  await pipeline(source, cipher, target, { end: false });
  target.end(cipher.getAuthTag());
  await once(target, 'finish');
}

export async function encryptFile(
  sourcePath: string,
  targetPath: string,
  passphrase: string,
): Promise<void> {
  await encryptStream(createReadStream(sourcePath), targetPath, passphrase);
}

/**
 * Sifreli yedegi geri acar. Parola yanlissa ya da dosya bozulmussa
 * `Unsupported state or unable to authenticate data` hatasi verir.
 */
export async function decryptFile(
  sourcePath: string,
  targetPath: string,
  passphrase: string,
): Promise<void> {
  const { size } = await stat(sourcePath);
  if (size < HEADER_LENGTH + TAG_LENGTH) {
    throw new Error('Yedek dosyasi eksik veya bozuk');
  }

  const handle = await open(sourcePath, 'r');
  let salt: Buffer;
  let iv: Buffer;
  let tag: Buffer;
  try {
    const header = Buffer.alloc(HEADER_LENGTH);
    await handle.read(header, 0, HEADER_LENGTH, 0);
    if (!header.subarray(0, MAGIC.length).equals(MAGIC)) {
      throw new Error('Bu dosya bir DENOOR yedegi degil');
    }
    salt = header.subarray(MAGIC.length, MAGIC.length + SALT_LENGTH);
    iv = header.subarray(MAGIC.length + SALT_LENGTH);

    tag = Buffer.alloc(TAG_LENGTH);
    await handle.read(tag, 0, TAG_LENGTH, size - TAG_LENGTH);
  } finally {
    await handle.close();
  }

  const decipher = createDecipheriv('aes-256-gcm', deriveKey(passphrase, salt), iv);
  decipher.setAuthTag(tag);

  await pipeline(
    createReadStream(sourcePath, { start: HEADER_LENGTH, end: size - TAG_LENGTH - 1 }),
    decipher,
    createWriteStream(targetPath),
  );
}
