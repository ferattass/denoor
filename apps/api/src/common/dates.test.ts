import { describe, expect, it } from 'vitest';
import { addDays, dayKey, sameRegisterDay, startOfDay } from './dates';

describe('gun sinirlari', () => {
  it('kasa gunu sabah 05:00te doner', () => {
    const sabah = new Date(2026, 8, 15, 9, 0);
    expect(sameRegisterDay(sabah, new Date(2026, 8, 15, 23, 59))).toBe(true);
    // Gece yarisini gecen kafe dunku kasayla devam eder
    expect(sameRegisterDay(sabah, new Date(2026, 8, 16, 1, 30))).toBe(true);
    // Ertesi sabah dunku kasa gecersiz
    expect(sameRegisterDay(sabah, new Date(2026, 8, 16, 8, 0))).toBe(false);
  });

  it('gunun basini isletme saatine gore verir', () => {
    const ogle = new Date(2026, 7, 21, 14, 35, 12);
    const bas = startOfDay(ogle);
    expect(bas.getFullYear()).toBe(2026);
    expect(bas.getMonth()).toBe(7);
    expect(bas.getDate()).toBe(21);
    expect(bas.getHours()).toBe(0);
    expect(bas.getMinutes()).toBe(0);
  });

  it('gun ekler ve ay sinirini gecer', () => {
    expect(addDays(new Date(2026, 7, 31), 1).getMonth()).toBe(8);
    expect(addDays(new Date(2026, 0, 1), -1).getFullYear()).toBe(2025);
  });

  /**
   * Asil tuzak: Turkiye'de 21 Agustos 00:00, UTC'de 20 Agustos 21:00'dir.
   * Yerel gun basi dogrudan @db.Date alanina yazilirsa gun BIR GERI kayar ve
   * gece uretilen ozet yanlis gune yazilir.
   */
  it('gun etiketi UTC gun basina sabitlenir — tarih kaymaz', () => {
    const yerelGunBasi = startOfDay(new Date(2026, 7, 21, 23, 59));
    const etiket = dayKey(yerelGunBasi);

    expect(etiket.toISOString()).toBe('2026-08-21T00:00:00.000Z');
    expect(etiket.toISOString().slice(0, 10)).toBe('2026-08-21');
  });

  it('gunun hangi saatinden uretilirse uretilsin ayni etiketi verir', () => {
    const gunBasi = dayKey(new Date(2026, 7, 21, 0, 0));
    const ogle = dayKey(new Date(2026, 7, 21, 12, 0));
    const geceYarisinaBes = dayKey(new Date(2026, 7, 21, 23, 55));

    expect(ogle.getTime()).toBe(gunBasi.getTime());
    expect(geceYarisinaBes.getTime()).toBe(gunBasi.getTime());
  });

  it('yil basi ve yil sonu da kaymaz', () => {
    expect(dayKey(new Date(2026, 0, 1)).toISOString().slice(0, 10)).toBe('2026-01-01');
    expect(dayKey(new Date(2025, 11, 31)).toISOString().slice(0, 10)).toBe('2025-12-31');
  });
});
