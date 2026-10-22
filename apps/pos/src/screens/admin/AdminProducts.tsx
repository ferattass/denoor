import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { formatTRY, toKurus } from '@denoor/shared';
import { useToast } from '../../app/providers';
import { DecimalInput, decimalValue } from '../../components/DecimalInput';
import { ImagePicker } from '../../components/ImagePicker';
import { Modal } from '../../components/Modal';
import { ProductThumb } from '../../components/ProductThumb';
import { ApiError, api } from '../../lib/api';
import { formatQty, toInputText } from '../../lib/format';
import type { Ingredient } from '../../lib/types';

interface ProductRow {
  id: string;
  name: string;
  sku: string | null;
  price: number;
  vatRate: number;
  isKitchen: boolean;
  imageUrl: string | null;
  active: boolean;
  sortOrder: number;
  category: { id: string; name: string };
  _count: { recipe: number };
}

interface CategoryRow {
  id: string;
  name: string;
  imageUrl: string | null;
  sortOrder: number;
  active: boolean;
}

interface RecipeRow {
  id: string;
  ingredientId: string;
  quantity: string;
  ingredient: { id: string; name: string; unit: Ingredient['unit'] };
}

const UNIT_LABEL: Record<Ingredient['unit'], string> = {
  KG: 'kg',
  G: 'g',
  L: 'lt',
  ML: 'ml',
  PCS: 'adet',
  PACK: 'paket',
};

const emptyForm = {
  id: '',
  name: '',
  sku: '',
  categoryId: '',
  price: '',
  vatRate: '10',
  isKitchen: true,
  imageUrl: null as string | null,
};

/**
 * Kafe menusu yonetimi.
 *
 * Isletme urun ekler, fiyat gunceller, fotograf koyar ve recete tanimlar.
 * Urun SILINMEZ, pasife alinir: gecmis fislerde adi ve fiyati durmali.
 */
