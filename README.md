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

PIN'ler: Serkan `1111` (Admin) · Kerem `2222` (Müdür) · Ahmet `3333` ·
Mehmet `4444` · Ayşe `5555` (Personel)

### Kafedeki kurulum

Mini PC'ye kurulum, ağ ve cihaz ayarları `infra/KURULUM.md` içinde adım adım
anlatılır. Kısaca:

```bash
docker compose --env-file .env -f infra/docker-compose.prod.yml up -d --build
```

Tek imaj hem sunucuyu hem arayüzü taşır; kasalar `http://<mini-pc-ip>:5180`
adresine bağlanır, ayrıca web sunucusu kurmak gerekmez.

## Yapı

```
apps/
  api/         NestJS sunucu — POS, yazarkasa, stok, puantaj, finans, yedek
  pos/         React arayüz (kasa, tablet, mutfak, yönetim)
packages/
  shared/      para/KDV hesabı, yetki matrisi, ortak tipler
  okc/         yazarkasa sürücüsü (GMP-3, TCP, sahte cihaz)
infra/         docker-compose (geliştirme + üretim), Dockerfile, KURULUM.md
demo/          müşteriye gösterilen ilk demo (dokunulmadı)
```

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
