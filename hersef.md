# DENOOR — Tam Sistem Dokümanı
### Kafe + Mağaza Yönetim Sistemi · Bütün ekranlar, bütün işlevler

---

# 1. SİSTEM NEDİR

İki katlı bir işletmeyi tek sistemden yöneten program.

- **Aşağı kat — Kafe:** pasta, çay, kahve. Masalara servis. Kendi kasası, kendi fişi, kendi stoğu (un, yağ, şeker, çay, kahve, bardak, fincan…).
- **Üst kat — Mağaza:** çocuk elbisesi. Kendi kasası, kendi fişi, kendi stoğu (model + beden + renk).

İki kat ayrı çalışır — ayrı satış, ayrı fiş, ayrı stok, ayrı gün sonu.
Arkada **tek veri havuzu** vardır; işletme sahibi tek panelden ikisini birden görür.

### Sistemin üç işi
1. **Sipariş almak** — masa aç, sipariş gir, ödeme al, fiş bas
2. **Elde ne kaldığını bilmek** — mutfak sarf malzemesi + mağaza ürünü
3. **Kim ne kadar çalıştı bilmek** — personel puantajı

---

# 2. ROLLER VE YETKİLER

| | **Personel** | **Müdür** (Kerem) | **Admin** (sahip) |
|---|---|---|---|
| Masa açma / sipariş girme | ✅ | ✅ | ✅ |
| Ödeme alma | ✅ | ✅ | ✅ |
| İskonto / ikram / iptal | ❌ (onay ister) | ✅ | ✅ |
| Mutfak stoğu düşme | ✅ | ✅ | ✅ |
| Mal kabul (alım girme) | ❌ | ✅ | ✅ |
| Fire / zayi girme | ✅ | ✅ | ✅ |
| Sayım yapma | ❌ | ✅ | ✅ |
| Mağaza satışı | ✅ | ✅ | ✅ |
| İade / değişim | ❌ (onay ister) | ✅ | ✅ |
| Kendi mesaisini başlat/bitir | ✅ | ✅ | ✅ |
| Puantaj tablosunu görme | ❌ | ✅ | ✅ |
| Gün sonu raporu | ❌ | ✅ | ✅ |
| Kâr / zarar, kasa, gider | ❌ | ❌ | ✅ |
| Maaş / hakediş | ❌ | ❌ | ✅ |
| Ürün fiyatı değiştirme | ❌ | ✅ | ✅ |
| Kullanıcı ekleme / rol atama | ❌ | ❌ | ✅ |
| Ayarlar | ❌ | ❌ | ✅ |

> Yetkiler Admin panelinden **tek tek açılıp kapanabilir**. Sabit kodlanmaz.
> Örn. "Kerem gün sonu raporunu görsün ama kârı görmesin" ayarlanabilir.

### İz kaydı (log)
Her işlemde **kim yaptı** kaydedilir: siparişi kim açtı, hangi ürünü kim sildi, iskontoyu kim yaptı, stoğu kim düştü, hangi cihazdan yapıldı, saat kaçta.

---

# 3. CİHAZLAR

| # | Cihaz | Yer | Ne yapar | Hangi stok |
|---|-------|-----|----------|-----------|
| 1 | **Kafe Kasası** (Windows) | Aşağı kat | POS, adisyon, ödeme, termal fiş, gün sonu, personel mesai giriş/çıkış | Mutfak |
| 2 | **Mağaza Kasası** (Windows) | Üst kat | POS, barkod, ödeme, termal fiş, iade/değişim, gün sonu | Mağaza |
| 3 | **Garson iPad** | Salon | Masa aç, sipariş gir → kafe kasasına düşer | — |
| 4 | **Mutfak telefonu / iPad** | Mutfak | Kullanılan malzemeyi düş, mal kabul, fire | Mutfak |
| 5 | **Admin telefonu** | Her yer | Panel: ciro, kâr/zarar, stok, personel | Hepsi |

