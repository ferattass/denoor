> This is part 3 of 3 of the full documentation (pages 201–250 of 250).
> The content is paginated: fetch every part to see all of it.
> Previous part: https://docs.pavopay.dev/oxRiNhIduimkF6hnXo2L/llms-full.txt/1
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

# PaymentStatus

PaymentStatus modelinin alanları.

`OverPay.ViewModels.Payment.PaymentStatus` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>Description</td><td align="center">string</td><td>Açıklama</td></tr><tr><td>Cancellable</td><td align="center">bool</td><td></td></tr><tr><td>MainStatusId</td><td align="center">integer</td><td></td></tr><tr><td>MainStatus</td><td align="center">object</td><td></td></tr></tbody></table>


# PaymentType

PaymentType modelinin alanları.

`OverPay.ViewModels.Payment.PaymentType` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>Description</td><td align="center">string</td><td>Açıklama</td></tr><tr><td>UnedifactName</td><td align="center">string</td><td></td></tr><tr><td>UnedifactChannelCode</td><td align="center">string</td><td></td></tr><tr><td>UnedifactChannelName</td><td align="center">string</td><td></td></tr><tr><td>UnedifactCode</td><td align="center">string</td><td></td></tr><tr><td>RequiredDocumentTypeId</td><td align="center">integer</td><td></td></tr><tr><td>RequiredDocumentType</td><td align="center">object</td><td></td></tr></tbody></table>


# PaymentTypePrice

PaymentTypePrice modelinin alanları.

`OverPay.Gateways.Integration.Models.PaymentTypePrice` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>PaymentType</td><td align="center">string</td><td>Ödeme Tipi</td></tr><tr><td>Amount</td><td align="center">double</td><td>Tutar</td></tr></tbody></table>


# PaymentWithOnlinePayment

PaymentWithOnlinePayment modelinin alanları.

`OverPay.Records.Payment.PaymentWithOnlinePayment` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>PAYMENTID</td><td align="center">integer</td><td></td></tr><tr><td>EVENT</td><td align="center">integer</td><td></td></tr><tr><td>ORGANIZATION</td><td align="center">integer</td><td></td></tr><tr><td>DELETED_FL</td><td align="center">string</td><td></td></tr><tr><td>CREATE_DT</td><td align="center">date-time</td><td></td></tr><tr><td>UPDATE_DT</td><td align="center">date-time</td><td></td></tr><tr><td>CREATEUSER</td><td align="center">integer</td><td></td></tr><tr><td>UPDATEUSER</td><td align="center">integer</td><td></td></tr><tr><td>CREATECHANNEL</td><td align="center">integer</td><td></td></tr><tr><td>CREATEBRANCH</td><td align="center">integer</td><td></td></tr><tr><td>CREATESCREEN</td><td align="center">integer</td><td></td></tr><tr><td>SALE</td><td align="center">integer</td><td></td></tr><tr><td>STATUS</td><td align="center">integer</td><td></td></tr><tr><td>MERCHANT</td><td align="center">integer</td><td></td></tr><tr><td>POSITION_NO</td><td align="center">integer</td><td></td></tr><tr><td>PAYMENT_AMT</td><td align="center">double</td><td></td></tr><tr><td>INSTALLMENT_CNT</td><td align="center">integer</td><td></td></tr><tr><td>START_TM</td><td align="center">date-time</td><td></td></tr><tr><td>END_TM</td><td align="center">date-time</td><td></td></tr><tr><td>RESERVED_TXT</td><td align="center">string</td><td></td></tr><tr><td>TYPE</td><td align="center">integer</td><td></td></tr><tr><td>CANCEL_DT</td><td align="center">date-time</td><td></td></tr><tr><td>RELATEDPAYMENT</td><td align="center">integer</td><td></td></tr><tr><td>PAYMENTMEDIATOR</td><td align="center">integer</td><td></td></tr><tr><td>OPERATIONTYPE</td><td align="center">integer</td><td></td></tr><tr><td>ISEXTERNAL_FL</td><td align="center">string</td><td></td></tr><tr><td>TERMINAL</td><td align="center">integer</td><td></td></tr><tr><td>BATCH</td><td align="center">integer</td><td></td></tr><tr><td>CURRENCY</td><td align="center">integer</td><td></td></tr><tr><td>EXCHANGE_RT</td><td align="center">double</td><td></td></tr><tr><td>CONVERTEDTOTAL_AMT</td><td align="center">double</td><td></td></tr><tr><td>TBATCH</td><td align="center">integer</td><td></td></tr><tr><td>MEDIATORPAYMENT_REF</td><td align="center">string</td><td></td></tr><tr><td>MainStatusId</td><td align="center">integer</td><td></td></tr><tr><td>ONLINEPAYMENTID</td><td align="center">integer</td><td></td></tr><tr><td>PRIVILEGE</td><td align="center">integer</td><td></td></tr><tr><td>PRIVILEGEFLAGS_CD</td><td align="center">string</td><td></td></tr><tr><td>PAYMENT</td><td align="center">integer</td><td></td></tr><tr><td>CARDNO_TXT</td><td align="center">string</td><td></td></tr><tr><td>TRANSACTIONNO_REF</td><td align="center">string</td><td></td></tr><tr><td>BATCHNO_REF</td><td align="center">string</td><td></td></tr><tr><td>AUTHORIZATIONCODE_TXT</td><td align="center">string</td><td></td></tr><tr><td>ONLINE_REF</td><td align="center">string</td><td></td></tr><tr><td>ACQUIRERTRANSACTION_REF</td><td align="center">string</td><td></td></tr><tr><td>ISVERIFIED_FL</td><td align="center">string</td><td></td></tr><tr><td>ACQUIRERNAME_TXT</td><td align="center">string</td><td></td></tr><tr><td>ACQUIRER</td><td align="center">integer</td><td></td></tr><tr><td>ACQUIRERNO_TXT</td><td align="center">string</td><td></td></tr><tr><td>ADDITIONALDATA_JSN</td><td align="center">string</td><td></td></tr><tr><td>RESPONSECODE_TXT</td><td align="center">string</td><td></td></tr><tr><td>RESPONSE_DSC</td><td align="center">string</td><td></td></tr><tr><td>MASKEDCARDNO_TXT</td><td align="center">string</td><td>Maskelenmiş kart numarası</td></tr></tbody></table>


# Price

Price modelinin alanları.

`OverPay.Gateways.Integration.Models.Price` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Amount</td><td align="center">double</td><td>Tutar</td></tr><tr><td>StartDate</td><td align="center">date-time</td><td>Çekilecek Satışların Başlangıç Zamanı</td></tr><tr><td>EndDate</td><td align="center">date-time</td><td>Çekilecek Satışların Bitiş Zamanı</td></tr><tr><td>PaymentTypePrices</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/paymenttypeprice">PaymentTypePrice</a>></td><td></td></tr><tr><td>BranchName</td><td align="center">string</td><td>Şube Adı</td></tr></tbody></table>


# Product

Product modelinin alanları.

`OverPay.ViewModels.Product.Product` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>OrganizationId</td><td align="center">integer</td><td>İşlemi yapan Organizasyonun Id'si</td></tr><tr><td>Deleted</td><td align="center">bool</td><td>Silindi mi?</td></tr><tr><td>CreateDate</td><td align="center">date-time</td><td>İşlemin Oluşma Zamanı</td></tr><tr><td>UpdateDate</td><td align="center">date-time</td><td>İşlemin Güncellenme Zamanı</td></tr><tr><td>CreateUserId</td><td align="center">integer</td><td>Transaction'u Oluşturan User Id'si</td></tr><tr><td>UpdateUserId</td><td align="center">integer</td><td>Transaction'u Güncelleyen User Id'si</td></tr><tr><td>MerchantId</td><td align="center">integer</td><td>Mükellef Id Değeri</td></tr><tr><td>Merchant</td><td align="center">object</td><td></td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>TaxGroupId</td><td align="center">integer</td><td></td></tr><tr><td>TaxGroup</td><td align="center">object</td><td></td></tr><tr><td>CategoryId</td><td align="center">integer</td><td></td></tr><tr><td>Category</td><td align="center">object</td><td>Kategori</td></tr><tr><td>IsAvailable</td><td align="center">bool</td><td></td></tr><tr><td>UnitId</td><td align="center">integer</td><td></td></tr><tr><td>Unit</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/productunit">ProductUnit</a></td><td></td></tr><tr><td>StandardCodeId</td><td align="center">integer</td><td></td></tr><tr><td>StandardCode</td><td align="center">ProductStandardCode</td><td></td></tr><tr><td>ShortCodeName</td><td align="center">string</td><td>Short Kod Değeri</td></tr><tr><td>IsGeneric</td><td align="center">bool</td><td>Generic Ürün</td></tr><tr><td>ExternalReference</td><td align="center">string</td><td></td></tr><tr><td>HideDualDisplay</td><td align="center">bool</td><td></td></tr><tr><td>BrandName</td><td align="center">string</td><td></td></tr><tr><td>TrackStock</td><td align="center">bool</td><td></td></tr><tr><td>MainUnitId</td><td align="center">integer</td><td></td></tr><tr><td>MainUnit</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/productunit">ProductUnit</a></td><td></td></tr><tr><td>MainUnitRate</td><td align="center">double</td><td></td></tr><tr><td>ForAllBranches</td><td align="center">bool</td><td></td></tr><tr><td>ProductPrice</td><td align="center">object</td><td></td></tr><tr><td>DocumentHandle</td><td align="center">DocumentHandle</td><td></td></tr><tr><td>ImageSharingUID</td><td align="center">string</td><td></td></tr><tr><td>BarcodeNo</td><td align="center">string</td><td></td></tr><tr><td>VariantId</td><td align="center">array&#x3C;integer></td><td></td></tr><tr><td>BranchIdList</td><td align="center">array&#x3C;integer></td><td></td></tr><tr><td>ProductBarcode</td><td align="center">object</td><td></td></tr><tr><td>Base64Data</td><td align="center">string</td><td></td></tr><tr><td>HasIncomeTaxWithholding</td><td align="center">bool</td><td></td></tr><tr><td>OldPrice</td><td align="center">double</td><td></td></tr></tbody></table>


# ProductImage

ProductImage modelinin alanları.

`OverPay.Gateways.Integration.Models.ProductImage` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Reference</td><td align="center">string</td><td>Product Referans Değeri</td></tr><tr><td>Data</td><td align="center">string</td><td></td></tr><tr><td>Extension</td><td align="center">string</td><td>Resim Uzantısı</td></tr></tbody></table>


# ProductSku

ProductSku modelinin alanları.

`OverPay.ViewModels.Product.ProductSku` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>ProductId</td><td align="center">integer</td><td></td></tr><tr><td>Product</td><td align="center">object</td><td></td></tr><tr><td>OrganizationId</td><td align="center">integer</td><td>İşlemi yapan Organizasyonun Id'si</td></tr><tr><td>PrivilegeId</td><td align="center">integer</td><td></td></tr><tr><td>PrivilegeFlags</td><td align="center">integer</td><td></td></tr><tr><td>Deleted</td><td align="center">bool</td><td>Silindi mi?</td></tr><tr><td>CreateDate</td><td align="center">date-time</td><td>İşlemin Oluşma Zamanı</td></tr><tr><td>UpdateDate</td><td align="center">date-time</td><td>İşlemin Güncellenme Zamanı</td></tr><tr><td>CreateUserId</td><td align="center">integer</td><td>Transaction'u Oluşturan User Id'si</td></tr><tr><td>UpdateUserId</td><td align="center">integer</td><td>Transaction'u Güncelleyen User Id'si</td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>SkuCodeName</td><td align="center">string</td><td></td></tr><tr><td>SkuFamilyId</td><td align="center">integer</td><td></td></tr><tr><td>SkuFamily</td><td align="center">object</td><td></td></tr><tr><td>Origin</td><td align="center">string</td><td></td></tr><tr><td>DisplayOrder</td><td align="center">integer</td><td></td></tr><tr><td>ShortCodeName</td><td align="center">string</td><td>Short Kod Değeri</td></tr><tr><td>BarcodeNo</td><td align="center">string</td><td></td></tr><tr><td>StockAmount</td><td align="center">double</td><td></td></tr></tbody></table>


# ProductUnit

ProductUnit modelinin alanları.

`OverPay.ViewModels.Product.ProductUnit` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>HasDecimal</td><td align="center">bool</td><td></td></tr><tr><td>Description</td><td align="center">string</td><td>Açıklama</td></tr><tr><td>TUIKCode</td><td align="center">string</td><td></td></tr><tr><td>UBLCode</td><td align="center">string</td><td></td></tr><tr><td>UBLName</td><td align="center">string</td><td></td></tr></tbody></table>


# PropertyDefinition

PropertyDefinition modelinin alanları.

`OverPay.Gateways.Integration.Models.PropertyDefinition` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Reference</td><td align="center">string</td><td>Product Referans Değeri</td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>Type</td><td align="center">string</td><td>Property Definition Type BKNZ. Referans Bilgiler ProductPropertyDefinitions</td></tr><tr><td>Description</td><td align="center">string</td><td>Açıklama</td></tr></tbody></table>


# PropertyValue

PropertyValue modelinin alanları.

`OverPay.Gateways.Integration.Models.PropertyValue` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Reference</td><td align="center">string</td><td>Product Referans Değeri</td></tr><tr><td>Value</td><td align="center">string</td><td></td></tr><tr><td>Deleted</td><td align="center">bool</td><td>Silindi mi?</td></tr></tbody></table>


# ResponseSale

ResponseSale modelinin alanları.

`OverPay.Gateways.Integration.Models.ExternalSalesIntegration.ResponseSale` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>EventId</td><td align="center">integer</td><td></td></tr><tr><td>OrganizationId</td><td align="center">integer</td><td>İşlemi yapan Organizasyonun Id'si</td></tr><tr><td>Deleted</td><td align="center">bool</td><td>Silindi mi?</td></tr><tr><td>CreateDate</td><td align="center">date-time</td><td>İşlemin Oluşma Zamanı</td></tr><tr><td>UpdateDate</td><td align="center">date-time</td><td>İşlemin Güncellenme Zamanı</td></tr><tr><td>CreateUserId</td><td align="center">integer</td><td>Transaction'u Oluşturan User Id'si</td></tr><tr><td>UpdateUserId</td><td align="center">integer</td><td>Transaction'u Güncelleyen User Id'si</td></tr><tr><td>CreateChannelId</td><td align="center">integer</td><td>Oluşturulan Kanal Id</td></tr><tr><td>CreateBranchId</td><td align="center">integer</td><td>Oluşturulan Şube Id</td></tr><tr><td>CreateScreenId</td><td align="center">integer</td><td>Oluşturulan Ekran Id</td></tr><tr><td>MerchantId</td><td align="center">integer</td><td>Mükellef Id Değeri</td></tr><tr><td>ApplicationId</td><td align="center">integer</td><td>Satış Uygulaması Id Değeri</td></tr><tr><td>TypeId</td><td align="center">integer</td><td>Tip Id Değeri</td></tr><tr><td>StatusId</td><td align="center">integer</td><td>Durum Id Değeri</td></tr><tr><td>MainStatusId</td><td align="center">integer</td><td></td></tr><tr><td>SaleDate</td><td align="center">date-time</td><td>Satış Tarihi</td></tr><tr><td>TerminalId</td><td align="center">integer</td><td>Terminal Id Değeri</td></tr><tr><td>CustomerId</td><td align="center">integer</td><td>Müşteri Id Değeri</td></tr><tr><td>GrossPrice</td><td align="center">double</td><td>Bürüt Tutar</td></tr><tr><td>TotalPrice</td><td align="center">double</td><td>Toplam Ödeme</td></tr><tr><td>TotalVATAmount</td><td align="center">double</td><td>Toplam Vergi Tutarı</td></tr><tr><td>StartTime</td><td align="center">date-time</td><td>Başlangıç Tarihi</td></tr><tr><td>EndTime</td><td align="center">date-time</td><td>Bitiş Tarihi</td></tr><tr><td>CancelReason</td><td align="center">string</td><td>İptal Değeri</td></tr><tr><td>CancelDate</td><td align="center">date-time</td><td>İptal Tarihi</td></tr><tr><td>Reserved01</td><td align="center">string</td><td></td></tr><tr><td>Reserved02</td><td align="center">string</td><td></td></tr><tr><td>Reserved03</td><td align="center">string</td><td></td></tr><tr><td>RelatedSaleId</td><td align="center">integer</td><td>İlgili Satış Id'si</td></tr><tr><td>RelatedSale</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/sale">Sale</a></td><td></td></tr><tr><td>RawDocumentId</td><td align="center">integer</td><td></td></tr><tr><td>SignedDocumentId</td><td align="center">integer</td><td></td></tr><tr><td>MultiPayment</td><td align="center">bool</td><td>Çoklu Ödeme</td></tr><tr><td>MultiDocument</td><td align="center">bool</td><td>Çoklu Döküman</td></tr><tr><td>TransactionReportId</td><td align="center">integer</td><td></td></tr><tr><td>InqueryHash</td><td align="center">string</td><td></td></tr><tr><td>OrderNo</td><td align="center">string</td><td></td></tr><tr><td>GMUVersion</td><td align="center">string</td><td>Satışın GMU Versiyonu</td></tr><tr><td>Hash</td><td align="center">string</td><td></td></tr><tr><td>RandomNumber</td><td align="center">string</td><td></td></tr><tr><td>SaleNumber</td><td align="center">string</td><td>Satışın saleNumber değeri</td></tr><tr><td>RefererApp</td><td align="center">string</td><td>SAtışın UID değeri</td></tr><tr><td>CustomerPartyId</td><td align="center">integer</td><td></td></tr><tr><td>RefererAppVersion</td><td align="center">string</td><td></td></tr><tr><td>CancelUser</td><td align="center">integer</td><td>İptal Eden Kullanıcı</td></tr><tr><td>CancelVerifier</td><td align="center">integer</td><td></td></tr><tr><td>NotificationPhone</td><td align="center">string</td><td>Bildirim Gidecek Telefon</td></tr><tr><td>NotificationEMail</td><td align="center">string</td><td>Bildirim Gidecek Email</td></tr><tr><td>OwnerBranchId</td><td align="center">integer</td><td></td></tr><tr><td>TerminalVersion</td><td align="center">string</td><td>Terminal Versiyon</td></tr><tr><td>SuspendTag</td><td align="center">string</td><td></td></tr><tr><td>ConvertedTotal</td><td align="center">double</td><td></td></tr><tr><td>ConversionCurrencyId</td><td align="center">integer</td><td></td></tr><tr><td>ConversionRate</td><td align="center">double</td><td></td></tr><tr><td>SaleUID</td><td align="center">string</td><td>Satış UID Değeri</td></tr><tr><td>TerminalSerialNumber</td><td align="center">string</td><td></td></tr><tr><td>BankTerminalId</td><td align="center">string</td><td></td></tr><tr><td>Payments</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/paymentwithonlinepayment">PaymentWithOnlinePayment</a>></td><td>Ödemeler</td></tr><tr><td>SaleItems</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/saleitembase">SaleItemBase</a>></td><td></td></tr><tr><td>Documents</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/documentmodel">DocumentModel</a>></td><td>Satışa ait finansal belgeler</td></tr><tr><td>ExternalPayments</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/baseexternalpayment">BaseExternalPayment</a>></td><td>Satışa ait harici ödemeler</td></tr><tr><td>CustomerParty</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/basecustomerparty">BaseCustomerParty</a></td><td></td></tr><tr><td>Customer</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/basecustomerparty">BaseCustomerParty</a></td><td></td></tr></tbody></table>


# Sale

Sale modelinin alanları.

`OverPay.ViewModels.Sales.Sale` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>EventId</td><td align="center">integer</td><td></td></tr><tr><td>OrganizationId</td><td align="center">integer</td><td>İşlemi yapan Organizasyonun Id'si</td></tr><tr><td>Deleted</td><td align="center">bool</td><td>Silindi mi?</td></tr><tr><td>CreateDate</td><td align="center">date-time</td><td>İşlemin Oluşma Zamanı</td></tr><tr><td>UpdateDate</td><td align="center">date-time</td><td>İşlemin Güncellenme Zamanı</td></tr><tr><td>CreateUserId</td><td align="center">integer</td><td>Transaction'u Oluşturan User Id'si</td></tr><tr><td>UpdateUserId</td><td align="center">integer</td><td>Transaction'u Güncelleyen User Id'si</td></tr><tr><td>CreateChannelId</td><td align="center">integer</td><td>Oluşturulan Kanal Id</td></tr><tr><td>CreateBranchId</td><td align="center">integer</td><td>Oluşturulan Şube Id</td></tr><tr><td>CreateScreenId</td><td align="center">integer</td><td>Oluşturulan Ekran Id</td></tr><tr><td>MerchantId</td><td align="center">integer</td><td>Mükellef Id Değeri</td></tr><tr><td>Merchant</td><td align="center">object</td><td></td></tr><tr><td>ApplicationId</td><td align="center">integer</td><td>Satış Uygulaması Id Değeri</td></tr><tr><td>Application</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/salesapplication">SalesApplication</a></td><td></td></tr><tr><td>TypeId</td><td align="center">integer</td><td>Tip Id Değeri</td></tr><tr><td>Type</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/saletype">SaleType</a></td><td>Property Definition Type BKNZ. Referans Bilgiler ProductPropertyDefinitions</td></tr><tr><td>StatusId</td><td align="center">integer</td><td>Durum Id Değeri</td></tr><tr><td>Status</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/salestatus">SaleStatus</a></td><td></td></tr><tr><td>SaleDate</td><td align="center">date-time</td><td>Satış Tarihi</td></tr><tr><td>TerminalId</td><td align="center">integer</td><td>Terminal Id Değeri</td></tr><tr><td>Terminal</td><td align="center">object</td><td></td></tr><tr><td>TerminalSerialNumber</td><td align="center">string</td><td></td></tr><tr><td>CustomerId</td><td align="center">integer</td><td>Müşteri Id Değeri</td></tr><tr><td>Customer</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/customer">Customer</a></td><td></td></tr><tr><td>GrossPrice</td><td align="center">double</td><td>Bürüt Tutar</td></tr><tr><td>TotalPrice</td><td align="center">double</td><td>Toplam Ödeme</td></tr><tr><td>TotalVATAmount</td><td align="center">double</td><td>Toplam Vergi Tutarı</td></tr><tr><td>StartTime</td><td align="center">date-time</td><td>Başlangıç Tarihi</td></tr><tr><td>EndTime</td><td align="center">date-time</td><td>Bitiş Tarihi</td></tr><tr><td>CancelReason</td><td align="center">string</td><td>İptal Değeri</td></tr><tr><td>CancelDate</td><td align="center">date-time</td><td>İptal Tarihi</td></tr><tr><td>Reserved01</td><td align="center">string</td><td></td></tr><tr><td>Reserved02</td><td align="center">string</td><td></td></tr><tr><td>Reserved03</td><td align="center">string</td><td></td></tr><tr><td>RelatedSaleId</td><td align="center">integer</td><td>İlgili Satış Id'si</td></tr><tr><td>RelatedSale</td><td align="center">object</td><td></td></tr><tr><td>RawDocumentId</td><td align="center">integer</td><td></td></tr><tr><td>RawDocument</td><td align="center">object</td><td></td></tr><tr><td>SignedDocumentId</td><td align="center">integer</td><td></td></tr><tr><td>SignedDocument</td><td align="center">object</td><td></td></tr><tr><td>MultiPayment</td><td align="center">bool</td><td>Çoklu Ödeme</td></tr><tr><td>MultiDocument</td><td align="center">bool</td><td>Çoklu Döküman</td></tr><tr><td>TransactionReportId</td><td align="center">integer</td><td></td></tr><tr><td>TransactionReport</td><td align="center">object</td><td></td></tr><tr><td>InqueryHash</td><td align="center">string</td><td></td></tr><tr><td>OrderNo</td><td align="center">string</td><td></td></tr><tr><td>GMUVersion</td><td align="center">string</td><td>Satışın GMU Versiyonu</td></tr><tr><td>Hash</td><td align="center">string</td><td></td></tr><tr><td>RandomNumber</td><td align="center">string</td><td></td></tr><tr><td>SaleNumber</td><td align="center">string</td><td>Satışın saleNumber değeri</td></tr><tr><td>RefererApp</td><td align="center">string</td><td>SAtışın UID değeri</td></tr><tr><td>CustomerPartyId</td><td align="center">integer</td><td></td></tr><tr><td>CustomerParty</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/customerparty">CustomerParty</a></td><td></td></tr><tr><td>RefererAppVersion</td><td align="center">string</td><td></td></tr><tr><td>CancelUser</td><td align="center">integer</td><td>İptal Eden Kullanıcı</td></tr><tr><td>CancelVerifier</td><td align="center">integer</td><td></td></tr><tr><td>NotificationPhone</td><td align="center">string</td><td>Bildirim Gidecek Telefon</td></tr><tr><td>NotificationEMail</td><td align="center">string</td><td>Bildirim Gidecek Email</td></tr><tr><td>OwnerBranchId</td><td align="center">integer</td><td></td></tr><tr><td>OwnerBranch</td><td align="center">object</td><td></td></tr><tr><td>TerminalVersion</td><td align="center">string</td><td>Terminal Versiyon</td></tr><tr><td>SuspendTag</td><td align="center">string</td><td></td></tr><tr><td>ConvertedTotal</td><td align="center">double</td><td></td></tr><tr><td>ConversionCurrencyId</td><td align="center">integer</td><td></td></tr><tr><td>ConversionCurrency</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/financialcurrency">FinancialCurrency</a></td><td></td></tr><tr><td>ConversionRate</td><td align="center">double</td><td></td></tr><tr><td>CancelRequested</td><td align="center">bool</td><td></td></tr><tr><td>SaleUid</td><td align="center">string</td><td></td></tr><tr><td>StatusDetail</td><td align="center">string</td><td></td></tr><tr><td>DocumentNote</td><td align="center">string</td><td></td></tr><tr><td>TerminalProcessId</td><td align="center">integer</td><td></td></tr><tr><td>IntegrationTypeId</td><td align="center">integer</td><td>Entegrasyon tipi Id değeri</td></tr><tr><td>IntegrationType</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/integrationtype">IntegrationType</a></td><td>Entegrasyon tipi</td></tr><tr><td>IntegrationEntryMethod</td><td align="center">string</td><td></td></tr><tr><td>ExternalAppId</td><td align="center">integer</td><td>Harici uygulama Id değeri</td></tr><tr><td>ExternalApp</td><td align="center">object</td><td>Harici uygulama</td></tr><tr><td>SaleDay</td><td align="center">date-time</td><td></td></tr><tr><td>AddedSaleItems</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/saleitem">SaleItem</a>></td><td>Satış Kalemleri</td></tr><tr><td>RemovedSaleItems</td><td align="center">array&#x3C;object></td><td></td></tr><tr><td>AddedPayments</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/payment">Payment</a>></td><td>Satış Ödemeleri</td></tr><tr><td>FinancialDocuments</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/financialdocument">FinancialDocument</a>></td><td></td></tr><tr><td>FinancialDocumentType</td><td align="center">object</td><td></td></tr><tr><td>AddedPriceEffects</td><td align="center">array&#x3C;object></td><td></td></tr><tr><td>InvoiceNo</td><td align="center">string</td><td></td></tr><tr><td>DocumentType</td><td align="center">string</td><td></td></tr><tr><td>FinancialDocumentNo</td><td align="center">string</td><td></td></tr><tr><td>SendPhoneNotification</td><td align="center">bool</td><td></td></tr><tr><td>SendEMailNotification</td><td align="center">bool</td><td></td></tr><tr><td>TerminalKey</td><td align="center">string</td><td>Terminal Uid Değeri</td></tr><tr><td>UblSaleItems</td><td align="center">array&#x3C;object></td><td></td></tr><tr><td>IsHasGenericProduct</td><td align="center">bool</td><td></td></tr><tr><td>IsAnynomousCustomer</td><td align="center">bool</td><td></td></tr><tr><td>IsOffline</td><td align="center">bool</td><td></td></tr><tr><td>CurrencyCode</td><td align="center">string</td><td>Para Birimi Kodu BKNZ. CurrencyCode</td></tr><tr><td>RefundedSaleItems</td><td align="center">array&#x3C;object></td><td></td></tr><tr><td>Bill</td><td align="center">object</td><td></td></tr><tr><td>MediatorRefundableAmount</td><td align="center">object</td><td></td></tr><tr><td>ItemTaxes</td><td align="center">array&#x3C;object></td><td>Kalem vergileri</td></tr><tr><td>CurrencyMediatorRefundableAmount</td><td align="center">object</td><td></td></tr><tr><td>CurrencyReturnableAmount</td><td align="center">object</td><td></td></tr><tr><td>CustomerName</td><td align="center">string</td><td></td></tr><tr><td>TraceTag</td><td align="center">string</td><td></td></tr><tr><td>IsRawSale</td><td align="center">bool</td><td></td></tr></tbody></table>


# SaleItem

SaleItem modelinin alanları.

`OverPay.ViewModels.Sales.SaleItem` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>EventId</td><td align="center">integer</td><td></td></tr><tr><td>OrganizationId</td><td align="center">integer</td><td>İşlemi yapan Organizasyonun Id'si</td></tr><tr><td>Deleted</td><td align="center">bool</td><td>Silindi mi?</td></tr><tr><td>CreateDate</td><td align="center">date-time</td><td>İşlemin Oluşma Zamanı</td></tr><tr><td>UpdateDate</td><td align="center">date-time</td><td>İşlemin Güncellenme Zamanı</td></tr><tr><td>CreateUserId</td><td align="center">integer</td><td>Transaction'u Oluşturan User Id'si</td></tr><tr><td>UpdateUserId</td><td align="center">integer</td><td>Transaction'u Güncelleyen User Id'si</td></tr><tr><td>CreateChannelId</td><td align="center">integer</td><td>Oluşturulan Kanal Id</td></tr><tr><td>CreateBranchId</td><td align="center">integer</td><td>Oluşturulan Şube Id</td></tr><tr><td>CreateScreenId</td><td align="center">integer</td><td>Oluşturulan Ekran Id</td></tr><tr><td>SaleId</td><td align="center">integer</td><td>Satış Id'si</td></tr><tr><td>Sale</td><td align="center">object</td><td></td></tr><tr><td>StatusId</td><td align="center">integer</td><td>Durum Id Değeri</td></tr><tr><td>Status</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/itemstatus">ItemStatus</a></td><td></td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>ItemNo</td><td align="center">integer</td><td></td></tr><tr><td>InsertTime</td><td align="center">date-time</td><td></td></tr><tr><td>ProductId</td><td align="center">integer</td><td></td></tr><tr><td>Product</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/product">Product</a></td><td></td></tr><tr><td>UnitId</td><td align="center">integer</td><td></td></tr><tr><td>Unit</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/productunit">ProductUnit</a></td><td></td></tr><tr><td>ItemQuantity</td><td align="center">double</td><td></td></tr><tr><td>UnitPriceAmount</td><td align="center">double</td><td>Birim Tutar</td></tr><tr><td>GrossPriceAmount</td><td align="center">double</td><td>Bürüt Tutar</td></tr><tr><td>TotalPriceAmount</td><td align="center">double</td><td>Toplam Tutar</td></tr><tr><td>VATAmount</td><td align="center">double</td><td></td></tr><tr><td>VATRate</td><td align="center">double</td><td></td></tr><tr><td>Barcode</td><td align="center">string</td><td>Barkod</td></tr><tr><td>QRCode</td><td align="center">string</td><td></td></tr><tr><td>StockReference</td><td align="center">string</td><td>Stok Referans Değeri</td></tr><tr><td>CancelReason</td><td align="center">string</td><td>İptal Değeri</td></tr><tr><td>CancelDate</td><td align="center">date-time</td><td>İptal Tarihi</td></tr><tr><td>ReservedText</td><td align="center">string</td><td></td></tr><tr><td>UnitBaseAmount</td><td align="center">double</td><td></td></tr><tr><td>UnitName</td><td align="center">string</td><td>Birim Adı BKNZ. Referans Bilgiler ProductUnitNames</td></tr><tr><td>TaxGroupId</td><td align="center">integer</td><td></td></tr><tr><td>TaxGroup</td><td align="center">object</td><td></td></tr><tr><td>IsGeneric</td><td align="center">bool</td><td>Generic Ürün</td></tr><tr><td>SkuId</td><td align="center">integer</td><td></td></tr><tr><td>Sku</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/productsku">ProductSku</a></td><td></td></tr><tr><td>StockTransactionId</td><td align="center">integer</td><td></td></tr><tr><td>StockTransaction</td><td align="center">object</td><td></td></tr><tr><td>ConvertedTotal</td><td align="center">double</td><td></td></tr><tr><td>RelatedSaleItemId</td><td align="center">integer</td><td></td></tr><tr><td>RelatedSaleItem</td><td align="center">object</td><td></td></tr><tr><td>SaleDay</td><td align="center">date-time</td><td></td></tr><tr><td>TicketNumber</td><td align="center">string</td><td></td></tr><tr><td>TicketHolderName</td><td align="center">string</td><td></td></tr><tr><td>TicketHolderIdNo</td><td align="center">string</td><td></td></tr><tr><td>TempId</td><td align="center">string</td><td></td></tr><tr><td>ItemPayments</td><td align="center">array&#x3C;object></td><td></td></tr><tr><td>ReturnedQuantity</td><td align="center">double</td><td></td></tr><tr><td>ReturnedAmount</td><td align="center">double</td><td></td></tr><tr><td>ReturnableQuantity</td><td align="center">double</td><td></td></tr><tr><td>ReturnableAmount</td><td align="center">double</td><td></td></tr><tr><td>InvoiceCollection</td><td align="center">object</td><td>Fatura tahsilat bilgisi</td></tr><tr><td>MedicalItemDatas</td><td align="center">array&#x3C;object></td><td>Medikal ürün bilgileri</td></tr></tbody></table>


# SaleItemBase

SaleItemBase modelinin alanları.

