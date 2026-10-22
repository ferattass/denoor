import { describe, expect, it } from 'vitest';
import { sum, toKurus } from '@denoor/shared';
import {
  MAX_SPLIT_PEOPLE,
  remainingLineTotal,
  splitByLines,
  splitEqually,
  unitsAmount,
  type SplittableLine,
} from './split';

describe('esit bolme', () => {
  /**
   * Butun mesele bu: parcalarin toplami adisyon toplamindan BIR KURUS bile
   * sapamaz. Saparsa ya musteriden fazla alinir ya da bakiye sifirlanamadigi
   * icin adisyon kapanmaz.
   */
  it('100,01 TL uc kisiye bolununce toplam yine 100,01 TL eder', () => {
    const total = toKurus(100.01);
    const parts = splitEqually(total, 3);

    expect(parts).toEqual([3334, 3334, 3333]);
    expect(sum(parts)).toBe(total);
    expect(sum(parts)).toBe(10_001);
  });

  it('artan kurus bastan itibaren BIRER BIRER dagitilir', () => {
    // 10,00 TL / 3 = 3,33 + artan 1 kurus -> tek kisiye 1 kurus
    expect(splitEqually(1000, 3)).toEqual([334, 333, 333]);
    // 10,00 TL / 7 = 1,42 + artan 6 kurus -> alti kisiye birer kurus.
    // Tamami ilk parcaya yiklenseydi ilk kisi 6 kurus fazla oderdi.
    expect(splitEqually(1000, 7)).toEqual([143, 143, 143, 143, 143, 143, 142]);
  });

  it('tam bolunen tutarda butun parcalar esittir', () => {
    expect(splitEqually(9000, 3)).toEqual([3000, 3000, 3000]);
    expect(splitEqually(0, 4)).toEqual([0, 0, 0, 0]);
  });

  it('tek kisi butun tutari oder', () => {
    expect(splitEqually(12_345, 1)).toEqual([12_345]);
  });

  /**
   * Kaba kuvvet: kurus artiginin kaybolabilecegi butun kombinasyonlar.
   * Tek bir tutar/kisi ciftinde bile toplam sasarsa kasa gun sonunda tutmaz.
   */
  it('hicbir tutar ve kisi sayisi kombinasyonunda toplam sasmaz', () => {
    for (let total = 0; total <= 1200; total += 1) {
      for (let people = 1; people <= 12; people += 1) {
        const parts = splitEqually(total, people);
        const base = Math.floor(total / people);

        expect(parts).toHaveLength(people);
        expect(sum(parts)).toBe(total);
        expect(parts.every((part) => Number.isInteger(part) && part >= 0)).toBe(true);

        // Her parca ya taban ya taban+1'dir; kimse digerinden 1 kurustan
        // fazla odemez. Masada "benimki neden fazla" tartismasi cikmasin.
        expect(parts.every((part) => part === base || part === base + 1)).toBe(true);
        expect(Math.max(...parts) - Math.min(...parts)).toBeLessThanOrEqual(1);

        // Fazladan 1 kurus odeyen kisi sayisi tam olarak artik kadar olmali.
        const fazlaOdeyen = parts.filter((part) => part === base + 1).length;
        expect(fazlaOdeyen).toBe(total - base * people);
      }
    }
  });

  it('buyuk tutarda da kurusu kurusuna boler', () => {
    const total = toKurus(12_345.67);
    const parts = splitEqually(total, MAX_SPLIT_PEOPLE);
    expect(sum(parts)).toBe(total);
  });

  it('gecersiz kisi sayisini reddeder', () => {
    expect(() => splitEqually(1000, 0)).toThrow(RangeError);
    expect(() => splitEqually(1000, -2)).toThrow(RangeError);
    expect(() => splitEqually(1000, 2.5)).toThrow(RangeError);
    expect(() => splitEqually(1000, MAX_SPLIT_PEOPLE + 1)).toThrow(RangeError);
  });

  /** Kurus disi (ondalikli) tutar hesaba girerse sessizce kayar; erken patlasin */
  it('ondalikli tutari reddeder', () => {
    expect(() => splitEqually(1000.5, 2)).toThrow(RangeError);
  });
});

