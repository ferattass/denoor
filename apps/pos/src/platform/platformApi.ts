/**
 * Platform paneli istemcisi.
 *
 * Kasa istemcisinden AYRIDIR: baska bir anahtar saklar ve cihaz basligi
 * gondermez. Boylece ayni tarayicida bir kafe kasasi acik olsa bile iki
 * oturum birbirine karismaz.
 */

const KEY = 'denoor.platformToken';
const BASE = '/api/platform';

export class PlatformError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'PlatformError';
    this.status = status;
  }
}

export const platformToken = {
  get(): string | null {
    return localStorage.getItem(KEY);
  },
  set(token: string): void {
    localStorage.setItem(KEY, token);
  },
  clear(): void {
    localStorage.removeItem(KEY);
  },
};

async function request<T>(
  path: string,
  options: { method?: 'GET' | 'POST' | 'PATCH'; body?: unknown } = {},
): Promise<T> {
  const token = platformToken.get();
  const response = await fetch(`${BASE}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
  });

  const text = await response.text();
  const data: unknown = text ? JSON.parse(text) : null;

  if (!response.ok) {
    // Oturum dustuyse anahtari at; giris ekrani kendiliginden gelir.
    if (response.status === 401) platformToken.clear();
    const payload = data as { message?: string | string[] };
    const message = Array.isArray(payload?.message)
      ? payload.message.join(', ')
      : (payload?.message ?? 'Beklenmeyen bir hata olustu');
    throw new PlatformError(response.status, message);
  }

  return data as T;
}

export const platformApi = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body }),
};

/* ------------------------------------------------------------------ tipler */

export type TenantStatus = 'TRIAL' | 'ACTIVE' | 'PAST_DUE' | 'SUSPENDED' | 'CANCELLED';
export type TenantPlan = 'TRIAL' | 'BASIC' | 'PRO' | 'ENTERPRISE';

export interface FleetRow {
  id: string;
  slug: string;
  name: string;
  city: string | null;
  plan: TenantPlan;
  status: TenantStatus;
  monthlyFee: number;
  currentPeriodEnd: string | null;
  trialEndsAt: string | null;
  lastSeenAt: string | null;
  today: number;
  yesterday: number;
  avg7: number;
  trend: number | null;
  orders: number;
  openOrders: number;
  criticalStock: number;
  activeDevices: number;
  silent: boolean;
}

export interface FleetSummary {
  tenants: { total: number; active: number; trial: number; pastDue: number; suspended: number };
  revenue: { today: number; yesterday: number; last7: number; last30: number };
  mrr: number;
  alerts: {
    silent: string[];
    expiring: Array<{ id: string; name: string; endsAt: string }>;
    pastDue: Array<{ id: string; name: string; since: string | null }>;
  };
}

export interface FleetOverview {
  summary: FleetSummary;
  rows: FleetRow[];
}

export interface TenantMetric {
  day: string;
  revenue: number;
  cafeRevenue: number;
  storeRevenue: number;
  expenses: number;
  materialCost: number;
  profit: number;
  orderCount: number;
  storeSaleCount: number;
  guestCount: number;
  avgTicket: number;
  discountTotal: number;
  treatTotal: number;
  refundTotal: number;
  cashDiff: number;
  laborMinutes: number;
  laborCost: number;
}

export interface SubscriptionEvent {
  id: string;
  type: string;
  amount: number | null;
  plan: TenantPlan | null;
  periodStart: string | null;
  periodEnd: string | null;
  note: string | null;
  createdAt: string;
  createdBy: { name: string } | null;
}

export interface TenantDetailData {
  tenant: FleetRow & {
    legalName: string | null;
    taxNumber: string | null;
    phone: string | null;
    email: string | null;
    address: string | null;
    notes: string | null;
    deviceLimit: number;
    graceDays: number;
    suspendReason: string | null;
    createdAt: string;
  };
  metrics: TenantMetric[];
  events: SubscriptionEvent[];
  counts: { users: number; devices: number; products: number; openOrders: number };
}

export const STATUS_LABEL: Record<TenantStatus, string> = {
  TRIAL: 'Deneme',
  ACTIVE: 'Aktif',
  PAST_DUE: 'Ödeme gecikti',
  SUSPENDED: 'Kilitli',
  CANCELLED: 'Ayrildi',
};

export const PLAN_LABEL: Record<TenantPlan, string> = {
  TRIAL: 'Deneme',
  BASIC: 'Temel',
  PRO: 'Pro',
  ENTERPRISE: 'Kurumsal',
};
