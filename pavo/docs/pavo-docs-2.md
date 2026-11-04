> This is part 2 of 3 of the full documentation (pages 101–200 of 250).
> The content is paginated: fetch every part to see all of it.
> Previous part: https://docs.pavopay.dev/oxRiNhIduimkF6hnXo2L/llms-full.txt
> Next part: https://docs.pavopay.dev/oxRiNhIduimkF6hnXo2L/llms-full.txt/2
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

# PaymentLinkIntegration

UniCloud üzerinden ödeme linki oluşturma ve yönetim işlemlerinin gerçekleştirildiği servistir.

Cloud entegrasyonundaki [PaymentLinkIntegration](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration) servisi ile aynı yapıdadır.\
Tek fark, ödeme talebi endpoint'inin ismi (`PaymentLinkRequest` → `CreateLinkRequest`) ve yetkilendirme token'ıdır (`accessToken` → `terminalApiKey`).

{% hint style="info" %}
UniCloud'da tüm PaymentLinkIntegration istekleri [TerminalApiKey](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/unicloud/unicloud-web-servisleri/terminalapikey) servisinden alınan `terminalApiKey` ile yetkilendirilir.

```http
Authorization: Bearer {terminalApiKey}
```

{% endhint %}

***

## Kullanılabilir Metodlar

<table><thead><tr><th width="300">Method</th><th width="160">Cloud Karşılığı</th><th>Açıklama</th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/pairingrequest"><strong>PairingRequest</strong></a></td><td>Aynı</td><td>Cihaz veya kullanıcı eşleştirme işlemini başlatır</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/unicloud/unicloud-web-servisleri/paymentlinkintegration/createlinkrequest"><strong>CreateLinkRequest</strong></a> ⚡</td><td>PaymentLinkRequest</td><td>Yeni ödeme linki oluşturur veya satış iptali başlatır</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/checkpairing"><strong>CheckPairing</strong></a></td><td>Aynı</td><td>Eşleştirme işleminin durumunu sorgular</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/checklinkrequest"><strong>CheckLinkRequest</strong></a></td><td>Aynı</td><td>Oluşturulmuş ödeme linkinin durum bilgisini sorgular</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/cancellinkrequest"><strong>CancelLinkRequest</strong></a></td><td>Aynı</td><td>Aktif bir ödeme linkini iptal eder / siler</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/updatepaymentlinkrequest"><strong>UpdatePaymentLinkRequest</strong></a></td><td>Aynı</td><td>Mevcut bir ödeme linkinin bilgilerini günceller</td></tr></tbody></table>

{% hint style="warning" %}
**⚡ CreateLinkRequest:** Cloud'daki `PaymentLinkRequest` endpoint'inin UniCloud karşılığıdır. Request/Response yapısı aynıdır, yalnızca endpoint path'i farklıdır.
{% endhint %}

***

## Genel Kullanım Akışı

```
PairingRequest              →  Cihaz eşleştir (tek seferlik)
      ↓
CreateLinkRequest           →  Ödeme talebi oluştur
      ↓
CheckLinkRequest            →  İşlem durumunu sorgula
      ↓
UpdatePaymentLinkRequest    →  Gerekirse güncelle
CancelLinkRequest           →  Gerekirse iptal et
```


# CreateLinkRequest

UniCloud üzerinden satış işlemi veya satış iptali için ödeme linki oluşturma servisidir.

Cloud entegrasyonundaki [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest) metodunun **UniCloud karşılığıdır**.\
Request ve Response yapısı tamamen aynıdır, yalnızca endpoint path'i ve yetkilendirme token'ı farklıdır.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Cloud</th><th>UniCloud</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>POST</code></td><td></td></tr><tr><td><strong>Path</strong></td><td><code>/api/PaymentLinkIntegration/PaymentLinkRequest</code></td><td><code>/api/PaymentLinkIntegration/CreateLinkRequest</code></td></tr><tr><td><strong>Auth</strong></td><td><code>Bearer {accessToken}</code></td><td><code>Bearer {terminalApiKey}</code></td></tr></tbody></table>

***

## Request / Response

Body parametreleri ve response yapısı Cloud'daki [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest) ile **birebir aynıdır**. Tek fark authorization header'ındaki token'dır.

#### Request Örneği

```json
{
  "LinkType": "P",
  "SourceFingerPrint": "1907",
  "SourceTerminalReference": "Kasa-1",
  "PaymentLinkReference": "UC-2026-001",
  "PaymentAmount": 150,
  "CurrencyCode": "TRY",
  "RequestedMethod": "P",
  "ApplicationName": "UniCloud POS",
  "Request": {
    "Sale": {
      "IntegrationSaleType": 1,
      "RefererApp": "Harici Uygulama",
      "RefererAppVersion": "1.0.0",
      "TotalPrice": 150,
      "GrossPrice": 150,
      "AddedSaleItems": [
        {
          "Name": "Ürün A",
          "ItemQuantity": 1,
          "UnitPriceAmount": 150,
          "TotalPriceAmount": 150,
          "TaxGroupCode": "1",
          "UnitName": "Adet"
        }
      ]
    }
  }
}
```

#### Başarılı Response Örneği

```json
{
  "Data": {
    "Id": 892,
    "StatusId": 1,
    "PaymentAmount": 150,
    "RequestTime": "2026-02-24T10:15:30.123456",
    "LinkType": "P",
    "SourceTerminalReference": "Kasa-1",
    "PaymentLinkReference": "UC-2026-001",
    "RequestedMethod": "P",
    "ApplicationName": "UniCloud POS"
  },
  "Success": true,
  "Message": null
}
```

***

## İlgili Sayfalar

* [Cloud PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest) — Tüm parametre detayları
* [Cloud - UniCloud Methodlar](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar) — Desteklenen satış türleri
* [CheckLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/checklinkrequest) — İşlem durumu sorgulama


# Cloud'dan UniCloud'a Geçiş

Cloud entegrasyonundan UniCloud entegrasyonuna geçiş rehberi. Adım adım değişiklikler ve avantajlar.

Bu sayfa, mevcut Cloud entegrasyonunuzdan UniCloud'a geçiş sürecini adım adım açıklar. UniCloud, Cloud'un geliştirilmiş yeni versiyonudur ve aynı satış methodlarını destekler.

***

## Neden UniCloud'a Geçmelisiniz?

UniCloud, Cloud'a kıyasla aşağıdaki iyileştirmeleri sunar:

| Özellik                        | Cloud                                   | UniCloud                                                            |
| ------------------------------ | --------------------------------------- | ------------------------------------------------------------------- |
| **Askıdaki Satış Desteği**     | Yok — her istek anında işlenir          | Var — kesinti sonrası satış kaldığı yerden devam eder               |
| **Crash Recovery**             | Yok — bağlantı kopması satışı kaybeder  | Var — sunucuya önceden bildirim gönderilir                          |
| **Callback Tekrarı Kontrolü**  | Yok — aynı sonuç birden fazla gelebilir | Var — PaymentLinkId bazlı otomatik deduplikasyon                    |
| **Tamamlama Tekrarı Kontrolü** | Yok                                     | Var — 30 saniyelik cooldown ile aynı satış birden fazla tamamlanmaz |
| **Cloud Durum Takibi**         | Yok                                     | Var — `InProgress` → `ReadyToSend` durum geçişleri                  |
| **Terminal Bazlı API Key**     | Yok — tek token ile çalışılır           | Var — her terminal için ayrı `terminalApiKey`                       |

***

## Geçiş Adımları

### 1. Base URL'yi Değiştirin

| Ortam    | Cloud                                        | UniCloud                                |
| -------- | -------------------------------------------- | --------------------------------------- |
| **Prod** | `https://overpay.overtech.com.tr/api/`       | `https://unicloud.overtech.com.tr/api/` |
| **Demo** | `https://overpaywsdemo.overtech.com.tr/api/` | `https://unicloud.overtech.com.tr/api/` |

### 2. Kimlik Doğrulama Akışını Güncelleyin

Cloud'da tek adımlı kimlik doğrulama vardır. UniCloud'da **iki adımlı** kimlik doğrulama kullanılır.

#### Cloud (Eski — Tek Adım)

```
ApiAuthentication → accessToken → Tüm API çağrılarında kullan
```

**Endpoint:** `POST /api/ApiAuthentication`

#### UniCloud (Yeni — İki Adım)

```
Adım 1: ApiAuthentication → accessToken
Adım 2: TerminalApiKey (CreateTerminalApikeyForUniCloud) → terminalApiKey
         → PaymentLink API çağrılarında terminalApiKey kullan
```

**Adım 1:** `POST /api/ApiAuthentication` — aynı istek/yanıt formatı

**Adım 2:** `POST /api/Merchant/TerminalApiKey/CreateTerminalApikeyForUniCloud`

```json
// Header: Authorization: Bearer {accessToken}
// Body:
{
  "MerchantUid": "MERCHANT_UID",
  "SerialNo": "PAV960000079"
}
```

```json
// Yanıt:
{
  "Success": true,
  "Message": null,
  "Data": "eyJhbGci..."
}
```

{% hint style="warning" %}
`terminalApiKey`, PaymentLink API çağrılarında (CreateLinkRequest, CheckLinkRequest vb.) `Authorization: Bearer {terminalApiKey}` olarak kullanılır. `accessToken` değil!
{% endhint %}

Detay: [ApiAuthentication](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/unicloud/unicloud-web-servisleri/apiauthentication) · [TerminalApiKey](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/unicloud/unicloud-web-servisleri/terminalapikey)

### 3. Ödeme Talebi Endpoint'ini Değiştirin

Ödeme talebi oluşturmak için kullanılan endpoint adı değişmiştir. **İstek ve yanıt formatı aynıdır.**

| İşlem                | Cloud                      | UniCloud                          |
| -------------------- | -------------------------- | --------------------------------- |
| Ödeme talebi oluştur | `PaymentLinkRequest`       | `CreateLinkRequest`               |
| Eşleştirme           | `PairingRequest`           | `PairingRequest` (aynı)           |
| Eşleştirme kontrol   | `CheckPairing`             | `CheckPairing` (aynı)             |
| Talep sorgula        | `CheckLinkRequest`         | `CheckLinkRequest` (aynı)         |
| Talep iptal          | `CancelLinkRequest`        | `CancelLinkRequest` (aynı)        |
| Talep güncelle       | `UpdatePaymentLinkRequest` | `UpdatePaymentLinkRequest` (aynı) |

**Cloud:**

```
POST https://overpay.overtech.com.tr/api/PaymentLinkIntegration/PaymentLinkRequest
Authorization: Bearer {accessToken}
```

**UniCloud:**

```
POST https://unicloud.overtech.com.tr/api/PaymentLinkIntegration/CreateLinkRequest
Authorization: Bearer {terminalApiKey}
```

{% hint style="info" %}
`Request` alanının içeriği (Sale modeli) hiç değişmemiştir. Mevcut `Sale`, `AddedSaleItems` ve diğer alanları aynen kullanmaya devam edebilirsiniz.
{% endhint %}

Detay: [CreateLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/unicloud/unicloud-web-servisleri/paymentlinkintegration/createlinkrequest)

### 4. Satış Methodları — Değişiklik Yok

Tüm satış methodları (`IntegrationSaleType` değerleri, `Sale` modeli yapısı) Cloud ve UniCloud'da **birebir aynı** şekilde çalışır. Herhangi bir kod değişikliği gerekmez.

Tam liste: [Cloud - UniCloud Methodlar](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar)

***

## Hızlı Geçiş Kontrol Listesi

Aşağıdaki kontrol listesiyle geçişinizin eksiksiz olduğundan emin olun:

* [ ] Base URL'yi `unicloud.overtech.com.tr` olarak güncelleyin
* [ ] Kimlik doğrulama akışına `TerminalApiKey` adımını ekleyin
* [ ] PaymentLink API çağrılarında `accessToken` yerine `terminalApiKey` kullanın
* [ ] `PaymentLinkRequest` endpoint'ini `CreateLinkRequest` olarak değiştirin
* [ ] Diğer endpoint'lerin (`CheckLinkRequest`, `CancelLinkRequest` vb.) yalnızca base URL'lerini güncelleyin
* [ ] `Sale` model yapısında bir değişiklik gerekmediğini doğrulayın
* [ ] Demo ortamında test edin
* [ ] Prod ortamına geçiş yapın

***

## Sık Sorulan Sorular

| Soru                                           | Cevap                                                                      |
| ---------------------------------------------- | -------------------------------------------------------------------------- |
| Mevcut Cloud eşleştirmelerim geçerli mi?       | Hayır. POS cihazlarını UniCloud üzerinden yeniden eşleştirmeniz gerekir.   |
| Sale modeli değişti mi?                        | Hayır. Tüm alanlar (`IntegrationSaleType`, `AddedSaleItems`, vb.) aynıdır. |
| Cloud ve UniCloud aynı anda kullanılabilir mi? | Evet, ancak önerilmez. Geçiş sonrası Cloud'u devre dışı bırakın.           |
| CheckLinkRequest yanıt formatı aynı mı?        | Evet. `HasError`, `ErrorCode`, `Message`, `Data` aynıdır.                  |


# Cloud - UniCloud Methodlar

Cloud ve UniCloud entegrasyonlarında kullanılabilecek satış methodlarının listesidir.

Cloud ve UniCloud entegrasyonlarında desteklenen tüm satış methodları aşağıda listelenmiştir.\
Her method, ilgili servise `Request` alanı içerisinde `Sale` modeli olarak gönderilir:

* **Cloud** → [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest)
* **UniCloud** → [CreateLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/unicloud/unicloud-web-servisleri/paymentlinkintegration/createlinkrequest)

<table><thead><tr><th width="120">Tür</th><th width="274">Method</th><th>Açıklama</th><th width="120">Kullanım</th></tr></thead><tbody><tr><td><code>1</code></td><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/completesale">CompleteSale</a></td><td>Ürün bazlı satış işlemi</td><td>Cloud / UniCloud</td></tr><tr><td><code>3</code></td><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/currentsale">CurrentSale</a></td><td>Cari ödeme (tutar bazlı)</td><td>Cloud / UniCloud</td></tr><tr><td><code>2</code></td><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/advancesale">AdvanceSale</a></td><td>Avans / kapora ödemesi</td><td>Cloud / UniCloud</td></tr><tr><td><code>4</code></td><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/jewellerysale">JewellerySale</a></td><td>Kuyum satışı (özel matrah)</td><td>Cloud / UniCloud</td></tr><tr><td><code>5</code></td><td><a href="broken://pages/r74M9dEoAA5D7VopPDXh">RestaurantSale</a></td><td>Restoran satışı (adisyon bilgili)</td><td>Cloud / UniCloud</td></tr><tr><td><code>8</code></td><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/collectioninvoice">CollectionInvoice</a></td><td>Fatura tahsilatı</td><td>Cloud / UniCloud</td></tr><tr><td><code>0</code></td><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/cancelsale">CancelSale</a></td><td>Satış iptali (void / refund)</td><td>Cloud / UniCloud</td></tr><tr><td><code>6</code></td><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/partialreturn">PartialReturn</a></td><td>Kısmi iade</td><td>Cloud / UniCloud</td></tr><tr><td><code>9</code></td><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/partialreturnforcollectioninvoice">PartialReturnForCollectionInvoice</a></td><td>Tahsilat faturası kısmi iade</td><td>Cloud / UniCloud</td></tr><tr><td><code>7</code></td><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/partialreturnforadvancesale">PartialReturnForAdvanceSale</a></td><td>Avans kısmi iade</td><td>Cloud / UniCloud</td></tr></tbody></table>


# CompleteSale - Satış

Standart satış işlemlerinin gerçekleştirildiği servistir.

Müşteriden belirli bir tutarı tahsil etmek için kullanılan en yaygın işlem türüdür.\
Sepet içeriği, ödeme bilgileri ve müşteri bilgileri ile birlikte satış başlatılır.

{% hint style="info" %}
**IntegrationSaleType:** `1`\
**RequestedMethod:** `P`
{% endhint %}

***

## Kullanım

Cloud ve UniCloud entegrasyonlarında bu method, [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest) servisinin `Request` alanı içerisinde gönderilir.

***

## Sale

<table><thead><tr><th width="302">Anahtar</th><th width="107">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>IntegrationSaleType <mark style="color:$danger;"><strong>*</strong></mark></td><td>int</td><td><code>1</code> olarak gönderilmelidir. <strong>Zorunlu</strong></td></tr><tr><td>MainDocumentType <mark style="color:$danger;"><strong>*</strong></mark></td><td>int</td><td>Ana belge tipi. <code>1</code> (e-Fatura), <code>9</code> (Gider Pusulası) veya <code>16</code> (Serbest Gider Pusulası). <strong>Zorunlu</strong></td></tr><tr><td>RefererApp <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Entegrasyon yapan uygulama adı. Boş olamaz. <strong>Zorunlu</strong></td></tr><tr><td>RefererAppVersion <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Uygulama versiyonu. Boş olamaz. <strong>Zorunlu</strong></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/addedsaleitems">AddedSaleItems</a> <mark style="color:$danger;"><strong>*</strong></mark></td><td>array</td><td>Satış kalemleri listesi. En az 1 ürün içermeli. <strong>Zorunlu</strong></td></tr><tr><td>GrossPrice <mark style="color:$danger;"><strong>*</strong></mark></td><td>double</td><td>Toplam brüt fiyat. Bedelsiz satış değilse > 0 olmalı. <strong>Zorunlu</strong></td></tr><tr><td>TotalPrice <mark style="color:$danger;"><strong>*</strong></mark></td><td>double</td><td>Toplam net fiyat. Bedelsiz satış değilse ≥ 0 olmalı. <strong>Zorunlu</strong></td></tr><tr><td>OrderNo</td><td>string</td><td>Benzersiz sipariş numarası. Daha önce kullanılan son <strong>20</strong> adet değeri kontrol eder</td></tr><tr><td>CurrencyCode</td><td>string</td><td>Para birimi kodu. Default: <code>"TRY"</code></td></tr><tr><td>ExchangeRate</td><td>double</td><td>Döviz kuru. CurrencyCode ≠ "TRY" ise zorunlu. Default: <code>1.0</code></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/priceeffect">PriceEffect</a></td><td>object</td><td>Satış bazlı indirim/artış bilgileri</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/customerparty">CustomerParty</a></td><td>object</td><td>Müşteri bilgileri. Tutar > 12000 TL ise zorunlu. Serbest Gider Pusulası'nda TCKN sahibi gerçek kişi olmalıdır.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/returncodeinformation">ReturnCodeInformation</a></td><td>object</td><td>İade kodu bilgileri. Yalnızca <code>MainDocumentType = 16</code> (Serbest Gider Pusulası) ile kullanılır; gönderilirse eksiksiz olmalı, gönderilmezse POS ekranından alınır.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/paymentinformations">PaymentInformations</a></td><td>array</td><td>Ödeme aracı bilgileri listesi</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/externalpayments">ExternalPayments</a></td><td>array</td><td>Harici ödeme bilgileri listesi</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/allowedpaymentmediators">AllowedPaymentMediators</a></td><td>array</td><td>İzin verilen ödeme araçları listesi</td></tr><tr><td>SendEMailNotification</td><td>boolean</td><td>E-posta bildirimi gönderilsin mi. Default: <code>false</code></td></tr><tr><td>SendPhoneNotification</td><td>boolean</td><td>SMS bildirimi gönderilsin mi. Default: <code>false</code></td></tr><tr><td>NotificationEMail</td><td>string</td><td>Bildirim e-posta adresi. Geçerli e-posta formatı olmalı</td></tr><tr><td>NotificationPhone</td><td>string</td><td>Bildirim telefon numarası. Maksimum 15 karakter</td></tr><tr><td>DocumentNote</td><td>string/array</td><td>Belge notu. String veya array olabilir</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/additionalinfo">AdditionalInfo</a></td><td>array</td><td>Ek bilgiler (Key-Value çiftleri)</td></tr><tr><td>SelectedSlots</td><td>array</td><td>Kart okuyucu slotları. Örn: <code>["rf", "icc", "magneticStripe", "qr", "manual"]</code></td></tr><tr><td>AllowDismissCardRead</td><td>boolean</td><td>Kart okuma iptal edilebilir mi. Default: <code>true</code></td></tr><tr><td>CardReadTimeout</td><td>int</td><td>Kart okuma timeout süresi (saniye). Default: <code>60</code></td></tr><tr><td>SendResponseBeforePrint</td><td>boolean</td><td>Yazdırmadan önce cevap dönsün mü. Default: <code>true</code></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation">ReceiptInformation</a></td><td>object</td><td>Fiş bilgileri ve yazdırma ayarları</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/abandonoptions">AbandonOptions</a></td><td>object</td><td>Vazgeçme durumunda davranış ayarları</td></tr><tr><td>ShowCreditCardMenu</td><td>boolean</td><td>Kredi kartı menüsü gösterilsin mi. Default: <code>true</code></td></tr><tr><td>TryAgainOnPaymentFailure</td><td>boolean</td><td>Ödeme hatasında yeniden denensin mi</td></tr><tr><td>InstallmentCount</td><td>int</td><td>Taksit sayısı</td></tr><tr><td>ReturnUrl</td><td>string</td><td>İşlem sonrası dönüş URL'i</td></tr><tr><td>DocumentProfile</td><td>string</td><td>Bir satış başvurusunun hangi finansal doküman kuralına tabi olacağını belirleyen profil tanımı. Şarjanlık ve Tıbbi Cihaz gibi tanımlamalar bu profilde tanımlanmalıdır.</td></tr></tbody></table>

***

## Serbest Gider Pusulası ile Satış

`MainDocumentType = 16` gönderildiğinde satışın belgesi **Serbest Gider Pusulası** olarak düzenlenir. Bu değer istekte yalnızca **CompleteSale** ile gönderilebilir; diğer satış methodları `MainDocumentType = 16` gönderilen isteği reddeder.

Belgenin tamamı, zorunlu bilgiler ve hata kodları için bkz. [Serbest Gider Pusulası](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/bilgilendirme/serbest-gider-pusulasi).

Kısmi iadede belge tipi istekle gönderilmez: iade edilen satışa ve mükellefe tanımlı uygulamaya göre POS tarafından seçilir. Bu akış için bkz. [PartialReturn - Kısmi İade](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/partialreturn-kismi-iade).

Regülasyon gereği bu belgede müşteri ve iade kodu bilgileri zorunludur. Bilgiler istekle gönderilebilir ya da ödeme ekranına geçilmeden önce POS'ta açılan **Müşteri ve İade Bilgisi** ekranından alınır.

### Doğrulamalar

* Müşteri **TCKN sahibi gerçek kişi** olmalıdır (`CustomerType = 1`); nihai tüketici, yabancı ve VKN sahibi müşteri kabul edilmez (hata 249).
* Müşteri **e-fatura mükellefi** olamaz (hata 149).
* [ReturnCodeInformation](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/returncodeinformation) gönderilirse **eksiksiz ve geçerli** olmalıdır; alanlardan herhangi biri eksik ya da geçersizse istek reddedilir (hata 255).
* İade kodu alanları yalnızca `ReturnCodeInformation` içinde ve sözleşmedeki adlarla gönderilir. Farklı adla gönderilen alan okunmaz; `CustomerParty` içinde gönderilen iade kodu alanları da okunmaz ve istek 255 hatasıyla reddedilir.

### Ekran davranışı

Müşteri ve iade bilgisi ekranının açılıp açılmayacağı `AskCustomer`, `CustomerParty` ve `ReturnCodeInformation` üçlüsünden çözülür:

| AskCustomer | CustomerParty | ReturnCodeInformation | Ekran   | Müşteri alanları     | İade kodu alanları  |
| ----------- | ------------- | --------------------- | ------- | -------------------- | ------------------- |
| true        | yok           | yok                   | açılır  | boş, düzenlenebilir  | boş, düzenlenebilir |
| true        | var           | yok                   | açılır  | dolu, düzenlenebilir | boş, düzenlenebilir |
| true        | yok           | var                   | açılır  | boş, düzenlenebilir  | dolu, salt-okunur   |
| true        | var           | var                   | açılır  | dolu, düzenlenebilir | dolu, salt-okunur   |
| false       | var           | var                   | atlanır | —                    | —                   |
| false       | var           | yok                   | açılır  | dolu, salt-okunur    | boş, düzenlenebilir |

İstekle gelen bilgi ekranda yalnızca gösterilir; müşteri bilgisi bunun istisnasıdır: `AskCustomer = true` bilginin ekranda sorulmasını (ve gerekiyorsa düzeltilmesini) talep ettiği anlamına gelir.

{% hint style="warning" %}
`AskCustomer` **false** gönderilip `ReturnCodeInformation` da gönderildiğinde ekran açılmaz. Bu durumda `CustomerParty` gönderilmemişse belge düzenlenemez ve satış 249 hatasıyla reddedilir.
{% endhint %}

Alınan müşteri ve iade kodu bilgileri satış tamamlanırken birleştirilerek belgeye yazılır.

Kısmi iadenin Serbest Gider Pusulası ile sonuçlandığı akış için bkz. [PartialReturn - Kısmi İade](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/partialreturn-kismi-iade).

***

## Örnek İstek

Aşağıdaki örnek Rest yapısında gönderilen bir CompleteSale isteğini gösterir.Intent ile gönderimde "TransactionHandle" öğesi gönderilmez. Örnekteki tüm içeriğin gönderilmesi zorunlu değildir. Kullanım senaryosuna göre düzenlenmelidir.

```json
 {
   "TransactionHandle": {
        "SerialNumber": "N860W6C0833",
        "Fingerprint": "test",
        "TransactionSequence": 68,
        "TransactionDate": "2026-05-20T10:32:19.149280"
    },
  "Sale": {
    "RefererApp": "Harici Uygulama",
    "RefererAppVersion": "1.0.0",
    "OrderNo": "0000000000ABC00025",
    "MainDocumentType": 1,
    "GrossPrice": 20,
    "TotalPrice": 20,
    "CurrencyCode": "TRY",
    "ExchangeRate": 1,
    "PriceEffect": {
      "Type": 2,
      "Rate": 10,
      "Amount": null
    },
    "SendPhoneNotification": false,
    "SendEMailNotification": true,
    "NotificationPhone": "",
    "DocumentNote": "",
    "Reserved03": "",
    "NotificationEMail": "me@info.com",
    "ShowCreditCardMenu": false,
    "SelectedSlots": [
      "rf",
      "icc",
      "manual",
      "qr",
      "magneticStripe"
    ],
    "EnableAllTerminalsOnRetry": false,
    "AllowDismissCardRead": false,
    "CardReadTimeout": 30,
    "SkipAmountCash": false,
    "CancelPaymentLater": true,
    "AskCustomer": false,
    "SendResponseBeforePrint": false,
    "TryAgainOnPaymentFailure": true,
    "ReferOtherMediatorsToRetryPayment": true,
    "AbandonOptions": {
      "IsVoid": true,
      "EnableRefundMediatorsOnVoidFailure": true
    },
    "ContinuePaymentWithCardInserted": true,
    "HeadUnmaskedCardNumber": 4,
    "TailUnmaskedCardNumber": 4,
    "AddedSaleItems": [
      {
        "Name": "Gofret",
        "IsGeneric": false,
        "UnitCode": "KGM",
        "TaxGroupCode": "KDV10",
        "ItemQuantity": 1,
        "UnitPriceAmount": 20,
        "GrossPriceAmount": 20,
        "TotalPriceAmount": 20,
        "ReservedText": "TEST0001",
        "PriceEffect": {
          "Type": 1,
          "Rate": 10,
          "Amount": null
        }
      }
    ],
    "PaymentInformations": [
            {
                "Mediator": 2,
                "Amount": 15,
                "CurrencyCode": "TRY",
                "ExchangeRate": 1,
                "ExternalReferenceText": "xrkgrtkvr1234"
            },
            {
                "Mediator": 1,
                "Amount": 1.2
            }
        ],
    "AllowedPaymentMediators": [
      {
        "Mediator": 2
      },
      {
        "Mediator": 1
      }
    ],
    "ReceiptInformation": {
      "ReceiptImageEnabled": true,
      "ReceiptJsonEnabled": false,
      "ReceiptTextEnabled": false,
      "ReceiptWidth": "58mm",
      "PrintCustomerReceipt": true,
      "PrintCustomerReceiptCopy": true,
      "PrintMerchantReceipt": true,
      "EnableExchangeRateField": true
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
    },
    "AdditionalInfo": [
      {
        "Key": "Test",
        "Value": "Test",
        "Print": true
      }
    ],
    "TopPrintableItems": [
      {
        "type": "dSpace",
        "height": 20
      },
      {
        "type": "dText",
        "alignment": "center",
        "fontSize": 24,
        "text": "Ücretsiz Ürünler",
        "fontWeight": "bold"
      },
      {
        "type": "dLine",
        "dashWidth": 4
      },
      {
        "type": "dSpace",
        "height": 20
      }
    ],
    "BottomPrintableItems": [
      {
        "type": "dSpace",
        "height": 20
      },
      {
        "type": "dText",
        "alignment": "center",
        "fontSize": 24,
        "text": "Ücretsiz Ürünler",
        "fontWeight": "bold"
      },
      {
        "type": "dLine",
        "dashWidth": 4
      },
      {
        "type": "dSpace",
        "height": 20
      },
      {
        "type": "dList",
        "children": [
          {
            "type": "dText",
            "alignment": "left",
            "text": "1 Adet",
            "offset": 0
          },
          {
            "type": "dText",
            "alignment": "right",
            "text": "Ketçap",
            "offset": 0,
            "rightMargin": 134
          },
          {
            "type": "dText",
            "alignment": "right",
            "text": "0 TL"
          }
        ]
      },
      {
        "type": "dList",
        "children": [
          {
            "type": "dText",
            "alignment": "left",
            "text": "1 Adet",
            "offset": 0
          },
          {
            "type": "dText",
            "alignment": "right",
            "text": "Mayonez",
            "offset": 0,
            "rightMargin": 134
          },
          {
            "type": "dText",
            "alignment": "right",
            "text": "0 TL"
          }
        ]
      },
      {
        "type": "dList",
        "children": [
          {
            "type": "dText",
            "alignment": "left",
            "text": "1 Adet",
            "offset": 0
          },
          {
            "type": "dText",
            "alignment": "right",
            "text": "Kova Boy Patates",
            "offset": 0,
            "leftMargin": 200
          },
          {
            "type": "dText",
            "alignment": "right",
            "text": "0 TL"
          }
        ]
      },
      {
        "type": "dSpace",
        "height": 20
      },
      {
        "type": "dLine",
        "dashWidth": 15
      },
      {
        "type": "dText",
        "alignment": "center",
        "fontSize": 24,
        "text": "TEK SEFERDE YAPACAĞINIZ 500₺ VE ÜZERİ ALIŞVERİŞLERDE 50₺İNDİRİM SİZLERİ BEKLİYOR"
      }
    ]
  }
}
```

