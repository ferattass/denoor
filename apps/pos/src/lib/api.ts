/**
 * Sunucu istemcisi.
 *
 * Cihaz anahtari ve oturum anahtarlari tarayicida saklanir: kasa bilgisayari
 * bir kez eslestirilir, sonra her acilista kullanici sadece PIN girer.
 * Oturum suresi dolarsa istek sessizce yenilenir — kasiyer satis ortasinda
 * "tekrar giris yapin" ekrani gormemeli.
 */

import {
  enqueue,
  flush,
  getCache,
  isCacheable,
  newClientRef,
  putCache,
} from './offline';

const KEYS = {
  device: 'denoor.deviceToken',
  access: 'denoor.accessToken',
  refresh: 'denoor.refreshToken',
} as const;

export class ApiError extends Error {
  readonly status: number;
  readonly fields: Array<{ field: string; message: string }>;

  constructor(status: number, message: string, fields: Array<{ field: string; message: string }> = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

export const tokens = {
  get device(): string | null {
    return localStorage.getItem(KEYS.device);
  },
  get access(): string | null {
    return localStorage.getItem(KEYS.access);
  },
  get refresh(): string | null {
    return localStorage.getItem(KEYS.refresh);
  },
  setDevice(token: string): void {
    localStorage.setItem(KEYS.device, token);
  },
  setSession(access: string, refresh: string): void {
    localStorage.setItem(KEYS.access, access);
    localStorage.setItem(KEYS.refresh, refresh);
  },
  clearSession(): void {
    localStorage.removeItem(KEYS.access);
    localStorage.removeItem(KEYS.refresh);
  },
  clearAll(): void {
    localStorage.removeItem(KEYS.device);
    tokens.clearSession();
  },
};

const BASE = '/api';

/**
 * Her istegin basliklari.
 *
 * Cihaz ve oturum anahtari TEK yerden eklenir: kuyruk bosaltilirken bunlarin
 * unutulmasi, cevrimdisi alinmis satislarin baglanti gelince 401 ile geri
 * donmesi demekti.
 *
 * @param clientRef kuyruga alinabilir islemin tekrar gonderimde de degismeyen
 *                  numarasi — sunucu ayni numarayi iki kez islemez
 */
function authHeaders(clientRef?: string | null): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    ...(tokens.device ? { 'X-Device-Token': tokens.device } : {}),
    ...(tokens.access ? { Authorization: `Bearer ${tokens.access}` } : {}),
    ...(clientRef ? { 'X-Client-Ref': clientRef } : {}),
  };
}

let refreshing: Promise<boolean> | null = null;

async function refreshSession(): Promise<boolean> {
  const refresh = tokens.refresh;
  if (!refresh) return false;

  // Ayni anda birden fazla istek 401 alirsa tek yenileme yapilir.
  refreshing ??= (async () => {
    try {
      const response = await fetch(`${BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: refresh }),
      });
      if (!response.ok) return false;
      const data = (await response.json()) as { accessToken: string; refreshToken: string };
      tokens.setSession(data.accessToken, data.refreshToken);
      return true;
    } catch {
      return false;
    } finally {
      // Bir sonraki 401 yeni bir deneme baslatabilsin
      setTimeout(() => {
        refreshing = null;
      }, 0);
    }
  })();

  return refreshing;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** 401 durumunda yenileme denenmesin (login istekleri) */
  skipRefresh?: boolean;
  /**
   * Baglanti yoksa istegi kuyruga al ve basarili say.
   * Yalnizca "sonra gonderilebilir" islemler icin: siparis, odeme, stok
   * dusumu. Giris, eslestirme ve rapor istekleri kuyruga ALINMAZ.
   */
  offline?: { label: string };
}

/** Sunucuya hic ulasilamadi (ag yok) — 4xx/5xx'ten farklidir */
export class OfflineError extends Error {
  constructor() {
    super('Sunucuya ulaşılamıyor');
    this.name = 'OfflineError';
  }
}

/** Kuyruga alinan islem: kasada "gonderildi" gibi davranilir */
export class QueuedResult {
  readonly queued = true;
  constructor(readonly label: string) {}
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = options.method ?? 'GET';
  // Kuyruga alinabilecek islemler daha gonderilmeden numaralanir; ayni
  // numara tekrar gonderimde de kullanilir, sunucu ikinci kez islemez.
  const clientRef = options.offline ? newClientRef() : null;

  const send = async (): Promise<Response> =>
    fetch(`${BASE}${path}`, {
      method,
      headers: authHeaders(clientRef),
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    });

  let response: Response;
  try {
    response = await send();
  } catch (error) {
    // Ag yok. Kuyruga alinabilir bir islemse kaydet ve devam et.
    if (clientRef && options.offline && (method === 'POST' || method === 'PATCH')) {
      await enqueue({
        clientRef,
        path,
        method,
        body: options.body,
        label: options.offline.label,
      });
      return new QueuedResult(options.offline.label) as unknown as T;
    }
    // Okuma istegiyse onbellekten dene.
    if (method === 'GET' && isCacheable(path)) {
      const cached = await getCache<T>(path);
      if (cached) return cached.value;
    }
    throw new OfflineError();
  }

  if (response.status === 401 && !options.skipRefresh) {
    const renewed = await refreshSession();
    if (renewed) response = await send();
  }

  const text = await response.text();
  const data: unknown = text ? JSON.parse(text) : null;

  // Basarili okumalar cevrimdisi kullanim icin saklanir.
  if (response.ok && method === 'GET' && isCacheable(path)) {
    void putCache(path, data);
  }

  if (!response.ok) {
    const payload = data as { message?: string | string[]; errors?: Array<{ field: string; message: string }> };
    const message = Array.isArray(payload?.message)
      ? payload.message.join(', ')
      : (payload?.message ?? 'Beklenmeyen bir hata olustu');
    throw new ApiError(response.status, message, payload?.errors ?? []);
  }

  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),

  /**
   * Baglanti yokken kuyruga alinabilen yazma islemi.
   * Donen deger QueuedResult ise islem henuz sunucuya gitmedi.
   */
  offlinePost: <T>(path: string, body: unknown, label: string) =>
    request<T>(path, { method: 'POST', body, offline: { label } }),
  offlinePatch: <T>(path: string, body: unknown, label: string) =>
    request<T>(path, { method: 'PATCH', body, offline: { label } }),
};

/** Kuyrugu sunucuya bosaltir; baglanti gelince cagirilir. */
export async function flushQueue(): Promise<{ sent: number; failed: number }> {
  const result = await flush(async (entry) => {
    const response = await fetch(`${BASE}${entry.path}`, {
      method: entry.method,
      headers: authHeaders(entry.clientRef),
      ...(entry.body !== undefined ? { body: JSON.stringify(entry.body) } : {}),
    });

    if (response.ok) return { ok: true, status: response.status };

    const text = await response.text();
    let message = `HTTP ${response.status}`;
    try {
      const payload = JSON.parse(text) as { message?: string | string[] };
      if (payload.message) {
        message = Array.isArray(payload.message) ? payload.message.join(', ') : payload.message;
      }
    } catch {
      // metin JSON degilse oldugu gibi birakilir
    }
    return { ok: false, status: response.status, message };
  });

  return { sent: result.sent, failed: result.failed };
}