`OverPay.Records.Sales.SaleItemBase` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>SaleItemId</td><td align="center">integer</td><td></td></tr><tr><td>SaleId</td><td align="center">integer</td><td>Satış Id'si</td></tr><tr><td>StatusId</td><td align="center">integer</td><td>Durum Id Değeri</td></tr><tr><td>ItemName</td><td align="center">string</td><td>Kalem adı</td></tr><tr><td>ItemQuantity</td><td align="center">double</td><td></td></tr><tr><td>UnitPriceAmount</td><td align="center">double</td><td>Birim Tutar</td></tr><tr><td>GrossPriceAmount</td><td align="center">double</td><td>Bürüt Tutar</td></tr><tr><td>TotalPriceAmount</td><td align="center">double</td><td>Toplam Tutar</td></tr><tr><td>VatAmount</td><td align="center">double</td><td>KDV tutarı</td></tr><tr><td>VatRate</td><td align="center">double</td><td></td></tr><tr><td>ProductId</td><td align="center">integer</td><td></td></tr><tr><td>Barcode</td><td align="center">string</td><td>Barkod</td></tr><tr><td>Reserved</td><td align="center">string</td><td></td></tr><tr><td>InvoiceCollection</td><td align="center">object</td><td>Fatura tahsilat bilgisi</td></tr><tr><td>MedicalItemDatas</td><td align="center">array&#x3C;<a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/medicalitemdatabase">MedicalItemDataBase</a>></td><td>Medikal ürün bilgileri</td></tr></tbody></table>


# SalesApplication

SalesApplication modelinin alanları.

`OverPay.ViewModels.Sales.SalesApplication` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>MainDocumentTypeId</td><td align="center">integer</td><td></td></tr><tr><td>MainDocumentType</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/mainfinancialdocumenttype">MainFinancialDocumentType</a></td><td>Ana Döküman Tipi Adı</td></tr><tr><td>IsActive</td><td align="center">bool</td><td></td></tr><tr><td>IsInternal</td><td align="center">bool</td><td></td></tr><tr><td>LaunchPath</td><td align="center">string</td><td></td></tr><tr><td>AutoSequence</td><td align="center">bool</td><td></td></tr><tr><td>GenericProductOnly</td><td align="center">bool</td><td></td></tr><tr><td>TerminalTypeId</td><td align="center">integer</td><td></td></tr><tr><td>TerminalType</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/terminaltype">TerminalType</a></td><td></td></tr><tr><td>DocumentCreatorTypeId</td><td align="center">integer</td><td></td></tr><tr><td>DocumentCreatorType</td><td align="center"><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/pavopayws-servis-dokumani/modeller/documentcreatortype">DocumentCreatorType</a></td><td></td></tr><tr><td>DisplayName</td><td align="center">string</td><td></td></tr><tr><td>HasProductManagement</td><td align="center">bool</td><td></td></tr><tr><td>HasPriceQuery</td><td align="center">bool</td><td></td></tr><tr><td>SaleAppId</td><td align="center">integer</td><td></td></tr><tr><td>SaleApp</td><td align="center">object</td><td></td></tr><tr><td>DocumentProfileId</td><td align="center">integer</td><td></td></tr><tr><td>DocumentProfile</td><td align="center">object</td><td></td></tr></tbody></table>


# SaleStatus

SaleStatus modelinin alanları.

`OverPay.ViewModels.Sales.SaleStatus` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>MainStatusId</td><td align="center">integer</td><td></td></tr><tr><td>MainStatus</td><td align="center">object</td><td></td></tr><tr><td>Description</td><td align="center">string</td><td>Açıklama</td></tr><tr><td>Cancellable</td><td align="center">bool</td><td></td></tr></tbody></table>


# SaleType

SaleType modelinin alanları.

`OverPay.ViewModels.Sales.SaleType` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>Description</td><td align="center">string</td><td>Açıklama</td></tr></tbody></table>


# Stock

Stock modelinin alanları.

`OverPay.Gateways.Integration.Models.Stock` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>ProductReference</td><td align="center">string</td><td>Ürün Referans Değeri</td></tr><tr><td>AmountOfStock</td><td align="center">double</td><td>Stok Miktarı</td></tr><tr><td>MinStockAlert</td><td align="center">double</td><td>Minimum Stok Alarm</td></tr><tr><td>CriticalStock</td><td align="center">double</td><td>Krtik Stok</td></tr><tr><td>WarehouseName</td><td align="center">string</td><td>Depo Adı</td></tr><tr><td>IsDeleted</td><td align="center">bool</td><td>Silinecek mi?</td></tr></tbody></table>


# StockTransaction

StockTransaction modelinin alanları.

`OverPay.Gateways.Integration.Models.StockTransaction` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>ProductReference</td><td align="center">string</td><td>Ürün Referans Değeri</td></tr><tr><td>WarehouseName</td><td align="center">string</td><td>Depo Adı</td></tr><tr><td>IncomingAmount</td><td align="center">double</td><td>Gelen Miktart</td></tr><tr><td>OutgoingAmount</td><td align="center">double</td><td>Çıkan Miktar</td></tr><tr><td>PriceAmount</td><td align="center">double</td><td>Fiyat Tutarı</td></tr><tr><td>Direction</td><td align="center">string</td><td>Yön</td></tr><tr><td>Description</td><td align="center">string</td><td>Açıklama</td></tr></tbody></table>


# TaxOffice

TaxOffice modelinin alanları.

`OverPay.ViewModels.Tax.TaxOffice` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>Code</td><td align="center">string</td><td></td></tr><tr><td>Note</td><td align="center">string</td><td></td></tr></tbody></table>


# TerminalSaleReport

TerminalSaleReport modelinin alanları.

`OverPay.Gateways.Integration.Models.ExternalSalesIntegration.TerminalSaleReport` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>TerminalId</td><td align="center">integer</td><td>Terminal Id değeri</td></tr><tr><td>FinancialDocumentType</td><td align="center">string</td><td>Belge tipi</td></tr><tr><td>PaymentMediatorType</td><td align="center">string</td><td>Ödeme aracısı</td></tr><tr><td>PaymentType</td><td align="center">string</td><td>Ödeme tipi</td></tr><tr><td>VATRate</td><td align="center">double</td><td>KDV oranı</td></tr><tr><td>VATAmount</td><td align="center">double</td><td>KDV tutarı</td></tr><tr><td>SalesCount</td><td align="center">integer</td><td>Satış adedi</td></tr><tr><td>PaymentCount</td><td align="center">integer</td><td>Ödeme adedi</td></tr><tr><td>SalesAmount</td><td align="center">double</td><td>Satış tutarı</td></tr><tr><td>TotalConvertedAmount</td><td align="center">double</td><td>TL karşılığı toplam tutar</td></tr><tr><td>OwnerBranch</td><td align="center">string</td><td>Şube adı</td></tr><tr><td>RelatedAccount</td><td align="center">string</td><td>İlgili hesap (kartlı ödemelerde banka adı, nakit ödemelerde Nakit)</td></tr><tr><td>CurrencyName</td><td align="center">string</td><td>Para birimi adı</td></tr><tr><td>CurrencyCode</td><td align="center">string</td><td>Para birimi kodu (ör. TRY)</td></tr><tr><td>AmountExcludingVat</td><td align="center">double</td><td>KDV hariç tutar</td></tr><tr><td>BaseAmount</td><td align="center">double</td><td>Matrah</td></tr><tr><td>Status</td><td align="center">string</td><td>Satış durumu (Tamamlandı veya İptal Edildi)</td></tr></tbody></table>


# TerminalType

TerminalType modelinin alanları.

`OverPay.ViewModels.SalesTerminal.TerminalType` modelinin alanlarıdır.

***

<table><thead><tr><th width="236">Anahtar</th><th width="150" align="center">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id</td><td align="center">integer</td><td>Id Değeri</td></tr><tr><td>Name</td><td align="center">string</td><td>İsim Değeri</td></tr><tr><td>Notes</td><td align="center">string</td><td></td></tr></tbody></table>


# Sıkça Sorulan Sorular

PavoPay entegrasyonuna başlarken, satış yaparken ve bir sorunla karşılaştığınızda en çok sorulan sorular.

PavoPay entegrasyonunu planlarken, geliştirirken ve günlük kullanımda en çok sorulan sorular aşağıda dört bölümde toplanmıştır. Bir soruya tıklayarak cevabını açabilirsiniz.

{% hint style="info" %}
Cevabını bulamadığınız bir soru olursa <info@pavo.com.tr> adresine yazın. Size hızlı dönebilmemiz için e-postanıza POS cihazının **seri numarasını**, işlemin **tarih-saatini** ve varsa **hata kodunu** ekleyin.
{% endhint %}

***

## Başlarken

<details>

<summary>Entegrasyona başlamak için neye ihtiyacım var?</summary>

1. **PavoPay yüklü bir Pavo POS cihazı.**
2. **Uygulamanıza uygun bir entegrasyon yöntemi.** Hangisini seçeceğinizi bir sonraki soruda bulabilirsiniz.
3. **Cloud veya UniCloud kullanacaksanız API erişim bilgileri.** `appToken` ve `apiKey` bilgilerini Pavo ekibinden alırsınız. REST ve Intent için API anahtarı gerekmez.

Cloud ile ilk ödeme talebini adım adım göndermek için: [Hızlı Başlangıç](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-musteri-entegrasyonu/hizli-baslangic). UniCloud'da aynı akış iki adımlı kimlik doğrulama ve `CreateLinkRequest` ile yapılır: [Cloud'dan UniCloud'a Geçiş](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/clouddan-uniclouda-gecis)

</details>

<details>

<summary>Hangi entegrasyon yöntemini seçmeliyim?</summary>

Seçim, uygulamanızın POS cihazına göre nerede çalıştığına bağlıdır:

| Uygulamanız nerede çalışıyor?                      | Önerilen yöntem |
| -------------------------------------------------- | --------------- |
| Aynı mağazadaki bir kasa, bilgisayar veya tablet   | REST            |
| POS cihazının kendisinde (Android uygulaması)      | Intent          |
| Farklı bir ağda, bulutta veya merkezi bir sunucuda | UniCloud        |

Uzaktan bağlanacaksanız Cloud yerine **UniCloud** kullanın. UniCloud, cihaz kapansa veya internet kesilse bile yarım kalan işlemi kaldığı yerden tamamlar.

POS cihazında aynı anda yalnızca bir entegrasyon yöntemi aktif olabilir; aktif yöntem cihazın **Ayarlar** menüsünden seçilir.

Detaylı karşılaştırma: [Entegrasyon Yöntemi Seçimi](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari-giris/entegrasyon-yontemi-secimi)

</details>

<details>

<summary>Test yapabileceğim bir ortam var mı?</summary>

REST ve Intent entegrasyonlarında uygulamanız doğrudan PavoPay yüklü POS cihazıyla haberleşir; test için bir POS cihazı gerekir. Geliştirme sırasında REST'in HTTP portunu (4568) kullanabilirsiniz; canlıda HTTPS portuna (4567) geçin.

Cloud entegrasyonunun demo ortam adresi [Cloud'dan UniCloud'a Geçiş](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/clouddan-uniclouda-gecis) sayfasında yer alır.

Test cihazı ve erişim bilgileri için <info@pavo.com.tr> adresine yazın.

</details>

<details>

<summary>Canlıya geçmeden önce nelere dikkat etmeliyim?</summary>

Canlıya geçmeden önce aşağıdaki listeyi kontrol edin:

