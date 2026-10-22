import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { platformApi, type TenantPlan } from './platformApi';

interface CreatedResult {
  tenant: { id: string; name: string; slug: string };
  pairingCodes: { ownerPin: string; devices: Array<{ device: string; code: string }> };
}

type PlanDetails = { value: TenantPlan; label: string; priceText: string; features: string[]; isPopular?: boolean };
const PLANS: PlanDetails[] = [
  {
    value: 'BASIC',
    label: 'Temel',
    priceText: 'Küçük Kafeler İçin',
    features: ['Kafe POS Sistemi', 'Stok ve Envanter', 'Puantaj ve Vardiya', 'Temel Raporlar']
  },
  {
    value: 'PRO',
    label: 'Pro',
    priceText: 'Büyüyen İşletmeler',
    features: ['Temel Paketteki Her Şey', '+ Mağaza Birimi', 'Kâr / Zarar Analizi', 'Gelişmiş Yedekleme', 'Personel Yetkileri'],
    isPopular: true
  },
  {
    value: 'ENTERPRISE',
    label: 'Kurumsal',
    priceText: 'Zincir Şubeler',
    features: ['Pro Paketteki Her Şey', 'Çoklu Şube Yönetimi', 'Öncelikli 7/24 Destek', 'Özel Entegrasyonlar']
  }
];

