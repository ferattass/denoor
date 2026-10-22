import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';

/**
 * PIN ve cihaz anahtari saklama.
 *
 * PIN kisa oldugu icin (4-6 hane) duz ozet yetmez: scrypt ile yavaslatilir ve
 * her kullaniciya ayri tuz verilir. Karsilastirma sabit surede yapilir ki
 * cevap suresinden PIN tahmin edilemesin.
 */
const KEY_LENGTH = 64;
const SCRYPT_COST = 16_384;

export function hashPin(pin: string): { hash: string; salt: string } {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(pin, salt, KEY_LENGTH, { N: SCRYPT_COST }).toString('hex');
  return { hash, salt };
}

export function verifyPin(pin: string, hash: string, salt: string): boolean {
  const expected = Buffer.from(hash, 'hex');
  const actual = scryptSync(pin, salt, KEY_LENGTH, { N: SCRYPT_COST });
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}

/**
 * Platform ekibinin parolasi — kasa PIN'i ile ayni scrypt hattini kullanir.
 * Ayri isim veriyoruz cunku kural farkli: parola uzun, PIN kisadir.
 */
export const hashPassword = hashPin;
export const verifyPassword = verifyPin;

/** Cihaza verilen kalici anahtar */
export function generateDeviceToken(): string {
  return randomBytes(32).toString('base64url');
}

/** Cihaz anahtari veritabaninda duz degil, ozeti ile tutulur */
export function hashDeviceToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** Cihaz eslestirme kodu — personelin ekrana yazacagi kisa kod */
export function generatePairingCode(): string {
  // Karistirilabilecek karakterler (0/O, 1/I) bilerek disarida birakildi
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = randomBytes(8);
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('');
}

/**
 * Geri acilmasi GEREKEN sirlar (Pavo cihaz anahtari gibi).
 *
 * Ozet yetmez: anahtari Pavo'ya geri gondermemiz lazim. AES-256-GCM ile
 * sifrelenir; GCM etiketi sayesinde veritabaninda oynanmis bir deger
 * sessizce yanlis acilmaz, hata verir. Bicim: "v1:<iv>.<etiket>.<sifreli>"
 * (base64url). Surum oneki, ileride anahtar degisirse eskiyi ayirt etmek icin.
 */
function secretKey(passphrase: string): Buffer {
  return createHash('sha256').update(passphrase).digest();
}

export function encryptSecret(plain: string, passphrase: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', secretKey(passphrase), iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${[iv, tag, encrypted].map((part) => part.toString('base64url')).join('.')}`;
}

export function decryptSecret(sealed: string, passphrase: string): string {
  const [version, body] = sealed.split(':', 2);
  const parts = body?.split('.') ?? [];
  if (version !== 'v1' || parts.length !== 3) throw new Error('Sifreli deger taninmadi');
  const [iv, tag, encrypted] = parts.map((part) => Buffer.from(part, 'base64url')) as [Buffer, Buffer, Buffer];
  const decipher = createDecipheriv('aes-256-gcm', secretKey(passphrase), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
}
