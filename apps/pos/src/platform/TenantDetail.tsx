import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { formatTRY } from '@denoor/shared';
import { BarChart } from '../components/BarChart';
import { Modal } from '../components/Modal';
import { TenantInside } from './TenantInside';
import {
  PLAN_LABEL,
  STATUS_LABEL,
  platformApi,
  type TenantDetailData,
} from './platformApi';

const EVENT_LABEL: Record<string, string> = {
  CREATED: 'Acildi',
  TRIAL_STARTED: 'Deneme başladı',
  ACTIVATED: 'Aktiflestirildi',
  RENEWED: 'Yenilendi',
  PAYMENT_RECEIVED: 'Ödeme alındı',
  PAYMENT_MISSED: 'Ödeme gecikti',
  PLAN_CHANGED: 'Paket değişti',
  SUSPENDED: 'Kilitlendi',
  RESUMED: 'Kilit açıldı',
  CANCELLED: 'Ayrildi',
  NOTE: 'Not',
};

const gun = (value: string): string =>
  new Date(value).toLocaleDateString('tr-TR', { day: '2-digit', month: 'short' });

export function TenantDetail() {
  const { id = '' } = useParams();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'özet' | 'ici'>('özet');
  const [renewOpen, setRenewOpen] = useState(false);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [months, setMonths] = useState(1);
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');

  const detail = useQuery({
    queryKey: ['platform', 'tenant', id],
    queryFn: () => platformApi.get<TenantDetailData>(`/tenants/${id}`),
    enabled: id.length > 0,
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['platform', 'tenant', id] });
    void queryClient.invalidateQueries({ queryKey: ['platform', 'fleet'] });
  };

  const renew = useMutation({
    mutationFn: () =>
      platformApi.post(`/tenants/${id}/renew`, {
        months,
        ...(amount ? { amount: Math.round(Number(amount.replace(',', '.')) * 100) } : {}),
      }),
    onSuccess: () => {
      setRenewOpen(false);
      setAmount('');
      refresh();
    },
  });

  const suspend = useMutation({
    mutationFn: () => platformApi.post(`/tenants/${id}/suspend`, { reason }),
    onSuccess: () => {
      setSuspendOpen(false);
      setReason('');
      refresh();
    },
  });

  const resume = useMutation({
    mutationFn: () => platformApi.post(`/tenants/${id}/resume`),
    onSuccess: refresh,
  });

  if (detail.isLoading) return <div className="content"><div className="empty">Yükleniyor...</div></div>;
  if (!detail.data) return <div className="content"><div className="empty">İşletme bulunamadı.</div></div>;

  const { tenant, metrics, events, counts } = detail.data;
  const son30 = metrics.reduce(
    (acc, m) => ({
      revenue: acc.revenue + m.revenue,
      profit: acc.profit + m.profit,
      orders: acc.orders + m.orderCount + m.storeSaleCount,
      labor: acc.labor + m.laborCost,
      material: acc.material + m.materialCost,
      cashDiff: acc.cashDiff + m.cashDiff,
    }),
    { revenue: 0, profit: 0, orders: 0, labor: 0, material: 0, cashDiff: 0 },
  );
  const ortalamaFis = son30.orders > 0 ? Math.round(son30.revenue / son30.orders) : 0;

  return (
    <div className="content">
      <div className="page-head">
        <div>
          <Link to="/platform" className="backlink">← Bütün kafeler</Link>
          <h1>{tenant.name}</h1>
          <div className="fleet-sub">
            {tenant.city ?? 'şehir yok'} · {PLAN_LABEL[tenant.plan]} · {tenant.slug}
          </div>
        </div>
        <div className="row-actions">
          <button type="button" className="btn btn--primary" onClick={() => setRenewOpen(true)}>
            Odeme al / uzat
          </button>
          {tenant.status === 'SUSPENDED' ? (
            <button
              type="button"
              className="btn"
              onClick={() => resume.mutate()}
              disabled={resume.isPending}
            >
              Kilidi ac
            </button>
          ) : (
            <button type="button" className="btn btn--danger" onClick={() => setSuspendOpen(true)}>
              Kilitle
            </button>
          )}
        </div>
      </div>

      <div className="tabs">
        <button
          type="button"
          className={`tab${tab === 'özet' ? ' tab--active' : ''}`}
          onClick={() => setTab('özet')}
        >
          Özet ve abonelik
        </button>
        <button
          type="button"
          className={`tab${tab === 'ici' ? ' tab--active' : ''}`}
          onClick={() => setTab('ici')}
        >
          Birimler, personel, cihazlar
        </button>
      </div>

      {tab === 'ici' && <TenantInside tenantId={tenant.id} />}

      {tab === 'özet' && (
      <>
      <div className="stat-grid">
        <div className="stat">
          <div className="stat__label">Durum</div>
          <div className="stat__value stat__value--sm">{STATUS_LABEL[tenant.status]}</div>
          <div className="stat__hint">
            {tenant.currentPeriodEnd
              ? `Bitiş ${new Date(tenant.currentPeriodEnd).toLocaleDateString('tr-TR')}`
              : tenant.trialEndsAt
                ? `Deneme ${new Date(tenant.trialEndsAt).toLocaleDateString('tr-TR')}`
                : 'Dönem yok'}
          </div>
        </div>
        <div className="stat">
          <div className="stat__label">30 gün ciro</div>
          <div className="stat__value">{formatTRY(son30.revenue)}</div>
          <div className="stat__hint">{son30.orders} satis · ort. {formatTRY(ortalamaFis)}</div>
        </div>
        <div className="stat">
          <div className="stat__label">30 gün kâr</div>
          <div className="stat__value">{formatTRY(son30.profit)}</div>
          <div className="stat__hint">Malzeme {formatTRY(son30.material)}</div>
        </div>
        <div className="stat">
          <div className="stat__label">Personel maliyeti</div>
          <div className="stat__value">{formatTRY(son30.labor)}</div>
          <div className="stat__hint">
            {son30.revenue > 0 ? `ciro icinde %${Math.round((son30.labor / son30.revenue) * 100)}` : '—'}
          </div>
        </div>
        <div className={`stat${son30.cashDiff < 0 ? ' stat--alert' : ''}`}>
          <div className="stat__label">Kasa farkı</div>
          <div className="stat__value">{formatTRY(son30.cashDiff)}</div>
          <div className="stat__hint">30 gün toplamı</div>
        </div>
        <div className="stat">
          <div className="stat__label">Kurulum</div>
          <div className="stat__value stat__value--sm">{counts.devices} cihaz</div>
          <div className="stat__hint">
            {counts.users} kullanici · {counts.products} urun · {counts.openOrders} acik adisyon
          </div>
        </div>
      </div>

      <div className="section-title">Son 30 gün cirosu</div>
      <BarChart
        bars={metrics.map((m) => ({
          label: gun(m.day),
          value: m.revenue,
          hint: `${gun(m.day)}: ${formatTRY(m.revenue)} · ${m.orderCount + m.storeSaleCount} satış`,
        }))}
        format={formatTRY}
        variant="chart--dense"
        emptyText="Bu kafe icin henuz gunluk ozet uretilmedi (gece 03:15'te hesaplanir)."
      />

      <div className="section-title">Abonelik geçmişi</div>
      <table className="table">
        <thead>
          <tr>
            <th>Tarih</th>
            <th>İşlem</th>
            <th className="num">Tutar</th>
            <th>Not</th>
            <th>Yapan</th>
          </tr>
        </thead>
        <tbody>
          {events.map((event) => (
            <tr key={event.id}>
              <td>{new Date(event.createdAt).toLocaleString('tr-TR')}</td>
              <td>{EVENT_LABEL[event.type] ?? event.type}</td>
              <td className="num">{event.amount ? formatTRY(event.amount) : '—'}</td>
              <td>{event.note ?? '—'}</td>
              <td>{event.createdBy?.name ?? 'sistem'}</td>
            </tr>
          ))}
          {events.length === 0 && (
            <tr><td colSpan={5} className="muted">Kayıt yok</td></tr>
          )}
        </tbody>
      </table>
      </>
      )}

      {renewOpen && (
        <Modal title="Odeme al / abonelik uzat" onClose={() => setRenewOpen(false)}>
          <label className="field">
            <span>Kaç ay</span>
            <select
              className="input"
              value={months}
              onChange={(event) => setMonths(Number(event.target.value))}
            >
              {[1, 3, 6, 12].map((value) => (
                <option key={value} value={value}>{value} ay</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Alınan tutar (TL, isteğe bağlı)</span>
            <input
              className="input"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="1500"
              inputMode="decimal"
            />
          </label>
          <p className="hint">
            Suresi dolmamis abonelik varsa yeni sure uzerine eklenir; dolmussa bugunden baslar.
          </p>
          <div className="row-actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => renew.mutate()}
              disabled={renew.isPending}
            >
              Kaydet
            </button>
            <button type="button" className="btn" onClick={() => setRenewOpen(false)}>Vazgeç</button>
          </div>
        </Modal>
      )}

      {suspendOpen && (
        <Modal title="Isletmeyi kilitle" onClose={() => setSuspendOpen(false)}>
          <p className="hint">
            Kilitli işletme <strong>yeni satış yapamaz</strong> ama geçmiş raporlarını ve gün sonunu
            görmeye devam eder. Müşteri verisinden edilmez.
          </p>
          <label className="field">
            <span>Sebep (isletmeye gosterilir)</span>
            <input
              className="input"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Odeme alinmadi"
            />
          </label>
          <div className="row-actions">
            <button
              type="button"
              className="btn btn--danger"
              onClick={() => suspend.mutate()}
              disabled={suspend.isPending || reason.trim().length < 3}
            >
              Kilitle
            </button>
            <button type="button" className="btn" onClick={() => setSuspendOpen(false)}>Vazgeç</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
