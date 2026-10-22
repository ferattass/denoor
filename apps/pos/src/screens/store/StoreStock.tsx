import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Permission, formatTRY, toKurus } from '@denoor/shared';
import { useAuth, useToast } from '../../app/providers';
import { Barkod } from '../../components/Barkod';
import { DecimalInput, decimalValue } from '../../components/DecimalInput';
import { EtiketModal, type EtiketKalem, type EtiketUrun } from '../../components/EtiketModal';
import { Modal } from '../../components/Modal';
import { ProductThumb } from '../../components/ProductThumb';
import { ApiError, api } from '../../lib/api';
import { alisYazisi, toInputText } from '../../lib/format';
import type { StoreProductRow } from '../../lib/types';

/** Bir beden/renk icin etiket kalemi — "stok adedi kadar bas" icin stok da tasinir */
function etiketKalemi(
  product: StoreProductRow,
  variant: StoreProductRow['variants'][number],
): EtiketKalem {
  return {
    urun: {
      name: product.name,
      size: variant.size,
      color: variant.color,
      barcode: variant.barcode,
      price: variant.price,
    },
    adet: 1,
    stok: variant.stock,
  };
}

/**
 * Stok matrisi.
 *
 * Beden satir, renk sutun. Kritik stoktaki hucre kirmizi olur — hangi
 * bedenin bittigi tek bakista gorunur, siparis buna gore verilir.
 */