***

## Örnek Cevap

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "TransactionHandle": {
        "SerialNumber": "N860W6C0833",
        "Fingerprint": "SPRD/sl8541e_1h10_oversea/sl8541e_1h10:9/PPR1.180610.011/245:user/release-keys",
        "TransactionSequence": 68,
        "TransactionDate": "2026-05-20T10:32:19.149280"
    },
    "Data": {
        "Id": 0,
        "SaleNumber": "QlZ255yDzj",
        "IsOffline": true,
        "OrderNo": "0000000000ABC00025",
        "TypeId": 1,
        "StatusId": 4,
        "SaleDate": "2026-05-20T10:41:16.918900",
        "GrossPrice": 20.0,
        "TotalPrice": 16.2,
        "CurrencyCode": "TRY",
        "ExchangeRate": 1.0,
        "TotalVATAmount": 1.47,
        "MerchantId": 270,
        "TerminalId": 84508,
        "TerminalSerialNo": "N860W6C0833",
        "ApplicationId": 24,
        "Reserved01": "[{\"Key\":\"Test\",\"Value\":\"Test\",\"Print\":true}]",
        "Reserved03": "",
        "MultiPayment": true,
        "MultiDocument": false,
        "GMUVersion": "1.0.1",
        "OwnerBranchId": 1527,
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
                "Name": "Gofret",
                "ItemQuantity": 1.0,
                "UnitPriceAmount": 20.0,
                "GrossPriceAmount": 20.0,
                "TotalPriceAmount": 16.2,
                "VATAmount": 1.47,
                "VATRate": 10.0,
                "ReservedText": "TEST0001",
                "UnitName": "KG",
                "TaxGroupId": 75,
                "IsGeneric": false,
                "ConvertedTotal": 16.2
            }
        ],
        "AddedPriceEffects": [
            {
                "Id": 0,
                "SaleId": 0,
                "StatusId": 0,
                "PriceEffectTypeId": 1,
                "PriceEffectAmount": 2.0,
                "PriceEffectRate": 10.0,
                "ConvertedEffectAmount": 2.0
            },
            {
                "Id": 0,
                "SaleId": 0,
                "StatusId": 0,
                "PriceEffectTypeId": 2,
                "PriceEffectAmount": 1.8,
                "PriceEffectRate": 10.0,
                "ConvertedEffectAmount": 1.8
            }
        ],
        "AddedPayments": [
            {
                "Id": 0,
                "SaleId": 0,
                "StatusId": 2,
                "MerchantId": 270,
                "PaymentAmount": 15.0,
                "ReservedText": "743203",
                "PaymentTypeId": 2,
                "PaymentMediatorId": 2,
                "OperationTypeId": 1,
                "IsExternal": false,
                "OnlinePayment": {
                    "Id": 0,
                    "PaymentId": 0,
                    "SaleId": 0,
                    "PaymentMediatorId": 2,
                    "CardNo": "5282********7979",
                    "TransactionNo": "2",
                    "BatchNo": "582",
                    "AuthorizationCode": "743203",
                    "Online": "614003198666",
                    "AcquirerTransaction": "0000614003198666",
                    "AcquirerName": "Test Bankası",
                    "AcquirerId": "1",
                    "ResponseCode": "00",
                    "AdditionalData": "{\"CardDomainText\":\"Yurt İçi\",\"CardBrandText\":\"MasterCard\",\"CardTypeText\":\"Debit\",\"IssuerId\":1,\"TerminalId\":\"10007573\",\"AcquirerSectionName\":null}"
                },
                "CurrencyCode": "TRY",
                "ExchangeRate": 1.0,
                "ConvertedTotal": 15.0,
                "MediatorPaymentReference": "QlZ255yDzj-2026-05-20T10:41:10.006447",
                "ExternalReferenceText": "xrkgrtkvr1234",
                "ExternalReference": "xrkgrtkvr1234"
            },
            {
                "Id": 0,
                "SaleId": 0,
                "StatusId": 2,
                "MerchantId": 270,
                "PaymentAmount": 1.2,
                "PaymentTypeId": 1,
                "PaymentMediatorId": 1,
                "OperationTypeId": 1,
                "IsExternal": false,
                "CashPayment": {
                    "Id": 0,
                    "PaymentId": 0,
                    "SaleId": 0,
                    "GivenAmount": 1.2,
                    "ChangeAmount": 0.0
                },
                "CurrencyCode": "TRY",
                "ExchangeRate": 1.0,
                "ConvertedTotal": 1.2,
                "MediatorPaymentReference": "QlZ255yDzj-2026-05-20T10:41:12.093229",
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
                "InvoiceNo": "API2026000000184",
                "DocumentNo": "019e4454-ed51-76eb-b245-20257516a939",
                "Type": {
                    "Id": 2,
                    "Name": "E-Arşiv",
                    "Cancellable": true
                }
            }
        ],
        "SaleUid": "019e4454-d145-7ebc-ba82-644f1a3b6c10",
        "IsInFlightSale": false,
        "CancelRequested": false,
        "SaleInquieryLink ": "pdemo.overtech.com.tr/QlZ255yDzj",
        "SaleInquieryLink": "pdemo.overtech.com.tr/QlZ255yDzj",
        "IsSuspendedSale": false,
        "RemainingPaymentAmount": 16.2,
        "Taxes": [
            {
                "TaxRate": 10.0,
                "TotalTaxAmount": 1.47,
                "TotalAmount": 16.2
            }
        ]
    }
}
```

***

## İlgili Sayfalar

* [İşlem Türleri](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-musteri-entegrasyonu/islem-turleri)
* [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest)
* [Sale Modeli](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/sale)
* [AddedSaleItems](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/addedsaleitems)


# CurrentSale - Cari Ödeme

Cari Ödeme işlemlerinin gerçekleştirildiği servistir.

Cari hesap üzerinden yapılan ödeme işlemidir. Fatura bilgileri ile birlikte müşteriden tahsilat yapılır.

{% hint style="info" %}
**IntegrationSaleType:** `3`\
**RequestedMethod:** `P`
{% endhint %}

***

## Kullanım

Cloud ve UniCloud entegrasyonlarında bu method, [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest) servisinin `Request` alanı içerisinde gönderilir.

***

## Sale

<table><thead><tr><th width="302">Anahtar</th><th width="107">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>IntegrationSaleType <mark style="color:$danger;"><strong>*</strong></mark></td><td>int</td><td><code>3</code> olarak gönderilmelidir. <strong>Zorunlu</strong></td></tr><tr><td>RefererApp <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Entegrasyon yapan uygulama adı. Boş olamaz. <strong>Zorunlu</strong></td></tr><tr><td>RefererAppVersion <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Uygulama versiyonu. Boş olamaz. <strong>Zorunlu</strong></td></tr><tr><td>TotalAmount <mark style="color:$danger;"><strong>*</strong></mark></td><td>double</td><td>Toplam tutar. > 0 olmalı. <strong>Zorunlu</strong></td></tr><tr><td>SaleReason <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Satış nedeni. Boş olamaz. <strong>Zorunlu</strong></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/invoicedata">InvoiceData</a> <mark style="color:$danger;"><strong>*</strong></mark></td><td>array</td><td>Fatura bilgileri listesi. Maksimum 15 fatura, boş liste gönderilemez. <strong>Zorunlu</strong></td></tr><tr><td>CurrencyCode</td><td>string</td><td>Para birimi kodu. Default: <code>"TRY"</code></td></tr><tr><td>ExchangeRate</td><td>double</td><td>Döviz kuru. CurrencyCode ≠ "TRY" ise zorunlu. Default: <code>1.0</code></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/customerparty">CustomerParty</a></td><td>object</td><td>Müşteri bilgileri. Tutar > 7500 TL ise zorunlu</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/paymentinformations">PaymentInformations</a></td><td>array</td><td>Ödeme aracı bilgileri listesi</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/externalpayments">ExternalPayments</a></td><td>array</td><td>Harici ödeme bilgileri listesi</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/allowedpaymentmediators">AllowedPaymentMediators</a></td><td>array</td><td>İzin verilen ödeme araçları listesi</td></tr><tr><td>SendEMailNotification</td><td>boolean</td><td>E-posta bildirimi gönderilsin mi. Default: <code>false</code></td></tr><tr><td>SendPhoneNotification</td><td>boolean</td><td>SMS bildirimi gönderilsin mi. Default: <code>false</code></td></tr><tr><td>NotificationEMail</td><td>string</td><td>Bildirim e-posta adresi</td></tr><tr><td>NotificationPhone</td><td>string</td><td>Bildirim telefon numarası</td></tr><tr><td>SelectedSlots</td><td>array</td><td>Kart okuyucu slotları. Örn: <code>["rf", "icc", "magneticStripe", "qr", "manual"]</code></td></tr><tr><td>AllowDismissCardRead</td><td>boolean</td><td>Kart okuma iptal edilebilir mi. Default: <code>true</code></td></tr><tr><td>CardReadTimeout</td><td>int</td><td>Kart okuma timeout süresi (saniye). Default: <code>60</code></td></tr><tr><td>SendResponseBeforePrint</td><td>boolean</td><td>Yazdırmadan önce cevap dönsün mü. Default: <code>true</code></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation">ReceiptInformation</a></td><td>object</td><td>Fiş bilgileri ve yazdırma ayarları</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/abandonoptions">AbandonOptions</a></td><td>object</td><td>Vazgeçme durumunda davranış ayarları</td></tr><tr><td>ShowCreditCardMenu</td><td>boolean</td><td>Kredi kartı menüsü gösterilsin mi. Default: <code>true</code></td></tr><tr><td>SkipAmountCash</td><td>boolean</td><td>Nakit tutar girişi atlanabilir mi</td></tr><tr><td>TryAgainOnPaymentFailure</td><td>boolean</td><td>Ödeme hatasında yeniden denensin mi</td></tr><tr><td>InstallmentCount</td><td>int</td><td>Taksit sayısı</td></tr><tr><td>OrderNo</td><td>string</td><td>Sipariş numarası</td></tr><tr><td>ReturnUrl</td><td>string</td><td>İşlem sonrası dönüş URL'i</td></tr><tr><td>ReferOtherMediatorsToRetryPayment</td><td>boolean</td><td>Ödeme hatasında diğer ödeme araçlarına yönlendirilsin mi. Default: <code>true</code></td></tr></tbody></table>

***

## Örnek İstek

```json
{
  "LinkType": "P",
  "SourceFingerPrint": "1907",
  "SourceTerminalReference": "Kasa-1",
  "PaymentLinkReference": "CARI-2026-001",
  "PaymentAmount": 500,
  "CurrencyCode": "TRY",
  "RequestedMethod": "P",
  "ApplicationName": "Muhasebe Sistemi",
  "Request": {
    "Sale": {
      "IntegrationSaleType": 3,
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
      "NotificationPhone": "905359470484",
      "ShowCreditCardMenu": false,
      "PaymentInformations": [
        {
          "Mediator": 1,
          "Amount": 500.0
        }
      ],
      "CustomerParty": {
        "CustomerType": 1,
        "FirstName": "HAKAN",
        "FamilyName": "COŞKUN",
        "TaxNumber": "66943147370",
        "Phone": "5325112510",
        "Country": "Türkiye",
        "City": "ORDU",
        "District": "ALTİNORDU"
      }
    }
  }
}
```

***

## Örnek Cevap

```json
{
  "HasError": false,
  "ErrorCode": null,
  "Message": null,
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
    "TerminalSerialNo": "PAV960000079",
    "Reserved01": "Cari İşlem Tahsilatı",
    "Reserved02": "BelgeEkstreTarihi:21.03.2025/BelgeEkstreNo:GYD2025000000248-BelgeEkstreTarihi:22.03.2025/BelgeEkstreNo:GYD2025000000249-",
    "RefererApp": "Harici Uygulama",
    "RefererAppVersion": "1.0.0",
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
    "AddedPayments": [
      {
        "Id": 0,
        "StatusId": 2,
        "PaymentAmount": 500.0,
        "PaymentMediatorId": 1,
        "OperationTypeId": 1,
        "CurrencyCode": "TRY",
        "ConvertedTotal": 500.0
      }
    ],
    "FinancialDocuments": [
      {
        "Id": 0,
        "InvoiceNo": "JWE2026000000001",
        "DocumentNo": "019c6642-3e98-7692-8798-68270c21ed2a"
      }
    ]
  }
}
```

***

## İlgili Sayfalar

* [İşlem Türleri](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-musteri-entegrasyonu/islem-turleri)
* [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest)
* [InvoiceData Modeli](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/invoicedata)


# AdvanceSale - Avans Ödeme

Avans Ödeme işlemlerinin gerçekleştirildiği servistir.

Peşin avans ödemesi almak için kullanılır. Henüz teslim edilmemiş bir hizmet veya ürün için ön ödeme/kapora tahsil edilir.

{% hint style="info" %}
**IntegrationSaleType:** `2`\
**RequestedMethod:** `P`
{% endhint %}

***

## Kullanım

Cloud ve UniCloud entegrasyonlarında bu method, [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest) servisinin `Request` alanı içerisinde gönderilir.

***

## Sale

<table><thead><tr><th width="302">Anahtar</th><th width="107">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>IntegrationSaleType <mark style="color:$danger;"><strong>*</strong></mark></td><td>int</td><td><code>2</code> olarak gönderilmelidir. <strong>Zorunlu</strong></td></tr><tr><td>RefererApp <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Entegrasyon yapan uygulama adı. Boş olamaz. <strong>Zorunlu</strong></td></tr><tr><td>RefererAppVersion <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Uygulama versiyonu. Boş olamaz. <strong>Zorunlu</strong></td></tr><tr><td>TotalAmount <mark style="color:$danger;"><strong>*</strong></mark></td><td>double</td><td>Toplam tutar. > 0 olmalı. <strong>Zorunlu</strong></td></tr><tr><td>SaleReason <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Satış nedeni. Boş olamaz. <strong>Zorunlu</strong></td></tr><tr><td>CurrencyCode</td><td>string</td><td>Para birimi kodu. Default: <code>"TRY"</code></td></tr><tr><td>ExchangeRate</td><td>double</td><td>Döviz kuru. CurrencyCode ≠ "TRY" ise zorunlu. Default: <code>1.0</code></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/customerparty">CustomerParty</a></td><td>object</td><td>Müşteri bilgileri. Tutar > 7500 TL ise zorunlu</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/paymentinformations">PaymentInformations</a></td><td>array</td><td>Ödeme aracı bilgileri listesi</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/externalpayments">ExternalPayments</a></td><td>array</td><td>Harici ödeme bilgileri listesi</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/allowedpaymentmediators">AllowedPaymentMediators</a></td><td>array</td><td>İzin verilen ödeme araçları listesi</td></tr><tr><td>SendEMailNotification</td><td>boolean</td><td>E-posta bildirimi gönderilsin mi. Default: <code>false</code></td></tr><tr><td>SendPhoneNotification</td><td>boolean</td><td>SMS bildirimi gönderilsin mi. Default: <code>false</code></td></tr><tr><td>NotificationEMail</td><td>string</td><td>Bildirim e-posta adresi</td></tr><tr><td>NotificationPhone</td><td>string</td><td>Bildirim telefon numarası</td></tr><tr><td>SelectedSlots</td><td>array</td><td>Kart okuyucu slotları. Örn: <code>["rf", "icc", "magneticStripe", "qr", "manual"]</code></td></tr><tr><td>AllowDismissCardRead</td><td>boolean</td><td>Kart okuma iptal edilebilir mi. Default: <code>true</code></td></tr><tr><td>CardReadTimeout</td><td>int</td><td>Kart okuma timeout süresi (saniye). Default: <code>60</code></td></tr><tr><td>SendResponseBeforePrint</td><td>boolean</td><td>Yazdırmadan önce cevap dönsün mü. Default: <code>true</code></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation">ReceiptInformation</a></td><td>object</td><td>Fiş bilgileri ve yazdırma ayarları</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/abandonoptions">AbandonOptions</a></td><td>object</td><td>Vazgeçme durumunda davranış ayarları</td></tr><tr><td>ShowCreditCardMenu</td><td>boolean</td><td>Kredi kartı menüsü gösterilsin mi. Default: <code>true</code></td></tr><tr><td>SkipAmountCash</td><td>boolean</td><td>Nakit tutar girişi atlanabilir mi</td></tr><tr><td>TryAgainOnPaymentFailure</td><td>boolean</td><td>Ödeme hatasında yeniden denensin mi</td></tr><tr><td>InstallmentCount</td><td>int</td><td>Taksit sayısı</td></tr><tr><td>OrderNo</td><td>string</td><td>Sipariş numarası</td></tr><tr><td>ReturnUrl</td><td>string</td><td>İşlem sonrası dönüş URL'i</td></tr><tr><td>ReferOtherMediatorsToRetryPayment</td><td>boolean</td><td>Ödeme hatasında diğer ödeme araçlarına yönlendirilsin mi. Default: <code>true</code></td></tr></tbody></table>

***

## Örnek İstek

```json
{
  "LinkType": "P",
  "SourceFingerPrint": "1907",
  "SourceTerminalReference": "Kasa-1",
  "PaymentLinkReference": "AVS-2026-001",
  "PaymentAmount": 100,
  "CurrencyCode": "TRY",
  "RequestedMethod": "P",
  "ApplicationName": "Rezervasyon Sistemi",
  "Request": {
    "Sale": {
      "IntegrationSaleType": 2,
      "RefererApp": "Harici Uygulama",
      "RefererAppVersion": "1.0.0",
      "TotalAmount": 100,
      "SaleReason": "Rezervasyon Kapora",
      "SendEMailNotification": true,
      "NotificationEMail": "me@info.com",
      "ShowCreditCardMenu": false,
      "SendResponseBeforePrint": true,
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
        "ReceiptWidth": "58mm",
        "PrintCustomerReceipt": true,
        "PrintMerchantReceipt": true
      },
      "CustomerParty": {
        "CustomerType": 1,
        "FirstName": "John",
        "FamilyName": "Doe",
        "TaxNumber": "11111111111",
        "Country": "Türkiye",
        "City": "Ankara",
        "District": "Çankaya"
      }
    }
  }
}
```

***

## Örnek Cevap

```json
{
  "HasError": false,
  "ErrorCode": null,
  "Message": null,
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
    "TerminalSerialNo": "PAV960000079",
    "Reserved01": "Rezervasyon Kapora",
    "RefererApp": "Harici Uygulama",
    "RefererAppVersion": "1.0.0",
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
    "AddedPayments": [
      {
        "Id": 0,
        "StatusId": 2,
        "PaymentAmount": 10.0,
        "PaymentMediatorId": 1,
        "OperationTypeId": 1,
        "CurrencyCode": "TRY",
        "ConvertedTotal": 10.0
      },
      {
        "Id": 0,
        "StatusId": 2,
        "PaymentAmount": 90.0,
        "PaymentMediatorId": 2,
        "OperationTypeId": 1,
        "CurrencyCode": "TRY",
        "ConvertedTotal": 90.0
      }
    ],
    "FinancialDocuments": [
      {
        "Id": 0,
        "InvoiceNo": "1BF2026000000004",
        "DocumentNo": "019c6640-2db2-738b-ae49-0d4b5d6d8156"
      }
    ]
  }
}
```

***

## İlgili Sayfalar

* [İşlem Türleri](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-musteri-entegrasyonu/islem-turleri)
* [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest)
* [PartialReturnForAdvanceSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/partialreturnforadvancesale)


# JewellerySale - Kuyum Satış

Kuyum Satış işlemlerinin gerçekleştirildiği servistir.

Kuyumculuk sektörüne özel satış türüdür. Gram fiyatı, ağırlık ve işçilik bilgileri ile satış yapılır.\
Özel matrah hesaplaması uygulanır.

{% hint style="info" %}
**IntegrationSaleType:** `4`\
**RequestedMethod:** `P`
{% endhint %}

***

## Kullanım

Cloud ve UniCloud entegrasyonlarında bu method, [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest) servisinin `Request` alanı içerisinde gönderilir.

***

## Sale

<table><thead><tr><th width="302">Anahtar</th><th width="107">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>IntegrationSaleType <mark style="color:$danger;"><strong>*</strong></mark></td><td>int</td><td><code>4</code> olarak gönderilmelidir. <strong>Zorunlu</strong></td></tr><tr><td>RefererApp <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Entegrasyon yapan uygulama adı. Boş olamaz. <strong>Zorunlu</strong></td></tr><tr><td>RefererAppVersion <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Uygulama versiyonu. Boş olamaz. <strong>Zorunlu</strong></td></tr><tr><td>JewelleryItem <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Kuyumculuk ürün adı. Boş olamaz. <strong>Zorunlu</strong></td></tr><tr><td>TaxGroupCode <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Vergi grubu kodu. Özel matrah içeren geçerli kod olmalı. <strong>Zorunlu</strong></td></tr><tr><td>GramPrice <mark style="color:$danger;"><strong>*</strong></mark></td><td>double</td><td>Gram başına fiyat. > 0 olmalı. <strong>Zorunlu</strong></td></tr><tr><td>GramWeight <mark style="color:$danger;"><strong>*</strong></mark></td><td>double</td><td>Gram ağırlığı. > 0 olmalı. <strong>Zorunlu</strong></td></tr><tr><td>LaborCostPerGram <mark style="color:$danger;"><strong>*</strong></mark></td><td>double</td><td>Gram başına işçilik ücreti. ≥ 0 olmalı. <strong>Zorunlu</strong></td></tr><tr><td>SingleLaborCost <mark style="color:$danger;"><strong>*</strong></mark></td><td>double</td><td>Tek seferlik işçilik ücreti. ≥ 0 olmalı. <strong>Zorunlu</strong></td></tr><tr><td>TotalPrice <mark style="color:$danger;"><strong>*</strong></mark></td><td>double</td><td>Toplam fiyat. > 0 olmalı. <code>(GramWeight × GramPrice) + (GramWeight × LaborCostPerGram) + SingleLaborCost</code>'a eşit olmalı. <strong>Zorunlu</strong></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/customerparty">CustomerParty</a></td><td>object</td><td>Müşteri bilgileri. Tutar > 50.000 TL ise zorunlu</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/paymentinformations">PaymentInformations</a></td><td>array</td><td>Ödeme aracı bilgileri listesi</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/externalpayments">ExternalPayments</a></td><td>array</td><td>Harici ödeme bilgileri listesi</td></tr><tr><td>SendEMailNotification</td><td>boolean</td><td>E-posta bildirimi gönderilsin mi. Default: <code>false</code></td></tr><tr><td>SendPhoneNotification</td><td>boolean</td><td>SMS bildirimi gönderilsin mi. Default: <code>false</code></td></tr><tr><td>NotificationEMail</td><td>string</td><td>Bildirim e-posta adresi</td></tr><tr><td>NotificationPhone</td><td>string</td><td>Bildirim telefon numarası</td></tr><tr><td>SelectedSlots</td><td>array</td><td>Kart okuyucu slotları</td></tr><tr><td>AllowDismissCardRead</td><td>boolean</td><td>Kart okuma iptal edilebilir mi. Default: <code>true</code></td></tr><tr><td>CardReadTimeout</td><td>int</td><td>Kart okuma timeout süresi (saniye). Default: <code>60</code></td></tr><tr><td>SendResponseBeforePrint</td><td>boolean</td><td>Yazdırmadan önce cevap dönsün mü. Default: <code>true</code></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation">ReceiptInformation</a></td><td>object</td><td>Fiş bilgileri ve yazdırma ayarları</td></tr><tr><td>ShowCreditCardMenu</td><td>boolean</td><td>Kredi kartı menüsü gösterilsin mi. Default: <code>true</code></td></tr><tr><td>SkipAmountCash</td><td>boolean</td><td>Nakit tutar girişi atlanabilir mi</td></tr><tr><td>TryAgainOnPaymentFailure</td><td>boolean</td><td>Ödeme hatasında yeniden denensin mi</td></tr><tr><td>InstallmentCount</td><td>int</td><td>Taksit sayısı</td></tr><tr><td>OrderNo</td><td>string</td><td>Sipariş numarası</td></tr></tbody></table>

{% hint style="warning" %}
**TotalPrice Hesaplaması:**\
`TotalPrice = (GramWeight × GramPrice) + (GramWeight × LaborCostPerGram) + SingleLaborCost`\
Örnek: `(10 × 15) + (10 × 10) + 100 = 350 TL`
{% endhint %}

***

## Örnek İstek

```json
{
  "LinkType": "P",
  "SourceFingerPrint": "1907",
  "SourceTerminalReference": "Kasa-1",
  "PaymentLinkReference": "KYM-2026-001",
  "PaymentAmount": 350,
  "CurrencyCode": "TRY",
  "RequestedMethod": "P",
  "ApplicationName": "Kuyumcu POS",
  "Request": {
    "Sale": {
      "IntegrationSaleType": 4,
      "RefererApp": "Harici Uygulama",
      "RefererAppVersion": "1.0.0",
      "TotalPrice": 350,
      "JewelleryItem": "Bilezik",
      "TaxGroupCode": "805",
      "GramPrice": 15,
      "GramWeight": 10,
      "LaborCostPerGram": 10,
      "SingleLaborCost": 100,
      "ShowCreditCardMenu": false,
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
        "ReceiptWidth": "58mm",
        "PrintCustomerReceipt": true,
        "PrintMerchantReceipt": true
      },
      "CustomerParty": {
        "CustomerType": 1,
        "FirstName": "John",
        "FamilyName": "Doe",
        "TaxNumber": "11111111111",
        "Country": "Türkiye",
        "City": "Ankara",
        "District": "Çankaya"
      }
    }
  }
}
```

***

## Örnek Cevap

```json
{
  "HasError": false,
  "ErrorCode": null,
  "Message": null,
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
    "TerminalSerialNo": "PAV960000079",
    "RefererApp": "Harici Uygulama",
    "RefererAppVersion": "1.0.0",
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
    "AddedPayments": [
      {
        "Id": 0,
        "StatusId": 2,
        "PaymentAmount": 150.0,
        "PaymentMediatorId": 1,
        "OperationTypeId": 1,
        "CurrencyCode": "TRY",
        "ConvertedTotal": 150.0
      },
      {
        "Id": 0,
        "StatusId": 2,
        "PaymentAmount": 200.0,
        "PaymentMediatorId": 2,
        "OperationTypeId": 1,
        "CurrencyCode": "TRY",
        "ConvertedTotal": 200.0
      }
    ],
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

***

## İlgili Sayfalar

* [İşlem Türleri](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-musteri-entegrasyonu/islem-turleri)
* [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest)


# CollectionInvoice - Fatura Tahsilatı

Fatura Tahsilatı işlemlerinin gerçekleştirildiği servistir.

Elektrik, su, doğalgaz, telefon vb. kurum faturalarının tahsil edilmesi için kullanılır.\
Birden fazla fatura tek işlemde tahsil edilebilir. Maksimum **15 fatura** gönderilebilir.

{% hint style="info" %}
**IntegrationSaleType:** `8`\
**RequestedMethod:** `P`
{% endhint %}

***

## Kullanım

Cloud ve UniCloud entegrasyonlarında bu method, [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest) servisinin `Request` alanı içerisinde gönderilir.

***

## Sale

<table><thead><tr><th width="302">Anahtar</th><th width="107">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>IntegrationSaleType <mark style="color:$danger;"><strong>*</strong></mark></td><td>int</td><td><code>8</code> olarak gönderilmelidir. <strong>Zorunlu</strong></td></tr><tr><td>RefererApp <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Entegrasyon yapan uygulama adı. Boş olamaz. <strong>Zorunlu</strong></td></tr><tr><td>RefererAppVersion <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Uygulama versiyonu. Boş olamaz. <strong>Zorunlu</strong></td></tr><tr><td>TotalAmount <mark style="color:$danger;"><strong>*</strong></mark></td><td>double</td><td>Toplam tahsilat tutarı. > 0 olmalı. <strong>Zorunlu</strong></td></tr><tr><td>SaleReason <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>İşlem açıklaması. Boş olamaz. <strong>Zorunlu</strong></td></tr><tr><td>InvoiceCollections <mark style="color:$danger;"><strong>*</strong></mark></td><td>array</td><td>Tahsil edilecek fatura listesi. En az 1, en fazla 15 fatura. <strong>Zorunlu</strong></td></tr><tr><td>OrderNo</td><td>string</td><td>Sipariş numarası</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/customerparty">CustomerParty</a></td><td>object</td><td>Müşteri bilgileri</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/paymentinformations">PaymentInformations</a></td><td>array</td><td>Ödeme aracı bilgileri listesi</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/externalpayments">ExternalPayments</a></td><td>array</td><td>Harici ödeme bilgileri listesi</td></tr><tr><td>AllowedPaymentMediators</td><td>array</td><td>İzin verilen ödeme aracı listesi</td></tr><tr><td>SendEMailNotification</td><td>boolean</td><td>E-posta bildirimi gönderilsin mi. Default: <code>false</code></td></tr><tr><td>SendPhoneNotification</td><td>boolean</td><td>SMS bildirimi gönderilsin mi. Default: <code>false</code></td></tr><tr><td>NotificationEMail</td><td>string</td><td>Bildirim e-posta adresi</td></tr><tr><td>NotificationPhone</td><td>string</td><td>Bildirim telefon numarası</td></tr><tr><td>SelectedSlots</td><td>array</td><td>Kart okuyucu slotları</td></tr><tr><td>AllowDismissCardRead</td><td>boolean</td><td>Kart okuma iptal edilebilir mi. Default: <code>true</code></td></tr><tr><td>CardReadTimeout</td><td>int</td><td>Kart okuma timeout süresi (saniye). Default: <code>60</code></td></tr><tr><td>SendResponseBeforePrint</td><td>boolean</td><td>Yazdırmadan önce cevap dönsün mü. Default: <code>true</code></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation">ReceiptInformation</a></td><td>object</td><td>Fiş bilgileri ve yazdırma ayarları</td></tr><tr><td>ShowCreditCardMenu</td><td>boolean</td><td>Kredi kartı menüsü gösterilsin mi. Default: <code>true</code></td></tr><tr><td>SkipAmountCash</td><td>boolean</td><td>Nakit tutar girişi atlanabilir mi</td></tr><tr><td>TryAgainOnPaymentFailure</td><td>boolean</td><td>Ödeme hatasında yeniden denensin mi</td></tr><tr><td>InstallmentCount</td><td>int</td><td>Taksit sayısı</td></tr></tbody></table>

***

## InvoiceCollections

Tahsil edilecek faturaların detay bilgileri.

<table><thead><tr><th width="302">Anahtar</th><th width="107">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>IssuerCompany <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Faturayı düzenleyen kurum adı. Boş olamaz. <strong>Zorunlu</strong></td></tr><tr><td>InvoiceNo <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Fatura numarası. Boş olamaz. <strong>Zorunlu</strong></td></tr><tr><td>InvoiceDate <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Fatura tarihi. Boş olamaz. Format: <code>yyyy-MM-ddTHH:mm:ss</code>. <strong>Zorunlu</strong></td></tr><tr><td>SubscriberNo <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Abone numarası. Boş olamaz. <strong>Zorunlu</strong></td></tr><tr><td>InvoiceAmount <mark style="color:$danger;"><strong>*</strong></mark></td><td>double</td><td>Fatura tutarı. > 0 olmalı. <strong>Zorunlu</strong></td></tr></tbody></table>

{% hint style="warning" %}
`TotalAmount` alanı, `InvoiceCollections` içindeki tüm `InvoiceAmount` değerlerinin toplamına eşit olmalıdır.
{% endhint %}

***

## Örnek İstek

```json
{
  "LinkType": "P",
  "SourceFingerPrint": "1907",
  "SourceTerminalReference": "Kasa-1",
  "PaymentLinkReference": "THC-2026-001",
  "PaymentAmount": 1750,
  "CurrencyCode": "TRY",
  "RequestedMethod": "P",
  "ApplicationName": "Tahsilat Uygulaması",
  "Request": {
    "Sale": {
      "IntegrationSaleType": 8,
      "RefererApp": "Harici Uygulama",
      "RefererAppVersion": "1.0.0",
      "TotalAmount": 1750,
      "SaleReason": "Fatura Tahsilatı",
      "InvoiceCollections": [
        {
          "IssuerCompany": "Başkent Elektrik",
          "InvoiceNo": "ELK-2026-78542",
          "InvoiceDate": "2026-01-01T00:00:00",
          "SubscriberNo": "1234567890",
          "InvoiceAmount": 850
        },
        {
          "IssuerCompany": "ASKİ",
          "InvoiceNo": "SU-2026-45123",
          "InvoiceDate": "2026-01-05T00:00:00",
          "SubscriberNo": "9876543210",
          "InvoiceAmount": 450
        },
        {
          "IssuerCompany": "EGO Doğalgaz",
          "InvoiceNo": "DG-2026-11234",
          "InvoiceDate": "2026-01-03T00:00:00",
          "SubscriberNo": "5551234567",
          "InvoiceAmount": 450
        }
      ],
      "PaymentInformations": [
        {
          "Mediator": 1,
          "Amount": 1750
        }
      ],
      "SendResponseBeforePrint": false,
      "ReceiptInformation": {
        "ReceiptImageEnabled": false,
        "ReceiptWidth": "58mm",
        "PrintCustomerReceipt": true,
        "PrintMerchantReceipt": true
      }
    }
  }
}
```

***

## Örnek Cevap

```json
{
  "HasError": false,
  "ErrorCode": null,
  "Message": null,
  "Data": {
    "Id": 0,
    "SaleNumber": "5Rp03xK7mQ",
    "IsOffline": true,
    "TypeId": 1,
    "StatusId": 4,
    "SaleDate": "2026-01-15T10:22:45.654321",
    "GrossPrice": 1750.0,
    "TotalPrice": 1750.0,
    "CurrencyCode": "TRY",
    "ExchangeRate": 1.0,
    "TotalVATAmount": 0.0,
    "MerchantId": 2688,
    "TerminalSerialNo": "PAV960000079",
    "RefererApp": "Harici Uygulama",
    "RefererAppVersion": "1.0.0",
    "AddedSaleItems": [
      {
        "Id": 0,
        "StatusId": 1,
        "Name": "Fatura Tahsilatı",
        "ItemQuantity": 1.0,
        "UnitPriceAmount": 1750.0,
        "GrossPriceAmount": 1750.0,
        "TotalPriceAmount": 1750.0,
        "VATAmount": 0.0,
        "VATRate": 0.0,
        "UnitName": "Adet",
        "IsGeneric": false,
        "ConvertedTotal": 1750.0
      }
    ],
    "AddedPayments": [
      {
        "Id": 0,
        "StatusId": 2,
        "PaymentAmount": 1750.0,
        "PaymentMediatorId": 1,
        "OperationTypeId": 1,
        "CurrencyCode": "TRY",
        "ConvertedTotal": 1750.0
      }
    ],
    "Taxes": [
      {
        "TaxRate": 0.0,
        "TotalTaxAmount": 0.0,
        "TotalAmount": 1750.0
      }
    ]
  }
}
```

***

## İlgili Sayfalar

* [İşlem Türleri](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-musteri-entegrasyonu/islem-turleri)
* [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest)


# CancelSale - Satış İptali

Satış İptali işlemlerinin gerçekleştirildiği servistir.

Daha önce yapılmış bir satış işleminin iptal edilmesi için kullanılır.\
İptal edilecek satış; `SaleNumber`, `Id`, `InvoiceNo` veya `OrderNo` alanlarından en az biri ile tanımlanmalıdır.

{% hint style="info" %}
**IntegrationSaleType:** `0`\
**RequestedMethod:** `C`
{% endhint %}

***

## Kullanım

Cloud ve UniCloud entegrasyonlarında bu method, [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest) servisinin `Request` alanı içerisinde gönderilir.

***

## Sale

<table><thead><tr><th width="302">Anahtar</th><th width="107">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>IntegrationSaleType <mark style="color:$danger;"><strong>*</strong></mark></td><td>int</td><td><code>0</code> olarak gönderilmelidir. <strong>Zorunlu</strong></td></tr><tr><td>RefererApp <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Entegrasyon yapan uygulama adı. Boş olamaz. <strong>Zorunlu</strong></td></tr><tr><td>RefererAppVersion <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Uygulama versiyonu. Boş olamaz. <strong>Zorunlu</strong></td></tr><tr><td>SaleNumber</td><td>string</td><td>İptal edilecek satışın numarası. Satış tanımlayıcılarından en az biri zorunlu</td></tr><tr><td>Id</td><td>long</td><td>İptal edilecek satışın ID'si. Satış tanımlayıcılarından en az biri zorunlu</td></tr><tr><td>InvoiceNo</td><td>string</td><td>İptal edilecek satışın fatura numarası. Satış tanımlayıcılarından en az biri zorunlu</td></tr><tr><td>OrderNo</td><td>string</td><td>İptal edilecek satışın sipariş numarası. Satış tanımlayıcılarından en az biri zorunlu</td></tr><tr><td>CancelReason</td><td>string</td><td>İptal nedeni açıklaması</td></tr><tr><td>IsVoid</td><td>boolean</td><td><code>true</code>: Void iptal (gün sonu öncesi), <code>false</code>: Refund iade (gün sonu sonrası). Default: <code>true</code></td></tr><tr><td>SkipPaymentSummary</td><td>boolean</td><td>Ödeme özeti ekranı atlanabilir mi. Default: <code>false</code></td></tr><tr><td>EnableRefundMediatorsOnVoidFailure</td><td>boolean</td><td>Void başarısız olursa iade aracıları etkinleştirilsin mi. Default: <code>false</code></td></tr><tr><td>SelectedSlots</td><td>array</td><td>Kart okuyucu slotları</td></tr><tr><td>AllowDismissCardRead</td><td>boolean</td><td>Kart okuma iptal edilebilir mi. Default: <code>true</code></td></tr><tr><td>CardReadTimeout</td><td>int</td><td>Kart okuma timeout süresi (saniye). Default: <code>60</code></td></tr><tr><td>SendResponseBeforePrint</td><td>boolean</td><td>Yazdırmadan önce cevap dönsün mü. Default: <code>true</code></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation">ReceiptInformation</a></td><td>object</td><td>Fiş bilgileri ve yazdırma ayarları</td></tr></tbody></table>

{% hint style="warning" %}
**Satış Tanımlayıcısı Zorunluluğu:**\
`SaleNumber`, `Id`, `InvoiceNo` veya `OrderNo` alanlarından en az bir tanesi dolu olmalıdır.\
Birden fazlası gönderildiğinde öncelik sırası: `SaleNumber` → `Id` → `InvoiceNo` → `OrderNo`
{% endhint %}

{% hint style="info" %}
**Void vs. Refund:**\
`IsVoid: true` → Gün sonu (batch close) yapılmadan önce yapılan iptal. Bankaya void komutu gönderilir.\
`IsVoid: false` → Gün sonu sonrası yapılan iade. Bankaya refund komutu gönderilir.
{% endhint %}

***

## Örnek İstek

```json
{
  "LinkType": "P",
  "SourceFingerPrint": "1907",
  "SourceTerminalReference": "Kasa-1",
  "PaymentLinkReference": "CNC-2026-001",
  "PaymentAmount": 0,
  "CurrencyCode": "TRY",
  "RequestedMethod": "C",
  "ApplicationName": "Satış Uygulaması",
  "Request": {
    "Sale": {
      "IntegrationSaleType": 0,
      "RefererApp": "Harici Uygulama",
      "RefererAppVersion": "1.0.0",
      "SaleNumber": "73O04xU0hm",
      "CancelReason": "Müşteri iade talebi",
      "IsVoid": true,
      "SkipPaymentSummary": false,
      "EnableRefundMediatorsOnVoidFailure": true,
      "SendResponseBeforePrint": false,
      "ReceiptInformation": {
        "ReceiptImageEnabled": false,
        "ReceiptWidth": "58mm",
        "PrintCustomerReceipt": true,
        "PrintMerchantReceipt": true
      }
    }
  }
}
```

***

## Örnek Cevap

```json
{
  "HasError": false,
  "ErrorCode": null,
  "Message": null,
  "Data": {
    "Id": 12345,
    "SaleNumber": "73O04xU0hm",
    "IsOffline": false,
    "TypeId": 4,
    "StatusId": 5,
    "SaleDate": "2026-01-15T14:30:00.000000",
    "GrossPrice": 500.0,
    "TotalPrice": 500.0,
    "CurrencyCode": "TRY",
    "ExchangeRate": 1.0,
    "TotalVATAmount": 40.0,
    "MerchantId": 2688,
    "TerminalSerialNo": "PAV960000079",
    "RefererApp": "Harici Uygulama",
    "RefererAppVersion": "1.0.0",
    "AddedSaleItems": [
      {
        "Id": 1001,
        "StatusId": 5,
        "Name": "Ürün A",
        "ItemQuantity": 2.0,
        "UnitPriceAmount": 250.0,
        "GrossPriceAmount": 500.0,
        "TotalPriceAmount": 500.0,
        "VATAmount": 40.0,
        "VATRate": 10.0,
        "UnitName": "Adet",
        "IsGeneric": false,
        "ConvertedTotal": 500.0
      }
    ],
    "AddedPayments": [
      {
        "Id": 2001,
        "StatusId": 5,
        "PaymentAmount": 500.0,
        "PaymentMediatorId": 2,
        "OperationTypeId": 4,
        "CurrencyCode": "TRY",
        "ConvertedTotal": 500.0
      }
    ],
    "Taxes": [
      {
        "TaxRate": 10.0,
        "TotalTaxAmount": 40.0,
        "TotalAmount": 500.0
      }
    ]
  }
}
```

***

## İlgili Sayfalar

* [İşlem Türleri](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-musteri-entegrasyonu/islem-turleri)
* [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest)


# PartialReturn - Kısmi İade

Kısmi İade işlemlerinin gerçekleştirildiği servistir.

Daha önce yapılmış bir satıştan belirli ürünlerin kısmi veya tam iadesini gerçekleştirir.\
İlgili satışın `RelatedSaleId` alanı ile belirtilmesi zorunludur. İade edilecek ürünler `AddedSaleItems` içerisinde `ReturnAmount` ve `RelatedSaleItemId` ile tanımlanır.

{% hint style="info" %}
**IntegrationSaleType:** `6`\
**RequestedMethod:** `C`
{% endhint %}

***

## Kullanım

Cloud ve UniCloud entegrasyonlarında bu method, [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest) servisinin `Request` alanı içerisinde gönderilir.

***

## Sale

<table><thead><tr><th width="302">Anahtar</th><th width="107">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>IntegrationSaleType <mark style="color:$danger;"><strong>*</strong></mark></td><td>int</td><td><code>6</code> olarak gönderilmelidir. <strong>Zorunlu</strong></td></tr><tr><td>RefererApp <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Entegrasyon yapan uygulama adı. Boş olamaz. <strong>Zorunlu</strong></td></tr><tr><td>RefererAppVersion <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Uygulama versiyonu. Boş olamaz. <strong>Zorunlu</strong></td></tr><tr><td>RelatedSaleId <mark style="color:$danger;"><strong>*</strong></mark></td><td>long</td><td>İade yapılacak orijinal satışın ID'si. <strong>Zorunlu</strong></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/addedsaleitems">AddedSaleItems</a> <mark style="color:$danger;"><strong>*</strong></mark></td><td>array</td><td>İade edilecek ürünler listesi. En az 1 ürün olmalıdır. <strong>Zorunlu</strong></td></tr><tr><td>InvoiceNo</td><td>string</td><td>e-Fatura numarası. e-Fatura iade işlemlerinde zorunlu</td></tr><tr><td>InvoiceDate</td><td>string</td><td>e-Fatura tarihi. Format: <code>yyyy-MM-ddTHH:mm:ss</code>. e-Fatura iade işlemlerinde zorunlu</td></tr><tr><td>SelectedSlots</td><td>array</td><td>Kart okuyucu slotları</td></tr><tr><td>AllowDismissCardRead</td><td>boolean</td><td>Kart okuma iptal edilebilir mi. Default: <code>true</code></td></tr><tr><td>CardReadTimeout</td><td>int</td><td>Kart okuma timeout süresi (saniye). Default: <code>60</code></td></tr><tr><td>SendResponseBeforePrint</td><td>boolean</td><td>Yazdırmadan önce cevap dönsün mü. Default: <code>true</code></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation">ReceiptInformation</a></td><td>object</td><td>Fiş bilgileri ve yazdırma ayarları</td></tr></tbody></table>

***

## AddedSaleItems (İade)

Kısmi iade işlemlerinde `AddedSaleItems` elemanları aşağıdaki ek alanları içerir:

<table><thead><tr><th width="302">Anahtar</th><th width="107">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>RelatedSaleItemId <mark style="color:$danger;"><strong>*</strong></mark></td><td>long</td><td>İade edilecek orijinal ürünün ID'si. <strong>Zorunlu</strong></td></tr><tr><td>ReturnAmount <mark style="color:$danger;"><strong>*</strong></mark></td><td>double</td><td>İade tutarı. > 0 olmalı. Orijinal ürün tutarını aşamaz. <strong>Zorunlu</strong></td></tr><tr><td>Name <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Ürün adı. <strong>Zorunlu</strong></td></tr><tr><td>ItemQuantity <mark style="color:$danger;"><strong>*</strong></mark></td><td>double</td><td>İade adedi. > 0 olmalı. <strong>Zorunlu</strong></td></tr><tr><td>UnitPriceAmount <mark style="color:$danger;"><strong>*</strong></mark></td><td>double</td><td>Birim fiyat. <strong>Zorunlu</strong></td></tr><tr><td>TotalPriceAmount <mark style="color:$danger;"><strong>*</strong></mark></td><td>double</td><td>Toplam fiyat. <strong>Zorunlu</strong></td></tr><tr><td>TaxGroupCode <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Vergi grubu kodu. <strong>Zorunlu</strong></td></tr></tbody></table>

***

## Örnek İstek

```json
{
  "LinkType": "P",
  "SourceFingerPrint": "1907",
  "SourceTerminalReference": "Kasa-1",
  "PaymentLinkReference": "PRT-2026-001",
  "PaymentAmount": 250,
  "CurrencyCode": "TRY",
  "RequestedMethod": "C",
  "ApplicationName": "İade Uygulaması",
  "Request": {
    "Sale": {
      "IntegrationSaleType": 6,
      "RefererApp": "Harici Uygulama",
      "RefererAppVersion": "1.0.0",
      "RelatedSaleId": 12345,
      "AddedSaleItems": [
        {
          "RelatedSaleItemId": 1001,
          "Name": "Ürün A",
          "ItemQuantity": 1,
          "UnitPriceAmount": 250,
          "TotalPriceAmount": 250,
          "ReturnAmount": 250,
          "TaxGroupCode": "1",
          "UnitName": "Adet"
        }
      ],
      "SendResponseBeforePrint": false,
      "ReceiptInformation": {
        "ReceiptImageEnabled": false,
        "ReceiptWidth": "58mm",
        "PrintCustomerReceipt": true,
        "PrintMerchantReceipt": true
      }
    }
  }
}
```

***

## Örnek Cevap

```json
{
  "HasError": false,
  "ErrorCode": null,
  "Message": null,
  "Data": {
    "Id": 0,
    "SaleNumber": "9Tp05yN2kR",
    "IsOffline": true,
    "TypeId": 2,
    "StatusId": 4,
    "SaleDate": "2026-01-16T11:05:22.123456",
    "GrossPrice": 250.0,
    "TotalPrice": 250.0,
    "CurrencyCode": "TRY",
    "ExchangeRate": 1.0,
    "TotalVATAmount": 20.0,
    "MerchantId": 2688,
    "TerminalSerialNo": "PAV960000079",
    "RefererApp": "Harici Uygulama",
    "RefererAppVersion": "1.0.0",
    "AddedSaleItems": [
      {
        "Id": 0,
        "StatusId": 1,
        "Name": "Ürün A",
        "ItemQuantity": 1.0,
        "UnitPriceAmount": 250.0,
        "GrossPriceAmount": 250.0,
        "TotalPriceAmount": 250.0,
        "VATAmount": 20.0,
        "VATRate": 10.0,
        "UnitName": "Adet",
        "TaxGroupId": 1,
        "IsGeneric": false,
        "ConvertedTotal": 250.0
      }
    ],
    "AddedPayments": [
      {
        "Id": 0,
        "StatusId": 2,
        "PaymentAmount": 250.0,
        "PaymentMediatorId": 2,
        "OperationTypeId": 4,
        "CurrencyCode": "TRY",
        "ConvertedTotal": 250.0
      }
    ],
    "Taxes": [
      {
        "TaxRate": 10.0,
        "TotalTaxAmount": 20.0,
        "TotalAmount": 250.0
      }
    ]
  }
}
```

***

## İlgili Sayfalar

* [İşlem Türleri](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-musteri-entegrasyonu/islem-turleri)
* [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest)
* [CancelSale - Satış İptali](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/cancelsale)


# PartialReturnForCollectionInvoice - Tahsilat Kısmi İade

Fatura Tahsilatı Kısmi İade işlemlerinin gerçekleştirildiği servistir.

Daha önce `CollectionInvoice` (Fatura Tahsilatı) yöntemiyle gerçekleştirilmiş bir işlemin kısmi iadesini sağlar.\
İlgili satışın `RelatedSaleId` alanı ile belirtilmesi zorunludur.

{% hint style="info" %}
**IntegrationSaleType:** `9`\
**RequestedMethod:** `C`
{% endhint %}

***

## Kullanım

Cloud ve UniCloud entegrasyonlarında bu method, [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest) servisinin `Request` alanı içerisinde gönderilir.

***

## Sale

<table><thead><tr><th width="302">Anahtar</th><th width="107">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>IntegrationSaleType <mark style="color:$danger;"><strong>*</strong></mark></td><td>int</td><td><code>9</code> olarak gönderilmelidir. <strong>Zorunlu</strong></td></tr><tr><td>RefererApp <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Entegrasyon yapan uygulama adı. Boş olamaz. <strong>Zorunlu</strong></td></tr><tr><td>RefererAppVersion <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Uygulama versiyonu. Boş olamaz. <strong>Zorunlu</strong></td></tr><tr><td>RelatedSaleId <mark style="color:$danger;"><strong>*</strong></mark></td><td>long</td><td>İade yapılacak orijinal tahsilat satışının ID'si. <strong>Zorunlu</strong></td></tr><tr><td>SelectedInvoiceItemIds <mark style="color:$danger;"><strong>*</strong></mark></td><td>array of int</td><td>İade edilecek fatura kalemlerinin ID'leri. En az bir kalem gönderilmelidir. <strong>Zorunlu</strong></td></tr><tr><td>TotalPriceAmount <mark style="color:$danger;"><strong>*</strong></mark></td><td>double</td><td>Toplam iade tutarı. Seçilen kalemlerin iade edilebilir tutarları toplamına <strong>eşit</strong> olmalıdır; kısmi tutar iadesi yapılamaz. <strong>Zorunlu</strong></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/paymentinformations">PaymentInformations</a></td><td>array</td><td>İadenin hangi ödeme aracından yapılacağı. Her satırda <code>IsVoid</code> <strong>zorunludur</strong>; <code>true</code> gönderildiğinde <code>RelatedPaymentId</code> da zorunludur. Tutarların toplamı <code>TotalPriceAmount</code> ile eşleşmelidir. Ayrıntı için bkz. <a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/partialreturnforcollectioninvoice-tahsilat-faturasi-kismi-iade#iade-odemeleri">İade Ödemeleri</a>.</td></tr><tr><td>SelectedSlots</td><td>array</td><td>Kart okuyucu slotları</td></tr><tr><td>AllowDismissCardRead</td><td>boolean</td><td>Kart okuma iptal edilebilir mi. Default: <code>true</code></td></tr><tr><td>CardReadTimeout</td><td>int</td><td>Kart okuma timeout süresi (saniye). Default: <code>60</code></td></tr><tr><td>SendResponseBeforePrint</td><td>boolean</td><td>Yazdırmadan önce cevap dönsün mü. Default: <code>true</code></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation">ReceiptInformation</a></td><td>object</td><td>Fiş bilgileri ve yazdırma ayarları</td></tr></tbody></table>

{% hint style="warning" %}
`TotalPriceAmount`, orijinal tahsilat satışının kalan iade edilebilir tutarından (`remainingVoidableAmount`) büyük olamaz.
{% endhint %}

***

## Örnek İstek

```json
{
  "LinkType": "P",
  "SourceFingerPrint": "1907",
  "SourceTerminalReference": "Kasa-1",
  "PaymentLinkReference": "PRF-2026-001",
  "PaymentAmount": 250,
  "CurrencyCode": "TRY",
  "RequestedMethod": "C",
  "ApplicationName": "İade Uygulaması",
  "Request": {
    "Sale": {
      "IntegrationSaleType": 9,
      "RefererApp": "Fatura Tahsilatı",
      "RefererAppVersion": "1.0.0",
      "RelatedSaleId": 1541037,
      "SelectedInvoiceItemIds": [
        2007921,
        2007922,
        2007923
      ],
      "TotalPriceAmount": 250,
      "ReturnReason": "Satış iptali - tüm faturalar",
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
      ],
      "SendResponseBeforePrint": false,
      "ReceiptInformation": {
        "ReceiptImageEnabled": false,
        "ReceiptWidth": "58mm",
        "PrintCustomerReceipt": true,
        "PrintMerchantReceipt": true
      }
    }
  }
}
```

***

## Örnek Cevap

Yanıttaki `Data`, oluşan iade satışıdır. `TypeId` **10** (Tahsilat Faturası İadesi) olarak döner ve satış, yanıt üretildiği anda `StatusId` **4** (Döküman bekleniyor) durumundadır.

{% hint style="warning" %}
Tahsilat faturası iadesinde `AddedSaleItems` ve ondan hesaplanan `Taxes` alanları yanıtta **boş döner**. İade kalemleri satışa ve belgeye yazılır, yanıta konulmaz.
{% endhint %}

```json
{
  "HasError": false,
  "ErrorCode": null,
  "Message": null,
  "Data": {
    "Id": 1541248,
    "SaleNumber": "9K2M4XQTVD",
    "TypeId": 10,
    "StatusId": 4,
    "SaleDate": "2026-01-16T14:10:33.654321",
    "RelatedSaleId": 1541037,
    "GrossPrice": 250.0,
    "TotalPrice": 250.0,
    "TotalVATAmount": 0.0,
    "CurrencyCode": "TRY",
    "ExchangeRate": 1.0,
    "MerchantId": 2688,
    "TerminalSerialNo": "PAV960000079",
    "RefererApp": "Fatura Tahsilatı",
    "RefererAppVersion": "1.0.0",
    "CancelReason": "Satış iptali - tüm faturalar",
    "AddedSaleItems": [],
    "AddedPayments": [
      {
        "Id": 1649402,
        "SaleId": 1541248,
        "StatusId": 2,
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

***

## İlgili Sayfalar

* [İşlem Türleri](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-musteri-entegrasyonu/islem-turleri)
* [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest)
* [CollectionInvoice - Fatura Tahsilatı](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/collectioninvoice)


# PartialReturnForAdvanceSale - Avans Kısmi İade

Avans Kısmi İade işlemlerinin gerçekleştirildiği servistir.

Daha önce `AdvanceSale` (Avans Ödeme) yöntemiyle gerçekleştirilmiş bir işlemin kısmi iadesini sağlar.\
İlgili satışın `RelatedSaleId` alanı ile belirtilmesi zorunludur.

{% hint style="info" %}
**IntegrationSaleType:** `7`\
**RequestedMethod:** `C`
{% endhint %}

***

## Kullanım

Cloud ve UniCloud entegrasyonlarında bu method, [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest) servisinin `Request` alanı içerisinde gönderilir.

***

## Sale

<table><thead><tr><th width="302">Anahtar</th><th width="107">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>IntegrationSaleType <mark style="color:$danger;"><strong>*</strong></mark></td><td>int</td><td><code>7</code> olarak gönderilmelidir. <strong>Zorunlu</strong></td></tr><tr><td>RefererApp <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Entegrasyon yapan uygulama adı. Boş olamaz. <strong>Zorunlu</strong></td></tr><tr><td>RefererAppVersion <mark style="color:$danger;"><strong>*</strong></mark></td><td>string</td><td>Uygulama versiyonu. Boş olamaz. <strong>Zorunlu</strong></td></tr><tr><td>RelatedSaleId <mark style="color:$danger;"><strong>*</strong></mark></td><td>long</td><td>İade yapılacak orijinal avans satışının ID'si. <strong>Zorunlu</strong></td></tr><tr><td>TotalPriceAmount <mark style="color:$danger;"><strong>*</strong></mark></td><td>double</td><td>İade edilecek toplam tutar. > 0 olmalı. Orijinal satışın kalan iade edilebilir tutarını aşamaz. <strong>Zorunlu</strong></td></tr><tr><td>SelectedSlots</td><td>array</td><td>Kart okuyucu slotları</td></tr><tr><td>AllowDismissCardRead</td><td>boolean</td><td>Kart okuma iptal edilebilir mi. Default: <code>true</code></td></tr><tr><td>CardReadTimeout</td><td>int</td><td>Kart okuma timeout süresi (saniye). Default: <code>60</code></td></tr><tr><td>SendResponseBeforePrint</td><td>boolean</td><td>Yazdırmadan önce cevap dönsün mü. Default: <code>true</code></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation">ReceiptInformation</a></td><td>object</td><td>Fiş bilgileri ve yazdırma ayarları</td></tr></tbody></table>

{% hint style="warning" %}
`TotalPriceAmount`, orijinal avans satışının kalan iade edilebilir tutarından (`remainingVoidableAmount`) büyük olamaz.
{% endhint %}

***

## Örnek İstek

```json
{
  "LinkType": "P",
  "SourceFingerPrint": "1907",
  "SourceTerminalReference": "Kasa-1",
  "PaymentLinkReference": "PRA-2026-001",
  "PaymentAmount": 500,
  "CurrencyCode": "TRY",
  "RequestedMethod": "C",
  "ApplicationName": "İade Uygulaması",
  "Request": {
    "Sale": {
      "IntegrationSaleType": 7,
      "RefererApp": "Harici Uygulama",
      "RefererAppVersion": "1.0.0",
      "RelatedSaleId": 12346,
      "TotalPriceAmount": 500,
      "SendResponseBeforePrint": false,
      "ReceiptInformation": {
        "ReceiptImageEnabled": false,
        "ReceiptWidth": "58mm",
        "PrintCustomerReceipt": true,
        "PrintMerchantReceipt": true
      }
    }
  }
}
```

***

## Örnek Cevap

```json
{
  "HasError": false,
  "ErrorCode": null,
  "Message": null,
  "Data": {
    "Id": 0,
    "SaleNumber": "4Xq09aS6fE",
    "IsOffline": true,
    "TypeId": 2,
    "StatusId": 4,
    "SaleDate": "2026-01-16T15:20:45.123456",
    "GrossPrice": 500.0,
    "TotalPrice": 500.0,
    "CurrencyCode": "TRY",
    "ExchangeRate": 1.0,
    "TotalVATAmount": 0.0,
    "MerchantId": 2688,
    "TerminalSerialNo": "PAV960000079",
    "RefererApp": "Harici Uygulama",
    "RefererAppVersion": "1.0.0",
    "AddedSaleItems": [
      {
        "Id": 0,
        "StatusId": 1,
        "Name": "Avans İadesi",
        "ItemQuantity": 1.0,
        "UnitPriceAmount": 500.0,
        "GrossPriceAmount": 500.0,
        "TotalPriceAmount": 500.0,
        "VATAmount": 0.0,
        "VATRate": 0.0,
        "UnitName": "Adet",
        "IsGeneric": false,
        "ConvertedTotal": 500.0
      }
    ],
    "AddedPayments": [
      {
        "Id": 0,
        "StatusId": 2,
        "PaymentAmount": 500.0,
        "PaymentMediatorId": 2,
        "OperationTypeId": 4,
        "CurrencyCode": "TRY",
        "ConvertedTotal": 500.0
      }
    ],
    "Taxes": [
      {
        "TaxRate": 0.0,
        "TotalTaxAmount": 0.0,
        "TotalAmount": 500.0
      }
    ]
  }
}
```

***

## İlgili Sayfalar

* [İşlem Türleri](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-musteri-entegrasyonu/islem-turleri)
* [PaymentLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/paymentlinkrequest)
* [AdvanceSale - Avans Ödeme](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/advancesale)


# PavoPayWs Servis Dökümanı

PavoPay Ws servislerinin entegrasyon dokümanı. Satış, ürün, müşteri, ödeme linki ve rapor servislerini kapsar.

PavoPay Ws, satış, ürün, müşteri ve ödeme linki verilerine dış uygulamaların eriştiği web servis katmanıdır. Bu bölüm servislerin istek ve yanıt yapılarını tarif eder.

Entegrasyonun genel mantığı, mimarisi ve diğer yöntemlerden farkı için bkz. [PavoPayWs Entegrasyonu](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari-giris/pavopayws-entegrasyonu).

***

## Servis URL'i

<table><thead><tr><th width="162">Ortam</th><th>Adres</th></tr></thead><tbody><tr><td><strong>Demo</strong></td><td><code>https://overpaywsdemo.overtech.com.tr</code></td></tr></tbody></table>

***

## Kimlik Doğrulama

Tüm çağrılar **Bearer token** ile yapılır. Token, [ApiAuthentication](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/apiauthentication) servisinden alınır ve sonraki her istekte `Authorization` başlığında gönderilir.

```http
Authorization: Bearer {AccessToken}
```

Token süresi dolduğunda yeniden kimlik doğrulamak yerine [RefreshToken](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/refreshtoken) servisi kullanılır.

{% hint style="warning" %}
`appToken` ve `apiKey` değerleri kuruma özeldir ve paylaşılmamalıdır. Bu değerler için <gmudestek@pavo.com.tr> adresiyle iletişime geçebilirsiniz.
{% endhint %}

***

## Kapsanan Servisler

<table><thead><tr><th width="230">Servis</th><th>Kapsamı</th></tr></thead><tbody><tr><td><strong>ApiAuthentication</strong></td><td>Diğer servislere erişim için token üretir ve yeniler.</td></tr><tr><td><strong>ExternalSalesIntegration</strong></td><td>Satış ödemesi oluşturma; satış ve satış detaylarını, X/Z raporlarını ve terminal bilgilerini çekme.</td></tr><tr><td><strong>ArchiveSalesIntegration</strong></td><td>Arşive taşınmış satışları listeleme.</td></tr><tr><td><strong>CustomerIntegration</strong></td><td>Müşteri (cari) kayıtlarını yükleme ve VKN/TCKN ile mükellef bilgisi sorgulama.</td></tr><tr><td><strong>PaymentLinkIntegration</strong></td><td>Ödeme linki operasyonları. Bkz. <a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration">PaymentLinkIntegration</a></td></tr><tr><td><strong>ProductIntegration</strong></td><td>Ürün işlemleri ve ürün detay bilgilerinin çekilmesi.</td></tr></tbody></table>

***

## Sürüm Geçmişi

<table><thead><tr><th width="130">Versiyon</th><th width="160">Sürüm Tarihi</th><th>Yapılan Değişiklik</th></tr></thead><tbody><tr><td>v1.0.0</td><td>19 Mart 2024</td><td>İlk yayım</td></tr><tr><td>v1.1.0</td><td>29 Eylül 2026</td><td>ArchiveSalesIntegration ve CustomerIntegration servisleri, eksik metodlar ve RefreshToken eklendi; kaldırılan CreateSale ve CompleteSale metodları çıkarıldı</td></tr></tbody></table>


# RefreshToken - Token Yenile

Süresi dolmak üzere olan AccessToken'ı yeniden kimlik doğrulamadan yeniler.

[ApiAuthentication](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/apiauthentication) ile alınan `AccessToken` süresi dolduğunda, `appToken` ve `apiKey` ile yeniden kimlik doğrulamaya gerek kalmadan bu servisle yeni token alınır.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ApiAuthentication/RefreshToken</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ApiAuthentication/RefreshToken</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {RefreshToken}
```

{% hint style="info" %}
Bu serviste istek gövdesi gönderilmez. Yenileme, `Authenticate` yanıtında dönen `RefreshToken` değeri ile yapılır.
{% endhint %}

***

## Response

<table><thead><tr><th width="206">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Result</td><td align="center">string</td><td>İşlem sonucu.</td></tr><tr><td>AccessToken</td><td align="center">string</td><td>Sonraki isteklerde <code>Authorization: Bearer {AccessToken}</code> olarak gönderilir.</td></tr><tr><td>RefreshToken</td><td align="center">string</td><td>Bir sonraki yenilemede kullanılacak değer.</td></tr><tr><td>ExpireInSeconds</td><td align="center">integer</td><td>AccessToken geçerlilik süresi (saniye).</td></tr><tr><td>RefreshInSeconds</td><td align="center">integer</td><td>RefreshToken geçerlilik süresi (saniye).</td></tr><tr><td>UserId</td><td align="center">integer</td><td>Kullanıcı Id değeri.</td></tr><tr><td>UserFullName</td><td align="center">string</td><td>Kullanıcının tam adı.</td></tr><tr><td>UserName</td><td align="center">string</td><td>Kullanıcı adı.</td></tr><tr><td>UserEMail</td><td align="center">string</td><td>Kullanıcı e-posta adresi.</td></tr><tr><td>Gender</td><td align="center">string</td><td>Cinsiyet bilgisi.</td></tr></tbody></table>

#### Başarılı Response Örneği

```json
{
  "Result": "Success",
  "AccessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "RefreshToken": "a1b2c3d4e5f60718293a4b5c6d7e8f90",
  "ExpireInSeconds": 3600,
  "RefreshInSeconds": 86400,
  "UserId": 1042,
  "UserFullName": "Entegrasyon Servis Kullanıcısı",
  "UserName": "pavopayws.entegrasyon",
  "UserEMail": "info@pavo.com.tr",
  "Gender": null
}
```

#### Başarısız Response Örneği

```json
{
  "Result": "Fail",
  "AccessToken": null,
  "RefreshToken": null,
  "ExpireInSeconds": 0
}
```

***

## İşlem Sonrası

{% hint style="info" %}
Yenileme başarılı olduğunda yeni bir `AccessToken` ile birlikte **yeni bir `RefreshToken`** döner; sonraki yenileme bu yeni değerle yapılmalıdır. `RefreshToken` süresi de dolmuşsa `Authenticate` servisi ile baştan kimlik doğrulanır.
{% endhint %}


# ExternalSalesIntegration - Satış Servisleri

Satış, rapor ve terminal bilgilerinin sorgulandığı servisler.

Tamamlanmış satışları, satış detaylarını, X/Z raporlarını ve terminal bilgilerini çekmek için kullanılan servislerdir.

Tüm çağrılar [kimlik doğrulama](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani) bölümünde anlatılan token ile yapılır.

***

## Servisler

<table><thead><tr><th width="300">Servis</th><th width="100" align="center">Method</th><th>Açıklama</th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/externalsalesintegration/getcompletedsale">GetCompletedSale - Tamamlanmış Satışı Getir</a></td><td align="center"><code>GET</code></td><td>Tamamlanmış tek bir satışı döner.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/externalsalesintegration/getcompletedsalebysalenumber">GetCompletedSaleBySaleNumber - Satış Numarasına Göre Tamamlanmış Satışı Getir</a></td><td align="center"><code>GET</code></td><td>Satış numarasına göre tamamlanmış satışı döner.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/externalsalesintegration/getcompletedsalebyuid">GetCompletedSaleByUID - UID'ye Göre Tamamlanmış Satışı Getir</a></td><td align="center"><code>GET</code></td><td>UID değerine göre tamamlanmış satışı döner.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/externalsalesintegration/getreturnablesaleinformation">GetReturnableSaleInformation - İade Edilebilir Satış Bilgisini Getir</a></td><td align="center"><code>GET</code></td><td>Satışın iade edilebilir bilgilerini döner.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/externalsalesintegration/listcancelledsales">ListCancelledSales - İptal Edilen Satışları Listele</a></td><td align="center"><code>GET</code></td><td>İptal edilmiş satışları listeler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/externalsalesintegration/listcompletedsales">ListCompletedSales - Tamamlanmış Satışları Listele</a></td><td align="center"><code>GET</code></td><td>Tamamlanmış satışları listeler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/externalsalesintegration/listcompletedsalesbyterminal">ListCompletedSalesByTerminal - Terminale Göre Tamamlanmış Satışları Listele</a></td><td align="center"><code>GET</code></td><td>Terminale göre tamamlanmış satışları listeler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/externalsalesintegration/listsales">ListSales - Satışları Listele</a></td><td align="center"><code>GET</code></td><td>Satışları listeler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/externalsalesintegration/listsalesbybranch">ListSalesByBranch - Şubeye Göre Satışları Listele</a></td><td align="center"><code>GET</code></td><td>Şubeye göre satışları listeler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/externalsalesintegration/listsalesbycreatedate">ListSalesByCreateDate - Oluşturulma Tarihine Göre Satışları Listele</a></td><td align="center"><code>GET</code></td><td>Oluşturulma tarihine göre satışları listeler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/externalsalesintegration/listsalesreportbyterminal">ListSalesReportByTerminal - Terminal Bazlı Satış Raporunu Listele</a></td><td align="center"><code>GET</code></td><td>Terminal bazlı satış raporunu döner.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/externalsalesintegration/listsaleswithpayments">ListSalesWithPayments - Satışları Ödemeleriyle Listele</a></td><td align="center"><code>GET</code></td><td>Satışları ödeme bilgileriyle listeler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/externalsalesintegration/listsaleswithpaymentsbybranch">ListSalesWithPaymentsByBranch - Şubeye Göre Satışları Ödemeleriyle Listele</a></td><td align="center"><code>GET</code></td><td>Şubeye göre satışları ödeme bilgileriyle listeler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/externalsalesintegration/listsaleswithpaymentsbysaledate">ListSalesWithPaymentsBySaleDate - Satış Tarihine Göre Satışları Ödemeleriyle Listele</a></td><td align="center"><code>GET</code></td><td>Satış tarihine göre satışları ödeme bilgileriyle listeler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/externalsalesintegration/listsaleswithpaymentsbyterminal">ListSalesWithPaymentsByTerminal - Terminale Göre Satışları Ödemeleriyle Listele</a></td><td align="center"><code>GET</code></td><td>Terminale göre satışları ödeme bilgileriyle listeler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/externalsalesintegration/listterminalupdateinfo">ListTerminalUpdateInfo - Terminal Güncelleme Bilgilerini Listele</a></td><td align="center"><code>GET</code></td><td>Terminallerin güncelleme bilgilerini döner.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/externalsalesintegration/listterminals">ListTerminals - Terminalleri Listele</a></td><td align="center"><code>GET</code></td><td>Mükellefe tanımlı terminalleri listeler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/externalsalesintegration/listxreports">ListXReports - X Raporlarını Listele</a></td><td align="center"><code>GET</code></td><td>X raporlarını listeler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/externalsalesintegration/listzreports">ListZReports - Z Raporlarını Listele</a></td><td align="center"><code>GET</code></td><td>Z raporlarını listeler.</td></tr></tbody></table>


# GetCompletedSale - Tamamlanmış Satışı Getir

Tamamlanmış tek bir satışı döner.

Verilen kriterlere uyan tamamlanmış satışın detaylarını döner.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ExternalSalesIntegration/GetCompletedSale</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ExternalSalesIntegration/GetCompletedSale</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>saleUID</td><td align="center">string</td><td>Satış UID değeri</td></tr><tr><td>saleNumber</td><td align="center">string</td><td>Satış SaleNumber Değeri</td></tr><tr><td>saleId</td><td align="center">integer</td><td>Satış Id'si</td></tr><tr><td>orderNo</td><td align="center">string</td><td></td></tr><tr><td>invoiceNo</td><td align="center">string</td><td>Fatura No</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ExternalSalesIntegration/GetCompletedSale?saleUID={saleUID}&saleNumber={saleNumber}&saleId={saleId}&orderNo={orderNo}&invoiceNo={invoiceNo}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/sale">Sale</a></td><td>Sonuç kaydı. Alanları için bkz. Sale</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için Sale modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": {
    "Id": 0,
    "EventId": 0,
    "OrganizationId": 0,
    "Deleted": false,
    "CreateDate": "2026-01-15T10:30:00Z",
    "UpdateDate": "2026-01-15T10:30:00Z",
    "CreateUserId": 0,
    "UpdateUserId": 0,
    "CreateChannelId": 0,
    "CreateBranchId": 0
  }
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# GetCompletedSaleBySaleNumber - Satış Numarasına Göre Tamamlanmış Satışı Getir

