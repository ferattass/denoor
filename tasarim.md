# DENOOR — Tasarım Dili
### `image.png` (Stitch tasarımı) üzerinden çıkarılmış tasarım sistemi

> Demo ve gerçek sistem bu dile göre kurulacak. Renkler ekrandan okunduğu için yaklaşık —
> Stitch'ten kesin değerler alınırsa buradaki tablo güncellenir.

---

## 1. Genel Karakter

Açık, sıcak, sakin bir zemin üzerinde **beyaz kartlar**. Sert çizgi yok, her şey yumuşak köşeli.
Renk az kullanılıyor ama **anlamlı** kullanılıyor: turuncu = eylem ve aktif, koyu lacivert = birincil,
yeşil = tamam/tahsil, kırmızı = eksi/sil. Fotoğraflı ürün kartları ekrana kafe hissi veriyor.

Ekran **dokunmatik için** kurgulanmış: büyük hedefler, geniş boşluk, az yazı, iri rakam.

---

## 2. Renkler

| Rol | Değer (yaklaşık) | Nerede |
|-----|------------------|--------|
| Zemin | `#F5F3F0` sıcak kırık beyaz | Uygulama arka planı |
| Kart | `#FFFFFF` | Ürün kartı, adisyon satırı, masa kutusu |
| Kenarlık | `#E9E5E0` | Kart çevresi, ayırıcı çizgi |
| Ana metin | `#1A1D1F` | Başlık, fiyat, tutar |
| İkincil metin | `#6B7280` | Alt bilgi, birim fiyat, etiket |
| **Turuncu (aksiyon)** | `#F97316` | Aktif kategori çipi, "Day End Report", dolu masa |
| Turuncu açık | `#FDE4CF` | Dolu masa kartı zemini |
| **Koyu lacivert (birincil)** | `#1B2432` | Aktif menü, aktif sekme, süre rozeti |
| **Koyu yeşil** | `#1B4332` | "Mutfağa İlet" — onay/gönder butonu |
| Mint / yeşil açık | `#D9F2E6` | "Hesap İstedi" masa kartı |
| Kırmızı | `#DC2626` | İskonto satırı, sil ikonu |
| Nötr açık | `#F3F4F6` | Pasif çip, "Yazdır" gibi ikincil buton |
| Tükendi/pasif | `%40 opaklık + gri` | Stokta olmayan ürün kartı |

**Kural:** bir ekranda en fazla bir turuncu ana eylem. Turuncu her yere serpilmez, dikkat çekmesi gereken tek şeye gider.

---

## 3. Tipografi

- Tek aile, geometrik-nötr sans (Inter / Plus Jakarta Sans karakterinde)
- **Fiyat ve tutarlar:** kalın (600–700), rakamlar sabit genişlikte (`tabular-nums`) — alt alta dizilince kayma olmasın
- **Bölüm etiketleri:** küçük, BÜYÜK HARF, harf aralığı açık — `CAFÉ MODULE`, `ACTIVE ZONE`, `TO PAY`, `CURRENT BILL`
- **Saat:** iri, hafif, ekranın ortasında — kasa ekranında saat bilinçli olarak büyük
- Ölçek: 11 / 13 / 15 / 18 / 24 / 32 / 40
- Para birimi **önde**: `₺25.00`

---

## 4. Form ve Boşluk

| | Değer |
|---|---|
| Kart köşe yarıçapı | 14–16 px |
| Buton köşe yarıçapı | 10–12 px |
| Çip (kategori) | tam yuvarlak (pill) |
| Kart iç boşluk | 12–16 px |
| Kartlar arası | 12 px |
| Bölüm arası | 24 px |
| Gölge | çok hafif, `0 1px 2px rgba(0,0,0,.04)` — yükseklik hissi az |
| Dokunma hedefi | en az 44 px, ürün kartı ~150×190 px |

### Dokunmatik kuralları (iPad)

Sistem tablette parmakla kullanılacak. Bunlar isteğe bağlı değil:

- **Her basılabilir şey en az 44×44 px.** Adet −/+ 46×44, çöp kutusu 46×44, ikonlar 44 px,
  çipler 44 px yükseklik, beden kutusu 72×56.
- **Hover yok.** Dokunmatikte parmak kalkınca hover efekti ekranda takılı kalır. Hover efektleri
  `@media (hover: hover)` ile fareye ayrılır; parmakta yerine **bas–küçül–bırak** (`:active`) geri bildirimi verilir.
- **`touch-action: manipulation`** — çift dokunuşta yakınlaştırmayı ve 300 ms tıklama gecikmesini kapatır.
- **Girdi yazı boyu en az 16 px** — iOS daha küçükte odaklanınca ekranı kendiliğinden yakınlaştırır.
- **Sayfa aşağı çekilince yenilenmesin** (`overscroll-behavior-y: none`) — kasada kazara yenileme felakettir.
- **Kaydırılan her kutu** `overscroll-behavior: contain` — liste sonuna gelince arkadaki sayfa kaymasın.

### Ekran genişliğine göre

| Genişlik | Ne olur |
|----------|---------|
| > 1250 px | Tam düzen: yazılı menü + 372 px adisyon paneli |
| 1080–1250 | Menü 190 px, adisyon 330 px |
| 900–1080 (iPad yatay) | **Menü sadece ikon** (68 px), ürün kartları küçülür, adisyon 305 px |
| < 900 (iPad dikey) | Adisyon **alttan açılan çekmeceye** döner: altta sabit çubukta *"3 kalem · ₺349,92"* durur, dokununca tam açılır. Garson ürün seçerken toplamı hep görür. |
| < 480 (telefon) | Mutfak ekranı çerçevesiz, tam ekran |

---

