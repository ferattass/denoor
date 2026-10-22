import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Permission,
  PaymentMethod,
  formatTRY,
  formatTelefon,
  resolveDiscount,
  type DiscountInput,
} from '@denoor/shared';
import { useAuth, useToast } from '../../app/providers';
import { CariSecici } from '../../components/CariSecici';
import { DecimalInput, decimalValue } from '../../components/DecimalInput';
import { Modal } from '../../components/Modal';
import { ProductThumb } from '../../components/ProductThumb';
import { ApiError, api } from '../../lib/api';
import { alisYazisi, toInputText } from '../../lib/format';
import type { CustomerAccount, PaymentResult, ReceiptView, StoreProductRow } from '../../lib/types';
import type { CfdSiparis } from '../CustomerDisplay';
import { ReceiptModal } from '../cafe/ReceiptModal';
import { HizliUrunModal } from './HizliUrunModal';

interface CartLine {
  variantId: string;
  barcode: string;
  name: string;
  size: string;
  color: string;
  price: number;
  /** Alis fiyati — yalnizca kasiyerin ekraninda, musteri ekranina/fise gitmez */
  cost: number | null;
  quantity: number;
  stock: number;
}

/**
 * Sunucunun kaydedip hesapladigi satis.
 *
 * Fis sepetten degil BURADAN basilir: KDV, indirim ve satir tutarlari
 * sunucunun hesabidir; ekrandaki sepetle kurusu kurusuna ayni olmasi
 * garanti degildir.
 */
/** "7-8 YAŞ · PEMBE" — "Standart" ve "-" bilgi tasimaz, yazilmaz */
function bedenYazisi(size: string | null | undefined, color: string | null | undefined): string {
  return [size, color]
    .map((parca) => parca?.trim())
    .filter((parca) => parca && parca !== '-' && parca.toLocaleLowerCase('tr') !== 'standart')
    .join(' · ');
}

interface KayitliSatis {
  id: string;
  code: string;
  subtotal: number;
  lineDiscountTotal: number;
  orderDiscountTotal: number;
  total: number;
  vatBreakdown: ReceiptView['vatBreakdown'];
  lines: Array<{
    name: string;
    size: string | null;
    color: string | null;
    quantity: number;
    unitPrice: number;
    gross: number;
    vatRate: number;
  }>;
}

/** Biten satisin fisi — sunucu magaza satisinda fis gorunumu dondurmuyor */
interface SatisFisi {
  sale: KayitliSatis;
  method: PaymentMethod;
  tendered: number;
  change: number;
  receiptNo: string | null;
  fiscal: boolean;
  at: Date;
}

const METHOD_LABEL: Record<string, string> = {
  CASH: 'Nakit',
  CARD: 'Kredi Kartı',
  MEAL_CARD: 'Yemek Kartı',
  TRANSFER: 'Havale',
  ACCOUNT: 'Cariye yaz',
};

/** Pazarlikta en sik verilen yuzdeler — tek dokunusla */
const HIZLI_INDIRIMLER = [5, 10, 15, 20];

/**
 * Magaza fisini kafedeki fis ekraninin bekledigi bicime cevirir; boylece
 * onizleme ve yazdirma ayni bilesenden cikar (bkz. ReceiptModal).
 */
function fisGorunumu(fis: SatisFisi, isletme: string): ReceiptView {
  const { sale } = fis;
  const zaman = fis.at.toISOString();
  return {
    businessName: isletme,
    orderCode: sale.code,
    // Magazada masa yok; fisin ustunde bos satir kalmasin.
    tableName: '',
    openedAt: zaman,
    closedAt: zaman,
    lines: sale.lines.map((line) => ({
      name: [line.name, line.size, line.color].filter((parca) => parca && parca !== '-').join(' '),
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      gross: line.gross,
      isTreat: false,
      vatRate: line.vatRate,
    })),
    subtotal: sale.subtotal,
    discountTotal: sale.lineDiscountTotal + sale.orderDiscountTotal,
    treatTotal: 0,
    total: sale.total,
    vatBreakdown: sale.vatBreakdown,
    payments: [
      {
        method: fis.method,
        amount: sale.total,
        tendered: fis.tendered > 0 ? fis.tendered : null,
        changeGiven: fis.change > 0 ? fis.change : null,
      },
    ],
    fiscal: fis.receiptNo
      ? { state: 'COMPLETED', receiptNo: fis.receiptNo, zNo: null, printedAt: null, deviceSerial: null }
      : null,
    footer: [],
    isFiscalDevice: fis.fiscal,
  };
}

