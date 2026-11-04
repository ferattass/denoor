import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { formatTRY, toKurus } from '@denoor/shared';
import { useToast } from '../../app/providers';
import { DecimalInput, decimalValue } from '../../components/DecimalInput';
import { ApiError, api } from '../../lib/api';
import type { Shift } from '../../lib/types';

interface Summary {
  totals: {
    openingFloat: number;
    cashSales: number;
    manualIn: number;
    manualOut: number;
    expenses: number;
    expectedCash: number;
    salesTotal: number;
    onAccount: number;
    collected: number;
    earnings: number;
    discountTotal: number;
    treatTotal: number;
    orderCount: number;
    storeSaleCount: number;
  };
  byMethod: Array<{ method: string; amount: number; count: number }>;
}

const METHOD_LABEL: Record<string, string> = {
  CASH: 'Nakit',
  CARD: 'Kredi Kartı',
  MEAL_CARD: 'Yemek Kartı',
  TRANSFER: 'Havale',
  ACCOUNT: 'Cari (veresiye)',
};

/**
 * Kasa acilisi ve gun sonu.
 *
 * Gun sonunda sistemin bekledigi nakit ile sayilan nakit karsilastirilir.
 * Fark varsa kaydedilir — kimse "kasa tutmadi" diye tahmin yurutmez.
 */
