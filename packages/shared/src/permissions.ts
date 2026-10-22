import { DeviceType, Role } from './enums';

/**
 * Yetkilendirme iki katmanlidir:
 *
 *   1. ROL  — kisi ne yapabilir  (Admin / Mudur / Personel)
 *   2. CIHAZ — o cihazda ne yapilabilir (garson tableti para ALAMAZ,
 *              mutfak telefonundan fis kesilemez)
 *
 * Efektif yetki bu ikisinin KESISIMIDIR. Boylece sahibi bile garson tabletinden
 * odeme alamaz — cunku o cihazda kasa yok. Kural tek yerde durur; sunucu ve
 * arayuz ayni fonksiyonu kullanir.
 */
export const Permission = {
  // --- Adisyon / siparis
  ORDER_CREATE: 'order.create',
  ORDER_EDIT: 'order.edit',
  ORDER_VOID_LINE: 'order.void_line',
  ORDER_CANCEL: 'order.cancel',
  ORDER_DISCOUNT: 'order.discount',
  ORDER_TREAT: 'order.treat',
  ORDER_MOVE_TABLE: 'order.move_table',
  ORDER_SEND_KITCHEN: 'order.send_kitchen',
  ORDER_REQUEST_BILL: 'order.request_bill',
  // Masa ve bolge duzeni. Kafe kasasinda da acik: yeni masa gelince sahip
  // beklenmez. Garson tabletinde kapali — oradan masa silinmesin.
  TABLE_MANAGE: 'table.manage',

  // --- Odeme ve kasa
  PAYMENT_TAKE: 'payment.take',
  PAYMENT_REFUND: 'payment.refund',
  CASH_DRAWER_OPEN: 'cash.drawer_open',
  CASH_MOVEMENT: 'cash.movement',
  SHIFT_OPEN: 'shift.open',
  SHIFT_CLOSE: 'shift.close',
  REPORT_X: 'report.x',
  REPORT_Z: 'report.z',

  // --- Mutfak stogu
  KITCHEN_CONSUME: 'kitchen.consume',
  KITCHEN_RECEIVE: 'kitchen.receive',
  KITCHEN_WASTE: 'kitchen.waste',
  KITCHEN_COUNT: 'kitchen.count',
  KITCHEN_QUEUE: 'kitchen.queue',

  // --- Magaza
  STORE_SELL: 'store.sell',
  STORE_RETURN: 'store.return',
  STORE_STOCK_EDIT: 'store.stock_edit',
  STORE_COUNT: 'store.count',
  // Magaza katalogu: urun, beden/renk, barkod, Excel aktarimi.
  // PRODUCT_MANAGE'den AYRI tutuluyor: magaza tezgahi kendi rafini yonetir
  // ama kafe menusune ve fiyatlarina dokunamaz.
  STORE_PRODUCT_MANAGE: 'store.product_manage',

  // --- Cari hesap
  // Kullanmak: adisyona/satisa hesap secmek, cariye yazmak, tahsilat almak,
  // yeni hesap acmak. Yonetmek: hesaba iskonto ve borc siniri koymak,
  // duzeltmek, kapatmak — bunlar kalici indirim demek, sahipte kalir.
  ACCOUNT_USE: 'account.use',
  ACCOUNT_MANAGE: 'account.manage',

  // --- Personel
  STAFF_CLOCK: 'staff.clock',
  STAFF_TIMESHEET_ALL: 'staff.timesheet_all',
  STAFF_TIMESHEET_EDIT: 'staff.timesheet_edit',
  STAFF_SALARY_VIEW: 'staff.salary_view',

  // --- Yonetim
  REPORT_DAILY: 'report.daily',
  // Kafeye OZEL raporlar (masa doluluk, garson performansi, kafe cirosu).
  // REPORT_DAILY'den ayridir: magaza tezgahi kendi gununu gorur ama kafenin
  // masa ve ciro dokumunu gormez.
  REPORT_CAFE: 'report.cafe',
  REPORT_FINANCE: 'report.finance',
  EXPENSE_MANAGE: 'expense.manage',
  PRODUCT_MANAGE: 'product.manage',
  USER_MANAGE: 'user.manage',
  DEVICE_MANAGE: 'device.manage',
  SETTINGS_MANAGE: 'settings.manage',
  AUDIT_VIEW: 'audit.view',
} as const;

