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
  /** Secilen cari hesap — iskontosu adisyona uygulanmistir */
  account?: { id: string; name: string; discountPercent: number } | null;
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

/**
 * Magaza satisi.
 *
 * Iade ekrani bunu kullanir: iade tutari bugunku etiketten degil, satirin
 * `gross` degerinden (musterinin gercekten odedigi tutar) hesaplanir.
 */
export interface StoreSaleRow {
  id: string;
  code: string;
  status: string;
  total: number;
  createdAt: string;
  closedAt: string | null;
  createdBy: { name: string } | null;
  /** Musteri (cari) kaydi: telefonu kimlik, iade de cariye yazilabilir */
  account?: { id: string; name: string; phone?: string | null } | null;
  lines: Array<{
    id: string;
    variantId: string | null;
    name: string;
    size: string | null;
    color: string | null;
    barcode: string | null;
    quantity: number;
    unitPrice: number;
    gross: number;
  }>;
  /** Bu satistan yapilmis iadeler — kalan iade edilebilir adet buradan cikar */
  returns?: Array<{
    id?: string;
    createdAt?: string;
    type?: 'RETURN' | 'EXCHANGE';
    reason?: string | null;
    total?: number;
    createdBy?: { name: string } | null;
    lines: Array<{ variantId: string; quantity: number }>;
  }>;
}

/**
 * Magazadan alisveris yapmis musteri.
 *
 * Iade ekrani bu listeyle baslar: kasiyer once kisiyi bulur, sonra onun
 * satislarina iner. Numara kimlik oldugu icin liste telefonla aranir.
 */
export interface StoreCustomerRow {
  id: string;
  name: string;
  phone: string | null;
  discountPercent: number;
  active: boolean;
  saleCount: number;
  /** Kurus */
  totalSpent: number;
  lastSaleAt: string | null;
  returnCount: number;
  /** Kurus */
  returnTotal: number;
  lastReturnAt: string | null;
}

export interface StoreCustomerHistory {
  customer: {
    id: string;
    name: string;
    phone: string | null;
    discountPercent: number;
    note: string | null;
  };
  /** Musterinin BUTUN odenmis satislari — tarih siniri yok */
  sales: StoreSaleRow[];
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
    /** Stok kodu (Excel'deki "Stok Kodu") */
    sku: string | null;
    price: number;
    /** Alis fiyati (kurus); girilmemisse null */
    cost: number | null;
    stock: number;
    critical: boolean;
    criticalStock: number;
  }>;
}

export type TenantStatus = 'TRIAL' | 'ACTIVE' | 'PAST_DUE' | 'SUSPENDED' | 'CANCELLED';

export interface Session {
  user: { id: string; name: string; role: Role };
  device: { id: string; name: string; type: DeviceType };
  /** Cihazin bagli oldugu birim — satis ve stok buraya yazilir */
  outlet: { id: string; name: string; kind: 'CAFE' | 'STORE' };
  /** Cihazin bagli oldugu isletme ve abonelik durumu */
  tenant: {
    id: string;
    name: string;
    slug: string;
    logoUrl: string | null;
    plan: string;
    status: TenantStatus;
    trialEndsAt: string | null;
    currentPeriodEnd: string | null;
  };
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
  /** Onceki kasa gununden acik kalmis; satis almaz, once kapatilmali */
  stale?: boolean;
}

/**
 * Esit bolme onizlemesi.
 *
 * Parca tutarlarini SUNUCU hesaplar; ekran yalnizca gosterir ve "kacinci
 * parca" bilgisini geri gonderir. Tutar ekranda hesaplansaydi yuvarlama
 * farki dogrudan mali kayda girerdi.
 */
export interface SplitPlan {
  mode: 'EQUAL';
  people: number;
  total: number;
  paid: number;
  due: number;
  parts: Array<{ share: number; amount: number }>;
}

/** Kisi bazli bolmede sunucuya gonderilen bolme bicimi */
export type SplitInput =
  | { mode: 'EQUAL'; people: number; share: number }
  /** quantities: kalem id -> kac adedi odeniyor (verilmeyen kalemin tamami) */
  | { mode: 'LINES'; lineIds: string[]; quantities?: Record<string, number> };