Satış numarasına göre tamamlanmış satışı döner.

Satış numarası ile tamamlanmış satışın detaylarını döner.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ExternalSalesIntegration/GetCompletedSaleBySaleNumber</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ExternalSalesIntegration/GetCompletedSaleBySaleNumber</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>saleNumber</td><td align="center">string</td><td>Satış SaleNumber Değeri</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ExternalSalesIntegration/GetCompletedSaleBySaleNumber?saleNumber={saleNumber}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/sale">Sale</a></td><td>Sonuç kaydı. Alanları için bkz. Sale</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için Sale modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": {
    "Id": 0,
    "EventId": 0,
    "OrganizationId": 0,
    "Deleted": false,
    "CreateDate": "2026-01-15T10:30:00Z",
    "UpdateDate": "2026-01-15T10:30:00Z",
    "CreateUserId": 0,
    "UpdateUserId": 0,
    "CreateChannelId": 0,
    "CreateBranchId": 0
  }
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# GetCompletedSaleByUID - UID'ye Göre Tamamlanmış Satışı Getir

UID değerine göre tamamlanmış satışı döner.

Satışın benzersiz kimliği (UID) ile tamamlanmış satışın detaylarını döner.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ExternalSalesIntegration/GetCompletedSaleByUID</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ExternalSalesIntegration/GetCompletedSaleByUID</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>saleUID</td><td align="center">string</td><td>Satışın UID değeri</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ExternalSalesIntegration/GetCompletedSaleByUID?saleUID={saleUID}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/sale">Sale</a></td><td>Sonuç kaydı. Alanları için bkz. Sale</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için Sale modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": {
    "Id": 0,
    "EventId": 0,
    "OrganizationId": 0,
    "Deleted": false,
    "CreateDate": "2026-01-15T10:30:00Z",
    "UpdateDate": "2026-01-15T10:30:00Z",
    "CreateUserId": 0,
    "UpdateUserId": 0,
    "CreateChannelId": 0,
    "CreateBranchId": 0
  }
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# GetReturnableSaleInformation - İade Edilebilir Satış Bilgisini Getir

