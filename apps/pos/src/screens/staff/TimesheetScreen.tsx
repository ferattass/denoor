import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { formatTRY } from '@denoor/shared';
import { useToast } from '../../app/providers';
import { ApiError, api } from '../../lib/api';

interface Attendance {
  id: string;
  clockInAt: string;
  clockOutAt: string | null;
  status: string;
}

interface Timesheet {
  records: Array<{
    id: string;
    userName: string;
    clockInAt: string;
    clockOutAt: string | null;
    breakMinutes: number;
    status: string;
  }>;
  summary: Array<{
    userId: string;
    name: string;
    role: string;
    totalMinutes: number;
    totalHours: number;
    dayCount: number;
    laborCost?: number;
  }>;
  showsSalary: boolean;
}

const hoursText = (minutes: number) => `${Math.floor(minutes / 60)} sa ${minutes % 60} dk`;

export function TimesheetScreen() {
  const client = useQueryClient();
  const toast = useToast();

  const current = useQuery({
    queryKey: ['staff', 'current'],
    queryFn: () => api.get<Attendance | null>('/staff/me/current'),
  });

  const active = useQuery({
    queryKey: ['staff', 'active'],
    queryFn: () => api.get<Array<{ id: string; clockInAt: string; user: { name: string } }>>('/staff/active'),
    refetchInterval: 60_000,
  });

  const sheet = useQuery({
    queryKey: ['staff', 'timesheet'],
    queryFn: () => api.get<Timesheet>('/staff/timesheet'),
  });

  const refresh = () => {
    void client.invalidateQueries({ queryKey: ['staff'] });
  };

  const fail = (error: unknown) =>
    toast.show(error instanceof ApiError ? error.message : 'İşlem yapılamadı', 'error');

  const clockIn = useMutation({
    mutationFn: () => api.post('/staff/clock-in', {}),
    onSuccess: () => {
      refresh();
      toast.show('Mesai başladı', 'success');
    },
    onError: fail,
  });

  const clockOut = useMutation({
    mutationFn: () => api.post('/staff/clock-out', { breakMinutes: 0 }),
    onSuccess: () => {
      refresh();
      toast.show('Mesai bitti', 'success');
    },
    onError: fail,
  });

  const open = current.data;

  return (
    <div className="content">
      <div className="page-head">
        <h1>Puantaj</h1>
      </div>

      <div className="card" style={{ padding: 18, marginBottom: 18, maxWidth: 520 }}>
        {open ? (
          <>
            <div className="stat__label">Mesai devam ediyor</div>
            <div className="stat__value">
              {new Date(open.clockInAt).toLocaleTimeString('tr-TR', {
                hour: '2-digit',
                minute: '2-digit',
              })}
              <span style={{ fontSize: 14, fontWeight: 400, color: 'var(--text-muted)' }}>
                {' '}
                — {hoursText(Math.floor((Date.now() - new Date(open.clockInAt).getTime()) / 60_000))}
              </span>
            </div>
            <button
              type="button"
              className="btn btn--danger btn--block btn--lg"
              style={{ marginTop: 12 }}
              onClick={() => clockOut.mutate()}
            >
              Mesaiyi Bitir
            </button>
          </>
        ) : (
          <>
            <div className="stat__label">Mesai</div>
            <div className="stat__hint">Su an mesaide değilsiniz</div>
            <button
              type="button"
              className="btn btn--send btn--block btn--lg"
              style={{ marginTop: 12 }}
              onClick={() => clockIn.mutate()}
            >
              Mesai Baslat
            </button>
          </>
        )}
      </div>

      <div className="section-title">Su an içeride</div>
      <div className="chiprow" style={{ marginBottom: 18 }}>
        {(active.data ?? []).length === 0 && <span className="chip">Kimse yok</span>}
        {(active.data ?? []).map((item) => (
          <span key={item.id} className="chip">
            {item.user.name} ·{' '}
            {new Date(item.clockInAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
          </span>
        ))}
      </div>

      <div className="section-title">Bu ay</div>
      <table className="table" style={{ marginBottom: 18 }}>
        <thead>
          <tr>
            <th>Personel</th>
            <th className="num">Gün</th>
            <th className="num">Toplam</th>
            {sheet.data?.showsSalary && <th className="num">Maliyet</th>}
          </tr>
        </thead>
        <tbody>
          {(sheet.data?.summary ?? []).map((row) => (
            <tr key={row.userId}>
              <td>{row.name}</td>
              <td className="num">{row.dayCount}</td>
              <td className="num">{hoursText(row.totalMinutes)}</td>
              {sheet.data?.showsSalary && (
                <td className="num">{formatTRY(row.laborCost ?? 0)}</td>
              )}
            </tr>
          ))}
          {(sheet.data?.summary ?? []).length === 0 && (
            <tr>
              <td colSpan={4} style={{ color: 'var(--text-muted)' }}>
                Bu ay kayıt yok
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <div className="section-title">Son kayıtlar</div>
      <table className="table">
        <thead>
          <tr>
            <th>Personel</th>
            <th>Giriş</th>
            <th>Çıkış</th>
            <th>Durum</th>
          </tr>
        </thead>
        <tbody>
          {(sheet.data?.records ?? []).slice(0, 20).map((record) => (
            <tr key={record.id}>
              <td>{record.userName}</td>
              <td>{new Date(record.clockInAt).toLocaleString('tr-TR')}</td>
              <td>{record.clockOutAt ? new Date(record.clockOutAt).toLocaleString('tr-TR') : '—'}</td>
              <td>
                <span className={`badge ${record.status === 'OPEN' ? 'badge--new' : ''}`}>
                  {record.status === 'OPEN'
                    ? 'Devam'
                    : record.status === 'ADJUSTED'
                      ? 'Duzeltildi'
                      : 'Bitti'}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
