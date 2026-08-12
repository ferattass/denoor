# DENOOR — Kafe + Mağaza Yönetim Sistemi

Demo sürümü. Tek web uygulaması, sunucu yok — veriler tarayıcıda, içi hazır sahte veriyle dolu.

## Çalıştırma

```bash
npm install     # ilk sefer
npm run dev     # http://localhost:5190
```

## Demoyu gezme

Ekranın en üstündeki **koyu çubuk** demoya özeldir, gerçek sistemde olmayacak:

- **Cihaz** — Kafe Kasası · Mağaza Kasası · Garson iPad · Mutfak Telefonu · Admin Paneli
- **Rol** — Admin (Serkan) · Müdür (Kerem) · Personel

Rolü değiştirince menü ve yetkiler anında değişir. "Personel bunu göremiyor" canlı gösterilebilir.

Cihaz değiştirince PIN ekranı gelir. PIN'ler ekranda yazıyor (1111 / 2222 / 3333 / 4444 / 5555)
ya da üstteki rol çipine basıp doğrudan girilebilir.

## Tablette kullanım

Dokunmatik için ayarlandı: bütün butonlar en az 44 px, hover efektleri parmakta takılı kalmasın
diye sadece fareye açık, çift dokunuşta yakınlaştırma ve 300 ms gecikme kapalı, sayfa aşağı
çekilince yenilenmiyor.

- **iPad yatay (1024–1180):** sol menü ikona döner, üç sütun ürün + adisyon paneli yan yana
- **iPad dikey (768–820):** adisyon **alttan açılan çekmece** olur — altta sabit çubukta
  *"3 kalem · Masa 04 · ₺349,92"* durur, dokununca tam açılır
- **Telefon:** mutfak ekranı tam ekran açılır

iPad'de test etmek için: bilgisayarla aynı WiFi'da olun, `npm run dev` çıktısındaki
**Network** adresini (ör. `http://192.168.1.x:5190`) Safari'de açın. Paylaş → *Ana Ekrana Ekle*
derseniz tarayıcı çubuğu olmadan uygulama gibi açılır.

## Ne nerede

| Cihaz | Ekranlar |
|-------|----------|
| **Kafe Kasası** | Masa planı · Adisyon (ürün seç, not, iskonto, ikram) · Ödeme · Fiş · Mutfak stoğu · Puantaj · Gün sonu |
| **Mağaza Kasası** | Satış (barkod + beden/renk) · Stok matrisi · İade/değişim · Puantaj · Gün sonu |
| **Garson iPad** | Masa planı · Sipariş girme · "Hesap istendi" bildirimi — ödeme alamaz |
| **Mutfak Telefonu** | Kullandım (stok düş) · Elde kalan · Fire · Mal kabul (müdür) |
| **Admin Paneli** | Günlük özet · Gelir · Gider · Kâr/zarar · Stok değeri · Puantaj · Kullanıcılar · Ayarlar |

## Denemeye değer akışlar

1. **Kafe:** Masa 04'e gir → ürün ekle → *Mutfağa İlet* (YENİ rozetleri kalkar) → *Ödeme Al* → fiş çıkar
2. **Mutfak:** Mutfak Telefonu → Un → 1 → **KULLANDIM** → stok 3.5'ten 2.5'e düşer, admin panelinde kritik uyarısı görünür
3. **Mağaza:** ürüne bas → renk seç → beden seç (stoksuz beden kapalı) → sepete ekle → ödeme
4. **Yetki:** Kafe kasasında rolü Personel ↔ Müdür arası değiştir — Gün Sonu butonu ve iskonto yetkisi değişir
5. **Puantaj:** Admin Paneli → Puantaj → *Mesai Başlat* → tablo canlı güncellenir

## Dosyalar

```
src/
  types.ts     veri modeli
  seed.ts      sahte veri (kullanıcı, masa, ürün, malzeme, mağaza varyantları, puantaj)
  store.ts     tüm iş mantığı (Zustand)
  styles.css   tasarım sistemi — tasarim.md'deki token'lar
  components/
    Shell.tsx        üst bar, sol menü, durum çubuğu, toast
    Login.tsx        PIN girişi
    cafe/            TablePlan · Pos · Payment · Receipt · DayEnd
    kitchen/         Kitchen (telefon)
    store/           StoreSale · StoreStock · Returns
    staff/           Timesheet
    admin/           Panel
```

## Dokümanlar

- **hersef.md** — tüm ekranlar ve işlevler, veri yapısı, iş kuralları
- **tasarim.md** — tasarım dili (renk, tipografi, bileşenler)
- **PROJE-LISTESI.md** — kapsam, fazlar, açık sorular

## Demoda olmayan

Gerçek cihaz senkronu, gerçek yazıcı çıktısı, barkod donanımı, kart sistemi, yedekleme,
çok kullanıcılı eşzamanlı kullanım. Sayfayı yenilemek demoyu başa sarar.
