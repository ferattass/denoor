import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { PaymentMethod, formatTRY, toKurus } from '@denoor/shared';
import { DecimalInput, decimalValue } from '../../components/DecimalInput';
import { Modal } from '../../components/Modal';
import { useToast } from '../../app/providers';
import { ApiError, api } from '../../lib/api';
import type { OkcStatus, Order, PaymentResult, SplitInput, SplitPlan } from '../../lib/types';

const METHOD_LABEL: Record<string, string> = {
  CASH: 'Nakit',
  CARD: 'Kredi Kartı',
  MEAL_CARD: 'Yemek Kartı',
  TRANSFER: 'Havale',
  ACCOUNT: 'Cariye yaz',
};

/**
 * Hesabin nasil bolundugu.
 *  NONE  — adisyonun tamami (ya da elle girilen tutar) tek seferde
 *  EQUAL — "3 kisiyiz, esit bolelim"
 *  LINES — "ben sadece kendi yediklerimi oduyorum"
 */
type SplitMode = 'NONE' | 'EQUAL' | 'LINES';
type PaymentChoice = PaymentMethod | 'MIXED';

/**
 * Satirin `units` adedinin tutari — sunucudaki split.ts/unitsAmount ile AYNI
 * kural: satir tutari adetlere kurusu kurusuna bolunur, artik ilk adetlere.
 * Ekrandaki tutar ile tahsil edilen tutar boylece birebir tutar.
 */
function unitsAmount(gross: number, quantity: number, units: number): number {
  if (!Number.isInteger(quantity) || quantity <= 1 || units >= quantity) return gross;
  if (units <= 0) return 0;
  const base = Math.floor(gross / quantity);
  return base * units + Math.min(units, gross - base * quantity);
}

/** Kasiyerin en sik verilen banknotlari tek dokunusla girmesi icin */
function quickCashOptions(due: number): number[] {
  const notes = [5000, 10_000, 20_000, 50_000, 100_000, 200_000];
  const options = new Set<number>([due]);
  for (const note of notes) {
    if (note >= due) options.add(note);
  }
  // Ustu tam cikan yuvarlak tutar (orn. 346,50 -> 350,00)
  options.add(Math.ceil(due / 5_000) * 5_000);
  return [...options].filter((value) => value >= due).sort((a, b) => a - b).slice(0, 5);
}

interface Props {
  order: Order;
  due: number;
  onClose: () => void;
  onPaid: (result: PaymentResult) => void;
}

