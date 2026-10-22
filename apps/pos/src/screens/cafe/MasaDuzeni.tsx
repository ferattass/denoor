import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from '../../components/Modal';
import { useToast } from '../../app/providers';
import { ApiError, api } from '../../lib/api';
import type { TablePlanArea } from '../../lib/types';

type Masa = TablePlanArea['tables'][number];

/** Bolge onerileri — kasiyer sifirdan yazmasin */
const BOLGE_ONERILERI = ['Salon', 'Bahçe', 'Teras', 'Üst Kat', 'Alt Kat', 'VIP', 'Bar Önü'];
const HIZLI_ADET = [2, 5, 10];
const EN_FAZLA_TOPLU = 50;

const siralama = new Intl.Collator('tr', { numeric: true, sensitivity: 'base' });

/** "Üst Kat" -> "U": masa adi oneki icin sade ilk harf */
function basHarf(ad: string): string {
  const harf = ad.trim().charAt(0).toLocaleUpperCase('tr');
  return harf.normalize('NFD').replace(/[̀-ͯ]/g, '').replace('İ', 'I') || 'M';
}

/**
 * Bolgenin mevcut adlarina bakip siradaki masa adlarini uretir.
 *
 * "01..08" varsa 09, "B1..B5" varsa B6. Ad duzeni kasiyerin kendi duzenidir;
 * sistem onu taklit eder, dayatmaz. Bos bolgede ilk bolge 01'den, digerleri
 * bas harfle (Bahce -> B1) baslar.
 */
export function siradakiAdlar(mevcut: string[], adet: number, bolgeAdi: string, ilkBolge: boolean): string[] {
  const kaliplar = mevcut
    .map((ad) => /^(.*?)(\d+)$/.exec(ad.trim()))
    .filter((eslesme): eslesme is RegExpExecArray => eslesme !== null);

  let onek = ilkBolge ? '' : basHarf(bolgeAdi);
  let hane = ilkBolge ? 2 : 1;
  let son = 0;
  if (kaliplar.length > 0) {
    const sayac = new Map<string, number>();
    for (const [, on] of kaliplar) sayac.set(on!, (sayac.get(on!) ?? 0) + 1);
    onek = [...sayac.entries()].sort((a, b) => b[1] - a[1])[0]![0];
    const ayni = kaliplar.filter(([, on]) => on === onek);
    son = Math.max(...ayni.map(([, , sayi]) => Number(sayi)));
    hane = Math.max(...ayni.map(([, , sayi]) => sayi!.length));
  }

  const kullanilan = new Set(mevcut.map((ad) => ad.trim().toLocaleLowerCase('tr')));
  const adlar: string[] = [];
  for (let sayi = son + 1; adlar.length < adet && sayi < son + 1000; sayi += 1) {
    const ad = `${onek}${String(sayi).padStart(hane, '0')}`;
    if (!kullanilan.has(ad.toLocaleLowerCase('tr'))) adlar.push(ad);
  }
  return adlar;
}

/** Ilk adin kalibindan (B6) devam eden liste: B6, B7, B8 */
function adDizisi(ilkAd: string, adet: number): string[] {
  const eslesme = /^(.*?)(\d+)$/.exec(ilkAd.trim());
  if (!eslesme) return adet === 1 && ilkAd.trim() ? [ilkAd.trim()] : [];
  const [, onek, sayi] = eslesme;
  return Array.from({ length: adet }, (_, i) => `${onek}${String(Number(sayi) + i).padStart(sayi!.length, '0')}`);
}

/** Masa etrafindaki sandalyeler: yarisi ustte, yarisi altta */
function Sandalyeler({ adet, konum }: { adet: number; konum: 'ust' | 'alt' }) {
  const sayi = Math.min(6, konum === 'ust' ? Math.ceil(adet / 2) : Math.floor(adet / 2));
  return (
    <span className={`masa__sira masa__sira--${konum}`} aria-hidden="true">
      {Array.from({ length: sayi }, (_, i) => (
        <i key={i} />
      ))}
    </span>
  );
}

function MasaCizimi({ ad, kisi, dolu }: { ad: string; kisi: number; dolu?: boolean }) {
  return (
    <>
      <Sandalyeler adet={kisi} konum="ust" />
      <span className={`masa__tabla${dolu ? ' masa__tabla--dolu' : ''}`}>
        <span className="masa__ad">{ad}</span>
        <span className="masa__kisi">{kisi} kişilik</span>
      </span>
      <Sandalyeler adet={kisi} konum="alt" />
    </>
  );
}

