import { useState, type ChangeEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { DecimalInput, decimalValue } from '../../components/DecimalInput';
import { Modal } from '../../components/Modal';
import { ApiError, api } from '../../lib/api';

/** POST /store/products cevabindan kasanin ihtiyac duydugu kisim */
interface AcilanUrun {
  id: string;
  name: string;
  price: number;
  variants: Array<{
    id: string;
    size: string;
    color: string;
    barcode: string;
    cost: number | null;
    stock: number;
  }>;
}

export interface HizliUrunSonuc {
  variantId: string;
  barcode: string;
  name: string;
  size: string;
  color: string;
  price: number;
  cost: number | null;
  stock: number;
}

/**
 * Satis sirasinda sistemde olmayan urunu acmak.
 *
 * Etiketi okutulan urun katalogda yoksa satis duruyordu ve personel satisi
 * sistem disinda yapiyordu; ne ciro ne stok kayda geciyordu. Burada urun
 * kasanin biriminde, elde olan adetle acilir ve sepete eklenir. Satis
 * odemesi stoktan duser; urun bir dahaki okutmada zaten bulunur.
 *
 * Okutulan barkod urune baglanir. Ada gore arama yapildiysa barkod bos
 * kalir ve sistem EAN-13 uretir (etiket sonradan basilabilir).
 */
export function HizliUrunModal({
  barkod,
  ad,
  onClose,
  onAcildi,
}: {
  barkod: string;
  ad: string;
  onClose: () => void;
  onAcildi: (urun: HizliUrunSonuc) => void;
}) {
  const [form, setForm] = useState({
    name: ad,
    price: '',
    cost: '',
    stock: '1',
    size: '',
    color: '',
  });
  const [hata, setHata] = useState<string | null>(null);

  const fiyat = Math.round(decimalValue(form.price) * 100);
  const adet = Number(form.stock);
  const gecerli =
    form.name.trim().length >= 2 && fiyat > 0 && Number.isInteger(adet) && adet >= 1;

  const ac = useMutation({
    mutationFn: () =>
      api.post<AcilanUrun>('/store/products', {
        name: form.name.trim(),
        price: fiyat,
        stock: adet,
        ...(barkod ? { barcode: barkod } : {}),
        ...(form.size.trim() ? { size: form.size.trim() } : {}),
        ...(form.color.trim() ? { color: form.color.trim() } : {}),
        ...(form.cost.trim() ? { cost: Math.round(decimalValue(form.cost) * 100) } : {}),
      }),
    onSuccess: (urun) => {
      const variant = urun.variants[0];
      if (!variant) {
        setHata('Ürün açıldı ama bedeni okunamadı; stok ekranından kontrol edin.');
        return;
      }
      onAcildi({
        variantId: variant.id,
        barcode: variant.barcode,
        name: urun.name,
        size: variant.size,
        color: variant.color,
        price: urun.price,
        cost: variant.cost,
        stock: variant.stock,
      });
    },
    onError: (error) => setHata(error instanceof ApiError ? error.message : 'Ürün açılamadı'),
  });

  const alan = (key: keyof typeof form) => (event: ChangeEvent<HTMLInputElement>) =>
    setForm((onceki) => ({ ...onceki, [key]: event.target.value }));

  return (
    <Modal
      title="Sistemde olmayan ürün"
      onClose={onClose}
      locked={ac.isPending}
      actions={
        <>
          <button type="button" className="btn" disabled={ac.isPending} onClick={onClose}>
            Vazgeç
          </button>
          <button
            type="button"
            className="btn btn--primary"
            disabled={!gecerli || ac.isPending}
            onClick={() => {
              setHata(null);
              ac.mutate();
            }}
          >
            {ac.isPending ? 'Ekleniyor…' : 'Ürünü aç ve sepete ekle'}
          </button>
        </>
      }
    >
      <p className="hint" style={{ marginTop: 0 }}>
        {barkod ? (
          <>
            <strong>{barkod}</strong> barkodu kayıtlı değil. Ürünü burada aç, satışa devam et;
            barkod bu ürüne bağlanır.
          </>
        ) : (
          <>Ürünü burada aç, satışa devam et. Barkodu sistem üretir, etiketi sonra basabilirsin.</>
        )}
      </p>

      <div className="field">
        <label htmlFor="hizliAd">Ürün adı</label>
        <input id="hizliAd" className="input" value={form.name} onChange={alan('name')} autoFocus />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div className="field">
          <label htmlFor="hizliFiyat">Satış fiyatı</label>
          <DecimalInput
            id="hizliFiyat"
            value={form.price}
            onChange={(price) => setForm((onceki) => ({ ...onceki, price }))}
            suffix="₺"
          />
        </div>
        <div className="field">
          <label htmlFor="hizliAdet">Elde kaç adet var</label>
          <input
            id="hizliAdet"
            className="input"
            inputMode="numeric"
            value={form.stock}
            onChange={(event) =>
              setForm((onceki) => ({ ...onceki, stock: event.target.value.replace(/\D/g, '') }))
            }
          />
        </div>
        <div className="field">
          <label htmlFor="hizliBeden">Beden (isteğe bağlı)</label>
          <input id="hizliBeden" className="input" value={form.size} onChange={alan('size')} />
        </div>
        <div className="field">
          <label htmlFor="hizliRenk">Renk (isteğe bağlı)</label>
          <input id="hizliRenk" className="input" value={form.color} onChange={alan('color')} />
        </div>
        <div className="field">
          <label htmlFor="hizliMaliyet">Alış fiyatı (isteğe bağlı)</label>
          <DecimalInput
            id="hizliMaliyet"
            value={form.cost}
            onChange={(cost) => setForm((onceki) => ({ ...onceki, cost }))}
            suffix="₺"
          />
        </div>
      </div>

      <p className="hint" style={{ marginBottom: 0 }}>
        Adet, bu üründen rafta olan toplam sayıdır (satılan dahil). Satış tamamlanınca stoktan düşer.
      </p>

      {hata && <div className="fis__hata">{hata}</div>}
    </Modal>
  );
}
