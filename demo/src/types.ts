/* DENOOR — veri modeli
   hersef.md bölüm 11'deki tablo yapısının demo karşılığı. */

export type Rol = 'admin' | 'mudur' | 'personel'

/** Hangi cihazdan bakıyoruz — demo çubuğundan seçilir */
export type Cihaz = 'kasa' | 'magaza' | 'ipad' | 'mutfak' | 'panel'

export interface Kullanici {
  id: string
  ad: string
  rol: Rol
  gorev: string
  pin: string
  istasyon: string
  ucretSaat: number
  kartNo: string | null
}

export interface Bolum {
  id: string
  ad: string
}

export interface Masa {
  id: string
  ad: string
  bolumId: string
}

export interface Kategori {
  id: string
  ad: string
  tip: 'kafe' | 'magaza'
}

export interface Urun {
  id: string
  ad: string
  kategoriId: string
  fiyat: number
  maliyet: number
  emoji: string
  zemin: string
  stok?: string
  tukendi?: boolean
}

export interface Satir {
  id: string
  urunId: string
  ad: string
  fiyat: number
  adet: number
  not?: string
  yeni: boolean
  ikram?: boolean
}

export interface Adisyon {
  id: string
  no: string
  masaId: string
  garson: string
  acilis: number
  satirlar: Satir[]
  iskonto: number
  hesapIstendi: boolean
}

export type HareketTip = 'giris' | 'cikis' | 'fire' | 'sayim'

export interface Malzeme {
  id: string
  ad: string
  birim: string
  mevcut: number
  kritik: number
  emoji: string
  birimMaliyet: number
}

export interface StokHareket {
  id: string
  malzemeId: string
  ad: string
  tip: HareketTip
  miktar: number
  birim: string
  kullanici: string
  sebep?: string
  saat: string
}

export interface Renk {
  ad: string
  hex: string
}

export interface MagazaUrun {
  id: string
  ad: string
  kod: string
  kategoriId: string
  fiyat: number
  maliyet: number
  emoji: string
  zemin: string
  bedenler: string[]
  renkler: Renk[]
}

export interface Varyant {
  id: string
  urunId: string
  beden: string
  renk: string
  barkod: string
  adet: number
}

export type Odeme = 'nakit' | 'kart' | 'diger'

export interface SatisSatir {
  ad: string
  detay?: string
  adet: number
  fiyat: number
  maliyet: number
}

export interface Satis {
  id: string
  no: string
  tip: 'kafe' | 'magaza'
  saat: string
  tarih: string
  araToplam: number
  iskonto: number
  kdv: number
  toplam: number
  odeme: Odeme
  kasiyer: string
  masa?: string
  satirlar: SatisSatir[]
}

export interface Mesai {
  id: string
  kullaniciId: string
  tarih: string
  giris: string
  cikis: string | null
  izin?: 'yillik' | 'hastalik' | 'mazeret'
}

export interface Gider {
  id: string
  tarih: string
  kalem: string
  tutar: number
  aciklama: string
}

export interface Iade {
  id: string
  satisNo: string
  varyantId: string | null
  urun: string
  detay: string
  adet: number
  tutar: number
  sebep: string
  tarih: string
  saat: string
  kullanici: string
}
