import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { formatTRY, toKurus } from '@denoor/shared';
import { useToast } from '../../app/providers';
import { ApiError, api } from '../../lib/api';
import type { OkcStatus } from '../../lib/types';

interface Settings {
  businessName: string;
  receiptFooter: string[];
  managerCanSeeFinance: boolean;
  staffCanDiscount: boolean;
  maxDiscountPercent: number;
  autoDeductRecipes: boolean;
  cashDifferenceWarning: number;
  allowOfflineSales: boolean;
}

export function AdminSettings() {
  const client = useQueryClient();
  const toast = useToast();
  const [draft, setDraft] = useState<Settings | null>(null);

  const settings = useQuery({
    queryKey: ['settings'],
    queryFn: () => api.get<Settings>('/settings'),
  });

  const okc = useQuery({
    queryKey: ['okc', 'status'],
    queryFn: () => api.get<OkcStatus>('/okc/status'),
  });

  useEffect(() => {
    if (settings.data && !draft) setDraft(settings.data);
  }, [settings.data, draft]);

  const save = useMutation({
    mutationFn: (patch: Partial<Settings>) => api.patch<Settings>('/settings', patch),
    onSuccess: (data) => {
      setDraft(data);
      void client.invalidateQueries({ queryKey: ['settings'] });
      toast.show('Ayarlar kaydedildi', 'success');
    },
    onError: (error) =>
      toast.show(error instanceof ApiError ? error.message : 'Kaydedilemedi', 'error'),
  });

  if (!draft) return <div className="content empty">Yukleniyor...</div>;

  const toggle = (key: keyof Settings, value: boolean) => {
    setDraft({ ...draft, [key]: value });
    save.mutate({ [key]: value } as Partial<Settings>);
  };

  return (
    <div className="content">
      <div className="page-head">
        <h1>Ayarlar</h1>
      </div>

      <div className="card" style={{ padding: 18, marginBottom: 18, maxWidth: 620 }}>
        <div className="section-title">Isletme</div>
        <div className="field">
          <label htmlFor="bn">Isletme adi</label>
          <input
            id="bn"
            className="input"
            value={draft.businessName}
            onChange={(event) => setDraft({ ...draft, businessName: event.target.value })}
            onBlur={() => save.mutate({ businessName: draft.businessName })}
          />
        </div>
        <div className="field">
          <label htmlFor="footer">Fis dipnotu (her satir ayri)</label>
          <textarea
            id="footer"
            className="input"
            style={{ minHeight: 80, padding: 10 }}
            value={draft.receiptFooter.join('\n')}
            onChange={(event) =>
              setDraft({ ...draft, receiptFooter: event.target.value.split('\n') })
            }
            onBlur={() =>
              save.mutate({ receiptFooter: draft.receiptFooter.filter((line) => line.trim()) })
            }
          />
        </div>
      </div>

      <div className="card" style={{ padding: 18, marginBottom: 18, maxWidth: 620 }}>
        <div className="section-title">Yetki ve kontrol</div>

        {[
          {
            key: 'managerCanSeeFinance' as const,
            label: 'Mudur kar/zarar ve maas bilgisini gorebilsin',
            hint: 'Kapaliyken bu bilgiler yalnizca isletme sahibine gorunur.',
          },
          {
            key: 'staffCanDiscount' as const,
            label: 'Personel iskonto yapabilsin',
            hint: 'Kapaliyken iskonto icin mudur girisi gerekir.',
          },
          {
            key: 'autoDeductRecipes' as const,
            label: 'Recete malzemeleri otomatik dussun',
            hint: 'Siparis mutfaga iletildiginde recetedeki malzemeler stoktan duser.',
          },
          {
            key: 'allowOfflineSales' as const,
            label: 'Yazarkasa cevrimdisiyken satisa izin ver',
            hint: 'Kapaliyken cihaz baglanmadan tahsilat yapilamaz. Acikken satis kaydedilir, fis sonra kesilir.',
          },
        ].map((item) => (
          <label
            key={item.key}
            style={{ display: 'flex', gap: 12, alignItems: 'flex-start', minHeight: 44, marginBottom: 12 }}
          >
            <input
              type="checkbox"
              checked={draft[item.key]}
              onChange={(event) => toggle(item.key, event.target.checked)}
              style={{ width: 20, height: 20, marginTop: 3 }}
            />
            <span>
              <div style={{ fontWeight: 600 }}>{item.label}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{item.hint}</div>
            </span>
          </label>
        ))}

        <div className="field">
          <label htmlFor="maxd">En yuksek iskonto (%)</label>
          <input
            id="maxd"
            className="input"
            inputMode="numeric"
            value={draft.maxDiscountPercent}
            onChange={(event) =>
              setDraft({ ...draft, maxDiscountPercent: Number(event.target.value) || 0 })
            }
            onBlur={() => save.mutate({ maxDiscountPercent: draft.maxDiscountPercent })}
          />
        </div>

        <div className="field">
          <label htmlFor="cashwarn">
            Kasa farki uyari esigi — su an {formatTRY(draft.cashDifferenceWarning)}
          </label>
          <input
            id="cashwarn"
            className="input"
            inputMode="decimal"
            defaultValue={draft.cashDifferenceWarning / 100}
            onBlur={(event) =>
              save.mutate({
                cashDifferenceWarning: toKurus(Number(event.target.value.replace(',', '.')) || 0),
              })
            }
          />
        </div>
      </div>

      <div className="card" style={{ padding: 18, maxWidth: 620 }}>
        <div className="section-title">Yazarkasa</div>
        <table className="table" style={{ boxShadow: 'none' }}>
          <tbody>
            <tr>
              <td>Surucu</td>
              <td className="num">{okc.data?.driver ?? '—'}</td>
            </tr>
            <tr>
              <td>Durum</td>
              <td className="num">
                <span className={`badge ${okc.data?.online ? 'badge--new' : 'badge--danger'}`}>
                  {okc.data?.online ? 'Cevrimici' : 'Cevrimdisi'}
                </span>
              </td>
            </tr>
            <tr>
              <td>Cihaz</td>
              <td className="num">
                {okc.data?.device ? `${okc.data.device.vendor} ${okc.data.device.model}` : '—'}
              </td>
            </tr>
            <tr>
              <td>Seri no</td>
              <td className="num">{okc.data?.device?.serialNumber ?? '—'}</td>
            </tr>
            <tr>
              <td>Son Z raporu</td>
              <td className="num">{okc.data?.lastZNo ?? '—'}</td>
            </tr>
            <tr>
              <td>Kagit</td>
              <td className="num">{okc.data?.paperOk ? 'Var' : 'Bitti'}</td>
            </tr>
          </tbody>
        </table>

        {okc.data && !okc.data.fiscal && (
          <div className="badge badge--warn" style={{ display: 'block', padding: 10, marginTop: 10 }}>
            Sahte surucu calisiyor — basilan fisler MALI DEGILDIR. Gercek cihaz baglaninca
            sunucudaki OKC_DRIVER ayari gmp3-tcp yapilmalidir.
          </div>
        )}
      </div>
    </div>
  );
}