* [ ] `RefererApp` alanına uygulamanızın **resmi ticari adını**, `RefererAppVersion` alanına **gerçek sürüm numarasını** yazıyorsunuz. İkisi de regülasyon gereği zorunludur.
* [ ] Her satışa benzersiz bir `OrderNo` veriyorsunuz.
* [ ] Yanıtı gelmeyen bir satışı `OrderNo` ile sorgulayan bir akışınız var ([Günlük Kullanımda](#gunluk-kullanimda) bölümündeki ilk soru).
* [ ] POS'a aynı anda tek istek gönderiyor, yeni isteği önceki yanıt geldikten sonra gönderiyorsunuz.
* [ ] REST kullanıyorsanız HTTPS portuna (4567) bağlanıyorsunuz.
* [ ] Birden fazla kasa aynı POS'u kullanıyorsa işlem sıra numarasını kasalar arasında ortak tutuyorsunuz.
* [ ] `ReceiptWidth` değeri cihazınızın fiş kâğıdıyla (`58mm` / `80mm`) aynı.
* [ ] İptal, kısmi iade ve gün sonu akışlarını test ettiniz.

</details>

***

## PavoPay ile Neler Yapabilirim?

<details>

<summary>Hangi satış türleri destekleniyor?</summary>

| Satış türü                                                                                                                                               | Ne için kullanılır?                                                                                   |
| -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| [Standart satış](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/completesale)        | Ürün veya hizmet satışı; en yaygın işlem                                                              |
| [Avans ödeme](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/advancesale)            | Henüz teslim edilmemiş ürün veya hizmet için ön ödeme / kapora almak                                  |
| [Cari ödeme](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/currentsale)             | Müşterinin cari hesabına fatura bilgileriyle tahsilat yapmak                                          |
| [Kuyum satışı](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/jewellerysale)         | Gram fiyatı, ağırlık ve işçilik bilgisiyle kuyum satışı                                               |
| [Fatura tahsilatı](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/collectioninvoice) | Elektrik, su, doğalgaz, telefon gibi kurum faturalarını tahsil etmek (tek işlemde en fazla 15 fatura) |

Bu satışların iptal ve iadesi için bkz. [Günlük Kullanımda](#gunluk-kullanimda).

</details>

<details>

<summary>Ödeme yöntemini kasiyer mi seçer, uygulamam mı belirler?</summary>

İkisi de mümkündür:

* **Kasiyer seçsin:** `PaymentInformations` alanını göndermeyin. Ödeme yöntemi POS ekranında seçilir.
* **Uygulamanız belirlesin:** `PaymentInformations` alanında ödeme aracını ve tutarını gönderin. POS ödemeyi doğrudan bu bilgilerle alır.

Satışta yalnızca belirli ödeme araçlarına izin vermek için bunları `AllowedPaymentMediators` alanında listeleyin.

Detay: [PaymentInformations](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/paymentinformations)

</details>

<details>

<summary>Tek satışta birden fazla ödeme yöntemi (örneğin nakit + kart) alabilir miyim?</summary>

Evet. `PaymentInformations` listesine her ödeme aracını tutarıyla birlikte ayrı bir satır olarak ekleyin; POS ödemeleri listedeki sırayla alır. Ödemelerin toplamı satış tutarına eşit olmalıdır.

Nakit ödemede müşterinin verdiği tutarı `GivenAmount` alanıyla gönderirseniz para üstü otomatik hesaplanır.

Gider Pusulası'nda parçalı ödeme desteklenmez.

Örnek istek: [StartSaleWithItems — Karışık Ödeme](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/startsalewithitems-sepet-ile-satis-baslat)

</details>

<details>

<summary>Taksitli satış yapabilir miyim?</summary>

Evet. Taksit sayısını `InstallmentCount` alanıyla gönderin:

* `ShowCreditCardMenu: false` gönderirseniz sizin gönderdiğiniz taksit sayısı uygulanır.
* `ShowCreditCardMenu: true` gönderirseniz kredi kartı menüsü açılır ve POS ekranında seçilen taksit sayısı geçerli olur.

Detay: [Sale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/sale)

</details>

<details>

<summary>Döviz ile satış yapabilir miyim?</summary>

Evet, terminalinizde dövizli satışı destekleyen bir ödeme aracı tanımlıysa. Satışta para birimini `CurrencyCode` (örn. `USD`, `EUR`), kuru `ExchangeRate` alanıyla gönderin. TL dışındaki para birimlerinde kur zorunludur.

Terminalde dövizli satışa yetkili bir ödeme aracı yoksa 106, 107 veya 108 hatası döner; bu durumda Pavo ile iletişime geçin.

Para birimi kodları: [Currency Code Tablosu](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/bilgilendirme/referans-bilgiler#currency-code-tablosu)

</details>

<details>

<summary>Yemek kartı ile ödeme alabilir miyim?</summary>

Evet. Multinet, Metropol, Pluxee (Sodexo), Ticket Restaurant, Setcard, TokenFlex, Paye ve iWallet gibi yemek kartları desteklenir. Hangi kartları kabul edebileceğiniz terminalinizin tanımına bağlıdır. Güncel listeyi [PaymentMediators](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/paymentmediators-odeme-aracilarini-getir) servisiyle alabilirsiniz.

Yemek kartı gün sonu nüshası için: [PrintOutFoodEodCopy](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/printoutfoodeodcopy-yemek-karti-gun-sonu-nushasi)

</details>

<details>

<summary>Ödemeyi kendi sistemimde aldım. PavoPay'e nasıl bildiririm?</summary>

Ödemeyi kendi uygulamanız aldıysa (örneğin online ödeme veya kendi ödeme altyapınız), tahsilat bilgisini satışta `ExternalPayments` alanıyla gönderin.

Bu alanda yalnızca terminalde **harici** olarak tanımlı ödeme araçları kullanılabilir. Tanımlı olmayan bir ödeme aracı gönderilirse 64 hatası döner.

Detay: [ExternalPayments](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/externalpayments)

</details>

<details>

<summary>İndirim veya artırım uygulayabilir miyim?</summary>

Evet, hem tek bir ürüne (satır bazlı) hem de satışın tamamına (satış bazlı). İndirim ve artırımları `PriceEffect` alanıyla oran (`Rate`) **veya** tutar (`Amount`) olarak gönderin; ikisini aynı anda göndermeyin.

Önce satır bazlı, ardından satış bazlı indirim/artırım hesaplanır. Ödeme tutarı bu hesaplamadan sonra çıkan toplama eşit olmalıdır.

Detay: [PriceEffect](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/priceeffect) · [Price Effect Type](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/bilgilendirme/referans-bilgiler#price-effect-type)

</details>

<details>

<summary>Kurumsal bir müşteriye vergi numarasıyla fatura düzenleyebilir miyim?</summary>

Evet. Müşteri nihai tüketici değilse bilgilerini `CustomerParty` alanında gönderin. Tüzel kişilerde şirket adı, vergi numarası ve vergi dairesi zorunludur. Vergi dairesi kodu yanlış gönderilirse satış hata alır.

Müşteri bilgilerini doldurmak için iki yardımcı yol vardır:

* [QueryCustomerInfo](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/querycustomerinfo-gib-mukellef-sorgula) ile VKN veya TCKN'den müşterinin mükellef bilgilerini GİB'den sorgulayabilirsiniz.
* `AskCustomer: true` gönderirseniz ödeme ekranından önce müşteri ekranı açılır; kasiyer mevcut bir müşteriyi seçebilir veya yeni müşteri ekleyebilir.

Detay: [CustomerParty](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/customerparty)

</details>

<details>

<summary>Fişe kendi mesajlarımı (kampanya, not, sadakat puanı vb.) ekleyebilir miyim?</summary>

Evet. Fişin üst kısmı için `TopPrintableItems`, alt kısmı için `BottomPrintableItems` alanlarıyla metin, çizgi, boşluk ve liste ekleyebilirsiniz.

`DocumentNote` alanına yazdığınız not ise e-belgenin not alanında görünür.

Detay: [TopPrintableItems](https://github.com/overtech-bt/Gitbook-Pavo-Docs/tree/main/PavoDocs/Pavo-507-Entegrasyon-Dokumanı/modeller/topprintableitems.md) · [BottomPrintableItems](https://github.com/overtech-bt/Gitbook-Pavo-Docs/tree/main/PavoDocs/Pavo-507-Entegrasyon-Dokumanı/modeller/bottomprintableitems.md)

</details>

<details>

<summary>Müşteriye fişi dijital olarak iletebilir miyim?</summary>

Evet. [ReceiptInformation](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation) içinde `ReceiptImageEnabled: true` gönderirseniz fişin görüntüsü yanıtta base64 olarak döner. Bu görüntüyü kendi kanalınızdan (uygulama, e-posta, WhatsApp vb.) müşteriye iletebilirsiniz. Fişi JSON veya düz metin olarak almak için `ReceiptJsonEnabled` ve `ReceiptTextEnabled` alanlarını kullanın.

e-Belgenin müşteriye hangi yolla iletileceğini `SendEMailNotification` (e-posta) ve `SendPhoneNotification` (SMS) alanlarıyla belirtirsiniz; iletişim bilgisi `NotificationEMail` ve `NotificationPhone` alanlarında gönderilir. Seçilen yol e-belgenin üzerinde "E-Belge iletim usulü" olarak yer alır.

</details>

<details>

<summary>Birden fazla kasa aynı POS cihazını kullanabilir mi?</summary>

Evet. REST entegrasyonunda tüm kasalar aynı `Fingerprint` değeriyle tek bir POS'a istek gönderebilir. POS aynı anda yalnızca bir işlem yapar; kasalardan gelen istekler sırayla işlenmelidir.

Kasaların işlem sıra numarasını (`TransactionSequence`) ortak bir yerden, örneğin paylaşılan bir veritabanından, okuyup yazması gerekir. Her kasa kendi sayacını tutarsa 73 hatası alınır.

Detay: [TransactionHandle — Birden Fazla Kasa](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle)

</details>

<details>

<summary>POS cihazını self-servis (kiosk) olarak veya kilitli şekilde kullanabilir miyim?</summary>

Evet, iki seçenek vardır:

* **Kiosk modu:** Cihaz, gözetimsiz (self-servis) kullanım moduna geçer. Bu modda ödeme başarısız olduğunda tekrar deneme varsayılan olarak sunulmaz ve satış terk edilmiş olarak döner. Bkz. [EnterKioskMode](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/enterkioskmode-kiosk-moduna-gir) · [ExitKioskMode](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/exitkioskmode-kiosk-modundan-cik)
* **PIN modu (uygulama sabitleme):** PavoPay ön planda sabitlenir; kullanıcı uygulamadan çıkamaz. Bkz. [EnterPinMode](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/enterpinmode-pin-moduna-gir) · [ExitPinMode](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/exitpinmode-pin-modundan-cik)

</details>

<details>

<summary>Kasa çekmecesini uygulamamdan açabilir miyim?</summary>

Evet. REST entegrasyonunda [OpenCashBox](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/opencashbox-kasa-cekmecesini-ac) servisi ek bir parametre gerektirmeden POS'a bağlı kasa çekmecesini açar.

</details>

***

## Günlük Kullanımda

<details>

<summary>Müşteri ödedi ama sonuç uygulamama gelmedi. Ne yapmalıyım?</summary>

**Satışı yeni bir `OrderNo` ile yeniden göndermeyin.** Yanıt gelmemesi, satışın başarısız olduğu anlamına gelmez. Önceki satış tamamlanmışsa yeni `OrderNo` ile gönderilen istek müşteriden ikinci kez tahsilat yapar.

Satışın sonucunu, gönderdiğiniz `OrderNo` ile [GetSaleResult](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/getsaleresult-satis-sorgula) servisinden sorgulayın:

| Sorgu sonucu        | Ne anlama gelir?                                   | Ne yapmalısınız?                                    |
| ------------------- | -------------------------------------------------- | --------------------------------------------------- |
| Satış bilgisi döndü | Satış kaydı oluşmuş                                | Satışın durumunu kontrol edin, yeniden göndermeyin  |
| `ongoingSale` (130) | Satış hâlâ POS'ta işleniyor                        | Satış tamamlanana kadar bekleyip yeniden sorgulayın |
| `saleNotFound` (1)  | Satış bulunamadı ya da sorgu sırasında hata oluştu | Satışı **aynı** `OrderNo` ile yeniden gönderin      |

**Yeniden gönderirken `OrderNo` değerini asla değiştirmeyin.** POS, başarıyla tamamlanan son 20 satışın `OrderNo` değerini cihazda saklar. Ödemesi alınmış halde askıda bekleyen satışların numaralarını da tutar. Önceki satış aslında tamamlandıysa ya da ödemesi alınmış halde bekliyorsa, aynı `OrderNo` ile gönderdiğiniz istek 129 hatasıyla reddedilir ve mükerrer tahsilat oluşmaz. Yeni bir `OrderNo` ile gönderirseniz bu koruma çalışmaz.

Cloud ve UniCloud'da sonucu [CheckLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/checklinkrequest) ile sorgulayın.

Satış durum kodları: [Sale Status](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/bilgilendirme/referans-bilgiler#sale-status)

</details>

<details>

<summary>Müşteri ödeme sırasında vazgeçerse ne olur?</summary>

Kart okuma ekranında varsayılan olarak bir **Vazgeç** butonu bulunur. Butonu gizlemek isterseniz `AllowDismissCardRead: false` gönderin. Kart okuma için beklenecek süreyi `CardReadTimeout` alanıyla saniye cinsinden belirleyebilirsiniz; alan gönderilmezse veya 0 ya da negatif gönderilirse 60 saniye uygulanır.

Ödeme sırasında işlemden kendi uygulamanızdan vazgeçmek için [AbortCurrentPayment](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/abortcurrentpayment-odeme-sirasinda-vazgec) kullanın. Askıdaki bir satıştan tamamen vazgeçmek için [AbandonSuspendedSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/abandonsuspendedsale-askidaki-satisi-iptal-et) kullanın.

</details>

<details>

<summary>Kart reddedildi. Müşteri başka bir kartla veya nakit ödemek istiyor.</summary>

Yeni bir satış başlatmanız gerekmez. Ödeme başarısız olduğunda POS varsayılan olarak tekrar deneme seçeneği sunar ve satışta izin verilen diğer ödeme araçlarını da gösterir. Müşteri aynı satışta başka bir kartla ya da nakit gibi başka bir ödeme aracıyla ödemeye devam edebilir.

Bu davranışı iki alanla değiştirebilirsiniz:

* `ReferOtherMediatorsToRetryPayment: false` gönderirseniz diğer ödeme araçları gösterilmez; yalnızca gönderdiğiniz ödeme aracıyla tekrar denenir.
* `TryAgainOnPaymentFailure: false` gönderirseniz tekrar deneme sunulmaz ve satış terk edilmiş olarak döner. Kiosk modunda varsayılan davranış budur.

</details>

<details>

<summary>Müşteri aldığı ürünlerin bir kısmını iade etmek istiyor.</summary>

[PartialReturn](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/partialreturn-kismi-iade) ile kısmi iade yapın. İstekte ana satışın ID'sini (`RelatedSaleId`) ve iade edilecek ürünleri gönderin. Satışın iade bilgilerini önce [GetReturnableSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/getreturnablesale-satis-iade-bilgilerini-al) ile alabilirsiniz.

* e-Faturalı satışların iadesinde fatura numarası (`InvoiceNo`) ve tarihi (`InvoiceDate`) zorunludur.
* Avans satışları için [PartialReturnForAdvanceSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/partialreturnforadvancesale-kismi-iade-avans-satis), fatura tahsilatları için [PartialReturnForCollectionInvoice](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/partialreturnforcollectioninvoice-tahsilat-faturasi-kismi-iade) kullanın.

</details>

<details>

<summary>Satışı tamamen iptal etmem gerekiyor.</summary>

[CancelSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/cancelsale-satisi-iptal-et) ile iptal edin. İptal edilecek satışı satış numarası, satış ID'si, fatura numarası veya `OrderNo` değerlerinden biriyle belirtebilirsiniz.

Şu durumlarda satış API üzerinden iptal edilemez:

| Durum                                                                                       | Hata |
| ------------------------------------------------------------------------------------------- | ---- |
| Satış entegrasyondan değil, POS ekranından elle yapılmış. İptali POS cihazından yapın.      | 2    |
| Satış İade Bilgi Fişi veya e-Müstahsil Makbuzu ile yapılmış                                 | 3    |
| e-Fatura, e-Arşiv veya e-SMM belgeli satışta iptal süresi dolmuş. Pavo ile iletişime geçin. | 3    |
| Satış henüz tamamlanmamış. Satıştan vazgeçmek için AbandonSuspendedSale kullanın.           | 6    |

</details>

<details>

<summary>Müşteri fişin bir kopyasını istiyor.</summary>

[GetMerchantSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/getmerchantsale-isyeri-satisini-sorgula) isteğinde `PrintCustomerReceiptCopy: true` göndererek müşteri nüshasının kopyasını yazdırabilirsiniz. BKM TechPOS ile alınan kart ödemelerinde ödeme slibinin ek nüshası için [PrintOutPaymentTransaction](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/printoutpaymenttransaction-odeme-islemi-nushasini-yazdir) servisini kullanın.

</details>

<details>

<summary>İnternet bağlantısı kesildi. Satışa devam edebilir miyim?</summary>

Terminaliniz ve işyeriniz çevrimdışı satışa yetkiliyse evet. Yetki yoksa internet gelene kadar satış yapılamaz ve 95, 96 veya 218 hatası döner.

Çevrimdışı satışta şu kurallar geçerlidir:

* Yalnızca **nihai tüketiciye** satış yapılabilir; müşteri bilgisi (fatura) içeren satışlar yapılamaz.
* Her ödeme aracı çevrimdışı satışı desteklemez.
* Çevrimdışı işlem sayısı, tek satış tutarı ve toplam satış tutarı için limitler vardır.
* Çok eski tarihli çevrimdışı satış biriktiyse yeni satış başlatılamaz.

POS, bekleyen çevrimdışı satışları **5 dakikada bir otomatik olarak** merkeze göndermeyi dener. Beklemeden hemen göndermek için ya da bir limite takıldığınızda [SendOfflineSales](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/sendofflinesales-cevrimdisi-satislari-gonder) servisini çağırın.

</details>

<details>

<summary>POS kapandı veya elektrik kesildi. Yarım kalan satış ne olur?</summary>

Kullandığınız yönteme göre değişir:

* **UniCloud:** İşlem kaybolmaz; cihaz açıldığında kaldığı yerden devam eder.
* **Cloud:** Yarım kalan işlem kaybolur ve manuel müdahale gerekir. Sonucu [CheckLinkRequest](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-web-servisleri/paymentlinkintegration/checklinkrequest) ile kontrol edin.
* **REST ve Intent:** Cihaz açıldıktan sonra satışı `OrderNo` ile [GetSaleResult](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/getsaleresult-satis-sorgula) üzerinden sorgulayın. Durumu tamamlanmamış satış (`UnCompletedSale`) ise [CompleteUncompletedSale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/completeuncompletedsale-tamamlanmamis-satisi-tamamla) ile tamamlayabilirsiniz. Askıda kalan satışları [ListPendingSaleWithDetail](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/listpendingsalewithdetail-askidaki-satislari-listele) ile listeleyebilirsiniz.

</details>

<details>

<summary>Gün sonunu uygulamamdan nasıl alırım? Banka "gün sonu alınız" uyarısı veriyor.</summary>

[PerformBatchEod](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/performbatcheod-toplu-gun-sonu-al) ile gün sonu alın. `MediatorId` göndermezseniz gün sonu özelliği olan tüm ödeme araçları için gün sonu alınır; gönderirseniz yalnızca o ödeme aracı için alınır.

Banka, ödemeyi reddedip gün sonu istediğinde 199 hatası döner. Bu durumda önce gün sonu alın, ardından ödemeyi tekrar deneyin.

BKM Techpos ve İşpos'a özel gün sonu için [PerformEod](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/performeod-bkm-techpos-gun-sonu-al) ve [PerformIsposEod](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/performisposeod-ispos-gun-sonu-al) servisleri de kullanılabilir.

</details>

***

## Hatalar ve Teknik Konular

### Sık görülen hatalar

| Kod | Ne anlama gelir?                                                                       | Ne yapmalısınız?                                               |
| --- | -------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| 20  | POS başka bir isteği işliyor                                                           | Önceki isteğin yanıtını bekleyip tekrar deneyin                |
| 30  | POS'ta açık bir satış var                                                              | Açık satışı tamamlayın ya da satıştan vazgeçin                 |
| 72  | Cihazların saatleri uyuşmuyor                                                          | İki cihazın saatini senkronize edin (en fazla 5 dakika fark)   |
| 73  | İşlem sıra numarası geçersiz                                                           | Sıra numarasını 1 artırıp tekrar gönderin                      |
| 74  | Uygulamanız POS ile eşleşmemiş                                                         | `/Pairing` ile yeniden eşleştirin                              |
| 83  | POS'ta oturum açık değil veya kullanıcının yetkisi yok                                 | Yetkili bir kullanıcıyla giriş yapın                           |
| 90  | POS fiş yazdırıyor                                                                     | Yazdırma bitince tekrar deneyin                                |
| 129 | Bu `OrderNo` ile tamamlanmış ya da ödemesi alınmış halde askıda bekleyen bir satış var | Yeniden göndermeyin; satışın sonucunu `OrderNo` ile sorgulayın |
| 194 | POS uygulaması henüz hazır değil                                                       | Cihazda ana ekran açılana kadar bekleyin                       |
| 199 | Banka gün sonu istiyor                                                                 | Gün sonu alıp ödemeyi tekrar deneyin                           |
| 218 | İnternet yok ve çevrimdışı satış yetkisi yok                                           | İnternet bağlantısını kontrol edin                             |

Tüm hata kodları ve açıklamaları: [Hata Kodları](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/bilgilendirme/hata-kodlari)

### Geliştiriciler için

<details>

<summary>REST ile POS cihazına bağlanamıyorum.</summary>

Sırasıyla şunları kontrol edin:

1. Uygulamanızın çalıştığı cihaz ile POS aynı yerel ağda (Wi-Fi veya Ethernet) olmalıdır. REST, mobil veri (4G/5G) üzerinden çalışmaz.
2. Adres `https://<cihaz-ip>:4567` (HTTPS) veya `http://<cihaz-ip>:4568` (HTTP) olmalıdır.
3. Tüm REST servisleri **POST** ile çağrılır.
4. POS, HTTPS için **self-signed** sertifika kullanır. HTTP istemcinizi bu sertifikayı kabul edecek şekilde yapılandırın.
5. Bağlantıyı test etmek için önce [Ping](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/ping-cihaz-iletisim-sorgula) servisini çağırın; eşleştirme gerektirmez.

Bağlantı sık kopuyorsa POS'ta **Ayarlar → Çevresel Donanımlar → Network Ayarları** menüsünden **Cihaz Network Tipi** ve **REST Network Tipi** değerlerini **Sistem Varsayılanı** olarak ayarlayın. Bkz. [Rest Entegrasyonuna Özel Ayarlar](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari-giris/entegrasyon-ayarlari/rest-entegrasyonuna-ozel-ayarlar)

</details>

<details>

<summary>Eşleştirme (Pairing) ve işlem sıra numarası nasıl çalışır?</summary>

1. `TransactionSequence: 1` ile `/Pairing` isteği gönderin. Kasiyer eşleştirmeyi POS ekranından onaylar.
2. Eşleştirmeden sonraki ilk işlemi `TransactionSequence: 2` ile gönderin. Sonraki her işlemde değer bir öncekinden büyük olmalıdır.
3. Sonraki tüm isteklerde eşleştirmede kullandığınız `Fingerprint` ve Pairing yanıtında dönen `SerialNumber` değerlerini gönderin.

Eşleştirmeyi **günde en az bir kez** (örneğin gün başında) tekrarlamanız önerilir; sıra numarası sıfırlanır ve bağlantı doğrulanmış olur.

Sıra numarası hatası (73) alırsanız değeri 1 artırıp tekrar gönderin; POS hatalı istekteki değeri de kaydeder. Fingerprint uyuşmazlığında (74) yeniden eşleştirin.

Intent entegrasyonunda eşleştirme yapılmaz ve `TransactionHandle` gönderilmez.

Detay: [Pairing](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/pairing-cihaz-eslestirme) · [TransactionHandle](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/transactionhandle)

</details>

<details>

<summary>Intent entegrasyonunda nelere dikkat etmeliyim?</summary>

* **Android 11 ve üzeri:** Intent'i `startActivity` yerine `FLAG_IMMUTABLE` bayrağıyla oluşturulmuş bir **PendingIntent** ile gönderin. Aksi halde Intent gecikebilir veya hiç iletilmeyebilir.
* **Flutter:** `receive_intent` paketini dokümandaki bağlantıdan indirip projenize lokal paket olarak ekleyin.
* **Yanıtı almak:** `AndroidManifest.xml` dosyanıza, çağırdığınız methodun yanıt action'ı için bir `intent-filter` ekleyin. Yanıt action'ı, istek action'ının sonuna `.result` eklenerek oluşur (örn. `pavopay.intent.action.complete.sale.result`).
* **RequestTime:** Her istekte isteğin gönderildiği anı ISO 8601 veya milisaniye cinsinden epoch olarak gönderin. POS saatine göre 30 saniyeden eski istekler reddedilir (201), ileri tarihli istekler de kabul edilmez (202).

Detay: [Intent Entegrasyonu](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari-giris/intent-entegrasyonu) · [Intent Entegrasyonuna Özel Ayarlar](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari-giris/entegrasyon-ayarlari/intent-entegrasyonuna-ozel-ayarlar)

</details>

<details>

<summary>UniCloud'da ödeme talebi gönderirken yetkilendirme hatası alıyorum.</summary>

PaymentLink servislerinde (`CreateLinkRequest`, `CheckLinkRequest` vb.) `Authorization` başlığında **`accessToken` değil, `terminalApiKey`** kullanılmalıdır:

```http
Authorization: Bearer {terminalApiKey}
```

`terminalApiKey` cihaza özeldir; her POS cihazı için [CreateTerminalApikeyForUniCloud](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/unicloud/unicloud-web-servisleri/terminalapikey) ile ayrı bir key üretin.

Cloud'dan geçiyorsanız: [Cloud'dan UniCloud'a Geçiş](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/clouddan-uniclouda-gecis)

</details>

<details>

<summary>Cloud / UniCloud ödeme talebi POS cihazında görünmüyor.</summary>

POS kuyruktaki talepleri 10 saniyede bir kontrol eder; bu yüzden talebin işlenmeye başlaması 10 saniyeye kadar sürebilir. Talep daha uzun süre görünmüyorsa:

* POS, uygulamanızla eşleştirilmiş olmalıdır.
* Kasiyer POS'ta oturum açmış olmalıdır.
* POS ana ekranda olmalıdır; başka bir ekrandayken veya başka bir işlem sürerken talep kuyrukta bekler.
* İnternet yoksa talep sunucuda bekler ve bağlantı gelince iletilir.

Detay: [POS Cihazı Davranışı](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud/cloud-musteri-entegrasyonu/pos-cihazi-davranisi)

</details>

<details>

<summary>Tutar uyuşmazlığı hataları alıyorum. (Hata 42, 44, 69)</summary>

POS, sepetteki tutarların birbiriyle tutarlı olmasını bekler:

| Hata | Kural                                                                 |
| ---- | --------------------------------------------------------------------- |
| 42   | Her kalemde `ItemQuantity × UnitPriceAmount = GrossPriceAmount`       |
| 44   | Kalemlerin `TotalPriceAmount` toplamı `Sale.TotalPrice` değerine eşit |
| 69   | Ödemelerin toplamı sepet toplam tutarına eşit                         |

Kayan noktalı (float) hesaplamalardan doğan küçük farklar da bu hatalara yol açabilir; toplamları göndermeden önce kontrol edin.

Detay: [Sale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/sale) · [AddedSaleItems](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/addedsaleitems)

</details>

<details>

<summary>POS ekranında hata mesajı gösterilmesin, hatayı kendi uygulamamda göstereyim.</summary>

İstekte `IsSilentMode: true` gönderin. POS hata mesajlarını ekranda göstermez; hata bilgisi yalnızca yanıttaki `HasError`, `ErrorCode` ve `ErrorMessage` alanlarıyla size iletilir. REST ve Intent'te geçerlidir.

Detay: [Entegrasyon Ortak Ayarlar](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari-giris/entegrasyon-ayarlari/entegrasyon-ortak-ayarlar)

</details>

***

## İlgili Sayfalar

* [Hata Kodları](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/bilgilendirme/hata-kodlari) — Tüm hata kodları ve çözüm önerileri
* [Referans Bilgiler](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/bilgilendirme/referans-bilgiler) — Durum kodları, ödeme aracı ve para birimi tabloları
* [Entegrasyon Yöntemi Seçimi](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari-giris/entegrasyon-yontemi-secimi) — Yöntemlerin ayrıntılı karşılaştırması


# Serbest Gider Pusulası

Serbest Gider Pusulası belgesinin hangi akışlarda düzenlendiği, zorunlu müşteri ve iade kodu bilgileri, doğrulamalar ve hata kodları.

Serbest Gider Pusulası, mükellef olmayan **gerçek kişiye** yapılan ödemelerin belgelendirildiği e-belgedir. Belge tipi `MainDocumentType = 16` değeriyle ifade edilir.

Regülasyon gereği bu belgede **müşteri bilgisi** ve **iade kodu bilgileri** zorunludur. Bilgiler istekle gönderilebilir ya da ödeme ekranına geçilmeden önce POS'ta açılan **Müşteri ve İade Bilgisi** ekranından alınır.

***

## Hangi Akışlarda Düzenlenir

<table><thead><tr><th width="250">Akış</th><th>Belge tipi nasıl belirlenir</th></tr></thead><tbody><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/completesale">CompleteSale</a></td><td>İstekte <code>MainDocumentType = 16</code> gönderilir. Bu değer yalnızca CompleteSale isteğinde kabul edilir; diğer satış methodları reddeder.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/partialreturn-kismi-iade">PartialReturn - Kısmi İade</a></td><td>İstekle gönderilmez. İade edilen satış e-Faturalı <strong>değilse</strong> ve mükellefe Serbest Gider Pusulası uygulaması tanımlıysa POS belgeyi kendisi seçer.</td></tr></tbody></table>

{% hint style="info" %}
Belge tipi değerleri: `1` → e-Fatura, `9` → Gider Pusulası, `16` → Serbest Gider Pusulası. Ayrıntı için bkz. [Sale](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/sale) → MainDocumentType
{% endhint %}

***

## Müşteri Bilgisi

Belge yalnızca **TCKN sahibi gerçek kişi** müşteri ile düzenlenebilir (`CustomerType = 1`). Nihai tüketici, yabancı ve VKN sahibi müşteri kabul edilmez.

* Kısmi iadede, iade edilen satışın müşterisi **kullanılmaz**; müşteri bilgisi her zaman açıktan alınır.
* `CustomerParty` gönderilirse — `AskCustomer` true olsa dahi — doğrulanır.
* Müşteri e-fatura mükellefi olamaz.

Alan listesi için bkz. [CustomerParty](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/customerparty) → Serbest Gider Pusulası Müşteri Bilgisi

***

## İade Kodu Bilgileri

İade kodu alanları `CustomerParty` içinde değil, ayrı bir [ReturnCodeInformation](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/returncodeinformation) alanında gönderilir.

<table><thead><tr><th width="236">Anahtar</th><th>Açıklama</th></tr></thead><tbody><tr><td><code>ReturnCodeChannel</code></td><td>Kodun müşteriye hangi kanaldan iletildiği. <code>S</code> → SMS Kodu, <code>I</code> → İade Kodu</td></tr><tr><td><code>ReturnCodeProvider</code></td><td>Kodu sağlayan kurumun adı. En fazla 100 karakter.</td></tr><tr><td><code>ReturnCodeTaxNo</code></td><td>Kodu sağlayan kurumun vergi numarası. Geçerli bir VKN olmalıdır.</td></tr><tr><td><code>ReturnCode</code></td><td>İade kodu. En fazla 50 karakter.</td></tr><tr><td><code>ReturnCodePhone</code></td><td>Kodun iletildiği cep telefonu numarası. Yalnızca rakamlardan oluşan 10 hane.</td></tr></tbody></table>

{% hint style="warning" %}
Alan gönderilirse **eksiksiz ve geçerli** olmalıdır; biri bile eksikse istek reddedilir. İade kodu alanları yukarıdaki adlarla gönderilmelidir — farklı adla (ör. `returnCodeChannel`) ya da `CustomerParty` içinde gönderilen alanlar **okunmaz** ve istek 255 hatasıyla reddedilir.
{% endhint %}

***

## Ekran Davranışı

Müşteri ve iade bilgisi ekranının açılıp açılmayacağı `AskCustomer`, `CustomerParty` ve `ReturnCodeInformation` üçlüsünden çözülür:

| AskCustomer | CustomerParty | ReturnCodeInformation | Ekran   | Müşteri alanları     | İade kodu alanları  |
| ----------- | ------------- | --------------------- | ------- | -------------------- | ------------------- |
| true        | yok           | yok                   | açılır  | boş, düzenlenebilir  | boş, düzenlenebilir |
| true        | var           | yok                   | açılır  | dolu, düzenlenebilir | boş, düzenlenebilir |
| true        | yok           | var                   | açılır  | boş, düzenlenebilir  | dolu, salt-okunur   |
| true        | var           | var                   | açılır  | dolu, düzenlenebilir | dolu, salt-okunur   |
| false       | var           | var                   | atlanır | —                    | —                   |
| false       | var           | yok                   | açılır  | dolu, salt-okunur    | boş, düzenlenebilir |

İstekle gelen bilgi ekranda yalnızca gösterilir; müşteri bilgisi bunun istisnasıdır: `AskCustomer = true`, bilginin ekranda sorulmasını ve gerekiyorsa düzeltilmesini talep ettiği anlamına gelir.

{% hint style="warning" %}
`AskCustomer` **false** gönderilip `ReturnCodeInformation` da gönderildiğinde ekran açılmaz. Bu durumda `CustomerParty` gönderilmemişse belge düzenlenemez ve istek reddedilir.
{% endhint %}

Alınan müşteri ve iade kodu bilgileri satış tamamlanırken birleştirilerek belgeye yazılır.

***

## Hata Kodları

<table><thead><tr><th width="100" align="center">Kod</th><th>Anlamı</th></tr></thead><tbody><tr><td align="center">47</td><td>Müşteri adı boş olamaz.</td></tr><tr><td align="center">48</td><td>Müşteri soyadı boş olamaz.</td></tr><tr><td align="center">49</td><td>Müşteriye ait TCKN geçersiz.</td></tr><tr><td align="center">149</td><td>Bu belge için e-fatura mükellefi müşteri seçilemez.</td></tr><tr><td align="center">249</td><td>Serbest Gider Pusulası yalnızca TCKN sahibi gerçek kişi müşteri ile düzenlenebilir.</td></tr><tr><td align="center">255</td><td>İade kodu bilgileri eksiksiz ve geçerli olmalıdır.</td></tr><tr><td align="center">256</td><td>Gider pusulası için müşteri bilgileri zorunludur.</td></tr></tbody></table>

Tüm hata kodları için bkz. [Hata Kodları](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/bilgilendirme/hata-kodlari)

***

## İlgili Sayfalar

* [CompleteSale - Satış](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/completesale) → Serbest Gider Pusulası ile Satış
* [PartialReturn - Kısmi İade](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/partialreturn-kismi-iade) → Serbest Gider Pusulası ile Sonuçlanan İade
* [ReturnCodeInformation](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/returncodeinformation)
* [CustomerParty](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/customerparty)


# Hata Kodları

<table data-full-width="true"><thead><tr><th width="84.45965576171875">Hata Kodu</th><th width="178.03118896484375">Hata Adı</th><th width="192.2083740234375">Hata Mesajı</th><th>Ne Yapılmalı</th></tr></thead><tbody><tr><td>0</td><td>none</td><td>Unknown</td><td>Bilinmeyen bir hata oluştu. İşlemi tekrar deneyin, devam ederse destek ekibine bildirin.</td></tr><tr><td>1</td><td>saleNotFound</td><td>Satış id($<em>arg</em>) olan bir satış bulunmamaktadır</td><td>Gönderilen SaleNumber veya SaleId değerinin doğruluğunu kontrol edin. Satışın başarıyla tamamlandığından emin olun.</td></tr><tr><td>2</td><td>saleNotBelongsToIntegration</td><td>İptal edilmek istenen satış harici uygulamadan yapılmamış</td><td>Bu satış entegrasyon API'si üzerinden oluşturulmamıştır (RefererApp ve/veya RefererAppVersion alanı boştur). Yalnızca harici uygulama üzerinden başlatılan satışlar entegrasyon API'si ile iptal edilebilir. POS ekranından manuel yapılan satışları iptal etmek için POS cihazını kullanın.</td></tr><tr><td>3</td><td>saleNotCancellable</td><td>Satış iptal edilebilir değil</td><td>Bu hata şu durumlarda oluşur: (1) Satış İade Bilgi Fişi ile yapılmışsa iptal edilemez. (2) Satış Müstahsil Makbuzu (eMM) ile yapılmışsa iptal edilemez. (3) Satış backend tarafında iptal edilemez olarak işaretlenmişse. (4) E-fatura, e-arşiv veya e-SMM belgeli satışlar için sistem tarafından belirlenen maksimum iptal süresi (gün limiti) aşılmışsa iptal edilemez. Satışın belge tipini ve tarihini kontrol edin; süre aşımı varsa destek ekibine başvurun.</td></tr><tr><td>4</td><td>cancelSaleException</td><td>Bilinmeyen satış iptal hatası</td><td>İşlemi tekrar deneyin. Devam ederse destek ekibine hata detaylarıyla birlikte bildirin.</td></tr><tr><td>5</td><td>saleNoCannotBeEmpty</td><td>Satış id ya da satış numarası ya da sipariş numarası veya Invoice numarası boş olamaz</td><td>İptal/iade işlemi için SaleNumber, SaleId veya OrderNo alanlarından en az birini doldurun.</td></tr><tr><td>6</td><td>saleNotCompleted</td><td>Satış statüsü tamamlanmış değil</td><td>İptal/iade yalnızca tamamlanmış satışlarda yapılabilir. Satışın "Tamamlandı" statüsünde olduğundan emin olun.</td></tr><tr><td>7</td><td>completedSaleException</td><td>Bilinmeyen tamamlanmış satış hatası</td><td>İşlemi tekrar deneyin. Devam ederse destek ekibine bildirin.</td></tr><tr><td>8</td><td>printDataEmpty</td><td>Yazdırılacak veri boş gönderildi</td><td>PrintOut isteğinde yazdırılacak veriyi (HTML, metin vb.) doldurun. Boş göndermeyiniz.</td></tr><tr><td>9</td><td>incorrectModel</td><td>Hatalı model. Gönderilen modeli kontrol ediniz.</td><td>Gönderilen JSON modelinin ilgili servisin beklediği yapıda olduğunu kontrol edin. API dokümantasyonuna bakarak doğru alanları gönderin.</td></tr><tr><td>10</td><td>printError</td><td>Yazdırma başarısız</td><td>Yazıcının bağlı ve çalışır durumda olduğunu kontrol edin. Kağıt ve bağlantıyı gözden geçirin.</td></tr><tr><td>11</td><td>unsupportedMediaType</td><td>Yalnızca png ve jpeg formatları desteklenmektedir</td><td>Gönderilen görsel dosyasının PNG veya JPEG formatında olduğundan emin olun. Diğer formatlar (BMP, GIF, SVG vb.) desteklenmez.</td></tr><tr><td>12</td><td>printerBusy</td><td>Yazıcı meşgul.</td><td>Önceki yazdırma işleminin tamamlanmasını bekleyin, ardından tekrar deneyin.</td></tr><tr><td>13</td><td>printerNotConnected</td><td>Yazıcı bağlı değil.</td><td>Yazıcının POS cihazına fiziksel olarak bağlı olduğunu kontrol edin. Harici yazıcı kullanılıyorsa bağlantıyı yeniden kurun.</td></tr><tr><td>14</td><td>printerOutOfPaper</td><td>Yazıcı kağıdı bitti.</td><td>Yazıcıya yeni rulo kağıt takın.</td></tr><tr><td>15</td><td>printerTooHot</td><td>Yazıcı aşırı ısındı.</td><td>Yazıcının soğumasını bekleyin (birkaç dakika). Ardından tekrar deneyin.</td></tr><tr><td>16</td><td>printerFailed</td><td>Yazdırma hatası</td><td>Yazıcı durumunu kontrol edin. Kağıt, bağlantı ve yazıcı sağlığını gözden geçirin. Tekrar deneyin.</td></tr><tr><td>17</td><td>mediatorNotOfflineAllowed</td><td>$<em>arg</em> nolu ödeme aracısı çevrimdışı satışa izin vermemektedir.</td><td>Bu ödeme aracısı ile çevrimdışı işlem yapılamaz. İnternet bağlantısı sağlayın veya çevrimdışı desteği olan bir ödeme aracısı kullanın.</td></tr><tr><td>18</td><td>mediatorNotFound</td><td>Ödeme aracısı bulunamadı</td><td>Gönderilen ödeme aracısı ID'sinin terminalde tanımlı olduğunu kontrol edin. Sistem yöneticinizle iletişime geçin.</td></tr><tr><td>19</td><td>abandoneSaleException</td><td>Satışı terket hatası</td><td>İşlemi tekrar deneyin. Devam ederse destek ekibine bildirin.</td></tr><tr><td>20</td><td>deviceBusy</td><td>Cihaz meşgul</td><td>Bir önceki entegrasyon çağrısı henüz tamamlanmadan yeni bir istek gönderildi. POS cihazı aynı anda yalnızca bir entegrasyon işlemi yürütebilir. Önceki işlemin yanıtını bekleyin, ardından yeni istekte bulunun.</td></tr><tr><td>21</td><td>invalidCurrencyCode</td><td>Geçersiz döviz kodu, "CurrencyCode": $<em>arg</em></td><td>CurrencyCode alanına geçerli bir para birimi kodu gönderin (örn: "TRY", "USD", "EUR").</td></tr><tr><td>22</td><td>invalidExchangeRate</td><td>Geçersiz kur değeri, "ExchangeRate": $<em>arg</em></td><td>ExchangeRate alanında pozitif bir sayısal değer gönderin.</td></tr><tr><td>23</td><td>invalidGrossPriceAmount</td><td>Satış brüt fiyatı boş veya negatif değer olamaz</td><td>GrossPrice alanına 0'dan büyük bir değer gönderin.</td></tr><tr><td>24</td><td>invalidTotalPriceAmount</td><td>Satış toplam ücreti boş veya negatif değer olamaz</td><td>TotalPrice alanına 0'dan büyük bir değer gönderin.</td></tr><tr><td>25</td><td>invalidDiscountRate</td><td>İndirim oranı 0'dan büyük 100'den küçük veya eşit olmalıdır</td><td>İndirim oranını 0-100 aralığında gönderin.</td></tr><tr><td>26</td><td>invalidInterestRate</td><td>Artırım oranı 0'dan büyük olmalıdır</td><td>Artırım (faiz) oranını 0'dan büyük bir değer olarak gönderin.</td></tr><tr><td>27</td><td>priceEffectTypeNotFound</td><td>İskonto tipi(PriceEffectType = $<em>arg</em>) bulunamadı</td><td>PriceEffectType alanına geçerli bir değer gönderin. Desteklenen tipleri API dokümantasyonundan kontrol edin.</td></tr><tr><td>28</td><td>saleItemsCannotBeEmpty</td><td>Sepet boş olamaz</td><td>AddedSaleItems dizisine en az bir ürün/hizmet kalemi ekleyin.</td></tr><tr><td>29</td><td>genericProductAnonymousCustomer</td><td>Kısmi ürün yalnızca nihai tüketiciye satılabilir</td><td>Generik (IsGeneric=true) ürünler yalnızca anonim/nihai tüketiciye satılabilir. İstekte Customer alanı dolu gönderildiğinde bu hata oluşur. Generik ürün satışı yapacaksanız Customer alanını göndermeyiniz veya müşteri bilgisi göndermek istiyorsanız ürünleri spesifik (IsGeneric=false) olarak tanımlayın.</td></tr><tr><td>30</td><td>alreadyProcessingSale</td><td>Devam eden satış var</td><td>POS cihazında halen işlenmekte olan bir satış vardır (bellekte aktif satış ID'si, satış numarası veya sepet kalemi mevcut). Yeni satış başlatabilmek için mevcut satışı tamamlayın (CompleteSale/FinalizeSale), iptal edin (CancelSale) veya terkedin (AbandonSale). Askıda satış varsa önce onu sonlandırın.</td></tr><tr><td>31</td><td>documentTypeCannotBeEmpty</td><td>Doküman tipi boş olamaz</td><td>İstekte DocumentType alanını doldurun.</td></tr><tr><td>32</td><td>documentTypeAndSaleAppUnMatch</td><td>Doküman tipi $<em>arg</em> ve generik satışı ${false} olan tanımlı satış uygulaması bulunmamaktadır</td><td>Gönderilen MainDocumentType ile terminal üzerinde tanımlı satış uygulamaları eşleşmiyor. Terminal için bu doküman tipini destekleyen bir satış uygulaması tanımlanmamış. Sistem yöneticinizle iletişime geçerek satış uygulaması tanımını kontrol ettirin veya desteklenen bir doküman tipi gönderin.</td></tr><tr><td>33</td><td>externalAppNameCannotBeEmpty</td><td>Harici uygulama ismi boş olamaz</td><td>RefererApp alanını doldurun. Entegre uygulamanızın adını gönderin.</td></tr><tr><td>34</td><td>externalAppVersionCannotBeEmpty</td><td>Harici uygulama versiyonu boş olamaz</td><td>RefererAppVersion alanını doldurun. Uygulamanızın versiyon numarasını gönderin.</td></tr><tr><td>35</td><td>saleItemNameCannotBeEmpty</td><td>Sipariş kalem ismi boş olamaz. Detail: Sıra No $<em>arg</em></td><td>Belirtilen sıra numaralı satış kaleminin Name alanını doldurun.</td></tr><tr><td>36</td><td>shouldSpecifySaleItemIsGeneric</td><td>Sipariş kaleminin generik olup olmadığı belirtilmelidir. Detail: Sıra No $<em>arg</em></td><td>Belirtilen sıra numaralı kalem için IsGenericProduct alanını true veya false olarak ayarlayın.</td></tr><tr><td>37</td><td>invalidSaleItemQuantity</td><td>Sipariş kalemi miktarı 0'dan büyük olmalıdır. Detail: Sıra No $<em>arg</em></td><td>ItemQuantity alanına 0'dan büyük bir değer gönderin.</td></tr><tr><td>38</td><td>invalidSaleItemUnitPrice</td><td>Sipariş kalemi birim fiyatı 0'dan büyük olmalıdır. Detail: Sıra No $<em>arg</em></td><td>UnitPriceAmount alanına 0'dan büyük bir değer gönderin.</td></tr><tr><td>39</td><td>invalidSaleItemGrossPrice</td><td>Sipariş kalemi brüt ücreti 0'dan büyük olmalıdır. Detail: Sıra No $<em>arg</em></td><td>Kalemin brüt fiyatını 0'dan büyük gönderin.</td></tr><tr><td>40</td><td>invalidSaleItemTotalPrice</td><td>Sipariş kalemi toplam ücreti 0'dan büyük olmalıdır. Detail: Sıra No $<em>arg</em></td><td>TotalPriceAmount alanına 0'dan büyük bir değer gönderin.</td></tr><tr><td>41</td><td>invalidSaleItemTaxGroupCode</td><td>Geçersiz vergi grubu kodu. Detail: Sıra No $<em>arg</em> Vergi grubu kodu $<em>arg2</em></td><td>Geçerli bir vergi grubu kodu gönderin. Terminal üzerinde tanımlı vergi gruplarını kontrol edin.</td></tr><tr><td>42</td><td>saleItemAmountMisMatch</td><td>Sipariş kalemi miktarı ve birim ücreti hesabı($<em>arg</em>) sipariş kalemi brüt($<em>arg2</em>) ücrete eşit olmalıdır</td><td>ItemQuantity × UnitPriceAmount = GrossPrice formülünü kontrol edin. Tutarları düzelterek tekrar gönderin.</td></tr><tr><td>43</td><td>invalidSaleItemUnitCode</td><td>Geçersiz satış kalem birimi. Detail: Sıra No $<em>arg</em> Birim kodu $<em>arg2</em></td><td>Geçerli bir birim kodu gönderin (ADET, KG, LT vb.).</td></tr><tr><td>44</td><td>saleItemsTotalPriceMisMatch</td><td>Sipariş kalemleri toplam ücreti($<em>arg</em>) sipariş toplam ücretine(TotalPrice: $<em>arg2</em>) eşit olmalıdır</td><td>Tüm kalemlerin TotalPriceAmount toplamının Sale.TotalPrice'a eşit olduğunu doğrulayın.</td></tr><tr><td>45</td><td>saleItemsGrossPriceMisMatch</td><td>Sipariş kalemleri toplam brüt ücreti($<em>arg</em>) sipariş toplam brüt ücretine(GrossPrice: $<em>arg2</em>) eşit olmalıdır</td><td>Tüm kalemlerin brüt fiyat toplamının Sale.GrossPrice'a eşit olduğunu doğrulayın.</td></tr><tr><td>46</td><td>invalidCustomerType</td><td>Geçersiz müşteri tipi. Detail: $<em>arg</em></td><td>CustomerType alanına geçerli bir değer gönderin.</td></tr><tr><td>47</td><td>customerNameCannotBeEmpty</td><td>Müşteri adı boş olamaz.</td><td>Faturalı satışlarda müşteri adını doldurun.</td></tr><tr><td>48</td><td>customerSurnameCannotBeEmpty</td><td>Müşteri soyadı boş olamaz.</td><td>Faturalı satışlarda müşteri soyadını doldurun.</td></tr><tr><td>49</td><td>invalidCustomerTCKN</td><td>Geçersiz müşteri TCKN</td><td>11 haneli geçerli bir TC Kimlik Numarası gönderin.</td></tr><tr><td>50</td><td>invalidTaxOfficeCode</td><td>Geçersiz vergi dairesi kodu</td><td>Geçerli bir vergi dairesi kodu gönderin.</td></tr><tr><td>51</td><td>customerCompanyNameCannotBeEmpty</td><td>Fatura ünvanı boş olamaz</td><td>Tüzel kişi satışlarında şirket ünvanını doldurun.</td></tr><tr><td>52</td><td>invalidCustomerVKN</td><td>Geçersiz müşteri VKN</td><td>10 haneli geçerli bir Vergi Kimlik Numarası gönderin.</td></tr><tr><td>53</td><td>customerCountryCannotBeEmpty</td><td>Müşteri ülke bilgisi boş geçilemez</td><td>Müşteri adres bilgilerinde ülke alanını doldurun.</td></tr><tr><td>54</td><td>customerCityCannotBeEmpty</td><td>Müşteri şehir bilgisi boş geçilemez</td><td>Müşteri adres bilgilerinde şehir alanını doldurun.</td></tr><tr><td>55</td><td>customerDistrictCannotBeEmpty</td><td>Müşteri ilçe bilgisi boş geçilemez</td><td>Müşteri adres bilgilerinde ilçe alanını doldurun.</td></tr><tr><td>56</td><td>anonymousLimit</td><td>Nihai tüketici satışı $<em>arg</em> üzeri olamaz</td><td>Nihai tüketici (faturasız/anonim) satış tutarı yasal limiti aşıyor. Dövizli satışlarda tutar kur çarpanıyla TL'ye çevrilir ve TL cinsinden limite bakılır. Bu tutarın üzerindeki satışlar için müşteri bilgilerini (CustomerParty) ekleyerek faturalı satış yapın.</td></tr><tr><td>57</td><td>invalidEMail</td><td>Geçersiz e-mail adresi</td><td>Geçerli formatta bir e-posta adresi gönderin (örn: ad@domain.com).</td></tr><tr><td>58</td><td>invalidPhoneNumber</td><td>Geçersiz telefon numarası</td><td>Geçerli formatta bir telefon numarası gönderin.</td></tr><tr><td>59</td><td>invalidPaymentType</td><td>Geçersiz ödeme tipi</td><td>Geçerli bir ödeme tipi gönderin. Terminal üzerinde desteklenen ödeme tiplerini kontrol edin.</td></tr><tr><td>60</td><td>invalidPaymentMediator</td><td>Geçersiz ödeme aracısı</td><td>Geçerli bir ödeme aracısı ID'si gönderin. PaymentMediators servisinden güncel listeyi alabilirsiniz.</td></tr><tr><td>61</td><td>invalidPaymentProviderBrand</td><td>Geçersiz ödeme sağlayıcısı</td><td>Geçerli bir ödeme sağlayıcı markası gönderin.</td></tr><tr><td>62</td><td>paymentTypeMisMatch</td><td>Ödeme tipi ve ödeme aracısı ödeme tipi uyuşmazlığı</td><td>Gönderilen ödeme tipi ile ödeme aracısının desteklediği tip eşleşmiyor. Ödeme aracısına uygun ödeme tipini gönderin.</td></tr><tr><td>63</td><td>paymentMediatorMisMatch</td><td>Ödeme aracısı ve ödeme sağlayıcı ödeme aracısı uyuşmazlığı</td><td>Ödeme aracısı ve ödeme sağlayıcı eşleşmesi doğru değil. Terminalde tanımlı kombinasyonları kontrol edin.</td></tr><tr><td>64</td><td>paymentMediatorIsNotExternal</td><td>Ödeme aracısı harici değil</td><td>Entegrasyon API'si üzerinden yapılan ödemelerde yalnızca isExternal=true olarak tanımlı ödeme aracıları kullanılabilir. Dahili (internal) ödeme aracıları yalnızca POS ekranından kullanılabilir. Terminalde tanımlı harici ödeme aracılarını PaymentMediators servisi ile sorgulayarak doğru ID'yi gönderin.</td></tr><tr><td>65</td><td>invalidExternalPaymentAmount</td><td>Harici ödeme 0'dan büyük olmalıdır</td><td>Ödeme tutarı olarak 0'dan büyük bir değer gönderin.</td></tr><tr><td>66</td><td>externalPaymentCannotBiggerThanTotalAmount</td><td>Harici ödemeler toplam ödemeden fazla olamaz</td><td>Harici ödeme tutarlarının toplamı satış tutarını aşamaz. Tutarları kontrol edin.</td></tr><tr><td>67</td><td>operationTypeNotFound</td><td>$<em>arg</em> nolu ödeme sağlayıcısının $<em>arg2</em> nolu operasyon tipi bulunamadı</td><td>Belirtilen ödeme sağlayıcısı için bu operasyon tipi tanımlı değil. Sistem yöneticinizle iletişime geçin.</td></tr><tr><td>68</td><td>paymentMediatorAmountLimit</td><td>$<em>arg</em> nolu ödeme sağlayıcısı ile ödeme limitiniz $<em>arg2</em> TL'dir</td><td>Bu ödeme aracısı için ödeme limiti aşıldı. Daha düşük tutarda işlem deneyin veya farklı bir ödeme aracısı kullanın.</td></tr><tr><td>69</td><td>paymentInformationAmountMisMatch</td><td>Sepet toplam tutarı ($<em>arg</em>) harici ödenecek ($<em>arg2</em>) tutara eşit değildir</td><td>Sepet toplam tutarı ile ödeme bilgilerindeki tutar eşleşmelidir. Tutarları düzeltin.</td></tr><tr><td>70</td><td>unKnownCheckSaleError</td><td>Bilinmeyen satış kontrol hatası</td><td>Gönderilen sipariş verisini ve uygulama versiyonunu kontrol edin. Devam ederse destek ekibine bildirin.</td></tr><tr><td>71</td><td>serialNumberMisMatch</td><td>Seri numarası uyuşmazlığı</td><td>TransactionHandle içinde gönderilen SerialNumber değeri, POS cihazının gerçek seri numarasıyla eşleşmiyor. Eşleştirme (pairing) sırasında aldığınız seri numarasını doğru gönderdiğinizden emin olun. Yanlış cihaza istek gönderiyor olabilirsiniz.</td></tr><tr><td>72</td><td>toleranceTimeRange</td><td>POS ve harici cihaz zaman uyuşmazlığı. Tolerans aralığı 300 saniyedir</td><td>TransactionHandle içindeki işlem zamanı (RequestTime) ile POS cihazının saati arasında 300 saniyeden (5 dakika) fazla fark tespit edildi. Harici cihazınızın saat ayarını kontrol edin ve POS cihazı ile senkronize edin. RequestTime değerinin güncel zaman damgası olduğundan emin olun.</td></tr><tr><td>73</td><td>transactionSequenceError</td><td>İşlem sıra numarası hatası</td><td>TransactionHandle içinde gönderilen TransactionSequence değeri geçersiz veya beklenen sıra numarasıyla uyuşmuyor. Her istekte TransactionSequence değerini bir önceki başarılı işlemden aldığınız değere göre arttırarak gönderin.</td></tr><tr><td>74</td><td>fingerPrintMisMatch</td><td>FingerPrint uyuşmazlığı</td><td>TransactionHandle içinde gönderilen FingerPrint değeri, POS cihazında kayıtlı FingerPrint ile eşleşmiyor. Eşleştirme (pairing) sırasında aldığınız FingerPrint değerini doğru gönderdiğinizden emin olun. Cihaz yeniden eşleştirilmiş olabilir; bu durumda yeni FingerPrint alın.</td></tr><tr><td>75</td><td>startSaleException</td><td>Bilinmeyen satış başlatma hatası</td><td>İşlemi tekrar deneyin. Devam ederse destek ekibine detaylarıyla bildirin.</td></tr><tr><td>76</td><td>completeSaleException</td><td>Bilinmeyen satış hatası</td><td>İşlemi tekrar deneyin. Devam ederse destek ekibine detaylarıyla bildirin.</td></tr><tr><td>77</td><td>systemError</td><td>Sistem Hatası</td><td>İşlemi tekrar deneyin. Devam ederse destek ekibine bildirin.</td></tr><tr><td>78</td><td>transactionHandleException</td><td>Bilinmeyen işlem kontrol hatası</td><td>İşlemi tekrar deneyin. Devam ederse destek ekibine detaylarıyla bildirin.</td></tr><tr><td>79</td><td>invalidUserName</td><td>Kullanıcı adı boş olamaz</td><td>Login isteğinde kullanıcı adı alanını doldurun.</td></tr><tr><td>80</td><td>invalidPassword</td><td>Kullanıcı şifresi boş olamaz</td><td>Login isteğinde şifre alanını doldurun.</td></tr><tr><td>81</td><td>loginfailed</td><td>Kullanıcı girişi yapılamadı</td><td>Kullanıcı adı ve şifrenizi kontrol edin. Doğruysa POS terminal yöneticisine başvurun.</td></tr><tr><td>82</td><td>userAlreadyAuthenticated</td><td>Zaten kullanıcı girişi yapıldı</td><td>Cihazda halihazırda bir kullanıcı oturum açmış durumda. Yeni giriş yapmadan işleme devam edebilirsiniz.</td></tr><tr><td>83</td><td>userUnAuthorized</td><td>Kullanıcı yetkisiz</td><td>Giriş yapmış kullanıcının bu işlemi yapma yetkisi yok. Yetkili bir kullanıcıyla giriş yapın veya yetki tanımlayın.</td></tr><tr><td>84</td><td>invalidKeyForAdditionalInfo</td><td>Geçersiz ek bilgi key değeri</td><td>AdditionalInfo alanında geçerli bir key gönderin. Desteklenen key listesini dokümantasyondan kontrol edin.</td></tr><tr><td>85</td><td>passiveTerminal</td><td>Bu terminal aktifleştirilmediği için satış yapılamaz. Lütfen, sistem yöneticinizle irtibata geçiniz</td><td>Terminal backend sisteminde pasif durumda. Yönetim panelinden terminal aktifleştirilmeden satış yapılamaz. Sistem yöneticinizle iletişime geçerek terminali aktifleştirin. Terminal aktifleştirildikten sonra Ayarlar > Terminal Ayarları menüsünden veri güncelleme yapın.</td></tr><tr><td>86</td><td>serialnumberTypeMismatch</td><td>Seri numarası veri tipi boolean olmalıdır</td><td>GetDeviceInfo isteğinde SerialNumber parametresi boolean (true/false) olarak gönderilmelidir.</td></tr><tr><td>87</td><td>fingerPrintTypeMismatch</td><td>FingerPrint veri tipi boolean olmalıdır</td><td>GetDeviceInfo isteğinde FingerPrint parametresi boolean (true/false) olarak gönderilmelidir.</td></tr><tr><td>88</td><td>deviceInfoCannotBeEmpty</td><td>DeviceInfo datası boş olamaz</td><td>GetDeviceInfo isteğinde en az bir bilgi alanı (SerialNumber, FingerPrint vb.) belirtin.</td></tr><tr><td>89</td><td>invalidSlot</td><td>Slot hatalı gönderildi</td><td>Slot parametresini geçerli bir değerle gönderin.</td></tr><tr><td>90</td><td>receiptPrintingProcess</td><td>Slip yazma işlemi devam ettiği için ödeme alınamamaktadır</td><td>POS cihazı şu anda bir fiş/slip yazdırma işlemi yürütüyor. Yazdırma tamamlanmadan yeni ödeme başlatılamaz. Fiş yazdırma işleminin bitmesini bekleyin, ardından ödeme istegini tekrar gönderin.</td></tr><tr><td>91</td><td>inavalidReportType</td><td>Rapor tipi hatalı gönderildi</td><td>Geçerli bir rapor tipi gönderin. Desteklenen rapor tiplerini QueryReport dokümantasyonundan kontrol edin.</td></tr><tr><td>92</td><td>reportError</td><td>Rapor oluşturulamadı</td><td>İşlemi tekrar deneyin. İnternet bağlantısını kontrol edin. Devam ederse destek ekibine bildirin.</td></tr><tr><td>93</td><td>blackListError</td><td>$<em>arg</em> üzeri satış kısım ürün içeremez.</td><td>Satış toplam tutarı belirtilen limiti aştığında, kara listede yer alan generik (IsGeneric=true) ürün isimleriyle satış yapılamaz. Ürün adlarını daha spesifik hale getirin (örn: "Ürün" yerine gerçek ürün adını yazın) veya ürünü IsGeneric=false olarak gönderin. Limit ve kara liste, sistem parametrelerinden (PublicParameter) yönetilir.</td></tr><tr><td>94</td><td>listTerminalsTypeMismatch</td><td>ListTerminals veri tipi boolean olmalıdır</td><td>ListTerminals parametresini boolean (true/false) olarak gönderin.</td></tr><tr><td>95</td><td>offlineSaleNotAllowedForTerminal</td><td>Offline satış terminal için izin verilmiyor.</td><td>Bu terminal çevrimdışı satış yapma yetkisine sahip değil. İnternet bağlantısı sağlayın veya sistem yöneticinizden çevrimdışı satış yetkisi isteyin.</td></tr><tr><td>96</td><td>offlineSaleNotAllowedForMerchant</td><td>Offline satış üye işyeri için izin verilmiyor.</td><td>Bu üye işyeri çevrimdışı satışa yetkili değil. Sistem yöneticinizle iletişime geçin.</td></tr><tr><td>97</td><td>activeBatchReadError</td><td>Aktif batch okunamadı.</td><td>Gün sonu verisi okunamadı. İşlemi tekrar deneyin. Devam ederse destek ekibine bildirin.</td></tr><tr><td>98</td><td>performEodError</td><td>Gün sonu alınamadı.</td><td>Gün sonu işlemi başarısız. İnternet bağlantısını kontrol edip tekrar deneyin.</td></tr><tr><td>99</td><td>sendOfflineSalesError</td><td>Çevrimdışı satışlar gönderilirken hata oluştu.</td><td>İnternet bağlantısını kontrol edip tekrar deneyin. Devam ederse destek ekibine bildirin.</td></tr><tr><td>100</td><td>offlineSalesEmpty</td><td>Çevrimdışı satış bulunamadı.</td><td>Gönderilecek çevrimdışı satış yok. İşlem yapmaya gerek yoktur.</td></tr><tr><td>101</td><td>abortFail</td><td>İşlem iptal edilemedi.</td><td>İptal edilecek aktif bir ödeme işlemi bulunamadı. İşlem zaten tamamlanmış olabilir veya hiç başlatılmamış olabilir. Mevcut satış durumunu GetSaleResult ile sorgulayarak kontrol edin.</td></tr><tr><td>102</td><td>abortOperationNotFound</td><td>İşlem bulunamadı.</td><td>İptal edilmeye çalışılan işlem bulunamadı. Devam eden bir işlem olduğundan emin olun.</td></tr><tr><td>103</td><td>currencySaleMerchantAndTerminalNotAllowed</td><td>Üye işyerinin ve terminalin dövizli satış yetkisi bulunmamaktadır.</td><td>Dövizli satış yapabilmek için hem üye işyeri hem de terminal yetkisi gereklidir. Sistem yöneticinize başvurun.</td></tr><tr><td>104</td><td>currencySaleMerchantNotAllowed</td><td>Üye işyerinin dövizli satış yetkisi bulunmamaktadır.</td><td>Üye işyeri dövizli satışa yetkili değil. Sistem yöneticinize başvurun.</td></tr><tr><td>105</td><td>currencySaleTerminalNotAllowed</td><td>Terminalin dövizli satış yetkisi bulunmamaktadır.</td><td>Terminal dövizli satışa yetkili değil. Sistem yöneticinize başvurun.</td></tr><tr><td>106</td><td>currencyPaymentMediatorNotAllowed</td><td>$<em>arg</em> numaralı ödeme aracı dövizli satışı desteklememektedir.</td><td>Bu ödeme aracısı dövizli işlem desteklemiyor. Döviz destekli bir ödeme aracısı kullanın.</td></tr><tr><td>107</td><td>currencyTerminalPaymentMediatorNotAllowed</td><td>$<em>arg</em> numaralı ödeme aracının bu terminalde dövizli satış yetkisi bulunmamaktadır.</td><td>Bu ödeme aracısının terminaldeki dövizli satış yetkisini sistem yöneticinize kontrol ettirin.</td></tr><tr><td>108</td><td>availableCurrencyPaymentMediatorNotFound</td><td>Bu terminalde dövizli ödeme aracı bulunmamaktadır.</td><td>Terminale döviz destekli ödeme aracısı tanımlanmamış. Sistem yöneticinize başvurun.</td></tr><tr><td>109</td><td>currencyExchangeRateMismatch</td><td>Gönderilen $<em>arg</em> kur bilgilerinde uyuşmazlık bulunmaktadır.</td><td>Gönderilen döviz kuru güncel değil veya hatalı. Güncel kur değerini alıp tekrar gönderin.</td></tr><tr><td>110</td><td>customerCannotBeEmpty</td><td>Müşteri bilgileri boş olamaz.</td><td>Bu satış tipinde müşteri bilgileri zorunludur. Müşteri bilgilerini doldurun.</td></tr><tr><td>111</td><td>partialRefundNotSupported</td><td>İade Bilgi Fişi için parçalı iade desteklenmemektedir.</td><td>Bu belge tipi için kısmi iade yapılamaz. Satışın tamamını iptal edin.</td></tr><tr><td>112</td><td>invalidTotalAmount</td><td>Tutar boş veya negatif olamaz.</td><td>Tutar alanına 0'dan büyük geçerli bir değer gönderin.</td></tr><tr><td>113</td><td>emptySaleReason</td><td>Açıklama boş olamaz.</td><td>Satış açıklaması/neden alanını doldurun.</td></tr><tr><td>114</td><td>emptyInvoiceData</td><td>Fatura bilgileri boş olamaz.</td><td>Fatura bilgileri alanlarını doldurun.</td></tr><tr><td>115</td><td>invalidInvoiceNo</td><td>Geçersiz fatura no.</td><td>Geçerli bir fatura numarası gönderin.</td></tr><tr><td>116</td><td>invalidInvoiceDate</td><td>Geçersiz fatura tarihi.</td><td>Geçerli formatta bir fatura tarihi gönderin.</td></tr><tr><td>117</td><td>invoiceDataLimit</td><td>En fazla 15 adet fatura ekleyebilirsiniz.</td><td>Bir satışa en fazla 15 fatura eklenebilir. Fatura sayısını azaltın.</td></tr><tr><td>118</td><td>offlineSaleNotAllowedForNonAnonymousCustomer</td><td>Çevrimdışı iken sadece nihai tüketiciye satış yapılabilir.</td><td>Çevrimdışı modda faturalı satış yapılamaz. Müşteri bilgisini kaldırıp nihai tüketici olarak satış yapın veya internet bağlantısı sağlayın.</td></tr><tr><td>119</td><td>mediatorNotInitialized</td><td>$<em>arg</em> numaralı ödeme sağlayıcısı başlatılmamış.</td><td>Belirtilen ödeme sağlayıcısının sürücüsü (driver) başlatılamamış. Sistem otomatik olarak yeniden başlatmayı dener, ancak başarısız olursa bu hata döner. POS uygulamasını yeniden başlatın. Sorun devam ederse Ayarlar > Terminal Ayarları menüsünden veri güncelleme yapın. Hâlâ çözülmezse ödeme sağlayıcısının terminal üzerinde doğru tanımlı olduğunu sistem yöneticinize kontrol ettirin.</td></tr><tr><td>120</td><td>paymentAmountLimit</td><td>Ödeme tutarı 0.05TL ve altında olamaz.</td><td>Minimum ödeme tutarı 0.05 TL'dir. Daha yüksek bir tutar gönderin.</td></tr><tr><td>121</td><td>jewelleryAppNotFound</td><td>Kuyum satış uygulaması bulunamadı.</td><td>Bu terminalde kuyum satış uygulaması tanımlı değil. Sistem yöneticinize başvurun.</td></tr><tr><td>122</td><td>emptyJewelleryItem</td><td>Kuyum ürün alanı boş olamaz.</td><td>Kuyum satışı için en az bir ürün kalemi ekleyin.</td></tr><tr><td>123</td><td>invalidGramPrice</td><td>Geçersiz gram fiyat.</td><td>GramPrice alanına 0'dan büyük geçerli bir değer gönderin.</td></tr><tr><td>124</td><td>invalidGramWeight</td><td>Geçersiz gram ağırlık.</td><td>GramWeight alanına 0'dan büyük geçerli bir değer gönderin.</td></tr><tr><td>125</td><td>invalidLaborCostPerGram</td><td>Geçersiz gram başı işçilik.</td><td>LaborCostPerGram alanına geçerli bir değer gönderin.</td></tr><tr><td>126</td><td>invalidSingleLaborCost</td><td>Geçersiz tek işçilik.</td><td>SingleLaborCost alanına geçerli bir değer gönderin.</td></tr><tr><td>127</td><td>invalidTotalLaborCost</td><td>Geçersiz toplam işçilik.</td><td>Toplam işçilik tutarını kontrol edin. Gram işçilik veya tek işçilik hesabıyla uyumlu olmalıdır.</td></tr><tr><td>128</td><td>jewelleryTotalPriceMismatch</td><td>Hesaplanan toplam satış tutarı ($<em>arg</em>) ile gönderilen toplam satış tutarı ($<em>arg2</em>) eşit değildir.</td><td>Kuyum satış tutarı hesaplamasını kontrol edin: (GramPrice × GramWeight) + İşçilik = TotalPrice.</td></tr><tr><td>129</td><td>repeatedOrderNo</td><td>Gönderilen satışa ait Order No $<em>arg</em> ile son satış işleminize ait Order No aynıdır.</td><td>Gönderilen OrderNo, son başarılı satış işleminin OrderNo değeri ile aynıdır (yalnızca son satışa karşı kontrol edilir). Her satış için benzersiz bir OrderNo kullanın. Eğer önceki satış sonucunu almak istiyorsanız, yanıtta dönen satış verisini kullanabilir veya GetMerchantSale/GetSaleResult ile önceki satışın sonucunu sorgulayabilirsiniz.</td></tr><tr><td>130</td><td>ongoingSale</td><td>$<em>arg</em> numaralı işlem devam etmektedir.</td><td>Sorgulamaya çalıştığınız satış (OrderNo, SaleId veya SaleNumber ile eşleşen) şu anda POS cihazında işlenmektedir. Satış henüz tamamlanmadığı için sonucu sorgulanamaz. Satışın tamamlanmasını bekleyin, ardından GetMerchantSale/GetSaleResult ile tekrar sorgulayın. Not: Bu hata satış sonucu sorgulama sırasında döner; yeni satış başlatma sırasında benzer durum için hata kodu 30 (alreadyProcessingSale) kullanılır.</td></tr><tr><td>131</td><td>invalidPin</td><td>Geçersiz pin.</td><td>Geçerli formatta bir PIN gönderin.</td></tr><tr><td>132</td><td>wrongPin</td><td>Hatalı pin. Kalan pin giriş hakkı: $<em>arg</em>.</td><td>Doğru PIN'i girin. Kalan hak sayısına dikkat edin; haklar biterse hesap kilitlenebilir.</td></tr><tr><td>133</td><td>noPinDefinition</td><td>Cihazda pin tanımı bulunmuyor.</td><td>Cihazda PIN tanımlanmamış. Sistem yöneticisine PIN tanımlatın.</td></tr><tr><td>134</td><td>wrongPinUserName</td><td>$<em>arg</em> adında pin kullanıcısı bulunmuyor.</td><td>Gönderilen kullanıcı adı cihazda tanımlı değil. Doğru kullanıcı adını girin.</td></tr><tr><td>135</td><td>invalidPriceEffect</td><td>Rate ve Amount alanlarından sadece birisi kullanılmalıdır.</td><td>İskonto için ya oran (Rate) ya da tutar (Amount) gönderin, ikisini birden değil.</td></tr><tr><td>136</td><td>invalidDiscountAmount</td><td>İndirim tutarı 0'dan büyük GrossPrice'dan küçük olmalıdır.</td><td>İndirim tutarı 0 ile brüt fiyat arasında bir değer olmalıdır.</td></tr><tr><td>137</td><td>invalidInterestAmount</td><td>Artırım tutarı 0'dan büyük olmalıdır.</td><td>Artırım (faiz) tutarını 0'dan büyük gönderin.</td></tr><tr><td>138</td><td>techposTerminalBusy</td><td>Techpos Terminali meşgul. Lütfen daha sonra tekrar deneyiniz.</td><td>Techpos terminali başka bir işlemde. Birkaç saniye bekleyip tekrar deneyin.</td></tr><tr><td>139</td><td>invalidAdisyonName</td><td>Adisyon adı geçersiz.</td><td>AdisyonName alanına geçerli bir adisyon adı gönderin.</td></tr><tr><td>140</td><td>invalidAdisyonTableName</td><td>Adisyon masa adı geçersiz.</td><td>Masa adı alanına geçerli bir değer gönderin.</td></tr><tr><td>141</td><td>invalidAdisyonOpenTime</td><td>Adisyon açılış zamanı geçersiz.</td><td>Adisyon açılış zamanını geçerli bir tarih-saat formatında gönderin.</td></tr><tr><td>142</td><td>adisyonNumberFailure</td><td>Adisyon numarası alınamadı. Lütfen daha sonra tekrar deneyiniz.</td><td>Adisyon numarası otomatik oluşturulamadı. İşlemi tekrar deneyin.</td></tr><tr><td>143</td><td>wrongSerialRequestFormat</td><td>Hatalı istek! Gönderilen istek PavoPOS# ile başlamalıdır.</td><td>Seri port entegrasyonunda istek "PavoPOS#" önekiyle başlamalıdır. İstek formatınızı düzeltin.</td></tr><tr><td>144</td><td>serialRequestTimeOut</td><td>Zaman aşımı. Servis giriş parametreleri alınamadı.</td><td>Seri port üzerinden veri zamanında alınamadı. Bağlantıyı ve gönderim hızını kontrol edin.</td></tr><tr><td>145</td><td>ongoingCancellation</td><td>$<em>arg</em> numaralı iptal işlemi devam etmektedir.</td><td>Bir iptal işlemi halen devam ediyor. Tamamlanmasını bekleyin.</td></tr><tr><td>146</td><td>emptyTurmobInput</td><td>TCKN veya VKN boş olamaz.</td><td>Türmob sorgusunda TCKN veya VKN alanını doldurun.</td></tr><tr><td>147</td><td>emptyTurmobResponse</td><td>Türmob sorgusundan boş yanıt döndü.</td><td>Türmob servisi yanıt vermedi. İnternet bağlantısını kontrol edip tekrar deneyin.</td></tr><tr><td>148</td><td>turmobServiceError</td><td>Türmob servisinde hata.</td><td>Türmob servisi geçici olarak erişilemez olabilir. Daha sonra tekrar deneyin.</td></tr><tr><td>149</td><td>eInvoiceCustomerNotAllowed</td><td>İade Bilgi Fişi için e-fatura mükellefi seçilemez.</td><td>İade Bilgi Fişi belgesi için e-fatura mükellef müşteri kullanılamaz. Müşteri tipini değiştirin.</td></tr><tr><td>150</td><td>customerTaxpayerInfoNotReceived</td><td>Müşteri mükellef bilgileri alınamadı.</td><td>GİB'den mükellef bilgisi alınamadı. İnternet bağlantısını kontrol edin ve tekrar deneyin.</td></tr><tr><td>151</td><td>noInternetConnection</td><td>İnternet bağlantınız yok.</td><td>POS cihazının internet bağlantısı yok. WiFi veya mobil veri bağlantısını kontrol edin. Not: Bu hata genel internet bağlantı kontrolü sonucu döner; satış başlatma sırasında bağlantı yokluğu için hata kodu 218 (cannotStartSaleDueToNoNetwork) kullanılır.</td></tr><tr><td>152</td><td>updateTerminalDataError</td><td>Terminal verileri güncellenirken hata oluştu.</td><td>Veri güncelleme başarısız. İnternet bağlantısını kontrol edip tekrar deneyin.</td></tr><tr><td>153</td><td>terminalSettingsTypeMismatch</td><td>TerminalSettings veri tipi boolean olmalıdır.</td><td>TerminalSettings parametresini boolean (true/false) olarak gönderin.</td></tr><tr><td>154</td><td>isposMediatorNotDefined</td><td>İşpos ödeme aracısı tanımlı değil.</td><td>Terminalde İşpos ödeme aracısı tanımlı değil. Sistem yöneticinize başvurun.</td></tr><tr><td>155</td><td>inflightModeNotAllowed</td><td>Inflight mode izni yok.</td><td>Bu terminal uçuş modu yetkisine sahip değil. Sistem yöneticinize başvurun.</td></tr><tr><td>156</td><td>enterInflightModeError</td><td>Inflight mode giriş hatası.</td><td>Uçuş moduna giriş başarısız. İşlemi tekrar deneyin.</td></tr><tr><td>157</td><td>exitInflightModeError</td><td>Inflight mode çıkış hatası.</td><td>Uçuş modundan çıkış başarısız. İşlemi tekrar deneyin.</td></tr><tr><td>158</td><td>rebootDeviceError</td><td>RebootDevice hatası.</td><td>Cihaz yeniden başlatılamadı. Manuel olarak cihazı yeniden başlatın.</td></tr><tr><td>159</td><td>networkStatusTypeMismatch</td><td>networkStatus veri tipi boolean olmalıdır.</td><td>networkStatus parametresini boolean (true/false) olarak gönderin.</td></tr><tr><td>160</td><td>vatRatePaymentLimitExceeded</td><td>Vergi oranı kısıtı olan ödeme aracılarınız için ödenebilecek miktar aşılmıştır.</td><td>Bu ödeme aracısı yalnızca belirli KDV oranına sahip ürünler için kullanılabilir (örn: yemek kartları %10 KDV'li ürünlerle sınırlıdır). Sistem, sepetteki uygun KDV oranına sahip kalemlerin toplam tutarından bu aracı ile daha önce yapılan ödemeleri düşer. Kalan ödenebilir tutar, gönderilen ödeme tutarından küçükse veya sıfırsa bu hata döner. Ödeme tutarını düşürün veya farklı bir ödeme aracısı kullanın.</td></tr><tr><td>161</td><td>expenseBillAppNotFound</td><td>İade Bilgi Fişi satış uygulaması bulunamadı.</td><td>Terminalde İade Bilgi Fişi uygulaması tanımlı değil. Sistem yöneticinize başvurun.</td></tr><tr><td>162</td><td>asyncSaleNotEnabled</td><td>Terminal asenkron mode değil.</td><td>Bu işlem asenkron mod gerektiriyor fakat terminal asenkron modda değil. Sistem yöneticinize başvurun.</td></tr><tr><td>163</td><td>invalidRelatedSaleId</td><td>Geçersiz RelatedSaleId</td><td>İade/iptal işlemi için geçerli bir ilişkili satış ID'si gönderin.</td></tr><tr><td>164</td><td>invalidRelatedSaleItemId</td><td>Geçersiz RelatedSaleItemId: $<em>arg</em></td><td>İade işlemi için geçerli bir ilişkili satış kalemi ID'si gönderin. Orijinal satışın kalem ID'lerini kontrol edin.</td></tr><tr><td>165</td><td>invalidRelatedPaymentId</td><td>Geçersiz RelatedPaymentId: $<em>arg</em></td><td>İade işlemi için geçerli bir ilişkili ödeme ID'si gönderin. Orijinal satışın ödeme ID'lerini kontrol edin.</td></tr><tr><td>166</td><td>saleItemReturnAmountMisMatch</td><td>İade edilecek kalem miktarı ve birim ücreti hesabı($<em>arg</em>) iade edilecek ($<em>arg2</em>) ücrete eşit değil.</td><td>İade kaleminin miktarı × birim ücreti = iade tutarı formülünü kontrol edin.</td></tr><tr><td>167</td><td>paymentInformationCanNotBeEmpty</td><td>Ödeme bilgileri boş olamaz.</td><td>Ödeme bilgileri (PaymentInformation) alanını doldurun.</td></tr><tr><td>168</td><td>invalidIsVoidInformation</td><td>Ödeme aracısı IsVoid parametresi geçersiz.</td><td>IsVoid parametresini doğru formatta gönderin.</td></tr><tr><td>169</td><td>paymentRemainingVoidableAmount</td><td>$<em>arg</em> nolu ödeme için kalan eşlenikli iade miktarı $<em>arg2</em> TL'dir</td><td>Bu ödeme için void iade edilebilecek maksimum tutar belirtilmiştir. İade tutarını bu limite uygun gönderin.</td></tr><tr><td>170</td><td>invoiceSalePartialReturnError</td><td>E-Faturalı bir satış için kısmi iade yapılamaz.</td><td>E-fatura düzenlenmiş satışlarda kısmi iade yapılamaz. Satışın tamamını CancelSale ile iptal edin. Kısmi iade yapmak istiyorsanız, satışın e-fatura yerine e-arşiv veya fatura bilgi fişi ile yapılmış olması gerekir.</td></tr><tr><td>171</td><td>multipleVoidPayment</td><td>Aynı RelatedPayment için birden fazla Void iade yöntemi gönderilemez.</td><td>Bir ödeme için yalnızca bir Void iade talebi gönderilebilir. Tekrarlayan Void taleplerini kaldırın.</td></tr><tr><td>172</td><td>invalidReturnAmount</td><td>$<em>arg</em> numaralı sipariş kalemi için geçersiz ReturnAmount.</td><td>ReturnAmount alanına 0'dan büyük ve orijinal kalem tutarını aşmayan bir değer gönderin.</td></tr><tr><td>173</td><td>currencyReturnNotAllowed</td><td>Dövizli satış için iade yapılamaz.</td><td>Dövizli satışlarda iade işlemi desteklenmiyor.</td></tr><tr><td>174</td><td>givenAmountError</td><td>Verilen tutar ödenen tutardan küçük olamaz.</td><td>Verilen tutarı ödenen tutara eşit veya daha büyük gönderin.</td></tr><tr><td>175</td><td>inputKeyError</td><td>Gönderilen input boş veya key hatalı. Bu servis için input key: $<em>arg</em></td><td>İstekte beklenen input key'i kullanın. Hata mesajındaki doğru key adını kullanarak veriyi gönderin.</td></tr><tr><td>176</td><td>logoutError</td><td>Logout işleminde hata oluştu.</td><td>Çıkış işlemi başarısız. İşlemi tekrar deneyin.</td></tr><tr><td>177</td><td>mediatorNotInFlightMode</td><td>$<em>arg</em> numaralı ödeme sağlayıcısı inflight mode'da değil.</td><td>Bu ödeme sağlayıcısı uçuş modunda değil. Önce EnterInflightMode ile uçuş moduna girin.</td></tr><tr><td>178</td><td>invalidMainDocumentType</td><td>$<em>arg</em> numaralı "MainDocumentType" bu satış için geçersiz.</td><td>Bu satış tipi için geçerli bir MainDocumentType gönderin.</td></tr><tr><td>179</td><td>invalidAllowedPaymentMediator</td><td>$<em>arg</em> numaralı ödeme sağlayıcısı bu terminalde tanımlı değil.</td><td>Belirtilen ödeme sağlayıcısı bu terminalde tanımlı değil. PaymentMediators servisiyle güncel listeyi kontrol edin.</td></tr><tr><td>180</td><td>notificationPhoneIsNotValid</td><td>Telefon numarasının uzunluğu 15 karakterden fazla olamaz.</td><td>Telefon numarasını 15 karakter veya altında gönderin.</td></tr><tr><td>181</td><td>invalidDocumentNote</td><td>Doküman notu alanı geçersiz.</td><td>DocumentNote alanına geçerli bir metin gönderin.</td></tr><tr><td>182</td><td>invalidExternalReferenceNumber</td><td>Geçersiz ExternalReferenceNumber.</td><td>ExternalReferenceNumber alanına geçerli bir değer gönderin.</td></tr><tr><td>183</td><td>invalidSaleReference</td><td>Geçersiz SaleReference.</td><td>SaleReference alanına geçerli bir değer gönderin.</td></tr><tr><td>184</td><td>invalidDiscountOnDocument</td><td>İade Bilgi Fişi için iskonto desteklenmemektedir.</td><td>İade Bilgi Fişi türünde iskonto uygulanamaz. İskontoyu kaldırarak tekrar gönderin.</td></tr><tr><td>185</td><td>invalidSuspendedSale</td><td>Geçersiz Askıda Satış.</td><td>Askıya alınan satış geçersiz veya bulunamadı. Askıdaki satışları listeleyin ve doğru satışı seçin.</td></tr><tr><td>186</td><td>invalidAddPaymentInput</td><td>Geçersiz AddPayment input.</td><td>AddPayment isteğindeki parametreleri kontrol edin. Doğru formatta gönderin.</td></tr><tr><td>187</td><td>addPaymentError</td><td>AddPayment hatası.</td><td>Ödeme ekleme işlemi başarısız. İşlemi tekrar deneyin. Devam ederse destek ekibine bildirin.</td></tr><tr><td>188</td><td>cannotStartSaleDueToOfflineSales</td><td>Terminal üzerinde ($<em>arg</em> günden) daha eski satış bulunmaktadır.</td><td>Terminalde belirtilen gün limitinden daha eski çevrimdışı (offline) satışlar bulunmaktadır. Yeni satış başlatabilmek için önce internet bağlantısı sağlayın ve bekleyen çevrimdışı satışları merkeze gönderin (SendOfflineSales). Gün limiti sistem tarafından belirlenir ve aşıldığında yeni satışa izin verilmez.</td></tr><tr><td>189</td><td>cannotStartSaleDueToLowBattery</td><td>Cihazda %$<em>arg</em> batarya seviyesi altında satış yapılamaz.</td><td>Cihazın batarya seviyesi satış yapabilmek için gereken minimum seviyenin altında. Satış başlatabilmek için şarj kablosunu takın ya da cihazı şarj beşiğine koyun. Şarj kablosu takılı iken batarya seviyesi düşük olsa bile satış başlatabilirsiniz.</td></tr><tr><td>190</td><td>saleMinGrossPriceError</td><td>Satış toplam tutarı $<em>arg</em> TL'den az olamaz.</td><td>Satış tutarını belirtilen minimum değerin üzerine çıkarın.</td></tr><tr><td>191</td><td>multiPaymentAmountError</td><td>Parçalı ödeme tutarı $<em>arg</em> TL'den az olamaz. Gönderilen değer: $<em>arg2</em></td><td>Parçalı ödeme tutarını belirtilen minimum değerin üzerine çıkarın.</td></tr><tr><td>192</td><td>paymentAmountError</td><td>Ödeme tutarı $<em>arg</em> TL'den az olamaz. Gönderilen değer: $<em>arg2</em></td><td>Ödeme tutarını belirtilen minimum değerin üzerine çıkarın.</td></tr><tr><td>193</td><td>openCashBoxError</td><td>OpenCashBox hatası.</td><td>Kasa çekmecesi açılamadı. Çekmece bağlantısını kontrol edin ve tekrar deneyin.</td></tr><tr><td>194</td><td>deviceNotReady</td><td>Cihaz hazır değil.</td><td>POS uygulaması henüz hazır durumda değil. Cihaz şu aşamalardan birinde olabilir: başlatılıyor, önbellek verileri yükleniyor, ödeme sağlayıcıları başlatılıyor, uygulama hatası, güncelleme gerekli veya ilk kurulum aşamasında. Cihazın ana ekrana (hazır duruma) geçmesini bekleyin. Uygulama hatası veya güncelleme gerekli durumunda POS uygulamasını yeniden başlatın veya sistem yöneticinize başvurun.</td></tr><tr><td>195</td><td>invalidExternalReferenceText</td><td>Geçersiz ExternalReferenceText.</td><td>ExternalReferenceText alanına geçerli bir değer gönderin.</td></tr><tr><td>196</td><td>invalidJsonData</td><td>Geçersiz JSON verisi.</td><td>Gönderilen JSON formatını kontrol edin. Geçerli bir JSON yapısı olduğundan emin olun.</td></tr><tr><td>197</td><td>saleItemNotFound</td><td>Ürün bulunamadı.</td><td>Belirtilen ürün/kalem bulunamadı. Satış kalemlerini kontrol edin.</td></tr><tr><td>198</td><td>invalidCustomerParty</td><td>Geçersiz müşteri tipi.</td><td>CustomerParty alanına geçerli bir müşteri tipi gönderin.</td></tr><tr><td>199</td><td>endOfDayRequired</td><td>Lütfen gün sonu alınız.</td><td>Ödeme sağlayıcısı (banka/acquirer) gün sonu yapılmasını zorunlu kılmaktadır. Ödeme işlemi banka tarafından reddedilmiş ve gün sonu talep edilmiştir. POS cihazından veya entegrasyon API'si üzerinden gün sonu (PerformEOD) işlemini gerçekleştirin, ardından ödemeyi tekrar deneyin.</td></tr><tr><td>200</td><td>invalidRefundableAmount</td><td>İade tutarı 0'dan büyük olmalı ve iade edilebilir tutar aşılmamalıdır.</td><td>İade tutarının 0'dan büyük ve orijinal satışın iade edilebilir kalan tutarından küçük veya eşit olduğunu kontrol edin.</td></tr><tr><td>201</td><td>intentRequestTimeOut</td><td>Intent Request zaman aşımı.</td><td>Intent isteği zaman aşımına uğradı. POS uygulamasının çalışır durumda olduğunu kontrol edin ve tekrar deneyin.</td></tr><tr><td>202</td><td>invalidRequestTime</td><td>Geçersiz RequestTime.</td><td>RequestTime alanına geçerli bir tarih-saat değeri gönderin.</td></tr><tr><td>203</td><td>invalidCardNumberMasking</td><td>Geçersiz kart numarası maskelenmesi.</td><td>Kart numarası maskeleme formatını kontrol edin.</td></tr><tr><td>204</td><td>responseSendFailed</td><td>Cevap gönderilirken hata oluştu.</td><td>POS işlemi gerçekleştirdi ancak yanıtı harici uygulamaya iletemededi. İşlem başarılı olmuş olabilir. GetMerchantSale veya GetSaleResult ile işlemin gerçek sonucunu sorgulayarak doğrulayın. İşlemi tekrar denemeden önce mutlaka sonucu kontrol edin; aksi halde mükerrer işlem oluşabilir.</td></tr><tr><td>205</td><td>removePaymentNotAllowed</td><td>Ödeme kaldır işlemi desteklenmiyor.</td><td>Bu işlem türü için ödeme kaldırma desteklenmiyor.</td></tr><tr><td>206</td><td>cannotStartSaleDueToOfflineTransactionLimit</td><td>Terminal üzerinde çevrimdışı işlem limitiniz $<em>arg</em> adettir.</td><td>Çevrimdışı işlem adedi limitine ulaşıldı. Satışları merkeze gönderin (SendOfflineSales) sonra tekrar deneyin.</td></tr><tr><td>207</td><td>cannotStartSaleDueToOfflineSaleLimit</td><td>Terminal üzerinde çevrimdışı satış tutarı $<em>arg</em>'den fazla olamaz.</td><td>Tek çevrimdışı satış tutar limitine ulaşıldı. Satışları merkeze gönderin sonra tekrar deneyin.</td></tr><tr><td>208</td><td>cannotStartSaleDueToOfflineTotalSaleLimit</td><td>Terminal üzerinde toplam çevrimdışı satış tutarı $<em>arg</em>'den fazla olamaz.</td><td>Toplam çevrimdışı satış tutar limitine ulaşıldı. Satışları merkeze gönderin (SendOfflineSales) sonra tekrar deneyin.</td></tr><tr><td>209</td><td>invalidAmountValue</td><td>Geçersiz tutar değeri.</td><td>Tutar alanına geçerli bir sayısal değer gönderin.</td></tr><tr><td>210</td><td>cannotSendMultiplePayments</td><td>Birden fazla ödemesi olan satışın ödemeleri geri alınamaz.</td><td>Çoklu ödeme (split payment) içeren satışlarda ödeme geri alma (reverse) yapılamaz. Bu tür satışları iptal etmek için CancelSale methodunu kullanın.</td></tr><tr><td>211</td><td>mediatorNotSupportedForReverse</td><td>Bu ödeme aracısı ile işlem iptali yapılamaz.</td><td>Bu ödeme aracısı reverse (geri alma) işlemini desteklemiyor. Farklı bir yöntem kullanın.</td></tr><tr><td>212</td><td>transactionNotFound</td><td>İşlem bulunamadı.</td><td>Geri alınmak istenen işlem bulunamadı. İşlem ID'sini kontrol edin.</td></tr><tr><td>213</td><td>amountMismatch</td><td>Gönderilen tutarlar eşleşmiyor.</td><td>Gönderilen tutar ile orijinal işlem tutarı eşleşmiyor. Tutarları kontrol edin.</td></tr><tr><td>214</td><td>cannotReverseTransaction</td><td>İşlem iptal edilirken hata.</td><td>İşlem geri alınamadı. İşlemi tekrar deneyin. Devam ederse destek ekibine bildirin.</td></tr><tr><td>215</td><td>paymentIsReversedButHaveErrorWhenTryToSaveData</td><td>İşlem iptal edildi ancak veritabanına kaydedilirken hata oluştu.</td><td>Kritik uyarı: Ödeme iptali banka/ödeme sağlayıcısı tarafında BAŞARILI olarak gerçekleşti, ancak bu bilgi POS'un yerel veritabanına kaydedilemedi. Ödeme iadesi yapılmıştır, veri tutarsızlığı oluşabileceğinden destek ekibine mutlaka bildirin ve işlem detaylarını paylaşın.</td></tr><tr><td>216</td><td>cannotStartSaleDueToNoCreditCardMediator</td><td>Terminal üzerinde kredi kartı tipinde bir ödeme sağlayıcı tanımlı olmadığından satış yapılamaz.</td><td>Terminale kredi kartı ödeme sağlayıcısı tanımlatın. Sistem yöneticinize başvurun.</td></tr><tr><td>217</td><td>cannotStartSaleDueToNoPaymentAvailableCreditCardMediator</td><td>$<em>arg</em> hazır değil. Terminal banka tanımı yaptırınız.</td><td>Terminalde tanımlı kredi kartı ödeme sağlayıcısı başlatılamamış (isInitialized=false). Şu adımları deneyin: (1) Ayarlar > Terminal Ayarları menüsünden veri güncelleme yapın. (2) POS uygulamasını yeniden başlatın. (3) Sorun devam ederse terminal banka tanımını sistem yöneticinize kontrol ettirin.</td></tr><tr><td>218</td><td>cannotStartSaleDueToNoNetwork</td><td>Satış başlatmak için ağ bağlantısı gereklidir.</td><td>Bu terminal çevrimdışı (offline) satışa izin vermiyor ve şu anda internet bağlantısı yok. WiFi, Ethernet veya mobil veri bağlantısını kontrol edin. Bağlantı sağlandıktan sonra tekrar deneyin. Not: Bu hata yalnızca çevrimdışı satışa izni olmayan ve inflight modda olmayan terminallerde görülür.</td></tr><tr><td>219</td><td>invalidSaleReturnProductAmount</td><td>Satışa ait iade edilebilecek ürün bulunmamaktadır.</td><td>Bu satışa ait tüm ürünler zaten iade edilmiş. İade edilecek ürün kalmamıştır.</td></tr><tr><td>220</td><td>paymentInformationCannotBiggerThanTotalAmount</td><td>Ödeme bilgileri toplam tutardan büyük olamaz.</td><td>Ödeme bilgilerindeki toplam tutarın satış tutarını aşmadığını kontrol edin.</td></tr><tr><td>221</td><td>invoiceNoCannotBeEmpty</td><td>İade Fatura No boş olamaz.</td><td>İade işlemi için fatura numarasını doldurun.</td></tr><tr><td>222</td><td>invoiceDateCannotBeEmpty</td><td>İade Fatura Tarihi boş olamaz.</td><td>İade işlemi için fatura tarihini doldurun.</td></tr><tr><td>223</td><td>customerPartyNotAllowedForEInvoiceReturn</td><td>İlgili satışın CustomerParty alanı kullanılacağından bu alan gönderilemez.</td><td>E-fatura iadelerinde müşteri bilgisi orijinal satıştan otomatik alınır. CustomerParty alanını göndermeyiniz.</td></tr><tr><td>224</td><td>naceCodeNotSupported</td><td>NACE faaliyet kodunuza göre &#x3C;$<em>arg</em>> ile istisnalı satış yapamazsınız.</td><td>Şirketinizin NACE faaliyet kodu bu ödeme aracısı ile istisnalı satışa izin vermiyor. Farklı bir ödeme aracısı kullanın.</td></tr><tr><td>225</td><td>merchantNaceCodeNotFound</td><td>Şirketiniz için faaliyet kodu (NACE) tanımı bulunmuyor.</td><td>Pavo Operasyon ile iletişime geçerek NACE faaliyet kodu tanımlatın.</td></tr><tr><td>226</td><td>productNameForbidden</td><td>Harici entegrasyon üzerinden genel ifadelerle ürün satışı yapılamaz. Ürün adı: $<em>arg</em></td><td>Entegrasyon üzerinden gönderilen ürün adı kara listede yer alan genel bir ifadedir ("Ürün", "Mal", "Hizmet" gibi). Mali mevzuat gereği ürün adları spesifik olmalıdır. Ürünün gerçek adını yazın (örn: "Kahve", "A4 Kağıt", "USB Kablo" gibi).</td></tr><tr><td>227</td><td>invalidAcquirerSectionName</td><td>Geçersiz AcquirerSectionName.</td><td>AcquirerSectionName alanına geçerli bir değer gönderin.</td></tr><tr><td>228</td><td>noPendingSales</td><td>Askıda satış bulunamadı.</td><td>Askıda bekleyen satış bulunmuyor. İşlem yapılmasına gerek yoktur.</td></tr><tr><td>229</td><td>pinModeError</td><td>Pin modu işlemi başarısız oldu.</td><td>PIN modu giriş/çıkış işlemi başarısız. İşlemi tekrar deneyin.</td></tr><tr><td>230</td><td>unsupportedIntentAction</td><td>Desteklenmeyen Intent action.</td><td>Gönderilen Intent action desteklenmiyor. Doğru action adını kullandığınızdan emin olun. Desteklenen methodlar için dokümantasyona bakın.</td></tr><tr><td>249</td><td>expenseReceiptCustomerNotAllowed</td><td>Serbest Gider Pusulası yalnızca TCKN sahibi gerçek kişi müşteri ile düzenlenebilir.</td><td>Serbest Gider Pusulası (MainDocumentType = 16) yalnızca gerçek kişi müşteri ile düzenlenebilir. CustomerParty içinde CustomerType = 1 ve geçerli bir TCKN gönderin; nihai tüketici, yabancı, tüzel ve kamu müşteri kabul edilmez.</td></tr><tr><td>255</td><td>expenseReceiptReturnCodeRequired</td><td>İade kodu bilgileri eksiksiz ve geçerli olmalıdır.</td><td>ReturnCodeInformation gönderiyorsanız ReturnCodeChannel (S = SMS kodu, I = iade kodu), ReturnCodeProvider (≤100 karakter), ReturnCodeTaxNo (geçerli VKN), ReturnCode (≤50 karakter) ve ReturnCodePhone (10 haneli, yalnızca rakam) alanlarının tümünü gönderin. Eksik/geçersiz alanların tamamı yanıttaki hata listesinde bildirilir. ReturnCodeInformation hiç gönderilmezse bu bilgiler POS ekranından alınır.</td></tr><tr><td>256</td><td>expenseReceiptCustomerRequired</td><td>Gider pusulası için müşteri bilgileri zorunludur.</td><td>Kısmi iade Serbest Gider Pusulası ile sonuçlanıyorsa ve AskCustomer false gönderildiyse müşteri bilgisi POS ekranından alınamaz; CustomerParty alanını (TCKN sahibi gerçek kişi) gönderin ya da AskCustomer alanını true yapıp bilgileri POS ekranından aldırın.</td></tr></tbody></table>


# Referans Bilgiler

Bu bölümde API Servisleri için tamamlayıcı bilgiler yer almaktadır.

## Sale Status

| StatusId | Ad                    | Açıklama                           |
| -------- | --------------------- | ---------------------------------- |
| 1        | Suspended             | Satış askıya alındı                |
| 2        | PaymentWaiting        | Ödeme bakliyor                     |
| 3        | DocumentCreating      | Döküman oluşturuluyor              |
| 4        | DocumentPending       | Döküman bekleniyor                 |
| 5        | DocumentCreated       | Döküman oluşturuldu                |
| 6        | Completed             | Tamamlandı                         |
| 7        | Abandoned             | Satıştan vazgeçildi                |
| 8        | DocumentFailed        | Döküman oluştırulamadı             |
| 9        | Signing               | İmzalanıyor                        |
| 10       | SigningFailed         | İmzalama işlemi başarısız          |
| 11       | Cancalled             | İptal edildi                       |
| 12       | PaymentCancelling     | Ödemeler iptal ediliyor            |
| 13       | PaymentCancelled      | Ödemeler iptal edildi              |
| 14       | PaymentCancelFailed   | Ödeme iptali geerçekleştirilemedi  |
| 15       | DocumentCancelling    | Döküman iptal ediliyor             |
| 16       | DocumentCancelFailed  | Döküman iptlai gerçekleştirilemedi |
| 17       | DocumentCancelPending | Döküman iptali bekleniyor          |
| 18       | Signed                | İmzalandı                          |
| 19       | ERPProcessing         | ERP operasyonlarında               |
| 20       | DocumentApproved      | Döküman onaylandı                  |
| 21       | DocumentNotApproved   | Döküman onaylanmadı                |
| 22       | InspectionPending     | Inspection bekleniyor              |
| 23       | UnCompletedSale       | Tamamlanmamış satış                |

***

## Sale Item Status

| StatusId | Ad      | Açıklama                                      |
| -------- | ------- | --------------------------------------------- |
| 1        | Added   | Sepete yeni bir kalem eklendiği zamanki statu |
| 2        | Removed | Eğer satış kalemi sepetten çıkarıldıysa       |

***

## Adisyon Status

| StatusId | Ad        | Açıklama                                       |
| -------- | --------- | ---------------------------------------------- |
| 1        | Open      | Adisyon açıksa ve henüz satış gerçekleşmediyse |
| 2        | Cancelled | Adisyon iptal edildiyse                        |
| 3        | Closed    | Adisyona ait satış gerçekleştiyse              |

***

## Payment Status

| StatusId | Ad                 | Açıklama                          |
| -------- | ------------------ | --------------------------------- |
| 1        | WaitingPayment     | Ödeme bekleniyor                  |
| 2        | Completed          | Ödeme işlemi tamamlandı           |
| 3        | Failed             | Ödeme işlemi tamamlanamadı.       |
| 4        | WaitingCancel      | Ödeme iptali bekleniyor           |
| 5        | Cancelled          | Ödeme iptal edildi                |
| 6        | CancelFailed       | İptal işlemi yapılamadı           |
| 7        | Abandoned          | Ödeme terk edildi                 |
| 8        | CancelAbandoned    | Ödeme iptali terk edildi          |
| 9        | InProgress         | Ödeme işleminde                   |
| 10       | CompletePayment    | Ödeme alındı                      |
| 11       | FailPayment        | Ödeme başarısız                   |
| 12       | CompleteCancel     | Ödeme iptali tamamlandı           |
| 13       | FailCancel         | Ödeme iptali başarısız            |
| 14       | Abandon            | Ödeme terk ediliyor               |
| 15       | WaitingForReversal | Reversal işlemler için bekleniyor |
| 16       | CancelPending      | Ödeme iptali bekleniyor           |

***

## Cloud Status

| StatusId | Ad         |
| -------- | ---------- |
| 1        | Initial    |
| 2        | InProgress |
| 3        | Completed  |
| 4        | Abonded    |
| 5        | Aborted    |

***

## Integration Sale Types

| IntegrationSaleType | Ad                          |
| ------------------- | --------------------------- |
| 2                   | AdvanceSale                 |
| 3                   | CurrentSale                 |
| 4                   | JewellerySale               |
| 6                   | PartialReturn               |
| 7                   | PartialReturnForAdvanceSale |

***

## Payment Types

| Id | Ad            |
| -- | ------------- |
| 1  | Nakit         |
| 2  | Kredi Kartı   |
| 3  | Yemek Kartı   |
| 6  | Banka Kartı   |
| 9  | TransferEFT   |
| 10 | Fatura        |
| 11 | CreditPayment |
| 12 | Ulaşım Kartı  |
| 13 | Hediye Kartı  |
| 14 | Açık Hesap    |
| 18 | Çek           |
| 20 | Advance       |
| 21 | Cüzdan        |
| 22 | Diğer         |

***

## Payment Mediator

| Id | Name                     | Type |
| -- | ------------------------ | ---- |
| 1  | Nakit                    | 1    |
| 2  | BKMTechPos               | 2    |
| 4  | Multinet                 | 3    |
| 10 | Harici Yemek Kartı       | 3    |
| 13 | Metropol                 | 3    |
| 14 | Harici Ödeme Sağlayıcı   | 22   |
| 26 | Pluxee(Sodexo)           | 3    |
| 27 | Ödemesiz                 | 14   |
| 28 | Havale/EFT               | 14   |
| 29 | Açık Hesap               | 14   |
| 30 | Ticket-Restaurant        | 3    |
| 31 | İş Bankası               | 2    |
| 32 | Harici Kapalı Devre      | 18   |
| 33 | Paye                     | 3    |
| 34 | Macellan                 | 21   |
| 35 | İstanbulkart             | 12   |
| 36 | Multinet - %0            | 3    |
| 37 | NurolPOS                 | 2    |
| 38 | AlbarakaPOS              | 2    |
| 39 | TokenFlex                | 3    |
| 40 | Metropol - %0            | 3    |
| 41 | Setcard                  | 3    |
| 42 | iWallet                  | 3    |
| 43 | Papel ile Öde            | 21   |
| 44 | Multinet - MultiGift Neo | 13   |

***

## Payment Provider Brand

<table><thead><tr><th>Id</th><th>Ad</th><th width="247">Mediator</th></tr></thead><tbody><tr><td>1</td><td>Diğer</td><td>10</td></tr><tr><td>6</td><td>Multinet</td><td>10</td></tr><tr><td>7</td><td>Metropol</td><td>10</td></tr><tr><td>8</td><td>Pluxee</td><td>10</td></tr><tr><td>9</td><td>Ticket</td><td>10</td></tr><tr><td>10</td><td>Setcard</td><td>10</td></tr><tr><td>11</td><td>TokenFlex</td><td>10</td></tr><tr><td>12</td><td>Paye</td><td>10</td></tr><tr><td>13</td><td>iWallet</td><td>10</td></tr><tr><td>21</td><td>Yemek Sepeti - Diğer</td><td>10</td></tr><tr><td>22</td><td>Yemek Sepeti - Multinet</td><td>10</td></tr><tr><td>23</td><td>Yemek Sepeti - Metropol</td><td>10</td></tr><tr><td>24</td><td>Yemek Sepeti - Pluxee</td><td>10</td></tr><tr><td>25</td><td>Yemek Sepeti - Ticket</td><td>10</td></tr><tr><td>26</td><td>Yemek Sepeti - Setcard</td><td>10</td></tr><tr><td>27</td><td>Yemek Sepeti - TokenFlex</td><td>10</td></tr><tr><td>28</td><td>Yemek Sepeti - Paye</td><td>10</td></tr><tr><td>29</td><td>Yemek Sepeti - iWallet</td><td>10</td></tr><tr><td>41</td><td>Getir Yemek - Diğer</td><td>10</td></tr><tr><td>42</td><td>Getir Yemek - Multinet</td><td>10</td></tr><tr><td>43</td><td>Getir Yemek - Metropol</td><td>10</td></tr><tr><td>44</td><td>Getir Yemek - Pluxee</td><td>10</td></tr><tr><td>45</td><td>Getir Yemek - Ticket</td><td>10</td></tr><tr><td>46</td><td>Getir Yemek - Setcard</td><td>10</td></tr><tr><td>47</td><td>Getir Yemek - TokenFlex</td><td>10</td></tr><tr><td>48</td><td>Getir Yemek - Paye</td><td>10</td></tr><tr><td>49</td><td>Getir Yemek - iWallet</td><td>10</td></tr><tr><td>61</td><td>Trendyol Yemek - Diğer</td><td>10</td></tr><tr><td>62</td><td>Trendyol Yemek - Multinet</td><td>10</td></tr><tr><td>63</td><td>Trendyol Yemek - Metropol</td><td>10</td></tr><tr><td>64</td><td>Trendyol Yemek - Pluxee</td><td>10</td></tr><tr><td>65</td><td>Trendyol Yemek - Ticket</td><td>10</td></tr><tr><td>66</td><td>Trendyol Yemek - Setcard</td><td>10</td></tr><tr><td>67</td><td>Trendyol Yemek - TokenFlex</td><td>10</td></tr><tr><td>68</td><td>Trendyol Yemek - Paye</td><td>10</td></tr><tr><td>69</td><td>Trendyol Yemek - iWallet</td><td>10</td></tr><tr><td>81</td><td>Migros Yemek - Diğer</td><td>10</td></tr><tr><td>82</td><td>Migros Yemek - Multinet</td><td>10</td></tr><tr><td>83</td><td>Migros Yemek - Metropol</td><td>10</td></tr><tr><td>84</td><td>Migros Yemek - Pluxee</td><td>10</td></tr><tr><td>85</td><td>Migros Yemek - Ticket</td><td>10</td></tr><tr><td>86</td><td>Migros Yemek - Setcard</td><td>10</td></tr><tr><td>87</td><td>Migros Yemek - TokenFlex</td><td>10</td></tr><tr><td>88</td><td>Migros Yemek - Paye</td><td>10</td></tr><tr><td>89</td><td>Migros Yemek - iWallet</td><td>10</td></tr><tr><td>200</td><td>Yemek Sepeti Online Ödeme</td><td>14</td></tr><tr><td>201</td><td>Getir Online Ödeme</td><td>14</td></tr><tr><td>202</td><td>Trendyol Online Ödeme</td><td>14</td></tr><tr><td>203</td><td>Migros Yemek Online Ödeme</td><td>14</td></tr><tr><td>204</td><td>Web Sitesi Online Ödeme</td><td>14</td></tr><tr><td>205</td><td>Hediye Kartı</td><td>14</td></tr><tr><td>206</td><td>Puan Kullanım</td><td>14</td></tr><tr><td>207</td><td>Üye İşyeri Cüzdanı</td><td>14</td></tr><tr><td>208</td><td>Chippin</td><td>14</td></tr><tr><td>209</td><td>Hopi</td><td>14</td></tr><tr><td>210</td><td>iBurda</td><td>14</td></tr><tr><td>211</td><td>Ön Ödeme</td><td>14</td></tr><tr><td>212</td><td>Para Çeki</td><td>14</td></tr><tr><td>213</td><td>Hediye Çeki</td><td>14</td></tr><tr><td>214</td><td>Firma Çeki</td><td>14</td></tr><tr><td>215</td><td>Müşteri Senedi</td><td>14</td></tr><tr><td>216</td><td>Tıkla Gelsin</td><td>14</td></tr><tr><td>217</td><td>Esko Kart</td><td>14</td></tr><tr><td>218</td><td>Hasya Alış Veriş Kartı</td><td>14</td></tr><tr><td>219</td><td>İade Çeki</td><td>14</td></tr><tr><td>220</td><td>İyzico</td><td>14</td></tr><tr><td>221</td><td>Kredili</td><td>14</td></tr><tr><td>222</td><td>Değişim</td><td>14</td></tr><tr><td>223</td><td>Takas</td><td>14</td></tr><tr><td>224</td><td>Çek</td><td>14</td></tr><tr><td>225</td><td>HGS</td><td>14</td></tr><tr><td>226</td><td>SGK Ödemesi</td><td>14</td></tr><tr><td>227</td><td>Katkı Payı Kurum</td><td>14</td></tr><tr><td>228</td><td>Hediyemo</td><td>14</td></tr><tr><td>229</td><td>Totem</td><td>14</td></tr><tr><td>230</td><td>Pluxee Hediye</td><td>14</td></tr><tr><td>231</td><td>Multigift Neo</td><td>14</td></tr><tr><td>232</td><td>Mavi Kartuş Puan</td><td>14</td></tr><tr><td>233</td><td>iWallet Gift</td><td>14</td></tr><tr><td>234</td><td>Ticket Gift</td><td>14</td></tr><tr><td>235</td><td>Setcard Giyim Kart</td><td>14</td></tr><tr><td>236</td><td>Starbucks Card</td><td>14</td></tr><tr><td>237</td><td>Starbucks Card Kurumsal</td><td>14</td></tr></tbody></table>

***

## Operation Types

| Id | Ad      | Açıklama          |
| -- | ------- | ----------------- |
| 1  | Payment | Ödeme yapılabilir |
| 2  | Void    | İptal yapılabilir |
| 3  | Refund  | İade yapılabilir  |

***

## Price Effect Type

<table><thead><tr><th width="128">Id</th><th>Ad</th><th>Açıklama</th></tr></thead><tbody><tr><td>1</td><td>Line-Level Discount</td><td>Satır bazlı indirim</td></tr><tr><td>2</td><td>Sale-Level Discount</td><td>Satış bazlı indirim</td></tr><tr><td>3</td><td>Sale-Level Markup / Sale-Level Increase</td><td>Satış bazlı artırım</td></tr><tr><td>4</td><td>Line-Level Markup / Line-Level Increase</td><td>Satır bazlı artırım</td></tr></tbody></table>

***

## Tax Group Code

<table><thead><tr><th>TaxGroupId</th><th>Ad</th><th width="186">Kod</th><th width="187">Açıklama</th></tr></thead><tbody><tr><td>43</td><td>Müstahsil</td><td></td><td>Müstahsil makbuzunda oluşacak verginin hesabıdır.</td></tr><tr><td>44</td><td>ESmm GVSTPJ20-KDV20</td><td>STP20-KDV20</td><td>Serbest Meslek makbuzunda oluşacak verginin hesabıdır.</td></tr><tr><td>48</td><td>KDV%20</td><td>KDV18</td><td>10Temmuz2023 güncellendi..</td></tr><tr><td>49</td><td>KDV%10</td><td>KDV8</td><td>10Temmuz2023 güncellendi..</td></tr><tr><td>50</td><td>KDV%1</td><td>KDV1</td><td></td></tr><tr><td>57</td><td>KDV %0-351</td><td>KDV0</td><td>Kontroller sonrası kullanımdan kaldırılacaktır. KDV 0 ürünleriniz için bu vergi grubunu kullanmayın. İstisna kodu bilgisini de içeren diğer vergi grubu kodlarımızı kullanınız. </td></tr><tr><td>59</td><td>KDV %0-Altın-805</td><td>805</td><td>Altından mamül veya altın ihtiva eden ziynet eşyaları ile sikke altınların teslim ve ithali</td></tr><tr><td>60</td><td>KDV %0-Gümüş</td><td>808</td><td>Külçe gümüş ve gümüşten mamül eşya teslimleri</td></tr><tr><td>61</td><td>ESmm GVSTPJ20-KDV10</td><td>STP20-KDV10</td><td>Serbest Meslek makbuzunda oluşacak verginin hesabıdır. 10Temmuz2023 güncellendi.</td></tr><tr><td>62</td><td>KDV %20-612 Tevkifat</td><td>KDV18-612</td><td>10Temmuz2023 güncellendi.</td></tr><tr><td>63</td><td>KDV %20-615 Tevkifat</td><td>KDV18-615</td><td>10Temmuz2023 güncellendi.</td></tr><tr><td>64</td><td>KDV %20-614 Tevkifat</td><td>KDV18-614</td><td>10Temmuz2023 güncellendi.</td></tr><tr><td>65</td><td>KDV %20-625 Tevkifat</td><td>KDV18-625</td><td>10Temmuz2023 güncellendi.</td></tr><tr><td>66</td><td>KDV %20-624 Tevkifat</td><td>KDV18-624</td><td>10Temmuz2023 güncellendi.</td></tr><tr><td>67</td><td>Esmm GVSTP0-Kdv20</td><td>STP0-KDV20</td><td>Serbest Meslek makbuzu KDV 20 Stopaj 0 10Temmuz2023 güncellendi.</td></tr><tr><td>69</td><td>dutyFree</td><td>dutyFree</td><td>Tam İstisna -- 311 14/1 Uluslararası Taşımacılık</td></tr><tr><td>70</td><td>KDV %20</td><td>KDV20</td><td>10Temmuz2023 güncellendi.</td></tr><tr><td>71</td><td>KDV %10</td><td>KDV10</td><td>10Temmuz2023 güncellendi.</td></tr><tr><td>72</td><td>KDV %18</td><td>KDV-20</td><td></td></tr><tr><td>73</td><td>Konaklama Vergisi KDV10</td><td>0059</td><td>Konaklama Vergisi + KDV10</td></tr><tr><td>74</td><td>KDV %0- Tütün</td><td>KDV0-806</td><td>Özel Matrah</td></tr><tr><td>75</td><td>KDV%0-335</td><td>335</td><td>13/n Basılı Kitap ve Süreli Yayınların Teslimleri</td></tr><tr><td>76</td><td>KDV0-335</td><td>KDV0-335</td><td>Tam İstisna -- 13/n Basılı Kitap ve Süreli Yayınların Teslimleri</td></tr><tr><td>77</td><td>KDV0-808</td><td>KDV0-808</td><td>Özel Matrah</td></tr><tr><td>78</td><td>KDV0-805</td><td>KDV0-805</td><td>Özel Matrah</td></tr><tr><td>79</td><td>KDV0-351</td><td>KDV0-351</td><td>İstisna Olmayan Diğer</td></tr><tr><td>80</td><td>Esmm GVSTP0-Kdv10</td><td>STP0-KDV10</td><td>Serbest Meslek makbuzu</td></tr><tr><td>81</td><td>KDV0-325</td><td>KDV0-325</td><td>Tam İstisna--13/ı Yem Teslimleri</td></tr><tr><td>82</td><td>KDV %20-627 Tevkifat</td><td>KDV20-627</td><td>Demir-Çelik Ürünlerinin Teslimi</td></tr><tr><td>83</td><td>KDV0-223</td><td>KDV0-223</td><td>TGB İstisna. Teknoloji Bölgeleri için istisnalı(223) fatura oluşturma.</td></tr><tr><td>84</td><td>KDV0-312</td><td>KDV0-312</td><td>15/a Diplomatik Organ Ve Misyonlara Yapılan Teslim ve Hizmetler</td></tr><tr><td>85</td><td>KDV %1-604 Tevkifat</td><td>KDV1-604</td><td>604 Yemek Servis Hizmeti 5/10</td></tr><tr><td>86</td><td>KDV %10-604 Tevkifat</td><td>KDV10-604</td><td>604 Yemek Servis Hizmeti 5/10</td></tr><tr><td>87</td><td>KDV %20-604 Tevkifat</td><td>KDV20-604</td><td>604 Yemek Servis Hizmeti 5/10</td></tr><tr><td>88</td><td>KDV0-305</td><td>KDV0-305</td><td>13/b Deniz ve Hava Taşıma Araçları İçin Liman Ve Hava Meydanlarında Yapılan Hizmetler</td></tr><tr><td>89</td><td>Konaklama KDV10 616 5/10</td><td>0059+KDV10-616</td><td>Konaklama Vergisi + KDV10 + Diğer Hizmetler</td></tr><tr><td>90</td><td>Konaklama KDV20 616 5/10</td><td>0059+KDV20-616</td><td>Konaklama Vergisi + KDV20 + Diğer Hizmetler</td></tr><tr><td>91</td><td>Konaklama KDV10 605 5/10</td><td>0059+KDV10-605</td><td>Konaklama Vergisi + KDV10 + Organizasyon Hizmeti 5/10</td></tr><tr><td>92</td><td>Konaklama KDV20 605 5/10</td><td>0059+KDV20-605</td><td>Konaklama Vergisi + KDV20 + Organizasyon Hizmeti 5/10</td></tr><tr><td>93</td><td>Konaklama KDV10 604 5/10</td><td>0059+KDV10-604</td><td>Konaklama Vergisi + KDV10 + Yemek Servis Hizmeti 5/10</td></tr><tr><td>94</td><td>Konaklama KDV20 604 5/10</td><td>0059+KDV20-604</td><td>Konaklama Vergisi + KDV20 + Yemek Servis Hizmeti 5/10</td></tr><tr><td>95</td><td>Konaklama KDV0 312</td><td>0059+KDV0-312</td><td>Konaklama Vergisi + KDV0 + 15/a Diplomatik Organ Ve Misyonlara Yapılan Teslim ve Hizmetler</td></tr><tr><td>96</td><td>Konaklama KDV0 313</td><td>0059+KDV0-313</td><td>Konaklama Vergisi + KDV0 + 15/b Uluslararası Kuruluşlara Yapılan Teslim ve Hizmetler</td></tr><tr><td>97</td><td>Konaklama KDV0 314</td><td>0059+KDV0-314</td><td>Konaklama Vergisi + KDV0 + 19/2 Usulüne Göre Yürürlüğe Girmiş Uluslar Arası Anlaşmalar Kapsamındaki İstisnalar</td></tr><tr><td>98</td><td>Konaklama KDV0 324</td><td>0059+KDV0-324</td><td>Konaklama Vergisi + KDV0 + 13/h Türkiye Kızılay Derneğine Yapılan Teslim ve Hizmetler ile Türkiye Kızılay Derneğinin Teslim ve Hizmetleri</td></tr><tr><td>99</td><td>Konaklama KDV0 350</td><td>0059+KDV0-350</td><td>Konaklama Vergisi + KDV0 + Diğerleri</td></tr><tr><td>100</td><td>Konaklama KDV0 351*</td><td>0059+KDV0-351</td><td>Konaklama Vergisi + KDV0 + KDV - İstisna Olmayan Diğer*</td></tr><tr><td>101</td><td>KDV %0- 810 Özel Matrah</td><td>KDV0-810</td><td>Ön Ödemeli Elektronik Haberleşme Hizmetleri</td></tr><tr><td>102</td><td>KDV0-230</td><td>KDV0-230</td><td>230-17/4-g Külçe Altın, Külçe Gümüş Ve Kiymetli Taşlarin Teslimi</td></tr><tr><td>103</td><td>Konaklama Vergisi KDV20</td><td>0059+KDV20</td><td>Konaklama Vergisi + KDV20</td></tr><tr><td>104</td><td>KDV %0 Diplomatik İstisna</td><td>001</td><td>Konsolosluk vb birimlere yapılan mal veya hizmet teslimlerinde kullanılır</td></tr><tr><td>105</td><td>KDV %20-607 Tevkifat</td><td>KDV20-607</td><td>607 Özel Güvenlik Hizmeti 9/10</td></tr><tr><td>106</td><td>OTV4+KDV20</td><td>OTV4+KDV20</td><td></td></tr><tr><td>107</td><td>KDV0-317</td><td>KDV0-317</td><td>Engellilerin Eğitimleri, Meslekleri ve Günlük Yaşamlarına İlişkin Araç-Gereç ve Bilgisayar Programları</td></tr><tr><td>108</td><td>KDV0-350</td><td>KDV0-350</td><td>350 Diğerleri</td></tr><tr><td>109</td><td>KDV0-334</td><td>KDV0-334</td><td>KDV 13/l md. Kapsamında Yabancılara Verilen Sağlık Hizmetlerinde İstisna</td></tr><tr><td>110</td><td>KDV % 10 DENETIM</td><td>KDV10D</td><td>Denetim maddesi için oluşturulmuş vergi grubudur.</td></tr><tr><td>111</td><td>KDV0-807</td><td>KDV0-807</td><td>807 Muzır Neşriyat Kapsamındaki Gazete, Dergi vb. Periyodik Yayınlar</td></tr><tr><td>112</td><td>KDV0-326</td><td>KDV0-326</td><td>-</td></tr><tr><td></td><td></td><td></td><td></td></tr><tr><td></td><td></td><td></td><td></td></tr></tbody></table>

## Currency Code Tablosu

<table><thead><tr><th width="114">1</th><th width="243">Türk Lirası</th><th width="106">Kuruş</th><th width="268">TRY</th></tr></thead><tbody><tr><td>2</td><td>ABD Doları</td><td>Cent</td><td>USD</td></tr><tr><td>3</td><td>Euro</td><td>Euro</td><td>EUR</td></tr><tr><td>4</td><td>İngiliz Sterlini</td><td>İngiliz Sterlini</td><td>GBP</td></tr><tr><td>5</td><td>İsviçre Frangı</td><td>İsviçre Frangı</td><td>CHF</td></tr><tr><td>6</td><td>Rus Rublesi</td><td>Rus Rublesi</td><td>RUB</td></tr><tr><td>7</td><td>Kanada Doları</td><td>Kanada Doları</td><td>CAD</td></tr><tr><td>8</td><td>Kuveyt Dinarı</td><td>Kuveyt Dinarı</td><td>KWD</td></tr><tr><td>9</td><td>Afghani</td><td>Cent</td><td>AFN</td></tr><tr><td>10</td><td>Lek</td><td>Cent</td><td>ALL</td></tr><tr><td>11</td><td>Algerian Dinar</td><td>Cent</td><td>DZD</td></tr><tr><td>12</td><td>US Dollar</td><td>Cent</td><td>USD</td></tr><tr><td>13</td><td>Kwanza</td><td>Cent</td><td>AOA</td></tr><tr><td>14</td><td>East Caribbean Dollar</td><td>Cent</td><td>XCD</td></tr><tr><td>15</td><td>Argentine Peso</td><td>Cent</td><td>ARS</td></tr><tr><td>16</td><td>Armenian Dram</td><td>Cent</td><td>AMD</td></tr><tr><td>17</td><td>Aruban Florin</td><td>Cent</td><td>AWG</td></tr><tr><td>18</td><td>Australian Dollar</td><td>Cent</td><td>AUD</td></tr><tr><td>19</td><td>Azerbaijanian Manat</td><td>Cent</td><td>AZN</td></tr><tr><td>20</td><td>Bahamian Dollar</td><td>Cent</td><td>BSD</td></tr><tr><td>21</td><td>Bahraini Dinar</td><td>Cent</td><td>BHD</td></tr><tr><td>22</td><td>Taka</td><td>Cent</td><td>BDT</td></tr><tr><td>23</td><td>Barbados Dollar</td><td>Cent</td><td>BBD</td></tr><tr><td>24</td><td>Belarussian Ruble</td><td>Cent</td><td>BYR</td></tr><tr><td>25</td><td>Belize Dollar</td><td>Cent</td><td>BZD</td></tr><tr><td>26</td><td>CFA Franc BCEAO</td><td>Cent</td><td>XOF</td></tr><tr><td>27</td><td>Bermudian Dollar</td><td>Cent</td><td>BMD</td></tr><tr><td>28</td><td>Ngultrum</td><td>Cent</td><td>BTN</td></tr><tr><td>29</td><td>Indian Rupee</td><td>Cent</td><td>INR</td></tr><tr><td>30</td><td>Boliviano</td><td>Cent</td><td>BOB</td></tr><tr><td>31</td><td>Mvdol</td><td>Cent</td><td>BOV</td></tr><tr><td>32</td><td>Convertible Mark</td><td>Cent</td><td>BAM</td></tr><tr><td>33</td><td>Pula</td><td>Cent</td><td>BWP</td></tr><tr><td>34</td><td>Norwegian Krone</td><td>Cent</td><td>NOK</td></tr><tr><td>35</td><td>Brazilian Real</td><td>Cent</td><td>BRL</td></tr><tr><td>36</td><td>Brunei Dollar</td><td>Cent</td><td>BND</td></tr><tr><td>37</td><td>Bulgarian Lev</td><td>Cent</td><td>BGN</td></tr><tr><td>38</td><td>Burundi Franc</td><td>Cent</td><td>BIF</td></tr><tr><td>39</td><td>Riel</td><td>Cent</td><td>KHR</td></tr><tr><td>40</td><td>CFA Franc BEAC</td><td>Cent</td><td>XAF</td></tr><tr><td>41</td><td>Canadian Dollar</td><td>Cent</td><td>CAD</td></tr><tr><td>42</td><td>Cabo Verde Escudo</td><td>Cent</td><td>CVE</td></tr><tr><td>43</td><td>Cayman Islands Dollar</td><td>Cent</td><td>KYD</td></tr><tr><td>44</td><td>Unidad de Fomento</td><td>Cent</td><td>CLF</td></tr><tr><td>45</td><td>Chilean Peso</td><td>Cent</td><td>CLP</td></tr><tr><td>46</td><td>Yuan Renminbi</td><td>Cent</td><td>CNY</td></tr><tr><td>47</td><td>Colombian Peso</td><td>Cent</td><td>COP</td></tr><tr><td>48</td><td>Unidad de Valor Real</td><td>Cent</td><td>COU</td></tr><tr><td>49</td><td>Comoro Franc</td><td>Cent</td><td>KMF</td></tr><tr><td>50</td><td>Congolese Franc</td><td>Cent</td><td>CDF</td></tr><tr><td>51</td><td>New Zealand Dollar</td><td>Cent</td><td>NZD</td></tr><tr><td>52</td><td>Costa Rican Colon</td><td>Cent</td><td>CRC</td></tr><tr><td>53</td><td>Croatian Kuna</td><td>Cent</td><td>HRK</td></tr><tr><td>54</td><td>Peso Convertible</td><td>Cent</td><td>CUC</td></tr><tr><td>55</td><td>Cuban Peso</td><td>Cent</td><td>CUP</td></tr><tr><td>56</td><td>Netherlands Antillean Guilder</td><td>Cent</td><td>ANG</td></tr><tr><td>57</td><td>Czech Koruna</td><td>Cent</td><td>CZK</td></tr><tr><td>58</td><td>Danish Krone</td><td>Cent</td><td>DKK</td></tr><tr><td>59</td><td>Djibouti Franc</td><td>Cent</td><td>DJF</td></tr><tr><td>60</td><td>Dominican Peso</td><td>Cent</td><td>DOP</td></tr><tr><td>61</td><td>Egyptian Pound</td><td>Cent</td><td>EGP</td></tr><tr><td>62</td><td>El Salvador Colon</td><td>Cent</td><td>SVC</td></tr><tr><td>63</td><td>Nakfa</td><td>Cent</td><td>ERN</td></tr><tr><td>64</td><td>Ethiopian Birr</td><td>Cent</td><td>ETB</td></tr><tr><td>65</td><td>Falkland Islands Pound</td><td>Cent</td><td>FKP</td></tr><tr><td>66</td><td>Fiji Dollar</td><td>Cent</td><td>FJD</td></tr><tr><td>67</td><td>CFP Franc</td><td>Cent</td><td>XPF</td></tr><tr><td>68</td><td>Dalasi</td><td>Cent</td><td>GMD</td></tr><tr><td>69</td><td>Lari</td><td>Cent</td><td>GEL</td></tr><tr><td>70</td><td>Ghana Cedi</td><td>Cent</td><td>GHS</td></tr><tr><td>71</td><td>Gibraltar Pound</td><td>Cent</td><td>GIP</td></tr><tr><td>72</td><td>Quetzal</td><td>Cent</td><td>GTQ</td></tr><tr><td>73</td><td>Pound Sterling</td><td>Cent</td><td>GBP</td></tr><tr><td>74</td><td>Guinea Franc</td><td>Cent</td><td>GNF</td></tr><tr><td>75</td><td>Guyana Dollar</td><td>Cent</td><td>GYD</td></tr><tr><td>76</td><td>Gourde</td><td>Cent</td><td>HTG</td></tr><tr><td>77</td><td>Lempira</td><td>Cent</td><td>HNL</td></tr><tr><td>78</td><td>Hong Kong Dollar</td><td>Cent</td><td>HKD</td></tr><tr><td>79</td><td>Forint</td><td>Cent</td><td>HUF</td></tr><tr><td>80</td><td>Iceland Krona</td><td>Cent</td><td>ISK</td></tr><tr><td>81</td><td>Rupiah</td><td>Cent</td><td>IDR</td></tr><tr><td>82</td><td>SDR (Special Drawing Right)</td><td>Cent</td><td>XDR</td></tr><tr><td>83</td><td>Iranian Rial</td><td>Cent</td><td>IRR</td></tr><tr><td>84</td><td>Iraqi Dinar</td><td>Cent</td><td>IQD</td></tr><tr><td>85</td><td>New Israeli Sheqel</td><td>Cent</td><td>ILS</td></tr><tr><td>86</td><td>Jamaican Dollar</td><td>Cent</td><td>JMD</td></tr><tr><td>87</td><td>Yen</td><td>Cent</td><td>JPY</td></tr><tr><td>88</td><td>Jordanian Dinar</td><td>Cent</td><td>JOD</td></tr><tr><td>89</td><td>Tenge</td><td>Cent</td><td>KZT</td></tr><tr><td>90</td><td>Kenyan Shilling</td><td>Cent</td><td>KES</td></tr><tr><td>91</td><td>North Korean Won</td><td>Cent</td><td>KPW</td></tr><tr><td>92</td><td>Won</td><td>Cent</td><td>KRW</td></tr><tr><td>93</td><td>Kuwaiti Dinar</td><td>Cent</td><td>KWD</td></tr><tr><td>94</td><td>Som</td><td>Cent</td><td>KGS</td></tr><tr><td>95</td><td>Kip</td><td>Cent</td><td>LAK</td></tr><tr><td>96</td><td>Lebanese Pound</td><td>Cent</td><td>LBP</td></tr><tr><td>97</td><td>Loti</td><td>Cent</td><td>LSL</td></tr><tr><td>98</td><td>Rand</td><td>Cent</td><td>ZAR</td></tr><tr><td>99</td><td>Liberian Dollar</td><td>Cent</td><td>LRD</td></tr><tr><td>100</td><td>Libyan Dinar</td><td>Cent</td><td>LYD</td></tr><tr><td>101</td><td>Swiss Franc</td><td>Cent</td><td>CHF</td></tr><tr><td>102</td><td>Pataca</td><td>Cent</td><td>MOP</td></tr><tr><td>103</td><td>Denar</td><td>Cent</td><td>MKD</td></tr><tr><td>104</td><td>Malagasy Ariary</td><td>Cent</td><td>MGA</td></tr><tr><td>105</td><td>Kwacha</td><td>Cent</td><td>MWK</td></tr><tr><td>106</td><td>Malaysian Ringgit</td><td>Cent</td><td>MYR</td></tr><tr><td>107</td><td>Rufiyaa</td><td>Cent</td><td>MVR</td></tr><tr><td>108</td><td>Ouguiya</td><td>Cent</td><td>MRO</td></tr><tr><td>109</td><td>Mauritius Rupee</td><td>Cent</td><td>MUR</td></tr><tr><td>110</td><td>ADB Unit of Account</td><td>Cent</td><td>XUA</td></tr><tr><td>111</td><td>Mexican Peso</td><td>Cent</td><td>MXN</td></tr><tr><td>112</td><td>Mexican Unidad de Inversion (UDI)</td><td>Cent</td><td>MXV</td></tr><tr><td>113</td><td>Moldovan Leu</td><td>Cent</td><td>MDL</td></tr><tr><td>114</td><td>Tugrik</td><td>Cent</td><td>MNT</td></tr><tr><td>115</td><td>Moroccan Dirham</td><td>Cent</td><td>MAD</td></tr><tr><td>116</td><td>Mozambique Metical</td><td>Cent</td><td>MZN</td></tr><tr><td>117</td><td>Kyat</td><td>Cent</td><td>MMK</td></tr><tr><td>118</td><td>Namibia Dollar</td><td>Cent</td><td>NAD</td></tr><tr><td>119</td><td>Nepalese Rupee</td><td>Cent</td><td>NPR</td></tr><tr><td>120</td><td>Cordoba Oro</td><td>Cent</td><td>NIO</td></tr><tr><td>121</td><td>Naira</td><td>Cent</td><td>NGN</td></tr><tr><td>122</td><td>Rial Omani</td><td>Cent</td><td>OMR</td></tr><tr><td>123</td><td>Pakistan Rupee</td><td>Cent</td><td>PKR</td></tr><tr><td>124</td><td>Balboa</td><td>Cent</td><td>PAB</td></tr><tr><td>125</td><td>Kina</td><td>Cent</td><td>PGK</td></tr><tr><td>126</td><td>Guarani</td><td>Cent</td><td>PYG</td></tr><tr><td>127</td><td>Nuevo Sol</td><td>Cent</td><td>PEN</td></tr><tr><td>128</td><td>Philippine Peso</td><td>Cent</td><td>PHP</td></tr><tr><td>129</td><td>Zloty</td><td>Cent</td><td>PLN</td></tr><tr><td>130</td><td>Qatari Rial</td><td>Cent</td><td>QAR</td></tr><tr><td>131</td><td>New Romanian Leu</td><td>Cent</td><td>RON</td></tr><tr><td>132</td><td>Russian Ruble</td><td>Cent</td><td>RUB</td></tr><tr><td>133</td><td>Rwanda Franc</td><td>Cent</td><td>RWF</td></tr><tr><td>134</td><td>Saint Helena Pound</td><td>Cent</td><td>SHP</td></tr><tr><td>135</td><td>Tala</td><td>Cent</td><td>WST</td></tr><tr><td>136</td><td>Dobra</td><td>Cent</td><td>STD</td></tr><tr><td>137</td><td>Saudi Riyal</td><td>Cent</td><td>SAR</td></tr><tr><td>138</td><td>Serbian Dinar</td><td>Cent</td><td>RSD</td></tr><tr><td>139</td><td>Seychelles Rupee</td><td>Cent</td><td>SCR</td></tr><tr><td>140</td><td>Leone</td><td>Cent</td><td>SLL</td></tr><tr><td>141</td><td>Singapore Dollar</td><td>Cent</td><td>SGD</td></tr><tr><td>142</td><td>Sucre</td><td>Cent</td><td>XSU</td></tr><tr><td>143</td><td>Solomon Islands Dollar</td><td>Cent</td><td>SBD</td></tr><tr><td>144</td><td>Somali Shilling</td><td>Cent</td><td>SOS</td></tr><tr><td>145</td><td>South Sudanese Pound</td><td>Cent</td><td>SSP</td></tr><tr><td>146</td><td>Sri Lanka Rupee</td><td>Cent</td><td>LKR</td></tr><tr><td>147</td><td>Sudanese Pound</td><td>Cent</td><td>SDG</td></tr><tr><td>148</td><td>Surinam Dollar</td><td>Cent</td><td>SRD</td></tr><tr><td>149</td><td>Lilangeni</td><td>Cent</td><td>SZL</td></tr><tr><td>150</td><td>Swedish Krona</td><td>Cent</td><td>SEK</td></tr><tr><td>151</td><td>WIR Euro</td><td>Cent</td><td>CHE</td></tr><tr><td>152</td><td>WIR Franc</td><td>Cent</td><td>CHW</td></tr><tr><td>153</td><td>Syrian Pound</td><td>Cent</td><td>SYP</td></tr><tr><td>154</td><td>New Taiwan Dollar</td><td>Cent</td><td>TWD</td></tr><tr><td>155</td><td>Somoni</td><td>Cent</td><td>TJS</td></tr><tr><td>156</td><td>Tanzanian Shilling</td><td>Cent</td><td>TZS</td></tr><tr><td>157</td><td>Baht</td><td>Cent</td><td>THB</td></tr><tr><td>158</td><td>Pa’anga</td><td>Cent</td><td>TOP</td></tr><tr><td>159</td><td>Trinidad and Tobago Dollar</td><td>Cent</td><td>TTD</td></tr><tr><td>160</td><td>Tunisian Dinar</td><td>Cent</td><td>TND</td></tr><tr><td>161</td><td>Turkmenistan New Manat</td><td>Cent</td><td>TMT</td></tr><tr><td>162</td><td>Uganda Shilling</td><td>Cent</td><td>UGX</td></tr><tr><td>163</td><td>Hryvnia</td><td>Cent</td><td>UAH</td></tr><tr><td>164</td><td>UAE Dirham</td><td>Cent</td><td>AED</td></tr><tr><td>165</td><td>US Dollar (Next day)</td><td>Cent</td><td>USN</td></tr><tr><td>166</td><td>Uruguay Peso en Unidades Indexadas (URUIURUI)</td><td>Cent</td><td>UYI</td></tr><tr><td>167</td><td>Peso Uruguayo</td><td>Cent</td><td>UYU</td></tr><tr><td>168</td><td>Uzbekistan Sum</td><td>Cent</td><td>UZS</td></tr><tr><td>169</td><td>Vatu</td><td>Cent</td><td>VUV</td></tr><tr><td>170</td><td>Bolivar</td><td>Cent</td><td>VEF</td></tr><tr><td>171</td><td>Dong</td><td>Cent</td><td>VND</td></tr><tr><td>172</td><td>Yemeni Rial</td><td>Cent</td><td>YER</td></tr><tr><td>173</td><td>Zambian Kwacha</td><td>Cent</td><td>ZMW</td></tr><tr><td>174</td><td>Zimbabwe Dollar</td><td>Cent</td><td>ZWL</td></tr><tr><td>175</td><td>Bond Markets Unit European Composite Unit (EURCO)</td><td>Cent</td><td>XBA</td></tr><tr><td>176</td><td>Bond Markets Unit European Monetary Unit (E.M.U.-6)</td><td>Cent</td><td>XBB</td></tr><tr><td>177</td><td>Bond Markets Unit European Unit of Account 9 (E.U.A.-9)</td><td>Cent</td><td>XBC</td></tr><tr><td>178</td><td>Bond Markets Unit European Unit of Account 17 (E.U.A.-17)</td><td>Cent</td><td>XBD</td></tr><tr><td>183</td><td>TestCurrency</td><td>TestCurr</td><td>TSTX</td></tr></tbody></table>


# TransactionHandle

Her istekte gönderilmesi gereken kimlik ve güvenlik bilgisidir.

{% hint style="info" %}
Zorunlu alanlar \* simgesi ile belirtilmiştir.
{% endhint %}

<table data-header-hidden><thead><tr><th width="344">Anahtar</th><th>Tip</th><th></th></tr></thead><tbody><tr><td>SerialNumber *</td><td>String</td><td>POS cihazının seri numarası. Pairing yanıtından alınır.</td></tr><tr><td>Fingerprint *</td><td>String</td><td>Harici uygulama tarafından belirlenen sabit bir tanımlayıcı. Aynı Fingerprint ile birden fazla cihaz (kasa) aynı POS'a istek gönderebilir.</td></tr><tr><td>TransactionSequence *</td><td>integer</td><td>İşlem sıra numarası. POS'a gönderilen son değerden büyük olmalıdır.</td></tr><tr><td>TransactionDate *</td><td>DateTime</td><td>İşlem zamanı (ISO 8601). POS saatine göre ±5 dakika tolerans aralığında olmalıdır.</td></tr></tbody></table>

```json
{
  "TransactionHandle": {
    "SerialNumber": "{{DEVICE_SERIAL_NUMBER}}",
    "TransactionDate": "{{$isoTimestamp}}",
    "TransactionSequence": {{TRANSACTION_SEQUENCE}},
    "Fingerprint": "{{PRIVATE_FINGERPRINT}}"
  }
}
```

***

## Eşleştirme (Pairing)

POS ile iletişime başlamak için önce `/Pairing` isteği gönderilmelidir.

1. `TransactionSequence = 1` ile `/Pairing` isteği gönderin.
2. POS ekranında onay istenir. Kullanıcı onaylarsa eşleştirme tamamlanır.

Eşleştirme başarılı olduğunda POS, `TransactionSequence` sayacını sıfırlar. Sonraki ilk işlem `TransactionSequence = 2` ile başlamalıdır.

***

## Birden Fazla Kasa — Tek POS Senaryosu

Aynı `Fingerprint` değerini kullanan **birden fazla kasa** (harici cihaz) tek bir POS cihazına istek gönderebilir. İşyerinde birden fazla kasa olup tek bir POS cihazı olan senaryolarda bu yapı kullanılır.

### Nasıl Çalışır?

POS cihazı `Fingerprint` bazında **tek bir** `TransactionSequence` sayacı tutar. Tüm kasalar bu sayacı **ortak** kullanır. POS'un beklediği kural şudur:

> Gelen `TransactionSequence`, POS'un kayıtlı son değerinden **büyük** olmalıdır.

### Örnek Senaryo

| Sıra | Kasa   | Gönderilen Seq | POS'taki Son Seq | Sonuç                            |
| ---- | ------ | -------------- | ---------------- | -------------------------------- |
| 1    | Kasa A | 2              | 1                | ✅ Başarılı (POS kaydeder: 2)     |
| 2    | Kasa B | 3              | 2                | ✅ Başarılı (POS kaydeder: 3)     |
| 3    | Kasa A | 3              | 3                | ❌ Hata 73 (3, 3'ten büyük değil) |
| 4    | Kasa A | 4              | 3                | ✅ Başarılı (POS kaydeder: 4)     |

### Çözüm: Ortak Sayaç Kullanın

Birden fazla kasa aynı POS'a istek gönderiyorsa, tüm kasaların `TransactionSequence` değerini **ortak bir yerden** (örn: paylaşılan veritabanı, merkezi servis) okuması ve yazması gerekir.

```
1. Ortak depodan son TransactionSequence değerini oku
2. Değeri 1 artır
3. Artırılmış değeri ortak depoya yaz
4. Bu değerle POS'a isteği gönder
```

{% hint style="warning" %}
Her kasa kendi local sayacını tutarsa, kasalar birbirinin sayacından habersiz olur ve **hata 73** kaçınılmaz hale gelir.
{% endhint %}

### Hata 73 Alındığında Retry

Hata 73 alındığında POS, gönderilen değeri yine kaydeder. Bu sayede **sayacı 1 artırıp tekrar gönderirseniz** istek başarılı olur.

```
1. İsteği gönder
2. Hata 73 döndüyse:
   a. TransactionSequence değerini 1 artır
   b. İsteği tekrar gönder
3. Tekrar hata 73 dönerse:
   a. /Pairing ile eşleştirmeyi sıfırla
   b. TransactionSequence = 2 ile işlemi tekrar gönder
```

{% hint style="info" %}
Ortak sayaç kullanımı mümkün değilse, **retry mekanizması** ile de sorun aşılabilir. Ancak ortak sayaç daha güvenilir bir çözümdür.
{% endhint %}

***

## TransactionSequence Kuralları Özet

| Durum                       | TransactionSequence               |
| --------------------------- | --------------------------------- |
| Pairing isteği              | `1`                               |
| Pairing sonrası ilk işlem   | `2`                               |
| Sonraki her işlem           | Bir öncekinden büyük              |
| Hata 73 sonrası retry       | Değeri 1 artırıp tekrar gönder    |
| Tekrar Pairing yapıldığında | `1`'den başlar, sonraki işlem `2` |

***

## Hata Kodları

| Kod | Mesaj                              | Ne Yapmalı?                                                                |
| --- | ---------------------------------- | -------------------------------------------------------------------------- |
| 71  | Seri numarası uyuşmazlığı          | `SerialNumber` değerini kontrol edin. Pairing yanıtındaki değeri kullanın. |
| 72  | Zaman uyuşmazlığı (±5 dk tolerans) | Cihaz saatlerini senkronize edin.                                          |
| 73  | İşlem sıra numarası hatası         | Sayacı 1 artırıp tekrar gönderin. Düzelmezse `/Pairing` yapın.             |
| 74  | FingerPrint uyuşmazlığı            | `/Pairing` ile tekrar eşleştirin.                                          |


# Sale

{% hint style="info" %}
Zorunlu alanlar \* simgesi ile belirtilmiştir.
{% endhint %}

<table><thead><tr><th width="312.5546875">Anahtar</th><th width="138.078125">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td><strong>RefererApp</strong> *</td><td>string</td><td>Satış yapılan harici uygulamanın adıdır. Regülasyon gereği uygulamanın <strong>resmi ticari adının</strong> bu alanda gönderilmesi zorunludur.</td></tr><tr><td><strong>RefererAppVersion</strong> *</td><td>string</td><td>Satış yapılan harici uygulamanın versiyon bilgisidir. Regülasyon gereği uygulamanın <strong>doğru versiyon bilgisinin bu alanda gönderilmesi</strong> zorunludur.</td></tr><tr><td><strong>OrderNo</strong></td><td>string</td><td>Sipariş numarası. Harici uygulama tarafından üretilir. Kullanıldığı durumda <strong>benzersiz (unique)</strong> olmalıdır.Üstü üste yapılan satışlarda eğer ilk satış başarılı ise aynı order nolu ikinci satışı pos engellemektedir.Buradaki amaç mükerrer satışı engellemektir.Ancak aynı order nolu iki satıs arasında farklı order no ile bir satıs yapıldı ise bu kontrol ortadan kalkmaktadır.</td></tr><tr><td><strong>MainDocumentType</strong> *</td><td>int</td><td><p>Satış yapılacak doküman tipini belirtir.</p><ul><li><strong>1 →</strong> E-Fatura</li><li><strong>9 →</strong> Gider Pusulası</li><li><strong>16 →</strong> Serbest Gider Pusulası (yalnızca <a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/completesale">CompleteSale</a>; müşteri ve <a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/returncodeinformation">iade kodu bilgileri</a> zorunludur)</li></ul></td></tr><tr><td><strong>GrossPrice</strong> *</td><td>double</td><td>Sepetin <strong>brüt</strong> tutarı.</td></tr><tr><td><strong>TotalPrice</strong> *</td><td>double</td><td>Sepetin <strong>net</strong> tutarı.</td></tr><tr><td><strong>CurrencyCode</strong></td><td>string</td><td>Satışa ait döviz kodu. Varsayılan: <strong>TRY</strong>.<br>Bkz. <em>ISO 4217 Alfanümerik Döviz Kodları</em>.</td></tr><tr><td><strong>ExchangeRate</strong></td><td>double</td><td>Kullanılan döviz kuru.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/priceeffect"><strong>PriceEffect</strong></a></td><td>object</td><td><p>Satış (sepet) bazlı indirim/artırım bilgilerini içerir.</p><ul><li>Öncelikle satır bazlı indirim/artırımlar hesaplanır.</li><li>Çıkan toplam tutar üzerinden varsa satış bazlı indirim/artırım uygulanır.</li><li><code>PaymentInformations</code> veya <code>ExternalPayments</code> gönderildiğinde, toplam ödeme miktarı ile indirim/artırımlar sonrası hesaplanan toplam tutar eşit olmalıdır.</li><li>Örn: Kredi kartı ödemesinde vade farkı veya puan kullanımı bu alanda yansıtılır.</li></ul></td></tr><tr><td><strong>SendPhoneNotification *</strong></td><td>bool</td><td>SMS bilgilendirmesi yapılacak mı?</td></tr><tr><td><strong>SendEMailNotification *</strong></td><td>bool</td><td>E-mail bilgilendirmesi yapılacak mı?</td></tr><tr><td><strong>NotificationPhone</strong></td><td>string</td><td>SMS bilgilendirmesi için telefon numarası.<br><code>SendPhoneNotification = true</code> ise <strong>zorunlu</strong>.</td></tr><tr><td><strong>NotificationEMail</strong></td><td>string</td><td>E-mail bilgilendirmesi için adres.<br><code>SendEMailNotification = true</code> ise <strong>zorunlu</strong>.</td></tr><tr><td><strong>ShowCreditCardMenu</strong></td><td>bool</td><td><ul><li><code>false</code> → Kredi kartı ödemelerinde menü atlanır, doğrudan kart okuma ekranı açılır.</li><li><code>true</code> → Kart okuma öncesinde kredi kartı menüsü gösterilir.</li></ul></td></tr><tr><td><strong>SelectedSlots</strong></td><td>array of string</td><td><p>Kart ekranında görüntülenecek slot tiplerini belirtir:</p><ul><li><code>rf</code> (Temassız), <code>icc</code> (Çip), <code>magneticStripe</code> (Manyetik), <code>qr</code> (Karekod), <code>manual</code> (Manuel).<br>Gönderilmez veya boş <code>[]</code> olursa <strong>tüm slotlar</strong> gösterilir.</li></ul></td></tr><tr><td><strong>AllowDismissCardRead</strong></td><td>bool</td><td><p>Kart okuma ekranındaki “Vazgeç” butonunu kontrol eder.</p><ul><li><code>true</code> (varsayılan) → “Vazgeç” butonu gösterilir.</li><li><code>false</code> → “Vazgeç” butonu gizlenir.</li></ul></td></tr><tr><td><strong>CardReadTimeout</strong></td><td>int</td><td>Kart okuma ekranı için zaman aşımı süresi (saniye).<br>Varsayılan: <strong>60 sn</strong>.</td></tr><tr><td><strong>SkipAmountCash</strong></td><td>bool</td><td><ul><li><code>true</code> → Satış işleminde <strong>nakit ödeme tutar giriş ekranı</strong> atlanır ve ödeme doğrudan alınır.<br>Gider pusulası işleminde ise <strong>nakit iade onay ekranı</strong> atlanır ve iade doğrudan gerçekleştirilir.</li><li><code>false</code> → İlgili ekran(lar) <strong>atlanmaz</strong>, kullanıcıdan onay/tutar girişi alınır.</li><li><strong>Boş</strong> gönderilirse → Cihaz ayarlarında tanımlı olan <strong>"Tutar Girişini Atla"</strong> değeri esas alınır.</li></ul></td></tr><tr><td><strong>CancelPaymentLater</strong></td><td>bool</td><td>Ödeme iptalini sonraya bırak opsiyonu. default değer true.</td></tr><tr><td><strong>AskCustomer</strong></td><td>bool</td><td><code>true</code> gönderildiğinde ödeme ekranından önce müşteri ekranı açılır. Burada mevcut müşteri seçilebilir ya da yeni müşteri eklenebilir.</td></tr><tr><td><strong>SendResponseBeforePrint</strong></td><td>bool</td><td><p>Sadece REST entegrasyonu için geçerlidir.</p><ul><li><code>true</code> (varsayılan) → Response, slip yazdırma işlemleri <strong>öncesinde</strong> gönderilir.</li><li><code>false</code> → Response, slip yazdırma işlemleri <strong>sonrasında</strong> gönderilir.</li></ul></td></tr><tr><td><strong>TryAgainOnPaymentFailure</strong></td><td>bool</td><td><p>Ödeme başarısız olduğunda tekrar deneme davranışını belirler.</p><ul><li><code>true</code> → Hata durumunda tekrar deneme seçeneği sunulur.</li><li><code>false</code> → Tekrar deneme seçeneği sunulmaz, satış iptal edilerek terkedilmiş satış olarak döner.</li><li>Varsayılan: <strong>Attended Mode → true</strong>, <strong>Unattended (Kiosk) Mode → false</strong>.</li></ul></td></tr><tr><td><strong>InstallmentCount</strong></td><td>int</td><td><p>Taksit sayısını belirtir.</p><ul><li><code>ShowCreditCardMenu = false</code> → Gönderilen taksit sayısı uygulanır.</li><li><code>ShowCreditCardMenu = true</code> → Pos cihazı ekranından seçilen taksit sayısı esas alınır.</li></ul></td></tr><tr><td><strong>HeadUnmaskedCardNumber</strong></td><td>int</td><td>Kart numarasının <strong>baştan açık gösterilecek hane sayısı</strong>. Varsayılan <strong>4</strong>’tür. En fazla <strong>8</strong> olabilir.</td></tr><tr><td><strong>TailUnmaskedCardNumber</strong></td><td>int</td><td>Kart numarasının <strong>sondan açık gösterilecek hane sayısı</strong>. Varsayılan <strong>4</strong>’tür. En fazla <strong>4</strong> olabilir.<br>Ayrıca <code>HeadUnmaskedCardNumber + TailUnmaskedCardNumber &#x3C;= 10</code> olmalıdır.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/addedsaleitems"><strong>AddedSaleItems</strong></a> *</td><td>array of SaleItem</td><td>Sepetteki ürünlerin listesi.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/paymentinformations"><strong>PaymentInformations</strong></a></td><td>array of Payment</td><td><p>Ödeme yöntemlerini içerir.</p><ul><li>Eğer gönderilmezse → Ödeme yöntemleri POS cihazı ekranından seçilir.</li><li>Gönderilirse → Ödemeler listedeki sıraya göre ardışık alınır.</li><li>Not: Gider Pusulası için <strong>parçalı ödeme desteklenmez</strong>.</li></ul></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/externalpayments"><strong>ExternalPayments</strong></a></td><td>array of Payment</td><td><p>Harici satış uygulaması tarafından doğrudan yapılan tahsilat bilgisini içerir.</p><ul><li>Yalnızca <code>ISEXTERNAL_FL = true</code> olan ödeme araçları seçilebilir.</li><li>Gider Pusulası için <strong>parçalı ödeme desteklenmez.</strong></li></ul></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/receiptinformation"><strong>ReceiptInformation</strong></a></td><td>object</td><td>Fiş ile ilgili bilgileri içerir.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/customerparty"><strong>CustomerParty</strong></a></td><td>object</td><td>Eğer müşteri <strong>nihai tüketici değilse</strong>, müşteri bilgileri bu alanda gönderilir. Zorunludur.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/additionalinfo"><strong>AdditionalInfo</strong></a></td><td>array of objects</td><td>Sisteme kaydedilmesi ve fişe yazdırılması istenilen ek bilgiler.</td></tr><tr><td><strong>TopPrintableItems</strong></td><td><a href="#printableitems-objesi">PrintableItems</a></td><td>Satış fişinde özelleştirilmiş <strong>üst alan</strong> bilgileri.</td></tr><tr><td><strong>BottomPrintableItems</strong></td><td><a href="#printableitems-objesi">PrintableItems</a></td><td>Satış fişinde özelleştirilmiş <strong>alt alan</strong> bilgileri.</td></tr><tr><td><strong>Reserved03</strong></td><td>string</td><td><p>Satışla ilgili ek bilgiler için kullanılabilir.</p><ul><li>Bu bilgiler <strong>fişte veya e-belgede gösterilmez</strong>.</li><li>Portal üzerinde kullanılmak üzere saklanır.</li><li>En fazla <strong>1000 karakter</strong> olabilir.</li></ul></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/allowedpaymentmediators"><strong>AllowedPaymentMediators</strong></a></td><td>array of objects</td><td>Satış için izin verilen ödeme aracılarının listesi. Terminalde mevcut olanlardan seçim yapılır.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/bilgilendirme/referans-bilgiler#payment-provider-brand"><strong>SelectedBrands</strong></a></td><td>array of int</td><td><p>Ödeme aracısının <strong>marka seçim ekranında</strong> gösterilecek ödeme sağlayıcı markalarını sınırlandırır. Gönderilen değerler <a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/bilgilendirme/referans-bilgiler#payment-provider-brand">Payment Provider Brand</a> tablosundaki <code>id</code> değerleridir.</p><ul><li>Gönderilmez veya boş <code>[]</code> olursa → aracının <strong>tüm markaları</strong> gösterilir.</li><li>Gönderilen id'ler aracının markalarıyla kesişiyorsa → yalnızca <strong>kesişen markalar</strong> gösterilir.</li><li>Kesişim boş ise → aracının <strong>tüm markaları</strong> gösterilir.</li></ul></td></tr><tr><td><strong>DocumentNote</strong></td><td>string</td><td>Satışa ait ek bilgiler için kullanılır. Bu bilgiler <strong>e-belge üzerinde not alanında</strong> gösterilir.</td></tr><tr><td><strong>SelectedTerminals</strong></td><td>array of string</td><td><p>"Cihaz Bilgilerini Al" metodundan dönen <strong>terminalId</strong> değerleri gönderilir.</p><ul><li>Ödeme, belirtilen banka üzerinden alınır.</li><li>Eğer <code>EnableAllTerminalsOnRetry = false</code> gönderilirse, yalnızca seçilen banka üzerinden ödeme denenir.</li></ul></td></tr><tr><td><strong>EnableAllTerminalsOnRetry</strong></td><td>bool</td><td><ul><li><code>false</code> → Yalnızca <code>SelectedTerminals</code> içinde belirtilen banka üzerinden işlem yapılır.</li><li><code>true</code> (varsayılan) → Diğer bankalar üzerinden tekrar denenebilir.</li></ul></td></tr><tr><td><strong>ContinuePaymentWithCardInserted</strong></td><td>bool</td><td><p>Varsayılan: <code>true</code>.</p><ul><li><code>true</code> → EMV işleminde kart cihazda takılı kalabilir.</li><li><code>false</code> → Kart çıkarılmadan işlem yanıtı dönülmez.</li></ul></td></tr><tr><td><strong>ReferOtherMediatorsToRetryPayment</strong></td><td>bool</td><td><p>Varsayılan: <code>true</code>.</p><ul><li><code>true</code> → Hata durumunda diğer ödeme araçları kullanıcıya gösterilir.</li><li><code>false</code> → Sadece gönderilen ödeme aracında ısrar edilir, alternatifler gösterilmez.</li></ul></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/abandonoptions"><strong>AbandonOptions</strong></a></td><td>object</td><td>Ödemenin iptal/iadesi durumunda ödeme aracı üzerinde kontrol sağlar.</td></tr><tr><td><strong>SuggestEArchiveOnFailure</strong></td><td>bool</td><td><p>Varsayılan: <code>true</code>.</p><ul><li><code>true</code> → Eğer müşteri bilgisi dolu ve e-fatura mükellefiyeti sorgulanamamışsa, "E-Arşiv Olarak Devam Et" seçeneği kullanıcıya sunulur.</li><li><code>false</code> → Bu seçenek sunulmaz.</li></ul></td></tr><tr><td><strong>DocumentProfile</strong></td><td>string</td><td>Şarjanlık için "ENERJI", Tıbbi Cihaz için "ILAC_TIBBICIHAZ" gönderilmelidir.</td></tr></tbody></table>

#### PrintableItems

{% file src="/files/JCLje4R3dg1itsZ5lD3Y" %}


# PriceEffect

{% hint style="info" %}
Zorunlu alanlar \* simgesi ile belirtilmiştir.
{% endhint %}

<table><thead><tr><th width="121.58203125">Anahtar</th><th width="81.48046875">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td><strong>Type</strong> *</td><td>int</td><td>İndirim/Artırım tipini belirtir.<br><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/bilgilendirme/referans-bilgiler#price-effect-type">Bkz. <em>Referans Bilgiler – Price Effect Type</em>.</a></td></tr><tr><td><strong>Rate</strong> *</td><td>double</td><td><p>Yapılacak indirim/artırım <strong>oranı</strong>.</p><ul><li><code>Rate</code> veya <code>Amount</code> parametrelerinden yalnızca <strong>biri</strong> kullanılabilir.</li></ul></td></tr><tr><td><strong>Amount</strong> *</td><td>double</td><td><p>Yapılacak indirim/artırım <strong>tutarı</strong>.</p><ul><li><code>Rate</code> veya <code>Amount</code> parametrelerinden yalnızca <strong>biri</strong> kullanılabilir.</li></ul></td></tr></tbody></table>

### PriceEffect Type Örnekleri

#### Type 1: Line-Level Discount (Satır Bazlı İndirim)

Satır bazlı indirim, belirli bir satış kalemine (ürüne) uygulanan indirimdir. `SaleItem` içindeki `PriceEffect` objesi ile kullanılır.

```json
{
  "RefererApp": "ExternalApp",
  "RefererAppVersion": "1.0.0",
  "TotalPrice": 90.00,
  "GrossPrice": 100.00,
  "AddedSaleItems": [
    {
      "Name": "Ürün A",
      "IsGeneric": true,
      "ItemQuantity": 1,
      "UnitPriceAmount": 100.00,
      "GrossPriceAmount": 100.00,
      "TotalPriceAmount": 90.00,
      "TaxGroupCode": "KDV10",
      "UnitCode": "C62",
      "PriceEffect": {
        "Type": 1,
        "Rate": 10.0
      }
    }
  ]
}
```

**Açıklama:** Ürün A'nın brüt fiyatı 100 TL, %10 satır indirimi uygulanarak toplam 90 TL olmuş.

***

#### Type 2: Sale-Level Discount (Satış Bazlı İndirim)

Satış bazlı indirim, tüm satışa (sepete) uygulanan genel indirimdir. Ana `PriceEffect` objesi ile kullanılır.

```json
{
  "RefererApp": "ExternalApp",
  "RefererAppVersion": "1.0.0",
  "TotalPrice": 180.00,
  "GrossPrice": 200.00,
  "AddedSaleItems": [
    {
      "Name": "Ürün A",
      "IsGeneric": true,
      "ItemQuantity": 1,
      "UnitPriceAmount": 100.00,
      "GrossPriceAmount": 100.00,
      "TotalPriceAmount": 100.00,
      "TaxGroupCode": "KDV10",
      "UnitCode": "C62"
    },
    {
      "Name": "Ürün B",
      "IsGeneric": true,
      "ItemQuantity": 1,
      "UnitPriceAmount": 100.00,
      "GrossPriceAmount": 100.00,
      "TotalPriceAmount": 100.00,
      "TaxGroupCode": "KDV10",
      "UnitCode": "C62"
    }
  ],
  "PriceEffect": {
    "Type": 2,
    "Rate": 10.0
  }
}
```

**Açıklama:** Toplam sepet tutarı 200 TL, %10 sepet indirimi uygulanarak 180 TL olmuş.

***

#### Type 3: Sale-Level Markup / Sale-Level Increase (Satış Bazlı Artırım)

Satış bazlı artırım (vade farkı gibi), tüm satışa uygulanan fiyat artışıdır. Ana `PriceEffect` objesi ile kullanılır.

```json
{
  "RefererApp": "ExternalApp",
  "RefererAppVersion": "1.0.0",
  "TotalPrice": 110.00,
  "GrossPrice": 100.00,
  "AddedSaleItems": [
    {
      "Name": "Ürün A",
      "IsGeneric": true,
      "ItemQuantity": 1,
      "UnitPriceAmount": 100.00,
      "GrossPriceAmount": 100.00,
      "TotalPriceAmount": 100.00,
      "TaxGroupCode": "KDV10",
      "UnitCode": "C62"
    }
  ],
  "PriceEffect": {
    "Type": 3,
    "Rate": 10.0
  }
}
```

**Açıklama:** Brüt tutar 100 TL, %10 vade farkı (artırım) uygulanarak toplam 110 TL olmuş.

***

#### Type 4: Line-Level Markup / Line-Level Increase (Satır Bazlı Artırım)

Satır bazlı artırım, belirli bir ürüne uygulanan fiyat artışıdır. `SaleItem` içindeki `PriceEffect` objesi ile kullanılır.

```json
{
  "RefererApp": "ExternalApp",
  "RefererAppVersion": "1.0.0",
  "TotalPrice": 110.00,
  "GrossPrice": 100.00,
  "AddedSaleItems": [
    {
      "Name": "Ürün A",
      "IsGeneric": true,
      "ItemQuantity": 1,
      "UnitPriceAmount": 100.00,
      "GrossPriceAmount": 100.00,
      "TotalPriceAmount": 110.00,
      "TaxGroupCode": "0018",
      "UnitCode": "C62",
      "PriceEffect": {
        "Type": 4,
        "Rate": 10.0
      }
    }
  ]
}
```

**Açıklama:** Ürün A'nın brüt fiyatı 100 TL, %10 satır artırımı uygulanarak toplam 110 TL olmuş.

### PriceEffect Kullanım Örneği: Satır Bazlı ve Satış Bazlı Birlikte Kullanım

Bu örnekte hem satır bazlı hem de satış bazlı PriceEffect'lerin birlikte nasıl kullanıldığı gösterilmektedir.

#### İstek (Request)

```json
{
  "RefererApp": "ExternalApp",
  "RefererAppVersion": "1.0.0",
  "TotalPrice": 190.00,
  "GrossPrice": 200.00,
  "AddedSaleItems": [
    {
      "Name": "Ürün A (İndirimli)",
      "IsGeneric": true,
      "ItemQuantity": 1,
      "UnitPriceAmount": 100.00,
      "GrossPriceAmount": 100.00,
      "TotalPriceAmount": 90.00,
      "TaxGroupCode": "KDV10",
      "UnitCode": "C62",
      "PriceEffect": {
        "Type": 1,
        "Rate": 10.0
      }
    },
    {
      "Name": "Ürün B (Artırımlı)",
      "IsGeneric": true,
      "ItemQuantity": 1,
      "UnitPriceAmount": 100.00,
      "GrossPriceAmount": 100.00,
      "TotalPriceAmount": 110.00,
      "TaxGroupCode": "KDV10",
      "UnitCode": "C62",
      "PriceEffect": {
        "Type": 4,
        "Rate": 10.0
      }
    }
  ],
  "PriceEffect": {
    "Type": 2,
    "Rate": 5.0
  }
}
```

#### Hesaplama Adımları

| Adım | Açıklama                            | Hesaplama                | Sonuç     |
| ---- | ----------------------------------- | ------------------------ | --------- |
| 1    | Ürün A Brüt Fiyat                   | 1 × 100.00               | 100.00 TL |
| 2    | Ürün A Satır İndirimi (Type 1, %10) | 100.00 - (100.00 × 0.10) | 90.00 TL  |
| 3    | Ürün B Brüt Fiyat                   | 1 × 100.00               | 100.00 TL |
| 4    | Ürün B Satır Artırımı (Type 4, %10) | 100.00 + (100.00 × 0.10) | 110.00 TL |
| 5    | Satır Toplamı                       | 90.00 + 110.00           | 200.00 TL |
| 6    | Sepet İndirimi (Type 2, %5)         | 200.00 - (200.00 × 0.05) | 190.00 TL |

#### Sonuç Özeti

| Alan           | Değer     | Açıklama                                                 |
| -------------- | --------- | -------------------------------------------------------- |
| GrossPrice     | 200.00 TL | Satırların brüt toplamı (indirim/artırım öncesi)         |
| TotalPrice     | 190.00 TL | Tüm PriceEffect'ler uygulandıktan sonraki net tutar      |
| Toplam İndirim | 10.00 TL  | Sepet bazlı indirim miktarı                              |
| Ürün A Net     | 85.50 TL  | Satır + Sepet indirimi orantılı dağıtım sonrası          |
| Ürün B Net     | 104.50 TL | Satır artırımı + Sepet indirimi orantılı dağıtım sonrası |

#### Önemli Notlar

1. **Uygulama Sırası:** Önce satır bazlı PriceEffect'ler, sonra satış bazlı PriceEffect uygulanır.
2. **Orantılı Dağıtım:** Satış bazlı indirim/artırım, satırlara orantılı olarak dağıtılır. Yukarıdaki örnekte:
   * Sepet indirimi: 10.00 TL
   * Ürün A payı: 10.00 × (90/200) = 4.50 TL → Net: 90.00 - 4.50 = **85.50 TL**
   * Ürün B payı: 10.00 × (110/200) = 5.50 TL → Net: 110.00 - 5.50 = **104.50 TL**
3. **Kısıtlamalar:**
   * Aynı satırda hem indirim (Type 1) hem artırım (Type 4) kullanılamaz
   * Satış bazında hem indirim (Type 2) hem artırım (Type 3) aynı anda kullanılamaz
   * Farklı satırlarda farklı tip PriceEffect kullanılabilir
   * İade Bilgi Fişi (ExpenseBill) için hiçbir PriceEffect türü kullanılamaz

***

### Özet Tablo

<table><thead><tr><th width="83">Type</th><th>Ad</th><th width="275">Kullanım Yeri</th><th>Etki</th></tr></thead><tbody><tr><td>1</td><td>Line-Level Discount</td><td>AddedSaleItems[].PriceEffect</td><td>Belirli ürüne indirim (TotalPriceAmount &#x3C; GrossPriceAmount)</td></tr><tr><td>2</td><td>Sale-Level Discount</td><td>PriceEffect (ana seviye)</td><td>Tüm sepete indirim (TotalPrice &#x3C; GrossPrice)</td></tr><tr><td>3</td><td>Sale-Level Increase</td><td>PriceEffect (ana seviye)</td><td>Tüm sepete artırım/vade farkı (TotalPrice > GrossPrice)</td></tr><tr><td>4</td><td>Line-Level Increase</td><td>AddedSaleItems[].PriceEffect</td><td>Belirli ürüne artırım (TotalPriceAmount > GrossPriceAmount)</td></tr></tbody></table>


# AddedSaleItems

{% hint style="info" %}
Zorunlu alanlar \* simgesi ile belirtilmiştir.
{% endhint %}

<table><thead><tr><th width="195">Anahtar</th><th width="134">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td><strong>Name</strong> *</td><td>string</td><td>Ürünün adı. Boş olamaz.</td></tr><tr><td><strong>IsGeneric</strong> *</td><td>bool</td><td>Ürünün kısım ürün (generic item) olup olmadığını belirtir.</td></tr><tr><td><strong>UnitCode</strong> *</td><td>string</td><td>Ürünün birim kodu. Bkz. GİB birim kodları. Örn: <code>"C62"</code> (Adet), <code>"KGM"</code> (Kilogram).</td></tr><tr><td><strong>TaxGroupCode</strong> *</td><td>string</td><td>Ürünün ait olduğu vergi grubu kodu. <a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/bilgilendirme/referans-bilgiler#tax-group-code">Bkz. Referans Bilgiler – Tax Group Code</a>. Örn: <code>"KDV10"</code></td></tr><tr><td><strong>ItemQuantity</strong> *</td><td>double</td><td>Ürünün miktarı. Minimum 0.01 olmalıdır.</td></tr><tr><td><strong>UnitPriceAmount</strong> *</td><td>double</td><td>Ürünün birim fiyatı.</td></tr><tr><td><strong>GrossPriceAmount</strong> *</td><td>double</td><td>Ürünün brüt fiyatı (vergiler hariç). Formül: <code>ItemQuantity × UnitPriceAmount</code></td></tr><tr><td><strong>TotalPriceAmount</strong> *</td><td>double</td><td>Ürünün net fiyatı (vergiler dahil/son fiyat).</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/priceeffect">PriceEffect</a></td><td>object?</td><td>Satır bazlı indirim/artırım bilgisi. Öncelelikle satış bazlı indirim/artırımlar hesaplanır; ardından varsa sepet bazlı indirim/artırımlar uygulanır. <code>PaymentInformations</code> veya <code>ExternalPayments</code> gönderildiğinde toplam ödeme ile tutar eşit olmalıdır.</td></tr><tr><td>ReservedText</td><td>string?</td><td>Ürün ile ilgili tanımlayıcı ek bilgi (örn: ürün kodu).</td></tr><tr><td>StockReference</td><td>string?</td><td>Ürün stok kodu.</td></tr><tr><td>Barcode</td><td>string?</td><td>Ürün barkod numarası.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/invoicedata-1">ChargeItemData</a></td><td>object?</td><td>Şarjanlık için gönderilmesi beklenen veri nesnesi.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/invoicedata-2">MedicalItemData</a></td><td>object?</td><td>İlaç ve tıbbi cihaz satışı için gönderilmesi beklenen veri nesnesi.</td></tr></tbody></table>

### AddedSaleItems Örneği:

```json
{
  "Name": "string",
  "IsGeneric": "boolean",
  "ItemQuantity": "number",
  "UnitPriceAmount": "number",
  "GrossPriceAmount": "number",
  "TotalPriceAmount": "number",
  "TaxGroupCode": "string",
  "UnitCode": "string",
  "ReservedText": "string",
  "StockReference": "string",
  "Barcode": "string",
  "PriceEffect": {...}
}
```

### AddedSaleItems - Şarjanlık Örneği:

```json
 {
                "Name": "Elektrik Sarj Hizmeti",
                "IsGeneric": false,
                "UnitCode": "KWH",
                "TaxGroupCode": "KDV10",
                "ItemQuantity": 1,
                "UnitPriceAmount": 3.0,
                "GrossPriceAmount": 3.0,
                "TotalPriceAmount": 3.0,
                "ChargeItemData": 
                    {
                    "ChargeStartTime": "2025-11-21T00:00:00",
                    "ChargeEndTime": "2025-11-21T00:08:59",
                    "Plate":"06GIB06",
                    "VehicleIdNo": "452325",
                    "ChargeSerialNo": "45225",
                    "ChargeItemName": "AC"
   }

```

### AddedSaleItems - İlaç Tıbbi Cihaz Örneği:

```json
"AddedSaleItems": [
    {
        "Name": "ASPIRIN 500 MG 20 TABLET",
        "IsGeneric": false,
        "UnitCode": "C62",
        "TaxGroupCode": "KDV20",
        "ItemQuantity": 1,
        "UnitPriceAmount": 1,
        "GrossPriceAmount": 1,
        "TotalPriceAmount": 1,
        "MedicalItemData": [
            {
                "schemeID": "ILAC",
                "value": "(GTIN)8680222690047(BN)0714450(SN)9546433(XD)210909"
            }
        ]
    },
    {
        "Name": "TANSIYON ALETI",
        "IsGeneric": false,
        "UnitCode": "C62",
        "TaxGroupCode": "KDV20",
        "ItemQuantity": 1,
        "UnitPriceAmount": 1,
        "GrossPriceAmount": 1,
        "TotalPriceAmount": 1,
        "MedicalItemData": [
            {
                "schemeID": "TIBBICIHAZ",
                "value": "(GTIN)8680222690047(BN)0714450(SN)9546433(XD)251012"
            }
        ]
    },
    {
        "Name": "BUYUK CAY",
        "IsGeneric": false,
        "UnitCode": "C62",
        "TaxGroupCode": "KDV20",
        "ItemQuantity": 1,
        "UnitPriceAmount": 1,
        "GrossPriceAmount": 1,
        "TotalPriceAmount": 1,
        "MedicalItemData": [
            {
                "schemeID": "DIGER",
                "value": "1111111111"
            }
        ]
    }
],
```


# PaymentInformations

Ödemenin nasıl alınacağı bilgisini içerir.\
Eğer ödeme yöntemleri POS cihazı ekranından seçilmek istenirse `PaymentInformations` gönderilmez.\
Gönderilmesi durumunda ödeme, `PaymentInformations` içerisindeki sıraya göre ardışık alınır.\
**Not:** Gider Pusulası için parçalı ödeme gönderilemez.

<table><thead><tr><th width="206.68359375">Anahtar</th><th width="104.4140625">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td><strong>CurrencyCode</strong></td><td>string</td><td>Ödemeye ait döviz kodu. Varsayılan değeri <code>TRY</code>. Bkz. ISO 4217 Alfanümerik Döviz Kodu.</td></tr><tr><td><strong>ExchangeRate</strong></td><td>double</td><td>Döviz kuru.</td></tr><tr><td><strong>Mediator </strong><mark style="color:$danger;"><strong>*</strong></mark></td><td>int</td><td>Ödeme aracısı. Kullanılabilir ödeme aracıları bilgisi <a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/paymentmediators-odeme-aracilarini-getir"><strong>Ödeme Aracılarını Getir</strong></a> servisi ile alınabilir.</td></tr><tr><td><strong>Amount </strong><mark style="color:$danger;"><strong>*</strong></mark></td><td>double</td><td>Alınacak ödeme miktarı.</td></tr><tr><td><strong>GivenAmount</strong></td><td>double</td><td>Nakit ödemelerde müşteri tarafından verilen nakit tutar. (<code>GivenAmount</code> - <code>Amount</code> = Para üstü)</td></tr><tr><td><strong>ExternalReferenceText</strong></td><td>string</td><td>Ödeme işlemlerinde kullanılacak, her işlemde benzersiz değerler girilmesini sağlayan referans metin alanı.</td></tr></tbody></table>

### PaymentInformations Örneği:

```json
{
  "Mediator": "integer",
  "Amount": "number",
  "CurrencyCode": "string",
  "ExchangeRate": "number",
  "Brand": "integer",
  "GivenAmount": "number",
  "ExternalReferenceNumber": "integer",
  "ExternalReferenceText": "string",
  "AcquirerSectionName": "string"
}
```


# ExternalPayments

Harici satış uygulaması tarafından doğrudan yapılan tahsilat bilgisini içerir.\
`Ödeme Aracılarını Getir` servisinden dönen mediatorler içinde `ISEXTERNAL_FL = true` olanlar seçilebilir.\
**Not:** Gider Pusulası için parçalı ödeme gönderilemez.

<table><thead><tr><th width="224.15625">Anahtar</th><th width="117.2265625">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td><strong>CurrencyCode</strong></td><td>string</td><td>Ödemeye ait döviz kodu. Varsayılan değeri <code>TRY</code>. Bkz. ISO 4217 Alfanümerik Döviz Kodu.</td></tr><tr><td><strong>ExchangeRate</strong></td><td>double</td><td>Döviz kuru.</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/bilgilendirme/referans-bilgiler#payment-types"><strong>Type</strong> </a><mark style="color:$danger;"><strong>*</strong></mark></td><td>int</td><td>Ödeme tipi. Bkz. Referans Bilgiler – PaymentTypes Type tablosundaki ilgili id değeri set edilir. Örneğin yemek kartları için "3"</td></tr><tr><td><strong>Mediator </strong><mark style="color:$danger;"><strong>*</strong></mark></td><td>int</td><td>Ödeme aracısı. Kullanılabilir ödeme aracıları bilgisi <a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/paymentmediators-odeme-aracilarini-getir"><strong>Ödeme Aracılarını Getir</strong> </a>servisi ile alınabilir. Mediator tablosundaki id değeri set edilir</td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/bilgilendirme/referans-bilgiler#payment-provider-brand"><strong>Brand</strong> </a><mark style="color:$danger;"><strong>*</strong></mark></td><td>int</td><td>Ödeme sağlayıcısı.(Brand tablosundaki id değeri set edilir) Bkz. Referans Bilgiler – Payment Provider Brand.</td></tr><tr><td><strong>CardNo</strong></td><td>string</td><td>Kartın numarası.</td></tr><tr><td><strong>AuthorizationCode</strong></td><td>string</td><td>Otorizasyon kodu.</td></tr><tr><td><strong>Amount </strong><mark style="color:$danger;"><strong>*</strong></mark></td><td>double</td><td>Alınan ödeme miktarı.</td></tr><tr><td><strong>ExternalReferenceText</strong></td><td>string</td><td>Ödeme işlemlerinde kullanılacak, her işlemde benzersiz değerler girilmesini sağlayan referans metin alanı.</td></tr></tbody></table>

### ExternalPayments Örneği:

```json
{
  "Name": "string",
  "IsGeneric": "boolean",
{
  "Type": "integer",
  "Mediator": "integer",
  "Brand": "integer",
  "Amount": "number",
  "CurrencyCode": "string",
  "ExchangeRate": "number",
  "ExternalReferenceText": "string"
}
```


# ReceiptInformation

Fiş ile ilgili bilgileri içerir.

<table><thead><tr><th width="236.109375">Anahtar</th><th width="75.9296875">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td><strong>ReceiptImageEnabled</strong></td><td>bool</td><td>Satış sonrası oluşan müşteri nüshasını ve iş yeri nüshalarını <strong>base64</strong> formatında geri döner. Varsayılan değeri <code>false</code>.</td></tr><tr><td><strong>ReceiptJsonEnabled</strong></td><td>bool</td><td>Satış sonrası oluşan müşteri nüshasını ve iş yeri nüshalarını <strong>JSON</strong> formatında geri döner. Varsayılan değeri <code>false</code>.</td></tr><tr><td><strong>ReceiptTextEnabled</strong></td><td>bool</td><td>Satış sonrası oluşan müşteri nüshasını ve iş yeri nüshalarını <strong>text</strong> formatında geri döner. Varsayılan değeri <code>false</code>.</td></tr><tr><td><strong>ReceiptWidth</strong></td><td>string</td><td>Dönülecek olan bilgi fişinin genişliğini belirtir. Enum: <code>"58mm"</code>, <code>"80mm"</code>. Varsayılan değeri <code>58mm</code>.<strong>Entegrasyondan genişlik doğru ayarlanmadığında slipte doğru hizalanma olmayacaktır</strong>.</td></tr><tr><td><strong>PrintCustomerReceipt</strong></td><td>bool</td><td>Müşteri nüshasının opsiyonel olarak yazdırılması. Varsayılan değeri <code>true</code>.</td></tr><tr><td><strong>PrintCustomerReceiptCopy</strong></td><td>bool</td><td>Müşteri nüshası kopyasının opsiyonel olarak yazdırılması. Varsayılan değeri <code>false</code>.</td></tr><tr><td><strong>PrintMerchantReceipt</strong></td><td>bool</td><td>İş yeri nüshasının opsiyonel olarak yazdırılması. Varsayılan değeri <code>true</code>.</td></tr><tr><td><strong>EnableExchangeRateField</strong></td><td>bool</td><td>Kur bilgileri alanının satış slipinde gösterilmesi. Varsayılan değeri <code>false</code>.</td></tr></tbody></table>

### ReceiptInformation Örneği:

```json
{
  "ReceiptImageEnabled": "boolean",
  "ReceiptJsonEnabled": "boolean",
  "ReceiptTextEnabled": "boolean",
  "ReceiptWidth": "string",
  "PrintCustomerReceipt": "boolean",
  "PrintMerchantReceipt": "boolean",
  "PrintCustomerReceiptCopy": "boolean",
  "EnableExchangeRateField": "boolean"
}
```


# CustomerParty

CustomerParty Kurumsal Müşteri Örneği:Nihai tüketici değilse müşteri bilgileri bu alanda girilir. Nihai tüketici değilse bu alan zorunludur.

| Anahtar                                                           | Tip    | Açıklama                                                                                                                                                      |
| ----------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **CustomerType&#x20;**<mark style="color:$danger;">**\***</mark>  | int    | <p>Müşterinin tüzel mi yoksa gerçek kişi mi olduğunu belirtir.<br>Enum: <code>1</code> → Gerçek Kişi, <code>2</code> → Tüzel Kişi, <code>3</code> → Kamu,</p> |
| **FirstName&#x20;**<mark style="color:$danger;">**\***</mark>     | string | Gerçek müşterinin adı. **Gerçek kişi** ise zorunlu.                                                                                                           |
| **MiddleName**                                                    | string | Gerçek müşterinin ikinci adı.                                                                                                                                 |
| **FamilyName&#x20;**<mark style="color:$danger;">**\***</mark>    | string | Gerçek müşterinin soyadı. **Gerçek kişi** ise zorunlu.                                                                                                        |
| **CompanyName&#x20;**<mark style="color:$danger;">**\***</mark>   | string | Tüzel müşterinin şirket adı. **Tüzel kişi** ise zorunlu.                                                                                                      |
| **TaxOfficeCode&#x20;**<mark style="color:$danger;">**\***</mark> | string | Vergi dairesi kodu. GİB tarafından yayınlanır. **Tüzel kişi** ise zorunludur.**Kod yanlış gönderildiğinde satışta hata alınacaktır.**                         |
| **TaxOfficeName** <mark style="color:$danger;">\*</mark>          | string | **TaxOfficeCode kullanılmadığı durumda** bu alanda vergi dairesinin adı doğrudan gönderilebilir. Herhangi bir doğrulama yapılmaz.                             |
| **TaxNumber&#x20;**<mark style="color:$danger;">**\***</mark>     | string | Vergi numarası. **Tüzel kişi** ise zorunlu.                                                                                                                   |
| **Phone**                                                         | string | Müşterinin telefon numarası.                                                                                                                                  |
| **EMail**                                                         | string | Müşterinin e-posta adresi.                                                                                                                                    |
| **Country&#x20;**<mark style="color:$danger;">**\***</mark>       | string | Müşterinin ülkesi.                                                                                                                                            |
| **City&#x20;**<mark style="color:$danger;">**\***</mark>          | string | Müşterinin şehri.                                                                                                                                             |
| **District&#x20;**<mark style="color:$danger;">**\***</mark>      | string | Müşterinin ilçesi.                                                                                                                                            |
| **Neighborhood**                                                  | string | Müşterinin mahallesi.                                                                                                                                         |
| **Address**                                                       | string | Müşterinin adresi.                                                                                                                                            |
| **IsEFaturaMerchant**                                             | bool   | <p>Müşteri e-fatura mükellefi mi?<br>Bu parametre gönderilmese de sistem e-fatura mükellefiyet durumunu otomatik olarak kontrol eder.</p>                     |
| **ExpenditureTaxNumber**                                          | string | Harcama Birimi, Kamu için zorunlu alan.                                                                                                                       |
| **PayeeFinancialAccount**                                         | string | Kamu faturalarında kamu tarafıyla paylaşılacak, mükellefe ait gerçek iban bilgisi.                                                                            |

### Serbest Gider Pusulası Müşteri Bilgisi

Serbest Gider Pusulası (`MainDocumentType = 16`) yalnızca **TCKN sahibi gerçek kişi** müşteri ile düzenlenebilir (`CustomerType = 1`); nihai tüketici, yabancı ve VKN sahibi müşteri kabul edilmez. Müşteri bilgisi gönderilmezse ödeme ekranına geçilmeden önce Pavopay'in **Müşteri ve İade Bilgisi** ekranından alınır.

Belgenin tamamı, zorunlu bilgiler ve hata kodları için bkz. [Serbest Gider Pusulası](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/bilgilendirme/serbest-gider-pusulasi).

Belgede zorunlu olan iade kodu bilgileri `CustomerParty` içinde değil, ayrı bir [ReturnCodeInformation](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/returncodeinformation) alanında gönderilir.

```json
{
  "CustomerType": 1,
  "FirstName": "string",
  "FamilyName": "string",
  "TaxNumber": "string (TCKN)",
  "City": "string",
  "District": "string"
}
```

### CustomerParty Bireysel Müşteri Örneği:

```json
{
  "CustomerType": 1,
  "FirstName": "string",
  "MiddleName": "string",
  "FamilyName": "string",
  "TaxNumber": "string (TCKN)",
  "TaxOfficeCode": "string",
  "Country": "string",
  "City": "string",
  "District": "string",
  "Neighborhood": "string",
  "Address": "string",
  "EMail": "string",
  "Phone": "string",
  "IsEFaturaMerchant": "boolean",
}
```

### CustomerParty Kurumsal Müşteri Örneği:

```json
{
  "CustomerType": 2,
  "CompanyName": "string",
  "FirstName": "string",
  "FamilyName": "string",
  "TaxNumber": "string (VKN)",
  "TaxOfficeName": "string",
  "TaxOfficeCode": "string",
  "Country": "string",
  "City": "string",
  "District": "string",
  "Neighborhood": "string",
  "Address": "string",
  "EMail": "string",
  "Phone": "string",
  "IsEFaturaMerchant": "boolean"
}
```

### CustomerParty Kamu Müşteri Örneği:

```json
{
  "CustomerType": 3,
  "CompanyName": "string",
  "TaxNumber": "string",
  "TaxOfficeCode": "string",
  "Country": "string",
  "City": "string",
  "District": "string",
  "Neighborhood": "string",
  "Address": "string",
  "EMail": "string",
  "Phone": "string",
  "IsEFaturaMerchant": boolean,
  "PayeeFinancialAccount": "String",
  "ExpenditureTaxNumber": "String"
}
```


# ReturnCodeInformation

Serbest Gider Pusulası ile sonuçlanan iadelerde, iadenin regülasyona uygun belgelenebilmesi için zorunlu olan iade kodu bilgileri. Yalnızca belgesi **Serbest Gider Pusulası** olarak düzenlenen satış ve kısmi iadelerde kullanılır (`MainDocumentType = 16`).

İade kodu alanları bu alanda ve aşağıdaki adlarla gönderilir; farklı adla gönderilen alanlar okunmaz ve istek reddedilir. Alan gönderilirse **eksiksiz ve geçerli** olmalıdır; herhangi biri eksik ya da geçersizse istek `255 — İade kodu bilgileri eksiksiz ve geçerli olmalıdır.` hatasıyla reddedilir ve eksik alanların tamamı yanıttaki hata listesinde bildirilir. Alan hiç gönderilmezse bilgiler, ödeme ekranına geçilmeden önce Pavopay'in **Müşteri ve İade Bilgisi** ekranından alınır.

| Anahtar                                                                | Tip    | Açıklama                                                                                                                |
| ---------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------- |
| **ReturnCodeChannel&#x20;**<mark style="color:$danger;">**\***</mark>  | string | <p>İade kodunun müşteriye hangi kanaldan iletildiği.<br>Enum: <code>S</code> → SMS Kodu, <code>I</code> → İade Kodu</p> |
| **ReturnCodeProvider&#x20;**<mark style="color:$danger;">**\***</mark> | string | İade kodunu sağlayan kurumun adı. En fazla 100 karakter.                                                                |
| **ReturnCodeTaxNo&#x20;**<mark style="color:$danger;">**\***</mark>    | string | İade kodunu sağlayan kurumun vergi numarası. Geçerli bir **VKN** olmalıdır.                                             |
| **ReturnCode&#x20;**<mark style="color:$danger;">**\***</mark>         | string | İade kodu. En fazla 50 karakter.                                                                                        |
| **ReturnCodePhone&#x20;**<mark style="color:$danger;">**\***</mark>    | string | İade kodunun iletildiği cep telefonu numarası. Yalnızca rakamlardan oluşan 10 hane.                                     |

Alınan bilgiler satış tamamlanırken müşteri bilgisiyle birleştirilerek belgeye yazılır.

### Örnek

```json
{
  "ReturnCodeChannel": "S",
  "ReturnCodeProvider": "string",
  "ReturnCodeTaxNo": "string (VKN)",
  "ReturnCode": "string",
  "ReturnCodePhone": "5551234567"
}
```

Kullanıldığı akışlar ve ekran davranışı için bkz. [CompleteSale - Satış](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/cloud-unicloud/cloud-unicloud-methodlar/completesale) ve [PartialReturn - Kısmi İade](/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/entegrasyon-methodlari/rest-intent/partialreturn-kismi-iade).


# AdditionalInfo

Sisteme kaydedilmesi ve fişe yazdırılması istenilen ilave bilgileri içerir.

| Anahtar      | Tip    | Açıklama                                                       |
| ------------ | ------ | -------------------------------------------------------------- |
| **Key \***   | string | Json olarak kaydedilebilmesi için gönderilecek anahtar değeri. |
| **Value \*** | string | Key değerine karşılık gelen değer.                             |
| **Print**    | bool   | Bu bilginin fişe yazdırılıp yazdırılmayacağını belirtir.       |

### AdditionalInfo Örneği:

```json
{[
  {
    "Key": "string",
    "Value": "string",
    "Print": "boolean"
  }
]
```


# AllowedPaymentMediators

Belirli bir satış terminalinde kullanılabilecek ödeme aracılarını tanımlamak için `AllowedPaymentMediators` listesi kullanılır. Bu liste, her biri belirli bir ödeme aracı temsil eden "Mediator" anahtarına sahip nesneler içerir.

**Örnek Veri**

```json
"AllowedPaymentMediators": [
  {
    "Mediator": 1
  },
  {
    "Mediator": 2
  }
]
```

**Açıklama**

* **Mediator**: Ödeme aracısını temsil eder. Bu değerin hangi ödeme aracısını ifade ettiği, "Ödeme Aracılarını Getir" servisi aracılığıyla alınabilir. Bu, sisteminizin hangi ödeme yöntemlerini desteklediğini ve bu yöntemlerin id'lerini öğrenmenizi sağlar.


# AbandonOptions

Ödemenin iptal/iadesi durumunda ödeme aracısı üzerinde kontrol sağlar.

<table><thead><tr><th width="318.6875">Özellik</th><th width="102.27734375">Veri Tipi</th><th>Açıklama</th></tr></thead><tbody><tr><td><code>IsVoid</code></td><td>bool</td><td>Gönderilen satışta, PaymentInformations içerisinde belirtilen birden fazla ödeme aracısı arasından ödeme alma işleminde herhangi bir hata oluştuğunda, eğer ödeme alınmış bir payment varsa ve satıştan vazgeçilmek isteniyorsa, ödemesi alınmış olan payment'in iptal/iade edilmesi gerektiğinde, bu işlem, ilgili ödeme aracısı (mediator) üzerinden yapılması için parametre true olarak gönderilir. İptal/iade ekranında, yalnızca ilgili ödeme aracı (mediator) görüntülenir.</td></tr><tr><td><code>EnableRefundMediatorsOnVoidFailure</code></td><td>bool</td><td>İlgili payment iptal/iade edilmek istendiğinde, eşleniksiz olanları ekranda göstermemek için bu parametre true olarak gönderilir.</td></tr></tbody></table>

### AbandonOptions Örneği:

```json
{
  "AbandonOptions": {
    "EnableRefundMediatorsOnVoidFailure": "boolean"
  }
}
```


# InvoiceData

{% hint style="info" %}
Zorunlu alanlar \* simgesi ile belirtilmiştir.
{% endhint %}

<table><thead><tr><th width="121.58203125">Anahtar</th><th width="102.8138427734375">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>InvoiceNo*</td><td>string</td><td>Fatura no.</td></tr><tr><td>InvoiceDate*</td><td>DateTime&#x3C;'Y-m-d'></td><td>Fatura tarihi.</td></tr></tbody></table>


# AddedPayments

{% hint style="info" %}
Zorunlu alanlar <mark style="color:$danger;">**\***</mark> simgesi ile belirtilmiştir.
{% endhint %}

<table><thead><tr><th width="239.2396240234375">Anahtar</th><th width="100.37109375">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id*</td><td>integer</td><td></td></tr><tr><td>SaleId*</td><td>integer</td><td></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/bilgilendirme/referans-bilgiler#payment-status">StatusId</a>*</td><td>integer</td><td>Ödemenin durumu. Bkz. Referans Bilgiler - Payment Status</td></tr><tr><td>MerchantId*</td><td>integer</td><td></td></tr><tr><td>PaymentAmount*</td><td>double</td><td></td></tr><tr><td>ReservedText*</td><td>string</td><td></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/bilgilendirme/referans-bilgiler#paymenttypes">PaymentTypeId</a>*</td><td>integer</td><td></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/bilgilendirme/referans-bilgiler#payment-mediator">PaymentMediatorId</a>*</td><td>integer</td><td></td></tr><tr><td>AuthorizationIdResponse</td><td>string</td><td></td></tr><tr><td>OperationTypeId</td><td>integer</td><td></td></tr><tr><td>IsExternal</td><td>bool</td><td></td></tr><tr><td><strong>CashPayment</strong></td><td>object</td><td>Satır bazlı indirim/artırım bilgisi. Öncelikle satır indirimleri/artırımları hesaplanır; ardından varsa sepet bazlı indirim/artırım uygulanır. <code>PaymentInformations</code> veya <code>ExternalPayments</code> gönderildiğinde toplam ödeme ile indirim/artırımlar sonrası tutar eşit olmalıdır.</td></tr><tr><td>OnlinePayment</td><td>object</td><td></td></tr><tr><td>ConvertedTotal</td><td>double</td><td></td></tr><tr><td>MediatorPaymentReference</td><td>string</td><td>Ödeme aracısına gönderilen ödemeye ait referans numarası.</td></tr><tr><td>RemainingVoidableAmount</td><td>double</td><td>İlgili ödemeye ait yapılabilecek kalan eşlenikli iade miktarı. <a href="https://developer.pavopay.dev/9e3ed959-63a5-4ab6-86ea-347f137f841a/#tag/get_returnable_sale"><code>Satış İade Bilgilerini Al</code></a> servisine ait cevapta dönülür.</td></tr></tbody></table>


# Financial Documents

{% hint style="info" %}
Zorunlu alanlar \* simgesi ile belirtilmiştir.
{% endhint %}

<table><thead><tr><th width="152.2486572265625">Anahtar</th><th width="102.8138427734375">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id*</td><td>İnteger</td><td></td></tr><tr><td>InvoiceNo*</td><td>string</td><td></td></tr><tr><td>DocumentNo*</td><td>string</td><td></td></tr><tr><td><a href="/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/modeller/type">Type</a>*</td><td>object</td><td></td></tr></tbody></table>


# Type

{% hint style="info" %}
Zorunlu alanlar <mark style="color:$danger;">**\***</mark> simgesi ile belirtilmiştir.
{% endhint %}

<table><thead><tr><th width="152.2486572265625">Anahtar</th><th width="102.8138427734375">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>Id*</td><td>İnteger</td><td></td></tr><tr><td>Name*</td><td>string</td><td></td></tr><tr><td>Cancellable*</td><td>bool</td><td></td></tr></tbody></table>


# Taxes

{% hint style="info" %}
Zorunlu alanlar <mark style="color:$danger;">**\***</mark> simgesi ile belirtilmiştir.
{% endhint %}

<table><thead><tr><th width="209.58203125">Anahtar</th><th width="102.8138427734375">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>TaxRate*</td><td>double</td><td></td></tr><tr><td>TotalTaxAmount*</td><td>double</td><td></td></tr><tr><td>TotalAmount*</td><td>string</td><td></td></tr></tbody></table>


# ChargeItemData

{% hint style="info" %}
Zorunlu alanlar \* simgesi ile belirtilmiştir.
{% endhint %}

<table><thead><tr><th width="165.58203125">Anahtar</th><th width="102.8138427734375">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>ChargeStartTime*</td><td>DateTime</td><td>Şarj başlangıç tarihi.</td></tr><tr><td>ChargeEndTime*</td><td>DateTime</td><td>Şarj bitiş tarihi.</td></tr><tr><td>Plate*</td><td>Text</td><td>Plaka numarası.</td></tr><tr><td>VehicleIdNo</td><td>Text</td><td>Araç kimlik numarası. Opsiyonel.</td></tr><tr><td>ChargeSerialNo*</td><td>Text</td><td>Şarj ünitesi seri numarası.</td></tr><tr><td>ChargeItemName*</td><td>Text</td><td>Şarj akım tipi. AC, DC vb.</td></tr></tbody></table>


# MedicalItemData

{% hint style="info" %}
Zorunlu alanlar \* simgesi ile belirtilmiştir.
{% endhint %}

<table><thead><tr><th width="165.58203125">Anahtar</th><th width="102.8138427734375">Tip</th><th>Açıklama</th></tr></thead><tbody><tr><td>schemeID</td><td>string?</td><td>Şema ID. ILAC, TIBBICIHAZ veya DIGER değerlerinden biri gönderilmelidir.</td></tr><tr><td>value*</td><td>string?</td><td>Karekod değeri. schemeID değeri DIGER ise value değeri 1111111111 olmalıdır.</td></tr></tbody></table>

{% hint style="info" %}
ilaç satışında her ilaç kutusu üzerindeki karekod okutulmaktadır. Dolayısı ile 5 kutu aspirin tek satış kaleminde gelebilir. Ama her kutunun bilgisi farklı olabilir. Bu sebeple bir satış kaleminde MedicalItemData alanında birden çok schemeID, value eşleştirmesi bulunabilir.
{% endhint %}


# İlaç - Tıbbi Cihaz

#### Önemli Notlar:

* İlaç-Tıbbi Cihaz kullanımı için mükellefe **İlaç & Tıbbi Cihaz** uygulaması portal üzerinden ekli olmalıdır.
* DocumentProfile alanı MaindocumentType değeri Efatura olan satışlar için gönderilebilir.
* Document Profile değeri "İlac\_TıbbiCihaz" olarak gönderilmelidir.
* SaleItems içerisinde MedicalItemData objesi gönderilmesi zorunludur.
* Her MedicalItemData objesine sadece <mark style="color:orange;">bir</mark> adet satış kalemi gönderilebilir.
* schemeID değeri ILAC, TIBBICIHAZ veya DIGER değerlerinden biri olmalıdır.
* schemeID değeri DIGER ise value değeri 1111111111 olmalıdır. (on adet bir)
* value alanı boş olmamalıdır.

**Örnek Satış İsteği:**

```
{
  "TransactionHandle": {
    "SerialNumber": "{{n86}}",
    "TransactionDate": "{{$isoTimestamp}}",
    "TransactionSequence": {{transSeq}},
    "Fingerprint": "{{fingerPrint}}"
  },
  "Sale": {
    "MainDocumentType": 1,
    "DocumentProfile": "ILAC_TIBBICIHAZ",
    "RefererApp": "Prod Pos Testi",
    "RefererAppVersion": "1",
    "ShowCreditCardMenu": false,
    "SkipAmountCash": true,
    "GrossPrice": 3.0,
    "TotalPrice": 3.0,
    "SendPhoneNotification": false,
    "SendEMailNotification": false,
    "InstallmentCount": 5,
    "DocumentNote": "Ilac + tibbi cihaz + normal urun",
    "SuggestEArchiveOnFailure": false,
    "AskCustomer": false,
    "AllowDismissCardRead": false,
    "ReferOtherMediatorsToRetryPayment": false,
    "CustomerParty": {
      "CustomerType": 2,
      "FirstName": "VALEOO",
      "FamilyName": "DSD",
      "CompanyName": "TestCompany",
      "TaxNumber": "9220036550",
      "IsEFaturaMerchant": true,
      "Country": "Türkiye",
      "City": "İstanbul",
      "District": "Başakşehir",
      "Address": "Kayabaşı mah,safahat sokak"
    },
    "AddedSaleItems": [
      {
        "Name": "ASPIRIN 500 MG 20 TABLET",
        "IsGeneric": false,
        "UnitCode": "C62",
        "TaxGroupCode": "KDV20",
        "ItemQuantity": 1,
        "UnitPriceAmount": 1,
        "GrossPriceAmount": 1,
        "TotalPriceAmount": 1,
        "MedicalItemData": [
          {
            "schemeID": "ILAC",
            "value": "(GTIN)8680222690047(BN)0714450(SN)9546433(XD)210909"
          }
        ]
      },
      {
        "Name": "TANSIYON ALETI",
        "IsGeneric": false,
        "UnitCode": "C62",
        "TaxGroupCode": "KDV20",
        "ItemQuantity": 1,
        "UnitPriceAmount": 1,
        "GrossPriceAmount": 1,
        "TotalPriceAmount": 1,
        "MedicalItemData": [
          {
            "schemeID": "TIBBICIHAZ",
            "value": "(GTIN)8680222690047(BN)0714450(SN)9546433(XD)251012"
          }
        ]
      },
      {
        "Name": "BUYUK CAY",
        "IsGeneric": false,
        "UnitCode": "C62",
        "TaxGroupCode": "KDV20",
        "ItemQuantity": 1,
        "UnitPriceAmount": 1,
        "GrossPriceAmount": 1,
        "TotalPriceAmount": 1,
        "MedicalItemData": [
          {
            "schemeID": "DIGER",
            "value": "1111111111"
          }
        ]
      }
    ],
    "ReceiptInformation": {
      "ReceiptImageEnabled": false,
      "ReceiptWidth": "58mm",
      "PrintCustomerReceipt": true,
      "PrintMerchantReceipt": true,
      "PrintCustomerReceiptCopy": false
    },
    "PaymentInformations": [
      {
        "Mediator": 1,
        "Amount": 3.0
      }
    ]
  }
}
```


# ŞarjAnlık

#### Önemli Notlar

* Şarjanlık kullanımı için mükellefe **Elektrikli Araç Şarj Satış / EVChargingSales** uygulaması ekli olmalıdır.
* Enerji profiline sahip satış isteğinde sadece <mark style="color:orange;">bir</mark> adet satış kalemi gönderilebilir.
* Document Profile değeri "Enerji" olarak gönderilmelidir.
* SaleItems içerisinde ChargeItemData objesi gönderilmelidir.
* Gelen satış kaleminin unit birim değeri **KWH** olmalıdır.

Örnek Satış İsteği:

```
{
    "TransactionHandle": {
        "SerialNumber": "{{serialNo}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{transSeq}},
        "Fingerprint": "{{fingerPrint}}"
    },
     "Sale": {
        "MainDocumentType": 1,
        "DocumentProfile": "Enerji",  //DocumentProfile "Enerji" olarak gönderilmelidir.
        "RefererApp": "Prod Pos Testi",
        "RefererAppVersion": "1",
        "ShowCreditCardMenu": false,
        "SkipAmountCash": true,
        "GrossPrice": 3.0,
        "TotalPrice": 3.0,
        "SendPhoneNotification": false,
        "SendEMailNotification": false,
        "NotificationPhone": "",
        "NotificationEMail": "",
        "DocumentNote": "Elektrik sarj - e-fatura mukellefi",
        "SuggestEArchiveOnFailure": false,
        "AskCustomer": false,
        "AllowDismissCardRead": false,
        "ReferOtherMediatorsToRetryPayment": false,
        "CustomerParty": {
            "CustomerType": 2,
            "FirstName": "VALEOO",
            "FamilyName": "DSD",
            "CompanyName": "TestCompany",
            "TaxOfficeName": "",
            "TaxNumber": "9220036550",
            //"IsEFaturaMerchant": true,
            "Phone": "52145632135",
            "EMail": "TEST@gmail.com",
            "Country": "Türkiye",
            "City": "İstanbul",
            "District": "Başakşehir",
            "Neighborhood": "Kayabaşı Mah",
            "Address": "Kayabaşı mah,safahat sokak"
        },
        "AddedSaleItems": [
            {
                "Name": "Elektrik Sarj Hizmeti",
                "IsGeneric": false,
                "UnitCode": "KWH",    //ŞarjAnlık için KWH gönderilmelidir.
                "TaxGroupCode": "KDV10",
                "ItemQuantity": 1,
                "UnitPriceAmount": 3.0,
                "GrossPriceAmount": 3.0,
                "TotalPriceAmount": 3.0,
                "ChargeItemData": {      //ChargeItemData objesi gönderilmelidir.
                    "ChargeStartTime": "2023-11-21T00:00:00",
                    "ChargeEndTime": "2023-11-21T00:08:59",
                    "Plate": "06GIB06",
                    "VehicleIdNo": "452325",
                    "ChargeSerialNo": "45225",
                    "ChargeItemName": "AC"
                }
            }
        ],
        "ReceiptInformation": {
            "ReceiptImageEnabled": false,
            "ReceiptWidth": "58mm",
            "PrintCustomerReceipt": true,
            "PrintMerchantReceipt": true,
            "PrintCustomerReceiptCopy": false
        },
        "PaymentInformations": [
            {
                "Mediator": 1,
                "Amount": 3.0
            }
        ]
    }
}
```


# Ön Provizyon

PavoPay Pos uygulamasında Ön provizyon açma, sorgulama ve kapama işlemleri yapılabilir. Ön Provizyon açılan tutar müşteri hesabında bloke edilir. Provizyon kapatılırken gönderilen tutar hesaptan çekilir.

#### **Ön Provizyon Açma**

&#x20;Rest adres ->  [https://192.168.xx.xx:4567:OpenPreAuthorization\&#x20](https://docs.pavopay.dev/oxRiNhIduimkF6hnXo2L/pavo-507-entegrasyon-dokumani/kullanim-senaryolari/https:/192.168.xx.xx:4567:OpenPreAuthorization\&#x20);

P2P Intent action -> Pavopay.intent.action.open.pre.authorization

P2P Intent Result-> Pavopay.intent.action.open.pre.authorization

Request&#x20;

```json
{
    "TransactionHandle":{  //Intent entegrasyonunda gönderilmez
        "SerialNumber" :" N860W6C0823",  // Cihaz Seri No:
        "TransactionDate":"{{$isoTimestamp}}",
        "TransactionSequence":3,
        "Fingerprint":"test"
    },
     "PreAuthorization": {
        "Mediator": 2,                 
        "Amount": 250.00,         // Provizyon tutarı
        "CurrencyCode": "TRY",        //Kur 
        "ExternalReferenceText": "AUTH-002"      //Referans Kodu
    }
}

```

Response&#x20;

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "Data": {
        "Mediator": 2,
        "Amount": 250.0,
        "InitialAmount": 250.0,
        "CurrencyCode": "TRY",
        "ExternalReferenceText": "AUTH-002",
        "BatchNo": 389,
        "TransactionNo": 2,
        "Rrn": "629208380925",
        "AcquirerReference": "0000629208380925", //
        "AcquirerName": "Test Bankası",
        "AcquirerId": 1,
        "CardNo": "5549********2042",
        "CardBrandText": "MasterCard",
        "CardTypeText": "Kredi",
        "CardDomainText": "Yurt İçi",
        "ResponseCode": "00",
        "ProvisionNumber": "871048"
    },
    "TransactionHandle": {
        "SerialNumber": "N860W6C0823",
        "Fingerprint": "SPRD/sl8541e_1h10_oversea/sl8541e_1h10:9/PPR1.180610.011/245:user/release-keys",
        "TransactionSequence": 17,
        "TransactionDate": "2026-10-19T17:31:04.527757"
    }
}

```

#### **Ön Provizyon Sorgulama**

Rest adres -> <https://192.168.xx.xx:4567/QueryPreAuthorization>

P2P Intent  action -> Pavopay.intent.action.query.pre.authorization&#x20;

Intent Result -> pavopay.intent.action.query.pre.authorization.result

Request

```json
"TransactionHandle": {
        "SerialNumber": "N860W6C0823",
        "TransactionDate": "2026-10-19T14:38:23.557Z",
        "TransactionSequence": 21,
        "Fingerprint": "test"
    },
    "PreAuthorization": {
        "Mediator": 2,
        "Amount": 250,
        "CurrencyCode": "TRY",
        "ExternalReferenceText": "AUTH-002",
        "AcquirerReference": "0000629208380925"
    }
}

```

Response

```json
{
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "Data": {
        "Count": 1,
        "PreAuthorizations": [
            {
                "Mediator": 2,
                "AcquirerReference": "0000629308398366",
                "ExternalReferenceText": "PREAUTH-20260908-0001",
                "Status": "Open",
                "StatusDescription": "Ön provizyon açık.",
                "IsCloseable": true,
                "CanCloseWithoutCard": true,
                "IsCancellable": true,
                "CanCancelWithoutCard": true,
                "IsInCurrentBatch": true,
                "BatchNo": 390,
                "CurrentBatchNo": 390,
                "Amount": 250.0,
                "CurrencyCode": "TRY",
                "ProvisionNumber": "765631",
                "TransactionNo": 3,
                "Rrn": "629308398366",
                "CardNo": "5282********7979",
                "CardBrandText": "MasterCard",
                "AcquirerName": "Test Bankası",
                "AcquirerId": 1,
                "OpenedAt": "2026-10-20T11:06:39.841308"
            }
        ]
    },
    "TransactionHandle": {
        "SerialNumber": "N860W6C0823",
        "Fingerprint": "SPRD/sl8541e_1h10_oversea/sl8541e_1h10:9/PPR1.180610.011/245:user/release-keys",
        "TransactionSequence": 39,
        "TransactionDate": "2026-10-20T11:53:42.302432"
    }
}
```

#### **Ön Provizyon İptal**

Rest adres -> <https://192.168.xx.xx:4567/CancelPreAuthorization>

P2P Intent  action -> Pavopay.intent.action.cancel.pre.authorization&#x20;

Intent Result -> pavopay.intent.action.cancel.pre.authorization.result

Request

```json
{
    "TransactionHandle": {
        "SerialNumber": "N860W6C0823",
        "TransactionDate": "2026-10-19T14:59:25.445Z",
        "TransactionSequence": 37,
        "Fingerprint": "test"
    },
    "PreAuthorization": {
        "Mediator": 2,
        //"Amount": 250,
       //"CurrencyCode": "TRY",
        //"IsCardNotPresent": false,
        "ExternalReferenceText": "AUTH-006",
        "AcquirerReference": "0000629208381672"
    }
}'

```

İptal Response

```json
    "HasError": false,
    "ErrorCode": null,
    "Message": null,
    "Data": {
        "Mediator": 2,
        "AcquirerReference": "0000629308404420",
        "OriginalAcquirerReference": "0000629308404420",
        "ExternalReferenceText": "AUTH-007",
        "CancellationType": "InBatch",
        "IsCardNotPresent": true,
        "Amount": 250.0,
        "CurrencyCode": "TRY",
        "BatchNo": 390,
        "TransactionNo": 6,
        "Rrn": "629308404420",
        "AcquirerName": "Test Bankası",
        "AcquirerId": 1,
        "CardNo": "5282********7979",
        "CardBrandText": "MasterCard",
        "CardTypeText": "Debit",
        "CardDomainText": "Yurt İçi",
        "ResponseCode": "00",
        "ProvisionNumber": "452758"
    },
    "TransactionHandle": {
        "SerialNumber": "N860W6C0823",
        "Fingerprint": "SPRD/sl8541e_1h10_oversea/sl8541e_1h10:9/PPR1.180610.011/245:user/release-keys",
        "TransactionSequence": 42,
        "TransactionDate": "2026-10-20T15:26:16.855757"
    }
}
```

#### Ön Provizyonu Satış ile kapatma&#x20;

Satış servislerinin PaymentInformations alanında "AcquirerReference": değerleri ile gönderilerek satışa dönüştürülür

CompleteSale ile Ön provizyon kapatma  (Şarj Anlık Satış örneği)

```json
    "TransactionHandle": {
        "SerialNumber": "{{PNR-SN}}",
        "TransactionDate": "{{$isoTimestamp}}",
        "TransactionSequence": {{seqNumber}},
        "Fingerprint": "test"
    },
    "Sale": {
        "MainDocumentType": 1,
        "DocumentProfile": "Enerji", //DocumentProfile "Enerji" olarak gönderilmelidir.
        "RefererApp": "Prod Pos Testi",
        "RefererAppVersion": "1",
        "ShowCreditCardMenu": false,
        "SkipAmountCash": true,
        "GrossPrice":200.0,
        "TotalPrice": 200.0,
        "SendPhoneNotification": false,
        "SendEMailNotification": false,
        "NotificationPhone": "",
        "NotificationEMail": "",
        "DocumentNote": "Elektrik sarj - e-fatura mukellefi",
        "SuggestEArchiveOnFailure": false,
        "AskCustomer": false,
        "AllowDismissCardRead": false,
        "ReferOtherMediatorsToRetryPayment": false,
        "CustomerParty": {
            "CustomerType": 2,
            "FirstName": "VALEOO",
            "FamilyName": "DSD",
            "CompanyName": "Test_Merchant",
            "TaxOfficeName": "",
            "TaxNumber": "9220036550",
            
            "Phone": "52145632135",
            "EMail": "TEST@gmail.com",
            "Country": "Türkiye",
            "City": "İstanbul",
            "District": "Başakşehir",
            "Neighborhood": "Kayabaşı Mah",
            "Address": "Kayabaşı mah,safahat sokak"
        },
        "AddedSaleItems": [
            {
                "Name": "Elektrik Sarj Hizmeti",
                "IsGeneric": false,
                "UnitCode": "KWH", //ŞarjAnlık için KWH gönderilmelidir.
                "TaxGroupCode": "KDV10",
                "ItemQuantity": 1,
                "UnitPriceAmount": 200.0,
                "GrossPriceAmount": 200.0,
                "TotalPriceAmount": 200.0,
                "ChargeItemData": { //ChargeItemData objesi gönderilmelidir.
                    "ChargeStartTime": "2026-10-08T13:00:00",
                    "ChargeEndTime": "2026-10-08T13:40:25",
                    "Plate": "34PAV34",
                    "VehicleIdNo": "252525",
                    "ChargeSerialNo": "34025",
                    "ChargeItemName": "AC"
                }
            }
        ],
        "ReceiptInformation": {
            "ReceiptImageEnabled": false,
            "ReceiptWidth": "58mm",
            "PrintCustomerReceipt": true,
            "PrintMerchantReceipt": true,
            "PrintCustomerReceiptCopy": false
        },
        "PaymentInformations": [
            {
                "Mediator": 2,
                "AcquirerReference": "0000629208381606",
                 //"IsCardNotPresent":false,
                "Amount": 200
            }
        ]
    }
}
```


# Sürüm Notları

Pavo 507 uygulamasının her sürümüyle gelen yenilikleri, iyileştirmeleri ve hata düzeltmelerini bu sayfada bulabilirsiniz.

<details open>

<summary>GMU.26.15.2+361 (29.09.2026) (Stabil)</summary>

**Yenilikler ve İyileştirmeler**

* AlbarakaPOS uygulamasına güncel Albaraka Türk ödeme kütüphanesi ile TR Karekod üzerinden ödeme alma desteği eklendi.

</details>

<details>

<summary>GMU.26.15.1+360 (22.09.2026)</summary>

**Yenilikler ve İyileştirmeler**

* Pinpad cihazları ile entegrasyon sağlanarak ödeme işlemlerinde pinpad kullanımına destek eklendi.

**Hata Düzeltmeleri**

* Çoklu ödemeli satışta kısmi ödeme alındıktan sonra "Yeni Satış" butonunun kilitlenmesi sorunu giderildi.

</details>

<details>

<summary>GMU.26.15.0+359 (17.09.2026)</summary>

**Yenilikler ve İyileştirmeler**

* Serbest Gider Pusulası uygulaması eklendi ve satışın cihaz üzerinden ya da entegrasyonda CompleteSale ile başlatılabilmesi sağlandı.
* Kısmi iade işlemlerinde Gider Pusulası kullanımı eklendi ve iadenin cihaz üzerinden ya da entegrasyonda PartialReturn ile başlatılabilmesi sağlandı.
* Gider Pusulası satış ve kısmi iadelerinde iade kodu bilgilerinin cihaz ekranından girilebilmesi ve entegrasyonda CompleteSale ile PartialReturn istekleriyle gönderilebilmesi sağlandı.
* Gider Pusulası işlemleri için ayrı slip tasarımıyla fiş basımı eklendi.
* Harici entegrasyon üzerinden ilaç ve tıbbi cihaz satışı yapılabilmesi ve bu satışlar için mevzuata uygun e-belge oluşturulması sağlandı.
* Ödeme yanıtına işlemin kart ile mi yoksa QR ile mi yapıldığını belirten bilgi eklendi.
* Kamu müşterisine yapılan satışlarda IBAN formatının hızlı müşteri girişinde ve entegrasyon isteğinde GİB'e gönderimden önce kontrol edilmesi sağlandı.
* CompleteSale ile başlatılan ve ödemesi alınmayan askıdaki satışların 6 saat beklenmeden hemen terk edilmesi sağlandı.
* Kısmi iade işlemlerinde yemek kartı ile ödeme alınmasına engel olunması kaldırıldı.
* Harici ödeme sağlayıcı ve harici yemek kartı ödeme ekranlarına ödeme sürecini daha anlaşılır kılan bilgilendirme metinleri eklendi.
* Migration sürecinde oluşan hataların nedeninin Pavo Connect üzerinden görüntülenebilmesi sağlandı.
* İşlem takibini kolaylaştırmak için loglama süreçlerinde iyileştirmeler yapıldı.

**Hata Düzeltmeleri**

* Uçuş modunda askıdan tamamlanan satışlarda "Satış İptal" butonunun görünmemesi sorunu giderildi.
* Uçuş modunda askıdan tamamlanan satış iptal edildiğinde satışın "InspectionPending" statüsüne geçmesi ve ödeme kaydının işlem tipinin hatalı oluşması düzeltildi.
* İnternet kesintisi sonrasında ödeme bekleyen statüsünde kalan satışların tamamlanamaması ve iptal edilememesi sorunu giderildi.
* Ödeme bekleyen (PaymentWaiting) statüsündeki satışların merkeze gönderilmesi engellendi.
* Merkeze gönderiminde hata alan satışların cihazda bulunmasına rağmen bekleyen satışlar listesinde görünmemesi sorunu giderildi.
* StartMultiPaymentSale ile başlatılıp kısmi ödeme sonrası AbandonSuspendedSale ile vazgeçilen satışların merkeze gönderilmemesi sorunu giderildi.
* Gider Pusulası müşteri bilgileri ekranında iadeden vazgeçildiğinde REST bağlantısının ve slip yazdırma sürecinin devam etmesi engellendi.
* Entegrasyonda iade bilgi fişinin CustomerParty alanında geçerli bir TCKN gönderildiğinde alınan hata giderildi.
* Hızlı Satış uygulamasında fiyat girilmeden ikinci ürün eklenmeye çalışıldığında alınan hata giderildi.
* Kiosk cihazlarda aktif satış varken gelen TMS parametre güncellemesinin uygulamayı kapatması engellendi ve güncellemenin satış tamamlanana kadar bekletilmesi sağlandı.
* Satış tamamlandığı halde POS cihazında fişin basılmaması sorunu giderildi.
* N6 cihazlarda çok kalemli satışlarda fiş görüntüsünün eksik veya bozuk oluşması sorunu giderildi.
* Fiş ve belge çıktılarında KDV oranının "%01" şeklinde görünmesi düzeltildi.
* "Çıktı Ayarlarını Görüntüle" ile uzun rapor alınırken uygulamanın kapanması sorunu giderildi.

</details>