**Donanım:** her iki kasada 80mm termal yazıcı, mağaza kasasında ayrıca USB barkod okuyucu.

---

# 4. GİRİŞ EKRANI

**Kim görür:** Herkes.

**Ekranda ne var:**
- İşletme logosu / adı
- Kullanıcı listesi — isim + fotoğraf/baş harf kutucukları
- Seçilince 4 haneli **PIN tuş takımı** (büyük, dokunmatik için)

**Neden PIN:** kafe hızında şifre yazılmaz. 4 hane, 1 saniye.

**Ne olur:**
- PIN doğruysa kişi **rolüne ve cihaz tipine göre** ilgili ana ekrana düşer
  - Garson + iPad → masa planı
  - Personel + mutfak telefonu → stok düşme ekranı
  - Müdür + kafe kasası → tam menü
  - Admin → panel
- 3 kez yanlış PIN → 30 saniye kilit
- Vardiya boyunca açık kalır; "Çıkış" ya da 15 dk hareketsizlik → tekrar PIN

**Ek buton:** "Mesai Başlat" — kişi PIN girerken aynı ekrandan mesaisini de başlatabilir.

---

# 5. KAFE KASASI EKRANLARI (Aşağı kat)

## 5.1 Masa Planı — ana ekran

**Kim görür:** Personel, Müdür, Admin.

**Ekranda ne var:**
- Bölüm sekmeleri: **Salon · Bahçe · Üst Kat** (bölümler ayarlardan eklenir)
- Masalar kutu kutu, kuş bakışı yerleşim
- Her masa kutusunda: masa adı, **tutar**, **açık kalma süresi**, kişi sayısı
- Renk kodu:
  - ⬜ **Gri** — boş
  - 🟧 **Turuncu** — dolu / açık adisyon
  - 🟩 **Yeşil** — ödeme bekliyor (garson "hesap istedi" işaretledi)
  - 🟥 **Kırmızı** — 45 dk+ dokunulmamış (unutulmuş masa uyarısı)
- Üst çubuk: kullanıcı adı, saat, günün anlık cirosu (yetkisi varsa)
- Alt butonlar: **Paket Servis** · **Gel-Al** · **Hızlı Satış** (masasız satış)

**Ne yapılabilir:**
- Masaya dokun → adisyon açılır
- Masaya **uzun bas** → menü: Taşı · Birleştir · Kapat · Adisyon yazdır
- **Masa taşıma:** müşteri yer değiştirdiyse hesap komple diğer masaya geçer
- **Masa birleştirme:** iki masa tek hesapta toplanır
- **Masa bölme:** bir masadaki hesap iki adisyona ayrılır

## 5.2 Adisyon / Satış Ekranı

**Ekranda ne var:**

Sol taraf — **Ürün seçimi**
- Üstte kategori şeridi: İçecekler · Sıcak İçecekler · Pastalar · Tatlılar · Fırın · Kahvaltı… (renkli)
- Altında o kategorinin ürünleri — büyük renkli kareler, ad + fiyat
- Arama kutusu (çok ürün varsa)

Sağ taraf — **Adisyon**
- Masa adı, açan garson, açılış saati
- Ürün satırları: ad, adet, birim fiyat, tutar
- Her satırda: **+ / −** adet, **çöp** sil, **not** ikonu
- Altta: Ara toplam · İskonto · KDV · **TOPLAM**
- Butonlar: **Ödeme Al** · **Mutfağa Gönder** · **Adisyon Yazdır** · **İkram**

**Ne yapılabilir:**
- Ürüne dokun → adisyona düşer, tekrar dokun → adet artar
- Ürün notu: "şekersiz", "az buzlu", "sütsüz", "yanına buz" — serbest metin + hazır seçenekler
- Porsiyon/boy seçimi: Küçük / Orta / Büyük (fiyat değişir)
- **İskonto:** yüzde veya tutar. Personel yaparsa müdür PIN'i ister
- **İkram:** ürün bedava işaretlenir, ciroya girmez, ayrı raporlanır (kim ikram etti kayıtta)
- **İptal:** adisyona düşmüş ürünün silinmesi. Mutfağa gitmişse müdür onayı ister

