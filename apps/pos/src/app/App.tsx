import { Navigate, Route, Routes } from "react-router-dom";
import type { ReactElement } from "react";
import { DeviceType, Permission } from "@denoor/shared";
import { Shell } from "./Shell";
import { useAuth } from "./providers";
import { PairDevice } from "../screens/PairDevice";
import { PinLogin } from "../screens/PinLogin";
import { TablePlan } from "../screens/cafe/TablePlan";
import { OrderScreen } from "../screens/cafe/OrderScreen";
import { MasaDuzeni } from "../screens/cafe/MasaDuzeni";
import { KitchenScreen } from "../screens/kitchen/KitchenScreen";
import { InventoryScreen } from "../screens/kitchen/InventoryScreen";
import { RecipeBook } from "../screens/kitchen/RecipeBook";
import { StoreSale } from "../screens/store/StoreSale";
import { StoreStock } from "../screens/store/StoreStock";
import { StoreBarcodes } from "../screens/store/StoreBarcodes";
import { StoreReturns } from "../screens/store/StoreReturns";
import { StoreCustomers } from "../screens/store/StoreCustomers";
import { TimesheetScreen } from "../screens/staff/TimesheetScreen";
import { DayEnd } from "../screens/shift/DayEnd";
import { CariHesaplar } from "../screens/accounts/CariHesaplar";
import { KasaKilidi } from "../components/KasaKilidi";
import { AdminPanel } from "../screens/admin/AdminPanel";
import { ProductSales } from "../screens/admin/ProductSales";
import { AdminTables } from "../screens/admin/AdminTables";
import { AdminAudit } from "../screens/admin/AdminAudit";
import { AdminBackup } from "../screens/admin/AdminBackup";
import { AdminFinance } from "../screens/admin/AdminFinance";
import { AdminStockAudit } from "../screens/admin/AdminStockAudit";
import { AdminFiscal } from "../screens/admin/AdminFiscal";
import { AdminUsers } from "../screens/admin/AdminUsers";
import { AdminDevices } from "../screens/admin/AdminDevices";
import { AdminSettings } from "../screens/admin/AdminSettings";
import { AdminExpenses } from "../screens/admin/AdminExpenses";
import { AdminProducts } from "../screens/admin/AdminProducts";
import { AdminIngredients } from "../screens/admin/AdminIngredients";
import { AdminStoreProducts } from "../screens/admin/AdminStoreProducts";
import { AdminStoreImport } from "../screens/admin/AdminStoreImport";
import { AdminExport } from "../screens/admin/AdminExport";
import { StoreTracking } from "../screens/admin/StoreTracking";
import { CafeTracking } from "../screens/admin/CafeTracking";
import { KitchenTracking } from "../screens/admin/KitchenTracking";
import { PlatformApp } from "../platform/PlatformApp";
import { CustomerDisplay } from "../screens/CustomerDisplay";
import type { Session } from "../lib/types";

/**
 * Cihaz acilista hangi ekrana dusecek.
 *
 * Eskiden kullanicinin ADINDA "mutfak" geciyor mu diye bakiliyordu; ismi
 * "Mutfak Ahmet" olmayan biri mutfak telefonunda masa planina dusuyordu ve
 * o cihazda masa yetkisi olmadigi icin bos ekran goruyordu. Karar artik
 * CIHAZ + YETKI ikilisine ait: cihazin dogal ekrani acilir, kullanicinin o
 * ekrana yetkisi yoksa yetkisi olan ilk ekrana duser.
 */
const DEVICE_HOME: Record<DeviceType, string> = {
  [DeviceType.CAFE_REGISTER]: "/masalar",
  [DeviceType.STORE_REGISTER]: "/magaza/satis",
  [DeviceType.WAITER_TABLET]: "/masalar",
  [DeviceType.KITCHEN_PHONE]: "/mutfak",
  [DeviceType.ADMIN_PANEL]: "/panel",
};

