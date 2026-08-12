import type { DeviceType, Permission, Role } from '@denoor/shared';

/** Sunucudan donen adisyon */
export interface Order {
  id: string;
  code: string;
  tableId: string | null;
  status: 'OPEN' | 'PAID' | 'CANCELLED';
  takeaway: boolean;
  guestCount: number;
  note: string | null;
  discountType: 'PERCENT' | 'AMOUNT' | null;
  discountValue: number | null;
  discountReason: string | null;
  subtotal: number;
  lineDiscountTotal: number;
  orderDiscountTotal: number;
  treatTotal: number;
  netTotal: number;
  vatTotal: number;
  total: number;
  vatBreakdown: Array<{ rate: number; net: number; vat: number; gross: number }> | null;
  openedAt: string;
  closedAt: string | null;
  billRequestedAt: string | null;
  version: number;
  lines: OrderLine[];
  table: { id: string; name: string; areaId: string } | null;
  openedBy: { id: string; name: string };
  payments: Array<{
    id: string;
    method: string;
    amount: number;
    document: { state: string; receiptNo: string | null } | null;
  }>;
}

export interface OrderLine {
  id: string;
  productId: string | null;
  name: string;
  unitPrice: number;
  vatRate: number;
  quantity: string | number;
  status: 'NEW' | 'SENT' | 'READY' | 'SERVED' | 'VOID';
  note: string | null;
  isTreat: boolean;
  isVoid: boolean;
  gross: number;
  lineDiscount: number;
  orderDiscountShare: number;
}

export interface TablePlanArea {
  id: string;
  name: string;
  tables: Array<{
    id: string;
    name: string;
    seats: number;
    status: 'EMPTY' | 'OCCUPIED' | 'BILL_REQUESTED';
    posX: number;
    posY: number;
    order: {
      id: string;
      code: string;
      total: number;
      openedAt: string;
      billRequestedAt: string | null;
      guestCount: number;
      openedBy: { name: string };
      _count: { lines: number };
    } | null;
  }>;
}

export interface MenuCategory {
  id: string;
  name: string;
  color: string | null;
  imageUrl: string | null;
  products: Array<{
    id: string;
    name: string;
    price: number;
    vatRate: number;
    isKitchen: boolean;
    color: string | null;
    imageUrl: string | null;
  }>;
}

export interface KitchenTicket {
  id: string;
  name: string;
  quantity: number;
  note: string | null;
  status: 'SENT' | 'READY';
  sentAt: string | null;
  waitingMinutes: number;
  orderId: string;
  orderCode: string;
  tableName: string;
}

export interface Ingredient {
  id: string;
  name: string;
  /** CONSUMABLE: tukenen malzeme · EQUIPMENT: fincan/tabak gibi demirbas */
  kind: 'CONSUMABLE' | 'EQUIPMENT';
  unit: 'KG' | 'G' | 'L' | 'ML' | 'PCS' | 'PACK';
  currentQty: string;
  criticalQty: string;
  unitCost: number;
  supplier: string | null;
  imageUrl: string | null;
  active: boolean;
}

export interface StoreProductRow {
  id: string;
  name: string;
  category: string | null;
  price: number;
  vatRate: number;
  imageUrl: string | null;
  sizes: string[];
  colors: string[];
  totalStock: number;
  variants: Array<{
    id: string;
    size: string;
    color: string;
    barcode: string;
    price: number;
    stock: number;
    critical: boolean;
  }>;
}

export interface Session {
  user: { id: string; name: string; role: Role };
  device: { id: string; name: string; type: DeviceType };
  permissions: Permission[];
}

export interface OkcStatus {
  online: boolean;
  paperOk: boolean;
  fiscalDayOpen: boolean;
  lastZNo: number | null;
  device: { vendor: string; model: string; serialNumber: string } | null;
  error?: string;
  driver: string;
  /** false ise basilan fis MALI DEGILDIR (sahte surucu) */
  fiscal: boolean;
}

export interface Shift {
  id: string;
  status: 'OPEN' | 'CLOSED';
  openingFloat: number;
  openedAt: string;
  openedBy?: { id: string; name: string };
  _count?: { orders: number; payments: number };
}

export interface PaymentResult {
  documentId: string;
  state: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' | 'OFFLINE';
  receiptNo: string | null;
  fiscal: boolean;
  warning: string | null;
  change: number;
  receipt?: ReceiptView;
}

export interface ReceiptView {
  businessName: string;
  orderCode: string;
  tableName: string;
  openedAt: string;
  closedAt: string | null;
  lines: Array<{ name: string; quantity: number; unitPrice: number; gross: number; isTreat: boolean }>;
  subtotal: number;
  discountTotal: number;
  treatTotal: number;
  total: number;
  vatBreakdown: Array<{ rate: number; net: number; vat: number; gross: number }> | null;
  payments: Array<{ method: string; amount: number; tendered: number | null; changeGiven: number | null }>;
  fiscal: {
    state: string;
    receiptNo: string | null;
    zNo: number | null;
    printedAt: string | null;
    deviceSerial: string | null;
  } | null;
  footer: string[];
  isFiscalDevice: boolean;
}

export interface TopProduct {
  name: string;
  quantity: number;
  revenue: number;
  orders: number;
}

/** Gun gun ciro — grafik icin */
export interface RevenuePoint {
  day: string;
  cafe: number;
  store: number;
}

export interface HourlyPoint {
  hour: number;
  orders: number;
  revenue: number;
}

export interface FinanceReport {
  range: { from: string; to: string };
  revenue: { total: number; cafe: number; store: number; net: number; vat: number };
  expenses: { total: number; byCategory: Array<{ category: string; amount: number }> };
  /** Tuketilen ve zayi olan malzemenin maliyeti */
  materialCost: number;
  profit: number;
}

export interface FiscalDocumentRow {
  id: string;
  type: string;
  clientRef: string;
  total: number;
  state: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' | 'OFFLINE';
  receiptNo: string | null;
  zNo: number | null;
  deviceSerial: string | null;
  printedAt: string | null;
  error: string | null;
  createdAt: string;
  order: { code: string } | null;
  storeSale: { code: string } | null;
  createdBy: { name: string };
}

export interface PendingDocumentRow {
  id: string;
  clientRef: string;
  state: string;
  total: number;
  createdAt: string;
  order: { code: string; total: number } | null;
  createdBy: { name: string };
  payments: Array<{ method: string; amount: number }>;
}

export interface AuditRow {
  id: string;
  action: string;
  entity: string | null;
  entityId: string | null;
  before: unknown;
  after: unknown;
  createdAt: string;
  user: { name: string; role: Role } | null;
  device: { name: string } | null;
}

export interface BackupRun {
  startedAt: string;
  finishedAt: string;
  trigger: 'otomatik' | 'elle';
  file: string | null;
  bytes: number;
  uploaded: boolean;
  error: string | null;
}

export interface BackupStatus {
  enabled: boolean;
  cron: string;
  timezone: string;
  retentionDays: number;
  directory: string;
  cloud: { endpoint: string; bucket: string } | null;
  nextRun: string | null;
  running: boolean;
  last: BackupRun | null;
  files: Array<{ name: string; bytes: number; createdAt: string }>;
}

export interface DailyReport {
  date: string;
  revenue: { cafe: number; store: number; total: number; net: number; vat: number };
  counts: { cafeOrders: number; storeSales: number; openOrders: number };
  byPaymentMethod: Array<{ method: string; amount: number; count: number }>;
  expenses: number;
  discounts: number;
  treats: number;
  grossProfit: number;
}
