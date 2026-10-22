import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Saat dilimi tuzagi.
 *
 * Prisma tarihleri UTC saklar. Ham SQL icinde duz `EXTRACT(HOUR ...)` ya da
 * `::date` kullanilirsa Turkiye'de sabah 09:00'daki satis raporda 06:00
 * gorunur, gece yarisindan sonraki satislar da bir onceki gune yazilir.
 *
 * Bu test kodun kendisini denetler: rapor sorgularinda saat/gun cikarilirken
 * isletme saatine cevrim yapilmis olmali.
 */
const KAYNAK = readFileSync(join(__dirname, 'reports.service.ts'), 'utf8');

/**
 * Yorumlari atip kalan kodu TEK satira indirir.
 * SQL sorgulari birden cok satira yayildigi icin satir satir bakmak yanilticidir.
 */
function kod(): string {
  return KAYNAK.split('\n')
    .filter((line) => {
      const t = line.trim();
      return !t.startsWith('*') && !t.startsWith('//') && !t.startsWith('/*');
    })
    .join(' ')
    .replace(/\s+/g, ' ');
}

describe('rapor sorgularinda saat dilimi', () => {
  it('saat cikarirken isletme saatine cevirir', () => {
    const ifadeler = kod().match(/EXTRACT\(\s*(HOUR|DAY|MONTH|YEAR)[^)]*\)/g) ?? [];
    expect(ifadeler.length).toBeGreaterThan(0);

    for (const ifade of ifadeler) {
      expect(ifade.includes('AT TIME ZONE'), `Cevrilmemis: ${ifade}`).toBe(true);
    }
  });

  it('gune indirgerken (::date) isletme saatine cevirir', () => {
    // "<bir sey>::date" kaliplarini bul; sondan geriye dogru 90 karakter bak.
    const metin = kod();
    let index = metin.indexOf('::date');
    let bakilan = 0;

    while (index !== -1) {
      const parca = metin.slice(Math.max(0, index - 90), index + 6);
      // generate_series sinirlari disaridan parametre gelir; onlar zaten
      // yerel gun basi olarak hesaplanip gonderilir.
      if (!parca.includes('generate_series') && !parca.includes('${range.')) {
        expect(parca.includes('AT TIME ZONE'), `Cevrilmemis ::date: ...${parca}`).toBe(true);
        bakilan += 1;
      }
      index = metin.indexOf('::date', index + 1);
    }

    expect(bakilan).toBeGreaterThan(0);
  });

  it('cevrim once UTC etiketleyip sonra isletme saatine gecer', () => {
    // "AT TIME ZONE 'Europe/Istanbul'" tek basina yanlistir: timestamp zaten
    // timezone'suz saklandigi icin once UTC oldugu soylenmelidir.
    const cevrimler = KAYNAK.match(/AT TIME ZONE[^\n]*/g) ?? [];
    expect(cevrimler.length).toBeGreaterThan(0);

    for (const parca of cevrimler) {
      if (parca.includes("AT TIME ZONE 'UTC'")) continue;
      // Ikinci cevrim (isletme saati) her zaman UTC etiketinden SONRA gelir.
      expect(parca).toMatch(/AT TIME ZONE \$\{this\.timezone\}/);
    }
  });
});