## 5.3 Ödeme Ekranı

**Ekranda ne var:**
- Ödenecek tutar — büyük punto
- Ödeme türü butonları: **Nakit · Kart · Diğer** (Diğer: havale, veresiye, yemek kartı)
- Nakit seçilirse: "Alınan tutar" kutusu + hızlı butonlar (50 · 100 · 200 · Tam)
- **Para üstü** otomatik hesaplanır, büyük yazar
- **Hesap Böl** butonu: tutarı kişi sayısına böl, ya da ürünleri iki hesaba ayır
- **Kısmi Ödeme:** hesabın bir kısmı şimdi ödenir, kalan açık kalır

**Ne olur:**
- Ödeme alınınca masa **boşa düşer**, satış kaydedilir, fiş çıkar
- Satış kaydı: tarih, saat, masa, ürünler, tutar, ödeme türü, garson, kasiyer

## 5.4 Fiş (Termal, 80mm)

**İçerik:**
```
        DENOOR KAFE
   Adres satırı · Tel: ...
─────────────────────────────
Tarih: 03.08.2026   14:52
Masa: 3    Garson: Ahmet
Fiş No: 000418
─────────────────────────────
2x Çay              40,00
1x Türk Kahvesi     65,00
1x Cheesecake      120,00
   (not: şekersiz)
─────────────────────────────
Ara Toplam         225,00
İskonto            -25,00
KDV %10             20,00
TOPLAM             220,00
Nakit              250,00
Para Üstü           30,00
─────────────────────────────
      Teşekkür ederiz
```
- Yazdır / PDF kaydet / yeniden yazdır
- Fiş başlığı, adres, telefon, teşekkür yazısı Ayarlar'dan değişir

## 5.5 Mutfak Bildirimi

Sipariş "Mutfağa Gönder" ile mutfağa iletilir. İki seçenek (kurulumda seçilir):
- **Mutfak fişi:** mutfaktaki yazıcıdan sipariş fişi çıkar (masa no + ürünler + notlar)
- **Mutfak ekranı:** mutfaktaki tablette sipariş kartları listelenir, hazırlanınca "Hazır" denir, garsonun iPad'ine bildirim gider

## 5.6 Gün Sonu — Kafe

**Kim görür:** Müdür, Admin.

**Ekranda ne var:**
- Tarih seçici (bugün / dün / tarih aralığı)
- **Toplam ciro**, adisyon sayısı, ortalama adisyon tutarı
- **Ödeme türü kırılımı:** nakit / kart / diğer — tutar ve yüzde
- **Kategori kırılımı:** hangi kategori ne kadar sattı
- **Çok satanlar:** ilk 10 ürün, adet ve tutar
- **İkram / iptal / iskonto** toplamı — kim yaptı listesi
- **Saatlik yoğunluk** grafiği
- Satış listesi: fiş no, saat, masa, tutar, ödeme türü, garson
- **Yazdır** — gün sonu raporu termal fişten veya A4'ten

## 5.7 Ürün & Kategori Yönetimi

**Kim görür:** Müdür, Admin.

- Kategori ekle / sil / **renk seç** / sırala
- Ürün ekle / sil / düzenle: ad, kategori, **satış fiyatı**, **alış maliyeti**, renk, görsel, KDV oranı
- Porsiyon/boy varyantları ve fiyat farkları
- Ürünü **pasife al** (menüden kalksın ama geçmiş kaybolmasın)
- **Reçete bağlama (opsiyonel):** "1 çay = 2 gr çay + 1 bardak" — bağlanırsa satışta mutfak stoğu otomatik düşer

---

# 6. GARSON iPad EKRANLARI

Kasadakinin sadeleştirilmiş hâli. Garson elinde taşır.

