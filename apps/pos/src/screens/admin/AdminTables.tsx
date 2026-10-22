import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { formatTRY } from '@denoor/shared';
import { BarChart } from '../../components/BarChart';
import { Modal } from '../../components/Modal';
import { api } from '../../lib/api';

interface TableRow {
  tableId: string;
  tableName: string;
  areaName: string;
  visits: number;
  revenue: number;
  avgTicket: number;
  avgMinutes: number;
  maxMinutes: number;
  guests: number;
  perGuest: number;
  revenuePerHour: number;
}

interface StaffRow {
  userId: string;
  userName: string;
  orders: number;
  revenue: number;
  guests: number;
  avgTicket: number;
  discounts: number;
  treats: number;
  voidedLines: number;
  avgMinutes: number;
  givenAwayPercent: number;
}

interface HourRow {
  hour: number;
  orders: number;
  revenue: number;
  guests: number;
  avgMinutes: number;
}

interface TableReport {
  tables: TableRow[];
  staff: StaffRow[];
  hourly: HourRow[];
  totals: {
    tablesUsed: number;
    tablesIdle: number;
    visits: number;
    revenue: number;
    avgTicket: number;
    avgMinutes: number;
    turnsPerTable: number;
    busiestHour: number | null;
  };
}

interface Visit {
  id: string;
  code: string;
  openedAt: string;
  closedAt: string | null;
  minutes: number;
  guests: number;
  lineCount: number;
  total: number;
  discounts: number;
  treats: number;
  openedBy: string;
  closedBy: string | null;
}

type Period = 'today' | 'week' | 'month';

const PERIODS: Array<[Period, string]> = [
  ['today', 'Bugün'],
  ['week', 'Son 7 gün'],
  ['month', 'Son 30 gün'],
];

/** Secilen doneme gore tarih araligi — sunucu ayni ucu kullanir */
function rangeFor(period: Period): string {
  const to = new Date();
  const from = new Date();
  if (period === 'week') from.setDate(from.getDate() - 7);
  else if (period === 'month') from.setDate(from.getDate() - 30);
  else from.setHours(0, 0, 0, 0);
  return `from=${from.toISOString()}&to=${to.toISOString()}`;
}

const sure = (dk: number): string => (dk >= 60 ? `${Math.floor(dk / 60)}s ${dk % 60}dk` : `${dk} dk`);

/**
 * Masa raporu.
 *
 * Isletme sahibinin sorulari: hangi masa doluyor, ne kadar oturuluyor,
 * hangi masa saat basina ne kazandiriyor, garsonlar ne kadar iskonto
 * yapiyor. Ciro tek basina bunlari soylemez.
 */
