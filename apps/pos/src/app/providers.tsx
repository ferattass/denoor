import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Permission } from '@denoor/shared';
import { api, tokens } from '../lib/api';
import { connectRealtime, type RealtimeStatus } from '../lib/realtime';
import type { Session } from '../lib/types';

/** Musteri ekrani (ayri pencere) kafenin adini buradan okur */
export const ISLETME_ADI_KEY = 'orvia_isletme_adi';

/* ----------------------------------------------------------------- toast */

interface Toast {
  id: number;
  text: string;
  kind: 'info' | 'success' | 'error' | 'warn';
}

interface ToastApi {
  show: (text: string, kind?: Toast['kind']) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (!context) throw new Error('ToastProvider gerekli');
  return context;
}

function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);

  const show = useCallback((text: string, kind: Toast['kind'] = 'info') => {
    const id = Date.now() + Math.random();
    setItems((current) => [...current, { id, text, kind }]);
    // Hata mesajlari daha uzun kalsin; kasiyer okumaya firsat bulsun.
    setTimeout(() => setItems((current) => current.filter((item) => item.id !== id)), kind === 'error' ? 6000 : 3200);
  }, []);

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toasts">
        {items.map((item) => (
          <div key={item.id} className={`toast toast--${item.kind}`}>
            {item.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/* --------------------------------------------------------------- oturum */

interface AuthApi {
  session: Session | null;
  ready: boolean;
  hasDevice: boolean;
  realtime: RealtimeStatus;
  pairDevice: (pairingCode: string) => Promise<void>;
  login: (userId: string, pin: string) => Promise<void>;
  logout: () => void;
  resetDevice: () => void;
  can: (permission: Permission) => boolean;
}

const AuthContext = createContext<AuthApi | null>(null);

export function useAuth(): AuthApi {
  const context = useContext(AuthContext);
  if (!context) throw new Error('AuthProvider gerekli');
  return context;
}

/** Yetki kontrolu — sunucudaki kuralin arayuzdeki karsiligi */
export function useCan(): (permission: Permission) => boolean {
  return useAuth().can;
}

function AuthProvider({ children, client }: { children: ReactNode; client: QueryClient }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [hasDevice, setHasDevice] = useState(Boolean(tokens.device));
  const [realtime, setRealtime] = useState<RealtimeStatus>('connecting');
  const toast = useToast();

  // Sekme adi ve musteri ekrani kafenin kendi adini gosterir; giris oncesi
  // DENOOR. Musteri ekrani ayri pencerede oldugu icin adi
  // localStorage'dan okur.
  const isletmeAdi = session?.tenant?.name ?? null;
  useEffect(() => {
    if (!isletmeAdi) return;
    document.title = isletmeAdi;
    try {
      localStorage.setItem(ISLETME_ADI_KEY, isletmeAdi);
    } catch {
      // gizli pencere vb. — musteri ekrani DENOOR yazar
    }
  }, [isletmeAdi]);

  // Sayfa yenilendiginde acik oturumu geri yukle
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (!tokens.access) {
        setReady(true);
        return;
      }
      try {
        const me = await api.get<Session>('/auth/me');
        if (cancelled) return;
        setSession(me);
      } catch {
        tokens.clearSession();
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Oturum acikken canli baglantiyi kur
  useEffect(() => {
    if (!session) return;
    const socket = connectRealtime(client, {
      onStatus: setRealtime,
      onStockCritical: (payload) =>
        toast.show(`Kritik stok: ${payload.name} (${payload.currentQty} ${payload.unit})`, 'warn'),
    });
    return () => {
      socket.close();
    };
  }, [session, client, toast]);

  const pairDevice = useCallback(async (pairingCode: string) => {
    const result = await api.post<{ deviceToken: string }>('/devices/pair', { pairingCode });
    tokens.setDevice(result.deviceToken);
    setHasDevice(true);
  }, []);

  const login = useCallback(async (userId: string, pin: string) => {
    const result = await api.post<Session & { accessToken: string; refreshToken: string }>(
      '/auth/login',
      { userId, pin },
    );
    tokens.setSession(result.accessToken, result.refreshToken);
    setSession({
      user: result.user,
      device: result.device,
      outlet: result.outlet,
      tenant: result.tenant,
      permissions: result.permissions,
    });
  }, []);

  const logout = useCallback(() => {
    tokens.clearSession();
    setSession(null);
    client.clear();
  }, [client]);

  const resetDevice = useCallback(() => {
    tokens.clearAll();
    setSession(null);
    setHasDevice(false);
    client.clear();
  }, [client]);

  const can = useCallback(
    (permission: Permission) => session?.permissions.includes(permission) ?? false,
    [session],
  );

  const value = useMemo<AuthApi>(
    () => ({ session, ready, hasDevice, realtime, pairDevice, login, logout, resetDevice, can }),
    [session, ready, hasDevice, realtime, pairDevice, login, logout, resetDevice, can],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/* ------------------------------------------------------------- kok saglayici */

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Canli senkron zaten tazeliyor; gereksiz istek atilmasin.
            refetchOnWindowFocus: false,
            staleTime: 10_000,
            retry: 1,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={client}>
      <ToastProvider>
        <AuthProvider client={client}>{children}</AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