export function StoreStock() {
  const client = useQueryClient();
  const toast = useToast();
  const { can } = useAuth();
  const [adjust, setAdjust] = useState<{
    variantId: string;
    label: string;
    stock: number;
    etiket: EtiketUrun;
  } | null>(null);
  /** Koli gelince stok girilen yerde etiketi de basilsin; ayri ekrana gidilmesin */
  const [etiketFor, setEtiketFor] = useState<EtiketKalem[] | null>(null);
  /**
   * Urun detayi.
   *
   * Matris yalnizca adet gosterir; barkod, stok kodu ve fiyat icin personel
   * yonetim ekranina gitmek zorunda kalmasin. Urun adina dokununca acilir.
   */
  const [detay, setDetay] = useState<StoreProductRow | null>(null);
  const [delta, setDelta] = useState('1');
  const [note, setNote] = useState('');
  /**
   * Elle urun girisi.
   *
   * Excel aktarimi toplu is icindir; tezgaha tek bir urun geldiginde dosya
   * hazirlamak sacmadir. Bu yuzden yeni urun de, mevcut urune yeni bir
   * beden/renk de BU SAYFADAN acilabilir — personel stoga bakarken zaten
   * burasidadir.
   */
  const [yeniUrun, setYeniUrun] = useState(false);
  const [arama, setArama] = useState('');
  const [varyantFor, setVaryantFor] = useState<StoreProductRow | null>(null);
  const bosForm = {
    name: '',
    price: '',
    /** Maliyet (alis fiyati), TL; bos birakilabilir */
    cost: '',
    vatRate: '10',
    size: '',
    color: '',
    barcode: '',
    stock: '',
  };
  const maliyetAlani = () =>
    form.cost.trim() ? { cost: toKurus(decimalValue(form.cost)) } : {};
  const [form, setForm] = useState({ ...bosForm });

  const alan = (ad: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm((onceki) => ({ ...onceki, [ad]: event.target.value }));

  const yenile = () => {
    void client.invalidateQueries({ queryKey: ['store-stock'] });
    void client.invalidateQueries({ queryKey: ['admin', 'store-products'] });
  };
  const hata = (error: unknown) =>
    toast.show(error instanceof ApiError ? error.message : 'Kaydedilemedi', 'error');

  /** Yeni urun + ilk bedeni/rengi tek adimda acar (barkod bossa sistem uretir) */
  const urunEkle = useMutation({
    mutationFn: () =>
      api.post('/store/products', {
        name: form.name.trim(),
        price: toKurus(decimalValue(form.price)),
        vatRate: Number(form.vatRate) || 10,
        ...maliyetAlani(),
        size: form.size.trim() || undefined,
        color: form.color.trim() || undefined,
        ...(form.barcode.trim() ? { barcode: form.barcode.trim() } : {}),
        stock: Number(form.stock) || 0,
      }),
    onSuccess: () => {
      yenile();
      toast.show('Ürün eklendi', 'success');
      setYeniUrun(false);
      setForm({ ...bosForm });
    },
    onError: hata,
  });

  /** Mevcut urune yeni beden/renk */
  const varyantEkle = useMutation({
    mutationFn: () =>
      api.post('/store/variants', {
        productId: varyantFor!.id,
        size: form.size.trim() || 'Standart',
        color: form.color.trim() || '-',
        ...(form.barcode.trim() ? { barcode: form.barcode.trim() } : {}),
        ...maliyetAlani(),
        stock: Number(form.stock) || 0,
      }),
    onSuccess: () => {
      yenile();
      toast.show('Beden / renk eklendi', 'success');
      setVaryantFor(null);
      setForm({ ...bosForm });
    },
    onError: hata,
  });

  const products = useQuery({
    queryKey: ['store-stock'],
    queryFn: () => api.get<StoreProductRow[]>('/store/stock'),
  });

  const save = useMutation({
    mutationFn: () =>
      api.offlinePost(
        '/store/stock/adjust',
        { variantId: adjust!.variantId, quantity: Number(delta), note },
        'Mağaza stok düzeltmesi',
      ),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['store-stock'] });
      toast.show('Stok güncellendi', 'success');
      setAdjust(null);
      setNote('');
      setDelta('1');
    },
    onError: (error) =>
      toast.show(error instanceof ApiError ? error.message : 'Guncellenemedi', 'error'),
  });

  const tumu = products.data ?? [];
  const totalUnits = tumu.reduce((sum, product) => sum + product.totalStock, 0);
  // Ad, kategori, beden, renk, barkod ve stok kodunda arar; barkod okutmak da
  // bu kutuya yazmak demektir. Her kelime bir yerde gecmeli.
  const kelimeler = arama.toLocaleLowerCase('tr').split(/\s+/).filter(Boolean);
  const list =
    kelimeler.length === 0
      ? tumu
      : tumu.filter((product) => {
          const metin = [
            product.name,
            product.category ?? '',
            ...product.variants.flatMap((variant) => [
              variant.size,
              variant.color,
              variant.barcode,
              variant.sku ?? '',
            ]),
          ]
            .join(' ')
            .toLocaleLowerCase('tr');
          return kelimeler.every((kelime) => metin.includes(kelime));
        });

  return (
    <div className="content">
      <div className="page-head">
        <h1>Mağaza Stoğu</h1>
        <span className="badge badge--navy">{totalUnits} adet</span>
        <input
          className="input"
          type="search"
          style={{ maxWidth: 260 }}
          placeholder="Ürün, beden, barkod ara..."
          value={arama}
          onChange={(event) => setArama(event.target.value)}
        />
        {can(Permission.STORE_PRODUCT_MANAGE) && (
          <button
            type="button"
            className="btn btn--primary"
            style={{ marginLeft: 'auto' }}
            onClick={() => {
              setForm({ ...bosForm });
              setYeniUrun(true);
            }}
          >
            + Yeni Ürün
          </button>
        )}
      </div>

      {list.length === 0 && tumu.length > 0 && (
        <div className="empty">
          <div className="empty__icon">🔎</div>
          Aramaya uyan ürün yok
        </div>
      )}

      {tumu.length === 0 && !products.isLoading && (
        <div className="empty">
          <div className="empty__icon">👕</div>
          Henüz ürün yok. Yukarıdan tek tek ekleyebilir ya da Excel ile toplu aktarabilirsin.
        </div>
      )}

      {list.map((product) => (
        <div key={product.id} className="card" style={{ padding: 14, marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <button
              type="button"
              title="Ürün detayı"
              onClick={() => setDetay(product)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                minWidth: 0,
                padding: 0,
                border: 0,
                background: 'transparent',
                color: 'inherit',
                font: 'inherit',
                textAlign: 'left',
                cursor: 'pointer',
              }}
            >
              <ProductThumb name={product.name} imageUrl={product.imageUrl} size={36} />
              <strong style={{ textDecoration: 'underline dotted', textUnderlineOffset: 3 }}>
                {product.name}
              </strong>
            </button>
            <span className="badge">{product.category ?? 'Kategorisiz'}</span>
            <span className="num" style={{ marginLeft: 'auto', fontWeight: 700 }}>
              {formatTRY(product.price)}
              {alisYazisi(product.variants) && (
                <span style={{ display: 'block', fontSize: 11, fontWeight: 400, color: 'var(--text-muted)' }}>
                  Maliyet {alisYazisi(product.variants)}
                </span>
              )}
            </span>
            {can(Permission.STORE_PRODUCT_MANAGE) && (
              <button
                type="button"
                className="btn btn--sm"
                onClick={() => {
                  // Yeni beden cogu zaman ayni maliyettedir: ilk bedenin maliyeti hazir gelsin
                  const ilkMaliyet = product.variants.find((variant) => variant.cost != null)?.cost;
                  setForm({ ...bosForm, cost: ilkMaliyet != null ? toInputText(ilkMaliyet / 100) : '' });
                  setVaryantFor(product);
                }}
              >
                + Beden / Renk
              </button>
            )}
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Beden</th>
                  {product.colors.map((color) => (
                    <th key={color} className="num">
                      {color}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {product.sizes.map((size) => (
                  <tr key={size}>
                    <td>{size}</td>
                    {product.colors.map((color) => {
                      const variant = product.variants.find(
                        (item) => item.size === size && item.color === color,
                      );
                      if (!variant) return <td key={color} className="num">–</td>;
                      return (
                        <td key={color} className="num">
                          <button
                            type="button"
                            disabled={!can(Permission.STORE_STOCK_EDIT)}
                            className={`badge ${
                              variant.stock === 0
                                ? 'badge--danger'
                                : variant.critical
                                  ? 'badge--warn'
                                  : ''
                            }`}
                            style={{ minWidth: 44, minHeight: 30, justifyContent: 'center' }}
                            onClick={() =>
                              setAdjust({
                                variantId: variant.id,
                                label: `${product.name} · ${size} · ${color}`,
                                stock: variant.stock,
                                etiket: {
                                  name: product.name,
                                  size,
                                  color,
                                  barcode: variant.barcode,
                                  price: variant.price,
                                },
                              })
                            }
                          >
                            {variant.stock}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}

      {adjust && (
        <Modal
          title="Stok Duzeltme"
          onClose={() => setAdjust(null)}
          actions={
            <>
              <button
                type="button"
                className="btn btn--ghost"
                style={{ marginRight: 'auto' }}
                onClick={() => {
                  setEtiketFor([{ urun: adjust.etiket, adet: 1, stok: adjust.stock }]);
                  setAdjust(null);
                }}
              >
                🏷 Etiket bas
              </button>
              <button type="button" className="btn" onClick={() => setAdjust(null)}>
                Vazgeç
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={note.trim().length < 2 || Number(delta) === 0 || save.isPending}
                onClick={() => save.mutate()}
              >
                Kaydet
              </button>
            </>
          }
        >
          <p style={{ marginTop: 0 }}>
            <strong>{adjust.label}</strong>
            <br />
            <span style={{ color: 'var(--text-muted)' }}>Mevcut: {adjust.stock} adet</span>
          </p>

          <div className="chiprow" style={{ marginBottom: 12 }}>
            {['-5', '-1', '1', '5', '10'].map((value) => (
              <button
                key={value}
                type="button"
                className={`chip${delta === value ? ' chip--active' : ''}`}
                onClick={() => setDelta(value)}
              >
                {Number(value) > 0 ? `+${value}` : value}
              </button>
            ))}
          </div>

          <div className="field">
            <label htmlFor="delta">Degisim (adet)</label>
            <input
              id="delta"
              className="input"
              inputMode="numeric"
              value={delta}
              onChange={(event) => setDelta(event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="note">Sebep</label>
            <input
              id="note"
              className="input"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Sayim farki, transfer, kayip..."
            />
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
            Yeni stok: {adjust.stock + (Number(delta) || 0)} adet
          </p>
        </Modal>
      )}
      {detay && (
        <Modal
          title="Ürün detayı"
          onClose={() => setDetay(null)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setDetay(null)}>
                Kapat
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={detay.variants.length === 0}
                onClick={() => {
                  // Etiket penceresi tek basina acilsin; iki pencere ust uste binmesin.
                  setEtiketFor(detay.variants.map((variant) => etiketKalemi(detay, variant)));
                  setDetay(null);
                }}
              >
                🏷 Tüm bedenlerin etiketini bas
              </button>
            </>
          }
        >
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 14 }}>
            <ProductThumb name={detay.name} imageUrl={detay.imageUrl} size={96} radius={14} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 17 }}>{detay.name}</div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                {detay.category ?? 'Kategorisiz'}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                <span className="badge">{formatTRY(detay.price)}</span>
                {alisYazisi(detay.variants) && (
                  <span className="badge">Maliyet {alisYazisi(detay.variants)}</span>
                )}
                <span className="badge">KDV %{detay.vatRate}</span>
                <span className="badge badge--navy">{detay.totalStock} adet stokta</span>
              </div>
            </div>
          </div>

          {detay.variants.length === 0 ? (
            <p className="hint">Bu ürünün henüz bedeni / rengi yok.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Beden</th>
                    <th>Renk</th>
                    <th>Stok Kodu</th>
                    <th>Barkod</th>
                    <th className="num">Stok</th>
                    <th className="num">Fiyat</th>
                    <th className="num">Maliyet</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {detay.variants.map((variant) => (
                    <tr key={variant.id}>
                      <td>{variant.size}</td>
                      <td>{variant.color}</td>
                      <td style={{ fontFamily: 'ui-monospace, monospace', whiteSpace: 'nowrap' }}>
                        {variant.sku ?? '–'}
                      </td>
                      <td>
                        <div className="barkod-hucre">
                          <div className="barkod-mini">
                            <Barkod deger={variant.barcode} />
                          </div>
                          <span className="barkod-hucre__no">{variant.barcode}</span>
                        </div>
                      </td>
                      <td className="num">
                        <span
                          className={`badge ${
                            variant.stock === 0
                              ? 'badge--danger'
                              : variant.critical
                                ? 'badge--warn'
                                : ''
                          }`}
                        >
                          {variant.stock}
                        </span>
                      </td>
                      <td className="num">{formatTRY(variant.price)}</td>
                      <td className="num">{variant.cost != null ? formatTRY(variant.cost) : '—'}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn--sm"
                          onClick={() => {
                            setEtiketFor([etiketKalemi(detay, variant)]);
                            setDetay(null);
                          }}
                        >
                          🏷 Etiket
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Modal>
      )}
      {etiketFor && <EtiketModal kalemler={etiketFor} onClose={() => setEtiketFor(null)} />}
      {(yeniUrun || varyantFor) && (
        <Modal
          title={yeniUrun ? 'Yeni Ürün' : `${varyantFor!.name} · Beden / Renk`}
          onClose={() => {
            setYeniUrun(false);
            setVaryantFor(null);
          }}
          actions={
            <>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setYeniUrun(false);
                  setVaryantFor(null);
                }}
              >
                Vazgeç
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={
                  urunEkle.isPending ||
                  varyantEkle.isPending ||
                  (yeniUrun && (form.name.trim().length < 2 || decimalValue(form.price) <= 0))
                }
                onClick={() => (yeniUrun ? urunEkle.mutate() : varyantEkle.mutate())}
              >
                Kaydet
              </button>
            </>
          }
        >
          {yeniUrun && (
            <>
              <div className="field">
                <label htmlFor="urunadi">Ürün adı</label>
                <input
                  id="urunadi"
                  className="input"
                  value={form.name}
                  onChange={alan('name')}
                  placeholder="Örn: Kapüşonlu Sweat"
                  autoFocus
                />
              </div>
              <div className="field">
                <label htmlFor="fiyat">Satış fiyatı (KDV dahil)</label>
                <DecimalInput
                  id="fiyat"
                  value={form.price}
                  onChange={(deger) => setForm((onceki) => ({ ...onceki, price: deger }))}
                  placeholder="379,90"
                  suffix="₺"
                />
              </div>
              <div className="field">
                <label htmlFor="maliyet">Maliyet (alış fiyatı)</label>
                <DecimalInput
                  id="maliyet"
                  value={form.cost}
                  onChange={(deger) => setForm((onceki) => ({ ...onceki, cost: deger }))}
                  placeholder="150,00"
                  suffix="₺"
                />
              </div>
              <div className="field">
                <label htmlFor="kdv">KDV oranı</label>
                <select id="kdv" className="input" value={form.vatRate} onChange={alan('vatRate')}>
                  <option value="1">%1</option>
                  <option value="10">%10</option>
                  <option value="20">%20</option>
                </select>
              </div>
            </>
          )}

          {!yeniUrun && (
            <div className="field">
              <label htmlFor="maliyet">Maliyet (alış fiyatı)</label>
              <DecimalInput
                id="maliyet"
                value={form.cost}
                onChange={(deger) => setForm((onceki) => ({ ...onceki, cost: deger }))}
                placeholder="150,00"
                suffix="₺"
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="beden">Beden</label>
            <input
              id="beden"
              className="input"
              value={form.size}
              onChange={alan('size')}
              placeholder="Örn: 4-5 yaş, M"
              autoFocus={!yeniUrun}
            />
          </div>

          <div className="field">
            <label htmlFor="renk">Renk</label>
            <input
              id="renk"
              className="input"
              value={form.color}
              onChange={alan('color')}
              placeholder="Örn: Beyaz"
            />
          </div>

          <div className="field">
            <label htmlFor="adet">Başlangıç adedi</label>
            <input
              id="adet"
              className="input"
              inputMode="numeric"
              value={form.stock}
              onChange={alan('stock')}
              placeholder="0"
            />
          </div>

          <div className="field">
            <label htmlFor="barkod">Barkod</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                id="barkod"
                className="input"
                value={form.barcode}
                onChange={alan('barcode')}
                placeholder="Etiketteki barkodu okut ya da yaz"
                autoComplete="off"
              />
              {/* Etiketi olmayan urune yeni barkod: sistem benzersiz bir EAN-13 verir,
                  kasiyer kaydetmeden once numarayi gorur ve etiketini basabilir. */}
              <button
                type="button"
                className="btn"
                style={{ whiteSpace: 'nowrap' }}
                onClick={async () => {
                  try {
                    const sonuc = await api.get<{ barcode: string }>('/store/next-barcode');
                    setForm((onceki) => ({ ...onceki, barcode: sonuc.barcode }));
                  } catch (error) {
                    hata(error);
                  }
                }}
              >
                Oluştur
              </button>
            </div>
            <p className="hint">
              Etiketi olan ürünün barkodunu okut ya da yaz. Etiketi yoksa "Oluştur"a bas; boş
              bırakırsan da sistem kendisi üretir, etiketini bastırabilirsin.
            </p>
          </div>
        </Modal>
      )}

    </div>
  );
}
