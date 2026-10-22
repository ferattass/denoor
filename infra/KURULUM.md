# Kafedeki mini PC kurulumu

Sistem kafede yerel calisir: internet kesilse bile kasa satis almaya devam eder.
Internet gece yedeginin buluta cikmasi ve (acilmissa) uzaktan erisim icin
gerekir; ikisi de kesilse kasa calismaya devam eder.

> Sahibi evden panele baksin isteniyorsa sunucuyu buluta tasimayin:
> `infra/UZAKTAN-ERISIM.md` bunu mini PC yerinde dururken cozer.

```
                 ┌──────────────────────────────────────────┐
   Kafe kasasi ──┤                                          │
  Magaza kasasi ─┤   MINI PC  (denoor-api + denoor-db)      ├── ADSL/Fiber ──> bulut yedegi (gece)
  Garson tablet ─┤   http://192.168.1.10:5180               │
  Mutfak telefon ┤                                          │
                 └──────────────────────────────────────────┘
                                    │
                          Yazarkasa (ÖKC) — sabit IP
```

## 1. Mini PC hazirligi

| Konu | Karar |
|------|-------|
| Isletim sistemi | Ubuntu Server 24.04 LTS (veya Windows 11 + Docker Desktop) |
| Donanim | 8 GB RAM, 256 GB SSD yeterli; fansiz mini PC olur |
| Ag | Mini PC **kabloyla** switch'e baglanir, sabit IP alir (orn. 192.168.1.10) |
| Elektrik | Kucuk bir UPS sart: elektrik kesintisinde veritabani bozulmasin |
| Uyku | "Asla uyuma" olarak ayarlanir |

Kasalar, tabletler ve yazarkasa ayni ag/VLAN uzerinde olmali. Modem-router
uzerinde her cihaza MAC adresine gore **sabit IP** verin; yazarkasanin IP'si
degisirse fis kesilemez.

## 2. Kurulum

```bash
git clone <depo>  denoor && cd denoor
cp .env.example .env
nano .env         # asagidaki alanlari mutlaka doldurun
docker compose --env-file .env -f infra/docker-compose.prod.yml up -d --build
```

`.env` icinde **mutlaka degistirilecekler**:

| Ayar | Aciklama |
|------|----------|
| `POSTGRES_PASSWORD` | Veritabani parolasi |
| `JWT_SECRET` | Uzun ve rastgele; degisirse tum cihazlar yeniden eslesir |
| `BACKUP_PASSPHRASE` | Yedek sifreleme parolasi — **kaybolursa yedekler acilamaz**, bir kopyasini kasada/telefonda sakla |
| `OKC_DRIVER` | Cihaz gelene kadar `mock`; gelince `gmp3-tcp` + `OKC_HOST`/`OKC_PORT` |

Ilk kurulumda ornek veriyi yuklemek icin (yalnizca bir kez):

```bash
docker exec -it denoor-api sh -c "node apps/api/dist/prisma/seed.js"
```

## 3. Cihazlari baglama

Her cihazda tarayici acilir: `http://192.168.1.10:5180`

