# DENOOR — Kafe + Mağaza Yönetim Sistemi

Alt katta kafe/pastane, üst katta çocuk giyim mağazası. İki ayrı kasa, ayrı stok,
tek veritabanı, tek yönetim paneli. Yeni nesil yazarkasa (ÖKC) entegrasyonu ile
mali fiş; internet kesilse bile kafede çalışmaya devam eder.

> Müşteriye gösterilen ilk demo `demo/` klasöründe duruyor ve hâlâ çalışıyor
> (`npm run demo`). Bu depo artık onun yerine geçecek **gerçek sistemi** içerir.

## Kurulum (geliştirme)

```bash
cp .env.example .env      # ayarları düzenleyin (JWT_SECRET mutlaka değiştirin)
npm install
npm run db:up             # Postgres'i Docker'da başlatır (port 5433)
npm run build             # ortak paketler + sunucu
npm run db:migrate        # tabloları oluşturur
npm run db:seed           # menü, masa, personel, mağaza ürünleri
npm run dev               # sunucu + arayüz
```

Sunucu: `http://localhost:5180/api` · Sağlık kontrolü: `GET /api/health`

### Giriş bilgileri (seed)

| Cihaz | Eşleştirme kodu |
|-------|-----------------|
| Kafe Kasası | `KAFE01` |
| Mağaza Kasası | `MAGAZA01` |
| Garson Tableti | `TABLET01` |
| Mutfak Telefonu | `MUTFAK01` |
| Yönetim Paneli | `YONETIM01` |

Her kod **10 cihaz** bağlayabilir; hak bitince kod düşer. Bu sayıyı yönetim
paneli → Cihazlar ekranından cihaz eklerken ya da yeni kod verirken
değiştirebilirsiniz (1–50). Aynı kodla bağlanan ikinci cihaz kendi kaydını alır
("Garson Tableti 2" gibi), böylece ilki düşmez ve raporda ayrı görünür.

PIN'ler: Serkan `1111` (Admin) · Kerem `2222` (Müdür) · Ahmet `3333` ·
Mehmet `4444` · Ayşe `5555` (Personel)

**DENOOR ekibinin paneli** (bütün kafeler, abonelikler): `http://localhost:5180/platform`
— `yonetim@denoor.local` / `denoor-degistir`. Üretimde `SEED_PLATFORM_PASSWORD`
ile mutlaka değiştirin; bu hesap tek kafeyi değil **hepsini** açar.

### Kafedeki kurulum

Mini PC'ye kurulum, ağ ve cihaz ayarları `infra/KURULUM.md` içinde adım adım
anlatılır. Kısaca:

```bash
docker compose --env-file .env -f infra/docker-compose.prod.yml up -d --build
```

Tek imaj hem sunucuyu hem arayüzü taşır; kasalar `http://<mini-pc-ip>:5180`
adresine bağlanır, ayrıca web sunucusu kurmak gerekmez.

### Uzaktan erişim

Sahibi evden mutfak stoğuna, kasaya ve günün cirosuna bakabilsin diye
sunucuyu buluta taşımaya gerek yok. Mini PC yerinde kalır, üstüne Cloudflare
Tunnel açılır: modemde port açılmaz, sabit IP gerekmez, internet kesilirse
yalnızca uzaktan bakış durur — kafe çalışmaya devam eder.

```bash
docker compose --env-file .env -f infra/docker-compose.prod.yml --profile uzak up -d
```

Adım adım kurulum ve **zorunlu güvenlik adımı** (Cloudflare Access):
`infra/UZAKTAN-ERISIM.md`.

## Kafede kurulum (tek tıkla)

Kafedeki bilgisayarda **`KUR.bat`** çift tıklanır. Yaptığı iş: Docker'ı kontrol
eder, `.env` yoksa üretir ve **şifreleri rastgele doldurur**, imajı derler,
veritabanı ile sunucuyu ayağa kaldırır, veritabanı boşsa başlangıç verisini
yükler ve kasaların bağlanacağı ağ adresini ekrana yazar.

