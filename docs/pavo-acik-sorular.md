# Pavo'ya sorulacaklar (TAM)

1. **Base URL:** UniCloud demo ve prod adresi dokümanda aynı (`https://unicloud.overtech.com.tr/api/`). Test ortamı adresi nedir?
2. **Yetki:** PaymentLink çağrılarında Bearer olarak `terminalApiKey` mi kullanılmalı, yoksa `appToken + terminalApiKey` ile yeniden `Authenticate` edilip alınan ikinci `accessToken` mı? (Geçiş rehberi ve UniCloud sayfası farklı anlatıyor.) Token ve terminal anahtarının süreleri?
3. **PaymentLink StatusId** değer tablosu (InProgress / ReadyToSend vb.). Referans Bilgiler'deki 1–16 satış durumu mu, link durumu mu?
4. **CheckLinkRequest yanıtı:** `Data.Response` JSON metni mi (CheckLinkRequest sayfası), düz `Data.SaleNumber` mı (Hızlı Başlangıç)?
5. **Tekrar gönderim:** Aynı `PaymentLinkReference` ile ikinci `CreateLinkRequest` ne yapar (reddeder / mevcut kaydı döner / yeni kayıt)?
6. **CancelLinkRequest:** Cihaz talebi almış ve müşteri ödeme ekranındayken çağrılırsa ne olur? Başarılı dönerse talebin artık işlenmeyeceği kesin mi?
7. **Callback:** `ReturnUrl` sözleşmesi, imza/doğrulama yöntemi.
8. **Satış tipi:** Kafe için `IntegrationSaleType` 1 (CompleteSale) mi, 5 (RestaurantSale) mı? `MainDocumentType` 1 nihai tüketici e-Arşiv için doğru mu?
9. **SourceFingerPrint:** Uygulama başına sabit bir değer mi, terminal başına mı? Biçim kısıtı?
10. **RefererApp:** Onaylanacak ad "Orvia" olabilir mi?
11. **Vergi grupları:** Yeni geliştirmede `KDV20/KDV10/KDV1` mi, `KDV18/KDV8` mi (tabloda ikisi de var)?
12. **Ödeme araçları:** Cloud/UniCloud'da Mediator listesi nasıl alınır? Nakit=1, kart=2 sabit mi?
13. **Referans uzunluğu:** `PaymentLinkReference` ve `OrderNo` için azami uzunluk/karakter seti (biz 20 karakter hex gönderiyoruz).
14. **Test hesapları:** test `appToken`/`apiKey`, test `merchantUid`, test cihazı seri no (debug modda).
15. Kontrol listesi Excel'inin güncel hâli ve kabul test senaryoları.
16. **Kısmi iade (PartialReturn):** Bir kalemin bir kısmı iade edilirken `ItemQuantity` oranlı (ör. 0.167) gönderilebilir mi, yoksa tam adet mi zorunlu? `UnitPriceAmount × ItemQuantity ≠ TotalPriceAmount` olursa reddedilir mi? Satış cevabındaki `Data.Id` ve `AddedSaleItems[].Id` her zaman dolu mu (RelatedSaleId / RelatedSaleItemId için bunları saklıyoruz)?
17. **İptal mi iade mi:** `CancelSale`'de `IsVoid` gün sonu öncesi/sonrası ayrımını cihaz kendisi mi yapar, biz mi göndermeliyiz?
