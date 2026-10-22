import { useState } from 'react';
import { createPortal } from 'react-dom';
import { formatTRY } from '@denoor/shared';
import { useAuth } from '../app/providers';
import { barkodKodla, barkodYazisi } from '../lib/barkod';
import { etiketSessizMi, etiketYazdir, type EtiketBoyutu } from '../lib/yazdir';
import { Barkod } from './Barkod';
import { Modal } from './Modal';

export interface EtiketUrun {
  name: string;
  size: string;
  color: string;
  barcode: string;
  /** kurus */
  price: number;
}

/** Basilacak bir urun ve kac etiket istendigi */
export interface EtiketKalem {
  urun: EtiketUrun;
  adet: number;
  /** Raftaki adet — "stok kadar bas" icin */
  stok?: number;
}

/** Her etikette ayni olan bilgiler */
interface EtiketOrtak {
  /** "DENOOR HOME" */
  firma: string;
  /** Fiyat degisiklik tarihi — etiketin basildigi gun */
  tarih: string;
  uretimYeri: string;
}

/** Piyasadaki yapiskanli etiket rulolarinin en yaygin olculeri (mm) */
const HAZIR_BOYUTLAR: EtiketBoyutu[] = [
  { genislikMm: 40, yukseklikMm: 30 },
  { genislikMm: 50, yukseklikMm: 30 },
  { genislikMm: 50, yukseklikMm: 40 },
  { genislikMm: 58, yukseklikMm: 40 },
  { genislikMm: 60, yukseklikMm: 40 },
  { genislikMm: 80, yukseklikMm: 50 },
];

const BOYUT_ANAHTARI = 'denoor.etiketBoyutu';
const URETIM_YERI_ANAHTARI = 'denoor.etiketUretimYeri';
/** Yanlislikla "1000" yazilip rulonun bitmemesi icin (kalem basina) */
const ADET_SINIRI = 300;
/** Etikette barkodun iki yanindaki bos alan (modul); etiket kenar boslugu da buna eklenir */
const ETIKET_SESSIZ = 4;

function boyutGecerli(boyut: EtiketBoyutu): boolean {
  return (
    boyut.genislikMm >= 20 &&
    boyut.genislikMm <= 120 &&
    boyut.yukseklikMm >= 15 &&
    boyut.yukseklikMm <= 300
  );
}

/** Rulo olcusu kasadan kasaya degismez; her seferinde sorulmaz, hatirlanir */
function kayitliBoyut(): EtiketBoyutu {
  try {
    const kayit = JSON.parse(localStorage.getItem(BOYUT_ANAHTARI) ?? 'null') as EtiketBoyutu | null;
    if (kayit && boyutGecerli(kayit)) return kayit;
  } catch {
    // Hafiza yoksa varsayilan olcuyle devam edilir.
  }
  return HAZIR_BOYUTLAR[1]!;
}

function hatirla(anahtar: string, deger: string) {
  try {
    localStorage.setItem(anahtar, deger);
  } catch {
    // Hatirlanamazsa bir sonraki acilista yeniden secilir.
  }
}

function kayitliUretimYeri(): string {
  try {
    return localStorage.getItem(URETIM_YERI_ANAHTARI) || 'TÜRKİYE';
  } catch {
    return 'TÜRKİYE';
  }
}

/** Etiket ustundeki tutar: "3.700,00" — para isareti ayrica yazilir */
const tutar = (kurus: number) => formatTRY(kurus).replace(/\s*₺\s*/, '');

/**
 * Tek etiket.
 *
 * Duzen magazanin eski etiketini izler ve Fiyat Etiketi Yonetmeligi'nin
 * istedigi bilgileri tasir: urun adi, satis fiyati, birim fiyat, fiyat
 * degisiklik tarihi, uretim yeri. Solda barkod ve isletme, sagda fiyat.
 *
 * Olculer milimetredir ve etiket boyutuyla birlikte buyur. Fiyat yazisi
 * sutuna sigacak kadar kuculur: "12.450,00 ₺" etiketin disina tasmamali.
 */
