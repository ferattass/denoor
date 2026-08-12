import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { PaymentMethod, formatTRY, toKurus } from '@denoor/shared';
import { DecimalInput, decimalValue } from '../../components/DecimalInput';
import { Modal } from '../../components/Modal';
import { useToast } from '../../app/providers';
import { ApiError, api } from '../../lib/api';
import type { Order, PaymentResult } from '../../lib/types';

const METHOD_LABEL: Record<string, string> = {
  CASH: 'Nakit',
  CARD: 'Kredi Karti',
  MEAL_CARD: 'Yemek Karti',
  TRANSFER: 'Havale',
};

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
  const [method, setMethod] = useState<PaymentMethod>(PaymentMethod.CASH);
  const [tendered, setTendered] = useState<number | null>(null);
  const [partial, setPartial] = useState('');

  const amount = partial.trim() ? toKurus(decimalValue(partial)) : due;
  const validAmount = amount > 0 && amount <= due;
  const change =
    method === PaymentMethod.CASH && tendered ? Math.max(0, tendered - amount) : 0;

  const pay = useMutation({
    mutationFn: () =>
      api.post<PaymentResult>(`/payments/order/${order.id}`, {
        parts: [
          {
            method,
            amount,
            ...(method === PaymentMethod.CASH && tendered ? { tendered } : {}),
          },
        ],
      }),
    onSuccess: (result) => {
      void client.invalidateQueries({ queryKey: ['table-plan'] });
      void client.invalidateQueries({ queryKey: ['order', order.id] });
      if (result.warning) toast.show(result.warning, 'warn');
      onPaid(result);
    },
    onError: (error) =>
      toast.show(error instanceof ApiError ? error.message : 'Odeme alinamadi', 'error'),
  });

  return (
    <Modal
      title="Odeme Al"
      onClose={onClose}
      locked={pay.isPending}
      actions={
        <>
          <button type="button" className="btn" onClick={onClose} disabled={pay.isPending}>
            Vazgec
          </button>
          <button
            type="button"
            className="btn btn--send btn--lg"
            disabled={!validAmount || pay.isPending}
            onClick={() => pay.mutate()}
          >
            {pay.isPending ? 'Yazarkasa bekleniyor...' : `${formatTRY(amount)} tahsil et`}
          </button>
        </>
      }
    >
      <div className="totals" style={{ padding: 0, border: 'none', marginBottom: 16 }}>
        <div className="totals__grand">
          <span>Odenecek</span>
          <b>{formatTRY(due)}</b>
        </div>
      </div>

      <div className="section-title">Odeme Turu</div>
      <div className="chiprow" style={{ marginBottom: 16 }}>
        {Object.values(PaymentMethod)
          .filter((value) => value !== PaymentMethod.TREAT)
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
      </div>

      {method === PaymentMethod.CASH && (
        <>
          <div className="section-title">Alinan Para</div>
          <div className="chiprow" style={{ marginBottom: 10 }}>
            {quickCashOptions(due).map((value) => (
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
                <span>Para ustu</span>
                <strong style={{ fontSize: 20 }}>{formatTRY(change)}</strong>
              </div>
            </div>
          )}
        </>
      )}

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
            placeholder={String(due / 100)}
            suffix="₺"
          />
          {!validAmount && partial.trim() !== '' && (
            <span style={{ color: 'var(--red)', fontSize: 12 }}>
              Tutar 0 ile {formatTRY(due)} arasinda olmali
            </span>
          )}
        </div>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
          Mali fis, bakiye tamamen kapandiginda tek seferde kesilir.
        </p>
      </details>
    </Modal>
  );
}