1. Ekranda eslestirme kodu istenir (Yonetim > Cihazlar'dan uretilir).
2. Kod girilince cihaz kalici anahtar alir; bir daha sorulmaz.
3. Personel yalnizca PIN girer.

Tabletlerde tarayiciyi "Ana ekrana ekle" ile tam ekran kisayola donusturun.

## 4. Gece yedegi

Yedek her gece `BACKUP_CRON` saatinde alinir (varsayilan 03:00):

- `pg_dump` ciktisi **diske duz yazilmadan** AES-256-GCM ile sifrelenir,
- `infra/backups/` altina `denoor-YYYYAAGG-SSDDss.dump.enc` olarak dusulur,
- S3 uyumlu depo (Backblaze B2 / Wasabi / AWS) tanimliysa oraya yuklenir,
- `BACKUP_RETENTION_DAYS` gunden eski yerel yedekler silinir.

Durum: **Yonetim > Yedek** ekrani. Oradan "Simdi yedek al" da denebilir.

### Geri yukleme

```bash
docker exec -it denoor-api sh -c "node apps/api/scripts/restore.mjs"                 # listeler
docker exec -it denoor-api sh -c "node apps/api/scripts/restore.mjs <dosya> --yes"   # geri yukler
```

> Yedegin ise yaradigini **kurulumdan sonra bir kez deneyin**: yedegi `--to-file`
> ile cozup boyutuna bakin. Denenmemis yedek, yedek sayilmaz.

## 5. Gunluk isleyis

| Durum | Ne olur |
|-------|---------|
| Internet kesildi | Kasa, tablet, mutfak calismaya devam eder; yalnizca bulut yedegi ertelenir |
| Mini PC yeniden basladi | Konteynerler `restart: always` ile kendi kalkar; askidaki mali belgeler acilista cozulur |
| Yazarkasa cevap vermiyor | Satis "fisi bekliyor" olarak isaretlenir, Yonetim > Fisler ekraninda gorunur |
| Disk doldu | Eski yedekler otomatik silinir; yine de ayda bir `docker system prune` |

## 6. Guncelleme

```bash
git pull
docker compose --env-file .env -f infra/docker-compose.prod.yml up -d --build
```

Migrasyonlar konteyner acilirken otomatik uygulanir. Guncellemeden **once**
Yonetim > Yedek ekranindan elle bir yedek alin.

---

# VPS kurulumu ve kafe koprusu

Sunucu kafedeki mini PC yerine **buluttaki bir sunucuda (VPS)** calisiyorsa bu
bolum gecerlidir. Yukaridaki bolumler kafede duran kurulumu anlatir; ikisi ayni
anda kullanilmaz.

## 7. Neden kopru gerekiyor

Yazarkasa ve fis yazicisi kafenin **kendi aginda** durur (192.168.1.x). Bu ag
disariya kapalidir — kapatilmasi da dogrudur. Buluttaki sunucu bu cihazlara
ULASAMAZ; hicbir ayar bunu degistirmez.

Cozum, komut yonunu ters cevirmek. Kafedeki kasa bilgisayarinda calisan
**DENOOR kasa** programi sunucuya baglanir ve aradaki postaci olur:

```
   BULUT (VPS)                                 KAFE
 ┌────────────────┐                    ┌──────────────────────────┐
 │  denoor-api    │  "su fisi kes"     │  DENOOR kasa programi    │
 │  denoor-db     │ ─────────────────> │  (kopru)                 │
 │                │ <───────────────── │        │        │        │
 └────────────────┘   "fis no 000123"  └────────┼────────┼────────┘
        ▲                                       │        │
        │ tarayici                       yazarkasa   fis yazicisi
   kasalar, tabletler                  192.168.1.50  192.168.1.60
```

Onemli sonuclar:

- Kafede **port acmaya, sabit IP almaya, guvenlik duvari delmeye gerek yoktur.**
  Baglantiyi her zaman kafe kurar.
- Kopru icin **ayri bir sifre yoktur.** Kasa eslestirilirken alinan cihaz
  anahtari kullanilir; kasa eslesti ise kopru de calisir.
- Bir kafenin koprusune **baska bir kafenin fisi kestirilemez.** Sunucu, cihaz
  anahtarindan hangi isletme ve birim oldugunu bilir.

## 8. VPS tarafinda ne calisir

Kurulum yukaridaki 2. bolumle aynidir. Tek fark `.env` icinde iki satirdir:

| Ayar | Deger | Aciklama |
|------|-------|----------|
| `OKC_BRIDGE` | `true` | Yazarkasa komutlari kafedeki kopruye gonderilir |
| `OKC_HOST` / `OKC_PORT` | **bos birakilir** | Yazarkasanin IP'si artik sunucunun degil, koprunun bilgisidir |

```bash
# .env icine
OKC_BRIDGE=true
# istege bagli sure ayarlari (ms)
OKC_BRIDGE_TIMEOUT_MS=20000
OKC_BRIDGE_PAYMENT_TIMEOUT_MS=180000
```

VPS icin gerekenler: 2 vCPU / 4 GB RAM yeterlidir, gunluk yedek acik olmalidir
ve adres **https** olmalidir (Caddy/Nginx + Let's Encrypt ya da Cloudflare).
Kopru https adrese de sorunsuz baglanir.

## 9. Kafeye ne kurulur

Kafede yalnizca **bir bilgisayar** kopru olur: yazarkasanin ve fis yazicisinin
bagli oldugu kasa. Digerleri sadece tarayicidan girer.

1. `DENOOR.exe` kasa bilgisayarina kopyalanir ve calistirilir.
2. Acilista sunucu adresi sorulur: `https://kafeadi.denoor.com` gibi.
3. Ekranda eslestirme kodu istenir (Yonetim > Cihazlar'dan uretilir).
4. Kod girilir. **Kasa eslesir ve kopru kendiliginden baglanir.**

Kasa bilgisayari icin kurallar:

| Konu | Karar |
|------|-------|
| Uyku | "Asla uyuma". Uyuyan bilgisayar = fis kesilemez |
| Baslangic | Program Windows ile birlikte acilmali (Baslangic klasorune kisayol) |
| Ag | Yazarkasa ve yazici ile **ayni** yerel agda |
| Elektrik | Kucuk bir UPS: elektrik kesintisinde satis yarim kalmasin |

## 10. Yazarkasa ve yaziciyi tanitma

Cihazlarin IP'si **koprude degil, sunucudaki cihaz kaydinda** tutulur. Boylece
IP degisince kafeye gidip bilgisayar basinda dosya duzenlenmez; ayar tek
yerden degisir ve kopruye **aninda** bildirilir.

Once cihaz listesine bakilir (kasanin kimligini ogrenmek icin):

```bash
curl -H "Authorization: Bearer <yonetici-oturum-anahtari>" \
     https://kafeadi.denoor.com/api/okc/devices
```

Sonra o kasaya yazarkasa ve yazici tanitilir:

```bash
curl -X POST https://kafeadi.denoor.com/api/okc/devices/<cihaz-id>/config \
     -H "Authorization: Bearer <yonetici-oturum-anahtari>" \
     -H "Content-Type: application/json" \
     -d '{
           "okc":     { "driver": "gmp3-tcp", "host": "192.168.1.50", "port": 7500 },
           "printer": { "host": "192.168.1.60", "port": 9100, "columns": 42 }
         }'
```

- Gonderilmeyen alan **degismez**: yalnizca yaziciyi tanitirken yazarkasa
  ayari silinmez.
- `"driver": "mock"` yazilirsa sistem calisir ama **basilan sey mali fis
  degildir**; panel ve fis ustu bunu acikca yazar. Gercek cihaz gelene kadar
  bu kullanilir.
- `columns`: 80 mm kagit icin `42`, 58 mm kagit icin `32`.
- `"printer": null` gonderilirse yazici tanimi kaldirilir. Yazici tanimli
  degilken cikti **sessizce basarili sayilmaz**, acik bir hata verir.
- Ayar kaydedilir kaydedilmez bagli kopruye gonderilir; program kapatip
  acmaya gerek yoktur.

Modem uzerinde yazarkasa ve yaziciya MAC adresine gore **sabit IP** verin.
IP degisirse fis kesilemez.

## 11. Kopru kopunca ne olur

Bu bolum kafeye kuran kisi icin en onemlisidir. Sistem **sessizce yanlis
yapmaz**; ne oldugunu her durumda soyler.

| Durum | Ne olur | Ne yapilir |
|-------|---------|------------|
| Kasa programi kapali / bilgisayar kapali | Yazarkasa **cevrimdisi** gorunur. `allowOfflineSales` acik ise (varsayilan) satis alinir, belge **"fisi bekliyor"** olarak isaretlenir; kapali ise tahsilat yapilamaz | Programi ac. Bekleyen fisler Yonetim > Fisler ekranindadir |
| Internet kesildi | Ayni sey: satis "fisi bekliyor" olur | Internet gelince kopru kendiliginden baglanir |
| **Fis kesilirken** baglanti koptu | Fisin basilip basilmadigi **bilinmez** kabul edilir. Sistem ASLA ikinci fis kesmez; once cihaza "bu belgeyi kestin mi?" diye sorar | Kagida bakin. Sistem cevabi kendisi bulur ve fis numarasini kaydeder |
| Yazarkasada kagit bitti | Satis reddedilir, ekranda "kagit bitti" yazar. Belge olusmaz | Rulo takin, tekrar deneyin |
| Yazici cevap vermiyor | Yalnizca **cikti** alinamaz; mali fis ve tahsilat etkilenmez | Yaziciyi kontrol edin, fisi tekrar basin |

> **Cift fis kesilmez.** Her belgenin bize ait bir referansi vardir; ayni
> referans ikinci kez gelirse ne sunucu ne de kopru cihaza yeni bir satis
> gonderir. Bu koruma hem kafede hem sunucuda ayri ayri calisir.

## 12. Sorun cozme

**Kasada "yazarkasa cevrimdisi" yaziyor.** Kasa bilgisayarinda `Ctrl+Shift+K`
tuslarina basin. Cikan pencere koprunun durumunu, yazarkasa/yazici adresini ve
son hatayi gosterir.

Ayrintili kayit dosyasi:

```
C:\Users\<kullanici>\AppData\Roaming\denoor-kasa\kopru.log
```

Sunucudan bakmak icin (hangi kopru bagli, surumu ne, gercek yazarkasa mi
goruyor):

```bash
curl -H "Authorization: Bearer <yonetici-oturum-anahtari>" \
     https://kafeadi.denoor.com/api/okc/bridge
```

`okcDriver` alani `mock` donuyorsa cihaz henuz tanitilmamistir (10. bolum);
o halde satis alinir ama **mali fis kesilmez**.

**Kasa programinda kullanilan kisayollar:**

| Tuslar | Ne yapar |
|--------|----------|
| `Ctrl+Shift+K` | Kopru durumu (yazarkasa/yazici tanisi, program surumu) |
| `Ctrl+Shift+Y` | Fis yazicisini sec |
| `Ctrl+Shift+E` | Barkod etiket yazicisini sec |
| `Ctrl+Shift+A` | Sunucu adresini degistir |
| `Ctrl+Shift+Q` | Programi kapat |

## 13. Kasa programini derlemek

Kurulum dosyasinin icine yazarkasa surucusu de girer; once paketler derlenir:

```bash
npm run build --workspace @denoor/shared
npm run build --workspace @denoor/okc
npm --prefix desktop install
npm --prefix desktop run dist
```

Cikti `desktop/cikti/` altinda: `DENOOR-Kurulum-<surum>.exe`,
`DENOOR-Kurulum-<surum>.exe.blockmap` ve `latest.yml`. Kasaya kurulan
`DENOOR-Kurulum-<surum>.exe`'dir. (`npm --prefix desktop run dist:portable`
kurulumsuz `DENOOR.exe` uretir; o surum KENDINI GUNCELLEYEMEZ.)

## 14. Kasa programi guncelleme

1.1.0 ve sonrasi kasalar acilista ve 6 saatte bir
`https://<site>/guncelleme/latest.yml` dosyasina bakar, yeni surumu arka
planda indirir. Kasiyere "Simdi yeniden baslat / Kapaninca kur" sorulur;
satis kesilmez. (1.0.0'da guncelleyici yoktur; o kasalara 1.1.0 bir kez elle
kurulur, ustune kurulur, ayarlar kaybolmaz.)

Yeni surum yayinlamak:

1. `desktop/package.json` icindeki `version`'i ARTIR (ayni surum tekrar
   yayinlanirsa kasalar gormez).
2. Yukaridaki derleme adimlarini calistir.
3. `desktop/cikti/` icindeki UC dosyayi VPS'te `infra/guncelleme/` klasorune
   kopyala: `DENOOR-Kurulum-<surum>.exe`, `.blockmap`, `latest.yml`.
   `latest.yml` EN SON kopyalanir: exe yuklenmeden gorulurse kasalar yarim
   dosya indirmeye calisir.

```bash
scp desktop/cikti/DENOOR-Kurulum-1.1.0.exe desktop/cikti/DENOOR-Kurulum-1.1.0.exe.blockmap root@<vps>:/<proje>/infra/guncelleme/
scp desktop/cikti/latest.yml root@<vps>:/<proje>/infra/guncelleme/
```

Klasor Caddy tarafindan dogrudan servis edilir (bkz. `infra/Caddyfile`).
Caddyfile ya da compose degistiyse bir kez
`docker compose --env-file .env -f infra/docker-compose.prod.yml --profile link up -d`
ile Caddy yeniden olusturulur. Kontrol: tarayicida
`https://<site>/guncelleme/latest.yml` acilmali. Kasadaki indirme/hata
kayitlari `kopru.log` icinde `guncelleme:` ile baslar.
