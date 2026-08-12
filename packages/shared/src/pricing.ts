import {
  Kurus,
  VatRate,
  distribute,
  netFromGross,
  percentOf,
  roundHalfUp,
  sum,
  vatFromGross,
} from './money';

/**
 * Adisyon hesabi.
 *
 * Buradaki sonuc uc yere birden gider: ekrandaki toplam, OKC'ye gonderilen fis
 * satirlari ve muhasebe kaydi. Ucu de ayni sayiyi gormek zorunda oldugu icin
 * hesap TEK yerde, tam sayi kurus uzerinden yapilir ve satir toplamlari daima
 * adisyon toplamina birebir esitlenir.
 */

export type DiscountType = 'PERCENT' | 'AMOUNT';

export interface DiscountInput {
  type: DiscountType;
  /** PERCENT ise 0-100 arasi yuzde, AMOUNT ise kurus */
  value: number;
  reason?: string;
}

export interface PricedLineInput {
  id: string;
  name: string;
  /** KDV DAHIL birim fiyat (kurus) */
  unitPrice: Kurus;
  /** Adet. Tartili urunler icin ondalikli olabilir (0.5 kg gibi) */
  quantity: number;
  vatRate: VatRate;
  /** Yalnizca bu satira uygulanan iskonto */
  discount?: DiscountInput | null;
  /** Ikram: musteriden tahsil edilmez, maliyet olarak kayda gecer */
  isTreat?: boolean;
  /** Iptal edilen satir hesaba hic girmez */
  isVoid?: boolean;
}

export interface PricedLine {
  id: string;
  name: string;
  quantity: number;
  vatRate: VatRate;
  /** Iskontosuz satir tutari */
  grossBeforeDiscount: Kurus;
  /** Satira ozel iskonto */
  lineDiscount: Kurus;
  /** Adisyon geneline verilen iskontodan bu satira dusen pay */
  orderDiscountShare: Kurus;
  /** Musteriden tahsil edilecek nihai satir tutari (KDV dahil) */
  gross: Kurus;
  /** KDV matrahi */
  net: Kurus;
  /** KDV tutari */
  vat: Kurus;
  isTreat: boolean;
}

export interface VatBucket {
  rate: VatRate;
  net: Kurus;
  vat: Kurus;
  gross: Kurus;
}

export interface OrderTotals {
  lines: PricedLine[];
  /** Hicbir iskonto uygulanmadan once, iptaller haric toplam */
  subtotal: Kurus;
  /** Satir bazli iskontolarin toplami */
  lineDiscountTotal: Kurus;
  /** Adisyon geneline verilen iskonto */
  orderDiscountTotal: Kurus;
  /** Ikram edilen tutar — tahsil edilmez, fise girmez */
  treatTotal: Kurus;
  /** Tahsil edilecek tutar (KDV dahil) */
  total: Kurus;
  netTotal: Kurus;
  vatTotal: Kurus;
  /** Oran bazli KDV kirilimi — Z raporu ve fis dokumu icin */
  vatBreakdown: VatBucket[];
}

/** Iskontoyu tutara cevirir; hicbir zaman tutari asamaz, negatif olamaz */
export function resolveDiscount(base: Kurus, discount?: DiscountInput | null): Kurus {
  if (!discount || base <= 0) return 0;
  const raw = discount.type === 'PERCENT' ? percentOf(base, discount.value) : roundHalfUp(discount.value);
  if (raw <= 0) return 0;
  return Math.min(raw, base);
}

/**
 * Adisyonun tum toplamlarini hesaplar.
 *
 * @param lines adisyondaki kalemler
 * @param orderDiscount adisyonun tamamina uygulanan iskonto (varsa)
 */
export function calculateOrder(
  lines: readonly PricedLineInput[],
  orderDiscount?: DiscountInput | null,
): OrderTotals {
  const active = lines.filter((line) => !line.isVoid);

  // 1) Satir tutari ve satir iskontosu
  const staged = active.map((line) => {
    const grossBeforeDiscount = roundHalfUp(line.unitPrice * line.quantity);
    const lineDiscount = resolveDiscount(grossBeforeDiscount, line.discount);
    const afterLineDiscount = grossBeforeDiscount - lineDiscount;
    const isTreat = line.isTreat === true;
    return { line, grossBeforeDiscount, lineDiscount, afterLineDiscount, isTreat };
  });

  // 2) Ikramlar tahsil edilmez; adisyon iskontosu yalnizca odenecek satirlara uygulanir
  const payable = staged.filter((item) => !item.isTreat);
  const payableBase = sum(payable.map((item) => item.afterLineDiscount));
  const orderDiscountTotal = resolveDiscount(payableBase, orderDiscount);

  // 3) Adisyon iskontosunu satirlara kurusu kurusuna dagit
  const shares = distribute(
    orderDiscountTotal,
    payable.map((item) => item.afterLineDiscount),
  );
  const shareById = new Map<string, Kurus>();
  payable.forEach((item, index) => shareById.set(item.line.id, shares[index] ?? 0));

  // 4) Satirlari nihai hale getir
  const priced: PricedLine[] = staged.map((item) => {
    const share = item.isTreat ? 0 : (shareById.get(item.line.id) ?? 0);
    const gross = item.isTreat ? 0 : item.afterLineDiscount - share;
    const vat = vatFromGross(gross, item.line.vatRate);
    return {
      id: item.line.id,
      name: item.line.name,
      quantity: item.line.quantity,
      vatRate: item.line.vatRate,
      grossBeforeDiscount: item.grossBeforeDiscount,
      lineDiscount: item.lineDiscount,
      orderDiscountShare: share,
      gross,
      net: gross - vat,
      vat,
      isTreat: item.isTreat,
    };
  });

  // 5) KDV kirilimi — satirlardan toplanir ki fis ile rapor birebir tutsun
  const buckets = new Map<VatRate, VatBucket>();
  for (const line of priced) {
    if (line.gross === 0) continue;
    const bucket = buckets.get(line.vatRate) ?? { rate: line.vatRate, net: 0, vat: 0, gross: 0 };
    bucket.net += line.net;
    bucket.vat += line.vat;
    bucket.gross += line.gross;
    buckets.set(line.vatRate, bucket);
  }

  const total = sum(priced.map((line) => line.gross));

  return {
    lines: priced,
    subtotal: sum(staged.map((item) => item.grossBeforeDiscount)),
    lineDiscountTotal: sum(staged.map((item) => item.lineDiscount)),
    orderDiscountTotal,
    treatTotal: sum(
      staged.filter((item) => item.isTreat).map((item) => item.afterLineDiscount),
    ),
    total,
    netTotal: sum(priced.map((line) => line.net)),
    vatTotal: sum(priced.map((line) => line.vat)),
    vatBreakdown: [...buckets.values()].sort((a, b) => a.rate - b.rate),
  };
}

/** Odenen tutarlar dusuldukten sonra kalan bakiye (parcali odemede kullanilir) */
export function remainingBalance(total: Kurus, paidAmounts: readonly Kurus[]): Kurus {
  return Math.max(0, total - sum(paidAmounts));
}

/** Nakit odemede musteriye verilecek para ustu */
export function changeDue(amountDue: Kurus, tendered: Kurus): Kurus {
  return Math.max(0, tendered - amountDue);
}
