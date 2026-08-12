import { Navigate, Route, Routes } from 'react-router-dom';
import { DeviceType } from '@denoor/shared';
import { Shell } from './Shell';
import { useAuth } from './providers';
import { PairDevice } from '../screens/PairDevice';
import { PinLogin } from '../screens/PinLogin';
import { TablePlan } from '../screens/cafe/TablePlan';
import { OrderScreen } from '../screens/cafe/OrderScreen';
import { KitchenScreen } from '../screens/kitchen/KitchenScreen';
import { InventoryScreen } from '../screens/kitchen/InventoryScreen';
import { StoreSale } from '../screens/store/StoreSale';
import { StoreStock } from '../screens/store/StoreStock';
import { StoreReturns } from '../screens/store/StoreReturns';
import { TimesheetScreen } from '../screens/staff/TimesheetScreen';
import { DayEnd } from '../screens/shift/DayEnd';
import { AdminPanel } from '../screens/admin/AdminPanel';
import { AdminAudit } from '../screens/admin/AdminAudit';
import { AdminBackup } from '../screens/admin/AdminBackup';
import { AdminFinance } from '../screens/admin/AdminFinance';
import { AdminFiscal } from '../screens/admin/AdminFiscal';
import { AdminUsers } from '../screens/admin/AdminUsers';
import { AdminDevices } from '../screens/admin/AdminDevices';
import { AdminSettings } from '../screens/admin/AdminSettings';
import { AdminExpenses } from '../screens/admin/AdminExpenses';
import { AdminProducts } from '../screens/admin/AdminProducts';
import { AdminIngredients } from '../screens/admin/AdminIngredients';
import { AdminStoreProducts } from '../screens/admin/AdminStoreProducts';

/** Cihaz acilista hangi ekrana dusecek */
function homeFor(type: DeviceType): string {
  switch (type) {
    case DeviceType.STORE_REGISTER:
      return '/magaza/satis';
    case DeviceType.KITCHEN_PHONE:
      return '/mutfak';
    case DeviceType.ADMIN_PANEL:
      return '/panel';
    default:
      return '/masalar';
  }
}

export function App() {
  const { session, ready, hasDevice } = useAuth();

  if (!ready) {
    return (
      <div className="login">
        <div className="empty">Yukleniyor...</div>
      </div>
    );
  }

  // Cihaz once sisteme baglanir, sonra kullanici PIN girer.
  if (!hasDevice) return <PairDevice />;
  if (!session) return <PinLogin />;

  return (
    <Shell>
      <Routes>
        <Route path="/" element={<Navigate to={homeFor(session.device.type)} replace />} />
        <Route path="/masalar" element={<TablePlan />} />
        <Route path="/adisyon/:orderId" element={<OrderScreen />} />
        <Route path="/mutfak" element={<KitchenScreen />} />
        <Route path="/stok" element={<InventoryScreen />} />
        <Route path="/magaza/satis" element={<StoreSale />} />
        <Route path="/magaza/stok" element={<StoreStock />} />
        <Route path="/magaza/iade" element={<StoreReturns />} />
        <Route path="/puantaj" element={<TimesheetScreen />} />
        <Route path="/gun-sonu" element={<DayEnd />} />
        <Route path="/panel" element={<AdminPanel />} />
        <Route path="/panel/finans" element={<AdminFinance />} />
        <Route path="/panel/giderler" element={<AdminExpenses />} />
        <Route path="/panel/fisler" element={<AdminFiscal />} />
        <Route path="/panel/kayitlar" element={<AdminAudit />} />
        <Route path="/panel/yedek" element={<AdminBackup />} />
        <Route path="/panel/urunler" element={<AdminProducts />} />
        <Route path="/panel/malzemeler" element={<AdminIngredients />} />
        <Route path="/panel/magaza-urunleri" element={<AdminStoreProducts />} />
        <Route path="/panel/kullanicilar" element={<AdminUsers />} />
        <Route path="/panel/cihazlar" element={<AdminDevices />} />
        <Route path="/panel/ayarlar" element={<AdminSettings />} />
        <Route path="*" element={<Navigate to={homeFor(session.device.type)} replace />} />
      </Routes>
    </Shell>
  );
}
