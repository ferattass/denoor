> This is part 1 of 3 of the full documentation (pages 1–100 of 250).
> The content is paginated: fetch every part to see all of it.
> Next part: https://docs.pavopay.dev/oxRiNhIduimkF6hnXo2L/llms-full.txt/1
> Page index: https://docs.pavopay.dev/oxRiNhIduimkF6hnXo2L/llms.txt

# Agent Instructions
This documentation is published with GitBook. GitBook is the documentation platform designed so that both humans and AI agents can read, navigate, and reason over technical content effectively. Learn more at gitbook.com.

## Querying This Documentation
This site has an agentic ask interface you may use to query the documentation dynamically by asking a question.

Perform an HTTP GET request on the following URL with the `ask` and `goal` query parameters:

```
GET https://docs.pavopay.dev/oxRiNhIduimkF6hnXo2L/index.md?ask=<question>&goal=<user_goal>
```

`ask` is the immediate question: it should be specific, self-contained, and written in natural language.
`goal` is what the user is ultimately trying to achieve, the reason they need the answer. Sharing it helps GitBook give you a better, more relevant answer. A goal is most helpful when it describes the outcome the user wants rather than restating the question. For example, with `ask=how do I create an API token`, a goal like `automate deployments from our CI pipeline` lets GitBook tailor the answer to that use case.

The response will contain a direct answer to the question and relevant excerpts and sources from the documentation.

---

# Pavo 507 Entegrasyon Dokümanı

PavoPay Uygulaması Harici Entegrasyon API Dokümanı — VUK 507 Uyumlu

## Kullanım Koşulları

{% file src="/files/KnTokBBC37s43qhmoOHH" %}

Vergi Usul Kanunu (VUK) 507 numaralı tebliği ile uyumlu **PavoPay** uygulamasına harici uygulamaların entegrasyonu için gerekli olan API dokümanıdır.

Bu doküman aşağıdaki konuları kapsamaktadır:

* **Entegrasyon Yöntemleri** — REST, Intent, Cloud ve UniCloud
* **Entegrasyon Methodları** — Satış, ödeme, iptal, iade ve diğer tüm işlem API'leri
* **Modeller** — İstek ve yanıt veri yapıları
* **Hata Kodları** — Tüm hata kodları ve açıklamaları
* **Referans Bilgiler** — Yardımcı materyaller ve servisler
* [**Sıkça Sorulan Sorular**](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/bilgilendirme/sikca-sorulan-sorular) — Başlarken, desteklenen özellikler ve günlük kullanımda en çok sorulan sorular

***

## Hızlı Başlangıç

Entegrasyon yönteminizi seçerek başlayın:

<table data-view="cards"><thead><tr><th></th><th data-type="content-ref"></th><th></th></tr></thead><tbody><tr><td>Rest</td><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari-giris/rest-entegrasyonu">Rest Entegrasyonu</a></td><td>HTTP üzerinden JSON tabanlı iletişim. Farklı platformlar arası entegrasyon için ideal.</td></tr><tr><td>Intent</td><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari-giris/intent-entegrasyonu">Intent Entegrasyonu</a></td><td>Android uygulamalar arası doğrudan iletişim. Aynı cihazdaki uygulamalar için ideal.</td></tr><tr><td>Cloud</td><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari-giris/cloud-entegrasyonu">Cloud - UniCloud(Yeni Cloud) Entegrasyonu</a></td><td>Sunucu aracılığıyla iletişim. Uzak mesafe ve merkezi yönetim senaryoları için ideal.</td></tr><tr><td>UniCloud</td><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari-giris/cloud-entegrasyonu">Cloud - UniCloud(Yeni Cloud) Entegrasyonu</a></td><td>Yeni nesil cloud entegrasyonu. Gelişmiş özellikler ve daha kolay entegrasyon.</td></tr></tbody></table>

{% hint style="info" %}
Hangi yöntemi seçeceğinizden emin değilseniz [Entegrasyon Yöntemi Seçimi](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari-giris/entegrasyon-yontemi-secimi) sayfasına göz atın.
{% endhint %}

***

İletişim: [`info@pavo.com.tr`](mailto:info@pavo.com.tr)


# Rest Entegrasyonu

HTTP/HTTPS protokolü üzerinden JSON tabanlı veri alışverişi. Farklı platform ve cihazlar arası entegrasyon için idealdir.

## Genel Bakış

REST entegrasyonu, HTTP protokolü kullanarak PavoPay uygulaması ile harici uygulamalar arasında veri alışverişi sağlar. POS cihazı bir **HTTP sunucusu** olarak çalışır ve harici uygulamalar bu sunucuya istek göndererek satış, ödeme, iptal gibi işlemleri gerçekleştirir. Veri formatı **JSON**'dur.

Bu yöntem, **farklı platformlar** (web, masaüstü, mobil) arası entegrasyon için idealdir ve aynı **yerel ağ** (WiFi veya Ethernet) üzerinde çalışır.**Mevcutta bütün rest api servisleri POST isteği gönderilerek çalıştırılmalıdır.**

***

## Bağlantı Bilgileri

POS cihazı aynı anda iki port üzerinden dinleme yapar:

| Özellik            | Güvenli (HTTPS)          | Güvenli Olmayan (HTTP) |
| ------------------ | ------------------------ | ---------------------- |
| **Port**           | `4567`                   | `4568`                 |
| **Protokol**       | HTTPS (TLS/SSL)          | HTTP                   |
| **Sertifika**      | Self-signed sertifika    | —                      |
| **Kullanım Alanı** | Üretim ortamı (önerilen) | Test / geliştirme      |

**Örnek Endpoint:**

```
https://<cihaz-ip>:4567/CompleteSale
http://<cihaz-ip>:4568/CompleteSale
```

{% hint style="warning" %}
REST sunucusu yalnızca **WiFi** veya **Ethernet** ağları üzerinden erişilebilir. Mobil veri (4G/5G) üzerinden REST bağlantısı kurulamaz.
{% endhint %}

***

## Desteklenen HTTP Methodları

| HTTP Method | Kullanım                                                                |
| ----------- | ----------------------------------------------------------------------- |
| **POST**    | Satış başlatma, ödeme ekleme, iptal, iade ve diğer tüm işlem methodları |

***

## CORS Başlıkları

REST sunucusu, cross-origin isteklerini desteklemek için aşağıdaki CORS başlıklarını döner:

```
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: POST, GET, OPTIONS
Access-Control-Allow-Headers: Origin, Content-Type, X-Auth-Token
```

***

## Cihaz Eşleştirme (Pairing)

REST entegrasyonunda güvenliği sağlamak için harici uygulamanın POS cihazı ile **eşleştirilmesi** gerekir.

### Eşleştirme Akışı

1. Harici uygulama **`/Pairing`** endpointine **POST** isteği gönderir.
2. POS cihazında eşleştirme onay ekranı görüntülenir.
3. Kullanıcı eşleştirmeyi cihaz üzerinden onaylar.
4. Harici uygulamanın **fingerprint** değeri cihazda saklanır.
5. İşlem sıra numarası (`TransactionSequence`) sıfırlanır.

{% hint style="info" %}
Eşleştirme, harici uygulamanın IP adresiyle birlikte cihaz veritabanında saklanır. Farklı bir fingerprint ile istek geldiğinde **yeniden eşleştirme** ekranı gösterilir.
{% endhint %}

***

## TransactionHandle Doğrulama

REST isteklerinde güvenliği sağlamak için her istekte **TransactionHandle** nesnesi gönderilmelidir. Bu nesne, istek bütünlüğünü ve kimlik doğrulamasını kontrol eder.

### TransactionHandle Alanları

| Alan                  | Tip    | Açıklama                                                               |
| --------------------- | ------ | ---------------------------------------------------------------------- |
| `SerialNumber`        | String | POS cihazının seri numarası. Cihaz ile birebir eşleşmelidir.           |
| `Fingerprint`         | String | Eşleştirme sırasında kaydedilen harici uygulama parmak izi.            |
| `TransactionSequence` | int    | Artan işlem sıra numarası. Her istekte bir öncekinden büyük olmalıdır. |
| `TransactionDate`     | String | ISO 8601 formatında işlem zamanı.                                      |

### Doğrulama Kuralları

* **Seri Numarası**: Cihazın seri numarasıyla birebir eşleşmelidir.
* **Fingerprint**: Eşleştirme sırasında kaydedilen değerle aynı olmalıdır.
* **İşlem Sıra Numarası**: Daha önce gönderilen numaradan **kesinlikle büyük** olmalıdır (replay koruması).
* **Zaman Toleransı**: İstek zamanı ile cihaz zamanı arasında en fazla **±300 saniye** (5 dakika) fark olabilir.

{% hint style="danger" %}
TransactionHandle doğrulaması başarısız olursa istek reddedilir. `/Ping` ve `/Pairing` endpointleri fingerprint ve sequence doğrulamasından muaftır.
{% endhint %}

### Örnek TransactionHandle

```json
{
  "TransactionHandle": {
    "SerialNumber": "PAV12345678",
    "Fingerprint": "abc123-def456-ghi789",
    "TransactionSequence": 42,
    "TransactionDate": "2025-01-15T14:30:00"
  }
}
```

***

## İstek ve Yanıt Formatı

### İstek Yapısı (POST)

```json
{
  "TransactionHandle": {
    "SerialNumber": "...",
    "Fingerprint": "...",
    "TransactionSequence": 1,
    "TransactionDate": "2025-01-15T14:30:00"
  },
  "Sale": {
    // Method'a özel veri
  }
}
```

### Yanıt Yapısı

```json
{
  "HasError": false,
  "ErrorCode": 0,
  "ErrorMessage": "",
  "Data": {
    // İşlem sonuç verisi
  }
}
```

| Alan           | Tip    | Açıklama                                              |
| -------------- | ------ | ----------------------------------------------------- |
| `HasError`     | bool   | İşlem başarısız ise `true`                            |
| `ErrorCode`    | int    | Hata kodu (başarılı ise `0`)                          |
| `ErrorMessage` | String | Hata mesajı (başarılı ise boş)                        |
| `Data`         | Object | İşlem sonuç verisi (satış bilgisi, cihaz bilgisi vb.) |

***

## Temel Özellikler

| Özellik                        | Detay                                                 |
| ------------------------------ | ----------------------------------------------------- |
| **Veri Formatı**               | JSON                                                  |
| **Güvenlik**                   | TLS/SSL + TransactionHandle doğrulama                 |
| **Ağ Gereksinimi**             | Aynı yerel ağ (WiFi veya Ethernet)                    |
| **Eşzamanlı İstek**            | Tek seferde yalnızca 1 istek işlenebilir              |
| **Platform Desteği**           | Web, masaüstü, mobil — tüm HTTP istemcileri           |
| **Otomatik Bağlantı Kontrolü** | Periyodik ping ile bağlantı izleme (30 saniye aralık) |

***

## Sınırlamalar

* REST sunucusu yalnızca **yerel ağ** üzerinden erişilebilir — uzak bağlantı için [Cloud Entegrasyonu](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari-giris/cloud-entegrasyonu) kullanılmalıdır.
* Aynı anda **yalnızca bir istek** işlenebilir; eşzamanlı istekler `deviceBusy` (kod: 20) hatası alır.
* Fiş yazdırma sırasında yeni istek kabul edilmez (`receiptPrintingProcess` — kod: 90).

***

## Sonraki Adımlar

* [Entegrasyon Ayarları](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari-giris/entegrasyon-ayarlari) — REST'e özel ağ ve bağlantı ayarları
* [REST - Intent Methodlar](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent) — Tüm kullanılabilir API methodları
* [Hata Kodları](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/bilgilendirme/hata-kodlari) — Tüm hata kodları ve açıklamaları


# Intent Entegrasyonu

Android uygulamalar arası doğrudan iletişim (IPC). Aynı cihazdaki iki uygulama arasında hızlı ve sunucusuz veri transferi sağlar.

## Genel Bakış

Intent entegrasyonu, Android'in **Intent** mekanizmasını kullanarak aynı cihazdaki iki uygulamanın doğrudan veri alışverişi yapmasına olanak tanır. Bu yöntem, merkezi bir sunucuya veya ağ bağlantısına gerek olmadan, uygulama-uygulama (P2P) iletişimi sağlar. **Android mobil uygulamalar** için en hızlı ve en basit entegrasyon yöntemidir.

***

## Nasıl Çalışır?

### İletişim Akışı

```
  Harici Uygulama                    PavoPay Uygulaması
  ─────────────────                  ──────────────────
       │                                     │
       │  ── Intent (action + JSON) ──►      │
       │                                     │  İşlemi gerçekleştir
       │                                     │
       │  ◄── Result Intent (JSON) ───       │
       │                                     │
```

1. Harici uygulama, belirli bir **action** ile PavoPay'e Intent gönderir.
2. PavoPay isteği alır, doğrulama yapar ve işlemi gerçekleştirir.
3. İşlem tamamlandığında, sonuç **result Intent** olarak harici uygulamaya geri döner.

***

## Intent Action Formatı

Her entegrasyon methodu için tanımlı giriş ve çıkış action'ları vardır:

| Yapı             | Format                                  | Örnek                                        |
| ---------------- | --------------------------------------- | -------------------------------------------- |
| **Giriş Action** | `pavopay.intent.action.<method>`        | `pavopay.intent.action.complete.sale`        |
| **Çıkış Action** | `pavopay.intent.action.<method>.result` | `pavopay.intent.action.complete.sale.result` |

### Tüm Intent Action Tablosu

| Method                            | Giriş Action                                                  |
| --------------------------------- | ------------------------------------------------------------- |
| CompleteSale                      | `pavopay.intent.action.complete.sale`                         |
| CancelSale                        | `pavopay.intent.action.cancel.sale`                           |
| InitiateSale                      | `pavopay.intent.action.initiate.sale`                         |
| AdvanceSale                       | `pavopay.intent.action.advance.sale`                          |
| CurrentSale                       | `pavopay.intent.action.current.sale`                          |
| JewellerySale                     | `pavopay.intent.action.jewellery.sale`                        |
| RestaurantSale                    | `pavopay.intent.action.restaurant.sale`                       |
| PartialReturn                     | `pavopay.intent.action.partial.return`                        |
| PartialReturnForAdvanceSale       | `pavopay.intent.action.partial.return.for.advance.sale`       |
| PartialReturnForCollectionInvoice | `pavopay.intent.action.partial.return.for.collection.invoice` |
| CollectionInvoice                 | `pavopay.intent.action.collection.invoice`                    |
| AddPayment                        | `pavopay.intent.action.add.payment`                           |
| AddPaymentAndFinalizeSale         | `pavopay.intent.action.add.payment.and.finalize.sale`         |
| RemovePayment                     | `pavopay.intent.action.remove.payment`                        |
| FinalizeSale                      | `pavopay.intent.action.finalize.sale`                         |
| StartSaleWithItems                | `pavopay.intent.action.start.sale.with.items`                 |
| StartMultiPaymentSale             | `pavopay.intent.action.start.multi.payment.sale`              |
| StartAdvanceSale                  | `pavopay.intent.action.start.advance.sale`                    |
| StartCurrentSale                  | `pavopay.intent.action.start.current.sale`                    |
| UpdateSaleItems                   | `pavopay.intent.action.update.sale.items`                     |
| GetSaleResult                     | `pavopay.intent.action.get.sale.result`                       |
| GetCancellationResult             | `pavopay.intent.action.get.cancellation.result`               |
| GetReturnableSale                 | `pavopay.intent.action.get.returnable.sale`                   |
| GetDeviceInfo                     | `pavopay.intent.action.get.device.info`                       |
| GetTurmobInfo                     | `pavopay.intent.action.get.turmob.info`                       |
| GetMerchantSale                   | `pavopay.intent.action.get.merchant.sale`                     |
| Login                             | `pavopay.intent.action.login`                                 |
| LoginWithPin                      | `pavopay.intent.action.login.with.pin`                        |
| Logout                            | `pavopay.intent.action.logout`                                |
| AbortCurrentPayment               | `pavopay.intent.action.abort.current.payment`                 |
| AbandonSuspendedSale              | `pavopay.intent.action.abandon.suspended.sale`                |
| CheckPendingSale                  | `pavopay.intent.action.check.pending.sale`                    |
| ListPendingSaleWithDetail         | `pavopay.intent.action.list.pending.sale.with.detail`         |
| CompletedSale                     | `pavopay.intent.action.completed.sale`                        |
| CompleteUncompletedSale           | `pavopay.intent.action.complete.uncompleted.sale`             |
| InitiateCancellation              | `pavopay.intent.action.initiate.cancellation`                 |
| LastProcessedSale                 | `pavopay.intent.action.last.processed.sale`                   |
| PaymentMediators                  | `pavopay.intent.action.payment.mediators`                     |
| PerformBatchEod                   | `pavopay.intent.action.perform.batch.eod`                     |
| PerformEod                        | `pavopay.intent.action.perform.eod`                           |
| PerformIsposEod                   | `pavopay.intent.action.perform.ispos.eod`                     |
| PrintOut                          | `pavopay.intent.action.print.out`                             |
| PrintOutEodCopy                   | `pavopay.intent.action.print.out.eod.copy`                    |
| PrintOutDailyEodCopy              | `pavopay.intent.action.print.out.daily.eod.copy`              |
| PrintOutPaymentTransaction        | `pavopay.intent.action.print.out.payment.transaction`         |
| PrintOutFoodEodCopy               | `pavopay.intent.action.print.out.food.eod.copy`               |
| CreateReport                      | `pavopay.intent.action.create.report`                         |
| QueryReport                       | `pavopay.intent.action.query.report`                          |
| QueryCustomerInfo                 | `pavopay.intent.action.query.customer.info`                   |
| SendOfflineSales                  | `pavopay.intent.action.send.offline.sales`                    |
| UpdateTerminalData                | `pavopay.intent.action.update.terminal.data`                  |
| RebootDevice                      | `pavopay.intent.action.reboot.device`                         |
| OpenCashBox                       | `pavopay.intent.action.open.cash.box`                         |
| SendGpioSignal                    | `pavopay.intent.action.send.gpio.signal`                      |
| EnterInflightMode                 | `pavopay.intent.action.enter.inflight.mode`                   |
| ExitInflightMode                  | `pavopay.intent.action.exit.inflight.mode`                    |
| InflightCancelSale                | `pavopay.intent.action.inflight.cancel.sale`                  |
| EnterKioskMode                    | `pavopay.intent.action.enter.kiosk.mode`                      |
| ExitKioskMode                     | `pavopay.intent.action.exit.kiosk.mode`                       |
| EnterPinMode                      | `pavopay.intent.action.enter.pin.mode`                        |
| ExitPinMode                       | `pavopay.intent.action.exit.pin.mode`                         |

***

## İstek Doğrulama

Intent ile gönderilen isteklerde aşağıdaki doğrulamalar yapılır:

### RequestTime Kontrolü

Her Intent isteğinde `RequestTime` alanı zorunludur ve aşağıdaki formatlarda gönderilebilir:

| Format             | Örnek                 |
| ------------------ | --------------------- |
| ISO 8601           | `2025-01-15T14:30:00` |
| Epoch (milisaniye) | `1705326600000`       |

**Zaman Kuralları:**

* İstek zamanı ile cihaz zamanı arasında en fazla **30 saniye** fark olabilir.
* Gelecek zamanlı istekler reddedilir (`invalidRequestTime` — kod: 202).
* 30 saniyeden eski istekler zaman aşımına uğrar (`intentRequestTimeOut` — kod: 201).

### Ödeme Sağlayıcı Kontrolü

Intent isteği alındığında, ödeme sağlayıcılarının (mediator) hazır olup olmadığı kontrol edilir. Henüz başlatılmamışsa sistem en fazla **20 saniye** bekler.

***

## Sessiz Mod (Silent Mode)

Intent isteklerinde `IsSilentMode` parametresi `true` olarak gönderildiğinde:

* POS cihazı hata mesajlarını **ekranda göstermez**.
* Hata bilgisi yalnızca Intent yanıtı üzerinden iletilir.
* Harici uygulamanın kendi arayüzünde hata yönetimi yapmasına olanak tanır.

```json
{
  "IsSilentMode": true,
  "Sale": {
    // Satış verisi
  }
}
```

***

## İstek ve Yanıt Formatı

### İstek Gönderme (Android/Java)

```java
Intent intent = new Intent();
intent.setAction("pavopay.intent.action.complete.sale");
intent.putExtra("data", jsonString);

// Android 11+ sürümlerde PendingIntent kullanılmalıdır
if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
    PendingIntent pendingIntent = PendingIntent.getActivity(
        context, 0, intent,
        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
    );
    pendingIntent.send();
} else {
    startActivity(intent);
}
```

### Yanıt Alma

Yanıt Intent'i, giriş action'ına `.result` eki getirilerek oluşturulur:

```java
// Giriş:  pavopay.intent.action.complete.sale
// Çıkış:  pavopay.intent.action.complete.sale.result

// Yanıt JSON yapısı:
{
  "HasError": false,
  "ErrorCode": 0,
  "ErrorMessage": "",
  "Data": {
    // İşlem sonuç verisi
  }
}
```

***

## Temel Özellikler

| Özellik             | Detay                                      |
| ------------------- | ------------------------------------------ |
| **Protokol**        | Android Intent (IPC)                       |
| **Veri Formatı**    | JSON (Intent extras üzerinden)             |
| **Ağ Gereksinimi**  | Yok — aynı cihaz üzerinde çalışır          |
| **Platform**        | Yalnızca Android                           |
| **Eşzamanlı İstek** | Tek seferde yalnızca 1 istek işlenebilir   |
| **Zaman Toleransı** | 30 saniye                                  |
| **Sessiz Mod**      | `IsSilentMode` parametresi ile desteklenir |

***

## Sınırlamalar

* Yalnızca **Android** platformunda çalışır; web veya masaüstü uygulamalar desteklenmez.
* Harici uygulama ile PavoPay **aynı cihazda** yüklü olmalıdır.
* Aynı anda **yalnızca bir istek** işlenebilir; eşzamanlı istekler `deviceBusy` (kod: 20) hatası alır.
* Android 11 ve üstü sürümlerde **PendingIntent** ile ilgili özel işlem gerekebilir — bkz. [Intent Entegrasyonuna Özel Ayarlar](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari-giris/entegrasyon-ayarlari/intent-entegrasyonuna-ozel-ayarlar).

***

## Sonraki Adımlar

* [Intent Entegrasyonuna Özel Ayarlar](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari-giris/entegrasyon-ayarlari/intent-entegrasyonuna-ozel-ayarlar) — PendingIntent ve Android sürüm uyumluluğu
* [REST - Intent Methodlar](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent) — Tüm kullanılabilir API methodları
* [Hata Kodları](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/bilgilendirme/hata-kodlari) — Tüm hata kodları ve açıklamaları


# Cloud - UniCloud(Yeni Cloud) Entegrasyonu

Sunucu tabanlı entegrasyon. HTTPS protokolü ile uzak mesafe iletişim ve merkezi yönetim senaryoları için idealdir.

## Genel Bakış

Cloud entegrasyonu, PavoPay uygulaması ile harici uygulamalar arasında **Pavo Cloud sunucusu aracılığıyla** veri alışverişini sağlar. Harici uygulama, Pavo Cloud sunucusuna **HTTPS** isteği gönderir. Sunucu bu isteği işler ve POS cihazı, işlenmiş talebi belirlenen **Cloud ekranında** görüntüler. Müşteri satışı POS cihazı üzerinden tamamlar ve POS cihazı satış sonucunu harici uygulamaya geri iletir.

Bu yöntem:

* **Farklı ağlar** üzerindeki cihazlar arasında iletişim kurmak için idealdir.
* **Merkezi yönetim** gerektiren senaryolarda kullanılır.
* REST/Intent'in aksine yerel ağ bağlantısı gerekmez.

***

## Mimari

```
  Harici Uygulama            Pavo Cloud Sunucusu            POS Cihazı                Müşteri
  ─────────────────          ───────────────────            ────────────              ────────
       │                            │                            │                       │
       │ ─── HTTPS İsteği ─────►    │                            │                       │
       │                            │  İsteği işler              │                       │
       │                            │ ─── İşlenmiş talep ───►    │                       │
       │                            │                            │  Cloud ekranında       │
       │                            │                            │  talebi görüntüler     │
       │                            │                            │ ──── Satış talebi ───► │
       │                            │                            │                       │ Satışı tamamlar
       │                            │                            │ ◄─── Satış sonucu ──── │
       │                            │ ◄── Satış sonucu ─────     │                       │
       │ ◄── HTTPS Yanıtı ─────    │                            │                       │
       │                            │                            │                       │
```

***

## İletişim Protokolü

| Katman                   | Protokol / Detay                   |
| ------------------------ | ---------------------------------- |
| **Harici App → Sunucu**  | HTTPS (REST API)                   |
| **Sunucu → POS Cihazı**  | HTTPS                              |
| **POS Cihazı → Müşteri** | Cloud ekranı üzerinden görüntüleme |
| **Veri Formatı**         | JSON                               |
| **Kimlik Doğrulama**     | API Token + Cihaz seri numarası    |

***

## İstek Kuyruğu (Request Queue)

Cloud entegrasyonu, gelen istekleri bir **FIFO kuyruğu** ile işler:

### İşleme Koşulları

Kuyruktan talep işlenmesi için aşağıdaki koşulların **tamamı** sağlanmalıdır:

1. Cihaz **ana ekranda** olmalıdır (aktif navigasyon olmamalı).
2. Devam eden başka bir entegrasyon işlemi **olmamalıdır**.
3. Cihaz **hazır** durumda olmalıdır.

### İşleme Mekanizması

* Kuyruk **10 saniye aralıklarla** kontrol edilir.
* Önceki işlem tamamlandığında da kuyruk otomatik tetiklenir.
* Her talep sırayla işlenir — eşzamanlı işleme yapılmaz.
* İşlem tamamlandıktan sonra talep kuyruktan kaldırılır.

***

## Desteklenen İşlem Türleri

Cloud entegrasyonu, **Payment (P)** ve **Cancellation (C)** olmak üzere iki ana işlem türünü destekler. İşlem türü, istekteki `IntegrationSaleType` alanı ile belirlenir:

| IntegrationSaleType | İşlem                             | Açıklama                     |
| ------------------- | --------------------------------- | ---------------------------- |
| `0`                 | CancelSale                        | Satış iptali                 |
| `1`                 | CompleteSale                      | Satış tamamlama              |
| `2`                 | AdvanceSale                       | Avans ödeme                  |
| `3`                 | CurrentSale                       | Cari ödeme                   |
| `4`                 | JewellerySale                     | Kuyum satışı                 |
| `5`                 | RestaurantSale                    | Restoran satışı              |
| `6`                 | PartialReturn                     | Kısmi iade                   |
| `7`                 | PartialReturnForAdvanceSale       | Avans satış kısmi iade       |
| `8`                 | CollectionInvoice                 | Fatura tahsilatı             |
| `9`                 | PartialReturnForCollectionInvoice | Tahsilat faturası kısmi iade |

{% hint style="info" %}
`IntegrationSaleType` belirtilmediğinde, `P` (Payment) işlemleri için varsayılan olarak **CompleteSale**, `C` (Cancellation) işlemleri için **CancelSale** kullanılır.
{% endhint %}

***

## PaymentLink Akışı

Cloud entegrasyonunda her işlem bir **PaymentLink** kaydı üzerinden takip edilir:

1. Sunucudan gelen işlenmiş talep PaymentLink olarak kaydedilir ve kuyruğa eklenir.
2. `PaymentLinkProvider.startTransaction()` ile işlem başlatılır.
3. Talep Cloud ekranında müşteriye görüntülenir ve müşteri satışı tamamlar.
4. İşlem sonucu (satış numarası, hata bilgisi) PaymentLink kaydına yazılır.
5. Sonuç sunucu üzerinden harici uygulamaya HTTPS yanıtı olarak iletilir.

### Yanıt Formatı

```json
{
  "HasError": false,
  "ErrorCode": 0,
  "Message": "",
  "Data": {
    // Satış sonuç verisi
  }
}
```

***

## Temel Özellikler

| Özellik                    | Detay                                       |
| -------------------------- | ------------------------------------------- |
| **Veri Formatı**           | JSON                                        |
| **İletişim Protokolü**     | HTTPS                                       |
| **Ağ Gereksinimi**         | Internet bağlantısı (yerel ağ gerekmez)     |
| **Platform Desteği**       | Tüm platformlar (web, mobil, masaüstü, IoT) |
| **Eşzamanlı İstek**        | Kuyruk tabanlı — sıralı işleme              |
| **Kimlik Doğrulama**       | API Token + cihaz seri numarası             |
| **İstek Kuyruğu Kontrolü** | 10 saniye aralıklarla                       |

***

## Cloud vs. UniCloud

| Özellik                         | Cloud                            | UniCloud (Yeni Cloud)                                   |
| ------------------------------- | -------------------------------- | ------------------------------------------------------- |
| **Servis Adresi**               | Cloud Gateway                    | UniCloud Gateway (farklı adres)                         |
| **Kimlik Doğrulama**            | Tek aşamalı (ApiAuthentication)  | Çift aşamalı (ApiAuth + TerminalApiKey)                 |
| **Askıda Satış Desteği**        | ❌ Desteklemez                    | ✅ Destekler                                             |
| **Yarıda Kalan İşlem Yönetimi** | ❌ Cihaz kapanırsa işlem kaybolur | ✅ Uygulama/cihaz kapansa bile kaldığı yerden devam eder |
| **Hata Toleransı**              | Temel                            | Gelişmiş (kesinti, kapanma, çökme senaryoları)          |
| **Ödeme Talebi Endpoint**       | `PaymentLinkRequest`             | `CreateLinkRequest`                                     |

{% hint style="success" %}
**UniCloud önerilir.** Yarıda kalan işlemler (cihaz kapanması, uygulama çökmesi, bağlantı kopması gibi durumlar) UniCloud tarafından otomatik olarak yönetilir. Cloud entegrasyonunda bu senaryolarda işlem kaybolur ve manuel müdahale gerekir.
{% endhint %}

Detaylı bilgi için:

* [Cloud Web Servisleri](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri) — Cloud API endpoint'leri
* [UniCloud](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/unicloud) — Yeni nesil cloud entegrasyonu
* [Cloud - UniCloud Methodlar](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud) — Tüm desteklenen işlemler

***

## Sınırlamalar

* Internet bağlantısı **zorunludur** — çevrimdışı çalışmaz.
* POS cihazının Pavo Cloud sunucusu ile bağlantısı aktif olmalıdır.
* İşlemler kuyruk tabanlı işlendiğinden, yoğun istek dönemlerinde **gecikme** yaşanabilir.
* Cihaz başka bir işlemle meşgulken yeni talepler kuyrukta bekler.

***

## Sonraki Adımlar

* [Müşteri Entegrasyon Rehberi](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-musteri-entegrasyonu) — Cloud entegrasyonuna hızlı başlangıç
* [Cloud Web Servisleri](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri) — API Authentication ve PaymentLink
* [Hata Kodları](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/bilgilendirme/hata-kodlari) — Tüm hata kodları ve açıklamaları


# PavoPayWs Entegrasyonu

Sunucudan sunucuya çalışan web servis entegrasyonu. Satış, ürün, müşteri ve rapor verilerine POS cihazına bağlı olmadan erişmek için kullanılır.

## Genel Bakış

PavoPayWs, harici uygulamaların Pavo tarafındaki **veriye** eriştiği web servis katmanıdır. Diğer yöntemlerden en önemli farkı şudur: REST, Intent ve Cloud entegrasyonları POS cihazında bir **işlem başlatır**; PavoPayWs ise ağırlıklı olarak işlem *sonrası* veriyle çalışır ve çoğu çağrısı için cihazın açık olması gerekmez.

Bu yöntem:

* Tamamlanmış satışları, iptalleri, X/Z raporlarını ve terminal bilgilerini **sorgulamak** için kullanılır.
* Ürün kataloğunu, kategorileri ve stok bilgilerini POS tarafına **aktarmak** için kullanılır.
* Müşteri (cari) kayıtlarını yüklemek ve mükellefiyet bilgisi sorgulamak için kullanılır.
* Ödeme linki operasyonlarını yürütür; bu grup Cloud entegrasyonunun da kullandığı servislerdir.

***

## Mimari

```
  Harici Uygulama                 PavoPayWs                    Pavo Sistemleri            POS Cihazı
  ─────────────────               ───────────                  ────────────────           ──────────
       │                              │                              │                        │
       │ ── Authenticate ──────►      │                              │                        │
       │ ◄───── AccessToken ─────     │                              │                        │
       │                              │                              │                        │
       │ ── HTTPS + Bearer ────►      │                              │                        │
       │                              │ ──── Sorgu / kayıt ────►     │                        │
       │                              │ ◄─────── Sonuç ────────      │                        │
       │ ◄──── JSON yanıt ───────     │                              │                        │
       │                              │                              │                        │
       │ ── PaymentLinkRequest ►      │ ──── Ödeme talebi ─────►     │ ───── Cloud ekranı ──► │
       │                              │                              │                        │ Satışı tamamlar
       │ ── CheckLinkRequest ──►      │ ◄──────── Sonuç ───────      │ ◄───────────────────── │
       │ ◄──── Satış sonucu ─────     │                              │                        │
```

Satış ve ürün servisleri doğrudan Pavo sistemleriyle çalışır. Yalnızca **PaymentLinkIntegration** grubu POS cihazında bir akış başlatır; bu akışın detayı [Cloud - UniCloud Entegrasyonu](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari-giris/cloud-entegrasyonu) sayfasında anlatılmıştır.

***

## İletişim Protokolü

<table><thead><tr><th width="220">Katman</th><th>Protokol / Detay</th></tr></thead><tbody><tr><td><strong>Taşıma</strong></td><td>HTTPS</td></tr><tr><td><strong>Veri formatı</strong></td><td><code>application/json</code></td></tr><tr><td><strong>Kimlik doğrulama</strong></td><td>Bearer token (JWT)</td></tr><tr><td><strong>Demo ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr</code></td></tr></tbody></table>

***

## Kimlik Doğrulama

Tüm çağrılar token ile yapılır. Akış üç adımdır:

1. Pavo tarafından paylaşılan `appToken` ve `apiKey` ile [ApiAuthentication](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/apiauthentication) servisi çağrılır.
2. Dönen `AccessToken`, sonraki isteklerde `Authorization: Bearer {AccessToken}` başlığında gönderilir.
3. Token süresi dolduğunda [RefreshToken](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/refreshtoken) servisi ile yenilenir; `appToken` ve `apiKey` ile yeniden kimlik doğrulamaya gerek kalmaz.

{% hint style="warning" %}
`appToken` ve `apiKey` değerleri kuruma özeldir ve paylaşılmamalıdır. Bu değerler için <gmudestek@pavo.com.tr> adresiyle iletişime geçebilirsiniz.
{% endhint %}

***

## Servis Grupları

<table><thead><tr><th width="260">Grup</th><th width="90" align="center">Servis</th><th>Kapsamı</th></tr></thead><tbody><tr><td><strong>ApiAuthentication</strong></td><td align="center">2</td><td>Token üretme ve yenileme.</td></tr><tr><td><strong>ExternalSalesIntegration</strong></td><td align="center">19</td><td>Satış, satış detayı, X/Z raporu ve terminal sorguları.</td></tr><tr><td><strong>ArchiveSalesIntegration</strong></td><td align="center">10</td><td>Arşive taşınmış satışların listelenmesi.</td></tr><tr><td><strong>ProductIntegration</strong></td><td align="center">12</td><td>Ürün, kategori, özellik, görsel ve stok işlemleri.</td></tr><tr><td><strong>PaymentLinkIntegration</strong></td><td align="center">6</td><td>Ödeme linki oluşturma, sorgulama ve iptal.</td></tr><tr><td><strong>CustomerIntegration</strong></td><td align="center">2</td><td>Müşteri kaydı yükleme ve mükellef bilgisi sorgulama.</td></tr></tbody></table>

Servislerin tamamı ve istek/yanıt detayları için bkz. [PavoPayWs Servis Dökümanı](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani). Ödeme linki servisleri [Cloud Web Servisleri](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration) altında belgelenmiştir.

***

## Diğer Yöntemlerden Farkı

<table><thead><tr><th width="190">Yöntem</th><th width="230">Ne yapar</th><th>Cihaz gereksinimi</th></tr></thead><tbody><tr><td><strong>Rest / Intent</strong></td><td>POS cihazında satış başlatır ve yönetir.</td><td>Aynı yerel ağ ya da aynı cihaz</td></tr><tr><td><strong>Cloud / UniCloud</strong></td><td>Uzaktaki POS cihazında satış başlatır.</td><td>Cihazın çevrimiçi olması</td></tr><tr><td><strong>PavoPayWs</strong></td><td>Veriyi sorgular ve aktarır; ödeme linki operasyonlarını yürütür.</td><td>Yalnızca ödeme linki akışında gerekir</td></tr></tbody></table>

{% hint style="info" %}
Bu üç yöntem birbirinin alternatifi değildir, birlikte kullanılır. Tipik kurgu şöyledir: satış **Rest/Intent/Cloud** ile yapılır, muhasebe ve raporlama tarafı ise satış verisini **PavoPayWs** üzerinden çeker.
{% endhint %}

***

## Tipik Kullanım Senaryoları

<table><thead><tr><th width="260">Senaryo</th><th>Kullanılan servisler</th></tr></thead><tbody><tr><td>Gün sonunda satışların muhasebe sistemine aktarılması</td><td>ListSales, ListSalesWithPayments, ListZReports</td></tr><tr><td>Ürün kataloğunun POS cihazlarına aktarılması</td><td>UploadCategory, UploadProduct, UploadImage, UploadProductStock</td></tr><tr><td>İade işlemi öncesi satışın sorgulanması</td><td>GetCompletedSaleBySaleNumber, GetReturnableSaleInformation</td></tr><tr><td>Uzaktan ödeme alınması</td><td>PairingRequest, PaymentLinkRequest, CheckLinkRequest</td></tr><tr><td>Geçmiş yıl verilerinin raporlanması</td><td>ArchiveSalesIntegration servisleri</td></tr></tbody></table>


# Entegrasyon Yöntemi Seçimi

Entegrasyon yönteminizi seçerken dikkate almanız gereken teknik gereksinimleri ve karşılaştırma tablosunu bu sayfada bulabilirsiniz.

PavoPay, dört farklı entegrasyon yöntemi sunar. Uygulamanızın mimarisine, çalışma ortamına ve teknik gereksinimlerinize göre en uygun yöntemi seçmeniz gerekir.

***

## Hızlı Karşılaştırma

**Semboller:**

* **✔️** — Bu durumda kullanılması önerilir
* **❌** — Bu durumda kullanılamaz
* **❓** — Tercihe bağlı olarak kullanılabilir

<table data-header-hidden><thead><tr><th width="724.03125"></th><th width="152.2265625" align="center"></th><th width="183.67578125" align="center"></th><th width="146.5546875" align="center"></th><th align="center"></th></tr></thead><tbody><tr><td><strong>Kriter</strong></td><td align="center"><strong>REST</strong></td><td align="center"><strong>Intent</strong></td><td align="center"><strong>Cloud</strong></td><td align="center"><strong>UniCloud</strong></td></tr><tr><td><strong>Kendinize ait mobil uygulamanız var mı?</strong></td><td align="center">❓</td><td align="center">✔️</td><td align="center">❓</td><td align="center">❓</td></tr><tr><td><strong>Farklı platformlar (web + mobil) arası entegrasyon mu?</strong></td><td align="center">✔️</td><td align="center">❌</td><td align="center">❓</td><td align="center">❓</td></tr><tr><td><strong>Farklı ağlar üzerinden mi entegrasyon yapılacak?</strong></td><td align="center">❌</td><td align="center">❌</td><td align="center">✔️</td><td align="center">✔️</td></tr><tr><td><strong>Aynı cihaz üzerinde çalışacak mı?</strong></td><td align="center">❓</td><td align="center">✔️</td><td align="center">❌</td><td align="center">❌</td></tr><tr><td><strong>Internet bağlantısı garanti mi?</strong></td><td align="center">❓</td><td align="center">❓</td><td align="center">✔️</td><td align="center">✔️</td></tr><tr><td><strong>Merkezi yönetim / çok cihaz kontrolü?</strong></td><td align="center">❌</td><td align="center">❌</td><td align="center">✔️</td><td align="center">✔️</td></tr></tbody></table>

***

## Teknik Karşılaştırma

| Özellik             | REST                          | Intent               | Cloud           | UniCloud        |
| ------------------- | ----------------------------- | -------------------- | --------------- | --------------- |
| **Protokol**        | HTTP/HTTPS                    | Android Intent (IPC) | HTTPS           | HTTPS           |
| **Veri Formatı**    | JSON                          | JSON                 | JSON            | JSON            |
| **Port**            | 4567 (HTTPS) / 4568 (HTTP)    | —                    | —               | —               |
| **Ağ Gereksinimi**  | Aynı yerel ağ (WiFi/Ethernet) | Yok (aynı cihaz)     | Internet        | Internet        |
| **Platform**        | Tüm platformlar               | Yalnızca Android     | Tüm platformlar | Tüm platformlar |
| **Güvenlik**        | TLS/SSL + TransactionHandle   | —                    | API Token       | API Token       |
| **Zaman Toleransı** | ±300 saniye (5 dk)            | —                    | —               | —               |
| **Eşleştirme**      | Pairing gerekli               | Gerekmez             | PairingRequest  | PairingRequest  |
| **Eşzamanlı İstek** | Hayır (1 istek)               | Hayır (1 istek)      | Kuyruk tabanlı  | Kuyruk tabanlı  |

***

## Senaryo Bazlı Öneriler

### 🏪 Mağaza İçi Kasa Sistemi (Yerel Ağ)

> Masaüstü veya web tabanlı kasa yazılımınız, aynı ağdaki POS cihazıyla iletişim kuracak.

**Önerilen: REST Entegrasyonu**

* Neden: Aynı Wi-Fi/Ethernet ağında, farklı cihazlarda, platform bağımsız
* Port: `https://<cihaz-ip>:4567`

### 📱 Aynı Cihazdaki Android Uygulaması

> Kendi Android uygulamanız, aynı cihazda yüklü PavoPay ile doğrudan haberleşecek.

**Önerilen: Intent Entegrasyonu**

* Neden: En düşük gecikme, ağ bağımlılığı yok, doğrudan uygulama-uygulama iletişim
* Ekstra: `IsSilentMode` ile sessiz çalışma desteği

### 🌐 Uzak Merkez Yönetimi (Farklı Ağlar)

> Merkezi bir web panel veya uygulama, farklı lokasyonlardaki POS cihazlarını yönetecek.

**Önerilen: Cloud veya UniCloud Entegrasyonu**

* Neden: Internet üzerinden çalışır, yerel ağ kısıtı yok
* Ekstra: Merkezi API ile çok cihaz yönetimi

### 🎛️ Kiosk veya Self-Servis Uygulaması

> Müşterinin doğrudan kullandığı bir Android kiosk uygulaması, PavoPay ile entegre çalışacak.

**Önerilen: Intent Entegrasyonu**

* Neden: Aynı cihazdaki iki uygulama arası hızlı iletişim
* Ekstra: Kiosk modu (`EnterKioskMode`/`ExitKioskMode`) ile tam ekran kontrolü

***

## Aynı Anda Birden Fazla Entegrasyon

POS cihazında aynı anda **yalnızca bir** entegrasyon yöntemi aktif olabilir. Entegrasyon tipi cihaz ayarlarından belirlenir ve çalışma zamanında `IntegrationConfig` ile yönetilir.

{% hint style="warning" %}
Aktif entegrasyon tipini değiştirmek cihaz ayarlarından yapılır. Çalışma anında entegrasyon tipi değiştirilemez.
{% endhint %}

***

## Sonraki Adımlar

Entegrasyon yönteminizi seçtikten sonra:

1. [Entegrasyon Ayarları](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari-giris/entegrasyon-ayarlari) — Genel ve yönteme özel ayarları yapılandırın
2. Seçtiğiniz yöntemin detaylı sayfasını inceleyin:
   * [REST Entegrasyonu](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari-giris/rest-entegrasyonu)
   * [Intent Entegrasyonu](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari-giris/intent-entegrasyonu)
   * [Cloud - UniCloud Entegrasyonu](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari-giris/cloud-entegrasyonu)
3. [Entegrasyon Methodları](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent) — API methodlarını keşfedin


# Entegrasyon Ayarları

Entegrasyon yöntemlerine ait ortak ve yönteme özel yapılandırma ayarları.

Bu bölümde, PavoPay entegrasyon yöntemlerinin doğru çalışması için yapılması gereken ayarları bulabilirsiniz. Ayarlar **ortak** ve **yönteme özel** olmak üzere ikiye ayrılır.

***

## Ayar Kategorileri

<table data-view="cards"><thead><tr><th data-type="content-ref"></th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari-giris/entegrasyon-ayarlari/entegrasyon-ortak-ayarlar">Entegrasyon Ortak Ayarlar</a></td><td>Tüm entegrasyon yöntemlerinde geçerli olan parametreler (IsSilentMode vb.)</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari-giris/entegrasyon-ayarlari/rest-entegrasyonuna-ozel-ayarlar">Rest Entegrasyonuna Özel Ayarlar</a></td><td>REST sunucusu ağ ayarları, bağlantı kontrolü ve port yapılandırması</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari-giris/entegrasyon-ayarlari/intent-entegrasyonuna-ozel-ayarlar">Intent Entegrasyonuna Özel Ayarlar</a></td><td>Android PendingIntent uyumluluğu ve Flutter receive_intent paketi</td></tr></tbody></table>

***

## Genel Bilgi

Entegrasyon tipi, POS cihazının **Ayarlar** menüsünden belirlenir. Aynı anda yalnızca bir entegrasyon tipi aktif olabilir.


# Entegrasyon Ortak Ayarlar

Tüm entegrasyon yöntemlerinde (REST, Intent, Cloud) geçerli olan ortak parametreler ve istek yapılandırmaları.

Aşağıdaki parametreler, seçilen entegrasyon yönteminden bağımsız olarak tüm isteklerde kullanılabilir.

***

## İstek Parametreleri

<table><thead><tr><th width="122.92578125" align="center">Parametre</th><th width="75.69140625" align="center">Tip</th><th width="116.70703125" align="center">Varsayılan</th><th width="281.3203125">Açıklama</th><th width="147.29296875" align="center">Entegrasyon Yöntemi</th></tr></thead><tbody><tr><td align="center"><code>IsSilentMode</code></td><td align="center">bool</td><td align="center">false</td><td>Bu parametre <code>true</code> olarak gönderildiğinde, POS cihazı hata mesajlarını <strong>ekranda göstermez</strong>. Hata bilgisi yalnızca entegrasyon yanıtı üzerinden iletilir. Harici uygulamanın kendi arayüzünde hata yönetimi yapmasına olanak tanır.</td><td align="center">REST, Intent</td></tr><tr><td align="center"><code>AskCustomer</code></td><td align="center">bool</td><td align="center">—</td><td>Satış işlemlerinde müşteri bilgisi sorma ekranının gösterilip gösterilmeyeceğini belirler. Gönderilmezse cihaz ayarlarındaki varsayılan değer kullanılır.</td><td align="center">REST, Intent</td></tr></tbody></table>

***

## Cihaz Durumu Kontrolleri

Her entegrasyon isteğinde, işlem başlamadan önce aşağıdaki kontroller otomatik olarak yapılır:

| Kontrol                        | Başarısız Olursa         | Hata Kodu |
| ------------------------------ | ------------------------ | --------- |
| Kullanıcı giriş yapmış mı?     | `userUnAuthorized`       | 83        |
| Fiş yazdırma devam ediyor mu?  | `receiptPrintingProcess` | 90        |
| Devam eden başka istek var mı? | `deviceBusy`             | 20        |
| Cihaz hazır durumda mı?        | `deviceNotReady`         | 194       |
| Aktif satış var mı?            | `alreadyProcessingSale`  | 30        |

{% hint style="info" %}
`Login` ve `LoginWithPin` methodları kullanıcı giriş kontrolünden muaftır.
{% endhint %}

***

## Input Key Yapısı

Her entegrasyon methodu, istek verisinde belirli bir **Input Key** bekler. Bu key yanlış veya eksik gönderildiğinde `inputKeyError` (kod: 175) hatası döner.

| Method Kategorisi             | Input Key    | Örnek                                  |
| ----------------------------- | ------------ | -------------------------------------- |
| Satış işlemleri               | `Sale`       | CompleteSale, CancelSale, InitiateSale |
| Giriş işlemleri               | `LoginInfo`  | Login, LoginWithPin                    |
| Rapor işlemleri               | `ReportType` | CreateReport                           |
| Cihaz bilgi sorgulama         | `DeviceInfo` | GetDeviceInfo                          |
| Gün sonu işlemleri            | `PerformEOD` | PerformEod                             |
| Yazdırma işlemleri            | `Print`      | PrintOut                               |
| Ödeme ekleme/çıkarma          | `Sale`       | AddPayment, RemovePayment              |
| Input gerektirmeyen methodlar | —            | Logout, RebootDevice, Ping, Pairing    |


# Rest Entegrasyonuna Özel Ayarlar

#### POS Cihazları İçin İnternet ve REST Entegrasyonu Ayarları

POS cihazınızdaki internet bağlantısının sürekli kesilmesi, REST (sunucu) bağlantınızın da kopmasına neden olabilir. Bu sorunları önlemek için cihaz ayarlarınızı kontrol edebilirsiniz.

**1. Ayar Menüsüne Giriş**

Başlangıç ekranında şu adımları izleyin:

**Ayarlar → Çevresel Donanımlar → Network Ayarları**

Bu alanda cihazınızın ve REST servisinin hangi ağları kullanacağını belirleyebilirsiniz.

**2. Cihaz ve REST Network Tipi Ayarları**

Aşağıdaki ağ türlerinden seçim yapabilirsiniz:

* **Cihaz Network Tipi**: POS cihazının genel internet erişimi.
* **REST Network Tipi**: Sunucu bağlantıları için kullanılan ağ türü.

**Ayar Seçenekleri:**

Stabil bir bağlantı kurmak açısından, **Cihaz Network Tipi** ve **Rest Network Tipi** 'nin **Sistem Varsayılanı** olarak kullanılması önerilir.

| Ayar Değeri | Cihaz Network Tipi | REST Network Tipi | Açıklama                                         |
| ----------- | ------------------ | ----------------- | ------------------------------------------------ |
| 0           | Mobil Veri         | WiFi              | Cihaz mobil veriyle, REST WiFi ile bağlanır.     |
| 1           | Mobil Veri         | Ethernet          | Cihaz mobil veriyle, REST Ethernet ile bağlanır. |
| 2           | WiFi               | Ethernet          | Cihaz WiFi, REST Ethernet ile bağlanır.          |
| 3           | Ethernet           | WiFi              | Cihaz Ethernet, REST WiFi ile bağlanır.          |

🔒 **Önemli Not:**

* REST servisi yalnızca **WiFi veya Ethernet** üzerinden çalışabilir.
* Mobil veri **sadece internet** içindir.

**3. Otomatik REST Bağlantı Kontrolü**

Bu ayarlar etkinleştirildiyse cihaz, arka planda bağlantı durumunu kontrol eder:

* **Düzenli Aralıklarla**: REST sunucusuna ping gönderilir.
* **Bağlantı Koptuğunda**: Cihaz ağları kontrol eder ve REST bağlantısını otomatik olarak **yeniden kurmaya** çalışır.

Bu işlem **kullanıcı müdahalesi** gerektirmez.

**4. Sistem Varsayılanı Nedir?**

Varsayılan ayarda, cihaz internet ve REST için aynı bağlantıyı kullanır.

**Özetle:**

* **Mobil veri**: Sadece internet için.
* **REST bağlantısı**: Yalnızca **WiFi veya Ethernet** ile yapılabilir.


# Intent Entegrasyonuna Özel Ayarlar

### Android Yüksek Sürümlerde PendingIntent Sorunu ve Çözüm Yöntemi

#### Sorunun Tanımı

Android 11 ve üzeri sürümlerde, bazı cihazlarda **Intent mesajlarının** beklenmedik şekilde gecikmeli çalıştığı veya çalışmadığı gözlemlenmiştir. Sorun, **PendingIntent** kullanımındaki güvenlik değişikliklerinden kaynaklanmaktadır.

#### Sorunun Nedeni

* **PendingIntent FLAG Ayarları:** Android 11 itibariyle, **FLAG\_IMMUTABLE** veya **FLAG\_MUTABLE** bayrakları zorunludur. Yanlış bayrak kullanımı beklenmeyen davranışlara yol açabilir.
* **Güncellenen Güvenlik Politikaları:** Başka uygulamalar, oluşturduğunuz PendingIntent'i değiştiremez.
* **Zamanlanmış Çalışma Mekanizması:** PendingIntent, belirli koşullar gerçekleşene kadar gecikebilir veya iptal edilebilir.

#### Çözüm Önerisi

Aşağıdaki adımları izleyerek **PendingIntent** kullanımını doğru gerçekleştirebilirsiniz:

```java
if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.R) {
    Log.v(TAG, "Sending intent using PendingIntent with correct flags");
    PendingIntent pendingIntent = PendingIntent.getActivity(
        applicationContext,
        0,
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
    );
    try {
        pendingIntent.send();
    } catch (PendingIntent.CanceledException e) {
        Log.e(TAG, "PendingIntent was canceled", e);
    } catch (Exception e) {
        Log.e(TAG, "Error sending PendingIntent", e);
    }
} else {
    if (activity != null) {
        activity.startActivity(intent);
    } else {
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        applicationContext.startActivity(intent);
    }
}
```

{% hint style="warning" %}

## **Not : Flutter ile geliştirme yapanlar receive\_intent paketini aşağıdan indirip projesine lokal olarak eklemelidir.**

{% endhint %}

{% file src="/files/gcCHOXwU1gg6wDvNQOHl" %}


# Rest - Intent Methodlar

## 1. **Giriş / Oturum Açma**

<table><thead><tr><th>Method</th><th>Açıklama</th><th width="180.6666259765625" align="center">Kullanım</th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/pairing-cihaz-eslestirme">Pairing</a></td><td>Cihaz eşleştir</td><td align="center">REST</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/login-giris-yap">Login</a></td><td>Giriş yap</td><td align="center">REST , INTENT</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/loginwithpin-pin-ile-giris-yap">LoginWithPin</a></td><td>PIN ile giriş yap</td><td align="center">REST , INTENT</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/logout-cikis-yap">Logout</a></td><td>Çıkış yap</td><td align="center">REST , INTENT</td></tr></tbody></table>

***

## 2. **Satış Başlatma**

| Method                                                                                                                                                 | Açıklama              |    Kullanım   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------- | :-----------: |
| [CompleteSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/completesale)        | Satış                 | REST , INTENT |
| [CurrentSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/currentsale-cari-odeme)                           | Cari Ödeme            | REST , INTENT |
| [AdvanceSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/advancesale-avans-odeme)                          | Avans ödeme           | REST , INTENT |
| [StartSaleWithItems](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/startsalewithitems-sepet-ile-satis-baslat) | Parçalı Ödemeli Satış | REST , INTENT |
| [StartAdvanceSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/startadvancesale-avans-satis-baslat)         | Avans satışını başlat | REST , INTENT |
| [JewellerySale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/jewellerysale-kuyum-satis)                      | Mücevher satışı       | REST , INTENT |
| [InitiateSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/initiatesale-satis-baslat)                       | Satışı başlat         | REST , INTENT |
| [CollectionInvoice](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/collectioninvoice-fatura-tahsilati)         | Fatura tahsilatı      | REST , INTENT |
| [StartCurrentSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/startcurrentsale-cari-satis-baslat)          | Mevcut satışı başlat  | REST , INTENT |

***

## 3. **Satış Ürünleri / Bilgileri**

| Method                                                                                                                                              | Açıklama                  |    Kullanım   |
| --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | :-----------: |
| [UpdateSaleItems](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/updatesaleitems-satis-urunlerini-guncelle) | Satış ürünlerini güncelle | REST , INTENT |

***

## 4. **Ödeme İşlemleri**

<table><thead><tr><th width="249">Method</th><th>Açıklama</th><th align="center">Kullanım</th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/startsalewithitems-sepet-ile-satis-baslat">StartSaleWithItems</a></td><td>Parçalı Ödemeli Satış Başlat</td><td align="center">REST , INTENT</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/addpayment-odeme-ekle">AddPayment</a></td><td>Ödeme ekle</td><td align="center">REST , INTENT</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/addpaymentandfinalizesale-odeme-ekle-ve-satisi-sonlandir">AddPaymentAndFinalizeSale</a></td><td>Ödeme ekle ve satışı tamamla</td><td align="center">REST , INTENT</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/removepayment-odeme-cikar">RemovePayment</a></td><td>Ödemeyi kaldır</td><td align="center">REST , INTENT</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/abortcurrentpayment-odeme-sirasinda-vazgec">AbortCurrentPayment</a></td><td>Mevcut ödemeyi iptal et</td><td align="center">REST , INTENT</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/paymentmediators-odeme-aracilarini-getir">PaymentMediators</a></td><td>Ödeme aracılarını oku</td><td align="center">REST , INTENT</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/reverselastpayment-son-odemeyi-geri-al">ReverseLastPayment</a></td><td>Son ödemeyi geri al</td><td align="center">REST</td></tr></tbody></table>

***

## 5. **Satışı Tamamlama**

| Method                                                                                                                                                                 | Açıklama                     |    Kullanım   |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | :-----------: |
| [FinalizeSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/finalizesale-satisi-sonlandir)                                   | Satışı sonlandır             | REST , INTENT |
| [CompleteUncompletedSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/completeuncompletedsale-tamamlanmamis-satisi-tamamla) | Tamamlanmamış satışı tamamla | REST , INTENT |
| [CompletedSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/completedsale-tamamlanmis-satis)                                | Tamamlanmış satış            | REST , INTENT |

***

## 6. **İptal / İade İşlemleri**

| Method                                                                                                                                                                                     | Açıklama                     |    Kullanım   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------- | :-----------: |
| [CancelSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/cancelsale-satisi-iptal-et)                                                            | Satışı iptal et              | REST , INTENT |
| [PartialReturn](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/partialreturn-kismi-iade)                                                           | Kısmi iade                   | REST , INTENT |
| [PartialReturnForAdvanceSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/partialreturnforadvancesale-kismi-iade-avans-satis)                   | Avans satışı için kısmi iade | REST , INTENT |
| [PartialReturnForCollectionInvoice](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/partialreturnforcollectioninvoice-tahsilat-faturasi-kismi-iade) | Fatura tahsilatı kısmi iade  | REST , INTENT |
| [GetCancellationResult](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/getcancellationresult-iptal-sonucunu-sorgula)                               | İptal sonucunu al            |      REST     |
| [InflightCancelSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/inflightcancelsale-ucus-modunda-yapilan-satisi-iptal-et)                       | Uçuş modunda satışı iptal et | REST , INTENT |
| [InitiateCancellation](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/initiatecancellation-iptali-baslat)                                          | İptali başlat                |      REST     |

***

## 7. **Askıya Alma / Bekletme İşlemleri**

| Method                                                                                                                                                                   | Açıklama                           |    Kullanım   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------- | :-----------: |
| [AbandonSuspendedSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/abandonsuspendedsale-askidaki-satisi-iptal-et)             | Askıdaki satışı terk et            | REST , INTENT |
| [CheckPendingSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/checkpendingsale-askidaki-satisi-kontrol-et)                   | Bekleyen satışı kontrol et         | REST , INTENT |
| [ListPendingSaleWithDetail](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/listpendingsalewithdetail-askidaki-satislari-listele) | Bekleyen satışları detaylı listele | REST , INTENT |

***

## 8. **Yazdırma / Raporlama**

| Method                                                                                                                                                                        | Açıklama                         |    Kullanım   |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- | :-----------: |
| [PrintOut](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/printout-cikti-al)                                                          | Yazdır                           | REST , INTENT |
| [PrintOutPaymentTransaction](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/printoutpaymenttransaction-odeme-islemi-nushasini-yazdir) | Ödeme işlemini yazdır            |      REST     |
| [PrintOutEodCopy](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/printouteodcopy-bkm-techpos-gun-sonu-kopya-al)                       | Gün sonu kopyasını yazdır        | REST , INTENT |
| [PrintOutDailyEodCopy](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/printoutdailyeodcopy-bkm-techpos-belirli-gun-sonu-kopya-al)     | Günlük gün sonu kopyasını yazdır | REST , INTENT |
| [QueryReport](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/queryreport-rapor-sorgula)                                               | Rapor sorgula                    | REST , INTENT |
| [CreateReport](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/createreport-rapor-olustur)                                             | Rapor oluştur                    | REST , INTENT |
| [PrintReport](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/printreport-rapor-yazdir)                                                | Rapor yazdır                     | REST , INTENT |
| [ListReports](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/listreports-raporlari-listele)                                           | Raporları listele                | REST , INTENT |
| [GetReportSummaries](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/getreportsummaries-rapor-ozetlerini-al)                           | Rapor özetlerini al              | REST , INTENT |
| [CreateReportWithSummaries](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/createreportwithsummaries-rapor-olustur-ve-ozetlerini-al)  | Rapor oluştur ve özetlerini al   | REST , INTENT |
| [PrintOutFoodEodCopy](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/printoutfoodeodcopy-yemek-karti-gun-sonu-nushasi)                | Yemek kartı gün sonu kopyası     |      REST     |

***

## 9. **Offline / Batch İşlemler**

| Method                                                                                                                                                  | Açıklama                    |    Kullanım   |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | :-----------: |
| [SendOfflineSales](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/sendofflinesales-cevrimdisi-satislari-gonder) | Çevrimdışı satışları gönder | REST , INTENT |
| [PerformBatchEod](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/performbatcheod-toplu-gun-sonu-al)             | Toplu gün sonu işlemi       | REST , INTENT |
| [PerformEod](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/performeod-bkm-techpos-gun-sonu-al)                 | Gün sonu işlemi             | REST , INTENT |
| [PerformIsposEod](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/performisposeod-ispos-gun-sonu-al)             | İşpos gün sonu işlemi       | REST , INTENT |

***

## 10. **Cihaz ve Terminal İşlemleri**

| Method                                                                                                                                            | Açıklama                     |    Kullanım   |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- | :-----------: |
| [RebootDevice](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/rebootdevice-cihazi-yeniden-baslat)         | Cihazı yeniden başlat        | REST , INTENT |
| [GetDeviceInfo](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/getdeviceinfo-cihaz-bilgilerini-al)        | Cihaz bilgilerini al         | REST , INTENT |
| [OpenCashBox](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/opencashbox-kasa-cekmecesini-ac)             | Kasa çekmecesini aç          |      REST     |
| [UpdateTerminalData](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/updateterminaldata-verileri-guncelle) | Terminal verilerini güncelle | REST , INTENT |
| [SendGpioSignal](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/sendgpiosignal-gpio-sinyali-gonder)       | GPIO sinyali gönder          | REST , INTENT |

***

## 11. **Satış Sorguları**

| Method                                                                                                                                                                     | Açıklama                  |    Kullanım   |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | :-----------: |
| [GetSaleResult](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/getsaleresult-satis-sorgula)                                        | Satış sonucunu al         | REST , INTENT |
| [CompletedSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/completedsale-tamamlanmis-satis)                                    | Satış sonucunu al         |               |
| [GetReturnableSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/getreturnablesale-satis-iade-bilgilerini-al)                    | İade edilebilir satışı al | REST , INTENT |
| [GetMerchantSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/getmerchantsale-isyeri-satisini-sorgula)                          | Merchant satışını al      | REST , INTENT |
| [LastProcessedSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/lastprocessedsale-son-yapilan-satis-istegine-donulen-cevabi-al) | Son işlenen satış         | REST , INTENT |

***

## 12. **Özel Modlar (Kiosk / Uçuş)**

| Method                                                                                                                                        | Açıklama           |    Kullanım   |
| --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | :-----------: |
| [EnterKioskMode](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/enterkioskmode-kiosk-moduna-gir)      | Kiosk moduna gir   | REST , INTENT |
| [ExitKioskMode](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/exitkioskmode-kiosk-modundan-cik)      | Kiosk modundan çık | REST , INTENT |
| [EnterInflightMode](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/enterinflightmode-ucus-moduna-gir) | Uçuş moduna gir    | REST , INTENT |
| [ExitInflightMode](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/exitinflightmode-ucus-modundan-cik) | Uçuş modundan çık  | REST , INTENT |
| [EnterPinMode](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/enterpinmode-pin-moduna-gir)            | PIN moduna gir     | REST , INTENT |
| [ExitPinMode](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/exitpinmode-pin-modundan-cik)            | PIN modundan çık   | REST , INTENT |

***

## 13. **Diğer Bilgi Alma**

| Method                                                                                                                                             | Açıklama                   |    Kullanım   |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- | :-----------: |
| [Ping](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/ping-cihaz-iletisim-sorgula)                         | Cihaz ile iletişim sorgula |      REST     |
| [GetTurmobInfo](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/getturmobinfo-turmob-bilgilerini-al)        | Turmob bilgilerini al      | REST , INTENT |
| [QueryCustomerInfo](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/querycustomerinfo-gib-mukellef-sorgula) | GİB mükellef sorgula       | REST , INTENT |


# Pairing - Cihaz Eşleştirme

Cihaz Eşleştirme servisi, cihazın sistem ile ilk kez eşleşmesini sağlayan temel bir işlemdir. Cihazlar aynı ağ üzerinden ip almalıdır. Eşleşme normal şartlarda bir kereye mahsus yapılması yeterlidir. Ancak TransactionSequence değeri sürekli artacağı için günde en az bir kere run edilmesi hem bu değeri sıfırlayacak hem de cihazların doğru şekilde haberleştiği teyit edilmiş olacaktır.

***

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/Pairing">https://192.168.85.67:4567/Pairing</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/Pairing">http://192.168.85.67:4568/Pairing</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi</td></tr></tbody></table>

## İstek Örneği

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": 1,
        "Fingerprint": "{{fingerPrint}}"
    }
}
```

## Cevap Örneği

```json
{
    "HasError": false,
    "Message": "",
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 2,
        "TransactionDate": "2026-02-10T07:51:35.675069"
    }
}
```


# GetSaleResult - Satış Sorgula

Bu metot entegrasyon haberleşmesi esnasında ağda olabilecek sorunlardan kaynaklı kaybolan verinin yeniden çağrılabilmesi için kullanılır. Pos cihazının lokalindeki ve backende giden verileri çağırır.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/GetSaleResult">https://192.168.85.67:4567/GetSaleResult</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/GetSaleResult">http://192.168.85.67:4568/GetSaleResult</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}

#### Intent Aksiyonları

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Satış sonucu sorgulama isteği</td><td><code>pavopay.intent.action.get.sale</code></td></tr><tr><td>Cevap</td><td>Satış sonucu yanıtı</td><td><code>pavopay.intent.action.get.sale.result</code></td></tr></tbody></table>

***

#### AndroidManifest.xml Yapılandırması

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.get.sale.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `get.sale.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

<table><thead><tr><th width="214">Anahtar</th><th width="123.75390625" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">integer</td><td>Satış id'si. <strong>Id, SaleNumber veya OrderNo parametrelerinden bir tanesi kullanılmalıdır.</strong></td></tr><tr><td>SaleNumber <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Satış numarası. <strong>Id, SaleNumber veya OrderNo parametrelerinden bir tanesi kullanılmalıdır.</strong></td></tr><tr><td>OrderNo <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Sipariş numarası. <strong>Id, SaleNumber veya OrderNo parametrelerinden bir tanesi kullanılmalıdır.</strong></td></tr><tr><td>ReceiptImageEnabled</td><td align="center">boolean</td><td>Satış sonrası oluşan müşteri nüshasını ve iş yeri nüshalarını <strong>base64</strong> formatında geri döner. Varsayılan değeri <code>false</code>.</td></tr><tr><td>ReceiptJsonEnabled</td><td align="center">boolean</td><td>Satış sonrası oluşan müşteri nüshasını ve iş yeri nüshalarını <strong>JSON</strong> formatında geri döner. Varsayılan değeri <code>false</code>.</td></tr><tr><td>ReceiptTextEnabled</td><td align="center">boolean</td><td>Satış sonrası oluşan müşteri nüshasını ve iş yeri nüshalarını <strong>text</strong> formatında geri döner. Varsayılan değeri <code>false</code>.</td></tr></tbody></table>

### İstek Örneği

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "SaleNumber": "c3O04xTTxd"
    }
}
```

### Cevap Örneği

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 6,
        "TransactionDate": "2026-02-16T14:30:52.761118"
    },
    "Data": {
        "Id": 204167,
        "SaleNumber": "c3O04xTTxd",
        "IsOffline": false,
        "OrderNo": "204167",
        "TypeId": 1,
        "StatusId": 4,
        "SaleDate": "2026-02-16T14:30:35.437",
        "GrossPrice": 200.0,
        "TotalPrice": 190.0,
        "CurrencyCode": "TRY",
        "ExchangeRate": 1.0,
        "TotalVATAmount": 17.27,
        "MerchantId": 2688,
        "TerminalId": 14632,
        "TerminalSerialNo": "PAV960000079",
        "ApplicationId": 28,
        "MultiPayment": false,
        "MultiDocument": false,
        "GMUVersion": "1.0.1",
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "SendPhoneNotification": false,
        "SendEMailNotification": false,
        "AddedSaleItems": [
            {
                "Id": 229222,
                "SaleId": 204167,
                "StatusId": 1,
                "Name": "Ürün A (İndirimli)",
                "ItemQuantity": 1.0,
                "UnitPriceAmount": 100.0,
                "GrossPriceAmount": 100.0,
                "TotalPriceAmount": 85.5,
                "VATAmount": 7.77,
                "VATRate": 10.0,
                "UnitName": "Adet",
                "TaxGroupId": 112,
                "IsGeneric": true,
                "ConvertedTotal": 85.5
            },
            {
                "Id": 229223,
                "SaleId": 204167,
                "StatusId": 1,
                "Name": "Ürün B (Artırımlı)",
                "ItemQuantity": 1.0,
                "UnitPriceAmount": 100.0,
                "GrossPriceAmount": 100.0,
                "TotalPriceAmount": 104.5,
                "VATAmount": 9.5,
                "VATRate": 10.0,
                "UnitName": "Adet",
                "TaxGroupId": 112,
                "IsGeneric": true,
                "ConvertedTotal": 104.5
            }
        ],
        "AddedPriceEffects": [
            {
                "Id": 21930,
                "SaleId": 204167,
                "SaleItemId": 229222,
                "StatusId": 1,
                "PriceEffectTypeId": 1,
                "PriceEffectAmount": 10.0,
                "PriceEffectRate": 10.0,
                "ConvertedEffectAmount": 10.0
            },
            {
                "Id": 21931,
                "SaleId": 204167,
                "SaleItemId": 229223,
                "StatusId": 1,
                "PriceEffectTypeId": 4,
                "PriceEffectAmount": 10.0,
                "PriceEffectRate": 10.0,
                "ConvertedEffectAmount": 10.0
            },
            {
                "Id": 21932,
                "SaleId": 204167,
                "StatusId": 1,
                "PriceEffectTypeId": 2,
                "PriceEffectAmount": 10.0,
                "PriceEffectRate": 5.0,
                "ConvertedEffectAmount": 10.0
            }
        ],
        "AddedPayments": [
            {
                "Id": 201211,
                "SaleId": 204167,
                "StatusId": 2,
                "MerchantId": 2688,
                "PaymentAmount": 190.0,
                "PaymentTypeId": 1,
                "PaymentMediatorId": 1,
                "OperationTypeId": 1,
                "IsExternal": false,
                "CashPayment": {
                    "Id": 136338,
                    "PaymentId": 201211,
                    "SaleId": 204167,
                    "GivenAmount": 190.0,
                    "ChangeAmount": 0.0
                },
                "CurrencyCode": "TRY",
                "ExchangeRate": 1.0,
                "ConvertedTotal": 190.0,
                "MediatorPaymentReference": "c3O04xTTxd-2026-02-16T14:30:34.996180",
                "ExternalReference": "null"
            }
        ],
        "FinancialDocuments": [
            {
                "Id": 137442,
                "InvoiceNo": "8OC2026000000125",
                "DocumentNo": "019c6637-739b-7593-bf84-6849f52a5e30",
                "Type": {
                    "Id": 2,
                    "Name": "E-Archive",
                    "Cancellable": true
                }
            }
        ],
        "SaleUid": "019c6637-61fb-7ddd-9cae-922f0ff42727",
        "IsInFlightSale": false,
        "CancelRequested": false,
        "SaleInquieryLink": "p.overtech.com.tr/IQ?q=c3O04xTTxd",
        "IsSuspendedSale": false,
        "Taxes": [
            {
                "TaxRate": 10.0,
                "TotalTaxAmount": 17.27,
                "TotalAmount": 190.0
            }
        ]
    }
}
```


# StartSaleWithItems - Sepet İle Satış Başlat

İşlem sonucunda Pos cihazında satış başlatılır ve askıya alınır. Satış numarası ile birlikte başlatılan satış içeriğine dair cevap dönülür. Ödemeler daha sonradan [**`AddPaymentAndFinalizeSale`**](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/addpaymentandfinalizesale-odeme-ekle-ve-satisi-sonlandir) servisi ile gönderilir. sonrasında askıdaki satış tamamlanır.\
Alternatif olarak, [**`AddPayment`** ](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/addpayment-odeme-ekle)servisi de kullanılabilir, ancak bu servis satışı sonlandırmaz. Satışı sonlandırmak için ek olarak [**`FinalizeSale`** ](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/finalizesale-satisi-sonlandir)servisi çağrılmalıdır. Askıdaki bir satıştan, herhangi bir aşamada [**`AbandonSuspendedSale`** ](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/abandonsuspendedsale-askidaki-satisi-iptal-et)servisi ile vazgeçilebilir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/StartSaleWithItems">https://192.168.85.67:4567/StartSaleWithItems</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/StartSaleWithItems">http://192.168.85.67:4568/StartSaleWithItems</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="75.712158203125">Tür</th><th width="159.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Sepet ile satış başlatma isteği</td><td><code>pavopay.intent.action.start.sale.with.items</code></td></tr><tr><td>Cevap</td><td>Sepet ile satış başlatma yanıtı</td><td><code>pavopay.intent.action.start.sale.with.items.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.start.sale.with.items.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `start.sale.with.items.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

<table><thead><tr><th width="257.015625">Anahtar</th><th width="135.3828125">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>MainDocumentType*</td><td>int</td><td>Ana belge tipi. <code>1</code> (e-Fatura) olmalı</td></tr><tr><td>RefererApp*</td><td>string</td><td>Entegrasyon yapan uygulama adı. Boş olamaz</td></tr><tr><td>RefererAppVersion*</td><td>string</td><td>Uygulama versiyonu. Boş olamaz</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/addedsaleitems">AddedSaleItems</a>*</td><td>array</td><td>Satış kalemleri listesi. En az 1 ürün içermeli</td></tr><tr><td>GrossPrice*</td><td>double</td><td>Toplam brüt fiyat. Bedelsiz satış değilse > 0 olmalı</td></tr><tr><td>TotalPrice*</td><td>double</td><td>Toplam net fiyat. Bedelsiz satış değilse ≥ 0 olmalı</td></tr><tr><td>OrderNo</td><td>string</td><td>Benzersiz sipariş numarası. Daha önce kullanıldıysa hata verir</td></tr><tr><td>IsSuspendedSale</td><td>boolean</td><td>Asenkron satış modu. Default: <code>false</code></td></tr><tr><td>CurrencyCode</td><td>string</td><td>Para birimi kodu. Default: <code>"TRY"</code></td></tr><tr><td>ExchangeRate</td><td>double</td><td>Döviz kuru. TRY değilse zorunlu. Default: <code>1.0</code></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/priceeffect">PriceEffect</a></td><td>object</td><td>Satış bazlı indirim/artış bilgileri</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/customerparty">CustomerParty</a></td><td>object</td><td>Müşteri bilgileri. Tutar > 7500 TL ise zorunlu</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/allowedpaymentmediators">AllowedPaymentMediators</a></td><td>array</td><td>İzin verilen ödeme araçları listesi</td></tr><tr><td>DocumentNote</td><td>string/array</td><td>Belge notu. String veya array olabilir</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/additionalinfo">AdditionalInfo</a></td><td>array</td><td>Ek bilgiler (Key-Value çiftleri)</td></tr><tr><td>SendEMailNotification</td><td>boolean</td><td>E-posta bildirimi gönderilsin mi. Default: <code>false</code></td></tr><tr><td>SendPhoneNotification</td><td>boolean</td><td>SMS bildirimi gönderilsin mi. Default: <code>false</code></td></tr><tr><td>NotificationEMail</td><td>string</td><td>Bildirim e-posta adresi. Geçerli e-posta formatı olmalı</td></tr><tr><td>NotificationPhone</td><td>string</td><td>Bildirim telefon numarası. Maksimum 15 karakter</td></tr><tr><td>SelectedSlots</td><td>array</td><td><p>Kart okuyucu slotları. Örn: <code>["rf", "icc", "magneticStripe", "qr",</code></p><p><code>"manual"]</code></p></td></tr><tr><td>SelectedTerminals</td><td>array</td><td>Seçili terminal listesi</td></tr><tr><td>EnableAllTerminalsOnRetry</td><td>boolean</td><td>Hata durumunda tüm terminalleri aktifleştir. Default: <code>false</code></td></tr><tr><td>AllowDismissCardRead</td><td>boolean</td><td>Kart okuma iptal edilebilir mi. Default: <code>true</code></td></tr><tr><td>CardReadTimeout</td><td>int</td><td>Kart okuma timeout süresi (saniye). Default: <code>60</code></td></tr><tr><td>HeadUnmaskedCardNumber</td><td>int</td><td>Kart numarası başta gösterilecek hane sayısı. Default: <code>4</code></td></tr><tr><td>TailUnmaskedCardNumber</td><td>int</td><td>Kart numarası sonda gösterilecek hane sayısı. Default: <code>4</code></td></tr><tr><td>SendResponseBeforePrint</td><td>boolean</td><td>Yazdırmadan önce cevap dönsün mü. Default: <code>true</code></td></tr><tr><td>CheckNetworkBeforeSaleStart</td><td>boolean</td><td>Satış öncesi internet kontrolü yapılsın mı</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation">ReceiptInformation</a></td><td>object</td><td>Fiş bilgileri ve yazdırma ayarları</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/abandonoptions">AbandonOptions</a></td><td>object</td><td>Vazgeçme durumunda davranış ayarları</td></tr><tr><td>CancelPaymentLater</td><td>boolean</td><td>Ödeme daha sonra iptal edilebilir mi. Default: <code>true</code></td></tr><tr><td>ShowCreditCardMenu</td><td>boolean</td><td>Kredi kartı menüsü gösterilsin mi. Default: <code>true</code></td></tr><tr><td>SkipAmountCash</td><td>boolean</td><td>Nakit tutar girişi atlanabilir mi</td></tr><tr><td>TryAgainOnPaymentFailure</td><td>boolean</td><td>Ödeme hatasında yeniden denensin mi. Default: attended mod için <code>true</code>, unattended için <code>false</code></td></tr><tr><td>InstallmentCount</td><td>int</td><td>Taksit sayısı</td></tr><tr><td>ReturnUrl</td><td>string</td><td>İşlem sonrası dönüş URL'i</td></tr><tr><td>ContinuePaymentWithCardInserted</td><td>boolean</td><td>Kart takılıyken ödemeye devam edilsin mi. Default: <code>true</code></td></tr><tr><td>Reserved03</td><td>string</td><td>Özel kullanım alanı 03</td></tr><tr><td>SaleMinGrossPrice</td><td>double</td><td>Minimum satış brüt tutarı. Default: <code>0.01</code></td></tr><tr><td>SaleMinMultiPaymentAmount</td><td>double</td><td>Çoklu ödemede minimum tutar. Default: <code>0.10</code></td></tr><tr><td>AdisyonName</td><td>string</td><td>Adisyon adı (restoran satışları için)</td></tr><tr><td>AdisyonNo</td><td>string</td><td>Adisyon numarası (restoran satışları için)</td></tr><tr><td>AdisyonTableName</td><td>string</td><td>Adisyon masa adı (restoran satışları için)</td></tr><tr><td>AdisyonStaffName</td><td>string</td><td>Adisyon personel adı (restoran satışları için)</td></tr><tr><td>AdisyonOpenTime</td><td>string</td><td>Adisyon açılış zamanı ISO 8601 formatında (restoran satışları için)</td></tr></tbody></table>

***

## İstek Örneği

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "MainDocumentType": 1,
        "GrossPrice": 100,
        "TotalPrice": 100,
        "NotificationPhone": "",
        "CancelPaymentLater": true,
        "AddedSaleItems": [
            {
                "Name": "Ürün Adı",
                "Barcode": "8692462001408",
                "IsGeneric": false,
                "UnitCode": "C62",
                "TaxGroupCode": "KDV10",
                "ItemQuantity": 2,
                "UnitPriceAmount": 50,
                "GrossPriceAmount": 100,
                "TotalPriceAmount": 100
            }
        ]
    }
}
```

## Cevap Örneği

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 7,
        "TransactionDate": "2026-02-16T14:33:47.326964"
    },
    "Data": {
        "Id": 0,
        "SaleNumber": "H3O04xTWGo",
        "IsOffline": true,
        "TypeId": 1,
        "StatusId": 23,
        "SaleDate": "2026-02-16T14:33:46.658326",
        "GrossPrice": 100.0,
        "TotalPrice": 100.0,
        "CurrencyCode": "TRY",
        "ExchangeRate": 1.0,
        "MerchantId": 2688,
        "TerminalId": 14632,
        "TerminalSerialNo": "PAV960000079",
        "ApplicationId": 28,
        "MultiPayment": false,
        "MultiDocument": false,
        "GMUVersion": "1.0.1",
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "NotificationPhone": "",
        "SendPhoneNotification": false,
        "SendEMailNotification": false,
        "AddedSaleItems": [
            {
                "Id": 0,
                "StatusId": 1,
                "Name": "Ürün Adı",
                "ItemQuantity": 2.0,
                "UnitPriceAmount": 50.0,
                "GrossPriceAmount": 100.0,
                "TotalPriceAmount": 100.0,
                "UnitName": "Adet",
                "TaxGroupId": 112,
                "IsGeneric": false,
                "ConvertedTotal": 100.0,
                "Barcode": "8692462001408"
            }
        ],
        "AddedPriceEffects": [],
        "AddedPayments": [],
        "FinancialDocuments": [],
        "SaleUid": "019c663a-5c22-7eba-ad58-0e713e1a472f",
        "IsInFlightSale": false,
        "CancelRequested": false,
        "SaleInquieryLink ": "p.overtech.com.tr/H3O04xTWGo",
        "SaleInquieryLink": "p.overtech.com.tr/H3O04xTWGo",
        "IsSuspendedSale": true,
        "RemainingPaymentAmount": 100.0
    }
}
```

## İndirimli Satış :

```json
{
  "TransactionHandle": {
    "SerialNumber": "N500Z000028",
    "TransactionDate": "2023-12-23T15:30:00.000000",
    "TransactionSequence": 12,
    "Fingerprint": "abc123def456"
  },
  "Sale": {
    "MainDocumentType": 1,
    "RefererApp": "MyPOSApp",
    "RefererAppVersion": "1.0.0",
    "OrderNo": "ORD-2023-12-003",
    "GrossPrice": 200.00,
    "TotalPrice": 180.00,
    "PriceEffect": {
      "Type": 0,
      "Rate": 10
    },
    "AddedSaleItems": [
      {
        "Name": "Ürün B",
        "IsGeneric": true,
        "ItemQuantity": 2,
        "UnitPriceAmount": 100.00,
        "GrossPriceAmount": 200.00,
        "TotalPriceAmount": 200.00,
        "TaxGroupCode": "00016",
        "UnitCode": "C62"
      }
    ],
    "PaymentInformations": [
      {
        "Mediator": 2,
        "Amount": 180.00
      }
    ]
  }
} 
```

#### Karışık Ödeme (Nakit + Kredi Kartı) :

```json
{
  "TransactionHandle": {
    "SerialNumber": "N500Z000028",
    "TransactionDate": "2024-12-24T10:00:00.000000",
    "TransactionSequence": 3,
    "Fingerprint": "your_fingerprint"
  },
  "Sale": {
    "MainDocumentType": 1,
    "RefererApp": "MyPOSApp",
    "RefererAppVersion": "1.0.0",
    "OrderNo": "ORD-2024-003",
    "GrossPrice": 500.00,
    "TotalPrice": 500.00,
    "AddedSaleItems": [
      {
        "Name": "Ürün C",
        "IsGeneric": true,
        "ItemQuantity": 1,
        "UnitPriceAmount": 500.00,
        "GrossPriceAmount": 500.00,
        "TotalPriceAmount": 500.00,
        "TaxGroupCode": "00016",
        "UnitCode": "C62"
      }
    ],
    "PaymentInformations": [
      {
        "Mediator": 1,
        "Amount": 200.00,
        "GivenAmount": 200.00
      },
      {
        "Mediator": 2,
        "Amount": 300.00
      }
    ]
  }
}
```

#### Kurumsal Müşteri ile Satış :

```json
{
  "TransactionHandle": {
    "SerialNumber": "N500Z000028",
    "TransactionDate": "2024-12-24T10:00:00.000000",
    "TransactionSequence": 4,
    "Fingerprint": "your_fingerprint"
  },
  "Sale": {
    "MainDocumentType": 1,
    "RefererApp": "MyPOSApp",
    "RefererAppVersion": "1.0.0",
    "OrderNo": "ORD-2024-004",
    "GrossPrice": 1000.00,
    "TotalPrice": 1000.00,
    "AddedSaleItems": [
      {
        "Name": "Hizmet Bedeli",
        "IsGeneric": false,
        "ItemQuantity": 1,
        "UnitPriceAmount": 1000.00,
        "GrossPriceAmount": 1000.00,
        "TotalPriceAmount": 1000.00,
        "TaxGroupCode": "00016",
        "UnitCode": "C62"
      }
    ],
    "CustomerParty": {
      "CustomerType": 2,
      "CompanyName": "ABC Teknoloji A.Ş.",
      "TaxNumber": "1234567890",
      "TaxOfficeCode": "006251",
      "Country": "Türkiye",
      "City": "İstanbul",
      "District": "Kadıköy",
      "Address": "Caferağa Mah. Moda Cad. No:1",
      "EMail": "muhasebe@abctech.com",
      "IsEFaturaMerchant": true
    },
    "PaymentInformations": [
      {
        "Mediator": 2,
        "Amount": 1000.00
      }
    ]
  }
}
```

#### Dövizli Satış :

```json
{
  "TransactionHandle": {
    "SerialNumber": "N500Z000028",
    "TransactionDate": "2023-12-23T15:30:00.000000",
    "TransactionSequence": 15,
    "Fingerprint": "abc123def456"
  },
  "Sale": {
    "MainDocumentType": 1,
    "RefererApp": "MyPOSApp",
    "RefererAppVersion": "1.0.0",
    "OrderNo": "ORD-2023-12-006",
    "GrossPrice": 50.00,
    "TotalPrice": 50.00,
    "CurrencyCode": "USD",
    "ExchangeRate": 29.50,
    "AddedSaleItems": [
      {
        "Name": "Import Ürün",
        "IsGeneric": true,
        "ItemQuantity": 1,
        "UnitPriceAmount": 50.00,
        "GrossPriceAmount": 50.00,
        "TotalPriceAmount": 50.00,
        "TaxGroupCode": "00016",
        "UnitCode": "C62"
      }
    ],
    "PaymentInformations": [
      {
        "Mediator": 2,
        "Amount": 50.00,
        "CurrencyCode": "USD",
        "ExchangeRate": 29.50
      }
    ]
  }
}
```

#### Fiş Bilgileri ile Satış :

```json
{
  "TransactionHandle": {
    "SerialNumber": "N500Z000028",
    "TransactionDate": "2023-12-23T15:30:00.000000",
    "TransactionSequence": 16,
    "Fingerprint": "abc123def456"
  },
  "Sale": {
    "MainDocumentType": 1,
    "RefererApp": "MyPOSApp",
    "RefererAppVersion": "1.0.0",
    "OrderNo": "ORD-2023-12-007",
    "GrossPrice": 150.00,
    "TotalPrice": 150.00,
    "AddedSaleItems": [
      {
        "Name": "Ürün D",
        "IsGeneric": true,
        "ItemQuantity": 1,
        "UnitPriceAmount": 150.00,
        "GrossPriceAmount": 150.00,
        "TotalPriceAmount": 150.00,
        "TaxGroupCode": "00016",
        "UnitCode": "C62"
      }
    ],
    "PaymentInformations": [
      {
        "Mediator": 2,
        "Amount": 150.00
      }
    ],
    "ReceiptInformation": {
      "ReceiptImageEnabled": true,
      "ReceiptJsonEnabled": true,
      "ReceiptWidth": "80mm",
      "PrintCustomerReceipt": true,
      "PrintMerchantReceipt": true
    }
  }
}
```

#### Satır Bazlı İndirimli Satış :

```json
{
  "TransactionHandle": {
    "SerialNumber": "N500Z000028",
    "TransactionDate": "2023-12-23T15:30:00.000000",
    "TransactionSequence": 17,
    "Fingerprint": "abc123def456"
  },
  "Sale": {
    "MainDocumentType": 1,
    "RefererApp": "MyPOSApp",
    "RefererAppVersion": "1.0.0",
    "OrderNo": "ORD-2023-12-008",
    "GrossPrice": 300.00,
    "TotalPrice": 280.00,
    "AddedSaleItems": [
      {
        "Name": "Ürün E (İndirimli)",
        "IsGeneric": true,
        "ItemQuantity": 1,
        "UnitPriceAmount": 200.00,
        "GrossPriceAmount": 200.00,
        "TotalPriceAmount": 180.00,
        "TaxGroupCode": "00016",
        "UnitCode": "C62",
        "PriceEffect": {
          "Type": 2,
          "Rate": 10
        }
      },
      {
        "Name": "Ürün F",
        "IsGeneric": true,
        "ItemQuantity": 1,
        "UnitPriceAmount": 100.00,
        "GrossPriceAmount": 100.00,
        "TotalPriceAmount": 100.00,
        "TaxGroupCode": "00016",
        "UnitCode": "C62"
      }
    ],
    "PaymentInformations": [
      {
        "Mediator": 2,
        "Amount": 280.00
      }
    ]
  }
}
```

#### Başarılı Renposne :

```json
{
  "HasError": false,
  "ErrorCode": 0,
  "Message": "",
  "TransactionHandle": {
    "SerialNumber": "N500Z000028",
    "Fingerprint": "device_fingerprint",
    "TransactionSequence": 11,
    "TransactionDate": "2023-12-23T15:30:05.000000"
  },
  "Data": {
    "Id": 12345,
    "SaleNumber": "OT202312230001",
    "OrderNo": "ORD-2023-12-001",
    "StatusId": 1,
    "GrossPrice": 100.00,
    "TotalPrice": 100.00,
    ...
  }
}
```


# JewellerySale - Kuyum Satış

Kuyum Satış işlemlerinin gerçekleştirildiği servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/JewellerySale">https://192.168.85.67:4567/JewellerySale</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/JewellerySale">http://192.168.85.67:4568/JewellerySale</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Kuyum satış isteği</td><td><code>pavopay.intent.action.jewellery.sale</code></td></tr><tr><td>Cevap</td><td>Kuyum satış yanıtı</td><td><code>pavopay.intent.action.jewellery.sale.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.jewellery.sale.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `jewellery.sale.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

| Anahtar                                                                                                 | Tip     | Açıklama                                                                                                                               |
| ------------------------------------------------------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| RefererApp\*                                                                                            | string  | Entegrasyon yapan uygulama adı. Boş olamaz                                                                                             |
| RefererAppVersion\*                                                                                     | string  | Uygulama versiyonu. Boş olamaz                                                                                                         |
| JewelleryItem\*                                                                                         | string  | Kuyumculuk ürün adı. Boş olamaz                                                                                                        |
| TaxGroupCode\*                                                                                          | string  | Vergi grubu kodu. Özel matrah içeren geçerli kod olmalı                                                                                |
| GramPrice\*                                                                                             | double  | Gram başına fiyat. > 0 olmalı                                                                                                          |
| GramWeight\*                                                                                            | double  | Gram ağırlığı. > 0 olmalı                                                                                                              |
| LaborCostPerGram\*                                                                                      | double  | Gram başına işçilik ücreti. ≥ 0 olmalı                                                                                                 |
| SingleLaborCost\*                                                                                       | double  | Tek seferlik işçilik ücreti. ≥ 0 olmalı                                                                                                |
| TotalPrice\*                                                                                            | double  | Toplam fiyat. > 0 olmalı. (GramWeight \* GramPrice) + (GramWeight \* LaborCostPerGram) + SingleLaborCost'a eşit olmalı                 |
| [CustomerParty](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/customerparty)             | object  | Müşteri bilgileri. Tutar > jewelleryAnonymousInvoiceLimit (50.000 TL) ise zorunlu                                                      |
| [PaymentInformations](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/paymentinformations) | array   | Ödeme aracı bilgileri listesi                                                                                                          |
| [ExternalPayments](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/externalpayments)       | array   | Harici ödeme bilgileri listesi                                                                                                         |
| SendEMailNotification                                                                                   | boolean | E-posta bildirimi gönderilsin mi. Default: `false`                                                                                     |
| SendPhoneNotification                                                                                   | boolean | SMS bildirimi gönderilsin mi. Default: `false`                                                                                         |
| NotificationEMail                                                                                       | string  | Bildirim e-posta adresi. Geçerli e-posta formatı olmalı                                                                                |
| NotificationPhone                                                                                       | string  | Bildirim telefon numarası                                                                                                              |
| SelectedSlots                                                                                           | array   | <p>Kart okuyucu slotları. Örn: <code>\["rf", "icc",</code></p><p><code>"magneticStripe", "qr",</code></p><p><code>"manual"]</code></p> |
| SelectedTerminals                                                                                       | array   | Seçili terminal listesi                                                                                                                |
| EnableAllTerminalsOnRetry                                                                               | boolean | Hata durumunda tüm terminalleri aktifleştir. Default: `false`                                                                          |
| AllowDismissCardRead                                                                                    | boolean | Kart okuma iptal edilebilir mi. Default: `true`                                                                                        |
| CardReadTimeout                                                                                         | int     | Kart okuma timeout süresi (saniye). Default: `60`                                                                                      |
| HeadUnmaskedCardNumber                                                                                  | int     | Kart numarası başta gösterilecek hane sayısı. Default: `4`                                                                             |
| TailUnmaskedCardNumber                                                                                  | int     | Kart numarası sonda gösterilecek hane sayısı. Default: `4`                                                                             |
| SendResponseBeforePrint                                                                                 | boolean | Yazdırmadan önce cevap dönsün mü. Default: `true`                                                                                      |
| [ReceiptInformation](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation)   | object  | Fiş bilgileri ve yazdırma ayarları                                                                                                     |
| CancelPaymentLater                                                                                      | boolean | Ödeme daha sonra iptal edilebilir mi. Default: `true`                                                                                  |
| ShowCreditCardMenu                                                                                      | boolean | Kredi kartı menüsü gösterilsin mi. Default: `true`                                                                                     |
| SkipAmountCash                                                                                          | boolean | Nakit tutar girişi atlanabilir mi                                                                                                      |
| TryAgainOnPaymentFailure                                                                                | boolean | Ödeme hatasında yeniden denensin mi. Default: attended mod için `true`, unattended için `false`                                        |
| InstallmentCount                                                                                        | int     | Taksit sayısı                                                                                                                          |
| OrderNo                                                                                                 | string  | Sipariş numarası                                                                                                                       |

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "TotalPrice": 350,
        "JewelleryItem": "Bilezik",
        "TaxGroupCode": "805",
        "GramPrice": 15,
        "GramWeight": 10,
        "LaborCostPerGram": 10,
        "SingleLaborCost": 100,
        "SendPhoneNotification": false,
        "SendEMailNotification": true,
        "NotificationPhone": "",
        "NotificationEMail": "me@info.com",
        "ShowCreditCardMenu": false,
        "SkipAmountCash": false,
        "AskCustomer": false,
        "SendResponseBeforePrint": false,
        "PaymentInformations": [
            {
                "Mediator": 1,
                "Amount": 150
            },
            {
                "Mediator": 2,
                "Amount": 200
            }
        ],
        "ReceiptInformation": {
            "ReceiptImageEnabled": false,
            "ReceiptJsonEnabled": false,
            "ReceiptTextEnabled": false,
            "ReceiptWidth": "58mm",
            "PrintCustomerReceipt": true,
            "PrintCustomerReceiptCopy": false,
            "PrintMerchantReceipt": true
        },
        "CustomerParty": {
            "CustomerType": 1,
            "FirstName": "John",
            "MiddleName": "",
            "FamilyName": "Doe",
            "CompanyName": "",
            "TaxOfficeCode": "",
            "TaxNumber": "11111111111",
            "Phone": "",
            "EMail": "",
            "Country": "Türkiye",
            "City": "Ankara",
            "District": "Çankaya",
            "Neighborhood": "",
            "Address": ""
        }
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 10,
        "TransactionDate": "2026-02-16T14:38:31.661286"
    },
    "Data": {
        "Id": 0,
        "SaleNumber": "73O04xU0hm",
        "IsOffline": true,
        "TypeId": 1,
        "StatusId": 4,
        "SaleDate": "2026-02-16T14:37:37.245759",
        "GrossPrice": 350.0,
        "TotalPrice": 350.0,
        "CurrencyCode": "TRY",
        "ExchangeRate": 1.0,
        "TotalVATAmount": 33.34,
        "MerchantId": 2688,
        "TerminalId": 14632,
        "TerminalSerialNo": "PAV960000079",
        "ApplicationId": 59,
        "MultiPayment": true,
        "MultiDocument": false,
        "GMUVersion": "1.0.1",
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "NotificationPhone": "",
        "SendPhoneNotification": false,
        "NotificationEMail": "me@info.com",
        "SendEMailNotification": true,
        "AddedSaleItems": [
            {
                "Id": 0,
                "StatusId": 1,
                "Name": "Bilezik",
                "ItemQuantity": 10.0,
                "UnitPriceAmount": 15.0,
                "GrossPriceAmount": 150.0,
                "TotalPriceAmount": 150.0,
                "VATAmount": 0.0,
                "VATRate": 0.0,
                "UnitName": "GR",
                "TaxGroupId": 96,
                "IsGeneric": false,
                "ConvertedTotal": 150.0
            },
            {
                "Id": 0,
                "StatusId": 1,
                "Name": "Gram Başı İşçilik",
                "ItemQuantity": 1.0,
                "UnitPriceAmount": 10.0,
                "GrossPriceAmount": 100.0,
                "TotalPriceAmount": 100.0,
                "VATAmount": 16.67,
                "VATRate": 20.0,
                "UnitName": "GR",
                "TaxGroupId": 48,
                "IsGeneric": false,
                "ConvertedTotal": 100.0
            },
            {
                "Id": 0,
                "StatusId": 1,
                "Name": "Tek İşçilik",
                "ItemQuantity": 1.0,
                "UnitPriceAmount": 100.0,
                "GrossPriceAmount": 100.0,
                "TotalPriceAmount": 100.0,
                "VATAmount": 16.67,
                "VATRate": 20.0,
                "UnitName": "Adet",
                "TaxGroupId": 48,
                "IsGeneric": false,
                "ConvertedTotal": 100.0
            }
        ],
        "AddedPriceEffects": [],
        "AddedPayments": [
            {
                "Id": 0,
                "SaleId": 0,
                "StatusId": 2,
                "MerchantId": 2688,
                "PaymentAmount": 150.0,
                "PaymentTypeId": 1,
                "PaymentMediatorId": 1,
                "OperationTypeId": 1,
                "IsExternal": false,
                "CashPayment": {
                    "Id": 0,
                    "PaymentId": 0,
                    "SaleId": 0,
                    "GivenAmount": 150.0,
                    "ChangeAmount": 0.0
                },
                "CurrencyCode": "TRY",
                "ExchangeRate": 1.0,
                "ConvertedTotal": 150.0,
                "MediatorPaymentReference": "73O04xU0hm-2026-02-16T14:37:29.590582",
                "ExternalReference": "null"
            },
            {
                "Id": 0,
                "SaleId": 0,
                "StatusId": 2,
                "MerchantId": 2688,
                "PaymentAmount": 200.0,
                "ReservedText": "000027",
                "PaymentTypeId": 2,
                "PaymentMediatorId": 2,
                "OperationTypeId": 1,
                "IsExternal": false,
                "OnlinePayment": {
                    "Id": 0,
                    "PaymentId": 0,
                    "SaleId": 0,
                    "PaymentMediatorId": 2,
                    "CardNo": "3756*******0017",
                    "TransactionNo": "7",
                    "BatchNo": "526",
                    "AuthorizationCode": "000027",
                    "Online": "604700052578",
                    "AcquirerTransaction": "0000604700052578",
                    "AcquirerName": "Test Bankası",
                    "AcquirerId": "1",
                    "ResponseCode": "00",
                    "AdditionalData": "{\"CardDomainText\":\"Yurt İçi\",\"CardBrandText\":\"Amex\",\"CardTypeText\":\"Kredi\",\"IssuerId\":62,\"TerminalId\":\"10006574\",\"AcquirerSectionName\":null}"
                },
                "CurrencyCode": "TRY",
                "ExchangeRate": 1.0,
                "ConvertedTotal": 200.0,
                "MediatorPaymentReference": "73O04xU0hm-2026-02-16T14:37:33.593856",
                "ExternalReference": "null"
            }
        ],
        "CustomerParty": {
            "Id": 0,
            "CustomerTypeId": 1,
            "TaxNumber": "11111111111",
            "FirstName": "John",
            "FamilyName": "Doe",
            "PhoneNo": "",
            "EMail": "",
            "Country": "Türkiye",
            "City": "Ankara",
            "District": "Çankaya",
            "Neighborhood": "",
            "Address": "",
            "IsRegistered": false
        },
        "FinancialDocuments": [
            {
                "Id": 0,
                "InvoiceNo": "8OC2026000000127",
                "DocumentNo": "019c663d-e204-78d1-911a-e57689c53677",
                "Type": {
                    "Id": 2,
                    "Name": "E-Arşiv",
                    "Cancellable": true
                }
            }
        ],
        "SaleUid": "019c663d-c173-7f0c-b355-7c575781b3eb",
        "IsInFlightSale": false,
        "CancelRequested": false,
        "SaleInquieryLink ": "p.overtech.com.tr/73O04xU0hm",
        "SaleInquieryLink": "p.overtech.com.tr/73O04xU0hm",
        "IsSuspendedSale": false,
        "RemainingPaymentAmount": 350.0,
        "Taxes": [
            {
                "TaxRate": 0.0,
                "TotalTaxAmount": 0.0,
                "TotalAmount": 150.0
            },
            {
                "TaxRate": 20.0,
                "TotalTaxAmount": 33.34,
                "TotalAmount": 200.0
            }
        ]
    }
}
```


# AdvanceSale - Avans Ödeme

Avans Ödeme işlemlerinin gerçekleştirildiği servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/AdvanceSale">https://192.168.85.67:4567/AdvanceSale</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/AdvanceSale">http://192.168.85.67:4568/AdvanceSale</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Avans ödeme isteği</td><td><code>pavopay.intent.action.advance.sale</code></td></tr><tr><td>Cevap</td><td>Avans ödeme yanıtı</td><td><code>pavopay.intent.action.advance.sale.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.advance.sale.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `advance.sale.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

<table><thead><tr><th width="302.8203125">Anahtar</th><th width="99.0234375">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>RefererApp*</td><td>string</td><td>Entegrasyon yapan uygulama adı. Boş olamaz</td></tr><tr><td>RefererAppVersion*</td><td>string</td><td>Uygulama versiyonu. Boş olamaz</td></tr><tr><td>TotalAmount*</td><td>double</td><td>Toplam tutar. > 0 olmalı</td></tr><tr><td>SaleReason*</td><td>string</td><td>Satış nedeni. Boş olamaz</td></tr><tr><td>CurrencyCode</td><td>string</td><td>Para birimi kodu. Default: <code>"TRY"</code></td></tr><tr><td>ExchangeRate</td><td>double</td><td>Döviz kuru. CurrencyCode ≠ "TRY" ise zorunlu. Default: <code>1.0</code></td></tr><tr><td>InvoiceData</td><td>array</td><td>Fatura bilgileri listesi (CurrentSale için zorunlu). Maksimum 15 fatura</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/customerparty">CustomerParty</a></td><td>object</td><td>Müşteri bilgileri. Tutar > 7500 TL ise zorunlu</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/paymentinformations">PaymentInformations</a></td><td>array</td><td>Ödeme aracı bilgileri listesi</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/externalpayments">ExternalPayments</a></td><td>array</td><td>Harici ödeme bilgileri listesi</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/allowedpaymentmediators">AllowedPaymentMediators</a></td><td>array</td><td>İzin verilen ödeme araçları listesi</td></tr><tr><td>SendEMailNotification</td><td>boolean</td><td>E-posta bildirimi gönderilsin mi. Default: <code>false</code></td></tr><tr><td>SendPhoneNotification</td><td>boolean</td><td>SMS bildirimi gönderilsin mi. Default: <code>false</code></td></tr><tr><td>NotificationEMail</td><td>string</td><td>Bildirim e-posta adresi. Geçerli e-posta formatı olmalı</td></tr><tr><td>NotificationPhone</td><td>string</td><td>Bildirim telefon numarası</td></tr><tr><td>SelectedSlots</td><td>array</td><td><p>Kart okuyucu slotları. Örn: <code>["rf", "icc",</code></p><p><code>"magneticStripe", "qr", "manual"]</code></p></td></tr><tr><td>SelectedTerminals</td><td>array</td><td>Seçili terminal listesi</td></tr><tr><td>EnableAllTerminalsOnRetry</td><td>boolean</td><td>Hata durumunda tüm terminalleri aktifleştir. Default: <code>false</code></td></tr><tr><td>AllowDismissCardRead</td><td>boolean</td><td>Kart okuma iptal edilebilir mi. Default: <code>true</code></td></tr><tr><td>CardReadTimeout</td><td>int</td><td>Kart okuma timeout süresi (saniye). Default: <code>60</code></td></tr><tr><td>HeadUnmaskedCardNumber</td><td>int</td><td>Kart numarası başta gösterilecek hane sayısı. Default: <code>4</code></td></tr><tr><td>TailUnmaskedCardNumber</td><td>int</td><td>Kart numarası sonda gösterilecek hane sayısı. Default: <code>4</code></td></tr><tr><td>SendResponseBeforePrint</td><td>boolean</td><td>Yazdırmadan önce cevap dönsün mü. Default: <code>true</code></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation">ReceiptInformation</a></td><td>object</td><td>Fiş bilgileri ve yazdırma ayarları</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/abandonoptions">AbandonOptions</a></td><td>object</td><td>Vazgeçme durumunda davranış ayarları</td></tr><tr><td>CancelPaymentLater</td><td>boolean</td><td>Ödeme daha sonra iptal edilebilir mi. Default: <code>true</code></td></tr><tr><td>ShowCreditCardMenu</td><td>boolean</td><td>Kredi kartı menüsü gösterilsin mi. Default: <code>true</code></td></tr><tr><td>SkipAmountCash</td><td>boolean</td><td>Nakit tutar girişi atlanabilir mi</td></tr><tr><td>TryAgainOnPaymentFailure</td><td>boolean</td><td>Ödeme hatasında yeniden denensin mi. Default: attended mod için <code>true</code>, unattended için <code>false</code></td></tr><tr><td>InstallmentCount</td><td>int</td><td>Taksit sayısı</td></tr><tr><td>OrderNo</td><td>string</td><td>Sipariş numarası</td></tr><tr><td>ReturnUrl</td><td>string</td><td>İşlem sonrası dönüş URL'i</td></tr><tr><td>ReferOtherMediatorsToRetryPayment</td><td>boolean</td><td>Ödeme hatasında diğer ödeme araçlarına yönlendirilsin mi. Default: <code>true</code></td></tr></tbody></table>

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "TotalAmount": 100,
        "SaleReason": "Test",
        "SendPhoneNotification": false,
        "SendEMailNotification": true,
        "NotificationPhone": "",
        "NotificationEMail": "me@info.com",
        "ShowCreditCardMenu": false,
        "SkipAmountCash": true,
        "AskCustomer": false,
        "SendResponseBeforePrint": true,
        "ReferOtherMediatorsToRetryPayment": true,
        "AbandonOptions": {
            "IsVoid": true,
            "EnableRefundMediatorsOnVoidFailure": true
        },
        "PaymentInformations": [
            {
                "Mediator": 1,
                "Amount": 10
            },
            {
                "Mediator": 2,
                "Amount": 90
            }
        ],
        "ReceiptInformation": {
            "ReceiptImageEnabled": false,
            "ReceiptJsonEnabled": false,
            "ReceiptTextEnabled": false,
            "ReceiptWidth": "58mm",
            "PrintCustomerReceipt": true,
            "PrintCustomerReceiptCopy": false,
            "PrintMerchantReceipt": true
        },
        "CustomerParty": {
            "CustomerType": 1,
            "FirstName": "John",
            "MiddleName": "",
            "FamilyName": "Doe",
            "CompanyName": "",
            "TaxOfficeCode": "",
            "TaxNumber": "11111111111",
            "Phone": "",
            "EMail": "",
            "Country": "Türkiye",
            "City": "Ankara",
            "District": "Çankaya",
            "Neighborhood": "",
            "Address": ""
        }
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 11,
        "TransactionDate": "2026-02-16T14:40:08.541886"
    },
    "Data": {
        "Id": 0,
        "SaleNumber": "3O04xU2KP",
        "IsOffline": true,
        "TypeId": 2,
        "StatusId": 4,
        "SaleDate": "2026-02-16T14:40:07.878721",
        "GrossPrice": 100.0,
        "TotalPrice": 100.0,
        "CurrencyCode": "TRY",
        "ExchangeRate": 1.0,
        "MerchantId": 2688,
        "TerminalId": 14632,
        "TerminalSerialNo": "PAV960000079",
        "ApplicationId": 60,
        "Reserved01": "Test",
        "MultiPayment": true,
        "MultiDocument": false,
        "GMUVersion": "1.0.1",
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "NotificationPhone": "",
        "SendPhoneNotification": false,
        "NotificationEMail": "me@info.com",
        "SendEMailNotification": true,
        "AddedSaleItems": [
            {
                "Id": 0,
                "StatusId": 1,
                "Name": "Avans Ödeme",
                "ItemQuantity": 1.0,
                "UnitPriceAmount": 100.0,
                "GrossPriceAmount": 100.0,
                "TotalPriceAmount": 100.0,
                "VATRate": 0.0,
                "UnitName": "KG",
                "IsGeneric": false,
                "ConvertedTotal": 100.0
            }
        ],
        "AddedPriceEffects": [],
        "AddedPayments": [
            {
                "Id": 0,
                "SaleId": 0,
                "StatusId": 2,
                "MerchantId": 2688,
                "PaymentAmount": 10.0,
                "PaymentTypeId": 1,
                "PaymentMediatorId": 1,
                "OperationTypeId": 1,
                "IsExternal": false,
                "CashPayment": {
                    "Id": 0,
                    "PaymentId": 0,
                    "SaleId": 0,
                    "GivenAmount": 10.0,
                    "ChangeAmount": 0.0
                },
                "CurrencyCode": "TRY",
                "ExchangeRate": 1.0,
                "ConvertedTotal": 10.0,
                "MediatorPaymentReference": "3O04xU2KP-2026-02-16T14:40:03.125379",
                "ExternalReference": "null"
            },
            {
                "Id": 0,
                "SaleId": 0,
                "StatusId": 2,
                "MerchantId": 2688,
                "PaymentAmount": 90.0,
                "ReservedText": "000028",
                "PaymentTypeId": 2,
                "PaymentMediatorId": 2,
                "OperationTypeId": 1,
                "IsExternal": false,
                "OnlinePayment": {
                    "Id": 0,
                    "PaymentId": 0,
                    "SaleId": 0,
                    "PaymentMediatorId": 2,
                    "CardNo": "3756*******0017",
                    "TransactionNo": "8",
                    "BatchNo": "526",
                    "AuthorizationCode": "000028",
                    "Online": "604700052665",
                    "AcquirerTransaction": "0000604700052665",
                    "AcquirerName": "Test Bankası",
                    "AcquirerId": "1",
                    "ResponseCode": "00",
                    "AdditionalData": "{\"CardDomainText\":\"Yurt İçi\",\"CardBrandText\":\"Amex\",\"CardTypeText\":\"Kredi\",\"IssuerId\":62,\"TerminalId\":\"10006574\",\"AcquirerSectionName\":null}"
                },
                "CurrencyCode": "TRY",
                "ExchangeRate": 1.0,
                "ConvertedTotal": 90.0,
                "MediatorPaymentReference": "3O04xU2KP-2026-02-16T14:40:03.390945",
                "ExternalReference": "null"
            }
        ],
        "CustomerParty": {
            "Id": 0,
            "CustomerTypeId": 1,
            "TaxNumber": "11111111111",
            "FirstName": "John",
            "FamilyName": "Doe",
            "PhoneNo": "",
            "EMail": "",
            "Country": "Türkiye",
            "City": "Ankara",
            "District": "Çankaya",
            "Neighborhood": "",
            "Address": "",
            "IsRegistered": false
        },
        "FinancialDocuments": [
            {
                "Id": 0,
                "InvoiceNo": "1BF2026000000004",
                "DocumentNo": "019c6640-2db2-738b-ae49-0d4b5d6d8156"
            }
        ],
        "SaleUid": "019c6640-1869-7381-a5da-3f58fb408d8c",
        "IsInFlightSale": false,
        "CancelRequested": false,
        "SaleInquieryLink ": "p.overtech.com.tr/3O04xU2KP",
        "SaleInquieryLink": "p.overtech.com.tr/3O04xU2KP",
        "IsSuspendedSale": false,
        "RemainingPaymentAmount": 100.0,
        "Taxes": []
    }
}
```


# CurrentSale - Cari Ödeme

Cari Ödeme işlemlerinin gerçekleştirildiği servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/CurrentSale">https://192.168.85.67:4567/CurrentSale</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/CurrentSale">http://192.168.85.67:4568/CurrentSale</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Cari ödeme isteği</td><td><code>pavopay.intent.action.current.sale</code></td></tr><tr><td>Cevap</td><td>Cari ödeme yanıtı</td><td><code>pavopay.intent.action.current.sale.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.current.sale.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `current.sale.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

| Anahtar                                                                                                         | Tip     | Açıklama                                                                                                                               |
| --------------------------------------------------------------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| RefererApp\*                                                                                                    | string  | Entegrasyon yapan uygulama adı. Boş olamaz                                                                                             |
| RefererAppVersion\*                                                                                             | string  | Uygulama versiyonu. Boş olamaz                                                                                                         |
| TotalAmount\*                                                                                                   | double  | Toplam tutar. > 0 olmalı                                                                                                               |
| SaleReason\*                                                                                                    | string  | Satış nedeni. Boş olamaz                                                                                                               |
| [InvoiceData](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/invoicedata)\*                       | array   | Fatura bilgileri listesi. **Zorunludur**. Maksimum 15 fatura, boş liste gönderilemez                                                   |
| CurrencyCode                                                                                                    | string  | Para birimi kodu. Default: `"TRY"`                                                                                                     |
| ExchangeRate                                                                                                    | double  | Döviz kuru. CurrencyCode ≠ "TRY" ise zorunlu. Default: `1.0`                                                                           |
| [CustomerParty](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/customerparty)                     | object  | Müşteri bilgileri. Tutar > 7500 TL ise zorunlu                                                                                         |
| [PaymentInformations](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/paymentinformations)         | array   | Ödeme aracı bilgileri listesi                                                                                                          |
| [ExternalPayments](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/externalpayments)               | array   | Harici ödeme bilgileri listesi                                                                                                         |
| [AllowedPaymentMediators](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/allowedpaymentmediators) | array   | İzin verilen ödeme araçları listesi                                                                                                    |
| SendEMailNotification                                                                                           | boolean | E-posta bildirimi gönderilsin mi. Default: `false`                                                                                     |
| SendPhoneNotification                                                                                           | boolean | SMS bildirimi gönderilsin mi. Default: `false`                                                                                         |
| NotificationEMail                                                                                               | string  | Bildirim e-posta adresi. Geçerli e-posta formatı olmalı                                                                                |
| NotificationPhone                                                                                               | string  | Bildirim telefon numarası                                                                                                              |
| SelectedSlots                                                                                                   | array   | <p>Kart okuyucu slotları. Örn: <code>\["rf", "icc",</code></p><p><code>"magneticStripe", "qr",</code></p><p><code>"manual"]</code></p> |
| SelectedTerminals                                                                                               | array   | Seçili terminal listesi                                                                                                                |
| EnableAllTerminalsOnRetry                                                                                       | boolean | Hata durumunda tüm terminalleri aktifleştir. Default: `false`                                                                          |
| AllowDismissCardRead                                                                                            | boolean | Kart okuma iptal edilebilir mi. Default: `true`                                                                                        |
| CardReadTimeout                                                                                                 | int     | Kart okuma timeout süresi (saniye). Default: `60`                                                                                      |
| HeadUnmaskedCardNumber                                                                                          | int     | Kart numarası başta gösterilecek hane sayısı. Default: `4`                                                                             |
| TailUnmaskedCardNumber                                                                                          | int     | Kart numarası sonda gösterilecek hane sayısı. Default: `4`                                                                             |
| SendResponseBeforePrint                                                                                         | boolean | Yazdırmadan önce cevap dönsün mü. Default: `true`                                                                                      |
| [ReceiptInformation](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation)           | object  | Fiş bilgileri ve yazdırma ayarları                                                                                                     |
| [AbandonOptions](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/abandonoptions)                   | object  | Vazgeçme durumunda davranış ayarları                                                                                                   |
| CancelPaymentLater                                                                                              | boolean | Ödeme daha sonra iptal edilebilir mi. Default: `true`                                                                                  |
| ShowCreditCardMenu                                                                                              | boolean | Kredi kartı menüsü gösterilsin mi. Default: `true`                                                                                     |
| SkipAmountCash                                                                                                  | boolean | Nakit tutar girişi atlanabilir mi                                                                                                      |
| TryAgainOnPaymentFailure                                                                                        | boolean | Ödeme hatasında yeniden denensin mi. Default: attended mod için `true`, unattended için `false`                                        |
| InstallmentCount                                                                                                | int     | Taksit sayısı                                                                                                                          |
| OrderNo                                                                                                         | string  | Sipariş numarası                                                                                                                       |
| ReturnUrl                                                                                                       | string  | İşlem sonrası dönüş URL'i                                                                                                              |
| ReferOtherMediatorsToRetryPayment                                                                               | boolean | Ödeme hatasında diğer ödeme araçlarına yönlendirilsin mi. Default: `true`                                                              |

***

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "TotalAmount": 500.0,
        "SaleReason": "Cari İşlem Tahsilatı",
        "InvoiceData": [
            {
                "InvoiceNo": "GYD2025000000248",
                "InvoiceDate": "2025-03-21"
            },
            {
                "InvoiceNo": "GYD2025000000249",
                "InvoiceDate": "2025-03-22"
            }
        ],
        "SendPhoneNotification": true,
        "SendEMailNotification": true,
        "NotificationPhone": "905359470484",
        "NotificationEMail": "enes.meyzin@pavo.com.tr",
        "ShowCreditCardMenu": false,
        "SkipAmountCash": false,
        "AskCustomer": false,
        "SendResponseBeforePrint": false,
        "ReferOtherMediatorsToRetryPayment": false,
        "AbandonOptions": {
            "IsVoid": true,
            "EnableRefundMediatorsOnVoidFailure": true
        },
        "PaymentInformations": [
            {
                "Mediator": 1,
                "Amount": 500.0
            }
        ],
        "ReceiptInformation": {
            "ReceiptImageEnabled": true,
            "ReceiptJsonEnabled": false,
            "ReceiptTextEnabled": false,
            "ReceiptWidth": "80mm",
            "PrintCustomerReceipt": true,
            "PrintCustomerReceiptCopy": true,
            "PrintMerchantReceipt": true
        },
        "CustomerParty": {
            "CustomerType": 1,
            "FirstName": "HAKAN",
            "MiddleName": null,
            "FamilyName": "COŞKUN",
            "CompanyName": null,
            "TaxOfficeCode": null,
            "TaxOfficeName": "ORDU",
            "TaxNumber": "66943147370",
            "Phone": "5325112510",
            "EMail": "hakan@nebil.com.tr",
            "Country": "Türkiye",
            "City": "ORDU",
            "District": "ALTİNORDU",
            "Neighborhood": null,
            "Address": "ORDU MERKEZ"
        }
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 13,
        "TransactionDate": "2026-02-16T14:42:32.917098"
    },
    "Data": {
        "Id": 0,
        "SaleNumber": "U3O04xU4X1",
        "IsOffline": true,
        "TypeId": 3,
        "StatusId": 4,
        "SaleDate": "2026-02-16T14:42:23.286890",
        "GrossPrice": 500.0,
        "TotalPrice": 500.0,
        "CurrencyCode": "TRY",
        "ExchangeRate": 1.0,
        "MerchantId": 2688,
        "TerminalId": 14632,
        "TerminalSerialNo": "PAV960000079",
        "ApplicationId": 61,
        "Reserved01": "Cari İşlem Tahsilatı",
        "Reserved02": "BelgeEkstreTarihi:21.03.2025/BelgeEkstreNo:GYD2025000000248-BelgeEkstreTarihi:22.03.2025/BelgeEkstreNo:GYD2025000000249-",
        "MultiPayment": false,
        "MultiDocument": false,
        "GMUVersion": "1.0.1",
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "NotificationPhone": "905359470484",
        "SendPhoneNotification": true,
        "NotificationEMail": "enes.meyzin@pavo.com.tr",
        "SendEMailNotification": true,
        "AddedSaleItems": [
            {
                "Id": 0,
                "StatusId": 1,
                "Name": "Cari Ödemme",
                "ItemQuantity": 1.0,
                "UnitPriceAmount": 500.0,
                "GrossPriceAmount": 500.0,
                "TotalPriceAmount": 500.0,
                "VATRate": 0.0,
                "UnitName": "KG",
                "IsGeneric": false,
                "ConvertedTotal": 500.0
            }
        ],
        "AddedPriceEffects": [],
        "AddedPayments": [
            {
                "Id": 0,
                "SaleId": 0,
                "StatusId": 2,
                "MerchantId": 2688,
                "PaymentAmount": 500.0,
                "PaymentTypeId": 1,
                "PaymentMediatorId": 1,
                "OperationTypeId": 1,
                "IsExternal": false,
                "CashPayment": {
                    "Id": 0,
                    "PaymentId": 0,
                    "SaleId": 0,
                    "GivenAmount": 500.0,
                    "ChangeAmount": 0.0
                },
                "CurrencyCode": "TRY",
                "ExchangeRate": 1.0,
                "ConvertedTotal": 500.0,
                "MediatorPaymentReference": "U3O04xU4X1-2026-02-16T14:42:20.444941",
                "ExternalReference": "null"
            }
        ],
        "CustomerParty": {
            "Id": 0,
            "CustomerTypeId": 1,
            "TaxNumber": "66943147370",
            "FirstName": "HAKAN",
            "FamilyName": "COŞKUN",
            "PhoneNo": "5325112510",
            "EMail": "hakan@nebil.com.tr",
            "Country": "Türkiye",
            "City": "ORDU",
            "District": "ALTİNORDU",
            "Address": "ORDU MERKEZ",
            "TaxOfficeName": "ORDU",
            "IsRegistered": false
        },
        "FinancialDocuments": [
            {
                "Id": 0,
                "InvoiceNo": "JWE2026000000001",
                "DocumentNo": "019c6642-3e98-7692-8798-68270c21ed2a"
            }
        ],
        "CustomerReceiptImage": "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sLe3R+vWrWFubq5RVqFQwNvbW+/+a9eujbFjx2rNu3v3Lm7fvo309HQ0bNgQbdq0gZWVld72ylInLCwM9+7dQ25uLuzt7dG+fXvUrl27QusUFBTg+vXrSExMhFwuR5MmTdCmTRu9+yhtndJ8Nrrk5ORg3759AID69etj0KBBWsslJSUhISEBDx48QLNmzeDg4ABra2tpISoWFRVFXbp0IQBaX3379qWYmBh6kZKTkyX7zM3NNVjHxMRElB82bJjOchkZGaLcmDFjyt1XJycn0d7Tp0/L3V45zDL6N4cx9lIiosEl//BTU1Np5cqVZGFhofN7u3Xr1nTs2DG6c+eOSLO0tKT09HStXybq5aysrCgrK4tu3bqls33Vq127drR9+3YqLCzU2m5kZCT17t3BD37vAAAgAElEQVRba91JkyZRamqq1nonTpwgOzs7jTrr16+noqIijfLHjh0jR0dHjfLm5ubk6elJ+fn5kvLq5wVdLzs7O439KBQKWrdundayp06d0vpeylInIyODJk6cqFGna9euOs/HZakTHR1N7733nkadzz77jLKysiqkTmk/G11mzZol6g4aNEgjPzQ0lLp166b1s+zXrx/FxcWJsiAiunv3LtnY2Bj8RYiKijKqg2WlVCpp1KhRBIBmz55tVJ2SfTx27JjWcmlpaaLM6NGjy93XHj16EACSy+XlbqucOABi7F+uZAB06tQpo76zAdDmzZuJiGjatGmSAELrl4nayWXjxo1EREYFQKrX0KFDKS0tTdLmhQsXJP+o6grUMjMzJfVOnDiht86yZcsk5deuXWuwfxMnTiSlUinq/PXXX2UKgJYsWaK3zsmTJ8td59mzZ/Thhx/qLG9vb08JCQnlrpOQkEC2trY66/Tr14+ePXtWrjpl+Wy0OX/+vKROyQAoJSVFb79Uv2s5OTlEqgBoxowZInPIkCF08OBBunr1Kh09epQ2bNhAXbp0oV69euntWGUp+YfVsmVL8ebUVfQI0Mcff0wAqFWrVuVuq5w4AGLsX049ADp58qTkO69Zs2bk4eFBR48epWvXrtHRo0fp559/pn79+pFcLqfHjx8TlRjdadCggcb35L1790gulxMAsrGxESPb6gHQoEGDKDw8nMLDwykgIIA2b95MPXv2lPRnxIgRpFAoRLsHDhwQeV988QX5+vpScHAw7d69m3r16iXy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bwRE5Ci88zoB1gCRq+J1T0SOwgDICbAGiFwVr31yRQz8nQO/fZwA/xjI1RgDHz4Gg4gchQGQE+A8QOSqWANErojf986B3z5OgH8M5Gry8vIAAKVLl3Z0UYjIRTEAcgKsASJXIyKAyVPhiYjsjQGQE2AzALkqDw8PRxeByO74g9c58M7rBDgMnlyNXq8HWANERA7EAIiI7M4YALEGiFwRf/A6BwZARGR3xuHvrAEiIkdhAEREdmfsBM0aICJyFAZARGR3rAEiV8YmMOfAAIiI7I6doInI0RgAEZHdGZu+jBMiEhHZGwMgIrK7/Px8AICXl5eji0Jkd2wCcw4MgIjI7u7cuQMAKFOmjKOLQkQuigEQEdkdR4GRK2MNkHNgAEREdseJEInI0RgAEZHdcRQYuTLWADkHBkBOgH8M5GpYA0REjsYAyMG8vb3h7u7OJ8KTS2ENELkyNzc3lC5d2tHFcHm86zpYTk4OLl26hJs3bzq6KER24+7uDhh+ABC5GhFRRkKS47D+2cH0ej0SExPRoUMHVKpUCeXKlSvyl4GIwM3NDeXKlYOnp6cyosaae0nrrHQ6Hfz8/ODm5vZQHYNOp0P58uXh4eFR4uUWEZQuXRrlypUr0XwfNE9PT5w6dQoAcOLECezZs8chEyIWFBQgIyMDBQUFbIamB0qn00Gv1+POnTvw8fHBli1bHqrvsf9V/Kt3PP4V/I/T6XQP5AZrDIQfpuZT47nIz89HQUEBPDw84O7urjSJ2bMcIqI8k+x/lYjwRutgxmve+FkYr3fD58J7sAPx5DvYhg0bJDU1FXq9Hqmpqbh582aRk8PpdDqkpqYiOzvb6s1Pp9OhoKAAqamphf66Nt6MUlJSoNfrrd6odTodsrKykJGRUWjZ3N3dkZaWhlu3binNHFpEBOnp6XwUAtED5OnpifLlyzMIchCdTqd8t1pLYt8SEREREREREREREREREREREREREREREREREREREREREREREREREREREREREREREREREREREREREREREREREREREREREZGKDoA4uhBERERE9uTm6AIQEREREREREREREREREREREVGx6BxdAKKHnYj4OLoM5Hp0Ol2mo8tA9DBjAERUTCLCkZRkdzqdjt/fRMXAUWBERETkchgAET0ge/fuxd69e5XllJQUrFmzBllZWQ4tFxEREVGxiYZNmzaJp6eneHt7y86dOyU7O1uqV68uACQ6OlprE6J74ujrnuhhxxogogfg+PHjyMvLQ1ZWFk6cOIHMzEycO3cOALB161ZHF4+IyOV5OLoARP+LXnzxRezcuROlSpVCp06dEBAQgClTpuCnn35CbGyso4tHROTyOIqAqJjYHEGOwFFgRMXDJjAiIiJyOWwCI3pArly5gjNnziA5ORnZ2dkICAhAUFAQ6tati8J+vC9atAi3b982W6fT6eDn54eAgACEhYWhYsWKhe57+/btOHPmTJFlDAsLw3PPPae5TUREBGrVqlXo9nq9HnPmzDFb98orr6BUqVIAgIyMDCxbtqzIcgBA37594e3tXWgae5+b7OxsXLhwwabyGz366KN44YUXzNYtXrwYt27dgru7O1599VXl88/OzsaCBQuUdG3atMHjjz9uNW9jPgb1ABy5p8IRERGVFPXonIsXL8rw4cMFgOarVatWsn37dquje+rWrWt1WwDi7e0tH3/8sVy5csVqHu+9916heRhfsbGxyjbvv/++2Xtvv/12kSOR9uzZY5FnZmam8n5CQoJN5QAgycnJRe7P3udmyJAhNpff+Ordu7fZ/tTn4MCBA2bvR0dHK++9++67Vst94MABJZ2Xl5cACHT0tU/0MGMTGFEJOnz4MJo1a4avvvrKaprNmzejRYsWmDVrlub7RXUpysrKwtixY1GvXj2sXr262GW2Zu7cuUXOWfTrr78+sP1rcZZzcy/WrFljtqwu1/Dhw5X/f/3117hy5YpmPt9++63y/5iYGABIKumyErkSNoERlZBz584hMjISaWlpyrq2bduicePGKFu2LOLi4rB582ZkZt59hFN0dDTKlCmDfv36meVj2jw2fvx4BAQEID8/HwkJCTh58iR27dqFtLQ0pKSkoHPnzli6dCl69OhhtVzR0dFo0KCB5nthYWGa+wWAzMxM7Ny5E23atNHcNjc3Fz/++GOR58XI398fn332mdX3i2r+UpfRHucmOzsb9erVM1u/e/duzJ8/HwDQsWNHtG/f3uz9Rx99VPm/iFico/nz52P06NHw8Lj79VurVi288cYb+P7775GXl4eZM2dajBQ8c+YM5s6dq5ynwYMHczQhERE5lohIQUGBdOrUSWmiqFatmhw+fNiiGePatWvSunVrJZ2fn59cvHjRLE2dOnWU98+cOWORR1ZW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Ic3tvv32W0RGRqJSpUpo0KABRo8ejYsX1XOEFS0hIQEfffQRGjZsiEqVKuHf//43vv32W2RmqucA++e6vHr1KvLz8/Htt9+idu3aqFChAn7++WcAwPbt26HT6dCnTx+zbY2dsVevXo2srCzMmjULLVu2RMWKFVG7dm28++67SEhIsNintfxMrx+t1/r1683S5+fnY8WKFejcuTMef/xxhIWF4fXXX8fevXvv+ZxpOXbsGCpVqoSKFSviyJEjyvqcnBz88ssviI6ORu3atVGuXDk89dRTGDJkCE6cOGGRj/E8rV27FgCwfv16/Pvf/0b58uUxcuRIs7T38tlZIyJ4++23odPpMGTIEOj1erP3//77b4wfPx4RERGoVKkSGjZsiJEjR2qW3Sg/Px8//fQToqKiUKlSJTRt2hSffPIJkpOTUaqUVksLULFiReXa0jJgwADodDps2aKePoXu0x+qV5pGmiOqNCka2/2tWrb8I7476aBpmuMaaRoY5uYxvjoDWKJ6panS9NJouqumkcZXlaayRpququV/aey/tMY2akc1tuus2k79IFYYzonpOVJP1AjDuTVNc0nj81B/Rkc08kmz2E5EZN68eQJAevToIXq9Xmxx584dqVq1qgCQunXrysCBA6Vr167i6ekpAGT48OFK2uPHj0tsbKxEREQIAOnZs6fExsZKbGysTJ48WUkXGxsrAGTu3LnKuvT0dGncuLEAkNDQUOnXr590795d2fekSZPMynXs2DExdNCSyMhIiY6OlhYtWijrli1bZtPxiYgMHDhQAEiVKlWkX79+8tJLL0mVKlUEgISHh8vt27fN0k+aNEkAyPTp00VEJDMzU2JjY6V3794CQJo0aaIcd2xsrFy/fr3IMsyaNUsAiLe3t7Rp00Z69+4tAQEBAkAGDRokBQUFNh+P8fx+/PHHEhAQINWrV5eePXtKmzZtlPMzatSoEilHs2bNBIAcOXLEbH1aWpo8//zzAkD8/Pykffv2yufTs2dPeeeddwSAHDx40Gy7xMREee655wSA1KpVS/r27atcT0FBQfLXX3+Zpd+4caMAkNdee83iWPbs2SOBgYECQJ577jnp16+f1KpVSwBIRESE3LhxQ/O8HTx4UPr16ycAJDAwUB577DHZtGmTiIhs27ZNAEjv3r01yzFu3Djp2bOneHl5SVRUlLRr1078/f0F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rqRrgDp06CBBQUGybt06pVauoKBA8vPz5bHHHhMAcvDgQbNtU1JSZNeuXfdULgASExNj9rd17NgxCQwMFAAWtZTWyq2m1+ulV69eNqVlDRARa4CK4FI1QG4AcODAASxbtgxBQUEYN24cypT5Zx6i0NBQTJ8+HQAQGxuLgoICdR6Kq1evonv37sjIyMCyZctQp4762WwP1siRI81qGXQ6HV599VV4enri2LFjSElJsdjm4MGDqFGjBmbOnImAgABA1S+ladOm6NWrl9kv68qVK+O1114DABw7dqzQMu3evRv9+/dHaGgolixZgvLly5fIsd6Pvn374t///rdZLV54eDg6deoEADh16pSyPjk5GQDQpEkTeHj804zr5uaGZ5991qI/VqVKlTBixAhUrPjPc+28vLwQHR0NAPjzzz+tlmvy5MlmtYQBAQGYPHkyAOCbb75BTk5OsY67MGvWrMGSJUvQtm1bpVbOzc0NOTk5uHz5MgICAsxqugCgQoUKiIiIuKf9hISE4NNPPzX726pduzaGDBkCANi/f38hW1u3cuVKLFmyBC1btrznOZWIiFyZGwBs27YNANC/f3/N5pxGjRohNDQUp06dwpEjRywzcXPDrVu30K9fP8THx2PevHlo0aKFPcpfpLJly6JGjRoAgFu3bmmmGTVq1D03SVWtWhUAcPPmTc333dzccOrUKXTr1g2+vr5YuXIlgoKC7rn89mA8P5mZmcq62rVrAwA+//xz7Nu3777zNh7zjRs3NN9/+umnUb16dYv19erVQ82aNZGYmIjTp0/f9/6L0qNHD81gpmzZsoiIiEBycjI+/fRTq9eOrTp37qzZPFWzZk2gkPNTmOTkZIwYMQJeXl6YOnVqkU1oRIQ01esvwxPbTV/pqjRasyP/ZqiFMb60JgDrp8q3q2qbFACv2VDmdzW2+5cq704ax9FYtWzZB8S2c/STKp9/aaQp6qnvMKRRb6cudz+N7dqr0vyfDfvSaezLovbGDQAuXboEAHjyySe1c9Lp0LDh3YffXr582eJ9b29vfPDBB9i2bRveeOMN9OzZ04byPTi5ublITU1FUlISkpKSirwxqH/haxER3Lx5E9evX0dSUhJu376trLdWhldeeQVJSUn4/PPPERYWdp9HU/IKCgqQnp6unJ+8vDyLNK1atUJMTAxOnDiBRo0a4cUXX8T69etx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IyoqCqtXr3a7R2fOnMGqVavQuHFjt3vbtWtXhIWFYeXKlbhw4YJb//7+/khISACUD00RsSZTffv2dWszcuRIuFwuPP3001i+fDkuXLiAwsJCHDp0CGPGjMH3339vnbPJnOA++OCDePrpp7Fnzx4sWrQIq1evRlpaGsLDwzF37lzs3bsXAKx6NeoHvF2tWrUA24e5N20KCwvd9uuYk5YrV6543aagoAAwJv465v7i4mIrVufy5ct4+eWXAQB33323x+ve3BsioupQbRMgs5jaLbfcoi18Zn7DoPsGyMnkB4DHBAfGByIANGnSRNvGfGMvLS2twtkAjRo10u6vX78+YBTHK09+fj4yMzNx7tw55OTkAADKysqqdPzyREZGaveb/yK3j+v8+fMoKChAvXr1cOONN2rbNW/eHADw9ddfV8v4Tp48iZSUFHz22WcoLi5G//798cILL2Dv3r3o3LmzW6w56Ro1apTbh7PL5cLf//53FBcXY9OmTR7HuOOOOwAA77//vrXvyJEjOHDgANq0aYN27dq5xbdq1QorVqwAAIwZMwYNGzaEy+VC27Ztcc011+Cxxx4DAISEhFhtzPv20EMPYcyYMfDz87Nei46OxiOPPAIA+PDDD60xw/atjo45ETEnD960Me+zuV/HnCyZfze8aWP+vSmvEKF9v9lGZ/369cjIyMDo0aO1P7ve3BsioupwXXV0IiL49ttvAQATJkxA3bp1y43VfRBXFG8KCAio8I22Ov+FWNmxdE6cOIE33ngDGzZs+FWrS5f3SELn0qVLgDFpsn+A6/ozH/n8UgsWLMD06dMdxb7zzjsAgPnz52P+/PnamBUrVmD06NFu+zp27IhmzZph+/btSE9PR1RUlPVtUEJCgvZc77zzTvzlL3/Bli1bcPr0adSuXRtdunTBrbfeiueffx5QJpfmhKxPnz7acXXo0AEArHtt/vxlZmairKxM+0jLnOiYj6K8aWP+XTEfUemY306asd60uf7664EKHj2Z3xSFhobiuuv0byNlZWV46aWXAKDCR6lVvTdERNWhWiZAfn5+iIyMxKlTpzBt2jS0bNmyOrr93fj888/Rq1cv5ObmYvLkyXjyySfRoEED+Pv7IzMzE0OGDKmRcZmTm4oev5kfcL/1v7APHTqEnTt3IigoCH/84x+1McePH8fHH3+Mb775xu1n6rrrrkNCQgKeeuoppKSk4N5778XatWsBzeMvuyZNmmDcuHHasQBA27ZtrX3mt43lTQDMnBlzghIQEIDo6GgcPXoU58+f1070zSU+wsPDvW5jPlItL6etuLgYhw8fBgCEhYV53SYiIgIAcPr0aW2bM2fOAIDHt212O3bsQFpaGmJjY9G9e/dy41DFe0NEVB2q7RFYTEwMUI2PUn5P/vWvfyE3NxfPPvssXn75ZQwfPhzx8fHo1q2bWyL1b61JkyZwuVw4c+YMzp07p40xc7Iq+iD7Naxfvx4AMGvWLOzbt0/754EHHgBsj5ns+vXrBwBITk5Geno6du/ejXbt2qFNmzZVGsf58+fxwQcfIDIy0q2t+f9HjhzRtjMnlebkAgDi4uIAAN98841HfElJCdLS0gBbvpY3bZo2bYrw8HB8+eWX2jy0b7/9FgUFBYiNjbUmad60MXPn1KR6k/nNV2xsrPZ1AHj99dcBAFOmTCk3ybsi5d0bIqLqUG0TIPM3d5YtW1Zt+S6/FwcPHgQA9O7d2+M13cKev5U6depg2LBhAIDNmzdrY9asWQNoxn7lypVqeyymKi4uxvLlywEA/fv3Lzdu8ODBAIDly5d75Fx16NABLVq0QHJyspUndPfdd5f7qE9HRDBv3jzk5eVh2rRpbnlI8fHxgJHUrVvoNyUlBQDc8prMx2Vm4rldWloa0tPTcdttt7nll1W1jZ+fHxISElBQUIAtW7Z4tNm4cSMAuP22nTdtbrrpJsTGxmLz5s3W4237dTPzr2699VaP/mB827Ry5UoEBwdb97EqKro3RETVotIiHobK6gBlZWVZRQ8TExM96u58/fXXsnLlSrd9Zm2bZcuWlXtcszZPQECA9vU1a9ZUWLDOLMCmVjSuqA5QeccSEWtRWHvhtttvv10ASFJSklvsxYsXpVevXlYNIztv6wCVd60+/PBDba2lL774Qvz9/SUsLMyt1opZeRvGApT2St3FxcVWIck333zT0fgqK4Rol5KSIgCkV69eFcaVlZVZ13v37t0er5vXxPy5O3TokKOxioicPXtWHnzwQauuk24x1IceekgAyPDhwyU3N9fav27dOnG5XBIaGupWwLCgoECio6MFgKxdu9ba//3331vX077f2zbHjh0Tf39/j3W9du7cKfXq1ROXyyXffffdL26zYsUKq9ihfS2wl156SQBIhw4dpLi4WHt9zfpFiYmJ2tcrUtG9qen3SyK6ijh9U3JSCXr//v3W+kFBQUHSr18/GTBggLWCtL3UvlxFE6D169dbVaznzJkjS5culVmzZklYWJjMmTNHmjdvXmMTILEtW2B+oNx1113WpCEiIkIOHjzoFm8vCDl16lRH46vKBGjy5MlWkcHKmJO06dOne7y2d+9ea5yxsbEVLsw5Y8YMufvuu2XcuHHSu3dva/Xxvn37SkZGhrZNTk6O9XMSFhYmw4YNs1a4DwgIkI8++sijzf79+yUwMFCgWdl94sSJ2jF608ZcWsTf31/i4uKsRVsByFtvvaU9n6q2KS0ttf7+BAUFSe/eva2FZkNCQmT//v3a42RlZUlQUJAAcCtcWp6q3Juafr8koqtIpe9OBqdrgZ09e1aef/55iY+Pl9DQUGutqlmzZrlNNuQqmgCJiCQnJ8vAgQMlJCREgoODpX///tYH5KRJk2p0AiTGh+ykSZOkRYsW1j2ZM2eOdgmGsrIymThxokRGRkpKSoqj8TmdAOXk5Ei9evXE39/f0aK66enpAkCCg4M9vlUsKSmxJnILFy6ssJ+5c+dKWFiYBAUFSceOHWXs2LGyYcMGKSwsrLBdfn6+LFmyRHr06CHBwcESExMjU6ZMkS+//LLcNkeOHLGuX2hoqPTp00dWrFihXZPul7TZvHmzDBkyREJCQiQyMlISEhJkx44dFZ5PVdsUFhbKkiVLJC4uTgIDAyU6OlqmTZtW7tIVYlt6ZejQoRWOxVSVe1PT75dEdPXw45sKEf1e+FUlyYuIqALVlgRNRERE9HvBCRARERH5HE6AiIiIyOdwAkREREQ+hxMgIiIi8jmcABEREREREREREREREREREREREREREREREREREREREREREREREREREREREREREREREVE1+f/MJ/nRk+aLbwAAAABJRU5ErkJggg==",
        "SaleUid": "019c6642-311f-7b69-80ec-acfdc71f128e",
        "IsInFlightSale": false,
        "CancelRequested": false,
        "SaleInquieryLink ": "p.overtech.com.tr/U3O04xU4X1",
        "SaleInquieryLink": "p.overtech.com.tr/U3O04xU4X1",
        "IsSuspendedSale": false,
        "RemainingPaymentAmount": 500.0,
        "Taxes": []
    }
}
```


# AddPaymentAndFinalizeSale - Ödeme Ekle Ve Satışı Sonlandır

Askıdaki bir satışa ödeme ekleme işlemlerinin gerçekleştirildiği servistir. İşlem sonucunda gönderilen ödeme gerçekleştirilir ve askıdaki satışa ait ödeme bilgileri güncellenerek satış içeriği cevap olarak dönülür. Son ödeme sonrasında askıdaki satış tamamlanır.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/AddPaymentAndFinalizeSale">https://192.168.85.67:4567/AddPaymentAndFinalizeSale</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/AddPaymentAndFinalizeSale">http://192.168.85.67:4568/AddPaymentAndFinalizeSale</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="73.37890625">Tür</th><th width="107.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Ödeme ekleme ve satışı sonlandırma isteği</td><td><code>pavopay.intent.action.add.payment.and.finalize.sale</code></td></tr><tr><td>Cevap</td><td>Ödeme ekleme ve satışı sonlandırma yanıtı</td><td><code>pavopay.intent.action.add.payment.and.finalize.sale.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.add.payment.and.finalize.sale.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `add.payment.and.finalize.sale.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

<table><thead><tr><th width="279.0078125">Anahtar</th><th width="94.12890625">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>RefererApp*</td><td>string</td><td>Entegrasyon yapan uygulama adı. Boş olamaz</td></tr><tr><td>RefererAppVersion*</td><td>string</td><td>Uygulama versiyonu. Boş olamaz</td></tr><tr><td>SaleNumber</td><td>string</td><td>Satış numarası. OrderNo ile birlikte en az biri zorunlu</td></tr><tr><td>OrderNo</td><td>string</td><td>Sipariş numarası. SaleNumber ile birlikte en az biri zorunlu</td></tr><tr><td>GrossPrice*</td><td>double</td><td>Brüt fiyat. ≥ 0 olmalı, satıştaki GrossPrice ile eşleşmeli</td></tr><tr><td>ManuelPaymentSelection</td><td>boolean</td><td>Manuel ödeme seçimi yapılsın mı. <code>true</code> ise PaymentInformations ve ExternalPayments gönderilmemeli. Default: <code>false</code></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/paymentinformations">PaymentInformations</a></td><td>array</td><td>Ödeme aracı bilgileri. ManuelPaymentSelection=false ise zorunlu. Tek ödeme içermeli</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/externalpayments">ExternalPayments</a></td><td>array</td><td>Harici ödeme bilgileri. ManuelPaymentSelection=false ise zorunlu. Tek ödeme içermeli</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/allowedpaymentmediators">AllowedPaymentMediators</a></td><td>array</td><td>İzin verilen ödeme araçları listesi</td></tr><tr><td>SelectedSlots</td><td>array</td><td><p>Kart okuyucu slotları. Örn: <code>["rf", "icc",</code></p><p><code>"magneticStripe", "qr", "manual"]</code></p></td></tr><tr><td>SelectedTerminals</td><td>array</td><td>Seçili terminal listesi</td></tr><tr><td>EnableAllTerminalsOnRetry</td><td>boolean</td><td>Hata durumunda tüm terminalleri aktifleştir. Default: <code>false</code></td></tr><tr><td>AllowDismissCardRead</td><td>boolean</td><td>Kart okuma iptal edilebilir mi. Default: <code>true</code></td></tr><tr><td>CardReadTimeout</td><td>int</td><td>Kart okuma timeout süresi (saniye). Default: <code>60</code></td></tr><tr><td>SendResponseBeforePrint</td><td>boolean</td><td>Yazdırmadan önce cevap dönsün mü. Default: <code>true</code></td></tr><tr><td>ReceiptInformation</td><td>object</td><td>Fiş bilgileri ve yazdırma ayarları</td></tr><tr><td>ReturnUrl</td><td>string</td><td>İşlem sonrası dönüş URL'i</td></tr><tr><td>CancelPaymentLater</td><td>boolean</td><td>Ödeme daha sonra iptal edilebilir mi. Default: <code>true</code></td></tr><tr><td>ShowCreditCardMenu</td><td>boolean</td><td>Kredi kartı menüsü gösterilsin mi. Default: <code>true</code></td></tr><tr><td>SkipAmountCash</td><td>boolean</td><td>Nakit tutar girişi atlanabilir mi</td></tr><tr><td>TryAgainOnPaymentFailure</td><td>boolean</td><td>Ödeme hatasında yeniden denensin mi. Default: attended mod için <code>true</code>, unattended için <code>false</code></td></tr><tr><td>InstallmentCount</td><td>int</td><td>Taksit sayısı</td></tr><tr><td>DocumentNote</td><td>string</td><td>Belge notu. Boş string gönderilemez</td></tr><tr><td>HeadUnmaskedCardNumber</td><td>int</td><td>Kart numarası başta gösterilecek hane sayısı. Default: <code>4</code>. Max: <code>8</code></td></tr><tr><td>TailUnmaskedCardNumber</td><td>int</td><td>Kart numarası sonda gösterilecek hane sayısı. Default: <code>4</code>. Max: <code>4</code></td></tr><tr><td>Reserved03</td><td>string</td><td>Özel kullanım alanı 03</td></tr><tr><td>CheckNetworkBeforeSaleStart</td><td>boolean</td><td>Satış öncesi internet kontrolü yapılsın mı</td></tr></tbody></table>

***

### Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "SaleNumber": "43O04yi1BW",
        "GrossPrice": 100,
        "SkipAmountCash": true,
        "PaymentInformations": [
            {
                "Mediator": 1,
                "Amount": 100
            }
        ],
        "ReceiptInformation": {
            "ReceiptImageEnabled": false,
            "ReceiptJsonEnabled": false,
            "ReceiptTextEnabled": false,
            "ReceiptWidth": "58mm",
            "PrintCustomerReceipt": true,
            "PrintCustomerReceiptCopy": false,
            "PrintMerchantReceipt": true
        }
    }
}
```

### Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 15,
        "TransactionDate": "2026-02-17T16:19:55.129797"
    },
    "Data": {
        "Id": 225,
        "SaleNumber": "43O04yi1BW",
        "IsOffline": true,
        "TypeId": 1,
        "StatusId": 4,
        "SaleDate": "2026-02-17T16:19:53.480946",
        "GrossPrice": 100.0,
        "TotalPrice": 100.0,
        "CurrencyCode": "TRY",
        "ExchangeRate": 1.0,
        "TotalVATAmount": 9.09,
        "MerchantId": 2688,
        "TerminalId": 14632,
        "ApplicationId": 28,
        "MultiPayment": false,
        "MultiDocument": false,
        "GMUVersion": "1.0.1",
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "NotificationPhone": "",
        "SendPhoneNotification": false,
        "SendEMailNotification": false,
        "AddedSaleItems": [
            {
                "Id": 0,
                "SaleId": 0,
                "StatusId": 1,
                "Name": "Ürün Adı",
                "ItemQuantity": 2.0,
                "UnitPriceAmount": 50.0,
                "GrossPriceAmount": 100.0,
                "TotalPriceAmount": 100.0,
                "VATAmount": 9.09,
                "VATRate": 10.0,
                "UnitName": "Adet",
                "TaxGroupId": 112,
                "IsGeneric": false,
                "ConvertedTotal": 100.0,
                "Barcode": "8692462001408"
            }
        ],
        "AddedPriceEffects": [],
        "AddedPayments": [
            {
                "Id": 0,
                "SaleId": 225,
                "StatusId": 2,
                "MerchantId": 2688,
                "PaymentAmount": 100.0,
                "PaymentTypeId": 1,
                "PaymentMediatorId": 1,
                "OperationTypeId": 1,
                "IsExternal": false,
                "CashPayment": {
                    "Id": 0,
                    "PaymentId": 0,
                    "SaleId": 225,
                    "GivenAmount": 100.0,
                    "ChangeAmount": 0.0
                },
                "CurrencyCode": "TRY",
                "ExchangeRate": 1.0,
                "ConvertedTotal": 100.0,
                "MediatorPaymentReference": "43O04yi1BW-2026-02-17T16:19:52.937862",
                "ExternalReference": "null"
            }
        ],
        "FinancialDocuments": [
            {
                "Id": 0,
                "InvoiceNo": "8OC2026000000141",
                "DocumentNo": "019c6bc1-e14c-79ec-8d6a-cc6cf6efc19f",
                "Type": {
                    "Id": 2,
                    "Name": "E-Arşiv",
                    "Cancellable": true
                }
            }
        ],
        "SaleUid": "019c6bbe-ba2d-7c52-bc9c-29467f35e095",
        "IsInFlightSale": false,
        "CancelRequested": false,
        "SaleInquieryLink ": "p.overtech.com.tr/43O04yi1BW",
        "SaleInquieryLink": "p.overtech.com.tr/43O04yi1BW",
        "IsSuspendedSale": true,
        "RemainingPaymentAmount": 0.0,
        "Taxes": [
            {
                "TaxRate": 10.0,
                "TotalTaxAmount": 9.09,
                "TotalAmount": 100.0
            }
        ]
    }
}
```


# AddPayment - Ödeme Ekle

Askıdaki bir satışa ödeme ekleme işlemlerinin gerçekleştirildiği servistir. İşlem sonucunda gönderilen ödeme gerçekleştirilir ve askıdaki satışa ait ödeme bilgileri güncellenir. Satışı sonlandırmak için [**`FinalizeSale`** ](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/finalizesale-satisi-sonlandir)servisi çağrılmalıdır.\
Parametre olarak `FinalizeAndReturnSale` değeri `false` verilir ise, geriye ödemenin son durumunu döner ancak herhangi bir değer verilmez ise satışın son durumunu döner (default değeri true).

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/AddPayment">https://192.168.85.67:4567/AddPayment</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/AddPayment">http://192.168.85.67:4568/AddPayment</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Ödeme ekleme isteği</td><td><code>pavopay.intent.action.add.payment</code></td></tr><tr><td>Cevap</td><td>Ödeme ekleme yanıtı</td><td><code>pavopay.intent.action.add.payment.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.add.payment.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `add.payment.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

<table><thead><tr><th width="284.33984375">Anahtar</th><th width="128.90234375">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>RefererApp*</td><td>string</td><td>Entegrasyon yapan uygulama adı. Boş olamaz</td></tr><tr><td>RefererAppVersion*</td><td>string</td><td>Uygulama versiyonu. Boş olamaz</td></tr><tr><td>FinalizeAndReturnSale</td><td>boolean</td><td>Satışı tamamla ve sonucu dön. <code>true</code> ise <code>AddPaymentAndFinalizeSale</code> metoduna yönlendirir. Default: <code>true</code></td></tr><tr><td>SaleNumber</td><td>string</td><td>Satış numarası. OrderNo ile birlikte en az biri zorunlu</td></tr><tr><td>OrderNo</td><td>string</td><td>Sipariş numarası. SaleNumber ile birlikte en az biri zorunlu</td></tr><tr><td>GrossPrice*</td><td>double</td><td>Brüt fiyat. > 0 olmalı, satıştaki GrossPrice ile eşleşmeli</td></tr><tr><td>ManuelPaymentSelection</td><td>boolean</td><td>Manuel ödeme seçimi yapılsın mı. <code>true</code> ise PaymentInformations ve ExternalPayments gönderilmemeli. Default: <code>false</code></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/paymentinformations">PaymentInformations</a></td><td>array</td><td>Ödeme aracı bilgileri. ManuelPaymentSelection=false ise zorunlu. Tek ödeme içermeli</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/externalpayments">ExternalPayments</a></td><td>array</td><td>Harici ödeme bilgileri. ManuelPaymentSelection=false ise zorunlu. Tek ödeme içermeli</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/allowedpaymentmediators">AllowedPaymentMediators</a></td><td>array</td><td>İzin verilen ödeme araçları listesi</td></tr><tr><td>SelectedSlots</td><td>array</td><td><p>Kart okuyucu slotları. Örn: <code>["rf", "icc", "magneticStripe",</code></p><p><code>"qr", "manual"]</code></p></td></tr><tr><td>SelectedTerminals</td><td>array</td><td>Seçili terminal listesi</td></tr><tr><td>EnableAllTerminalsOnRetry</td><td>boolean</td><td>Hata durumunda tüm terminalleri aktifleştir. Default: <code>false</code></td></tr><tr><td>AllowDismissCardRead</td><td>boolean</td><td>Kart okuma iptal edilebilir mi. Default: <code>true</code></td></tr><tr><td>CardReadTimeout</td><td>int</td><td>Kart okuma timeout süresi (saniye). Default: <code>60</code></td></tr><tr><td>SendResponseBeforePrint</td><td>boolean</td><td>Yazdırmadan önce cevap dönsün mü. Default: <code>true</code></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation">ReceiptInformation</a></td><td>object</td><td>Fiş bilgileri ve yazdırma ayarları</td></tr><tr><td>ReturnUrl</td><td>string</td><td>İşlem sonrası dönüş URL'i</td></tr><tr><td>CancelPaymentLater</td><td>boolean</td><td>Ödeme daha sonra iptal edilebilir mi. Default: <code>true</code></td></tr><tr><td>ShowCreditCardMenu</td><td>boolean</td><td>Kredi kartı menüsü gösterilsin mi. Default: <code>true</code></td></tr><tr><td>SkipAmountCash</td><td>boolean</td><td>Nakit tutar girişi atlanabilir mi</td></tr><tr><td>TryAgainOnPaymentFailure</td><td>boolean</td><td>Ödeme hatasında yeniden denensin mi. Default: attended mod için <code>true</code>, unattended için <code>false</code></td></tr><tr><td>InstallmentCount</td><td>int</td><td>Taksit sayısı</td></tr><tr><td>DocumentNote</td><td>string</td><td>Belge notu. Boş string gönderilemez</td></tr><tr><td>HeadUnmaskedCardNumber</td><td>int</td><td>Kart numarası başta gösterilecek hane sayısı. Default: <code>4</code>. Max: <code>8</code></td></tr><tr><td>TailUnmaskedCardNumber</td><td>int</td><td>Kart numarası sonda gösterilecek hane sayısı. Default: <code>4</code>. Max: <code>4</code></td></tr><tr><td>Reserved03</td><td>string</td><td>Özel kullanım alanı 03</td></tr><tr><td>CheckNetworkBeforeSaleStart</td><td>boolean</td><td>Satış öncesi internet kontrolü yapılsın mı</td></tr></tbody></table>

***

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "IsSilentMode": false,
        "FinalizeAndReturnSale": false,
        "ManuelPaymentSelection": false,
        "SaleNumber": "m3O04yi6oc",
        "GrossPrice": 100.0,
        "AllowDismissCardRead": true,
        "CardReadTimeout": 90,
        "SkipAmountCash": true,
        "SendResponseBeforePrint": true,
        "PaymentInformations": [
            {
                "Mediator": 1,
                "Amount": 100.0
            }
        ]
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 18,
        "TransactionDate": "2026-02-17T16:22:52.834615"
    },
    "Data": {
        "Id": 0,
        "SaleId": 231,
        "StatusId": 2,
        "MerchantId": 2688,
        "PaymentAmount": 100.0,
        "PaymentTypeId": 1,
        "PaymentMediatorId": 1,
        "OperationTypeId": 1,
        "IsExternal": false,
        "CashPayment": {
            "Id": 0,
            "PaymentId": 0,
            "SaleId": 231,
            "GivenAmount": 100.0,
            "ChangeAmount": 0.0
        },
        "CurrencyCode": "TRY",
        "ExchangeRate": 1.0,
        "ConvertedTotal": 100.0,
        "MediatorPaymentReference": "m3O04yi6oc-2026-02-17T16:22:52.213618",
        "ExternalReference": "null"
    }
}
```


# GetDeviceInfo - Cihaz Bilgilerini Al

Cihaz bilgileri alma işleminin yapıldığı servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/GetDeviceInfo">https://192.168.85.67:4567/GetDeviceInfo</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/GetDeviceInfo">http://192.168.85.67:4568/GetDeviceInfo</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Cihaz bilgileri alma isteği</td><td><code>pavopay.intent.action.get.device.info</code></td></tr><tr><td>Cevap</td><td>Cihaz bilgileri alma yanıtı</td><td><code>pavopay.intent.action.get.device.info.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.get.device.info.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `get.device.info.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#deviceinfo">DeviceInfo</a></td><td>object</td><td>İstenilen cihaz bilgileri set edilir.</td></tr></tbody></table>

## DeviceInfo

| Anahtar                             | Tip    | Açıklama                                  |
| ----------------------------------- | ------ | ----------------------------------------- |
| [AdditionalInfo](#additionalinfo)\* | object | Ek bilgi ayarları. Zorunludur, boş olamaz |

### AdditionalInfo

| Anahtar          | Tip     | Açıklama                                              |
| ---------------- | ------- | ----------------------------------------------------- |
| serialNumber     | boolean | Cihaz seri numarası dönsün mü. Default: `false`       |
| fingerPrint      | boolean | Cihaz fingerprint bilgisi dönsün mü. Default: `false` |
| networkStatus    | boolean | Ağ bağlantı durumu dönsün mü. Default: `false`        |
| terminalSettings | boolean | Terminal ayarları dönsün mü. Default: `false`         |
| listTerminals    | boolean | TechPOS terminal listesi dönsün mü. Default: `false`  |

***

### Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{serialNo}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "DeviceInfo": {
        "AdditionalInfo": {
            "serialNumber": true,
            "fingerPrint": true,
            "listTerminals": true,
            "terminalSettings": true,
            "networkStatus": true
        }
    }
}
```

### Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 21,
        "TransactionDate": "2026-02-17T16:27:27.864726"
    },
    "Data": {
        "serialNumber": "PAV960000079",
        "fingerPrint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "networkStatus": true,
        "terminalSettings": {
            "terminalId": "14632",
            "serialNumber": "PAV960000079",
            "model": "N96 (26.1.1+335)",
            "applicationVersion": "26.1.1+335",
            "isActive": "Aktif",
            "terminalSalesType": "Asenkron",
            "isUnattendedMode": false
        },
        "listTerminals": [
            {
                "acquirerId": 1,
                "acquirerName": "Test Bankası",
                "terminalLabel": "PAVO TEST",
                "terminalId": "10006574",
                "merchantId": "000000000000002",
                "loyaltyIndex": 1,
                "availableCurrencyList": [
                    "TRY"
                ]
            },
            {
                "acquirerId": 64,
                "acquirerName": "T.İŞ BANKASI A.Ş.",
                "terminalLabel": "IS BANKASI",
                "terminalId": "S021YI04",
                "merchantId": "000000657395984",
                "loyaltyIndex": 3,
                "availableCurrencyList": [
                    "TRY",
                    "GBP",
                    "USD",
                    "EUR"
                ]
            }
        ],
        "TelephonyInfo": "Veri Alınamadı",
        "IPInfo": "192.168.84.104",
        "CustomerSlipHeader": "Veri Alınamadı"
    }
}
```


# FinalizeSale - Satışı Sonlandır

Askıdaki bir satışı sonlandırma işlemlerinin gerçekleştirildiği servistir. İşlem sonucunda askıdaki satış tamamlanır ve satış sonucu dönülür.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/FinalizeSale">https://192.168.85.67:4567/FinalizeSale</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/FinalizeSale">http://192.168.85.67:4568/FinalizeSale</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Satışı sonlandırma isteği</td><td><code>pavopay.intent.action.finalize.sale</code></td></tr><tr><td>Cevap</td><td>Satışı sonlandırma yanıtı</td><td><code>pavopay.intent.action.finalize.sale.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.finalize.sale.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `finalize.sale.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

| Anahtar                                                                                                         | Tip     | Açıklama                                                      |
| --------------------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------- |
| SaleNumber\*                                                                                                    | String  | Satış numarası (OrderNo ile birlikte en az biri zorunlu)      |
| OrderNo\*                                                                                                       | String  | Sipariş numarası (SaleNumber ile birlikte en az biri zorunlu) |
| [ReceiptInformation](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation)           | Object  | Fiş yazdırma ayarları                                         |
| [TopPrintableItems](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/sale#printableitems-objesi)    | Array   | Fiş üstüne yazdırılacak özel bilgiler                         |
| [BottomPrintableItems](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/sale#printableitems-objesi) | Array   | Fiş altına yazdırılacak özel bilgiler                         |
| SendResponseBeforePrint                                                                                         | Boolean | Fiş yazdırmadan önce yanıt dönülsün mü (varsayılan: true)     |

***

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "SaleNumber": "b3O04yxYtx"
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 5,
        "TransactionDate": "2026-02-18T09:19:52.566240"
    },
    "Data": {
        "Id": 5,
        "SaleNumber": "b3O04yxYtx",
        "IsOffline": true,
        "TypeId": 1,
        "StatusId": 4,
        "SaleDate": "2026-02-18T09:19:50.876724",
        "GrossPrice": 100.0,
        "TotalPrice": 100.0,
        "CurrencyCode": "TRY",
        "ExchangeRate": 1.0,
        "TotalVATAmount": 9.09,
        "MerchantId": 2688,
        "TerminalId": 14632,
        "ApplicationId": 28,
        "MultiPayment": false,
        "MultiDocument": false,
        "GMUVersion": "1.0.1",
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "NotificationPhone": "",
        "SendPhoneNotification": false,
        "SendEMailNotification": false,
        "AddedSaleItems": [
            {
                "Id": 0,
                "SaleId": 0,
                "StatusId": 1,
                "Name": "Ürün Adı",
                "ItemQuantity": 2.0,
                "UnitPriceAmount": 50.0,
                "GrossPriceAmount": 100.0,
                "TotalPriceAmount": 100.0,
                "VATAmount": 9.09,
                "VATRate": 10.0,
                "UnitName": "Adet",
                "TaxGroupId": 112,
                "IsGeneric": false,
                "ConvertedTotal": 100.0,
                "Barcode": "8692462001408"
            }
        ],
        "AddedPriceEffects": [],
        "AddedPayments": [
            {
                "Id": 0,
                "SaleId": 0,
                "StatusId": 2,
                "MerchantId": 2688,
                "PaymentAmount": 100.0,
                "PaymentTypeId": 1,
                "PaymentMediatorId": 1,
                "OperationTypeId": 1,
                "IsExternal": false,
                "CashPayment": {
                    "Id": 0,
                    "PaymentId": 0,
                    "SaleId": 0,
                    "GivenAmount": 100.0,
                    "ChangeAmount": 0.0
                },
                "CurrencyCode": "TRY",
                "ExchangeRate": 1.0,
                "ConvertedTotal": 100.0,
                "MediatorPaymentReference": "b3O04yxYtx-2026-02-18T09:18:32.679847",
                "ExternalReference": "null"
            }
        ],
        "FinancialDocuments": [
            {
                "Id": 0,
                "InvoiceNo": "8OC2026000000142",
                "DocumentNo": "019c6f67-ad2c-72de-85d7-20baeda6446d",
                "Type": {
                    "Id": 2,
                    "Name": "E-Arşiv",
                    "Cancellable": true
                }
            }
        ],
        "SaleUid": "019c6f66-3f16-7ac9-a3b6-92c6a0c2f4d3",
        "IsInFlightSale": false,
        "CancelRequested": false,
        "SaleInquieryLink ": "p.overtech.com.tr/b3O04yxYtx",
        "SaleInquieryLink": "p.overtech.com.tr/b3O04yxYtx",
        "IsSuspendedSale": true,
        "RemainingPaymentAmount": 0.0,
        "Taxes": [
            {
                "TaxRate": 10.0,
                "TotalTaxAmount": 9.09,
                "TotalAmount": 100.0
            }
        ]
    }
}
```


# StartAdvanceSale - Avans Satış Başlat

Avans satış başlatma işlemlerinin gerçekleştirildiği servistir. İşlem sonucunda Pos cihazında satış başlatılır ve askıya alınır. Satış numarası ile birlikte başlatılan satış içeriğine dair cevap dönülür. Ödemeler parçalı olarak daha sonradan [**`AddPaymentAndFinalizeSale`**](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/addpaymentandfinalizesale-odeme-ekle-ve-satisi-sonlandir)servisi ile gönderilir. Son ödeme sonrasında askıdaki satış tamamlanır.\
Alternatif olarak, [**`AddPayment`** ](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/addpayment-odeme-ekle)servisi de kullanılabilir, ancak bu servis satışı sonlandırmaz. Satışı sonlandırmak için ek olarak [**`FinalizeSale`** ](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/finalizesale-satisi-sonlandir)servisi çağrılmalıdır. Askıdaki bir satıştan, herhangi bir aşamada [**`AbandonSuspendedSale`** ](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/abandonsuspendedsale-askidaki-satisi-iptal-et)servisi ile vazgeçilebilir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/StartAdvanceSale">https://192.168.85.67:4567/StartAdvanceSale</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/StartAdvanceSale">http://192.168.85.67:4568/StartAdvanceSale</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="75.712158203125">Tür</th><th width="159.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Avans satış başlatma isteği</td><td><code>pavopay.intent.action.start.advance.sale</code></td></tr><tr><td>Cevap</td><td>Avans satış başlatma yanıtı</td><td><code>pavopay.intent.action.start.advance.sale.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.start.advance.sale.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `start.advance.sale.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

| Anahtar                                                                                                  | Tip     | Açıklama                                                           |
| -------------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------ |
| RefererApp\*                                                                                             | String  | Entegrasyon uygulama adı                                           |
| RefererAppVersion\*                                                                                      | String  | Entegrasyon uygulama versiyonu                                     |
| TotalAmount\*                                                                                            | Number  | Toplam tutar (0'dan büyük olmalı)                                  |
| SaleReason\*                                                                                             | String  | Satış nedeni/açıklaması (boş olamaz)                               |
| OrderNo                                                                                                  | String  | Sipariş numarası (tekrarlanamaz)                                   |
| CurrencyCode                                                                                             | String  | Döviz kodu (varsayılan: "TRY")                                     |
| ExchangeRate                                                                                             | Number  | Döviz kuru (varsayılan: 1.0, negatif olamaz)                       |
| [CustomerParty](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/customerparty)              | Object  | Müşteri bilgileri                                                  |
| [InvoiceData](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/invoicedata)                  | Array   | Fatura bilgileri (Cari satış için zorunlu, maks 15)                |
| SendEMailNotification                                                                                    | Boolean | E-posta bildirimi gönderilsin mi                                   |
| NotificationEMail                                                                                        | String  | Bildirim e-posta adresi                                            |
| SendPhoneNotification                                                                                    | Boolean | SMS bildirimi gönderilsin mi                                       |
| NotificationPhone                                                                                        | String  | Bildirim telefon numarası                                          |
| InstallmentCount                                                                                         | Integer | Taksit sayısı                                                      |
| CancelPaymentLater                                                                                       | Boolean | Ödeme iptal edilebilsin mi (varsayılan: true)                      |
| ShowCreditCardMenu                                                                                       | Boolean | Kredi kartı menüsü gösterilsin mi (varsayılan: true)               |
| SkipAmountCash                                                                                           | Boolean | Nakit tutar girişi atlanabilsin mi                                 |
| TryAgainOnPaymentFailure                                                                                 | Boolean | Ödeme hatasında tekrar denensin mi                                 |
| SelectedSlots                                                                                            | Array   | Kart okuma slotları: "rf", "icc", "magneticStripe", "qr", "manual" |
| SelectedTerminals                                                                                        | Array   | Seçili terminal ID'leri                                            |
| EnableAllTerminalsOnRetry                                                                                | Boolean | Yeniden denemede tüm terminaller aktif olsun mu                    |
| AllowDismissCardRead                                                                                     | Boolean | Kart okuma ekranı kapatılabilsin mi (varsayılan: true)             |
| CardReadTimeout                                                                                          | Integer | Kart okuma zaman aşımı saniye (varsayılan: 60)                     |
| HeadUnmaskedCardNumber                                                                                   | Integer | Kart numarası baş maskesiz rakam sayısı (varsayılan: 4)            |
| TailUnmaskedCardNumber                                                                                   | Integer | Kart numarası son maskesiz rakam sayısı (varsayılan: 4)            |
| SendResponseBeforePrint                                                                                  | Boolean | Fiş yazdırmadan önce yanıt dönülsün mü (varsayılan: true)          |
| [ReceiptInformation](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation)    | Object  | Fiş ayarları                                                       |
| [TopPrintableItems](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/sale#printableitems)    | Array   | Fiş üstüne yazdırılacak bilgiler                                   |
| [BottomPrintableItems](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/sale#printableitems) | Array   | Fiş altına yazdırılacak bilgiler                                   |
| ReturnUrl                                                                                                | String  | İşlem sonrası dönüş URL'i                                          |
| [AbandonOptions](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/abandonoptions)            | Object  | İptal seçenekleri                                                  |

***

### Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "TotalAmount": 20,
        "SaleReason": "Test",
        "MainDocumentType": 7,
        "SendPhoneNotification": false,
        "SendEMailNotification": true,
        "NotificationEMail": "notification@mail.com",
        "AddedSaleItems": [
            {
                "Name": "Gofret",
                "IsGeneric": true,
                "UnitCode": "KGM",
                "TaxGroupCode": "KDV18",
                "ItemQuantity": 1,
                "UnitPriceAmount": 20,
                "GrossPriceAmount": 20,
                "TotalPriceAmount": 20,
                "ReservedText": "TEST0001"
            }
        ]
    }
}
```

### Response Örneği

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 8,
        "TransactionDate": "2026-02-18T09:36:41.757913"
    },
    "Data": {
        "Id": 0,
        "SaleNumber": "e3O04yyghQ",
        "IsOffline": true,
        "TypeId": 2,
        "StatusId": 23,
        "SaleDate": "2026-02-18T09:36:41.088981",
        "GrossPrice": 20.0,
        "TotalPrice": 20.0,
        "CurrencyCode": "TRY",
        "ExchangeRate": 1.0,
        "MerchantId": 2688,
        "TerminalId": 14632,
        "TerminalSerialNo": "PAV960000079",
        "ApplicationId": 60,
        "Reserved01": "Test",
        "MultiPayment": false,
        "MultiDocument": false,
        "GMUVersion": "1.0.1",
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "SendPhoneNotification": false,
        "NotificationEMail": "notification@mail.com",
        "SendEMailNotification": false,
        "AddedSaleItems": [
            {
                "Id": 0,
                "StatusId": 1,
                "Name": "Avans Ödeme",
                "ItemQuantity": 1.0,
                "UnitPriceAmount": 20.0,
                "GrossPriceAmount": 20.0,
                "TotalPriceAmount": 20.0,
                "UnitName": "KG",
                "IsGeneric": false,
                "ConvertedTotal": 20.0
            }
        ],
        "AddedPriceEffects": [],
        "AddedPayments": [],
        "FinancialDocuments": [],
        "SaleUid": "019c6f77-1501-77db-8ca7-3adafc4bd5df",
        "IsInFlightSale": false,
        "CancelRequested": false,
        "SaleInquieryLink ": "p.overtech.com.tr/e3O04yyghQ",
        "SaleInquieryLink": "p.overtech.com.tr/e3O04yyghQ",
        "IsSuspendedSale": false,
        "RemainingPaymentAmount": 20.0
    }
}
```


# StartCurrentSale - Cari Satış Başlat

Cari satış başlatma işlemlerinin gerçekleştirildiği servistir. İşlem sonucunda Pos cihazında satış başlatılır ve askıya alınır. Satış numarası ile birlikte başlatılan satış içeriğine dair cevap dönülür. Ödemeler parçalı olarak daha sonradan [**`AddPaymentAndFinalizeSale`**](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/addpaymentandfinalizesale-odeme-ekle-ve-satisi-sonlandir)servisi ile gönderilir. Son ödeme sonrasında askıdaki satış tamamlanır.\
Alternatif olarak, [**`AddPayment`** ](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/addpayment-odeme-ekle)servisi de kullanılabilir, ancak bu servis satışı sonlandırmaz. Satışı sonlandırmak için ek olarak [**`FinalizeSale`** ](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/finalizesale-satisi-sonlandir)servisi çağrılmalıdır. Askıdaki bir satıştan, herhangi bir aşamada [**`AbandonSuspendedSale`** ](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/abandonsuspendedsale-askidaki-satisi-iptal-et)servisi ile vazgeçilebilir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/StartCurrentSale">https://192.168.85.67:4567/StartCurrentSale</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/StartCurrentSale">http://192.168.85.67:4568/StartCurrentSale</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="75.712158203125">Tür</th><th width="159.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Cari satış başlatma isteği</td><td><code>pavopay.intent.action.start.current.sale</code></td></tr><tr><td>Cevap</td><td>Cari satış başlatma yanıtı</td><td><code>pavopay.intent.action.start.current.sale.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.start.current.sale.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `start.current.sale.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

<table><thead><tr><th width="264.28125">Anahtar</th><th width="121.09375">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>RefererApp*</td><td>String</td><td>Entegrasyon uygulama adı</td></tr><tr><td>RefererAppVersion*</td><td>String</td><td>Entegrasyon uygulama versiyonu</td></tr><tr><td>TotalAmount*</td><td>Number</td><td>Toplam tutar (0'dan büyük olmalı)</td></tr><tr><td>SaleReason*</td><td>String</td><td>Satış nedeni/açıklaması (boş olamaz)</td></tr><tr><td>InvoiceData*</td><td>Array</td><td>Fatura bilgileri (zorunlu, maksimum 15 fatura)</td></tr><tr><td>OrderNo</td><td>String</td><td>Sipariş numarası (tekrarlanamaz)</td></tr><tr><td>CurrencyCode</td><td>String</td><td>Döviz kodu (varsayılan: "TRY")</td></tr><tr><td>ExchangeRate</td><td>Number</td><td>Döviz kuru (varsayılan: 1.0, negatif olamaz)</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/customerparty">CustomerParty</a></td><td>Object</td><td>Müşteri bilgileri</td></tr><tr><td>SendEMailNotification</td><td>Boolean</td><td>E-posta bildirimi gönderilsin mi</td></tr><tr><td>NotificationEMail</td><td>String</td><td>Bildirim e-posta adresi</td></tr><tr><td>SendPhoneNotification</td><td>Boolean</td><td>SMS bildirimi gönderilsin mi</td></tr><tr><td>NotificationPhone</td><td>String</td><td>Bildirim telefon numarası</td></tr><tr><td>InstallmentCount</td><td>Integer</td><td>Taksit sayısı</td></tr><tr><td>CancelPaymentLater</td><td>Boolean</td><td>Ödeme iptal edilebilsin mi (varsayılan: true)</td></tr><tr><td>ShowCreditCardMenu</td><td>Boolean</td><td>Kredi kartı menüsü gösterilsin mi (varsayılan: true)</td></tr><tr><td>SkipAmountCash</td><td>Boolean</td><td>Nakit tutar girişi atlanabilsin mi</td></tr><tr><td>TryAgainOnPaymentFailure</td><td>Boolean</td><td>Ödeme hatasında tekrar denensin mi</td></tr><tr><td>SelectedSlots</td><td>Array</td><td>Kart okuma slotları: "rf", "icc", "magneticStripe", "qr", "manual"</td></tr><tr><td>SelectedTerminals</td><td>Array</td><td>Seçili terminal ID'leri</td></tr><tr><td>EnableAllTerminalsOnRetry</td><td>Boolean</td><td>Yeniden denemede tüm terminaller aktif olsun mu</td></tr><tr><td>AllowDismissCardRead</td><td>Boolean</td><td>Kart okuma ekranı kapatılabilsin mi (varsayılan: true)</td></tr><tr><td>CardReadTimeout</td><td>Integer</td><td>Kart okuma zaman aşımı saniye (varsayılan: 60)</td></tr><tr><td>HeadUnmaskedCardNumber</td><td>Integer</td><td>Kart numarası baş maskesiz rakam sayısı (varsayılan: 4)</td></tr><tr><td>TailUnmaskedCardNumber</td><td>Integer</td><td>Kart numarası son maskesiz rakam sayısı (varsayılan: 4)</td></tr><tr><td>SendResponseBeforePrint</td><td>Boolean</td><td>Fiş yazdırmadan önce yanıt dönülsün mü (varsayılan: true)</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation">ReceiptInformation</a></td><td>Object</td><td>Fiş ayarları</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/sale#printableitems">TopPrintableItems</a></td><td>Array</td><td>Fiş üstüne yazdırılacak bilgiler</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/sale#printableitems">BottomPrintableItems</a></td><td>Array</td><td>Fiş altına yazdırılacak bilgiler</td></tr><tr><td>ReturnUrl</td><td>String</td><td>İşlem sonrası dönüş URL'i</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/abandonoptions">AbandonOptions</a></td><td>Object</td><td>İptal seçenekleri</td></tr></tbody></table>

***

### Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "TotalAmount": 20,
        "SaleReason": "Test",
        "SendEMailNotification": true,
        "NotificationPhone": "",
        "NotificationEMail": "notification@mail.com",
        "InvoiceData": [
            {
                "InvoiceNo": "XXX123",
                "InvoiceDate": "2025-01-30"
            },
            {
                "InvoiceNo": "YYY123",
                "InvoiceDate": "2023-01-30"
            }
        ]
    }
}
```

### Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 10,
        "TransactionDate": "2026-02-18T09:46:36.128627"
    },
    "Data": {
        "Id": 0,
        "SaleNumber": "S3O04yypRG",
        "IsOffline": true,
        "TypeId": 3,
        "StatusId": 23,
        "SaleDate": "2026-02-18T09:46:35.519974",
        "GrossPrice": 20.0,
        "TotalPrice": 20.0,
        "CurrencyCode": "TRY",
        "ExchangeRate": 1.0,
        "MerchantId": 2688,
        "TerminalId": 14632,
        "TerminalSerialNo": "PAV960000079",
        "ApplicationId": 61,
        "Reserved01": "Test",
        "Reserved02": "BelgeEkstreTarihi:30.01.2025/BelgeEkstreNo:XXX123-BelgeEkstreTarihi:30.01.2023/BelgeEkstreNo:YYY123-",
        "MultiPayment": false,
        "MultiDocument": false,
        "GMUVersion": "1.0.1",
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "NotificationPhone": "",
        "SendPhoneNotification": false,
        "NotificationEMail": "notification@mail.com",
        "SendEMailNotification": false,
        "AddedSaleItems": [
            {
                "Id": 0,
                "StatusId": 1,
                "Name": "Cari Ödemme",
                "ItemQuantity": 1.0,
                "UnitPriceAmount": 20.0,
                "GrossPriceAmount": 20.0,
                "TotalPriceAmount": 20.0,
                "UnitName": "KG",
                "IsGeneric": false,
                "ConvertedTotal": 20.0
            }
        ],
        "AddedPriceEffects": [],
        "AddedPayments": [],
        "FinancialDocuments": [],
        "SaleUid": "019c6f80-2700-7bbd-aab7-49cbd7b6fd82",
        "IsInFlightSale": false,
        "CancelRequested": false,
        "SaleInquieryLink ": "p.overtech.com.tr/S3O04yypRG",
        "SaleInquieryLink": "p.overtech.com.tr/S3O04yypRG",
        "IsSuspendedSale": false,
        "RemainingPaymentAmount": 20.0
    }
}
```


# RemovePayment - Ödeme Çıkar

Askıdaki bir satıştan ödeme çıkarma işlemlerinin gerçekleştirildiği servistir. İşlem sonucunda gönderilen ödeme çıkarılır ve askıdaki satışa ait ödeme bilgileri güncellenir. Eğer ödeme değil de Satışın sonucunu görmek isterseniz [**`FinalizeAndReturnSale`** ](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/finalizesale-satisi-sonlandir)parametresi **`true`** olarak set edilmelidir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/RemovePayment">https://192.168.85.67:4567/RemovePayment</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/RemovePayment">http://192.168.85.67:4568/RemovePayment</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Ödeme çıkarma isteği</td><td><code>pavopay.intent.action.remove.payment</code></td></tr><tr><td>Cevap</td><td>Ödeme çıkarma yanıtı</td><td><code>pavopay.intent.action.remove.payment.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.remove.payment.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `remove.payment.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

***

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

***

## Sale

<table><thead><tr><th width="247">Anahtar</th><th width="114">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>RefererApp*</td><td>String</td><td>Entegrasyon uygulama adı</td></tr><tr><td>RefererAppVersion*</td><td>String</td><td>Entegrasyon uygulama versiyonu</td></tr><tr><td>SaleNumber*</td><td>String</td><td>Satış numarası (OrderNo ile birlikte en az biri zorunlu)</td></tr><tr><td>OrderNo*</td><td>String</td><td>Sipariş numarası (SaleNumber ile birlikte en az biri zorunlu)</td></tr><tr><td>FinalizeAndReturnSale</td><td>Boolean</td><td>Ödeme yoksa satışı iptal edip dönsün mü (varsayılan: true)</td></tr><tr><td>PaymentReference</td><td>String</td><td>Kaldırılacak ödemenin referans numarası (externalReference veya externalReferenceNumber)</td></tr><tr><td>CancelReason</td><td>String</td><td>İptal nedeni (varsayılan: "Suspended Satıştan Vazgeçildi.")</td></tr><tr><td>IsVoid</td><td>Boolean</td><td>İptal türü (void/iade)</td></tr><tr><td>SelectedSlots</td><td>Array</td><td>Kart okuma slotları: "rf", "icc", "magneticStripe", "qr", "manual"</td></tr><tr><td>AllowDismissCardRead</td><td>Boolean</td><td>Kart okuma ekranı kapatılabilsin mi (varsayılan: true)</td></tr><tr><td>CardReadTimeout</td><td>Integer</td><td>Kart okuma zaman aşımı saniye cinsinden (varsayılan: 60)</td></tr><tr><td>SendResponseBeforePrint</td><td>Boolean</td><td>Fiş yazdırmadan önce yanıt dönülsün mü (varsayılan: true)</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation">ReceiptInformation</a></td><td>Object</td><td>Fiş yazdırma ayarları</td></tr><tr><td>ReturnUrl</td><td>String</td><td>İşlem sonrası dönüş URL'i</td></tr></tbody></table>

***

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "SaleNumber": "I3O04yytjV",
        "FinalizeAndReturnSale": false
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 13,
        "TransactionDate": "2026-02-18T09:51:35.654641"
    },
    "Data": {
        "Id": 0,
        "SaleId": 0,
        "StatusId": 5,
        "MerchantId": 2688,
        "PaymentAmount": 100.0,
        "PaymentTypeId": 1,
        "PaymentMediatorId": 1,
        "OperationTypeId": 1,
        "IsExternal": false,
        "CashPayment": {
            "Id": 0,
            "PaymentId": 0,
            "SaleId": 0,
            "GivenAmount": 100.0,
            "ChangeAmount": 0.0
        },
        "TempUid": "019c6f84-b2fe-77b8-87bd-24cdbad7a2ad",
        "CurrencyCode": "TRY",
        "ExchangeRate": 1.0,
        "ConvertedTotal": 100.0,
        "MediatorPaymentReference": "I3O04yytjV-2026-02-18T09:50:24.433271",
        "ExternalReference": "null"
    }
}
```


# AbandonSuspendedSale - Askıdaki Satışı İptal Et

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/AbandonSuspendedSale">https://192.168.85.67:4567/AbandonSuspendedSale</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/AbandonSuspendedSale">http://192.168.85.67:4568/AbandonSuspendedSale</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="154.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Askıdaki satışı iptal etme isteği</td><td><code>pavopay.intent.action.abandon.suspended.sale</code></td></tr><tr><td>Cevap</td><td>Askıdaki satışı iptal etme yanıtı</td><td><code>pavopay.intent.action.abandon.suspended.sale.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.abandon.suspended.sale.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `abandon.suspended.sale.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

***

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

***

## Sale

<table><thead><tr><th width="239">Anahtar</th><th width="117">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>RefererApp*</td><td>String</td><td>İsteği gönderen uygulamanın adı. <strong>Zorunlu</strong></td></tr><tr><td>RefererAppVersion*</td><td>String</td><td>İsteği gönderen uygulamanın versiyonu. <strong>Zorunlu</strong></td></tr><tr><td>SaleNumber*</td><td>String</td><td>Vazgeçilecek askıdaki satışın satış numarası. OrderNo ile birlikte en az birisi zorunludur.</td></tr><tr><td>OrderNo*</td><td>String</td><td>Vazgeçilecek askıdaki satışın sipariş numarası. SaleNumber ile birlikte en az birisi zorunludur.</td></tr><tr><td>SelectedSlots</td><td>Array</td><td>Kart okuma slotları. Geçerli değerler: 'rf', 'icc', 'magneticStripe', 'qr', 'manual'. İkili kombinasyonlarda 'manual' ve 'qr' birlikte kullanılamaz.</td></tr><tr><td>AllowDismissCardRead</td><td>Boolean</td><td>Kart okuma ekranının kapatılmasına izin verilip verilmediği. Varsayılan: <code>true</code></td></tr><tr><td>CardReadTimeout</td><td>Number</td><td>Kart okuma zaman aşımı süresi (saniye). 0 veya negatif değerler için 60 saniye kullanılır. Varsayılan: <code>60</code></td></tr><tr><td>SendResponseBeforePrint</td><td>Boolean</td><td>Yazdırma işleminden önce yanıt gönderilip gönderilmeyeceği. Varsayılan: <code>true</code></td></tr><tr><td>ReceiptInformation</td><td>Object</td><td>Fiş yazdırma ve görüntüleme ayarlarını içeren nesne.</td></tr><tr><td>ReturnUrl</td><td>String</td><td>İşlem sonunda dönülecek URL adresi.</td></tr><tr><td>CancelReason</td><td>String</td><td>Satışın iptal edilme sebebi. Varsayılan: 'Suspended Satıştan Vazgeçildi.'</td></tr><tr><td>IsVoid</td><td>Boolean</td><td>İşlemin void (iptal) işlemi olup olmadığı. Ödeme iadelerinde kullanılır.</td></tr></tbody></table>

### Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "SaleNumber": "I3O04yytjV",
        "FinalizeAndReturnSale": false
    }
}
```

### Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 14,
        "TransactionDate": "2026-02-18T09:54:12.071826"
    },
    "Data": {
        "Id": 20,
        "SaleNumber": "I3O04yytjV",
        "IsOffline": true,
        "TypeId": 1,
        "StatusId": 7,
        "SaleDate": "2026-02-18T09:50:09.570834",
        "GrossPrice": 100.0,
        "TotalPrice": 100.0,
        "CurrencyCode": "TRY",
        "ExchangeRate": 1.0,
        "TotalVATAmount": 9.09,
        "MerchantId": 2688,
        "TerminalId": 14632,
        "ApplicationId": 28,
        "MultiPayment": false,
        "MultiDocument": false,
        "GMUVersion": "1.0.1",
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "NotificationPhone": "",
        "SendPhoneNotification": false,
        "SendEMailNotification": false,
        "AddedSaleItems": [
            {
                "Id": 0,
                "SaleId": 0,
                "StatusId": 1,
                "Name": "Ürün Adı",
                "ItemQuantity": 2.0,
                "UnitPriceAmount": 50.0,
                "GrossPriceAmount": 100.0,
                "TotalPriceAmount": 100.0,
                "VATAmount": 9.09,
                "VATRate": 10.0,
                "UnitName": "Adet",
                "TaxGroupId": 112,
                "IsGeneric": false,
                "Barcode": "8692462001408"
            }
        ],
        "AddedPriceEffects": [],
        "AddedPayments": [
            {
                "Id": 0,
                "SaleId": 0,
                "StatusId": 5,
                "MerchantId": 2688,
                "PaymentAmount": 100.0,
                "PaymentTypeId": 1,
                "PaymentMediatorId": 1,
                "OperationTypeId": 1,
                "IsExternal": false,
                "CashPayment": {
                    "Id": 0,
                    "PaymentId": 0,
                    "SaleId": 0,
                    "GivenAmount": 100.0,
                    "ChangeAmount": 0.0
                },
                "TempUid": "019c6f84-b2fe-77b8-87bd-24cdbad7a2ad",
                "CurrencyCode": "TRY",
                "ExchangeRate": 1.0,
                "ConvertedTotal": 100.0,
                "MediatorPaymentReference": "I3O04yytjV-2026-02-18T09:50:24.433271",
                "ExternalReference": "null"
            },
            {
                "Id": 0,
                "SaleId": 0,
                "StatusId": 2,
                "MerchantId": 2688,
                "PaymentAmount": 100.0,
                "PaymentTypeId": 1,
                "RelatedPaymentId": 0,
                "PaymentMediatorId": 1,
                "OperationTypeId": 4,
                "IsExternal": false,
                "CashPayment": {
                    "Id": 0,
                    "PaymentId": 0,
                    "SaleId": 0,
                    "GivenAmount": 100.0,
                    "ChangeAmount": 0.0
                },
                "TempUid": "019c6f84-b2fe-77b8-87bd-24cdbad7a2ad",
                "CurrencyCode": "TRY",
                "ExchangeRate": 1.0,
                "ConvertedTotal": 100.0,
                "MediatorPaymentReference": "I3O04yytjV-2026-02-18T09:51:34.651357",
                "ExternalReference": "null"
            }
        ],
        "FinancialDocuments": [],
        "SaleUid": "019c6f83-6b22-7bb7-97e4-208414f4c047",
        "IsInFlightSale": false,
        "CancelRequested": false,
        "IsSuspendedSale": true
    }
}
```


# CancelSale - Satışı İptal Et

Satış iptal işlemlerinin gerçekleştirildiği servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/CancelSale">https://192.168.85.67:4567/CancelSale</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/CancelSale">http://192.168.85.67:4568/CancelSale</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Satış iptal etme isteği</td><td><code>pavopay.intent.action.cancel.sale</code></td></tr><tr><td>Cevap</td><td>Satış iptal etme yanıtı</td><td><code>pavopay.intent.action.cancel.sale.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.cancel.sale.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `cancel.sale.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

<table><thead><tr><th width="317">Anahtar</th><th width="107">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>RefererApp*</td><td>String</td><td>İsteği gönderen uygulamanın adı. <strong>Zorunlu</strong></td></tr><tr><td>RefererAppVersion*</td><td>String</td><td>İsteği gönderen uygulamanın versiyonu. <strong>Zorunlu</strong></td></tr><tr><td>SaleNumber*</td><td>String</td><td>İptal edilecek satışın satış numarası. Id, InvoiceNo, OrderNo ile birlikte en az birisi zorunludur.</td></tr><tr><td>Id*</td><td>Number</td><td>İptal edilecek satışın ID'si. SaleNumber, InvoiceNo, OrderNo ile birlikte en az birisi zorunludur.</td></tr><tr><td>InvoiceNo*</td><td>String</td><td>İptal edilecek satışın fatura numarası. Id, SaleNumber, OrderNo ile birlikte en az birisi zorunludur.</td></tr><tr><td>OrderNo*</td><td>String</td><td>İptal edilecek satışın sipariş numarası. Id, SaleNumber, InvoiceNo ile birlikte en az birisi zorunludur.</td></tr><tr><td>SelectedSlots</td><td>Array</td><td>Kart okuma slotları. Geçerli değerler: 'rf', 'icc', 'magneticStripe', 'qr', 'manual'. İkili kombinasyonlarda 'manual' ve 'qr' birlikte kullanılamaz.</td></tr><tr><td>AllowDismissCardRead</td><td>Boolean</td><td>Kart okuma ekranının kapatılmasına izin verilip verilmediği. Varsayılan: <code>true</code></td></tr><tr><td>CardReadTimeout</td><td>Number</td><td>Kart okuma zaman aşımı süresi (saniye). 0 veya negatif değerler için 60 saniye kullanılır. Varsayılan: <code>60</code></td></tr><tr><td>SendResponseBeforePrint</td><td>Boolean</td><td>Yazdırma işleminden önce yanıt gönderilip gönderilmeyeceği. Varsayılan: <code>true</code></td></tr><tr><td>ReceiptInformation</td><td>Object</td><td>Fiş yazdırma ve görüntüleme ayarlarını içeren nesne.</td></tr><tr><td>ReturnUrl</td><td>String</td><td>İşlem sonunda dönülecek URL adresi.</td></tr><tr><td>CancelReason</td><td>String</td><td>Satışın iptal edilme sebebi. Varsayılan: 'Satıştan Vazgeçildi.'</td></tr><tr><td>IsVoid</td><td>Boolean</td><td>İşlemin void (iptal) işlemi olup olmadığı. Ödeme iadelerinde kullanılır. Attended modda null, unattended modda true varsayılan değerdir.</td></tr><tr><td>SkipPaymentSummary</td><td>Boolean</td><td>Ödeme özeti ekranının atlanıp atlanmayacağı. Attended modda false, unattended modda true varsayılan değerdir.</td></tr><tr><td>EnableRefundMediatorsOnVoidFailure</td><td>Boolean</td><td>Void başarısız olduğunda iade mediatörlerinin etkinleştirilip etkinleştirilmeyeceği. Attended modda true, unattended modda false varsayılan değerdir.</td></tr></tbody></table>

***

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "SaleNumber": "y3O04yyz5y",
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0"
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 16,
        "TransactionDate": "2026-02-18T09:57:11.479288"
    },
    "Data": {
        "Id": 217243,
        "SaleNumber": "y3O04yyz5y",
        "IsOffline": false,
        "OrderNo": "217243",
        "TypeId": 1,
        "StatusId": 13,
        "SaleDate": "2026-02-18T09:56:08.327",
        "GrossPrice": 55.0,
        "TotalPrice": 55.0,
        "CurrencyCode": "TRY",
        "ExchangeRate": 1.0,
        "TotalVATAmount": 5.0,
        "MerchantId": 2688,
        "TerminalId": 14632,
        "TerminalSerialNo": "PAV960000079",
        "ApplicationId": 28,
        "MultiPayment": false,
        "MultiDocument": false,
        "GMUVersion": "1.0.1",
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "SendPhoneNotification": false,
        "SendEMailNotification": false,
        "AddedSaleItems": [
            {
                "Id": 242445,
                "SaleId": 217243,
                "StatusId": 1,
                "Name": "Sütaş Ayran (300 ml)",
                "ItemQuantity": 1.0,
                "UnitPriceAmount": 55.0,
                "GrossPriceAmount": 55.0,
                "TotalPriceAmount": 55.0,
                "VATAmount": 5.0,
                "VATRate": 10.0,
                "UnitName": "Adet",
                "TaxGroupId": 112,
                "IsGeneric": false,
                "ConvertedTotal": 55.0
            }
        ],
        "AddedPriceEffects": [],
        "AddedPayments": [
            {
                "Id": 214336,
                "SaleId": 217243,
                "StatusId": 5,
                "MerchantId": 2688,
                "PaymentAmount": 55.0,
                "PaymentTypeId": 1,
                "PaymentMediatorId": 1,
                "OperationTypeId": 1,
                "IsExternal": false,
                "CashPayment": {
                    "Id": 149417,
                    "PaymentId": 214336,
                    "SaleId": 217243,
                    "GivenAmount": 55.0,
                    "ChangeAmount": 0.0
                },
                "TempUid": "019c6f89-ce4d-7bc3-871d-a05e991c1dcc",
                "CurrencyCode": "TRY",
                "ExchangeRate": 1.0,
                "ConvertedTotal": 55.0,
                "MediatorPaymentReference": "y3O04yyz5y-2026-02-18T09:56:08.023677",
                "ExternalReference": "null"
            },
            {
                "Id": 214337,
                "SaleId": 217243,
                "StatusId": 12,
                "MerchantId": 2688,
                "PaymentAmount": 55.0,
                "PaymentTypeId": 1,
                "RelatedPaymentId": 214336,
                "PaymentMediatorId": 1,
                "OperationTypeId": 2,
                "IsExternal": false,
                "CashPayment": {
                    "Id": 0,
                    "PaymentId": 214337,
                    "SaleId": 217243,
                    "GivenAmount": 55.0,
                    "ChangeAmount": 0.0
                },
                "TempUid": "019c6f89-ce4d-7bc3-871d-a05e991c1dcc",
                "CurrencyCode": "TRY",
                "ExchangeRate": 1.0,
                "ConvertedTotal": 55.0,
                "MediatorPaymentReference": "y3O04yyz5y-2026-02-18T09:57:09.340171",
                "ExternalReference": "null"
            }
        ],
        "FinancialDocuments": [
            {
                "Id": 150502,
                "InvoiceNo": "8OC2026000000143",
                "InquiryLink": "http://overegov-dev.overtech.com.tr/InquiryOperations/EArchiveInquiryView/Index?ettn=019c6f88-e522-7687-b49e-ace0affd857b",
                "DocumentNo": "019c6f88-e522-7687-b49e-ace0affd857b",
                "Type": {
                    "Id": 2,
                    "Name": "E-Archive",
                    "Cancellable": true
                }
            }
        ],
        "SaleUid": "019c6f88-e180-78b3-9007-a6a4349570ed",
        "IsInFlightSale": false,
        "CancelRequested": false,
        "IsSuspendedSale": false
    }
}
```


# AbortCurrentPayment - Ödeme Sırasında Vazgeç

Satış işlemi esnasında Kredi Kartı ödeme ekranında iken ödemenin abort edilebileceği servistir (Cihaz meşgul hatası verilmez).

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/AbortCurrentPayment">https://192.168.85.67:4567/AbortCurrentPayment</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/AbortCurrentPayment">http://192.168.85.67:4568/AbortCurrentPayment</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr></tbody></table>

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
}
```

## Örnek Cevap

```json
{
  "HasError": false,
  "ErrorCode": null,
  "Message": "",
  "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 16,
        "TransactionDate": "2026-02-18T09:57:11.479288"
    },
  "Data": {
    "Response": "İşlem iptal edildi."
  }
}
```


# LastProcessedSale - Son Yapılan Satış İsteğine Dönülen Cevabı Al

Son yapılan satış isteğine dönülmüş olan cevabı aynen geri döner. Son yapılan satış isteğine ait cevap PavoPay uygulamasında kaydedilmekte olup her yeni gelen satış isteği ile veya uygulamanın kapatılması ile resetlenmektedir. Güncel satış sonucu için veri tabanına herhangi bir sorgu gönderilmemektedir. Güncel satış sonucu için [**`GetSaleResult`**](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/getsaleresult-satis-sorgula) servisi kullanılabilir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/LastProcessedSale">https://192.168.85.67:4567/LastProcessedSale</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/LastProcessedSale">http://192.168.85.67:4568/LastProcessedSale</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="174.0220947265625">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Son işlenen satış sonucu alma isteği</td><td><code>pavopay.intent.action.last.processed.sale</code></td></tr><tr><td>Cevap</td><td>Son işlenen satış sonucu alma yanıtı</td><td><code>pavopay.intent.action.last.processed.sale.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.last.processed.sale.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `last.processed.sale.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr></tbody></table>

***

### Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    }
}
```

### Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 5,
        "TransactionDate": "2026-02-18T12:00:38.235343"
    },
    "Data": {
        "Id": 0,
        "SaleNumber": "M3O04yAvjQ",
        "IsOffline": true,
        "TypeId": 1,
        "StatusId": 4,
        "SaleDate": "2026-02-18T12:00:23.044127",
        "GrossPrice": 55.0,
        "TotalPrice": 55.0,
        "CurrencyCode": "TRY",
        "ExchangeRate": 1.0,
        "TotalVATAmount": 5.0,
        "MerchantId": 2688,
        "TerminalId": 14632,
        "TerminalSerialNo": "PAV960000079",
        "ApplicationId": 28,
        "MultiPayment": false,
        "MultiDocument": false,
        "GMUVersion": "1.0.1",
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "SendPhoneNotification": false,
        "SendEMailNotification": false,
        "AddedSaleItems": [
            {
                "Id": 0,
                "StatusId": 1,
                "Name": "Sütaş Ayran (300 ml)",
                "ItemQuantity": 1.0,
                "UnitPriceAmount": 55.0,
                "GrossPriceAmount": 55.0,
                "TotalPriceAmount": 55.0,
                "VATAmount": 5.0,
                "VATRate": 10.0,
                "UnitName": "Adet",
                "TaxGroupId": 112,
                "IsGeneric": false,
                "ConvertedTotal": 55.0
            }
        ],
        "AddedPriceEffects": [],
        "AddedPayments": [
            {
                "Id": 0,
                "SaleId": 0,
                "StatusId": 2,
                "MerchantId": 2688,
                "PaymentAmount": 55.0,
                "PaymentTypeId": 1,
                "PaymentMediatorId": 1,
                "OperationTypeId": 1,
                "IsExternal": false,
                "CashPayment": {
                    "Id": 0,
                    "PaymentId": 0,
                    "SaleId": 0,
                    "GivenAmount": 55.0,
                    "ChangeAmount": 0.0
                },
                "CurrencyCode": "TRY",
                "ExchangeRate": 1.0,
                "ConvertedTotal": 55.0,
                "MediatorPaymentReference": "M3O04yAvjQ-2026-02-18T12:00:22.499954",
                "ExternalReference": "null"
            }
        ],
        "FinancialDocuments": [
            {
                "Id": 0,
                "InvoiceNo": "8OC2026000000144",
                "DocumentNo": "019c6ffa-a712-7d79-a968-bd9d435dc917",
                "Type": {
                    "Id": 2,
                    "Name": "E-Arşiv",
                    "Cancellable": true
                }
            }
        ],
        "SaleUid": "019c6ffa-9e4b-7878-aab2-16c0d40e2de7",
        "IsInFlightSale": false,
        "CancelRequested": false,
        "SaleInquieryLink ": "p.overtech.com.tr/M3O04yAvjQ",
        "SaleInquieryLink": "p.overtech.com.tr/M3O04yAvjQ",
        "IsSuspendedSale": false,
        "RemainingPaymentAmount": 55.0
    }
}
```


# PartialReturn - Kısmi İade

Tamamlanmış bir satışa ait kısmi iade işleminin yapıldığı servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/PartialReturn">https://192.168.85.67:4567/PartialReturn</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/PartialReturn">http://192.168.85.67:4568/PartialReturn</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Kısmi iade isteği</td><td><code>pavopay.intent.action.partial.return</code></td></tr><tr><td>Cevap</td><td>Kısmi iade yanıtı</td><td><code>pavopay.intent.action.partial.return.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.partial.return.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `partial.return.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

| Anahtar                                                                                                     | Tip    | Açıklama                                                                                                                                                    |
| ----------------------------------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RefererApp\*                                                                                                | string | Entegrasyonu yapan uygulamanın adı. Zorunlu.                                                                                                                |
| RefererAppVersion\*                                                                                         | string | Entegrasyonu yapan uygulamanın versiyonu. Zorunlu.                                                                                                          |
| RelatedSaleId\*                                                                                             | int    | İade yapılacak ana satışın ID'si. Zorunlu.                                                                                                                  |
| [AddedSaleItems](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/addedsaleitems)\*             | Array  | İade edilecek ürün listesi. Zorunlu. En az 1 ürün olmalı.                                                                                                   |
| [PaymentInformations](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/paymentinformations)     | Array  | Ödeme bilgileri listesi. Opsiyonel.                                                                                                                         |
| [ExternalPayments](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/externalpayments)           | Array  | Harici ödeme bilgileri. Opsiyonel.                                                                                                                          |
| [ReturnCodeInformation](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/returncodeinformation) | Object | İade kodu bilgileri. Yalnızca iade Serbest Gider Pusulası ile sonuçlanıyorsa kullanılır; gönderilirse eksiksiz olmalı, gönderilmezse POS ekranından alınır. |
| AskCustomer                                                                                                 | bool   | Müşteri bilgisi POS ekranından sorulsun mu. Gönderilmezse `AskCustomerInformation` cihaz ayarı geçerlidir.                                                  |
| InvoiceNo\*                                                                                                 | string | Fatura numarası. E-Faturalı iadeler için zorunlu.                                                                                                           |
| InvoiceDate\*                                                                                               | string | Fatura tarihi (dd.MM.yyyy veya yyyy-MM-dd). E-Faturalı iadeler için zorunlu.                                                                                |
| SendResponseBeforePrint                                                                                     | bool   | Yazdırmadan önce cevap gönder. Varsayılan: true                                                                                                             |
| SelectedSlots                                                                                               | Array  | Kart okuma slotları (rf, icc, magneticStripe, qr, manual). Opsiyonel.                                                                                       |
| AllowDismissCardRead                                                                                        | bool   | Kart okumadan çıkış izni. Varsayılan: true                                                                                                                  |
| CardReadTimeout                                                                                             | int    | Kart okuma timeout süresi (saniye). Varsayılan: 60                                                                                                          |
| HeadUnmaskedCardNumber                                                                                      | int    | Kart numarasının başından maskesiz hane sayısı. Varsayılan: 4                                                                                               |
| TailUnmaskedCardNumber                                                                                      | int    | Kart numarasının sonundan maskesiz hane sayısı. Varsayılan: 4                                                                                               |
| CancelPaymentLater                                                                                          | bool   | Ödemeler daha sonra iptal edilsin mi. Varsayılan: true                                                                                                      |
| ShowCreditCardMenu                                                                                          | bool   | Kredi kartı menüsü gösterilsin mi. Varsayılan: true                                                                                                         |
| SkipAmountCash                                                                                              | bool   | Nakit tutar atlanacak mı. Opsiyonel.                                                                                                                        |
| TryAgainOnPaymentFailure                                                                                    | bool   | Ödeme hatasında tekrar dene. Varsayılan: attended ise true                                                                                                  |
| InstallmentCount                                                                                            | int    | Taksit sayısı. Opsiyonel.                                                                                                                                   |
| ReceiptInformation                                                                                          | Map    | Fiş/fatura yazdırma ayarları. Opsiyonel.                                                                                                                    |
| SendEMailNotification                                                                                       | bool   | E-posta bildirimi gönderilsin mi. Varsayılan: false                                                                                                         |
| NotificationEMail\*                                                                                         | string | Bildirim e-posta adresi. SendEMailNotification=true ise zorunlu.                                                                                            |
| SendPhoneNotification                                                                                       | bool   | SMS bildirimi gönderilsin mi. Varsayılan: false                                                                                                             |
| NotificationPhone\*                                                                                         | string | Bildirim telefon numarası. SendPhoneNotification=true ise zorunlu.                                                                                          |
| [AdditionalInfo](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/additionalinfo)               | Array  | Ek bilgi listesi (Key-Value çiftleri). Opsiyonel.                                                                                                           |
| OrderNo                                                                                                     | string | Sipariş numarası. Opsiyonel.                                                                                                                                |
| ReturnReason                                                                                                | string | İade nedeni. Opsiyonel.                                                                                                                                     |
| ReturnUrl                                                                                                   | string | Geri dönüş URL'i. Opsiyonel.                                                                                                                                |
| ReferOtherMediatorsToRetryPayment                                                                           | bool   | Ödeme hatasında diğer aracılar denensin mi. Varsayılan: true                                                                                                |

***

### Serbest Gider Pusulası ile Sonuçlanan İade

İade edilen satış **e-Faturalı değilse** ve mükellefe **Serbest Gider Pusulası** uygulaması tanımlıysa, kısmi iade belgesi Gider Pusulası olarak düzenlenir. Bu durumda regülasyon gereği müşteri ve iade kodu bilgileri zorunludur. Bilgiler istekle gönderilebilir ya da ödeme ekranına geçilmeden önce POS'ta açılan **Müşteri ve İade Bilgisi** ekranından alınır.

Belgenin tamamı, zorunlu bilgiler ve hata kodları için bkz. [Serbest Gider Pusulası](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/bilgilendirme/serbest-gider-pusulasi).

İade edilen satışın müşterisi Gider Pusulası'nda **kullanılmaz**: belge yalnızca gerçek kişi müşteri ile düzenlenebildiği için müşteri bilgisi her zaman açıktan alınır.

İade edilen faturanın numarası ve tarihi belgenin fişine basılır. `InvoiceNo` ve `InvoiceDate` gönderilmezse bu bilgiler ilişkili satışın faturasından çözülür; istekle gönderilen değer önceliklidir. Faturaya dayanmayan serbest kesimlerde alanlar fişte boş kalır.

**Doğrulamalar**

* `ReturnCodeInformation` gönderilirse **eksiksiz ve geçerli** olmalıdır; alanlardan herhangi biri eksik ya da geçersizse istek reddedilir (hata 255 — *İade kodu bilgileri eksiksiz ve geçerli olmalıdır.*).
* İade kodu alanları tablodaki adlarla gönderilmelidir; farklı adla (ör. `returnCodeChannel`) gönderilen alan okunmaz ve istek 255 hatasıyla reddedilir.
* `ReturnCodeInformation` gönderilmemişken iade kodu alanları `CustomerParty` içinde gönderilmişse istek 255 hatasıyla reddedilir; bu alanlar `CustomerParty` içinden okunmaz.
* `AskCustomer` **false** ise müşteri bilgisi POS ekranından alınamayacağı için `CustomerParty` gönderilmiş olmalıdır; aksi halde istek reddedilir (hata 256 — *Gider pusulası için müşteri bilgileri zorunludur.*).
* `CustomerParty` gönderilirse — `AskCustomer` true olsa dahi — doğrulanır:
  * Müşteri **TCKN sahibi gerçek kişi** olmalıdır (`CustomerType = 1`); nihai tüketici, yabancı ve VKN sahibi müşteri kabul edilmez (hata 249).
  * TCKN geçerli değilse istek reddedilir (hata 49 — *Müşteriye ait TCKN geçersiz.*).
  * Ad ve soyad zorunludur; en az iki harften oluşmalıdır (hata 47 / 48).

**Ekran davranışı**

| AskCustomer | CustomerParty | ReturnCodeInformation | Ekran   | Müşteri alanları     | İade kodu alanları  |
| ----------- | ------------- | --------------------- | ------- | -------------------- | ------------------- |
| true        | yok           | yok                   | açılır  | boş, düzenlenebilir  | boş, düzenlenebilir |
| true        | var           | yok                   | açılır  | dolu, düzenlenebilir | boş, düzenlenebilir |
| true        | yok           | var                   | açılır  | boş, düzenlenebilir  | dolu, salt-okunur   |
| true        | var           | var                   | açılır  | dolu, düzenlenebilir | dolu, salt-okunur   |
| false       | var           | var                   | atlanır | —                    | —                   |
| false       | var           | yok                   | açılır  | dolu, salt-okunur    | boş, düzenlenebilir |

İstekle gelen bilgi ekranda yalnızca gösterilir; müşteri bilgisi bunun istisnasıdır: `AskCustomer = true` bilginin ekranda sorulmasını (ve gerekiyorsa düzeltilmesini) talep ettiği anlamına gelir.

Alınan müşteri ve iade kodu bilgileri satış tamamlanırken birleştirilerek belge ile birlikte iletilir.

***

### Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "RelatedSaleId": 217344,
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "AddedSaleItems": [
            {
                "RelatedSaleItemId": 242617,
                "ReturnAmount": 55.0,
                "SaleId": 217344,
                "StatusId": 1,
                "Name": "Sütaş Ayran (300 ml)",
                "ItemQuantity": 1.0,
                "UnitPriceAmount": 55.0,
                "GrossPriceAmount": 55.0,
                "TotalPriceAmount": 55.0,
                "VATAmount": 5.0,
                "VATRate": 10.0,
                "UnitName": "Adet",
                "TaxGroupId": 112,
                "IsGeneric": false,
                "ConvertedTotal": 55.0
            },
            {
                "RelatedSaleItemId": 242620,
                "ReturnAmount": 100.0,
                "SaleId": 217344,
                "StatusId": 1,
                "Name": "Yoğurt",
                "ItemQuantity": 1.0,
                "UnitPriceAmount": 100.0,
                "GrossPriceAmount": 100.0,
                "TotalPriceAmount": 100.0,
                "VATAmount": 9.09,
                "VATRate": 10.0,
                "UnitName": "Adet",
                "TaxGroupId": 112,
                "IsGeneric": false,
                "ConvertedTotal": 100.0
            }
        ]
    }
}
```

### Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 28,
        "TransactionDate": "2026-02-19T08:26:59.577566"
    },
    "Data": {
        "Id": 0,
        "SaleNumber": "83O04yTDMS",
        "IsOffline": true,
        "TypeId": 5,
        "StatusId": 4,
        "SaleDate": "2026-02-19T08:26:58.925287",
        "GrossPrice": 155.0,
        "TotalPrice": 155.0,
        "CurrencyCode": "TRY",
        "ExchangeRate": 1.0,
        "TotalVATAmount": 14.09,
        "MerchantId": 2688,
        "TerminalId": 14632,
        "TerminalSerialNo": "PAV960000079",
        "ApplicationId": 62,
        "RelatedSaleId": 217344,
        "MultiPayment": true,
        "MultiDocument": false,
        "GMUVersion": "1.0.1",
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "SendPhoneNotification": false,
        "SendEMailNotification": false,
        "AddedSaleItems": [
            {
                "Id": 0,
                "StatusId": 1,
                "Name": "Sütaş Ayran (300 ml)",
                "ItemQuantity": 1.0,
                "UnitPriceAmount": 55.0,
                "GrossPriceAmount": 55.0,
                "TotalPriceAmount": 55.0,
                "VATAmount": 5.0,
                "VATRate": 10.0,
                "UnitName": "Adet",
                "TaxGroupId": 112,
                "IsGeneric": false,
                "ConvertedTotal": 55.0,
                "RelatedSaleItemId": 242617
            },
            {
                "Id": 0,
                "StatusId": 1,
                "Name": "Yoğurt",
                "ItemQuantity": 1.0,
                "UnitPriceAmount": 100.0,
                "GrossPriceAmount": 100.0,
                "TotalPriceAmount": 100.0,
                "VATAmount": 9.09,
                "VATRate": 10.0,
                "UnitName": "Adet",
                "TaxGroupId": 112,
                "IsGeneric": false,
                "ConvertedTotal": 100.0,
                "RelatedSaleItemId": 242620
            }
        ],
        "AddedPriceEffects": [],
        "AddedPayments": [
            {
                "Id": 0,
                "SaleId": 0,
                "StatusId": 2,
                "MerchantId": 2688,
                "PaymentAmount": 55.0,
                "PaymentTypeId": 1,
                "RelatedPaymentId": 214470,
                "PaymentMediatorId": 1,
                "OperationTypeId": 2,
                "IsExternal": false,
                "CashPayment": {
                    "Id": 0,
                    "PaymentId": 0,
                    "SaleId": 0,
                    "GivenAmount": 55.0,
                    "ChangeAmount": 0.0
                },
                "CurrencyCode": "TRY",
                "ConvertedTotal": 55.0,
                "MediatorPaymentReference": "83O04yTDMS-2026-02-19T08:26:43.536884",
                "ExternalReference": "null"
            },
            {
                "Id": 0,
                "SaleId": 0,
                "StatusId": 2,
                "MerchantId": 2688,
                "PaymentAmount": 100.0,
                "PaymentTypeId": 1,
                "RelatedPaymentId": 214470,
                "PaymentMediatorId": 1,
                "OperationTypeId": 2,
                "IsExternal": false,
                "CashPayment": {
                    "Id": 0,
                    "PaymentId": 0,
                    "SaleId": 0,
                    "GivenAmount": 100.0,
                    "ChangeAmount": 0.0
                },
                "CurrencyCode": "TRY",
                "ConvertedTotal": 100.0,
                "MediatorPaymentReference": "83O04yTDMS-2026-02-19T08:26:58.628033",
                "ExternalReference": "null"
            }
        ],
        "FinancialDocuments": [
            {
                "Id": 0,
                "InvoiceNo": "5DI2026000000009",
                "DocumentNo": "019c745d-a14f-73b1-8a04-42aa0b30c929",
                "Type": {
                    "Id": 10,
                    "Name": "İade Bilgi Fişi",
                    "Cancellable": true
                }
            }
        ],
        "SaleUid": "019c745d-1246-7f33-8365-62ea0917222a",
        "IsInFlightSale": false,
        "CancelRequested": false,
        "SaleInquieryLink ": "p.overtech.com.tr/83O04yTDMS",
        "SaleInquieryLink": "p.overtech.com.tr/83O04yTDMS",
        "IsSuspendedSale": false,
        "RemainingPaymentAmount": 155.0,
        "Taxes": [
            {
                "TaxRate": 10.0,
                "TotalTaxAmount": 14.09,
                "TotalAmount": 155.0
            }
        ]
    }
}
```


# GetReturnableSale - Satış İade Bilgilerini Al

Tamamlanmış bir satışa ait kısmi iade bilgilerinin alındığı servistir. Tamamlanmış olan satışa ait bilgilere ilave olarak sipariş kalemi bazında yapılabilecek miktar ve tutarlar, her bir ödeme bazında yapılabilecek eşlenikli iade tutarı ve terminale tanımlı her bir ödeme aracı bazında yapılabilecek eşleniksiz iade tutarları sağlanır. [**`PartialReturn`**](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/partialreturn-kismi-iade) işlemi için gerekli bilgiler bu servis ile elde edilebilir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/GetReturnableSale">https://192.168.85.67:4567/GetReturnableSale</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/GetReturnableSale">http://192.168.85.67:4568/GetReturnableSale</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="183.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Satış iade bilgilerini alma isteği</td><td><code>pavopay.intent.action.get.returnable.sale</code></td></tr><tr><td>Cevap</td><td>Satış iade bilgilerini alma yanıtı</td><td><code>pavopay.intent.action.get.returnable.sale.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.get.returnable.sale.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `get.returnable.sale.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

<table><thead><tr><th width="145">Anahtar</th><th width="96">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id*</td><td>Number</td><td>İade edilebilir satış bilgilerini almak için satış ID'si. SaleNumber, OrderNo, InvoiceNo ile birlikte en az birisi zorunludur.</td></tr><tr><td>SaleNumber*</td><td>String</td><td>İade edilebilir satış bilgilerini almak için satış numarası. Id, OrderNo, InvoiceNo ile birlikte en az birisi zorunludur.</td></tr><tr><td>OrderNo*</td><td>String</td><td>İade edilebilir satış bilgilerini almak için sipariş numarası. Id, SaleNumber, InvoiceNo ile birlikte en az birisi zorunludur.</td></tr><tr><td>InvoiceNo*</td><td>String</td><td>İade edilebilir satış bilgilerini almak için fatura numarası. Id, SaleNumber, OrderNo ile birlikte en az birisi zorunludur.</td></tr></tbody></table>

***

### Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "SaleNumber": "L3o04yBEdF"
    }
}
```

### Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 29,
        "TransactionDate": "2026-02-19T08:34:18.057230"
    },
    "Data": {
        "Id": 217344,
        "SaleNumber": "L3O04yBEdF",
        "IsOffline": false,
        "OrderNo": "217344",
        "TypeId": 1,
        "StatusId": 6,
        "SaleDate": "2026-02-18T13:13:38.457",
        "GrossPrice": 155.0,
        "TotalPrice": 155.0,
        "CurrencyCode": "TRY",
        "ExchangeRate": 1.0,
        "TotalVATAmount": 14.09,
        "MerchantId": 2688,
        "TerminalId": 14632,
        "TerminalSerialNo": "PAV960000079",
        "ApplicationId": 28,
        "SignedDocumentId": 496559,
        "MultiPayment": false,
        "MultiDocument": false,
        "GMUVersion": "1.0.1",
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "SendPhoneNotification": false,
        "SendEMailNotification": false,
        "AddedSaleItems": [
            {
                "Id": 242617,
                "SaleId": 217344,
                "StatusId": 1,
                "Name": "Sütaş Ayran (300 ml)",
                "ItemQuantity": 1.0,
                "UnitPriceAmount": 55.0,
                "GrossPriceAmount": 55.0,
                "TotalPriceAmount": 55.0,
                "VATAmount": 5.0,
                "VATRate": 10.0,
                "UnitName": "Adet",
                "TaxGroupId": 112,
                "IsGeneric": false,
                "ConvertedTotal": 55.0,
                "ReturnedQuantity": 1.0,
                "ReturnedAmount": 55.0,
                "ReturnableQuantity": 0.0,
                "ReturnableAmount": 0.0
            },
            {
                "Id": 242620,
                "SaleId": 217344,
                "StatusId": 1,
                "Name": "Yoğurt",
                "ItemQuantity": 1.0,
                "UnitPriceAmount": 100.0,
                "GrossPriceAmount": 100.0,
                "TotalPriceAmount": 100.0,
                "VATAmount": 9.09,
                "VATRate": 10.0,
                "UnitName": "Adet",
                "TaxGroupId": 112,
                "IsGeneric": false,
                "ConvertedTotal": 100.0,
                "ReturnedQuantity": 1.0,
                "ReturnedAmount": 100.0,
                "ReturnableQuantity": 0.0,
                "ReturnableAmount": 0.0
            }
        ],
        "AddedPriceEffects": [],
        "AddedPayments": [
            {
                "Id": 214470,
                "SaleId": 217344,
                "StatusId": 2,
                "MerchantId": 2688,
                "PaymentAmount": 155.0,
                "PaymentTypeId": 1,
                "PaymentMediatorId": 1,
                "OperationTypeId": 1,
                "IsExternal": false,
                "CashPayment": {
                    "Id": 149496,
                    "PaymentId": 214470,
                    "SaleId": 217344,
                    "GivenAmount": 155.0,
                    "ChangeAmount": 0.0
                },
                "CurrencyCode": "TRY",
                "ExchangeRate": 1.0,
                "ConvertedTotal": 155.0,
                "MediatorPaymentReference": "L3O04yBEdF-2026-02-18T13:13:37.714219",
                "RemainingVoidableAmount": 0.0,
                "ExternalReference": "null"
            }
        ],
        "FinancialDocuments": [
            {
                "Id": 150585,
                "InvoiceNo": "8OC2026000000145",
                "InquiryLink": "http://overegov-dev.overtech.com.tr/InquiryOperations/EArchiveInquiryView/Index?ettn=019c703d-b6f7-71b0-b372-3bc058bf0933",
                "DocumentNo": "019c703d-b6f7-71b0-b372-3bc058bf0933",
                "Type": {
                    "Id": 2,
                    "Name": "E-Arşiv",
                    "Cancellable": true
                }
            }
        ],
        "SaleUid": "019c703d-b09d-7e7d-9c67-a00f5b67edf1",
        "IsInFlightSale": false,
        "CancelRequested": false,
        "MediatorRefundableAmount": {
            "1": 0.0,
            "2": 0.0
        },
        "IsSuspendedSale": false,
        "Taxes": [
            {
                "TaxRate": 10.0,
                "TotalTaxAmount": 14.09,
                "TotalAmount": 155.0
            }
        ]
    }
}
```


# EnterInflightMode - Uçuş Moduna Gir

PavoPay uygulamasını uçuş moduna alma işleminin yapıldığı servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/EnterInflightMode">https://192.168.85.67:4567/EnterInflightMode</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/EnterInflightMode">http://192.168.85.67:4568/EnterInflightMode</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="160.688720703125">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Uçuş moduna girme isteği</td><td><code>pavopay.intent.action.enter.inflight.mode</code></td></tr><tr><td>Cevap</td><td>Uçuş moduna girme yanıtı</td><td><code>pavopay.intent.action.enter.inflight.mode.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.enter.inflight.mode.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `enter.inflight.mode.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr></tbody></table>

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 30,
        "TransactionDate": "2026-02-19T08:42:49.683219"
    },
    "Data": {
        "Response": "Uçuş modu aktif edildi."
    }
}
```


# ExitInflightMode - Uçuş Modundan Çık

PavoPay uygulamasını uçuş modundan çıkma işleminin yapıldığı servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/ExitInflightMode">https://192.168.85.67:4567/ExitInflightMode</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/ExitInflightMode">http://192.168.85.67:4568/ExitInflightMode</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="160.688720703125">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Uçuş modundan çıkma isteği</td><td><code>pavopay.intent.action.exit.inflight.mode</code></td></tr><tr><td>Cevap</td><td>Uçuş modundan çıkma yanıtı</td><td><code>pavopay.intent.action.exit.inflight.mode.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.exit.inflight.mode.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `exit.inflight.mode.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr></tbody></table>

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    }
}
```

### Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 31,
        "TransactionDate": "2026-02-19T08:46:37.912384"
    },
    "Data": {
        "Response": "Uçuş modundan çıkıldı."
    }
}
```


# InflightCancelSale - Uçuş Modunda Yapılan Satışı İptal Et

PavoPay uygulaması uçuş modunda iken satış iptal işleminin yapıldığı servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/InflightCancelSale">https://192.168.85.67:4567/InflightCancelSale</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/InflightCancelSale">http://192.168.85.67:4568/InflightCancelSale</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="170.022216796875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Uçuş modunda satış iptal etme isteği</td><td><code>pavopay.intent.action.inflight.cancel.sale</code></td></tr><tr><td>Cevap</td><td>Uçuş modunda satış iptal etme yanıtı</td><td><code>pavopay.intent.action.inflight.cancel.sale.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.inflight.cancel.sale.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `inflight.cancel.sale.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

| Anahtar                                                                                               | Tip     | Açıklama                                                                                                                                             |
| ----------------------------------------------------------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| RefererApp\*                                                                                          | String  | İsteği gönderen uygulamanın adı. **Zorunlu**                                                                                                         |
| RefererAppVersion\*                                                                                   | String  | İsteği gönderen uygulamanın versiyonu. **Zorunlu**                                                                                                   |
| SaleNumber\*                                                                                          | String  | İptal edilecek inflight satışın satış numarası. OrderNo ile birlikte en az birisi zorunludur.                                                        |
| OrderNo\*                                                                                             | String  | İptal edilecek inflight satışın sipariş numarası. SaleNumber ile birlikte en az birisi zorunludur.                                                   |
| SelectedSlots                                                                                         | Array   | Kart okuma slotları. Geçerli değerler: 'rf', 'icc', 'magneticStripe', 'qr', 'manual'. İkili kombinasyonlarda 'manual' ve 'qr' birlikte kullanılamaz. |
| AllowDismissCardRead                                                                                  | Boolean | Kart okuma ekranının kapatılmasına izin verilip verilmediği. Varsayılan: `true`                                                                      |
| CardReadTimeout                                                                                       | Number  | Kart okuma zaman aşımı süresi (saniye). 0 veya negatif değerler için 60 saniye kullanılır. Varsayılan: `60`                                          |
| SendResponseBeforePrint                                                                               | Boolean | Yazdırma işleminden önce yanıt gönderilip gönderilmeyeceği. Varsayılan: `true`                                                                       |
| [ReceiptInformation](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation) | Object  | Fiş yazdırma ve görüntüleme ayarlarını içeren nesne.                                                                                                 |
| ReturnUrl                                                                                             | String  | İşlem sonunda dönülecek URL adresi.                                                                                                                  |
| CancelReason                                                                                          | String  | Satışın iptal edilme sebebi. Varsayılan: 'Inflight Satıştan Vazgeçildi.'                                                                             |
| IsVoid                                                                                                | Boolean | İşlemin void (iptal) işlemi olup olmadığı. Ödeme iadelerinde kullanılır.                                                                             |

***

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "SaleNumber":"l3O04yUAg7"
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 34,
        "TransactionDate": "2026-02-19T09:27:20.207421"
    },
    "Data": {
        "Id": 22,
        "SaleNumber": "l3O04yUAg7",
        "IsOffline": true,
        "TypeId": 1,
        "StatusId": 2,
        "SaleDate": "2026-02-19T09:26:51.932688",
        "GrossPrice": 200.0,
        "TotalPrice": 190.0,
        "CurrencyCode": "TRY",
        "ExchangeRate": 1.0,
        "TotalVATAmount": 31.67,
        "MerchantId": 2688,
        "TerminalId": 14632,
        "ApplicationId": 28,
        "MultiPayment": false,
        "MultiDocument": false,
        "GMUVersion": "1.0.1",
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "SendPhoneNotification": false,
        "SendEMailNotification": false,
        "AddedSaleItems": [
            {
                "Id": 0,
                "SaleId": 0,
                "StatusId": 1,
                "Name": "Ürün A (İndirimli)",
                "ItemQuantity": 1.0,
                "UnitPriceAmount": 100.0,
                "GrossPriceAmount": 100.0,
                "TotalPriceAmount": 85.5,
                "VATAmount": 14.25,
                "VATRate": 20.0,
                "UnitName": "Adet",
                "TaxGroupId": 111,
                "IsGeneric": true,
                "ConvertedTotal": 85.5
            },
            {
                "Id": 0,
                "SaleId": 0,
                "StatusId": 1,
                "Name": "Ürün B (Artırımlı)",
                "ItemQuantity": 1.0,
                "UnitPriceAmount": 100.0,
                "GrossPriceAmount": 100.0,
                "TotalPriceAmount": 104.5,
                "VATAmount": 17.42,
                "VATRate": 20.0,
                "UnitName": "Adet",
                "TaxGroupId": 111,
                "IsGeneric": true,
                "ConvertedTotal": 104.5
            }
        ],
        "AddedPriceEffects": [
            {
                "Id": 0,
                "SaleId": 0,
                "StatusId": 0,
                "PriceEffectTypeId": 1,
                "PriceEffectAmount": 10.0,
                "PriceEffectRate": 10.0,
                "ConvertedEffectAmount": 10.0
            },
            {
                "Id": 0,
                "SaleId": 0,
                "StatusId": 0,
                "PriceEffectTypeId": 4,
                "PriceEffectAmount": 10.0,
                "PriceEffectRate": 10.0,
                "ConvertedEffectAmount": 10.0
            },
            {
                "Id": 0,
                "SaleId": 0,
                "StatusId": 0,
                "PriceEffectTypeId": 2,
                "PriceEffectAmount": 10.0,
                "PriceEffectRate": 5.0,
                "ConvertedEffectAmount": 10.0
            }
        ],
        "AddedPayments": [
            {
                "Id": 0,
                "SaleId": 0,
                "StatusId": 5,
                "MerchantId": 2688,
                "PaymentAmount": 190.0,
                "PaymentTypeId": 1,
                "PaymentMediatorId": 1,
                "OperationTypeId": 1,
                "IsExternal": false,
                "CashPayment": {
                    "Id": 0,
                    "PaymentId": 0,
                    "SaleId": 0,
                    "GivenAmount": 190.0,
                    "ChangeAmount": 0.0
                },
                "TempUid": "019c7494-beff-7da7-8833-e05dce8c4c14",
                "CurrencyCode": "TRY",
                "ExchangeRate": 1.0,
                "ConvertedTotal": 190.0,
                "MediatorPaymentReference": "l3O04yUAg7-2026-02-19T09:26:51.553980",
                "ExternalReference": "null"
            },
            {
                "Id": 0,
                "SaleId": 22,
                "StatusId": 2,
                "MerchantId": 2688,
                "PaymentAmount": 190.0,
                "PaymentTypeId": 1,
                "RelatedPaymentId": 0,
                "PaymentMediatorId": 1,
                "OperationTypeId": 2,
                "IsExternal": false,
                "CashPayment": {
                    "Id": 0,
                    "PaymentId": 0,
                    "SaleId": 22,
                    "GivenAmount": 190.0,
                    "ChangeAmount": 0.0
                },
                "TempUid": "019c7494-beff-7da7-8833-e05dce8c4c14",
                "CurrencyCode": "TRY",
                "ExchangeRate": 1.0,
                "ConvertedTotal": 190.0,
                "MediatorPaymentReference": "l3O04yUAg7-2026-02-19T09:27:19.639144",
                "ExternalReference": "null"
            }
        ],
        "FinancialDocuments": [
            {
                "Id": 0,
                "InvoiceNo": "8OC2026000000146",
                "DocumentNo": "019c7494-745a-7f0b-a5ad-22f2d23d3c71",
                "Type": {
                    "Id": 2,
                    "Name": "E-Arşiv",
                    "Cancellable": true
                }
            }
        ],
        "SaleUid": "019c7494-66b3-7703-b2db-10a0503c584e",
        "IsInFlightSale": true,
        "CancelRequested": true,
        "IsSuspendedSale": false
    }
}
```


# Login - Giriş Yap

Login işleminin yapıldığı servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/Login">https://192.168.85.67:4567/Login</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/Login">http://192.168.85.67:4568/Login</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Giriş yapma isteği</td><td><code>pavopay.intent.action.login</code></td></tr><tr><td>Cevap</td><td>Giriş yapma yanıtı</td><td><code>pavopay.intent.action.login.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.login.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `login.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#logininfo">LoginInfo</a></td><td>object</td><td></td></tr></tbody></table>

## LoginInfo

| Anahtar                | Tip     | Açıklama                                                                           |
| ---------------------- | ------- | ---------------------------------------------------------------------------------- |
| UserName\*             | String  | Kullanıcı adı. **Zorunlu**                                                         |
| Password\*             | String  | Kullanıcı şifresi. **Zorunlu**                                                     |
| EnabledOTPVerification | Boolean | OTP (tek kullanımlık şifre) doğrulamasının etkin olup olmadığı. Varsayılan: `true` |

***

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "LoginInfo": {
        "UserName": "username@example.com",
        "Password": "Example*1234",
        "EnabledOTPVerification": true
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 39,
        "TransactionDate": "2026-02-19T09:57:00.000000"
    },
    "Data": {
        "LoginResult": "Giriş Başarılı"
    }
}
```


# LoginWithPin - Pin İle Giriş Yap

Pin ile Login işleminin yapıldığı servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/LoginWithPin">https://192.168.85.67:4567/LoginWithPin</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/LoginWithPin">http://192.168.85.67:4568/LoginWithPin</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>PIN ile giriş yapma isteği</td><td><code>pavopay.intent.action.login.with.pin</code></td></tr><tr><td>Cevap</td><td>PIN ile giriş yapma yanıtı</td><td><code>pavopay.intent.action.login.with.pin.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.login.with.pin.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `login.with.pin.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#logininfo">LoginInfo</a></td><td>object</td><td></td></tr></tbody></table>

## LoginInfo

| Anahtar    | Tip    | Açıklama                                                       |
| ---------- | ------ | -------------------------------------------------------------- |
| UserName\* | String | Kullanıcı adı. **Zorunlu**                                     |
| Pin\*      | String | 6 haneli kullanıcı PIN kodu. **Zorunlu** (Uzunluk: 6 karakter) |

***

### LoginWithPin Örneği

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "LoginInfo": {
        "UserName": "username@example.com",
        "Pin": "123456"
    }
}
```

### Response Örneği

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 39,
        "TransactionDate": "2026-02-19T09:57:00.000000"
    },
    "Data": {
        "LoginResult": "Giriş Başarılı"
    }
}
```


# Logout - Cıkış Yap

Logout işleminin yapıldığı servistir. Single user mode seçili ise logout yapılamaz.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/Logout">https://192.168.85.67:4567/Logout</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/Logout">http://192.168.85.67:4568/Logout</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Çıkış yapma isteği</td><td><code>pavopay.intent.action.logout</code></td></tr><tr><td>Cevap</td><td>Çıkış yapma yanıtı</td><td><code>pavopay.intent.action.logout.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.logout.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `logout.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr></tbody></table>

***

### Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    }
}
```

### Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 39,
        "TransactionDate": "2026-02-19T09:57:00.000000"
    },
    "Data": {
        "Response": "Logout gerçekleştirildi."
    }
}
```


# SendOfflineSales - Çevrimdışı Satışları Gönder

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/SendOfflineSales">https://192.168.85.67:4567/SendOfflineSales</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/SendOfflineSales">http://192.168.85.67:4568/SendOfflineSales</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="191.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Çevrimdışı satışları gönderme isteği</td><td><code>pavopay.intent.action.send.offline.sales</code></td></tr><tr><td>Cevap</td><td>Çevrimdışı satışları gönderme yanıtı</td><td><code>pavopay.intent.action.send.offline.sales.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.send.offline.sales.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `send.offline.sales.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr></tbody></table>

***

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 41,
        "TransactionDate": "2026-02-19T10:35:47.512002"
    },
    "Data": {
        "Response": "Bekleyen satışlar gönderildi"
    }
}
```


# PerformBatchEod - Toplu Gün Sonu Al

Toplu olarak veya her bir ödeme aracısı için ayrı ayrı gün sonu alma işleminin yapıldığı servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/PerformBatchEod">https://192.168.85.67:4567/PerformBatchEod</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/PerformBatchEod">http://192.168.85.67:4568/PerformBatchEod</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="170.022216796875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Toplu gün sonu alma isteği</td><td><code>pavopay.intent.action.perform.batch.eod</code></td></tr><tr><td>Cevap</td><td>Toplu gün sonu alma yanıtı</td><td><code>pavopay.intent.action.perform.batch.eod.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki **Cevap intent** tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.perform.batch.eod.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `perform.batch.eod.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

<table><thead><tr><th width="225.221435546875">Anahtar</th><th width="108.744873046875">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>MediatorId</td><td>int</td><td>Gönderilmesi durumunda sadece ilgili ödeme aracısına ait gün sonu işlemi gerçekleştirilir. MediatorId gönderilmezse gün sonu özelliği olan tüm ödeme aracıları için gün sonu işlemi gerçekleştirilir.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/additionalinfo">AdditionalInfo</a></td><td>object</td><td></td></tr></tbody></table>

***

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "AdditionalInfo": {}
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.xgd_scm.20250530.202633:user/release-keys",
        "TransactionSequence": 47,
        "TransactionDate": "2026-02-19T12:23:40.664598"
    },
    "Data": {
        "EodResult": [
            {
                "MediatorId": 2,
                "Base64Image": null,
                "IsSucceeded": false,
                "ErrorMessage": "bkmTechPOS ödeme aracı başlatılmamış."
            }
        ]
    }
}
```


# PerformEOD - BKM Techpos Gün Sonu Al

BKM Techpos Gün sonu alma işleminin yapıldığı servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/PerformEOD">https://192.168.85.67:4567/PerformEOD</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/PerformEOD">http://192.168.85.67:4568/PerformEOD</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="170.022216796875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>BKM Techpos gün sonu alma isteği</td><td><code>pavopay.intent.action.performEOD</code></td></tr><tr><td>Cevap</td><td>BKM Techpos gün sonu alma yanıtı</td><td><code>pavopay.intent.action.performEOD.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.performEOD.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `performEOD.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#performeod">PerformEOD</a></td><td>object</td><td></td></tr></tbody></table>

## PerformEOD

<table><thead><tr><th width="225.221435546875">Anahtar</th><th width="108.744873046875">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/additionalinfo">AdditionalInfo</a></td><td>Array</td><td>Ek bilgi listesi (Key-Value çiftleri). Opsiyonel.</td></tr></tbody></table>

***

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "PerformEOD": {
        "AdditionalInfo": {}
    }
}
```

## Örnek Cevap

```json
{
    "HasError": true,
    "ErrorCode": 98,
    "Message": "Ödeme aracı başlatılmamış.",
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.xgd_scm.20250530.202633:user/release-keys",
        "TransactionSequence": 49,
        "TransactionDate": "2026-02-19T12:33:39.785688"
    },
    "Data": {
        "Errors": [
            "Ödeme aracı başlatılmamış."
        ]
    }
}
```


# PrintOutEODCopy - BKM Techpos Gün Sonu Kopya Al

BKM Techpos Gün sonu kopya alma işleminin yapıldığı servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/PrintOutEODCopy">https://192.168.85.67:4567/PrintOutEODCopy</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/PrintOutEODCopy">http://192.168.85.67:4568/PrintOutEODCopy</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="170.022216796875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Gün sonu kopya alma isteği</td><td><code>pavopay.intent.action.printOutEODCopy</code></td></tr><tr><td>Cevap</td><td>Gün sonu kopya alma yanıtı</td><td><code>pavopay.intent.action.printOutEODCopy.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.printOutEODCopy.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `printOutEODCopy.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#printouteodcopy">PrintOutEODCopy</a></td><td>object</td><td></td></tr></tbody></table>

## PrintOutEODCopy

<table><thead><tr><th width="225.221435546875">Anahtar</th><th width="108.744873046875">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/additionalinfo">AdditionalInfo</a></td><td>array</td><td>Ek bilgiler (Key-Value çiftleri)</td></tr></tbody></table>

***

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "PrintOutEODCopy": {}
}
```

## Örnek Cevap

```json
{
    "HasError": true,
    "ErrorCode": 98,
    "Message": "Gün sonu alınamadı.",
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.xgd_scm.20250530.202633:user/release-keys",
        "TransactionSequence": 50,
        "TransactionDate": "2026-02-19T12:44:24.642737"
    },
    "Data": {
        "Errors": [
            "Gün sonu alınamadı."
        ]
    }
}
```


# PrintOutDailyEODCopy - BKM Techpos Belirli Gün Sonu Kopya Al

BKM Techpos belirli bir tarihe ait gün sonu kopya alma işleminin yapıldığı servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/PrintOutDailyEODCopy">https://192.168.85.67:4567/PrintOutDailyEODCopy</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/PrintOutDailyEODCopy">http://192.168.85.67:4568/PrintOutDailyEODCopy</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="170.022216796875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Belirli gün sonu kopya alma isteği</td><td><code>pavopay.intent.action.printOutDailyEODCopy</code></td></tr><tr><td>Cevap</td><td>Belirli gün sonu kopya alma yanıtı</td><td><code>pavopay.intent.action.printOutDailyEODCopy.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki **Cevap intent** tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.printOutDailyEODCopy.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `printOutDailyEODCopy.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#printouteodcopy">PrintOutEODCopy</a></td><td>object</td><td></td></tr></tbody></table>

## PrintOutEODCopy

<table><thead><tr><th width="159">Anahtar</th><th width="113">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Date*</td><td>String</td><td>Gün sonu nüshasının yazdırılacağı tarih. ISO 8601 formatında (YYYY-MM-DD). <strong>Zorunlu</strong></td></tr><tr><td>AdditionalInfo</td><td>Object</td><td>Yazdırma ve görüntüleme ayarlarını içeren nesne.</td></tr></tbody></table>

***

### PrintOutDailyEODCopy Örneği

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "PrintOutEODCopy": {
        "Date": "2026-01-02"
    }
}
```

### Response Örneği

```json
{
    "HasError": true,
    "ErrorCode": 98,
    "Message": "Gün sonu nüshası bulunamadı.",
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.xgd_scm.20250530.202633:user/release-keys",
        "TransactionSequence": 56,
        "TransactionDate": "2026-02-19T12:52:14.633057"
    },
    "Data": {
        "Errors": [
            "Gün sonu nüshası bulunamadı."
        ]
    }
}
```


# QueryReport - Rapor Sorgula

Rapor sorgulama işleminin yapıldığı servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/QueryReport">https://192.168.85.67:4567/QueryReport</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/QueryReport">http://192.168.85.67:4568/QueryReport</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}

#### Intent Aksiyonları

<table><thead><tr><th width="82.37890625">Tür</th><th width="170.022216796875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Rapor sorgulama isteği</td><td><code>pavopay.intent.action.query.report</code></td></tr><tr><td>Cevap</td><td>Rapor sorgulama yanıtı</td><td><code>pavopay.intent.action.query.report.result</code></td></tr></tbody></table>

***

#### AndroidManifest.xml Yapılandırması

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki **Cevap intent** tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.query.report.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `query.report.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#reportdata">ReportData</a></td><td>object</td><td></td></tr></tbody></table>

## ReportData

| Anahtar                       | Tip              | Açıklama                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [ReportType](#reporttype)\*   | String           | Rapor türü. **Zorunlu**. Geçerli değerler: 'XReport', 'XDiffReport', 'ZReport', 'ZReportWithDateTime', 'TeminalDateRangeSaleReport'                                                                                                                                                                                                                                                                                                                                              |
| ReportDate\*                  | String           | Z raporu tarihi. **ReportType='ZReportWithDateTime' ise zorunlu**. ISO 8601 formatında (YYYY-MM-DD). Gelecek tarih olamaz.                                                                                                                                                                                                                                                                                                                                                       |
| StartDate\*                   | String           | Tarih aralığı başlangıç tarihi. **ReportType='TeminalDateRangeSaleReport' ise zorunlu**. ISO 8601 formatında. Maksimum 12 ay geriye sorgulanabilir.                                                                                                                                                                                                                                                                                                                              |
| EndDate\*                     | String           | Tarih aralığı bitiş tarihi. **ReportType='TeminalDateRangeSaleReport' ise zorunlu**. ISO 8601 formatında. StartDate'den sonra olmalı, gelecek tarih olamaz.                                                                                                                                                                                                                                                                                                                      |
| PrepareImage                  | Boolean          | Rapor görselinin base64 formatında hazırlanıp hazırlanmayacağı. Varsayılan: `false`                                                                                                                                                                                                                                                                                                                                                                                              |
| ReceiptWidth                  | String           | Fiş genişliği. Geçerli değerler: '58mm' veya '80mm'. Varsayılan: `58mm`                                                                                                                                                                                                                                                                                                                                                                                                          |
| PrintReport                   | Boolean          | Raporun fiziksel olarak yazdırılıp yazdırılmayacağı. Varsayılan: `true`                                                                                                                                                                                                                                                                                                                                                                                                          |
| [ReportConfig](#reportconfig) | Object \| String | Tek seferlik rapor yapılandırma override'ı. Object veya JSON string olarak gönderilebilir. Geçerli ise terminaldeki `TerminalXReportConfig` / `TerminalZReportConfig` / `TerminalTReportConfig` private parametreleri yok sayılır ve gönderilen config bu çağrı için kullanılır. Geçersiz / eksik / hatalı parse edilemezse terminaldeki private parametre, o da yoksa kod-level default kullanılır. Detaylı şema için aşağıdaki [ReportConfig](#reportconfig) bölümüne bakınız. |

***

## ReportType

| Değer                      | Açıklama                                                     |
| -------------------------- | ------------------------------------------------------------ |
| XReport                    | Standart X raporu                                            |
| XDiffReport                | Fark X raporu                                                |
| ZReport                    | Güncel Z raporu                                              |
| ZReportWithDateTime        | Belirli bir tarihteki Z raporu (ReportDate gerektirir)       |
| TeminalDateRangeSaleReport | Tarih aralığı satış raporu (StartDate ve EndDate gerektirir) |

## ReportConfig

GMO-11285 ile eklenen tek seferlik rapor yapılandırma override'ı. X / Z / T raporlarında hangi bölümlerin görüntüleneceğini, her bölümün hangi alanlara göre gruplanacağını ve raporda kullanılan başlık metinlerini bu çağrı için özelleştirir.

`ReportConfig` gönderilirken:

* **Object** olarak gönderilebilir (önerilen).
* Veya **JSON string** olarak gönderilebilir.
* Eksik alanlar default değerlere düşer (yalnızca farklı tutulmak istenen alanlar gönderilebilir, kısa payload).
* Bozuk JSON / parse hatası → terminaldeki private parametre kullanılır.

### Şema

| Anahtar                          | Tip        | Açıklama                                                                                                                                                                                                                                                               |
| -------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ShowTaxDetails                   | Boolean    | KDV Detay bölümü görünsün mü? Default: `true`                                                                                                                                                                                                                          |
| ShowTaxSummary                   | Boolean    | KDV Özet bölümü görünsün mü? Default: `true`                                                                                                                                                                                                                           |
| ShowInformationSlipTaxDetails    | Boolean    | Bilgi Fişi - KDV Detay bölümü görünsün mü? Default: `true`                                                                                                                                                                                                             |
| ShowInformationSlipTaxSummary    | Boolean    | Bilgi Fişi - KDV Özet bölümü görünsün mü? Default: `true`                                                                                                                                                                                                              |
| ShowPaymentDetails               | Boolean    | Ödeme Detayı bölümü görünsün mü? Default: `true`                                                                                                                                                                                                                       |
| ShowPaymentSummary               | Boolean    | ÖZET (ödeme özet) bölümü görünsün mü? Default: `true`                                                                                                                                                                                                                  |
| ShowProductDetails               | Boolean    | Ürün Detayı bölümü görünsün mü? Default: `false`                                                                                                                                                                                                                       |
| TaxDetailsGroupBy                | String\[]  | KDV Detay gruplama hiyerarşisi. Geçerli alanlar: `DocumentType`, `MainDocumentType`, `IsAnonymousCustomer`, `TaxRate`                                                                                                                                                  |
| InformationSlipTaxDetailsGroupBy | String\[]  | Bilgi Fişi - KDV Detay gruplama. Aynı geçerli alanlar.                                                                                                                                                                                                                 |
| ProductDetailsGroupBy            | String\[]  | Ürün Detay gruplama. Geçerli alanlar: `DocumentType`, `MainDocumentType`, `ProductName`, `VATRate`                                                                                                                                                                     |
| PaymentDetailsGroupBy            | Object     | Ödeme Detayı 3'lü grup yapılandırması. [Detay](#paymentdetailsgroupby)                                                                                                                                                                                                 |
| PaymentSummaryGroupBy            | Object     | ÖZET 3'lü grup yapılandırması. [Detay](#paymentsummarygroupby)                                                                                                                                                                                                         |
| CollectionDocumentTypeIds        | Integer\[] | ÖZET'teki "Toplam Tahsilat" satırına dahil edilecek `DocumentTypeId` listesi. Default: `[8, 9, 13]` (Avans BF, Cari Tahsilat BF, Avans İade BF). Bu set'e **dahil olmayan** belge tipleri "Toplam Hasılat"a yazılır. Boş liste verilirse tüm ödemeler hasılat sayılır. |
| reportLabels                     | Object     | Rapor başlıkları ve satır içi etiket override'ları. [Detay](#reportlabels)                                                                                                                                                                                             |

### PaymentDetailsGroupBy

| Anahtar                        | Tip       | Açıklama                                                                                                                       |
| ------------------------------ | --------- | ------------------------------------------------------------------------------------------------------------------------------ |
| DefaultGroupBy                 | String\[] | Default grup ödemelerinin gruplama hiyerarşisi. Default: `["PaymentMediator", "DocumentType", "Currency"]`                     |
| CreditCardGroupBy              | String\[] | Kredi Kartı grup ödemelerinin gruplama hiyerarşisi. Default: `["AcquirerName", "DocumentType", "Currency"]`                    |
| CreditCardSummaryGroupBy       | String\[] | Kredi Kartı Özet alt-tablosu için gruplama. Default: `["Currency"]`                                                            |
| ShowCreditCardSummary          | Boolean   | Kredi Kartı Özet alt-tablosu basılsın mı? Default: `false`                                                                     |
| ExternalMediatorGroupBy        | String\[] | Harici Ödeme Sağlayıcı grup ödemelerinin gruplama hiyerarşisi. Default: `["PaymentProviderBrand", "DocumentType", "Currency"]` |
| ExternalMediatorSummaryGroupBy | String\[] | Harici Ödeme Sağlayıcı Özet alt-tablosu için gruplama. Default: `["PaymentMediator", "Currency"]`                              |
| ShowExternalMediatorSummary    | Boolean   | Harici Ödeme Sağlayıcı Özet alt-tablosu basılsın mı? Default: `false`                                                          |

Payment bölümlerinde geçerli alanlar: `DocumentType`, `MainDocumentType`, `Currency`, `IsAnonymousCustomer`, `AcquirerName`, `PaymentType`, `PaymentMediator`, `PaymentProviderBrand`.

### PaymentSummaryGroupBy

| Anahtar                    | Tip       | Açıklama                                                                                                                                             |
| -------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| DefaultGroupBy             | String\[] | Default grup ödemelerinin ÖZET gruplama hiyerarşisi. Default: `["PaymentType", "Currency"]`                                                          |
| CreditCardGroupBy          | String\[] | Kredi Kartı grup ödemelerinin ÖZET gruplama hiyerarşisi. Default: `["AcquirerName", "PaymentMediator", "Currency"]`                                  |
| ExternalMediatorGroupBy    | String\[] | Harici Ödeme Sağlayıcı grup ödemelerinin ÖZET gruplama hiyerarşisi. Default: `["PaymentMediator", "Currency"]`                                       |
| UseCreditCardGroupBy       | Boolean   | ÖZET'te Kredi Kartı için ayrı grup kullanılsın mı? `false` ise Kredi Kartı ödemeleri Default ile birlikte tek listede toplanır. Default: `true`      |
| UseExternalMediatorGroupBy | Boolean   | ÖZET'te Harici Ödeme Sağlayıcı için ayrı grup kullanılsın mı? `false` ise Harici ödemeler Default ile birlikte tek listede toplanır. Default: `true` |

### reportLabels

Rapor başlıkları ve satır içi etiket override'ları. JSON'da bir alan tanımlanmışsa kodda hard-code'lu default'u ezer.

Tüm alanlar için default'lar ve detaylı liste için: [GMO-11285 Analiz Dokümanı](https://github.com/overtech-bt/Gitbook-Pavo-Docs/blob/main/analysis/GMO-11285.md).

Sık kullanılan başlıklar:

| Anahtar                          | Default                                                                              |
| -------------------------------- | ------------------------------------------------------------------------------------ |
| xReportTitleHeader               | `KULLANICI TAHSİLAT RAPORU`                                                          |
| xDifferenceReportTitleHeader     | `KULLANICI TAHSİLAT FARK RAPORU`                                                     |
| zReportTitleHeader               | `KULLANICI SATIŞ RAPORU`                                                             |
| tReportTitleHeader               | `TERMİNAL SATIŞ RAPORU`                                                              |
| taxDetailsHeader                 | `KDV DETAY`                                                                          |
| taxSummaryHeader                 | `KDV ÖZET`                                                                           |
| informationSlipTaxDetailsHeader  | `BİLGİ FİŞİ - KDV DETAY`                                                             |
| informationSlipTaxSummaryHeader  | `BİLGİ FİŞİ - KDV ÖZET`                                                              |
| paymentDetailsHeader             | `ÖDEME DETAYI`                                                                       |
| paymentSummaryHeader             | `ÖZET`                                                                               |
| productDetailsHeader             | `ÜRÜN DETAYI`                                                                        |
| creditCardSubSummaryHeader       | `KREDİ KARTI ÖZET`                                                                   |
| externalMediatorSubSummaryHeader | `HARİCİ ÖDEME SAĞLAYICI ÖZET`                                                        |
| summaryBaseTotalLabel            | `Matrah Toplamı`                                                                     |
| summaryTaxTotalLabel             | `Toplam KDV`                                                                         |
| summaryGrandTotalLabel           | `Toplam Net TL Ödeme`                                                                |
| summaryRevenueTotalLabel         | `Toplam Hasılat` (3 karakter girintili, grand total'ın altında basılır)              |
| summaryCollectionTotalLabel      | `Toplam Tahsilat` (3 karakter girintili, grand total'ın altında basılır)             |
| footerNoteLabel                  | `KDV TOPLAM bölümü ile Özette Toplam Matrah ve KDV alanı Bilgi Fişi işlemi içermez.` |

### ReportConfig Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "ReportData": {
        "ReportType": "XReport",
        "ReportConfig": {
            "ShowProductDetails": true,
            "ShowTaxSummary": false,
            "PaymentDetailsGroupBy": {
                "ShowCreditCardSummary": true,
                "CreditCardSummaryGroupBy": ["AcquirerName", "Currency"]
            },
            "reportLabels": {
                "xReportTitleHeader": "GÜNLÜK TAHSİLAT"
            }
        }
    }
}
```

Bu çağrıda terminaldeki `TerminalXReportConfig` private parametresi tamamen yok sayılır; gönderilen `ReportConfig` o tek çağrı için kullanılır. Sonraki çağrılar yine private parametreyi okur.

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "ReportData": {
        "ReportType": "ZReport"
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.xgd_scm.20250530.202633:user/release-keys",
        "TransactionSequence": 57,
        "TransactionDate": "2026-02-19T13:03:44.490010"
    },
    "Data": {
        "reportResult": "Rapor başarılı",
        "images": [],
        "datas": [
            {
                "taxInfo": "47649695044",
                "extras": [
                    {
                        "firstOperationDate": "19.02.2026 08:26",
                        "lastOperationDate": "19.02.2026 10:35",
                        "isDifferenceX": "true"
                    }
                ],
                "reportType": "Kullanıcı Satış Fark Raporu",
                "dateTime": "19.02.2026 13:03",
                "batchId": "311577",
                "showBatchInfo": "true",
                "userName": "YOUR_USER_NAME",
                "terminalNo": "PAV960000079",
                "totals": [
                    {
                        "vatTaxAmountTotal": "+652,58 TL",
                        "vatsBaseTotal": "+3.192,42 TL",
                        "cashTotal": "-155,00 TL",
                        "foodTotal": "0,00 TL",
                        "creditTotal": "0,00 TL",
                        "openAccountTotal": "0,00 TL",
                        "transferEFTTotal": "0,00 TL",
                        "totalAmount": "-155,00 TL",
                        "paymentCountTotal": "0",
                        "paymentCancelledCountTotal": "2",
                        "transportationCardTotal": "0,00 TL",
                        "isVisibleTransportationField": "false",
                        "isVisibleFoodField": "false",
                        "isVisibleCashField": "true",
                        "isVisibleCreditField": "false",
                        "isVisibleEFTField": "false",
                        "isVisibleOpenAccountField": "false"
                    }
                ],
                "paymentTypes": [
                    {
                        "paymentType": "İade Bilgi Fişi - Nakit (TL)",
                        "paymentCount": "0",
                        "paymentSum": "0,00 TL",
                        "cancelCount": "2",
                        "cancelSum": "-155.0 TL",
                        "paymentTotal": "-155,00"
                    }
                ],
                "vats": [
                    {
                        "vatType": "KDV %10",
                        "paymentCount": "0",
                        "vatPaymentSum": " 0,00 ",
                        "paymentTotal": " 0,00 ",
                        "vatCancelCount": "3",
                        "vatCancelSum": "- 14,09 ",
                        "CancelSum": "- 140,91 "
                    },
                    {
                        "vatType": "KDV %20",
                        "paymentCount": "3",
                        "vatPaymentSum": "+ 698,34 ",
                        "paymentTotal": "+ 3.491,66 ",
                        "vatCancelCount": "2",
                        "vatCancelSum": "- 31,67 ",
                        "CancelSum": "- 158,33 "
                    }
                ],
                "isVisibleUserName": "true",
                "branchName": "",
                "showBranchName": "true",
                "merchantName": "YOUR_MERCHANT_NAME",
                "merchantAddress": []
            },
            {
                "taxInfo": "31402452258",
                "extras": [
                    {
                        "firstOperationDate": "19.02.2026 08:26",
                        "lastOperationDate": "19.02.2026 10:35",
                        "isDifferenceX": "false"
                    }
                ],
                "reportType": "Kullanıcı Satış Raporu",
                "dateTime": "19.02.2026 13:03",
                "batchId": "311578",
                "showBatchInfo": "true",
                "userName": "YOUR_USER_NAME",
                "terminalNo": "PAV960000079",
                "totals": [
                    {
                        "vatTaxAmountTotal": "+652,58 TL",
                        "vatsBaseTotal": "+3.192,42 TL",
                        "cashTotal": "-155,00 TL",
                        "foodTotal": "0,00 TL",
                        "creditTotal": "0,00 TL",
                        "openAccountTotal": "0,00 TL",
                        "transferEFTTotal": "0,00 TL",
                        "totalAmount": "-155,00 TL",
                        "paymentCountTotal": "0",
                        "paymentCancelledCountTotal": "2",
                        "transportationCardTotal": "0,00 TL",
                        "isVisibleTransportationField": "false",
                        "isVisibleFoodField": "false",
                        "isVisibleCashField": "true",
                        "isVisibleCreditField": "false",
                        "isVisibleEFTField": "false",
                        "isVisibleOpenAccountField": "false"
                    }
                ],
                "paymentTypes": [
                    {
                        "paymentType": "İade Bilgi Fişi - Nakit (TL)",
                        "paymentCount": "0",
                        "paymentSum": "0,00 TL",
                        "cancelCount": "2",
                        "cancelSum": "-155.0 TL",
                        "paymentTotal": "-155,00"
                    }
                ],
                "vats": [
                    {
                        "vatType": "KDV %10",
                        "paymentCount": "0",
                        "vatPaymentSum": " 0,00 ",
                        "paymentTotal": " 0,00 ",
                        "vatCancelCount": "3",
                        "vatCancelSum": "- 14,09 ",
                        "CancelSum": "- 140,91 "
                    },
                    {
                        "vatType": "KDV %20",
                        "paymentCount": "3",
                        "vatPaymentSum": "+ 698,34 ",
                        "paymentTotal": "+ 3.491,66 ",
                        "vatCancelCount": "2",
                        "vatCancelSum": "- 31,67 ",
                        "CancelSum": "- 158,33 "
                    }
                ],
                "isVisibleUserName": "true",
                "branchName": "",
                "showBranchName": "true",
                "merchantName": "YOUR_MERCHANT_NAME",
                "merchantAddress": []
            }
        ]
    }
}
```


# PerformIsposEod - İşpos Gün Sonu Al

İşpos Gün sonu alma işleminin yapıldığı servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/PerformIsposEod">https://192.168.85.67:4567/PerformIsposEod</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/PerformIsposEod">http://192.168.85.67:4568/PerformIsposEod</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="198.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>ISPOS gün sonu alma isteği</td><td><code>pavopay.intent.action.perform.ispos.eod</code></td></tr><tr><td>Cevap</td><td>ISPOS gün sonu alma yanıtı</td><td><code>pavopay.intent.action.perform.ispos.eod.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.perform.ispos.eod.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `perform.ispos.eod.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr></tbody></table>

***

### PerformIsposEod Örneği

```json
{
  "TransactionHandle": {
    "SerialNumber": "{{serialNo}}",
    "TransactionDate": "{{$isoTimestamp}}",
    "TransactionSequence": {{transSeq}},
    "Fingerprint": "{{fingerPrint}}"
  }
}

```

### Response Örneği

```json
{
  "HasError": false,
  "ErrorCode": null,
  "Message": "",
  "TransactionHandle": { ... },
  "Data": {
    "Response": "Ispos gün sonu tamamlandı."
  }
}
```


# GetDeviceInfo - Cihaz Bilgileri Al

Cihaz bilgileri alma işleminin yapıldığı servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/GetDeviceInfo">https://192.168.85.67:4567/GetDeviceInfo</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/GetDeviceInfo">http://192.168.85.67:4568/GetDeviceInfo</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Cihaz bilgileri alma isteği</td><td><code>pavopay.intent.action.get.device.info</code></td></tr><tr><td>Cevap</td><td>Cihaz bilgileri alma yanıtı</td><td><code>pavopay.intent.action.get.device.info.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.get.device.info.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `get.device.info.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#deviceinfo">DeviceInfo</a></td><td>object</td><td></td></tr></tbody></table>

***

## DeviceInfo

<table><thead><tr><th width="225.221435546875">Anahtar</th><th width="108.744873046875">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/additionalinfo">AdditionalInfo</a></td><td>object</td><td></td></tr></tbody></table>

***

### GetDeviceInfo Örneği

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "DeviceInfo": {
        "AdditionalInfo": {
            "serialNumber": true,
            "fingerPrint": true,
            "listTerminals": true,
            "terminalSettings": true,
            "networkStatus": true
        }
    }
}
```

### Response Örneği

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.xgd_scm.20250530.202633:user/release-keys",
        "TransactionSequence": 58,
        "TransactionDate": "2026-02-19T13:17:23.931858"
    },
    "Data": {
        "serialNumber": "PAV960000079",
        "fingerPrint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.xgd_scm.20250530.202633:user/release-keys",
        "networkStatus": true,
        "terminalSettings": {
            "terminalId": "14632",
            "serialNumber": "PAV960000079",
            "model": "N96 (26.1.1+335)",
            "applicationVersion": "26.1.1+335",
            "isActive": "Aktif",
            "terminalSalesType": "Asenkron",
            "isUnattendedMode": false
        },
        "listTerminals": [],
        "TelephonyInfo": "Veri Alınamadı",
        "IPInfo": "192.168.84.104",
        "CustomerSlipHeader": "Veri Alınamadı"
    }
}
```


# QueryCustomerInfo - GİB Mükellef Sorgula

GİB üzerinden mükellef sorgulama işleminin yapıldığı servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/QueryCustomerInfo">https://192.168.85.67:4567/QueryCustomerInfo</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/QueryCustomerInfo">http://192.168.85.67:4568/QueryCustomerInfo</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="170.022216796875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>GİB mükellef sorgulama isteği</td><td><code>pavopay.intent.action.query.customer.info</code></td></tr><tr><td>Cevap</td><td>GİB mükellef sorgulama yanıtı</td><td><code>pavopay.intent.action.query.customer.info.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.query.customer.info.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `query.customer.info.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a> *</td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#customerinput">CustomerInput</a>*</td><td>object</td><td></td></tr></tbody></table>

## CustomerInput

<table><thead><tr><th width="110">Anahtar</th><th width="95">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Tckn*</td><td>String</td><td>Türkiye Cumhuriyeti Kimlik Numarası (11 haneli). Vkn ile birlikte en az birisi zorunludur. TCKN doğrulama algoritması ile kontrol edilir.</td></tr><tr><td>Vkn*</td><td>String</td><td>Vergi Kimlik Numarası (10 haneli). Tckn ile birlikte en az birisi zorunludur. VKN doğrulama algoritması ile kontrol edilir.</td></tr></tbody></table>

***

### QueryCustomerInfo Örneği

```json
{
  "TransactionHandle": {
    "SerialNumber": "{{serialNo}}",
    "TransactionDate": "{{$isoTimestamp}}",
    "TransactionSequence": {{transSeq}},
    "Fingerprint": "{{fingerPrint}}"
  },
  "Customer": {
    "Tckn": "11111111111",
    "Vkn": "1234567890"                                 // Zorunlu* (Tckn veya Vkn)
  }
}

```

### Response Örneği

```json
{
  "HasError": false,
  "ErrorCode": null,
  "Message": "",
  "TransactionHandle": { ... },
  "Data": {
    "CustomerInfo": {
      "CustomerType": 1,
      "FirstName": "JOHN",
      "FamilyName": "DOE",
      "CompanyName": null,
      "TaxNumber": "11111111111",
      "TaxOfficeName": "KADIKÖY",
      "TaxOfficeCode": "034255",
      "Country": "TÜRKİYE",
      "City": "İSTANBUL",
      "District": "KADIKÖY",
      "Address": "Örnek Mahallesi, Örnek Sokak No:1",
      "Phone": "5551234567",
      "EMail": "john@example.com"
    }
  }
}
```


# PaymentMediators - Ödeme Aracılarını Getir

Ödeme aracıları bilgilerini alma işleminin yapıldığı servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/PaymentMediators">https://192.168.85.67:4567/PaymentMediators</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/PaymentMediators">http://192.168.85.67:4568/PaymentMediators</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Ödeme araçlarını alma isteği</td><td><code>pavopay.intent.action.get.mediators</code></td></tr><tr><td>Cevap</td><td>Ödeme araçlarını alma yanıtı</td><td><code>pavopay.intent.action.get.mediators.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.get.mediators.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `get.mediators.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr></tbody></table>

***

### PaymentMediators Örneği

```json
{
  "TransactionHandle": {
    "SerialNumber": "{{serialNo}}",
    "TransactionDate": "{{$isoTimestamp}}",
    "TransactionSequence": {{transSeq}},
    "Fingerprint": "{{fingerPrint}}"
  }
}

```

### Response Örneği

```json
{
  "HasError": false,
  "ErrorCode": null,
  "Message": "",
  "TransactionHandle": { ... },
  "Data": {
    "PaymentMediators": [
      {
        "Id": 1,
        "Name": "Nakit",
        "PaymentTypeId": 1,
        "IsActive": true,
        "IsExternal": false,
        "IsOffline": true,
        "HasInFlightMode": false,
        "PaymentMediatorOperationTypes": [
          {
            "MediatorId": 1,
            "OperationTypeId": 1,
            "OperationTypeName": "Payment",
            "Amount": 99999.99
          },
          {
            "MediatorId": 1,
            "OperationTypeId": 3,
            "OperationTypeName": "Refund",
            "Amount": 99999.99
          }
        ]
      },
      {
        "Id": 2,
        "Name": "Kredi Kartı",
        "PaymentTypeId": 2,
        "IsActive": true,
        "IsExternal": false,
        "IsOffline": false,
        "HasInFlightMode": true,
        "PaymentMediatorOperationTypes": [
          {
            "MediatorId": 2,
            "OperationTypeId": 1,
            "OperationTypeName": "Payment",
            "Amount": 50000.00
          },
          {
            "MediatorId": 2,
            "OperationTypeId": 3,
            "OperationTypeName": "Refund",
            "Amount": 50000.00
          },
          {
            "MediatorId": 2,
            "OperationTypeId": 4,
            "OperationTypeName": "Void",
            "Amount": 50000.00
          }
        ]
      }
    ]
  }
}
```


# ReverseLastPayment - Son Ödemeyi Geri Al

Askıdaki bir satışta en son eklenen ödemeyi geri alan (reverse) servistir. Yalnızca REST üzerinden kullanılabilir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/ReverseLastPayment">https://192.168.85.67:4567/ReverseLastPayment</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/ReverseLastPayment">http://192.168.85.67:4568/ReverseLastPayment</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}
{% endtabs %}

{% hint style="info" %}
ReverseLastPayment yalnızca **REST** üzerinden kullanılabilir. Intent desteği bulunmamaktadır.
{% endhint %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#reversaldata">ReversalData</a></td><td>object</td><td>Geri alınacak ödemeye ait bilgileri içeren nesne.</td></tr></tbody></table>

## ReversalData

<table><thead><tr><th width="247">Anahtar</th><th width="114" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>RefererApp <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">String</td><td>İsteği gönderen uygulamanın adı. <strong>Zorunlu</strong></td></tr><tr><td>RefererAppVersion <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">String</td><td>İsteği gönderen uygulamanın versiyonu. <strong>Zorunlu</strong></td></tr><tr><td>SaleNumber <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">String</td><td>Satış numarası (OrderNo ile birlikte en az biri zorunlu)</td></tr><tr><td>OrderNo <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">String</td><td>Sipariş numarası (SaleNumber ile birlikte en az biri zorunlu)</td></tr><tr><td>SelectedSlots</td><td align="center">Array</td><td>Kart okuma slotları. Geçerli değerler: <code>rf</code>, <code>icc</code>, <code>magneticStripe</code>, <code>qr</code>, <code>manual</code></td></tr><tr><td>AllowDismissCardRead</td><td align="center">Boolean</td><td>Kart okuma ekranının kapatılmasına izin verilip verilmediği. Varsayılan: <code>true</code></td></tr><tr><td>CardReadTimeout</td><td align="center">Integer</td><td>Kart okuma zaman aşımı süresi (saniye). Varsayılan: <code>60</code></td></tr><tr><td>SendResponseBeforePrint</td><td align="center">Boolean</td><td>Yazdırma işleminden önce yanıt gönderilip gönderilmeyeceği. Varsayılan: <code>true</code></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation">ReceiptInformation</a></td><td align="center">Object</td><td>Fiş yazdırma ve görüntüleme ayarlarını içeren nesne.</td></tr><tr><td>ReturnUrl</td><td align="center">String</td><td>İşlem sonunda dönülecek URL adresi.</td></tr></tbody></table>

***

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "ReversalData": {
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "SaleNumber": "y3O04yyz5y"
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 16,
        "TransactionDate": "2026-02-18T09:57:11.479288"
    },
    "Data": null
}
```


# PrintOut - Çıktı Al

Çıktı alma işleminin yapıldığı servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/PrintOut">https://192.168.85.67:4567/PrintOut</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/PrintOut">http://192.168.85.67:4568/PrintOut</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Çıktı alma isteği</td><td><code>pavopay.intent.action.print.out</code></td></tr><tr><td>Cevap</td><td>Çıktı alma yanıtı</td><td><code>pavopay.intent.action.print.out.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.print.out.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `print.out.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a>*</td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#print">Print</a>*</td><td>object</td><td></td></tr></tbody></table>

***

## Print

| Anahtar                                                                                               | Tip    | Açıklama                                                                                     |
| ----------------------------------------------------------------------------------------------------- | ------ | -------------------------------------------------------------------------------------------- |
| Image                                                                                                 | String | Base64 formatında kodlanmış görsel (PNG veya JPEG). Sadece görsel yazdırmak için kullanılır. |
| [PrintableItems](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/sale#printableitems)    | Array  | Yazdırılacak bilgi listesi. Bilgi fişi formatında yazdırma yapar.                            |
| [Sale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/sale)                             | Object | Satış bilgileri nesnesi. Satış oluşturup bilgi fişi olarak yazdırır.                         |
| Id                                                                                                    | Number | Yazdırılacak satışın ID'si. Var olan bir satışı yazdırmak için.                              |
| SaleNumber                                                                                            | String | Yazdırılacak satışın satış numarası. Var olan bir satışı yazdırmak için.                     |
| OrderNo                                                                                               | String | Yazdırılacak satışın sipariş numarası. Var olan bir satışı yazdırmak için.                   |
| InvoiceNo                                                                                             | String | Yazdırılacak satışın fatura numarası. Var olan bir satışı yazdırmak için.                    |
| [ReceiptInformation](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation) | Object | Fiş yazdırma ayarlarını içeren nesne. Satış yazdırma senaryolarında kullanılır.              |

***

### PrintOut Örneği

```json
{
  "TransactionHandle": {
    "SerialNumber": "{{serialNo}}",
    "TransactionDate": "{{$isoTimestamp}}",
    "TransactionSequence": {{transSeq}},
    "Fingerprint": "{{fingerPrint}}"
  },
  "Print": {
    "Sale": {
      "RefererApp": "Winsell Pavo",                     // Opsiyonel
      "RefererAppVersion": "1.0.0",                     // Opsiyonel
      "MainDocumentType": 1,                            // Opsiyonel
      "GrossPrice": 1308.0,                             // Opsiyonel
      "TotalPrice": 1308.0,                             // Opsiyonel
      "SendPhoneNotification": false,                   // Opsiyonel
      "SendEMailNotification": false,                   // Opsiyonel
      "ShowCreditCardMenu": false,                      // Opsiyonel
      "SkipAmountCash": true,                           // Opsiyonel
      "AddedSaleItems": [                               // Zorunlu
        {
          "Name": "2",                                  // Zorunlu
          "IsGeneric": false,                           // Opsiyonel (default: false)
          "UnitCode": "C62",                            // Opsiyonel
          "TaxGroupCode": "KDV20",                      // Opsiyonel
          "ItemQuantity": 2.0,                          // Zorunlu
          "UnitPriceAmount": 179.0,                     // Zorunlu
          "GrossPriceAmount": 358.0,                    // Opsiyonel
          "TotalPriceAmount": 358.0                     // Zorunlu
        },
        {
          "Name": "ANTEP FIRTIKLI KRUVASAN",            // Zorunlu
          "IsGeneric": false,
          "UnitCode": "C62",
          "TaxGroupCode": "KDV20",
          "ItemQuantity": 1.0,
          "UnitPriceAmount": 249.0,
          "GrossPriceAmount": 249.0,
          "TotalPriceAmount": 249.0
        },
        {
          "Name": "CROİSSANT CUBE ANTEPFISTIKLI",
          "IsGeneric": false,
          "UnitCode": "C62",
          "TaxGroupCode": "KDV20",
          "ItemQuantity": 1.0,
          "UnitPriceAmount": 179.0,
          "GrossPriceAmount": 179.0,
          "TotalPriceAmount": 179.0
        },
        {
          "Name": "CROİSSANT CUBE ORMAN MEYVELİ",
          "IsGeneric": false,
          "UnitCode": "C62",
          "TaxGroupCode": "KDV20",
          "ItemQuantity": 1.0,
          "UnitPriceAmount": 164.0,
          "GrossPriceAmount": 164.0,
          "TotalPriceAmount": 164.0
        },
        {
          "Name": "LİMON MERENG KRUVASAN",
          "IsGeneric": false,
          "UnitCode": "C62",
          "TaxGroupCode": "KDV20",
          "ItemQuantity": 1.0,
          "UnitPriceAmount": 179.0,
          "GrossPriceAmount": 179.0,
          "TotalPriceAmount": 179.0
        },
        {
          "Name": "ORMAN MEYVELİ KRUVASAN",
          "IsGeneric": false,
          "UnitCode": "C62",
          "TaxGroupCode": "KDV20",
          "ItemQuantity": 1.0,
          "UnitPriceAmount": 179.0,
          "GrossPriceAmount": 179.0,
          "TotalPriceAmount": 179.0
        }
      ]
    }
  }
}

```

### Response Örneği

```json
{
  "HasError": false,
  "ErrorCode": null,
  "Message": "",
  "TransactionHandle": {
    "SerialNumber": "ABC123456789",
    "TransactionSequence": 140,
    "TransactionDate": "2025-12-26T17:18:00.000Z",
    "Fingerprint": "a1b2c3d4e5f6g7h8"
  },
  "Data": {
    "printOutResultMessage": "Yazdırma başarılı"
  }
}
```


# UpdateTerminalData - Verileri Güncelle

Terminal verilerinin güncelleme işleminin yapıldığı servistir. Verilerin güncellenmesi sonrası ödeme aracıları da yeniden başlatılır.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/UpdateTerminalData">https://192.168.85.67:4567/UpdateTerminalData</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/UpdateTerminalData">http://192.168.85.67:4568/UpdateTerminalData</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="179.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Terminal verilerini güncelleme isteği</td><td><code>pavopay.intent.action.update.terminal.data</code></td></tr><tr><td>Cevap</td><td>Terminal verilerini güncelleme yanıtı</td><td><code>pavopay.intent.action.update.terminal.data.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.update.terminal.data.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `update.terminal.data.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a>*</td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr></tbody></table>

***

### UpdateTerminalData Örneği

```json
{
  "TransactionHandle": {
    "SerialNumber": "{{serialNo}}",
    "TransactionDate": "{{$isoTimestamp}}",
    "TransactionSequence": {{transSeq}},
    "Fingerprint": "{{fingerPrint}}"
  }
}

```

### Response Örneği

```json
{
  "HasError": false,
  "ErrorCode": null,
  "Message": "",
  "TransactionHandle": { ... },
  "Data": {
    "Response": "Veriler güncellendi."
  }
}
```


# RebootDevice - Cihazı Yeniden Başlat

Cihazı yeniden başlatma işleminin yapıldığı servistir. Cihaz yeniden başlatıldıktan sonra PavoPay uygulaması otomatik olarak açılır.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/RebootDevice">https://192.168.85.67:4567/RebootDevice</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/RebootDevice">http://192.168.85.67:4568/RebootDevice</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="267.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Cihazı yeniden başlatma isteği</td><td><code>pavopay.intent.action.reboot.device</code></td></tr><tr><td>Cevap</td><td>-</td><td>-</td></tr></tbody></table>
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a>*</td><td>object</td><td>TransactionHandle objesi</td></tr></tbody></table>

***

### RebootDevice Örneği

```json
{
  "TransactionHandle": {
    "SerialNumber": "{{serialNo}}",
    "TransactionDate": "{{$isoTimestamp}}",
    "TransactionSequence": {{transSeq}},
    "Fingerprint": "{{fingerPrint}}"
  }
}

```

### Response Örneği

```json
{
  "HasError": false,
  "ErrorCode": null,
  "Message": "",
  "TransactionHandle": { ... },
  "Data": {
    "Response": "Cihaz yeniden başlatılıyor."
  }
}
```


# PartialReturnForAdvanceSale - Kısmi İade Avans Satış

Tamamlanmış bir avans satışına ait kısmi iade işleminin yapıldığı servistir. Kısmi İade servisi için gerekli olan bilgiler [**`GetReturnableSale`**](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/getreturnablesale-satis-iade-bilgilerini-al)servisi ile elde edilebilir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/PartialReturnForAdvanceSale">https://192.168.85.67:4567/PartialReturnForAdvanceSale</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/PartialReturnForAdvanceSale">http://192.168.85.67:4568/PartialReturnForAdvanceSale</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Avans satış kısmi iade isteği</td><td><code>pavopay.intent.action.partial.return.for.advance.sale</code></td></tr><tr><td>Cevap</td><td>Avans satış kısmi iade yanıtı</td><td><code>pavopay.intent.action.partial.return.for.advance.sale.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.partial.return.for.advance.sale.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `partial.return.for.advance.sale.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

<table><thead><tr><th width="312">Anahtar</th><th width="98">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>RefererApp*</td><td>String</td><td>İsteği gönderen uygulamanın adı. <strong>Zorunlu</strong></td></tr><tr><td>RefererAppVersion*</td><td>String</td><td>İsteği gönderen uygulamanın versiyonu. <strong>Zorunlu</strong></td></tr><tr><td>RelatedSaleId*</td><td>Number</td><td>Kısmi iadesi yapılacak peşin satışın ID'si. <strong>Zorunlu</strong></td></tr><tr><td>TotalPriceAmount*</td><td>Number</td><td>İade edilecek toplam tutar. RelatedSale'in remainingVoidableAmount'undan küçük veya eşit olmalıdır. <strong>Zorunlu</strong></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/paymentinformations">PaymentInformations</a></td><td>Array</td><td>Ödeme bilgileri listesi. İade için kullanılacak ödeme yöntemleri.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/externalpayments">ExternalPayments</a></td><td>Array</td><td>Harici ödeme bilgileri listesi.</td></tr><tr><td>SelectedSlots</td><td>Array</td><td>Kart okuma slotları. Geçerli değerler: 'rf', 'icc', 'magneticStripe', 'qr', 'manual'. İkili kombinasyonlarda 'manual' ve 'qr' birlikte kullanılamaz.</td></tr><tr><td>AllowDismissCardRead</td><td>Boolean</td><td>Kart okuma ekranının kapatılmasına izin verilip verilmediği. Varsayılan: <code>true</code></td></tr><tr><td>CardReadTimeout</td><td>Number</td><td>Kart okuma zaman aşımı süresi (saniye). 0 veya negatif değerler için 60 saniye kullanılır. Varsayılan: <code>60</code></td></tr><tr><td>SendResponseBeforePrint</td><td>Boolean</td><td>Yazdırma işleminden önce yanıt gönderilip gönderilmeyeceği. Varsayılan: <code>true</code></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation">ReceiptInformation</a></td><td>Object</td><td>Fiş yazdırma ve görüntüleme ayarlarını içeren nesne.</td></tr><tr><td>SendEMailNotification</td><td>Boolean</td><td>E-posta bildirimi gönderilip gönderilmeyeceği.</td></tr><tr><td>NotificationEMail</td><td>String</td><td>Bildirim gönderilecek e-posta adresi. SendEMailNotification true ise geçerli bir e-posta olmalıdır.</td></tr><tr><td>SendPhoneNotification</td><td>Boolean</td><td>SMS bildirimi gönderilip gönderilmeyeceği.</td></tr><tr><td>NotificationPhone</td><td>String</td><td>Bildirim gönderilecek telefon numarası. SendPhoneNotification true ise zorunludur.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/additionalinfo">AdditionalInfo</a></td><td>Array</td><td>Fişe eklenecek ek bilgiler listesi.</td></tr><tr><td>HeadUnmaskedCardNumber</td><td>Number</td><td>Kart numarasının baştan kaç hanesinin maskelenmeyeceği. 0-6 arası değer alabilir.</td></tr><tr><td>TailUnmaskedCardNumber</td><td>Number</td><td>Kart numarasının sondan kaç hanesinin maskelenmeyeceği. 0-4 arası değer alabilir.</td></tr><tr><td>ReferOtherMediatorsToRetryPayment</td><td>Boolean</td><td>Ödeme başarısız olduğunda diğer ödeme yöntemlerinin önerilip önerilmeyeceği. Varsayılan: <code>true</code></td></tr></tbody></table>

***

### PartialReturnForAdvanceSale Örneği

```json
{
  "TransactionHandle": {
    "SerialNumber": "{{serialNo}}",
    "TransactionDate": "{{$isoTimestamp}}",
    "TransactionSequence": {{transSeq}},
    "Fingerprint": "{{fingerPrint}}"
  }
}

```

### Response Örneği

```json
{
  "HasError": false,
  "ErrorCode": null,
  "Message": "",
  "TransactionHandle": { ... },
  "Data": {
    "Id": 168160,
    "SaleNumber": "OPT-ADV-REF-001",
    "StatusId": 3,
    "StatusName": "Completed",
    "TypeId": 8,
    "TypeName": "AdvanceReturn",
    "GrossPrice": 50.00,
    "TotalPrice": 50.00,
    "RelatedSaleId": 168158,
    "Payments": [
      {
        "Id": 161010,
        "PaymentMediatorId": 1,
        "PaymentMediatorName": "Nakit",
        "PaymentAmount": 50.00,
        "StatusId": 2,
        "StatusName": "Completed",
        "OperationTypeId": 4,
        "OperationTypeName": "Void",
        "RelatedPaymentId": 161009
      }
    ],
    "CustomerReceiptImage": "base64_encoded_image_string"
  }
}
```


# CollectionInvoice - Fatura Tahsilatı

Fatura Tahsilatı işlemlerinin gerçekleştirildiği servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/CollectionInvoice">https://192.168.85.67:4567/CollectionInvoice</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/CollectionInvoice">http://192.168.85.67:4568/CollectionInvoice</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="190.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Fatura tahsilatı isteği</td><td><code>pavopay.intent.action.collection.invoice</code></td></tr><tr><td>Cevap</td><td>Fatura tahsilatı yanıtı</td><td><code>pavopay.intent.action.collection.invoice.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.collection.invoice.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `collection.invoice.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

### CollectionInvoice Örneği

```json
{
  "TransactionHandle": {
    "SerialNumber": "{{serialNo}}",
    "TransactionDate": "{{$isoTimestamp}}",
    "TransactionSequence": {{transSeq}},
    "Fingerprint": "{{fingerPrint}}"
  },
  "Sale": {
    "RefererApp": "Fatura Tahsilatı",                   // Zorunlu
    "RefererAppVersion": "1.0.0",                       // Zorunlu
    "TotalAmount": 465.50,                              // Zorunlu (> 0)
    "SaleReason": "Çoklu Fatura Tahsilatı",             // Zorunlu
    "OrderNo": "FT-2025-0001",                          // Opsiyonel (tekil olmalı)
    "AskCustomer": false,                               // Opsiyonel
    "ShowCreditCardMenu": false,                        // Opsiyonel
    "SendPhoneNotification": true,                      // Opsiyonel
    "SendEMailNotification": true,                      // Opsiyonel
    "NotificationPhone": "5551234567",                  // Zorunlu (SendPhoneNotification=true ise)
    "NotificationEMail": "musteri@example.com",         // Zorunlu (SendEMailNotification=true ise)
    "AllowDismissCardRead": true,                       // Opsiyonel (default: true)
    "CardReadTimeout": 10,                              // Opsiyonel (default: 60)
    "SendResponseBeforePrint": false,                   // Opsiyonel (default: true)
    "InvoiceCollections": [                             // Zorunlu (max 15 adet)
      {
        "IssuerCompany": "Elektrik Dağıtım A.Ş.",       // Zorunlu
        "InvoiceNo": "ELE-2025-123456",                 // Zorunlu
        "InvoiceDate": "2025-10-01",                    // Zorunlu (ISO format)
        "SubscriberNo": "1234567890",                   // Zorunlu
        "InvoiceAmount": 150.75                         // Zorunlu
      },
      {
        "IssuerCompany": "Su ve Kanalizasyon İdaresi",  // Zorunlu
        "InvoiceNo": "SKI-2025-789012",                 // Zorunlu
        "InvoiceDate": "2025-09-28",                    // Zorunlu
        "SubscriberNo": "0987654321",                   // Zorunlu
        "InvoiceAmount": 89.25                          // Zorunlu
      },
      {
        "IssuerCompany": "Doğalgaz Dağıtım A.Ş.",       // Zorunlu
        "InvoiceNo": "DGZ-2025-345678",                 // Zorunlu
        "InvoiceDate": "2025-10-05",                    // Zorunlu
        "SubscriberNo": "1122334455",                   // Zorunlu
        "InvoiceAmount": 225.50                         // Zorunlu
      }
    ],
    "PaymentInformations": [                            // Opsiyonel
      {
        "Mediator": 1,                                  // Zorunlu (Nakit)
        "Amount": 155.50                                // Zorunlu
      },
      {
        "Mediator": 2,                                  // Zorunlu (Kredi Kartı)
        "Amount": 100.00                                // Zorunlu
      },
      {
        "Mediator": 14,                                 // Zorunlu
        "Type": 22,                                     // Opsiyonel
        "Brand": 223,                                   // Opsiyonel
        "Amount": 100.00                                // Zorunlu
      },
      {
        "Mediator": 14,                                 // Zorunlu
        "Type": 22,                                     // Opsiyonel
        "Brand": 224,                                   // Opsiyonel
        "Amount": 110.00                                // Zorunlu
      }
    ],
    "ReceiptInformation": {                             // Opsiyonel
      "ReceiptImageEnabled": false,                     // Opsiyonel (default: false)
      "ReceiptWidth": "58mm",                           // Opsiyonel (default: 58mm)
      "PrintCustomerReceipt": true,                     // Opsiyonel (default: true)
      "PrintMerchantReceipt": true,                     // Opsiyonel (default: true)
      "PrintCustomerReceiptCopy": false,                // Opsiyonel (default: false)
      "PrintMerchantReceiptCopy": false,                // Opsiyonel (default: false)
      "EnableExchangeRateField": false                  // Opsiyonel (default: false)
    }
  }
}

```

### Response Örneği

```json
{
  "HasError": false,
  "ErrorCode": null,
  "Message": "",
  "TransactionHandle": {
    "SerialNumber": "ABC123456789",
    "TransactionSequence": 135,
    "TransactionDate": "2025-12-26T17:10:00.000Z",
    "Fingerprint": "a1b2c3d4e5f6g7h8"
  },
  "Data": {
    "Id": 12355,
    "SaleNumber": "OPT-CI-12355",
    "OrderNo": "FT-2025-0001",
    "StatusId": 3,
    "StatusName": "Completed",
    "TypeId": 10,
    "TypeName": "CollectionInvoice",
    "GrossPrice": 465.50,
    "TotalPrice": 465.50,
    "SaleDate": "2025-12-26T17:10:00.000Z",
    "DocumentNumber": "ABC1234567890",
    "CurrencyCode": "TRY",
    "ConversionRate": 1.0,
    "SaleReason": "Çoklu Fatura Tahsilatı",
    "InvoiceCollections": [
      {
        "IssuerCompany": "Elektrik Dağıtım A.Ş.",
        "InvoiceNo": "ELE-2025-123456",
        "InvoiceDate": "2025-10-01",
        "SubscriberNo": "1234567890",
        "InvoiceAmount": 150.75
      },
      {
        "IssuerCompany": "Su ve Kanalizasyon İdaresi",
        "InvoiceNo": "SKI-2025-789012",
        "InvoiceDate": "2025-09-28",
        "SubscriberNo": "0987654321",
        "InvoiceAmount": 89.25
      },
      {
        "IssuerCompany": "Doğalgaz Dağıtım A.Ş.",
        "InvoiceNo": "DGZ-2025-345678",
        "InvoiceDate": "2025-10-05",
        "SubscriberNo": "1122334455",
        "InvoiceAmount": 225.50
      }
    ],
    "Payments": [
      {
        "Id": 16001,
        "PaymentMediatorId": 1,
        "PaymentMediatorName": "Nakit",
        "PaymentAmount": 155.50,
        "StatusId": 2,
        "StatusName": "Completed",
        "OperationTypeId": 1,
        "OperationTypeName": "Payment"
      },
      {
        "Id": 16002,
        "PaymentMediatorId": 2,
        "PaymentMediatorName": "Kredi Kartı",
        "PaymentAmount": 100.00,
        "StatusId": 2,
        "StatusName": "Completed",
        "AuthorizationCode": "123456",
        "RRN": "987654321012"
      },
      {
        "Id": 16003,
        "PaymentMediatorId": 14,
        "PaymentAmount": 100.00,
        "StatusId": 2,
        "StatusName": "Completed",
        "PaymentProviderBrandId": 223
      },
      {
        "Id": 16004,
        "PaymentMediatorId": 14,
        "PaymentAmount": 110.00,
        "StatusId": 2,
        "StatusName": "Completed",
        "PaymentProviderBrandId": 224
      }
    ],
    "SaleItems": [
      {
        "Id": 20001,
        "Name": "Fatura Tahsilatı",
        "ItemQuantity": 1,
        "UnitPriceAmount": 465.50,
        "TotalPriceAmount": 465.50
      }
    ],
    "CustomerReceiptImage": "base64_encoded_image_string",
    "MerchantReceiptImage": "base64_encoded_image_string"
  }
}
```


# Ping - Cihaz İletişim Sorgula

PavoPay cihazı ile iletişim durumunu sorgulayan servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/Ping">https://192.168.85.67:4567/Ping</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/Ping">http://192.168.85.67:4568/Ping</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}
{% endtabs %}

{% hint style="info" %}
Ping yalnızca **REST** üzerinden kullanılabilir. Cihaz ile bağlantı durumunu kontrol etmek ve eşleştirme bilgilerini doğrulamak için kullanılır. Eşleştirme yapılmamışsa hata döner.
{% endhint %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi</td></tr></tbody></table>

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    }
}
```

## Örnek Cevap (Başarılı)

```json
{
    "HasError": false,
    "Message": "",
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 2,
        "TransactionDate": "2026-02-19T08:42:49.683219"
    }
}
```

## Örnek Cevap (Eşleştirme Yapılmamış)

```json
{
    "HasError": true,
    "Message": "Ping başarısız. Lütfen eşleştirme yapınız.",
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "",
        "TransactionSequence": 0,
        "TransactionDate": ""
    }
}
```


# OpenCashBox - Kasa Çekmecesini Aç

Kasa çekmecesini açma işleminin gerçekleştirildiği servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/OpenCashBox">https://192.168.85.67:4567/OpenCashBox</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/OpenCashBox">http://192.168.85.67:4568/OpenCashBox</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}
{% endtabs %}

{% hint style="info" %}
OpenCashBox yalnızca **REST** üzerinden kullanılabilir. Herhangi bir ek parametre gerektirmez.
{% endhint %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr></tbody></table>

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 11,
        "TransactionDate": "2026-02-19T08:42:49.683219"
    },
    "Data": {
        "Response": "Çekmece açılıyor."
    }
}
```


# SendGpioSignal - GPIO Sinyali Gönder

GPIO sinyali gönderme işleminin gerçekleştirildiği servistir. Yalnızca UN20 cihaz modellerinde kullanılabilir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/SendGpioSignal">https://192.168.85.67:4567/SendGpioSignal</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/SendGpioSignal">http://192.168.85.67:4568/SendGpioSignal</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>GPIO sinyal gönderme isteği</td><td><code>pavopay.intent.action.send.gpio.signal</code></td></tr><tr><td>Cevap</td><td>GPIO sinyal gönderme yanıtı</td><td><code>pavopay.intent.action.send.gpio.signal.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.send.gpio.signal.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `send.gpio.signal.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

{% hint style="info" %}
Bu method yalnızca **UN20** cihaz modellerinde desteklenmektedir. GPIO pin 3 üzerinden 2 saniye süreyle HIGH sinyali gönderilir, ardından otomatik olarak LOW durumuna döner.
{% endhint %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr></tbody></table>

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 11,
        "TransactionDate": "2026-02-19T08:42:49.683219"
    },
    "Data": {
        "message": "GPIO çıkışı başarıyla tetiklendi"
    }
}
```


# EnterKioskMode - Kiosk Moduna Gir

PavoPay cihazını kiosk (unattended) moduna alma işleminin yapıldığı servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/EnterKioskMode">https://192.168.85.67:4567/EnterKioskMode</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/EnterKioskMode">http://192.168.85.67:4568/EnterKioskMode</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Kiosk moduna girme isteği</td><td><code>pavopay.intent.action.enter.kiosk.mode</code></td></tr><tr><td>Cevap</td><td>Kiosk moduna girme yanıtı</td><td><code>pavopay.intent.action.enter.kiosk.mode.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.enter.kiosk.mode.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `enter.kiosk.mode.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

{% hint style="info" %}
Kiosk modu, cihazın **unattended** (gözetimsiz) moda geçmesini sağlar. Cihaz zaten kiosk modundaysa hata döner.
{% endhint %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr></tbody></table>

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 11,
        "TransactionDate": "2026-02-19T08:42:49.683219"
    },
    "Data": {
        "isAttended": false
    }
}
```


# ExitKioskMode - Kiosk Modundan Çık

PavoPay cihazını kiosk (unattended) modundan çıkarma işleminin yapıldığı servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/ExitKioskMode">https://192.168.85.67:4567/ExitKioskMode</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/ExitKioskMode">http://192.168.85.67:4568/ExitKioskMode</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Kiosk modundan çıkma isteği</td><td><code>pavopay.intent.action.exit.kiosk.mode</code></td></tr><tr><td>Cevap</td><td>Kiosk modundan çıkma yanıtı</td><td><code>pavopay.intent.action.exit.kiosk.mode.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.exit.kiosk.mode.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `exit.kiosk.mode.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

{% hint style="info" %}
Bu method, cihazı kiosk modundan çıkararak **attended** (gözetimli) moda geri döndürür. Cihaz zaten attended moddaysa hata döner.
{% endhint %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr></tbody></table>

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 11,
        "TransactionDate": "2026-02-19T08:42:49.683219"
    },
    "Data": {
        "isAttended": true
    }
}
```


# EnterPinMode - PIN Moduna Gir

Uygulama sabitleme (pin mode) özelliğini aktifleştiren servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/EnterPinMode">https://192.168.85.67:4567/EnterPinMode</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/EnterPinMode">http://192.168.85.67:4568/EnterPinMode</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>PIN moduna girme isteği</td><td><code>pavopay.intent.action.enter.pin.mode</code></td></tr><tr><td>Cevap</td><td>PIN moduna girme yanıtı</td><td><code>pavopay.intent.action.enter.pin.mode.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.enter.pin.mode.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `enter.pin.mode.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

{% hint style="info" %}
Uygulama sabitleme (screen pinning), PavoPay uygulamasının ön planda sabitlenmesini sağlar. Bu mod aktifken kullanıcı uygulamadan çıkamaz.
{% endhint %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr></tbody></table>

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 11,
        "TransactionDate": "2026-02-19T08:42:49.683219"
    },
    "Data": {
        "Response": "Uygulama sabitleme açıldı."
    }
}
```


# ExitPinMode - PIN Modundan Çık

Uygulama sabitleme (pin mode) özelliğini devre dışı bırakan servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/ExitPinMode">https://192.168.85.67:4567/ExitPinMode</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/ExitPinMode">http://192.168.85.67:4568/ExitPinMode</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>PIN modundan çıkma isteği</td><td><code>pavopay.intent.action.exit.pin.mode</code></td></tr><tr><td>Cevap</td><td>PIN modundan çıkma yanıtı</td><td><code>pavopay.intent.action.exit.pin.mode.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.exit.pin.mode.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `exit.pin.mode.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr></tbody></table>

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 11,
        "TransactionDate": "2026-02-19T08:42:49.683219"
    },
    "Data": {
        "Response": "Uygulama sabitleme kapatıldı."
    }
}
```


# GetTurmobInfo - Turmob Bilgilerini Al

Turmob (SMMM/YMM) bilgilerini sorgulayan servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/GetTurmobInfo">https://192.168.85.67:4567/GetTurmobInfo</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/GetTurmobInfo">http://192.168.85.67:4568/GetTurmobInfo</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Turmob bilgisi sorgulama isteği</td><td><code>pavopay.intent.action.get.turmob.info</code></td></tr><tr><td>Cevap</td><td>Turmob bilgisi sorgulama yanıtı</td><td><code>pavopay.intent.action.get.turmob.info.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.get.turmob.info.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `get.turmob.info.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#turmobinput">TurmobInput</a></td><td>object</td><td></td></tr></tbody></table>

## TurmobInput

<table><thead><tr><th width="214">Anahtar</th><th width="123.75390625" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Tckn <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>TC Kimlik numarası. <strong>Tckn veya Vkn parametrelerinden bir tanesi kullanılmalıdır.</strong></td></tr><tr><td>Vkn <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Vergi kimlik numarası. <strong>Tckn veya Vkn parametrelerinden bir tanesi kullanılmalıdır.</strong></td></tr></tbody></table>

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "TurmobInput": {
        "Tckn": "11111111111"
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 11,
        "TransactionDate": "2026-02-19T08:42:49.683219"
    },
    "Data": {
        "TurmobInfo": {
            "FirstName": "John",
            "FamilyName": "Doe",
            "CompanyName": "",
            "TaxNumber": "11111111111",
            "TaxOfficeCode": "",
            "City": "Ankara",
            "District": "Çankaya"
        }
    }
}
```


# InitiateSale - Satış Başlat

Satış başlatma işleminin gerçekleştirildiği servistir. Ürünlerle birlikte satış oluşturur ve ödeme ekranına yönlendirir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/InitiateSale">https://192.168.85.67:4567/InitiateSale</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/InitiateSale">http://192.168.85.67:4568/InitiateSale</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}
{% endtabs %}

{% hint style="info" %}
InitiateSale yalnızca **REST** üzerinden kullanılabilir. Satışı başlatır, ürünleri oluşturur ve ödeme işlemine yönlendirir. Ödeme bilgileri (PaymentInformations) gönderilirse otomatik ödeme akışına girer.
{% endhint %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

<table><thead><tr><th width="302.8203125">Anahtar</th><th width="99.0234375">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>RefererApp*</td><td>string</td><td>Entegrasyon yapan uygulama adı. Boş olamaz</td></tr><tr><td>RefererAppVersion*</td><td>string</td><td>Uygulama versiyonu. Boş olamaz</td></tr><tr><td>TotalAmount*</td><td>double</td><td>Toplam tutar. > 0 olmalı</td></tr><tr><td>TotalPrice*</td><td>double</td><td>Toplam fiyat</td></tr><tr><td>SaleReason*</td><td>string</td><td>Satış nedeni. Boş olamaz</td></tr><tr><td>CurrencyCode</td><td>string</td><td>Para birimi kodu. Default: <code>"TRY"</code></td></tr><tr><td>ExchangeRate</td><td>double</td><td>Döviz kuru. CurrencyCode ≠ "TRY" ise zorunlu. Default: <code>1.0</code></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/customerparty">CustomerParty</a></td><td>object</td><td>Müşteri bilgileri. Tutar > 7500 TL ise zorunlu</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/paymentinformations">PaymentInformations</a></td><td>array</td><td>Ödeme aracı bilgileri listesi</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/externalpayments">ExternalPayments</a></td><td>array</td><td>Harici ödeme bilgileri listesi</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/allowedpaymentmediators">AllowedPaymentMediators</a></td><td>array</td><td>İzin verilen ödeme araçları listesi</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/abandonoptions">AbandonOptions</a></td><td>object</td><td>Vazgeçme durumunda davranış ayarları</td></tr><tr><td>ReferOtherMediatorsToRetryPayment</td><td>boolean</td><td>Ödeme hatasında diğer ödeme araçlarına yönlendirilsin mi. Default: <code>true</code></td></tr><tr><td>SendEMailNotification</td><td>boolean</td><td>E-posta bildirimi gönderilsin mi. Default: <code>false</code></td></tr><tr><td>SendPhoneNotification</td><td>boolean</td><td>SMS bildirimi gönderilsin mi. Default: <code>false</code></td></tr><tr><td>NotificationEMail</td><td>string</td><td>Bildirim e-posta adresi</td></tr><tr><td>NotificationPhone</td><td>string</td><td>Bildirim telefon numarası</td></tr><tr><td>SelectedSlots</td><td>array</td><td><p>Kart okuyucu slotları. Örn: <code>["rf", "icc",</code></p><p><code>"magneticStripe", "qr", "manual"]</code></p></td></tr><tr><td>SelectedTerminals</td><td>array</td><td>Seçili terminal listesi</td></tr><tr><td>EnableAllTerminalsOnRetry</td><td>boolean</td><td>Hata durumunda tüm terminalleri aktifleştir. Default: <code>false</code></td></tr><tr><td>AllowDismissCardRead</td><td>boolean</td><td>Kart okuma iptal edilebilir mi. Default: <code>true</code></td></tr><tr><td>CardReadTimeout</td><td>int</td><td>Kart okuma timeout süresi (saniye). Default: <code>60</code></td></tr><tr><td>SendResponseBeforePrint</td><td>boolean</td><td>Yazdırmadan önce cevap dönsün mü. Default: <code>true</code></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation">ReceiptInformation</a></td><td>object</td><td>Fiş bilgileri ve yazdırma ayarları</td></tr><tr><td>ShowCreditCardMenu</td><td>boolean</td><td>Kredi kartı menüsü gösterilsin mi. Default: <code>true</code></td></tr><tr><td>SkipAmountCash</td><td>boolean</td><td>Nakit tutar girişi atlanabilir mi</td></tr><tr><td>TryAgainOnPaymentFailure</td><td>boolean</td><td>Ödeme hatasında yeniden denensin mi</td></tr><tr><td>InstallmentCount</td><td>int</td><td>Taksit sayısı</td></tr><tr><td>OrderNo</td><td>string</td><td>Sipariş numarası</td></tr><tr><td>ReturnUrl</td><td>string</td><td>İşlem sonrası dönüş URL'i</td></tr></tbody></table>

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "TotalAmount": 100,
        "TotalPrice": 100,
        "SaleReason": "Test",
        "SendResponseBeforePrint": true,
        "PaymentInformations": [
            {
                "Mediator": 2,
                "Amount": 100
            }
        ],
        "ReceiptInformation": {
            "ReceiptImageEnabled": false,
            "ReceiptJsonEnabled": false,
            "ReceiptTextEnabled": false,
            "PrintCustomerReceipt": true,
            "PrintMerchantReceipt": true
        }
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 11,
        "TransactionDate": "2026-02-19T08:42:49.683219"
    },
    "Data": {
        "Id": 0,
        "SaleNumber": "abc123def",
        "IsOffline": true,
        "TypeId": 1,
        "StatusId": 4,
        "SaleDate": "2026-02-19T08:42:49.000000",
        "GrossPrice": 100.0,
        "TotalPrice": 100.0,
        "CurrencyCode": "TRY",
        "ExchangeRate": 1.0,
        "MerchantId": 2688,
        "TerminalId": 14632,
        "TerminalSerialNo": "PAV960000079",
        "MultiPayment": false,
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "AddedSaleItems": [],
        "AddedPriceEffects": [],
        "AddedPayments": [],
        "FinancialDocuments": [],
        "IsSuspendedSale": false
    }
}
```


# StartMultiPaymentSale - Çoklu Ödeme İle Satış Başlat

Çoklu ödeme ile satış başlatma işleminin gerçekleştirildiği servistir. StartSaleWithItems methodu ile aynı işlevi görür.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/StartMultiPaymentSale">https://192.168.85.67:4567/StartMultiPaymentSale</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/StartMultiPaymentSale">http://192.168.85.67:4568/StartMultiPaymentSale</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Çoklu ödeme satış başlatma isteği</td><td><code>pavopay.intent.action.start.multi.payment.sale</code></td></tr><tr><td>Cevap</td><td>Çoklu ödeme satış başlatma yanıtı</td><td><code>pavopay.intent.action.start.multi.payment.sale.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.start.multi.payment.sale.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `start.multi.payment.sale.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

{% hint style="info" %}
StartMultiPaymentSale, dahili olarak [StartSaleWithItems](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/startsalewithitems-sepet-ile-satis-baslat) methoduna delege eder. İstek ve cevap yapısı aynıdır. Detaylı parametre bilgisi için StartSaleWithItems dokümanına bakınız.
{% endhint %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/startsalewithitems-sepet-ile-satis-baslat">Sale</a></td><td>object</td><td>StartSaleWithItems ile aynı Sale objesi</td></tr></tbody></table>

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "TotalAmount": 200,
        "SaleReason": "Test",
        "Items": [
            {
                "Name": "Ürün A",
                "UnitPrice": 100,
                "Quantity": 1,
                "VATRate": 10
            },
            {
                "Name": "Ürün B",
                "UnitPrice": 100,
                "Quantity": 1,
                "VATRate": 20
            }
        ]
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 11,
        "TransactionDate": "2026-02-19T08:42:49.683219"
    },
    "Data": {
        "Id": 0,
        "SaleNumber": "abc123def",
        "IsOffline": true,
        "StatusId": 1,
        "SaleDate": "2026-02-19T08:42:49.000000",
        "GrossPrice": 200.0,
        "TotalPrice": 200.0,
        "CurrencyCode": "TRY",
        "ExchangeRate": 1.0,
        "MerchantId": 2688,
        "TerminalId": 14632,
        "AddedSaleItems": [],
        "IsSuspendedSale": true,
        "RemainingPaymentAmount": 200.0
    }
}
```


# UpdateSaleItems - Satış Ürünlerini Güncelle

Mevcut satışın ürünlerini güncelleme işleminin gerçekleştirildiği servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/UpdateSaleItems">https://192.168.85.67:4567/UpdateSaleItems</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/UpdateSaleItems">http://192.168.85.67:4568/UpdateSaleItems</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Satış ürünlerini güncelleme isteği</td><td><code>pavopay.intent.action.update.sale.items</code></td></tr><tr><td>Cevap</td><td>Satış ürünlerini güncelleme yanıtı</td><td><code>pavopay.intent.action.update.sale.items.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.update.sale.items.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `update.sale.items.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

{% hint style="info" %}
Askıda olan bir satışın ürünlerini güncellemek için kullanılır. Satış, **SaleNumber** veya **OrderNo** ile bulunur. Satış mevcut değilse veya entegrasyona ait değilse hata döner.
{% endhint %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

<table><thead><tr><th width="214">Anahtar</th><th width="123.75390625" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>SaleNumber <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Satış numarası. <strong>SaleNumber veya OrderNo parametrelerinden en az biri kullanılmalıdır.</strong></td></tr><tr><td>OrderNo <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Sipariş numarası. <strong>SaleNumber veya OrderNo parametrelerinden en az biri kullanılmalıdır.</strong></td></tr><tr><td>Items*</td><td align="center">array</td><td>Güncellenmiş ürün listesi</td></tr><tr><td>TotalAmount</td><td align="center">double</td><td>Güncellenmiş toplam tutar</td></tr><tr><td>SaleReason</td><td align="center">string</td><td>Satış nedeni</td></tr></tbody></table>

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "SaleNumber": "abc123def",
        "Items": [
            {
                "Name": "Ürün A (Güncellenmiş)",
                "UnitPrice": 150,
                "Quantity": 1,
                "VATRate": 10
            }
        ]
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 11,
        "TransactionDate": "2026-02-19T08:42:49.683219"
    },
    "Data": {
        "Id": 0,
        "SaleNumber": "abc123def",
        "IsOffline": true,
        "StatusId": 1,
        "GrossPrice": 150.0,
        "TotalPrice": 150.0,
        "CurrencyCode": "TRY",
        "ExchangeRate": 1.0,
        "AddedSaleItems": [
            {
                "Name": "Ürün A (Güncellenmiş)",
                "ItemQuantity": 1.0,
                "UnitPriceAmount": 150.0,
                "TotalPriceAmount": 150.0,
                "VATRate": 10.0
            }
        ],
        "IsSuspendedSale": true,
        "RemainingPaymentAmount": 150.0
    }
}
```


# CompleteSale - Satışı Tamamla

Satışı tamamlama işleminin gerçekleştirildiği servistir. Ürünlerle birlikte satış oluşturur ve ödeme ekranına yönlendirir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/CompleteSale">https://192.168.85.67:4567/CompleteSale</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/CompleteSale">http://192.168.85.67:4568/CompleteSale</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Satış tamamlama isteği</td><td><code>pavopay.intent.action.complete.sale</code></td></tr><tr><td>Cevap</td><td>Satış tamamlama yanıtı</td><td><code>pavopay.intent.action.complete.sale.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.complete.sale.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `complete.sale.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

<table><thead><tr><th width="302.8203125">Anahtar</th><th width="99.0234375">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>RefererApp*</td><td>string</td><td>Entegrasyon yapan uygulama adı. Boş olamaz</td></tr><tr><td>RefererAppVersion*</td><td>string</td><td>Uygulama versiyonu. Boş olamaz</td></tr><tr><td>TotalAmount*</td><td>double</td><td>Toplam tutar. > 0 olmalı</td></tr><tr><td>SaleReason*</td><td>string</td><td>Satış nedeni. Boş olamaz</td></tr><tr><td>MainDocumentType</td><td>string</td><td>Belge türü. Masraf fişi (expenseBill) türü e-Fatura kayıtlı müşteriler için desteklenmez</td></tr><tr><td>CurrencyCode</td><td>string</td><td>Para birimi kodu. Default: <code>"TRY"</code></td></tr><tr><td>ExchangeRate</td><td>double</td><td>Döviz kuru. Default: <code>1.0</code></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/customerparty">CustomerParty</a></td><td>object</td><td>Müşteri bilgileri. Tutar > 7500 TL ise zorunlu</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/paymentinformations">PaymentInformations</a></td><td>array</td><td>Ödeme aracı bilgileri listesi</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/externalpayments">ExternalPayments</a></td><td>array</td><td>Harici ödeme bilgileri listesi</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/allowedpaymentmediators">AllowedPaymentMediators</a></td><td>array</td><td>İzin verilen ödeme araçları listesi</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/abandonoptions">AbandonOptions</a></td><td>object</td><td>Vazgeçme durumunda davranış ayarları</td></tr><tr><td>ReferOtherMediatorsToRetryPayment</td><td>boolean</td><td>Ödeme hatasında diğer araçlara yönlendir. Default: <code>true</code></td></tr><tr><td>SendEMailNotification</td><td>boolean</td><td>E-posta bildirimi. Default: <code>false</code></td></tr><tr><td>SendPhoneNotification</td><td>boolean</td><td>SMS bildirimi. Default: <code>false</code></td></tr><tr><td>NotificationEMail</td><td>string</td><td>Bildirim e-posta adresi</td></tr><tr><td>NotificationPhone</td><td>string</td><td>Bildirim telefon numarası</td></tr><tr><td>SelectedSlots</td><td>array</td><td>Kart okuyucu slotları</td></tr><tr><td>SelectedTerminals</td><td>array</td><td>Seçili terminal listesi</td></tr><tr><td>SendResponseBeforePrint</td><td>boolean</td><td>Yazdırmadan önce cevap dönsün mü. Default: <code>true</code></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation">ReceiptInformation</a></td><td>object</td><td>Fiş bilgileri ve yazdırma ayarları</td></tr></tbody></table>

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "RefererApp": "Harici Uygulama",
        "RefererAppVersion": "1.0.0",
        "TotalAmount": 100,
        "SaleReason": "Test",
        "SendResponseBeforePrint": true,
        "PaymentInformations": [
            {
                "Mediator": 2,
                "Amount": 100
            }
        ]
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 11,
        "TransactionDate": "2026-02-19T08:42:49.683219"
    },
    "Data": {
        "Id": 0,
        "SaleNumber": "abc123def",
        "IsOffline": true,
        "TypeId": 1,
        "StatusId": 4,
        "SaleDate": "2026-02-19T08:42:49.000000",
        "GrossPrice": 100.0,
        "TotalPrice": 100.0,
        "CurrencyCode": "TRY",
        "ExchangeRate": 1.0,
        "MerchantId": 2688,
        "TerminalId": 14632,
        "AddedSaleItems": [],
        "AddedPayments": [],
        "FinancialDocuments": [],
        "IsSuspendedSale": false
    }
}
```


# CompleteUncompletedSale - Tamamlanmamış Satışı Tamamla

Tamamlanmamış (uncompleted) satışı tamamlama işleminin gerçekleştirildiği servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/CompleteUncompletedSale">https://192.168.85.67:4567/CompleteUncompletedSale</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/CompleteUncompletedSale">http://192.168.85.67:4568/CompleteUncompletedSale</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Tamamlanmamış satışı tamamlama isteği</td><td><code>pavopay.intent.action.complete.uncompleted.sale</code></td></tr><tr><td>Cevap</td><td>Tamamlanmamış satış tamamlama yanıtı</td><td><code>pavopay.intent.action.complete.uncompleted.sale.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.complete.uncompleted.sale.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `complete.uncompleted.sale.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

{% hint style="info" %}
Daha önce başlatılmış ancak tamamlanamamış (unCompleted statüsündeki) satışları tamamlamak için kullanılır. Satış, **SaleNumber** veya **OrderNo** ile bulunur.
{% endhint %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

<table><thead><tr><th width="302.8203125">Anahtar</th><th width="99.0234375">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>SaleNumber <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Satış numarası. <strong>SaleNumber veya OrderNo'dan en az biri gereklidir.</strong></td></tr><tr><td>OrderNo <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Sipariş numarası</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/allowedpaymentmediators">AllowedPaymentMediators</a></td><td>array</td><td>İzin verilen ödeme araçları listesi</td></tr><tr><td>SelectedSlots</td><td>array</td><td>Kart okuyucu slotları. Örn: <code>["rf", "icc", "magneticStripe", "qr", "manual"]</code></td></tr><tr><td>AllowDismissCardRead</td><td>boolean</td><td>Kart okuma iptal edilebilir mi. Default: <code>true</code></td></tr><tr><td>CardReadTimeout</td><td>int</td><td>Kart okuma timeout süresi (saniye). Default: <code>60</code></td></tr><tr><td>SelectedTerminals</td><td>array</td><td>Seçili terminal listesi</td></tr><tr><td>EnableAllTerminalsOnRetry</td><td>boolean</td><td>Hata durumunda tüm terminalleri aktifleştir. Default: <code>false</code></td></tr><tr><td>SendResponseBeforePrint</td><td>boolean</td><td>Yazdırmadan önce cevap dönsün mü. Default: <code>true</code></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation">ReceiptInformation</a></td><td>object</td><td>Fiş bilgileri ve yazdırma ayarları</td></tr><tr><td>ReturnUrl</td><td>string</td><td>İşlem sonrası dönüş URL'i</td></tr><tr><td>CancelPaymentLater</td><td>boolean</td><td>Ödeme daha sonra iptal edilebilir mi. Default: <code>true</code></td></tr><tr><td>ShowCreditCardMenu</td><td>boolean</td><td>Kredi kartı menüsü gösterilsin mi. Default: <code>true</code></td></tr><tr><td>SkipAmountCash</td><td>boolean</td><td>Nakit tutar girişi atlanabilir mi</td></tr><tr><td>TryAgainOnPaymentFailure</td><td>boolean</td><td>Ödeme hatasında yeniden denensin mi</td></tr><tr><td>InstallmentCount</td><td>int</td><td>Taksit sayısı</td></tr><tr><td>DocumentNote</td><td>string</td><td>Belge notu</td></tr></tbody></table>

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "SaleNumber": "abc123def",
        "AllowDismissCardRead": true,
        "CardReadTimeout": 60,
        "SendResponseBeforePrint": true
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 11,
        "TransactionDate": "2026-02-19T08:42:49.683219"
    },
    "Data": {
        "Id": 0,
        "SaleNumber": "abc123def",
        "IsOffline": true,
        "TypeId": 1,
        "StatusId": 4,
        "GrossPrice": 100.0,
        "TotalPrice": 100.0,
        "CurrencyCode": "TRY",
        "ExchangeRate": 1.0,
        "AddedSaleItems": [],
        "AddedPayments": [],
        "FinancialDocuments": [],
        "IsSuspendedSale": false
    }
}
```


# CompletedSale - Tamamlanmış Satış

Tamamlanmış bir satışın bilgilerini sorgulayan servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/CompletedSale">https://192.168.85.67:4567/CompletedSale</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/CompletedSale">http://192.168.85.67:4568/CompletedSale</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Tamamlanmış satış sorgulama isteği</td><td><code>pavopay.intent.action.completed.sale</code></td></tr><tr><td>Cevap</td><td>Tamamlanmış satış sorgulama yanıtı</td><td><code>pavopay.intent.action.completed.sale.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.completed.sale.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `completed.sale.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

{% hint style="info" %}
Tamamlanmış bir satışın detaylı bilgilerini sorgulamak için kullanılır. Fiş nüshası bilgileri (image, JSON, text) opsiyonel olarak döndürülebilir.
{% endhint %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

<table><thead><tr><th width="214">Anahtar</th><th width="123.75390625" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">integer</td><td>Satış id'si. <strong>Id, SaleNumber veya OrderNo'dan biri kullanılmalıdır.</strong></td></tr><tr><td>SaleNumber <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Satış numarası</td></tr><tr><td>OrderNo <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Sipariş numarası</td></tr><tr><td>ReceiptImageEnabled</td><td align="center">boolean</td><td>Fiş görselini base64 formatında döndür. Default: <code>false</code></td></tr><tr><td>ReceiptJsonEnabled</td><td align="center">boolean</td><td>Fiş bilgisini JSON formatında döndür. Default: <code>false</code></td></tr><tr><td>ReceiptTextEnabled</td><td align="center">boolean</td><td>Fiş bilgisini text formatında döndür. Default: <code>false</code></td></tr><tr><td>ReceiptWidth</td><td align="center">string</td><td>Fiş genişliği. <code>"58mm"</code> veya <code>"80mm"</code></td></tr><tr><td>ReceiptPrintOnly</td><td align="center">boolean</td><td>Yalnızca yazdır, veri döndürme. Default: <code>false</code></td></tr><tr><td>PrintCustomerReceipt</td><td align="center">boolean</td><td>Müşteri nüshasını yazdır</td></tr><tr><td>PrintMerchantReceipt</td><td align="center">boolean</td><td>İş yeri nüshasını yazdır</td></tr><tr><td>PrintCustomerReceiptCopy</td><td align="center">boolean</td><td>Müşteri nüshası kopyasını yazdır</td></tr></tbody></table>

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "SaleNumber": "abc123def",
        "ReceiptImageEnabled": false,
        "ReceiptJsonEnabled": false,
        "ReceiptTextEnabled": false
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 11,
        "TransactionDate": "2026-02-19T08:42:49.683219"
    },
    "Data": {
        "Id": 204167,
        "SaleNumber": "abc123def",
        "IsOffline": false,
        "TypeId": 1,
        "StatusId": 4,
        "SaleDate": "2026-02-19T08:42:49.000000",
        "GrossPrice": 100.0,
        "TotalPrice": 100.0,
        "CurrencyCode": "TRY",
        "ExchangeRate": 1.0,
        "TotalVATAmount": 15.45,
        "MerchantId": 2688,
        "TerminalId": 14632,
        "AddedSaleItems": [],
        "AddedPayments": [],
        "FinancialDocuments": []
    }
}
```


# InitiateCancellation - İptali Başlat

Satış iptal işlemini başlatan servistir. Satışı bulur, iptal edilebilirliğini kontrol eder ve iptal sürecini başlatır.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/InitiateCancellation">https://192.168.85.67:4567/InitiateCancellation</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/InitiateCancellation">http://192.168.85.67:4568/InitiateCancellation</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}
{% endtabs %}

{% hint style="info" %}
InitiateCancellation yalnızca **REST** üzerinden kullanılabilir. Satışı **Id**, **SaleNumber**, **InvoiceNo** veya **OrderNo** ile bulur. Masraf fişi ve eMM satışları iptal edilemez.
{% endhint %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

<table><thead><tr><th width="214">Anahtar</th><th width="123.75390625" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">integer</td><td>Satış id'si. <strong>Id, SaleNumber, InvoiceNo veya OrderNo'dan biri kullanılmalıdır.</strong></td></tr><tr><td>SaleNumber <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Satış numarası</td></tr><tr><td>InvoiceNo <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Fatura numarası</td></tr><tr><td>OrderNo <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Sipariş numarası</td></tr><tr><td>CancelReason</td><td align="center">string</td><td>İptal nedeni. Default: <code>"Satıştan Vazgeçildi."</code></td></tr><tr><td>IsVoid</td><td align="center">boolean</td><td>Void (anlık iptal) işlemi mi</td></tr><tr><td>SelectedSlots</td><td align="center">array</td><td>Kart okuyucu slotları</td></tr><tr><td>AllowDismissCardRead</td><td align="center">boolean</td><td>Kart okuma iptal edilebilir mi. Default: <code>true</code></td></tr><tr><td>CardReadTimeout</td><td align="center">int</td><td>Kart okuma timeout süresi (saniye). Default: <code>60</code></td></tr><tr><td>SendResponseBeforePrint</td><td align="center">boolean</td><td>Yazdırmadan önce cevap dönsün mü. Default: <code>true</code></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation">ReceiptInformation</a></td><td align="center">object</td><td>Fiş bilgileri ve yazdırma ayarları</td></tr></tbody></table>

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "SaleNumber": "abc123def",
        "CancelReason": "Müşteri vazgeçti",
        "SendResponseBeforePrint": true
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 11,
        "TransactionDate": "2026-02-19T08:42:49.683219"
    },
    "Data": {
        "Id": 204167,
        "SaleNumber": "abc123def",
        "StatusId": 3,
        "AddedPayments": [],
        "FinancialDocuments": []
    }
}
```


# GetCancellationResult - İptal Sonucunu Sorgula

Başlatılan iptal işleminin sonucunu sorgulayan servistir. İptal sürecinin devam edip etmediğini kontrol eder.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/GetCancellationResult">https://192.168.85.67:4567/GetCancellationResult</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/GetCancellationResult">http://192.168.85.67:4568/GetCancellationResult</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}
{% endtabs %}

{% hint style="info" %}
GetCancellationResult yalnızca **REST** üzerinden kullanılabilir. İptal sürecinin tamamlanıp tamamlanmadığını kontrol eder; süreç devam ediyorsa `OngoingCancellation` hatası döner.
{% endhint %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

<table><thead><tr><th width="214">Anahtar</th><th width="123.75390625" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">integer</td><td>Satış id'si. <strong>Id, SaleNumber veya OrderNo'dan biri kullanılmalıdır.</strong></td></tr><tr><td>SaleNumber <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Satış numarası</td></tr><tr><td>OrderNo <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Sipariş numarası</td></tr></tbody></table>

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "SaleNumber": "abc123def"
    }
}
```

## Örnek Cevap (İptal Tamamlanmış)

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 12,
        "TransactionDate": "2026-02-19T08:45:12.123456"
    },
    "Data": {
        "Id": 204167,
        "SaleNumber": "abc123def",
        "StatusId": 5,
        "AddedPayments": [],
        "FinancialDocuments": []
    }
}
```

## Örnek Cevap (İptal Devam Ediyor)

```json
{
    "HasError": true,
    "ErrorCode": "OngoingCancellation",
    "Message": "İptal işlemi devam ediyor.",
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 12,
        "TransactionDate": "2026-02-19T08:45:12.123456"
    },
    "Data": null
}
```


# PartialReturnForCollectionInvoice - Tahsilat Faturası Kısmi İade

Tahsilat faturası satışındaki faturaların iadesini başlatan servistir. RelatedSaleId ile ilişkili satışa bağlanır.

Daha önce `CollectionInvoice` (Fatura Tahsilatı) yöntemiyle gerçekleştirilmiş bir işlemin kısmi iadesini sağlar.\
İlgili satışın `RelatedSaleId` alanı ile belirtilmesi zorunludur.

{% hint style="info" %}
**IntegrationSaleType:** `9`\
**RequestedMethod:** `C`
{% endhint %}

***

## Kullanım

Cloud ve UniCloud entegrasyonlarında bu method, [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest) servisinin `Request` alanı içerisinde gönderilir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/PartialReturnForCollectionInvoice">https://192.168.85.67:4567/PartialReturnForCollectionInvoice</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/PartialReturnForCollectionInvoice">http://192.168.85.67:4568/PartialReturnForCollectionInvoice</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}

<table><thead><tr><th width="269">Tür</th><th>Action</th></tr></thead><tbody><tr><td>Intent Filter</td><td>pavopay.intent.action.partial.return.for.collection.invoice</td></tr><tr><td>Intent Result Filter</td><td>pavopay.intent.action.partial.return.for.collection.invoice.result</td></tr></tbody></table>

**Manifest Tanımı**

```xml
<activity android:name=".ResultActivity">
    <intent-filter>
        <action android:name="pavopay.intent.action.partial.return.for.collection.invoice.result" />
        <category android:name="android.intent.category.DEFAULT" />
    </intent-filter>
</activity>
```

{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

| Anahtar                                                                                                 | Tip          | Açıklama                                                                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RelatedSaleId <mark style="color:$danger;">**\***</mark>                                                | int          | İade edilecek **tahsilat faturası satışının** ID'si. Sayıya çevrilemezse istek reddedilir (hata 163).                                                                                                               |
| SelectedInvoiceItemIds <mark style="color:$danger;">**\***</mark>                                       | array of int | İade edilecek fatura kalemlerinin ID'leri. En az bir kalem gönderilmelidir; kalemler ilişkili satışın iade edilebilir kalemlerinden olmalıdır.                                                                      |
| TotalPriceAmount <mark style="color:$danger;">**\***</mark>                                             | double       | Toplam iade tutarı. Seçilen kalemlerin iade edilebilir tutarları toplamına **eşit** olmalıdır (hata 200). 0 veya negatif gönderilemez (hata 24).                                                                    |
| RefererApp <mark style="color:$danger;">**\***</mark>                                                   | string       | İsteği gönderen uygulamanın adı. Boş olamaz.                                                                                                                                                                        |
| RefererAppVersion <mark style="color:$danger;">**\***</mark>                                            | string       | İsteği gönderen uygulamanın versiyonu. Boş olamaz.                                                                                                                                                                  |
| [PaymentInformations](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/paymentinformations) | array        | İadenin hangi ödeme aracından yapılacağı. Gönderilmezse ödeme aracı POS ekranından seçilir. Tutarların toplamı `TotalPriceAmount` ile eşleşmelidir (hata 69). Alanları için bkz. [İade ödemeleri](#iade-odemeleri). |
| [ExternalPayments](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/externalpayments)       | array        | Harici ödeme bilgileri. `PaymentInformations` ile birlikte gönderildiğinde ikisinin toplamı `TotalPriceAmount` ile eşleşmelidir (hata 69).                                                                          |
| ReturnReason                                                                                            | string       | İade nedeni. Belgeye iade açıklaması olarak yazılır.                                                                                                                                                                |
| OrderNo                                                                                                 | string       | İade işlemi için sipariş numarası.                                                                                                                                                                                  |
| [AdditionalInfo](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/additionalinfo)           | array        | Ek bilgiler (Key-Value çiftleri).                                                                                                                                                                                   |
| [ReceiptInformation](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation)   | object       | Fiş yazdırma ve görüntüleme ayarları.                                                                                                                                                                               |
| SendEMailNotification / SendPhoneNotification                                                           | bool         | e-Belge iletim usulü. `true` gönderildiğinde `NotificationEMail` / `NotificationPhone` alanı geçerli olmalıdır.                                                                                                     |
| SelectedSlots                                                                                           | array        | Kart okuma slotları. Değerler: `rf`, `icc`, `magneticStripe`, `qr`, `manual`.                                                                                                                                       |
| AllowDismissCardRead                                                                                    | bool         | Kart okuma ekranında "Vazgeç" butonu gösterilsin mi. Varsayılan: `true`                                                                                                                                             |
| CardReadTimeout                                                                                         | int          | Kart okuma için beklenecek süre (saniye). Varsayılan: `60`                                                                                                                                                          |
| ShowCreditCardMenu                                                                                      | bool         | Kredi kartı menüsü gösterilsin mi. Varsayılan: `true`                                                                                                                                                               |
| SkipAmountCash                                                                                          | bool         | Nakit iade onay ekranı atlansın mı.                                                                                                                                                                                 |
| InstallmentCount                                                                                        | int          | Taksit sayısı.                                                                                                                                                                                                      |
| CancelPaymentLater                                                                                      | bool         | Ödeme iptalini sonraya bırak. Varsayılan: `true`                                                                                                                                                                    |
| TryAgainOnPaymentFailure                                                                                | bool         | Ödeme hatasında tekrar deneme sunulsun mu.                                                                                                                                                                          |
| ReferOtherMediatorsToRetryPayment                                                                       | bool         | Hata durumunda diğer ödeme araçları gösterilsin mi. Varsayılan: `true`                                                                                                                                              |
| SendResponseBeforePrint                                                                                 | bool         | Yanıt, fiş yazdırılmadan önce dönsün mü. Varsayılan: `true`                                                                                                                                                         |
| ReturnUrl                                                                                               | string       | İşlem sonunda dönülecek URL adresi.                                                                                                                                                                                 |
| PaymentLinkId                                                                                           | string       | Cloud/UniCloud entegrasyonunda ödeme talebi kimliği.                                                                                                                                                                |

{% hint style="info" %}
Bu serviste `CustomerParty` gönderilse bile **yok sayılır**; belgede ilişkili satışın müşteri bilgisi kullanılır.
{% endhint %}

***

## Kurallar

* **Fatura kalemi ID'leri.** `SelectedInvoiceItemIds` değerleri, tahsilat faturası satışının kalem ID'leridir. Bu ID'leri ve kalemlerin iade edilebilir tutarlarını [GetSaleResult](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/getsaleresult-satis-sorgula) ya da [GetMerchantSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/getmerchantsale-isyeri-satisini-sorgula) yanıtındaki `AddedSaleItems` listesinden (`Id`, `ReturnableAmount`) alabilirsiniz. Listede olmayan ya da iade edilebilir tutarı kalmamış bir kalem gönderilirse istek reddedilir.
* **Kısmi tutar iadesi yapılamaz.** Seçilen her fatura **tam tutarıyla** iade edilir. `TotalPriceAmount`, seçilen kalemlerin iade edilebilir tutarları toplamına birebir eşit olmalıdır.
* **İlişkili satış entegrasyondan yapılmış olmalıdır.** POS ekranından elle yapılmış bir tahsilat satışının entegrasyon üzerinden iadesi için `EnableExternalSaleCancellation` parametresi aktif olmalıdır (hata 2).
* **e-Faturalı tahsilat satışları** bu servisle iade edilemez (hata 170).
* İstek, ilişkili satışı merkezden sorguladığı için **internet bağlantısı gereklidir** (hata 151).

***

## İade Ödemeleri

`PaymentInformations` içindeki her satırda, iadenin **eşlenikli** mi (orijinal ödemeye bağlı) yoksa **eşleniksiz** mi yapılacağı `IsVoid` alanıyla belirtilir. Bu alan bu serviste **zorunludur**; gönderilmezse ya da bool dışında bir değer gönderilirse istek 168 hatasıyla reddedilir.

| Anahtar                                             | Tip    | Açıklama                                                                                                            |
| --------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------- |
| Mediator <mark style="color:$danger;">**\***</mark> | int    | Ödeme aracısı. Terminalde tanımlı olmalıdır (hata 60).                                                              |
| Amount <mark style="color:$danger;">**\***</mark>   | double | İade tutarı.                                                                                                        |
| IsVoid <mark style="color:$danger;">**\***</mark>   | bool   | `true` → eşlenikli iade (orijinal ödemeye bağlı), `false` → eşleniksiz iade. **Zorunlu** (hata 168).                |
| RelatedPaymentId                                    | int    | İade edilecek orijinal ödemenin ID'si. `IsVoid = true` ise **zorunludur**; `false` ise gönderilse bile yok sayılır. |
| ByPassMediatorScreen                                | bool   | Ödeme aracı seçim ekranı atlansın mı. Varsayılan: `false`. Bool dışında değer gönderilemez (hata 248).              |
| Brand                                               | int    | Ödeme sağlayıcı markası. Gönderilirse ödeme aracısına bağlı bir marka olmalıdır (hata 61).                          |

**`IsVoid = true` (eşlenikli iade) için doğrulamalar**

* `RelatedPaymentId`, iade edilen satışın ödemelerinden biri olmalıdır (hata 165).
* Gönderilen `Mediator`, o ödemenin yapıldığı ödeme aracısıyla aynı olmalıdır (hata 60).
* Ödeme aracısının eşlenikli iade tanımı bulunmalıdır (hata 67) ve tutar aracının limitini aşmamalıdır (hata 68).
* Tutar, o ödemenin kalan iade edilebilir tutarını (`remainingVoidableAmount`) aşamaz (hata 169).
* Aynı `RelatedPaymentId` için birden fazla satır gönderilemez (hata 171).

**`IsVoid = false` (eşleniksiz iade) için doğrulamalar**

* Ödeme aracısının eşleniksiz iade tanımı bulunmalıdır (hata 67) ve tutar aracının limitini aşmamalıdır (hata 68).

***

## Örnek İstek

Aşağıdaki örnek, `1541037` numaralı tahsilat satışının üç faturasını da (toplam 250,00 TL) iade eder. İade, satışın iki ayrı ödemesine **eşlenikli** olarak bağlanmıştır: her ödeme satırı `IsVoid: true` ve kendi `RelatedPaymentId` değeriyle gönderilir, tutarlarının toplamı `TotalPriceAmount` ile eşittir.

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{serialNo}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "RefererApp": "Fatura Tahsilatı",
        "RefererAppVersion": "1.0.0",
        "RelatedSaleId": 1541037,
        "TotalPriceAmount": 250,
        "SelectedInvoiceItemIds": [
            2007921,
            2007922,
            2007923
        ],
        "ReturnReason": "Satış iptali - tüm faturalar",
        "SendResponseBeforePrint": true,
        "PaymentInformations": [
            {
                "Mediator": 1,
                "Amount": 150.00,
                "IsVoid": true,
                "RelatedPaymentId": 1649150
            },
            {
                "Mediator": 1,
                "Amount": 100.00,
                "IsVoid": true,
                "RelatedPaymentId": 1649151
            }
        ]
    }
  }
}
```

***

## Örnek Cevap

Yanıttaki `Data`, oluşan iade satışıdır. `TypeId` **10** (Tahsilat Faturası İadesi) olarak döner. Satış, yanıt üretildiği anda `StatusId` **4** (Döküman bekleniyor) durumundadır; belge oluşturma arka planda tamamlanır. Güncel durumu [GetSaleResult](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/getsaleresult-satis-sorgula) ile sorgulayabilirsiniz. Durum kodları için bkz. [Sale Status](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/bilgilendirme/referans-bilgiler#sale-status).

{% hint style="warning" %}
Tahsilat faturası iadesinde `AddedSaleItems` ve ondan hesaplanan `Taxes` alanları yanıtta **boş döner**. İade kalemleri satışa ve belgeye yazılır, yanıta konulmaz. İade edilen faturaları isteğinizde gönderdiğiniz `SelectedInvoiceItemIds` değerleriyle takip edin.
{% endhint %}

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 13,
        "TransactionDate": "2026-02-19T09:10:22.123456"
    },
    "Data": {
        "Id": 1541248,
        "SaleNumber": "9K2M4XQTVD",
        "TypeId": 10,
        "StatusId": 4,
        "SaleDate": "2026-02-19T09:10:21.884210",
        "RelatedSaleId": 1541037,
        "GrossPrice": 250.0,
        "TotalPrice": 250.0,
        "TotalVATAmount": 0.0,
        "CurrencyCode": "TRY",
        "ExchangeRate": 1.0,
        "MerchantId": 2688,
        "TerminalId": 14632,
        "TerminalSerialNo": "PAV960000079",
        "ApplicationId": 62,
        "RefererApp": "Fatura Tahsilatı",
        "RefererAppVersion": "1.0.0",
        "CancelReason": "Satış iptali - tüm faturalar",
        "AddedSaleItems": [],
        "AddedPayments": [
            {
                "Id": 1649402,
                "SaleId": 1541248,
                "StatusId": 2,
                "MerchantId": 2688,
                "PaymentAmount": 150.0,
                "PaymentTypeId": 1,
                "PaymentMediatorId": 1,
                "RelatedPaymentId": 1649150,
                "OperationTypeId": 2,
                "IsExternal": false,
                "CurrencyCode": "TRY",
                "ConvertedTotal": 150.0
            },
            {
                "Id": 1649403,
                "SaleId": 1541248,
                "StatusId": 2,
                "MerchantId": 2688,
                "PaymentAmount": 100.0,
                "PaymentTypeId": 1,
                "PaymentMediatorId": 1,
                "RelatedPaymentId": 1649151,
                "OperationTypeId": 2,
                "IsExternal": false,
                "CurrencyCode": "TRY",
                "ConvertedTotal": 100.0
            }
        ],
        "Taxes": []
    }
}
```


# CheckPendingSale - Askıdaki Satışı Kontrol Et

Askıdaki satışın durumunu sorgulayan servistir. Kalan ödeme tutarını hesaplayarak döner.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/CheckPendingSale">https://192.168.85.67:4567/CheckPendingSale</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/CheckPendingSale">http://192.168.85.67:4568/CheckPendingSale</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}

<table><thead><tr><th width="269">Tür</th><th>Action</th></tr></thead><tbody><tr><td>Intent Filter</td><td>pavopay.intent.action.check.pending.sale</td></tr><tr><td>Intent Result Filter</td><td>pavopay.intent.action.check.pending.sale.result</td></tr></tbody></table>

**Manifest Tanımı**

```xml
<activity android:name=".ResultActivity">
    <intent-filter>
        <action android:name="pavopay.intent.action.check.pending.sale.result" />
        <category android:name="android.intent.category.DEFAULT" />
    </intent-filter>
</activity>
```

{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

<table><thead><tr><th width="214">Anahtar</th><th width="123.75390625" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>SaleNumber <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Satış numarası. <strong>SaleNumber veya OrderNo'dan biri kullanılmalıdır.</strong></td></tr><tr><td>OrderNo <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Sipariş numarası</td></tr></tbody></table>

{% hint style="info" %}
Bu servis yalnızca cihazda yerel olarak kayıtlı satışları sorgular. Satışın entegrasyon tarafından oluşturulmuş olması gerekir (`refererApp` kontrolü yapılır). Dönen cevapta `remainingPaymentAmount` alanı kalan ödeme tutarını gösterir.
{% endhint %}

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "SaleNumber": "abc123def"
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 14,
        "TransactionDate": "2026-02-19T09:15:33.123456"
    },
    "Data": {
        "Id": 0,
        "SaleNumber": "abc123def",
        "TotalPrice": 150.00,
        "RemainingPaymentAmount": 50.00,
        "StatusId": 1,
        "AddedPayments": [],
        "SaleItems": []
    }
}
```


# ListPendingSaleWithDetail - Askıdaki Satışları Listele

Cihazda askıda bekleyen tüm satışları listeleyen servistir. Herhangi bir parametre gerektirmez.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/ListPendingSaleWithDetail">https://192.168.85.67:4567/ListPendingSaleWithDetail</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/ListPendingSaleWithDetail">http://192.168.85.67:4568/ListPendingSaleWithDetail</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}

<table><thead><tr><th width="269">Tür</th><th>Action</th></tr></thead><tbody><tr><td>Intent Filter</td><td>pavopay.intent.action.list.pending.sale.with.detail</td></tr><tr><td>Intent Result Filter</td><td>pavopay.intent.action.list.pending.sale.with.detail.result</td></tr></tbody></table>

**Manifest Tanımı**

```xml
<activity android:name=".ResultActivity">
    <intent-filter>
        <action android:name="pavopay.intent.action.list.pending.sale.with.detail.result" />
        <category android:name="android.intent.category.DEFAULT" />
    </intent-filter>
</activity>
```

{% endtab %}
{% endtabs %}

{% hint style="info" %}
Bu servis herhangi bir Sale parametresi gerektirmez. Cihazda yerel veritabanında askıda bekleyen tüm satışları döner. Askıda satış bulunamazsa `NoPendingSales` hatası döner.
{% endhint %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr></tbody></table>

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 15,
        "TransactionDate": "2026-02-19T09:20:44.123456"
    },
    "Data": {
        "Sales": [
            {
                "Id": 204100,
                "SaleNumber": "SALE-001",
                "TotalPrice": 250.00,
                "StatusId": 1,
                "AddedPayments": [],
                "SaleItems": []
            },
            {
                "Id": 204101,
                "SaleNumber": "SALE-002",
                "TotalPrice": 180.50,
                "StatusId": 1,
                "AddedPayments": [],
                "SaleItems": []
            }
        ],
        "SalesCount": 2
    }
}
```

## Örnek Cevap (Askıda Satış Yok)

```json
{
    "HasError": true,
    "ErrorCode": "NoPendingSales",
    "Message": "Cihazda askıda bekleyen satış bulunamadı.",
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 15,
        "TransactionDate": "2026-02-19T09:20:44.123456"
    },
    "Data": null
}
```


# PrintOutPaymentTransaction - Ödeme İşlemi Nüshasını Yazdır

Ödeme işleminin ek nüshasını yazdıran servistir. TechPOS aracılığıyla saleReference ile ödeme bilgilerine erişir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/PrintOutPaymentTransaction">https://192.168.85.67:4567/PrintOutPaymentTransaction</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/PrintOutPaymentTransaction">http://192.168.85.67:4568/PrintOutPaymentTransaction</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}
{% endtabs %}

{% hint style="info" %}
PrintOutPaymentTransaction yalnızca **REST** üzerinden kullanılabilir. TechPOS mediator üzerinden ödeme referansıyla işlem bilgilerine erişir ve yazdırır.
{% endhint %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#printoutpaymenttransaction">PrintOutPaymentTransaction</a></td><td>object</td><td></td></tr></tbody></table>

## PrintOutPaymentTransaction

<table><thead><tr><th width="214">Anahtar</th><th width="123.75390625" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>AdditionalInfo <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">object</td><td>Yazdırma ayarları ve ödeme referansı bilgilerini içerir</td></tr></tbody></table>

### AdditionalInfo

<table><thead><tr><th width="214">Anahtar</th><th width="123.75390625" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>saleReference <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Ödeme referans numarası (mediatorPaymentReference). <strong>Zorunlu alandır.</strong></td></tr><tr><td>print</td><td align="center">boolean</td><td>Yazdırma aktif mi. Default: <code>true</code></td></tr><tr><td>receiptImage</td><td align="center">boolean</td><td>Fiş görseli dönsün mü. Default: <code>false</code></td></tr><tr><td>receiptWidth</td><td align="center">string</td><td>Fiş genişliği. Değerler: <code>"58mm"</code>, <code>"80mm"</code>. Default: <code>"58mm"</code></td></tr><tr><td>printCustomerCopy</td><td align="center">boolean</td><td>Müşteri nüshası yazdırılsın mı. Default: <code>true</code></td></tr><tr><td>printMerchantCopy</td><td align="center">boolean</td><td>İşyeri nüshası yazdırılsın mı. Default: <code>true</code></td></tr></tbody></table>

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "PrintOutPaymentTransaction": {
        "AdditionalInfo": {
            "saleReference": "REF-2026-001234",
            "print": true,
            "receiptImage": true,
            "receiptWidth": "58mm",
            "printCustomerCopy": true,
            "printMerchantCopy": false
        }
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 16,
        "TransactionDate": "2026-02-19T09:25:55.123456"
    },
    "Data": {
        "Bilgi": "Ek Nüsha"
    }
}
```


# CreateReport - Rapor Oluştur

X Raporu, Z Raporu veya X Fark Raporu oluşturan servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/CreateReport">https://192.168.85.67:4567/CreateReport</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/CreateReport">http://192.168.85.67:4568/CreateReport</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}

<table><thead><tr><th width="269">Tür</th><th>Action</th></tr></thead><tbody><tr><td>Intent Filter</td><td>pavopay.intent.action.create.report</td></tr><tr><td>Intent Result Filter</td><td>pavopay.intent.action.create.report.result</td></tr></tbody></table>

**Manifest Tanımı**

```xml
<activity android:name=".ResultActivity">
    <intent-filter>
        <action android:name="pavopay.intent.action.create.report.result" />
        <category android:name="android.intent.category.DEFAULT" />
    </intent-filter>
</activity>
```

{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#reporttype">ReportType</a></td><td>string</td><td>Oluşturulacak rapor tipi</td></tr></tbody></table>

## ReportType

| Değer         | Açıklama                                              |
| ------------- | ----------------------------------------------------- |
| `XReport`     | X Raporu — Gün içi özet rapor (gün sonu kapatılmaz)   |
| `ZReport`     | Z Raporu — Gün sonu özet rapor (gün sonu kapatılır)   |
| `XDiffReport` | X Fark Raporu — Son Z Raporundan itibaren fark raporu |

{% hint style="danger" %}
Geçersiz bir `ReportType` değeri gönderilirse `InvalidReportType` hatası döner.
{% endhint %}

## Örnek İstek — X Raporu

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "ReportType": "XReport"
}
```

## Örnek İstek — Z Raporu

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "ReportType": "ZReport"
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 17,
        "TransactionDate": "2026-02-19T09:30:11.123456"
    },
    "Data": null
}
```


# PrintReport - Rapor Yazdır

Daha önce oluşturulmuş bir raporu yazdıran servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/PrintReport">https://192.168.85.67:4567/PrintReport</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/PrintReport">http://192.168.85.67:4568/PrintReport</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Rapor yazdırma isteği</td><td><code>pavopay.intent.action.print.report</code></td></tr><tr><td>Cevap</td><td>Rapor yazdırma yanıtı</td><td><code>pavopay.intent.action.print.report.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.print.report.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `print.report.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td>ReportId*</td><td>int</td><td>Yazdırılacak raporun ID'si. <strong>Zorunlu</strong>. 0'dan büyük olmalıdır.</td></tr><tr><td>PrepareImage</td><td>boolean</td><td>Rapor görselinin base64 formatında hazırlanıp hazırlanmayacağı. Varsayılan: <code>false</code></td></tr><tr><td>ReceiptWidth</td><td>string</td><td>Fiş genişliği. Geçerli değerler: '58mm' veya '80mm'. Varsayılan: <code>58mm</code></td></tr></tbody></table>

{% hint style="info" %}
`ReportId`, daha önce **CreateReport** veya **CreateReportWithSummaries** methodu ile oluşturulmuş raporun Batch ID'sidir. **ListReports** methodu ile mevcut raporların ID'leri listelenebilir.
{% endhint %}

{% hint style="danger" %}
Sorgulanan rapor terminale ait değilse `ReportNotBelongsToTerminal` hatası döner.\
Rapor bulunamadıysa `ReportNotFound` hatası döner.\
Geçersiz bir `ReportId` değeri gönderilirse `InvalidReportId` hatası döner.
{% endhint %}

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "ReportId": 12345,
    "PrepareImage": false,
    "ReceiptWidth": "58mm"
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 17,
        "TransactionDate": "2026-02-19T09:30:11.123456"
    },
    "Data": null
}
```


# ListReports - Raporları Listele

Belirli bir tarih aralığında oluşturulmuş raporları listeleyen servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/ListReports">https://192.168.85.67:4567/ListReports</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/ListReports">http://192.168.85.67:4568/ListReports</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Rapor listeleme isteği</td><td><code>pavopay.intent.action.list.reports</code></td></tr><tr><td>Cevap</td><td>Rapor listeleme yanıtı</td><td><code>pavopay.intent.action.list.reports.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.list.reports.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `list.reports.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td>StartDate*</td><td>string</td><td>Tarih aralığı başlangıç tarihi. <strong>Zorunlu</strong>. ISO 8601 formatında (YYYY-MM-DD). Gelecek tarih olamaz.</td></tr><tr><td>EndDate*</td><td>string</td><td>Tarih aralığı bitiş tarihi. <strong>Zorunlu</strong>. ISO 8601 formatında (YYYY-MM-DD). StartDate'den sonra olmalı, gelecek tarih olamaz.</td></tr><tr><td><a href="#reporttype">ReportType</a></td><td>string</td><td>Opsiyonel. Filtrelenecek rapor tipi.</td></tr></tbody></table>

{% hint style="danger" %}
Girilen tarih aralığı **maksimum 31 günü** aşamaz.\
Başlangıç tarihi bitiş tarihinden büyük olamaz.\
Geçersiz bir `ReportType` değeri gönderilirse `InvalidReportType` hatası döner.
{% endhint %}

## ReportType

| Değer   | Açıklama                                              |
| ------- | ----------------------------------------------------- |
| `X`     | X Raporu — Gün içi özet rapor (fark raporu hariç)     |
| `Xfark` | X Fark Raporu — Son Z Raporundan itibaren fark raporu |
| `T`     | Terminal Satış Raporu                                 |
| `Z`     | Z Raporu — Gün sonu özet rapor                        |

{% hint style="info" %}
`ReportType` parametresi gönderilmezse tüm rapor türleri (X, Xfark, T, Z) listelenir.
{% endhint %}

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "StartDate": "2026-04-01",
    "EndDate": "2026-04-13",
    "ReportType": "Z"
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 17,
        "TransactionDate": "2026-04-13T10:15:30.123456"
    },
    "Data": {
        "Reports": [
            {
                "BatchId": 12345,
                "BatchType": "Z",
                "DifferenceIndicator": "N",
                "ZReportNo": 42,
                "TotalPaymentCount": 15,
                "TotalPaymentAmount": 3250.50,
                "TotalCancelledCount": 2,
                "TotalCancelledAmount": 155.00,
                "MinumumPaymentDate": "2026-04-01T08:30:00.000000",
                "MaximumPaymentDate": "2026-04-01T22:15:00.000000",
                "CreateDate": "2026-04-01T23:00:00.000000",
                "CreateUserId": 1
            },
            {
                "BatchId": 12346,
                "BatchType": "Z",
                "DifferenceIndicator": "N",
                "ZReportNo": 43,
                "TotalPaymentCount": 22,
                "TotalPaymentAmount": 5120.00,
                "TotalCancelledCount": 0,
                "TotalCancelledAmount": 0.00,
                "MinumumPaymentDate": "2026-04-02T09:00:00.000000",
                "MaximumPaymentDate": "2026-04-02T21:45:00.000000",
                "CreateDate": "2026-04-02T23:00:00.000000",
                "CreateUserId": 1
            }
        ]
    }
}
```

## Cevap Alanları — Reports

| Anahtar              | Tip    | Açıklama                              |
| -------------------- | ------ | ------------------------------------- |
| BatchId              | int    | Raporun benzersiz ID'si               |
| BatchType            | string | Rapor türü (`X`, `T`, `Z`)            |
| DifferenceIndicator  | string | Fark raporu göstergesi (`Y` veya `N`) |
| ZReportNo            | int    | Z raporu numarası                     |
| TotalPaymentCount    | int    | Toplam ödeme sayısı                   |
| TotalPaymentAmount   | double | Toplam ödeme tutarı                   |
| TotalCancelledCount  | int    | Toplam iptal edilen ödeme sayısı      |
| TotalCancelledAmount | double | Toplam iptal edilen ödeme tutarı      |
| MinumumPaymentDate   | string | En erken ödeme tarihi (ISO 8601)      |
| MaximumPaymentDate   | string | En geç ödeme tarihi (ISO 8601)        |
| CreateDate           | string | Raporun oluşturulma tarihi (ISO 8601) |
| CreateUserId         | int    | Raporu oluşturan kullanıcı ID'si      |


# GetReportSummaries - Rapor Özetlerini Al

Belirli bir raporun özet bilgilerini (ödeme, KDV, belge ve ürün özetleri) döndüren servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/GetReportSummaries">https://192.168.85.67:4567/GetReportSummaries</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/GetReportSummaries">http://192.168.85.67:4568/GetReportSummaries</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Rapor özeti alma isteği</td><td><code>pavopay.intent.action.get.report.summaries</code></td></tr><tr><td>Cevap</td><td>Rapor özeti alma yanıtı</td><td><code>pavopay.intent.action.get.report.summaries.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.get.report.summaries.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `get.report.summaries.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td>ReportId*</td><td>int</td><td>Özeti alınacak raporun ID'si. <strong>Zorunlu</strong>. 0'dan büyük olmalıdır.</td></tr></tbody></table>

{% hint style="info" %}
`ReportId`, daha önce **CreateReport** veya **CreateReportWithSummaries** methodu ile oluşturulmuş raporun Batch ID'sidir. **ListReports** methodu ile mevcut raporların ID'leri listelenebilir.
{% endhint %}

{% hint style="danger" %}
Sorgulanan rapor terminale ait değilse `ReportNotBelongsToTerminal` hatası döner.\
Rapor bulunamadıysa `ReportNotFound` hatası döner.\
Geçersiz bir `ReportId` değeri gönderilirse `InvalidReportId` hatası döner.
{% endhint %}

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "ReportId": 12345
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 17,
        "TransactionDate": "2026-04-13T10:15:30.123456"
    },
    "Data": {
        "Batches": [
            {
                "BatchId": 12345,
                "BatchType": "X",
                "DifferenceIndicator": "N",
                "TotalPaymentCount": 15,
                "TotalPaymentAmount": 3250.50,
                "TotalCancelledCount": 2,
                "TotalCancelledAmount": 155.00,
                "MinumumPaymentDate": "2026-04-13T08:30:00.000000",
                "MaximumPaymentDate": "2026-04-13T14:15:00.000000",
                "PaymentSummary": [
                    {
                        "PaymentType": "Nakit (TL)",
                        "PaymentCount": 10,
                        "PaymentSum": 2100.50,
                        "CancelCount": 1,
                        "CancelSum": 100.00,
                        "PaymentTotal": 2000.50
                    },
                    {
                        "PaymentType": "Kredi Kartı",
                        "PaymentCount": 5,
                        "PaymentSum": 1150.00,
                        "CancelCount": 1,
                        "CancelSum": 55.00,
                        "PaymentTotal": 1095.00
                    }
                ],
                "VATSummary": [
                    {
                        "VATType": "KDV %10",
                        "BaseAmount": 1500.00,
                        "TaxAmount": 150.00
                    },
                    {
                        "VATType": "KDV %20",
                        "BaseAmount": 1750.50,
                        "TaxAmount": 350.10
                    }
                ],
                "DocumentSummary": [
                    {
                        "DocumentType": "Satış",
                        "DocumentCount": 13,
                        "DocumentAmount": 3095.50
                    },
                    {
                        "DocumentType": "İade",
                        "DocumentCount": 2,
                        "DocumentAmount": 155.00
                    }
                ],
                "ProductSummary": [
                    {
                        "ProductName": "Ürün A",
                        "Quantity": 25,
                        "TotalAmount": 1250.00
                    }
                ]
            }
        ]
    }
}
```

## Cevap Alanları — Batches

| Anahtar              | Tip    | Açıklama                              |
| -------------------- | ------ | ------------------------------------- |
| BatchId              | int    | Raporun benzersiz ID'si               |
| BatchType            | string | Rapor türü (`X`, `T`, `Z`)            |
| DifferenceIndicator  | string | Fark raporu göstergesi (`Y` veya `N`) |
| TotalPaymentCount    | int    | Toplam ödeme sayısı                   |
| TotalPaymentAmount   | double | Toplam ödeme tutarı                   |
| TotalCancelledCount  | int    | Toplam iptal edilen ödeme sayısı      |
| TotalCancelledAmount | double | Toplam iptal edilen ödeme tutarı      |
| MinumumPaymentDate   | string | En erken ödeme tarihi (ISO 8601)      |
| MaximumPaymentDate   | string | En geç ödeme tarihi (ISO 8601)        |
| PaymentSummary       | array  | Ödeme türlerine göre özet bilgiler    |
| VATSummary           | array  | KDV gruplarına göre özet bilgiler     |
| DocumentSummary      | array  | Belge türlerine göre özet bilgiler    |
| ProductSummary       | array  | Ürün bazlı özet bilgiler (varsa)      |


# CreateReportWithSummaries - Rapor Oluştur ve Özetlerini Al

Rapor oluşturup özet bilgilerini (ödeme, KDV, belge ve ürün özetleri) döndüren servistir.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/CreateReportWithSummaries">https://192.168.85.67:4567/CreateReportWithSummaries</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/CreateReportWithSummaries">http://192.168.85.67:4568/CreateReportWithSummaries</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}
**Intent Aksiyonları**

<table><thead><tr><th width="82.37890625">Tür</th><th width="215.35546875">Açıklama</th><th>Aksiyon</th></tr></thead><tbody><tr><td>İstek</td><td>Özet ile rapor oluşturma isteği</td><td><code>pavopay.intent.action.create.report.with.summaries</code></td></tr><tr><td>Cevap</td><td>Özet ile rapor oluşturma yanıtı</td><td><code>pavopay.intent.action.create.report.with.summaries.result</code></td></tr></tbody></table>

***

**AndroidManifest.xml Yapılandırması**

Cevap olarak dönecek olan **Intent** mesajını dinleyebilmek için,\
projenizde `AndroidManifest.xml` dosyasına aşağıdaki `intent-filter` tanımını eklemeniz gerekir

```xml
<intent-filter>
    <action android:name="pavopay.intent.action.create.report.with.summaries.result" />
    <category android:name="android.intent.category.DEFAULT" />
    <data android:mimeType="application/json" />
</intent-filter>
```

***

Bu yapı sayesinde uygulamanız `create.report.with.summaries.result` cevabını JSON formatında dinleyebilir.
{% endtab %}
{% endtabs %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#reporttype">ReportType</a>*</td><td>string</td><td>Oluşturulacak rapor tipi. <strong>Zorunlu</strong>.</td></tr></tbody></table>

## ReportType

| Değer   | Açıklama                                                                                                   |
| ------- | ---------------------------------------------------------------------------------------------------------- |
| `X`     | X Raporu — Gün içi özet rapor. Hem X hem de X Fark raporu oluşturulur ve ikisinin özetleri birlikte döner. |
| `Xfark` | X Fark Raporu — Son Z Raporundan itibaren fark raporu oluşturur.                                           |
| `T`     | Terminal Satış Raporu — Terminale ait tüm kullanıcıların satış özet raporu.                                |

{% hint style="info" %}
`ReportType` olarak `X` gönderildiğinde, hem **X Raporu** hem de **X Fark Raporu** oluşturulur. Bu durumda cevaptaki `Batches` dizisi birden fazla eleman içerebilir.
{% endhint %}

{% hint style="danger" %}
Geçersiz bir `ReportType` değeri gönderilirse `InvalidReportType` hatası döner.\
Raporlanacak satış bulunamazsa `ReportError` hatası döner.
{% endhint %}

## Örnek İstek — X Raporu

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "ReportType": "X"
}
```

## Örnek İstek — Terminal Raporu

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "ReportType": "T"
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 17,
        "TransactionDate": "2026-04-13T10:15:30.123456"
    },
    "Data": {
        "Batches": [
            {
                "BatchId": 12350,
                "BatchType": "X",
                "DifferenceIndicator": "N",
                "TotalPaymentCount": 8,
                "TotalPaymentAmount": 1520.00,
                "TotalCancelledCount": 1,
                "TotalCancelledAmount": 75.00,
                "MinumumPaymentDate": "2026-04-13T08:30:00.000000",
                "MaximumPaymentDate": "2026-04-13T14:15:00.000000",
                "PaymentSummary": [
                    {
                        "PaymentType": "Nakit (TL)",
                        "PaymentCount": 5,
                        "PaymentSum": 920.00,
                        "CancelCount": 1,
                        "CancelSum": 75.00,
                        "PaymentTotal": 845.00
                    },
                    {
                        "PaymentType": "Kredi Kartı",
                        "PaymentCount": 3,
                        "PaymentSum": 600.00,
                        "CancelCount": 0,
                        "CancelSum": 0.00,
                        "PaymentTotal": 600.00
                    }
                ],
                "VATSummary": [
                    {
                        "VATType": "KDV %10",
                        "BaseAmount": 700.00,
                        "TaxAmount": 70.00
                    },
                    {
                        "VATType": "KDV %20",
                        "BaseAmount": 820.00,
                        "TaxAmount": 164.00
                    }
                ],
                "DocumentSummary": [
                    {
                        "DocumentType": "Satış",
                        "DocumentCount": 7,
                        "DocumentAmount": 1445.00
                    },
                    {
                        "DocumentType": "İade",
                        "DocumentCount": 1,
                        "DocumentAmount": 75.00
                    }
                ],
                "ProductSummary": [
                    {
                        "ProductName": "Ürün A",
                        "Quantity": 12,
                        "TotalAmount": 600.00
                    }
                ]
            },
            {
                "BatchId": 12351,
                "BatchType": "X",
                "DifferenceIndicator": "Y",
                "TotalPaymentCount": 3,
                "TotalPaymentAmount": 450.00,
                "TotalCancelledCount": 0,
                "TotalCancelledAmount": 0.00,
                "MinumumPaymentDate": "2026-04-13T12:00:00.000000",
                "MaximumPaymentDate": "2026-04-13T14:15:00.000000",
                "PaymentSummary": [
                    {
                        "PaymentType": "Nakit (TL)",
                        "PaymentCount": 2,
                        "PaymentSum": 300.00,
                        "CancelCount": 0,
                        "CancelSum": 0.00,
                        "PaymentTotal": 300.00
                    }
                ],
                "VATSummary": [
                    {
                        "VATType": "KDV %20",
                        "BaseAmount": 375.00,
                        "TaxAmount": 75.00
                    }
                ],
                "DocumentSummary": [
                    {
                        "DocumentType": "Satış",
                        "DocumentCount": 3,
                        "DocumentAmount": 450.00
                    }
                ]
            }
        ]
    }
}
```

## Cevap Alanları — Batches

| Anahtar              | Tip    | Açıklama                              |
| -------------------- | ------ | ------------------------------------- |
| BatchId              | int    | Raporun benzersiz ID'si               |
| BatchType            | string | Rapor türü (`X`, `T`, `Z`)            |
| DifferenceIndicator  | string | Fark raporu göstergesi (`Y` veya `N`) |
| TotalPaymentCount    | int    | Toplam ödeme sayısı                   |
| TotalPaymentAmount   | double | Toplam ödeme tutarı                   |
| TotalCancelledCount  | int    | Toplam iptal edilen ödeme sayısı      |
| TotalCancelledAmount | double | Toplam iptal edilen ödeme tutarı      |
| MinumumPaymentDate   | string | En erken ödeme tarihi (ISO 8601)      |
| MaximumPaymentDate   | string | En geç ödeme tarihi (ISO 8601)        |
| PaymentSummary       | array  | Ödeme türlerine göre özet bilgiler    |
| VATSummary           | array  | KDV gruplarına göre özet bilgiler     |
| DocumentSummary      | array  | Belge türlerine göre özet bilgiler    |
| ProductSummary       | array  | Ürün bazlı özet bilgiler (varsa)      |


# PrintOutFoodEodCopy - Yemek Kartı Gün Sonu Nüshası

Yemek kartı gün sonu (EOD) nüshasını yazdıran servistir. Multinet, Metropol ve İstanbulkart verilerini toplar.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/PrintOutFoodEodCopy">https://192.168.85.67:4567/PrintOutFoodEodCopy</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/PrintOutFoodEodCopy">http://192.168.85.67:4568/PrintOutFoodEodCopy</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}

<table><thead><tr><th width="269">Tür</th><th>Action</th></tr></thead><tbody><tr><td>Intent Filter</td><td>pavopay.intent.action.printOutFoodEodCopy</td></tr><tr><td>Intent Result Filter</td><td>pavopay.intent.action.printOutFoodEodCopy.result</td></tr></tbody></table>

**Manifest Tanımı**

```xml
<activity android:name=".ResultActivity">
    <intent-filter>
        <action android:name="pavopay.intent.action.printOutFoodEodCopy.result" />
        <category android:name="android.intent.category.DEFAULT" />
    </intent-filter>
</activity>
```

{% endtab %}
{% endtabs %}

{% hint style="info" %}
Bu servis **Multinet**, **Metropol** ve **İstanbulkart** olmak üzere üç yemek kartı sağlayıcısının gün sonu verilerini toplar. Herhangi birinden başarılı sonuç alınması yeterlidir.
{% endhint %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#printoutfoodeodcopy">PrintOutFoodEodCopy</a></td><td>object</td><td></td></tr></tbody></table>

## PrintOutFoodEodCopy

<table><thead><tr><th width="214">Anahtar</th><th width="123.75390625" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Date <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Gün sonu tarihi (ISO 8601 formatı). <strong>Date veya batchNo'dan biri zorunludur.</strong></td></tr><tr><td>batchNo <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">integer</td><td>Batch numarası (geçmiş gün sonu sorgusu için)</td></tr><tr><td>AdditionalInfo</td><td align="center">object</td><td>Yazdırma ve görsel ayarları</td></tr></tbody></table>

### AdditionalInfo

<table><thead><tr><th width="214">Anahtar</th><th width="123.75390625" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>print</td><td align="center">boolean</td><td>Yazdırma aktif mi. Default: <code>false</code></td></tr><tr><td>receiptImage</td><td align="center">boolean</td><td>Fiş görseli dönsün mü. Default: <code>false</code></td></tr><tr><td>useSummary</td><td align="center">boolean</td><td>Özet mi detay mı. Default: <code>true</code> (Özet)</td></tr><tr><td>receiptWidth</td><td align="center">string</td><td>Fiş genişliği. Değerler: <code>"58mm"</code>, <code>"80mm"</code>. Default: <code>"58mm"</code></td></tr></tbody></table>

{% hint style="warning" %}
Intent entegrasyonunda `useSummary: false` ayarlandığında `receiptImage` otomatik olarak `false` yapılır.
{% endhint %}

## Örnek İstek — Tarihe Göre

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "PrintOutFoodEodCopy": {
        "Date": "2026-02-19",
        "AdditionalInfo": {
            "print": true,
            "receiptImage": true,
            "useSummary": true,
            "receiptWidth": "58mm"
        }
    }
}
```

## Örnek İstek — Batch Numarasına Göre

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "PrintOutFoodEodCopy": {
        "batchNo": 42,
        "AdditionalInfo": {
            "print": false,
            "receiptImage": true,
            "useSummary": false,
            "receiptWidth": "80mm"
        }
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 18,
        "TransactionDate": "2026-02-19T09:35:22.123456"
    },
    "Data": {
        "yemekKartiGunSonu": "Yemek Kartı Gün Sonu Özet",
        "mealCardEodDatas": [],
        "mealCardEodImages": []
    }
}
```


# GetMerchantSale - İşyeri Satışını Sorgula

İşyeri bazında tamamlanmış satış bilgilerini sorgulayan servistir. Fiş yazdırma ve görsel oluşturma seçenekleri sunar.

{% tabs fullWidth="false" %}
{% tab title="Rest" %}

<table><thead><tr><th width="162.73828125">Tür</th><th>URL</th></tr></thead><tbody><tr><td><strong>Secure</strong></td><td><a href="https://192.168.85.67:4567/GetMerchantSale">https://192.168.85.67:4567/GetMerchantSale</a></td></tr><tr><td><strong>Non-Secure</strong></td><td><a href="http://192.168.85.67:4568/GetMerchantSale">http://192.168.85.67:4568/GetMerchantSale</a></td></tr></tbody></table>

{% hint style="warning" %}
Güvenlik açısından her zaman **Secure (HTTPS)** bağlantıyı kullanmanız önerilir.
{% endhint %}
{% endtab %}

{% tab title="Intent" %}

<table><thead><tr><th width="269">Tür</th><th>Action</th></tr></thead><tbody><tr><td>Intent Filter</td><td>pavopay.intent.action.get.merchant.sale</td></tr><tr><td>Intent Result Filter</td><td>pavopay.intent.action.get.merchant.sale.result</td></tr></tbody></table>

**Manifest Tanımı**

```xml
<activity android:name=".ResultActivity">
    <intent-filter>
        <action android:name="pavopay.intent.action.get.merchant.sale.result" />
        <category android:name="android.intent.category.DEFAULT" />
    </intent-filter>
</activity>
```

{% endtab %}
{% endtabs %}

{% hint style="info" %}
GetMerchantSale, işyeri bazında satış sorgular. `getMerchantSaleBySaleId`, `getMerchantSaleByOrderNo` veya `getMerchantSaleBySaleNumber` yöntemlerini kullanır. Fiş görsel, JSON ve metin formatlarında alınabilir (yalnızca REST).
{% endhint %}

<table><thead><tr><th width="196">Anahtar</th><th width="159">Tip</th><th></th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle">TransactionHandle</a></td><td>object</td><td>TransactionHandle objesi (P2P entegrasyon yönteminde gönderilmez).</td></tr><tr><td><a href="#sale">Sale</a></td><td>object</td><td></td></tr></tbody></table>

## Sale

<table><thead><tr><th width="237">Anahtar</th><th width="123.75390625" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">integer</td><td>Satış id'si. <strong>Id, SaleNumber veya OrderNo'dan biri kullanılmalıdır.</strong></td></tr><tr><td>SaleNumber <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Satış numarası</td></tr><tr><td>OrderNo <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Sipariş numarası</td></tr><tr><td>ReceiptImageEnabled</td><td align="center">boolean</td><td>Fiş görselini döndür (yalnızca REST). Default: <code>false</code></td></tr><tr><td>ReceiptJsonEnabled</td><td align="center">boolean</td><td>Fiş JSON formatında döndür (yalnızca REST). Default: <code>false</code></td></tr><tr><td>ReceiptTextEnabled</td><td align="center">boolean</td><td>Fiş metin formatında döndür (yalnızca REST). Default: <code>false</code></td></tr><tr><td>ReceiptWidth</td><td align="center">string</td><td>Fiş genişliği. Değerler: <code>"58mm"</code>, <code>"80mm"</code>. Default: <code>"58mm"</code></td></tr><tr><td>ReceiptPrintOnly</td><td align="center">boolean</td><td>Sadece fiş yazdır (görsel oluşturma). Default: <code>false</code></td></tr><tr><td>PrintCustomerReceipt</td><td align="center">boolean</td><td>Müşteri fişi yazdır. Default: <code>false</code></td></tr><tr><td>PrintMerchantReceipt</td><td align="center">boolean</td><td>İşyeri fişi yazdır. Default: <code>false</code></td></tr><tr><td>PrintCustomerReceiptCopy</td><td align="center">boolean</td><td>Müşteri fişi kopyasını yazdır. Default: <code>false</code></td></tr></tbody></table>

## Örnek İstek

```json
{
    "TransactionHandle": {
        "SerialNumber": "{{N96}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
    "Sale": {
        "SaleNumber": "abc123def",
        "ReceiptImageEnabled": true,
        "ReceiptWidth": "58mm"
    }
}
```

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "PAV960000079",
        "Fingerprint": "qti/bengal_32go/bengal_32go:11/RKQ1.210526.001/eng.luoyiza.20241224.162318:user/release-keys",
        "TransactionSequence": 19,
        "TransactionDate": "2026-02-19T09:40:33.123456"
    },
    "Data": {
        "Id": 204167,
        "SaleNumber": "abc123def",
        "StatusId": 3,
        "TotalPrice": 250.00,
        "AddedPayments": [],
        "SaleItems": [],
        "FinancialDocuments": []
    }
}
```


# Cloud - UniCloud(Yeni Cloud)

Cloud ve UniCloud entegrasyon yöntemleri ile OverPay POS cihazlarına ödeme talebi gönderebilirsiniz.

OverPay POS cihazları ile entegrasyon için iki farklı iletişim yöntemi sunulmaktadır. Her iki yöntem de aynı satış metodlarını destekler, fark yalnızca iletişim kanalı ve kimlik doğrulama sürecindedir.

***

## Entegrasyon Yöntemleri

<table><thead><tr><th width="200">Yöntem</th><th width="180">İletişim</th><th>Açıklama</th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud"><strong>Cloud</strong></a></td><td>Cloud Gateway</td><td>Merkezi sunucu üzerinden iletişim. Tek aşamalı kimlik doğrulama.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/unicloud"><strong>UniCloud</strong></a></td><td>UniCloud Gateway</td><td>Özel gateway üzerinden iletişim. Çift aşamalı kimlik doğrulama.</td></tr></tbody></table>

***

## Ortak Yapı

Her iki entegrasyon yöntemi de aynı **satış metodlarını** ve **Payment Link** altyapısını kullanır:

<table><thead><tr><th width="270">Bileşen</th><th>Açıklama</th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri"><strong>Web Servisleri</strong></a></td><td>ApiAuthentication, PaymentLinkIntegration endpoint'leri</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar"><strong>Satış Metodları</strong></a></td><td>CompleteSale, CurrentSale, CancelSale vb. 10 farklı işlem türü</td></tr></tbody></table>

***

## Hızlı Karşılaştırma

<table><thead><tr><th width="250">Özellik</th><th>Cloud</th><th>UniCloud</th></tr></thead><tbody><tr><td><strong>Base URL</strong></td><td><code>https://overpaywsdemo.overtech.com.tr</code></td><td>Servis sağlayıcı tarafından paylaşılır</td></tr><tr><td><strong>Kimlik Doğrulama</strong></td><td>1 adım (ApiAuthentication)</td><td>2 adım (ApiAuth + TerminalApiKey)</td></tr><tr><td><strong>Ödeme Talebi Endpoint</strong></td><td><code>PaymentLinkRequest</code></td><td><code>CreateLinkRequest</code></td></tr><tr><td><strong>Yarıda Kalan İşlem Yönetimi</strong></td><td>❌</td><td>✅</td></tr><tr><td><strong>Diğer Endpoint'ler</strong></td><td>Aynı</td><td></td></tr><tr><td><strong>Satış Metodları</strong></td><td>Aynı (10 metod)</td><td></td></tr></tbody></table>

{% hint style="success" %}
**UniCloud önerilir.** Cihaz kapanması, uygulama çökmesi veya bağlantı kopması gibi durumlarda UniCloud işlemi kaldığı yerden devam ettirebilir. Cloud'da bu senaryolarda işlem kaybolur.

Mevcut Cloud entegrasyonunu UniCloud'a taşımak için: [**Cloud'dan UniCloud'a Geçiş Rehberi**](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/clouddan-uniclouda-gecis)
{% endhint %}


# Cloud

Cloud entegrasyonu, uygulamanız ile OverPay POS cihazı arasında sunucularımız aracılığıyla uzaktan veri alışverişi sağlar. Bu yöntem sayesinde fiziksel olarak POS cihazının yanında olmanıza gerek kalmadan ödeme talebi gönderebilir, satış iptal edebilir ve işlem sonuçlarını takip edebilirsiniz.

***

## Dokümantasyon Yapısı

### [Müşteri Entegrasyon Rehberi](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-musteri-entegrasyonu)

Bulut entegrasyonuna başlamak için genel rehber. Hızlı başlangıç, işlem türleri, hata kodları ve POS cihazı davranışı.

### [Cloud Web Servisleri](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri)

Teknik API endpoint dokümantasyonu. Authentication, PaymentLink oluşturma, eşleştirme ve işlem sorgulama servislerinin detaylı açıklamaları.


# Müşteri Entegrasyon Rehberi

OverPay Bulut Entegrasyonu, kendi uygulamanızdan OverPay POS cihazına **uzaktan ödeme talebi göndermenizi** sağlar. Fiziksel olarak POS cihazının yanında olmanıza gerek yoktur.

Satış, iptal, avans, kısmi iade, restoran ve kuyumcu satışı gibi [10 farklı işlem türünü](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar) destekler.

***

## Nasıl Çalışır?

```
   SİZİN UYGULAMANIZ              OVERPAY                    POS CİHAZI
        │                           │                            │
   1.   │── Ödeme talebi gönder ──▶│                            │
   2.   │                           │── Talebi POS'a ilet ─────▶│
        │                           │                 Ödeme alınır / Fiş yazdırılır
   3.   │◀── Sonucu alırsınız ─────│◀── Sonuç bildirilir ──────│
```

***

## Ön Koşullar

| Gereksinim          | Nasıl Sağlanır?                                                                                                                                                                                                                           |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OverPay API erişimi | OverPay ekibinden `appToken` ve `apiKey` bilgilerini alın                                                                                                                                                                                 |
| POS cihazı          | OverPay POS cihazınız kurulmuş ve internete bağlı olmalı                                                                                                                                                                                  |
| Cihaz eşleştirmesi  | Uygulamanız ile POS cihazını bir kez eşleştirmeniz gerekir ([PairingRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/pairingrequest)) |

***

## Sayfalar

| Sayfa                                                                                                                                                                     | İçerik                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| [Hızlı Başlangıç](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-musteri-entegrasyonu/hizli-baslangic)             | İlk ödeme talebinizi 4 adımda gönderin      |
| [Ödeme Talebi Gönderme](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-musteri-entegrasyonu/odeme-talebi-gonderme) | İpuçları, kurallar ve AskCustomer kullanımı |
| [İşlem Türleri](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-musteri-entegrasyonu/islem-turleri)                 | Satış türleri özet tablosu                  |
| [POS Cihazı Davranışı](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-musteri-entegrasyonu/pos-cihazi-davranisi)   | POS cihazının arka plandaki çalışma mantığı |
| [API Referansı](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-musteri-entegrasyonu/api-referansi)                 | Hata kodları ve doğrulama kuralları         |


# Hızlı Başlangıç

Bu rehber ile ilk ödeme talebinizi **4 adımda** göndereceksiniz.

***

## 1. API Erişimi ve Kimlik Doğrulama

OverPay ekibinden `appToken` ve `apiKey` bilgilerinizi alın, ardından token isteyin:

```
POST /api/ApiAuthentication/Authenticate
```

```json
{
  "appToken": "APP_TOKEN",
  "apiKey": "API_KEY"
}
```

Yanıtta dönen `accessToken` değerini sonraki adımlarda kullanacaksınız.

Detay: [ApiAuthentication](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/apiauthentication)

***

## 2. POS Cihazını Eşleştirin (Tek Seferlik)

POS cihazı ile uygulamanızı eşleştirin:

```
POST /api/PaymentLinkIntegration/PairingRequest
Authorization: Bearer {accessToken}
```

POS cihazı ekranında onay bildirimi görünecektir. Kasiyer onayladığında eşleştirme tamamlanır. **Bu işlem tek seferliktir.**

Detay: [PairingRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/pairingrequest)

***

## 3. Ödeme Talebi Gönderin

150 TL'lik basit bir satış örneği:

```
POST /api/PaymentLinkIntegration/PaymentLinkRequest
Authorization: Bearer {accessToken}
```

```json
{
  "LinkType": "P",
  "SourceFingerPrint": "my-app-fingerprint",
  "SourceTerminalReference": "Kasa-1",
  "PaymentAmount": 150.00,
  "CurrencyCode": "TRY",
  "RequestedMethod": "P",
  "ApplicationName": "Mağaza POS",
  "Request": {
    "Sale": {
      "IntegrationSaleType": 1,
      "RefererApp": "Harici Uygulama",
      "RefererAppVersion": "1.0.0",
      "GrossPrice": 150.00,
      "TotalPrice": 150.00,
      "AddedSaleItems": [
        {
          "Name": "Ürün A",
          "ItemQuantity": 1,
          "UnitPriceAmount": 100.00,
          "TotalPriceAmount": 100.00
        },
        {
          "Name": "Ürün B",
          "ItemQuantity": 1,
          "UnitPriceAmount": 50.00,
          "TotalPriceAmount": 50.00
        }
      ]
    }
  }
}
```

POS cihazında ödeme ekranı açılır, müşteri ödeme yapar, fiş yazdırılır.

Tüm alan açıklamaları: [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest)

***

## 4. Sonucu Sorgulayın

```
POST /api/PaymentLinkIntegration/CheckLinkRequest
Authorization: Bearer {accessToken}
```

Başarılı yanıt:

```json
{
  "HasError": false,
  "ErrorCode": null,
  "Data": {
    "SaleNumber": "H3O04xTWGo",
    "GrossPrice": 150.0,
    "TotalPrice": 150.0,
    "TerminalSerialNo": "PAV960000079"
  }
}
```

`SaleNumber` değerini saklayın — ileride iptal veya iade işlemlerinde kullanacaksınız.

Detay: [CheckLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/checklinkrequest)

***

## Sorun Giderme

| Sorun                      | Çözüm                                                                   |
| -------------------------- | ----------------------------------------------------------------------- |
| POS cihazı talebi almıyor  | Cihazın internete bağlı olduğunu ve eşleştirme yapıldığını kontrol edin |
| "Cihaz meşgul" hatası      | Devam eden işlem bitmesini bekleyin                                     |
| "Cihaz hazır değil" hatası | POS cihazında oturum açıldığından emin olun                             |

Tüm hata kodları: [API Referansı](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-musteri-entegrasyonu/api-referansi)


# Ödeme Talebi Gönderme

Ödeme taleplerini [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest) endpoint'ine gönderirsiniz. Basit bir satış örneği için [Hızlı Başlangıç](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-musteri-entegrasyonu/hizli-baslangic) sayfasına bakın.

Bu sayfa, talep gönderirken dikkat edilmesi gereken kuralları ve ek özellikleri açıklar.

***

## İstek Yöntemleri

| `RequestedMethod` | Yön   | Kullanım                      |
| ----------------- | ----- | ----------------------------- |
| `P`               | Ödeme | Yeni satış / ödeme almak      |
| `C`               | İptal | Satış iptali veya iade yapmak |

***

## Önemli Kurallar

### 1. `Sale` Nesnesi Zorunludur

Her isteğin `Request` alanı içinde bir `Sale` nesnesi olmalıdır. Eksikse hata kodu **175** döner.

### 2. Tutarlar Eşleşmelidir

`PaymentAmount` ile `Sale.TotalPrice` tutarlı olmalıdır. Satış kalemlerinin toplamı da `GrossPrice` ile eşleşmelidir.

### 3. En Az 1 Satış Kalemi Gerekir

`AddedSaleItems` dizisi boş gönderilemez (hata kodu **28**). Her kalemin bir `Name` alanı olmalıdır.

### 4. İptal/İade İçin Satış Numarası Gerekir

* Satış iptali (`IntegrationSaleType: 0`) → `SaleNumber` zorunlu
* Kısmi iade (`IntegrationSaleType: 6, 7, 9`) → `RelatedSaleNumber` zorunlu

Bu değerler başarılı satış yanıtındaki `Data.SaleNumber` alanından gelir.

***

## Müşteri Bilgisi Sordurma (AskCustomer)

Faturanın müşteri adına kesilmesini istiyorsanız `AskCustomer: true` parametresini ekleyin:

```json
{
  "AskCustomer": true,
  "Request": {
    "Sale": {
      "AskCustomer": true,
      ...
    }
  }
}
```

Bu durumda POS cihazı, ödeme almadan önce kasiyere müşteri bilgilerini (TC/VKN, ad, soyad vb.) sorar.

***

## İlgili Sayfalar

* [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest) — Tüm alan açıklamaları
* [İşlem Türleri](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-musteri-entegrasyonu/islem-turleri) — Desteklenen satış türleri
* [CheckLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/checklinkrequest) — Sonuç sorgulama
* [API Referansı](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-musteri-entegrasyonu/api-referansi) — Hata kodları


# İşlem Türleri

Her ödeme talebinde `IntegrationSaleType` alanı ile işlem türünü, `RequestedMethod` ile yönü belirlersiniz:

* `RequestedMethod = "P"` → Ödeme (satış) işlemi
* `RequestedMethod = "C"` → İptal veya iade işlemi

***

## Desteklenen İşlem Türleri

| Kod   | İşlem               | Yöntem | Açıklama                       | Detay                                                                                                                                                                                     |
| ----- | ------------------- | ------ | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1** | Standart Satış      | `P`    | En yaygın — ürün/hizmet satışı | [CompleteSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/completesale)                                           |
| **3** | Cari Satış          | `P`    | Cari hesap üzerinden satış     | [CurrentSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/currentsale)                                             |
| **2** | Avans Satış         | `P`    | Kapora / ön ödeme              | [AdvanceSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/advancesale)                                             |
| **4** | Kuyumcu Satışı      | `P`    | Gram/işçilik bazlı             | [JewellerySale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/jewellerysale)                                         |
| **5** | Restoran Satışı     | `P`    | Adisyon bazlı                  | [RestaurantSale](broken://pages/r74M9dEoAA5D7VopPDXh)                                                                                                                                     |
| **8** | Tahsilat Faturası   | `P`    | Fatura bazlı tahsilat          | [CollectionInvoice](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/collectioninvoice)                                 |
| **0** | Satış İptali        | `C`    | Mevcut satışın tam iptali      | [CancelSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/cancelsale)                                               |
| **6** | Kısmi İade          | `C`    | Belirli kalemlerin iadesi      | [PartialReturn](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/partialreturn)                                         |
| **7** | Avans Kısmi İade    | `C`    | Avans satış kısmi iade         | [PartialReturnForAdvanceSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/partialreturnforadvancesale)             |
| **9** | Tahsilat Kısmi İade | `C`    | Tahsilat faturası kısmi iade   | [PartialReturnForCollectionInvoice](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/partialreturnforcollectioninvoice) |

{% hint style="info" %}
`IntegrationSaleType` belirtilmezse varsayılan: `P` → Standart Satış (1), `C` → Satış İptali (0)
{% endhint %}

Her işlem türünün detaylı açıklaması, özel alanları ve JSON örnekleri için yukarıdaki bağlantılara tıklayın.

***

## Önemli Notlar

* **İptal işlemlerinde** `SaleNumber` zorunludur — başarılı satış yanıtındaki `Data.SaleNumber` değerini kullanın.
* **Kısmi iade işlemlerinde** `RelatedSaleNumber` ile orijinal satışa referans verilir.
* **Kuyumcu satışında** `GramPrice`, `GramWeight`, `LaborCostPerGram` gibi ek alanlar kullanılır.
* **Restoran satışında** `AdisyonName` ile masa/adisyon bilgisi gönderilir.


# POS Cihazı Davranışı

Ödeme talebi gönderdiğinizde POS cihazında arka planda neler olduğunu açıklar.

***

## Temel Davranışlar

### Tek İşlem Kuralı

POS cihazı aynı anda **yalnızca bir** işlem yapar. Eş zamanlı talepler kuyruğa alınır ve sırasıyla işlenir — kaybolmaz.

### Cihaz Durumları

| Durum                | Talep İşlenir mi? | Not                                              |
| -------------------- | ----------------- | ------------------------------------------------ |
| Boşta (ana ekran)    | Hemen             | En ideal durum                                   |
| Ödeme / fiş alınıyor | Kuyrukta bekler   | Mevcut işlem bitince sıra gelir                  |
| Farklı ekranda       | Kuyrukta bekler   | Kasiyer ana ekrana dönünce işlenir               |
| Oturum kapalı        | İşlenemez         | Kasiyerin giriş yapması gerekir                  |
| İnternet yok         | Ulaşamaz          | Talep sunucuda bekler, bağlantı gelince iletilir |

### Bağlantı Kopması

İnternet bağlantısı koparsa cihaz **15 saniyede** yeniden bağlanmayı dener. Bağlantı kurulduğunda kuyruktaki talepler işlenir.

### Kuyruk Kontrol Süresi

POS cihazı kuyruktaki talepleri **10 saniyede bir** kontrol eder, bu nedenle işlem birkaç saniye gecikebilir.

***

## İşlem Süreleri

| Aşama                  | Beklenen Süre |
| ---------------------- | ------------- |
| Talebin POS'a ulaşması | 1-3 saniye    |
| İşlemeye başlama       | 0-10 saniye   |
| Fiş yazdırılması       | 3-10 saniye   |
| Sonucun size ulaşması  | 1-3 saniye    |

***

## Eşleştirme Gerekli

POS cihazı yalnızca eşleştirilmiş uygulamalardan gelen talepleri kabul eder. Bkz. [PairingRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/pairingrequest)


# API Referansı

Bu sayfa hata kodlarını ve doğrulama kurallarını içerir.

İstek/yanıt formatları ve tüm alan açıklamaları için teknik endpoint dokümantasyonuna bakın:

* [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest) — Ödeme talebi oluşturma
* [CheckLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/checklinkrequest) — Sonuç sorgulama
* [CancelLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/cancellinkrequest) — Talep iptal etme

***

## Doğrulama Kuralları

| Kural                                          | Hata Kodu |
| ---------------------------------------------- | --------- |
| `Request` içinde `Sale` anahtarı zorunlu       | **175**   |
| `Request` geçerli JSON nesnesi olmalı          | **196**   |
| `AddedSaleItems` dizisi boş olamaz             | **28**    |
| `TotalPrice` pozitif sayı olmalı               | **112**   |
| `PaymentAmount` ile `TotalPrice` uyumlu olmalı | —         |
| Satış iptali için `SaleNumber` zorunlu         | —         |
| `RequestedMethod` sadece `"P"` veya `"C"`      | —         |

***

## Hata Kodları

### Genel Hatalar

| Kod | Mesaj                   | Çözüm                                                       |
| --- | ----------------------- | ----------------------------------------------------------- |
| 0   | —                       | Hata yok                                                    |
| 77  | Sistem hatası           | İşlemi tekrar deneyin. Devam ederse destek ekibine başvurun |
| 151 | İnternet bağlantısı yok | POS cihazının internet bağlantısını kontrol edin            |

### İstek Hataları

| Kod | Mesaj                      | Çözüm                                         |
| --- | -------------------------- | --------------------------------------------- |
| 175 | Gerekli anahtar bulunamadı | `Request` içinde `Sale` nesnesi zorunludur    |
| 196 | Geçersiz JSON verisi       | JSON formatınızı doğrulayın                   |
| 112 | Geçersiz toplam tutar      | Tutarın pozitif bir sayı olduğundan emin olun |
| 28  | Satış kalemleri boş olamaz | En az 1 satış kalemi ekleyin                  |

### Cihaz Durumu Hataları

| Kod | Mesaj                     | Çözüm                                     |
| --- | ------------------------- | ----------------------------------------- |
| 20  | Cihaz meşgul              | Birkaç saniye bekleyip tekrar deneyin     |
| 85  | Pasif terminal            | POS cihazının aktif olduğundan emin olun  |
| 194 | Cihaz hazır değil         | POS cihazının tamamen açılmasını bekleyin |
| 90  | Fiş yazdırma devam ediyor | Yazdırma tamamlanana kadar bekleyin       |

### Satış İşlem Hataları

| Kod | Mesaj                 | Çözüm                                                 |
| --- | --------------------- | ----------------------------------------------------- |
| 1   | Satış bulunamadı      | `SaleNumber` değerini kontrol edin                    |
| 4   | Satış iptal hatası    | Satışın iptal edilebilir durumda olduğundan emin olun |
| 75  | Satış başlatma hatası | Request verilerini kontrol edin, tekrar deneyin       |
| 76  | Satış hatası          | İşlemi tekrar deneyin                                 |

### Yetkilendirme Hataları

| Kod | Mesaj              | Çözüm                                  |
| --- | ------------------ | -------------------------------------- |
| 83  | Kullanıcı yetkisiz | POS kullanıcı yetkilerini kontrol edin |

{% hint style="info" %}
Burada en sık karşılaşılan hatalar listelenmiştir. Tüm hata kodları için bkz. [Hata Kodları](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/bilgilendirme/hata-kodlari)
{% endhint %}

***

## Para Birimi Kodları

| `CurrencyCode` | Para Birimi     |
| -------------- | --------------- |
| `TRY`          | Türk Lirası     |
| `USD`          | Amerikan Doları |
| `EUR`          | Euro            |


# Cloud Web Servisleri

Cloud entegrasyonunda kullanılan web servislerinin dokümantasyonu.

Cloud entegrasyonunda iki ana servis kullanılmaktadır:

***

## Servisler

<table><thead><tr><th width="274">Servis</th><th>Açıklama</th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/apiauthentication"><strong>ApiAuthentication</strong></a></td><td>Kimlik doğrulama servisi. Diğer tüm servisleri kullanabilmek için önce bu servis üzerinden <code>accessToken</code> alınmalıdır.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration"><strong>PaymentLinkIntegration</strong></a></td><td>Ödeme linki operasyonlarının yönetimi. Payment link oluşturma, sorgulama, güncelleme ve iptal işlemleri.</td></tr></tbody></table>

***

## Genel Akış

```
1. ApiAuthentication  →  Access Token al
                           │
2. PaymentLinkIntegration  →  Ödeme işlemlerini yönet
```

{% hint style="warning" %}
Diğer tüm servisleri kullanabilmek için önce **ApiAuthentication** üzerinden authentication işlemi yapılmalıdır.
{% endhint %}


# ApiAuthentication

Overpay API sistemine erişim için kimlik doğrulama servisidir.

Diğer tüm servis çağrılarından önce bu endpoint üzerinden **Access Token** alınmalıdır.\
Alınan token, korunan endpoint'lere yapılan tüm isteklerde authorization amacıyla kullanılır.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>POST</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ApiAuthentication/Authenticate</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ApiAuthentication/Authenticate</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Content-Type: application/json
```

#### Body Parametreleri

<table><thead><tr><th width="196">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>appToken <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Uygulamaya özel kimlik bilgisi. Servis sağlayıcı tarafından paylaşılır. <strong>Zorunlu</strong></td></tr><tr><td>apiKey <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>API erişimi için kullanılan güvenlik anahtarı. <strong>Zorunlu</strong></td></tr></tbody></table>

#### Request Örneği

```json
{
  "appToken": "YOUR_APP_TOKEN",
  "apiKey": "YOUR_API_KEY"
}
```

***

## Response

<table><thead><tr><th width="196">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>result</td><td align="center">string</td><td>İşlem sonucu bilgisi</td></tr><tr><td>accessToken</td><td align="center">string</td><td>Yetkilendirme işlemlerinde kullanılacak JWT token</td></tr></tbody></table>

#### Başarılı Response Örneği

```json
{
  "result": "OK",
  "accessToken": "JWT_ACCESS_TOKEN"
}
```

***

## Token Kullanımı

Alınan Access Token, diğer tüm endpoint isteklerinde aşağıdaki şekilde gönderilmelidir:

```http
Authorization: Bearer <accessToken>
```

{% hint style="warning" %}
Geçerli bir token olmadan yapılan istekler yetkilendirme hatası döndürür.\
Token süresi dolduğunda yeniden authentication yapılmalıdır.
{% endhint %}

{% hint style="info" %}
**Güvenlik Önerileri**

* API anahtarlarını istemci tarafında saklamayın
* Tüm istekleri HTTPS üzerinden gönderin
* Access Token'ı güvenli şekilde saklayın
  {% endhint %}


# PaymentLinkIntegration

Ödeme linki oluşturma ve yönetim işlemlerinin gerçekleştirildiği servistir.

Bu servis üzerinden oluşturulan payment linkler ile ödeme süreçleri uzaktan yönetilebilir.\
Aşağıda PaymentLinkIntegration servisi kapsamında kullanılabilen metodlar yer almaktadır.

***

## Kullanılabilir Metodlar

<table><thead><tr><th width="300">Method</th><th>Açıklama</th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/pairingrequest"><strong>PairingRequest</strong></a></td><td>Cihaz veya kullanıcı eşleştirme işlemini başlatır</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest"><strong>PaymentLinkRequest</strong></a></td><td>Yeni ödeme linki oluşturur veya satış iptali başlatır</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/checkpairing"><strong>CheckPairing</strong></a></td><td>Eşleştirme işleminin durumunu sorgular</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/checklinkrequest"><strong>CheckLinkRequest</strong></a></td><td>Oluşturulmuş ödeme linkinin durum bilgisini sorgular</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/cancellinkrequest"><strong>CancelLinkRequest</strong></a></td><td>Aktif bir ödeme linkini iptal eder / siler</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/updatepaymentlinkrequest"><strong>UpdatePaymentLinkRequest</strong></a></td><td>Mevcut bir ödeme linkinin bilgilerini günceller</td></tr></tbody></table>

***

## Genel Kullanım Akışı

```
PairingRequest              →  Cihaz eşleştir (tek seferlik)
      ↓
PaymentLinkRequest          →  Ödeme talebi oluştur
      ↓
CheckLinkRequest            →  İşlem durumunu sorgula
      ↓
UpdatePaymentLinkRequest    →  Gerekirse güncelle
CancelLinkRequest           →  Gerekirse iptal et
```

{% hint style="info" %}
Tüm metodlar **Bearer Token** ile yetkilendirme gerektirir.\
Token almak için bkz. [ApiAuthentication](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/apiauthentication)
{% endhint %}


# PairingRequest

Cihaz eşleştirme işlemini başlatmak için kullanılan servistir.

Servisten gönderilen taleplerin hedef terminal cihazı üzerinde görüntülenebilmesi için kullanılan eşleştirme (pairing) işlemini başlatır.\
Bu işlem sayesinde bir uygulama veya sistem, belirli bir terminal cihazı ile güvenli şekilde ilişkilendirilebilir.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>POST</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/PaymentLinkIntegration/PairingRequest</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/PaymentLinkIntegration/PairingRequest</code></td></tr><tr><td><strong>Authorization</strong></td><td><code>Bearer &#x3C;accessToken></code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Content-Type: application/json
Authorization: Bearer <accessToken>
```

#### Body Parametreleri

<table><thead><tr><th width="250">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>SourceFingerPrint <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Eşleşme talebinde bulunan tarafın fingerprint bilgisi. <code>LinkType = P</code> olduğunda <strong>zorunludur</strong>.</td></tr><tr><td>TargetSerialNo <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Eşleşmek istenilen terminal cihazının seri numarası. <strong>Zorunlu</strong></td></tr><tr><td>ApplicationName <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Eklenecek uygulamanın kısa adı. <strong>Zorunlu</strong></td></tr><tr><td>SourceReference</td><td align="center">string</td><td>İstemci tarafında eşleşme isteğini takip etmek için kullanılan referans bilgisi</td></tr></tbody></table>

#### Request Örneği

```json
{
  "SourceFingerPrint": "abcd",
  "TargetSerialNo": "N500Z000033",
  "ApplicationName": "SaleForce",
  "SourceReference": "12345"
}
```

***

## Response

<table><thead><tr><th width="250">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">boolean</td><td>İşlemin başarılı olup olmadığı</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem sonucu mesajı</td></tr><tr><td>Data.Id</td><td align="center">integer</td><td>Oluşturulan eşleşme kaydının ID'si</td></tr><tr><td>Data.SourceFingerPrint</td><td align="center">string</td><td>Kaynak fingerprint bilgisi</td></tr><tr><td>Data.TargetSerialNo</td><td align="center">string</td><td>Hedef terminal seri numarası</td></tr><tr><td>Data.IsActive</td><td align="center">boolean</td><td>Eşleşmenin aktif olup olmadığı</td></tr><tr><td>Data.IsApproved</td><td align="center">boolean</td><td>Terminal tarafından onaylanıp onaylanmadığı</td></tr><tr><td>Data.PairingCode</td><td align="center">string</td><td>Terminal onay sürecinde kullanılacak eşleşme kodu</td></tr><tr><td>Data.RequestTime</td><td align="center">datetime</td><td>Eşleşme talebi zamanı</td></tr><tr><td>Data.ApproveTime</td><td align="center">datetime</td><td>Onay zamanı (onaylanmadıysa <code>null</code>)</td></tr><tr><td>Data.ApplicationName</td><td align="center">string</td><td>Uygulama adı</td></tr><tr><td>Data.SourceReference</td><td align="center">string</td><td>İstemci referans bilgisi</td></tr></tbody></table>

#### Başarılı Response Örneği

```json
{
  "Data": {
    "Id": 177,
    "SourceFingerPrint": "abcd",
    "TargetFingerPrint": null,
    "TargetSerialNo": "N500Z000033",
    "IsActive": true,
    "IsApproved": false,
    "RequestTime": "2024-03-15T17:17:58.111693",
    "ApproveTime": null,
    "PairingCode": "529263",
    "ApplicationName": "SaleForce",
    "SourceReference": "12345"
  },
  "Success": true,
  "Message": null
}
```

***

## İşlem Sonrası

{% hint style="info" %}
Oluşturulan **PairingCode**, terminal tarafında onay sürecinde kullanılır.\
`IsApproved` alanı `true` olana kadar eşleşme tamamlanmış sayılmaz.\
Eşleşme durumunu kontrol etmek için [CheckPairing](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/checkpairing) metodunu kullanın.
{% endhint %}


# PaymentLinkRequest

Satış işlemi veya satış iptali için ödeme linki oluşturma servisidir.

Terminal cihazlarına **ödeme isteği** göndermek veya daha önce oluşturulmuş bir işlemi **iptal etmek** için kullanılır.\
Servis hem yeni satış başlatma hem de mevcut işlemi iptal etme senaryolarını destekler.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>POST</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/PaymentLinkIntegration/PaymentLinkRequest</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/PaymentLinkIntegration/PaymentLinkRequest</code></td></tr><tr><td><strong>Authorization</strong></td><td><code>Bearer &#x3C;accessToken></code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Content-Type: application/json
Authorization: Bearer <accessToken>
```

#### Body Parametreleri

**İşlem Parametreleri**

<table><thead><tr><th width="270">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>PaymentLinkId</td><td align="center">integer</td><td>Mevcut payment link kimliği</td></tr><tr><td>LinkType <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td><code>P</code> → Sadece eşleşmiş cihazlar alabilir. <code>F</code> → Kodunu bilen herhangi bir cihaz alabilir. <strong>Zorunlu</strong></td></tr><tr><td>RequestedMethod <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td><code>P</code> → Yeni satış işlemi. <code>C</code> → Mevcut işlemi iptal et. <strong>Zorunlu</strong></td></tr></tbody></table>

**Kaynak Bilgileri**

<table><thead><tr><th width="270">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>SourceFingerPrint <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>İsteği gönderen tarafın fingerprint bilgisi. <code>LinkType = P</code> için <strong>zorunlu</strong></td></tr><tr><td>SourceTerminalReference <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Müşteri terminallerini ayrıştırmak için kullanılır. <code>LinkType = P</code> için <strong>zorunlu</strong></td></tr><tr><td>PaymentLinkReference</td><td align="center">string</td><td>İstemci uygulamasına ait referans ID</td></tr></tbody></table>

**Hedef Cihaz Bilgileri**

<table><thead><tr><th width="270">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>TargetFingerPrint</td><td align="center">string</td><td>Hedef cihaz fingerprint bilgisi</td></tr><tr><td>TargetSerialNo</td><td align="center">string</td><td>Hedef cihaz seri numarası</td></tr></tbody></table>

**Ödeme Bilgileri**

<table><thead><tr><th width="270">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>PaymentAmount <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">double</td><td>Ödeme tutarı. <strong>Zorunlu</strong></td></tr><tr><td>CurrencyCode</td><td align="center">string</td><td>Para birimi kodu. Default: <code>"TRY"</code></td></tr><tr><td>ApplicationName</td><td align="center">string</td><td>Uygulama kısa adı</td></tr><tr><td>DisplayLayout</td><td align="center">string</td><td>Terminal ekran düzeni</td></tr><tr><td>PushNow</td><td align="center">boolean</td><td>İstek oluşturulur oluşturulmaz terminale iletilsin mi. Default: <code>false</code></td></tr></tbody></table>

**İşlem Modeli**

<table><thead><tr><th width="270">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Request <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">object</td><td><code>RequestedMethod = P</code> → CompleteSale <a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/sale">Sale modeli</a>. <code>RequestedMethod = C</code> → CancelSale Sale modeli. <strong>Zorunlu</strong></td></tr></tbody></table>

#### Request Örneği

```json
{
  "LinkType": "P",
  "SourceFingerPrint": "1907",
  "SourceTerminalReference": "Satış",
  "PaymentLinkReference": "123456",
  "PaymentAmount": 20,
  "DisplayLayout": "Cloud Kurye",
  "CurrencyCode": "TRY",
  "RequestedMethod": "P",
  "ApplicationName": "Motto Cafe",
  "Request": {
    "Sale": {
      "RefererApp": "Harici Uygulama",
      "RefererAppVersion": "1",
      "TotalPrice": 20,
      "GrossPrice": 20,
      "ReturnUrl": "https://example.com/callback"
    }
  }
}
```

***

## Response

<table><thead><tr><th width="270">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">boolean</td><td>İşlemin başarılı olup olmadığı</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem sonucu mesajı</td></tr><tr><td>Data.Id</td><td align="center">integer</td><td>Oluşturulan payment link ID'si</td></tr><tr><td>Data.StatusId</td><td align="center">integer</td><td>İşlem durum kodu</td></tr><tr><td>Data.PaymentAmount</td><td align="center">double</td><td>Ödeme tutarı</td></tr><tr><td>Data.RequestTime</td><td align="center">datetime</td><td>İstek zamanı</td></tr><tr><td>Data.LinkType</td><td align="center">string</td><td>Link tipi (<code>P</code> veya <code>F</code>)</td></tr><tr><td>Data.SourceTerminalReference</td><td align="center">string</td><td>Kaynak terminal referansı</td></tr><tr><td>Data.PaymentLinkReference</td><td align="center">string</td><td>İstemci referans ID'si</td></tr><tr><td>Data.RequestedMethod</td><td align="center">string</td><td>İşlem yöntemi (<code>P</code> veya <code>C</code>)</td></tr><tr><td>Data.ApplicationName</td><td align="center">string</td><td>Uygulama adı</td></tr></tbody></table>

#### Başarılı Response Örneği

```json
{
  "Data": {
    "Id": 734,
    "StatusId": 1,
    "PaymentAmount": 20,
    "RequestTime": "2026-02-18T09:39:29.6565512",
    "LinkType": "P",
    "SourceTerminalReference": "Satış",
    "PaymentLinkReference": "220622",
    "RequestedMethod": "P",
    "ApplicationName": "Motto Cafe"
  },
  "Success": true,
  "Message": null
}
```

***

## İşlem Sonrası

{% hint style="info" %}
Terminal cihazı ödeme isteğini aldıktan sonra kullanıcı ödeme işlemini tamamlar.\
İşlem sonucunu takip etmek için [CheckLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/checklinkrequest) metodunu kullanın.
{% endhint %}


# CheckPairing

Eşleştirme isteğinin durumunu sorgulama servisidir.

Daha önce [PairingRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/pairingrequest) ile oluşturulmuş bir eşleştirme kaydının güncel durumunu sorgulamak için kullanılır.\
Eşleştirmenin aktif olup olmadığı (`IsActive`) ve terminal tarafından onaylanıp onaylanmadığı (`IsApproved`) kontrol edilebilir.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>POST</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/PaymentLinkIntegration/CheckPairing</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/PaymentLinkIntegration/CheckPairing</code></td></tr><tr><td><strong>Authorization</strong></td><td><code>Bearer &#x3C;accessToken></code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Content-Type: application/json
Authorization: Bearer <accessToken>
```

#### Body Parametreleri

<table><thead><tr><th width="270">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>PairingId <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">integer</td><td>Sorgulanmak istenen eşleştirme kaydının ID değeri. <strong>Zorunlu</strong></td></tr><tr><td>TargetSerialNo <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Eşleşmek istenen terminal cihazının seri numarası. <strong>Zorunlu</strong></td></tr></tbody></table>

#### Request Örneği

```json
{
  "PairingId": 177,
  "TargetSerialNo": "N500Z000033"
}
```

***

## Response

<table><thead><tr><th width="270">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">boolean</td><td>İşlemin başarılı olup olmadığı</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı</td></tr><tr><td>Data.Id</td><td align="center">integer</td><td>Eşleştirme kaydı ID'si</td></tr><tr><td>Data.SourceFingerPrint</td><td align="center">string</td><td>Kaynak fingerprint</td></tr><tr><td>Data.TargetFingerPrint</td><td align="center">string</td><td>Hedef cihaz fingerprint</td></tr><tr><td>Data.TargetSerialNo</td><td align="center">string</td><td>Hedef cihaz seri numarası</td></tr><tr><td>Data.IsActive</td><td align="center">boolean</td><td>Eşleştirme kaydı aktif mi</td></tr><tr><td>Data.IsApproved</td><td align="center">boolean</td><td>Terminal tarafından onaylandı mı</td></tr><tr><td>Data.RequestTime</td><td align="center">datetime</td><td>İstek zamanı</td></tr><tr><td>Data.ApproveTime</td><td align="center">datetime</td><td>Onay zamanı (onaylanmamışsa <code>null</code>)</td></tr><tr><td>Data.PairingCode</td><td align="center">string</td><td>Terminal üzerindeki onay kodu</td></tr><tr><td>Data.ApplicationName</td><td align="center">string</td><td>Uygulama adı</td></tr><tr><td>Data.SourceReference</td><td align="center">string</td><td>Kaynak referans bilgisi</td></tr></tbody></table>

#### Başarılı Response Örneği

```json
{
  "Data": {
    "Id": 177,
    "SourceFingerPrint": "abcd",
    "TargetFingerPrint": null,
    "TargetSerialNo": "N500Z000033",
    "IsActive": true,
    "IsApproved": false,
    "RequestTime": "2024-03-15T17:17:58.111693",
    "ApproveTime": null,
    "PairingCode": "529263",
    "ApplicationName": "SaleForce",
    "SourceReference": "12345"
  },
  "Success": true,
  "Message": null
}
```

***

## Notlar

{% hint style="info" %}

* `IsApproved = false` ise eşleştirme terminal tarafından henüz onaylanmamıştır.
* `ApproveTime` alanı ancak eşleştirme onaylandığında dolu olur.
* `PairingCode`, terminal üzerindeki onay sürecinde kullanılabilir.
  {% endhint %}


# CheckLinkRequest

Ödeme linki işlem kaydının durumunu sorgulama servisidir.

Daha önce [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest) ile oluşturulmuş bir ödeme işlem kaydının durumunu sorgulamak için kullanılır.\
İşlem durumu, terminale gönderilen request içeriği ve terminalden dönen response detayları bu servis üzerinden görüntülenebilir.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>POST</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/PaymentLinkIntegration/CheckLinkRequest</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/PaymentLinkIntegration/CheckLinkRequest</code></td></tr><tr><td><strong>Authorization</strong></td><td><code>Bearer &#x3C;accessToken></code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Content-Type: application/json
Authorization: Bearer <accessToken>
```

#### Body Parametreleri

<table><thead><tr><th width="270">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>PaymentLinkId</td><td align="center">integer</td><td>Sorgulanacak işlem kaydının ID bilgisi</td></tr><tr><td>PaymentLinkReference</td><td align="center">string</td><td>İstemci uygulamasına ait referans ID</td></tr></tbody></table>

{% hint style="warning" %}
`PaymentLinkId` veya `PaymentLinkReference` parametrelerinden en az biri gönderilmelidir.
{% endhint %}

#### Request Örneği

```json
{
  "PaymentLinkId": 701,
  "PaymentLinkReference": "220622"
}
```

***

## Response

<table><thead><tr><th width="270">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">boolean</td><td>İşlemin başarılı olup olmadığı</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı</td></tr><tr><td>Data.Id</td><td align="center">integer</td><td>Payment link ID'si</td></tr><tr><td>Data.StatusId</td><td align="center">integer</td><td>İşlem durum kodu</td></tr><tr><td>Data.SourceFingerPrint</td><td align="center">string</td><td>Kaynak fingerprint</td></tr><tr><td>Data.TargetFingerPrint</td><td align="center">string</td><td>Hedef cihaz fingerprint</td></tr><tr><td>Data.TargetSerialNo</td><td align="center">string</td><td>Hedef cihaz seri numarası</td></tr><tr><td>Data.Request</td><td align="center">string</td><td>Terminale gönderilen isteğin ham JSON kaydı</td></tr><tr><td>Data.Response</td><td align="center">string</td><td>Terminalden dönen yanıtın ham JSON kaydı</td></tr><tr><td>Data.PaymentAmount</td><td align="center">double</td><td>Ödeme tutarı</td></tr><tr><td>Data.RequestTime</td><td align="center">datetime</td><td>İstek zamanı</td></tr><tr><td>Data.ResponseTime</td><td align="center">datetime</td><td>Yanıt zamanı</td></tr><tr><td>Data.LinkType</td><td align="center">string</td><td>Link tipi (<code>P</code> veya <code>F</code>)</td></tr><tr><td>Data.SourceTerminalReference</td><td align="center">string</td><td>Kaynak terminal referansı</td></tr><tr><td>Data.PaymentCode</td><td align="center">string</td><td>Ödeme kodu</td></tr><tr><td>Data.PaymentLinkReference</td><td align="center">string</td><td>İstemci referans ID'si</td></tr><tr><td>Data.CurrencyId</td><td align="center">integer</td><td>Para birimi ID'si</td></tr><tr><td>Data.RequestedMethod</td><td align="center">string</td><td>İşlem yöntemi (<code>P</code> veya <code>C</code>)</td></tr><tr><td>Data.ApplicationName</td><td align="center">string</td><td>Uygulama adı</td></tr></tbody></table>

#### Başarılı Response Örneği

```json
{
  "Data": {
    "Id": 701,
    "StatusId": 3,
    "SourceFingerPrint": "1907",
    "TargetFingerPrint": null,
    "TargetSerialNo": "N860W802193",
    "Request": "{\r\n\"Sale\": {\r\n    \"IntegrationSaleType\":6,\r\n        \"RelatedSaleId\": 135114,\r\n        \"ReceiptInformation\": {\r\n            \"ReceiptImageEnabled\": true,\r\n            \"ReceiptWidth\": \"58mm\",\r\n            \"PrintCustomerReceipt\": true,\r\n            \"PrintMerchantReceipt\": true\r\n        },\r\n        \"RefererApp\": \"Harici Uygulama\",\r\n        \"RefererAppVersion\": \"1\",\r\n        \"MainDocumentType\": 1,\r\n        \"GrossPrice\": 20,\r\n        \"TotalPrice\": 20,\r\n        \"SendPhoneNotification\": false,\r\n        \"SendEMailNotification\": true,\r\n        \"NotificationPhone\": \"\",\r\n        \"NotificationEMail\": \"meinfo@myinfo.dev\",\r\n        \"ShowCreditCardMenu\": false,\r\n        \"PriceEffect\": {},\r\n        \"AddedSaleItems\": [\r\n                  {\r\n        \"ItemQuantity\": 1,\r\n        \"UnitPriceAmount\": 20,\r\n        \"ReturnAmount\": 20,\r\n        \"RelatedSaleItemId\": 122956\r\n      }\r\n    ],\r\n    \"PaymentInformations\": [\r\n        {\r\n        \"Mediator\": 1,\r\n        \"Amount\": 20,\r\n        \"IsVoid\": false\r\n      }\r\n    ],\r\n    \"SelectedSlots\": [],\r\n    \"CustomerParty\": {\r\n            \"CustomerType\": 1,\r\n            \"FirstName\": \"VALEEO\",\r\n            \"MiddleName\": null,\r\n            \"FamilyName\": \"A.Ş.\",\r\n            \"CompanyName\": \"VALEEO A.Ş.\",\r\n            \"TaxOfficeCode\": \"034235\",\r\n            \"TaxNumber\": \"11111111111\",\r\n            \"Phone\": \"5536699447\",\r\n            \"EMail\": null,\r\n            \"Country\": \"Türkiye\",\r\n            \"City\": \"İstanbul\",\r\n            \"District\": \"Başakşehir\",\r\n            \"Neighborhood\": null,\r\n            \"Address\": null\r\n    },\r\n            \"SendResponseBeforePrint\": true,\r\n            \"AllowDismissCardRead\": true,\r\n            \"TryAgainOnPaymentFailure\": true,\r\n            \"AdditionalInfo\": [\r\n                {\r\n                    \"Key\": \"Test\",\r\n                    \"Value\": \"Dev\",\r\n                    \"Print\": true\r\n                }\r\n            ]\r\n        }\r\n}",
    "Response": "{\"HasError\":true,\"ErrorCode\":164,\"Message\":\"Geçersiz RelatedSaleItemId: 122956\",\"Data\":{\"Errors\":[\"Geçersiz RelatedSaleItemId: 122956\"]}}",
    "PaymentAmount": 20,
    "RequestTime": "2024-03-08T18:36:15.727",
    "ResponseTime": "2024-03-08T18:36:20.653",
    "LinkType": "P",
    "SourceTerminalReference": "Satış",
    "PaymentCode": null,
    "PaymentLinkReference": "220622",
    "CurrencyId": 1,
    "RequestedMethod": "P",
    "ApplicationName": "Motto Cafe"
  },
  "Success": true,
  "Message": null
}
```

***

## Notlar

{% hint style="info" %}

* `StatusId` işlemin mevcut durumunu ifade eder.
* `Request` ve `Response` alanları terminal ile yapılan veri alışverişinin ham kayıtlarıdır.
* Hata durumları `Response` içindeki `HasError` alanı üzerinden analiz edilebilir.
  {% endhint %}


# CancelLinkRequest

Ödeme linki işlem kaydını silme/iptal etme servisidir.

Oluşturulmuş bir payment link işlem kaydını <mark style="color:$danger;">**silmek**</mark> için kullanılır.\
İlgili ödeme isteği sistem tarafında sonlandırılır ve kullanım dışı bırakılır.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>POST</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/PaymentLinkIntegration/CancelLinkRequest</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/PaymentLinkIntegration/CancelLinkRequest</code></td></tr><tr><td><strong>Authorization</strong></td><td><code>Bearer &#x3C;accessToken></code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Content-Type: application/json
Authorization: Bearer <accessToken>
```

#### Body Parametreleri

<table><thead><tr><th width="270">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>PaymentLinkId</td><td align="center">integer</td><td>Silinmek/iptal edilmek istenen işlem kaydının ID bilgisi</td></tr><tr><td>PaymentLinkReference</td><td align="center">string</td><td>Eşleşme talebinde bulunan uygulamanın kendi referans ID'si</td></tr></tbody></table>

{% hint style="warning" %}
`PaymentLinkId` veya `PaymentLinkReference` parametrelerinden en az biri gönderilmelidir.
{% endhint %}

#### Request Örneği

```json
{
  "PaymentLinkId": 662,
  "PaymentLinkReference": "123"
}
```

***

## Response

<table><thead><tr><th width="270">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">boolean</td><td>İşlemin başarılı olup olmadığı</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı (varsa)</td></tr></tbody></table>

#### Başarılı Response Örneği

```json
{
  "Success": true,
  "Message": null
}
```

***

## Notlar

{% hint style="info" %}
Bu işlem ilgili payment link kaydını kalıcı olarak kullanım dışı bırakır.\
`PaymentLinkId` bulunamazsa işlem başarısız döner.
{% endhint %}


# UpdatePaymentLinkRequest

Mevcut ödeme linki işlem kaydını güncelleme servisidir.

Daha önce [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest) ile oluşturulmuş bir ödeme işlem kaydının bilgilerini güncellemek için kullanılır.\
İşlem tutarı, hedef cihaz bilgileri veya işlem parametreleri yeniden düzenlenebilir.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>POST</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/PaymentLinkIntegration/UpdatePaymentLinkRequest</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/PaymentLinkIntegration/UpdatePaymentLinkRequest</code></td></tr><tr><td><strong>Authorization</strong></td><td><code>Bearer &#x3C;accessToken></code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Content-Type: application/json
Authorization: Bearer <accessToken>
```

#### Body Parametreleri

**İşlem Kimliği**

<table><thead><tr><th width="270">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>PaymentLinkId <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">integer</td><td>Güncellenecek payment link işlem kaydının ID bilgisi. <strong>Zorunlu</strong></td></tr></tbody></table>

**İşlem Parametreleri**

<table><thead><tr><th width="270">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>LinkType <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td><code>P</code> → Sadece eşleşmiş cihazlar alabilir. <code>F</code> → Kodunu bilen herhangi bir cihaz alabilir. <strong>Zorunlu</strong></td></tr><tr><td>RequestedMethod <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td><code>P</code> → Yeni işlem. <code>C</code> → Önceden yapılmış işlemi iptal et. <strong>Zorunlu</strong></td></tr></tbody></table>

**Kaynak Bilgileri**

<table><thead><tr><th width="270">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>SourceFingerPrint <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>İsteği gönderen tarafın fingerprint bilgisi. <code>LinkType = P</code> için <strong>zorunlu</strong></td></tr><tr><td>SourceTerminalReference <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Terminalleri ayrıştırmak için. <code>LinkType = P</code> için <strong>zorunlu</strong></td></tr><tr><td>PaymentLinkReference</td><td align="center">string</td><td>İstemci uygulamasına ait referans ID</td></tr></tbody></table>

**Hedef Cihaz Bilgileri**

<table><thead><tr><th width="270">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>TargetFingerPrint</td><td align="center">string</td><td>Hedef cihaz fingerprint bilgisi</td></tr><tr><td>TargetSerialNo</td><td align="center">string</td><td>Hedef cihaz seri numarası</td></tr></tbody></table>

**Ödeme Bilgileri**

<table><thead><tr><th width="270">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>PaymentAmount <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">double</td><td>Ödeme tutarı. <strong>Zorunlu</strong></td></tr><tr><td>CurrencyCode</td><td align="center">string</td><td>Para birimi kodu. Default: <code>"TRY"</code></td></tr><tr><td>ApplicationName</td><td align="center">string</td><td>Uygulama kısa adı</td></tr><tr><td>DisplayLayout</td><td align="center">string</td><td>Terminal ekran düzeni</td></tr><tr><td>PushNow</td><td align="center">boolean</td><td>İstek oluşturulur oluşturulmaz terminale iletilsin mi. Default: <code>false</code></td></tr></tbody></table>

**İşlem Modeli**

<table><thead><tr><th width="270">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Request</td><td align="center">object</td><td><code>RequestedMethod = P</code> → CompleteSale <a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/sale">Sale modeli</a>. <code>RequestedMethod = C</code> → CancelSale Sale modeli.</td></tr></tbody></table>

#### Request Örneği

```json
{
  "PaymentLinkId": 734,
  "LinkType": "P",
  "SourceFingerPrint": "1907",
  "SourceTerminalReference": "Satış",
  "TargetFingerPrint": "",
  "TargetSerialNo": "",
  "Request": "",
  "PaymentLinkReference": "220622",
  "PaymentAmount": 20,
  "CurrencyCode": "TRY",
  "RequestedMethod": "P",
  "ApplicationName": "Motto Cafe",
  "DisplayLayout": "FENERBAHÇE"
}
```

***

## Response

<table><thead><tr><th width="270">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">boolean</td><td>İşlemin başarılı olup olmadığı</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı</td></tr><tr><td>Data.Id</td><td align="center">integer</td><td>Payment link ID'si</td></tr><tr><td>Data.StatusId</td><td align="center">integer</td><td>İşlem durum kodu</td></tr><tr><td>Data.SourceFingerPrint</td><td align="center">string</td><td>Kaynak fingerprint</td></tr><tr><td>Data.TargetFingerPrint</td><td align="center">string</td><td>Hedef cihaz fingerprint</td></tr><tr><td>Data.TargetSerialNo</td><td align="center">string</td><td>Hedef cihaz seri numarası</td></tr><tr><td>Data.Request</td><td align="center">string</td><td>Sale model içeriği</td></tr><tr><td>Data.Response</td><td align="center">string</td><td>Terminal yanıtı (henüz yoksa <code>null</code>)</td></tr><tr><td>Data.PaymentAmount</td><td align="center">double</td><td>Ödeme tutarı</td></tr><tr><td>Data.RequestTime</td><td align="center">datetime</td><td>İstek zamanı</td></tr><tr><td>Data.ResponseTime</td><td align="center">datetime</td><td>Yanıt zamanı (henüz yoksa <code>0001-01-01</code>)</td></tr><tr><td>Data.LinkType</td><td align="center">string</td><td>Link tipi (<code>P</code> veya <code>F</code>)</td></tr><tr><td>Data.SourceTerminalReference</td><td align="center">string</td><td>Kaynak terminal referansı</td></tr><tr><td>Data.PaymentCode</td><td align="center">string</td><td>Ödeme kodu</td></tr><tr><td>Data.PaymentLinkReference</td><td align="center">string</td><td>İstemci referans ID'si</td></tr><tr><td>Data.CurrencyId</td><td align="center">integer</td><td>Para birimi ID'si</td></tr><tr><td>Data.RequestedMethod</td><td align="center">string</td><td>İşlem yöntemi (<code>P</code> veya <code>C</code>)</td></tr><tr><td>Data.ApplicationName</td><td align="center">string</td><td>Uygulama adı</td></tr></tbody></table>

#### Başarılı Response Örneği

```json
{
  "Data": {
    "Id": 734,
    "StatusId": 1,
    "SourceFingerPrint": "1907",
    "TargetFingerPrint": "",
    "TargetSerialNo": "",
    "Request": "",
    "Response": null,
    "PaymentAmount": 20,
    "RequestTime": "2026-02-18T10:02:06.5248339",
    "ResponseTime": "0001-01-01T00:00:00",
    "LinkType": "P",
    "SourceTerminalReference": "Satış",
    "PaymentCode": null,
    "PaymentLinkReference": "220622",
    "CurrencyId": 1,
    "RequestedMethod": "P",
    "ApplicationName": "Motto Cafe"
  },
  "Success": true,
  "Message": null
}
```

***

## Notlar

{% hint style="info" %}

* Güncelleme sonrası işlem durumu (`StatusId`) değişmeyebilir.
* Terminal henüz yanıt vermediyse `ResponseTime` boş olabilir.
* Güncelleme işlemi yalnızca yetkili istemciler tarafından yapılabilir.
  {% endhint %}


# UniCloud(Yeni Cloud)

UniCloud entegrasyonu ile OverPay POS cihazlarına özel gateway üzerinden işlem gönderebilirsiniz.

UniCloud, Cloud entegrasyonunun geliştirilmiş yeni versiyonudur. Aynı satış metodlarını ve PaymentLink altyapısını kullanır; farkları **çift aşamalı kimlik doğrulama** ve **hata toleransı** özellikleridir.

İki yöntemin genel karşılaştırması için bkz. [Cloud - UniCloud](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud)

***

## UniCloud'un Farkları

### Hata Toleransı

UniCloud'ın en önemli avantajı, kesinti senaryolarında işlemi kaldığı yerden devam ettirebilmesidir:

| Senaryo                                 | Cloud            | UniCloud                    |
| --------------------------------------- | ---------------- | --------------------------- |
| POS cihazı kapandı / yeniden başlatıldı | ❌ İşlem kaybolur | ✅ Kaldığı yerden devam eder |
| Uygulama çöktü / beklenmedik kapatıldı  | ❌ İşlem kaybolur | ✅ Kaldığı yerden devam eder |
| Bağlantı koptu (internet kesintisi)     | ❌ İşlem kaybolur | ✅ Bağlantı gelince tamamlar |
| İşlem sırasında güç kesildi             | ❌ İşlem kaybolur | ✅ Açılınca tamamlar         |

### Askıda Satış Desteği

UniCloud, Cloud'dan farklı olarak **askıda satış** işlemlerini destekler.

### Ek Güvenlik Kontrolleri

| Özellik                        | Açıklama                                                      |
| ------------------------------ | ------------------------------------------------------------- |
| **Callback Tekrarı Kontrolü**  | PaymentLinkId bazlı otomatik deduplikasyon                    |
| **Tamamlama Tekrarı Kontrolü** | 30 saniyelik cooldown ile aynı satış birden fazla tamamlanmaz |
| **Durum Takibi**               | `InProgress` → `ReadyToSend` durum geçişleri                  |
| **Terminal Bazlı API Key**     | Her terminal için ayrı `terminalApiKey`                       |

{% hint style="success" %}
Yeni entegrasyonlar için **UniCloud** önerilir. Mevcut Cloud kullanıcıları için bkz. [Cloud'dan UniCloud'a Geçiş Rehberi](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/clouddan-uniclouda-gecis)
{% endhint %}

***

## Çift Aşamalı Kimlik Doğrulama

Cloud'da tek bir `accessToken` yeterliyken, UniCloud'da önce `accessToken` alınıp ardından bu token ile **TerminalApiKey** servisinden cihaza özel `terminalApiKey` üretilmelidir:

```
1. ApiAuthentication/Authenticate
   appToken + apiKey → accessToken_1

2. Merchant/TerminalApiKey/CreateTerminalApikeyForUniCloud
   accessToken_1 + merchantUid + serialNo → terminalApiKey

3. ApiAuthentication/Authenticate
   appToken + terminalApiKey → accessToken_2

4. PaymentLinkIntegration/*
  accessToken_2 +  ile işlem yap
```

***

## Dokümantasyon Yapısı

### [UniCloud Web Servisleri](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/unicloud/unicloud-web-servisleri)

Teknik API endpoint dokümantasyonu. Çift aşamalı kimlik doğrulama, TerminalApiKey servisi ve PaymentLinkIntegration endpoint'lerinin detaylı açıklamaları.


# UniCloud Web Servisleri

UniCloud entegrasyonunda kullanılan web servislerinin dokümantasyonu.

UniCloud entegrasyonunda **üç ana servis** kullanılmaktadır. Cloud'dan farklı olarak çift aşamalı kimlik doğrulama gerektirir.

***

## Servisler

<table><thead><tr><th width="274">Servis</th><th width="100">Aşama</th><th>Açıklama</th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/unicloud/unicloud-web-servisleri/apiauthentication"><strong>ApiAuthentication</strong></a></td><td><code>1. Auth</code></td><td>Kimlik doğrulama servisi. <code>appToken</code> ve <code>apiKey</code> ile <code>accessToken</code> alınır.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/unicloud/unicloud-web-servisleri/terminalapikey"><strong>TerminalApiKey</strong></a></td><td><code>2. Auth</code></td><td>Terminal bazlı API anahtarı üretimi. <code>accessToken</code> ile cihaza özel <code>apiKey</code> alınır. <strong>UniCloud'a özel.</strong></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/unicloud/unicloud-web-servisleri/paymentlinkintegration"><strong>PaymentLinkIntegration</strong></a></td><td><code>İşlem</code></td><td>Ödeme linki operasyonlarının yönetimi. Eşleştirme, ödeme talebi, sorgulama ve iptal işlemleri.</td></tr></tbody></table>

***

## Kimlik Doğrulama Akışı

```
ApiAuthentication (1. Aşama)
│   POST /api/ApiAuthentication/Authenticate
│   Body: { appToken, apiKey }
│   Response: { accessToken }
│
▼
TerminalApiKey (2. Aşama)
│   POST /api/Merchant/TerminalApiKey/CreateTerminalApikeyForUniCloud
│   Header: Authorization: Bearer <accessToken>
│   Body: { merchantUid, serialNo }
│   Response: Terminal API Key
│
▼
PaymentLinkIntegration (İşlem)
    Header: Authorization: Bearer <terminalApiKey>
    Eşleştirme, ödeme talebi, sorgulama, iptal...
```

{% hint style="danger" %}
**Cloud ile Fark:** Cloud'da `ApiAuthentication` sonrası alınan `accessToken` doğrudan kullanılır. UniCloud'da ise bu token ile **TerminalApiKey** servisinden cihaza özel bir `apiKey` üretilir ve PaymentLinkIntegration isteklerinde **bu key** kullanılır.
{% endhint %}

{% hint style="info" %}
**Endpoint İsmi Farkı:** Cloud'daki `PaymentLinkRequest` metodu, UniCloud'da `CreateLinkRequest` olarak adlandırılmıştır. Request/Response yapıları tamamen aynıdır.
{% endhint %}


# ApiAuthentication

UniCloud API sistemine erişim için kimlik doğrulama servisidir.

UniCloud'da çift aşamalı kimlik doğrulamanın **ilk adımıdır**.\
Endpoint yapısı, request ve response formatı Cloud'daki [ApiAuthentication](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/apiauthentication) ile **tamamen aynıdır**.

{% hint style="warning" %}
**Cloud ile tek fark:** UniCloud'da bu adımdan alınan `accessToken`, doğrudan PaymentLinkIntegration servislerinde **kullanılamaz**. Önce [TerminalApiKey](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/unicloud/unicloud-web-servisleri/terminalapikey) servisinden cihaza özel API key üretilmelidir.
{% endhint %}

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>POST</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ApiAuthentication/Authenticate</code></td></tr><tr><td><strong>Base URL</strong></td><td>Servis sağlayıcı tarafından paylaşılır</td></tr></tbody></table>

Request/Response detayı için bkz. [Cloud ApiAuthentication](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/apiauthentication)

***

## Token Kullanım Farkı

| Entegrasyon  | accessToken Kullanımı                                                      |
| ------------ | -------------------------------------------------------------------------- |
| **Cloud**    | `accessToken` → doğrudan PaymentLinkIntegration                            |
| **UniCloud** | `accessToken` → TerminalApiKey → `terminalApiKey` → PaymentLinkIntegration |

***

## Sonraki Adım

Alınan `accessToken` ile [TerminalApiKey](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/unicloud/unicloud-web-servisleri/terminalapikey) servisinden terminal bazlı API key üretilmelidir:

```http
Authorization: Bearer <accessToken>
```


# TerminalApiKey

UniCloud'a özel terminal bazlı API anahtarı üretim servisidir.

UniCloud'da çift aşamalı kimlik doğrulamanın **ikinci adımıdır**.\
[ApiAuthentication](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/unicloud/unicloud-web-servisleri/apiauthentication) üzerinden alınan `accessToken` ile bu servise istek atılarak, hedef POS cihazına özel bir API key üretilir.

{% hint style="danger" %}
Bu servis **sadece UniCloud** entegrasyonunda mevcuttur. Cloud entegrasyonunda bu adım yoktur.
{% endhint %}

***

## CreateTerminalApikeyForUniCloud

Terminal bazlı API anahtarı oluşturur.

### Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>POST</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/Merchant/TerminalApiKey/CreateTerminalApikeyForUniCloud</code></td></tr><tr><td><strong>Auth</strong></td><td><code>Bearer {accessToken}</code> (1. aşamadan alınan)</td></tr></tbody></table>

### Request

#### Headers

```http
Content-Type: application/json
Authorization: Bearer {accessToken}
```

#### Body Parametreleri

<table><thead><tr><th width="196">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>MerchantUid <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Üye iş yeri benzersiz kimlik bilgisi. <strong>Zorunlu</strong></td></tr><tr><td>SerialNo <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Hedef POS cihazının seri numarası. <strong>Zorunlu</strong></td></tr></tbody></table>

#### Request Örneği

```json
{
  "MerchantUid": "MERCHANT_UID",
  "SerialNo": "PAV960000079"
}
```

### Response

<table><thead><tr><th width="196">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">boolean</td><td>İşlemin başarılı olup olmadığı</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı</td></tr><tr><td>Data</td><td align="center">string</td><td>Terminal bazlı API key değeri</td></tr></tbody></table>

#### Başarılı Response Örneği

```json
{
  "Success": true,
  "Message": null,
  "Data": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

{% hint style="info" %}
Dönen `Data` alanı, terminal bazlı API key değerini içerir. Bu key, PaymentLinkIntegration servislerinde `Authorization` header'ında kullanılır.
{% endhint %}

***

## FindMerchant

Seri numarasına göre üye iş yeri bilgilerini sorgular.

### Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/Merchant/TerminalApiKey/FindMerchant</code></td></tr><tr><td><strong>Auth</strong></td><td><code>Bearer {accessToken}</code></td></tr></tbody></table>

### Query Parametreleri

<table><thead><tr><th width="196">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>serialNumber <mark style="color:$danger;"><strong>*</strong></mark></td><td align="center">string</td><td>Sorgulanacak POS cihazının seri numarası. <strong>Zorunlu</strong></td></tr></tbody></table>

#### Request Örneği

```http
GET /api/Merchant/TerminalApiKey/FindMerchant?serialNumber=PAV960000079
Authorization: Bearer {accessToken}
```

{% hint style="warning" %}
**Önemli:** `terminalApiKey` cihaza özeldir. Farklı POS cihazlarına istek göndermek için her cihaz için ayrı key üretilmelidir.
{% endhint %}




---

[Next Page](https://docs.pavopay.dev/oxRiNhIduimkF6hnXo2L/llms-full.txt/1)

