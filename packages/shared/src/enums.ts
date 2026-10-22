/**
 * Sistemin ortak sozlugu. Bu degerler Prisma semasindaki enum'larla birebir
 * ayni olmali — veritabani ile arayuz arasinda tek dogruluk kaynagi burasi.
 */

/**
 * Kullanici rolu.
 *
 * Roller isletmedeki ISTASYONA gore ayrilir, kidem basamagina gore degil:
 * kafede "mudur/personel" ayrimi yoktur, kasanin basinda kim varsa kasanin
 * isini yapar. Bir katman daha eklemek, gunun ortasinda iskonto icin mudur
 * aramak demekti.
 */
export const Role = {
  /** Isletme sahibi — her seyi gorur, uzaktan baglanir. Kasada oturmaz. */
  SAHIP: 'SAHIP',
  /** Kafe kasasi — TEK hesap, vardiya boyunca acik kalir */
  KAFE: 'KAFE',
  /** Magaza personeli — birden fazla kisi olabilir */
  MAGAZA: 'MAGAZA',
  /** Mutfak personeli — birden fazla kisi olabilir (stok kime yazildi belli olsun) */
  MUTFAK: 'MUTFAK',
} as const;
export type Role = (typeof Role)[keyof typeof Role];

/** Sistemin calistigi fiziksel cihaz tipi */
export const DeviceType = {
  /** Alt kat kafe kasasi (Windows, OKC + fis yazicisi bagli) */
  CAFE_REGISTER: 'CAFE_REGISTER',
  /** Ust kat magaza kasasi (Windows, barkod okuyucu + OKC) */
  STORE_REGISTER: 'STORE_REGISTER',
  /** Garson tableti — siparis girer, para almaz */
  WAITER_TABLET: 'WAITER_TABLET',
  /** Mutfak telefonu — stok dusumu ve mutfak kuyrugu */
  KITCHEN_PHONE: 'KITCHEN_PHONE',
  /** Yonetim paneli (tarayici) */
  ADMIN_PANEL: 'ADMIN_PANEL',
} as const;
export type DeviceType = (typeof DeviceType)[keyof typeof DeviceType];

/** Satis noktasi — kafe mi magaza mi */
export const SalesChannel = {
  CAFE: 'CAFE',
  STORE: 'STORE',
} as const;
export type SalesChannel = (typeof SalesChannel)[keyof typeof SalesChannel];

/** Adisyon durumu */
export const OrderStatus = {
  /** Acik masa — kalem eklenebilir */
  OPEN: 'OPEN',
  /** Odeme alindi, fis kesildi */
  PAID: 'PAID',
  /** Iptal edildi (mudur yetkisi) */
  CANCELLED: 'CANCELLED',
} as const;
export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

/** Adisyon kaleminin mutfak akisindaki durumu */
export const OrderLineStatus = {
  /** Girildi ama mutfaga iletilmedi */
  NEW: 'NEW',
  /** Mutfaga iletildi */
  SENT: 'SENT',
  /** Mutfak hazirladi */
  READY: 'READY',
  /** Masaya gitti */
  SERVED: 'SERVED',
  /** Iptal edildi */
  VOID: 'VOID',
} as const;
export type OrderLineStatus = (typeof OrderLineStatus)[keyof typeof OrderLineStatus];

/** Masanin anlik durumu (masa planinda renk olarak gorunur) */
export const TableStatus = {
  EMPTY: 'EMPTY',
  OCCUPIED: 'OCCUPIED',
  /** Musteri hesap istedi — garson tabletinden tetiklenir */
  BILL_REQUESTED: 'BILL_REQUESTED',
} as const;
export type TableStatus = (typeof TableStatus)[keyof typeof TableStatus];

