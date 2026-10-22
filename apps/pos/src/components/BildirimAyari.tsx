import { useEffect, useState } from 'react';
import { useToast } from '../app/providers';
import { ApiError, api, request } from '../lib/api';

type Durum =
  | 'yukleniyor'
  | 'desteklenmiyor'
  | 'https-yok'
  | 'ios-ana-ekran'
  | 'reddedildi'
  | 'kapali'
  | 'acik';

/** iPhone/iPad; yeni iPad'ler kendini Mac olarak tanitir */
function iosCihaz(): boolean {
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

function anaEkrandanAcik(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function destekleniyor(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

/** base64url -> abonelikte kullanilan ham anahtar */
function anahtarBaytlari(metin: string): Uint8Array<ArrayBuffer> {
  const base64 = metin.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(metin.length / 4) * 4, '=');
  const ham = atob(base64);
  const baytlar = new Uint8Array(new ArrayBuffer(ham.length));
  for (let i = 0; i < ham.length; i += 1) baytlar[i] = ham.charCodeAt(i);
  return baytlar;
}

/** Abonelik bu sunucunun su anki anahtariyla mi alinmis */
function ayniAnahtar(abonelik: PushSubscription, anahtar: string): boolean {
  const mevcut = abonelik.options.applicationServerKey;
  if (!mevcut) return false;
  const a = new Uint8Array(mevcut);
  const b = anahtarBaytlari(anahtar);
  return a.length === b.length && a.every((bayt, i) => bayt === b[i]);
}

async function mevcutAbonelik(): Promise<PushSubscription | null> {
  const kayit = await navigator.serviceWorker.getRegistration('/');
  return kayit ? kayit.pushManager.getSubscription() : null;
}

/**
 * "Bu telefona bildirim gelsin" karti.
 *
 * Kasa acilinca ve gun sonu alininca isletme sahibinin telefonuna bildirim
 * duser. Abonelik tarayiciya ozeldir: sahibi hangi telefonda acarsa oraya
 * gelir, birden fazla telefon da olabilir.
 */
export function BildirimAyari() {
  const toast = useToast();
  const [durum, setDurum] = useState<Durum>('yukleniyor');
  const [calisiyor, setCalisiyor] = useState(false);

  const hata = (error: unknown) =>
    toast.show(error instanceof ApiError ? error.message : (error as Error).message || 'İşlem yapılamadı', 'error');

  useEffect(() => {
    let iptal = false;
    const belirle = async (): Promise<Durum> => {
      if (!window.isSecureContext) return 'https-yok';
      // iPhone'da Safari sekmesinde PushManager hic yoktur; ana ekrandan acilmali
      if (iosCihaz() && !anaEkrandanAcik() && !('PushManager' in window)) return 'ios-ana-ekran';
      if (!destekleniyor()) return 'desteklenmiyor';
      if (Notification.permission === 'denied') return 'reddedildi';

      const abonelik = await mevcutAbonelik();
      if (!abonelik || Notification.permission !== 'granted') return 'kapali';
      const { publicKey } = await api.get<{ publicKey: string }>('/notifications/vapid-public-key');
      if (!ayniAnahtar(abonelik, publicKey)) {
        // Sunucu anahtari degismis: eski abonelige bildirim gidemez
        await abonelik.unsubscribe().catch(() => undefined);
        return 'kapali';
      }
      // Sunucudaki kayit silinmis olabilir (ornegin bir sure ulasilamadiysa); sessizce tazele
      await api.post('/notifications/subscriptions', abonelik.toJSON()).catch(() => undefined);
      return 'acik';
    };
    belirle()
      .then((sonuc) => !iptal && setDurum(sonuc))
      .catch(() => !iptal && setDurum('kapali'));
    return () => {
      iptal = true;
    };
  }, []);

  const ac = async () => {
    setCalisiyor(true);
    try {
      // Izin istegi dokunusun hemen ardindan gelmeli; iPhone aksi halde reddeder
      const izin = await Notification.requestPermission();
      if (izin !== 'granted') {
        setDurum(izin === 'denied' ? 'reddedildi' : 'kapali');
        return;
      }
      const kayit = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      await navigator.serviceWorker.ready;
      const { publicKey } = await api.get<{ publicKey: string }>('/notifications/vapid-public-key');

      let abonelik = await kayit.pushManager.getSubscription();
      if (abonelik && !ayniAnahtar(abonelik, publicKey)) {
        await abonelik.unsubscribe();
        abonelik = null;
      }
      abonelik ??= await kayit.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: anahtarBaytlari(publicKey),
      });
      await api.post('/notifications/subscriptions', abonelik.toJSON());
      setDurum('acik');
      toast.show('Bildirimler açıldı', 'success');
    } catch (error) {
      hata(error);
    } finally {
      setCalisiyor(false);
    }
  };

  const kapat = async () => {
    setCalisiyor(true);
    try {
      const abonelik = await mevcutAbonelik();
      if (abonelik) {
        await request('/notifications/subscriptions', {
          method: 'DELETE',
          body: { endpoint: abonelik.endpoint },
        }).catch(() => undefined);
        await abonelik.unsubscribe();
      }
      setDurum('kapali');
      toast.show('Bu telefonda bildirimler kapatıldı', 'success');
    } catch (error) {
      hata(error);
    } finally {
      setCalisiyor(false);
    }
  };

  const dene = async () => {
    setCalisiyor(true);
    try {
      const sonuc = await api.post<{ sent: number; failed: number }>('/notifications/test');
      if (sonuc.sent > 0) toast.show('Test bildirimi gönderildi', 'success');
      else toast.show('Bildirim gönderilemedi. Kapatıp yeniden açmayı deneyin.', 'warn');
    } catch (error) {
      hata(error);
    } finally {
      setCalisiyor(false);
    }
  };

  const rozet: Record<Durum, { metin: string; sinif: string }> = {
    yukleniyor: { metin: 'Kontrol ediliyor…', sinif: '' },
    desteklenmiyor: { metin: 'Desteklenmiyor', sinif: 'badge--danger' },
    'https-yok': { metin: 'Desteklenmiyor', sinif: 'badge--danger' },
    'ios-ana-ekran': { metin: 'Ana ekrana ekleyin', sinif: 'badge--warn' },
    reddedildi: { metin: 'İzin reddedildi', sinif: 'badge--danger' },
    kapali: { metin: 'Kapalı', sinif: 'badge--warn' },
    acik: { metin: 'Açık', sinif: 'badge--new' },
  };

  return (
    <div className="card" style={{ padding: 18, marginBottom: 18, maxWidth: 620 }}>
      <div className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        📱 Telefona bildirim
        <span className={`badge ${rozet[durum].sinif}`}>{rozet[durum].metin}</span>
      </div>
      <p style={{ marginTop: 0, color: 'var(--text-muted)', fontSize: 14 }}>
        Kasa açılınca ve gün sonu alınınca bu telefona bildirim gelir: kim açtı, saat kaçta, ciro
        ve kasa farkı. Birden fazla telefonda açabilirsiniz.
      </p>

      {durum === 'ios-ana-ekran' && (
        <div className="subscription-bar subscription-bar--warn">
          iPhone&apos;da bildirim yalnızca ana ekrandan açılan uygulamaya gelir. Safari&apos;de{' '}
          <strong>Paylaş → Ana Ekrana Ekle</strong> deyin, sonra DENOOR&apos;u ana ekrandaki
          simgeden açıp bu sayfadan bildirimi açın. Orada cihaz eşleştirme kodunu bir kez daha
          girmeniz gerekebilir.
        </div>
      )}
      {durum === 'reddedildi' && (
        <div className="subscription-bar subscription-bar--danger">
          Bu tarayıcıda bildirim izni reddedilmiş. Tarayıcı ayarlarından bu site için bildirimlere
          izin verip sayfayı yenileyin.
        </div>
      )}
      {durum === 'desteklenmiyor' && (
        <div className="subscription-bar subscription-bar--danger">
          Bu tarayıcı bildirim desteklemiyor. Telefonda Chrome (Android) ya da ana ekrana eklenmiş
          DENOOR (iPhone) kullanın.
        </div>
      )}
      {durum === 'https-yok' && (
        <div className="subscription-bar subscription-bar--danger">
          Bildirim için panel https adresinden açılmalı.
        </div>
      )}

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {(durum === 'kapali' || durum === 'reddedildi') && (
          <button
            type="button"
            className="btn btn--primary"
            disabled={calisiyor}
            onClick={() => void ac()}
          >
            🔔 Bu telefonda bildirimleri aç
          </button>
        )}
        {durum === 'acik' && (
          <>
            <button type="button" className="btn" disabled={calisiyor} onClick={() => void dene()}>
              Test bildirimi gönder
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              disabled={calisiyor}
              onClick={() => void kapat()}
            >
              Bu telefonda kapat
            </button>
          </>
        )}
      </div>
    </div>
  );
}
