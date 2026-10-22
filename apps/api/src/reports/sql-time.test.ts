import { describe, expect, it } from 'vitest';
import { utcSinir } from './sql-time';

describe('ham SQL tarih siniri', () => {
  it('yerel gun basini UTC ani olarak verir', () => {
    // 3 Eylul 00:00 (+03) -> 2 Eylul 21:00 UTC
    const gunBasi = new Date(2026, 8, 3, 0, 0, 0);
    const iso = utcSinir(gunBasi);
    expect(iso).toBe(gunBasi.toISOString());
    expect(new Date(iso).getTime()).toBe(gunBasi.getTime());
  });

  it('an bilgisini kaybetmez', () => {
    const an = new Date(2026, 8, 3, 0, 25, 18, 698);
    expect(new Date(utcSinir(an)).getTime()).toBe(an.getTime());
  });
});