/** Odeme tipi */
export const PaymentMethod = {
  CASH: 'CASH',
  CARD: 'CARD',
  /** Yemek karti (Multinet, Sodexo, Ticket vb.) */
  MEAL_CARD: 'MEAL_CARD',
  /** Havale / EFT / IBAN */
  TRANSFER: 'TRANSFER',
  /** Ikram — tahsilat yok, maliyet takibi icin kayit kalir */
  TREAT: 'TREAT',
  /** Cari hesaba (veresiye) — para sonra tahsil edilir */
  ACCOUNT: 'ACCOUNT',
} as const;
export type PaymentMethod = (typeof PaymentMethod)[keyof typeof PaymentMethod];

/** Odemenin OKC (yazarkasa) tarafindaki durumu */
export const OkcState = {
  /** Henuz cihaza gonderilmedi */
  PENDING: 'PENDING',
  /** Cihaza gonderildi, cevap bekleniyor — kurtarma bu durumdan yapilir */
  IN_PROGRESS: 'IN_PROGRESS',
  /** Mali fis basildi */
  COMPLETED: 'COMPLETED',
  /** Cihaz reddetti veya iptal edildi */
  FAILED: 'FAILED',
  /** Cihaz baglanamadi, fis elle/sonradan kesilecek */
  OFFLINE: 'OFFLINE',
} as const;
export type OkcState = (typeof OkcState)[keyof typeof OkcState];

/** Stok hareketinin sebebi */
export const StockMoveType = {
  /** Mal kabul — stok artar */
  PURCHASE: 'PURCHASE',
  /** Mutfakta kullanim — stok azalir */
  CONSUMPTION: 'CONSUMPTION',
  /** Fire / bozulma — stok azalir */
  WASTE: 'WASTE',
  /** Sayim sonrasi duzeltme — artabilir da azalabilir de */
  COUNT_ADJUST: 'COUNT_ADJUST',
  /** Magaza satisi — stok azalir */
  SALE: 'SALE',
  /** Musteri iadesi — stok artar */
  RETURN: 'RETURN',
  /** Depo/reyon transferi */
  TRANSFER: 'TRANSFER',
} as const;
export type StockMoveType = (typeof StockMoveType)[keyof typeof StockMoveType];

/** Kasa hareketi tipi */
export const CashMovementType = {
  /** Vardiya baslangic parasi */
  OPENING_FLOAT: 'OPENING_FLOAT',
  /** Kasaya elle para girisi */
  CASH_IN: 'CASH_IN',
  /** Kasadan elle para cikisi */
  CASH_OUT: 'CASH_OUT',
  /** Nakit satis */
  SALE: 'SALE',
  /** Nakit iade */
  REFUND: 'REFUND',
  /** Kasadan odenen gider */
  EXPENSE: 'EXPENSE',
  /** Vardiya kapanisinda sayilan tutar */
  CLOSING_COUNT: 'CLOSING_COUNT',
} as const;
export type CashMovementType = (typeof CashMovementType)[keyof typeof CashMovementType];

/** Vardiya durumu */
export const ShiftStatus = {
  OPEN: 'OPEN',
  CLOSED: 'CLOSED',
} as const;
export type ShiftStatus = (typeof ShiftStatus)[keyof typeof ShiftStatus];

/** Olcu birimi — mutfak malzemesi icin */
export const Unit = {
  /** Kilogram */
  KG: 'KG',
  /** Gram */
  G: 'G',
  /** Litre */
  L: 'L',
  /** Mililitre */
  ML: 'ML',
  /** Adet */
  PCS: 'PCS',
  /** Paket */
  PACK: 'PACK',
} as const;
export type Unit = (typeof Unit)[keyof typeof Unit];

/** Personel mesai kaydinin durumu */
export const AttendanceStatus = {
  /** Mesai devam ediyor */
  OPEN: 'OPEN',
  /** Cikis yapildi */
  CLOSED: 'CLOSED',
  /** Mudur elle duzeltti */
  ADJUSTED: 'ADJUSTED',
} as const;
export type AttendanceStatus = (typeof AttendanceStatus)[keyof typeof AttendanceStatus];
