import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Permission, formatTRY, formatTelefon, normalizeTelefon } from '@denoor/shared';
import { useAuth, useToast } from '../../app/providers';
import { CariSecici } from '../../components/CariSecici';
import { Modal } from '../../components/Modal';
import { ApiError, api } from '../../lib/api';
import type { StoreCustomerHistory, StoreCustomerRow, StoreSaleRow } from '../../lib/types';

const tarih = (value?: string | null) =>
  value
    ? new Date(value).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : '—';

const tarihSaat = (value?: string | null) => (value ? new Date(value).toLocaleString('tr-TR') : '—');

/** Bir satirin kac adedi iade edilmis (varyant bazinda, satirlara sirayla dusulur) */
function iadeEdilenler(sale: StoreSaleRow): Record<string, number> {
  const kalanIade = new Map<string, number>();
  for (const iade of sale.returns ?? []) {
    for (const line of iade.lines) {
      kalanIade.set(line.variantId, (kalanIade.get(line.variantId) ?? 0) + line.quantity);
    }
  }
  const sonuc: Record<string, number> = {};
  for (const line of sale.lines) {
    const dusulecek = line.variantId ? Math.min(line.quantity, kalanIade.get(line.variantId) ?? 0) : 0;
    if (line.variantId) kalanIade.set(line.variantId, (kalanIade.get(line.variantId) ?? 0) - dusulecek);
    sonuc[line.id] = dusulecek;
  }
  return sonuc;
}

/**
 * Magaza musteri defteri.
 *
 * Burasi KAYIT yeridir: musteri acilir, adi ve telefonu duzeltilir, gecmisi
 * okunur. Iade islemi burada yapilmaz — o Magaza Iade ekranidir; buradaki
 * "Iade al" dugmesi kasiyeri musteri secili halde oraya goturur. Ayrim
 * bilerek boyle: defter kasa kapaliyken de acilir, iade ise acik kasa ister
 * cunku kasadan para cikarir.
 *
 * Musteriyi ayirt eden sey telefondur; ayni numara ikinci kez yazildiginda
 * yeni kayit acilmaz, alisveris mevcut kisinin altina eklenir.
 */