export function NewTenant() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    city: '',
    phone: '',
    email: '',
    plan: 'BASIC' as TenantPlan,
    monthlyFee: '1500',
    trialDays: '14',
    ownerName: '',
    ownerPin: '1111',
    withStore: false,
    cafeName: 'Kafe',
    storeName: 'Mağaza',
  });
  const [created, setCreated] = useState<CreatedResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const set = (key: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const setCheckbox = (key: keyof typeof form) => (event: { target: { checked: boolean } }) =>
    setForm((current) => ({ ...current, [key]: event.target.checked }));

  const create = useMutation({
    mutationFn: () =>
      platformApi.post<CreatedResult>('/tenants', {
        name: form.name.trim(),
        ...(form.city ? { city: form.city.trim() } : {}),
        ...(form.phone ? { phone: form.phone.trim() } : {}),
        ...(form.email ? { email: form.email.trim() } : {}),
        plan: form.plan,
        monthlyFee: Math.round(Number(form.monthlyFee.replace(',', '.')) * 100),
        trialDays: Number(form.trialDays),
        ...(form.ownerName ? { ownerName: form.ownerName.trim() } : {}),
        ownerPin: form.ownerPin,
        withStore: form.withStore,
        cafeName: form.cafeName.trim() || 'Kafe',
        ...(form.withStore ? { storeName: form.storeName.trim() || 'Mağaza' } : {}),
      }),
    onSuccess: (data) => setCreated(data),
    onError: (cause) => setError(cause instanceof Error ? cause.message : 'Kafe açılamadı'),
  });

  function submit(event: FormEvent): void {
    event.preventDefault();
    setError(null);
    create.mutate();
  }

  // --- Acildiktan sonra: kurulum kagidi
  if (created) {
    return (
      <div className="content">
        <div className="page-head">
          <h1>{created.tenant.name} hazir</h1>
        </div>

        <div className="card">
          <p className="hint">
            Aşağıdaki bilgileri kafeye teslim edin. Her eşleştirme kodu{' '}
            <strong>10 cihaz</strong> bağlayabilir; hak bitince kod düşer. Bu ekran kapanınca
            kodlar bir daha gösterilmez.
          </p>

          <div className="section-title">Cihaz eşleştirme kodları</div>
          <table className="table" style={{ maxWidth: 460 }}>
            <thead>
              <tr><th>Cihaz</th><th>Kod</th></tr>
            </thead>
            <tbody>
              {created.pairingCodes.devices.map((device) => (
                <tr key={device.code}>
                  <td>{device.device}</td>
                  <td><code className="code">{device.code}</code></td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="section-title">İşletme sahibinin girişi</div>
          <p>
            PIN: <code className="code">{created.pairingCodes.ownerPin}</code>{' '}
            <span className="muted">— ilk girişten sonra değiştirmesini söyleyin.</span>
          </p>

          <div className="row-actions" style={{ marginTop: 18 }}>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => navigate(`/platform/kafe/${created.tenant.id}`)}
            >
              Kafeyi ac
            </button>
            <button type="button" className="btn" onClick={() => window.print()}>
              Yazdır
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="content">
      <div className="page-head">
        <div>
          <Link to="/platform" className="backlink">← Bütün kafeler</Link>
          <h1>Yeni kafe</h1>
        </div>
      </div>

      <form className="card form-grid" onSubmit={submit}>
        <label className="field">
          <span>İşletme adı *</span>
          <input className="input" value={form.name} onChange={set('name')} autoFocus />
        </label>
        <label className="field">
          <span>Şehir</span>
          <input className="input" value={form.city} onChange={set('city')} />
        </label>
        <label className="field">
          <span>Telefon</span>
          <input className="input" value={form.phone} onChange={set('phone')} />
        </label>
        <label className="field">
          <span>E-posta</span>
          <input className="input" type="email" value={form.email} onChange={set('email')} />
        </label>

        <div className="field field--wide">
          <span>Paket</span>
          <div className="plan-row">
            {PLANS.map((plan) => (
              <button
                key={plan.value}
                type="button"
                className={`plan-card ${form.plan === plan.value ? 'plan-card--active' : ''} ${plan.isPopular ? 'plan-card--popular' : ''}`}
                onClick={() => setForm((current) => ({ ...current, plan: plan.value }))}
              >
                {plan.isPopular && <div className="plan-badge">Önerilen</div>}
                <div className="plan-header">
                  <strong>{plan.label}</strong>
                  <span className="plan-price-text">{plan.priceText}</span>
                </div>
                <ul className="plan-features">
                  {plan.features.map((feat, i) => (
                    <li key={i}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="check-icon"><polyline points="20 6 9 17 4 12"></polyline></svg>
                      {feat}
                    </li>
                  ))}
                </ul>
              </button>
            ))}
          </div>
        </div>

        <label className="field">
          <span>Aylık ücret (TL)</span>
          <input className="input" value={form.monthlyFee} onChange={set('monthlyFee')} inputMode="decimal" />
        </label>
        <label className="field">
          <span>Deneme süresi (gün)</span>
          <input className="input" value={form.trialDays} onChange={set('trialDays')} inputMode="numeric" />
        </label>
        <label className="field">
          <span>İşletme sahibinin adı</span>
          <input className="input" value={form.ownerName} onChange={set('ownerName')} placeholder="Isletme Sahibi" />
        </label>
        <label className="field">
          <span>Sahibin ilk PIN'i</span>
          <input className="input" value={form.ownerPin} onChange={set('ownerPin')} inputMode="numeric" />
        </label>

        <div className="field--wide" style={{ borderTop: '1px solid var(--border)', paddingTop: 16, marginTop: 16 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontWeight: 500 }}>
            <input 
              type="checkbox" 
              checked={form.withStore} 
              onChange={setCheckbox('withStore')} 
              style={{ width: 18, height: 18 }} 
            />
            Bu işletmenin "Mağaza" birimi de olsun mu?
          </label>
        </div>

        <label className="field">
          <span>Kafe Birim Adı</span>
          <input className="input" value={form.cafeName} onChange={set('cafeName')} placeholder="Orn: Kafe" />
        </label>
        
        {form.withStore && (
          <label className="field">
            <span>Mağaza Birim Adı</span>
            <input className="input" value={form.storeName} onChange={set('storeName')} placeholder="Orn: Magaza" />
          </label>
        )}

        {error && <div className="form-error field--wide">{error}</div>}

        <div className="field--wide">
          <p className="hint">
            Kafe açılırken yönetici hesabı, 5 cihaz kodu, menu kategorileri ve 8 masa hazır gelir —
            ilk gün satış yapabilir.
          </p>
          <button
            type="submit"
            className="btn btn--primary btn--lg"
            disabled={create.isPending || form.name.trim().length < 2}
          >
            {create.isPending ? 'Aciliyor...' : 'Kafeyi ac'}
          </button>
        </div>
      </form>
    </div>
  );
}