Satışın iade edilebilir bilgilerini döner.

İade işlemine konu olabilecek satış kalemlerini ve iade edilebilir tutarları döner.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ExternalSalesIntegration/GetReturnableSaleInformation</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ExternalSalesIntegration/GetReturnableSaleInformation</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>saleId</td><td align="center">integer</td><td>Satış Id'si</td></tr><tr><td>saleNumber</td><td align="center">string</td><td>Satış numarası</td></tr><tr><td>orderNo</td><td align="center">string</td><td>Sipariş numarası</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ExternalSalesIntegration/GetReturnableSaleInformation?saleId={saleId}&saleNumber={saleNumber}&orderNo={orderNo}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/sale">Sale</a></td><td>Sonuç kaydı. Alanları için bkz. Sale</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için Sale modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": {
    "Id": 0,
    "EventId": 0,
    "OrganizationId": 0,
    "Deleted": false,
    "CreateDate": "2026-01-15T10:30:00Z",
    "UpdateDate": "2026-01-15T10:30:00Z",
    "CreateUserId": 0,
    "UpdateUserId": 0,
    "CreateChannelId": 0,
    "CreateBranchId": 0
  }
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ListCancelledSales - İptal Edilen Satışları Listele

İptal edilmiş satışları listeler.

Belirtilen tarih aralığındaki iptal edilmiş satışları listeler.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ExternalSalesIntegration/ListCancelledSales</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ExternalSalesIntegration/ListCancelledSales</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>lastSaleId</td><td align="center">integer</td><td>Bu Id değerinden sonraki satışlar listelenir. İlk sayfa için 0 gönderilir.</td></tr><tr><td>saleCount</td><td align="center">integer</td><td>Listelenmesi istenen satış sayısı (en fazla 1000)</td></tr><tr><td>startDate</td><td align="center">date-time</td><td>Çekilecek satışların iptal başlangıç zamanı</td></tr><tr><td>endDate</td><td align="center">date-time</td><td>Çekilecek satışların iptal bitiş zamanı</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ExternalSalesIntegration/ListCancelledSales?lastSaleId={lastSaleId}&saleCount={saleCount}&startDate={startDate}&endDate={endDate}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/responsesale">ResponseSale</a>></td><td>Sonuç listesi. Alanları için bkz. ResponseSale</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için ResponseSale modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "Id": 0,
      "EventId": 0,
      "OrganizationId": 0,
      "Deleted": false,
      "CreateDate": "2026-01-15T10:30:00Z",
      "UpdateDate": "2026-01-15T10:30:00Z",
      "CreateUserId": 0,
      "UpdateUserId": 0,
      "CreateChannelId": 0,
      "CreateBranchId": 0
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ListCompletedSales - Tamamlanmış Satışları Listele

Tamamlanmış satışları listeler.

Belirtilen tarih aralığında tamamlanmış satışları detaylarıyla listeler.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ExternalSalesIntegration/ListCompletedSales</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ExternalSalesIntegration/ListCompletedSales</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>lastSaleId</td><td align="center">integer</td><td>Bu Id değerinde sonraki satışlar listelenir</td></tr><tr><td>saleCount</td><td align="center">integer</td><td>Listelenmesi istenilen satış sayısı</td></tr><tr><td>startDate</td><td align="center">date-time</td><td>Çekilecek Satışların Başlangıç Zamanı</td></tr><tr><td>endDate</td><td align="center">date-time</td><td>Çekilecek Satışların Bitiş Zamanı</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ExternalSalesIntegration/ListCompletedSales?lastSaleId={lastSaleId}&saleCount={saleCount}&startDate={startDate}&endDate={endDate}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/sale">Sale</a>></td><td>Sonuç listesi. Alanları için bkz. Sale</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için Sale modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "Id": 0,
      "EventId": 0,
      "OrganizationId": 0,
      "Deleted": false,
      "CreateDate": "2026-01-15T10:30:00Z",
      "UpdateDate": "2026-01-15T10:30:00Z",
      "CreateUserId": 0,
      "UpdateUserId": 0,
      "CreateChannelId": 0,
      "CreateBranchId": 0
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ListCompletedSalesByTerminal - Terminale Göre Tamamlanmış Satışları Listele

Terminale göre tamamlanmış satışları listeler.

Belirtilen terminalde tamamlanmış satışları listeler.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ExternalSalesIntegration/ListCompletedSalesByTerminal</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ExternalSalesIntegration/ListCompletedSalesByTerminal</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>lastSaleId</td><td align="center">integer</td><td>Bu Id değerinden sonraki satışlar listelenir. İlk sayfa için 0 gönderilir.</td></tr><tr><td>saleCount</td><td align="center">integer</td><td>Listelenmesi istenen satış sayısı (en fazla 1000)</td></tr><tr><td>startDate</td><td align="center">date-time</td><td>Çekilecek satışların başlangıç zamanı</td></tr><tr><td>endDate</td><td align="center">date-time</td><td>Çekilecek satışların bitiş zamanı</td></tr><tr><td>terminalId</td><td align="center">integer</td><td>Terminal Id değeri (ListTerminals veya ListTerminalUpdateInfo metodlarından alınabilir)</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ExternalSalesIntegration/ListCompletedSalesByTerminal?lastSaleId={lastSaleId}&saleCount={saleCount}&startDate={startDate}&endDate={endDate}&terminalId={terminalId}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/sale">Sale</a>></td><td>Sonuç listesi. Alanları için bkz. Sale</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için Sale modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "Id": 0,
      "EventId": 0,
      "OrganizationId": 0,
      "Deleted": false,
      "CreateDate": "2026-01-15T10:30:00Z",
      "UpdateDate": "2026-01-15T10:30:00Z",
      "CreateUserId": 0,
      "UpdateUserId": 0,
      "CreateChannelId": 0,
      "CreateBranchId": 0
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ListSales - Satışları Listele

Satışları listeler.

Belirtilen tarih aralığındaki satışları listeler.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ExternalSalesIntegration/ListSales</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ExternalSalesIntegration/ListSales</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>lastSaleId</td><td align="center">integer</td><td>Bu Id değerinde sonraki satışlar listelenir</td></tr><tr><td>saleCount</td><td align="center">integer</td><td>Listelenemesi istenilen satış sayısı</td></tr><tr><td>startDate</td><td align="center">date-time</td><td>Çekilecek Satışların Başlangıç Zamanı</td></tr><tr><td>endDate</td><td align="center">date-time</td><td>Çekilecek Satışların Bitiş Zamanı</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ExternalSalesIntegration/ListSales?lastSaleId={lastSaleId}&saleCount={saleCount}&startDate={startDate}&endDate={endDate}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/responsesale">ResponseSale</a>></td><td>Sonuç listesi. Alanları için bkz. ResponseSale</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için ResponseSale modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "Id": 0,
      "EventId": 0,
      "OrganizationId": 0,
      "Deleted": false,
      "CreateDate": "2026-01-15T10:30:00Z",
      "UpdateDate": "2026-01-15T10:30:00Z",
      "CreateUserId": 0,
      "UpdateUserId": 0,
      "CreateChannelId": 0,
      "CreateBranchId": 0
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ListSalesByBranch - Şubeye Göre Satışları Listele

Şubeye göre satışları listeler.

Belirtilen şubede yapılan satışları listeler.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ExternalSalesIntegration/ListSalesByBranch</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ExternalSalesIntegration/ListSalesByBranch</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>lastSaleId</td><td align="center">integer</td><td>Bu Id değerinden sonraki satışlar listelenir. İlk sayfa için 0 gönderilir.</td></tr><tr><td>saleCount</td><td align="center">integer</td><td>Listelenmesi istenen satış sayısı (en fazla 1000)</td></tr><tr><td>startDate</td><td align="center">date-time</td><td>Çekilecek satışların başlangıç zamanı</td></tr><tr><td>endDate</td><td align="center">date-time</td><td>Çekilecek satışların bitiş zamanı</td></tr><tr><td>branchId</td><td align="center">integer</td><td>Şube Id değeri (ProductIntegration/ListMerchantBranches metodundan alınabilir)</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ExternalSalesIntegration/ListSalesByBranch?lastSaleId={lastSaleId}&saleCount={saleCount}&startDate={startDate}&endDate={endDate}&branchId={branchId}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/responsesale">ResponseSale</a>></td><td>Sonuç listesi. Alanları için bkz. ResponseSale</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için ResponseSale modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "Id": 0,
      "EventId": 0,
      "OrganizationId": 0,
      "Deleted": false,
      "CreateDate": "2026-01-15T10:30:00Z",
      "UpdateDate": "2026-01-15T10:30:00Z",
      "CreateUserId": 0,
      "UpdateUserId": 0,
      "CreateChannelId": 0,
      "CreateBranchId": 0
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ListSalesByCreateDate - Oluşturulma Tarihine Göre Satışları Listele

Oluşturulma tarihine göre satışları listeler.

Satışın oluşturulma zamanına göre listeleme yapar; satış tarihi yerine kayıt zamanı esas alınır.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ExternalSalesIntegration/ListSalesByCreateDate</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ExternalSalesIntegration/ListSalesByCreateDate</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>lastSaleId</td><td align="center">integer</td><td>Bu Id değerinden sonraki satışlar listelenir. İlk sayfa için 0 gönderilir.</td></tr><tr><td>saleCount</td><td align="center">integer</td><td>Listelenmesi istenen satış sayısı (en fazla 1000)</td></tr><tr><td>startDate</td><td align="center">date-time</td><td>Çekilecek satışların kayıt oluşturma başlangıç zamanı</td></tr><tr><td>endDate</td><td align="center">date-time</td><td>Çekilecek satışların kayıt oluşturma bitiş zamanı</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ExternalSalesIntegration/ListSalesByCreateDate?lastSaleId={lastSaleId}&saleCount={saleCount}&startDate={startDate}&endDate={endDate}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/responsesale">ResponseSale</a>></td><td>Sonuç listesi. Alanları için bkz. ResponseSale</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için ResponseSale modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "Id": 0,
      "EventId": 0,
      "OrganizationId": 0,
      "Deleted": false,
      "CreateDate": "2026-01-15T10:30:00Z",
      "UpdateDate": "2026-01-15T10:30:00Z",
      "CreateUserId": 0,
      "UpdateUserId": 0,
      "CreateChannelId": 0,
      "CreateBranchId": 0
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ListSalesReportByTerminal - Terminal Bazlı Satış Raporunu Listele

Terminal bazlı satış raporunu döner.

Terminal bazında satış toplamlarını rapor olarak döner.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ExternalSalesIntegration/ListSalesReportByTerminal</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ExternalSalesIntegration/ListSalesReportByTerminal</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>startDate</td><td align="center">date-time</td><td>Raporun başlangıç zamanı</td></tr><tr><td>endDate</td><td align="center">date-time</td><td>Raporun bitiş zamanı</td></tr><tr><td>terminalId</td><td align="center">integer</td><td>Terminal Id değeri (ListTerminals veya ListTerminalUpdateInfo metodlarından alınabilir)</td></tr><tr><td>saleStatus</td><td align="center">integer</td><td>Satış durumu. 6 (Tamamlandı) veya 11 (İptal) gönderilebilir; boş gönderilirse her ikisi de raporlanır.</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ExternalSalesIntegration/ListSalesReportByTerminal?startDate={startDate}&endDate={endDate}&terminalId={terminalId}&saleStatus={saleStatus}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/terminalsalereport">TerminalSaleReport</a>></td><td>Sonuç listesi. Alanları için bkz. TerminalSaleReport</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için TerminalSaleReport modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "TerminalId": 0,
      "FinancialDocumentType": "string",
      "PaymentMediatorType": "string",
      "PaymentType": "string",
      "VATRate": 0.0,
      "VATAmount": 0.0,
      "SalesCount": 0,
      "PaymentCount": 0,
      "SalesAmount": 0.0,
      "TotalConvertedAmount": 0.0
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ListSalesWithPayments - Satışları Ödemeleriyle Listele

Satışları ödeme bilgileriyle listeler.

Satışları, üzerlerinde alınan ödeme kayıtlarıyla birlikte listeler.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ExternalSalesIntegration/ListSalesWithPayments</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ExternalSalesIntegration/ListSalesWithPayments</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>lastSaleId</td><td align="center">integer</td><td>Bu Id değerinde sonraki satışlar listelenir</td></tr><tr><td>saleCount</td><td align="center">integer</td><td>Listelenmesi istenilen satış sayısı</td></tr><tr><td>startDate</td><td align="center">date-time</td><td>Çekilecek Satışların Başlangıç Zamanı</td></tr><tr><td>endDate</td><td align="center">date-time</td><td>Çekilecek Satışların Bitiş Zamanı</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ExternalSalesIntegration/ListSalesWithPayments?lastSaleId={lastSaleId}&saleCount={saleCount}&startDate={startDate}&endDate={endDate}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/responsesale">ResponseSale</a>></td><td>Sonuç listesi. Alanları için bkz. ResponseSale</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için ResponseSale modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "Id": 0,
      "EventId": 0,
      "OrganizationId": 0,
      "Deleted": false,
      "CreateDate": "2026-01-15T10:30:00Z",
      "UpdateDate": "2026-01-15T10:30:00Z",
      "CreateUserId": 0,
      "UpdateUserId": 0,
      "CreateChannelId": 0,
      "CreateBranchId": 0
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ListSalesWithPaymentsByBranch - Şubeye Göre Satışları Ödemeleriyle Listele

Şubeye göre satışları ödeme bilgileriyle listeler.