export type Permission = (typeof Permission)[keyof typeof Permission];

export const ALL_PERMISSIONS: readonly Permission[] = Object.values(Permission);

const P = Permission;

/**
 * Kafe kasasinin gunluk isi.
 *
 * Iskonto, ikram, kalem iptali ve gun sonu BURADA: kasada mudur yoktur.
 * Kasiyeri her iskontoda birini aramaya zorlamak, uygulamayi kullanilmaz
 * yapar. Denetim, kisitla degil iz ile saglanir — her islem denetim
 * kaydina yazilir ve isletme sahibi uzaktan gorur.
 */
const KAFE_PERMISSIONS: readonly Permission[] = [
  P.ORDER_CREATE,
  P.ORDER_EDIT,
  P.ORDER_VOID_LINE,
  P.ORDER_CANCEL,
  P.ORDER_DISCOUNT,
  P.ORDER_TREAT,
  P.ORDER_MOVE_TABLE,
  P.ORDER_SEND_KITCHEN,
  P.ORDER_REQUEST_BILL,
  P.PAYMENT_TAKE,
  P.PAYMENT_REFUND,
  P.CASH_DRAWER_OPEN,
  P.CASH_MOVEMENT,
  P.SHIFT_OPEN,
  P.SHIFT_CLOSE,
  P.REPORT_X,
  P.REPORT_Z,
  // Kasa, mutfak kuyrugunu gorur ama stok dusumu mutfagin isidir.
  P.KITCHEN_QUEUE,
  P.STAFF_CLOCK,
  // Kasadan odenen gider (tedarikci, servis) KAYDEDILEBILMELI. Aksi halde
  // para kasadan cikar ama sisteme yazilmaz ve Z raporu her gun acik verir.
  P.EXPENSE_MANAGE,
  // Gunu kapatan kisi o gunun rakamlarini gorur. Kar/zarar ve maas DEGIL —
  // onlar isletme sahibinde kalir.
  P.REPORT_DAILY,
  P.REPORT_CAFE,
  P.ACCOUNT_USE,
  P.TABLE_MANAGE,
  // Menu duzeltmesi (fiyat, ad, gorsel) tezgahta yapilir: fiyat degisince ya
  // da urunun fotografi eksikken sahibi beklenmez. Cihaz kisiti bunu zaten
  // kafe kasasi ve yonetim paneliyle sinirliyor — garson tabletinde acilmaz.
  P.PRODUCT_MANAGE,
];

/** Magaza tezgahi: satis, iade ve kendi stogu */
const MAGAZA_PERMISSIONS: readonly Permission[] = [
  P.STORE_SELL,
  P.STORE_RETURN,
  P.STORE_STOCK_EDIT,
  P.STORE_COUNT,
  // Rafi tutan kisi urunu de tanimlar: yeni koli gelince beden/renk acmak,
  // barkod bastirmak ve Excel'den liste yuklemek tezgahin gunluk isidir.
  P.STORE_PRODUCT_MANAGE,
  P.PAYMENT_TAKE,
  P.PAYMENT_REFUND,
  P.CASH_DRAWER_OPEN,
  P.CASH_MOVEMENT,
  P.SHIFT_OPEN,
  P.SHIFT_CLOSE,
  P.REPORT_X,
  P.REPORT_Z,
  P.STAFF_CLOCK,
  P.EXPENSE_MANAGE,
  P.REPORT_DAILY,
  P.ACCOUNT_USE,
];

/**
 * Mutfak: kuyruk ve malzeme stogu.
 *
 * Para ve adisyona hic dokunmaz. Stok hareketi kisiye yazilir (kim mal
 * kabul etti, kim fire girdi, kim saydi) — isletme sahibinin uzaktan
 * takip ettigi sey tam olarak budur.
 */
