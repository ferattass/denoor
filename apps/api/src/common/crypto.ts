import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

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
