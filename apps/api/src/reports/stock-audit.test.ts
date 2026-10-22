import { describe, expect, it } from 'vitest';
import { stokDurumu } from './stock-audit.service';

/**
 * Stok durumu, sahibin "ne yok" sorusunun cevabidir; esik mantigi burada
 * yanlis olursa uyari ya hic cikmaz ya da her malzemede cikar.
 */
describe('stok durumu', () => {
  it('stok bittiginde TUKENDI', () => {
    expect(stokDurumu(0, 5)).toBe('TUKENDI');
  });

  it('eksiye dusen stok da tukenmis sayilir', () => {
    // Kayit disi kullanim stogu eksiye dusurebilir; bu "normal" degildir.
    expect(stokDurumu(-2, 5)).toBe('TUKENDI');
  });

  it('kritik esigin altinda ve esikte KRITIK', () => {
    expect(stokDurumu(3, 5)).toBe('KRITIK');
    expect(stokDurumu(5, 5)).toBe('KRITIK');
  });

  it('esigin uzerinde NORMAL', () => {
    expect(stokDurumu(6, 5)).toBe('NORMAL');
  });

  it('esik tanimlanmamissa yalnizca bitince uyarir', () => {
    // criticalQty=0, "kritik seviye girilmemis" demektir; her stogu
    // kritik saymak butun listeyi kirmiziya bogardi.
    expect(stokDurumu(1, 0)).toBe('NORMAL');
    expect(stokDurumu(0, 0)).toBe('TUKENDI');
  });
});