Yedek şifreleme parolası kurulum sırasında bir kez ekranda gösterilir —
**kaybolursa yedekler bir daha açılamaz**, o yüzden makine dışında bir yere de
yazın.

Kasa, tablet ve mutfak cihazlarında ise **`KASA.bat`** çalıştırılır: sunucunun
adresini bir kez sorar, sonra tarayıcıyı tam ekran (kiosk) açar — adres çubuğu
ve sekmeler görünmez, personel yanlışlıkla başka yere gidemez. Masaüstüne
kısayol yapıp personele bırakabilirsiniz.

Kasa bilgisayarlarına **program kurulmaz**: ekranın tamamı sunucudan gelir.
Bu yüzden güncelleme tek yerden yapılır, cihazlara tek tek gidilmez.

Ayrıntılı saha kurulumu (ağ, sabit IP, yazarkasa, yedek): `infra/KURULUM.md`.

## Yapı

```
apps/
  api/         NestJS sunucu — POS, yazarkasa, stok, puantaj, finans, yedek
  pos/         React arayüz (kasa, tablet, mutfak, yönetim + /platform paneli)
packages/
  shared/      para/KDV hesabı, yetki matrisi, ortak tipler
  okc/         yazarkasa sürücüsü (GMP-3, TCP, sahte cihaz)
infra/         docker-compose (geliştirme + üretim), Dockerfile, KURULUM.md
demo/          müşteriye gösterilen ilk demo (dokunulmadı)
```

## Çok kafeli çalışma ve abonelik

Tek sunucu (VPS) birden çok kafeye hizmet eder. Her kafe bir **işletme**dir
(`Tenant`) ve verisi diğerlerinden tamamen ayrıdır.

**İşletme sınırı tek yerden uygulanır.** 30'dan fazla tabloya elle
`where: { tenantId }` yazmak yerine sınır sorgu katmanında durur
(`apps/api/src/prisma/tenant.extension.ts`): okuma filtrelenir, yazma
işaretlenir, bağlam yoksa sorgu hata verir — sessizce bütün kafelere açılmaz.
İç içe yazmalar (adisyon + satırları) dahil kapsanır. Ham SQL bu korumanın
dışındadır ve orada `tenantId` elle yazılır.

**DENOOR ekibinin paneli** `/platform` adresindedir ve kafe arayüzünden
ayrıdır: PIN değil e‑posta + parola ile girilir, kasa anahtarı bu paneli açamaz.
Panelde bütün kafeler tek tabloda görünür — bugünün cirosu, düne ve 7 gün
ortalamasına göre eğilim, açık adisyon, kritik stok, son görülme ve abonelik
bitiş tarihi. Liste "önce ilgi bekleyenler" sırasıyla gelir: tahsilat, bugün
hiç satış yapmamış kafeler, süresi dolmak üzere olan abonelikler.

**Abonelik takvimle işler.** Deneme süresi biten `PAST_DUE` olur, ödeme
`graceDays` boyunca yapılmazsa `SUSPENDED` olur. Kilitli işletme **yeni satış
yapamaz** ama geçmiş raporlarını, gün sonunu ve yedeğini görmeye devam eder —
amaç müşteriyi verisinden etmek değil, yeni satışı durdurmaktır. Ödeme
gecikmesi kasa ekranının üstünde de görünür; kimse habersiz kilitlenmez.

**100 kafenin paneli hızlı açılır** çünkü geçmiş günler gece 03:15'te bir kez
hesaplanıp `TenantMetricDaily` tablosuna yazılır; panel milyonlarca adisyon
satırını değil işletme başına tek satırı okur. Yalnızca *bugün* canlı sorgulanır.

## Birimler: bir işletmenin birden çok satış noktası

