import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { formatTRY, toKurus } from '@denoor/shared';
import { useToast } from '../../app/providers';
import { DecimalInput, decimalValue } from '../../components/DecimalInput';
import { EtiketModal, type EtiketUrun } from '../../components/EtiketModal';
import { ImagePicker } from '../../components/ImagePicker';
import { Modal } from '../../components/Modal';
import { ProductThumb } from '../../components/ProductThumb';
import { ApiError, api } from '../../lib/api';
import { alisYazisi, toInputText } from '../../lib/format';

interface Variant {
  id: string;
  size: string;
  color: string;
  barcode: string;
  price: number | null;
  /** Alis fiyati, kurus */
  cost: number | null;
  stock: number;
  criticalStock: number;
  active: boolean;
}

interface StoreProductAdmin {
  id: string;
  name: string;
  price: number;
  vatRate: number;
  imageUrl: string | null;
  active: boolean;
  category: { id: string; name: string } | null;
  variants: Variant[];
}

const emptyProduct = {
  id: '',
  name: '',
  categoryId: '',
  price: '',
  vatRate: '10',
  imageUrl: null as string | null,
  /** Alis fiyati; duzenlemede butun bedenlere yazilir */
  cost: '',
  // Yalnizca yeni urunde: ilk beden/renk ve barkodu urunle birlikte acilir
  size: '',
  color: '',
  barcode: '',
  stock: '',
};

/** Yeni urun kaydinda ilk varyant (barkoduyla) doner; duzenlemede donmez */
interface SavedProduct {
  id: string;
  variants?: Array<{ barcode: string }>;
}

const emptyVariant = {
  size: '',
  color: '',
  barcode: '',
  price: '',
  cost: '',
  stock: '',
  criticalStock: '2',
};

/** Bedenlerin hepsinde ayni alis fiyati varsa onu, yoksa bos dondurur */
const ortakAlisFiyati = (variants: Variant[]): string => {
  const costs = new Set(variants.map((variant) => variant.cost));
  const [cost] = [...costs];
  return costs.size === 1 && cost != null ? toInputText(cost / 100) : '';
};

/**
 * Magaza urun ve varyant yonetimi.
 *
 * Bir urunun her beden-renk birlesimi ayri bir varyanttir ve kendi barkodunu
 * tasir. Barkod bos birakilirsa sistem EAN-13 uyumlu bir barkod uretir;
 * isletme bunu etiket olarak basip okutabilir.
 */
