import { describe, expect, it } from 'vitest';
import { generateDeviceToken, generatePairingCode, hashDeviceToken, hashPin, verifyPin } from './crypto';

describe('PIN saklama', () => {
  it('dogru PIN kabul edilir, yanlisi reddedilir', () => {
    const { hash, salt } = hashPin('1111');
    expect(verifyPin('1111', hash, salt)).toBe(true);
    expect(verifyPin('1112', hash, salt)).toBe(false);
  });

  it('ayni PIN farkli kullanicilarda farkli ozet uretir', () => {
    // Tuz olmasaydi iki kisinin ayni PIN'i veritabaninda ayni gorunurdu.
    const first = hashPin('2222');
    const second = hashPin('2222');
    expect(first.hash).not.toBe(second.hash);
    expect(first.salt).not.toBe(second.salt);
  });

  it('PIN duz metin olarak saklanmaz', () => {
    const { hash } = hashPin('3333');
    expect(hash).not.toContain('3333');
    expect(hash).toMatch(/^[0-9a-f]{128}$/);
  });
});

describe('cihaz anahtari', () => {
  it('her cihaza benzersiz anahtar verir', () => {
    const tokens = new Set(Array.from({ length: 50 }, () => generateDeviceToken()));
    expect(tokens.size).toBe(50);
  });

  it('ozet ayni anahtar icin sabittir', () => {
    const token = generateDeviceToken();
    expect(hashDeviceToken(token)).toBe(hashDeviceToken(token));
    expect(hashDeviceToken(token)).not.toBe(token);
  });
});

describe('eslestirme kodu', () => {
  it('karistirilabilecek karakter icermez', () => {
    for (let i = 0; i < 200; i += 1) {
      // 0/O ve 1/I personel yanlis okumasin diye alfabede yok.
      expect(generatePairingCode()).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/);
    }
  });
});