function EtiketGovde({
  urun,
  boyut,
  ortak,
}: {
  urun: EtiketUrun;
  boyut: EtiketBoyutu;
  ortak: EtiketOrtak;
}) {
  const olcek = Math.min(boyut.genislikMm / 40, boyut.yukseklikMm / 30);
  const tabanMm = 2.5 * olcek;
  const fiyat = `${tutar(urun.price)} ₺`;
  /**
   * Barkod genisligi yazicinin NOKTA katina oturtulur. 203 dpi etiket
   * yazicisinda bir nokta 0,125 mm'dir; modul 0,25 / 0,375 / 0,5 mm olursa her
   * cubuk tam nokta sayisina denk gelir. Esnetilmis (0,31 mm gibi) cubuklar
   * yuvarlanirken kalinli-inceli ve bulanik basiliyordu. Etiketin kenar
   * boslugu sessiz bolge sayildigi icin barkodun kendi boslugu kisa tutulur;
   * boylece ayni sutuna daha buyuk barkod sigar.
   */
  const icMm = boyut.genislikMm - 4;
  const kodlanmis = barkodKodla(urun.barcode);
  const modulSayisi = (kodlanmis?.moduller.length ?? 67) + ETIKET_SESSIZ * 2;
  const hedefMm = icMm * 0.62;
  const modulMm = [0.5, 0.375, 0.25].find((m) => modulSayisi * m <= hedefMm);
  const solMm = modulMm ? modulSayisi * modulMm : hedefMm;
  const sagMm = icMm - solMm - 1.5;
  // Kalin Arial'de bir rakam ~0,56 em genisligindedir.
  const fiyatMm = Math.min(tabanMm * 2, sagMm / (fiyat.length * 0.58));
  const ad = urun.name.trim().toLocaleUpperCase('tr');
  /**
   * Beden ve renk ayri satirda, fiyatin altinda.
   *
   * Once adin sonuna ekleniyordu; uzun adda iki satir sinirina takilip "..."
   * ile kesiliyor, personel rafta hangi yasin etiketi oldugunu goremiyordu.
   * "Standart" ve "-" etikette bilgi tasimaz; yalnizca kalabalik yapar.
   */
  const beden = [urun.size, urun.color]
    .map((parca) => parca?.trim())
    .filter((parca) => parca && parca !== '-' && parca.toLocaleLowerCase('tr') !== 'standart')
    .join(' · ')
    .toLocaleUpperCase('tr');
  // Ad iki satira sigacak kadar kuculur; kesilmez. Kalin Arial buyuk harf ~0,68 em.
  const adMm = Math.max(tabanMm * 0.7, Math.min(tabanMm, (icMm * 2) / (Math.max(ad.length, 1) * 0.68)));
  // Beden fiyat sutununda en fazla iki satir; okunacak kadar buyuk kalir.
  const bedenMm = Math.max(
    tabanMm * 0.75,
    Math.min(tabanMm * 1.3, (sagMm * 2) / (Math.max(beden.length, 1) * 0.66)),
  );
  const yerli = ortak.uretimYeri.trim().toLocaleLowerCase('tr') === 'türkiye';
  // Barkod rakamlari ve bilgi satirlari da sutuna sigacak kadar kuculur;
  // 40 mm etikette 13 haneli barkod yazisi yan sutuna tasiyordu.
  const kod = barkodYazisi(urun.barcode);
  // Barkodun altindaki rakamlar elle okunabilecek buyuklukte: barkod
  // genisligini doldurur, kalin basilir.
  const kodMm = Math.min(tabanMm * 1.15, solMm / (kod.length * 0.62));
  const bilgiler: Array<[string, string]> = [
    ['BİRİM FİYAT', tutar(urun.price)],
    ['F.D. TARİHİ', ortak.tarih],
    ['ÜRETİM YERİ', ortak.uretimYeri.trim().toLocaleUpperCase('tr')],
  ];
  const enUzun = Math.max(...bilgiler.map(([ad, deger]) => ad.length + deger.length + 1));
  const bilgiMm = Math.min(tabanMm * 0.6, sagMm / (enUzun * 0.6));

  return (
    <div
      className="etiket"
      style={{
        width: `${boyut.genislikMm}mm`,
        height: `${boyut.yukseklikMm}mm`,
        fontSize: `${tabanMm.toFixed(2)}mm`,
      }}
    >
      <div className="etiket__ad" style={{ fontSize: `${adMm.toFixed(2)}mm` }}>
        {ad}
      </div>
      <div
        className="etiket__govde"
        style={{ gridTemplateColumns: `${solMm.toFixed(3)}mm minmax(0, 1fr)` }}
      >
        <div className="etiket__sol">
          <div className="etiket__barkod">
            <Barkod deger={urun.barcode} sessiz={ETIKET_SESSIZ} modulMm={modulMm} />
          </div>
          <div className="etiket__kod" style={{ fontSize: `${kodMm.toFixed(2)}mm` }}>
            {kod}
          </div>
          {yerli && boyut.genislikMm >= 45 && (
            <div className="etiket__yerli">
              YERLİ
              <br />
              ÜRETİM
            </div>
          )}
          <div className="etiket__firma">{ortak.firma}</div>
          <div className="etiket__kdv">KDV Dahildir</div>
        </div>
        <div className="etiket__sag">
          <div className="etiket__fiyat" style={{ fontSize: `${fiyatMm.toFixed(2)}mm` }}>
            {fiyat}
          </div>
          {beden && (
            <div className="etiket__beden" style={{ fontSize: `${bedenMm.toFixed(2)}mm` }}>
              {beden}
            </div>
          )}
          <div className="etiket__bilgi" style={{ fontSize: `${bilgiMm.toFixed(2)}mm` }}>
            {bilgiler.flatMap(([ad, deger]) => [
              <span key={`${ad}-ad`}>{ad}</span>,
              <span key={`${ad}-deger`}>{deger}</span>,
            ])}
          </div>
        </div>
      </div>
    </div>
  );
}

