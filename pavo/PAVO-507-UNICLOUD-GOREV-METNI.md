# PAVO 507 UniCloud Entegrasyonu — Orvia Uygulama Görevi

Bu metin `D:\Projects\DENOOR` kökünde çalışan Claude Code içindir. Önceki genel görev metninin (REST/Intent/UniCloud hepsi bir arada) Orvia'ya göre düzeltilmiş hâlidir.

---

## 0. Bağlam (sabit, tekrar tartışma)

- **Ürün:** Orvia — çok kiracılı (multi-tenant) kafe/mağaza POS SaaS'ı. İlk müşteri DENOOR.
- **Yığın:** NestJS API (`apps/api`), Prisma, PostgreSQL, VPS üzerinde tek sunucu; kasa `apps/pos` (web + Electron exe). Mevcut ÖKC modülü: `apps/api/src/okc/`. Şifreleme yardımcısı: `apps/api/src/common/crypto.ts`.
- **Seçilen yöntem: UniCloud.** Sunucu (VPS) internet üzerinden farklı kafelerdeki POS cihazlarına istek gönderir. REST (aynı LAN şartı) ve Intent (cihaz içi Android uygulaması) bu mimariye uymaz; **o protokollerin kurallarını (TransactionHandle, TransactionSequence, port 4567/4568, hata 71–74, RequestTime ±30 sn) uygulama.** Eski Cloud'u da uygulama.
- **Resmî doküman yerel kopyası:** `PAVO/docs/pavo-docs-1.md`, `-2.md`, `-3.md` (GitBook `llms-full.txt` dökümü, 22 Eki 2026). Kod yazarken buradan teyit et; çelişki varsa raporla, finansal davranışı tahminle kodlama. Canlı doküman: https://docs.pavopay.dev/oxRiNhIduimkF6hnXo2L/ (erişim için `?visitor.project=b6af9e2d-ed04-436b-baeb-02dbc3d5ba74` çerezi gerekir).

İlgili doküman bölümleri (başlıkla ara):
`# Cloud - UniCloud(Yeni Cloud) Entegrasyonu`, `# Müşteri Entegrasyon Rehberi`, `# Ödeme Talebi Gönderme`, `# POS Cihazı Davranışı`, `# API Referansı`, `# Cloud Web Servisleri` (PairingRequest, CheckPairing, PaymentLinkRequest, CheckLinkRequest, CancelLinkRequest, UpdatePaymentLinkRequest), `# UniCloud Web Servisleri`, `# TerminalApiKey`, `# Cloud'dan UniCloud'a Geçiş`, `# Cloud - UniCloud Methodlar` (CompleteSale, CancelSale, PartialReturn…), `# Referans Bilgiler`, `# Hata Kodları`, `# Sıkça Sorulan Sorular`.

## 1. Protokol özeti (dokümandan)