export function AdminTables() {
  const [period, setPeriod] = useState<Period>('today');
  const [selected, setSelected] = useState<TableRow | null>(null);

  const report = useQuery({
    queryKey: ['reports', 'tables', period],
    queryFn: () => api.get<TableReport>(`/reports/tables?${rangeFor(period)}`),
  });

  const visits = useQuery({
    queryKey: ['reports', 'table-visits', selected?.tableId, period],
    queryFn: () =>
      api.get<Visit[]>(`/reports/tables/${selected!.tableId}/visits?${rangeFor(period)}`),
    enabled: selected !== null,
  });

  if (report.isLoading) {
    return <div className="content"><div className="empty">Yükleniyor...</div></div>;
  }

  const data = report.data;
  const totals = data?.totals;
  const kullanilan = (data?.tables ?? []).filter((row) => row.visits > 0);

  return (
    <div className="content">
      <div className="page-head">
        <h1>Masa Raporu</h1>
        <div className="chiprow">
          {PERIODS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`chip${period === value ? ' chip--active' : ''}`}
              onClick={() => setPeriod(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat">
          <div className="stat__label">Ortalama oturma</div>
          <div className="stat__value">{sure(totals?.avgMinutes ?? 0)}</div>
          <div className="stat__sub">Masa basi {totals?.turnsPerTable ?? 0} devir</div>
        </div>
        <div className="stat">
          <div className="stat__label">Ortalama hesap</div>
          <div className="stat__value">{formatTRY(totals?.avgTicket ?? 0)}</div>
          <div className="stat__sub">{totals?.visits ?? 0} oturma</div>
        </div>
        <div className="stat">
          <div className="stat__label">Kullanılan masa</div>
          <div className="stat__value">{totals?.tablesUsed ?? 0}</div>
          <div className="stat__sub">
            {(totals?.tablesIdle ?? 0) > 0 ? `${totals?.tablesIdle} masa hiç dolmadi` : 'hepsi doldu'}
          </div>
        </div>
        <div className="stat">
          <div className="stat__label">En yoğun saat</div>
          <div className="stat__value">
            {totals?.busiestHour !== null && totals?.busiestHour !== undefined
              ? `${String(totals.busiestHour).padStart(2, '0')}:00`
              : '—'}
          </div>
          <div className="stat__sub">Personel planlaması için</div>
        </div>
        <div className="stat">
          <div className="stat__label">Toplam ciro</div>
          <div className="stat__value">{formatTRY(totals?.revenue ?? 0)}</div>
          <div className="stat__sub">Masalı satışlar</div>
        </div>
      </div>

      <div className="section-title">Saat saat doluluk</div>
      <BarChart
        bars={(data?.hourly ?? []).map((row) => ({
          label: String(row.hour).padStart(2, '0'),
          value: row.revenue,
          hint: `${row.hour}:00 — ${row.orders} oturma, ort. ${row.avgMinutes} dk`,
        }))}
        format={formatTRY}
        emptyText="Bu aralikta masali satis yok"
      />

      <div className="section-title">
        Masalar
        <span className="section-title__note">masaya tıklayınca günün dökümü açılır</span>
      </div>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Masa</th>
              <th className="num">Oturma</th>
              <th className="num">Ort. süre</th>
              <th className="num">En uzun</th>
              <th className="num">Ort. hesap</th>
              <th className="num">Kişi başı</th>
              <th className="num">Saat başı ciro</th>
              <th className="num">Toplam</th>
            </tr>
          </thead>
          <tbody>
            {kullanilan.map((row) => (
              <tr
                key={row.tableId}
                onClick={() => setSelected(row)}
                style={{ cursor: 'pointer' }}
              >
                <td>
                  <strong>{row.tableName}</strong>
                  <div className="fleet-sub">{row.areaName}</div>
                </td>
                <td className="num">{row.visits}</td>
                <td className="num">{sure(row.avgMinutes)}</td>
                <td className="num muted">{sure(row.maxMinutes)}</td>
                <td className="num">{formatTRY(row.avgTicket)}</td>
                <td className="num muted">{formatTRY(row.perGuest)}</td>
                <td className="num strong">{formatTRY(row.revenuePerHour)}</td>
                <td className="num">{formatTRY(row.revenue)}</td>
              </tr>
            ))}
            {kullanilan.length === 0 && (
              <tr><td colSpan={8} className="muted">Bu aralıkta masalı satış yok</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="section-title">Personel</div>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Kişi</th>
              <th className="num">Adisyon</th>
              <th className="num">Ciro</th>
              <th className="num">Ort. hesap</th>
              <th className="num">Ort. süre</th>
              <th className="num">İskonto + ikram</th>
              <th className="num">İptal kalem</th>
            </tr>
          </thead>
          <tbody>
            {(data?.staff ?? []).map((row) => (
              <tr key={row.userId}>
                <td><strong>{row.userName}</strong></td>
                <td className="num">{row.orders}</td>
                <td className="num">{formatTRY(row.revenue)}</td>
                <td className="num">{formatTRY(row.avgTicket)}</td>
                <td className="num muted">{sure(row.avgMinutes)}</td>
                <td className="num">
                  {formatTRY(row.discounts + row.treats)}
                  {row.givenAwayPercent > 0 && (
                    <span className={row.givenAwayPercent >= 10 ? ' warn-text' : ' muted'}>
                      {' '}%{row.givenAwayPercent}
                    </span>
                  )}
                </td>
                <td className="num">{row.voidedLines > 0 ? row.voidedLines : '—'}</td>
              </tr>
            ))}
            {(data?.staff ?? []).length === 0 && (
              <tr><td colSpan={7} className="muted">Bu aralıkta kapanmış adisyon yok</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <Modal
          title={`${selected.areaName} / ${selected.tableName} — ${PERIODS.find(([p]) => p === period)?.[1]}`}
          onClose={() => setSelected(null)}
        >
          <table className="table">
            <thead>
              <tr>
                <th>Acilis</th>
                <th className="num">Süre</th>
                <th className="num">Kişi</th>
                <th className="num">Kalem</th>
                <th className="num">Tutar</th>
                <th>Kapatan</th>
              </tr>
            </thead>
            <tbody>
              {(visits.data ?? []).map((visit) => (
                <tr key={visit.id}>
                  <td>
                    {new Date(visit.openedAt).toLocaleString('tr-TR', {
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="num">{sure(visit.minutes)}</td>
                  <td className="num">{visit.guests}</td>
                  <td className="num">{visit.lineCount}</td>
                  <td className="num">{formatTRY(visit.total)}</td>
                  <td>{visit.closedBy ?? '—'}</td>
                </tr>
              ))}
              {(visits.data ?? []).length === 0 && (
                <tr><td colSpan={6} className="muted">Kayıt yok</td></tr>
              )}
            </tbody>
          </table>
        </Modal>
      )}
    </div>
  );
}
