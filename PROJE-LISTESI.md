# DENOOR — Kafe + Mağaza Yönetim Sistemi · Özellik Listesi

---

# ⚡ ÖNCE: DEMO SÜRÜMÜ

Müşteriye gösterilecek demo. **Sunucu yok, bulut yok, senkron yok** — tek web uygulaması,
veriler tarayıcıda (`localStorage`), içi hazır sahte veriyle dolu. Amaç: adam ekranı görsün,
tıklasın, "evet bunu istiyorum" desin.

**Demoda olacaklar:**
- Üstte **cihaz seçici**: Kafe Kasası · Mağaza Kasası · Garson iPad · Mutfak (telefon) → tek ekrandan geçiş
- **Rol seçici / PIN**: Admin · Müdür (Kerem) · Personel — rol değişince menü değişir
- **Kafe**: masa planı, sipariş girme, adisyon, ödeme, fiş önizleme
- **Mağaza**: ürün listesi (model/beden/renk), sepet, ödeme, fiş
- **Mutfak stoğu**: malzeme listesi, "1 kg un düş" ekranı (telefon boyutunda), kalan miktar
- **Mağaza stoğu**: elbise listesi, satılınca düşen adet
- **Personel**: mesai başlat/bitir, puantaj tablosu (hazır dolu)
- **Admin paneli**: günün cirosu (kafe + mağaza), gider, kâr/zarar, kritik stok uyarısı

**Demoda olmayacaklar:** gerçek senkron, gerçek yazıcı, barkod donanımı, kart sistemi, yedekleme.

Demo onaylanınca aşağıdaki gerçek sistem yol haritası devreye girer.

---


> Tek sistemde 3 katman: **Sipariş/POS**, **Stok**, **Personel**.
> Referans: `D:\kafe` (Kafe POS / "Başa Tatlı") — POS ekranı, adisyon, fiş, gün sonu oradan gelir.

## Cihaz Yerleşimi (KARAR VERİLDİ)

| Cihaz | Yer | Ne yapar | Hangi stok |
|-------|-----|----------|-----------|
| **Kafe kasası** (Windows) | Aşağı kat | POS + adisyon + ödeme + **termal fiş** · personel **giriş/çıkış** (kendi hesabından) | Mutfak stoğu |
| **Mağaza kasası** (ayrı cihaz) | Üst kat | POS + barkod + ödeme + **termal fiş** | Mağaza stoğu (çocuk giyim) |
| **iPad(ler)** | Salon | Garson sipariş girer → kafe kasasına düşer | — |
| **iPad / personel telefonu** | Mutfak | Personel kullandığı malzemeyi düşer ("1 kg un kullandım") | Mutfak stoğu |

- İki kasa **ayrı çalışır**: ayrı satış, ayrı fiş, ayrı stok, ayrı gün sonu.
- Ama **tek veritabanı, tek sistem**: Admin tek panelden ikisini birden görür (ayrı ayrı + toplam).
- Personel **aşağı kattaki cihazda kendi hesabıyla** mesai başlat / bitir yapar → puantaj otomatik dolar.

---

## 0. Roller ve Yetkiler

| # | Rol | Kim | Görebildiği / Yapabildiği |
|---|-----|-----|---------------------------|
| 0.1 | **Admin** | Kafe sahibi | Her şey. Finansallar, kâr/zarar, kasa giriş-çıkış, tüm stok, tüm personel, ayarlar, fiyat değiştirme, kullanıcı açma/kapama |
| 0.2 | **Müdür** | Kerem | Personelleri ve puantajı görür, stok girişi/düzeltmesi yapar, sipariş açar/kapatır, gün sonu raporu görür. **Kâr/zarar ve maaş/finans gizli** (bu ayrı ayarlanabilir) |
| 0.3 | **Personel** | 2–4 kişi (garson, mutfak, mağaza) | Sadece: masa açma + sipariş girme + kendi kullandığı malzemeyi düşme. Rapor/finans/personel yok |

- 0.4 — Giriş: kullanıcı adı + **PIN** (dokunmatik için 4 haneli, kafe hızına uygun). `PinGate` mevcut projede var.
- 0.5 — Her işlemde "kim yaptı" kaydı (log): siparişi kim girdi, stoğu kim düştü, iskontoyu kim yaptı.
- 0.6 — Rol yetkileri Admin panelinden açılıp kapanabilsin (sabit kodlanmasın).

