import { describe, expect, it } from 'vitest';
import { distribute, sum, toKurus, vatFromGross } from './money';
import { calculateOrder } from './pricing';

describe('distribute', () => {
  it('dagitilan kuruslarin toplami daima verilen tutara esittir', () => {
    // Ucte bir gibi bolunemeyen tutarlar kasada 1 kurus fark uretir; uretmemeli.
    for (let total = 0; total <= 500; total += 7) {
      for (const weights of [[1, 1, 1], [5, 3, 1], [100, 1], [1], [2, 2, 2, 2, 2, 2, 2]]) {
        expect(sum(distribute(total, weights))).toBe(total);
      }
    }
  });

  it('agirligi olmayan dagitimda sifir doner', () => {
    expect(distribute(1000, [0, 0])).toEqual([0, 0]);
  });
});

describe('calculateOrder', () => {
  const line = (id: string, price: number, qty = 1, vatRate: 1 | 10 | 20 = 10) => ({
    id,
    name: id,
    unitPrice: toKurus(price),
    quantity: qty,
    vatRate,
  });

  it('KDV dahil fiyatin icinden KDV ayristirir', () => {
    const result = calculateOrder([line('filtre-kahve', 110)]);
    expect(result.total).toBe(11000);
    expect(result.vatTotal).toBe(1000);
    expect(result.netTotal).toBe(10000);
  });

  it('satir toplamlari adisyon toplamina birebir esittir', () => {
    // 3 esit satira %10 iskonto: 3'e bolunemeyen kurus artigi olusur.
    const result = calculateOrder(
      [line('a', 33.33), line('b', 33.33), line('c', 33.34)],
      { type: 'PERCENT', value: 10 },
    );
    expect(sum(result.lines.map((l) => l.gross))).toBe(result.total);
    expect(sum(result.lines.map((l) => l.orderDiscountShare))).toBe(result.orderDiscountTotal);
    expect(result.total).toBe(result.subtotal - result.orderDiscountTotal);
  });

  it('KDV kirilimi satir KDV toplamiyla tutar', () => {
    const result = calculateOrder(
      [line('cay', 40, 3, 10), line('tost', 180, 1, 10), line('kolonya', 90, 1, 20)],
      { type: 'AMOUNT', value: toKurus(25) },
    );
    expect(sum(result.vatBreakdown.map((b) => b.vat))).toBe(result.vatTotal);
    expect(sum(result.vatBreakdown.map((b) => b.gross))).toBe(result.total);
  });

  it('ikram tahsil edilmez ama kayda gecer', () => {
    const result = calculateOrder([
      line('latte', 120),
      { ...line('kurabiye', 60), isTreat: true },
    ]);
    expect(result.total).toBe(12000);
    expect(result.treatTotal).toBe(6000);
    expect(result.lines.find((l) => l.id === 'kurabiye')?.gross).toBe(0);
  });

  it('iptal edilen satir hesaba girmez', () => {
    const result = calculateOrder([line('latte', 120), { ...line('iptal', 500), isVoid: true }]);
    expect(result.total).toBe(12000);
    expect(result.lines).toHaveLength(1);
  });

  it('iskonto adisyon tutarini asamaz', () => {
    const result = calculateOrder([line('cay', 40)], { type: 'AMOUNT', value: toKurus(999) });
    expect(result.orderDiscountTotal).toBe(4000);
    expect(result.total).toBe(0);
  });

  it('satir iskontosu ile adisyon iskontosu birlikte calisir', () => {
    const result = calculateOrder(
      [
        { ...line('tost', 200), discount: { type: 'PERCENT', value: 50 } },
        line('ayran', 50),
      ],
      { type: 'PERCENT', value: 10 },
    );
    // 100 + 50 = 150, uzerine %10 -> 135
    expect(result.lineDiscountTotal).toBe(toKurus(100));
    expect(result.orderDiscountTotal).toBe(toKurus(15));
    expect(result.total).toBe(toKurus(135));
  });

  it('ikram satirina adisyon iskontosu dagitilmaz', () => {
    const result = calculateOrder(
      [line('latte', 100), { ...line('kek', 100), isTreat: true }],
      { type: 'PERCENT', value: 20 },
    );
    expect(result.orderDiscountTotal).toBe(toKurus(20));
    expect(result.total).toBe(toKurus(80));
  });
});

describe('vatFromGross', () => {
  it('yaygin oranlarda dogru ayristirir', () => {
    expect(vatFromGross(11000, 10)).toBe(1000);
    expect(vatFromGross(12000, 20)).toBe(2000);
    expect(vatFromGross(10100, 1)).toBe(100);
  });
});