Belirtilen şubedeki satışları ödeme kayıtlarıyla birlikte listeler.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ExternalSalesIntegration/ListSalesWithPaymentsByBranch</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ExternalSalesIntegration/ListSalesWithPaymentsByBranch</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>branchId</td><td align="center">integer</td><td>Şube Id değeri (ProductIntegration/ListMerchantBranches metodundan alınabilir)</td></tr><tr><td>lastSaleId</td><td align="center">integer</td><td>Bu Id değerinden sonraki satışlar listelenir. İlk sayfa için 0 gönderilir.</td></tr><tr><td>saleCount</td><td align="center">integer</td><td>Listelenmesi istenen satış sayısı (en fazla 1000)</td></tr><tr><td>startDate</td><td align="center">date-time</td><td>Çekilecek satışların başlangıç zamanı</td></tr><tr><td>endDate</td><td align="center">date-time</td><td>Çekilecek satışların bitiş zamanı</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ExternalSalesIntegration/ListSalesWithPaymentsByBranch?branchId={branchId}&lastSaleId={lastSaleId}&saleCount={saleCount}&startDate={startDate}&endDate={endDate}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/responsesale">ResponseSale</a>></td><td>Sonuç listesi. Alanları için bkz. ResponseSale</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için ResponseSale modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "Id": 0,
      "EventId": 0,
      "OrganizationId": 0,
      "Deleted": false,
      "CreateDate": "2026-01-15T10:30:00Z",
      "UpdateDate": "2026-01-15T10:30:00Z",
      "CreateUserId": 0,
      "UpdateUserId": 0,
      "CreateChannelId": 0,
      "CreateBranchId": 0
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ListSalesWithPaymentsBySaleDate - Satış Tarihine Göre Satışları Ödemeleriyle Listele

Satış tarihine göre satışları ödeme bilgileriyle listeler.

Satış tarihine göre filtrelenen satışları ödeme kayıtlarıyla birlikte listeler.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ExternalSalesIntegration/ListSalesWithPaymentsBySaleDate</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ExternalSalesIntegration/ListSalesWithPaymentsBySaleDate</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>lastSaleId</td><td align="center">integer</td><td>Bu Id değerinden sonraki satışlar listelenir. İlk sayfa için 0 gönderilir.</td></tr><tr><td>saleCount</td><td align="center">integer</td><td>Listelenmesi istenen satış sayısı (en fazla 1000)</td></tr><tr><td>startDate</td><td align="center">date-time</td><td>Çekilecek satışların satış tarihi başlangıç zamanı</td></tr><tr><td>endDate</td><td align="center">date-time</td><td>Çekilecek satışların satış tarihi bitiş zamanı</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ExternalSalesIntegration/ListSalesWithPaymentsBySaleDate?lastSaleId={lastSaleId}&saleCount={saleCount}&startDate={startDate}&endDate={endDate}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/responsesale">ResponseSale</a>></td><td>Sonuç listesi. Alanları için bkz. ResponseSale</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için ResponseSale modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "Id": 0,
      "EventId": 0,
      "OrganizationId": 0,
      "Deleted": false,
      "CreateDate": "2026-01-15T10:30:00Z",
      "UpdateDate": "2026-01-15T10:30:00Z",
      "CreateUserId": 0,
      "UpdateUserId": 0,
      "CreateChannelId": 0,
      "CreateBranchId": 0
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ListSalesWithPaymentsByTerminal - Terminale Göre Satışları Ödemeleriyle Listele

Terminale göre satışları ödeme bilgileriyle listeler.

Belirtilen terminaldeki satışları ödeme kayıtlarıyla birlikte listeler.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ExternalSalesIntegration/ListSalesWithPaymentsByTerminal</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ExternalSalesIntegration/ListSalesWithPaymentsByTerminal</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>terminalId</td><td align="center">integer</td><td>Terminal Id değeri (ListTerminals veya ListTerminalUpdateInfo metodlarından alınabilir)</td></tr><tr><td>lastSaleId</td><td align="center">integer</td><td>Bu Id değerinden sonraki satışlar listelenir. İlk sayfa için 0 gönderilir.</td></tr><tr><td>saleCount</td><td align="center">integer</td><td>Listelenmesi istenen satış sayısı (en fazla 1000)</td></tr><tr><td>startDate</td><td align="center">date-time</td><td>Çekilecek satışların başlangıç zamanı</td></tr><tr><td>endDate</td><td align="center">date-time</td><td>Çekilecek satışların bitiş zamanı</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ExternalSalesIntegration/ListSalesWithPaymentsByTerminal?terminalId={terminalId}&lastSaleId={lastSaleId}&saleCount={saleCount}&startDate={startDate}&endDate={endDate}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/responsesale">ResponseSale</a>></td><td>Sonuç listesi. Alanları için bkz. ResponseSale</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için ResponseSale modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "Id": 0,
      "EventId": 0,
      "OrganizationId": 0,
      "Deleted": false,
      "CreateDate": "2026-01-15T10:30:00Z",
      "UpdateDate": "2026-01-15T10:30:00Z",
      "CreateUserId": 0,
      "UpdateUserId": 0,
      "CreateChannelId": 0,
      "CreateBranchId": 0
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ListTerminals - Terminalleri Listele

Mükellefe tanımlı terminalleri listeler.

Token sahibi mükellefe tanımlı terminalleri listeler.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ExternalSalesIntegration/ListTerminals</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ExternalSalesIntegration/ListTerminals</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr></tbody></table>

#### Başarılı Response Örneği

```json
{
  "Success": true,
  "Message": null
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi."
}
```


# ListTerminalUpdateInfo - Terminal Güncelleme Bilgilerini Listele

Terminallerin güncelleme bilgilerini döner.

Terminallerin yazılım güncelleme durumlarını listeler.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ExternalSalesIntegration/ListTerminalUpdateInfo</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ExternalSalesIntegration/ListTerminalUpdateInfo</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>lastTerminalId</td><td align="center">integer</td><td>Bu Id değerinden sonraki terminaller listelenir. İlk sayfa için 0 gönderilmelidir.</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ExternalSalesIntegration/ListTerminalUpdateInfo?lastTerminalId={lastTerminalId}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr></tbody></table>

#### Başarılı Response Örneği

```json
{
  "Success": true,
  "Message": null
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi."
}
```


# ListXReports - X Raporlarını Listele

X raporlarını listeler.

Belirtilen tarih aralığındaki X raporlarını listeler.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ExternalSalesIntegration/ListXReports</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ExternalSalesIntegration/ListXReports</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>lastReportNo</td><td align="center">integer</td><td>Bu değerden sonraki rapor idsine sahip raporlar listelenir</td></tr><tr><td>reportCount</td><td align="center">integer</td><td>Çekilecek İstenilen Rapor Sayısı</td></tr><tr><td>startDate</td><td align="center">date-time</td><td>Çekilecek Raporun Başlangıç Zamanı</td></tr><tr><td>endDate</td><td align="center">date-time</td><td>Çekilecek Raporun Bitiş Zamanı</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ExternalSalesIntegration/ListXReports?lastReportNo={lastReportNo}&reportCount={reportCount}&startDate={startDate}&endDate={endDate}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/paymentbatch">PaymentBatch</a>></td><td>Sonuç listesi. Alanları için bkz. PaymentBatch</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için PaymentBatch modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "Id": 0,
      "OrganizationId": 0,
      "EventId": 0,
      "PrivilegeId": 0,
      "PrivilegeFlags": 0,
      "Deleted": false,
      "CreateDate": "2026-01-15T10:30:00Z",
      "UpdateDate": "2026-01-15T10:30:00Z",
      "CreateUserId": 0,
      "UpdateUserId": 0
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ListZReports - Z Raporlarını Listele

Z raporlarını listeler.

Belirtilen tarih aralığındaki Z raporlarını listeler.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ExternalSalesIntegration/ListZReports</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ExternalSalesIntegration/ListZReports</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>lastReportNo</td><td align="center">integer</td><td>Bu değerden sonraki rapor idsine sahip raporlar listelenir</td></tr><tr><td>reportCount</td><td align="center">integer</td><td>Çekilecek İstenilen Rapor Sayısı (en fazla 1000)</td></tr><tr><td>startDate</td><td align="center">date-time</td><td>Çekilecek Raporun Başlangıç Zamanı</td></tr><tr><td>endDate</td><td align="center">date-time</td><td>Çekilecek Raporun Bitiş Zamanı</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ExternalSalesIntegration/ListZReports?lastReportNo={lastReportNo}&reportCount={reportCount}&startDate={startDate}&endDate={endDate}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/paymentbatch">PaymentBatch</a>></td><td>Sonuç listesi. Alanları için bkz. PaymentBatch</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için PaymentBatch modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "Id": 0,
      "OrganizationId": 0,
      "EventId": 0,
      "PrivilegeId": 0,
      "PrivilegeFlags": 0,
      "Deleted": false,
      "CreateDate": "2026-01-15T10:30:00Z",
      "UpdateDate": "2026-01-15T10:30:00Z",
      "CreateUserId": 0,
      "UpdateUserId": 0
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ArchiveSalesIntegration - Arşiv Satış Servisleri

Arşive taşınmış satışların listelendiği servisler.

Arşive taşınmış satışları listeler. Servis adları ve parametreleri ExternalSalesIntegration ile aynıdır; yalnızca sorgulanan veri kümesi farklıdır.

Tüm çağrılar [kimlik doğrulama](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani) bölümünde anlatılan token ile yapılır.

***

## Servisler

<table><thead><tr><th width="300">Servis</th><th width="100" align="center">Method</th><th>Açıklama</th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/archivesalesintegration/listcancelledsales">ListCancelledSales - İptal Edilen Satışları Listele</a></td><td align="center"><code>GET</code></td><td>İptal edilmiş satışları listeler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/archivesalesintegration/listcompletedsales">ListCompletedSales - Tamamlanmış Satışları Listele</a></td><td align="center"><code>GET</code></td><td>Tamamlanmış satışları listeler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/archivesalesintegration/listcompletedsalesbyterminal">ListCompletedSalesByTerminal - Terminale Göre Tamamlanmış Satışları Listele</a></td><td align="center"><code>GET</code></td><td>Terminale göre tamamlanmış satışları listeler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/archivesalesintegration/listsales">ListSales - Satışları Listele</a></td><td align="center"><code>GET</code></td><td>Satışları listeler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/archivesalesintegration/listsalesbybranch">ListSalesByBranch - Şubeye Göre Satışları Listele</a></td><td align="center"><code>GET</code></td><td>Şubeye göre satışları listeler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/archivesalesintegration/listsalesbycreatedate">ListSalesByCreateDate - Oluşturulma Tarihine Göre Satışları Listele</a></td><td align="center"><code>GET</code></td><td>Oluşturulma tarihine göre satışları listeler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/archivesalesintegration/listsaleswithpayments">ListSalesWithPayments - Satışları Ödemeleriyle Listele</a></td><td align="center"><code>GET</code></td><td>Satışları ödeme bilgileriyle listeler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/archivesalesintegration/listsaleswithpaymentsbybranch">ListSalesWithPaymentsByBranch - Şubeye Göre Satışları Ödemeleriyle Listele</a></td><td align="center"><code>GET</code></td><td>Şubeye göre satışları ödeme bilgileriyle listeler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/archivesalesintegration/listsaleswithpaymentsbysaledate">ListSalesWithPaymentsBySaleDate - Satış Tarihine Göre Satışları Ödemeleriyle Listele</a></td><td align="center"><code>GET</code></td><td>Satış tarihine göre satışları ödeme bilgileriyle listeler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/archivesalesintegration/listsaleswithpaymentsbyterminal">ListSalesWithPaymentsByTerminal - Terminale Göre Satışları Ödemeleriyle Listele</a></td><td align="center"><code>GET</code></td><td>Terminale göre satışları ödeme bilgileriyle listeler.</td></tr></tbody></table>


# ListCancelledSales - İptal Edilen Satışları Listele

İptal edilmiş satışları listeler.

Belirtilen tarih aralığındaki iptal edilmiş satışları listeler. Arşive taşınmış kayıtlar üzerinde çalışır.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ArchiveSalesIntegration/ListCancelledSales</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ArchiveSalesIntegration/ListCancelledSales</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>lastSaleId</td><td align="center">integer</td><td>Bu Id değerinden sonraki satışlar listelenir. İlk sayfa için 0 gönderilir.</td></tr><tr><td>saleCount</td><td align="center">integer</td><td>Listelenmesi istenen satış sayısı (en fazla 1000)</td></tr><tr><td>startDate</td><td align="center">date-time</td><td>Çekilecek satışların iptal başlangıç zamanı</td></tr><tr><td>endDate</td><td align="center">date-time</td><td>Çekilecek satışların iptal bitiş zamanı</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ArchiveSalesIntegration/ListCancelledSales?lastSaleId={lastSaleId}&saleCount={saleCount}&startDate={startDate}&endDate={endDate}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/responsesale">ResponseSale</a>></td><td>Sonuç listesi. Alanları için bkz. ResponseSale</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için ResponseSale modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "Id": 0,
      "EventId": 0,
      "OrganizationId": 0,
      "Deleted": false,
      "CreateDate": "2026-01-15T10:30:00Z",
      "UpdateDate": "2026-01-15T10:30:00Z",
      "CreateUserId": 0,
      "UpdateUserId": 0,
      "CreateChannelId": 0,
      "CreateBranchId": 0
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ListCompletedSales - Tamamlanmış Satışları Listele

Tamamlanmış satışları listeler.

Belirtilen tarih aralığında tamamlanmış satışları detaylarıyla listeler. Arşive taşınmış kayıtlar üzerinde çalışır.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ArchiveSalesIntegration/ListCompletedSales</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ArchiveSalesIntegration/ListCompletedSales</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>lastSaleId</td><td align="center">integer</td><td>Bu Id değerinden sonraki satışlar listelenir. İlk sayfa için 0 gönderilir.</td></tr><tr><td>saleCount</td><td align="center">integer</td><td>Listelenmesi istenen satış sayısı (en fazla 1000)</td></tr><tr><td>startDate</td><td align="center">date-time</td><td>Çekilecek satışların başlangıç zamanı</td></tr><tr><td>endDate</td><td align="center">date-time</td><td>Çekilecek satışların bitiş zamanı</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ArchiveSalesIntegration/ListCompletedSales?lastSaleId={lastSaleId}&saleCount={saleCount}&startDate={startDate}&endDate={endDate}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/sale">Sale</a>></td><td>Sonuç listesi. Alanları için bkz. Sale</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için Sale modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "Id": 0,
      "EventId": 0,
      "OrganizationId": 0,
      "Deleted": false,
      "CreateDate": "2026-01-15T10:30:00Z",
      "UpdateDate": "2026-01-15T10:30:00Z",
      "CreateUserId": 0,
      "UpdateUserId": 0,
      "CreateChannelId": 0,
      "CreateBranchId": 0
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ListCompletedSalesByTerminal - Terminale Göre Tamamlanmış Satışları Listele

Terminale göre tamamlanmış satışları listeler.

Belirtilen terminalde tamamlanmış satışları listeler. Arşive taşınmış kayıtlar üzerinde çalışır.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ArchiveSalesIntegration/ListCompletedSalesByTerminal</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ArchiveSalesIntegration/ListCompletedSalesByTerminal</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>lastSaleId</td><td align="center">integer</td><td>Bu Id değerinden sonraki satışlar listelenir. İlk sayfa için 0 gönderilir.</td></tr><tr><td>saleCount</td><td align="center">integer</td><td>Listelenmesi istenen satış sayısı (en fazla 1000)</td></tr><tr><td>startDate</td><td align="center">date-time</td><td>Çekilecek satışların başlangıç zamanı</td></tr><tr><td>endDate</td><td align="center">date-time</td><td>Çekilecek satışların bitiş zamanı</td></tr><tr><td>terminalId</td><td align="center">integer</td><td>Terminal Id değeri (ListTerminals veya ListTerminalUpdateInfo metodlarından alınabilir)</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ArchiveSalesIntegration/ListCompletedSalesByTerminal?lastSaleId={lastSaleId}&saleCount={saleCount}&startDate={startDate}&endDate={endDate}&terminalId={terminalId}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/sale">Sale</a>></td><td>Sonuç listesi. Alanları için bkz. Sale</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için Sale modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "Id": 0,
      "EventId": 0,
      "OrganizationId": 0,
      "Deleted": false,
      "CreateDate": "2026-01-15T10:30:00Z",
      "UpdateDate": "2026-01-15T10:30:00Z",
      "CreateUserId": 0,
      "UpdateUserId": 0,
      "CreateChannelId": 0,
      "CreateBranchId": 0
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ListSales - Satışları Listele

Satışları listeler.

Belirtilen tarih aralığındaki satışları listeler. Arşive taşınmış kayıtlar üzerinde çalışır.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ArchiveSalesIntegration/ListSales</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ArchiveSalesIntegration/ListSales</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>lastSaleId</td><td align="center">integer</td><td>Bu Id değerinden sonraki satışlar listelenir. İlk sayfa için 0 gönderilir.</td></tr><tr><td>saleCount</td><td align="center">integer</td><td>Listelenmesi istenen satış sayısı (en fazla 1000)</td></tr><tr><td>startDate</td><td align="center">date-time</td><td>Çekilecek satışların başlangıç zamanı</td></tr><tr><td>endDate</td><td align="center">date-time</td><td>Çekilecek satışların bitiş zamanı</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ArchiveSalesIntegration/ListSales?lastSaleId={lastSaleId}&saleCount={saleCount}&startDate={startDate}&endDate={endDate}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/responsesale">ResponseSale</a>></td><td>Sonuç listesi. Alanları için bkz. ResponseSale</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için ResponseSale modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "Id": 0,
      "EventId": 0,
      "OrganizationId": 0,
      "Deleted": false,
      "CreateDate": "2026-01-15T10:30:00Z",
      "UpdateDate": "2026-01-15T10:30:00Z",
      "CreateUserId": 0,
      "UpdateUserId": 0,
      "CreateChannelId": 0,
      "CreateBranchId": 0
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ListSalesByBranch - Şubeye Göre Satışları Listele

Şubeye göre satışları listeler.

Belirtilen şubede yapılan satışları listeler. Arşive taşınmış kayıtlar üzerinde çalışır.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ArchiveSalesIntegration/ListSalesByBranch</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ArchiveSalesIntegration/ListSalesByBranch</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>lastSaleId</td><td align="center">integer</td><td>Bu Id değerinden sonraki satışlar listelenir. İlk sayfa için 0 gönderilir.</td></tr><tr><td>saleCount</td><td align="center">integer</td><td>Listelenmesi istenen satış sayısı (en fazla 1000)</td></tr><tr><td>startDate</td><td align="center">date-time</td><td>Çekilecek satışların başlangıç zamanı</td></tr><tr><td>endDate</td><td align="center">date-time</td><td>Çekilecek satışların bitiş zamanı</td></tr><tr><td>branchId</td><td align="center">integer</td><td>Şube Id değeri (ProductIntegration/ListMerchantBranches metodundan alınabilir)</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ArchiveSalesIntegration/ListSalesByBranch?lastSaleId={lastSaleId}&saleCount={saleCount}&startDate={startDate}&endDate={endDate}&branchId={branchId}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/responsesale">ResponseSale</a>></td><td>Sonuç listesi. Alanları için bkz. ResponseSale</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için ResponseSale modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "Id": 0,
      "EventId": 0,
      "OrganizationId": 0,
      "Deleted": false,
      "CreateDate": "2026-01-15T10:30:00Z",
      "UpdateDate": "2026-01-15T10:30:00Z",
      "CreateUserId": 0,
      "UpdateUserId": 0,
      "CreateChannelId": 0,
      "CreateBranchId": 0
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ListSalesByCreateDate - Oluşturulma Tarihine Göre Satışları Listele

Oluşturulma tarihine göre satışları listeler.

Satışın oluşturulma zamanına göre listeleme yapar; satış tarihi yerine kayıt zamanı esas alınır. Arşive taşınmış kayıtlar üzerinde çalışır.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ArchiveSalesIntegration/ListSalesByCreateDate</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ArchiveSalesIntegration/ListSalesByCreateDate</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>lastSaleId</td><td align="center">integer</td><td>Bu Id değerinden sonraki satışlar listelenir. İlk sayfa için 0 gönderilir.</td></tr><tr><td>saleCount</td><td align="center">integer</td><td>Listelenmesi istenen satış sayısı (en fazla 1000)</td></tr><tr><td>startDate</td><td align="center">date-time</td><td>Çekilecek satışların kayıt oluşturma başlangıç zamanı</td></tr><tr><td>endDate</td><td align="center">date-time</td><td>Çekilecek satışların kayıt oluşturma bitiş zamanı</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ArchiveSalesIntegration/ListSalesByCreateDate?lastSaleId={lastSaleId}&saleCount={saleCount}&startDate={startDate}&endDate={endDate}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/responsesale">ResponseSale</a>></td><td>Sonuç listesi. Alanları için bkz. ResponseSale</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için ResponseSale modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "Id": 0,
      "EventId": 0,
      "OrganizationId": 0,
      "Deleted": false,
      "CreateDate": "2026-01-15T10:30:00Z",
      "UpdateDate": "2026-01-15T10:30:00Z",
      "CreateUserId": 0,
      "UpdateUserId": 0,
      "CreateChannelId": 0,
      "CreateBranchId": 0
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ListSalesWithPayments - Satışları Ödemeleriyle Listele

Satışları ödeme bilgileriyle listeler.

Satışları, üzerlerinde alınan ödeme kayıtlarıyla birlikte listeler. Arşive taşınmış kayıtlar üzerinde çalışır.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ArchiveSalesIntegration/ListSalesWithPayments</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ArchiveSalesIntegration/ListSalesWithPayments</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>lastSaleId</td><td align="center">integer</td><td>Bu Id değerinden sonraki satışlar listelenir. İlk sayfa için 0 gönderilir.</td></tr><tr><td>saleCount</td><td align="center">integer</td><td>Listelenmesi istenen satış sayısı (en fazla 1000)</td></tr><tr><td>startDate</td><td align="center">date-time</td><td>Çekilecek satışların başlangıç zamanı</td></tr><tr><td>endDate</td><td align="center">date-time</td><td>Çekilecek satışların bitiş zamanı</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ArchiveSalesIntegration/ListSalesWithPayments?lastSaleId={lastSaleId}&saleCount={saleCount}&startDate={startDate}&endDate={endDate}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/responsesale">ResponseSale</a>></td><td>Sonuç listesi. Alanları için bkz. ResponseSale</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için ResponseSale modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "Id": 0,
      "EventId": 0,
      "OrganizationId": 0,
      "Deleted": false,
      "CreateDate": "2026-01-15T10:30:00Z",
      "UpdateDate": "2026-01-15T10:30:00Z",
      "CreateUserId": 0,
      "UpdateUserId": 0,
      "CreateChannelId": 0,
      "CreateBranchId": 0
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ListSalesWithPaymentsByBranch - Şubeye Göre Satışları Ödemeleriyle Listele

Şubeye göre satışları ödeme bilgileriyle listeler.

Belirtilen şubedeki satışları ödeme kayıtlarıyla birlikte listeler. Arşive taşınmış kayıtlar üzerinde çalışır.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ArchiveSalesIntegration/ListSalesWithPaymentsByBranch</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ArchiveSalesIntegration/ListSalesWithPaymentsByBranch</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>branchId</td><td align="center">integer</td><td>Şube Id değeri (ProductIntegration/ListMerchantBranches metodundan alınabilir)</td></tr><tr><td>lastSaleId</td><td align="center">integer</td><td>Bu Id değerinden sonraki satışlar listelenir. İlk sayfa için 0 gönderilir.</td></tr><tr><td>saleCount</td><td align="center">integer</td><td>Listelenmesi istenen satış sayısı (en fazla 1000)</td></tr><tr><td>startDate</td><td align="center">date-time</td><td>Çekilecek satışların başlangıç zamanı</td></tr><tr><td>endDate</td><td align="center">date-time</td><td>Çekilecek satışların bitiş zamanı</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ArchiveSalesIntegration/ListSalesWithPaymentsByBranch?branchId={branchId}&lastSaleId={lastSaleId}&saleCount={saleCount}&startDate={startDate}&endDate={endDate}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/responsesale">ResponseSale</a>></td><td>Sonuç listesi. Alanları için bkz. ResponseSale</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için ResponseSale modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "Id": 0,
      "EventId": 0,
      "OrganizationId": 0,
      "Deleted": false,
      "CreateDate": "2026-01-15T10:30:00Z",
      "UpdateDate": "2026-01-15T10:30:00Z",
      "CreateUserId": 0,
      "UpdateUserId": 0,
      "CreateChannelId": 0,
      "CreateBranchId": 0
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ListSalesWithPaymentsBySaleDate - Satış Tarihine Göre Satışları Ödemeleriyle Listele

Satış tarihine göre satışları ödeme bilgileriyle listeler.

Satış tarihine göre filtrelenen satışları ödeme kayıtlarıyla birlikte listeler. Arşive taşınmış kayıtlar üzerinde çalışır.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ArchiveSalesIntegration/ListSalesWithPaymentsBySaleDate</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ArchiveSalesIntegration/ListSalesWithPaymentsBySaleDate</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>lastSaleId</td><td align="center">integer</td><td>Bu Id değerinden sonraki satışlar listelenir. İlk sayfa için 0 gönderilir.</td></tr><tr><td>saleCount</td><td align="center">integer</td><td>Listelenmesi istenen satış sayısı (en fazla 1000)</td></tr><tr><td>startDate</td><td align="center">date-time</td><td>Çekilecek satışların satış tarihi başlangıç zamanı</td></tr><tr><td>endDate</td><td align="center">date-time</td><td>Çekilecek satışların satış tarihi bitiş zamanı</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ArchiveSalesIntegration/ListSalesWithPaymentsBySaleDate?lastSaleId={lastSaleId}&saleCount={saleCount}&startDate={startDate}&endDate={endDate}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/responsesale">ResponseSale</a>></td><td>Sonuç listesi. Alanları için bkz. ResponseSale</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için ResponseSale modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "Id": 0,
      "EventId": 0,
      "OrganizationId": 0,
      "Deleted": false,
      "CreateDate": "2026-01-15T10:30:00Z",
      "UpdateDate": "2026-01-15T10:30:00Z",
      "CreateUserId": 0,
      "UpdateUserId": 0,
      "CreateChannelId": 0,
      "CreateBranchId": 0
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ListSalesWithPaymentsByTerminal - Terminale Göre Satışları Ödemeleriyle Listele

Terminale göre satışları ödeme bilgileriyle listeler.

Belirtilen terminaldeki satışları ödeme kayıtlarıyla birlikte listeler. Arşive taşınmış kayıtlar üzerinde çalışır.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ArchiveSalesIntegration/ListSalesWithPaymentsByTerminal</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ArchiveSalesIntegration/ListSalesWithPaymentsByTerminal</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>terminalId</td><td align="center">integer</td><td>Terminal Id değeri (ListTerminals veya ListTerminalUpdateInfo metodlarından alınabilir)</td></tr><tr><td>lastSaleId</td><td align="center">integer</td><td>Bu Id değerinden sonraki satışlar listelenir. İlk sayfa için 0 gönderilir.</td></tr><tr><td>saleCount</td><td align="center">integer</td><td>Listelenmesi istenen satış sayısı (en fazla 1000)</td></tr><tr><td>startDate</td><td align="center">date-time</td><td>Çekilecek satışların başlangıç zamanı</td></tr><tr><td>endDate</td><td align="center">date-time</td><td>Çekilecek satışların bitiş zamanı</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ArchiveSalesIntegration/ListSalesWithPaymentsByTerminal?terminalId={terminalId}&lastSaleId={lastSaleId}&saleCount={saleCount}&startDate={startDate}&endDate={endDate}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/responsesale">ResponseSale</a>></td><td>Sonuç listesi. Alanları için bkz. ResponseSale</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için ResponseSale modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "Id": 0,
      "EventId": 0,
      "OrganizationId": 0,
      "Deleted": false,
      "CreateDate": "2026-01-15T10:30:00Z",
      "UpdateDate": "2026-01-15T10:30:00Z",
      "CreateUserId": 0,
      "UpdateUserId": 0,
      "CreateChannelId": 0,
      "CreateBranchId": 0
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ProductIntegration - Ürün Servisleri

Ürün, kategori, özellik, görsel ve stok kayıtlarının yüklendiği ve sorgulandığı servisler.

Ürün kataloğunun PavoPay tarafına aktarılması ve sorgulanması için kullanılan servislerdir.

Tüm çağrılar [kimlik doğrulama](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani) bölümünde anlatılan token ile yapılır.

***

## Servisler

<table><thead><tr><th width="300">Servis</th><th width="100" align="center">Method</th><th>Açıklama</th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/productintegration/addproductstocktransaction">AddProductStockTransaction - Ürün Stok Hareketi Ekle</a></td><td align="center"><code>POST</code></td><td>Ürün stok hareketi ekler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/productintegration/deleteallproductimages">DeleteAllProductImages - Ürün Görsellerini Sil</a></td><td align="center"><code>POST</code></td><td>Ürünün tüm görsellerini siler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/productintegration/listmerchantbranches">ListMerchantBranches - Şubeleri Listele</a></td><td align="center"><code>GET</code></td><td>Mükellefin şubelerini listeler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/productintegration/listpagedproducts">ListPagedProducts - Ürünleri Sayfalı Listele</a></td><td align="center"><code>GET</code></td><td>Ürünleri sayfalı olarak listeler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/productintegration/listproductimages">ListProductImages - Ürün Görsellerini Listele</a></td><td align="center"><code>GET</code></td><td>Ürün görsellerini listeler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/productintegration/uploadcategory">UploadCategory - Kategori Yükle</a></td><td align="center"><code>POST</code></td><td>Ürün kategorilerini yükler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/productintegration/uploadimage">UploadImage - Ürün Görseli Yükle</a></td><td align="center"><code>POST</code></td><td>Ürün görseli yükler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/productintegration/uploadproductstock">UploadProductStock - Ürün Stok Bilgisi Yükle</a></td><td align="center"><code>POST</code></td><td>Ürün stok bilgisini yükler.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/productintegration/uploadproperty">UploadProperty - Ürün Özelliği Yükle</a></td><td align="center"><code>POST</code></td><td>Ürün özellik tanımlarını yükler.</td></tr></tbody></table>


# AddProductStockTransaction - Ürün Stok Hareketi Ekle

Ürün stok hareketi ekler.

