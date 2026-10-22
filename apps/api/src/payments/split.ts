import type { Kurus } from '@denoor/shared';

/**
 * Hesap bolme aritmetigi.
 *
 * "Uc kisiyiz, ayri ayri odeyecegiz" durumunda adisyon parcalara ayrilir.
 * TEK kural var ve pazarlik konusu degildir:
 *
 *   parcalarin toplami adisyon toplamina BIREBIR esit olmali.
 *
 * 100,01 TL uc kisiye bolununce her parca 33,336... cikar. Yuvarlanirsa
 * 33,34 x 3 = 100,02 (bir kurus fazla tahsilat) ya da 33,33 x 3 = 99,99
 * (bir kurus eksik) olur. Ilkinde musteriden fazla para alinir, ikincisinde
 * adisyon bir turlu kapanmaz — kasiyer bakiyeyi sifirlayamaz. Bu yuzden
 * artan kurus KAYBOLMAZ, ilk parcaya eklenir: 33,35 + 33,33 + 33,33.
 *
 * Burasi bilerek veritabanindan ve Nest'ten bagimsizdir; para hesabinin
 * dogrulugu tek basina test edilebilsin diye (split.test.ts).
 */

/** Bir adisyon en fazla kac kisiye bolunebilir */
export const MAX_SPLIT_PEOPLE = 50;

/**
 * Tutari esit parcalara boler; artan kurus ilk parcaya eklenir.
 *
 * @param total adisyonun tahsil edilecek toplami (kurus, tam sayi)
 * @param people kisi sayisi
 * @returns uzunlugu `people` olan, toplami tam olarak `total` eden dizi
 */
export function splitEqually(total: Kurus, people: number): Kurus[] {
  if (!Number.isInteger(people) || people < 1) {
    throw new RangeError('Kisi sayisi en az 1 olmali');
  }
  if (people > MAX_SPLIT_PEOPLE) {
    throw new RangeError(`Kisi sayisi en fazla ${MAX_SPLIT_PEOPLE} olabilir`);
  }
  // Para her zaman tam sayi kurustur; ondalik gelirse hesap sessizce kayar.
  if (!Number.isInteger(total)) {
    throw new RangeError('Tutar kurus cinsinden tam sayi olmali');
  }
  if (total <= 0) return Array.from({ length: people }, () => 0);

  const base = Math.floor(total / people);
  const parts = Array.from({ length: people }, () => base);

  // Artik kurus (0..people-1 arasinda) BASTAN ITIBAREN BIRER BIRER dagitilir.
  //
  // Tamamini ilk parcaya yiktigimizda 7 kisilik hesapta ilk kisi 6 kurus
  // fazla oduyordu; masada "benimki neden fazla" tartismasi cikar. Birer
  // kurus dagitilinca parcalar arasindaki fark en fazla 1 kurus kalir ve
  // toplam yine tam tutar.
  let remainder = total - base * people;
  for (let index = 0; remainder > 0; index += 1, remainder -= 1) {
    parts[index] = (parts[index] ?? base) + 1;
  }

  return parts;
}

/** Kalem bazli bolmede secilebilecek satirin bilmemiz gereken kadari */
export interface SplittableLine {
  id: string;
  /** Tahsil edilecek nihai satir tutari (kurus) — recalculate uretir */
  gross: Kurus;
  isVoid: boolean;
  isTreat: boolean;
  /** Satirdaki adet — "3 latteden 1'ini ben oderim" icin */
  quantity?: number;
}

/**
 * Satirin `units` adedinin tutari.
 *
 * Satir tutari adetlere kurusu kurusuna bolunur, artan kurus ilk adetlere
 * dusulur (esit bolmeyle ayni kural). Boylece 3 x 340 TL'lik satirdan tek
 * adet 340 TL tutar; iskontolu satirda da adetlerin toplami satiri asmaz.
 * Kusuratli adette (0,5 kg) ya da butun satir secildiginde satirin tamami.
 */
export function unitsAmount(gross: Kurus, quantity: number, units: number): Kurus {
  if (!Number.isInteger(quantity) || quantity <= 1 || !Number.isInteger(units) || units >= quantity) {
    return gross;
  }
  if (units <= 0) return 0;
  const base = Math.floor(gross / quantity);
  const remainder = gross - base * quantity;
  return base * units + Math.min(units, remainder);
}

export interface LineSplitResult {
  /** Secilen kalemlerin tahsil edilecek toplami */
  amount: Kurus;
  /** Gercekten hesaba katilan kalem id'leri (tekrarlar ayiklanmis) */
  selected: string[];
  /** Bu adisyonda bulunmayan kalem id'leri */
  unknownIds: string[];
  /** Iptal ya da ikram oldugu icin tahsil edilemeyecek kalemler */
  unpayableIds: string[];
}

/**
 * Secilen kalemleri bir alt hesapta toplar.
 *
 * Tutar HER ZAMAN satirin veritabanindaki `gross` degerinden okunur; istemci
 * ne tutar gonderirse gondersin dikkate alinmaz. Adisyon iskontosu zaten
 * satirlara `orderDiscountShare` olarak dagitilmistir, dolayisiyla secilen
 * satirlarin gross toplami iskontoyu da dogru orana gore tasir.
 *
 * Ayni kalem iki kez gonderilirse bir kez sayilir — cift tahsilat olmaz.
 */
export function splitByLines(
  lines: readonly SplittableLine[],
  lineIds: readonly string[],
  /** Kalem id -> odenen adet; verilmeyen kalemin tamami odenir */
  quantities: Readonly<Record<string, number>> = {},
): LineSplitResult {
  const byId = new Map(lines.map((line) => [line.id, line]));
  const seen = new Set<string>();

  const selected: string[] = [];
  const unknownIds: string[] = [];
  const unpayableIds: string[] = [];
  let amount = 0;

  for (const id of lineIds) {
    if (seen.has(id)) continue;
    seen.add(id);

    const line = byId.get(id);
    if (!line) {
      unknownIds.push(id);
      continue;
    }
    // Iptal satiri hesaba hic girmez, ikram satirindan para alinmaz.
    if (line.isVoid || line.isTreat) {
      unpayableIds.push(id);
      continue;
    }
    selected.push(id);
    const units = quantities[id];
    amount += units === undefined ? line.gross : unitsAmount(line.gross, line.quantity ?? 1, units);
  }

  return { amount, selected, unknownIds, unpayableIds };
}

/** Kalem bazli bolmede adisyonda kalan (henuz ayrilmamis) tutar */
export function remainingLineTotal(
  lines: readonly SplittableLine[],
  takenIds: readonly string[],
): Kurus {
  const taken = new Set(takenIds);
  return lines
    .filter((line) => !line.isVoid && !line.isTreat && !taken.has(line.id))
    .reduce((total, line) => total + line.gross, 0);
}
