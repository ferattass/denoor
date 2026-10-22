import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Permission, formatTRY } from '@denoor/shared';
import { useAuth, useToast } from '../../app/providers';
import { RangeFilter, useRange } from '../../components/RangeFilter';
import { ApiError, api } from '../../lib/api';
import type { FiscalDocumentRow, OkcStatus, PendingDocumentRow } from '../../lib/types';

/**
 * Mali belgeler.
 *
 * Bir satisin parasi alinip fisi kesilememis olabilir (cihaz cevap vermedi,
 * kagit bitti, internet gitti). Bu ekran o belgeleri gorunur kilar ve cihaza
 * "bu referansla belge kestin mi?" diye sordurur — cift fis kesmeden.
 */
const STATE_LABEL: Record<string, string> = {
  PENDING: 'Sirada',
  IN_PROGRESS: 'Cihazda',
  COMPLETED: 'Kesildi',
  FAILED: 'Basarisiz',
  OFFLINE: 'Fişi bekliyor',
};

const STATE_BADGE: Record<string, string> = {
  COMPLETED: 'badge--navy',
  FAILED: 'badge--danger',
  OFFLINE: 'badge--warn',
  IN_PROGRESS: 'badge--warn',
  PENDING: 'badge--new',
};

const FILTERS = ['hepsi', 'COMPLETED', 'OFFLINE', 'FAILED'] as const;

const METHOD_LABEL: Record<string, string> = {
  CASH: 'Nakit',
  CARD: 'Kart',
  MEAL_CARD: 'Yemek Kartı',
  TRANSFER: 'Havale',
  TREAT: 'İkram',
  ACCOUNT: 'Cari',
};

/**
 * Belgenin parasi nasil alindi.
 *
 * Bolunmus odemede her yontem bir kez yazilir ("Nakit + Kart"); iade
 * belgesinde paranin geri verildigi yontem gosterilir.
 */
function odemeYontemi(row: FiscalDocumentRow): { text: string; detail: string } {
  const parts = row.payments.length > 0 ? row.payments : row.refunds;
  if (parts.length === 0) return { text: '—', detail: '' };
  const methods = [...new Set(parts.map((part) => part.method))];
  return {
    text: methods.map((method) => METHOD_LABEL[method] ?? method).join(' + '),
    detail: parts
      .map((part) => `${METHOD_LABEL[part.method] ?? part.method}: ${formatTRY(Math.abs(part.amount))}`)
      .join(', '),
  };
}