export function StoreCustomers() {
  const navigate = useNavigate();
  const client = useQueryClient();
  const toast = useToast();
  const { can } = useAuth();
  const yonetim = can(Permission.ACCOUNT_MANAGE);

  const [arama, setArama] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [yeniMusteri, setYeniMusteri] = useState(false);
  const [duzenle, setDuzenle] = useState<{ name: string; phone: string; note: string } | null>(null);

  const customers = useQuery({
    queryKey: ['store-customers', 'defter', arama.trim()],
    queryFn: () => {
      const params = new URLSearchParams({ tumu: '1' });
      if (arama.trim()) params.set('search', arama.trim());
      return api.get<StoreCustomerRow[]>(`/store/customers?${params.toString()}`);
    },
  });

  const history = useQuery({
    queryKey: ['store-customer', customerId],
    queryFn: () => api.get<StoreCustomerHistory>(`/store/customers/${customerId}`),
    enabled: Boolean(customerId),
  });

  const musteri = history.data?.customer ?? null;
  const satislar = history.data?.sales ?? [];
  const ozet = (customers.data ?? []).find((row) => row.id === customerId) ?? null;

  /** Butun satislarin kalemleri tek listede — "ne almisti?" sorusu icin */
  const urunler = useMemo(
    () =>
      satislar.flatMap((sale) => {
        const iade = iadeEdilenler(sale);
        return sale.lines.map((line) => ({
          key: line.id,
          sale,
          line,
          iadeAdet: iade[line.id] ?? 0,
        }));
      }),
    [satislar],
  );

  const iadeler = useMemo(
    () =>
      satislar
        .flatMap((sale) => (sale.returns ?? []).map((iade) => ({ ...iade, sale })))
        .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '')),
    [satislar],
  );

  const toplamTutar = satislar.reduce((toplam, sale) => toplam + sale.total, 0);
  const toplamAdet = urunler.reduce((toplam, satir) => toplam + satir.line.quantity, 0);

  const kaydet = useMutation({
    mutationFn: () =>
      api.patch(`/accounts/${customerId}`, {
        name: duzenle!.name.trim(),
        phone: duzenle!.phone.trim() || null,
        note: duzenle!.note.trim() || null,
      }),
    onSuccess: () => {
      toast.show('Müşteri güncellendi', 'success');
      void client.invalidateQueries({ queryKey: ['store-customers'] });
      void client.invalidateQueries({ queryKey: ['store-customer', customerId] });
      void client.invalidateQueries({ queryKey: ['accounts'] });
      setDuzenle(null);
    },
    onError: (error) =>
      toast.show(error instanceof ApiError ? error.message : 'Müşteri güncellenemedi', 'error'),
  });

  const numaraHane = normalizeTelefon(duzenle?.phone)?.length ?? 0;
  const duzenlemeGecerli =
    (duzenle?.name.trim().length ?? 0) >= 2 && (numaraHane === 0 || numaraHane >= 10);

  return (
    <div className="content">
      <div className="page-head">
        <h1>Mağaza Müşterileri</h1>
        <span className="badge badge--navy">{customers.data?.length ?? 0} kayıt</span>
        <input
          className="input"
          type="search"
          inputMode="tel"
          style={{ maxWidth: 260 }}
          placeholder="Telefon ya da ad ara..."
          value={arama}
          onChange={(event) => setArama(event.target.value)}
        />
        <button
          type="button"
          className="btn btn--primary"
          style={{ marginLeft: 'auto' }}
          onClick={() => setYeniMusteri(true)}
        >
          + Yeni Müşteri
        </button>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(260px, 340px) minmax(0, 1fr)',
          gap: 16,
          alignItems: 'start',
        }}
      >
        {/* ------------------------------------------------ sol: defter */}
        <div className="card" style={{ padding: 14 }}>
          {customers.isLoading && <p className="hint">Yükleniyor…</p>}
          {customers.data?.length === 0 && !customers.isLoading && (
            <div className="empty">
              {arama.trim()
                ? 'Bu numara ya da ada kayıtlı müşteri yok.'
                : 'Henüz müşteri yok. "+ Yeni Müşteri" ile ad soyad ve telefonu kaydedin.'}
            </div>
          )}
          <div style={{ display: 'grid', gap: 8, maxHeight: 620, overflowY: 'auto' }}>
            {(customers.data ?? []).map((row) => (
              <button
                key={row.id}
                type="button"
                className={`btn${row.id === customerId ? ' btn--primary' : ''}`}
                style={{
                  display: 'grid',
                  gap: 2,
                  justifyItems: 'start',
                  textAlign: 'left',
                  minHeight: 62,
                  padding: '10px 12px',
                }}
                onClick={() => setCustomerId(row.id)}
              >
                <strong>{row.name}</strong>
                <span style={{ fontSize: 12, opacity: 0.8 }}>
                  {row.phone ? formatTelefon(row.phone) : 'Telefon yok'}
                </span>
                <span style={{ fontSize: 12, opacity: 0.8 }}>
                  {row.saleCount > 0
                    ? `${row.saleCount} alışveriş · ${formatTRY(row.totalSpent)} · son ${tarih(row.lastSaleAt)}`
                    : 'Henüz alışveriş yok'}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* ------------------------------------------- sag: musteri karti */}
        <div style={{ display: 'grid', gap: 16 }}>
          {!customerId && <div className="empty">Soldan müşteri seçin.</div>}

          {musteri && (
            <div className="card" style={{ padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <h2 style={{ margin: 0 }}>{musteri.name}</h2>
                  <p className="hint" style={{ margin: '4px 0 0' }}>
                    {musteri.phone ? formatTelefon(musteri.phone) : 'Telefon yok'}
                    {musteri.discountPercent > 0 ? ` · %${musteri.discountPercent} iskonto` : ''}
                    {musteri.note ? ` · ${musteri.note}` : ''}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  {yonetim && (
                    <button
                      type="button"
                      className="btn btn--sm"
                      onClick={() =>
                        setDuzenle({
                          name: musteri.name,
                          phone: musteri.phone ? formatTelefon(musteri.phone) : '',
                          note: musteri.note ?? '',
                        })
                      }
                    >
                      Düzenle
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn--sm"
                    disabled={satislar.length === 0}
                    onClick={() => navigate(`/magaza/iade?musteri=${musteri.id}`)}
                  >
                    ↩️ İade al
                  </button>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                  gap: 12,
                  marginTop: 14,
                }}
              >
                <div>
                  <div className="hint" style={{ margin: 0 }}>
                    Alışveriş
                  </div>
                  <strong className="num">{satislar.length}</strong>
                </div>
                <div>
                  <div className="hint" style={{ margin: 0 }}>
                    Toplam
                  </div>
                  <strong className="num">{formatTRY(toplamTutar)}</strong>
                </div>
                <div>
                  <div className="hint" style={{ margin: 0 }}>
                    Ürün
                  </div>
                  <strong className="num">{toplamAdet}</strong>
                </div>
                <div>
                  <div className="hint" style={{ margin: 0 }}>
                    İade
                  </div>
                  <strong className="num">
                    {iadeler.length}
                    {ozet && ozet.returnTotal > 0 ? ` · ${formatTRY(ozet.returnTotal)}` : ''}
                  </strong>
                </div>
              </div>
            </div>
          )}

          {customerId && history.isLoading && <p className="hint">Yükleniyor…</p>}

          {musteri && satislar.length === 0 && !history.isLoading && (
            <div className="empty">
              Bu müşterinin kayıtlı alışverişi yok. Satış ekranında müşteri olarak seçildiğinde
              aldıkları burada birikir.
            </div>
          )}

          {musteri && urunler.length > 0 && (
            <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
              <div style={{ padding: '12px 14px 0' }}>
                <strong>Aldığı ürünler</strong>
              </div>
              <table className="table">
                <thead>
                  <tr>
                    <th>Ürün</th>
                    <th>Tarih</th>
                    <th>Fiş</th>
                    <th className="num">Adet</th>
                    <th className="num">Tutar</th>
                  </tr>
                </thead>
                <tbody>
                  {urunler.map(({ key, sale, line, iadeAdet }) => (
                    <tr key={key} style={iadeAdet >= line.quantity ? { opacity: 0.55 } : undefined}>
                      <td>
                        <div>{line.name}</div>
                        {(line.size || line.color || line.barcode) && (
                          <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                            {[line.size, line.color].filter(Boolean).join(' · ')}
                            {line.barcode ? ` · ${line.barcode}` : ''}
                          </div>
                        )}
                        {iadeAdet > 0 && (
                          <div style={{ fontSize: 12, fontWeight: 700 }}>
                            {iadeAdet >= line.quantity ? 'İade edildi' : `${iadeAdet} adet iade edildi`}
                          </div>
                        )}
                      </td>
                      <td>{tarih(sale.closedAt ?? sale.createdAt)}</td>
                      <td>{sale.code}</td>
                      <td className="num">{line.quantity}</td>
                      <td className="num">{formatTRY(line.gross)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {musteri && iadeler.length > 0 && (
            <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
              <div style={{ padding: '12px 14px 0' }}>
                <strong>İade geçmişi</strong>
              </div>
              <table className="table">
                <tbody>
                  {iadeler.map((iade, index) => (
                    <tr key={iade.id ?? `${iade.sale.id}-${index}`}>
                      <td>
                        <div>
                          {iade.sale.code} · {iade.type === 'EXCHANGE' ? 'Değişim' : 'İade'}
                        </div>
                        <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                          {tarihSaat(iade.createdAt)}
                          {iade.reason ? ` · ${iade.reason}` : ''}
                          {iade.createdBy ? ` · ${iade.createdBy.name}` : ''}
                        </div>
                      </td>
                      <td className="num">{formatTRY(iade.total ?? 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {yeniMusteri && (
        <CariSecici
          mode="musteri"
          selectedId={null}
          onSelect={(account) => {
            setYeniMusteri(false);
            if (account) {
              setCustomerId(account.id);
              void client.invalidateQueries({ queryKey: ['store-customers'] });
            }
          }}
          onClose={() => setYeniMusteri(false)}
        />
      )}

      {duzenle && (
        <Modal
          title="Müşteriyi düzenle"
          onClose={() => setDuzenle(null)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setDuzenle(null)}>
                Vazgeç
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={!duzenlemeGecerli || kaydet.isPending}
                onClick={() => kaydet.mutate()}
              >
                Kaydet
              </button>
            </>
          }
        >
          <div className="field">
            <label htmlFor="m-ad">Ad soyad</label>
            <input
              id="m-ad"
              className="input"
              value={duzenle.name}
              onChange={(event) => setDuzenle({ ...duzenle, name: event.target.value })}
              autoFocus
            />
          </div>
          <div className="field">
            <label htmlFor="m-tel">Telefon</label>
            <input
              id="m-tel"
              className="input"
              inputMode="tel"
              value={duzenle.phone}
              onChange={(event) => setDuzenle({ ...duzenle, phone: event.target.value })}
              placeholder="0555 123 45 67"
            />
            <p className="hint">
              Numara kimliktir: başka müşteride kayıtlıysa kaydedilmez, uyarı verir.
            </p>
          </div>
          <div className="field">
            <label htmlFor="m-not">Not</label>
            <input
              id="m-not"
              className="input"
              value={duzenle.note}
              onChange={(event) => setDuzenle({ ...duzenle, note: event.target.value })}
              placeholder="Beden 38 · kızı için alıyor..."
            />
          </div>
        </Modal>
      )}
    </div>
  );
}
