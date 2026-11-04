import { useQuery } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { DeviceType, Permission } from "@denoor/shared";
import { OfflineBar } from "../components/OfflineBar";
import { api } from "../lib/api";
import { musteriEkraniniAc } from "../lib/musteriEkrani";
import type { OkcStatus, Session, Shift } from "../lib/types";
import { useAuth, useToast } from "./providers";

interface NavEntry {
  to: string;
  label: string;
  /** Telefonda alt seritte gorunen kisa ad ("Masa Plani" -> "Masalar") */
  short?: string;
  icon: string;
  permission?: Permission;
  devices?: DeviceType[];
  /** Telefon alt seridinde yer alabilir mi (kucuk sayi = once gelir) */
  primary?: number;
  /**
   * Yonetim panelinde alt serit baska islere bakar: sahibi telefonda satis
   * degil, gunun ozetini ve parayi izler. Bu alan varsa o cihazda bu sira
   * gecerlidir; olmayan kayit alt seride hic girmez.
   */
  adminPrimary?: number;
}

interface NavGroup {
  title: string;
  items: NavEntry[];
}

/**
 * Menu, "ne yaparken" sorusuna gore gruplanir; ekranlarin teknik yerine gore
 * degil. Her madde bir yetkiye baglidir — yetkisi olmayan maddeyi hic gormez,
 * boylece garsonun menusu 3-4 satir, isletme sahibininki 20 satir olur.
 *
 *   Gunluk is  — vardiya boyunca surekli acilanlar
 *   Raporlar   — "nasil gidiyor" sorusu
 *   Katalog    — ayda birkac kez degisen tanimlar
 *   Isletme    — kurulum ve nadiren dokunulan ayarlar
 */