export function AdminFiscal() {
  const { can } = useAuth();
  const toast = useToast();
  const client = useQueryClient();
  const { preset, range, choose, edit, query } = useRange('ay');
  const [state, setState] = useState<(typeof FILTERS)[number]>('hepsi');

  const okc = useQuery({
    queryKey: ['okc', 'status'],
    queryFn: () => api.get<OkcStatus>('/okc/status'),
    refetchInterval: 60_000,
  });

  const pending = useQuery({
    queryKey: ['payments', 'pending'],
    queryFn: () => api.get<PendingDocumentRow[]>('/payments/pending'),
    refetchInterval: 60_000,
  });

  const documents = useQuery({
    queryKey: ['reports', 'fiscal-documents', query],
    queryFn: () => api.get<FiscalDocumentRow[]>(`/reports/fiscal-documents?${query}`),
  });

  const resolve = useMutation({
    mutationFn: () => api.post<{ checked: number; recovered: number }>('/payments/resolve-pending'),
    onSuccess: (result) => {
      void client.invalidateQueries({ queryKey: ['payments', 'pending'] });
      void client.invalidateQueries({ queryKey: ['reports'] });
      toast.show(
        result.checked === 0
          ? 'Askıda belge yok'
          : `${result.checked} belge soruldu, ${result.recovered} tanesi cozuldu`,
        result.recovered > 0 || result.checked === 0 ? 'success' : 'warn',
      );
    },
    onError: (error) =>
      toast.show(error instanceof ApiError ? error.message : 'Cihaza sorulamadı', 'error'),
  });

  const rows = (documents.data ?? []).filter((row) => state === 'hepsi' || row.state === state);
  const notPrinted = (documents.data ?? []).filter((row) => row.state !== 'COMPLETED');

  return (
    <div className="content">
      <div className="page-head">
        <h1>Mali Belgeler</h1>
        <span className={`badge ${okc.data?.online ? 'badge--navy' : 'badge--danger'}`}>
          Yazarkasa: {okc.data?.online ? (okc.data.paperOk ? 'hazır' : 'kâğıt bitti') : 'çevrimdışı'}
        </span>

        {can(Permission.REPORT_Z) && (
          <button
            type="button"
            className="btn btn--primary"
            style={{ marginLeft: 'auto' }}
            disabled={resolve.isPending}
            onClick={() => resolve.mutate()}
          >
            Askıdakileri çöz
          </button>
        )}
      </div>

      {(pending.data ?? []).length > 0 && (
        <div className="card card__body" style={{ marginBottom: 18, borderColor: 'var(--orange)' }}>
          <p className="section-title">Fisi bekleyen tahsilatlar ({pending.data?.length})</p>
          <table className="table">
            <thead>
              <tr>
                <th>Zaman</th>
                <th>Adisyon</th>
                <th>Durum</th>
                <th>Alan</th>
                <th className="num">Tutar</th>
              </tr>
            </thead>
            <tbody>
              {(pending.data ?? []).map((row) => (
                <tr key={row.id}>
                  <td>{new Date(row.createdAt).toLocaleString('tr-TR')}</td>
                  <td>{row.order?.code ?? '—'}</td>
                  <td>
                    <span className={`badge ${STATE_BADGE[row.state] ?? 'badge--warn'}`}>
                      {STATE_LABEL[row.state] ?? row.state}
                    </span>
                  </td>
                  <td>{row.createdBy.name}</td>
                  <td className="num">{formatTRY(row.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 0 }}>
            Para alindi, mali fis kesilmedi. Cihaz hazir oldugunda "Askidakileri coz" ile
            cihaza sorulur; belge cihazda varsa iki kere fis kesilmez.
          </p>
        </div>
      )}

      <RangeFilter preset={preset} range={range} onChoose={choose} onEdit={edit} />

      <div className="stat-grid">
        <div className="stat">
          <div className="stat__label">Belge sayısı</div>
          <div className="stat__value">{(documents.data ?? []).length}</div>
          <div className="stat__hint">{notPrinted.length} tanesi kesilmemis</div>
        </div>
        <div className="stat">
          <div className="stat__label">Belgelenen tutar</div>
          <div className="stat__value">
            {formatTRY(
              (documents.data ?? [])
                .filter((row) => row.state === 'COMPLETED')
                .reduce((sum, row) => sum + row.total, 0),
            )}
          </div>
          <div className="stat__hint">Yalnızca kesilmiş fişler</div>
        </div>
        <div className="stat">
          <div className="stat__label">Son Z no</div>
          <div className="stat__value">{okc.data?.lastZNo ?? '—'}</div>
          <div className="stat__hint">{okc.data?.device?.serialNumber ?? 'cihaz bilgisi yok'}</div>
        </div>
      </div>

      <div className="filters">
        {FILTERS.map((value) => (
          <button
            key={value}
            type="button"
            className={`chip${state === value ? ' chip--active' : ''}`}
            onClick={() => setState(value)}
          >
            {value === 'hepsi' ? 'Hepsi' : STATE_LABEL[value]}
          </button>
        ))}
      </div>

      <table className="table">
        <thead>
          <tr>
            <th>Zaman</th>
            <th>Fiş No</th>
            <th>Z</th>
            <th>Kaynak</th>
            <th>Durum</th>
            <th>Kesen</th>
            <th>Ödeme</th>
            <th className="num">Tutar</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const odeme = odemeYontemi(row);
            return (
              <tr key={row.id}>
                <td>{new Date(row.createdAt).toLocaleString('tr-TR')}</td>
                <td className="mono">{row.receiptNo ?? '—'}</td>
                <td className="num">{row.zNo ?? '—'}</td>
                <td>{row.order?.code ?? row.storeSale?.code ?? '—'}</td>
                <td>
                  <span className={`badge ${STATE_BADGE[row.state] ?? 'badge--new'}`}>
                    {STATE_LABEL[row.state] ?? row.state}
                  </span>
                  {row.error && (
                    <div style={{ fontSize: 11, color: 'var(--red)' }} title={row.error}>
                      {row.error.slice(0, 60)}
                    </div>
                  )}
                </td>
                <td>{row.createdBy.name}</td>
                <td style={{ whiteSpace: 'nowrap' }} title={odeme.detail}>
                  {odeme.text}
                </td>
                <td className="num">{formatTRY(row.total)}</td>
              </tr>
            );
          })}
          {rows.length === 0 && (
            <tr>
              <td colSpan={8} style={{ color: 'var(--text-muted)' }}>
                Bu aralıkta belge yok
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
