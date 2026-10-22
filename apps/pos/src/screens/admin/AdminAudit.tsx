import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { formatTRY } from '@denoor/shared';
import { api } from '../../lib/api';
import type { AuditRow } from '../../lib/types';

/**
 * Islem gunlugu.
 *
 * "Kasa neden eksik?" sorusunun cevabi burada durur: iskonto, ikram, satir
 * iptali, iade, kasadan para cikisi, puantaj duzeltmesi ve yedek islemleri
 * kim tarafindan, hangi cihazdan yapildi.
 */
const GROUPS: Array<{ key: string; label: string }> = [
  { key: '', label: 'Hepsi' },
  { key: 'order.discount', label: 'İskonto' },
  { key: 'order.line.treat', label: 'İkram' },
  { key: 'order.line.void', label: 'Satır iptali' },
  { key: 'order.cancel', label: 'Adisyon iptali' },
  { key: 'payment', label: 'Odeme / iade' },
  { key: 'store', label: 'Mağaza' },
  { key: 'shift', label: 'Kasa' },
  { key: 'expense', label: 'Gider' },
  { key: 'staff', label: 'Puantaj' },
  { key: 'user', label: 'Kullanıcı' },
  { key: 'backup', label: 'Yedek' },
];

const ACTION_LABEL: Record<string, string> = {
  'order.discount': 'İskonto uygulandı',
  'order.line.treat': 'İkram edildi',
  'order.line.void': 'Satır iptal edildi',
  'order.cancel': 'Adisyon iptal edildi',
  'order.move_table': 'Masa değiştirildi',
  'payment.take': 'Ödeme alındı',
  'payment.refund': 'İade yapıldı',
  'store.payment': 'Mağaza satışı',
  'store.return': 'Mağaza iadesi',
  'store.stock_adjust': 'Mağaza stoğu düzeltildi',
  'expense.create': 'Gider girildi',
  'shift.open': 'Kasa açıldı',
  'shift.close': 'Gün sonu alındı',
  'staff.timesheet_adjust': 'Puantaj düzeltildi',
  'user.create': 'Kullanıcı eklendi',
  'user.update': 'Kullanıcı değiştirildi',
  'backup.run': 'Yedek alındı',
  'backup.failed': 'Yedek ALINAMADI',
};

/** Kayit kimligi: cuid ise kisaltilir, dosya adi gibi okunur bir sey ise aynen */
function entityText(entity: string | null, entityId: string | null): string {
  if (!entity) return '—';
  const label = ENTITY_LABEL[entity] ?? entity;
  if (!entityId) return label;
  const readable = entityId.includes('.') || entityId.includes('-') || entityId.length <= 12;
  return `${label} ${readable ? entityId : `#${entityId.slice(-6)}`}`;
}

/** Kayit turleri — tabloda Ingilizce model adi gorunmesin */
const ENTITY_LABEL: Record<string, string> = {
  Order: 'Adisyon',
  OrderLine: 'Adisyon satırı',
  Payment: 'Ödeme',
  FiscalDocument: 'Mali belge',
  Shift: 'Kasa',
  Expense: 'Gider',
  StoreSale: 'Mağaza satışı',
  StoreReturn: 'Mağaza iadesi',
  StoreVariant: 'Mağaza ürünü',
  Ingredient: 'Malzeme',
  Product: 'Ürün',
  User: 'Kullanıcı',
  Device: 'Cihaz',
  TimeEntry: 'Puantaj',
  backup: 'Yedek',
};

/** Detay alanlari — kullanicinin okuyacagi karsiliklari */
const FIELD_LABEL: Record<string, string> = {
  amount: 'tutar',
  total: 'tutar',
  subtotal: 'ara toplam',
  price: 'fiyat',
  unitPrice: 'birim fiyat',
  tendered: 'verilen',
  change: 'para üstü',
  method: 'ödeme',
  category: 'kategori',
  reason: 'sebep',
  note: 'not',
  type: 'tur',
  state: 'durum',
  status: 'durum',
  quantity: 'adet',
  name: 'ad',
  role: 'rol',
  zReportNo: 'Z no',
  receiptNo: 'fiş no',
  difference: 'kasa farkı',
  countedCash: 'sayilan',
  expectedCash: 'olması gereken',
  openingFloat: 'açılış parası',
  discountType: 'iskonto türü',
  discountValue: 'iskonto',
  value: 'değer',
  bytes: 'boyut',
  trigger: 'baslatan',
  uploaded: 'buluta yüklendi',
  error: 'hata',
  minutes: 'dakika',
  active: 'aktif',
};

