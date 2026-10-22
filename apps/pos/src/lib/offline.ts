/**
 * Cevrimdisi calisma.
 *
 * Kafenin interneti kesildiginde kasa DURMAZ:
 *   * okunan veri (menu, masa plani, urunler) cihazda onbellekte tutulur
 *   * yazma islemleri (siparis, odeme) KUYRUGA alinir
 *   * baglanti gelince kuyruk SIRAYLA gonderilir
 *
 * Iki kural bu yapiyi guvenli kilar:
 *
 *  1. Her islemin bir referansi (clientRef) vardir. Cevap alinamadan baglanti
 *     koparsa islem tekrar gonderilir; sunucu ayni referansi ikinci kez
 *     islemez, ilk cevabi geri verir. Boylece satis iki kez yazilmaz.
 *
 *  2. Kuyruk SIRALIDIR ve bir islem basarisiz olursa arkasindakiler bekler.
 *     "Adisyon ac" gitmeden "adisyona kalem ekle" gitmemelidir.
 */

const DB_NAME = 'denoor-offline';
const DB_VERSION = 1;
const QUEUE_STORE = 'outbox';
const CACHE_STORE = 'cache';

export interface QueuedRequest {
  id?: number;
  clientRef: string;
  path: string;
  method: 'POST' | 'PATCH' | 'DELETE';
  body: unknown;
  /** Kullaniciya gosterilecek kisa aciklama: "Masa 04 odemesi" */
  label: string;
  createdAt: number;
  attempts: number;
  lastError?: string;
}

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(QUEUE_STORE)) {
        db.createObjectStore(QUEUE_STORE, { keyPath: 'id', autoIncrement: true });
      }
      if (!db.objectStoreNames.contains(CACHE_STORE)) {
        db.createObjectStore(CACHE_STORE, { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB açılamadı'));
  });
  return dbPromise;
}

function tx<T>(
  store: string,
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(store, mode);
        const request = run(transaction.objectStore(store));
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error('IndexedDB hatasi'));
      }),
  );
}

/* --------------------------------------------------------------- onbellek */

/**
 * Cevrimdisiyken gosterilecek veriler.
 * Yalnizca DEGISMEYEN listeler saklanir (menu, masa plani, urunler);
 * ciro ve rapor gibi anlik veriler saklanmaz — eski rakam yaniltir.
 */
export const CACHEABLE = [
  '/products/menu',
  '/products/categories',
  '/tables/plan',
  '/store/stock',
  '/inventory',
  '/auth/me',
  '/outlets',
  '/outlets/current',
];

export function isCacheable(path: string): boolean {
  const clean = path.split('?')[0] ?? path;
  return CACHEABLE.some((entry) => clean === entry || clean.startsWith(`${entry}/`));
}

export async function putCache(key: string, value: unknown): Promise<void> {
  try {
    await tx(CACHE_STORE, 'readwrite', (store) =>
      store.put({ key, value, savedAt: Date.now() }),
    );
  } catch {
    // Onbellek yazilamadiysa is durmaz; yalnizca cevrimdisi gorunum zayiflar.
  }
}

export async function getCache<T>(key: string): Promise<{ value: T; savedAt: number } | null> {
  try {
    const row = await tx<{ value: T; savedAt: number } | undefined>(
      CACHE_STORE,
      'readonly',
      (store) => store.get(key) as IDBRequest<{ value: T; savedAt: number } | undefined>,
    );
    return row ?? null;
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ kuyruk */

export async function enqueue(entry: Omit<QueuedRequest, 'id' | 'createdAt' | 'attempts'>): Promise<void> {
  await tx(QUEUE_STORE, 'readwrite', (store) =>
    store.add({ ...entry, createdAt: Date.now(), attempts: 0 }),
  );
  notify();
}

export async function queued(): Promise<QueuedRequest[]> {
  try {
    const rows = await tx<QueuedRequest[]>(QUEUE_STORE, 'readonly', (store) =>
      store.getAll() as IDBRequest<QueuedRequest[]>,
    );
    // Sira onemli: once giren once gider.
    return rows.sort((a, b) => a.createdAt - b.createdAt);
  } catch {
    return [];
  }
}

export async function queueCount(): Promise<number> {
  return (await queued()).length;
}

async function drop(id: number): Promise<void> {
  await tx(QUEUE_STORE, 'readwrite', (store) => store.delete(id));
}

async function markFailure(entry: QueuedRequest, message: string): Promise<void> {
  await tx(QUEUE_STORE, 'readwrite', (store) =>
    store.put({ ...entry, attempts: entry.attempts + 1, lastError: message }),
  );
}

/** Kuyruk degisince arayuzu haberdar et */
const listeners = new Set<() => void>();

export function onQueueChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify(): void {
  for (const listener of listeners) listener();
}

/* ----------------------------------------------------------------- gonderim */

export interface FlushResult {
  sent: number;
  failed: number;
  blocked: boolean;
}

/**
 * Kuyrugu sirayla gonderir.
 *
 * Bir islem sunucuya ULASIP reddedilirse (400/409 gibi) kuyruktan DUSER:
 * tekrar gondermek ayni hatayi verir ve arkasindaki bekleyen satislari
 * sonsuza dek kilitler. Ulasamama (ag hatasi) durumunda ise kuyrukta kalir.
 */
export async function flush(
  send: (entry: QueuedRequest) => Promise<{ ok: boolean; status: number; message?: string }>,
): Promise<FlushResult> {
  const rows = await queued();
  let sent = 0;
  let failed = 0;

  for (const entry of rows) {
    let result: { ok: boolean; status: number; message?: string };
    try {
      result = await send(entry);
    } catch (error) {
      // Ag hatasi: sunucuya ulasilamadi, kuyrukta kalsin.
      await markFailure(entry, error instanceof Error ? error.message : 'bağlantı yok');
      notify();
      return { sent, failed, blocked: true };
    }

    if (result.ok) {
      if (entry.id !== undefined) await drop(entry.id);
      sent += 1;
      continue;
    }

    if (result.status >= 500 || result.status === 0) {
      // Sunucu hatasi gecici olabilir; sirayi bozmadan bekle.
      await markFailure(entry, result.message ?? `sunucu hatasi ${result.status}`);
      notify();
      return { sent, failed, blocked: true };
    }

    // Kalici ret: kayit duser ama iz birakir.
    if (entry.id !== undefined) await drop(entry.id);
    failed += 1;
    // eslint-disable-next-line no-console
    console.error('Çevrimdışı işlem reddedildi:', entry.label, result.message);
  }

  notify();
  return { sent, failed, blocked: false };
}

/** Cihaz basina benzersiz islem numarasi */
export function newClientRef(): string {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return random;
}

/** Tarayici agi gordugu anda ve belirli araliklarla kuyrugu bosaltmayi dene */
export function startAutoFlush(run: () => void, intervalMs = 15_000): () => void {
  const timer = setInterval(run, intervalMs);
  window.addEventListener('online', run);
  return () => {
    clearInterval(timer);
    window.removeEventListener('online', run);
  };
}