---

## 1. Sipariş / Kafe POS Modülü

- 1.1 — **Masa planı**: salon/kat bazlı masa listesi, masa durumu renkli (boş / dolu / ödeme bekliyor)
- 1.2 — **Masa açma**, masa birleştirme, **masa taşıma** (müşteri yer değiştirdi)
- 1.3 — **Sipariş girişi (iPad)**: kategori → ürün → adet. Garson masada girer
- 1.4 — Sipariş **anında kasadaki Windows cihaza düşer** (canlı senkron)
- 1.5 — **Adisyon**: masaya ait açık hesap, ürün ekle/çıkar, adet artır/azalt, not (şekersiz, az buzlu)
- 1.6 — **Mutfak/bar ekranı veya fişi**: sipariş girilince mutfağa düşsün (opsiyon: ekran mı, yazıcı mı?)
- 1.7 — **Ödeme**: Nakit / Kart / Diğer, para üstü hesabı, **kısmi ödeme + hesap bölme**
- 1.8 — **İkram / iptal / iskonto** — sadece Müdür+Admin onayıyla, iz bırakarak
- 1.9 — **Termal fiş** (80mm) yazdır / PDF
- 1.10 — Paket servis & gel-al siparişi (masa olmadan satış)
- 1.11 — Ürün & kategori yönetimi: ekle/sil/fiyat/renk (mevcut `ManageView`)
- 1.12 — **Gün sonu**: ciro, ödeme türü kırılımı, kategori kırılımı, çok satanlar, satış listesi

---

## 2. Stok Modülü

### 2.A — Mutfak Stoğu (sarf malzeme)
- 2.A.1 — Ürün kartı: ad, **birim** (kg, lt, adet, paket), mevcut miktar, **kritik seviye**
- 2.A.2 — Kalemler: un, yağ, şeker, süt, yumurta, pasta malzemeleri, kahve, çay, bardak, fincan, peçete vb.
- 2.A.3 — **Personel kullanım girişi**: "bugün 1 kg un kullandım, 2 kg çay kullandım" → stoktan düşer.
  **Nereden:** mutfaktaki iPad'den **veya personelin kendi telefonundan** — kendi hesabıyla girer.
  Arayüz telefon için tasarlanacak: malzeme ara → miktar gir → düş. 3 dokunuşta bitsin.
- 2.A.4 — **Mal kabul / alım girişi**: tedarikçiden gelen mal + **alış fiyatı** girilir (kâr/zarar için şart)
- 2.A.5 — **Fire / zayi girişi**: bozuldu, döküldü, kırıldı (bardak kırılması dahil)
- 2.A.6 — **Gün sonu kalan miktar** ekranı: "3 kg un → 2 kg'a düştü"
- 2.A.7 — **Kritik seviye uyarısı**: alt sınıra düşen malzeme Admin/Müdür panelinde kırmızı + "alınacaklar listesi"
- 2.A.8 — **Sayım (envanter)**: fiziksel sayım girilir, sistem farkı gösterir (sistemde 4 kg, sayımda 3.2 kg → 0.8 kg fark)
- 2.A.9 — Stok hareket geçmişi: ne zaman, ne kadar, kim, hangi sebeple (giriş/çıkış/fire/sayım)

### 2.B — Mağaza Stoğu (çocuk elbisesi, üst kat)
- 2.B.1 — Ürün kartı: ad, **beden**, **renk**, model kodu, **barkod**, alış fiyatı, satış fiyatı, adet
- 2.B.2 — Varyant mantığı: aynı model farklı beden/renk = ayrı stok satırı
- 2.B.3 — **Satış**: satılan ürün işaretlenir → stoktan düşer → kasaya yazılır
- 2.B.4 — **İade / değişim** (çocuk giyimde sık)
- 2.B.5 — Mal kabul: yeni gelen koli/parti girişi
- 2.B.6 — Barkod okuyucu desteği (kasadaki cihaza USB barkod okuyucu)
- 2.B.7 — Kalan stok listesi + hiç satmayan / az kalan ürün raporu

> **Not:** Mutfak ve mağaza stoğu **tamamen ayrı depo**. Kafe kasası mutfak stoğunu, mağaza kasası mağaza stoğunu görür. Sadece Admin ikisini birden görür (ayrı ayrı + toplam).

