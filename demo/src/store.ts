import { create } from 'zustand'
import type {
  Adisyon,
  Cihaz,
  Gider,
  Iade,
  Kullanici,
  Malzeme,
  Mesai,
  Odeme,
  Satir,
  Satis,
  SatisSatir,
  StokHareket,
  Urun,
  Varyant,
} from './types'
import {
  ACIK_ADISYONLAR,
  BUGUN,
  GIDERLER,
  IADELER,
  KDV_ORANI,
  KULLANICILAR,
  MAGAZA_URUNLER,
  MALZEMELER,
  MASALAR,
  SATISLAR,
  STOK_GECMIS,
  mesaiUret,
  varyantUret,
} from './seed'

/* ---------- yardımcılar ---------- */

export const TL = (n: number) =>
  '₺' + n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const saatStr = (d = new Date()) =>
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`

export interface Hesap {
  ara: number
  iskonto: number
  kdv: number
  toplam: number
}

export function hesapla(a: Adisyon): Hesap {
  const ara = a.satirlar.reduce((t, s) => t + (s.ikram ? 0 : s.fiyat * s.adet), 0)
  const kdv = (ara - a.iskonto) * KDV_ORANI
  return { ara, iskonto: a.iskonto, kdv, toplam: ara - a.iskonto + kdv }
}

export interface SepetSatir {
  varyantId: string
  urunId: string
  ad: string
  detay: string
  fiyat: number
  maliyet: number
  adet: number
}

interface Toast {
  mesaj: string
  tip: 'ok' | 'err' | 'bilgi'
}

let sayac = 2039
const yeniAdisyonNo = () => `#AD-${++sayac}`
let fisNo = 417
const yeniFisNo = () => String(++fisNo).padStart(6, '0')
let magazaFisNo = 91
const yeniMagazaNo = () => `M-${String(++magazaFisNo).padStart(4, '0')}`
let idSayac = 1000
const yid = () => `z${++idSayac}`

/* ---------- durum ---------- */

interface Durum {
  cihaz: Cihaz
  kullanici: Kullanici | null
  ekran: string
  bolumId: string
  seciliMasaId: string | null
  toast: Toast | null

  adisyonlar: Adisyon[]
  malzemeler: Malzeme[]
  stokGecmis: StokHareket[]
  varyantlar: Varyant[]
  satislar: Satis[]
  mesailer: Mesai[]
  giderler: Gider[]
  iadeler: Iade[]
  sepet: SepetSatir[]
  sonFis: Satis | null

  /* kabuk */
  setCihaz: (c: Cihaz) => void
  girisYap: (k: Kullanici) => void
  cikisYap: () => void
  setEkran: (e: string) => void
  setBolum: (b: string) => void
  bildir: (mesaj: string, tip?: Toast['tip']) => void
  toastKapat: () => void

  /* kafe */
  masaSec: (id: string | null) => void
  urunEkle: (u: Urun) => void
  adetDegistir: (satirId: string, delta: number) => void
  satirSil: (satirId: string) => void
  notYaz: (satirId: string, not: string) => void
  ikramEt: (satirId: string) => void
  iskontoUygula: (tutar: number) => void
  mutfagaIlet: () => void
  hesapIste: (masaId: string) => void
  odemeAl: (odeme: Odeme) => void

  /* mutfak */
  stokHareket: (malzemeId: string, tip: StokHareket['tip'], miktar: number, sebep?: string) => void

  /* mağaza */
  sepeteEkle: (v: Varyant) => void
  sepetAdet: (varyantId: string, delta: number) => void
  sepetSil: (varyantId: string) => void
  sepetTemizle: () => void
  magazaOdeme: (odeme: Odeme) => void
  iadeAl: (i: Omit<Iade, 'id' | 'tarih' | 'saat'>) => void

  /* personel */
  mesaiBaslat: () => void
  mesaiBitir: () => void

  /* admin */
  giderEkle: (kalem: string, tutar: number, aciklama: string) => void

  fisKapat: () => void
}

