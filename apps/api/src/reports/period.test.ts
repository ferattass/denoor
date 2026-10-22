import { describe, expect, it } from 'vitest';
import { isPeriodKey, resolvePeriod } from './period';

/** 12 Agustos 2026, Carsamba, 14:30 */
const CARSAMBA = new Date(2026, 7, 12, 14, 30);

describe('donem araliklari', () => {
  it('gun: bugunun basindan yarina', () => {
    const r = resolvePeriod('gun', CARSAMBA);
    expect(r.from).toEqual(new Date(2026, 7, 12));
    expect(r.to).toEqual(new Date(2026, 7, 13));
  });

  it('hafta: pazartesiden pazartesiye', () => {
    const r = resolvePeriod('hafta', CARSAMBA);
    expect(r.from).toEqual(new Date(2026, 7, 10)); // pazartesi
    expect(r.to).toEqual(new Date(2026, 7, 17));
  });

  it('pazar gunu, o haftanin pazartesisine baglanir', () => {
    // Pazar'i "gelecek hafta" saymak, pazar cirosunu haftadan dusururdu.
    const pazar = new Date(2026, 7, 16, 23, 0);
    const r = resolvePeriod('hafta', pazar);
    expect(r.from).toEqual(new Date(2026, 7, 10));
    expect(r.to).toEqual(new Date(2026, 7, 17));
  });

  it('ay: ayin biri ile sonraki ayin biri', () => {
    const r = resolvePeriod('ay', CARSAMBA);
    expect(r.from).toEqual(new Date(2026, 7, 1));
    expect(r.to).toEqual(new Date(2026, 8, 1));
  });

  it('aralik ayinda yil dogru devreder', () => {
    const r = resolvePeriod('ay', new Date(2026, 11, 20));
    expect(r.from).toEqual(new Date(2026, 11, 1));
    expect(r.to).toEqual(new Date(2027, 0, 1));
  });

  it('yil: 1 Ocak ile sonraki 1 Ocak', () => {
    const r = resolvePeriod('yil', CARSAMBA);
    expect(r.from).toEqual(new Date(2026, 0, 1));
    expect(r.to).toEqual(new Date(2027, 0, 1));
  });

  it('aralik yarim aciktir — gunun son saniyesi disarida kalmaz', () => {
    const r = resolvePeriod('gun', CARSAMBA);
    const sonSaniye = new Date(2026, 7, 12, 23, 59, 59, 999);
    expect(sonSaniye >= r.from && sonSaniye < r.to).toBe(true);
  });

  it('gecerli donem anahtarlarini tanir', () => {
    expect(isPeriodKey('ay')).toBe(true);
    expect(isPeriodKey('month')).toBe(false);
    expect(isPeriodKey(undefined)).toBe(false);
  });
});
