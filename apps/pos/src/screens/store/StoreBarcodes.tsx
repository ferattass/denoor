import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Permission, formatTRY } from '@denoor/shared';
import { useAuth } from '../../app/providers';
import { Barkod } from '../../components/Barkod';
import { EtiketModal, type EtiketKalem } from '../../components/EtiketModal';
import { api } from '../../lib/api';
import type { StoreProductRow } from '../../lib/types';

interface BarkodSatiri {
  id: string;
  name: string;
  category: string | null;
  sku: string | null;
  size: string;
  color: string;
  barcode: string;
  price: number;
  /** Maliyet (alis fiyati), kurus; girilmemisse null */
  cost: number | null;
  stock: number;
}

const kucuk = (metin: string) => metin.toLocaleLowerCase('tr');

/**
 * Magaza barkod listesi.
 *
 * Butun urunlerin her beden/rengi tek satirda, barkod numarasi ve cizimiyle.
 * Rafta etiketi dusmus urunun barkodu buradan bulunur ve yeniden basilir;
 * koli gelince urunler okutularak ya da isaretlenerek secilir ve etiketleri
 * tek seferde basilir.
 */
export function StoreBarcodes() {
  const { can } = useAuth();
  const [arama, setArama] = useState('');
  const [secili, setSecili] = useState<Set<string>>(() => new Set());
  const [etiket, setEtiket] = useState<EtiketKalem[] | null>(null);

  const products = useQuery({
    queryKey: ['store-stock'],
    queryFn: () => api.get<StoreProductRow[]>('/store/stock'),
  });

  const satirlar = useMemo<BarkodSatiri[]>(
    () =>
      (products.data ?? []).flatMap((product) =>
        product.variants.map((variant) => ({
          id: variant.id,
          name: product.name,
          category: product.category,
          sku: variant.sku,
          size: variant.size,
          color: variant.color,
          barcode: variant.barcode,
          price: variant.price,
          cost: variant.cost,
          stock: variant.stock,
        })),
      ),
    [products.data],
  );

  const aranan = kucuk(arama.trim());
  const liste = aranan
    ? satirlar.filter(
        (satir) =>
          kucuk(satir.barcode).includes(aranan) ||
          // Eski stok programindaki kod (P00030) ile de aranir
          kucuk(satir.sku ?? '').includes(aranan) ||
          kucuk(`${satir.name} ${satir.size} ${satir.color}`).includes(aranan),
      )
    : satirlar;

  const kalem = (satir: BarkodSatiri): EtiketKalem => ({
    urun: {
      name: satir.name,
      size: satir.size,
      color: satir.color,
      barcode: satir.barcode,
      price: satir.price,
    },
    adet: 1,
    stok: satir.stock,
  });

  const degistir = (id: string) =>
    setSecili((onceki) => {
      const sonraki = new Set(onceki);
      if (sonraki.has(id)) sonraki.delete(id);
      else sonraki.add(id);
      return sonraki;
    });

  const hepsiSecili = liste.length > 0 && liste.every((satir) => secili.has(satir.id));
  const seciliSatirlar = satirlar.filter((satir) => secili.has(satir.id));

  return (
    <div className="content">
      <div className="page-head">
        <h1>Barkodlar</h1>
        <span className="badge badge--navy">{satirlar.length} ürün</span>
        <input
          className="input"
          style={{ maxWidth: 280 }}
          placeholder="Ürün adı, stok kodu ya da barkod okut"
          value={arama}
          onChange={(event) => setArama(event.target.value)}
          onKeyDown={(event) => {
            // Okutulan barkod tam eslesirse urun secime eklenir ve kutu
            // bosalir: koli acilirken urunler arka arkaya okutulabilir.
            if (event.key !== 'Enter') return;
            const bulunan = satirlar.find((satir) => satir.barcode === arama.trim());
            if (!bulunan) return;
            setSecili((onceki) => new Set(onceki).add(bulunan.id));
            setArama('');
          }}
          autoFocus
          autoComplete="off"
        />
        {secili.size > 0 && (
          <button type="button" className="btn btn--ghost" onClick={() => setSecili(new Set())}>
            Seçimi temizle
          </button>
        )}
        {/* Barkodlar isletmenin Excel listesinde duruyor; yukleme ekranina
            buradan tek dokunusla gidilsin. */}
        {can(Permission.STORE_PRODUCT_MANAGE) && (
          <Link to="/panel/magaza-aktar?mod=barkod" className="btn" style={{ marginLeft: 'auto' }}>
            📥 Excel'den barkod yükle
          </Link>
        )}
        <button
          type="button"
          className="btn btn--primary"
          style={can(Permission.STORE_PRODUCT_MANAGE) ? undefined : { marginLeft: 'auto' }}
          disabled={seciliSatirlar.length === 0}
          onClick={() => setEtiket(seciliSatirlar.map(kalem))}
        >
          🏷 Seçilenlerin etiketini bas ({seciliSatirlar.length})
        </button>
      </div>

      {products.isLoading && <div className="empty">Ürünler yükleniyor...</div>}

      {!products.isLoading && liste.length === 0 && (
        <div className="empty">
          <div className="empty__icon">🔖</div>
          {satirlar.length === 0 ? 'Henüz mağaza ürünü yok.' : 'Aramaya uyan ürün yok.'}
        </div>
      )}

      {liste.length > 0 && (
        <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 36 }}>
                  <input
                    type="checkbox"
                    aria-label="Listelenenlerin hepsini seç"
                    checked={hepsiSecili}
                    onChange={() =>
                      setSecili((onceki) => {
                        const sonraki = new Set(onceki);
                        for (const satir of liste) {
                          if (hepsiSecili) sonraki.delete(satir.id);
                          else sonraki.add(satir.id);
                        }
                        return sonraki;
                      })
                    }
                  />
                </th>
                <th>Ürün</th>
                <th>Stok Kodu</th>
                <th>Beden</th>
                <th>Renk</th>
                <th className="num">Satış</th>
                <th className="num">Maliyet</th>
                <th className="num">Stok</th>
                <th>Barkod</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {liste.map((satir) => (
                <tr key={satir.id}>
                  <td>
                    <input
                      type="checkbox"
                      aria-label={`${satir.name} ${satir.size} ${satir.color} seç`}
                      checked={secili.has(satir.id)}
                      onChange={() => degistir(satir.id)}
                    />
                  </td>
                  <td>
                    <strong>{satir.name}</strong>
                    {satir.category && (
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{satir.category}</div>
                    )}
                  </td>
                  <td style={{ fontFamily: 'ui-monospace, monospace', whiteSpace: 'nowrap' }}>
                    {satir.sku ?? '–'}
                  </td>
                  <td>{satir.size}</td>
                  <td>{satir.color}</td>
                  <td className="num">{formatTRY(satir.price)}</td>
                  <td className="num">{satir.cost != null ? formatTRY(satir.cost) : '—'}</td>
                  <td className="num">{satir.stock}</td>
                  <td>
                    <div className="barkod-hucre">
                      <div className="barkod-mini">
                        <Barkod deger={satir.barcode} />
                      </div>
                      <span className="barkod-hucre__no">{satir.barcode}</span>
                    </div>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn--sm"
                      onClick={() => setEtiket([kalem(satir)])}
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

      {etiket && <EtiketModal kalemler={etiket} onClose={() => setEtiket(null)} />}
    </div>
  );
}
