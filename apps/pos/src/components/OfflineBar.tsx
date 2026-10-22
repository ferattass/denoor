import { useEffect, useState } from 'react';
import { flushQueue } from '../lib/api';
import { onQueueChange, queued, startAutoFlush, type QueuedRequest } from '../lib/offline';
import { useToast } from '../app/providers';

/**
 * Cevrimdisi durum seridi.
 *
 * Kasiyerin bilmesi gereken tek sey sudur: "islemim kayboldu mu?"
 * Bu yuzden serit iki bilgi verir — baglanti var mi, kac islem bekliyor.
 * Bekleyen islem varsa liste acilabilir; boylece "ne gonderilmedi"
 * sorusu tahmine birakilmaz.
 */
export function OfflineBar({ online }: { online: boolean }) {
  const toast = useToast();
  const [rows, setRows] = useState<QueuedRequest[]>([]);
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const yenile = () => {
      void queued().then(setRows);
    };
    yenile();
    return onQueueChange(yenile);
  }, []);

  useEffect(() => {
    const gonder = () => {
      if (!navigator.onLine) return;
      void flushQueue().then((result) => {
        if (result.sent > 0) {
          toast.show(`${result.sent} bekleyen işlem gönderildi`, 'success');
          void queued().then(setRows);
        }
        if (result.failed > 0) {
          toast.show(`${result.failed} işlem sunucu tarafından reddedildi`, 'error');
        }
      });
    };
    return startAutoFlush(gonder);
  }, [toast]);

  const bekleyen = rows.length;
  if (online && bekleyen === 0) return null;

  const gonderNow = async (): Promise<void> => {
    setSending(true);
    try {
      const result = await flushQueue();
      if (result.sent > 0) toast.show(`${result.sent} işlem gönderildi`, 'success');
      else if (result.failed === 0) toast.show('Sunucuya hâlâ ulaşılamıyor', 'warn');
      setRows(await queued());
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={`offlinebar${online ? ' offlinebar--syncing' : ''}`}>
      <div className="offlinebar__main">
        <span className="offlinebar__dot" />
        <strong>
          {online ? 'Bekleyen işlemler gönderiliyor' : 'Bağlantı yok — kasa çalışmaya devam ediyor'}
        </strong>
        {bekleyen > 0 && (
          <button type="button" className="offlinebar__count" onClick={() => setOpen(!open)}>
            {bekleyen} islem bekliyor {open ? '▲' : '▼'}
          </button>
        )}
        {bekleyen > 0 && online && (
          <button
            type="button"
            className="btn btn--ghost offlinebar__send"
            onClick={() => void gonderNow()}
            disabled={sending}
          >
            {sending ? 'Gonderiliyor...' : 'Şimdi gönder'}
          </button>
        )}
      </div>

      {open && bekleyen > 0 && (
        <ul className="offlinebar__list">
          {rows.map((row) => (
            <li key={row.clientRef}>
              <span>{row.label}</span>
              <span className="offlinebar__time">
                {new Date(row.createdAt).toLocaleTimeString('tr-TR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
              {row.attempts > 0 && (
                <span className="offlinebar__retry">{row.attempts}. deneme</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