export function AdminStoreProducts() {
  const client = useQueryClient();
  const toast = useToast();
  const [search, setSearch] = useState('');
  // Isletme sahibi gorseli eksik urunleri tek tek aramak zorunda kalmasin diye
  const [onlyMissing, setOnlyMissing] = useState(false);
  // Maliyeti girilmemis urunler kasada "Maliyet —" gorunur; hepsi tek tikla bulunsun
  const [onlyNoCost, setOnlyNoCost] = useState(false);
  const [productForm, setProductForm] = useState<typeof emptyProduct | null>(null);
  const [variantFor, setVariantFor] = useState<StoreProductAdmin | null>(null);
  const [variantForm, setVariantForm] = useState({ ...emptyVariant });
  const [expanded, setExpanded] = useState<string | null>(null);
  // Tek tek artirmak yerine "elimde 24 tane var" demek isteyenler icin
  const [stockFor, setStockFor] = useState<{ variant: Variant; product: StoreProductAdmin } | null>(
    null,
  );
  const [stockInput, setStockInput] = useState('');
  const [stockNote, setStockNote] = useState('');
  const [etiketFor, setEtiketFor] = useState<EtiketUrun | null>(null);

  const products = useQuery({
    queryKey: ['admin', 'store-products'],
    queryFn: () => api.get<StoreProductAdmin[]>('/store/products'),
  });

  const categories = useQuery({
    queryKey: ['admin', 'store-categories'],
    queryFn: () => api.get<Array<{ id: string; name: string }>>('/products/categories?channel=STORE'),
  });

  const fail = (error: unknown) =>
    toast.show(error instanceof ApiError ? error.message : 'İşlem yapılamadı', 'error');

  const refresh = () => {
    void client.invalidateQueries({ queryKey: ['admin', 'store-products'] });
    void client.invalidateQueries({ queryKey: ['store-stock'] });
  };

  const saveProduct = useMutation({
    mutationFn: () => {
      const form = productForm!;
      const payload = {
        name: form.name,
        price: toKurus(decimalValue(form.price)),
        vatRate: Number(form.vatRate),
        imageUrl: form.imageUrl,
        ...(form.categoryId ? { categoryId: form.categoryId } : {}),
        ...(form.cost.trim() ? { cost: toKurus(decimalValue(form.cost)) } : {}),
      };
      if (form.id) return api.patch<SavedProduct>(`/store/products/${form.id}`, payload);
      return api.post<SavedProduct>('/store/products', {
        ...payload,
        size: form.size.trim() || undefined,
        color: form.color.trim() || undefined,
        ...(form.barcode.trim() ? { barcode: form.barcode.trim() } : {}),
        stock: Math.round(decimalValue(form.stock)),
      });
    },
    onSuccess: (saved) => {
      refresh();
      const barcode = saved.variants?.[0]?.barcode;
      toast.show(barcode ? `Ürün eklendi · Barkod ${barcode}` : 'Ürün kaydedildi', 'success');
      // Yeni urunun barkodu ve etiket dugmesi hemen gorunsun
      if (barcode) setExpanded(saved.id);
      setProductForm(null);
    },
    onError: fail,
  });

  /**
   * Hizli stok duzeltme.
   *
   * Koli gelince ya da sayimda fark cikinca adet BURADA degistirilir; ayri
   * bir ekrana gitmek gerekmez. Her dokunus bir stok hareketi yazar, sebep
   * otomatik dusulur — izsiz stok oynatmak sayimi bozar.
   */
  const adjustStock = useMutation({
    mutationFn: ({ variantId, delta }: { variantId: string; delta: number }) =>
      api.post('/store/stock/adjust', {
        variantId,
        quantity: delta,
        note:
          stockNote.trim().length >= 2
            ? stockNote.trim()
            : delta > 0
              ? 'Urun sayfasindan artirildi'
              : 'Urun sayfasindan azaltildi',
      }),
    onSuccess: () => {
      refresh();
      setStockInput('');
      setStockNote('');
    },
    onError: fail,
  });

  const toggleProduct = useMutation({
    mutationFn: (product: StoreProductAdmin) =>
      api.patch(`/store/products/${product.id}`, { active: !product.active }),
    onSuccess: () => {
      refresh();
      toast.show('Güncellendi', 'success');
    },
    onError: fail,
  });

  const saveVariant = useMutation({
    mutationFn: () =>
      api.post('/store/variants', {
        productId: variantFor!.id,
        size: variantForm.size,
        color: variantForm.color,
        ...(variantForm.barcode ? { barcode: variantForm.barcode } : {}),
        ...(decimalValue(variantForm.price) > 0
          ? { price: toKurus(decimalValue(variantForm.price)) }
          : {}),
        ...(variantForm.cost.trim() ? { cost: toKurus(decimalValue(variantForm.cost)) } : {}),
        stock: Math.round(decimalValue(variantForm.stock)),
        criticalStock: Math.round(decimalValue(variantForm.criticalStock)),
      }),
    onSuccess: () => {
      refresh();
      toast.show('Varyant eklendi', 'success');
      setVariantForm({ ...emptyVariant, cost: variantForm.cost });
    },
    onError: fail,
  });

  const suggestBarcode = async () => {
    try {
      const result = await api.get<{ barcode: string }>('/store/next-barcode');
      setVariantForm((current) => ({ ...current, barcode: result.barcode }));
    } catch (error) {
      fail(error);
    }
  };

  const missingImageCount = (products.data ?? []).filter((product) => !product.imageUrl).length;
  const maliyetsizMi = (product: StoreProductAdmin) =>
    product.variants.some((variant) => variant.cost == null);
  const noCostCount = (products.data ?? []).filter(maliyetsizMi).length;

  const list = (products.data ?? []).filter(
    (product) =>
      product.name.toLocaleLowerCase('tr').includes(search.toLocaleLowerCase('tr')) &&
      (!onlyMissing || !product.imageUrl) &&
      (!onlyNoCost || maliyetsizMi(product)),
  );

  return (
    <div className="content">
      <div className="page-head">
        <h1>Mağaza Ürünleri</h1>
        {/* Koli gelince tek tek girmek yerine listeyi dosyadan yuklemek
            tezgahin en sik ihtiyaci; bu yuzden kisayol bu sayfada duruyor. */}
        <Link to="/panel/magaza-aktar" className="btn">
          📥 Excel ile aktar
        </Link>
        <input
          className="input"
          style={{ maxWidth: 240 }}
          placeholder="Urun ara..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        {missingImageCount > 0 && (
          <button
            type="button"
            className={`chip${onlyMissing ? ' chip--active' : ''}`}
            onClick={() => setOnlyMissing((value) => !value)}
            title="Sadece fotografi olmayan urunleri goster"
          >
            📷 Gorseli eksik · {missingImageCount}
          </button>
        )}
        {noCostCount > 0 && (
          <button
            type="button"
            className={`chip${onlyNoCost ? ' chip--active' : ''}`}
            onClick={() => setOnlyNoCost((value) => !value)}
            title="Sadece maliyeti girilmemiş ürünleri göster"
          >
            💰 Maliyeti eksik · {noCostCount}
          </button>
        )}
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => setProductForm({ ...emptyProduct })}
        >
          + Urun Ekle
        </button>
      </div>

      {list.map((product) => (
        <div key={product.id} className="card" style={{ padding: 14, marginBottom: 12 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <ProductThumb name={product.name} imageUrl={product.imageUrl} size={52} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700 }}>{product.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {product.category?.name ?? 'Kategorisiz'} · KDV %{product.vatRate} ·{' '}
                {product.variants.length} varyant
              </div>
              <div style={{ fontSize: 14, marginTop: 2 }}>
                Satış <strong>{formatTRY(product.price)}</strong>
                {' · '}Maliyet{' '}
                <strong style={maliyetsizMi(product) ? { color: 'var(--red)' } : undefined}>
                  {alisYazisi(product.variants) ?? 'girilmemiş'}
                  {maliyetsizMi(product) && alisYazisi(product.variants) ? ' (bazı bedenler eksik)' : ''}
                </strong>
              </div>
            </div>
            <span className={`badge ${product.active ? 'badge--new' : 'badge--danger'}`}>
              {product.active ? 'Satista' : 'Pasif'}
            </span>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setExpanded(expanded === product.id ? null : product.id)}
            >
              {expanded === product.id ? 'Gizle' : 'Varyantlar'}
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() =>
                setProductForm({
                  ...emptyProduct,
                  id: product.id,
                  name: product.name,
                  categoryId: product.category?.id ?? '',
                  price: toInputText(product.price / 100),
                  vatRate: String(product.vatRate),
                  imageUrl: product.imageUrl,
                  cost: ortakAlisFiyati(product.variants),
                })
              }
            >
              Düzenle
            </button>
            <button
              type="button"
              className={product.active ? 'btn btn--danger' : 'btn'}
              onClick={() => toggleProduct.mutate(product)}
            >
              {product.active ? 'Kaldir' : 'Geri al'}
            </button>
          </div>

          {expanded === product.id && (
            <div style={{ marginTop: 12 }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Beden</th>
                    <th>Renk</th>
                    <th>Barkod</th>
                    <th className="num">Maliyet</th>
                    <th className="num">Satış</th>
                    <th className="num">Stok · arttır / azalt</th>
                  </tr>
                </thead>
                <tbody>
                  {product.variants.map((variant) => (
                    <tr key={variant.id}>
                      <td>{variant.size}</td>
                      <td>{variant.color}</td>
                      <td style={{ fontFamily: 'ui-monospace, monospace', whiteSpace: 'nowrap' }}>
                        {variant.barcode}
                        <button
                          type="button"
                          className="btn btn--sm"
                          style={{ marginLeft: 6 }}
                          title="Barkod etiketi bas"
                          onClick={() =>
                            setEtiketFor({
                              name: product.name,
                              size: variant.size,
                              color: variant.color,
                              barcode: variant.barcode,
                              price: variant.price ?? product.price,
                            })
                          }
                        >
                          🏷 Etiket
                        </button>
                      </td>
                      <td className="num">{variant.cost != null ? formatTRY(variant.cost) : '—'}</td>
                      <td className="num">{formatTRY(variant.price ?? product.price)}</td>
                      <td className="num" style={{ whiteSpace: 'nowrap' }}>
                        <button
                          type="button"
                          className="btn btn--sm"
                          disabled={variant.stock === 0 || adjustStock.isPending}
                          onClick={() =>
                            adjustStock.mutate({ variantId: variant.id, delta: -1 })
                          }
                          aria-label="Bir azalt"
                        >
                          −
                        </button>
                        <span
                          className={`badge ${
                            variant.stock === 0
                              ? 'badge--danger'
                              : variant.stock <= variant.criticalStock
                                ? 'badge--warn'
                                : ''
                          }`}
                          style={{ display: 'inline-block', minWidth: 38, margin: '0 6px' }}
                        >
                          {variant.stock}
                        </span>
                        <button
                          type="button"
                          className="btn btn--sm"
                          disabled={adjustStock.isPending}
                          onClick={() => adjustStock.mutate({ variantId: variant.id, delta: 1 })}
                          aria-label="Bir artir"
                        >
                          +
                        </button>
                        <button
                          type="button"
                          className="btn btn--sm"
                          style={{ marginLeft: 6 }}
                          disabled={adjustStock.isPending}
                          onClick={() => {
                            setStockInput(String(variant.stock));
                            setStockNote('');
                            setStockFor({ variant, product });
                          }}
                        >
                          Adet gir
                        </button>
                      </td>
                    </tr>
                  ))}
                  {product.variants.length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ color: 'var(--text-muted)' }}>
                        Henüz varyant yok — beden ve renk ekleyin
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              <button
                type="button"
                className="btn btn--ghost btn--block"
                style={{ marginTop: 8 }}
                onClick={() => {
                  setVariantFor(product);
                  setVariantForm({ ...emptyVariant });
                }}
              >
                + Beden / Renk Ekle
              </button>
            </div>
          )}
        </div>
      ))}

      {list.length === 0 && (
        <div className="empty">
          <div className="empty__icon">👕</div>
          {onlyMissing ? 'Görseli eksik ürün kalmadı 🎉' : 'Ürün bulunamadı'}
        </div>
      )}

      {productForm && (
        <Modal
          title={productForm.id ? 'Ürünü Düzenle' : 'Yeni Mağaza Ürünü'}
          onClose={() => setProductForm(null)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setProductForm(null)}>
                Vazgeç
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={
                  productForm.name.trim().length < 2 ||
                  decimalValue(productForm.price) <= 0 ||
                  saveProduct.isPending
                }
                onClick={() => saveProduct.mutate()}
              >
                Kaydet
              </button>
            </>
          }
        >
          <ImagePicker
            value={productForm.imageUrl}
            onChange={(url) => setProductForm({ ...productForm, imageUrl: url })}
            label="Urun fotografi"
          />

          <div className="field">
            <label htmlFor="spname">Ürün adı</label>
            <input
              id="spname"
              className="input"
              value={productForm.name}
              onChange={(event) => setProductForm({ ...productForm, name: event.target.value })}
              autoFocus
            />
          </div>

          <div className="field">
            <label htmlFor="spcat">Kategori</label>
            <select
              id="spcat"
              className="input"
              value={productForm.categoryId}
              onChange={(event) => setProductForm({ ...productForm, categoryId: event.target.value })}
            >
              <option value="">Kategorisiz</option>
              {(categories.data ?? []).map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            <div className="field" style={{ flex: 1 }}>
              <label htmlFor="spprice">Satış fiyatı (KDV dahil)</label>
              <DecimalInput
                id="spprice"
                value={productForm.price}
                onChange={(text) => setProductForm({ ...productForm, price: text })}
                suffix="₺"
              />
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label htmlFor="spcost">Maliyet (alış fiyatı)</label>
              <DecimalInput
                id="spcost"
                value={productForm.cost}
                onChange={(text) => setProductForm({ ...productForm, cost: text })}
                suffix="₺"
              />
            </div>
            <div className="field" style={{ width: 120 }}>
              <label htmlFor="spvat">KDV</label>
              <select
                id="spvat"
                className="input"
                value={productForm.vatRate}
                onChange={(event) => setProductForm({ ...productForm, vatRate: event.target.value })}
              >
                <option value="1">%1</option>
                <option value="10">%10</option>
                <option value="20">%20</option>
              </select>
            </div>
          </div>

          {productForm.id && productForm.cost.trim() !== '' && (
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: -4 }}>
              Maliyet ürünün bütün beden/renklerine yazılır.
            </div>
          )}

          {!productForm.id && (
            <>
              <div style={{ display: 'flex', gap: 12 }}>
                <div className="field" style={{ flex: 1 }}>
                  <label htmlFor="spsize">Beden</label>
                  <input
                    id="spsize"
                    className="input"
                    value={productForm.size}
                    onChange={(event) => setProductForm({ ...productForm, size: event.target.value })}
                    placeholder="Standart"
                  />
                </div>
                <div className="field" style={{ flex: 1 }}>
                  <label htmlFor="spcolor">Renk</label>
                  <input
                    id="spcolor"
                    className="input"
                    value={productForm.color}
                    onChange={(event) => setProductForm({ ...productForm, color: event.target.value })}
                    placeholder="-"
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 12 }}>
                <div className="field" style={{ flex: 1 }}>
                  <label htmlFor="spbarcode">Barkod</label>
                  <input
                    id="spbarcode"
                    className="input"
                    value={productForm.barcode}
                    onChange={(event) => setProductForm({ ...productForm, barcode: event.target.value })}
                    placeholder="Otomatik üretilir"
                  />
                </div>
                <div className="field" style={{ width: 140 }}>
                  <label htmlFor="spstock">Stok</label>
                  <DecimalInput
                    id="spstock"
                    value={productForm.stock}
                    onChange={(text) => setProductForm({ ...productForm, stock: text })}
                    suffix="adet"
                  />
                </div>
              </div>
            </>
          )}
        </Modal>
      )}

      {variantFor && (
        <Modal
          title={`${variantFor.name} — Beden / Renk`}
          onClose={() => setVariantFor(null)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setVariantFor(null)}>
                Kapat
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={
                  variantForm.size.trim() === '' ||
                  variantForm.color.trim() === '' ||
                  saveVariant.isPending
                }
                onClick={() => saveVariant.mutate()}
              >
                Ekle
              </button>
            </>
          }
        >
          <div style={{ display: 'flex', gap: 12 }}>
            <div className="field" style={{ flex: 1 }}>
              <label htmlFor="vsize">Beden</label>
              <input
                id="vsize"
                className="input"
                value={variantForm.size}
                onChange={(event) => setVariantForm({ ...variantForm, size: event.target.value })}
                placeholder="4 Yas"
                autoFocus
              />
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label htmlFor="vcolor">Renk</label>
              <input
                id="vcolor"
                className="input"
                value={variantForm.color}
                onChange={(event) => setVariantForm({ ...variantForm, color: event.target.value })}
                placeholder="Kirmizi"
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="vbarcode">Barkod</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                id="vbarcode"
                className="input"
                value={variantForm.barcode}
                onChange={(event) => setVariantForm({ ...variantForm, barcode: event.target.value })}
                placeholder="Bos birakirsaniz otomatik uretilir"
              />
              <button type="button" className="btn btn--ghost" onClick={() => void suggestBarcode()}>
                Uret
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            <div className="field" style={{ flex: 1 }}>
              <label htmlFor="vstock">Başlangıç stoğu</label>
              <DecimalInput
                id="vstock"
                value={variantForm.stock}
                onChange={(text) => setVariantForm({ ...variantForm, stock: text })}
                suffix="adet"
              />
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label htmlFor="vcrit">Kritik stok</label>
              <DecimalInput
                id="vcrit"
                value={variantForm.criticalStock}
                onChange={(text) => setVariantForm({ ...variantForm, criticalStock: text })}
                suffix="adet"
              />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            <div className="field" style={{ flex: 1 }}>
              <label htmlFor="vprice">Varyanta özel fiyat (isteğe bağlı)</label>
              <DecimalInput
                id="vprice"
                value={variantForm.price}
                onChange={(text) => setVariantForm({ ...variantForm, price: text })}
                suffix="₺"
                placeholder={toInputText(variantFor.price / 100)}
              />
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label htmlFor="vcost">Maliyet (alış fiyatı)</label>
              <DecimalInput
                id="vcost"
                value={variantForm.cost}
                onChange={(text) => setVariantForm({ ...variantForm, cost: text })}
                suffix="₺"
              />
            </div>
          </div>

          <div className="section-title">Mevcut varyantlar</div>
          <div className="chiprow">
            {variantFor.variants.length === 0 && <span className="chip">Henüz yok</span>}
            {variantFor.variants.map((variant) => (
              <span key={variant.id} className="chip">
                {variant.size} · {variant.color} ({variant.stock})
              </span>
            ))}
          </div>
        </Modal>
      )}
      {stockFor && (
        <Modal
          title="Stok adedi"
          onClose={() => setStockFor(null)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setStockFor(null)}>
                Vazgeç
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={stockInput.trim() === '' || adjustStock.isPending}
                onClick={() => {
                  const hedef = Math.max(0, Math.round(Number(stockInput.replace(',', '.')) || 0));
                  const fark = hedef - stockFor.variant.stock;
                  if (fark === 0) {
                    setStockFor(null);
                    return;
                  }
                  adjustStock.mutate(
                    { variantId: stockFor.variant.id, delta: fark },
                    { onSuccess: () => setStockFor(null) },
                  );
                }}
              >
                Kaydet
              </button>
            </>
          }
        >
          <p style={{ marginTop: 0 }}>
            <strong>{stockFor.product.name}</strong>
            <br />
            <span style={{ color: 'var(--text-muted)' }}>
              {stockFor.variant.size} · {stockFor.variant.color} · şu an{' '}
              {stockFor.variant.stock} adet
            </span>
          </p>
          <div className="field">
            <label htmlFor="yenistok">Yeni adet</label>
            <input
              id="yenistok"
              className="input"
              inputMode="numeric"
              value={stockInput}
              onChange={(event) => setStockInput(event.target.value)}
              autoFocus
            />
            <p className="hint">
              Rafta kaç tane olduğunu yaz. Aradaki fark stok hareketi olarak kaydedilir.
            </p>
          </div>
          <div className="field">
            <label htmlFor="stoknot">Sebep (isteğe bağlı)</label>
            <input
              id="stoknot"
              className="input"
              value={stockNote}
              onChange={(event) => setStockNote(event.target.value)}
              placeholder="Koli geldi, sayım farkı..."
            />
          </div>
        </Modal>
      )}

      {etiketFor && (
        <EtiketModal kalemler={[{ urun: etiketFor, adet: 1 }]} onClose={() => setEtiketFor(null)} />
      )}
    </div>
  );
}