export function PaymentModal({ order, due, onClose, onPaid }: Props) {
  const toast = useToast();
  const client = useQueryClient();
  const [method, setMethod] = useState<PaymentChoice>(PaymentMethod.CASH);
  const [tendered, setTendered] = useState<number | null>(null);
  const [partial, setPartial] = useState('');
  /** Karma odemede nakit kisim; kart kismi secili tutardan otomatik hesaplanir. */
  const [mixedCash, setMixedCash] = useState('');

  const [splitMode, setSplitMode] = useState<SplitMode>('NONE');
  const [people, setPeople] = useState(Math.max(2, order.guestCount || 2));
  /**
   * Bolunmus hesapta odeme parca parca alinir; her tahsilattan sonra pencere
   * KAPANMAZ. Kalan tutar burada tutulur ki kasiyer sirayla odeme alabilsin.
   */
  const [remaining, setRemaining] = useState(due);
  const [activeShare, setActiveShare] = useState(1);
  const [paidShares, setPaidShares] = useState<number[]>([]);
  const [selectedLines, setSelectedLines] = useState<string[]>([]);
  /** Secili kalemden kac adet odeniyor; yoksa kalan adedin tamami */
  const [selectedUnits, setSelectedUnits] = useState<Record<string, number>>({});
  /** Bu pencerede kalem basina odenmis adet — "3 latteden 1'i odendi" */
  const [paidUnits, setPaidUnits] = useState<Record<string, number>>({});

  /**
   * Baska bir kasa ayni adisyondan tahsilat yaptiysa kalan disaridan da
   * dusebilir. Ekranda gercekte olandan fazla bakiye gostermemek icin
   * kucuk olan kazanir.
   */
  useEffect(() => {
    setRemaining((current) => (due < current ? due : current));
  }, [due]);

  /** Esit bolme parcalarini SUNUCU hesaplar; ekran tutar uretmez */
  const plan = useQuery({
    queryKey: ['split-plan', order.id, people],
    queryFn: () => api.get<SplitPlan>(`/payments/order/${order.id}/split?people=${people}`),
    enabled: splitMode === 'EQUAL',
  });

  /** Kalem bazli bolmede secilebilecek satirlar: iptal ve ikram disarida */
  const payableLines = useMemo(
    () => order.lines.filter((line) => !line.isVoid && !line.isTreat && line.gross > 0),
    [order.lines],
  );
  const lineQty = (line: { quantity: string | number }) => Number(line.quantity);
  /** Adet adet bolunebilir mi: tam sayi ve birden fazla adet */
  const unitSplittable = (line: { quantity: string | number }) =>
    Number.isInteger(lineQty(line)) && lineQty(line) > 1;
  const unitsLeft = (line: { id: string; quantity: string | number }) =>
    unitSplittable(line) ? lineQty(line) - (paidUnits[line.id] ?? 0) : paidUnits[line.id] ? 0 : 1;
  const unitsChosen = (line: { id: string; quantity: string | number }) =>
    Math.min(selectedUnits[line.id] ?? unitsLeft(line), unitsLeft(line));
  const openLines = payableLines.filter((line) => unitsLeft(line) > 0);
  /** Sunucuya gidecek adetler: yalnizca satirin tamami olmayanlar */
  const chosenQuantities = Object.fromEntries(
    openLines
      .filter((line) => selectedLines.includes(line.id) && unitSplittable(line))
      .filter((line) => unitsChosen(line) < lineQty(line))
      .map((line) => [line.id, unitsChosen(line)] as const),
  );

  const shareAmount =
    plan.data?.parts.find((part) => part.share === activeShare)?.amount ?? 0;
  const linesAmount = Math.min(
    openLines
      .filter((line) => selectedLines.includes(line.id))
      .reduce(
        (total, line) =>
          total +
          (unitSplittable(line) ? unitsAmount(line.gross, lineQty(line), unitsChosen(line)) : line.gross),
        0,
      ),
    // Kurus artiklari kalani asarsa son odeyen kalani oder (sunucu da boyle keser)
    remaining,
  );

  const manualAmount = partial.trim() ? toKurus(decimalValue(partial)) : remaining;
  const amount =
    splitMode === 'EQUAL' ? shareAmount : splitMode === 'LINES' ? linesAmount : manualAmount;

  const mixedCashAmount = method === 'MIXED' ? toKurus(decimalValue(mixedCash)) : 0;
  const mixedCardAmount = method === 'MIXED' ? Math.max(0, amount - mixedCashAmount) : 0;
  const validMixed = method !== 'MIXED' || (mixedCashAmount > 0 && mixedCashAmount < amount);
  const validAmount = amount > 0 && amount <= remaining && validMixed;
  const change = method === PaymentMethod.CASH && tendered ? Math.max(0, tendered - amount) : 0;

  const paymentParts = () => {
    if (method === 'MIXED') {
      return [
        { method: PaymentMethod.CASH, amount: mixedCashAmount },
        { method: PaymentMethod.CARD, amount: mixedCardAmount },
      ];
    }
    return [
      {
        method,
        amount,
        ...(method === PaymentMethod.CASH && tendered ? { tendered } : {}),
      },
    ];
  };

  const resetSelection = () => {
    setTendered(null);
    setPartial('');
    setMixedCash('');
    setSelectedLines([]);
    setSelectedUnits({});
  };

  // Kabukta zaten yuklu olan yazarkasa durumu; ayrica istek atilmaz.
  const okc = useQuery({
    queryKey: ['okc', 'status'],
    queryFn: () => api.get<OkcStatus>('/okc/status'),
    staleTime: 60_000,
  });
  const onPavo = okc.data?.driver === 'pavo-unicloud';

  const pay = useMutation({
    mutationFn: () => {
      const label = `Masa ${order.table?.name ?? 'Paket'} - Ödeme`;
      const parts = paymentParts();

      // Bolunmus odemede TUTAR GONDERILMEZ: hangi parcanin odendigi
      // soylenir, tutari sunucu hesaplar. Boylece ekrandaki bir yuvarlama
      // farki mali kayda giremez.
      if (splitMode !== 'NONE') {
        const split: SplitInput =
          splitMode === 'EQUAL'
            ? { mode: 'EQUAL', people, share: activeShare }
            : {
                mode: 'LINES',
                lineIds: selectedLines,
                ...(Object.keys(chosenQuantities).length > 0 ? { quantities: chosenQuantities } : {}),
              };
        return api.offlinePost<PaymentResult>(
          `/payments/order/${order.id}/split`,
          method === 'MIXED' ? { split, parts } : { split, ...parts[0] },
          label
        );
      }

      return api.offlinePost<PaymentResult>(
        `/payments/order/${order.id}`,
        { parts },
        label
      );
    },
    onSuccess: (result: PaymentResult | unknown) => {
      if (result && typeof result === 'object' && 'queued' in result) {
        toast.show('Bağlantı yok — ödeme işlemi kuyruğa alındı', 'warn');
        onClose();
        return;
      }

      const res = result as PaymentResult;
      void client.invalidateQueries({ queryKey: ['table-plan'] });
      void client.invalidateQueries({ queryKey: ['order', order.id] });
      if (res.warning) toast.show(res.warning, 'warn');

      const left = Math.max(0, remaining - amount);

      // Bakiye kapandi: mali fis kesildi, pencere kapanir.
      if (left === 0) {
        onPaid(res);
        return;
      }

      // Ara parca: pencere acik kalir, kalan tutar guncellenir.
      if (splitMode === 'EQUAL') {
        setPaidShares((current) => [...current, activeShare]);
        const next = (plan.data?.parts ?? []).find(
          (part) => part.share !== activeShare && ![...paidShares, activeShare].includes(part.share),
        );
        if (next) setActiveShare(next.share);
      }
      if (splitMode === 'LINES') {
        setPaidUnits((current) => {
          const next = { ...current };
          for (const line of openLines.filter((item) => selectedLines.includes(item.id))) {
            next[line.id] = (next[line.id] ?? 0) + unitsChosen(line);
          }
          return next;
        });
      }
      setRemaining(left);
      resetSelection();
      toast.show(`${formatTRY(amount)} alındı · kalan ${formatTRY(left)}`, 'success');
    },
    onError: (error) =>
      toast.show(error instanceof ApiError ? error.message : 'Ödeme alınamadı', 'error'),
  });

  const switchMode = (next: SplitMode) => {
    setSplitMode(next);
    resetSelection();
    if (next === 'EQUAL') {
      // Odenmemis ilk parcaya gec — parcalar sirayla odenmek zorunda degil
      const firstOpen =
        Array.from({ length: people }, (_, index) => index + 1).find(
          (share) => !paidShares.includes(share),
        ) ?? 1;
      setActiveShare(firstOpen);
    }
  };

  /**
   * Parcalar adisyonun TOPLAMI uzerinden hesaplanir, kalan bakiye uzerinden
   * degil; boylece arada odeme alinsa da parca tutarlari oynamaz. Bunun tek
   * yan etkisi su: hesap bolunmeden once "Tek Hesap"tan kismi tahsilat
   * yapildiysa son parca kalandan buyuk kalabilir. Kasiyer o durumda
   * kilitlenmesin diye acikca yonlendirilir.
   */
  const shareTooBig = splitMode !== 'NONE' && amount > remaining;

  return (
    <Modal
      title="Odeme Al"
      onClose={onClose}
      locked={pay.isPending}
      actions={
        <>
          <button type="button" className="btn" onClick={onClose} disabled={pay.isPending}>
            {remaining < due ? 'Kapat' : 'Vazgeç'}
          </button>
          <button
            type="button"
            className="btn btn--send btn--lg"
            disabled={!validAmount || pay.isPending}
            onClick={() => pay.mutate()}
          >
            {pay.isPending
              ? onPavo
                ? 'Cihazda ödeme bekleniyor...'
                : 'Yazarkasa bekleniyor...'
              : `${formatTRY(amount)} tahsil et`}
          </button>
        </>
      }
    >
      {pay.isPending && onPavo && <PavoWaiting />}

      {/* Kalan tutar her zaman ekranda durur — kasiyerin tek referansi budur */}
      <div className="totals" style={{ padding: 0, border: 'none', marginBottom: 16 }}>
        {remaining < due && (
          <div className="totals__row">
            <span>Adisyon toplamı</span>
            <strong className="num">{formatTRY(order.total)}</strong>
          </div>
        )}
        <div className="totals__grand">
          <span>Kalan</span>
          <b className="num">{formatTRY(remaining)}</b>
        </div>
      </div>

      <div className="section-title">Hesap</div>
      <div className="chiprow" style={{ marginBottom: 16 }}>
        <button
          type="button"
          className={`chip${splitMode === 'NONE' ? ' chip--active' : ''}`}
          onClick={() => switchMode('NONE')}
        >
          Tek Hesap
        </button>
        <button
          type="button"
          className={`chip${splitMode === 'EQUAL' ? ' chip--active' : ''}`}
          onClick={() => switchMode('EQUAL')}
        >
          👥 Eşit Böl
        </button>
        <button
          type="button"
          className={`chip${splitMode === 'LINES' ? ' chip--active' : ''}`}
          onClick={() => switchMode('LINES')}
        >
          🧾 Kaleme Göre Böl
        </button>
      </div>

      {splitMode === 'EQUAL' && (
        <>
          <div className="section-title">Kaç Kişi</div>
          <div className="chiprow" style={{ marginBottom: 12 }}>
            {[2, 3, 4, 5, 6, 8, 10].map((count) => (
              <button
                key={count}
                type="button"
                className={`chip${people === count ? ' chip--active' : ''}`}
                disabled={paidShares.length > 0}
                onClick={() => {
                  setPeople(count);
                  setActiveShare(1);
                }}
              >
                {count}
              </button>
            ))}
          </div>
          {paidShares.length > 0 && (
            <p className="sheet-note">
              Tahsilat basladi; kisi sayisi degistirilemez.
            </p>
          )}

          <div className="section-title">Parçalar</div>
          <div className="split-parts">
            {(plan.data?.parts ?? []).map((part) => {
              const isPaid = paidShares.includes(part.share);
              return (
                <button
                  key={part.share}
                  type="button"
                  disabled={isPaid}
                  className={`split-part${activeShare === part.share && !isPaid ? ' split-part--active' : ''}${
                    isPaid ? ' split-part--paid' : ''
                  }`}
                  onClick={() => setActiveShare(part.share)}
                >
                  <span className="split-part__no">{part.share}. kisi</span>
                  <span className="split-part__amount num">{formatTRY(part.amount)}</span>
                  {isPaid && <span className="badge badge--new">Ödendi</span>}
                </button>
              );
            })}
          </div>
          {plan.isLoading && <div className="empty">Parçalar hesaplanıyor...</div>}
          <p className="sheet-note">
            Kurus artigi ilk parcaya eklenir; parcalarin toplami adisyon toplamina birebir esittir.
          </p>
        </>
      )}

      {splitMode === 'LINES' && (
        <>
          <div className="section-title">Bu Kişinin Kalemleri</div>
          <div className="split-lines">
            {openLines.map((line) => {
              const checked = selectedLines.includes(line.id);
              const left = unitsLeft(line);
              const chosen = unitsChosen(line);
              const byUnit = unitSplittable(line);
              const lineAmount = byUnit ? unitsAmount(line.gross, lineQty(line), chosen) : line.gross;
              const toggle = () =>
                setSelectedLines((current) =>
                  current.includes(line.id) ? current.filter((id) => id !== line.id) : [...current, line.id],
                );
              return (
                <div key={line.id} className={`split-line${checked ? ' split-line--on' : ''}`}>
                  <button type="button" className="split-line__toggle" onClick={toggle} aria-pressed={checked}>
                    <span className="split-line__check">{checked ? '☑' : '☐'}</span>
                    <span className="split-line__name">
                      {line.name}
                      <small>
                        {' '}
                        × {left}
                        {byUnit && left < lineQty(line) ? ` (${lineQty(line) - left} ödendi)` : ''}
                      </small>
                    </span>
                  </button>
                  {/* Birden fazla adetli kalemde kac adedin odendigi secilir */}
                  {checked && byUnit && left > 1 && (
                    <span className="split-line__units" role="group" aria-label={`${line.name} adedi`}>
                      <button
                        type="button"
                        aria-label="Bir adet az"
                        disabled={chosen <= 1}
                        onClick={() => setSelectedUnits((current) => ({ ...current, [line.id]: chosen - 1 }))}
                      >
                        −
                      </button>
                      <b className="num">
                        {chosen}/{left}
                      </b>
                      <button
                        type="button"
                        aria-label="Bir adet fazla"
                        disabled={chosen >= left}
                        onClick={() => setSelectedUnits((current) => ({ ...current, [line.id]: chosen + 1 }))}
                      >
                        +
                      </button>
                    </span>
                  )}
                  <span className="split-line__amount num">
                    {formatTRY(checked ? lineAmount : unitsAmount(line.gross, lineQty(line), left))}
                  </span>
                </div>
              );
            })}
          </div>
          {openLines.length === 0 && <div className="empty">Ödenmemiş kalem kalmadı</div>}
          <p className="sheet-note">
            Seçilenler ayrı hesap olur, kalanı adisyonda durur. Birden fazla adetli kalemde − / + ile
            kaç adedi ödediğini seç.
          </p>
        </>
      )}

      {shareTooBig && (
        <p className="sheet-note" style={{ color: 'var(--red)' }}>
          Bu parca kalan tutari ({formatTRY(remaining)}) asiyor. "Tek Hesap"a gecip kalani tahsil
          edin.
        </p>
      )}

      <div className="section-title">Ödeme Türü</div>
      <div className="chiprow" style={{ marginBottom: 16 }}>
        {Object.values(PaymentMethod)
          // Cariye yazmak icin adisyonda hesap secilmis olmali
          .filter((value) => value !== PaymentMethod.TREAT && (value !== PaymentMethod.ACCOUNT || order.account))
          .map((value) => (
            <button
              key={value}
              type="button"
              className={`chip${method === value ? ' chip--active' : ''}`}
              onClick={() => {
                setMethod(value);
                setTendered(null);
              }}
            >
              {METHOD_LABEL[value] ?? value}
            </button>
          ))}
        <button
          type="button"
          className={`chip${method === 'MIXED' ? ' chip--active' : ''}`}
          onClick={() => {
            setMethod('MIXED');
            setTendered(null);
            setMixedCash('');
          }}
        >
          Nakit + Kart
        </button>
      </div>

      {method === 'MIXED' && amount > 0 && (
        <div className="mixed-payment">
          <div className="field">
            <label htmlFor="mixed-cash">Nakit alınacak tutar (TL)</label>
            <DecimalInput
              id="mixed-cash"
              value={mixedCash}
              onChange={setMixedCash}
              placeholder={String(amount / 200)}
              suffix="₺"
            />
          </div>
          <div className="mixed-payment__summary">
            <span>
              Nakit <strong className="num">{formatTRY(mixedCashAmount)}</strong>
            </span>
            <span>
              Kart <strong className="num">{formatTRY(mixedCardAmount)}</strong>
            </span>
          </div>
          {!validMixed && mixedCash.trim() !== '' && (
            <p className="sheet-note" style={{ color: 'var(--red)' }}>
              Nakit tutar 0 ile {formatTRY(amount)} arasında olmalı; kalan otomatik karta aktarılır.
            </p>
          )}
          <p className="sheet-note">
            Nakit kısmını girin; kalan tutar karta otomatik aktarılır. Tek mali fişte iki ödeme türü görünür.
          </p>
        </div>
      )}

      {method === PaymentMethod.ACCOUNT && order.account && (
        <p className="sheet-note">
          {formatTRY(amount)} <strong>{order.account.name}</strong> hesabına borç yazılır; fiş yine kesilir.
        </p>
      )}

      {method === PaymentMethod.CASH && amount > 0 && (
        <>
          <div className="section-title">Alınan Para</div>
          <div className="chiprow" style={{ marginBottom: 10 }}>
            {quickCashOptions(amount).map((value) => (
              <button
                key={value}
                type="button"
                className={`chip${tendered === value ? ' chip--active' : ''}`}
                onClick={() => setTendered(value)}
              >
                {formatTRY(value)}
              </button>
            ))}
          </div>
          {change > 0 && (
            <div className="card" style={{ padding: 12, marginBottom: 14 }}>
              <div className="totals__row">
                <span>Para üstü</span>
                <strong style={{ fontSize: 20 }}>{formatTRY(change)}</strong>
              </div>
            </div>
          )}
        </>
      )}

      {splitMode === 'NONE' && (
        <details>
          <summary style={{ cursor: 'pointer', color: 'var(--text-muted)', fontSize: 13 }}>
            Parcali odeme (musteri bir kismini simdi oduyor)
          </summary>
          <div className="field" style={{ marginTop: 10 }}>
            <label htmlFor="partial">Bu odemede alinacak tutar (TL)</label>
            <DecimalInput
              id="partial"
              value={partial}
              onChange={setPartial}
              placeholder={String(remaining / 100)}
              suffix="₺"
            />
            {!validAmount && partial.trim() !== '' && (
              <span style={{ color: 'var(--red)', fontSize: 12 }}>
                Tutar 0 ile {formatTRY(remaining)} arasinda olmali
              </span>
            )}
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
            Mali fiş, bakiye tamamen kapandığında tek seferde kesilir.
          </p>
        </details>
      )}
    </Modal>
  );
}

/**
 * Pavo'da odeme kasada degil CIHAZDA yapilir: talep buluta birakilir, cihaz
 * birkac saniye icinde alir, musteri karti orada okutur. Bu birkac dakika
 * surebilir; kasiyer ekrani donmus sanip tekrar denemesin diye gecen sure
 * gosterilir. Tekrar denemek zaten engellidir (pencere kilitli).
 */
function PavoWaiting() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds((value) => value + 1), 1_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="hint" role="status" aria-live="polite" style={{ marginBottom: 16 }}>
      <strong>Ödeme Pavo cihazına gönderildi</strong>
      <div>
        Müşteri ödemeyi cihazda tamamlasın. Fiş cihazdan çıkınca bu pencere kendiliğinden kapanır.
      </div>
      <div className="num">{seconds} sn</div>
    </div>
  );
}