export const useApp = create<Durum>((set, get) => ({
  cihaz: 'kasa',
  kullanici: null,
  ekran: 'masalar',
  bolumId: 'b1',
  seciliMasaId: null,
  toast: null,

  adisyonlar: ACIK_ADISYONLAR,
  malzemeler: MALZEMELER,
  stokGecmis: STOK_GECMIS,
  varyantlar: varyantUret(),
  satislar: SATISLAR,
  mesailer: mesaiUret(),
  giderler: GIDERLER,
  iadeler: IADELER,
  sepet: [],
  sonFis: null,

  /* ---------- kabuk ---------- */
  setCihaz: (c) => {
    const ilkEkran: Record<Cihaz, string> = {
      kasa: 'masalar',
      magaza: 'satis',
      ipad: 'masalar',
      mutfak: 'dus',
      panel: 'ozet',
    }
    set({ cihaz: c, ekran: ilkEkran[c], seciliMasaId: null, sepet: [], kullanici: null })
  },

  girisYap: (k) => set({ kullanici: k }),
  cikisYap: () => set({ kullanici: null, seciliMasaId: null }),
  setEkran: (e) => set({ ekran: e, seciliMasaId: e === 'masalar' ? null : get().seciliMasaId }),
  setBolum: (b) => set({ bolumId: b }),

  bildir: (mesaj, tip = 'bilgi') => {
    set({ toast: { mesaj, tip } })
    setTimeout(() => {
      if (get().toast?.mesaj === mesaj) set({ toast: null })
    }, 2600)
  },
  toastKapat: () => set({ toast: null }),

  /* ---------- kafe ---------- */
  masaSec: (id) => {
    if (!id) return set({ seciliMasaId: null, ekran: 'masalar' })
    const st = get()
    const varOlan = st.adisyonlar.find((a) => a.masaId === id)
    if (!varOlan) {
      const yeni: Adisyon = {
        id: yid(),
        no: yeniAdisyonNo(),
        masaId: id,
        garson: (st.kullanici?.ad.split(' ')[0] ?? 'PERSONEL').toUpperCase(),
        acilis: Date.now(),
        satirlar: [],
        iskonto: 0,
        hesapIstendi: false,
      }
      set({ adisyonlar: [...st.adisyonlar, yeni] })
    }
    set({ seciliMasaId: id, ekran: 'adisyon' })
  },

  urunEkle: (u) =>
    set((st) => ({
      adisyonlar: st.adisyonlar.map((a) => {
        if (a.masaId !== st.seciliMasaId) return a
        const mevcut = a.satirlar.find((s) => s.urunId === u.id && s.yeni && !s.not)
        if (mevcut) {
          return {
            ...a,
            satirlar: a.satirlar.map((s) =>
              s.id === mevcut.id ? { ...s, adet: s.adet + 1 } : s,
            ),
          }
        }
        const satir: Satir = {
          id: yid(),
          urunId: u.id,
          ad: u.ad,
          fiyat: u.fiyat,
          adet: 1,
          yeni: true,
        }
        return { ...a, satirlar: [...a.satirlar, satir] }
      }),
    })),

  adetDegistir: (satirId, delta) =>
    set((st) => ({
      adisyonlar: st.adisyonlar.map((a) =>
        a.masaId !== st.seciliMasaId
          ? a
          : {
              ...a,
              satirlar: a.satirlar
                .map((s) => (s.id === satirId ? { ...s, adet: s.adet + delta } : s))
                .filter((s) => s.adet > 0),
            },
      ),
    })),

  satirSil: (satirId) =>
    set((st) => ({
      adisyonlar: st.adisyonlar.map((a) =>
        a.masaId !== st.seciliMasaId
          ? a
          : { ...a, satirlar: a.satirlar.filter((s) => s.id !== satirId) },
      ),
    })),

  notYaz: (satirId, not) =>
    set((st) => ({
      adisyonlar: st.adisyonlar.map((a) =>
        a.masaId !== st.seciliMasaId
          ? a
          : {
              ...a,
              satirlar: a.satirlar.map((s) => (s.id === satirId ? { ...s, not } : s)),
            },
      ),
    })),

  ikramEt: (satirId) =>
    set((st) => ({
      adisyonlar: st.adisyonlar.map((a) =>
        a.masaId !== st.seciliMasaId
          ? a
          : {
              ...a,
              satirlar: a.satirlar.map((s) =>
                s.id === satirId ? { ...s, ikram: !s.ikram } : s,
              ),
            },
      ),
    })),

  iskontoUygula: (tutar) =>
    set((st) => ({
      adisyonlar: st.adisyonlar.map((a) =>
        a.masaId === st.seciliMasaId ? { ...a, iskonto: tutar } : a,
      ),
    })),

  mutfagaIlet: () => {
    const st = get()
    const a = st.adisyonlar.find((x) => x.masaId === st.seciliMasaId)
    if (!a) return
    const yeniSayi = a.satirlar.filter((s) => s.yeni).length
    if (!yeniSayi) return st.bildir('Mutfağa gidecek yeni ürün yok', 'err')
    set({
      adisyonlar: st.adisyonlar.map((x) =>
        x.id === a.id ? { ...x, satirlar: x.satirlar.map((s) => ({ ...s, yeni: false })) } : x,
      ),
    })
    st.bildir(`${yeniSayi} kalem mutfağa iletildi`, 'ok')
  },

  hesapIste: (masaId) =>
    set((st) => ({
      adisyonlar: st.adisyonlar.map((a) =>
        a.masaId === masaId ? { ...a, hesapIstendi: true } : a,
      ),
    })),

  odemeAl: (odeme) => {
    const st = get()
    const a = st.adisyonlar.find((x) => x.masaId === st.seciliMasaId)
    if (!a) return
    const h = hesapla(a)
    // Fişte masa adı görünsün (m7 değil, "07")
    const masaAd = MASALAR.find((m) => m.id === st.seciliMasaId)?.ad ?? 'Paket'
    const satirlar: SatisSatir[] = a.satirlar.map((s) => ({
      ad: s.ad,
      detay: s.not,
      adet: s.adet,
      fiyat: s.ikram ? 0 : s.fiyat,
      maliyet: 0,
    }))
    const satis: Satis = {
      id: yid(),
      no: yeniFisNo(),
      tip: 'kafe',
      saat: saatStr(),
      tarih: BUGUN,
      masa: masaAd,
      araToplam: h.ara,
      iskonto: h.iskonto,
      kdv: h.kdv,
      toplam: h.toplam,
      odeme,
      kasiyer: st.kullanici?.ad ?? '—',
      satirlar,
    }
    set({
      satislar: [...st.satislar, satis],
      adisyonlar: st.adisyonlar.filter((x) => x.id !== a.id),
      seciliMasaId: null,
      ekran: 'masalar',
      sonFis: satis,
    })
    st.bildir(`Ödeme alındı — ${TL(h.toplam)}`, 'ok')
  },

  /* ---------- mutfak ---------- */
  stokHareket: (malzemeId, tip, miktar, sebep) => {
    const st = get()
    const m = st.malzemeler.find((x) => x.id === malzemeId)
    if (!m || miktar <= 0) return
    const yon = tip === 'giris' ? 1 : -1
    const yeniMevcut = tip === 'sayim' ? miktar : Math.round((m.mevcut + yon * miktar) * 100) / 100
    const hareket: StokHareket = {
      id: yid(),
      malzemeId,
      ad: m.ad,
      tip,
      miktar,
      birim: m.birim,
      kullanici: st.kullanici?.ad ?? '—',
      sebep,
      saat: saatStr(),
    }
    set({
      malzemeler: st.malzemeler.map((x) =>
        x.id === malzemeId ? { ...x, mevcut: yeniMevcut } : x,
      ),
      stokGecmis: [hareket, ...st.stokGecmis],
    })
    const etiket: Record<StokHareket['tip'], string> = {
      cikis: 'düşüldü',
      giris: 'stoğa girdi',
      fire: 'fire yazıldı',
      sayim: 'sayımla güncellendi',
    }
    st.bildir(`${m.ad} — ${miktar} ${m.birim} ${etiket[tip]}`, 'ok')
  },

  /* ---------- mağaza ---------- */
  sepeteEkle: (v) => {
    const st = get()
    const u = MAGAZA_URUNLER.find((x) => x.id === v.urunId)
    if (!u) return
    if (v.adet <= 0) return st.bildir('Bu bedende stok yok', 'err')
    const mevcut = st.sepet.find((s) => s.varyantId === v.id)
    if (mevcut) {
      set({
        sepet: st.sepet.map((s) =>
          s.varyantId === v.id ? { ...s, adet: s.adet + 1 } : s,
        ),
      })
    } else {
      set({
        sepet: [
          ...st.sepet,
          {
            varyantId: v.id,
            urunId: u.id,
            ad: u.ad,
            detay: `${v.beden} • ${v.renk}`,
            fiyat: u.fiyat,
            maliyet: u.maliyet,
            adet: 1,
          },
        ],
      })
    }
  },

  sepetAdet: (varyantId, delta) =>
    set((st) => ({
      sepet: st.sepet
        .map((s) => (s.varyantId === varyantId ? { ...s, adet: s.adet + delta } : s))
        .filter((s) => s.adet > 0),
    })),

  sepetSil: (varyantId) =>
    set((st) => ({ sepet: st.sepet.filter((s) => s.varyantId !== varyantId) })),

  sepetTemizle: () => set({ sepet: [] }),

  magazaOdeme: (odeme) => {
    const st = get()
    if (!st.sepet.length) return
    const ara = st.sepet.reduce((t, s) => t + s.fiyat * s.adet, 0)
    const kdv = ara * KDV_ORANI
    const satis: Satis = {
      id: yid(),
      no: yeniMagazaNo(),
      tip: 'magaza',
      saat: saatStr(),
      tarih: BUGUN,
      araToplam: ara,
      iskonto: 0,
      kdv,
      toplam: ara + kdv,
      odeme,
      kasiyer: st.kullanici?.ad ?? '—',
      satirlar: st.sepet.map((s) => ({
        ad: s.ad,
        detay: s.detay,
        adet: s.adet,
        fiyat: s.fiyat,
        maliyet: s.maliyet,
      })),
    }
    set({
      satislar: [...st.satislar, satis],
      varyantlar: st.varyantlar.map((v) => {
        const sp = st.sepet.find((s) => s.varyantId === v.id)
        return sp ? { ...v, adet: Math.max(0, v.adet - sp.adet) } : v
      }),
      sepet: [],
      sonFis: satis,
    })
    st.bildir(`Satış tamam — ${TL(satis.toplam)}`, 'ok')
  },

  iadeAl: (i) => {
    const st = get()
    const iade: Iade = { ...i, id: yid(), tarih: BUGUN, saat: saatStr() }
    set({
      iadeler: [iade, ...st.iadeler],
      // iade edilen ürün stoğa geri girer
      varyantlar: st.varyantlar.map((v) =>
        v.id === i.varyantId ? { ...v, adet: v.adet + i.adet } : v,
      ),
    })
    st.bildir(`İade alındı — ${TL(i.tutar)} · ürün stoğa döndü`, 'ok')
  },

  /* ---------- personel ---------- */
  mesaiBaslat: () => {
    const st = get()
    if (!st.kullanici) return
    const acik = st.mesailer.find(
      (m) => m.kullaniciId === st.kullanici!.id && m.tarih === BUGUN && !m.cikis && !m.izin,
    )
    if (acik) return st.bildir('Mesain zaten açık', 'err')
    set({
      mesailer: [
        ...st.mesailer,
        { id: yid(), kullaniciId: st.kullanici.id, tarih: BUGUN, giris: saatStr(), cikis: null },
      ],
    })
    st.bildir(`Mesai başladı — ${saatStr()}`, 'ok')
  },

  mesaiBitir: () => {
    const st = get()
    if (!st.kullanici) return
    const acik = [...st.mesailer]
      .reverse()
      .find((m) => m.kullaniciId === st.kullanici!.id && m.tarih === BUGUN && !m.cikis && !m.izin)
    if (!acik) return st.bildir('Açık mesai yok', 'err')
    set({
      mesailer: st.mesailer.map((m) => (m.id === acik.id ? { ...m, cikis: saatStr() } : m)),
    })
    st.bildir(`Mesai bitti — ${saatStr()}`, 'ok')
  },

  /* ---------- admin ---------- */
  giderEkle: (kalem, tutar, aciklama) => {
    const st = get()
    set({ giderler: [{ id: yid(), tarih: BUGUN, kalem, tutar, aciklama }, ...st.giderler] })
    st.bildir(`Gider eklendi — ${TL(tutar)}`, 'ok')
  },

  fisKapat: () => set({ sonFis: null }),
}))

/* ---------- türetilmiş seçiciler ---------- */

export const yetkili = (k: Kullanici | null, izin: string): boolean => {
  if (!k) return false
  if (k.rol === 'admin') return true
  const mudur = [
    'rapor', 'stok-yonet', 'iskonto', 'iade', 'puantaj', 'fiyat', 'sayim', 'mal-kabul',
  ]
  if (k.rol === 'mudur') return mudur.includes(izin)
  const personel = ['sipariş', 'stok-dus', 'fire', 'satis', 'mesai']
  return personel.includes(izin)
}

export function bugunSatis(satislar: Satis[], tip?: 'kafe' | 'magaza') {
  return satislar.filter((s) => s.tarih === BUGUN && (!tip || s.tip === tip))
}

export function toplamCiro(satislar: Satis[]) {
  return satislar.reduce((t, s) => t + s.toplam, 0)
}

export const KULLANICI_LISTE = KULLANICILAR