const MUTFAK_PERMISSIONS: readonly Permission[] = [
  P.KITCHEN_QUEUE,
  P.KITCHEN_CONSUME,
  P.KITCHEN_RECEIVE,
  P.KITCHEN_WASTE,
  P.KITCHEN_COUNT,
  P.STAFF_CLOCK,
];

/**
 * Rol -> yetki tablosu.
 *
 * Isletme sahibi her seyi gorur; digerleri yalnizca kendi istasyonunun
 * isini yapar. Cihaz kisiti bunun UZERINE biner: sahibi bile garson
 * tabletinden odeme alamaz, cunku o cihazda kasa yoktur.
 */
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  [Role.SAHIP]: ALL_PERMISSIONS,
  [Role.KAFE]: KAFE_PERMISSIONS,
  [Role.MAGAZA]: MAGAZA_PERMISSIONS,
  [Role.MUTFAK]: MUTFAK_PERMISSIONS,
};

/**
 * Bir cihazda KIMLER giris ekraninda gorunur.
 *
 * Kafe kasasinda tek "Kafe" hesabi cikar; kasiyer her acilista listeden
 * kendini aramaz. Mutfak ve magazada kisi secilir, cunku stok hareketinin
 * ve puantajin kime yazildigi onemlidir.
 *
 * Isletme sahibi kasa cihazlarinda GORUNMEZ: sahiplik uzaktan bakma
 * isidir, kasada oturan hesap degildir.
 */
export const DEVICE_LOGIN_ROLES: Record<DeviceType, readonly Role[]> = {
  [DeviceType.CAFE_REGISTER]: [Role.KAFE],
  [DeviceType.WAITER_TABLET]: [Role.KAFE],
  [DeviceType.STORE_REGISTER]: [Role.MAGAZA],
  [DeviceType.KITCHEN_PHONE]: [Role.MUTFAK],
  [DeviceType.ADMIN_PANEL]: [Role.SAHIP],
};

/** O cihazin giris ekraninda listelenecek roller */
export function loginRolesFor(device: DeviceType): readonly Role[] {
  return DEVICE_LOGIN_ROLES[device] ?? [];
}

/**
 * Cihaz -> o cihazda teknik olarak mumkun olan isler.
 * Garson tabletinde kasa ve yazarkasa yok; bu yuzden odeme yetkisi hicbir
 * rolde acilamaz.
 */