Bir müşterinin alt katta kafesi, üst katta mağazası olabilir; ya da üç ayrı
AVM'de üç mağazası. Her biri bir **birim**dir (`Outlet`).

**Birime ait olan:** kasa/vardiya, satış, masa, cihaz ve **stok**.
**İşletme geneli olan:** menü, ürün tanımları, personel, ayarlar.

Böylece "Latte" bir kez tanımlanır ve her birimde satılır, ama sütü her birimde
ayrı sayılır — iki mağazanın deposu birbirine karışmaz. Miktarlar ürünün
kendisinde değil, `IngredientStock` / `VariantStock` tablolarında birim başına
durur.

Birim ekleme/kapatma hem işletmenin kendi panelinden hem DENOOR panelinden
yapılır. Kapatılan birim **silinmez**: geçmiş satışları, fişleri ve raporları
yerinde kalır, yalnızca cihazlarından giriş yapılamaz.

## Çevrimdışı çalışma

İnternet kesildiğinde kasa durmaz:

- **Okuma** (menü, masa planı, ürünler) cihazdaki önbellekten gelir
- **Yazma** (sipariş, ödeme, stok düşümü) cihazda kuyruğa alınır
- Bağlantı gelince kuyruk **sırayla** gönderilir; ekranın üstünde kaç işlem
  beklediği ve listesi görünür

Bu yapıyı güvenli kılan şey sunucudaki **tekrar koruması**: bağlantı cevap
gelmeden koparsa satışın geçip geçmediği cihazdan bilinemez, kuyruk işlemi
yeniden gönderir. Her yazma isteği bir işlem numarası (`x-client-ref`) taşır ve
sunucu aynı numarayı **ikinci kez işlemez** — ilk cevabı geri verir
(`apps/api/src/common/idempotency.interceptor.ts`). Numara işletme içine
kapalıdır; başka bir işletmenin cevabı hiçbir koşulda dönmez.

Sıra korunur: "adisyon aç" gitmeden "adisyona kalem ekle" gönderilmez. Sunucuya
ulaşıp reddedilen bir işlem kuyruktan düşer ve günlüğe yazılır; arkasındaki
satışları sonsuza dek kilitlemez.

> **Yazarkasa uyarısı:** ÖKC ve termal yazıcı kafedeki yerel ağdadır. Sunucu
> VPS'e taşındığında bunlara doğrudan ulaşamaz; kafede çalışan köprü gerekir.
> Ayrıntı: `infra/KURULUM.md`.

## Tasarımın üç taşıyıcı kararı

**1. Para tek yerden hesaplanır.** Bütün tutarlar kuruş cinsinden tam sayıdır ve
tek bir fonksiyondan (`packages/shared/pricing.ts`) geçer. Kasa ekranı, yazarkasa
fişi ve raporlar bu yüzden aynı sayıyı gösterir. Adisyon iskontosu satırlara
kuruşu kuruşuna dağıtılır; satır toplamı daima adisyon toplamına eşittir.

**2. Yetki = rol ∩ cihaz.** Kim olduğunuz kadar nerede olduğunuz da belirler.
Garson tabletinde kasa yoktur, bu yüzden **admin bile** o cihazdan ödeme alamaz.
Kural `packages/shared/permissions.ts` içinde tek yerde durur; arayüzdeki "buton
görünmesin" ile sunucudaki "isteği reddet" mantığı ayrışamaz.

**3. Çift mali fiş kesilmez.** Yazarkasa cevap vermezse fişin basılıp
basılmadığı *bilinmez*. Sistem bu durumda satışı tekrar göndermez; cihaza "bu
referansla belge kestin mi?" diye sorar (`recover`). Sunucu çökse bile açılışta
askıda kalan belgeler ilk iş olarak çözülür.

## Yazarkasa (ÖKC)

`OKC_DRIVER` ayarı belirler:

