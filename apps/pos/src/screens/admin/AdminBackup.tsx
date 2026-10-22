import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../../app/providers';
import { ApiError, api } from '../../lib/api';
import type { BackupRun, BackupStatus } from '../../lib/types';

/**
 * Yedek durumu.
 *
 * Yedek alinmis olmasi yetmez; isletme sahibinin **alindigini gormesi** de
 * gerekir. Bu ekran son yedegi, bir sonraki zamani ve buluta cikip cikmadigini
 * tek bakista gosterir; kurulumdan sonra elle bir yedek almak da buradan.
 */
const megabytes = (bytes: number): string => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

function lastLine(last: BackupRun | null, hasFile: boolean): { text: string; tone: string } {
  // `last` sunucu hafizasindadir; yeniden baslatilinca bosalir, dosyalar kalir.
  if (!last) {
    return hasFile
      ? { text: 'Diskteki en son yedek (sunucu o gunden beri yeniden baslamis)', tone: 'var(--text-muted)' }
      : { text: 'Henüz yedek alınmadı', tone: 'var(--orange-dark)' };
  }
  if (!last.file) return { text: `Basarisiz: ${last.error ?? 'bilinmeyen hata'}`, tone: 'var(--red)' };
  if (last.error) return { text: last.error, tone: 'var(--orange-dark)' };
  return { text: last.uploaded ? 'Buluta yüklendi' : 'Yalnızca yerel diskte', tone: 'var(--green-mid)' };
}

export function AdminBackup() {
  const toast = useToast();
  const client = useQueryClient();

  const status = useQuery({
    queryKey: ['backup', 'status'],
    queryFn: () => api.get<BackupStatus>('/backup/status'),
    refetchInterval: 60_000,
  });

  const run = useMutation({
    mutationFn: () => api.post<BackupRun>('/backup/run'),
    onSuccess: (result) => {
      void client.invalidateQueries({ queryKey: ['backup'] });
      toast.show(
        result.error
          ? `Yedek alındı ama: ${result.error}`
          : `Yedek alındı: ${megabytes(result.bytes)}${result.uploaded ? ' (buluta yüklendi)' : ''}`,
        result.error ? 'warn' : 'success',
      );
    },
    onError: (error) =>
      toast.show(error instanceof ApiError ? error.message : 'Yedek alınamadı', 'error'),
  });

  const data = status.data;
  const newest = data?.files[0];
  const last = lastLine(data?.last ?? null, Boolean(newest));

  return (
    <div className="content">
      <div className="page-head">
        <h1>Yedek</h1>
        {data && (
          <span className={`badge ${data.enabled ? 'badge--navy' : 'badge--danger'}`}>
            {data.enabled ? 'Gece yedeği açık' : 'Gece yedeği KAPALI'}
          </span>
        )}
        <button
          type="button"
          className="btn btn--primary"
          style={{ marginLeft: 'auto' }}
          disabled={run.isPending || data?.running}
          onClick={() => run.mutate()}
        >
          {run.isPending || data?.running ? 'Aliniyor...' : 'Şimdi yedek al'}
        </button>
      </div>

      <div className="stat-grid">
        <div className="stat">
          <div className="stat__label">Son yedek</div>
          <div className="stat__value" style={{ fontSize: 20 }}>
            {newest ? new Date(newest.createdAt).toLocaleString('tr-TR') : '—'}
          </div>
          <div className="stat__hint" style={{ color: last.tone }}>{last.text}</div>
        </div>
        <div className="stat">
          <div className="stat__label">Sonraki</div>
          <div className="stat__value" style={{ fontSize: 20 }}>
            {data?.nextRun ? new Date(data.nextRun).toLocaleString('tr-TR') : 'planlı değil'}
          </div>
          <div className="stat__hint">
            {data?.cron} ({data?.timezone})
          </div>
        </div>
        <div className="stat">
          <div className="stat__label">Bulut</div>
          <div className="stat__value" style={{ fontSize: 20 }}>
            {data?.cloud ? data.cloud.bucket : 'yok'}
          </div>
          <div className="stat__hint">{data?.cloud?.endpoint ?? 'Yalnızca yerel disk — mini PC bozulursa veri gider'}</div>
        </div>
        <div className="stat">
          <div className="stat__label">Saklanan</div>
          <div className="stat__value">{data?.files.length ?? 0}</div>
          <div className="stat__hint">{data?.retentionDays} gunden eskiler silinir</div>
        </div>
      </div>

      {data && !data.cloud && (
        <div className="card card__body" style={{ marginBottom: 18, borderColor: 'var(--orange)' }}>
          Bulut hedefi tanımlı değil. Yangın, hırsızlık veya disk arızasında yedek de gider —
          <code className="mono"> .env</code> icindeki <code className="mono">BACKUP_S3_*</code> alanlarını doldurun.
        </div>
      )}

      <div className="card card__body">
        <p className="section-title">Yedek dosyaları</p>
        <table className="table">
          <thead>
            <tr>
              <th>Dosya</th>
              <th>Tarih</th>
              <th className="num">Boyut</th>
            </tr>
          </thead>
          <tbody>
            {(data?.files ?? []).map((file) => (
              <tr key={file.name}>
                <td className="mono">{file.name}</td>
                <td>{new Date(file.createdAt).toLocaleString('tr-TR')}</td>
                <td className="num">{megabytes(file.bytes)}</td>
              </tr>
            ))}
            {(data?.files ?? []).length === 0 && (
              <tr>
                <td colSpan={3} style={{ color: 'var(--text-muted)' }}>
                  Henüz yedek yok
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 0 }}>
          Yedekler <code className="mono">{data?.directory}</code> altında şifreli durur. Geri yüklemek için
          sunucuda: <code className="mono">npm run backup:restore -- &lt;dosya&gt; --yes</code>. Şifreleme
          parolası kaybolursa yedekler açılamaz.
        </p>
      </div>
    </div>
  );
}