const GROUPS: NavGroup[] = [
  {
    title: "Günlük iş",
    items: [
      {
        to: "/masalar",
        label: "Masa Planı",
        short: "Masalar",
        icon: "▦",
        permission: Permission.ORDER_CREATE,
        primary: 1,
      },
      {
        to: "/magaza/satis",
        label: "Mağaza Satış",
        short: "Satış",
        icon: "🏷️",
        permission: Permission.STORE_SELL,
        primary: 1,
      },
      {
        to: "/mutfak",
        label: "Mutfak",
        icon: "🍳",
        permission: Permission.KITCHEN_QUEUE,
        primary: 2,
      },
      {
        to: "/receteler",
        label: "Reçete Defteri",
        short: "Reçeteler",
        icon: "📖",
        permission: Permission.KITCHEN_QUEUE,
        primary: 3,
      },
      {
        to: "/stok",
        label: "Mutfak Stoğu",
        short: "Mutfak",
        icon: "📦",
        permission: Permission.KITCHEN_COUNT,
        primary: 3,
      },
      {
        to: "/magaza/stok",
        label: "Mağaza Stoğu",
        short: "Mağaza",
        icon: "🧺",
        permission: Permission.STORE_COUNT,
        devices: [DeviceType.STORE_REGISTER, DeviceType.ADMIN_PANEL],
        primary: 3,
      },
      {
        to: "/magaza/barkod",
        label: "Barkodlar",
        short: "Barkod",
        icon: "🔖",
        permission: Permission.STORE_COUNT,
        devices: [DeviceType.STORE_REGISTER, DeviceType.ADMIN_PANEL],
      },
      {
        to: "/magaza/musteriler",
        label: "Mağaza Müşterileri",
        short: "Müşteri",
        icon: "👥",
        permission: Permission.STORE_RETURN,
        devices: [DeviceType.STORE_REGISTER, DeviceType.ADMIN_PANEL],
      },
      {
        to: "/magaza/iade",
        label: "Mağaza İade",
        short: "İade",
        icon: "↩️",
        permission: Permission.STORE_RETURN,
      },
      {
        to: "/cari",
        label: "Cari Hesaplar",
        short: "Cari",
        icon: "👤",
        permission: Permission.ACCOUNT_USE,
      },
      {
        to: "/puantaj",
        label: "Puantaj",
        icon: "⏱️",
        permission: Permission.STAFF_CLOCK,
        primary: 4,
      },
    ],
  },
  {
    title: "Raporlar",
    items: [
      {
        to: "/panel",
        label: "Bugün",
        icon: "📊",
        permission: Permission.REPORT_DAILY,
        primary: 1,
        adminPrimary: 1,
      },
      {
        to: "/panel/urun-satislari",
        label: "Ürün Satışları",
        short: "Ürünler",
        icon: "🏷️",
        permission: Permission.REPORT_DAILY,
      },
      {
        to: "/panel/masalar",
        label: "Masa Raporu",
        icon: "🪑",
        permission: Permission.REPORT_CAFE,
      },
      {
        to: "/panel/finans",
        label: "Kâr / Zarar",
        short: "Kâr",
        icon: "📈",
        permission: Permission.REPORT_FINANCE,
        adminPrimary: 2,
      },
      {
        to: "/panel/stok-denetimi",
        label: "Stok Denetimi",
        icon: "🔎",
        permission: Permission.REPORT_FINANCE,
      },
      {
        to: "/panel/fisler",
        label: "Mali Belgeler",
        short: "Belgeler",
        icon: "🧾",
        permission: Permission.REPORT_DAILY,
        adminPrimary: 3,
      },
      {
        to: "/panel/disa-aktar",
        label: "Excel / Yazdır",
        icon: "📤",
        permission: Permission.REPORT_DAILY,
      },
      {
        to: "/panel/giderler",
        label: "Giderler",
        icon: "💸",
        permission: Permission.EXPENSE_MANAGE,
        adminPrimary: 4,
      },
      {
        to: "/panel/kayitlar",
        label: "İşlem Günlüğü",
        icon: "📜",
        permission: Permission.AUDIT_VIEW,
      },
    ],
  },
  {
    title: "Katalog",
    items: [
      {
        to: "/panel/urunler",
        label: "Menü / Ürünler",
        icon: "🍽️",
        permission: Permission.PRODUCT_MANAGE,
      },
      {
        to: "/panel/malzemeler",
        label: "Malzemeler",
        icon: "🥫",
        permission: Permission.PRODUCT_MANAGE,
      },
      {
        to: "/masalar/duzen",
        label: "Masa Düzeni",
        icon: "🪑",
        permission: Permission.TABLE_MANAGE,
      },
      {
        to: "/panel/magaza-urunleri",
        label: "Mağaza Ürünleri",
        icon: "🧦",
        permission: Permission.STORE_PRODUCT_MANAGE,
        devices: [DeviceType.STORE_REGISTER, DeviceType.ADMIN_PANEL],
      },
      {
        to: "/panel/magaza-aktar",
        label: "Excel ile Ürün Aktar",
        short: "Excel Aktar",
        icon: "📥",
        permission: Permission.STORE_PRODUCT_MANAGE,
        devices: [DeviceType.STORE_REGISTER, DeviceType.ADMIN_PANEL],
      },
    ],
  },
  {
    title: "İşletme",
    items: [
      {
        to: "/panel/kullanicilar",
        label: "Kullanıcılar",
        icon: "👥",
        permission: Permission.USER_MANAGE,
      },
      {
        to: "/panel/cihazlar",
        label: "Cihazlar",
        icon: "🖥️",
        permission: Permission.DEVICE_MANAGE,
      },
      {
        to: "/panel/ayarlar",
        label: "Ayarlar",
        icon: "⚙️",
        permission: Permission.SETTINGS_MANAGE,
      },
      {
        to: "/panel/yedek",
        label: "Yedek",
        icon: "💾",
        permission: Permission.SETTINGS_MANAGE,
      },
    ],
  },
];

/** Vardiya acma/kapama menunun dibinde, turuncu ve tek basina durur */
const SHIFT_ENTRY = {
  to: "/gun-sonu",
  label: "Gün Başı / Sonu",
  icon: "🧾",
};

/** Abonelik durumundan ekranin ustunde gosterilecek uyariyi uretir */
function subscriptionNotice(
  tenant: Session["tenant"] | undefined,
): { text: string; tone: "warn" | "danger" } | null {
  if (!tenant) return null;

  const kalanGun = (value: string | null): number | null =>
    value === null
      ? null
      : Math.ceil((new Date(value).getTime() - Date.now()) / 86_400_000);

  if (tenant.status === "SUSPENDED" || tenant.status === "CANCELLED") {
    return {
      text: "Aboneliğiniz durduruldu — yeni satış yapılamaz. Orvia ile iletişime geçin.",
      tone: "danger",
    };
  }
  if (tenant.status === "PAST_DUE") {
    return {
      text: "Ödeme gecikti. Kısa sürede ödenmezse satış durur — Orvia ile iletişime geçin.",
      tone: "danger",
    };
  }
  if (tenant.status === "TRIAL") {
    const kalan = kalanGun(tenant.trialEndsAt);
    if (kalan !== null && kalan <= 7) {
      return {
        text: `Deneme sürenizin bitmesine ${Math.max(0, kalan)} gün kaldı.`,
        tone: "warn",
      };
    }
    return null;
  }
  const kalan = kalanGun(tenant.currentPeriodEnd);
  if (kalan !== null && kalan <= 5) {
    return {
      text: `Aboneliğinizin bitmesine ${Math.max(0, kalan)} gün kaldı.`,
      tone: "warn",
    };
  }
  return null;
}