function Sayac({
  deger,
  en,
  cok,
  onChange,
  etiket,
}: {
  deger: number;
  en: number;
  cok: number;
  onChange: (deger: number) => void;
  etiket: string;
}) {
  return (
    <div className="sayac" role="group" aria-label={etiket}>
      <button type="button" className="sayac__btn" disabled={deger <= en} onClick={() => onChange(deger - 1)} aria-label="Azalt">
        −
      </button>
      <span className="sayac__deger num">{deger}</span>
      <button type="button" className="sayac__btn" disabled={deger >= cok} onClick={() => onChange(deger + 1)} aria-label="Artır">
        +
      </button>
    </div>
  );
}

interface MasaFormu {
  masa: Masa;
  ad: string;
  kisi: number;
  bolgeId: string;
  kaldirOnay: boolean;
}

/**
 * Masa duzeni.
 *
 * Eski yonetim penceresi dar bir modalda uc form ve kucuk carpi dugmeleriydi;
 * kasada masa eklemek zordu, hatalar anlasilmiyordu. Burada salon bir kat
 * plani gibi gorunur: masalar sandalyeleriyle cizilir, bolgenin sonundaki
 * kesik cizgili masa siradaki numarayi tek dokunusla ekler.
 */
export function MasaDuzeni() {
  const client = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();

  const [bolgeId, setBolgeId] = useState<string | null>(null);
  const [yeniId, setYeniId] = useState<string | null>(null);
  const [form, setForm] = useState<MasaFormu | null>(null);
  const [bolgeFormu, setBolgeFormu] = useState<{ id: string | null; ad: string; silOnay: boolean } | null>(null);
  const [toplu, setToplu] = useState<{ adet: number; ilkAd: string; kisi: number } | null>(null);

  const plan = useQuery({
    queryKey: ['table-plan'],
    queryFn: () => api.get<TablePlanArea[]>('/orders/table-plan'),
  });

  const bolgeler = plan.data ?? [];
  const bolge = bolgeler.find((item) => item.id === bolgeId) ?? bolgeler[0] ?? null;
  const bolgeSirasi = bolge ? bolgeler.indexOf(bolge) : 0;
  const masalar = useMemo(
    () => [...(bolge?.tables ?? [])].sort((a, b) => siralama.compare(a.name, b.name)),
    [bolge],
  );
  const siradaki = bolge
    ? siradakiAdlar(masalar.map((masa) => masa.name), 1, bolge.name, bolgeSirasi === 0)[0]!
    : '1';
  const kisiToplami = masalar.reduce((toplam, masa) => toplam + masa.seats, 0);

  // Yeni eklenen masanin vurgusu kisa surer; bir sonraki eklemeye tasinmaz
  useEffect(() => {
    if (!yeniId) return;
    const zamanlayici = window.setTimeout(() => setYeniId(null), 1600);
    return () => window.clearTimeout(zamanlayici);
  }, [yeniId]);

  const hata = (error: unknown) =>
    toast.show(error instanceof ApiError ? error.message : 'İşlem yapılamadı', 'error');
  const yenile = () => client.invalidateQueries({ queryKey: ['table-plan'] });

  const masaEkle = useMutation({
    mutationFn: (input: { areaId: string; names: string[]; seats?: number }) =>
      api.post<Array<{ id: string; name: string }>>('/orders/tables/bulk', input),
    onSuccess: async (eklenen) => {
      await yenile();
      setYeniId(eklenen[eklenen.length - 1]?.id ?? null);
      toast.show(
        eklenen.length === 1 ? `Masa ${eklenen[0]!.name} eklendi` : `${eklenen.length} masa eklendi`,
        'success',
      );
      setToplu(null);
    },
    onError: hata,
  });

  const masaKaydet = useMutation({
    mutationFn: (f: MasaFormu) =>
      api.patch(`/orders/tables/${f.masa.id}`, {
        name: f.ad.trim(),
        seats: f.kisi,
        ...(f.bolgeId !== bolge?.id ? { areaId: f.bolgeId } : {}),
      }),
    onSuccess: async (_, f) => {
      await yenile();
      toast.show(`Masa ${f.ad.trim()} kaydedildi`, 'success');
      if (f.bolgeId !== bolge?.id) setBolgeId(f.bolgeId);
      setYeniId(f.masa.id);
      setForm(null);
    },
    onError: hata,
  });

  const masaKaldir = useMutation({
    mutationFn: (masa: Masa) => api.delete(`/orders/tables/${masa.id}`),
    onSuccess: async (_, masa) => {
      await yenile();
      toast.show(`Masa ${masa.name} kaldırıldı`, 'success');
      setForm(null);
    },
    onError: hata,
  });

  const bolgeKaydet = useMutation({
    mutationFn: (f: { id: string | null; ad: string }) =>
      f.id
        ? api.patch<{ id: string }>(`/orders/areas/${f.id}`, { name: f.ad.trim() })
        : api.post<{ id: string }>('/orders/areas', { name: f.ad.trim() }),
    onSuccess: async (sonuc, f) => {
      await yenile();
      toast.show(f.id ? 'Bölgenin adı değişti' : `${f.ad.trim()} eklendi`, 'success');
      setBolgeId(sonuc.id);
      setBolgeFormu(null);
    },
    onError: hata,
  });

  const bolgeSil = useMutation({
    mutationFn: (id: string) => api.delete(`/orders/areas/${id}`),
    onSuccess: async () => {
      await yenile();
      toast.show('Bölge kaldırıldı', 'success');
      setBolgeId(null);
      setBolgeFormu(null);
    },
    onError: hata,
  });

  const topluAdlar = toplu ? adDizisi(toplu.ilkAd, toplu.adet) : [];
  const topluCakisan = topluAdlar.filter((ad) =>
    masalar.some((masa) => masa.name.toLocaleLowerCase('tr') === ad.toLocaleLowerCase('tr')),
  );
  const mevcutBolgeAdlari = new Set(bolgeler.map((item) => item.name.toLocaleLowerCase('tr')));

  const formDolu = Boolean(form?.masa.order);
  const formAdCakisiyor =
    form !== null &&
    (bolgeler.find((item) => item.id === form.bolgeId)?.tables ?? []).some(
      (masa) =>
        masa.id !== form.masa.id &&
        masa.name.toLocaleLowerCase('tr') === form.ad.trim().toLocaleLowerCase('tr'),
    );

  return (
    <div className="content duzen">
      <div className="page-head">
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => navigate('/masalar')}>
          ← Masa Planı
        </button>
        <h1>Masa Düzeni</h1>
        {bolge && (
          <button
            type="button"
            className="btn btn--ghost"
            style={{ marginLeft: 'auto' }}
            onClick={() => setToplu({ adet: 5, ilkAd: siradaki, kisi: 4 })}
          >
            Toplu masa ekle
          </button>
        )}
      </div>

      <div className="duzen__bolgeler" role="tablist" aria-label="Bölgeler">
        {bolgeler.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === bolge?.id}
            className={`duzen__bolge${item.id === bolge?.id ? ' duzen__bolge--secili' : ''}`}
            onClick={() => setBolgeId(item.id)}
          >
            <span className="duzen__bolge-ad">{item.name}</span>
            <span className="duzen__bolge-sayi">{item.tables.length} masa</span>
          </button>
        ))}
        <button
          type="button"
          className="duzen__bolge duzen__bolge--yeni"
          onClick={() => setBolgeFormu({ id: null, ad: '', silOnay: false })}
        >
          + Bölge ekle
        </button>
      </div>

      {plan.isLoading && <div className="empty">Masalar yükleniyor...</div>}

      {!plan.isLoading && bolgeler.length === 0 && (
        <div className="duzen__zemin duzen__zemin--bos">
          <p className="duzen__davet">Masaları eklemeden önce bir bölge açın: Salon, Bahçe ya da Teras gibi.</p>
          <button
            type="button"
            className="btn btn--accent btn--lg"
            onClick={() => setBolgeFormu({ id: null, ad: 'Salon', silOnay: false })}
          >
            İlk bölgeyi ekle
          </button>
        </div>
      )}

      {bolge && (
        <section className="duzen__zemin" aria-label={`${bolge.name} masaları`}>
          <header className="duzen__baslik">
            <div>
              <h2>{bolge.name}</h2>
              <p>
                {masalar.length === 0
                  ? 'Henüz masa yok'
                  : `${masalar.length} masa, toplam ${kisiToplami} kişilik`}
              </p>
            </div>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => setBolgeFormu({ id: bolge.id, ad: bolge.name, silOnay: false })}
            >
              Bölgeyi düzenle
            </button>
          </header>

          <div className="duzen__masalar">
            {masalar.map((masa) => (
              <button
                key={masa.id}
                type="button"
                className={`masa${masa.id === yeniId ? ' masa--yeni' : ''}`}
                onClick={() =>
                  setForm({ masa, ad: masa.name, kisi: masa.seats, bolgeId: bolge.id, kaldirOnay: false })
                }
                aria-label={`Masa ${masa.name}, ${masa.seats} kişilik${masa.order ? ', dolu' : ''}. Düzenle`}
              >
                <MasaCizimi ad={masa.name} kisi={masa.seats} dolu={Boolean(masa.order)} />
              </button>
            ))}

            <button
              type="button"
              className="masa masa--ekle"
              disabled={masaEkle.isPending}
              onClick={() => masaEkle.mutate({ areaId: bolge.id, names: [siradaki] })}
              aria-label={`Masa ${siradaki} ekle`}
            >
              <span className="masa__tabla">
                <span className="masa__arti" aria-hidden="true">+</span>
                <span className="masa__ad">{siradaki}</span>
                <span className="masa__kisi">{masaEkle.isPending ? 'Ekleniyor…' : 'Dokun, ekle'}</span>
              </span>
            </button>
          </div>
        </section>
      )}

      {form && (
        <Modal
          title={`Masa ${form.masa.name}`}
          onClose={() => setForm(null)}
          locked={masaKaydet.isPending || masaKaldir.isPending}
          actions={
            <>
              <button
                type="button"
                className="btn btn--danger"
                disabled={formDolu || masaKaldir.isPending}
                onClick={() =>
                  form.kaldirOnay ? masaKaldir.mutate(form.masa) : setForm({ ...form, kaldirOnay: true })
                }
              >
                {form.kaldirOnay ? 'Evet, kaldır' : 'Masayı kaldır'}
              </button>
              <button
                type="button"
                className="btn btn--primary"
                disabled={!form.ad.trim() || formAdCakisiyor || masaKaydet.isPending}
                onClick={() => masaKaydet.mutate(form)}
              >
                Kaydet
              </button>
            </>
          }
        >
          <div className="masa-formu">
            <div className="masa masa--onizleme" aria-hidden="true">
              <MasaCizimi ad={form.ad.trim() || '—'} kisi={form.kisi} dolu={formDolu} />
            </div>

            <div className="masa-formu__alanlar">
              <div className="field">
                <label htmlFor="masa-ad">Masa adı</label>
                <input
                  id="masa-ad"
                  className="input masa-formu__ad"
                  value={form.ad}
                  maxLength={30}
                  onChange={(event) => setForm({ ...form, ad: event.target.value, kaldirOnay: false })}
                />
                {formAdCakisiyor && <p className="hint hint--hata">Bu bölgede aynı adlı bir masa var.</p>}
              </div>

              <div className="field">
                <label>Kaç kişilik</label>
                <Sayac
                  etiket="Kişi sayısı"
                  deger={form.kisi}
                  en={1}
                  cok={20}
                  onChange={(kisi) => setForm({ ...form, kisi, kaldirOnay: false })}
                />
              </div>
            </div>
          </div>

          {bolgeler.length > 1 && (
            <div className="field">
              <label>Bölgesi</label>
              <div className="chiprow">
                {bolgeler.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`chip${form.bolgeId === item.id ? ' chip--active' : ''}`}
                    disabled={formDolu}
                    onClick={() => setForm({ ...form, bolgeId: item.id, kaldirOnay: false })}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {formDolu && (
            <p className="hint">
              Masada açık adisyon var. Adı ve kişi sayısı değişebilir; bölge değiştirmek ya da kaldırmak için
              önce hesabı kapatın.
            </p>
          )}
          {form.kaldirOnay && !formDolu && (
            <p className="hint hint--hata">
              Masa plandan çıkar. Geçmiş adisyonları ve raporları silinmez.
            </p>
          )}
        </Modal>
      )}

      {toplu && bolge && (
        <Modal
          title={`${bolge.name} bölgesine toplu masa`}
          onClose={() => setToplu(null)}
          locked={masaEkle.isPending}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setToplu(null)}>
                Vazgeç
              </button>
              <button
                type="button"
                className="btn btn--accent"
                disabled={topluAdlar.length === 0 || topluCakisan.length > 0 || masaEkle.isPending}
                onClick={() => masaEkle.mutate({ areaId: bolge.id, names: topluAdlar, seats: toplu.kisi })}
              >
                {toplu.adet} masa ekle
              </button>
            </>
          }
        >
          <div className="masa-formu__alanlar masa-formu__alanlar--yan">
            <div className="field">
              <label>Kaç masa</label>
              <Sayac
                etiket="Masa sayısı"
                deger={toplu.adet}
                en={1}
                cok={EN_FAZLA_TOPLU}
                onChange={(adet) => setToplu({ ...toplu, adet })}
              />
              <div className="chiprow" style={{ marginTop: 8 }}>
                {HIZLI_ADET.map((adet) => (
                  <button
                    key={adet}
                    type="button"
                    className={`chip${toplu.adet === adet ? ' chip--active' : ''}`}
                    onClick={() => setToplu({ ...toplu, adet })}
                  >
                    {adet}
                  </button>
                ))}
              </div>
            </div>
            <div className="field">
              <label>Kaç kişilik</label>
              <Sayac
                etiket="Kişi sayısı"
                deger={toplu.kisi}
                en={1}
                cok={20}
                onChange={(kisi) => setToplu({ ...toplu, kisi })}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="ilk-ad">İlk masanın adı</label>
            <input
              id="ilk-ad"
              className="input"
              value={toplu.ilkAd}
              maxLength={30}
              onChange={(event) => setToplu({ ...toplu, ilkAd: event.target.value })}
            />
            <p className="hint">Sonundaki sayı birer artar: B6 yazarsanız B6, B7, B8…</p>
          </div>

          {topluAdlar.length > 0 ? (
            <div className="duzen__onizleme" aria-label="Eklenecek masalar">
              {topluAdlar.map((ad) => (
                <span
                  key={ad}
                  className={`duzen__etiket${topluCakisan.includes(ad) ? ' duzen__etiket--cakisma' : ''}`}
                >
                  {ad}
                </span>
              ))}
            </div>
          ) : (
            <p className="hint hint--hata">Toplu eklemede adın sonunda bir sayı olmalı (örn. 09 ya da B6).</p>
          )}
          {topluCakisan.length > 0 && (
            <p className="hint hint--hata">
              {topluCakisan.join(', ')} bu bölgede zaten var. İlk masanın adını değiştirin.
            </p>
          )}
        </Modal>
      )}

      {bolgeFormu && (
        <Modal
          title={bolgeFormu.id ? 'Bölgeyi düzenle' : 'Yeni bölge'}
          onClose={() => setBolgeFormu(null)}
          locked={bolgeKaydet.isPending || bolgeSil.isPending}
          actions={
            <>
              {bolgeFormu.id ? (
                <button
                  type="button"
                  className="btn btn--danger"
                  disabled={masalar.length > 0 || bolgeSil.isPending}
                  title={masalar.length > 0 ? 'Önce bölgedeki masaları kaldırın ya da taşıyın' : undefined}
                  onClick={() =>
                    bolgeFormu.silOnay
                      ? bolgeSil.mutate(bolgeFormu.id!)
                      : setBolgeFormu({ ...bolgeFormu, silOnay: true })
                  }
                >
                  {bolgeFormu.silOnay ? 'Evet, kaldır' : 'Bölgeyi kaldır'}
                </button>
              ) : (
                <button type="button" className="btn" onClick={() => setBolgeFormu(null)}>
                  Vazgeç
                </button>
              )}
              <button
                type="button"
                className="btn btn--primary"
                disabled={!bolgeFormu.ad.trim() || bolgeKaydet.isPending}
                onClick={() => bolgeKaydet.mutate(bolgeFormu)}
              >
                {bolgeFormu.id ? 'Kaydet' : 'Bölgeyi ekle'}
              </button>
            </>
          }
        >
          <div className="field">
            <label htmlFor="bolge-ad">Bölge adı</label>
            <input
              id="bolge-ad"
              className="input"
              value={bolgeFormu.ad}
              maxLength={40}
              onChange={(event) => setBolgeFormu({ ...bolgeFormu, ad: event.target.value, silOnay: false })}
              autoFocus
            />
          </div>
          {!bolgeFormu.id && (
            <div className="chiprow">
              {BOLGE_ONERILERI.filter((ad) => !mevcutBolgeAdlari.has(ad.toLocaleLowerCase('tr'))).map((ad) => (
                <button
                  key={ad}
                  type="button"
                  className={`chip${bolgeFormu.ad === ad ? ' chip--active' : ''}`}
                  onClick={() => setBolgeFormu({ ...bolgeFormu, ad })}
                >
                  {ad}
                </button>
              ))}
            </div>
          )}
          {bolgeFormu.id && masalar.length > 0 && (
            <p className="hint">Bölgeyi kaldırmak için önce içindeki {masalar.length} masayı kaldırın ya da taşıyın.</p>
          )}
        </Modal>
      )}
    </div>
  );
}