/** Sirasiyla denenen acilis ekranlari — ilk yetkili olan kazanir */
const HOME_CANDIDATES: Array<{ path: string; permission: Permission }> = [
  { path: "/masalar", permission: Permission.ORDER_CREATE },
  { path: "/magaza/satis", permission: Permission.STORE_SELL },
  { path: "/mutfak", permission: Permission.KITCHEN_QUEUE },
  { path: "/panel", permission: Permission.REPORT_DAILY },
  { path: "/stok", permission: Permission.KITCHEN_COUNT },
  { path: "/magaza/stok", permission: Permission.STORE_COUNT },
  { path: "/puantaj", permission: Permission.STAFF_CLOCK },
  { path: "/gun-sonu", permission: Permission.SHIFT_OPEN },
];

function homeFor(session: Session): string | null {
  const has = (permission: Permission) =>
    session.permissions.includes(permission);
  const preferred = DEVICE_HOME[session.device.type];
  const match = HOME_CANDIDATES.find((entry) => entry.path === preferred);
  if (match && has(match.permission)) return preferred;
  return HOME_CANDIDATES.find((entry) => has(entry.permission))?.path ?? null;
}

/**
 * Yetkisiz rotayi ekrana hic getirmez.
 *
 * Sunucu zaten reddediyordu, ama ekran aciliyor ve bos/hatali gorunuyordu.
 * Kullanici "sistem bozuk" diye dusunuyordu; oysa yetkisi yoktu.
 */
function Guard({
  permission,
  home,
  children,
}: {
  permission: Permission;
  home: string | null;
  children: ReactElement;
}) {
  const { can } = useAuth();
  if (can(permission)) return children;
  return home ? <Navigate to={home} replace /> : <NoAccess />;
}

function NoAccess() {
  const { session, logout } = useAuth();
  return (
    <div className="content">
      <div className="empty">
        <div className="empty__icon">🔒</div>
        <p>
          <strong>Bu cihazda yetkiniz yok.</strong>
        </p>
        <p>
          {session?.user.name} olarak {session?.device.name} üzerinde
          açabileceğiniz bir ekran bulunmuyor. Yöneticinizden yetki isteyin veya
          doğru cihazdan giriş yapın.
        </p>
        <button type="button" className="btn btn--primary" onClick={logout}>
          Çıkış yap
        </button>
      </div>
    </div>
  );
}

