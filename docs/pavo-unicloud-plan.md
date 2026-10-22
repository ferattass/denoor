# Pavo 507 — UniCloud entegrasyon planı

Kaynak: `PAVO/docs/pavo-docs-*.md` (resmî doküman dökümü, 22 Eki 2026), görev metni `PAVO/PAVO-507-UNICLOUD-GOREV-METNI.md`.

## Mimari karar

Pavo, mevcut yazarkasa katmanına **yeni bir sürücü** olarak eklenir (`packages/okc/src/drivers/pavo-unicloud-driver.ts`, `OkcDriver` arayüzü). Ödeme akışı (`PaymentsService` → `FiscalDocumentService` → `OkcService`) değişmez.

Gerekçe: çift fiş koruması zaten bu katmanda var — her belge `FiscalDocument.clientRef` ile gider, cevapsızlıkta `recover(clientRef)` sorulur, askıdakiler açılışta `resolvePending()` ile çözülür. Görev metnindeki ayrı `PavoTransaction` modeli bu yapının kopyası olurdu; kurulmadı.

| Orvia | Pavo |
|---|---|
| `FiscalDocument.clientRef` | `pavoReference(clientRef)` → 20 karakterlik sabit özet; hem `PaymentLinkReference` hem `Sale.OrderNo` |
| `okc.sale()` | `CreateLinkRequest` (P, `IntegrationSaleType 1`) + `CheckLinkRequest` yoklaması (3 sn aralık, varsayılan 180 sn) |
| `okc.recover()` | `CheckLinkRequest(PaymentLinkReference)`; cevapsızsa `CancelLinkRequest` ile geri çek → geri çekildiyse "basılmadı", çekilemediyse belirsiz hata |
| `okc.refund()` | `CreateLinkRequest` (C, `IntegrationSaleType 0`, `SaleNumber`) — yalnız tam iptal |
| `OkcReceipt.receiptNo` | `Data.SaleNumber` (iptal/iade bununla yapılır) |
| `OkcReceipt.ekuNo` | `FinancialDocuments[0].InvoiceNo` (e-Arşiv no) |
| `OkcLine` | `AddedSaleItems` (`C62`, `KDV1/10/20`, kuruş → TL tek noktada) |
| `discount` | `Sale.PriceEffect {Type 2, Amount}` |
| `payments` | `mediatorByMethod` tam eşlenmişse `PaymentInformations`, yoksa kasiyer cihazda seçer |
| X/Z raporu, çekmece | cihazdan yapılır (sürücü desteklemez) |

Belirsizlik kuralları: ağ hatası/zaman aşımı/129 (tekrarlanan OrderNo) → `indeterminate`; cihazın kesin hatası (20, 30, 90, 194, 95/96, 218 vb.) → satış yapılmadı. Terminal başına istekler sürücüde sıraya alınır.

## Yapıldı (Aşama 1a)

- `PavoUniCloudDriver` + `pavoReference` + `parseLinkResponse` (iki yanıt biçimini de çözer).
- Çift aşamalı yetki: `Authenticate` → `CreateTerminalApikeyForUniCloud`; `terminalAuth: 'bearer' | 'reauth'` (doküman çelişkisi, bkz. açık sorular). 401'de bir kez yenileme; bearer modunda anahtar yeniden üretilir. Üretilen anahtar `onTerminalApiKey` ile dışarı verilir (şifreli saklamak için).
- `OkcRefundRequest.originalTotal` (kısmi iadeyi ayırt etmek için, isteğe bağlı).
- Sahte Pavo bulutuyla 22 test: yetki, 401, Sale eşlemesi, indirim, yuvarlama, ödeme aracı, tutar doğrulaması, kesin hata, 129, zaman aşımı, kaybolan cevap, kurtarma (bulundu / bilinmiyor / geri çekildi / geri çekilemedi / hata), tam iptal, kısmi iade reddi, sıralama.

## Yapıldı (Aşama 1b — API bağlantısı, 22 Eki 2026)