/** Iki adisyonun birlestirilmesi sonucu */
export interface MergeResult {
  order: Order;
  /** Iptal edilen kaynak adisyonun numarasi */
  mergedFrom: string;
  movedLines: number;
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
  lines: Array<{
    name: string;
    quantity: number;
    unitPrice: number;
    gross: number;
    isTreat: boolean;
    /** Fiste urunun yaninda "%10" olarak yazilir */
    vatRate?: number | null;
  }>;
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
  payments: Array<{ method: string; amount: number }>;
  /** Iade belgesinde para bu yontemle geri verildi */
  refunds: Array<{ method: string; amount: number }>;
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

export interface PaymentMethodRow {
  method: string;
  amount: number;
  count: number;
}

/**
 * Yonetim panelinin ozet ekrani (/reports/dashboard). Sahibin "bugun nasil
 * gidiyor" sorusunu tek istekte cevaplar; takip ekranlari da buradan beslenir.
 */
export interface DashboardReport {
  date: string;
  today: {
    revenue: number;
    cafeRevenue: number;
    storeRevenue: number;
    /** Cariye yazilan, henuz tahsil edilmemis satis (ciroya dahil degil) */
    onAccount: number;
    cafeOnAccount?: number;
    storeOnAccount?: number;
    /** Bugun tahsil edilen cari borc (ciroya dahil) */
    collected: number;
    orders: number;
    guests: number;
    avgTicket: number;
    discounts: number;
    treats: number;
    expenses: number;
    profit: number;
  };
  compare: {
    yesterday: { revenue: number; orders: number; guests: number; avgTicket: number };
    lastWeekSameDay: { revenue: number; orders: number; guests: number; avgTicket: number };
    avg7: { revenue: number; orders: number; guests: number; avgTicket: number };
  };
  hourly: Array<{ hour: number; revenue: number; orders: number }>;
  byPaymentMethod: PaymentMethodRow[];
  byPaymentMethodChannel?: { cafe: PaymentMethodRow[]; store: PaymentMethodRow[] };
  topProducts: Array<{ name: string; quantity: number; revenue: number }>;
  attention: {
    openOrders: number;
    criticalStock: number;
    pendingReceipts: number;
    openShifts: number;
    noShiftOpen: boolean;
  };
  labor: { people: number; minutes: number; cost: number };
}

export interface StockValue {
  kitchenValue: number;
  storeValue: number;
  storeUnits: number;
  total: number;
}

/** Bir stok hareketi (/inventory/history) — kim, ne zaman, ne kadar girdi/dustu */
export interface StockMoveRow {
  id: string;
  type: 'PURCHASE' | 'CONSUMPTION' | 'WASTE' | 'COUNT_ADJUST' | 'SALE' | 'RETURN' | 'TRANSFER';
  quantity: string;
  beforeQty: string;
  afterQty: string;
  unitCost: number | null;
  note: string | null;
  createdAt: string;
  ingredient: { name: string; unit: string };
  createdBy: { name: string } | null;
}

/** Masa raporu (/reports/tables) */
export interface TableReport {
  range: { from: string; to: string };
  tables: Array<{
    tableId: string;
    tableName: string;
    areaName: string | null;
    visits: number;
    revenue: number;
    avgTicket: number;
    avgMinutes: number;
    maxMinutes: number;
    guests: number;
    perGuest: number;
    revenuePerHour: number;
  }>;
}

/** Personel performansi (/reports/staff-performance) */
export interface StaffPerfRow {
  userId: string;
  userName: string;
  orders: number;
  revenue: number;
  guests: number;
  avgTicket: number;
  discounts: number;
  treats: number;
  voidedLines: number;
  avgMinutes: number;
  givenAwayPercent: number;
}

/** Stok denetimi (/reports/stock-audit) — isletme sahibinin uzaktan baktigi rapor */
export interface StockAuditRow {
  ingredientId: string;
  name: string;
  unit: string;
  unitCost: number;
  /** Mal kabul */
  purchased: number;
  /** Recete geregi kullanilan — satisin karsiligi var, kayip DEGIL */
  consumed: number;
  /** Fire: dokulen/bozulan */
  wasted: number;
  /** Sayimda eksik cikan */
  countShort: number;
  /** Sayimda fazla cikan */
  countOver: number;
  currentQty: number;
  criticalQty: number;
  /** (fire + sayim eksigi) x birim maliyet, kurus */
  lossValue: number;
  durum: 'TUKENDI' | 'KRITIK' | 'NORMAL';
}

export interface StockAuditReport {
  from: string;
  to: string;
  rows: StockAuditRow[];
  ozet: {
    wasteValue: number;
    shortValue: number;
    lossValue: number;
    purchaseValue: number;
    tukenenSayisi: number;
    kritikSayisi: number;
  };
}

/** Derleme damgasi — vite.config.ts icindeki `define` ile gomulur */
declare global {
  const __SURUM__: string;
}

/** Cari hesap (veresiye). `balance` arti ise musterinin borcu vardir. */
export interface CustomerAccount {
  id: string;
  name: string;
  phone: string | null;
  taxNo: string | null;
  note: string | null;
  discountPercent: number;
  /** Kurus; bos = sinir yok */
  creditLimit: number | null;
  active: boolean;
  balance: number;
  createdAt: string;
}

export interface AccountEntry {
  id: string;
  type: 'SALE' | 'COLLECTION' | 'REFUND' | 'ADJUSTMENT';
  /** Kurus; arti borc, eksi tahsilat/iade */
  amount: number;
  method: string | null;
  note: string | null;
  /** Adisyon ya da satis kodu */
  code: string | null;
  createdAt: string;
  createdBy: { name: string } | null;
}

export interface CustomerAccountDetail extends CustomerAccount {
  entries: AccountEntry[];
}

/** Mutfak recete defterinde bir bilesen: tart hamuru, krema, kaplama sos... */
export interface KitchenRecipeComponent {
  title: string;
  items: string[];
  /** Bu bilesenin cikardigi adet: "12 adet" */
  yield?: string | null;
}

/** Mutfak recete karti (/recipes) */
export interface KitchenRecipe {
  id: string;
  name: string;
  group: string;
  components: KitchenRecipeComponent[];
  steps: string[];
  yieldNote: string | null;
  note: string | null;
  sortOrder: number;
  active: boolean;
}