---

## 3. Personel & Puantaj Modülü

- 3.1 — Personel kartı: ad, telefon, rol, işe giriş tarihi, **saatlik/günlük/aylık ücret**
- 3.2 — **Giriş / çıkış saati**: personel **aşağı kattaki kafe cihazında kendi hesabına girip** "Mesai Başlat" / "Mesai Bitir" der → puantaj otomatik dolar
- 3.3 — **Puantaj tablosu**: haftanın hangi günleri geldi, günlük kaç saat, haftalık/aylık toplam
- 3.4 — **Geç kalma / erken çıkma / fazla mesai** hesabı
- 3.5 — İzin, rapor, devamsızlık işaretleme
- 3.6 — Aylık **hakediş** hesabı: çalışılan saat × ücret (+ mesai) → Admin görür
- 3.7 — Avans / kesinti kaydı
- 3.8 — Personel kendi puantajını görebilir mi? → **Karar bekliyor** (varsayılan: hayır)

---

## 4. Admin Paneli / Finans

- 4.1 — **Günlük özet**: o gün kasaya ne girdi, ne çıktı
- 4.2 — **Gelir**: kafe satışı + mağaza satışı (ayrı ayrı ve toplam)
- 4.3 — **Gider**: mal alımı, personel ödemesi, fatura/kira vb. elle girilebilen gider kalemleri
- 4.4 — **Kâr / Zarar**: gün / hafta / ay bazında
- 4.5 — **Kasa hareketi**: nakit giriş, nakit çıkış, kasa devri, gün sonu kasa sayımı ve fark
- 4.6 — **Stok değeri**: elde kalan malın parasal karşılığı (mutfak + mağaza)
- 4.7 — **Maliyet takibi**: alış fiyatı üzerinden ürün başı kâr marjı
- 4.8 — Personel maliyeti raporu
- 4.9 — Grafik/özet dashboard: ciro trendi, en çok satan, en çok tüketilen malzeme
- 4.10 — Rapor **dışa aktarma**: Excel / PDF
- 4.11 — Kullanıcı yönetimi: personel ekle/çıkar, rol ata, PIN sıfırla
- 4.12 — Ayarlar: işletme adı, KDV, para birimi, fiş bilgileri, yazıcı

---

## 5. Kart Sistemi (Faz 2 — sonra eklenecek)

- 5.1 — Personel kartı okutarak **giriş/çıkış** (puantaj otomatik dolar)
- 5.2 — Kart okuyucu donanımı: **Mustafa ile görüşülecek** (fiyat), kartları ustalar basıp kargoyla yollayacak
- 5.3 — Ustaların kendi arayüzü ile bu programın **birleştirilmesi** → tek panelden kontrol
- 5.4 — Bunun için sistemde şimdiden `personel.kart_no` alanı + dışarıdan giriş/çıkış kaydı alabilecek bir **API ucu** bırakılacak (sonradan söküp takmak zor olmasın)

---

## 6. Teknik / Mimari