/** Yazilabilir bir alanda miyiz? Oradaki tuslar alana aittir. */
function yaziAlaniMi(hedef: EventTarget | null): boolean {
  if (!(hedef instanceof HTMLElement)) return false;
  return hedef.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(hedef.tagName);
}

/**
 * Magaza kasasi.
 *
 * Barkod okuyucu klavye gibi davranir: okuttugu kod input'a yazilir ve Enter
 * gonderir. Bu yuzden odak barkod kutusunda tutulur; kasiyer hicbir seye
 * tiklamadan arka arkaya urun okutabilir.
 */
export function StoreSale() {
  const client = useQueryClient();
  const toast = useToast();
  const { session, can } = useAuth();
  const barcodeRef = useRef<HTMLInputElement>(null);
  const [barcode, setBarcode] = useState('');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [pickProduct, setPickProduct] = useState<StoreProductRow | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>(PaymentMethod.CARD);
  const [tendered, setTendered] = useState('');
  /** Hizli yuzde secildiyse o yuzde; elle tutar yazildiysa null */
  const [indirimYuzde, setIndirimYuzde] = useState<number | null>(null);
  /** "Musteriden alinacak tutar" kutusunun metni (TL) */
  const [alinacak, setAlinacak] = useState('');
  /** "Indirim tutari" kutusunun metni (TL) — alinacak kutusuyla birbirini gunceller */
  const [indirimMetni, setIndirimMetni] = useState('');
  /** Cari hesap: iskontosu indirime yazilir, "Cariye yaz" ile odenebilir */
  /**
   * Magaza satisi musteriye YAZILIR.
   *
   * Isletmenin kurali: ad soyad + telefon alinmadan satis kapatilmaz. Iade
   * gunu "ben bunu sizden almistim" diyen kisinin ne aldigini baska hicbir
   * kayit gostermiyor; fis kayboluyor, numara kaliyor.
   */
  const [cari, setCari] = useState<CustomerAccount | null>(null);
  const [cariOpen, setCariOpen] = useState(false);
  /**
   * Satis biten fis.
   *
   * Magazada fis yoktu: satis bitiyor, ekran temizleniyordu. Musteri "fisimi
   * alabilir miyim" dediginde verecek bir sey yoktu ve personel rapor
   * ekranindaki Yazdir'a basip 80 mm'lik ruloya sayfalarca rapor basiyordu.
   */
  const [fis, setFis] = useState<SatisFisi | null>(null);
  /** Barkod kutusunun altinda: son okutulan urunun satis fiyati ve maliyeti */
  const [sonOkunan, setSonOkunan] = useState<Omit<CartLine, 'quantity'> | null>(null);
  /** Sistemde olmayan urun: okutulan barkod ya da aranan ad ile acilir */
  const [hizliUrun, setHizliUrun] = useState<{ barkod: string; ad: string } | null>(null);
  const urunAcabilir = can(Permission.STORE_PRODUCT_MANAGE);

  const products = useQuery({
    queryKey: ['store-stock'],
    queryFn: () => api.get<StoreProductRow[]>('/store/stock'),
  });

  const sepetToplam = cart.reduce((sum, line) => sum + line.price * line.quantity, 0);
  /** Pazarlikta alt sinir. Bir kalemin alisi girilmemisse toplam yaniltir, gosterilmez. */
  const alisToplam = cart.every((line) => line.cost != null)
    ? cart.reduce((sum, line) => sum + (line.cost ?? 0) * line.quantity, 0)
    : null;

  /**
   * Indirim.
   *
   * Magazada pazarlik olur: 10.000 TL'lik urun 9.000'e verilir. Kasiyer ya
   * musteriden alacagi tutari yazar ya da hizli yuzdeyi secer; ikisi de TEK
   * bir satis indirimine cevrilir. Yuzde secilince tutar kutusu hesaplanan
   * tutarla dolar, kutuya elle yazilinca yuzde birakilir — iki giris birbirini
   * ezmez. Nihai tutari sunucu ayni `calculateOrder` ile yeniden hesaplar;
   * fis, KDV ve rapor oradan cikar. AMOUNT degeri KURUS'tur.
   */
  const alinacakKurus = alinacak.trim() ? Math.round(decimalValue(alinacak) * 100) : null;
  const indirim: DiscountInput | null =
    indirimYuzde !== null
      ? { type: 'PERCENT', value: indirimYuzde }
      : alinacakKurus !== null && alinacakKurus > 0 && alinacakKurus < sepetToplam
        ? { type: 'AMOUNT', value: sepetToplam - alinacakKurus }
        : null;
  const indirimTutari = resolveDiscount(sepetToplam, indirim);
  const tahsil = sepetToplam - indirimTutari;
  /** Musteri alinmadan satis kapanmaz (yetkisi olmayan kasiyer disinda) */
  const musteriEksik = can(Permission.ACCOUNT_USE) && !cari;
  const alinacakHatasi =
    indirimYuzde === null && alinacakKurus !== null
      ? alinacakKurus <= 0
        ? 'İndirim sepet toplamından az olmalı.'
        : alinacakKurus > sepetToplam
          ? `Alınacak tutar sepet toplamından (${formatTRY(sepetToplam)}) büyük olamaz.`
          : null
      : null;

  const yuzdeSec = (yuzde: number) => {
    const tutar = sepetToplam - resolveDiscount(sepetToplam, { type: 'PERCENT', value: yuzde });
    setIndirimYuzde(yuzde);
    setAlinacak(toInputText(tutar / 100));
    setIndirimMetni(toInputText((sepetToplam - tutar) / 100));
  };

  const indirimiSifirla = () => {
    setIndirimYuzde(null);
    setAlinacak('');
    setIndirimMetni('');
  };

  /** Elle tutar yazilinca secili yuzde birakilir; tutar kazanir */
  const alinacakYaz = (text: string) => {
    setIndirimYuzde(null);
    setAlinacak(text);
    const kurus = text.trim() ? Math.round(decimalValue(text) * 100) : null;
    setIndirimMetni(
      kurus !== null && kurus > 0 && kurus < sepetToplam ? toInputText((sepetToplam - kurus) / 100) : '',
    );
  };

  const indirimYaz = (text: string) => {
    setIndirimYuzde(null);
    setIndirimMetni(text);
    const kurus = text.trim() ? Math.round(decimalValue(text) * 100) : 0;
    setAlinacak(kurus > 0 ? toInputText(Math.max(0, sepetToplam - kurus) / 100) : '');
  };

  // Indirim ve cari o satisa aittir: pencere kapaninca bir sonraki musteriye tasinmaz.
  const odemeyiKapat = () => {
    setPayOpen(false);
    indirimiSifirla();
    setCari(null);
    setMethod((onceki) => (onceki === PaymentMethod.ACCOUNT ? PaymentMethod.CARD : onceki));
  };

  /** Hesap secilince ozel iskontosu hizli yuzde gibi uygulanir; kasiyer degistirebilir */
  const cariSec = (hesap: CustomerAccount | null) => {
    setCari(hesap);
    setCariOpen(false);
    if (hesap && hesap.discountPercent > 0) yuzdeSec(hesap.discountPercent);
    if (!hesap) {
      indirimiSifirla();
      if (method === PaymentMethod.ACCOUNT) setMethod(PaymentMethod.CARD);
    }
  };

  useEffect(() => {
    barcodeRef.current?.focus();
  }, [cart.length]);

  /**
   * Odak barkod kutusunda degilken okutma bosa gitmesin.
   *
   * Kasiyer sepetteki + / − dugmesine dokununca odak o dugmeye gecer; okuyucunun
   * "yazdigi" rakamlar hicbir yere dusmez, urun sepete eklenmez ve kasiyer
   * bunu fark etmez. Yazilabilir bir alanda olmayan her karakter barkod
   * kutusuna yonlendirilir. Fis acikken okutulan urun fisi kapatir ve yeni
   * satisa baslar.
   */
  useEffect(() => {
    const yakala = (event: KeyboardEvent) => {
      if (payOpen || pickProduct || hizliUrun) return;
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      if (event.key.length !== 1 || event.key === ' ') return;
      if (yaziAlaniMi(event.target)) return;
      event.preventDefault();
      setFis(null);
      // Yarim kalmis elle yazim yeni okutmanin onune eklenmesin: bastan baslar.
      setBarcode(event.key);
      barcodeRef.current?.focus();
    };
    document.addEventListener('keydown', yakala);
    return () => document.removeEventListener('keydown', yakala);
  }, [payOpen, pickProduct, hizliUrun]);

  /**
   * Musteri ekrani.
   *
   * Sepet her degistiginde ikinci ekrana yansir. Satis bitince "tesekkurler"
   * gorunur ve fis kapanana kadar orada kalir; sepet bosalmasi bunu silmez.
   * Indirim girilince musteri de indirimli tutari gorur.
   */
  // Kafe adisyonu ile ayni: kanal kapatilmaz. Gelistirmedeki cift effect
  // calismasi kapatilmis kanala yazip hata firlatirdi.
  const cfd = useMemo(() => new BroadcastChannel('denoor_cfd'), []);
  useEffect(() => {
    if (cart.length > 0) {
      const siparis: CfdSiparis = {
        code: null,
        lines: cart.map((line) => ({
          id: line.variantId,
          name: `${line.name} · ${line.size} · ${line.color}`,
          quantity: line.quantity,
          gross: line.price * line.quantity,
        })),
        payments: [],
        subtotal: sepetToplam,
        total: sepetToplam - indirimTutari,
        lineDiscountTotal: 0,
        orderDiscountTotal: indirimTutari,
      };
      cfd.postMessage({ type: 'ORDER_UPDATED', payload: siparis });
    } else if (!fis) {
      cfd.postMessage({ type: 'CLEAR' });
    }
  }, [cart, fis, cfd, sepetToplam, indirimTutari]);

  const fail = (error: unknown) =>
    toast.show(error instanceof ApiError ? error.message : 'İşlem yapılamadı', 'error');

  const addToCart = (line: Omit<CartLine, 'quantity'>) => {
    setSonOkunan(line);
    setCart((current) => {
      const existing = current.find((item) => item.variantId === line.variantId);
      if (existing) {
        if (existing.quantity >= existing.stock) {
          toast.show(`Stokta ${existing.stock} adet var`, 'warn');
          return current;
        }
        return current.map((item) =>
          item.variantId === line.variantId ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }
      return [...current, { ...line, quantity: 1 }];
    });
  };

  const scan = useMutation({
    mutationFn: (code: string) =>
      api.get<{
        variantId: string;
        name: string;
        size: string;
        color: string;
        barcode: string;
        price: number;
        cost: number | null;
        stock: number;
      }>(`/store/barcode/${encodeURIComponent(code)}`),
    onSuccess: (variant) => {
      if (variant.stock <= 0) {
        toast.show(`${variant.name} ${variant.size} stokta yok`, 'warn');
        return;
      }
      addToCart(variant);
      setBarcode('');
    },
    onError: (error, code) => {
      setBarcode('');
      // Kayitli olmayan barkod: satis durmasin, urun burada acilsin.
      if (error instanceof ApiError && error.status === 404 && urunAcabilir) {
        setHizliUrun({ barkod: code.trim(), ad: '' });
        return;
      }
      fail(error);
    },
  });

  const tenderedKurus = tendered.trim() ? Math.round(decimalValue(tendered) * 100) : 0;
  const change = method === PaymentMethod.CASH ? Math.max(0, tenderedKurus - tahsil) : 0;

  /**
   * Barkod kutusu arama kutusudur da.
   *
   * Etiketi dusmus urunde barkod yok; kasiyer adini yazar, izgara daralir.
   * Okuyucu yalnizca rakam gonderir ve Enter'la biter; bu yuzden rakamsa ya
   * da bir barkodla birebir eslesiyorsa eski yol (sunucudan birim stoguyla
   * sorgu) kullanilir, harf iceriyorsa ada gore aranir.
   */
  const aranan = barcode.trim().toLocaleLowerCase('tr');
  const urunler = (products.data ?? []).filter(
    (product) =>
      aranan.length < 2 ||
      product.name.toLocaleLowerCase('tr').includes(aranan) ||
      product.variants.some((variant) => variant.barcode.toLocaleLowerCase('tr').includes(aranan)),
  );

  const aramaEnter = () => {
    const metin = barcode.trim();
    if (!metin) return;
    const tamBarkod = (products.data ?? []).some((product) =>
      product.variants.some((variant) => variant.barcode === metin),
    );
    if (tamBarkod || /^\d+$/.test(metin)) {
      scan.mutate(metin);
      return;
    }
    if (urunler.length === 0) {
      if (urunAcabilir) {
        setHizliUrun({ barkod: '', ad: metin });
        setBarcode('');
      } else {
        toast.show(`"${metin}" ile eşleşen ürün yok`, 'warn');
      }
      return;
    }
    if (urunler.length > 1) return; // izgara daraldi; kasiyer dokunarak secer
    const [urun] = urunler;
    const satilabilir = urun!.variants.filter((variant) => variant.stock > 0);
    if (urun!.variants.length === 1 && satilabilir.length === 1) {
      const variant = satilabilir[0]!;
      addToCart({
        variantId: variant.id,
        barcode: variant.barcode,
        name: urun!.name,
        size: variant.size,
        color: variant.color,
        price: variant.price,
        cost: variant.cost,
        stock: variant.stock,
      });
    } else {
      setPickProduct(urun!);
    }
    setBarcode('');
  };

  const checkout = useMutation({
    mutationFn: async () => {
      const sale = await api.post<KayitliSatis>('/store/sales', {
        lines: cart.map((line) => ({ variantId: line.variantId, quantity: line.quantity })),
        ...(indirim ? { discount: indirim } : {}),
        ...(cari ? { accountId: cari.id } : {}),
      });
      const payment = await api.post<PaymentResult>(`/store/sales/${sale.id}/pay`, {
        parts: [
          {
            method,
            amount: sale.total,
            ...(method === PaymentMethod.CASH && tenderedKurus > 0 ? { tendered: tenderedKurus } : {}),
          },
        ],
      });
      return { sale, payment, odenen: tenderedKurus, paraUstu: change };
    },
    onSuccess: ({ sale, payment: result, odenen, paraUstu }) => {
      if (result.state === 'COMPLETED') cfd.postMessage({ type: 'PAYMENT_SUCCESS' });
      setFis({
        sale,
        method,
        tendered: odenen,
        change: paraUstu,
        receiptNo: result.receiptNo ?? null,
        fiscal: result.fiscal && result.state === 'COMPLETED',
        at: new Date(),
      });
      toast.show(
        result.state === 'COMPLETED'
          ? `Satış tamam · fiş no ${result.receiptNo}`
          : (result.warning ?? 'Satış kaydedildi'),
        result.state === 'COMPLETED' ? 'success' : 'warn',
      );
      setCart([]);
      setSonOkunan(null);
      odemeyiKapat();
      setTendered('');
      void client.invalidateQueries({ queryKey: ['store-stock'] });
    },
    onError: fail,
  });

  return (
    <div className="pos">
      <div className="pos__menu">
        <div className="field" style={{ marginBottom: 0 }}>
          <input
            ref={barcodeRef}
            className="input"
            style={{ height: 56, fontSize: 20 }}
            placeholder="Barkod okut ya da ürün adı yaz"
            value={barcode}
            onChange={(event) => setBarcode(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') aramaEnter();
              if (event.key === 'Escape') setBarcode('');
            }}
            autoComplete="off"
          />
        </div>

        {sonOkunan && (
          <div className="card" style={{ padding: '10px 14px', display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'baseline' }}>
            <span style={{ flex: '1 1 220px' }}>
              <strong>{sonOkunan.name}</strong>{' '}
              {bedenYazisi(sonOkunan.size, sonOkunan.color) && (
                <span className="badge badge--navy" style={{ fontSize: 14 }}>
                  {bedenYazisi(sonOkunan.size, sonOkunan.color)}
                </span>
              )}
            </span>
            <span>
              Satış <strong>{formatTRY(sonOkunan.price)}</strong>
            </span>
            <span>
              Maliyet <strong>{sonOkunan.cost != null ? formatTRY(sonOkunan.cost) : 'girilmemiş'}</strong>
            </span>
          </div>
        )}

        {aranan.length >= 2 && urunler.length === 0 && (
          <div className="empty">
            Aramaya uyan ürün yok
            {urunAcabilir && (
              <div style={{ marginTop: 10 }}>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => {
                    const metin = barcode.trim();
                    setHizliUrun(/^\d+$/.test(metin) ? { barkod: metin, ad: '' } : { barkod: '', ad: metin });
                    setBarcode('');
                  }}
                >
                  ＋ Ürünü sisteme ekle
                </button>
              </div>
            )}
          </div>
        )}

        <div className="product-grid">
          {urunler.map((product) => (
            <button
              key={product.id}
              type="button"
              className="product-card"
              disabled={product.totalStock === 0}
              style={product.totalStock === 0 ? { opacity: 0.4 } : undefined}
              onClick={() => setPickProduct(product)}
            >
              <ProductThumb name={product.name} imageUrl={product.imageUrl} variant="card" />
              <div className="product-card__body">
                <div className="product-card__name">{product.name}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {product.totalStock === 0 ? 'Tukendi' : `${product.totalStock} adet`}
                </div>
                <div className="product-card__price">{formatTRY(product.price)}</div>
                <div style={{ fontSize: 12 }}>
                  Maliyet <strong>{alisYazisi(product.variants) ?? '—'}</strong>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <aside className="ticket ticket--open">
        <div className="ticket__head">
          <div className="ticket__title">
            <span>Sepet</span>
            <span className="badge badge--navy">{cart.length} kalem</span>
          </div>
        </div>

        <div className="ticket__lines">
          {cart.length === 0 && (
            <div className="empty">
              <div className="empty__icon">🏷️</div>
              Barkod okutun
            </div>
          )}
          {cart.map((line) => (
            <div key={line.variantId} className="ticket-line">
              <div className="ticket-line__top">
                <span>
                  {line.name}
                  {bedenYazisi(line.size, line.color) && (
                    <>
                      {' '}
                      <span className="badge badge--navy">{bedenYazisi(line.size, line.color)}</span>
                    </>
                  )}
                </span>
                <span className="num">{formatTRY(line.price * line.quantity)}</span>
              </div>
              <div className="ticket-line__unit">
                {formatTRY(line.price)}
                {' · '}Maliyet <strong>{line.cost != null ? formatTRY(line.cost) : '—'}</strong>
              </div>
              <div className="ticket-line__actions">
                <div className="qty">
                  <button
                    type="button"
                    onClick={() =>
                      setCart((current) =>
                        current
                          .map((item) =>
                            item.variantId === line.variantId
                              ? { ...item, quantity: item.quantity - 1 }
                              : item,
                          )
                          .filter((item) => item.quantity > 0),
                      )
                    }
                  >
                    −
                  </button>
                  <span className="num">{line.quantity}</span>
                  <button
                    type="button"
                    onClick={() =>
                      line.quantity < line.stock
                        ? setCart((current) =>
                            current.map((item) =>
                              item.variantId === line.variantId
                                ? { ...item, quantity: item.quantity + 1 }
                                : item,
                            ),
                          )
                        : toast.show(`Stokta ${line.stock} adet var`, 'warn')
                    }
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  className="iconbtn iconbtn--danger"
                  style={{ marginLeft: 'auto' }}
                  onClick={() =>
                    setCart((current) => current.filter((item) => item.variantId !== line.variantId))
                  }
                >
                  🗑
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="totals">
          <div className="totals__grand">
            <span>Toplam</span>
            <b className="num">{formatTRY(sepetToplam)}</b>
          </div>
        </div>

        <div className="ticket__actions">
          <button
            type="button"
            className="btn btn--accent btn--block btn--lg"
            disabled={cart.length === 0}
            onClick={() => setPayOpen(true)}
          >
            Ödeme Al
          </button>
        </div>
      </aside>

      {pickProduct && (
        <Modal title={pickProduct.name} onClose={() => setPickProduct(null)}>
          <div className="section-title">Beden ve renk</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 8 }}>
            {pickProduct.variants.map((variant) => (
              <button
                key={variant.id}
                type="button"
                className="btn"
                disabled={variant.stock === 0}
                style={{ flexDirection: 'column', minHeight: 62, gap: 2 }}
                onClick={() => {
                  addToCart({
                    variantId: variant.id,
                    barcode: variant.barcode,
                    name: pickProduct.name,
                    size: variant.size,
                    color: variant.color,
                    price: variant.price,
                    cost: variant.cost,
                    stock: variant.stock,
                  });
                  setPickProduct(null);
                }}
              >
                <span>
                  {variant.size} · {variant.color}
                </span>
                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {variant.stock === 0 ? 'Tukendi' : `${variant.stock} adet`}
                </span>
                <span style={{ fontSize: 12 }}>
                  Maliyet <strong>{variant.cost != null ? formatTRY(variant.cost) : '—'}</strong>
                </span>
              </button>
            ))}
          </div>
        </Modal>
      )}

      {hizliUrun && (
        <HizliUrunModal
          barkod={hizliUrun.barkod}
          ad={hizliUrun.ad}
          onClose={() => {
            setHizliUrun(null);
            barcodeRef.current?.focus();
          }}
          onAcildi={(urun) => {
            setHizliUrun(null);
            setFis(null);
            addToCart(urun);
            toast.show(`${urun.name} sisteme eklendi`, 'success');
            void client.invalidateQueries({ queryKey: ['store-stock'] });
            barcodeRef.current?.focus();
          }}
        />
      )}

      {payOpen && (
        <Modal
          title="Odeme Al"
          onClose={odemeyiKapat}
          locked={checkout.isPending}
          actions={
            <>
              <button type="button" className="btn" onClick={odemeyiKapat}>
                Vazgeç
              </button>
              <button
                type="button"
                className="btn btn--send btn--lg"
                disabled={checkout.isPending || alinacakHatasi !== null || musteriEksik}
                onClick={() => checkout.mutate()}
              >
                {checkout.isPending ? 'Yazarkasa bekleniyor...' : `${formatTRY(tahsil)} tahsil et`}
              </button>
            </>
          }
        >
          {can(Permission.ACCOUNT_USE) && (
            <>
              <button
                type="button"
                className={`btn btn--block${cari ? ' btn--primary' : ''}`}
                style={{ marginBottom: musteriEksik ? 6 : 12 }}
                onClick={() => setCariOpen(true)}
              >
                👤{' '}
                {cari
                  ? `${cari.name}${cari.phone ? ` · ${formatTelefon(cari.phone)}` : ''}${
                      cari.discountPercent > 0 ? ` · %${cari.discountPercent} iskonto` : ''
                    }`
                  : 'Müşteri seç (ad soyad + telefon)'}
              </button>
              {musteriEksik && (
                <p className="hint" style={{ marginBottom: 12 }}>
                  Satış müşteriye kaydedilmeden tahsil edilemez: iade geldiğinde kişinin ne aldığı
                  ancak bu kayıttan bulunur.
                </p>
              )}
            </>
          )}
          {/* Kasiyer tahsil etmeden once hangi yasin/rengin satildigini gorur */}
          <div style={{ marginBottom: 12, maxHeight: 180, overflowY: 'auto' }}>
            {cart.map((line) => (
              <div key={line.variantId} className="totals__row">
                <span>
                  {line.quantity > 1 ? `${line.quantity} × ` : ''}
                  {line.name}{' '}
                  {bedenYazisi(line.size, line.color) && (
                    <strong>{bedenYazisi(line.size, line.color)}</strong>
                  )}
                </span>
                <span className="num">{formatTRY(line.price * line.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="totals__row">
            <span>Sepet toplamı</span>
            <strong>{formatTRY(sepetToplam)}</strong>
          </div>
          {indirimTutari > 0 && (
            <div className="totals__row" style={{ color: 'var(--red)' }}>
              <span>İndirim{indirimYuzde !== null ? ` (%${indirimYuzde})` : ''}</span>
              <strong>−{formatTRY(indirimTutari)}</strong>
            </div>
          )}
          <div className="totals__grand" style={{ marginBottom: alisToplam != null ? 6 : 14 }}>
            <span>Tahsil edilecek</span>
            <b>{formatTRY(tahsil)}</b>
          </div>
          {alisToplam != null && (
            <div
              className="totals__row"
              style={{ marginBottom: 14, color: tahsil < alisToplam ? 'var(--red)' : 'var(--text-muted)' }}
            >
              <span>{tahsil < alisToplam ? 'Maliyetin altında!' : 'Maliyet toplamı'}</span>
              <strong>{formatTRY(alisToplam)}</strong>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="field">
              <label htmlFor="indirimTutar">İndirim tutarı</label>
              <DecimalInput
                id="indirimTutar"
                value={indirimMetni}
                onChange={indirimYaz}
                suffix="₺"
                placeholder="0"
              />
            </div>
            <div className="field">
              <label htmlFor="alinacak">Müşteriden alınacak</label>
              <DecimalInput
                id="alinacak"
                value={alinacak}
                onChange={alinacakYaz}
                suffix="₺"
                placeholder={toInputText(sepetToplam / 100)}
              />
            </div>
          </div>
          <div className="chiprow" style={{ marginBottom: 14 }}>
            <button
              type="button"
              className={`chip${indirim === null ? ' chip--active' : ''}`}
              onClick={indirimiSifirla}
            >
              İndirim yok
            </button>
            {HIZLI_INDIRIMLER.map((yuzde) => (
              <button
                key={yuzde}
                type="button"
                className={`chip${indirimYuzde === yuzde ? ' chip--active' : ''}`}
                onClick={() => yuzdeSec(yuzde)}
              >
                %{yuzde}
              </button>
            ))}
          </div>
          {alinacakHatasi && (
            <div className="fis__hata" style={{ marginTop: 0, marginBottom: 14 }}>
              {alinacakHatasi}
            </div>
          )}

          <div className="chiprow" style={{ marginBottom: 14 }}>
            {Object.values(PaymentMethod)
              .filter((value) => value !== PaymentMethod.TREAT && (value !== PaymentMethod.ACCOUNT || cari))
              .map((value) => (
                <button
                  key={value}
                  type="button"
                  className={`chip${method === value ? ' chip--active' : ''}`}
                  onClick={() => setMethod(value)}
                >
                  {METHOD_LABEL[value] ?? value}
                </button>
              ))}
          </div>

          {method === PaymentMethod.ACCOUNT && cari && (
            <p className="hint">
              {formatTRY(tahsil)} <strong>{cari.name}</strong> hesabına borç yazılır; fiş yine kesilir.
            </p>
          )}

          {method === PaymentMethod.CASH && (
            <>
              <div className="field">
                <label htmlFor="tendered">Alınan para (TL)</label>
                <DecimalInput id="tendered" value={tendered} onChange={setTendered} suffix="₺" />
              </div>
              {change > 0 && (
                <div className="totals__row">
                  <span>Para üstü</span>
                  <strong style={{ fontSize: 18 }}>{formatTRY(change)}</strong>
                </div>
              )}
            </>
          )}
        </Modal>
      )}

      {cariOpen && (
        <CariSecici
          mode="musteri"
          selectedId={cari?.id ?? null}
          onSelect={cariSec}
          onClose={() => setCariOpen(false)}
        />
      )}

      {fis && (
        <ReceiptModal
          // Magaza fisinin basligi "DENOOR HOME": kafe fisiyle karismasin,
          // musteri magazadan aldigini bilsin.
          receipt={fisGorunumu(fis, `${session?.tenant?.name ?? 'DENOOR'} HOME`)}
          onClose={() => {
            setFis(null);
            barcodeRef.current?.focus();
          }}
        />
      )}
    </div>
  );
}