Ürünler için giriş/çıkış stok hareketi kaydeder.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>POST</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ProductIntegration/AddProductStockTransaction</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ProductIntegration/AddProductStockTransaction</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Content-Type: application/json
Authorization: Bearer {AccessToken}
```

#### Body Parametreleri

İstek gövdesi **StockTransaction listesidir**; tek çağrıda birden fazla kayıt gönderilebilir.

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>ProductReference</td><td align="center">string</td><td>Ürün Referans Değeri</td></tr><tr><td>WarehouseName</td><td align="center">string</td><td>Depo Adı</td></tr><tr><td>IncomingAmount</td><td align="center">double</td><td>Gelen Miktart</td></tr><tr><td>OutgoingAmount</td><td align="center">double</td><td>Çıkan Miktar</td></tr><tr><td>PriceAmount</td><td align="center">double</td><td>Fiyat Tutarı</td></tr><tr><td>Direction</td><td align="center">string</td><td>Yön</td></tr><tr><td>Description</td><td align="center">string</td><td>Açıklama</td></tr></tbody></table>

#### Request Örneği

```json
[
  {
    "ProductReference": "TSH10",
    "WarehouseName": "test",
    "IncomingAmount": 10,
    "OutgoingAmount": 5,
    "PriceAmount": 100,
    "Direction": "I",
    "Description": "string"
  }
]
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr></tbody></table>

#### Başarılı Response Örneği

```json
{
  "Success": true,
  "Message": null
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi."
}
```


# DeleteAllProductImages - Ürün Görsellerini Sil

Ürünün tüm görsellerini siler.

Verilen ürüne ait yüklenmiş görsellerin tamamını siler.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>POST</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ProductIntegration/DeleteAllProductImages</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ProductIntegration/DeleteAllProductImages</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Content-Type: application/json
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>productReference</td><td align="center">string</td><td>Ürün referans değeri</td></tr></tbody></table>

#### Request Örneği

```http
POST /api/ProductIntegration/DeleteAllProductImages?productReference={productReference}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr></tbody></table>

#### Başarılı Response Örneği

```json
{
  "Success": true,
  "Message": null
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi."
}
```


# GetProduct - Ürün Getir

Referans değeri verilen tek bir ürünün bilgilerini döner.

Referans değeri verilen tek bir ürünün bilgilerini döner.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ProductIntegration/GetProduct</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ProductIntegration/GetProduct</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="206">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>productReference</td><td align="center">string</td><td>Ürün referans değeri. Ürün yüklenirken gönderilen <code>Reference</code> alanıdır.</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ProductIntegration/GetProduct?productReference=TSH-10
```

***

## Response

<table><thead><tr><th width="206">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">object</td><td>Ürün bilgisi. Alanları için bkz. <a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/productintegration/uploadproduct">UploadProduct</a> → Body Parametreleri</td></tr></tbody></table>

#### Başarılı Response Örneği

```json
{
  "Success": true,
  "Message": null,
  "Data": {
    "ProductId": 184203,
    "Reference": "TSH-10",
    "Name": "Tshirt10",
    "Category": "Tekstil",
    "TaxGroupName": "KDV%20",
    "UnitName": "Adet",
    "StandardCodeName": "",
    "Barcode": "8691234567890",
    "StockReference": "STK-TSH-10",
    "ShortCodeName": "T10",
    "IsGeneric": false,
    "IsDeleted": false,
    "HideDualDisplay": true,
    "Price": {
      "Amount": 10,
      "StartDate": "2024-03-15T09:25:51.268Z",
      "EndDate": "2024-03-30T09:25:51.268Z",
      "PaymentTypePrices": [
        {
          "PaymentType": "CashPayment",
          "Amount": 10
        }
      ],
      "BranchName": ""
    },
    "Prices": [],
    "Properties": []
  }
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "Ürün bulunamadı.",
  "Data": null
}
```


# ListMerchantBranches - Şubeleri Listele

Mükellefin şubelerini listeler.

Şube bazlı sorgularda kullanılacak şube Id değerlerini döner.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ProductIntegration/ListMerchantBranches</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ProductIntegration/ListMerchantBranches</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/merchantbranch">MerchantBranch</a>></td><td>Sonuç listesi. Alanları için bkz. MerchantBranch</td></tr></tbody></table>

#### Başarılı Response Örneği

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "BranchId": 0,
      "BranchName": "string",
      "Description": "string"
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ListPagedProducts - Ürünleri Sayfalı Listele

Ürünleri sayfalı olarak listeler.

Çok sayıda ürün bulunan kataloglarda ürünleri sayfa sayfa döner.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ProductIntegration/ListPagedProducts</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ProductIntegration/ListPagedProducts</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>lastProductId</td><td align="center">integer</td><td>Bu Id değerinden sonraki ürünler listelenir. İlk sayfa için 0 gönderilir.</td></tr><tr><td>productCount</td><td align="center">integer</td><td>Listelenmesi istenen ürün sayısı (en fazla 100; 0 veya 100'den büyük değerlerde 100 kabul edilir)</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ProductIntegration/ListPagedProducts?lastProductId={lastProductId}&productCount={productCount}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/product">Product</a>></td><td>Sonuç listesi. Alanları için bkz. Product</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için Product modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "ProductId": 0,
      "Reference": "string",
      "Name": "string",
      "Category": "string",
      "TaxGroupName": "string",
      "UnitName": "string",
      "StandardCodeName": "string",
      "Barcode": "string",
      "StockReference": "string",
      "ShortCodeName": "string"
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ListProductImages - Ürün Görsellerini Listele

Ürün görsellerini listeler.

Verilen ürüne ait yüklenmiş görselleri döner.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ProductIntegration/ListProductImages</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ProductIntegration/ListProductImages</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>productReference</td><td align="center">string</td><td>Ürün referans değeri</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/ProductIntegration/ListProductImages?productReference={productReference}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/productimage">ProductImage</a>></td><td>Sonuç listesi. Alanları için bkz. ProductImage</td></tr></tbody></table>

#### Başarılı Response Örneği

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "Reference": "string",
      "Data": "string",
      "Extension": "string"
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# ListProducts - Ürünleri Listele

Mükellefe tanımlı ürünlerin tamamını listeler.

Token'ın ait olduğu mükellefe tanımlı ürünlerin tamamını döner.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ProductIntegration/ListProducts</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ProductIntegration/ListProducts</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

{% hint style="info" %}
Bu servis parametre almaz. Çok sayıda ürün bulunan kataloglarda sayfalı sonuç için `ListPagedProducts` servisi kullanılır.
{% endhint %}

***

## Response

<table><thead><tr><th width="206">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array</td><td>Ürün listesi. Alanları için bkz. <a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/productintegration/uploadproduct">UploadProduct</a> → Body Parametreleri</td></tr></tbody></table>

#### Başarılı Response Örneği

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "ProductId": 184203,
      "Reference": "TSH-10",
      "Name": "Tshirt10",
      "Category": "Tekstil",
      "TaxGroupName": "KDV%20",
      "UnitName": "Adet",
      "StandardCodeName": "",
      "Barcode": "8691234567890",
      "StockReference": "STK-TSH-10",
      "ShortCodeName": "T10",
      "IsGeneric": false,
      "IsDeleted": false,
      "HideDualDisplay": true,
      "Price": {
        "Amount": 10,
        "StartDate": "2024-03-15T09:25:51.268Z",
        "EndDate": "2024-03-30T09:25:51.268Z",
        "PaymentTypePrices": [
          {
            "PaymentType": "CashPayment",
            "Amount": 10
          }
        ],
        "BranchName": ""
      },
      "Prices": [],
      "Properties": []
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "Yetkisiz erişim.",
  "Data": null
}
```

***

## İşlem Sonrası

{% hint style="info" %}
Tanımlı ürün bulunmadığında `Success: true` ve boş `Data` listesi döner. Token süresi dolmuşsa istek reddedilir; yenileme için bkz. [RefreshToken](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/refreshtoken).
{% endhint %}


# UploadCategory - Kategori Yükle

Ürün kategorilerini yükler.

Kategori kayıtlarını toplu olarak yükler veya günceller.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>POST</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ProductIntegration/UploadCategory</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ProductIntegration/UploadCategory</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Content-Type: application/json
Authorization: Bearer {AccessToken}
```

#### Body Parametreleri

İstek gövdesi **Category listesidir**; tek çağrıda birden fazla kayıt gönderilebilir.

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Reference</td><td align="center">string</td><td>Product Referans Değeri</td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>ParentReference</td><td align="center">string</td><td></td></tr><tr><td>TaxGroupName</td><td align="center">string</td><td>Vergi Grubu Adı BKNZ. Referans Bilgiler TaxGroupName</td></tr><tr><td>MainDocumentType</td><td align="center">string</td><td>Ana Döküman Tipi Adı</td></tr><tr><td>Description</td><td align="center">string</td><td>Açıklama</td></tr><tr><td>IsDeleted</td><td align="center">bool</td><td>Silinecek mi?</td></tr><tr><td>Properties</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/propertyvalue">PropertyValue</a>></td><td></td></tr></tbody></table>

#### Request Örneği

```json
[
  {
    "Reference": "",
    "Name": "İçecek",
    "ParentReference": "",
    "TaxGroupName": "",
    "MainDocumentType": "EInvoice",
    "Description": "Test",
    "IsDeleted": false,
    "Properties": []
  }
]
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr></tbody></table>

#### Başarılı Response Örneği

```json
{
  "Success": true,
  "Message": null
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi."
}
```


# UploadImage - Ürün Görseli Yükle

Ürün görseli yükler.

Ürüne ait görseli Base64 içerik olarak yükler.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>POST</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ProductIntegration/UploadImage</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ProductIntegration/UploadImage</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Content-Type: application/json
Authorization: Bearer {AccessToken}
```

#### Body Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Reference</td><td align="center">string</td><td>Product Referans Değeri</td></tr><tr><td>Data</td><td align="center">string</td><td></td></tr><tr><td>Extension</td><td align="center">string</td><td>Resim Uzantısı</td></tr></tbody></table>

#### Request Örneği

```json
{
  "Reference": "TSH10",
  "Data": "base64Format",
  "Extension": "jpg"
}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr></tbody></table>

#### Başarılı Response Örneği

```json
{
  "Success": true,
  "Message": null
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi."
}
```


# UploadProduct - Ürün Yükle

Ürün kayıtlarını toplu olarak yükler veya günceller.

Ürün kataloğunu PavoPay tarafına aktarır. İstek gövdesi **ürün listesidir**; tek çağrıda birden fazla ürün gönderilebilir. Aynı `Reference` değeriyle tekrar gönderilen ürün güncellenir.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>POST</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ProductIntegration/UploadProduct</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ProductIntegration/UploadProduct</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Content-Type: application/json
Authorization: Bearer {AccessToken}
```

#### Body Parametreleri

<table><thead><tr><th width="206">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Reference</td><td align="center">string</td><td>Ürün referans değeri. Güncellemede eşleştirme bu alanla yapılır.</td></tr><tr><td>Name</td><td align="center">string</td><td>Ürün adı.</td></tr><tr><td>Category</td><td align="center">string</td><td>Kategori adı.</td></tr><tr><td>TaxGroupName</td><td align="center">string</td><td>Vergi grubu adı. Bkz. Referans Bilgiler → TaxGroupName</td></tr><tr><td>UnitName</td><td align="center">string</td><td>Birim adı. Bkz. Referans Bilgiler → ProductUnitNames</td></tr><tr><td>StandardCodeName</td><td align="center">string</td><td>Ürün standart kod değeri.</td></tr><tr><td>Barcode</td><td align="center">string</td><td>Barkod.</td></tr><tr><td>StockReference</td><td align="center">string</td><td>Stok referans değeri.</td></tr><tr><td>ShortCodeName</td><td align="center">string</td><td>Ürün kısa kod değeri.</td></tr><tr><td>IsGeneric</td><td align="center">bool</td><td>Kısım (generic) ürün mü.</td></tr><tr><td>IsDeleted</td><td align="center">bool</td><td>Ürün silinecek mi.</td></tr><tr><td>HideDualDisplay</td><td align="center">bool</td><td>Çift ekranda gizlensin mi.</td></tr><tr><td>Price</td><td align="center">object</td><td>Ürünün tek fiyat bilgisi.</td></tr><tr><td>Prices</td><td align="center">array</td><td>Liste şeklinde ürün fiyatları.</td></tr><tr><td>Properties</td><td align="center">array</td><td>Ürün özellikleri.</td></tr><tr><td>ProductId</td><td align="center">integer</td><td>Ürün Id değeri.</td></tr></tbody></table>

**Price / Prices**

<table><thead><tr><th width="206">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Amount</td><td align="center">double</td><td>Tutar.</td></tr><tr><td>StartDate</td><td align="center">date-time</td><td>Fiyatın geçerlilik başlangıcı.</td></tr><tr><td>EndDate</td><td align="center">date-time</td><td>Fiyatın geçerlilik bitişi.</td></tr><tr><td>BranchName</td><td align="center">string</td><td>Şube adı. Şubeye özel fiyat için kullanılır.</td></tr><tr><td>PaymentTypePrices</td><td align="center">array</td><td>Ödeme tipine özel fiyatlar.</td></tr></tbody></table>

**PaymentTypePrices**

<table><thead><tr><th width="206">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>PaymentType</td><td align="center">string</td><td>Ödeme tipi (ör. <code>CashPayment</code>).</td></tr><tr><td>Amount</td><td align="center">double</td><td>Bu ödeme tipi için geçerli tutar.</td></tr></tbody></table>

#### Request Örneği

```json
[
  {
    "Reference": "",
    "Name": "Tshirt10",
    "Category": "",
    "TaxGroupName": "KDV%20",
    "UnitName": "Adet",
    "StandardCodeName": "",
    "Barcode": "",
    "StockReference": "",
    "ShortCodeName": "T10",
    "IsGeneric": false,
    "IsDeleted": false,
    "HideDualDisplay": true,
    "Prices": [
      {
        "Amount": 10,
        "StartDate": "2024-03-15T09:25:51.268Z",
        "EndDate": "2024-03-30T09:25:51.268Z",
        "PaymentTypePrices": [
          {
            "PaymentType": "CashPayment",
            "Amount": 10
          }
        ],
        "BranchName": ""
      }
    ],
    "Properties": [],
    "Price": {
      "Amount": 10,
      "StartDate": "2024-03-15T09:25:51.268Z",
      "EndDate": "2024-03-30T09:25:51.268Z",
      "PaymentTypePrices": [
        {
          "PaymentType": "CashPayment",
          "Amount": 10
        }
      ],
      "BranchName": ""
    }
  }
]
```

***

## Response

<table><thead><tr><th width="206">Anahtar</th><th width="120" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr></tbody></table>

#### Başarılı Response Örneği

```json
{
  "Success": true,
  "Message": null
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "Ürün bilgileri doğrulanamadı."
}
```


# UploadProductStock - Ürün Stok Bilgisi Yükle

Ürün stok bilgisini yükler.

Ürünlerin mevcut stok miktarlarını yükler.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>POST</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ProductIntegration/UploadProductStock</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ProductIntegration/UploadProductStock</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Content-Type: application/json
Authorization: Bearer {AccessToken}
```

#### Body Parametreleri

İstek gövdesi **Stock listesidir**; tek çağrıda birden fazla kayıt gönderilebilir.

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>ProductReference</td><td align="center">string</td><td>Ürün Referans Değeri</td></tr><tr><td>AmountOfStock</td><td align="center">double</td><td>Stok Miktarı</td></tr><tr><td>MinStockAlert</td><td align="center">double</td><td>Minimum Stok Alarm</td></tr><tr><td>CriticalStock</td><td align="center">double</td><td>Krtik Stok</td></tr><tr><td>WarehouseName</td><td align="center">string</td><td>Depo Adı</td></tr><tr><td>IsDeleted</td><td align="center">bool</td><td>Silinecek mi?</td></tr></tbody></table>

#### Request Örneği

```json
[
  {
    "ProductReference": "TSH10",
    "AmountOfStock": 10,
    "MinStockAlert": 5,
    "CriticalStock": 2,
    "WarehouseName": "test",
    "IsDeleted": false
  }
]
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr></tbody></table>

#### Başarılı Response Örneği

```json
{
  "Success": true,
  "Message": null
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi."
}
```


# UploadProperty - Ürün Özelliği Yükle

Ürün özellik tanımlarını yükler.

Ürünlere atanabilecek özellik tanımlarını yükler.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>POST</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/ProductIntegration/UploadProperty</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/ProductIntegration/UploadProperty</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Content-Type: application/json
Authorization: Bearer {AccessToken}
```

#### Body Parametreleri

İstek gövdesi **PropertyDefinition listesidir**; tek çağrıda birden fazla kayıt gönderilebilir.

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Reference</td><td align="center">string</td><td>Product Referans Değeri</td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>Type</td><td align="center">string</td><td>Property Definition Type BKNZ. Referans Bilgiler ProductPropertyDefinitions</td></tr><tr><td>Description</td><td align="center">string</td><td>Açıklama</td></tr></tbody></table>

#### Request Örneği

```json
[
  {
    "Reference": "string",
    "Name": "test",
    "Type": "T",
    "Description": "test"
  }
]
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr></tbody></table>

#### Başarılı Response Örneği

```json
{
  "Success": true,
  "Message": null
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi."
}
```


# CustomerIntegration - Müşteri Servisleri

Müşteri (cari) kayıtlarının yüklendiği ve mükellef bilgisinin sorgulandığı servisler.

Müşteri kayıtlarını toplu olarak yüklemek ve VKN/TCKN ile mükellef bilgisi sorgulamak için kullanılan servislerdir.

Tüm çağrılar [kimlik doğrulama](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani) bölümünde anlatılan token ile yapılır.

***

## Servisler

<table><thead><tr><th width="300">Servis</th><th width="100" align="center">Method</th><th>Açıklama</th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/customerintegration/getcustomerinformation">GetCustomerInformation - Müşteri Bilgisini Getir</a></td><td align="center"><code>GET</code></td><td>VKN/TCKN ile mükellef bilgisi sorgular.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/customerintegration/uploadcustomer">UploadCustomer - Müşteri Yükle</a></td><td align="center"><code>POST</code></td><td>Müşteri (cari) kayıtlarını yükler.</td></tr></tbody></table>


# GetCustomerInformation - Müşteri Bilgisini Getir

VKN/TCKN ile mükellef bilgisi sorgular.

Vergi numarası ya da TCKN ile müşterinin mükellefiyet bilgilerini döner.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>GET</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/CustomerIntegration/GetCustomerInformation</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/CustomerIntegration/GetCustomerInformation</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Authorization: Bearer {AccessToken}
```

#### Query Parametreleri

<table><thead><tr><th width="236">Anahtar</th><th width="130" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>taxNumber</td><td align="center">string</td><td>Sorgulanacak VKN (10 hane) veya TCKN (11 hane)</td></tr></tbody></table>

#### Request Örneği

```http
GET /api/CustomerIntegration/GetCustomerInformation?taxNumber={taxNumber}
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/merchantinforesponse">MerchantInfoResponse</a></td><td>Sonuç kaydı. Alanları için bkz. MerchantInfoResponse</td></tr></tbody></table>

#### Başarılı Response Örneği

{% hint style="info" %}
Aşağıdaki örnek **kısaltılmıştır**; `Data` içindeki alanların tamamı için MerchantInfoResponse modeline bakın.
{% endhint %}

