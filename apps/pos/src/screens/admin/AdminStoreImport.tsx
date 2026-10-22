import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { formatTRY } from '@denoor/shared';
import { useToast } from '../../app/providers';
import { ApiError, api } from '../../lib/api';

/**
 * Excel'den magaza urunu aktarma.
 *
 * Isletme urun listesini zaten Excel'de tutuyor. Her satir bir BEDEN/RENK,
 * yani sistemdeki bir varyant; ayni urun adi birden fazla satirda tekrar
 * eder. Dosya oldugu gibi yuklenir, sutunlar baslik adlarindan taninir.
 *
 * Iki karar bilincli:
 *
 *  1. Dosya TARAYICIDA cozulur, sunucuya yalnizca temizlenmis satirlar
 *     gider. Boylece 5 MB'lik bir Excel yuklenmez ve isletme sahibi
 *     gondermeden ONCE ne aktarilacagini gorur.
 *
 *  2. Stok, dosyadaki adede AYARLANIR; uzerine eklenmez. Sahada dosya
 *     duzeltilip tekrar yukleniyor, her yuklemede stogun katlanmasi
 *     kabul edilemez.
 */

/** Excel basligi -> sistemdeki alan. Kucuk yazim farklari da taninir. */
const SUTUNLAR: Record<string, string[]> = {
  stockCode: ['stok kodu'],
  name: ['stok adi'],
  barcode: ['barkod'],
  price: ['fiyat'],
  vatRate: ['kdv'],
  cost: ['maaliyet', 'maliyet', 'alis fiyati', 'alis', 'alis fiyat'],
  quantity: ['miktar'],
  size: ['beden'],
  color: ['renk'],
  category: ['ana grup'],
};

/** Kullanilmayan ama dosyada duran sutunlar — kullaniciya bilgi olsun */
const YOKSAYILAN = ['tedarikci kodu', 'fiyat2', 'birim', 'birim katsayisi', 'mensei', 'alt grup'];

interface AktarimSatiri {
  stockCode: string | null;
  name: string;
  barcode: string | null;
  price: number;
  vatRate: number | null;
  cost: number | null;
  quantity: number | null;
  size: string | null;
  color: string | null;
  category: string | null;
}

interface Sonuc {
  products: { created: number; updated: number };
  variants: { created: number; updated: number };
  categories: { created: number };
  stockSet: number;
  skipped: Array<{ row: number; reason: string }>;
}

