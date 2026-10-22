import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Permission } from '@denoor/shared';
import { useAuth, useToast } from '../../app/providers';
import { RangeFilter, useRange } from '../../components/RangeFilter';
import { api, tokens } from '../../lib/api';

/**
 * Rapor disa aktarma ekrani.
 *
 * Isletme sahibi raporu muhasebeciye gondermek istiyor; su ana kadar rakam
 * yalnizca ekranda goruluyordu. Bu ekran iki yol sunar:
 *   - Excel Indir  — sunucudaki ayni rakamdan uretilen CSV dosyasi
 *   - Yazdir / PDF — tarayicinin kendi yazdirma diyalogu (harici kutuphane
 *     yok); asagidaki on izleme aynen kagida/PDF'e cikar.
 *
 * On izleme JSON'u ile Excel CSV'si AYNI sunucu fonksiyonundan (ExportService)
 * gelir — ekranda gorunen rakam ile dosyaya inen rakam asla ayrisamaz.
 */

type ColumnType = 'text' | 'money' | 'number' | 'date' | 'datetime' | 'code';

interface PreviewColumn {
  key: string;
  label: string;
  type: ColumnType;
}

interface PreviewSection {
  heading?: string;
  columns: PreviewColumn[];
  rows: Array<Record<string, string>>;
}

interface PreviewResult {
  title: string;
  sections: PreviewSection[];
}

/** Sunucudaki ExportService.EXPORT_TYPES ile birebir aynidir */
const REPORT_TYPES: Array<{ value: string; label: string; finance?: boolean }> = [
  { value: 'gunluk', label: 'Günlük Özet' },
  { value: 'satislar', label: 'Satış Listesi' },
  { value: 'urunler', label: 'Ürün Satış Dökümü' },
  { value: 'finans', label: 'Kar / Zarar', finance: true },
  { value: 'masalar', label: 'Masa Raporu' },
  { value: 'personel', label: 'Personel Performansı' },
  { value: 'stok', label: 'Stok Raporu', finance: true },
  { value: 'fisler', label: 'Mali Belgeler' },
  { value: 'sayim', label: 'Sayım Listesi (tüm ürünler)', finance: true },
];

const RIGHT_ALIGN: ReadonlySet<ColumnType> = new Set(['money', 'number']);

/**
 * Dosyayi tarayicida indirir.
 *
 * `api.get` her cevabi JSON olarak okur; CSV icin uygun degil. Bu yuzden
 * ayni kimlik basliklariyla dogrudan fetch yapilir.
 */
async function downloadExport(type: string, query: string): Promise<void> {
  const response = await fetch(`/api/reports/export/${type}?${query}`, {
    headers: {
      ...(tokens.device ? { 'X-Device-Token': tokens.device } : {}),
      ...(tokens.access ? { Authorization: `Bearer ${tokens.access}` } : {}),
    },
  });

  if (!response.ok) {
    let message = 'Rapor indirilemedi';
    try {
      const payload = (await response.json()) as { message?: string | string[] };
      if (payload.message) {
        message = Array.isArray(payload.message) ? payload.message.join(', ') : payload.message;
      }
    } catch {
      // govde JSON degilse varsayilan mesaj kalir
    }
    throw new Error(message);
  }

  const disposition = response.headers.get('Content-Disposition') ?? '';
  const match = /filename="([^"]+)"/.exec(disposition);
  const filename = match?.[1] ?? `denoor-${type}.csv`;

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function AdminExport() {
  const { session, can } = useAuth();
  const toast = useToast();
  const { preset, range, choose, edit, query } = useRange('ay');
  const [downloading, setDownloading] = useState(false);

  const types = REPORT_TYPES.filter((item) => !item.finance || can(Permission.REPORT_FINANCE));
  const [type, setType] = useState<string>(types[0]?.value ?? 'gunluk');
  const current = types.find((item) => item.value === type) ?? types[0];

  const preview = useQuery({
    queryKey: ['reports', 'export-preview', type, query],
    queryFn: () => api.get<PreviewResult>(`/reports/export/${type}/preview?${query}`),
  });

  const handleDownload = async (): Promise<void> => {
    setDownloading(true);
    try {
      await downloadExport(type, query);
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Rapor indirilemedi', 'error');
    } finally {
      setDownloading(false);
    }
  };

  const aralik = `${new Date(range.from).toLocaleDateString('tr-TR')} — ${new Date(range.to).toLocaleDateString('tr-TR')}`;

  return (
    <div className="content">
      <div className="page-head no-print">
        <h1>Excel / Yazdir</h1>
      </div>

      <div className="filters no-print">
        <select className="input" value={type} onChange={(event) => setType(event.target.value)}>
          {types.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
        <RangeFilter preset={preset} range={range} onChoose={choose} onEdit={edit}>
          <button
            type="button"
            className="btn btn--primary"
            disabled={downloading}
            onClick={() => void handleDownload()}
          >
            {downloading ? 'Indiriliyor...' : 'Excel İndir'}
          </button>
          {/*
            Rapor A4 ciktidir, fis DEGILDIR. 80 mm'lik fis yazicisina
            gonderilirse bir gunluk rapor onlarca sayfa rulo harcar — ve
            kiosk yazdirma kipinde hedef sorulmadigi icin bu sessizce olur.
            Bu yuzden once uyarilir.
          */}
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => {
              const onay = window.confirm(
                [
                  'Bu bir A4 RAPOR çıktısıdır, fiş değildir.',
                  'Fiş yazıcısına (80 mm rulo) gönderilirse onlarca sayfa basar.',
                  'Yazdırma penceresinde A4 yazıcıyı seçtiğinden emin ol.',
                  'Devam edilsin mi?',
                ].join('\n\n'),
              );
              if (onay) window.print();
            }}
          >
            Raporu yazdır (A4)
          </button>
        </RangeFilter>
      </div>

      {/* Yalnizca yazdirmada gorunur — menu ve butonlarin yerini alir */}
      <div className="print-header">
        <h1>{current?.label ?? preview.data?.title ?? 'Rapor'}</h1>
        <p>{session?.tenant?.name ?? 'DENOOR'}</p>
        <p>{aralik}</p>
      </div>

      {preview.isLoading && <div className="empty no-print">Yükleniyor...</div>}
      {preview.isError && (
        <div className="empty no-print" style={{ color: 'var(--red)' }}>
          Rapor yüklenemedi
        </div>
      )}

      {(preview.data?.sections ?? []).map((section, index) => (
        <div className="card card__body" key={section.heading ?? index} style={{ marginBottom: 18 }}>
          {section.heading && <p className="section-title">{section.heading}</p>}
          <table className="table">
            <thead>
              <tr>
                {section.columns.map((column) => (
                  <th key={column.key} className={RIGHT_ALIGN.has(column.type) ? 'num' : undefined}>
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {section.rows.length === 0 && (
                <tr>
                  <td colSpan={section.columns.length} style={{ color: 'var(--text-muted)' }}>
                    Bu aralıkta veri yok
                  </td>
                </tr>
              )}
              {section.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {section.columns.map((column) => (
                    <td key={column.key} className={RIGHT_ALIGN.has(column.type) ? 'num' : undefined}>
                      {row[column.key] ?? ''}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