function useClock(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** Telefon/dar tablet mi — menu cekmeceye ve alt serite doner */
function useIsCompact(): boolean {
  const [compact, setCompact] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 720px)").matches,
  );
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 720px)");
    const onChange = (event: MediaQueryListEvent) => setCompact(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return compact;
}

export function Shell({ children }: { children: ReactNode }) {
  const { session, logout, can, realtime } = useAuth();
  const toast = useToast();
  const now = useClock();
  const compact = useIsCompact();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  // Sayfa degisince cekmece kapansin
  useEffect(() => setMenuOpen(false), [location.pathname]);

  // Esc ile kapansin ve arkadaki sayfa kaymasin
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const okc = useQuery({
    queryKey: ["okc", "status"],
    queryFn: () => api.get<OkcStatus>("/okc/status"),
    refetchInterval: 60_000,
  });

  const shift = useQuery({
    queryKey: ["shift", "current"],
    queryFn: () => api.get<Shift | null>("/shifts/current"),
    refetchInterval: 60_000,
  });

  if (!session) return null;

  const allowed = (item: NavEntry): boolean => {
    if (item.devices && !item.devices.includes(session.device.type))
      return false;
    if (item.permission && !can(item.permission)) return false;
    return true;
  };

  const visibleGroups = GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(allowed),
  })).filter((group) => group.items.length > 0);

  const canShift = can(Permission.SHIFT_OPEN) || can(Permission.SHIFT_CLOSE);

  // Telefonda alt serit: en cok kullanilan dort ekran + "Menu".
  // Yonetim panelinde sira degisir: sahibi satis degil, gunun parasini izler.
  const adminDevice = session.device.type === DeviceType.ADMIN_PANEL;
  const tabRank = (item: NavEntry) =>
    adminDevice ? item.adminPrimary : item.primary;
  const tabs = GROUPS.flatMap((group) => group.items)
    .filter((item) => tabRank(item) !== undefined && allowed(item))
    .sort((a, b) => (tabRank(a) ?? 9) - (tabRank(b) ?? 9))
    .slice(0, 4);

  const okcOk = okc.data?.online === true && okc.data.paperOk;
  const abonelik = subscriptionNotice(session.tenant);
  // Dunden acik kalan kasa satis almaz; "acik" gosterilirse personel yanilir
  const shiftOpen = Boolean(shift.data) && !shift.data?.stale;
  const shiftLabel = shift.data?.stale
    ? "dünden açık"
    : shiftOpen
      ? "açık"
      : "kapalı";

  const menu = (
    <>
      {visibleGroups.map((group) => (
        <div key={group.title} className="sidebar__section">
          <div className="sidebar__group">{group.title}</div>
          {group.items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/panel"}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `navitem${isActive ? " navitem--active" : ""}`
              }
              title={item.label}
            >
              <span className="navitem__icon" aria-hidden="true">
                {item.icon}
              </span>
              <span className="navitem__label">{item.label}</span>
            </NavLink>
          ))}
        </div>
      ))}

      {canShift && (
        <NavLink
          to={SHIFT_ENTRY.to}
          onClick={() => setMenuOpen(false)}
          className="navitem navitem--accent"
          title={SHIFT_ENTRY.label}
        >
          <span className="navitem__icon" aria-hidden="true">
            {SHIFT_ENTRY.icon}
          </span>
          <span className="navitem__label">{SHIFT_ENTRY.label}</span>
        </NavLink>
      )}
    </>
  );

  return (
    <div className={`app${compact ? " app--compact" : ""}`}>
      <header className="topbar">
        {compact && (
          <button
            type="button"
            className="iconbtn"
            aria-label="Menüyü aç"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            ☰
          </button>
        )}

        <div className="topbar__brand">
          <span aria-hidden="true">☕</span>
          <span className="topbar__brand-name">
            {session.tenant?.name ?? "DENOOR"}
          </span>
        </div>

        {/* Hangi birimde calisildigi her an gorunur: satis, kasa ve stok
            buraya yazilir; yanlis birimde islem yapmak en pahali hatadir. */}
        <div className="topbar__who">
          <strong>{session.user.name}</strong>
          <span>
            {session.outlet ? `${session.outlet.name} · ` : ""}
            {session.device.name}
          </span>
        </div>

        <div className="topbar__clock">
          <strong className="num">
            {now.toLocaleTimeString("tr-TR", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </strong>
          <span>
            {now.toLocaleDateString("tr-TR", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </span>
        </div>

        <div className="topbar__actions">
          {!compact && (
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() =>
                void musteriEkraniniAc().then((ikinciEkranda) => {
                  if (!ikinciEkranda) {
                    toast.show(
                      "İkinci ekran bulunamadı; müşteri ekranı bu ekranda açıldı",
                      "warn",
                    );
                  }
                })
              }
              title="İkinci ekrana müşteri göstergesini açar"
            >
              🖥️ Müşteri Ekranı
            </button>
          )}
          <button
            type="button"
            className="iconbtn"
            onClick={logout}
            aria-label="Oturumu kapat"
            title="Oturumu kapat"
          >
            🔒
          </button>
        </div>
      </header>

      <div className="body">
        {!compact && <nav className="sidebar">{menu}</nav>}

        <main className="main">
          {/* Baglanti/kuyruk durumu her ekranin ustunde durur */}
          <OfflineBar online={realtime === "online"} />
          {abonelik && (
            <div
              className={`subscription-bar subscription-bar--${abonelik.tone}`}
              role="alert"
            >
              {abonelik.text}
            </div>
          )}
          {children}
        </main>
      </div>

      {compact ? (
        <nav className="tabbar" aria-label="Ana menü">
          {tabs.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/panel"}
              className={({ isActive }) =>
                `tabbar__item${isActive ? " tabbar__item--active" : ""}`
              }
            >
              <span aria-hidden="true">{item.icon}</span>
              <small>{item.short ?? item.label}</small>
            </NavLink>
          ))}
          <button
            type="button"
            className="tabbar__item"
            onClick={() => setMenuOpen(true)}
          >
            <span aria-hidden="true">☰</span>
            <small>Menü</small>
          </button>
        </nav>
      ) : (
        <footer className="statusbar">
          <span className="statusbar__item">
            <i
              className={`dot ${realtime === "online" ? "dot--ok" : "dot--bad"}`}
            />
            Sunucu: {realtime === "online" ? "bağlı" : "bağlantı yok"}
          </span>
          <span className="statusbar__item">
            <i className={`dot ${okcOk ? "dot--ok" : "dot--warn"}`} />
            Yazarkasa:{" "}
            {okcOk
              ? "hazır"
              : okc.data?.online
                ? "kâğıt/durum kontrolü"
                : "bağlı değil"}
          </span>
          <span className="statusbar__item">
            <i className={`dot ${shiftOpen ? "dot--ok" : "dot--warn"}`} />
            Kasa: {shiftLabel}
          </span>
          {/* Hangi surumun calistigi tek bakista gorunsun */}
          <span
            className="statusbar__item"
            style={{ marginLeft: "auto", opacity: 0.7 }}
          >
            Sürüm: {__SURUM__}
          </span>
        </footer>
      )}

      {/* Telefon cekmecesi — menunun tamami, tek elle erisilebilir yerde */}
      {compact && menuOpen && (
        <div
          className="drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Menü"
        >
          <button
            type="button"
            className="drawer__backdrop"
            aria-label="Menüyü kapat"
            onClick={() => setMenuOpen(false)}
          />
          <nav className="drawer__panel">
            <div className="drawer__head">
              <div className="drawer__who">
                <strong>{session.user.name}</strong>
                <span>
                  {session.outlet ? `${session.outlet.name} · ` : ""}
                  {session.device.name}
                </span>
              </div>
              <button
                type="button"
                className="iconbtn"
                aria-label="Kapat"
                onClick={() => setMenuOpen(false)}
              >
                ✕
              </button>
            </div>

            <div className="drawer__body">{menu}</div>

            <div className="drawer__foot">
              <span className="statusbar__item">
                <i
                  className={`dot ${realtime === "online" ? "dot--ok" : "dot--bad"}`}
                />
                Sunucu
              </span>
              <span className="statusbar__item">
                <i className={`dot ${okcOk ? "dot--ok" : "dot--warn"}`} />
                Yazarkasa
              </span>
              <span className="statusbar__item">
                <i className={`dot ${shiftOpen ? "dot--ok" : "dot--warn"}`} />
                Kasa {shiftLabel}
              </span>
            </div>
          </nav>
        </div>
      )}
    </div>
  );
}
