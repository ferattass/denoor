/**
 * Sunucu istemcisi.
 *
 * Cihaz anahtari ve oturum anahtarlari tarayicida saklanir: kasa bilgisayari
 * bir kez eslestirilir, sonra her acilista kullanici sadece PIN girer.
 * Oturum suresi dolarsa istek sessizce yenilenir — kasiyer satis ortasinda
 * "tekrar giris yapin" ekrani gormemeli.
 */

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
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const send = async (): Promise<Response> =>
    fetch(`${BASE}${path}`, {
      method: options.method ?? 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(tokens.device ? { 'X-Device-Token': tokens.device } : {}),
        ...(tokens.access ? { Authorization: `Bearer ${tokens.access}` } : {}),
      },
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    });

  let response = await send();

  if (response.status === 401 && !options.skipRefresh) {
    const renewed = await refreshSession();
    if (renewed) response = await send();
  }

  const text = await response.text();
  const data: unknown = text ? JSON.parse(text) : null;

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
};