const adetSayisi = (metin: string) => Math.min(ADET_SINIRI, Math.max(0, Math.floor(Number(metin) || 0)));

/**
 * Barkod etiketi basma.
 *
 * Tek urun icin de, koli gelince secilen onlarca urun icin de ayni pencere
 * kullanilir. Ekrandaki onizleme ile kagida giden blok AYNI bilesendir;
 * gorulen ile basilan ayrismaz. Kagida giden kopya govdenin sonuna asilir
 * (bkz. ReceiptModal ile ayni yol).
 */
export function EtiketModal({ kalemler, onClose }: { kalemler: EtiketKalem[]; onClose: () => void }) {
  const { session } = useAuth();
  const [boyut, setBoyut] = useState<EtiketBoyutu>(kayitliBoyut);
  const [uretimYeri, setUretimYeri] = useState(kayitliUretimYeri);
  const [adetler, setAdetler] = useState<string[]>(() => kalemler.map((kalem) => String(kalem.adet)));
  const [basiliyor, setBasiliyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);

  const ortak: EtiketOrtak = {
    // Magaza fisiyle ayni baslik: "DENOOR HOME"
    firma: `${session?.tenant?.name ?? 'DENOOR'} HOME`.toLocaleUpperCase('tr'),
    tarih: new Date().toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' }),
    uretimYeri: uretimYeri || 'TÜRKİYE',
  };

  const basilacak = kalemler
    .map((kalem, index) => ({ urun: kalem.urun, adet: adetSayisi(adetler[index] ?? '') }))
    .filter((kalem) => kalem.adet > 0);
  const cizilemeyen = basilacak.filter((kalem) => barkodKodla(kalem.urun.barcode) === null);
  const toplam = basilacak.reduce((sum, kalem) => sum + kalem.adet, 0);
  const hazir = boyutGecerli(boyut) && toplam > 0 && cizilemeyen.length === 0;
  const onizleme = (basilacak[0] ?? kalemler[0])?.urun;
  const tekKalem = kalemler.length === 1;
  const sessiz = etiketSessizMi();

  const adetYaz = (index: number, deger: string) =>
    setAdetler((onceki) => onceki.map((adet, sira) => (sira === index ? deger : adet)));

  const boyutSec = (yeni: EtiketBoyutu) => {
    setBoyut(yeni);
    if (boyutGecerli(yeni)) hatirla(BOYUT_ANAHTARI, JSON.stringify(yeni));
  };

  async function bas() {
    setBasiliyor(true);
    setHata(null);
    try {
      const sonuc = await etiketYazdir(boyut);
      if (sonuc.ok) onClose();
      else setHata(sonuc.mesaj ?? 'Yazici yanit vermedi.');
    } catch {
      setHata('Yazdirma baslatilamadi.');
    } finally {
      setBasiliyor(false);
    }
  }

  // Onizleme modal genisligine sigsin; kucuk etiket de okunacak kadar buyusun.
  const zoom = Math.min(
    2.4,
    300 / (boyut.genislikMm * 3.78),
    220 / (Math.max(boyut.yukseklikMm, 1) * 3.78),
  );

  return (
    <>
      <Modal
        title="Etiket Bas"
        onClose={onClose}
        locked={basiliyor}
        actions={
          <>
            <button type="button" className="btn" onClick={onClose} disabled={basiliyor}>
              Vazgeç
            </button>
            <button
              type="button"
              className="btn btn--primary"
              disabled={!hazir || basiliyor}
              onClick={() => void bas()}
            >
              {basiliyor ? 'Gönderiliyor…' : `🏷 ${toplam} etiket bas`}
            </button>
          </>
        }
      >
        {boyutGecerli(boyut) && onizleme && (
          <div className="etiket-onizleme">
            <div style={{ zoom }}>
              <EtiketGovde urun={onizleme} boyut={boyut} ortak={ortak} />
            </div>
          </div>
        )}

        {tekKalem ? (
          <div className="field">
            <label htmlFor="etiketadet">Kaç etiket?</label>
            <input
              id="etiketadet"
              className="input"
              inputMode="numeric"
              value={adetler[0] ?? ''}
              onChange={(event) => adetYaz(0, event.target.value)}
              autoFocus
            />
          </div>
        ) : (
          <>
            <div className="section-title">
              {kalemler.length} ürün · {toplam} etiket
            </div>
            <div className="chiprow" style={{ marginBottom: 8 }}>
              <button
                type="button"
                className="chip"
                onClick={() => setAdetler(kalemler.map(() => '1'))}
              >
                Hepsi 1
              </button>
              <button
                type="button"
                className="chip"
                onClick={() => setAdetler(kalemler.map((kalem) => String(kalem.stok ?? 1)))}
              >
                Stok adedi kadar
              </button>
            </div>
            <div className="etiket-liste">
              {kalemler.map((kalem, index) => (
                <div key={`${kalem.urun.barcode}-${index}`} className="etiket-liste__satir">
                  <span>
                    {kalem.urun.name} · {kalem.urun.size} · {kalem.urun.color}
                  </span>
                  <input
                    className="input"
                    inputMode="numeric"
                    aria-label={`${kalem.urun.name} etiket adedi`}
                    value={adetler[index] ?? ''}
                    onChange={(event) => adetYaz(index, event.target.value)}
                  />
                </div>
              ))}
            </div>
          </>
        )}

        <div className="section-title">Etiket ölçüsü (mm)</div>
        <div className="chiprow" style={{ marginBottom: 10 }}>
          {HAZIR_BOYUTLAR.map((hazirBoyut) => {
            const secili =
              hazirBoyut.genislikMm === boyut.genislikMm &&
              hazirBoyut.yukseklikMm === boyut.yukseklikMm;
            return (
              <button
                key={`${hazirBoyut.genislikMm}x${hazirBoyut.yukseklikMm}`}
                type="button"
                className={`chip${secili ? ' chip--active' : ''}`}
                onClick={() => boyutSec(hazirBoyut)}
              >
                {hazirBoyut.genislikMm} × {hazirBoyut.yukseklikMm}
              </button>
            );
          })}
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <div className="field" style={{ flex: 1 }}>
            <label htmlFor="etiketen">Genişlik</label>
            <input
              id="etiketen"
              className="input"
              inputMode="numeric"
              value={boyut.genislikMm || ''}
              onChange={(event) =>
                boyutSec({ ...boyut, genislikMm: Number(event.target.value) || 0 })
              }
            />
          </div>
          <div className="field" style={{ flex: 1 }}>
            <label htmlFor="etiketboy">Yükseklik</label>
            <input
              id="etiketboy"
              className="input"
              inputMode="numeric"
              value={boyut.yukseklikMm || ''}
              onChange={(event) =>
                boyutSec({ ...boyut, yukseklikMm: Number(event.target.value) || 0 })
              }
            />
          </div>
          <div className="field" style={{ flex: 1.4 }}>
            <label htmlFor="etiketuretim">Üretim yeri</label>
            <input
              id="etiketuretim"
              className="input"
              value={uretimYeri}
              onChange={(event) => {
                setUretimYeri(event.target.value);
                hatirla(URETIM_YERI_ANAHTARI, event.target.value);
              }}
            />
          </div>
        </div>

        <p className="hint">
          Ölçü, etiket rulosunun üstünde yazar ve yazıcı sürücüsündeki kağıt boyutuyla aynı
          olmalıdır; farklıysa etiket küçük ve ortada kalır.{' '}
          {sessiz
            ? 'Etiket yazıcısı kasada Ctrl+Shift+E ile seçilir.'
            : 'Yazdırma penceresi açılır; etiket yazıcısını orada seçin.'}
        </p>
        {!boyutGecerli(boyut) && (
          <div className="fis__hata">Ölçü 20–120 mm genişlik, 15–300 mm yükseklik olmalı.</div>
        )}
        {cizilemeyen.length > 0 && (
          <div className="fis__hata">
            Şu ürünlerin barkodu etikete çizilemez (Türkçe harf ya da boşluk olabilir):{' '}
            {cizilemeyen.map((kalem) => `${kalem.urun.name} ${kalem.urun.size}`).join(', ')}
          </div>
        )}
        {hata && <div className="fis__hata">Etiket basılamadı: {hata}</div>}
      </Modal>

      {hazir &&
        createPortal(
          <div className="etiket-cikti" aria-hidden="true">
            {basilacak.flatMap((kalem, sira) =>
              Array.from({ length: kalem.adet }, (_, index) => (
                <EtiketGovde key={`${sira}-${index}`} urun={kalem.urun} boyut={boyut} ortak={ortak} />
              )),
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
