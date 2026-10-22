import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { formatTRY } from '@denoor/shared';
import { api } from '../../lib/api';
import { formatQty } from '../../lib/format';
import type { StockAuditReport, StockAuditRow } from '../../lib/types';

/**
 * Stok denetimi — isletme sahibinin uzaktan baktigi ekran.
 *
 * Tek soruyu cevaplar: "karsiligi olmayan ne kadar mal gitti?"
 *
 * Bu yuzden FIRE ve SAYIM EKSIGI one cikarilir, recete tuketimi arka planda
 * kalir: tuketim satisin karsiligidir, kayip degildir. Ikisi tek "stok
 * azaldi" rakaminda toplansaydi sahibin aradigi sey gorunmez olurdu.
 */
type Donem = 'gun' | 'hafta' | 'ay' | 'yil';

const DONEMLER: Array<{ key: Donem; label: string }> = [
  { key: 'gun', label: 'Bugün' },
  { key: 'hafta', label: 'Bu hafta' },
  { key: 'ay', label: 'Bu ay' },
  { key: 'yil', label: 'Bu yıl' },
];

const DURUM_ETIKET: Record<StockAuditRow['durum'], { text: string; cls: string }> = {
  TUKENDI: { text: 'YOK', cls: 'badge--danger' },
  KRITIK: { text: 'AZALDI', cls: 'badge--warn' },
  NORMAL: { text: '', cls: '' },
};

export function AdminStockAudit() {
  const [donem, setDonem] = useState<Donem>('ay');

  const rapor = useQuery({
    queryKey: ['reports', 'stock-audit', donem],
    queryFn: () => api.get<StockAuditReport>(`/reports/stock-audit?period=${donem}`),
  });

  const ozet = rapor.data?.ozet;
  // Kayip once gosterilir; sahibi listeye "en cok nerede kaybettim" diye bakar.
  const satirlar = [...(rapor.data?.rows ?? [])].sort((a, b) => b.lossValue - a.lossValue);

  return (
    <div className="content">
      <div className="page-head">
        <h1>Stok Denetimi</h1>
        {rapor.isFetching && <span className="badge badge--navy">yenileniyor</span>}
      </div>

      <div className="filters">
          {DONEMLER.map((d) => (
            <button
              key={d.key}
              type="button"
              className={`chip chip--navy${donem === d.key ? ' chip--active' : ''}`}
              onClick={() => setDonem(d.key)}
            >
              {d.label}
            </button>
          ))}
      </div>

      <div className="stat-grid">
        <Kutu
          baslik="Karşılıksız kayıp"
          deger={formatTRY(ozet?.lossValue ?? 0)}
          alt="fire + sayım eksiği"
          vurgu
        />
        <Kutu baslik="Fire" deger={formatTRY(ozet?.wasteValue ?? 0)} alt="döküldü / bozuldu" />
        <Kutu baslik="Sayım eksiği" deger={formatTRY(ozet?.shortValue ?? 0)} alt="kayıtta var, rafta yok" />
        <Kutu baslik="Mal kabul" deger={formatTRY(ozet?.purchaseValue ?? 0)} alt="dönem içinde giren" />
        <Kutu
          baslik="Biten malzeme"
          deger={String(ozet?.tukenenSayisi ?? 0)}
          alt={`${ozet?.kritikSayisi ?? 0} tanesi azalmış`}
        />
      </div>

      {rapor.isLoading && <div className="empty">Yükleniyor...</div>}
      {rapor.isError && <div className="empty">Rapor alınamadı.</div>}
      {rapor.data && satirlar.length === 0 && (
        <div className="empty">Bu dönemde stok hareketi yok.</div>
      )}

      {satirlar.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Malzeme</th>
                <th className="num">Alınan</th>
                <th className="num">Kullanılan</th>
                <th className="num">Fire</th>
                <th className="num">Sayım eksiği</th>
                <th className="num">Sayım fazlası</th>
                <th className="num">Kalan</th>
                <th className="num">Kayıp</th>
              </tr>
            </thead>
            <tbody>
              {satirlar.map((row) => {
                const durum = DURUM_ETIKET[row.durum];
                return (
                  <tr key={row.ingredientId}>
                    <td>
                      {row.name}
                      {durum.text && <span className={`badge ${durum.cls}`}> {durum.text}</span>}
                    </td>
                    <td className="num">{miktar(row.purchased, row.unit)}</td>
                    <td className="num">{miktar(row.consumed, row.unit)}</td>
                    <td className="num">{vurguluMiktar(row.wasted, row.unit)}</td>
                    <td className="num">{vurguluMiktar(row.countShort, row.unit)}</td>
                    <td className="num">{miktar(row.countOver, row.unit)}</td>
                    <td className="num">{miktar(row.currentQty, row.unit)}</td>
                    <td className="num">
                      {row.lossValue > 0 ? <strong>{formatTRY(row.lossValue)}</strong> : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** 0 degerler tabloyu doldurmasin; goz dolu hucrelere gitsin */
function miktar(value: number, unit: string): string {
  return value > 0 ? `${formatQty(value)} ${unit.toLowerCase()}` : '—';
}

function vurguluMiktar(value: number, unit: string) {
  return value > 0 ? <strong>{`${formatQty(value)} ${unit.toLowerCase()}`}</strong> : '—';
}

function Kutu(props: { baslik: string; deger: string; alt: string; vurgu?: boolean }) {
  return (
    <div className={`stat${props.vurgu ? ' stat--accent' : ''}`}>
      <div className="stat__label">{props.baslik}</div>
      <div className="stat__value">{props.deger}</div>
      <div className="stat__hint">{props.alt}</div>
    </div>
  );
}