**Base URL:** UniCloud `https://unicloud.overtech.com.tr/api/` (geçiş sayfasında demo ve prod aynı gösteriliyor — Pavo'dan teyit iste). Eski Cloud demo: `https://overpaywsdemo.overtech.com.tr/api/`. URL yapılandırmadan gelsin.

**Kimlik doğrulama (çift aşamalı):**
1. `POST ApiAuthentication/Authenticate` — body `{ appToken, apiKey }` → `{ result, accessToken }`.
2. `POST Merchant/TerminalApiKey/CreateTerminalApikeyForUniCloud` — `Bearer accessToken`, body `{ MerchantUid, SerialNo }` → `{ Success, Message, Data: terminalApiKey }`. Key **cihaza özeldir**.
3. Belge farklı anlatıyor: bir sayfa `terminalApiKey`'i doğrudan Bearer olarak kullanır, diğeri `appToken + terminalApiKey` ile tekrar Authenticate edip `accessToken_2` alır. **İkisini de destekleyecek şekilde soyutla, demo ortamda dene, Pavo'dan teyit iste.**
4. Token süresi belgelenmemiş: 401'de bir kez yenile ve tekrar dene; sonsuz döngü yok.
- Yardımcı: `GET Merchant/TerminalApiKey/FindMerchant?serialNumber=` (seri no → işyeri).

**Eşleştirme (cihaz başına tek sefer, UniCloud'da yeniden yapılmalı):**
- `PairingRequest` `{ SourceFingerPrint, TargetSerialNo, ApplicationName, SourceReference }` → `Data.Id`, `PairingCode`, `IsApproved=false`.
- Kasiyer POS ekranında onaylar; `CheckPairing { PairingId, TargetSerialNo }` ile `IsApproved=true` olana kadar sorgula.

**Satış / iptal:**
- `CreateLinkRequest` (UniCloud adı; Cloud'da `PaymentLinkRequest`, gövde aynı):
  `LinkType: "P"`, `RequestedMethod: "P"` (satış) | `"C"` (iptal/iade), `SourceFingerPrint`, `SourceTerminalReference` (kasa adı), `PaymentLinkReference` (**bizim idempotency anahtarımız**), `TargetSerialNo`, `PaymentAmount`, `CurrencyCode: "TRY"`, `ApplicationName`, `PushNow`, `Request: { Sale: {...} }`.
  Yanıt: `Data.Id` (= PaymentLinkId), `Data.StatusId`.
- `CheckLinkRequest { PaymentLinkId | PaymentLinkReference }` → `Data.StatusId`, `Data.Request` (string), `Data.Response` (POS'un ham JSON yanıtı, **string** — içinde `HasError`, `ErrorCode`, `Message`, `Data.SaleNumber` …), `ResponseTime`.
  Not: "Hızlı Başlangıç" örneği bu yanıtı düz `{HasError, Data.SaleNumber}` olarak gösteriyor — **iki biçimi de parse et**, demo ortamda gerçek biçimi doğrula.
- `CancelLinkRequest { PaymentLinkId | PaymentLinkReference }`: henüz cihazda işlenmemiş talebi **kuyruktan kaldırır** (mali iptal değildir).
- `UpdatePaymentLinkRequest`: bekleyen talebi günceller (MVP'de kullanma).
- Mali iptal: yeni `CreateLinkRequest` + `RequestedMethod: "C"` + `IntegrationSaleType: 0` + `SaleNumber`. Kısmi iade: `IntegrationSaleType: 6` + `RelatedSaleNumber`.

**Cihaz davranışı:** FIFO kuyruk, 10 sn'de bir kontrol; cihaz ana ekranda, boşta ve oturum açık değilse talep bekler. İnternet yoksa işlem yok. UniCloud kesintide işlemi kaldığı yerden sürdürür, aynı PaymentLinkId'nin tekrar tamamlanmasını 30 sn cooldown ile engeller.

**Sale doğrulamaları (dokümandan):** `Request.Sale` yoksa 175; `AddedSaleItems` boşsa 28; `PaymentAmount == Sale.TotalPrice` ve kalem toplamı `== GrossPrice` olmalı; `IntegrationSaleType: 5` (RestaurantSale) var — kafe için 1 (CompleteSale) mi 5 mi kullanılacağını Pavo'ya sor; teyide kadar 1.

**Bilinmeyenler:** PaymentLink `StatusId` değer tablosu belgelenmemiş (Referans Bilgiler'deki 1–16 tablosu **satış** durumudur, link durumu değil); `ReturnUrl`/callback sözleşmesi belirsiz. Bu yüzden **sonuç takibi polling ile** yapılır; callback ileride eklenebilir.

## 2. Çok kiracılı yapı ve gizli bilgiler

- **Ortam değişkeni (platform geneli, tek değer):** `PAVO_ENABLED=false`, `PAVO_BASE_URL`, `PAVO_APP_TOKEN`, `PAVO_API_KEY`, `PAVO_REFERER_APP`, `PAVO_APPLICATION_NAME`, `PAVO_SOURCE_FINGERPRINT`. `.env.example`'a boş ekle; gerçek değer commit etme.
- **Veritabanı (tenant/cihaz başına):** yeni `PavoTerminal` modeli — `tenantId`, `merchantUid`, `serialNo` (unique), `label` (kasa adı → `SourceTerminalReference`), `terminalApiKey` (**`crypto.ts` ile şifreli**), `pairingId`, `pairingStatus`, `isActive`, `lastSeenAt`. Bir tenant'ın birden fazla cihazı olabilir.
- `RefererAppVersion` gerçek uygulama sürümünden gelsin (package.json), sabit değer yazma.
- Token/anahtar/TCKN/VKN/base64 fiş içeriği log'a, API yanıtına ve UI'a çıkmasın; log filtresi yaz ve test et.
- Tüm sorgular tenant izolasyonuna uysun (mevcut guard/servis desenleri).

## 3. Kalıcı işlem kaydı ve durum makinesi

Yeni `PavoTransaction` modeli (mevcut sipariş/ödeme modeline bağlı, paralel domain kurma):
`id`, `tenantId`, `terminalId`, `orderId`/`paymentId`, `kind` (`sale` | `cancel` | `refund`), `paymentLinkReference` (**unique**, sipariş başına bir kez üretilir, ağ hatasında yenilenmez), `paymentLinkId`, `linkStatusId`, `status`, `saleNumber`, `amount` (Decimal), `errorCode`, `errorSummary` (redakte), `attempts`, `requestHash`, `createdAt/updatedAt/lastCheckedAt`.

Durumlar: `created → sent → awaiting_device → completed | failed | withdrawn`, belirsizlik için `unknown`.
- `CreateLinkRequest` zaman aşımı/bağlantı kopması → `unknown`; **yeni istek gönderme**, önce `CheckLinkRequest(PaymentLinkReference)` ile uzlaştır.
- Uzlaştırma kaydı bulamazsa aynı `PaymentLinkReference` ile yeniden gönder (Pavo'nun bu referansla tekrarı nasıl ele aldığını demo ortamda test et).
- `Response` geldi ve `HasError=false` → `completed`, `saleNumber` kaydet, siparişi/ödemeyi idempotent kapat (tek transaction).
- `HasError=true` → `failed`, kodu kaydet; sipariş açık kalır, kasiyer tekrar deneyebilir (yeni deneme = yeni `PaymentLinkReference`, ama yalnız önceki kesin `failed`/`withdrawn` ise).
- Kasiyer "vazgeç" derse ve cihaz henüz almadıysa `CancelLinkRequest` → `withdrawn`.
- Arka plan işi (mevcut zamanlayıcı yapısı neyse o): `sent/awaiting_device/unknown` kayıtlarını artan aralıklarla (örn. 3s→5s→10s, üst sınır ~30s) sorgula; API yeniden başlarken bunları yeniden yükle; X dakika sonra `unknown` olarak kasiyere/yöneticiye göster.
- Mükerrer tıklama üç seviyede engellensin: UI butonu, servis (aynı siparişe açık işlem varsa reddet), DB unique.
- Terminal başına aynı anda tek açık işlem (cihaz zaten sıralı işliyor; bizde de terminal bazlı kilit/kontrol).
- Para: Prisma `Decimal`; Pavo'ya giden sayıya dönüşüm tek yerde, 2 hane yuvarlama testli.

## 4. Sale eşlemesi (MVP)

- `IntegrationSaleType: 1`, `RefererApp`, `RefererAppVersion`, `GrossPrice`, `TotalPrice`, `AddedSaleItems[]` (`Name`, `ItemQuantity`, `UnitPriceAmount`, `TotalPriceAmount`, `TaxGroupCode`, `UnitCode` vb. — zorunluluk ve kodları `# Sale` / `# Referans Bilgiler` bölümünden doğrula; KDV kodu eşlemesi yapılandırılabilir olsun, `KDV20/KDV10/KDV1` teyit edilsin).
- Ödeme aracı MVP'de **POS ekranında kasiyer seçer** (`PaymentInformations` gönderme). Parçalı ödeme/cari sonraki aşama.
- İndirimler: mevcut sipariş indirim modelini `PriceEffect` ile eşle; emin değilsen MVP'de indirimi kalem fiyatına yansıt ve bunu planda yaz.
- Müşteri bilgisi gerekiyorsa `AskCustomer: true` (POS sorar); `CustomerParty` göndermek sonraki aşama. Tutar eşiği (dokümanda 12.000 TL) yapılandırmadan gelsin.

## 5. Kapsam ve aşamalar

**Aşama 1 (MVP — şimdi):**
1. `docs/pavo-unicloud-plan.md`: ilgili dosyalar, alan eşlemesi, migration, durum makinesi, açık sorular.
2. `PavoClient` (HTTP + çift aşamalı auth + token önbellek/yenileme) — yalnız `apps/api/src/okc/` altında veya yanında, mevcut ÖKC arayüzünü genişleterek.
3. Prisma: `PavoTerminal`, `PavoTransaction` + migration. (Canlıya migration notu: `update-live` migration taşımaz; yedek → kopyala → `migrate status` → deploy.)
4. Platform paneli (`/platform`): tenant'a Pavo cihazı ekle (merchantUid, seri no, etiket) → terminalApiKey üret → eşleştirme başlat → PairingCode göster → onay durumunu izle.
5. Kasa: ödeme ekranında "Pavo'ya gönder" → "Cihazda ödeme bekleniyor…" ekranı (iptal butonu ile) → sonuç. Hatalar anlaşılır Türkçe mesajla.
6. Uzlaştırma işi + yeniden başlatmada toparlama.
7. Mali iptal (`IntegrationSaleType: 0`, yönetici yetkisi).
8. Fake Pavo sunucusu (deterministik) ve testler: auth + 401 yenileme; eşleştirme; normal satış; zaman aşımı → `unknown` → uzlaştırma başarı; kesin hata; çift tıklama; vazgeçme (`CancelLinkRequest`); yeniden başlatmada toparlama; iki `Response` biçiminin parse'ı; tutar tutarlılığı (175/28 öncesi yerel doğrulama); log redaksiyonu; tenant izolasyonu.

**Aşama 2 (sonra):** kısmi iade (`6`), parçalı/belirlenmiş ödeme aracı, `CustomerParty`, callback (`ReturnUrl`), askıda satış, `RestaurantSale` (teyide göre).

Kapsam dışı: REST, Intent, eski Cloud, PavoPayWs, serbest gider pusulası, kuyum/avans/tahsilat türleri.

## 6. Hata davranışı

`# API Referansı` (Cloud müşteri rehberi) ve `# Hata Kodları` tablolarından kodları çıkar; en az şunları ayrı ele al: cihaz meşgul / cihaz hazır değil (bekle, kasiyere "POS meşgul/oturum açın" göster), 175/28 (geliştirici hatası; yerelde önceden doğrula), 401/yetki (token yenile), iptal hatası (4), bilinmeyen kod (genel mesaj + kodu kaydet). Her hatayı retry etme; retry edilebilirlik sınıfla belirlensin. Destek görünümünde: seri no, zaman, PaymentLinkReference, PaymentLinkId, Pavo hata kodu.

## 7. Pavo'ya sorulacaklar (`docs/pavo-acik-sorular.md`)

1. UniCloud demo ve prod base URL'leri (dokümanda aynı görünüyor).
2. PaymentLink çağrılarında Bearer olarak `terminalApiKey` mi, `appToken+terminalApiKey` ile alınan ikinci `accessToken` mı kullanılmalı? Token süreleri?
3. PaymentLink `StatusId` değer tablosu (InProgress / ReadyToSend vb. sayısal karşılıkları).
4. `CheckLinkRequest` yanıtının kesin biçimi (`Data.Response` string mi, düz `Data.SaleNumber` mı).
5. Aynı `PaymentLinkReference` ile tekrar `CreateLinkRequest` gönderilirse davranış (idempotent mi, hata mı?).
6. `ReturnUrl`/callback sözleşmesi ve imza doğrulaması.
7. Kafe için `IntegrationSaleType` 1 mi 5 (RestaurantSale) mi?
8. `SourceFingerPrint` ne olmalı (uygulama başına sabit mi, terminal başına mı)?
9. `RefererApp` için onaylanacak ticari ad ("Orvia").
10. Test cihazı seri no, test `merchantUid`, `appToken`/`apiKey`.
11. KDV/birim kodlarının güncel listesi (KDV20/KDV10/KDV1, C62).
12. Kontrol listesi Excel'inin güncel hâli ve kabul test senaryoları.

## 8. Tamamlanma ölçütü

- Fake sunucuyla tüm Aşama 1 testleri geçiyor; mevcut testler, lint, typecheck ve build temiz (sonuçları raporla).
- Demo ortamında yapılabilen adımlar (auth, gerekirse terminal key) denenmiş ya da neden denenemediği yazılmış.
- Gerçek cihaz gerektiren testler ayrı işaretli ve nasıl çalıştırılacağı belgeli.
- Secret commit edilmemiş; loglarda hassas veri yok.
- Pavo teyidi gereken hiçbir şey "tamam" sayılmamış; açık sorular listesi güncel.

Önce plan dosyasını yaz, sonra küçük adımlarla uygula. Sonunda değişen dosyaları, çalışan komutları, test sonuçlarını ve kalan dış bağımlılıkları kısa raporla.