export const DEVICE_PERMISSIONS: Record<DeviceType, readonly Permission[]> = {
  [DeviceType.CAFE_REGISTER]: [
    P.ORDER_CREATE,
    P.ORDER_EDIT,
    P.ORDER_VOID_LINE,
    P.ORDER_CANCEL,
    P.ORDER_DISCOUNT,
    P.ORDER_TREAT,
    P.ORDER_MOVE_TABLE,
    P.ORDER_SEND_KITCHEN,
    P.ORDER_REQUEST_BILL,
    P.PAYMENT_TAKE,
    P.PAYMENT_REFUND,
    P.CASH_DRAWER_OPEN,
    P.CASH_MOVEMENT,
    P.SHIFT_OPEN,
    P.SHIFT_CLOSE,
    P.REPORT_X,
    P.REPORT_Z,
    P.KITCHEN_CONSUME,
    P.KITCHEN_RECEIVE,
    P.KITCHEN_WASTE,
    P.KITCHEN_COUNT,
    P.KITCHEN_QUEUE,
    P.STAFF_CLOCK,
    P.STAFF_TIMESHEET_ALL,
    P.REPORT_DAILY,
    P.REPORT_CAFE,
    P.EXPENSE_MANAGE,
    P.ACCOUNT_USE,
    P.TABLE_MANAGE,
    // Fiyat/menu duzeltmesi tezgahta olur; sahibi bunun icin ayri bir
    // cihaz eslestirmek zorunda kalmasin. Sistem ayarlari (kullanici,
    // cihaz, ayar, yedek) yine yalnizca yonetim panelinde.
    P.PRODUCT_MANAGE,
  ],
  [DeviceType.STORE_REGISTER]: [
    P.STORE_SELL,
    P.STORE_RETURN,
    P.STORE_STOCK_EDIT,
    P.STORE_COUNT,
    P.STORE_PRODUCT_MANAGE,
    P.PAYMENT_TAKE,
    P.PAYMENT_REFUND,
    P.CASH_DRAWER_OPEN,
    P.CASH_MOVEMENT,
    P.SHIFT_OPEN,
    P.SHIFT_CLOSE,
    P.REPORT_X,
    P.REPORT_Z,
    P.STAFF_CLOCK,
    P.STAFF_TIMESHEET_ALL,
    P.REPORT_DAILY,
    P.EXPENSE_MANAGE,
    P.PRODUCT_MANAGE,
    P.ACCOUNT_USE,
  ],
  [DeviceType.WAITER_TABLET]: [
    P.ORDER_CREATE,
    P.ORDER_EDIT,
    P.ORDER_VOID_LINE,
    P.ORDER_MOVE_TABLE,
    P.ORDER_SEND_KITCHEN,
    P.ORDER_REQUEST_BILL,
    P.KITCHEN_CONSUME,
    P.KITCHEN_WASTE,
    P.KITCHEN_QUEUE,
    P.STAFF_CLOCK,
  ],
  [DeviceType.KITCHEN_PHONE]: [
    P.KITCHEN_CONSUME,
    P.KITCHEN_RECEIVE,
    P.KITCHEN_WASTE,
    P.KITCHEN_COUNT,
    P.KITCHEN_QUEUE,
    P.STAFF_CLOCK,
  ],
  [DeviceType.ADMIN_PANEL]: [
    // Cari hesap sahibin isi: iskonto/sinir koyar, tahsilati panelden de girer
    P.ACCOUNT_USE,
    P.ACCOUNT_MANAGE,
    P.TABLE_MANAGE,
    P.ORDER_CANCEL,
    P.REPORT_X,
    P.REPORT_Z,
    P.REPORT_DAILY,
    P.REPORT_CAFE,
    P.REPORT_FINANCE,
    P.KITCHEN_RECEIVE,
    P.KITCHEN_COUNT,
    P.STORE_STOCK_EDIT,
    P.STORE_COUNT,
    P.STORE_PRODUCT_MANAGE,
    P.STAFF_TIMESHEET_ALL,
    P.STAFF_TIMESHEET_EDIT,
    P.STAFF_SALARY_VIEW,
    P.EXPENSE_MANAGE,
    P.PRODUCT_MANAGE,
    P.USER_MANAGE,
    P.DEVICE_MANAGE,
    P.SETTINGS_MANAGE,
    P.AUDIT_VIEW,
  ],
};

export interface PermissionContext {
  role: Role;
  deviceType: DeviceType;
}

/**
 * Rol ve cihazin KESISIMI — kullanicinin o an gercekten yapabilecegi isler.
 *
 * Iki liste de gecmek zorundadir: rol izin vermeli, cihaz da o isi
 * fiziksel olarak yapabilmeli. Bu yuzden isletme sahibi garson tabletinden
 * odeme alamaz (tablette kasa yok), mutfak da kafe kasasindan Z raporu
 * cekemez (rolu yetmiyor).
 */
export function effectivePermissions(context: PermissionContext): Set<Permission> {
  const byRole = new Set<Permission>(ROLE_PERMISSIONS[context.role] ?? []);

  const byDevice = new Set<Permission>(DEVICE_PERMISSIONS[context.deviceType] ?? []);

  const result = new Set<Permission>();
  for (const permission of byRole) {
    if (byDevice.has(permission)) result.add(permission);
  }
  return result;
}

/** Tek bir yetkinin kontrolu */
export function can(context: PermissionContext, permission: Permission): boolean {
  return effectivePermissions(context).has(permission);
}