**Görür:**
- Masa planı (aynı renk mantığı)
- Adisyon ekranı — ürün seçme, adet, not
- "Mutfağa Gönder"
- "Hesap İstendi" işaretleme → masa yeşile döner, kasa görür

**Göremez / yapamaz:**
- Ödeme alma
- Gün sonu, ciro, rapor
- Stok
- Fiyat değiştirme
- İskonto (müdür PIN'i ister)

**Ek:** kendi mesaisini başlatıp bitirebilir, kendi girdiği siparişleri görebilir.

---

# 7. MUTFAK EKRANI (Telefon / iPad)

> Telefon boyutuna göre tasarlanır. Mutfaktaki kişi elini yıkayıp kasaya gitmez, cebinden girer.

## 7.1 Stok Düşme — ana ekran

**Ekranda ne var:**
- Üstte: kullanıcı adı, saat
- **Arama kutusu** — malzeme ara
- Sık kullanılanlar: Un · Şeker · Yağ · Süt · Çay · Kahve (büyük butonlar)
- Malzeme seçilince: mevcut miktar + **hızlı miktar butonları** (0,5 · 1 · 2 · 5) + klavyeden serbest giriş
- **KULLANDIM** butonu — tek dokunuş, düşer

**Amaç:** 3 dokunuşta bitsin. Malzeme → miktar → kullandım.

**Altta:** "Bugün düşülenler" listesi — saat, malzeme, miktar, kim düştü. Yanlış girilen **geri alınabilir** (5 dk içinde, sonrası müdür onayı).

## 7.2 Mal Kabul

**Kim:** Müdür, Admin (personel göremez — alış fiyatı içerir).

- Tedarikçi seç / yaz
- Malzeme + miktar + **alış fiyatı** + son kullanma tarihi
- Fatura no / fiş fotoğrafı
- Kaydet → stok artar, gider kaydı oluşur, birim maliyet güncellenir

## 7.3 Fire / Zayi

- Malzeme + miktar + **sebep**: bozuldu · döküldü · kırıldı · son kullanma geçti · deneme
- Kaydeden kişi ve saat otomatik
- Fire raporu Admin panelinde ayrı görünür (kayıp takibi)

## 7.4 Elde Ne Kaldı

- Bütün mutfak malzemeleri listesi: ad, **mevcut miktar**, birim, kritik seviye
- Kritik seviyenin altındakiler **kırmızı** — üste çıkar
- "Alınacaklar Listesi" — kritik olanlar tek ekranda, paylaşılabilir/yazdırılabilir
- Filtre: hepsi · azalanlar · bugün hareket görenler

## 7.5 Sayım (Envanter)

**Kim:** Müdür, Admin.

- Sayım başlat → malzeme listesi gelir
- Her malzeme için **fiziksel sayılan miktar** girilir
- Sistem farkı gösterir: *sistemde 4 kg — sayımda 3,2 kg — fark −0,8 kg*
- Onaylanınca stok sayım değerine çekilir, fark **"sayım farkı"** olarak kaydedilir
- Sayım geçmişi tutulur

---

# 8. MAĞAZA KASASI EKRANLARI (Üst kat)

## 8.1 Satış Ekranı

**Ekranda ne var:**

Sol taraf
- **Barkod kutusu** — okuyucu okutunca doğrudan sepete düşer
- Kategori: Kız · Erkek · Bebek · Aksesuar (ayarlanabilir)
- Ürün kareleri: görsel + model adı + fiyat
- Ürüne dokununca **beden / renk seçim** penceresi açılır, stokta olmayan beden soluk görünür

Sağ taraf — **Sepet**
- Satırlar: model, beden, renk, adet, fiyat
- İskonto, toplam
- **Ödeme Al** butonu

**Ne yapılabilir:**
- Barkodla ya da elle ürün ekleme
- Adet artır/azalt, sil
- İskonto (müdür onayı)
- Ödeme: Nakit / Kart / Diğer + para üstü
- **Fiş** basılır, satış kaydedilir, **stoktan otomatik düşer**

## 8.2 İade / Değişim

- **Fiş no** ya da **barkod** ile satış bulunur
- İade edilecek ürün seçilir
- **İade:** para geri verilir, ürün stoğa geri girer
- **Değişim:** eski ürün stoğa girer, yeni ürün stoktan düşer, fark varsa tahsil/iade edilir
- Sebep: beden uymadı · beğenilmedi · defolu
- Müdür onayı ister, kaydı tutulur

## 8.3 Mağaza Stoğu

**Ürün kartı alanları:**
- Model adı, model kodu, kategori
- **Beden** (0-3 ay, 3-6 ay, 1 yaş, 2 yaş … veya S/M/L)
- **Renk**
- **Barkod** (her beden-renk kombinasyonuna ayrı barkod)
- **Alış fiyatı** (Admin/Müdür görür), **satış fiyatı**
- Adet, kritik seviye
- Görsel

> Varyant mantığı: *Kırmızı Elbise · 4 yaş* ile *Kırmızı Elbise · 6 yaş* **ayrı stok satırıdır**.
> Ürün kartı model bazında açılır, altında beden×renk tablosu doldurulur.

**Ekranlar:**
- Ürün listesi + arama + filtre (kategori, beden, renk, azalanlar)
- Beden/renk matrisi görünümü — hangi bedenden kaç kaldı tek bakışta
- **Mal kabul:** yeni koli/parti girişi — model, beden dağılımı, adet, alış fiyatı
- **Etiket / barkod yazdırma**
- Raporlar: az kalanlar · hiç satmayanlar · çok satanlar · stok yaşı (kaç gündür duruyor)

## 8.4 Gün Sonu — Mağaza

Kafeyle aynı mantık, ayrı rapor: mağaza cirosu, satış adedi, ödeme türü kırılımı, çok satan modeller/bedenler, iade toplamı.

---

# 9. PERSONEL VE PUANTAJ

## 9.1 Mesai Başlat / Bitir

**Kim:** herkes, kendi hesabından, **aşağı kattaki kafe cihazında**.

- Giriş ekranından ya da ana ekrandan "Mesai Başlat"
- Ekranda: bugün kaçta girdin, ne kadar süredir çalışıyorsun
- Gün sonunda "Mesai Bitir"
- Unutulursa: müdür sonradan elle düzeltebilir (düzeltme kaydı tutulur)

## 9.2 Personel Kartı

**Kim görür:** Müdür (ücret hariç), Admin (hepsi).

- Ad soyad, telefon, adres, TC (opsiyonel), fotoğraf
- **Rol** (personel / müdür / admin), çalıştığı yer (kafe / mağaza / ikisi)
- İşe giriş tarihi
- **Ücret:** saatlik / günlük / aylık — *sadece Admin*
- PIN, kart no (ileride)
- Aktif / pasif

## 9.3 Puantaj Tablosu

**Kim görür:** Müdür, Admin.

- Satırlar personel, sütunlar günler, hücrede **çalışılan saat**
- Haftalık / aylık görünüm geçişi
- Hücre renkleri: normal · geç geldi · erken çıktı · fazla mesai · gelmedi · izinli
- Satır sonunda: toplam gün, toplam saat, fazla mesai saati
- Hücreye tıklayınca detay: giriş saati, çıkış saati, mola

**Örnek görünüm:**
```
              Pzt   Sal   Çar   Per   Cum   Cmt   Paz   TOPLAM
Ahmet         8,0   8,5   8,0   —     9,0   10,0  —     43,5 sa
Mehmet        9,0   9,0   8,0   8,0   8,0   —     —     42,0 sa
Ayşe          —     6,0   6,0   6,0   6,0   8,0   8,0   40,0 sa
```

## 9.4 İzin / Devamsızlık

- İzin türü: yıllık · hastalık · ücretsiz · mazeret
- Tarih aralığı, açıklama
- Puantajda otomatik işaretlenir

## 9.5 Hakediş (Sadece Admin)

- Aylık: çalışılan saat × ücret + fazla mesai
- **Avans** ve **kesinti** girişi
- Net ödenecek tutar
- Ödendi işaretleme → gider kaydına düşer
- Personel maliyeti raporu

---

# 10. ADMIN PANELİ (Sahibin ekranı)

> Telefondan da açılabilir. En çok bakılacak ekran budur.

## 10.1 Günlük Özet — panel ana ekranı

```
┌──────────────────────────────────────────────┐
│  3 Ağustos 2026 · Pazartesi                  │
├────────────────────┬─────────────────────────┤
│ KAFE     4.250 ₺   │ MAĞAZA      2.800 ₺     │
│ 38 adisyon         │ 11 satış                │
├────────────────────┴─────────────────────────┤
│ TOPLAM CİRO                 7.050 ₺          │
│ Gider                       1.900 ₺          │
│ ──────────────────────────────────           │
│ KÂR                         5.150 ₺          │
├──────────────────────────────────────────────┤
│ Kasada nakit                2.400 ₺          │
│ Kartla                      4.650 ₺          │
├──────────────────────────────────────────────┤
│ ⚠ KRİTİK STOK                                │
│   Un          2 kg   (alt sınır 5 kg)        │
│   Kahve     400 gr   (alt sınır 1 kg)        │
│   Kırmızı elbise 4 yaş — 1 adet kaldı        │
├──────────────────────────────────────────────┤
│ Çalışan: 3 kişi · Ahmet 6sa · Mehmet 4sa …   │
└──────────────────────────────────────────────┘
```

## 10.2 Kasa Hareketi

- Gün başı devir nakit
- Nakit satış girişleri
- **Kasadan çıkışlar:** mal alımı, personel avansı, market, yakıt, kira — elle girilir
- Gün sonu **kasa sayımı**: sayılan nakit girilir, sistemle farkı gösterilir
- Fark varsa açıklama zorunlu

## 10.3 Gelir

- Kafe cirosu / mağaza cirosu — ayrı ve toplam
- Gün · hafta · ay · özel tarih aralığı
- Ödeme türü kırılımı
- Grafik: günlük ciro trendi, kafe-mağaza karşılaştırması

## 10.4 Gider

- Kalem tipleri: mal alımı · personel ödemesi · kira · elektrik/su/doğalgaz · vergi · bakım · diğer
- Elle gider girme: tarih, tutar, kalem, açıklama, fiş fotoğrafı
- Mal kabullerden gelen alımlar **otomatik** gider olur
- Sabit giderler (kira gibi) tekrarlayan olarak tanımlanabilir

## 10.5 Kâr / Zarar

- Gelir − Gider = Kâr, gün/hafta/ay bazında
- **Brüt kâr:** satış − satılan malın maliyeti
- **Net kâr:** brüt kâr − sabit giderler − personel
- Ürün bazında **kâr marjı**: alış fiyatı ile satış fiyatı farkı
- En kârlı / en az kârlı ürünler

## 10.6 Stok Değeri

- Mutfakta elde kalan malın parasal karşılığı
- Mağazada elde kalan malın parasal karşılığı
- Toplam bağlanmış para
- Zaman içindeki değişim

## 10.7 Raporlar

- Ciro raporu · ürün satış raporu · kategori raporu
- Stok hareket raporu (giriş/çıkış/fire/sayım farkı)
- Fire ve zayi raporu
- İkram / iskonto / iptal raporu — **kim yaptı**
- Personel performansı: kim kaç adisyon açtı, ne kadar ciro yaptı
- Personel maliyeti
- **Dışa aktarma:** Excel · PDF

## 10.8 Kullanıcı Yönetimi

- Personel ekle / çıkar / pasife al
- Rol atama, yetki açma-kapama
- PIN sıfırlama
- Hangi cihazlarda çalışabilir (kafe / mağaza / ikisi)
- **İşlem geçmişi:** kim ne zaman ne yaptı

## 10.9 Ayarlar

- İşletme adı, adres, telefon, logo
- Para birimi, **KDV oranları**
- Fiş başlığı / alt yazısı, yazıcı seçimi, fiş genişliği
- Masa/bölüm düzenleme — bölüm ekle, masa ekle, yerleşim
- Kritik stok seviyeleri
- Çalışma saatleri, gün sonu saati
- Dil (Türkçe / Arapça — RTL destekli)
- **Yedekleme:** otomatik yedek, elle yedek al, geri yükle

---

# 11. VERİ YAPISI (Tablolar)

| Tablo | İçerik |
|-------|--------|
| `kullanicilar` | ad, rol, pin, kart_no, ucret, aktif, calistigi_yer |
| `mesai` | kullanici, giris_saat, cikis_saat, tarih, duzeltildi_mi |
| `izinler` | kullanici, tip, baslangic, bitis, aciklama |
| `bolumler` | ad (Salon/Bahçe), sira |
| `masalar` | ad, bolum, konum_x, konum_y, durum |
| `kategoriler` | ad, renk, sira, tip (kafe/mağaza) |
| `urunler` | ad, kategori, satis_fiyat, alis_maliyet, kdv, renk, aktif |
| `urun_varyant` | urun, beden, renk, barkod, adet, fiyat *(mağaza)* |
| `receteler` | urun, malzeme, miktar *(opsiyonel otomatik düşüm)* |
| `adisyonlar` | masa, acan_kullanici, acilis, kapanis, durum, toplam |
| `adisyon_satir` | adisyon, urun, adet, fiyat, not, ikram_mi |
| `satislar` | tip (kafe/mağaza), fis_no, tarih, toplam, odeme_turu, kasiyer |
| `satis_satir` | satis, urun/varyant, adet, fiyat, maliyet |
| `iadeler` | satis, urun, adet, sebep, onaylayan |
| `depolar` | ad (Mutfak / Mağaza) |
| `malzemeler` | ad, depo, birim, mevcut, kritik_seviye, birim_maliyet |
| `stok_hareket` | malzeme, tip (giris/cikis/fire/sayim), miktar, kullanici, sebep, tarih |
| `mal_kabul` | tedarikci, tarih, fatura_no, toplam |
| `sayimlar` | tarih, kullanici, malzeme, sistem_miktar, sayilan_miktar, fark |
| `kasa_hareket` | tip (giris/cikis), tutar, kalem, aciklama, kullanici, tarih |
| `giderler` | kalem, tutar, tarih, aciklama, tekrarlayan_mi |
| `log` | kullanici, islem, detay, cihaz, tarih |

---

# 12. İŞ KURALLARI

1. **İki depo asla karışmaz.** Kafe cihazı mutfak stoğunu, mağaza cihazı mağaza stoğunu görür. Sadece Admin ikisini birden görür.
2. **Silinen hiçbir şey yok olmaz.** İptal, iade, iskonto — hepsi iz bırakır, raporda görünür.
3. **Onay gerektirenler:** iskonto, ikram, mutfağa gitmiş ürünün iptali, iade/değişim, sayım onayı, mesai düzeltme. Personel yaparsa müdür PIN'i istenir.
4. **Alış fiyatı personelden gizlidir.** Sadece Müdür ve Admin görür.
5. **Fiyatlar geçmişe işlemez.** Ürün fiyatı değişince eski satışlar eski fiyatla kalır.
6. **Stok eksiye düşebilir** ama kırmızı uyarı verir — gerçekte olmayan malın satılmasını engellemek yerine görünür kılar (kafe hızını kesmemek için).
7. **Gün sonu kapanışı:** gün kapatılınca o günün satışları değiştirilemez, sadece Admin açabilir.
8. **Mesai:** aynı gün ikinci kez mesai başlatılabilir (ara verip döndüyse), toplam saat toplanır.

---

# 13. İLERİDE — KART SİSTEMİ

- Personel kartını okutunca **giriş/çıkış otomatik** kaydolur, puantaj kendiliğinden dolar
- Donanım: kart okuyucu — **Mustafa ile fiyat görüşülecek**, kartları ustalar basıp kargoyla yollayacak
- Ustaların kendi arayüzü ile bu program **birleştirilecek** → tek panelden kontrol
- **Şimdiden hazırlık:** `kullanicilar.kart_no` alanı ve dışarıdan giriş/çıkış kaydı kabul edecek bir **API ucu** bırakılıyor. O gün geldiğinde sistemi sökmek gerekmeyecek.

---

# 14. TEKNİK

- **Arayüz:** React 18 + TypeScript + Vite
- **Kasa uygulaması:** Electron ile Windows `.exe` — termal yazıcı ve barkod okuyucu erişimi için
- **iPad / telefon:** tarayıcıdan açılan web uygulaması (PWA — ana ekrana eklenir, App Store gerekmez)
- **Veri:** bulut veritabanı + **kasalarda offline mod**
  - Personel kendi telefonundan girecek, sahibi evden bakacak → yerel sunucu yetmez, bulut gerekir
  - İnternet giderse iki kasa **offline satışa devam eder**, veriyi kendinde tutar, bağlantı gelince otomatik senkronlar
- **Tasarım:** dokunmatik öncelikli — büyük butonlar, az yazı, hızlı akış
- Türkçe arayüz (gerekirse Arapça + RTL açılabilir)
- Otomatik yedekleme

---

# 15. DEMO KAPSAMI

> Müşteriye gösterilecek ilk sürüm. **Sunucu yok, bulut yok, senkron yok.**
> Tek web uygulaması, veriler tarayıcıda, içi hazır sahte veriyle dolu.

**Demoda olacak:**
- Üstte **cihaz seçici**: Kafe Kasası · Mağaza Kasası · Garson iPad · Mutfak (telefon)
- **Rol seçici / PIN**: Admin · Müdür · Personel — rol değişince menü değişir, "personel bunu göremiyor" canlı gösterilir
- Kafe: masa planı, sipariş, adisyon, ödeme, fiş önizleme, gün sonu
- Mağaza: ürün listesi (model/beden/renk), barkod simülasyonu, sepet, ödeme, fiş
- Mutfak: telefon boyutunda stok düşme ekranı, kalan miktar listesi, kritik uyarı
- Mağaza stoğu: beden/renk matrisi, satılınca düşme
- Personel: mesai başlat/bitir, dolu puantaj tablosu
- Admin paneli: kafe + mağaza cirosu, gider, kâr/zarar, kritik stok

**Demoda olmayacak:** gerçek cihaz senkronu, gerçek yazıcı çıktısı, barkod donanımı, kart sistemi, yedekleme, çok kullanıcılı eşzamanlı kullanım.

**Demo onaylanınca** gerçek sistem sırası: veritabanı + roller → kafe POS → mağaza POS → mutfak stoğu → mağaza stoğu → personel → admin panel → kart sistemi.

---

# 16. AÇIK SORULAR

1. Mutfağa **sipariş fişi mi bassın, ekran mı** olsun?
2. Mutfak stoğu sadece elle mi düşülsün, yoksa **reçeteyle otomatik** de düşsün mü? (1 çay = 2 gr çay + 1 bardak)
3. Kaç iPad olacak, kafe WiFi'ı sağlam mı?
4. Personel maaşları sistemde tutulsun mu — Kerem görmesin diye ayrı kilit gerekir mi?
5. Kart ödemesi programdan mı tetiklenecek, yoksa tutar banka POS'una elle mi girilecek?
6. Mağaza ürünlerinde barkod hazır mı geliyor, yoksa biz mi basacağız?
7. Masa sayısı ve bölümler ne? (Salon kaç masa, bahçe var mı)
