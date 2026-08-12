import { DeviceType, Role } from './enums';

/**
 * Yetkilendirme iki katmanlidir:
 *
 *   1. ROL  — kisi ne yapabilir  (Admin / Mudur / Personel)
 *   2. CIHAZ — o cihazda ne yapilabilir (garson tableti para ALAMAZ,
 *              mutfak telefonundan fis kesilemez)
 *
 * Efektif yetki bu ikisinin KESISIMIDIR. Boylece admin bile garson tabletinden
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

  // --- Personel
  STAFF_CLOCK: 'staff.clock',
  STAFF_TIMESHEET_ALL: 'staff.timesheet_all',
  STAFF_TIMESHEET_EDIT: 'staff.timesheet_edit',
  STAFF_SALARY_VIEW: 'staff.salary_view',

  // --- Yonetim
  REPORT_DAILY: 'report.daily',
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

/** Personelin (garson, mutfak, tezgah) gunluk isini yapabilmesi icin yeten set */
const STAFF_PERMISSIONS: readonly Permission[] = [
  P.ORDER_CREATE,
  P.ORDER_EDIT,
  P.ORDER_SEND_KITCHEN,
  P.ORDER_REQUEST_BILL,
  P.PAYMENT_TAKE,
  P.CASH_DRAWER_OPEN,
  P.KITCHEN_CONSUME,
  P.KITCHEN_WASTE,
  P.KITCHEN_QUEUE,
  P.STORE_SELL,
  P.STAFF_CLOCK,
];

/** Mudur: personelin her seyi + iptal/iskonto/gun sonu/mal kabul + raporlar */
const MANAGER_PERMISSIONS: readonly Permission[] = [
  ...STAFF_PERMISSIONS,
  P.ORDER_VOID_LINE,
  P.ORDER_CANCEL,
  P.ORDER_DISCOUNT,
  P.ORDER_TREAT,
  P.ORDER_MOVE_TABLE,
  P.PAYMENT_REFUND,
  P.CASH_MOVEMENT,
  P.SHIFT_OPEN,
  P.SHIFT_CLOSE,
  P.REPORT_X,
  P.REPORT_Z,
  P.KITCHEN_RECEIVE,
  P.KITCHEN_COUNT,
  P.STORE_RETURN,
  P.STORE_STOCK_EDIT,
  P.STORE_COUNT,
  P.STAFF_TIMESHEET_ALL,
  P.STAFF_TIMESHEET_EDIT,
  P.REPORT_DAILY,
  P.EXPENSE_MANAGE,
  P.PRODUCT_MANAGE,
];

/**
 * Rol -> yetki tablosu.
 *
 * Not: STAFF_SALARY_VIEW ve REPORT_FINANCE bilerek yalnizca ADMIN'de.
 * Isletme sahibi maas ve kar/zarar bilgisini mudurden gizlemek istiyor.
 * Bu davranis Ayarlar'dan `managerCanSeeFinance` ile acilabilir.
 */
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  [Role.ADMIN]: ALL_PERMISSIONS,
  [Role.MANAGER]: MANAGER_PERMISSIONS,
  [Role.STAFF]: STAFF_PERMISSIONS,
};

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
    P.EXPENSE_MANAGE,
  ],
  [DeviceType.STORE_REGISTER]: [
    P.STORE_SELL,
    P.STORE_RETURN,
    P.STORE_STOCK_EDIT,
    P.STORE_COUNT,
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
    P.ORDER_CANCEL,
    P.REPORT_X,
    P.REPORT_Z,
    P.REPORT_DAILY,
    P.REPORT_FINANCE,
    P.KITCHEN_RECEIVE,
    P.KITCHEN_COUNT,
    P.STORE_STOCK_EDIT,
    P.STORE_COUNT,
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
  /** Ayarlardan acilirsa mudur de finans/maas gorebilir */
  managerCanSeeFinance?: boolean;
}

/** Rol ve cihazin kesisimi — kullanicinin o an gercekten yapabilecegi isler */
export function effectivePermissions(context: PermissionContext): Set<Permission> {
  const byRole = new Set<Permission>(ROLE_PERMISSIONS[context.role]);

  if (context.managerCanSeeFinance && context.role === Role.MANAGER) {
    byRole.add(P.REPORT_FINANCE);
    byRole.add(P.STAFF_SALARY_VIEW);
  }

  const byDevice = new Set<Permission>(DEVICE_PERMISSIONS[context.deviceType]);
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
