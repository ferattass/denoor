# Kafedeki mini PC kurulumu

Sistem kafede yerel calisir: internet kesilse bile kasa satis almaya devam eder.
Internet yalnizca gece yedeginin buluta cikmasi icin gerekir.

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