/** Kurus cinsinden tutulan alanlar — TL olarak gosterilir */
const MONEY_FIELDS = new Set([
  'amount',
  'total',
  'subtotal',
  'price',
  'unitPrice',
  'tendered',
  'change',
  'difference',
  'countedCash',
  'expectedCash',
  'openingFloat',
]);

const VALUE_LABEL: Record<string, string> = {
  CASH: 'Nakit',
  CARD: 'Kart',
  MEAL_CARD: 'Yemek kartı',
  TRANSFER: 'Havale',
  TREAT: 'İkram',
  ACCOUNT: 'Cari',
  SALE: 'Satış',
  RETURN: 'İade',
  REFUND: 'İade',
  COMPLETED: 'kesildi',
  OFFLINE: 'fişi bekliyor',
  FAILED: 'basarisiz',
  PENDING: 'sirada',
  IN_PROGRESS: 'cihazda',
  PERCENT: 'yüzde',
  AMOUNT: 'tutar',
  otomatik: 'gece yedeği',
  elle: 'elle',
};

function formatField(key: string, value: unknown): string {
  if (typeof value === 'boolean') return value ? 'evet' : 'hayir';
  if (key === 'bytes' && typeof value === 'number') return `${(value / 1024 / 1024).toFixed(1)} MB`;
  if (MONEY_FIELDS.has(key) && typeof value === 'number') return formatTRY(value);
  const text = String(value);
  return VALUE_LABEL[text] ?? text;
}

/** Degisiklik ozeti — JSON'u kullaniciya ham gostermemek icin */
function summarize(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value !== 'object') return String(value);
  return Object.entries(value as Record<string, unknown>)
    .filter(([key, item]) => {
      if (item === null || item === undefined || typeof item === 'object') return false;
      // Kimlikler kullaniciya bir sey anlatmaz
      return !/id$/i.test(key);
    })
    .map(([key, item]) => `${FIELD_LABEL[key] ?? key}: ${formatField(key, item)}`)
    .join(' · ');
}

export function AdminAudit() {
  const [group, setGroup] = useState('');
  const [limit, setLimit] = useState(100);

  const logs = useQuery({
    queryKey: ['reports', 'audit', group, limit],
    queryFn: () => api.get<AuditRow[]>(`/reports/audit?limit=${limit}${group ? `&action=${group}` : ''}`),
    refetchInterval: 120_000,
  });

  return (
    <div className="content">
      <div className="page-head">
        <h1>İşlem Günlüğü</h1>
        <span className="badge badge--navy">{(logs.data ?? []).length} kayit</span>
        <select
          className="input"
          style={{ marginLeft: 'auto', maxWidth: 150 }}
          value={limit}
          onChange={(event) => setLimit(Number(event.target.value))}
        >
          <option value={100}>Son 100</option>
          <option value={300}>Son 300</option>
          <option value={1000}>Son 1000</option>
        </select>
      </div>

      <div className="filters">
        {GROUPS.map((item) => (
          <button
            key={item.key || 'hepsi'}
            type="button"
            className={`chip${group === item.key ? ' chip--active' : ''}`}
            onClick={() => setGroup(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <table className="table">
        <thead>
          <tr>
            <th>Zaman</th>
            <th>Kim</th>
            <th>Cihaz</th>
            <th>İşlem</th>
            <th>Kayıt</th>
            <th>Detay</th>
          </tr>
        </thead>
        <tbody>
          {(logs.data ?? []).map((row) => (
            <tr key={row.id}>
              <td style={{ whiteSpace: 'nowrap' }}>{new Date(row.createdAt).toLocaleString('tr-TR')}</td>
              <td>{row.user?.name ?? 'sistem'}</td>
              <td>{row.device?.name ?? '—'}</td>
              <td>
                {ACTION_LABEL[row.action] ?? row.action}
                <div className="mono" style={{ color: 'var(--text-faint)' }}>{row.action}</div>
              </td>
              <td>{entityText(row.entity, row.entityId)}</td>
              <td style={{ color: 'var(--text-muted)' }}>
                {summarize(row.after) || summarize(row.before) || '—'}
              </td>
            </tr>
          ))}
          {(logs.data ?? []).length === 0 && (
            <tr>
              <td colSpan={6} style={{ color: 'var(--text-muted)' }}>
                Kayıt yok
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
