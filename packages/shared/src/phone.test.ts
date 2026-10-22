import { describe, expect, it } from 'vitest';
import { formatTelefon, normalizeTelefon, telefonAramasi } from './phone';

/**
 * Numara musterinin kimligi oldugu icin buradaki her kural bir musteri
 * kaydinin ikiye bolunmesini engelliyor.
 */
describe('normalizeTelefon', () => {
  it('ayni numaranin butun yazilislarini tek bicime indirir', () => {
    const beklenen = '5551234567';
    for (const yazilis of [
      '0555 123 45 67',
      '+90 555 123 45 67',
      '0090 (555) 123-4567',
      '905551234567',
      '5551234567',
    ]) {
      expect(normalizeTelefon(yazilis)).toBe(beklenen);
    }
  });

  it('bos ve rakamsiz degerlerde null doner', () => {
    expect(normalizeTelefon(null)).toBeNull();
    expect(normalizeTelefon('')).toBeNull();
    expect(normalizeTelefon('yok')).toBeNull();
  });

  it('sabit hat numarasini da 10 haneye indirir', () => {
    expect(normalizeTelefon('0342 215 10 10')).toBe('3422151010');
  });
});

describe('formatTelefon', () => {
  it('ekranda okunabilir bicim uretir', () => {
    expect(formatTelefon('5551234567')).toBe('0555 123 45 67');
  });

  it('10 hane olmayan numarayi oldugu gibi birakir', () => {
    expect(formatTelefon('444 1 555')).toBe('4441555');
  });
});

describe('telefonAramasi', () => {
  it('rakamla yapilan aramayi numaraya cevirir', () => {
    expect(telefonAramasi('0555 123')).toBe('555123');
    expect(telefonAramasi('+90 555 12')).toBe('55512');
  });

  it('isim aramasini numara sanmaz', () => {
    expect(telefonAramasi('Ahmet')).toBeNull();
    expect(telefonAramasi('Ali 2')).toBeNull();
  });
});