- 6.1 — **Kritik fark:** Başa Tatlı tek cihazda `localStorage` ile çalışıyordu. Burada iPad + kasa cihazı **aynı veriyi anlık paylaşacak** → **merkezi veritabanı + sunucu şart**. Bu, projenin en önemli mimari kararı.
- 6.2 — **Karar: Bulut sunucu + kasada offline yedek mod.**
  Sebep: personel **kendi telefonundan** stok düşecek, sahibi **evden** finansallara bakacak → yerel sunucu bunlara cevap veremez (telefon kafe WiFi'ında değilse ulaşamaz).
  Riski kapatan kısım: iki kasa cihazı **offline da satış yapmaya devam eder**, veriyi kendinde tutar, internet gelince otomatik senkronlar. Yani internet gitse bile kafe ve mağaza durmaz.
- 6.3 — **iPad tarafı:** tarayıcıdan açılan web uygulaması (PWA — ana ekrana eklenebilir, App Store gerekmez)
- 6.4 — **Kasa tarafı:** mevcut Electron `.exe` paketi (Windows), termal yazıcı + barkod okuyucu bağlanır
- 6.5 — Stack: React 18 + TypeScript + Vite (mevcut `D:\kafe` iskeleti korunur), backend Node + SQLite
- 6.6 — Dokunmatik öncelikli arayüz: büyük butonlar, az yazı, hızlı sipariş
- 6.7 — Otomatik yedekleme + veri geri yükleme
- 6.8 — Türkçe arayüz (mevcut i18n yapısı duruyor, gerekirse Arapça da açılabilir)

---

## 7. Verilen Kararlar

- ✅ Mağaza **ayrı cihaz**, kafe **ayrı cihaz**. Her ikisinde de POS + ödeme + termal fiş var.
- ✅ Stoklar **ayrı**: mutfak stoğu kafe cihazında, mağaza stoğu mağaza cihazında.
- ✅ Personel giriş/çıkış **aşağı katta, kendi hesabından**.
- ✅ Tek sistem / tek veritabanı: Admin her ikisini tek panelden görür.

- ✅ Mağaza cihazı = **ikinci Windows kasa** (barkod okuyucu + fiş yazıcısı rahat bağlanır).
- ✅ Mutfak stok düşümü **elle**, personelin **iPad'inden veya kendi telefonundan**.

## 7.B Kararlar (11 Ağustos 2026'da verildi)

Bunlar açık sorulardı; sistem beklemesin diye aşağıdaki gibi karara bağlandı.
Aksi istenirse değişebilir — hangisinin ne kadar iş olduğu her maddede yazıyor.

1. **Mutfağa fiş basılmaz, ekran konur.** Mutfak ekranı hazır: sipariş anında
   düşer, bekleme süresi sayacı işler, hazır olunca garsona bildirilir. Yazıcı
   kâğıt, kartuş ve arıza demek; ayrıca basılan fiş beklerken sıradaki değişikliği
   göstermez. *Sonradan yazıcı istenirse: mutfağa ayrı bir termal yazıcı eklenir,
   ÖKC'ye dokunulmaz (~1 gün iş).*
2. **Cihaz sayısı: 2 kasa + 2 garson tableti + 1 mutfak ekranı + 1 yönetim.**
   Mini PC switch'e **kabloyla** bağlanır ve sabit IP alır; tabletler 5 GHz WiFi
   kullanır; misafir WiFi'ı ayrı SSID olur. Yazarkasa da sabit IP almalı —
   IP değişirse fiş kesilemez. Ayrıntı: `infra/KURULUM.md`.
3. **Maaşlar sistemde tutulur, yalnızca Admin görür.** Ayrı bir kilit
   gerekmiyor: `STAFF_SALARY_VIEW` ve `REPORT_FINANCE` yalnızca Admin rolünde ve
   yalnızca yönetim panelinde açık. Müdürün görmesi istenirse Ayarlar'daki
   `managerCanSeeFinance` açılır.
4. ~~Mevcut `D:\kafe` üzerine mi geliştirilsin?~~ **Sıfırdan kuruldu** (10 Ağustos 2026).
5. **Kart ödemesi şimdilik elle.** Tutar banka POS'una elle girilir, programda
   "Kart" işaretlenir; mali fiş yine sistemden kesilir. Sebep: ÖKC markası
   belli değilken ödeme tetikleme yazılamaz. *Cihaz gelince: GMP-3 üzerinden
   tutar cihaza gönderilir, kasiyer tutarı ikinci kez yazmaz (~2-3 gün iş).*

---

## 8. Önerilen Yapım Sırası

| Faz | İçerik | Neden önce |
|-----|--------|-----------|
| **1** | Veritabanı + sunucu + roller/PIN girişi | Her şey bunun üstüne binecek |
| **2** | Masa + sipariş + adisyon + ödeme + fiş (iPad ↔ kasa canlı) | İşin can damarı, günlük kullanılacak |
| **3** | Mutfak stoğu: kalem tanımı, kullanım girişi, mal kabul, gün sonu kalan | İkinci en acil ihtiyaç |
| **4** | Mağaza stoğu: varyant, barkod, satış, iade | Ayrı akış, POS oturduktan sonra |
| **5** | Personel + puantaj | Elle giriş yeter, kart sonra |
| **6** | Admin finans paneli: kasa, gider, kâr/zarar, raporlar | Veri birikince anlamlı olur |
| **7** | Kart sistemi entegrasyonu | Donanım gelince |
