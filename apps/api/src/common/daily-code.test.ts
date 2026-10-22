import { describe, expect, it, vi } from 'vitest';
import { dayStamp, formatDailyCode, nextDailyCode } from './daily-code';

describe('gunluk belge numarasi', () => {
  it('gun damgasi iki haneli yil-ay-gun', () => {
    expect(dayStamp(new Date(2026, 7, 10))).toBe('260810');
    expect(dayStamp(new Date(2026, 0, 1))).toBe('260101');
  });

  it('sira numarasi uc haneye tamamlanir', () => {
    expect(formatDailyCode('AD', new Date(2026, 7, 10), 1)).toBe('AD-260810-001');
    expect(formatDailyCode('SA', new Date(2026, 7, 10), 42)).toBe('SA-260810-042');
  });

  it('999 asildiginda numara kirpilmaz', () => {
    expect(formatDailyCode('AD', new Date(2026, 7, 10), 1000)).toBe('AD-260810-1000');
  });

  it('sayac o gunun basindan itibaren sorgulanir', async () => {
    const countSince = vi.fn().mockResolvedValue(2);
    const now = new Date(2026, 7, 10, 23, 59, 30);

    const code = await nextDailyCode('AD', countSince, now);

    expect(code).toBe('AD-260810-003');
    expect(countSince).toHaveBeenCalledWith(new Date(2026, 7, 10, 0, 0, 0, 0));
  });

  it('gece yarisi gecilince numara 001e doner', async () => {
    const code = await nextDailyCode('SA', async () => 0, new Date(2026, 7, 11, 0, 0, 5));
    expect(code).toBe('SA-260811-001');
  });
});