- **`PavoTerminal`** modeli + migration `20261022120000_pavo_terminal` (birim başına; `serialNo` tekil; anahtar `terminalApiKeyEnc` şifreli).
- **`encryptSecret/decryptSecret`** (`common/crypto.ts`, AES-256-GCM, `v1:` önekli). Anahtar `PAVO_SECRET_KEY`.
- **Env**: `PAVO_ENABLED`, `PAVO_BASE_URL`, `PAVO_APP_TOKEN`, `PAVO_API_KEY`, `PAVO_REFERER_APP(_VERSION)`, `PAVO_SOURCE_FINGERPRINT`, `PAVO_TERMINAL_AUTH`, `PAVO_PAYMENT_TIMEOUT_MS`, `PAVO_SECRET_KEY`. Açıkken token/anahtar zorunlu.
- **`PavoTerminalsService`** (`okc/pavo-terminals.service.ts`): birimin aktif + eşleşmiş cihazını bulur (60 sn önbellek), terminal başına tek sürücü; eşleştirme, durum, pasifleştirme.
- **`OkcService`**: satış/iade/kurtarma/rapor önce Pavo'ya bakar; yoksa eski sürücü/köprü. `isFiscal()` ve `driverName()` artık async ve birime göre.
- **Açılış kurtarması** (`resolvePending`) her belgeyi kendi birimine sorar (Pavo belgesi yanlış cihazda aranmasın).
- **İade**: satışın tamamı → `CancelSale` (0); bir kısmı → `PartialReturn` (6). Satış cevabındaki Pavo satış/kalem `Id`'leri belgeyle saklanır (`OkcReceipt.vendor`); iade tutarı kalemlere sırayla dağıtılır, önceki iadeler düşülür, fazlası buluta gitmeden reddedilir. Cihaz iadeyi zamanında almazsa talep geri çekilir (geri çekilemezse belirsiz hata).
- **Platform**: `GET/POST /platform/tenants/:id/pavo`, `.../:terminalId/pair|check|deactivate` + denetim kaydı. Panelde "Pavo cihazları" bölümü, kod ekranı 5 sn'de bir onayı sorar.
- **Kasa**: Pavo birimde ödeme sırasında "Cihazda ödeme bekleniyor" + geçen süre. (İstemcide zaman aşımı yok; Node 300 sn, Caddy sınırsız → 180 sn yeter.)
- `infra/docker-compose.prod.yml` PAVO_* değişkenlerini konteynere geçiriyor.
- **Uçtan uca**: `apps/api/scripts/pavo-e2e.mjs` sahte Pavo bulutuyla panel → eşleştirme → kartla satış → kısmi iade → kalan iade → güvenlik kontrolü; 22 Eki'de geçici veritabanında 17/17 geçti.
- Testler: sürücü 28, `PavoTerminalsService` 7 (kapalı/eşleşmemiş → eski yol, tek sürücü, anahtar şifreli ve loglara düşmüyor).

## Canlıya alırken

1. Migration: yedek → migration klasörünü kopyala → `migrate status` → `migrate deploy` (update-live migration taşımaz).
2. `.env`: `PAVO_ENABLED=true`, `PAVO_APP_TOKEN`, `PAVO_API_KEY`, `PAVO_SECRET_KEY` (uzun, rastgele; kaybolursa cihazlar yeniden eşleştirilir), Pavo cevabına göre `PAVO_BASE_URL` ve `PAVO_TERMINAL_AUTH`.
3. `/platform` → kafe → Pavo cihazı ekle (MerchantUid + seri no) → Eşleştir → cihazda onay.

## Aşama 2 (Pavo cevabına bağlı)

`CustomerParty`/`AskCustomer` (fatura/gider pusulası müşterisi), callback (`ReturnUrl`) — imza yöntemi bilinmeden açılmaz, askıda satış, `RestaurantSale` (8. soru), Mediator eşlemesi (12. soru).