```json
{
  "Success": true,
  "Message": null,
  "Data": {
    "durum": {
      "durumKodu": "string",
      "durumKodAciklamasi": "string",
      "hataDetayBilgisi": "string",
      "sonuc": false
    },
    "vkn": "string",
    "tckn": "string",
    "ad": "string",
    "soyad": "string",
    "babaAdi": "string",
    "vergiDairesiAdi": "string",
    "vergiDairesiKodu": "string",
    "sirketinTuru": "string",
    "faalTerkDurumu": "string"
  }
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# UploadCustomer - Müşteri Yükle

Müşteri (cari) kayıtlarını yükler.

Müşteri kayıtlarını toplu olarak yükler veya günceller.

***

## Endpoint Bilgisi

<table><thead><tr><th width="162">Özellik</th><th>Değer</th></tr></thead><tbody><tr><td><strong>Method</strong></td><td><code>POST</code></td></tr><tr><td><strong>Path</strong></td><td><code>/api/CustomerIntegration/UploadCustomer</code></td></tr><tr><td><strong>Demo Ortam</strong></td><td><code>https://overpaywsdemo.overtech.com.tr/api/CustomerIntegration/UploadCustomer</code></td></tr></tbody></table>

***

## Request

#### Headers

```http
Content-Type: application/json
Authorization: Bearer {AccessToken}
```

#### Body Parametreleri

İstek gövdesi **CustomerWsUpload listesidir**; tek çağrıda birden fazla kayıt gönderilebilir.

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>AccountType</td><td align="center">integer</td><td>Cari hesap tipi (zorunlu). 1: Müşteri, 2: Tedarikçi, 3: Müşteri-Tedarikçi</td></tr><tr><td>CustomerType</td><td align="center">integer</td><td>Müşteri tipi (zorunlu). 1: Bireysel, 2: Kurumsal, 3: Kamu</td></tr><tr><td>FirstName</td><td align="center">string</td><td>Ad. Bireysel müşteride zorunlu, kurumsal müşteride boş gönderilmelidir</td></tr><tr><td>FamilyName</td><td align="center">string</td><td>Soyad. Bireysel müşteride zorunlu, kurumsal müşteride boş gönderilmelidir</td></tr><tr><td>CustomerName</td><td align="center">string</td><td>Firma adı. Kurumsal müşteride zorunlu, bireysel müşteride boş gönderilmelidir</td></tr><tr><td>InvoiceTitle</td><td align="center">string</td><td>Fatura unvanı (zorunlu)</td></tr><tr><td>TaxOffice</td><td align="center">string</td><td>Vergi dairesi adı. Sistemde tanımlı ad ile birebir eşleşmelidir; kurumsal müşteride zorunludur</td></tr><tr><td>TaxNumber</td><td align="center">string</td><td>Bireysel müşteride 11 haneli TCKN, kurumsal müşteride 10 haneli VKN (zorunlu). Mevcut kayıt eşleştirmesi bu alana göre yapılır</td></tr><tr><td>Segment</td><td align="center">string</td><td>Müşteri segmenti adı. Gönderilirse sistemde tanımlı olmalıdır</td></tr><tr><td>IsActive</td><td align="center">bool</td><td>Müşterinin aktif olup olmadığı</td></tr><tr><td>Country</td><td align="center">string</td><td>Ülke adı (kayıtlar Türkiye olarak oluşturulur)</td></tr><tr><td>City</td><td align="center">string</td><td>İl adı</td></tr><tr><td>District</td><td align="center">string</td><td>İlçe adı</td></tr><tr><td>Neighborhood</td><td align="center">string</td><td>Mahalle adı</td></tr><tr><td>Address</td><td align="center">string</td><td>Adres</td></tr><tr><td>InvoiceEMail</td><td align="center">string</td><td>Fatura e-posta adresi (zorunlu)</td></tr><tr><td>InvoiceMobilePhone</td><td align="center">string</td><td>Fatura cep telefonu, 10 veya 11 hane (zorunlu)</td></tr></tbody></table>

#### Request Örneği

```json
[
  {
    "AccountType": 1,
    "CustomerType": 2,
    "FirstName": null,
    "FamilyName": null,
    "CustomerName": "Örnek Gıda Ltd. Şti.",
    "InvoiceTitle": "Örnek Gıda Ltd. Şti.",
    "TaxOffice": "Şişli",
    "TaxNumber": "1234567890",
    "Segment": null,
    "IsActive": true,
    "Country": "Türkiye",
    "City": "İstanbul",
    "District": "Şişli",
    "Neighborhood": "Esentepe",
    "Address": "Kore Şehitleri Cd. No: 8/1",
    "InvoiceEMail": "fatura@ornekgida.com.tr",
    "InvoiceMobilePhone": "5321234567"
  },
  {
    "AccountType": 1,
    "CustomerType": 1,
    "FirstName": "Ayşe",
    "FamilyName": "Yılmaz",
    "CustomerName": null,
    "InvoiceTitle": "Ayşe Yılmaz",
    "TaxOffice": null,
    "TaxNumber": "1234567890",
    "Segment": null,
    "IsActive": true,
    "Country": "Türkiye",
    "City": "Ankara",
    "District": "Çankaya",
    "Neighborhood": "Kızılay",
    "Address": "Atatürk Blv. No: 1",
    "InvoiceEMail": "ayse.yilmaz@example.com",
    "InvoiceMobilePhone": "5301234567"
  }
]
```

***

## Response

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Success</td><td align="center">bool</td><td>İşlemin başarılı olup olmadığı.</td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem mesajı. Hata durumunda sebebi içerir.</td></tr><tr><td>Data</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/customeruploadresponse">CustomerUploadResponse</a>></td><td>Sonuç listesi. Alanları için bkz. CustomerUploadResponse</td></tr></tbody></table>

#### Başarılı Response Örneği

```json
{
  "Success": true,
  "Message": null,
  "Data": [
    {
      "InvoiceTitle": "string",
      "TaxNumber": "string",
      "Status": false,
      "ValidationMessages": [
        "string"
      ]
    }
  ]
}
```

#### Başarısız Response Örneği

```json
{
  "Success": false,
  "Message": "İşlem gerçekleştirilemedi.",
  "Data": null
}
```


# Modeller

PavoPayWs servislerinin istek ve yanıtlarında kullanılan veri modelleri.

PavoPayWs servislerinin istek ve yanıtlarında kullanılan veri modelleridir.

***

<table><thead><tr><th width="300">Model</th><th>Açıklama</th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/adresbilgileri">AdresBilgileri</a></td><td>OverPay.Records.Merchant.AdresBilgileri</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/basecustomerparty">BaseCustomerParty</a></td><td>OverPay.Records.Customer.BaseCustomerParty</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/baseexternalpayment">BaseExternalPayment</a></td><td>OverPay.Records.Payment.BaseExternalPayment</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/batchpaymentsummary">BatchPaymentSummary</a></td><td>OverPay.ViewModels.Payment.BatchPaymentSummary</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/batchproductsummary">BatchProductSummary</a></td><td>OverPay.ViewModels.Payment.BatchProductSummary</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/batchvatsummary">BatchVatSummary</a></td><td>OverPay.ViewModels.Payment.BatchVatSummary</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/cashpayment">CashPayment</a></td><td>OverPay.ViewModels.Payment.CashPayment</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/category">Category</a></td><td>OverPay.Gateways.Integration.Models.Category</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/country">Country</a></td><td>OverBase.ViewModels.Contact.Country</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/customer">Customer</a></td><td>OverPay.ViewModels.Customer.Customer</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/customeraccounttype">CustomerAccountType</a></td><td>OverPay.ViewModels.Customer.CustomerAccountType</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/customerparty">CustomerParty</a></td><td>OverPay.ViewModels.Customer.CustomerParty</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/customersegment">CustomerSegment</a></td><td>OverPay.ViewModels.Customer.CustomerSegment</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/customertype">CustomerType</a></td><td>OverPay.ViewModels.Customer.CustomerType</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/customeruploadresponse">CustomerUploadResponse</a></td><td>OverPay.Records.Customer.CustomerUploadResponse</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/customerwsupload">CustomerWsUpload</a></td><td>OverPay.Records.Customer.CustomerWsUpload</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/documentcreatortype">DocumentCreatorType</a></td><td>OverPay.ViewModels.FinancialDocument.DocumentCreatorType</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/documentmodel">DocumentModel</a></td><td>OverPay.Records.FinancialDocument.DocumentModel</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/durum">Durum</a></td><td>OverPay.Records.Merchant.Durum</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/financialcurrency">FinancialCurrency</a></td><td>OverPay.ViewModels.FinancialDefinition.FinancialCurrency</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/financialdocument">FinancialDocument</a></td><td>OverPay.ViewModels.FinancialDocument.FinancialDocument</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/financialdocumentstatus">FinancialDocumentStatus</a></td><td>OverPay.ViewModels.FinancialDocument.FinancialDocumentStatus</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/financialdocumenttype">FinancialDocumentType</a></td><td>OverPay.ViewModels.FinancialDocument.FinancialDocumentType</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/integrationtype">IntegrationType</a></td><td>OverPay.ViewModels.ProjectManagement.IntegrationType</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/itemstatus">ItemStatus</a></td><td>OverPay.ViewModels.Sales.ItemStatus</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/mainfinancialdocumenttype">MainFinancialDocumentType</a></td><td>OverPay.ViewModels.FinancialDocument.MainFinancialDocumentType</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/medicalitemdatabase">MedicalItemDataBase</a></td><td>OverPay.Records.Sales.MedicalItemDataBase</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/merchantbranch">MerchantBranch</a></td><td>OverPay.Gateways.Integration.Models.MerchantBranch</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/merchantinforesponse">MerchantInfoResponse</a></td><td>OverPay.Records.Merchant.MerchantInfoResponse</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/nacefaaliyetkoduvetanimi">NACEFaaliyetKoduveTanimi</a></td><td>OverPay.Records.Merchant.NACEFaaliyetKoduveTanimi</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/onlinepayment">OnlinePayment</a></td><td>OverPay.ViewModels.Payment.OnlinePayment</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/operationtype">OperationType</a></td><td>OverPay.ViewModels.Payment.OperationType</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/payment">Payment</a></td><td>OverPay.ViewModels.Payment.Payment</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/payment">Payment</a></td><td>OverPay.Gateways.Integration.Models.ExternalSalesIntegration.Payment.Payment</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/paymentbatch">PaymentBatch</a></td><td>OverPay.ViewModels.Payment.PaymentBatch</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/paymentbatchstatus">PaymentBatchStatus</a></td><td>OverPay.ViewModels.Payment.PaymentBatchStatus</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/paymentmediator">PaymentMediator</a></td><td>OverPay.ViewModels.Payment.PaymentMediator</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/paymentparameters">PaymentParameters</a></td><td>OverPay.Core.Payment.PaymentParameters</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/paymentstatus">PaymentStatus</a></td><td>OverPay.ViewModels.Payment.PaymentStatus</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/paymenttype">PaymentType</a></td><td>OverPay.ViewModels.Payment.PaymentType</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/paymenttypeprice">PaymentTypePrice</a></td><td>OverPay.Gateways.Integration.Models.PaymentTypePrice</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/paymentwithonlinepayment">PaymentWithOnlinePayment</a></td><td>OverPay.Records.Payment.PaymentWithOnlinePayment</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/price">Price</a></td><td>OverPay.Gateways.Integration.Models.Price</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/product">Product</a></td><td>OverPay.Gateways.Integration.Models.Product</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/product">Product</a></td><td>OverPay.ViewModels.Product.Product</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/productimage">ProductImage</a></td><td>OverPay.Gateways.Integration.Models.ProductImage</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/productsku">ProductSku</a></td><td>OverPay.ViewModels.Product.ProductSku</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/productunit">ProductUnit</a></td><td>OverPay.ViewModels.Product.ProductUnit</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/propertydefinition">PropertyDefinition</a></td><td>OverPay.Gateways.Integration.Models.PropertyDefinition</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/propertyvalue">PropertyValue</a></td><td>OverPay.Gateways.Integration.Models.PropertyValue</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/responsesale">ResponseSale</a></td><td>OverPay.Gateways.Integration.Models.ExternalSalesIntegration.ResponseSale</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/sale">Sale</a></td><td>OverPay.ViewModels.Sales.Sale</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/sale">Sale</a></td><td>OverPay.Gateways.Integration.Models.ExternalSalesIntegration.Sale</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/saleitem">SaleItem</a></td><td>OverPay.ViewModels.Sales.SaleItem</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/saleitem">SaleItem</a></td><td>OverPay.Gateways.Integration.Models.ExternalSalesIntegration.SaleItem</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/saleitembase">SaleItemBase</a></td><td>OverPay.Records.Sales.SaleItemBase</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/salestatus">SaleStatus</a></td><td>OverPay.ViewModels.Sales.SaleStatus</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/saletype">SaleType</a></td><td>OverPay.ViewModels.Sales.SaleType</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/salesapplication">SalesApplication</a></td><td>OverPay.ViewModels.Sales.SalesApplication</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/stock">Stock</a></td><td>OverPay.Gateways.Integration.Models.Stock</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/stocktransaction">StockTransaction</a></td><td>OverPay.Gateways.Integration.Models.StockTransaction</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/taxoffice">TaxOffice</a></td><td>OverPay.ViewModels.Tax.TaxOffice</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/terminalsalereport">TerminalSaleReport</a></td><td>OverPay.Gateways.Integration.Models.ExternalSalesIntegration.TerminalSaleReport</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/terminaltype">TerminalType</a></td><td>OverPay.ViewModels.SalesTerminal.TerminalType</td></tr></tbody></table>


# AdresBilgileri

AdresBilgileri modelinin alanları.

`OverPay.Records.Merchant.AdresBilgileri` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>adresTipi</td><td align="center">string</td><td>Adres tipi</td></tr><tr><td>adresTipiAciklamasi</td><td align="center">string</td><td>Adres tipi açıklaması</td></tr><tr><td>mahalleSemt</td><td align="center">string</td><td>Mahalle/semt</td></tr><tr><td>koy</td><td align="center">string</td><td>Köy</td></tr><tr><td>caddeSokak</td><td align="center">string</td><td>Cadde/sokak</td></tr><tr><td>disKapiNo</td><td align="center">string</td><td>Dış kapı numarası</td></tr><tr><td>icKapiNo</td><td align="center">string</td><td>İç kapı numarası</td></tr><tr><td>beldeBucak</td><td align="center">string</td><td>Belde/bucak</td></tr><tr><td>ilceAdi</td><td align="center">string</td><td>İlçe adı</td></tr><tr><td>ilAdi</td><td align="center">string</td><td>İl adı</td></tr><tr><td>ilKodu</td><td align="center">string</td><td>İl kodu</td></tr><tr><td>ilceKodu</td><td align="center">string</td><td>İlçe kodu</td></tr></tbody></table>


# BaseCustomerParty

BaseCustomerParty modelinin alanları.

`OverPay.Records.Customer.BaseCustomerParty` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>PartyId</td><td align="center">integer</td><td></td></tr><tr><td>SaleId</td><td align="center">integer</td><td>Satış Id'si</td></tr><tr><td>CustomerTypeId</td><td align="center">integer</td><td></td></tr><tr><td>CustomerTypeName</td><td align="center">string</td><td>Müşteri tipi adı</td></tr><tr><td>CompanyName</td><td align="center">string</td><td></td></tr><tr><td>FirstName</td><td align="center">string</td><td></td></tr><tr><td>MiddleName</td><td align="center">string</td><td></td></tr><tr><td>FamilyName</td><td align="center">string</td><td></td></tr><tr><td>TaxNumber</td><td align="center">string</td><td></td></tr><tr><td>TaxOfficeName</td><td align="center">string</td><td>Vergi dairesi adı</td></tr><tr><td>Phone</td><td align="center">string</td><td></td></tr><tr><td>Email</td><td align="center">string</td><td>E-posta adresi</td></tr><tr><td>Country</td><td align="center">string</td><td></td></tr><tr><td>City</td><td align="center">string</td><td></td></tr><tr><td>District</td><td align="center">string</td><td></td></tr><tr><td>Neighborhood</td><td align="center">string</td><td></td></tr><tr><td>Address</td><td align="center">string</td><td></td></tr></tbody></table>


# BaseExternalPayment

BaseExternalPayment modelinin alanları.

`OverPay.Records.Payment.BaseExternalPayment` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Sale</td><td align="center">integer</td><td></td></tr><tr><td>Payment</td><td align="center">integer</td><td></td></tr><tr><td>AuthorizationCode</td><td align="center">string</td><td></td></tr><tr><td>ProviderMediatorId</td><td align="center">integer</td><td></td></tr><tr><td>PaymentMediator</td><td align="center">string</td><td></td></tr><tr><td>ProviderBrandId</td><td align="center">integer</td><td></td></tr><tr><td>ProviderBrand</td><td align="center">string</td><td></td></tr><tr><td>MaskedCardNo</td><td align="center">string</td><td>Maskelenmiş kart numarası</td></tr></tbody></table>


# BatchPaymentSummary

BatchPaymentSummary modelinin alanları.

`OverPay.ViewModels.Payment.BatchPaymentSummary` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>OrganizationId</td><td align="center">integer</td><td>İşlemi yapan Organizasyonun Id'si</td></tr><tr><td>EventId</td><td align="center">integer</td><td></td></tr><tr><td>PrivilegeId</td><td align="center">integer</td><td></td></tr><tr><td>PrivilegeFlags</td><td align="center">integer</td><td></td></tr><tr><td>Deleted</td><td align="center">bool</td><td>Silindi mi?</td></tr><tr><td>CreateDate</td><td align="center">date-time</td><td>İşlemin Oluşma Zamanı</td></tr><tr><td>UpdateDate</td><td align="center">date-time</td><td>İşlemin Güncellenme Zamanı</td></tr><tr><td>CreateUserId</td><td align="center">integer</td><td>Transaction'u Oluşturan User Id'si</td></tr><tr><td>UpdateUserId</td><td align="center">integer</td><td>Transaction'u Güncelleyen User Id'si</td></tr><tr><td>CreateChannelId</td><td align="center">integer</td><td>Oluşturulan Kanal Id</td></tr><tr><td>CreateBranchId</td><td align="center">integer</td><td>Oluşturulan Şube Id</td></tr><tr><td>CreateScreenId</td><td align="center">integer</td><td>Oluşturulan Ekran Id</td></tr><tr><td>BatchId</td><td align="center">integer</td><td></td></tr><tr><td>Batch</td><td align="center">object</td><td></td></tr><tr><td>SaleUserId</td><td align="center">integer</td><td></td></tr><tr><td>SaleUser</td><td align="center">object</td><td></td></tr><tr><td>CurrencyId</td><td align="center">integer</td><td></td></tr><tr><td>Currency</td><td align="center">object</td><td></td></tr><tr><td>PaymentTypeId</td><td align="center">integer</td><td></td></tr><tr><td>PaymentType</td><td align="center">object</td><td>Ödeme Tipi</td></tr><tr><td>PaymentCount</td><td align="center">integer</td><td></td></tr><tr><td>PaymentAmount</td><td align="center">double</td><td>Ödeme Tutarı</td></tr><tr><td>CancelledPaymentCount</td><td align="center">integer</td><td></td></tr><tr><td>CancelledPaymentAmount</td><td align="center">double</td><td></td></tr><tr><td>ConvertedPaymentAmount</td><td align="center">double</td><td>TL karşılığı ödeme tutarı</td></tr><tr><td>CancelledConvertedAmount</td><td align="center">double</td><td>TL karşılığı iptal tutarı</td></tr><tr><td>MainDocumentTypeId</td><td align="center">integer</td><td></td></tr><tr><td>MainDocumentType</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/mainfinancialdocumenttype">MainFinancialDocumentType</a></td><td>Ana Döküman Tipi Adı</td></tr><tr><td>DocumentTypeId</td><td align="center">integer</td><td></td></tr><tr><td>DocumentType</td><td align="center">object</td><td></td></tr><tr><td>PaymentMediatorId</td><td align="center">integer</td><td></td></tr><tr><td>PaymentMediator</td><td align="center">object</td><td></td></tr><tr><td>AcquirerName</td><td align="center">string</td><td></td></tr><tr><td>PaymentProviderBrandId</td><td align="center">integer</td><td></td></tr><tr><td>PaymentProviderBrand</td><td align="center">object</td><td></td></tr><tr><td>IsAnonymousCustomer</td><td align="center">bool</td><td>Anonim müşteri olup olmadığı</td></tr></tbody></table>


# BatchProductSummary

BatchProductSummary modelinin alanları.

`OverPay.ViewModels.Payment.BatchProductSummary` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>OrganizationId</td><td align="center">integer</td><td>İşlemi yapan Organizasyonun Id'si</td></tr><tr><td>EventId</td><td align="center">integer</td><td></td></tr><tr><td>PrivilegeId</td><td align="center">integer</td><td></td></tr><tr><td>PrivilegeFlags</td><td align="center">integer</td><td></td></tr><tr><td>Deleted</td><td align="center">bool</td><td>Silindi mi?</td></tr><tr><td>CreateDate</td><td align="center">date-time</td><td>İşlemin Oluşma Zamanı</td></tr><tr><td>UpdateDate</td><td align="center">date-time</td><td>İşlemin Güncellenme Zamanı</td></tr><tr><td>CreateUserId</td><td align="center">integer</td><td>Transaction'u Oluşturan User Id'si</td></tr><tr><td>UpdateUserId</td><td align="center">integer</td><td>Transaction'u Güncelleyen User Id'si</td></tr><tr><td>CreateChannelId</td><td align="center">integer</td><td>Oluşturulan Kanal Id</td></tr><tr><td>CreateBranchId</td><td align="center">integer</td><td>Oluşturulan Şube Id</td></tr><tr><td>CreateScreenId</td><td align="center">integer</td><td>Oluşturulan Ekran Id</td></tr><tr><td>BatchId</td><td align="center">integer</td><td></td></tr><tr><td>Batch</td><td align="center">object</td><td></td></tr><tr><td>ProductId</td><td align="center">integer</td><td></td></tr><tr><td>Product</td><td align="center">object</td><td></td></tr><tr><td>ProductQuantity</td><td align="center">double</td><td></td></tr><tr><td>TotalAmount</td><td align="center">double</td><td></td></tr><tr><td>ProductName</td><td align="center">string</td><td></td></tr><tr><td>SaleUserId</td><td align="center">integer</td><td></td></tr><tr><td>SaleUser</td><td align="center">object</td><td></td></tr><tr><td>MainDocumentTypeId</td><td align="center">integer</td><td></td></tr><tr><td>MainDocumentType</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/mainfinancialdocumenttype">MainFinancialDocumentType</a></td><td>Ana Döküman Tipi Adı</td></tr><tr><td>UnitId</td><td align="center">integer</td><td></td></tr><tr><td>Unit</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/productunit">ProductUnit</a></td><td></td></tr><tr><td>DocumentTypeId</td><td align="center">integer</td><td></td></tr><tr><td>DocumentType</td><td align="center">object</td><td></td></tr><tr><td>VATRate</td><td align="center">double</td><td></td></tr><tr><td>VATAmount</td><td align="center">double</td><td></td></tr><tr><td>IsAnonymousCustomer</td><td align="center">bool</td><td>Anonim müşteri olup olmadığı</td></tr><tr><td>TaxBase</td><td align="center">double</td><td>Matrah</td></tr></tbody></table>


# BatchVatSummary

BatchVatSummary modelinin alanları.

`OverPay.ViewModels.Payment.BatchVatSummary` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>OrganizationId</td><td align="center">integer</td><td>İşlemi yapan Organizasyonun Id'si</td></tr><tr><td>EventId</td><td align="center">integer</td><td></td></tr><tr><td>PrivilegeId</td><td align="center">integer</td><td></td></tr><tr><td>PrivilegeFlags</td><td align="center">integer</td><td></td></tr><tr><td>Deleted</td><td align="center">bool</td><td>Silindi mi?</td></tr><tr><td>CreateDate</td><td align="center">date-time</td><td>İşlemin Oluşma Zamanı</td></tr><tr><td>UpdateDate</td><td align="center">date-time</td><td>İşlemin Güncellenme Zamanı</td></tr><tr><td>CreateUserId</td><td align="center">integer</td><td>Transaction'u Oluşturan User Id'si</td></tr><tr><td>UpdateUserId</td><td align="center">integer</td><td>Transaction'u Güncelleyen User Id'si</td></tr><tr><td>CreateChannelId</td><td align="center">integer</td><td>Oluşturulan Kanal Id</td></tr><tr><td>CreateBranchId</td><td align="center">integer</td><td>Oluşturulan Şube Id</td></tr><tr><td>CreateScreenId</td><td align="center">integer</td><td>Oluşturulan Ekran Id</td></tr><tr><td>BatchId</td><td align="center">integer</td><td></td></tr><tr><td>Batch</td><td align="center">object</td><td></td></tr><tr><td>SaleUserId</td><td align="center">integer</td><td></td></tr><tr><td>SaleUser</td><td align="center">object</td><td></td></tr><tr><td>VatRate</td><td align="center">double</td><td></td></tr><tr><td>PaymentCount</td><td align="center">integer</td><td></td></tr><tr><td>BaseAmount</td><td align="center">double</td><td></td></tr><tr><td>TaxAmount</td><td align="center">double</td><td></td></tr><tr><td>CancelledPaymentCount</td><td align="center">integer</td><td></td></tr><tr><td>CancelledBaseAmount</td><td align="center">double</td><td></td></tr><tr><td>CancelledTaxAmount</td><td align="center">double</td><td></td></tr><tr><td>MainDocumentTypeId</td><td align="center">integer</td><td></td></tr><tr><td>MainDocumentType</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/mainfinancialdocumenttype">MainFinancialDocumentType</a></td><td>Ana Döküman Tipi Adı</td></tr><tr><td>DocumentTypeId</td><td align="center">integer</td><td></td></tr><tr><td>DocumentType</td><td align="center">object</td><td></td></tr><tr><td>IsAnonymousCustomer</td><td align="center">bool</td><td>Anonim müşteri olup olmadığı</td></tr></tbody></table>


# CashPayment

CashPayment modelinin alanları.

`OverPay.ViewModels.Payment.CashPayment` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>EventId</td><td align="center">integer</td><td></td></tr><tr><td>OrganizationId</td><td align="center">integer</td><td>İşlemi yapan Organizasyonun Id'si</td></tr><tr><td>Deleted</td><td align="center">bool</td><td>Silindi mi?</td></tr><tr><td>CreateDate</td><td align="center">date-time</td><td>İşlemin Oluşma Zamanı</td></tr><tr><td>UpdateDate</td><td align="center">date-time</td><td>İşlemin Güncellenme Zamanı</td></tr><tr><td>CreateUserId</td><td align="center">integer</td><td>Transaction'u Oluşturan User Id'si</td></tr><tr><td>UpdateUserId</td><td align="center">integer</td><td>Transaction'u Güncelleyen User Id'si</td></tr><tr><td>CreateChannelId</td><td align="center">integer</td><td>Oluşturulan Kanal Id</td></tr><tr><td>CreateBranchId</td><td align="center">integer</td><td>Oluşturulan Şube Id</td></tr><tr><td>CreateScreenId</td><td align="center">integer</td><td>Oluşturulan Ekran Id</td></tr><tr><td>PaymentId</td><td align="center">integer</td><td></td></tr><tr><td>Payment</td><td align="center">object</td><td></td></tr><tr><td>SaleId</td><td align="center">integer</td><td>Satış Id'si</td></tr><tr><td>Sale</td><td align="center">object</td><td></td></tr><tr><td>GivenAmount</td><td align="center">double</td><td></td></tr><tr><td>ChangeAmount</td><td align="center">double</td><td></td></tr><tr><td>SaleDay</td><td align="center">date-time</td><td></td></tr></tbody></table>


# Category

Category modelinin alanları.

`OverPay.Gateways.Integration.Models.Category` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Reference</td><td align="center">string</td><td>Product Referans Değeri</td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>ParentReference</td><td align="center">string</td><td></td></tr><tr><td>TaxGroupName</td><td align="center">string</td><td>Vergi Grubu Adı BKNZ. Referans Bilgiler TaxGroupName</td></tr><tr><td>MainDocumentType</td><td align="center">string</td><td>Ana Döküman Tipi Adı</td></tr><tr><td>Description</td><td align="center">string</td><td>Açıklama</td></tr><tr><td>IsDeleted</td><td align="center">bool</td><td>Silinecek mi?</td></tr><tr><td>Properties</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/propertyvalue">PropertyValue</a>></td><td></td></tr></tbody></table>


# Country

Country modelinin alanları.

`OverBase.ViewModels.Contact.Country` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>LocalName</td><td align="center">string</td><td></td></tr><tr><td>InternationalCode</td><td align="center">string</td><td></td></tr><tr><td>UseCityList</td><td align="center">bool</td><td></td></tr><tr><td>PhoneCode</td><td align="center">string</td><td></td></tr><tr><td>Description</td><td align="center">string</td><td>Açıklama</td></tr></tbody></table>


# Customer

Customer modelinin alanları.

`OverPay.ViewModels.Customer.Customer` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>OrganizationId</td><td align="center">integer</td><td>İşlemi yapan Organizasyonun Id'si</td></tr><tr><td>Deleted</td><td align="center">bool</td><td>Silindi mi?</td></tr><tr><td>CreateDate</td><td align="center">date-time</td><td>İşlemin Oluşma Zamanı</td></tr><tr><td>UpdateDate</td><td align="center">date-time</td><td>İşlemin Güncellenme Zamanı</td></tr><tr><td>CreateUserId</td><td align="center">integer</td><td>Transaction'u Oluşturan User Id'si</td></tr><tr><td>UpdateUserId</td><td align="center">integer</td><td>Transaction'u Güncelleyen User Id'si</td></tr><tr><td>MerchantId</td><td align="center">integer</td><td>Mükellef Id Değeri</td></tr><tr><td>Merchant</td><td align="center">object</td><td></td></tr><tr><td>CustomerName</td><td align="center">string</td><td></td></tr><tr><td>CustomerTypeId</td><td align="center">integer</td><td></td></tr><tr><td>CustomerType</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/customertype">CustomerType</a></td><td></td></tr><tr><td>SegmentId</td><td align="center">integer</td><td></td></tr><tr><td>Segment</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/customersegment">CustomerSegment</a></td><td></td></tr><tr><td>IsActive</td><td align="center">bool</td><td></td></tr><tr><td>TaxNumber</td><td align="center">string</td><td></td></tr><tr><td>TaxOfficeId</td><td align="center">integer</td><td></td></tr><tr><td>TaxOffice</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/taxoffice">TaxOffice</a></td><td></td></tr><tr><td>InvoiceTitle</td><td align="center">string</td><td></td></tr><tr><td>EInvoiceType</td><td align="center">string</td><td></td></tr><tr><td>EInvoiceAddress</td><td align="center">string</td><td></td></tr><tr><td>Reserved01</td><td align="center">integer</td><td></td></tr><tr><td>Reserved02</td><td align="center">double</td><td></td></tr><tr><td>Reserved03</td><td align="center">string</td><td></td></tr><tr><td>Reserved04</td><td align="center">string</td><td></td></tr><tr><td>Reserved05</td><td align="center">date-time</td><td></td></tr><tr><td>FirstName</td><td align="center">string</td><td></td></tr><tr><td>FamilyName</td><td align="center">string</td><td></td></tr><tr><td>CustomerSubAccountId</td><td align="center">integer</td><td></td></tr><tr><td>CustomerSubAccount</td><td align="center">object</td><td></td></tr><tr><td>VendorSubAccountId</td><td align="center">integer</td><td></td></tr><tr><td>VendorSubAccount</td><td align="center">object</td><td></td></tr><tr><td>AccountTypeId</td><td align="center">integer</td><td></td></tr><tr><td>AccountType</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/customeraccounttype">CustomerAccountType</a></td><td></td></tr><tr><td>LabelUUID</td><td align="center">string</td><td></td></tr><tr><td>CurrentCreditAmount</td><td align="center">double</td><td></td></tr><tr><td>CurrentDebitAmount</td><td align="center">double</td><td></td></tr><tr><td>PreferredDocumentTypeId</td><td align="center">integer</td><td></td></tr><tr><td>PreferredDocumentType</td><td align="center">object</td><td></td></tr><tr><td>PasswordCountry</td><td align="center">string</td><td></td></tr><tr><td>PassportNo</td><td align="center">string</td><td></td></tr><tr><td>PassportIssueDate</td><td align="center">date-time</td><td></td></tr><tr><td>ReceiverIdentifier</td><td align="center">string</td><td></td></tr><tr><td>CurrentAmount</td><td align="center">integer</td><td></td></tr><tr><td>CurrencyId</td><td align="center">integer</td><td></td></tr><tr><td>Currency</td><td align="center">object</td><td></td></tr><tr><td>InvoiceAddressId</td><td align="center">integer</td><td></td></tr><tr><td>InvoiceAddressText</td><td align="center">string</td><td></td></tr><tr><td>InvoiceAddress</td><td align="center">object</td><td></td></tr><tr><td>InvoiceEMail</td><td align="center">string</td><td></td></tr><tr><td>InvoicePhone</td><td align="center">string</td><td></td></tr><tr><td>DisplayName</td><td align="center">string</td><td></td></tr></tbody></table>


# CustomerAccountType

CustomerAccountType modelinin alanları.

`OverPay.ViewModels.Customer.CustomerAccountType` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>AccountTypeName</td><td align="center">string</td><td></td></tr><tr><td>AccountTypeDescription</td><td align="center">string</td><td></td></tr></tbody></table>


# CustomerParty

CustomerParty modelinin alanları.

`OverPay.ViewModels.Customer.CustomerParty` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>OrganizationId</td><td align="center">integer</td><td>İşlemi yapan Organizasyonun Id'si</td></tr><tr><td>EventId</td><td align="center">integer</td><td></td></tr><tr><td>PrivilegeId</td><td align="center">integer</td><td></td></tr><tr><td>PrivilegeFlags</td><td align="center">integer</td><td></td></tr><tr><td>Deleted</td><td align="center">bool</td><td>Silindi mi?</td></tr><tr><td>CreateDate</td><td align="center">date-time</td><td>İşlemin Oluşma Zamanı</td></tr><tr><td>UpdateDate</td><td align="center">date-time</td><td>İşlemin Güncellenme Zamanı</td></tr><tr><td>CreateUserId</td><td align="center">integer</td><td>Transaction'u Oluşturan User Id'si</td></tr><tr><td>UpdateUserId</td><td align="center">integer</td><td>Transaction'u Güncelleyen User Id'si</td></tr><tr><td>CreateChannelId</td><td align="center">integer</td><td>Oluşturulan Kanal Id</td></tr><tr><td>CreateBranchId</td><td align="center">integer</td><td>Oluşturulan Şube Id</td></tr><tr><td>CreateScreenId</td><td align="center">integer</td><td>Oluşturulan Ekran Id</td></tr><tr><td>CustomerTypeId</td><td align="center">integer</td><td></td></tr><tr><td>CustomerType</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/customertype">CustomerType</a></td><td></td></tr><tr><td>FirstName</td><td align="center">string</td><td></td></tr><tr><td>MiddleName</td><td align="center">string</td><td></td></tr><tr><td>FamilyName</td><td align="center">string</td><td></td></tr><tr><td>CompanyName</td><td align="center">string</td><td></td></tr><tr><td>TaxOfficeId</td><td align="center">integer</td><td></td></tr><tr><td>TaxOffice</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/taxoffice">TaxOffice</a></td><td></td></tr><tr><td>TaxNumber</td><td align="center">string</td><td></td></tr><tr><td>PhoneNo</td><td align="center">string</td><td></td></tr><tr><td>EMail</td><td align="center">string</td><td></td></tr><tr><td>Country</td><td align="center">string</td><td></td></tr><tr><td>City</td><td align="center">string</td><td></td></tr><tr><td>District</td><td align="center">string</td><td></td></tr><tr><td>Neighborhood</td><td align="center">string</td><td></td></tr><tr><td>Address</td><td align="center">string</td><td></td></tr><tr><td>PreferredDocumentTypeId</td><td align="center">integer</td><td></td></tr><tr><td>PreferredDocumentType</td><td align="center">object</td><td></td></tr><tr><td>PasswordCountry</td><td align="center">string</td><td></td></tr><tr><td>PassportNo</td><td align="center">string</td><td></td></tr><tr><td>PassportIssueDate</td><td align="center">date-time</td><td></td></tr><tr><td>TaxOfficeName</td><td align="center">string</td><td>Vergi dairesi adı</td></tr><tr><td>ExpenditureTaxNumber</td><td align="center">string</td><td></td></tr><tr><td>PayeeFinancialAccount</td><td align="center">string</td><td></td></tr><tr><td>ReceiverIdentifier</td><td align="center">string</td><td></td></tr><tr><td>ReturnCodeChannel</td><td align="center">string</td><td></td></tr><tr><td>ReturnCodeProvider</td><td align="center">string</td><td></td></tr><tr><td>ReturnCodeTaxNo</td><td align="center">string</td><td></td></tr><tr><td>ReturnCode</td><td align="center">string</td><td></td></tr><tr><td>ReturnCodePhone</td><td align="center">string</td><td></td></tr></tbody></table>


# CustomerSegment

CustomerSegment modelinin alanları.

`OverPay.ViewModels.Customer.CustomerSegment` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>OrganizationId</td><td align="center">integer</td><td>İşlemi yapan Organizasyonun Id'si</td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>Description</td><td align="center">string</td><td>Açıklama</td></tr></tbody></table>


# CustomerType

CustomerType modelinin alanları.

`OverPay.ViewModels.Customer.CustomerType` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>Description</td><td align="center">string</td><td>Açıklama</td></tr></tbody></table>


# CustomerUploadResponse

CustomerUploadResponse modelinin alanları.

`OverPay.Records.Customer.CustomerUploadResponse` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>InvoiceTitle</td><td align="center">string</td><td>İstekte gönderilen fatura unvanı</td></tr><tr><td>TaxNumber</td><td align="center">string</td><td>İstekte gönderilen VKN/TCKN</td></tr><tr><td>Status</td><td align="center">bool</td><td>Kaydın doğrulamadan geçip işlenip işlenmediği</td></tr><tr><td>ValidationMessages</td><td align="center">array&#x3C;string></td><td>Kayda ait doğrulama mesajları (başarılı kayıtlarda "Başarılı")</td></tr></tbody></table>


# CustomerWsUpload

CustomerWsUpload modelinin alanları.

`OverPay.Records.Customer.CustomerWsUpload` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>AccountType</td><td align="center">integer</td><td>Cari hesap tipi (zorunlu). 1: Müşteri, 2: Tedarikçi, 3: Müşteri-Tedarikçi</td></tr><tr><td>CustomerType</td><td align="center">integer</td><td>Müşteri tipi (zorunlu). 1: Bireysel, 2: Kurumsal, 3: Kamu</td></tr><tr><td>FirstName</td><td align="center">string</td><td>Ad. Bireysel müşteride zorunlu, kurumsal müşteride boş gönderilmelidir</td></tr><tr><td>FamilyName</td><td align="center">string</td><td>Soyad. Bireysel müşteride zorunlu, kurumsal müşteride boş gönderilmelidir</td></tr><tr><td>CustomerName</td><td align="center">string</td><td>Firma adı. Kurumsal müşteride zorunlu, bireysel müşteride boş gönderilmelidir</td></tr><tr><td>InvoiceTitle</td><td align="center">string</td><td>Fatura unvanı (zorunlu)</td></tr><tr><td>TaxOffice</td><td align="center">string</td><td>Vergi dairesi adı. Sistemde tanımlı ad ile birebir eşleşmelidir; kurumsal müşteride zorunludur</td></tr><tr><td>TaxNumber</td><td align="center">string</td><td>Bireysel müşteride 11 haneli TCKN, kurumsal müşteride 10 haneli VKN (zorunlu). Mevcut kayıt eşleştirmesi bu alana göre yapılır</td></tr><tr><td>Segment</td><td align="center">string</td><td>Müşteri segmenti adı. Gönderilirse sistemde tanımlı olmalıdır</td></tr><tr><td>IsActive</td><td align="center">bool</td><td>Müşterinin aktif olup olmadığı</td></tr><tr><td>Country</td><td align="center">string</td><td>Ülke adı (kayıtlar Türkiye olarak oluşturulur)</td></tr><tr><td>City</td><td align="center">string</td><td>İl adı</td></tr><tr><td>District</td><td align="center">string</td><td>İlçe adı</td></tr><tr><td>Neighborhood</td><td align="center">string</td><td>Mahalle adı</td></tr><tr><td>Address</td><td align="center">string</td><td>Adres</td></tr><tr><td>InvoiceEMail</td><td align="center">string</td><td>Fatura e-posta adresi (zorunlu)</td></tr><tr><td>InvoiceMobilePhone</td><td align="center">string</td><td>Fatura cep telefonu, 10 veya 11 hane (zorunlu)</td></tr></tbody></table>


# DocumentCreatorType

DocumentCreatorType modelinin alanları.

`OverPay.ViewModels.FinancialDocument.DocumentCreatorType` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>Description</td><td align="center">string</td><td>Açıklama</td></tr></tbody></table>


# DocumentModel

DocumentModel modelinin alanları.

`OverPay.Records.FinancialDocument.DocumentModel` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>DOCUMENTID</td><td align="center">integer</td><td>Belge Id değeri</td></tr><tr><td>ORGANIZATION</td><td align="center">integer</td><td></td></tr><tr><td>EVENT</td><td align="center">integer</td><td></td></tr><tr><td>PRIVILEGE</td><td align="center">integer</td><td></td></tr><tr><td>PRIVILEGEFLAGS_CD</td><td align="center">integer</td><td></td></tr><tr><td>DELETED_FL</td><td align="center">string</td><td></td></tr><tr><td>CREATE_DT</td><td align="center">date-time</td><td></td></tr><tr><td>UPDATE_DT</td><td align="center">date-time</td><td></td></tr><tr><td>CREATEUSER</td><td align="center">integer</td><td></td></tr><tr><td>UPDATEUSER</td><td align="center">integer</td><td></td></tr><tr><td>CREATECHANNEL</td><td align="center">integer</td><td></td></tr><tr><td>CREATEBRANCH</td><td align="center">integer</td><td></td></tr><tr><td>CREATESCREEN</td><td align="center">integer</td><td></td></tr><tr><td>TYPE</td><td align="center">integer</td><td></td></tr><tr><td>STATUS</td><td align="center">integer</td><td></td></tr><tr><td>SALE</td><td align="center">integer</td><td></td></tr><tr><td>INTEGRATOR</td><td align="center">integer</td><td>Entegratör Id değeri</td></tr><tr><td>REQUEST_TM</td><td align="center">date-time</td><td>İstek zamanı</td></tr><tr><td>RESPONSE_TM</td><td align="center">date-time</td><td>Yanıt zamanı</td></tr><tr><td>DOCUMENT_DT</td><td align="center">date-time</td><td>Belge tarihi</td></tr><tr><td>DOCUMENTNO_TXT</td><td align="center">string</td><td>Belge numarası</td></tr><tr><td>REQUEST_CNT</td><td align="center">integer</td><td>İstek sayısı</td></tr><tr><td>RESPONSE_REF</td><td align="center">string</td><td>Entegratör yanıt referansı</td></tr><tr><td>RECEIPT</td><td align="center">integer</td><td></td></tr><tr><td>PROCESSING_TM</td><td align="center">date-time</td><td>İşlem zamanı</td></tr><tr><td>NOTIFICATIONPHONE_TXT</td><td align="center">string</td><td>Bildirim telefonu</td></tr><tr><td>NOTIFICATIONEMAIL_TXT</td><td align="center">string</td><td>Bildirim e-posta adresi</td></tr><tr><td>INVOICENO_TXT</td><td align="center">string</td><td>Fatura numarası</td></tr><tr><td>DOCUMENT_AMT</td><td align="center">double</td><td>Belge tutarı</td></tr><tr><td>SALEITEM</td><td align="center">integer</td><td></td></tr><tr><td>CANCEL_DT</td><td align="center">date-time</td><td></td></tr><tr><td>INQUIRYLINK_TXT</td><td align="center">string</td><td>Belge sorgulama linki</td></tr><tr><td>REQUEST_JSN</td><td align="center">string</td><td></td></tr><tr><td>RESPONSE_JSN</td><td align="center">string</td><td></td></tr><tr><td>CANCELREQUEST_CNT</td><td align="center">integer</td><td>İptal isteği sayısı</td></tr></tbody></table>


# Durum

Durum modelinin alanları.

`OverPay.Records.Merchant.Durum` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>durumKodu</td><td align="center">string</td><td>Durum kodu</td></tr><tr><td>durumKodAciklamasi</td><td align="center">string</td><td>Durum kodu açıklaması</td></tr><tr><td>hataDetayBilgisi</td><td align="center">string</td><td>Hata detay bilgisi</td></tr><tr><td>sonuc</td><td align="center">bool</td><td>Sorgu sonucu (true: başarılı)</td></tr></tbody></table>


# FinancialCurrency

FinancialCurrency modelinin alanları.

`OverPay.ViewModels.FinancialDefinition.FinancialCurrency` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>CurrencyName</td><td align="center">string</td><td></td></tr><tr><td>MinorCurrencyName</td><td align="center">string</td><td></td></tr><tr><td>Code</td><td align="center">string</td><td></td></tr><tr><td>NumericCode</td><td align="center">integer</td><td></td></tr><tr><td>CountryId</td><td align="center">integer</td><td></td></tr><tr><td>Country</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/country">Country</a></td><td></td></tr></tbody></table>


# FinancialDocument

FinancialDocument modelinin alanları.

`OverPay.ViewModels.FinancialDocument.FinancialDocument` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>OrganizationId</td><td align="center">integer</td><td>İşlemi yapan Organizasyonun Id'si</td></tr><tr><td>EventId</td><td align="center">integer</td><td></td></tr><tr><td>PrivilegeId</td><td align="center">integer</td><td></td></tr><tr><td>PrivilegeFlags</td><td align="center">integer</td><td></td></tr><tr><td>Deleted</td><td align="center">bool</td><td>Silindi mi?</td></tr><tr><td>CreateDate</td><td align="center">date-time</td><td>İşlemin Oluşma Zamanı</td></tr><tr><td>UpdateDate</td><td align="center">date-time</td><td>İşlemin Güncellenme Zamanı</td></tr><tr><td>CreateUserId</td><td align="center">integer</td><td>Transaction'u Oluşturan User Id'si</td></tr><tr><td>UpdateUserId</td><td align="center">integer</td><td>Transaction'u Güncelleyen User Id'si</td></tr><tr><td>CreateChannelId</td><td align="center">integer</td><td>Oluşturulan Kanal Id</td></tr><tr><td>CreateBranchId</td><td align="center">integer</td><td>Oluşturulan Şube Id</td></tr><tr><td>CreateScreenId</td><td align="center">integer</td><td>Oluşturulan Ekran Id</td></tr><tr><td>TypeId</td><td align="center">integer</td><td>Tip Id Değeri</td></tr><tr><td>Type</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/financialdocumenttype">FinancialDocumentType</a></td><td>Property Definition Type BKNZ. Referans Bilgiler ProductPropertyDefinitions</td></tr><tr><td>StatusId</td><td align="center">integer</td><td>Durum Id Değeri</td></tr><tr><td>Status</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/financialdocumentstatus">FinancialDocumentStatus</a></td><td></td></tr><tr><td>SaleId</td><td align="center">integer</td><td>Satış Id'si</td></tr><tr><td>Sale</td><td align="center">object</td><td></td></tr><tr><td>IntegratorId</td><td align="center">integer</td><td></td></tr><tr><td>Integrator</td><td align="center">object</td><td></td></tr><tr><td>RequestTime</td><td align="center">date-time</td><td></td></tr><tr><td>ResponseTime</td><td align="center">date-time</td><td></td></tr><tr><td>DocumentDate</td><td align="center">date-time</td><td></td></tr><tr><td>DocumentNo</td><td align="center">string</td><td></td></tr><tr><td>RequestCount</td><td align="center">integer</td><td></td></tr><tr><td>IntegratorResponse</td><td align="center">string</td><td></td></tr><tr><td>ReceiptId</td><td align="center">integer</td><td></td></tr><tr><td>Receipt</td><td align="center">object</td><td></td></tr><tr><td>ProcessingTime</td><td align="center">date-time</td><td></td></tr><tr><td>NotificationPhone</td><td align="center">string</td><td>Bildirim Gidecek Telefon</td></tr><tr><td>NotificationEMail</td><td align="center">string</td><td>Bildirim Gidecek Email</td></tr><tr><td>InvoiceNo</td><td align="center">string</td><td></td></tr><tr><td>DocumentAmount</td><td align="center">double</td><td></td></tr><tr><td>SaleItemId</td><td align="center">integer</td><td></td></tr><tr><td>SaleItem</td><td align="center">object</td><td></td></tr><tr><td>CancelDate</td><td align="center">date-time</td><td>İptal Tarihi</td></tr><tr><td>InquiryLink</td><td align="center">string</td><td></td></tr><tr><td>Request</td><td align="center">string</td><td>RequestedMethod P ise CompleteSale servisindeki Sale modeli RequestedMethod C ise CancelSale servisindeki Sale modeli</td></tr><tr><td>Response</td><td align="center">string</td><td></td></tr><tr><td>CancelRequestCount</td><td align="center">integer</td><td></td></tr><tr><td>SaleDay</td><td align="center">date-time</td><td></td></tr><tr><td>TypeName</td><td align="center">string</td><td></td></tr></tbody></table>


# FinancialDocumentStatus

FinancialDocumentStatus modelinin alanları.

`OverPay.ViewModels.FinancialDocument.FinancialDocumentStatus` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>Description</td><td align="center">string</td><td>Açıklama</td></tr></tbody></table>


# FinancialDocumentType

FinancialDocumentType modelinin alanları.

`OverPay.ViewModels.FinancialDocument.FinancialDocumentType` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>Description</td><td align="center">string</td><td>Açıklama</td></tr><tr><td>MainDocumentTypeId</td><td align="center">integer</td><td></td></tr><tr><td>MainDocumentType</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/mainfinancialdocumenttype">MainFinancialDocumentType</a></td><td>Ana Döküman Tipi Adı</td></tr><tr><td>DocumentTemplateId</td><td align="center">integer</td><td></td></tr><tr><td>DocumentTemplate</td><td align="center">object</td><td></td></tr><tr><td>Cancellable</td><td align="center">bool</td><td></td></tr><tr><td>GMUPrivateCode</td><td align="center">string</td><td></td></tr><tr><td>DocumentCreatorTypeId</td><td align="center">integer</td><td></td></tr><tr><td>DocumentCreatorType</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/documentcreatortype">DocumentCreatorType</a></td><td></td></tr><tr><td>PrefixUsage</td><td align="center">string</td><td></td></tr><tr><td>DocumentHandle</td><td align="center">DocumentHandle</td><td></td></tr></tbody></table>


# IntegrationType

IntegrationType modelinin alanları.

`OverPay.ViewModels.ProjectManagement.IntegrationType` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>Description</td><td align="center">string</td><td>Açıklama</td></tr></tbody></table>


# ItemStatus

ItemStatus modelinin alanları.

`OverPay.ViewModels.Sales.ItemStatus` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>Description</td><td align="center">string</td><td>Açıklama</td></tr></tbody></table>


# MainFinancialDocumentType

MainFinancialDocumentType modelinin alanları.

`OverPay.ViewModels.FinancialDocument.MainFinancialDocumentType` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>IsDefault</td><td align="center">bool</td><td></td></tr><tr><td>Description</td><td align="center">string</td><td>Açıklama</td></tr><tr><td>PaymentDirection</td><td align="center">string</td><td></td></tr><tr><td>PayableAmount</td><td align="center">string</td><td></td></tr><tr><td>IsPerSaleItem</td><td align="center">bool</td><td></td></tr><tr><td>IsInformationSlip</td><td align="center">bool</td><td></td></tr></tbody></table>


# MedicalItemDataBase

MedicalItemDataBase modelinin alanları.

`OverPay.Records.Sales.MedicalItemDataBase` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>SaleId</td><td align="center">integer</td><td>Satış Id'si</td></tr><tr><td>SaleItemId</td><td align="center">integer</td><td></td></tr><tr><td>SchemeId</td><td align="center">string</td><td></td></tr><tr><td>Value</td><td align="center">string</td><td></td></tr></tbody></table>


# MerchantBranch

MerchantBranch modelinin alanları.

`OverPay.Gateways.Integration.Models.MerchantBranch` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>BranchId</td><td align="center">integer</td><td></td></tr><tr><td>BranchName</td><td align="center">string</td><td>Şube Adı</td></tr><tr><td>Description</td><td align="center">string</td><td>Açıklama</td></tr></tbody></table>


# MerchantInfoResponse

MerchantInfoResponse modelinin alanları.

`OverPay.Records.Merchant.MerchantInfoResponse` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>durum</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/durum">Durum</a></td><td>Sorgu durum bilgisi</td></tr><tr><td>vkn</td><td align="center">string</td><td>Vergi kimlik numarası</td></tr><tr><td>tckn</td><td align="center">string</td><td>T.C. kimlik numarası</td></tr><tr><td>ad</td><td align="center">string</td><td>Ad</td></tr><tr><td>soyad</td><td align="center">string</td><td>Soyad</td></tr><tr><td>babaAdi</td><td align="center">string</td><td>Baba adı</td></tr><tr><td>vergiDairesiAdi</td><td align="center">string</td><td>Vergi dairesi adı</td></tr><tr><td>vergiDairesiKodu</td><td align="center">string</td><td>Vergi dairesi kodu</td></tr><tr><td>sirketinTuru</td><td align="center">string</td><td>Şirket türü</td></tr><tr><td>faalTerkDurumu</td><td align="center">string</td><td>Faal/terk durumu</td></tr><tr><td>nACEFaaliyetKoduveTanimi</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/nacefaaliyetkoduvetanimi">NACEFaaliyetKoduveTanimi</a>></td><td>NACE faaliyet kodları ve tanımları</td></tr><tr><td>adresBilgileri</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/adresbilgileri">AdresBilgileri</a>></td><td>Adres bilgileri</td></tr><tr><td>iseBaslamaTarihi</td><td align="center">string</td><td>İşe başlama tarihi</td></tr><tr><td>isiBirakmaTarihi</td><td align="center">string</td><td>İşi bırakma tarihi</td></tr><tr><td>kimlikUnvani</td><td align="center">string</td><td>Kimlik unvanı</td></tr><tr><td>unvan</td><td align="center">string</td><td>Unvan</td></tr><tr><td>kurulusTarihi</td><td align="center">string</td><td>Kuruluş tarihi</td></tr><tr><td>tamDarMukellefiyet</td><td align="center">string</td><td>Tam/dar mükellefiyet bilgisi</td></tr><tr><td>kimlikPotansiyel</td><td align="center">string</td><td></td></tr><tr><td>dogumYeri</td><td align="center">string</td><td>Doğum yeri</td></tr><tr><td>provider</td><td align="center">string</td><td>Sorgunun yapıldığı sağlayıcı (Gib veya Turmob)</td></tr></tbody></table>


# NACEFaaliyetKoduveTanimi

NACEFaaliyetKoduveTanimi modelinin alanları.

`OverPay.Records.Merchant.NACEFaaliyetKoduveTanimi` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>faaliyetAdi</td><td align="center">string</td><td>Faaliyet adı</td></tr><tr><td>faaliyetKodu</td><td align="center">string</td><td>NACE faaliyet kodu</td></tr><tr><td>sira</td><td align="center">string</td><td>Sıra</td></tr></tbody></table>


# OnlinePayment

OnlinePayment modelinin alanları.

`OverPay.ViewModels.Payment.OnlinePayment` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>OrganizationId</td><td align="center">integer</td><td>İşlemi yapan Organizasyonun Id'si</td></tr><tr><td>EventId</td><td align="center">integer</td><td></td></tr><tr><td>PrivilegeId</td><td align="center">integer</td><td></td></tr><tr><td>PrivilegeFlags</td><td align="center">integer</td><td></td></tr><tr><td>Deleted</td><td align="center">bool</td><td>Silindi mi?</td></tr><tr><td>CreateDate</td><td align="center">date-time</td><td>İşlemin Oluşma Zamanı</td></tr><tr><td>UpdateDate</td><td align="center">date-time</td><td>İşlemin Güncellenme Zamanı</td></tr><tr><td>CreateUserId</td><td align="center">integer</td><td>Transaction'u Oluşturan User Id'si</td></tr><tr><td>UpdateUserId</td><td align="center">integer</td><td>Transaction'u Güncelleyen User Id'si</td></tr><tr><td>CreateChannelId</td><td align="center">integer</td><td>Oluşturulan Kanal Id</td></tr><tr><td>CreateBranchId</td><td align="center">integer</td><td>Oluşturulan Şube Id</td></tr><tr><td>CreateScreenId</td><td align="center">integer</td><td>Oluşturulan Ekran Id</td></tr><tr><td>PaymentId</td><td align="center">integer</td><td></td></tr><tr><td>Payment</td><td align="center">object</td><td></td></tr><tr><td>SaleId</td><td align="center">integer</td><td>Satış Id'si</td></tr><tr><td>Sale</td><td align="center">object</td><td></td></tr><tr><td>PaymentMediatorId</td><td align="center">integer</td><td></td></tr><tr><td>PaymentMediator</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/paymentmediator">PaymentMediator</a></td><td></td></tr><tr><td>CardNo</td><td align="center">string</td><td>Kart Numarası</td></tr><tr><td>TransactionNo</td><td align="center">string</td><td></td></tr><tr><td>BatchNo</td><td align="center">string</td><td></td></tr><tr><td>AuthorizationCode</td><td align="center">string</td><td></td></tr><tr><td>Online</td><td align="center">string</td><td></td></tr><tr><td>AcquirerTransaction</td><td align="center">string</td><td></td></tr><tr><td>IsVerified</td><td align="center">bool</td><td></td></tr><tr><td>AcquirerName</td><td align="center">string</td><td></td></tr><tr><td>AcquirerId</td><td align="center">integer</td><td></td></tr><tr><td>AcquirerNo</td><td align="center">string</td><td></td></tr><tr><td>AdditionalData</td><td align="center">string</td><td></td></tr><tr><td>ResponseCode</td><td align="center">string</td><td></td></tr><tr><td>ResponseDescription</td><td align="center">string</td><td></td></tr><tr><td>MaskedCardNo</td><td align="center">string</td><td>Maskelenmiş kart numarası</td></tr><tr><td>SaleDay</td><td align="center">date-time</td><td></td></tr><tr><td>CardCVV</td><td align="center">string</td><td>Kart Cvv</td></tr><tr><td>CardExpiryDate</td><td align="center">string</td><td>KArt Bitiş Tarihi</td></tr></tbody></table>


# OperationType

OperationType modelinin alanları.

`OverPay.ViewModels.Payment.OperationType` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>IsIncoming</td><td align="center">bool</td><td></td></tr><tr><td>Description</td><td align="center">string</td><td>Açıklama</td></tr></tbody></table>


# Payment

Payment modelinin alanları.

`OverPay.ViewModels.Payment.Payment` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>EventId</td><td align="center">integer</td><td></td></tr><tr><td>OrganizationId</td><td align="center">integer</td><td>İşlemi yapan Organizasyonun Id'si</td></tr><tr><td>Deleted</td><td align="center">bool</td><td>Silindi mi?</td></tr><tr><td>CreateDate</td><td align="center">date-time</td><td>İşlemin Oluşma Zamanı</td></tr><tr><td>UpdateDate</td><td align="center">date-time</td><td>İşlemin Güncellenme Zamanı</td></tr><tr><td>CreateUserId</td><td align="center">integer</td><td>Transaction'u Oluşturan User Id'si</td></tr><tr><td>UpdateUserId</td><td align="center">integer</td><td>Transaction'u Güncelleyen User Id'si</td></tr><tr><td>CreateChannelId</td><td align="center">integer</td><td>Oluşturulan Kanal Id</td></tr><tr><td>CreateBranchId</td><td align="center">integer</td><td>Oluşturulan Şube Id</td></tr><tr><td>CreateScreenId</td><td align="center">integer</td><td>Oluşturulan Ekran Id</td></tr><tr><td>SaleId</td><td align="center">integer</td><td>Satış Id'si</td></tr><tr><td>Sale</td><td align="center">object</td><td></td></tr><tr><td>StatusId</td><td align="center">integer</td><td>Durum Id Değeri</td></tr><tr><td>Status</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/paymentstatus">PaymentStatus</a></td><td></td></tr><tr><td>MerchantId</td><td align="center">integer</td><td>Mükellef Id Değeri</td></tr><tr><td>Merchant</td><td align="center">object</td><td></td></tr><tr><td>PositionNo</td><td align="center">integer</td><td></td></tr><tr><td>PaymentAmount</td><td align="center">double</td><td>Ödeme Tutarı</td></tr><tr><td>InstallmentCount</td><td align="center">integer</td><td></td></tr><tr><td>StartTime</td><td align="center">date-time</td><td>Başlangıç Tarihi</td></tr><tr><td>EndTime</td><td align="center">date-time</td><td>Bitiş Tarihi</td></tr><tr><td>ReservedText</td><td align="center">string</td><td></td></tr><tr><td>PaymentTypeId</td><td align="center">integer</td><td></td></tr><tr><td>PaymentType</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/paymenttype">PaymentType</a></td><td>Ödeme Tipi</td></tr><tr><td>CancelDate</td><td align="center">date-time</td><td>İptal Tarihi</td></tr><tr><td>RelatedPaymentId</td><td align="center">integer</td><td></td></tr><tr><td>RelatedPayment</td><td align="center">object</td><td></td></tr><tr><td>PaymentMediatorId</td><td align="center">integer</td><td></td></tr><tr><td>PaymentMediator</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/paymentmediator">PaymentMediator</a></td><td></td></tr><tr><td>OperationTypeId</td><td align="center">integer</td><td></td></tr><tr><td>OperationType</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/operationtype">OperationType</a></td><td></td></tr><tr><td>IsExternal</td><td align="center">bool</td><td></td></tr><tr><td>TerminalId</td><td align="center">integer</td><td>Terminal Id Değeri</td></tr><tr><td>Terminal</td><td align="center">object</td><td></td></tr><tr><td>BatchId</td><td align="center">integer</td><td></td></tr><tr><td>Batch</td><td align="center">object</td><td></td></tr><tr><td>CurrencyId</td><td align="center">integer</td><td></td></tr><tr><td>Currency</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/financialcurrency">FinancialCurrency</a></td><td></td></tr><tr><td>ExchangeRate</td><td align="center">double</td><td></td></tr><tr><td>ConvertedTotal</td><td align="center">double</td><td></td></tr><tr><td>TBatchId</td><td align="center">integer</td><td></td></tr><tr><td>TBatch</td><td align="center">object</td><td></td></tr><tr><td>MediatorPaymentReference</td><td align="center">string</td><td></td></tr><tr><td>XBatchId</td><td align="center">integer</td><td>X raporu Id değeri</td></tr><tr><td>XBatch</td><td align="center">object</td><td>X raporu</td></tr><tr><td>ExternalReference</td><td align="center">string</td><td></td></tr><tr><td>SaleDay</td><td align="center">date-time</td><td></td></tr><tr><td>Parameters</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/paymentparameters">PaymentParameters</a></td><td></td></tr><tr><td>RequestScheme</td><td align="center">string</td><td></td></tr><tr><td>RequestHost</td><td align="center">string</td><td></td></tr><tr><td>RequestOrigin</td><td align="center">string</td><td></td></tr><tr><td>OnlinePayment</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/onlinepayment">OnlinePayment</a></td><td></td></tr><tr><td>CashPayment</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/cashpayment">CashPayment</a></td><td></td></tr><tr><td>ItemPayments</td><td align="center">array&#x3C;object></td><td></td></tr><tr><td>SaleItems</td><td align="center">array&#x3C;object></td><td></td></tr><tr><td>TempId</td><td align="center">string</td><td></td></tr><tr><td>ExternalPayment</td><td align="center">object</td><td></td></tr><tr><td>AuthorizationCode</td><td align="center">string</td><td></td></tr><tr><td>PaymentProviderBrand</td><td align="center">object</td><td></td></tr><tr><td>CardNo</td><td align="center">string</td><td>Kart Numarası</td></tr><tr><td>CancelReason</td><td align="center">string</td><td>İptal Değeri</td></tr><tr><td>CancelUser</td><td align="center">integer</td><td>İptal Eden Kullanıcı</td></tr><tr><td>CancelVerifier</td><td align="center">integer</td><td></td></tr><tr><td>Message</td><td align="center">string</td><td>İşlem Mesajı</td></tr><tr><td>IsSaleAbondoned</td><td align="center">bool</td><td></td></tr><tr><td>IsAllPaymentsCancelled</td><td align="center">bool</td><td></td></tr><tr><td>IsSucceeded</td><td align="center">bool</td><td></td></tr><tr><td>SaleTotalPrice</td><td align="center">double</td><td></td></tr><tr><td>TempUid</td><td align="center">string</td><td></td></tr><tr><td>CurrencyCode</td><td align="center">string</td><td>Para Birimi Kodu BKNZ. CurrencyCode</td></tr><tr><td>RemainingVoidableAmount</td><td align="center">double</td><td></td></tr><tr><td>FirstPaymentDate</td><td align="center">date-time</td><td>İlk ödeme zamanı</td></tr><tr><td>LastPaymentDate</td><td align="center">date-time</td><td>Son ödeme zamanı</td></tr></tbody></table>


# PaymentBatch

PaymentBatch modelinin alanları.

`OverPay.ViewModels.Payment.PaymentBatch` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>OrganizationId</td><td align="center">integer</td><td>İşlemi yapan Organizasyonun Id'si</td></tr><tr><td>EventId</td><td align="center">integer</td><td></td></tr><tr><td>PrivilegeId</td><td align="center">integer</td><td></td></tr><tr><td>PrivilegeFlags</td><td align="center">integer</td><td></td></tr><tr><td>Deleted</td><td align="center">bool</td><td>Silindi mi?</td></tr><tr><td>CreateDate</td><td align="center">date-time</td><td>İşlemin Oluşma Zamanı</td></tr><tr><td>UpdateDate</td><td align="center">date-time</td><td>İşlemin Güncellenme Zamanı</td></tr><tr><td>CreateUserId</td><td align="center">integer</td><td>Transaction'u Oluşturan User Id'si</td></tr><tr><td>UpdateUserId</td><td align="center">integer</td><td>Transaction'u Güncelleyen User Id'si</td></tr><tr><td>CreateChannelId</td><td align="center">integer</td><td>Oluşturulan Kanal Id</td></tr><tr><td>CreateBranchId</td><td align="center">integer</td><td>Oluşturulan Şube Id</td></tr><tr><td>CreateScreenId</td><td align="center">integer</td><td>Oluşturulan Ekran Id</td></tr><tr><td>StatusId</td><td align="center">integer</td><td>Durum Id Değeri</td></tr><tr><td>Status</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/paymentbatchstatus">PaymentBatchStatus</a></td><td></td></tr><tr><td>SaleUserId</td><td align="center">integer</td><td></td></tr><tr><td>SaleUser</td><td align="center">object</td><td></td></tr><tr><td>TerminalId</td><td align="center">integer</td><td>Terminal Id Değeri</td></tr><tr><td>Terminal</td><td align="center">object</td><td></td></tr><tr><td>TerminalSerialNumber</td><td align="center">string</td><td></td></tr><tr><td>BranchId</td><td align="center">integer</td><td></td></tr><tr><td>Branch</td><td align="center">object</td><td></td></tr><tr><td>ZReportNo</td><td align="center">string</td><td></td></tr><tr><td>TotalPaymentCount</td><td align="center">integer</td><td></td></tr><tr><td>TotalPaymentAmount</td><td align="center">double</td><td></td></tr><tr><td>TotalCancelledCount</td><td align="center">integer</td><td></td></tr><tr><td>TotalCancelledAmount</td><td align="center">double</td><td></td></tr><tr><td>MinumumPaymentDate</td><td align="center">date-time</td><td></td></tr><tr><td>MaximumPaymentDate</td><td align="center">date-time</td><td></td></tr><tr><td>BatchType</td><td align="center">string</td><td></td></tr><tr><td>Difference</td><td align="center">string</td><td></td></tr><tr><td>BatchSummaries</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/batchpaymentsummary">BatchPaymentSummary</a>></td><td></td></tr><tr><td>ProductSummaries</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/batchproductsummary">BatchProductSummary</a>></td><td></td></tr><tr><td>VATSummaries</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/batchvatsummary">BatchVatSummary</a>></td><td></td></tr><tr><td>NetAmount</td><td align="center">double</td><td></td></tr></tbody></table>


# PaymentBatchStatus

PaymentBatchStatus modelinin alanları.

`OverPay.ViewModels.Payment.PaymentBatchStatus` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>Description</td><td align="center">string</td><td>Açıklama</td></tr></tbody></table>


# PaymentMediator

PaymentMediator modelinin alanları.

`OverPay.ViewModels.Payment.PaymentMediator` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>PaymentTypeId</td><td align="center">integer</td><td></td></tr><tr><td>PaymentType</td><td align="center">object</td><td>Ödeme Tipi</td></tr><tr><td>Notes</td><td align="center">string</td><td></td></tr><tr><td>AllowedVATRate</td><td align="center">double</td><td></td></tr><tr><td>MediatorGroupId</td><td align="center">integer</td><td></td></tr><tr><td>MediatorGroup</td><td align="center">MediatorGroup</td><td></td></tr><tr><td>IsExternal</td><td align="center">bool</td><td></td></tr><tr><td>IsOffline</td><td align="center">bool</td><td></td></tr><tr><td>AllowCurrency</td><td align="center">bool</td><td></td></tr><tr><td>MediatorCompanyId</td><td align="center">integer</td><td></td></tr><tr><td>MediatorCompany</td><td align="center">MediatorCompany</td><td></td></tr><tr><td>DisplayName</td><td align="center">string</td><td></td></tr></tbody></table>


# PaymentParameters

PaymentParameters modelinin alanları.

`OverPay.Core.Payment.PaymentParameters` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Aktifbank</td><td align="center">AktifbankParameters</td><td></td></tr><tr><td>Multinet</td><td align="center">MultinetParameters</td><td></td></tr><tr><td>NKolay</td><td align="center">NKolayParameters</td><td></td></tr></tbody></table>




---

[Next Page](https://docs.pavopay.dev/oxRiNhIduimkF6hnXo2L/llms-full.txt/2)

