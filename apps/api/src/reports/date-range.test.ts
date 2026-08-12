import { describe, expect, it } from 'vitest';
import { resolveRange } from './date-range';

const now = new Date(2026, 7, 11, 14, 30, 0);

describe('rapor tarih araligi', () => {
  it('tarih verilmezse son 30 gunu alir', () => {
    const range = resolveRange(undefined, undefined, now);
    expect(range.to).toEqual(now);
    expect(Math.round((range.to.getTime() - range.from.getTime()) / 86_400_000)).toBe(30);
  });

  it('bitis gunun tamamini kapsar', () => {
    // 11 Agustos raporu, 11 Agustos aksami kesilen fisleri de gostermeli.
    const range = resolveRange('2026-08-01', '2026-08-11', now);
    expect(range.from.getHours()).toBe(0);
    expect(range.to.getHours()).toBe(23);
    expect(range.to.getMinutes()).toBe(59);
    expect(range.from.getDate()).toBe(1);
    expect(range.to.getDate()).toBe(11);
  });

  it('saat verilirse oldugu gibi kullanir', () => {
    const range = resolveRange('2026-08-11T08:00:00', '2026-08-11T12:00:00', now);
    expect(range.from.getHours()).toBe(8);
    expect(range.to.getHours()).toBe(12);
  });

  it('ters verilen araligi duzeltir', () => {
    const range = resolveRange('2026-08-11', '2026-08-01', now);
    expect(range.from.getDate()).toBe(1);
    expect(range.to.getDate()).toBe(11);
  });

  it('anlamsiz tarihi reddeder', () => {
    expect(() => resolveRange('dun', 'bugun', now)).toThrow(/Tarih/);
  });
});