## 5. Ekran İskeleti

### 5.1 Üst Bar (her ekranda)
```
[☕ DENOOR]  Ahmet (Kasiyer)        14:35:02        [🔔] [🔒] [?] [👤]
             Station 04 • Main Hall  24 Ekim 2026
```
- Sol: marka + **kim, hangi istasyon**
- Orta: **büyük saat** + tarih
- Sağ: bildirim · kilit (ekran kilitle) · yardım · kullanıcı

### 5.2 Sol Menü — modüle göre gruplu
```
CAFÉ MODULE
  ▪ Masa Planı      ← aktif: koyu lacivert dolgu
  ▪ Adisyon
  ▪ Hızlı Satış

STORE MODULE
  ▪ Satış
  ▪ Stok
  ▪ İade

  [ Gün Sonu Raporu ]   ← turuncu, en altta
```
> Menünün **modüle göre ikiye ayrılması** sistemin özünü anlatıyor: tek program, iki işletme.
> Kullanıcının rolü/cihazı neyse o grup görünür — mağaza kasasında `CAFÉ MODULE` hiç çıkmaz.

### 5.3 Alt Durum Çubuğu
```
● INTERNET: BAĞLI          ● YAZICI: HAZIR
```
Yeşil nokta = tamam, kırmızı = sorun. Offline moda düşünce buradan görünür.

---

## 6. Bileşenler

### Ürün kartı
- Üstte **fotoğraf** (ya da düz renk zemin + ikon — pastalar için turuncu, kahveler için mint)
- Altta ad (2 satıra kadar) + fiyat kalın
- Sol üstte rozet: `Stok: 50+` · `Tükendi`
- Tükendi → kart soluk, tıklanmaz

### Kategori çipi
- Yuvarlak, yatay kaydırmalı şerit
- Aktif: turuncu dolgu + beyaz yazı. Pasif: beyaz + ince kenarlık
- İlk çip her zaman **Tümü**

### Adisyon başlığı
```
Masa 04                          [⏱ 25 dk]
Ana Salon
👤 GARSON: AHMET     🧾 #AD-2034
```
Süre rozeti koyu; masa uzun süredir açıksa kırmızıya döner.

### Adisyon satırı
- Beyaz kart: ürün adı + toplam sağda kalın
- Altında birim fiyat gri: `₺25.00 / Adet`
- Altta `−  3  +` ve sağda 🗑
- Yeni eklenen satır **YENİ** rozeti + yeşilimsi kenarlık alır (mutfağa henüz gitmedi demek)
- Ürün notu satırın altında gri yazı: `Orta Şekerli`

### Toplam bloğu
```
Ara Toplam              ₺360.00
İskonto (Personel)      -₺36.00     ← kırmızı
KDV (%8)                 ₺25.92
─────────────────────────────
GENEL TOPLAM            ₺349.92     ← iri, kalın
```

### Aksiyon butonları
- İkincil: açık gri zemin + ikon (`🖨 Yazdır`)
- Birincil: **koyu yeşil** (`🍴 Mutfağa İlet`)
- Ödeme butonu tam genişlik, en altta, en iri

### Masa kartı
```
┌──────────────┐   ┌──────────────┐   ┌──────────────┐
│ 01    ● Boş  │   │ 06 [Hesap    │   │ 07        ⏱  │
│              │   │    İstedi]   │   │              │
│    🪑        │   │ TO PAY       │   │ CURRENT BILL │
│              │   │ 890.00 ₺     │   │ 65.00 ₺      │
└──────────────┘   └──────────────┘   └──────────────┘
   beyaz/gri          mint yeşil         açık turuncu
```
- Boş masa: gri, sadece ikon
- Dolu masa: açık turuncu zemin + güncel tutar + süre
- Hesap istendi: mint yeşil + `TO PAY` etiketi — kasiyerin gözü buraya gitsin diye

### Bölge sekmeleri
`Salon (Main) · Bahçe · Üst Kat` — aktif olan koyu lacivert dolgu, diğerleri düz.

### Yüzen buton
Sağ altta `🛵 Paket Servis` — masasız satış her ekrandan bir dokunuşla açılır.

---

## 7. Diğer Ekranlara Uyarlama

Aynı dil bozulmadan devam eder:

- **Mağaza satışı:** ürün kartlarında fotoğraf + model adı, altında **beden/renk çipleri**. Stok rozeti burada `4 yaş: 3 adet` olur.
- **Mutfak stoğu (telefon):** tek sütun, iri malzeme satırları. Miktar seçimi kategori çipiyle aynı pill tarzda `0,5 · 1 · 2 · 5`. `KULLANDIM` butonu tam genişlik koyu yeşil. Kritik malzeme kırmızı kenarlık.
- **Puantaj:** masa kartlarındaki renk mantığı hücrelere taşınır — normal beyaz, fazla mesai turuncu, gelmedi kırmızı, izinli gri.
- **Admin paneli:** büyük rakam + küçük BÜYÜK HARF etiket düzeni (`TO PAY 890.00 ₺` mantığı) ciro ve kâr kartlarında aynen kullanılır.

---

## 8. Dil Konusu — karar gerekiyor

Tasarımda karışık duruyor: menüde `Table Plan`, `Fast Sale`, `Inventory`, `Returns`, `Day End Report` İngilizce;
ekranda `Adisyon`, `Barkod Okut`, `Mutfağa İlet`, `Paket Servis` Türkçe.

Personelin kullanacağı program olduğu için **hepsi Türkçe** olmalı bence:
`Masa Planı · Adisyon · Hızlı Satış · Satış · Stok · İade · Gün Sonu Raporu`.
İngilizce dursun istersen o da olur, ama ikisi karışık kalmasın.