- `mock` — cihaz yokken her şey çalışır, **basılan fiş mali değildir**.
  Fiş numarası, Z sayacı, kâğıt bitti/cevapsız kalma senaryoları taklit edilir;
  böylece kurtarma mantığı cihaz olmadan da gerçekten test edilir.
- `gmp3-tcp` — Ethernet/WiFi ile bağlı GMP-3 yazarkasa (`OKC_HOST`, `OKC_PORT`).

Cihaz markası seçildiğinde değişecek tek yer `packages/okc/src/protocol/`
altındaki kodlayıcıdır; POS kodu, ödeme akışı ve arayüz aynen kalır.

Yazarkasa çevrimdışıyken (`allowOfflineSales` ayarı açıksa) tahsilat alınır,
belge "fişi bekliyor" olarak işaretlenir ve yönetim panelinde listelenir.

## Yedekleme

Her gece (varsayılan 03:00) veritabanının tamamı alınır. `pg_dump` çıktısı
**diske düz yazılmadan** AES-256-GCM ile şifrelenir, `infra/backups/` altına
düşer ve S3 uyumlu bir depo (Backblaze B2, Wasabi, AWS) tanımlıysa oraya
yüklenir. Eski yedekler `BACKUP_RETENTION_DAYS` sonunda silinir.

İnternet kesikken de yedek alınır; yalnızca buluta çıkışı gecikir ve bu durum
**Yönetim > Yedek** ekranında görünür. Aynı ekrandan elle yedek de alınır.

```bash
npm run backup:restore                      # yedekleri listeler
npm run backup:restore -- <dosya> --yes     # geri yükler (üzerine yazar)
```

> Şifreleme parolası (`BACKUP_PASSPHRASE`) kaybolursa yedekler açılamaz.
> Kurulumdan sonra bir kez geri yükleme denemesi yapın; denenmemiş yedek,
> yedek sayılmaz.

## Testler

```bash
npm test                                  # birim testleri (para, yetki, protokol, ayar, yedek)
node apps/api/scripts/smoke.mjs           # uçtan uca: bir günün tamamı
```

Yedekleme testi sahte bir `pg_dump` süreci çalıştırır: çıktının şifrelenip
diske yazıldığını, geri açıldığında aynı veriyi verdiğini, hata halinde yarım
dosya bırakmadığını ve eski yedeklerin silindiğini gerçekten dener.

Duman testi gerçek sunucuya gerçek istekler atar: cihaz eşleştirme → giriş →
kasa açılışı → sipariş → mutfak → reçeteden stok düşümü → iskonto → ödeme →
mali fiş → mağaza satışı → iade → puantaj → gider → gün sonu (Z raporu).

## Durum

Tamamlanan: veri modeli, kimlik/cihaz/yetki, adisyon ve canlı senkron,
ödeme + ÖKC + kasa/gün sonu, mutfak ve mağaza stoğu, puantaj, gider, raporlar,
web arayüzü (kasa, tablet, mutfak, mağaza, yönetim), kâr/zarar ve mali belge
ekranları, işlem günlüğü, gece yedeği + bulut, mini PC kurulumu.

Sırada:

1. **Gerçek yazarkasa.** Marka/model seçilince `packages/okc/src/protocol/`
   altındaki kodlayıcı cihazın dokümanına göre yazılır ve `OKC_DRIVER=gmp3-tcp`
   yapılır. O güne kadar basılan fişler mali değildir.
2. **Kart ödemesinin cihazdan tetiklenmesi** (şimdilik tutar banka POS'una elle
   giriliyor — bkz. `PROJE-LISTESI.md` §7.B).
3. **Müşteri kartı / sadakat** (Faz 2, donanım gelince).
4. **POS'ta çevrimdışı kuyruk** — bugün yok. Kasa sunucuya ulaşamazsa satış
   alamaz; mini PC aynı binada olduğu için sorun değil, ama ikinci bir şube
   ya da bulut sunucu gündeme gelirse önce bu yazılmalı.