export function DayEnd() {
  const client = useQueryClient();
  const toast = useToast();
  const [openingFloat, setOpeningFloat] = useState('');
  const [countedCash, setCountedCash] = useState('');
  const [notes, setNotes] = useState('');
  const [result, setResult] = useState<{ difference: number; zNo: number | null } | null>(null);

  const shift = useQuery({
    queryKey: ['shift', 'current'],
    queryFn: () => api.get<Shift | null>('/shifts/current'),
  });

  const summary = useQuery({
    queryKey: ['shift', 'x-report'],
    queryFn: () => api.get<Summary>('/shifts/x-report'),
    enabled: Boolean(shift.data),
    refetchInterval: 60_000,
  });

  const fail = (error: unknown) =>
    toast.show(error instanceof ApiError ? error.message : 'İşlem yapılamadı', 'error');

  const openShift = useMutation({
    mutationFn: () =>
      api.post('/shifts/open', { openingFloat: toKurus(decimalValue(openingFloat)) }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['shift'] });
      toast.show('Kasa açıldı', 'success');
      setOpeningFloat('');
    },
    onError: fail,
  });

  const closeShift = useMutation({
    mutationFn: (force: boolean) =>
      api.post<{ difference: number; shift: { zReportNo: number | null }; deviceError: string | null }>(
        '/shifts/close',
        {
          countedCash: toKurus(decimalValue(countedCash)),
          ...(notes ? { notes } : {}),
          force,
        },
      ),
    onSuccess: (data) => {
      void client.invalidateQueries({ queryKey: ['shift'] });
      setResult({ difference: data.difference, zNo: data.shift.zReportNo });
      if (data.deviceError) toast.show(`Z raporu alınamadı: ${data.deviceError}`, 'warn');
      else toast.show('Gün sonu alındı', 'success');
    },
    onError: fail,
  });

  if (!shift.data) {
    return (
      <div className="content">
        <div className="page-head">
          <h1>🌅 Gün Başı (Kasa Açılışı)</h1>
        </div>
        <div className="card" style={{ padding: 24, maxWidth: 500 }}>
          <p style={{ marginTop: 0, color: 'var(--text-muted)', fontSize: '1.05rem' }}>
            Satış yapabilmek ve sipariş alabilmek için sabah kasada bulunan başlangıç (açılış) parasını girip günü başlatın.
          </p>
          <div className="field" style={{ marginTop: 20 }}>
            <label htmlFor="float" style={{ fontWeight: 'bold' }}>Kasadaki Açılış Parası (TL)</label>
            <DecimalInput
              id="float"
              value={openingFloat}
              onChange={setOpeningFloat}
              placeholder="1000"
              suffix="₺"
            />
          </div>
          <button
            type="button"
            className="btn btn--send btn--block btn--lg"
            style={{ marginTop: 24, padding: '14px 20px', fontSize: '1.1rem' }}
            disabled={openShift.isPending}
            onClick={() => openShift.mutate()}
          >
            🚀 Günü Başlat (Kasayı Aç)
          </button>
        </div>
      </div>
    );
  }

  const totals = summary.data?.totals;
  const counted = countedCash.trim() ? toKurus(decimalValue(countedCash)) : null;
  const difference = counted !== null && totals ? counted - totals.expectedCash : null;

  return (
    <div className="content">
      <div className="page-head">
        <h1>Gün Sonu</h1>
        <span className="badge badge--navy">
          Kasa {new Date(shift.data.openedAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}'de acildi
        </span>
      </div>

      {shift.data.stale && (
        <div className="subscription-bar subscription-bar--danger" role="alert">
          ⚠️ Bu kasa{' '}
          {new Date(shift.data.openedAt).toLocaleString('tr-TR', {
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
          })}{' '}
          tarihinde açılmış ve kapatılmamış. Bugün satış yapılamaz: önce aşağıdan gün sonunu alın,
          sonra bugünün kasasını açın.
        </div>
      )}

      {totals && (
        <>
          <div className="stat-grid">
            <div className="stat">
              <div className="stat__label">Kasa Kazancı</div>
              <div className="stat__value">{formatTRY(totals.earnings ?? totals.salesTotal)}</div>
              <div className="stat__hint">
                Satış {formatTRY(totals.salesTotal)} · {totals.orderCount} adisyon ·{' '}
                {totals.storeSaleCount} magaza satisi
              </div>
              {((totals.onAccount ?? 0) !== 0 || (totals.collected ?? 0) !== 0) && (
                <div className="stat__hint">
                  Cariye yazılan −{formatTRY(totals.onAccount ?? 0)} · Cari tahsilat +
                  {formatTRY(totals.collected ?? 0)}
                </div>
              )}
            </div>
            <div className="stat">
              <div className="stat__label">Kasada Olması Gereken</div>
              <div className="stat__value">{formatTRY(totals.expectedCash)}</div>
              <div className="stat__hint">
                Acilis {formatTRY(totals.openingFloat)} + nakit {formatTRY(totals.cashSales)}
              </div>
            </div>
            <div className="stat">
              <div className="stat__label">İskonto + İkram</div>
              <div className="stat__value">{formatTRY(totals.discountTotal + totals.treatTotal)}</div>
              <div className="stat__hint">
                Iskonto {formatTRY(totals.discountTotal)} · ikram {formatTRY(totals.treatTotal)}
              </div>
            </div>
            <div className="stat">
              <div className="stat__label">Kasadan Gider</div>
              <div className="stat__value">{formatTRY(totals.expenses)}</div>
            </div>
          </div>

          <div className="section-title">Ödeme türüne göre</div>
          <table className="table" style={{ marginBottom: 18, maxWidth: 520 }}>
            <thead>
              <tr>
                <th>Tur</th>
                <th className="num">Adet</th>
                <th className="num">Tutar</th>
              </tr>
            </thead>
            <tbody>
              {(summary.data?.byMethod ?? []).map((row) => (
                <tr key={row.method}>
                  <td>{METHOD_LABEL[row.method] ?? row.method}</td>
                  <td className="num">{row.count}</td>
                  <td className="num">{formatTRY(row.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <div className="card" style={{ padding: 18, maxWidth: 460 }}>
        <div className="section-title">Kasa Sayımı</div>
        <div className="field">
          <label htmlFor="counted">Sayilan nakit (TL)</label>
          <DecimalInput id="counted" value={countedCash} onChange={setCountedCash} suffix="₺" />
        </div>

        {difference !== null && (
          <div
            className="totals__row"
            style={{ marginBottom: 12, color: difference === 0 ? 'var(--green)' : 'var(--red)' }}
          >
            <span>{difference === 0 ? 'Kasa tutuyor' : difference > 0 ? 'Fazla' : 'Eksik'}</span>
            <strong>{formatTRY(Math.abs(difference))}</strong>
          </div>
        )}

        <div className="field">
          <label htmlFor="notes">Not (isteğe bağlı)</label>
          <input
            id="notes"
            className="input"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </div>

        <button
          type="button"
          className="btn btn--accent btn--block btn--lg"
          disabled={counted === null || closeShift.isPending}
          onClick={() => closeShift.mutate(false)}
        >
          {closeShift.isPending ? 'Z raporu alınıyor...' : 'Gün Sonunu Al'}
        </button>

        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 0 }}>
          Açık adisyon varsa uyarı verilir. Yine de kapatmak isterseniz uyarıdan sonra
          tekrar deneyin.
        </p>
        <button
          type="button"
          className="btn btn--ghost btn--block"
          style={{ marginTop: 8 }}
          disabled={counted === null || closeShift.isPending}
          onClick={() => closeShift.mutate(true)}
        >
          Uyarıları geçerek kapat
        </button>
      </div>

      {result && (
        <div className="card" style={{ padding: 18, marginTop: 18, maxWidth: 460 }}>
          <div className="stat__label">Gün sonu alındı</div>
          <div className="stat__value">
            {result.difference === 0 ? 'Kasa tuttu' : formatTRY(Math.abs(result.difference))}
          </div>
          <div className="stat__hint">
            {result.zNo ? `Z raporu no: ${result.zNo}` : 'Z raporu cihazdan alınamadı'}
          </div>
        </div>
      )}
    </div>
  );
}