export function App() {
  const { session, ready, hasDevice } = useAuth();

  // DENOOR ekibinin paneli kafe akisindan ONCE ayrilir: burada cihaz
  // eslestirme ve PIN adimlari yoktur, kendi girisi vardir.
  if (window.location.pathname.startsWith("/platform")) {
    return (
      <Routes>
        <Route path="/platform/*" element={<PlatformApp />} />
      </Routes>
    );
  }

  // Musteri ekrani auth gerektirmez, BroadcastChannel ile dinler
  if (window.location.pathname.startsWith("/musteri-ekrani")) {
    return (
      <Routes>
        <Route path="/musteri-ekrani" element={<CustomerDisplay />} />
      </Routes>
    );
  }

  if (!ready) {
    return (
      <div className="login">
        <div className="login__card">
          <div className="login__brand">DENOOR</div>
          <p className="login__hint">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  // Cihaz once sisteme baglanir, sonra kullanici PIN girer.
  if (!hasDevice) return <PairDevice />;
  if (!session) return <PinLogin />;

  const home = homeFor(session);
  const P = Permission;

  /** Kisayol: yetkiye bagli rota */
  const g = (permission: Permission, element: ReactElement) => (
    <Guard permission={permission} home={home}>
      {element}
    </Guard>
  );
  /** Para alan ekran: kasa cihazinda bugunun kasasi acik olmali */
  const k = (permission: Permission, element: ReactElement) =>
    g(permission, <KasaKilidi>{element}</KasaKilidi>);

  return (
    <Shell>
      <Routes>
        <Route
          path="/"
          element={home ? <Navigate to={home} replace /> : <NoAccess />}
        />

        {/* --- kafe */}
        <Route path="/masalar" element={k(P.ORDER_CREATE, <TablePlan />)} />
        <Route
          path="/adisyon/:orderId"
          element={k(P.ORDER_EDIT, <OrderScreen />)}
        />
        {/* Masa duzeni satis degil: kasa kapaliyken de yapilabilir */}
        <Route
          path="/masalar/duzen"
          element={g(P.TABLE_MANAGE, <MasaDuzeni />)}
        />

        {/* --- mutfak */}
        <Route path="/mutfak" element={g(P.KITCHEN_QUEUE, <KitchenScreen />)} />
        <Route path="/stok" element={g(P.KITCHEN_COUNT, <InventoryScreen />)} />
        <Route path="/receteler" element={g(P.KITCHEN_QUEUE, <RecipeBook />)} />

        {/* --- magaza */}
        <Route path="/magaza/satis" element={k(P.STORE_SELL, <StoreSale />)} />
        <Route path="/magaza/stok" element={g(P.STORE_COUNT, <StoreStock />)} />
        <Route
          path="/magaza/barkod"
          element={g(P.STORE_COUNT, <StoreBarcodes />)}
        />
        <Route
          path="/magaza/iade"
          element={k(P.STORE_RETURN, <StoreReturns />)}
        />
        {/* Musteri listesi para almaz: kasa kapaliyken de bakilabilmeli */}
        <Route
          path="/magaza/musteriler"
          element={g(P.STORE_RETURN, <StoreCustomers />)}
        />

        {/* --- cari hesap */}
        <Route path="/cari" element={g(P.ACCOUNT_USE, <CariHesaplar />)} />

        {/* --- personel ve vardiya */}
        <Route
          path="/puantaj"
          element={g(P.STAFF_CLOCK, <TimesheetScreen />)}
        />
        <Route path="/gun-sonu" element={g(P.SHIFT_OPEN, <DayEnd />)} />

        {/* --- raporlar */}
        <Route path="/panel" element={g(P.REPORT_DAILY, <AdminPanel />)} />
        <Route
          path="/panel/magaza-takibi"
          element={g(P.REPORT_DAILY, <StoreTracking />)}
        />
        <Route
          path="/panel/kafe-takibi"
          element={g(P.REPORT_CAFE, <CafeTracking />)}
        />
        <Route
          path="/panel/mutfak-takibi"
          element={g(P.REPORT_CAFE, <KitchenTracking />)}
        />
        <Route
          path="/panel/masalar"
          element={g(P.REPORT_CAFE, <AdminTables />)}
        />
        <Route
          path="/panel/urun-satislari"
          element={g(P.REPORT_DAILY, <ProductSales />)}
        />
        <Route
          path="/panel/finans"
          element={g(P.REPORT_FINANCE, <AdminFinance />)}
        />
        <Route
          path="/panel/stok-denetimi"
          element={g(P.REPORT_FINANCE, <AdminStockAudit />)}
        />
        <Route
          path="/panel/giderler"
          element={g(P.EXPENSE_MANAGE, <AdminExpenses />)}
        />
        <Route
          path="/panel/fisler"
          element={g(P.REPORT_DAILY, <AdminFiscal />)}
        />
        <Route
          path="/panel/disa-aktar"
          element={g(P.REPORT_DAILY, <AdminExport />)}
        />
        <Route
          path="/panel/kayitlar"
          element={g(P.AUDIT_VIEW, <AdminAudit />)}
        />

        {/* --- katalog */}
        <Route
          path="/panel/urunler"
          element={g(P.PRODUCT_MANAGE, <AdminProducts />)}
        />
        <Route
          path="/panel/malzemeler"
          element={g(P.PRODUCT_MANAGE, <AdminIngredients />)}
        />
        <Route
          path="/panel/magaza-aktar"
          element={g(P.STORE_PRODUCT_MANAGE, <AdminStoreImport />)}
        />
        <Route
          path="/panel/magaza-urunleri"
          element={g(P.STORE_PRODUCT_MANAGE, <AdminStoreProducts />)}
        />

        {/* --- isletme */}
        <Route
          path="/panel/kullanicilar"
          element={g(P.USER_MANAGE, <AdminUsers />)}
        />
        <Route
          path="/panel/cihazlar"
          element={g(P.DEVICE_MANAGE, <AdminDevices />)}
        />
        <Route
          path="/panel/ayarlar"
          element={g(P.SETTINGS_MANAGE, <AdminSettings />)}
        />
        <Route
          path="/panel/yedek"
          element={g(P.SETTINGS_MANAGE, <AdminBackup />)}
        />

        <Route
          path="*"
          element={home ? <Navigate to={home} replace /> : <NoAccess />}
        />
      </Routes>
    </Shell>
  );
}
