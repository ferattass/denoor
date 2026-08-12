import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { formatTRY, toKurus } from '@denoor/shared';
import { useToast } from '../../app/providers';
import { DecimalInput, decimalValue } from '../../components/DecimalInput';
import { ImagePicker, Thumb } from '../../components/ImagePicker';
import { Modal } from '../../components/Modal';
import { ApiError, api } from '../../lib/api';
import { toInputText } from '../../lib/format';

interface Variant {
  id: string;
  size: string;
  color: string;
  barcode: string;
  price: number | null;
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
};

const emptyVariant = { size: '', color: '', barcode: '', price: '', stock: '', criticalStock: '2' };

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
  const [productForm, setProductForm] = useState<typeof emptyProduct | null>(null);
  const [variantFor, setVariantFor] = useState<StoreProductAdmin | null>(null);
  const [variantForm, setVariantForm] = useState({ ...emptyVariant });
  const [expanded, setExpanded] = useState<string | null>(null);

  const products = useQuery({
    queryKey: ['admin', 'store-products'],
    queryFn: () => api.get<StoreProductAdmin[]>('/store/products'),
  });

  const categories = useQuery({
    queryKey: ['admin', 'store-categories'],
    queryFn: () => api.get<Array<{ id: string; name: string }>>('/products/categories?channel=STORE'),
  });

  const fail = (error: unknown) =>
    toast.show(error instanceof ApiError ? error.message : 'Islem yapilamadi', 'error');

  const refresh = () => {
    void client.invalidateQueries({ queryKey: ['admin', 'store-products'] });
    void client.invalidateQueries({ queryKey: ['store-stock'] });
  };

  const saveProduct = useMutation({
    mutationFn: () => {
      const payload = {
        name: productForm!.name,
        price: toKurus(decimalValue(productForm!.price)),
        vatRate: Number(productForm!.vatRate),
        imageUrl: productForm!.imageUrl,
        ...(productForm!.categoryId ? { categoryId: productForm!.categoryId } : {}),
      };
      return productForm!.id
        ? api.patch(`/store/products/${productForm!.id}`, payload)
        : api.post('/store/products', payload);
    },
    onSuccess: () => {
      refresh();
      toast.show('Urun kaydedildi', 'success');
      setProductForm(null);
    },
    onError: fail,
  });

  const toggleProduct = useMutation({
    mutationFn: (product: StoreProductAdmin) =>
      api.patch(`/store/products/${product.id}`, { active: !product.active }),
    onSuccess: () => {
      refresh();
      toast.show('Guncellendi', 'success');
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
        stock: Math.round(decimalValue(variantForm.stock)),
        criticalStock: Math.round(decimalValue(variantForm.criticalStock)),
      }),
    onSuccess: () => {
      refresh();
      toast.show('Varyant eklendi', 'success');
      setVariantForm({ ...emptyVariant });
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

  const list = (products.data ?? []).filter((product) =>
    product.name.toLocaleLowerCase('tr').includes(search.toLocaleLowerCase('tr')),
  );

  return (
    <div className="content">
      <div className="page-head">
        <h1>Magaza Urunleri</h1>
        <input
          className="input"
          style={{ maxWidth: 240 }}
          placeholder="Urun ara..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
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
            <Thumb url={product.imageUrl} fallback="👕" size={52} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700 }}>{product.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {product.category?.name ?? 'Kategorisiz'} · {formatTRY(product.price)} · KDV %
                {product.vatRate} · {product.variants.length} varyant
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
                  id: product.id,
                  name: product.name,
                  categoryId: product.category?.id ?? '',
                  price: toInputText(product.price / 100),
                  vatRate: String(product.vatRate),
                  imageUrl: product.imageUrl,
                })
              }
            >
              Duzenle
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
                    <th className="num">Fiyat</th>
                    <th className="num">Stok</th>
                  </tr>
                </thead>
                <tbody>
                  {product.variants.map((variant) => (
                    <tr key={variant.id}>
                      <td>{variant.size}</td>
                      <td>{variant.color}</td>
                      <td style={{ fontFamily: 'ui-monospace, monospace' }}>{variant.barcode}</td>
                      <td className="num">{formatTRY(variant.price ?? product.price)}</td>
                      <td className="num">
                        <span
                          className={`badge ${
                            variant.stock === 0
                              ? 'badge--danger'
                              : variant.stock <= variant.criticalStock
                                ? 'badge--warn'
                                : ''
                          }`}
                        >
                          {variant.stock}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {product.variants.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ color: 'var(--text-muted)' }}>
                        Henuz varyant yok — beden ve renk ekleyin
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
          Urun bulunamadi
        </div>
      )}

      {productForm && (
        <Modal
          title={productForm.id ? 'Urunu Duzenle' : 'Yeni Magaza Urunu'}
          onClose={() => setProductForm(null)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setProductForm(null)}>
                Vazgec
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
            <label htmlFor="spname">Urun adi</label>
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
              <label htmlFor="spprice">Fiyat (KDV dahil)</label>
              <DecimalInput
                id="spprice"
                value={productForm.price}
                onChange={(text) => setProductForm({ ...productForm, price: text })}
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
              <label htmlFor="vstock">Baslangic stogu</label>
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

          <div className="field">
            <label htmlFor="vprice">Varyanta ozel fiyat (istege bagli)</label>
            <DecimalInput
              id="vprice"
              value={variantForm.price}
              onChange={(text) => setVariantForm({ ...variantForm, price: text })}
              suffix="₺"
              placeholder={toInputText(variantFor.price / 100)}
            />
          </div>

          <div className="section-title">Mevcut varyantlar</div>
          <div className="chiprow">
            {variantFor.variants.length === 0 && <span className="chip">Henuz yok</span>}
            {variantFor.variants.map((variant) => (
              <span key={variant.id} className="chip">
                {variant.size} · {variant.color} ({variant.stock})
              </span>
            ))}
          </div>
        </Modal>
      )}
    </div>
  );
}