describe('kalem bazli bolme', () => {
  const lines: SplittableLine[] = [
    { id: 'l1', gross: 12_000, isVoid: false, isTreat: false },
    { id: 'l2', gross: 8500, isVoid: false, isTreat: false },
    { id: 'l3', gross: 0, isVoid: false, isTreat: true },
    { id: 'l4', gross: 0, isVoid: true, isTreat: false },
    { id: 'l5', gross: 4500, isVoid: false, isTreat: false },
  ];

  it('secilen kalemlerin tutarini toplar', () => {
    const result = splitByLines(lines, ['l1', 'l2']);
    expect(result.amount).toBe(20_500);
    expect(result.selected).toEqual(['l1', 'l2']);
    expect(result.unknownIds).toEqual([]);
    expect(result.unpayableIds).toEqual([]);
  });

  /** Ayni kalem iki kez secilirse cift tahsilat olurdu */
  it('tekrar eden kalem bir kez sayilir', () => {
    const result = splitByLines(lines, ['l1', 'l1', 'l1']);
    expect(result.amount).toBe(12_000);
    expect(result.selected).toEqual(['l1']);
  });

  it('ikram ve iptal kalemleri tahsil edilemez olarak isaretlenir', () => {
    const result = splitByLines(lines, ['l3', 'l4']);
    expect(result.amount).toBe(0);
    expect(result.selected).toEqual([]);
    expect(result.unpayableIds).toEqual(['l3', 'l4']);
  });

  it('baska adisyonun kalemi hesaba katilmaz', () => {
    const result = splitByLines(lines, ['l1', 'baska-adisyon-kalemi']);
    expect(result.amount).toBe(12_000);
    expect(result.unknownIds).toEqual(['baska-adisyon-kalemi']);
  });

  /**
   * Ayrilan alt hesap ile adisyonda kalan, birlikte adisyonun tamamini
   * vermeli; aksi halde son odemede bakiye kapanmaz.
   */
  it('ayrilan ve kalan birlikte adisyonun tamamini eder', () => {
    const payable = lines
      .filter((line) => !line.isVoid && !line.isTreat)
      .reduce((total, line) => total + line.gross, 0);

    const taken = splitByLines(lines, ['l1', 'l5']);
    const left = remainingLineTotal(lines, taken.selected);

    expect(taken.amount + left).toBe(payable);
    expect(taken.amount).toBe(16_500);
    expect(left).toBe(8500);
  });

  it('bos secim sifir tutar dondurur', () => {
    expect(splitByLines(lines, []).amount).toBe(0);
  });
});

describe('adet adet bolme', () => {
  it('3 x 340 TL satirdan tek adet 340 TL tutar', () => {
    expect(unitsAmount(102_000, 3, 1)).toBe(34_000);
    expect(unitsAmount(102_000, 3, 2)).toBe(68_000);
  });

  it('artan kurus ilk adetlere duser, adetlerin toplami satiri tutar', () => {
    // 10,01 TL uc adet: 3,34 + 3,34 + 3,33
    expect(unitsAmount(1001, 3, 1)).toBe(334);
    expect(unitsAmount(1001, 3, 2)).toBe(668);
    expect(unitsAmount(1001, 3, 3)).toBe(1001);
  });

  it('butun adetler ya da kusuratli adet secilirse satirin tamami', () => {
    expect(unitsAmount(5000, 2, 2)).toBe(5000);
    expect(unitsAmount(5000, 2, 9)).toBe(5000);
    expect(unitsAmount(4500, 1.5, 1)).toBe(4500);
  });

  it('kalem bolmede adet verilen satirin yalnizca o adedi sayilir', () => {
    const lines = [
      { id: 'latte', gross: 102_000, isVoid: false, isTreat: false, quantity: 3 },
      { id: 'tatli', gross: 35_000, isVoid: false, isTreat: false, quantity: 1 },
    ];
    expect(splitByLines(lines, ['latte', 'tatli'], { latte: 1 }).amount).toBe(69_000);
    expect(splitByLines(lines, ['latte']).amount).toBe(102_000);
  });
});
