import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { formatTRY } from '@denoor/shared';
import { api } from '../../lib/api';

interface OpenTableLine {
  id: string;
  name: string;
  quantity: number;
  gross: number;
  isTreat: boolean;
  status: 'NEW' | 'SENT' | 'READY' | 'SERVED' | 'VOID';
  note: string | null;
}

interface OpenTable {
  id: string;
  code: string;
  tableName: string | null;
  areaName: string | null;
  outletName: string;
  takeaway: boolean;
  guestCount: number;
  openedBy: string;
  openedAt: string;
  billRequestedAt: string | null;
  total: number;
  paid: number;
  due: number;
  lines: OpenTableLine[];
}

const durum: Record<OpenTableLine['status'], { text: string; color: string }> = {
  NEW: { text: 'iletilmedi', color: 'var(--text-muted)' },
  SENT: { text: 'mutfakta', color: 'var(--orange-dark)' },
  READY: { text: 'hazır', color: 'var(--green-mid)' },
  SERVED: { text: 'servis edildi', color: 'var(--text-muted)' },
  VOID: { text: 'iptal', color: 'var(--red)' },
};

const adet = (value: number) => value.toLocaleString('tr-TR', { maximumFractionDigits: 3 });

function sure(iso: string): string {
  const dk = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (dk < 60) return `${dk} dk`;
  return `${Math.floor(dk / 60)} sa ${dk % 60} dk`;
}

/**
 * Masalarda SU AN ne var — isletme sahibinin canli bakisi.
 *
 * Acik her adisyon bir kart: masa, kac dakikadir oturuluyor, kim acti,
 * tutar/odenen/kalan ve kalemler (mutfakta mi, servis edildi mi, ikram mi).
 * Sunucu olaylariyla tazelenir; baglanti koparsa 20 sn'de bir yeniden ceker.
 */
export function OpenTablesLive() {
  const [acik, setAcik] = useState<Record<string, boolean>>({});
  const query = useQuery({
    queryKey: ['reports', 'open-tables'],
    queryFn: () => api.get<OpenTable[]>('/reports/open-tables'),
    refetchInterval: 20_000,
  });

  const rows = query.data ?? [];
  const toplam = rows.reduce((sum, row) => sum + row.total, 0);
  const birdenFazlaBirim = new Set(rows.map((row) => row.outletName)).size > 1;

  return (
    <div className="card card__body">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
        <p className="section-title" style={{ margin: 0 }}>
          Masalarda şu an
        </p>
        {rows.length > 0 && (
          <span style={{ color: 'var(--text-muted)' }}>
            {rows.length} açık adisyon · <b style={{ color: 'var(--text)' }}>{formatTRY(toplam)}</b>
          </span>
        )}
      </div>

      {query.isLoading ? (
        <div className="empty">Yükleniyor...</div>
      ) : query.isError ? (
        <div className="empty">Masalar alınamadı</div>
      ) : rows.length === 0 ? (
        <div className="empty">Şu an açık masa yok</div>
      ) : (
        <div style={{ display: 'grid', gap: 8, marginTop: 10 }}>
          {rows.map((row) => {
            const goster = acik[row.id] ?? true;
            const ad = row.takeaway
              ? 'Paket'
              : `${row.areaName ? `${row.areaName} · ` : ''}${row.tableName ?? 'Masasız'}`;
            const mutfakta = row.lines.filter((line) => line.status === 'SENT').length;
            return (
              <div
                key={row.id}
                style={{ border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}
              >
                <button
                  type="button"
                  onClick={() => setAcik((prev) => ({ ...prev, [row.id]: !goster }))}
                  style={{
                    all: 'unset',
                    boxSizing: 'border-box',
                    cursor: 'pointer',
                    display: 'flex',
                    width: '100%',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '10px 12px',
                    flexWrap: 'wrap',
                  }}
                >
                  <span>
                    <b>{ad}</b>
                    <span style={{ color: 'var(--text-muted)' }}>
                      {birdenFazlaBirim ? ` · ${row.outletName}` : ''} · {sure(row.openedAt)} · {row.guestCount} kişi ·{' '}
                      {row.openedBy}
                    </span>
                    {row.billRequestedAt && (
                      <span className="badge" style={{ marginLeft: 6, color: 'var(--orange-dark)' }}>
                        hesap istendi
                      </span>
                    )}
                    {mutfakta > 0 && (
                      <span style={{ marginLeft: 6, color: 'var(--orange-dark)' }}>· {mutfakta} kalem mutfakta</span>
                    )}
                  </span>
                  <span className="num">
                    <b>{formatTRY(row.total)}</b>
                    {row.paid > 0 && (
                      <span style={{ color: 'var(--text-muted)' }}> · kalan {formatTRY(row.due)}</span>
                    )}{' '}
                    {goster ? '▾' : '▸'}
                  </span>
                </button>

                {goster && (
                  <div style={{ padding: '0 12px 10px' }}>
                    {row.lines.length === 0 ? (
                      <div style={{ color: 'var(--text-muted)' }}>Henüz kalem girilmedi</div>
                    ) : (
                      row.lines.map((line) => (
                        <div className="kv" key={line.id}>
                          <span>
                            {adet(line.quantity)} × {line.name}
                            <span style={{ color: durum[line.status].color }}> · {durum[line.status].text}</span>
                            {line.isTreat && <span style={{ color: 'var(--orange-dark)' }}> · ikram</span>}
                            {line.note && <span style={{ color: 'var(--text-muted)' }}> · {line.note}</span>}
                          </span>
                          <span className="num">{line.isTreat ? '—' : formatTRY(line.gross)}</span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
