import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Permission, formatTRY, formatTelefon, toKurus } from '@denoor/shared';
import { useAuth, useToast } from '../../app/providers';
import { DecimalInput, decimalValue } from '../../components/DecimalInput';
import { Modal } from '../../components/Modal';
import { ApiError, api } from '../../lib/api';
import { toInputText } from '../../lib/format';
import type { AccountEntry, CustomerAccount, CustomerAccountDetail } from '../../lib/types';

const ENTRY_LABEL: Record<AccountEntry['type'], string> = {
  SALE: 'Satış',
  COLLECTION: 'Tahsilat',
  REFUND: 'İade',
  ADJUSTMENT: 'Düzeltme',
};

const METHOD_LABEL: Record<string, string> = {
  CASH: 'Nakit',
  CARD: 'Kart',
  TRANSFER: 'Havale',
  ACCOUNT: 'Cari',
};

const TAHSILAT_TURLERI = ['CASH', 'CARD', 'TRANSFER'] as const;

const bosForm = {
  id: '',
  name: '',
  phone: '',
  taxNo: '',
  note: '',
  discountPercent: '',
  creditLimit: '',
  active: true,
};

const tarih = (iso: string) =>
  new Date(iso).toLocaleString('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

/**
 * Cari hesaplar (veresiye).
 *
 * Kasada: hesap acmak, borca bakmak, tahsilat almak. Yonetimde ek olarak
 * hesaba ozel iskonto, borc siniri ve eski programdan devreden borc
 * (acilis bakiyesi) girilir. Borc = ekstredeki hareketlerin toplami.
 */
export function CariHesaplar() {
  const client = useQueryClient();
  const toast = useToast();
  const { can } = useAuth();
  const yonetim = can(Permission.ACCOUNT_MANAGE);

  const [search, setSearch] = useState('');
  const [kapaliDahil, setKapaliDahil] = useState(false);
  const [form, setForm] = useState<typeof bosForm | null>(null);
  const [detayId, setDetayId] = useState<string | null>(null);
  const [tahsilat, setTahsilat] = useState<{ amount: string; method: (typeof TAHSILAT_TURLERI)[number]; note: string } | null>(null);
  const [duzeltme, setDuzeltme] = useState<{ yon: 'ekle' | 'dus'; amount: string; note: string } | null>(null);

  const accounts = useQuery({
    queryKey: ['accounts', 'list', search.trim(), kapaliDahil],
    queryFn: () => {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (kapaliDahil) params.set('all', '1');
      return api.get<CustomerAccount[]>(`/accounts?${params.toString()}`);
    },
  });

  const detay = useQuery({
    queryKey: ['accounts', 'detail', detayId],
    queryFn: () => api.get<CustomerAccountDetail>(`/accounts/${detayId}`),
    enabled: Boolean(detayId),
  });

  const fail = (error: unknown) =>
    toast.show(error instanceof ApiError ? error.message : 'İşlem yapılamadı', 'error');
  const yenile = () => void client.invalidateQueries({ queryKey: ['accounts'] });

  const kaydet = useMutation({
    mutationFn: () => {
      const f = form!;
      const body = {
        name: f.name.trim(),
        phone: f.phone.trim() || null,
        taxNo: f.taxNo.trim() || null,
        note: f.note.trim() || null,
        ...(yonetim
          ? {
              discountPercent: Math.round(decimalValue(f.discountPercent)),
              creditLimit: f.creditLimit.trim() ? toKurus(decimalValue(f.creditLimit)) : null,
            }
          : {}),
      };
      return f.id
        ? api.patch<CustomerAccount>(`/accounts/${f.id}`, { ...body, active: f.active })
        : api.post<CustomerAccount>('/accounts', body);
    },
    onSuccess: () => {
      yenile();
      toast.show('Hesap kaydedildi', 'success');
      setForm(null);
    },
    onError: fail,
  });

  const tahsilEt = useMutation({
    mutationFn: () =>
      api.post(`/accounts/${detayId}/collect`, {
        amount: toKurus(decimalValue(tahsilat!.amount)),
        method: tahsilat!.method,
        ...(tahsilat!.note.trim() ? { note: tahsilat!.note.trim() } : {}),
      }),
    onSuccess: () => {
      yenile();
      toast.show('Tahsilat kaydedildi', 'success');
      setTahsilat(null);
    },
    onError: fail,
  });

  const duzelt = useMutation({
    mutationFn: () => {
      const tutar = toKurus(decimalValue(duzeltme!.amount));
      return api.post(`/accounts/${detayId}/adjust`, {
        amount: duzeltme!.yon === 'ekle' ? tutar : -tutar,
        note: duzeltme!.note.trim(),
      });
    },
    onSuccess: () => {
      yenile();
      toast.show('Düzeltme kaydedildi', 'success');
      setDuzeltme(null);
    },
    onError: fail,
  });

  const liste = accounts.data ?? [];
  const toplamAlacak = liste.reduce((toplam, hesap) => toplam + Math.max(0, hesap.balance), 0);
  const d = detay.data;

  return (
    <div className="content">
      <div className="page-head">
        <h1>Cari Hesaplar</h1>
        <span className="badge badge--navy">Toplam alacak {formatTRY(toplamAlacak)}</span>
        <input
          className="input"
          type="search"
          style={{ maxWidth: 240 }}
          placeholder="Ad ya da telefon ara..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        {yonetim && (
          <button
            type="button"
            className={`chip${kapaliDahil ? ' chip--active' : ''}`}
            onClick={() => setKapaliDahil((deger) => !deger)}
          >
            Kapalı hesaplar
          </button>
        )}
        <button
          type="button"
          className="btn btn--primary"
          style={{ marginLeft: 'auto' }}
          onClick={() => setForm({ ...bosForm })}
        >
          + Yeni Hesap
        </button>
      </div>

      {liste.length === 0 && !accounts.isLoading && (
        <div className="empty">
          <div className="empty__icon">👤</div>
          {search.trim() ? 'Aramaya uyan hesap yok' : 'Henüz cari hesap yok'}
        </div>
      )}

      {liste.length > 0 && (
        <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th>Hesap</th>
                <th>Telefon</th>
                <th className="num">İskonto</th>
                <th className="num">Borç sınırı</th>
                <th className="num">Borç</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {liste.map((hesap) => (
                <tr key={hesap.id} style={hesap.active ? undefined : { opacity: 0.5 }}>
                  <td>
                    <strong>{hesap.name}</strong>
                    {!hesap.active && <span className="badge badge--danger" style={{ marginLeft: 6 }}>Kapalı</span>}
                  </td>
                  <td>{hesap.phone ? formatTelefon(hesap.phone) : '—'}</td>
                  <td className="num">{hesap.discountPercent > 0 ? `%${hesap.discountPercent}` : '—'}</td>
                  <td className="num">{hesap.creditLimit != null ? formatTRY(hesap.creditLimit) : '—'}</td>
                  <td className="num">
                    <span
                      className={`badge ${
                        hesap.creditLimit != null && hesap.balance >= hesap.creditLimit
                          ? 'badge--danger'
                          : hesap.balance > 0
                            ? 'badge--warn'
                            : ''
                      }`}
                    >
                      {hesap.balance < 0 ? `Alacaklı ${formatTRY(-hesap.balance)}` : formatTRY(hesap.balance)}
                    </span>
                  </td>
                  <td style={{ whiteSpace: 'nowrap', textAlign: 'right' }}>
                    <button type="button" className="btn btn--sm" onClick={() => setDetayId(hesap.id)}>
                      Ekstre / Tahsilat
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {detayId && (
        <Modal
          title={d?.name ?? 'Cari hesap'}
          onClose={() => setDetayId(null)}
          actions={
            d && (
              <>
                {yonetim && (
                  <>
                    <button
                      type="button"
                      className="btn"
                      onClick={() =>
                        setForm({
                          id: d.id,
                          name: d.name,
                          phone: d.phone ? formatTelefon(d.phone) : '',
                          taxNo: d.taxNo ?? '',
                          note: d.note ?? '',
                          discountPercent: d.discountPercent ? String(d.discountPercent) : '',
                          creditLimit: d.creditLimit != null ? toInputText(d.creditLimit / 100) : '',
                          active: d.active,
                        })
                      }
                    >
                      Düzenle
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => setDuzeltme({ yon: 'ekle', amount: '', note: '' })}
                    >
                      Borç düzelt
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="btn btn--send"
                  disabled={!d.active && d.balance <= 0}
                  onClick={() =>
                    setTahsilat({
                      amount: d.balance > 0 ? toInputText(d.balance / 100) : '',
                      method: 'CASH',
                      note: '',
                    })
                  }
                >
                  Tahsilat Al
                </button>
              </>
            )
          }
        >
          {!d && <div className="empty">Yükleniyor...</div>}
          {d && (
            <>
              <div className="totals__grand" style={{ marginBottom: 6 }}>
                <span>{d.balance < 0 ? 'Alacaklı' : 'Borç'}</span>
                <b className="num">{formatTRY(Math.abs(d.balance))}</b>
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>
                {[
                  d.phone ? formatTelefon(d.phone) : null,
                  d.taxNo ? `VKN/TC ${d.taxNo}` : null,
                  d.discountPercent > 0 ? `%${d.discountPercent} iskonto` : null,
                  d.creditLimit != null ? `Sınır ${formatTRY(d.creditLimit)}` : null,
                  d.note,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </div>

              {d.entries.length === 0 ? (
                <div className="empty">Henüz hareket yok</div>
              ) : (
                <div style={{ maxHeight: 380, overflowY: 'auto' }}>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Tarih</th>
                        <th>İşlem</th>
                        <th className="num">Tutar</th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.entries.map((entry) => (
                        <tr key={entry.id}>
                          <td style={{ whiteSpace: 'nowrap' }}>{tarih(entry.createdAt)}</td>
                          <td>
                            {ENTRY_LABEL[entry.type]}
                            {entry.code ? ` · ${entry.code}` : ''}
                            {entry.type === 'COLLECTION' && entry.method
                              ? ` · ${METHOD_LABEL[entry.method] ?? entry.method}`
                              : ''}
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                              {[entry.createdBy?.name, entry.note].filter(Boolean).join(' · ')}
                            </div>
                          </td>
                          <td
                            className="num"
                            style={{ color: entry.amount > 0 ? 'var(--red)' : 'var(--green, inherit)' }}
                          >
                            {entry.amount > 0 ? '+' : '−'}
                            {formatTRY(Math.abs(entry.amount))}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </Modal>
      )}

      {form && (
        <Modal
          title={form.id ? 'Hesabı Düzenle' : 'Yeni Cari Hesap'}
          onClose={() => setForm(null)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setForm(null)}>
                Vazgeç
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={form.name.trim().length < 2 || kaydet.isPending}
                onClick={() => kaydet.mutate()}
              >
                Kaydet
              </button>
            </>
          }
        >
          <div className="field">
            <label htmlFor="c-ad">Ad soyad / firma</label>
            <input
              id="c-ad"
              className="input"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              autoFocus
            />
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <div className="field" style={{ flex: 1 }}>
              <label htmlFor="c-tel">Telefon</label>
              <input
                id="c-tel"
                className="input"
                inputMode="tel"
                value={form.phone}
                onChange={(event) => setForm({ ...form, phone: event.target.value })}
              />
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label htmlFor="c-vkn">VKN / TC (isteğe bağlı)</label>
              <input
                id="c-vkn"
                className="input"
                inputMode="numeric"
                value={form.taxNo}
                onChange={(event) => setForm({ ...form, taxNo: event.target.value })}
              />
            </div>
          </div>

          {yonetim ? (
            <div style={{ display: 'flex', gap: 12 }}>
              <div className="field" style={{ flex: 1 }}>
                <label htmlFor="c-isk">Hesaba özel iskonto</label>
                <DecimalInput
                  id="c-isk"
                  value={form.discountPercent}
                  onChange={(text) => setForm({ ...form, discountPercent: text })}
                  suffix="%"
                  placeholder="0"
                />
              </div>
              <div className="field" style={{ flex: 1 }}>
                <label htmlFor="c-limit">Borç sınırı (boş = sınırsız)</label>
                <DecimalInput
                  id="c-limit"
                  value={form.creditLimit}
                  onChange={(text) => setForm({ ...form, creditLimit: text })}
                  suffix="₺"
                />
              </div>
            </div>
          ) : (
            <p className="hint">İskonto ve borç sınırını işletme sahibi yönetim panelinden belirler.</p>
          )}

          <div className="field">
            <label htmlFor="c-not">Not</label>
            <input
              id="c-not"
              className="input"
              value={form.note}
              onChange={(event) => setForm({ ...form, note: event.target.value })}
            />
          </div>

          {form.id && yonetim && (
            <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) => setForm({ ...form, active: event.target.checked })}
              />
              Hesap açık (kapalı hesaba satış yazılamaz, tahsilat alınabilir)
            </label>
          )}
        </Modal>
      )}

      {tahsilat && d && (
        <Modal
          title={`Tahsilat · ${d.name}`}
          onClose={() => setTahsilat(null)}
          locked={tahsilEt.isPending}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setTahsilat(null)}>
                Vazgeç
              </button>
              <button
                type="button"
                className="btn btn--send"
                disabled={decimalValue(tahsilat.amount) <= 0 || tahsilEt.isPending}
                onClick={() => tahsilEt.mutate()}
              >
                {formatTRY(toKurus(decimalValue(tahsilat.amount)))} tahsil et
              </button>
            </>
          }
        >
          <div className="field">
            <label htmlFor="t-tutar">Tutar</label>
            <DecimalInput
              id="t-tutar"
              value={tahsilat.amount}
              onChange={(text) => setTahsilat({ ...tahsilat, amount: text })}
              suffix="₺"
            />
          </div>
          <div className="chiprow" style={{ marginBottom: 12 }}>
            {TAHSILAT_TURLERI.map((tur) => (
              <button
                key={tur}
                type="button"
                className={`chip${tahsilat.method === tur ? ' chip--active' : ''}`}
                onClick={() => setTahsilat({ ...tahsilat, method: tur })}
              >
                {METHOD_LABEL[tur]}
              </button>
            ))}
          </div>
          {tahsilat.method === 'CASH' && (
            <p className="hint">Nakit tahsilat kasaya girer; bu cihazda bugünün kasası açık olmalı.</p>
          )}
          <div className="field">
            <label htmlFor="t-not">Not (isteğe bağlı)</label>
            <input
              id="t-not"
              className="input"
              value={tahsilat.note}
              onChange={(event) => setTahsilat({ ...tahsilat, note: event.target.value })}
            />
          </div>
        </Modal>
      )}

      {duzeltme && d && (
        <Modal
          title={`Borç düzeltme · ${d.name}`}
          onClose={() => setDuzeltme(null)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setDuzeltme(null)}>
                Vazgeç
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={
                  decimalValue(duzeltme.amount) <= 0 || duzeltme.note.trim().length < 2 || duzelt.isPending
                }
                onClick={() => duzelt.mutate()}
              >
                Kaydet
              </button>
            </>
          }
        >
          <div className="chiprow" style={{ marginBottom: 12 }}>
            <button
              type="button"
              className={`chip${duzeltme.yon === 'ekle' ? ' chip--active' : ''}`}
              onClick={() => setDuzeltme({ ...duzeltme, yon: 'ekle' })}
            >
              Borç ekle
            </button>
            <button
              type="button"
              className={`chip${duzeltme.yon === 'dus' ? ' chip--active' : ''}`}
              onClick={() => setDuzeltme({ ...duzeltme, yon: 'dus' })}
            >
              Borç düş
            </button>
          </div>
          <div className="field">
            <label htmlFor="d-tutar">Tutar</label>
            <DecimalInput
              id="d-tutar"
              value={duzeltme.amount}
              onChange={(text) => setDuzeltme({ ...duzeltme, amount: text })}
              suffix="₺"
            />
          </div>
          <div className="field">
            <label htmlFor="d-not">Açıklama</label>
            <input
              id="d-not"
              className="input"
              placeholder="Örn. eski programdan devreden borç"
              value={duzeltme.note}
              onChange={(event) => setDuzeltme({ ...duzeltme, note: event.target.value })}
            />
          </div>
          <p className="hint">Nakit/kart hareketi değildir; kasaya yazılmaz. Ekstrede "Düzeltme" olarak görünür.</p>
        </Modal>
      )}
    </div>
  );
}