export function AdminProducts() {
  const client = useQueryClient();
  const toast = useToast();
  const [search, setSearch] = useState('');
  // Isletme sahibi gorseli eksik urunleri tek tek aramak zorunda kalmasin diye
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [form, setForm] = useState<typeof emptyForm | null>(null);
  const [categoryOpen, setCategoryOpen] = useState(false);
  // null: kategori listesi goruluyor; dolu: o kategori (veya yeni) duzenleniyor
  const [categoryForm, setCategoryForm] = useState<{
    id: string;
    name: string;
    imageUrl: string | null;
  } | null>(null);
  const [recipeFor, setRecipeFor] = useState<ProductRow | null>(null);
  const [recipeRows, setRecipeRows] = useState<Array<{ ingredientId: string; quantity: string }>>([]);

  const products = useQuery({
    queryKey: ['admin', 'products'],
    queryFn: () => api.get<ProductRow[]>('/products/all'),
  });

  const categories = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: () => api.get<CategoryRow[]>('/products/categories?channel=CAFE'),
  });

  const ingredients = useQuery({
    queryKey: ['inventory'],
    queryFn: () => api.get<Ingredient[]>('/inventory'),
  });

  const fail = (error: unknown) =>
    toast.show(error instanceof ApiError ? error.message : 'İşlem yapılamadı', 'error');

  const refresh = () => {
    void client.invalidateQueries({ queryKey: ['admin'] });
    void client.invalidateQueries({ queryKey: ['menu'] });
  };

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        name: form!.name,
        sku: form!.sku.trim() || null,
        categoryId: form!.categoryId,
        price: toKurus(decimalValue(form!.price)),
        vatRate: Number(form!.vatRate),
        isKitchen: form!.isKitchen,
        imageUrl: form!.imageUrl,
      };
      return form!.id
        ? api.patch(`/products/${form!.id}`, payload)
        : api.post('/products', payload);
    },
    onSuccess: () => {
      refresh();
      toast.show('Ürün kaydedildi', 'success');
      setForm(null);
    },
    onError: fail,
  });

  const toggleActive = useMutation({
    mutationFn: (product: ProductRow) =>
      api.patch(`/products/${product.id}`, { active: !product.active }),
    onSuccess: () => {
      refresh();
      toast.show('Güncellendi', 'success');
    },
    onError: fail,
  });

  const saveCategory = useMutation({
    mutationFn: () => {
      const payload = { name: categoryForm!.name, imageUrl: categoryForm!.imageUrl };
      return categoryForm!.id
        ? api.patch(`/products/categories/${categoryForm!.id}`, payload)
        : api.post('/products/categories', { ...payload, channel: 'CAFE' });
    },
    onSuccess: () => {
      refresh();
      toast.show('Kategori kaydedildi', 'success');
      setCategoryForm(null);
    },
    onError: fail,
  });

  const saveRecipe = useMutation({
    mutationFn: () =>
      api.post(`/products/${recipeFor!.id}/recipe`, {
        items: recipeRows
          .filter((row) => row.ingredientId && decimalValue(row.quantity) > 0)
          .map((row) => ({ ingredientId: row.ingredientId, quantity: decimalValue(row.quantity) })),
      }),
    onSuccess: () => {
      refresh();
      toast.show('Reçete kaydedildi', 'success');
      setRecipeFor(null);
    },
    onError: fail,
  });

  const openRecipe = async (product: ProductRow) => {
    try {
      const rows = await api.get<RecipeRow[]>(`/products/${product.id}/recipe`);
      setRecipeRows(
        rows.map((row) => ({ ingredientId: row.ingredientId, quantity: toInputText(Number(row.quantity)) })),
      );
      setRecipeFor(product);
    } catch (error) {
      fail(error);
    }
  };

  const missingImageCount = (products.data ?? []).filter((product) => !product.imageUrl).length;

  const list = (products.data ?? []).filter(
    (product) =>
      (product.name.toLocaleLowerCase('tr').includes(search.toLocaleLowerCase('tr')) ||
        Boolean(product.sku?.toLocaleLowerCase('tr').includes(search.toLocaleLowerCase('tr')))) &&
      (!onlyMissing || !product.imageUrl),
  );

  return (
    <div className="content">
      <div className="page-head">
        <h1>Menu / Urunler</h1>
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
        <button type="button" className="btn btn--ghost" onClick={() => setCategoryOpen(true)}>
          Kategoriler
        </button>
        <button
          type="button"
          className="btn btn--primary"
          onClick={() =>
            setForm({ ...emptyForm, categoryId: categories.data?.[0]?.id ?? '' })
          }
        >
          + Urun Ekle
        </button>
      </div>

      <table className="table">
        <thead>
          <tr>
            <th style={{ width: 56 }} />
            <th>Ürün</th>
            <th>Kategori</th>
            <th className="num">Fiyat</th>
            <th className="num">KDV</th>
            <th>Mutfak</th>
            <th>Reçete</th>
            <th>Durum</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {list.map((product) => (
            <tr key={product.id} style={product.active ? undefined : { opacity: 0.5 }}>
              <td>
                <ProductThumb name={product.name} imageUrl={product.imageUrl} />
              </td>
              <td style={{ fontWeight: 600 }}>
                {product.name}
                {product.sku && (
                  <div style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-muted)' }}>
                    Kod: {product.sku}
                  </div>
                )}
              </td>
              <td>{product.category.name}</td>
              <td className="num">{formatTRY(product.price)}</td>
              <td className="num">%{product.vatRate}</td>
              <td>{product.isKitchen ? 'Evet' : 'Hayir'}</td>
              <td>
                <button type="button" className="btn btn--ghost" onClick={() => void openRecipe(product)}>
                  {product._count.recipe > 0 ? `${product._count.recipe} malzeme` : 'Tanimla'}
                </button>
              </td>
              <td>
                <span className={`badge ${product.active ? 'badge--new' : 'badge--danger'}`}>
                  {product.active ? 'Satista' : 'Pasif'}
                </span>
              </td>
              <td style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() =>
                    setForm({
                      id: product.id,
                      name: product.name,
                      sku: product.sku ?? '',
                      categoryId: product.category.id,
                      price: toInputText(product.price / 100),
                      vatRate: String(product.vatRate),
                      isKitchen: product.isKitchen,
                      imageUrl: product.imageUrl,
                    })
                  }
                >
                  Düzenle
                </button>
                <button
                  type="button"
                  className={product.active ? 'btn btn--danger' : 'btn'}
                  onClick={() => toggleActive.mutate(product)}
                >
                  {product.active ? 'Kaldir' : 'Geri al'}
                </button>
              </td>
            </tr>
          ))}
          {list.length === 0 && (
            <tr>
              <td colSpan={9} style={{ color: 'var(--text-muted)' }}>
                {onlyMissing ? 'Görseli eksik ürün kalmadı 🎉' : 'Ürün bulunamadı'}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {form && (
        <Modal
          title={form.id ? 'Ürünü Düzenle' : 'Yeni Ürün'}
          onClose={() => setForm(null)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setForm(null)}>
                Vazgeç
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={
                  form.name.trim().length < 2 ||
                  !form.categoryId ||
                  decimalValue(form.price) <= 0 ||
                  save.isPending
                }
                onClick={() => save.mutate()}
              >
                Kaydet
              </button>
            </>
          }
        >
          <ImagePicker
            value={form.imageUrl}
            onChange={(url) => setForm({ ...form, imageUrl: url })}
            label="Urun fotografi"
          />

          <div className="field">
            <label htmlFor="pname">Ürün adı</label>
            <input
              id="pname"
              className="input"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              autoFocus
            />
          </div>

          <div className="field">
            <label htmlFor="psku">Ürün kodu (isteğe bağlı)</label>
            <input
              id="psku"
              className="input"
              value={form.sku}
              onChange={(event) => setForm({ ...form, sku: event.target.value })}
              placeholder="Örn. HP01 — mutfakta üretim girerken kullanılır"
            />
          </div>

          <div className="field">
            <label htmlFor="pcat">Kategori</label>
            <select
              id="pcat"
              className="input"
              value={form.categoryId}
              onChange={(event) => setForm({ ...form, categoryId: event.target.value })}
            >
              <option value="">Seçiniz</option>
              {(categories.data ?? []).map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            <div className="field" style={{ flex: 1 }}>
              <label htmlFor="pprice">Fiyat (KDV dahil)</label>
              <DecimalInput
                id="pprice"
                value={form.price}
                onChange={(text) => setForm({ ...form, price: text })}
                suffix="₺"
              />
            </div>
            <div className="field" style={{ width: 120 }}>
              <label htmlFor="pvat">KDV</label>
              <select
                id="pvat"
                className="input"
                value={form.vatRate}
                onChange={(event) => setForm({ ...form, vatRate: event.target.value })}
              >
                <option value="1">%1</option>
                <option value="10">%10</option>
                <option value="20">%20</option>
              </select>
            </div>
          </div>

          <label style={{ display: 'flex', gap: 10, alignItems: 'center', minHeight: 44 }}>
            <input
              type="checkbox"
              checked={form.isKitchen}
              onChange={(event) => setForm({ ...form, isKitchen: event.target.checked })}
              style={{ width: 20, height: 20 }}
            />
            <span>
              Mutfağa iletilsin
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Ambalajli su/soda gibi hazir urunlerde kapatin
              </div>
            </span>
          </label>
        </Modal>
      )}

      {categoryOpen && !categoryForm && (
        <Modal
          title="Kategoriler"
          onClose={() => setCategoryOpen(false)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setCategoryOpen(false)}>
                Kapat
              </button>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => setCategoryForm({ id: '', name: '', imageUrl: null })}
              >
                + Yeni kategori
              </button>
            </>
          }
        >
          <p style={{ marginTop: 0, fontSize: 13, color: 'var(--text-muted)' }}>
            Kategori fotoğrafı kasa ekranındaki sekmelerde görünür.
          </p>

          {(categories.data ?? []).map((category) => (
            <button
              key={category.id}
              type="button"
              className="btn btn--ghost btn--block"
              style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'flex-start', marginBottom: 8 }}
              onClick={() =>
                setCategoryForm({
                  id: category.id,
                  name: category.name,
                  imageUrl: category.imageUrl,
                })
              }
            >
              <ProductThumb name={category.name} imageUrl={category.imageUrl} size={36} />
              <span style={{ flex: 1, textAlign: 'left', fontWeight: 600 }}>{category.name}</span>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Düzenle</span>
            </button>
          ))}

          {(categories.data ?? []).length === 0 && (
            <p style={{ color: 'var(--text-muted)' }}>Henüz kategori yok.</p>
          )}
        </Modal>
      )}

      {categoryForm && (
        <Modal
          title={categoryForm.id ? 'Kategoriyi Düzenle' : 'Yeni Kategori'}
          onClose={() => setCategoryForm(null)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setCategoryForm(null)}>
                Vazgeç
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={categoryForm.name.trim().length < 2 || saveCategory.isPending}
                onClick={() => saveCategory.mutate()}
              >
                Kaydet
              </button>
            </>
          }
        >
          <ImagePicker
            value={categoryForm.imageUrl}
            onChange={(url) => setCategoryForm({ ...categoryForm, imageUrl: url })}
            label="Kategori fotografi"
          />

          <div className="field">
            <label htmlFor="cname">Kategori adı</label>
            <input
              id="cname"
              className="input"
              value={categoryForm.name}
              onChange={(event) => setCategoryForm({ ...categoryForm, name: event.target.value })}
              autoFocus
            />
          </div>
        </Modal>
      )}

      {recipeFor && (
        <Modal
          title={`${recipeFor.name} — Reçete`}
          onClose={() => setRecipeFor(null)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setRecipeFor(null)}>
                Vazgeç
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={saveRecipe.isPending}
                onClick={() => saveRecipe.mutate()}
              >
                Kaydet
              </button>
            </>
          }
        >
          <p style={{ marginTop: 0, fontSize: 13, color: 'var(--text-muted)' }}>
            Bu ürün bir adet satıldığında mutfak stoğundan düşecek malzemeler.
            Ayarlarda "reçete otomatik düşsün" açık olmalıdır.
          </p>

          {recipeRows.map((row, index) => (
            <div key={index} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <select
                className="input"
                style={{ flex: 1 }}
                value={row.ingredientId}
                onChange={(event) =>
                  setRecipeRows((rows) =>
                    rows.map((item, position) =>
                      position === index ? { ...item, ingredientId: event.target.value } : item,
                    ),
                  )
                }
              >
                <option value="">Malzeme seçiniz</option>
                {/* Demirbas (fincan/tabak) satista tukenmez, receteye girmez */}
                {(ingredients.data ?? [])
                  .filter((ingredient) => ingredient.kind === 'CONSUMABLE')
                  .map((ingredient) => (
                    <option key={ingredient.id} value={ingredient.id}>
                      {ingredient.name} ({UNIT_LABEL[ingredient.unit]})
                    </option>
                  ))}
              </select>
              <div style={{ width: 130 }}>
                <DecimalInput
                  value={row.quantity}
                  onChange={(text) =>
                    setRecipeRows((rows) =>
                      rows.map((item, position) =>
                        position === index ? { ...item, quantity: text } : item,
                      ),
                    )
                  }
                  placeholder="0,25"
                />
              </div>
              <button
                type="button"
                className="iconbtn iconbtn--danger"
                onClick={() => setRecipeRows((rows) => rows.filter((_, position) => position !== index))}
              >
                🗑
              </button>
            </div>
          ))}

          <button
            type="button"
            className="btn btn--ghost btn--block"
            onClick={() => setRecipeRows((rows) => [...rows, { ingredientId: '', quantity: '' }])}
          >
            + Malzeme ekle
          </button>

          {recipeRows.length > 0 && (
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 0 }}>
              Örnek: 1 latte için 0,016 kg kahve + 0,2 lt süt
            </p>
          )}
        </Modal>
      )}
    </div>
  );
}