/** "Ana Grup" -> "ana grup"; Turkce harfler ve bosluklar sadelestirilir */
function sadelestir(metin: unknown): string {
  return String(metin ?? '')
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Tutari kurusa cevirir.
 *
 * Excel'de ayni dosyada "3299.0" da "1.319,00" da olabiliyor. Hangisinin
 * ondalik ayraci oldugu, SON gorulen isarete bakarak anlasilir.
 */
function kurusaCevir(deger: unknown): number | null {
  if (typeof deger === 'number') return Math.round(deger * 100);
  let metin = String(deger ?? '').replace(/\s|₺|TL/gi, '');
  if (!metin) return null;
  // Son ayracdan sonra en fazla 2 hane varsa o ondalik ayracidir, oncekiler
  // binlik: "7.600.00" -> 7600, "1.249" -> 1249. Eski kural "7.600.00"u
  // okuyamiyordu ve sablondaki 478 urun aktarimda sessizce atlaniyordu.
  const ayrac = Math.max(metin.lastIndexOf(','), metin.lastIndexOf('.'));
  metin =
    ayrac >= 0 && metin.length - ayrac - 1 <= 2
      ? `${metin.slice(0, ayrac).replace(/[.,]/g, '')}.${metin.slice(ayrac + 1)}`
      : metin.replace(/[.,]/g, '');
  const sayi = Number(metin);
  return Number.isFinite(sayi) ? Math.round(sayi * 100) : null;
}

function tamSayi(deger: unknown): number | null {
  if (typeof deger === 'number') return Math.round(deger);
  const metin = String(deger ?? '').trim().replace(',', '.');
  if (!metin) return null;
  const sayi = Number(metin);
  return Number.isFinite(sayi) ? Math.round(sayi) : null;
}

function metin(deger: unknown): string | null {
  const value = String(deger ?? '').trim();
  return value === '' ? null : value;
}

/**
 * Excel sayi hucresinde 15 haneden fazlasini tutamaz; 16 haneli barkod
 * "Sayi" ya da "Genel" bicimli sutuna yazilinca son hanesi 0 olur. Bu kayip
 * dosya kaydedilirken olur, burada geri alinamaz; yalnizca uyarilabilir.
 * Metin bicimli hucre string gelir ve bozulmaz.
 */
function barkodBozulmusOlabilir(deger: unknown): boolean {
  return typeof deger === 'number' && Math.abs(deger) >= 1e15;
}

function BozukBarkodUyarisi({ satirlar }: { satirlar: string[] }) {
  if (satirlar.length === 0) return null;
  return (
    <div className="fis__hata" style={{ marginBottom: 12 }}>
      {satirlar.length} satırda barkod 16+ haneli ve Excel'de sayı olarak kayıtlı. Excel 15
      haneden sonrasını tutmaz, bu barkodların son hanesi bozulmuş olabilir (genelde 0'a döner).
      Barkod sütununu <strong>Metin</strong> biçimine alıp barkodları yeniden yaz, sonra dosyayı
      tekrar yükle.
      <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
        {satirlar.slice(0, 8).map((satir) => (
          <li key={satir}>{satir}</li>
        ))}
        {satirlar.length > 8 && <li>… ve {satirlar.length - 8} satır daha</li>}
      </ul>
    </div>
  );
}

function UrunAktar() {
  const toast = useToast();
  const client = useQueryClient();
  const dosyaSecici = useRef<HTMLInputElement>(null);

  const [dosyaAdi, setDosyaAdi] = useState<string | null>(null);
  const [satirlar, setSatirlar] = useState<AktarimSatiri[]>([]);
  const [hatalar, setHatalar] = useState<string[]>([]);
  const [eksikSutunlar, setEksikSutunlar] = useState<string[]>([]);
  const [bozukBarkodlar, setBozukBarkodlar] = useState<string[]>([]);
  const [okunuyor, setOkunuyor] = useState(false);
  const [ilerleme, setIlerleme] = useState<{ gonderilen: number; toplam: number } | null>(null);
  const [sonuc, setSonuc] = useState<Sonuc | null>(null);

  function temizle() {
    setDosyaAdi(null);
    setSatirlar([]);
    setHatalar([]);
    setEksikSutunlar([]);
    setBozukBarkodlar([]);
    setIlerleme(null);
    setSonuc(null);
    if (dosyaSecici.current) dosyaSecici.current.value = '';
  }

  async function dosyaSecildi(dosya: File) {
    temizle();
    setDosyaAdi(dosya.name);
    setOkunuyor(true);
    try {
      // Excel cozucusu yalnizca bu ekranda yuklenir; kasa acilisini yavaslatmasin.
      const XLSX = await import('xlsx');
      const kitap = XLSX.read(await dosya.arrayBuffer(), { type: 'array' });
      const sayfa = kitap.Sheets[kitap.SheetNames[0]!];
      if (!sayfa) throw new Error('Dosyada sayfa yok');

      const tablo = XLSX.utils.sheet_to_json<unknown[]>(sayfa, { header: 1, blankrows: false });
      if (tablo.length < 2) throw new Error('Dosyada veri satiri yok');

      // Baslik satiri her zaman ilk satir olmayabilir (ustte bos satir olur).
      const baslikIndex = tablo.findIndex((satir) =>
        (satir ?? []).some((hucre) => sadelestir(hucre) === 'stok adi'),
      );
      if (baslikIndex < 0) {
        throw new Error('"Stok Adı" başlıklı sütun bulunamadı. Şablon dosyasını kullanın.');
      }

      const basliklar = (tablo[baslikIndex] ?? []).map(sadelestir);
      const yerler: Partial<Record<keyof AktarimSatiri, number>> = {};
      for (const [alan, adlar] of Object.entries(SUTUNLAR)) {
        const index = basliklar.findIndex((baslik) => adlar.includes(baslik));
        if (index >= 0) yerler[alan as keyof AktarimSatiri] = index;
      }

      const zorunlu: Array<[keyof AktarimSatiri, string]> = [
        ['name', 'Stok Adı'],
        ['price', 'Fiyat'],
      ];
      const eksik = zorunlu.filter(([alan]) => yerler[alan] === undefined).map(([, ad]) => ad);
      setEksikSutunlar(eksik);
      if (eksik.length > 0) {
        setOkunuyor(false);
        return;
      }

      const al = (satir: unknown[], alan: keyof AktarimSatiri) => {
        const index = yerler[alan];
        return index === undefined ? null : (satir[index] ?? null);
      };

      const okunan: AktarimSatiri[] = [];
      const bulunanHatalar: string[] = [];
      const bozuk: string[] = [];

      for (let i = baslikIndex + 1; i < tablo.length; i += 1) {
        const satir = tablo[i] ?? [];
        const ad = metin(al(satir, 'name'));
        const fiyat = kurusaCevir(al(satir, 'price'));
        if (!ad && fiyat === null) continue; // tamamen bos satir
        if (!ad) {
          bulunanHatalar.push(`${i + 1}. satır: ürün adı boş`);
          continue;
        }
        if (fiyat === null || fiyat <= 0) {
          bulunanHatalar.push(`${i + 1}. satır: ${ad} — fiyat okunamadı`);
          continue;
        }
        if (barkodBozulmusOlabilir(al(satir, 'barcode'))) {
          bozuk.push(`${i + 1}. satır: ${ad} — ${String(al(satir, 'barcode'))}`);
        }

        okunan.push({
          stockCode: metin(al(satir, 'stockCode')),
          name: ad,
          barcode: metin(al(satir, 'barcode')),
          price: fiyat,
          vatRate: tamSayi(al(satir, 'vatRate')),
          cost: kurusaCevir(al(satir, 'cost')),
          quantity: tamSayi(al(satir, 'quantity')),
          size: metin(al(satir, 'size')),
          color: metin(al(satir, 'color')),
          category: metin(al(satir, 'category')),
        });
      }

      setSatirlar(okunan);
      setHatalar(bulunanHatalar);
      setBozukBarkodlar(bozuk);
      if (okunan.length === 0) toast.show('Aktarılacak satır bulunamadı', 'error');
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Dosya okunamadı', 'error');
      temizle();
    } finally {
      setOkunuyor(false);
    }
  }

  async function aktar() {
    const PARCA = 500;
    const toplam: Sonuc = {
      products: { created: 0, updated: 0 },
      variants: { created: 0, updated: 0 },
      categories: { created: 0 },
      stockSet: 0,
      skipped: [],
    };

    setIlerleme({ gonderilen: 0, toplam: satirlar.length });
    try {
      for (let i = 0; i < satirlar.length; i += PARCA) {
        const parca = satirlar.slice(i, i + PARCA);
        const cevap = await api.post<Sonuc>('/store/products/import', { rows: parca });
        toplam.products.created += cevap.products.created;
        toplam.products.updated += cevap.products.updated;
        toplam.variants.created += cevap.variants.created;
        toplam.variants.updated += cevap.variants.updated;
        toplam.categories.created += cevap.categories.created;
        toplam.stockSet += cevap.stockSet;
        toplam.skipped.push(...cevap.skipped);
        setIlerleme({ gonderilen: Math.min(i + PARCA, satirlar.length), toplam: satirlar.length });
      }
      setSonuc(toplam);
      void client.invalidateQueries({ queryKey: ['store-products'] });
      void client.invalidateQueries({ queryKey: ['store-stock'] });
      toast.show('Aktarım tamamlandı', 'success');
    } catch (error) {
      toast.show(error instanceof ApiError ? error.message : 'Aktarım başarısız', 'error');
    } finally {
      setIlerleme(null);
    }
  }

  const urunSayisi = new Set(satirlar.map((satir) => satir.name.toLocaleLowerCase('tr'))).size;
  const stokToplam = satirlar.reduce((toplam, satir) => toplam + (satir.quantity ?? 0), 0);
  const maliyetToplam = satirlar.reduce(
    (toplam, satir) => toplam + (satir.cost ?? 0) * (satir.quantity ?? 0),
    0,
  );

  return (
    <div>
      <div className="card" style={{ padding: 18, marginBottom: 16 }}>
        <p style={{ marginTop: 0 }}>
          Ürün listeni Excel dosyası olarak yükle. Her satır bir beden ve renk olarak
          aktarılır, aynı ürün adı tek üründe toplanır.
        </p>
        <p className="hint" style={{ marginBottom: 14 }}>
          Okunan sütunlar: Stok Kodu, Stok Adı, Barkod, Fiyat, KDV, Maaliyet, Miktar, Beden, Ana
          Grup, Renk. Kullanılmayanlar: {YOKSAYILAN.join(', ')}. Barkodu boş olan satıra sistem
          barkod üretir.
        </p>

        <input
          ref={dosyaSecici}
          type="file"
          accept=".xlsx,.xls,.csv"
          style={{ display: 'none' }}
          onChange={(event) => {
            const dosya = event.target.files?.[0];
            if (dosya) void dosyaSecildi(dosya);
          }}
        />
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn--primary"
            disabled={okunuyor || Boolean(ilerleme)}
            onClick={() => dosyaSecici.current?.click()}
          >
            {okunuyor ? 'Okunuyor…' : '📄 Dosya seç'}
          </button>
          {dosyaAdi && (
            <button type="button" className="btn" disabled={Boolean(ilerleme)} onClick={temizle}>
              Vazgeç
            </button>
          )}
        </div>
        {dosyaAdi && (
          <p className="hint" style={{ marginBottom: 0 }}>
            Seçilen dosya: {dosyaAdi}
          </p>
        )}
      </div>

      {eksikSutunlar.length > 0 && (
        <div className="card" style={{ padding: 18, marginBottom: 16 }}>
          <div className="fis__hata">
            Dosyada şu sütunlar bulunamadı: {eksikSutunlar.join(', ')}. Başlık satırındaki adları
            kontrol et.
          </div>
        </div>
      )}

      {satirlar.length > 0 && (
        <div className="card" style={{ padding: 18, marginBottom: 16 }}>
          <div className="totals" style={{ border: 'none' }}>
            <div className="totals__row">
              <span>Okunan satır</span>
              <strong>{satirlar.length}</strong>
            </div>
            <div className="totals__row">
              <span>Ürün</span>
              <strong>{urunSayisi}</strong>
            </div>
            <div className="totals__row">
              <span>Toplam adet</span>
              <strong>{stokToplam}</strong>
            </div>
            {maliyetToplam > 0 && (
              <div className="totals__row">
                <span>Maliyet değeri</span>
                <strong>{formatTRY(maliyetToplam)}</strong>
              </div>
            )}
          </div>

          {hatalar.length > 0 && (
            <div className="fis__hata" style={{ marginBottom: 12 }}>
              {hatalar.length} satır okunamadı ve aktarılmayacak.
              <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                {hatalar.slice(0, 8).map((hata) => (
                  <li key={hata}>{hata}</li>
                ))}
                {hatalar.length > 8 && <li>… ve {hatalar.length - 8} satır daha</li>}
              </ul>
            </div>
          )}

          <BozukBarkodUyarisi satirlar={bozukBarkodlar} />

          <div style={{ overflowX: 'auto', marginBottom: 14 }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Ürün</th>
                  <th>Beden</th>
                  <th>Renk</th>
                  <th className="num">Fiyat</th>
                  <th className="num">Adet</th>
                </tr>
              </thead>
              <tbody>
                {satirlar.slice(0, 15).map((satir, index) => (
                  <tr key={`${satir.name}-${index}`}>
                    <td>{satir.name}</td>
                    <td>{satir.size ?? '-'}</td>
                    <td>{satir.color ?? '-'}</td>
                    <td className="num">{formatTRY(satir.price)}</td>
                    <td className="num">{satir.quantity ?? '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {satirlar.length > 15 && (
              <p className="hint">İlk 15 satır gösteriliyor, tamamı aktarılacak.</p>
            )}
          </div>

          <p className="hint" style={{ marginTop: 0, marginBottom: 12 }}>
            Aynı dosyayı tekrar yüklersen yeni ürün açılmaz, mevcutlar güncellenir. Stok adedi
            dosyadaki değere ayarlanır, üzerine eklenmez.
          </p>

          <button
            type="button"
            className="btn btn--primary btn--block btn--lg"
            disabled={Boolean(ilerleme)}
            onClick={() => void aktar()}
          >
            {ilerleme
              ? `Aktarılıyor… ${ilerleme.gonderilen}/${ilerleme.toplam}`
              : `${satirlar.length} satırı aktar`}
          </button>
        </div>
      )}

      {sonuc && (
        <div className="card" style={{ padding: 18 }}>
          <h2 style={{ marginTop: 0 }}>Aktarım tamamlandı</h2>
          <div className="totals" style={{ border: 'none' }}>
            <div className="totals__row">
              <span>Yeni ürün</span>
              <strong>{sonuc.products.created}</strong>
            </div>
            <div className="totals__row">
              <span>Güncellenen ürün</span>
              <strong>{sonuc.products.updated}</strong>
            </div>
            <div className="totals__row">
              <span>Yeni beden / renk</span>
              <strong>{sonuc.variants.created}</strong>
            </div>
            <div className="totals__row">
              <span>Güncellenen beden / renk</span>
              <strong>{sonuc.variants.updated}</strong>
            </div>
            <div className="totals__row">
              <span>Yeni kategori</span>
              <strong>{sonuc.categories.created}</strong>
            </div>
            <div className="totals__row">
              <span>Stok yazılan satır</span>
              <strong>{sonuc.stockSet}</strong>
            </div>
          </div>

          {sonuc.skipped.length > 0 && (
            <div className="fis__hata" style={{ marginTop: 12 }}>
              {sonuc.skipped.length} satır atlandı.
              <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                {sonuc.skipped.slice(0, 10).map((atlanan) => (
                  <li key={`${atlanan.row}-${atlanan.reason}`}>
                    {atlanan.row}. satır: {atlanan.reason}
                  </li>
                ))}
                {sonuc.skipped.length > 10 && (
                  <li>… ve {sonuc.skipped.length - 10} satır daha</li>
                )}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface BarkodSonuc {
  guncellenecek: number;
  ayni: number;
  bulunamayan: Array<{ row: number; stockCode: string }>;
  cakisan: Array<{ row: number; stockCode: string; barcode: string; reason: string }>;
  cokluBarkod: number;
  uygulandi: boolean;
}

/**
 * Barkodlari Excel'den guncelleme.
 *
 * Urunler sisteme barkodsuz aktarildi, sistem kendi barkodunu uretti; rafta
 * ise eski programin etiketleri duruyor ve okutulunca "urun bulunamadi"
 * diyor. Isletmenin barkod listesi yuklenir, urunler STOK KODU ile
 * eslestirilir ve yalnizca barkod degisir. Once sunucu ne olacagini sayar
 * (onizleme), onaylaninca uygulanir.
 */
function BarkodGuncelle() {
  const toast = useToast();
  const client = useQueryClient();
  const dosyaSecici = useRef<HTMLInputElement>(null);

  const [dosyaAdi, setDosyaAdi] = useState<string | null>(null);
  const [satirlar, setSatirlar] = useState<Array<{ stockCode: string; barcode: string }>>([]);
  const [sonuc, setSonuc] = useState<BarkodSonuc | null>(null);
  const [bozukBarkodlar, setBozukBarkodlar] = useState<string[]>([]);
  const [calisiyor, setCalisiyor] = useState<'okuma' | 'uygulama' | null>(null);

  function temizle() {
    setDosyaAdi(null);
    setSatirlar([]);
    setSonuc(null);
    setBozukBarkodlar([]);
    if (dosyaSecici.current) dosyaSecici.current.value = '';
  }

  async function dosyaSecildi(dosya: File) {
    temizle();
    setDosyaAdi(dosya.name);
    setCalisiyor('okuma');
    try {
      const XLSX = await import('xlsx');
      const kitap = XLSX.read(await dosya.arrayBuffer(), { type: 'array' });
      const sayfa = kitap.Sheets[kitap.SheetNames[0]!];
      if (!sayfa) throw new Error('Dosyada sayfa yok');

      const tablo = XLSX.utils.sheet_to_json<unknown[]>(sayfa, { header: 1, blankrows: false });
      const baslikIndex = tablo.findIndex((satir) =>
        (satir ?? []).some((hucre) => sadelestir(hucre) === 'stok kodu'),
      );
      if (baslikIndex < 0) throw new Error('"Stok Kodu" başlıklı sütun bulunamadı.');
      const basliklar = (tablo[baslikIndex] ?? []).map(sadelestir);
      const kodYeri = basliklar.indexOf('stok kodu');
      const barkodYeri = basliklar.indexOf('barkod');
      const adYeri = basliklar.indexOf('stok adi');
      if (barkodYeri < 0) throw new Error('"Barkod" başlıklı sütun bulunamadı.');

      // Urun adi da gonderilir: stok kodu kaymis bir listede sunucu kodun
      // gercekten ayni urunu gosterip gostermedigini adla dogrular.
      const okunan: Array<{ stockCode: string; barcode: string; name: string | null }> = [];
      const bozuk: string[] = [];
      for (let i = baslikIndex + 1; i < tablo.length; i += 1) {
        const satir = tablo[i] ?? [];
        const kod = metin(satir[kodYeri]);
        const barkod = metin(satir[barkodYeri]);
        if (kod && barkod) {
          if (barkodBozulmusOlabilir(satir[barkodYeri])) bozuk.push(`${i + 1}. satır: ${kod} — ${barkod}`);
          okunan.push({ stockCode: kod, barcode: barkod, name: adYeri >= 0 ? metin(satir[adYeri]) : null });
        }
      }
      if (okunan.length === 0) throw new Error('Stok kodu ve barkodu dolu satır yok');

      setSatirlar(okunan);
      setBozukBarkodlar(bozuk);
      setSonuc(await api.post<BarkodSonuc>('/store/products/barcodes', { rows: okunan, dry: true }));
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Dosya okunamadı', 'error');
      temizle();
    } finally {
      setCalisiyor(null);
    }
  }

  async function uygula() {
    setCalisiyor('uygulama');
    try {
      const cevap = await api.post<BarkodSonuc>('/store/products/barcodes', {
        rows: satirlar,
        dry: false,
      });
      setSonuc(cevap);
      void client.invalidateQueries({ queryKey: ['store-stock'] });
      void client.invalidateQueries({ queryKey: ['admin', 'store-products'] });
      toast.show(`${cevap.guncellenecek} ürünün barkodu güncellendi`, 'success');
    } catch (error) {
      toast.show(error instanceof ApiError ? error.message : 'Barkodlar güncellenemedi', 'error');
    } finally {
      setCalisiyor(null);
    }
  }

  return (
    <div>
      <div className="card" style={{ padding: 18, marginBottom: 16 }}>
        <p style={{ marginTop: 0 }}>
          Barkod listeni yükle. Ürünler <strong>Stok Kodu</strong> ile eşleştirilir ve yalnızca
          barkodları değişir. Ürün adı, fiyat ve stok adedine dokunulmaz, yeni ürün açılmaz.
        </p>
        <p className="hint" style={{ marginBottom: 14 }}>
          Gerekli sütunlar: Stok Kodu, Barkod. Bir hücrede virgülle birden fazla barkod varsa
          ilki alınır. Önce ne değişeceği gösterilir, onaylamadan hiçbir şey kaydedilmez.
        </p>

        <input
          ref={dosyaSecici}
          type="file"
          accept=".xlsx,.xls,.csv"
          style={{ display: 'none' }}
          onChange={(event) => {
            const dosya = event.target.files?.[0];
            if (dosya) void dosyaSecildi(dosya);
          }}
        />
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn--primary"
            disabled={Boolean(calisiyor)}
            onClick={() => dosyaSecici.current?.click()}
          >
            {calisiyor === 'okuma' ? 'Okunuyor…' : '📄 Barkod dosyası seç'}
          </button>
          {dosyaAdi && (
            <button type="button" className="btn" disabled={Boolean(calisiyor)} onClick={temizle}>
              Vazgeç
            </button>
          )}
        </div>
        {dosyaAdi && (
          <p className="hint" style={{ marginBottom: 0 }}>
            Seçilen dosya: {dosyaAdi}
          </p>
        )}
      </div>

      {sonuc && (
        <div className="card" style={{ padding: 18 }}>
          <h2 style={{ marginTop: 0 }}>{sonuc.uygulandi ? 'Barkodlar güncellendi' : 'Önizleme'}</h2>
          <div className="totals" style={{ border: 'none' }}>
            <div className="totals__row">
              <span>Okunan satır</span>
              <strong>{satirlar.length}</strong>
            </div>
            <div className="totals__row">
              <span>{sonuc.uygulandi ? 'Barkodu güncellenen ürün' : 'Barkodu güncellenecek ürün'}</span>
              <strong>{sonuc.guncellenecek}</strong>
            </div>
            <div className="totals__row">
              <span>Barkodu zaten aynı</span>
              <strong>{sonuc.ayni}</strong>
            </div>
            <div className="totals__row">
              <span>Sistemde olmayan stok kodu</span>
              <strong>{sonuc.bulunamayan.length}</strong>
            </div>
            <div className="totals__row">
              <span>Çakışan</span>
              <strong>{sonuc.cakisan.length}</strong>
            </div>
            {sonuc.cokluBarkod > 0 && (
              <div className="totals__row">
                <span>Birden fazla barkodlu hücre (ilki alındı)</span>
                <strong>{sonuc.cokluBarkod}</strong>
              </div>
            )}
          </div>

          {!sonuc.uygulandi && <BozukBarkodUyarisi satirlar={bozukBarkodlar} />}

          {sonuc.cakisan.length > 0 && (
            <div className="fis__hata" style={{ marginTop: 12 }}>
              Bu satırların barkodu değiştirilmedi:
              <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                {sonuc.cakisan.slice(0, 10).map((satir) => (
                  <li key={`${satir.row}-${satir.stockCode}`}>
                    {satir.row}. satır · {satir.stockCode} ({satir.barcode}): {satir.reason}
                  </li>
                ))}
                {sonuc.cakisan.length > 10 && <li>… ve {sonuc.cakisan.length - 10} satır daha</li>}
              </ul>
            </div>
          )}

          {sonuc.bulunamayan.length > 0 && (
            <p className="hint">
              Sistemde olmayan stok kodları (bunlar için ürün açılmadı):{' '}
              {sonuc.bulunamayan
                .slice(0, 12)
                .map((satir) => satir.stockCode)
                .join(', ')}
              {sonuc.bulunamayan.length > 12 ? ` … ve ${sonuc.bulunamayan.length - 12} tane daha` : ''}.
              Bu ürünleri eklemek için "Ürün aktar" sekmesini kullan.
            </p>
          )}

          {!sonuc.uygulandi && sonuc.guncellenecek > 0 && (
            <button
              type="button"
              className="btn btn--primary btn--block btn--lg"
              style={{ marginTop: 12 }}
              disabled={Boolean(calisiyor)}
              onClick={() => void uygula()}
            >
              {calisiyor === 'uygulama'
                ? 'Güncelleniyor…'
                : `${sonuc.guncellenecek} ürünün barkodunu güncelle`}
            </button>
          )}
          {!sonuc.uygulandi && sonuc.guncellenecek === 0 && (
            <p className="hint">Güncellenecek barkod yok.</p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Excel aktarim sayfasi: urun listesi ya da yalnizca barkod listesi.
 * Barkodlar sekmesindeki dugme dogrudan barkod kipinde acar (?mod=barkod).
 */
export function AdminStoreImport() {
  const [params, setParams] = useSearchParams();
  const mod = params.get('mod') === 'barkod' ? 'barkod' : 'urun';

  return (
    <div className="content">
      <div className="page-head">
        <h1>Excel ile Aktar</h1>
      </div>
      <div className="chiprow" style={{ marginBottom: 14 }}>
        <button
          type="button"
          className={`chip${mod === 'urun' ? ' chip--active' : ''}`}
          onClick={() => setParams({})}
        >
          📦 Ürün aktar
        </button>
        <button
          type="button"
          className={`chip${mod === 'barkod' ? ' chip--active' : ''}`}
          onClick={() => setParams({ mod: 'barkod' })}
        >
          🔖 Barkodları güncelle
        </button>
      </div>
      {mod === 'barkod' ? <BarkodGuncelle /> : <UrunAktar />}
    </div>
  );
}
