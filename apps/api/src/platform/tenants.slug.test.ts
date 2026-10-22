import { describe, expect, it } from 'vitest';
import { slugify } from './tenants.service';

describe('isletme kisa adi', () => {
  it('turkce harfleri karsiligina cevirir, silmez', () => {
    expect(slugify('Kahve Durağı Antep')).toBe('kahve-duragi-antep');
    expect(slugify('Şişli Güneş Cafe')).toBe('sisli-gunes-cafe');
    expect(slugify('ÇINAR Öğretmenler')).toBe('cinar-ogretmenler');
    expect(slugify('İzmir Işıl')).toBe('izmir-isil');
  });

  it('bosluk ve noktalamayi tireye cevirir', () => {
    expect(slugify("Ali'nin Yeri  (Merkez)")).toBe('ali-nin-yeri-merkez');
  });

  it('bastaki ve sondaki tireleri atar', () => {
    expect(slugify('  --Kafe--  ')).toBe('kafe');
  });

  it('40 karakteri asmaz', () => {
    expect(slugify('a'.repeat(60)).length).toBe(40);
  });
});
