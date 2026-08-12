/* DENOOR — demo verisi
   Gerçek sistemde bunlar veritabanından gelir. Demoda hazır dolu gelsin diye buradadır. */

import type {
  Adisyon,
  Bolum,
  Gider,
  Iade,
  Kategori,
  Kullanici,
  Malzeme,
  MagazaUrun,
  Masa,
  Mesai,
  Satis,
  StokHareket,
  Urun,
  Varyant,
} from './types'

export const KDV_ORANI = 0.08

/* ---------- tarih yardımcıları ---------- */
export const gunAdi = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt']
export const ayAdi = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
]

export function isoGun(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function gunEkle(gun: number): Date {
  const d = new Date()
  d.setDate(d.getDate() + gun)
  return d
}

export const BUGUN = isoGun(new Date())

/** Son 7 gün, pazartesiden bugüne doğru sıralı */
export function sonHafta(): Date[] {
  const out: Date[] = []
  for (let i = 6; i >= 0; i--) out.push(gunEkle(-i))
  return out
}

/* ---------- kullanıcılar ---------- */
export const KULLANICILAR: Kullanici[] = [
  {
    id: 'u1', ad: 'Serkan Yılmaz', rol: 'admin', gorev: 'İşletme Sahibi',
    pin: '1111', istasyon: 'Yönetim', ucretSaat: 0, kartNo: null,
  },
  {
    id: 'u2', ad: 'Kerem Aslan', rol: 'mudur', gorev: 'Müdür',
    pin: '2222', istasyon: 'Station 01 • Main Hall', ucretSaat: 190, kartNo: null,
  },
  {
    id: 'u3', ad: 'Ahmet Kaya', rol: 'personel', gorev: 'Garson / Kasiyer',
    pin: '3333', istasyon: 'Station 04 • Main Hall', ucretSaat: 135, kartNo: null,
  },
  {
    id: 'u4', ad: 'Mehmet Demir', rol: 'personel', gorev: 'Mutfak',
    pin: '4444', istasyon: 'Mutfak', ucretSaat: 150, kartNo: null,
  },
  {
    id: 'u5', ad: 'Ayşe Çelik', rol: 'personel', gorev: 'Mağaza',
    pin: '5555', istasyon: 'Station 02 • Üst Kat', ucretSaat: 140, kartNo: null,
  },
]

/* ---------- masalar ---------- */
export const BOLUMLER: Bolum[] = [
  { id: 'b1', ad: 'Salon (Ana)' },
  { id: 'b2', ad: 'Bahçe' },
  { id: 'b3', ad: 'Üst Kat' },
]

export const MASALAR: Masa[] = [
  ...Array.from({ length: 8 }, (_, i) => ({
    id: `m${i + 1}`,
    ad: String(i + 1).padStart(2, '0'),
    bolumId: 'b1',
  })),
  ...Array.from({ length: 5 }, (_, i) => ({
    id: `mb${i + 1}`,
    ad: `B${i + 1}`,
    bolumId: 'b2',
  })),
  ...Array.from({ length: 4 }, (_, i) => ({
    id: `mu${i + 1}`,
    ad: `Ü${i + 1}`,
    bolumId: 'b3',
  })),
]

/* ---------- kafe ürünleri ---------- */
export const KATEGORILER: Kategori[] = [
  { id: 'k1', ad: 'Sıcak İçecekler', tip: 'kafe' },
  { id: 'k2', ad: 'Soğuk İçecekler', tip: 'kafe' },
  { id: 'k3', ad: 'Pastalar', tip: 'kafe' },
  { id: 'k4', ad: 'Fırın', tip: 'kafe' },
  { id: 'k5', ad: 'Kahvaltı', tip: 'kafe' },
]

const Z = {
  peach: '#fbcfa4',
  mint: '#a7ded0',
  cream: '#f5e6c8',
  blush: '#f6c9c9',
  sky: '#c5dcf0',
  sage: '#cbdcc0',
  lilac: '#d9cdeb',
  sand: '#eaddd0',
}

export const URUNLER: Urun[] = [
  // Sıcak
  { id: 'p1', ad: 'İnce Belli Çay', kategoriId: 'k1', fiyat: 25, maliyet: 4, emoji: '🍵', zemin: Z.sand, stok: 'Stok: 50+' },
  { id: 'p2', ad: 'Türk Kahvesi', kategoriId: 'k1', fiyat: 45, maliyet: 9, emoji: '☕', zemin: Z.cream },
  { id: 'p3', ad: 'Filtre Kahve', kategoriId: 'k1', fiyat: 55, maliyet: 11, emoji: '🫖', zemin: Z.mint },
  { id: 'p4', ad: 'Latte', kategoriId: 'k1', fiyat: 70, maliyet: 16, emoji: '☕', zemin: Z.sand },
  { id: 'p5', ad: 'Salep', kategoriId: 'k1', fiyat: 60, maliyet: 13, emoji: '🥛', zemin: Z.cream },
  { id: 'p6', ad: 'Bitki Çayı', kategoriId: 'k1', fiyat: 40, maliyet: 6, emoji: '🌿', zemin: Z.sage },
  // Soğuk
  { id: 'p7', ad: 'Taze Sıkma Portakal', kategoriId: 'k2', fiyat: 65, maliyet: 18, emoji: '🍊', zemin: Z.peach },
  { id: 'p8', ad: 'Limonata', kategoriId: 'k2', fiyat: 55, maliyet: 12, emoji: '🍋', zemin: Z.cream },
  { id: 'p9', ad: 'Ice Latte', kategoriId: 'k2', fiyat: 75, maliyet: 18, emoji: '🧋', zemin: Z.sand },
  { id: 'p10', ad: 'Soda', kategoriId: 'k2', fiyat: 25, maliyet: 8, emoji: '🥤', zemin: Z.sky },
  { id: 'p11', ad: 'Ayran', kategoriId: 'k2', fiyat: 30, maliyet: 9, emoji: '🥛', zemin: Z.sky },
  // Pastalar
  { id: 'p12', ad: 'San Sebastian Cheesecake', kategoriId: 'k3', fiyat: 120, maliyet: 38, emoji: '🍰', zemin: Z.peach },
  { id: 'p13', ad: 'Çikolatalı Pasta', kategoriId: 'k3', fiyat: 110, maliyet: 34, emoji: '🍫', zemin: Z.sand, tukendi: true, stok: 'Tükendi' },
  { id: 'p14', ad: 'Cheesecake', kategoriId: 'k3', fiyat: 115, maliyet: 35, emoji: '🍰', zemin: Z.cream },
  { id: 'p15', ad: 'Tiramisu', kategoriId: 'k3', fiyat: 105, maliyet: 32, emoji: '🍮', zemin: Z.lilac },
  { id: 'p16', ad: 'Havuçlu Kek', kategoriId: 'k3', fiyat: 85, maliyet: 24, emoji: '🥕', zemin: Z.peach, stok: 'Son 4' },
  // Fırın
  { id: 'p17', ad: 'Gevrek Simit', kategoriId: 'k4', fiyat: 15, maliyet: 5, emoji: '🥯', zemin: Z.sand },
  { id: 'p18', ad: 'Poğaça', kategoriId: 'k4', fiyat: 25, maliyet: 7, emoji: '🥐', zemin: Z.cream },
  { id: 'p19', ad: 'Açma', kategoriId: 'k4', fiyat: 20, maliyet: 6, emoji: '🥖', zemin: Z.sand },
  { id: 'p20', ad: 'Kruvasan', kategoriId: 'k4', fiyat: 45, maliyet: 14, emoji: '🥐', zemin: Z.cream },
  // Kahvaltı
  { id: 'p21', ad: 'Serpme Kahvaltı', kategoriId: 'k5', fiyat: 350, maliyet: 120, emoji: '🍳', zemin: Z.sage },
  { id: 'p22', ad: 'Menemen', kategoriId: 'k5', fiyat: 140, maliyet: 42, emoji: '🍳', zemin: Z.peach },
  { id: 'p23', ad: 'Omlet', kategoriId: 'k5', fiyat: 110, maliyet: 30, emoji: '🥚', zemin: Z.cream },
]

/* ---------- açık adisyonlar ----------
   Masa 04, image.png'deki adisyonun birebir aynısı. */
const dk = (n: number) => Date.now() - n * 60000

export const ACIK_ADISYONLAR: Adisyon[] = [
  {
    id: 'a1', no: '#AD-2034', masaId: 'm4', garson: 'AHMET', acilis: dk(25), iskonto: 36, hesapIstendi: false,
    satirlar: [
      { id: 's1', urunId: 'p1', ad: 'İnce Belli Çay', fiyat: 25, adet: 3, yeni: false },
      { id: 's2', urunId: 'p12', ad: 'San Sebastian Cheesecake', fiyat: 120, adet: 2, yeni: false },
      { id: 's3', urunId: 'p2', ad: 'Türk Kahvesi', fiyat: 45, adet: 1, not: 'Orta Şekerli', yeni: true },
    ],
  },
  {
    id: 'a2', no: '#AD-2035', masaId: 'm6', garson: 'AHMET', acilis: dk(62), iskonto: 0, hesapIstendi: true,
    satirlar: [
      { id: 's4', urunId: 'p21', ad: 'Serpme Kahvaltı', fiyat: 350, adet: 2, yeni: false },
      { id: 's5', urunId: 'p1', ad: 'İnce Belli Çay', fiyat: 25, adet: 5, yeni: false },
    ],
  },
  {
    id: 'a3', no: '#AD-2036', masaId: 'm7', garson: 'KEREM', acilis: dk(8), iskonto: 0, hesapIstendi: false,
    satirlar: [{ id: 's7', urunId: 'p3', ad: 'Filtre Kahve', fiyat: 55, adet: 1, yeni: true }],
  },
  {
    id: 'a4', no: '#AD-2037', masaId: 'mb2', garson: 'AHMET', acilis: dk(48), iskonto: 0, hesapIstendi: false,
    satirlar: [
      { id: 's8', urunId: 'p9', ad: 'Ice Latte', fiyat: 75, adet: 2, yeni: false },
      { id: 's9', urunId: 'p15', ad: 'Tiramisu', fiyat: 105, adet: 1, yeni: false },
    ],
  },
  {
    id: 'a5', no: '#AD-2038', masaId: 'mu1', garson: 'KEREM', acilis: dk(97), iskonto: 0, hesapIstendi: false,
    satirlar: [
      { id: 's10', urunId: 'p2', ad: 'Türk Kahvesi', fiyat: 45, adet: 4, yeni: false },
      { id: 's11', urunId: 'p17', ad: 'Gevrek Simit', fiyat: 15, adet: 4, yeni: false },
    ],
  },
]

/* ---------- mutfak stoğu ---------- */
export const MALZEMELER: Malzeme[] = [
  { id: 'x1', ad: 'Un', birim: 'kg', mevcut: 3.5, kritik: 5, emoji: '🌾', birimMaliyet: 32 },
  { id: 'x2', ad: 'Toz Şeker', birim: 'kg', mevcut: 12, kritik: 5, emoji: '🍚', birimMaliyet: 38 },
  { id: 'x3', ad: 'Ayçiçek Yağı', birim: 'lt', mevcut: 9, kritik: 4, emoji: '🫗', birimMaliyet: 78 },
  { id: 'x4', ad: 'Tereyağı', birim: 'kg', mevcut: 2.4, kritik: 2, emoji: '🧈', birimMaliyet: 420 },
  { id: 'x5', ad: 'Süt', birim: 'lt', mevcut: 4, kritik: 6, emoji: '🥛', birimMaliyet: 34 },
  { id: 'x6', ad: 'Yumurta', birim: 'adet', mevcut: 180, kritik: 60, emoji: '🥚', birimMaliyet: 7 },
  { id: 'x7', ad: 'Kakao', birim: 'kg', mevcut: 1.8, kritik: 1, emoji: '🍫', birimMaliyet: 310 },
  { id: 'x8', ad: 'Krem Şanti', birim: 'lt', mevcut: 6, kritik: 3, emoji: '🍦', birimMaliyet: 145 },
  { id: 'x9', ad: 'Labne Peyniri', birim: 'kg', mevcut: 5.5, kritik: 3, emoji: '🧀', birimMaliyet: 260 },
  { id: 'x10', ad: 'Çay', birim: 'kg', mevcut: 7, kritik: 3, emoji: '🍵', birimMaliyet: 290 },
  { id: 'x11', ad: 'Kahve Çekirdeği', birim: 'kg', mevcut: 0.4, kritik: 1, emoji: '☕', birimMaliyet: 850 },
  { id: 'x12', ad: 'Filtre Kahve', birim: 'kg', mevcut: 2.2, kritik: 1, emoji: '🫖', birimMaliyet: 620 },
  { id: 'x13', ad: 'Portakal', birim: 'kg', mevcut: 14, kritik: 8, emoji: '🍊', birimMaliyet: 45 },
  { id: 'x14', ad: 'Cam Bardak', birim: 'adet', mevcut: 96, kritik: 40, emoji: '🥛', birimMaliyet: 28 },
  { id: 'x15', ad: 'Fincan', birim: 'adet', mevcut: 34, kritik: 40, emoji: '☕', birimMaliyet: 65 },
  { id: 'x16', ad: 'Karton Bardak', birim: 'adet', mevcut: 420, kritik: 200, emoji: '🥤', birimMaliyet: 4 },
  { id: 'x17', ad: 'Peçete', birim: 'paket', mevcut: 18, kritik: 8, emoji: '🧻', birimMaliyet: 42 },
  { id: 'x18', ad: 'Pipet', birim: 'paket', mevcut: 7, kritik: 4, emoji: '🥤', birimMaliyet: 35 },
]

export const STOK_GECMIS: StokHareket[] = [
  { id: 'h1', malzemeId: 'x1', ad: 'Un', tip: 'cikis', miktar: 2, birim: 'kg', kullanici: 'Mehmet Demir', saat: '09:10' },
  { id: 'h2', malzemeId: 'x2', ad: 'Toz Şeker', tip: 'cikis', miktar: 1, birim: 'kg', kullanici: 'Mehmet Demir', saat: '11:40' },
  { id: 'h3', malzemeId: 'x5', ad: 'Süt', tip: 'cikis', miktar: 3, birim: 'lt', kullanici: 'Mehmet Demir', saat: '13:05' },
  { id: 'h4', malzemeId: 'x14', ad: 'Cam Bardak', tip: 'fire', miktar: 2, birim: 'adet', kullanici: 'Ahmet Kaya', sebep: 'Kırıldı', saat: '13:22' },
  { id: 'h5', malzemeId: 'x13', ad: 'Portakal', tip: 'giris', miktar: 10, birim: 'kg', kullanici: 'Kerem Aslan', sebep: 'Hal alımı', saat: '08:15' },
  { id: 'h6', malzemeId: 'x11', ad: 'Kahve Çekirdeği', tip: 'cikis', miktar: 0.6, birim: 'kg', kullanici: 'Mehmet Demir', saat: '14:02' },
]

/* ---------- mağaza ---------- */
export const MAGAZA_KATEGORILER: Kategori[] = [
  { id: 'g1', ad: 'Kız Çocuk', tip: 'magaza' },
  { id: 'g2', ad: 'Erkek Çocuk', tip: 'magaza' },
  { id: 'g3', ad: 'Bebek', tip: 'magaza' },
  { id: 'g4', ad: 'Dış Giyim', tip: 'magaza' },
  { id: 'g5', ad: 'Aksesuar', tip: 'magaza' },
]

export const MAGAZA_URUNLER: MagazaUrun[] = [
  {
    id: 'g-1', ad: 'Papatya Elbise', kod: 'DNR-1204', kategoriId: 'g1', fiyat: 449.9, maliyet: 190,
    emoji: '👗', zemin: Z.blush,
    bedenler: ['2 Yaş', '3 Yaş', '4 Yaş', '5 Yaş', '6 Yaş'],
    renkler: [{ ad: 'Kırmızı', hex: '#dc2626' }, { ad: 'Sarı', hex: '#facc15' }, { ad: 'Beyaz', hex: '#f8fafc' }],
  },
  {
    id: 'g-2', ad: 'Denim Tulum', kod: 'DNR-2071', kategoriId: 'g2', fiyat: 599.9, maliyet: 260,
    emoji: '👖', zemin: Z.sky,
    bedenler: ['1 Yaş', '2 Yaş', '3 Yaş', '4 Yaş'],
    renkler: [{ ad: 'Mavi', hex: '#1d4ed8' }, { ad: 'Açık Mavi', hex: '#93c5fd' }],
  },
  {
    id: 'g-3', ad: 'Kapüşonlu Sweat', kod: 'DNR-3310', kategoriId: 'g2', fiyat: 379.9, maliyet: 155,
    emoji: '🧥', zemin: Z.sage,
    bedenler: ['4 Yaş', '5 Yaş', '6 Yaş', '7 Yaş', '8 Yaş'],
    renkler: [{ ad: 'Lacivert', hex: '#1e3a8a' }, { ad: 'Gri', hex: '#9ca3af' }, { ad: 'Yeşil', hex: '#15803d' }],
  },
  {
    id: 'g-4', ad: "Bebek Body 5'li", kod: 'DNR-4402', kategoriId: 'g3', fiyat: 299.9, maliyet: 120,
    emoji: '👶', zemin: Z.cream,
    bedenler: ['0-3 Ay', '3-6 Ay', '6-9 Ay', '9-12 Ay'],
    renkler: [{ ad: 'Beyaz', hex: '#f8fafc' }, { ad: 'Pembe', hex: '#f9a8d4' }],
  },
  {
    id: 'g-5', ad: 'Pamuklu Tayt', kod: 'DNR-1877', kategoriId: 'g1', fiyat: 149.9, maliyet: 52,
    emoji: '🩱', zemin: Z.lilac,
    bedenler: ['2 Yaş', '3 Yaş', '4 Yaş', '5 Yaş', '6 Yaş'],
    renkler: [{ ad: 'Siyah', hex: '#1f2937' }, { ad: 'Pembe', hex: '#f9a8d4' }, { ad: 'Lacivert', hex: '#1e3a8a' }],
  },
  {
    id: 'g-6', ad: 'Erkek Gömlek', kod: 'DNR-2255', kategoriId: 'g2', fiyat: 329.9, maliyet: 140,
    emoji: '👔', zemin: Z.sky,
    bedenler: ['3 Yaş', '4 Yaş', '5 Yaş', '6 Yaş', '7 Yaş'],
    renkler: [{ ad: 'Beyaz', hex: '#f8fafc' }, { ad: 'Mavi', hex: '#3b82f6' }],
  },
  {
    id: 'g-7', ad: 'Kışlık Mont', kod: 'DNR-5501', kategoriId: 'g4', fiyat: 899.9, maliyet: 390,
    emoji: '🧥', zemin: Z.peach,
    bedenler: ['3 Yaş', '4 Yaş', '5 Yaş', '6 Yaş'],
    renkler: [{ ad: 'Kırmızı', hex: '#dc2626' }, { ad: 'Lacivert', hex: '#1e3a8a' }],
  },
  {
    id: 'g-8', ad: "Çorap 3'lü Set", kod: 'DNR-6120', kategoriId: 'g5', fiyat: 89.9, maliyet: 28,
    emoji: '🧦', zemin: Z.mint,
    bedenler: ['Tek Beden'],
    renkler: [{ ad: 'Karışık', hex: '#a78bfa' }],
  },
  {
    id: 'g-9', ad: 'Yazlık Şort', kod: 'DNR-1990', kategoriId: 'g2', fiyat: 199.9, maliyet: 72,
    emoji: '🩳', zemin: Z.sand,
    bedenler: ['2 Yaş', '3 Yaş', '4 Yaş', '5 Yaş'],
    renkler: [{ ad: 'Bej', hex: '#d6bfa0' }, { ad: 'Lacivert', hex: '#1e3a8a' }],
  },
  {
    id: 'g-10', ad: 'Bere & Atkı Set', kod: 'DNR-6244', kategoriId: 'g5', fiyat: 179.9, maliyet: 60,
    emoji: '🧣', zemin: Z.blush,
    bedenler: ['Tek Beden'],
    renkler: [{ ad: 'Pembe', hex: '#f9a8d4' }, { ad: 'Gri', hex: '#9ca3af' }],
  },
]

/** Varyantlar: her model × beden × renk = ayrı stok satırı */
export function varyantUret(): Varyant[] {
  const out: Varyant[] = []
  let bc = 8690000000000
  // Sabit görünsün diye deterministik "rastgelelik"
  let tohum = 7
  const sonraki = (max: number) => {
    tohum = (tohum * 1103515245 + 12345) % 2147483648
    return tohum % max
  }
  for (const u of MAGAZA_URUNLER) {
    for (const b of u.bedenler) {
      for (const r of u.renkler) {
        bc += 137
        out.push({
          id: `${u.id}|${b}|${r.ad}`,
          urunId: u.id,
          beden: b,
          renk: r.ad,
          barkod: String(bc),
          adet: sonraki(9),
        })
      }
    }
  }
  return out
}

/* ---------- bugünün satışları ---------- */
export const SATISLAR: Satis[] = [
  {
    id: 'v1', no: '000411', tip: 'kafe', saat: '09:22', tarih: BUGUN, masa: '02',
    araToplam: 190, iskonto: 0, kdv: 15.2, toplam: 205.2, odeme: 'kart', kasiyer: 'Ahmet Kaya',
    satirlar: [
      { ad: 'Türk Kahvesi', adet: 2, fiyat: 45, maliyet: 9 },
      { ad: 'Poğaça', adet: 4, fiyat: 25, maliyet: 7 },
    ],
  },
  {
    id: 'v2', no: '000412', tip: 'kafe', saat: '10:05', tarih: BUGUN, masa: '05',
    araToplam: 700, iskonto: 0, kdv: 56, toplam: 756, odeme: 'kart', kasiyer: 'Ahmet Kaya',
    satirlar: [{ ad: 'Serpme Kahvaltı', adet: 2, fiyat: 350, maliyet: 120 }],
  },
  {
    id: 'v3', no: '000413', tip: 'kafe', saat: '11:18', tarih: BUGUN, masa: '01',
    araToplam: 265, iskonto: 25, kdv: 19.2, toplam: 259.2, odeme: 'nakit', kasiyer: 'Kerem Aslan',
    satirlar: [
      { ad: 'San Sebastian Cheesecake', adet: 2, fiyat: 120, maliyet: 38 },
      { ad: 'İnce Belli Çay', adet: 1, fiyat: 25, maliyet: 4 },
    ],
  },
  {
    id: 'v4', no: '000414', tip: 'kafe', saat: '12:40', tarih: BUGUN, masa: 'B1',
    araToplam: 420, iskonto: 0, kdv: 33.6, toplam: 453.6, odeme: 'kart', kasiyer: 'Ahmet Kaya',
    satirlar: [
      { ad: 'Menemen', adet: 2, fiyat: 140, maliyet: 42 },
      { ad: 'Taze Sıkma Portakal', adet: 2, fiyat: 65, maliyet: 18 },
      { ad: 'Gevrek Simit', adet: 1, fiyat: 15, maliyet: 5 },
    ],
  },
  {
    id: 'v5', no: '000415', tip: 'kafe', saat: '13:15', tarih: BUGUN, masa: '03',
    araToplam: 180, iskonto: 0, kdv: 14.4, toplam: 194.4, odeme: 'nakit', kasiyer: 'Ahmet Kaya',
    satirlar: [
      { ad: 'Latte', adet: 2, fiyat: 70, maliyet: 16 },
      { ad: 'Kruvasan', adet: 1, fiyat: 45, maliyet: 14 },
    ],
  },
  {
    id: 'v6', no: '000416', tip: 'kafe', saat: '14:02', tarih: BUGUN, masa: 'Paket',
    araToplam: 330, iskonto: 0, kdv: 26.4, toplam: 356.4, odeme: 'diger', kasiyer: 'Kerem Aslan',
    satirlar: [
      { ad: 'Cheesecake', adet: 2, fiyat: 115, maliyet: 35 },
      { ad: 'Filtre Kahve', adet: 2, fiyat: 55, maliyet: 11 },
    ],
  },
  {
    id: 'v7', no: '000417', tip: 'kafe', saat: '15:30', tarih: BUGUN, masa: '08',
    araToplam: 240, iskonto: 0, kdv: 19.2, toplam: 259.2, odeme: 'kart', kasiyer: 'Ahmet Kaya',
    satirlar: [{ ad: 'San Sebastian Cheesecake', adet: 2, fiyat: 120, maliyet: 38 }],
  },
  {
    id: 'w1', no: 'M-0088', tip: 'magaza', saat: '11:02', tarih: BUGUN,
    araToplam: 899.8, iskonto: 0, kdv: 71.98, toplam: 971.78, odeme: 'kart', kasiyer: 'Ayşe Çelik',
    satirlar: [{ ad: 'Papatya Elbise', detay: '4 Yaş • Kırmızı', adet: 2, fiyat: 449.9, maliyet: 190 }],
  },
  {
    id: 'w2', no: 'M-0089', tip: 'magaza', saat: '12:25', tarih: BUGUN,
    araToplam: 599.9, iskonto: 50, kdv: 43.99, toplam: 593.89, odeme: 'nakit', kasiyer: 'Ayşe Çelik',
    satirlar: [{ ad: 'Denim Tulum', detay: '2 Yaş • Mavi', adet: 1, fiyat: 599.9, maliyet: 260 }],
  },
  {
    id: 'w3', no: 'M-0090', tip: 'magaza', saat: '14:48', tarih: BUGUN,
    araToplam: 469.8, iskonto: 0, kdv: 37.58, toplam: 507.38, odeme: 'kart', kasiyer: 'Ayşe Çelik',
    satirlar: [
      { ad: 'Pamuklu Tayt', detay: '4 Yaş • Siyah', adet: 2, fiyat: 149.9, maliyet: 52 },
      { ad: "Çorap 3'lü Set", detay: 'Tek Beden • Karışık', adet: 2, fiyat: 89.9, maliyet: 28 },
    ],
  },
  {
    id: 'w4', no: 'M-0091', tip: 'magaza', saat: '16:10', tarih: BUGUN,
    araToplam: 899.9, iskonto: 0, kdv: 71.99, toplam: 971.89, odeme: 'kart', kasiyer: 'Ayşe Çelik',
    satirlar: [{ ad: 'Kışlık Mont', detay: '5 Yaş • Lacivert', adet: 1, fiyat: 899.9, maliyet: 390 }],
  },
]

export const IADELER: Iade[] = [
  {
    id: 'i1', satisNo: 'M-0084', varyantId: 'g-3|6 Yaş|Gri', urun: 'Kapüşonlu Sweat', detay: '6 Yaş • Gri',
    adet: 1, tutar: 379.9, sebep: 'Beden uymadı', tarih: BUGUN, saat: '13:20', kullanici: 'Ayşe Çelik',
  },
]

/* ---------- giderler ---------- */
export const GIDERLER: Gider[] = [
  { id: 'gd1', tarih: BUGUN, kalem: 'Mal Alımı', tutar: 1250, aciklama: 'Hal — meyve sebze' },
  { id: 'gd2', tarih: BUGUN, kalem: 'Mal Alımı', tutar: 480, aciklama: 'Süt ve süt ürünleri' },
  { id: 'gd3', tarih: BUGUN, kalem: 'Diğer', tutar: 170, aciklama: 'Temizlik malzemesi' },
]

/* ---------- puantaj ---------- */
export function mesaiUret(): Mesai[] {
  const out: Mesai[] = []
  const plan: Record<string, (string | null)[]> = {
    //           6 gün önce → bugün
    u2: ['09:00-18:00', '09:00-18:30', '09:00-18:00', null, '09:00-19:00', '09:00-20:00', '08:45-'],
    u3: ['10:00-19:00', '10:00-19:00', '10:00-18:00', '10:00-18:00', '10:00-18:00', null, '09:30-'],
    u4: [null, '08:00-14:00', '08:00-14:00', '08:00-14:00', '08:00-14:00', '08:00-16:00', '08:05-'],
    u5: ['11:00-19:00', '11:00-19:00', null, '11:00-19:00', '11:00-19:00', '11:00-20:00', 'izin'],
  }
  const gunler = sonHafta()
  for (const [uid, satir] of Object.entries(plan)) {
    satir.forEach((v, i) => {
      const t = isoGun(gunler[i])
      if (v === null) return
      if (v === 'izin') {
        out.push({ id: `${uid}-${t}`, kullaniciId: uid, tarih: t, giris: '', cikis: null, izin: 'yillik' })
        return
      }
      const [g, c] = v.split('-')
      out.push({ id: `${uid}-${t}`, kullaniciId: uid, tarih: t, giris: g, cikis: c || null })
    })
  }
  return out
}

/* ---------- son 7 günün cirosu (grafik için) ---------- */
export const HAFTALIK_CIRO: { kafe: number; magaza: number }[] = [
  { kafe: 5820, magaza: 1950 },
  { kafe: 6410, magaza: 2380 },
  { kafe: 4970, magaza: 1420 },
  { kafe: 7250, magaza: 3110 },
  { kafe: 8940, magaza: 4260 },
  { kafe: 9680, magaza: 5140 },
  { kafe: 0, magaza: 0 }, // bugün — canlı hesaplanır
]
