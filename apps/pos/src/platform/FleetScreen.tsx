import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatTRY } from '@denoor/shared';
import {
  PLAN_LABEL,
  STATUS_LABEL,
  platformApi,
  type FleetOverview,
  type FleetRow,
  type TenantStatus,
} from './platformApi';

type SortKey = 'name' | 'today' | 'trend' | 'risk';

const STATUS_TONE: Record<TenantStatus, string> = {
  ACTIVE: 'ok',
  TRIAL: 'info',
  PAST_DUE: 'warn',
  SUSPENDED: 'bad',
  CANCELLED: 'muted',
};

/** "3 gun once" · "az once" — son gorulme icin */
function since(value: string | null): string {
  if (!value) return 'hiç';
  const minutes = Math.floor((Date.now() - new Date(value).getTime()) / 60000);
  if (minutes < 2) return 'az önce';
  if (minutes < 60) return `${minutes} dk önce`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} saat önce`;
  const days = Math.floor(hours / 24);
  return `${days} gün önce`;
}

function daysLeft(value: string | null): number | null {
  if (!value) return null;
  return Math.ceil((new Date(value).getTime() - Date.now()) / 86_400_000);
}

/**
 * Bir kafenin ne kadar ACIL ilgi istedigi.
 *
 * Olcut "kotu durumda mi" degil, "bugun bir sey yapmam gerekiyor mu".
 * Bu yuzden kilitli kafe listenin basinda durmaz: onun isi bitmistir,
 * karar zaten verilmistir. Basta duracak olanlar tahsilat, yenileme ve
 * "calisiyor gorunuyor ama satis yok" durumlaridir.
 */
function riskScore(row: FleetRow): number {
  // Kapanmis isler listenin ustunu isgal etmesin.
  if (row.status === 'CANCELLED') return -20;
  if (row.status === 'SUSPENDED') return -10;

  let score = 0;
  if (row.status === 'PAST_DUE') score += 90;

  // Aktif ama bugun tek satis yok — arizadan da olabilir, isin durmasindan da.
  if (row.silent) score += 70;

  const left = daysLeft(row.currentPeriodEnd ?? row.trialEndsAt);
  if (left !== null && left <= 3) score += 50;
  else if (left !== null && left <= 7) score += 30;

  // Denemenin bitisi yaklasiyorsa satis firsatidir.
  if (row.status === 'TRIAL' && left !== null && left <= 5) score += 20;

  if (row.trend !== null && row.trend <= -40) score += 35;
  else if (row.trend !== null && row.trend <= -20) score += 15;

  if (row.activeDevices === 0) score += 25;
  if (row.criticalStock > 0) score += Math.min(15, row.criticalStock * 3);

  return score;
}

function Trend({ value }: { value: number | null }) {
  if (value === null) return <span className="fleet-trend fleet-trend--none">—</span>;
  const tone = value >= 10 ? 'up' : value <= -20 ? 'down' : 'flat';
  const arrow = value >= 10 ? '▲' : value <= -20 ? '▼' : '▬';
  return (
    <span className={`fleet-trend fleet-trend--${tone}`}>
      {arrow} %{Math.abs(value)}
    </span>
  );
}

export function FleetScreen() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<TenantStatus | 'ALL'>('ALL');
  const [sort, setSort] = useState<SortKey>('risk');

  const fleet = useQuery({
    queryKey: ['platform', 'fleet'],
    queryFn: () => platformApi.get<FleetOverview>('/fleet'),
    refetchInterval: 60_000,
  });

  const rows = useMemo(() => {
    const all = fleet.data?.rows ?? [];
    const term = search.trim().toLowerCase();
    const filtered = all.filter((row) => {
      if (status !== 'ALL' && row.status !== status) return false;
      if (!term) return true;
      return (
        row.name.toLowerCase().includes(term) ||
        row.slug.toLowerCase().includes(term) ||
        (row.city ?? '').toLowerCase().includes(term)
      );
    });

    return [...filtered].sort((a, b) => {
      switch (sort) {
        case 'name':
          return a.name.localeCompare(b.name, 'tr');
        case 'today':
          return b.today - a.today;
        case 'trend':
          return (a.trend ?? 0) - (b.trend ?? 0);
        default:
          return riskScore(b) - riskScore(a) || b.today - a.today;
      }
    });
  }, [fleet.data, search, status, sort]);

  const summary = fleet.data?.summary;
  const alerts = summary?.alerts;
  const alertCount =
    (alerts?.silent.length ?? 0) + (alerts?.expiring.length ?? 0) + (alerts?.pastDue.length ?? 0);

  if (fleet.isLoading) {
    return <div className="content"><div className="empty">Yükleniyor...</div></div>;
  }

  if (fleet.isError) {
    return (
      <div className="content">
        <div className="empty">Filo bilgisi alınamadı. Sayfayı yenileyin.</div>
      </div>
    );
  }

  return (
    <div className="content">
      <div className="page-head">
        <h1>Isletmeler</h1>
        <Link to="/platform/yeni" className="btn btn--primary">+ Yeni kafe</Link>
      </div>

      {/* Ust serit: once "kac kafe var ve kaci sorunlu", sonra para */}
      <div className="stat-grid">
        <div className="stat">
          <div className="stat__label">Kafe</div>
          <div className="stat__value">{summary?.tenants.total ?? 0}</div>
          <div className="stat__hint">
            {summary?.tenants.active ?? 0} aktif · {summary?.tenants.trial ?? 0} deneme
          </div>
        </div>
        <div className="stat">
          <div className="stat__label">Bugün toplam ciro</div>
          <div className="stat__value">{formatTRY(summary?.revenue.today ?? 0)}</div>
          <div className="stat__hint">Dun {formatTRY(summary?.revenue.yesterday ?? 0)}</div>
        </div>
        <div className="stat">
          <div className="stat__label">Son 30 gün</div>
          <div className="stat__value">{formatTRY(summary?.revenue.last30 ?? 0)}</div>
          <div className="stat__hint">Bütün kafeler</div>
        </div>
        <div className="stat">
          <div className="stat__label">Aylık gelirimiz</div>
          <div className="stat__value">{formatTRY(summary?.mrr ?? 0)}</div>
          <div className="stat__hint">Odeyen {summary?.tenants.active ?? 0} kafe</div>
        </div>
        <div className={`stat${alertCount > 0 ? ' stat--alert' : ''}`}>
          <div className="stat__label">İlgi bekleyen</div>
          <div className="stat__value">{alertCount}</div>
          <div className="stat__hint">
            {alerts?.pastDue.length ?? 0} tahsilat · {alerts?.silent.length ?? 0} satis yok ·{' '}
            {alerts?.expiring.length ?? 0} yenileme
          </div>
        </div>
      </div>

      {alertCount > 0 && (
        <div className="fleet-alerts">
          {(alerts?.pastDue.length ?? 0) > 0 && (
            <div className="fleet-alert fleet-alert--warn">
              <strong>Ödemesi gecikmiş:</strong>{' '}
              {alerts?.pastDue.map((item) => item.name).join(', ')}
            </div>
          )}
          {(alerts?.expiring.length ?? 0) > 0 && (
            <div className="fleet-alert fleet-alert--info">
              <strong>Aboneliği bu hafta bitiyor:</strong>{' '}
              {alerts?.expiring
                .map((item) => `${item.name} (${daysLeft(item.endsAt)} gün)`)
                .join(', ')}
            </div>
          )}
          {(alerts?.silent.length ?? 0) > 0 && (
            <div className="fleet-alert fleet-alert--danger">
              <strong>Bugün hiç satış yok:</strong> {alerts?.silent.join(', ')}
            </div>
          )}
        </div>
      )}

      <div className="fleet-toolbar">
        <input
          className="input"
          placeholder="Kafe, sehir ara..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <div className="chiprow">
          {([
            ['ALL', 'Hepsi'],
            ['ACTIVE', 'Aktif'],
            ['TRIAL', 'Deneme'],
            ['PAST_DUE', 'Gecikmis'],
            ['SUSPENDED', 'Kilitli'],
          ] as Array<[TenantStatus | 'ALL', string]>).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={`chip${status === value ? ' chip--active' : ''}`}
              onClick={() => setStatus(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <select
          className="input input--select"
          value={sort}
          onChange={(event) => setSort(event.target.value as SortKey)}
        >
          <option value="risk">Önce ilgi bekleyenler</option>
          <option value="today">Bugünün cirosu</option>
          <option value="trend">En çok düşenler</option>
          <option value="name">İsme göre</option>
        </select>
      </div>

      <div className="table-wrap">
        <table className="table table--fleet">
          <thead>
            <tr>
              <th>Kafe</th>
              <th>Durum</th>
              <th className="num">Bugün</th>
              <th className="num">Dun</th>
              <th className="num">7 gün ort.</th>
              <th>Egilim</th>
              <th className="num">Adisyon</th>
              <th>Durum bilgisi</th>
              <th>Abonelik</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const left = daysLeft(row.currentPeriodEnd ?? row.trialEndsAt);
              return (
                <tr key={row.id} className={row.silent ? 'row--silent' : undefined}>
                  <td>
                    <Link to={`/platform/kafe/${row.id}`} className="fleet-name">
                      {row.name}
                    </Link>
                    <div className="fleet-sub">
                      {row.city ?? 'şehir yok'} · {PLAN_LABEL[row.plan]}
                    </div>
                  </td>
                  <td>
                    <span className={`badge badge--${STATUS_TONE[row.status]}`}>
                      {STATUS_LABEL[row.status]}
                    </span>
                  </td>
                  <td className="num strong">{formatTRY(row.today)}</td>
                  <td className="num muted">{formatTRY(row.yesterday)}</td>
                  <td className="num muted">{formatTRY(row.avg7)}</td>
                  <td><Trend value={row.trend} /></td>
                  <td className="num">{row.orders}</td>
                  <td>
                    <div className="fleet-flags">
                      {row.openOrders > 0 && <span className="flag">{row.openOrders} acik adisyon</span>}
                      {row.criticalStock > 0 && (
                        <span className="flag flag--warn">{row.criticalStock} kritik stok</span>
                      )}
                      {row.activeDevices === 0 ? (
                        <span className="flag flag--bad">cihaz yok</span>
                      ) : (
                        <span className="flag flag--muted">{row.activeDevices} cihaz</span>
                      )}
                      <span className="flag flag--muted">gorulme: {since(row.lastSeenAt)}</span>
                    </div>
                  </td>
                  <td>
                    {left === null ? (
                      <span className="muted">—</span>
                    ) : (
                      <span className={left <= 7 ? 'strong warn-text' : undefined}>
                        {left < 0 ? `${Math.abs(left)} gün geçti` : `${left} gün`}
                      </span>
                    )}
                    <div className="fleet-sub">{formatTRY(row.monthlyFee)}/ay</div>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={9} className="muted">
                  Bu filtreye uyan kafe yok.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
