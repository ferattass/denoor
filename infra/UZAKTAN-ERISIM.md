# Uzaktan erisim — sahibi evden baksin

Sistem kafedeki mini PC'de calisir ve orada kalir. Bu belge, **sunucuyu buluta
tasimadan** panele disaridan girmenin yolunu anlatir: sahibi evden mutfak
stogunu, kasayi, gunun cirosunu ve o an ne dondugunu gorur.

## Neden boyle?

Sunucuyu buluta tasimak ilk bakista daha kolay gorunur ama kafeyi internete
baglar: hat kesildiginde kasa satis alamaz. Bugun kasada **cevrimdisi kuyruk
yok** — POS sunucuya ulasamazsa siparis de odeme de alamaz.

Tunel bu riski hic dogurmaz:

```
                 ┌──────────────────────────────────────────┐
   Kafe kasasi ──┤                                          │
  Magaza kasasi ─┤   MINI PC  (denoor-api + denoor-db)      │
  Garson tablet ─┤   http://192.168.1.10:5180               │
  Mutfak telefon ┤                                          │
                 └────────────────┬─────────────────────────┘
                                  │  cloudflared (disariya dogru baglanti)
                                  ▼
                        Cloudflare  ──>  https://panel.<alanadiniz>
                                              ▲
                                              │ sahibi evden / telefondan
```

Internet giderse **yalnizca uzaktan bakis kesilir**; kafe hicbir sey
hissetmeden calismaya devam eder. Hat gelince tunel kendi kendine geri baglanir.

Modemde **port acilmaz**, sabit IP gerekmez: baglantiyi mini PC disariya dogru
kurar. Bu, panele "internete acik bir kapi" birakmaktan cok daha guvenlidir —
disaridan mini PC'ye dogru acilmis hicbir delik yoktur.

## Gereken

- Bir alan adi (yillik birkac dolar). Cloudflare'e tasinir; Cloudflare hesabi
  ve tunel ucretsizdir.
- Alan adi yoksa once onu alin. Cloudflare'in `trycloudflare.com` adresleri
  **her baslatmada degisir**, kalici kullanim icin uygun degildir.

## 1. Alan adini Cloudflare'e baglayin

1. https://dash.cloudflare.com hesabi acin.
2. **Add a site** ile alan adinizi ekleyin, ucretsiz plani secin.
3. Cloudflare'in verdigi iki isim sunucusunu (NS) alan adini aldiginiz firmanin
   panelinden yazin. Yayilmasi birkac saat surebilir.

## 2. Tuneli olusturun

Cloudflare panelinde **Zero Trust > Networks > Tunnels > Create a tunnel**:

1. Tur: **Cloudflared**. Tunele bir ad verin (orn. `denoor-kafe`).
2. Ekranda cikan **token**'i kopyalayin (`eyJ...` diye baslayan uzun metin).
3. **Public hostname** sekmesinde bir kayit ekleyin:

   | Alan | Deger |
   |------|-------|
   | Subdomain | `panel` |
   | Domain | alan adiniz |
   | Type | `HTTP` |
   | URL | asagiya bakin |

   URL alanina ne yazilacagi kurulum yoluna gore degisir; 3. adimda anlatiliyor.
   Docker'siz kurulumda `http://localhost:5180`, Docker'li kurulumda `api:5180`.

## 3. Kafedeki bilgisayarda acin

Kurulumun hangi yolla yapildigina gore iki secenek var.

### A) Docker'siz kurulum (KUR-YEREL.bat ile kurduysaniz)

`cloudflared` tek bir .exe dosyasidir; indirip tek komutla Windows servisi
yapilir. Boylece bilgisayar her acildiginda kendiliginden baslar.

1. `cloudflared-windows-amd64.exe` dosyasini indirin
   (github.com/cloudflare/cloudflared > Releases) ve `cloudflared.exe` adiyla
   bir klasore koyun.
2. **Yonetici** komut isteminde:

   ```
   cloudflared.exe service install <TOKEN>
   ```

   Token, 2. adimda kopyaladiginiz `eyJ...` ile baslayan uzun metindir.

Kontrol: `sc query cloudflared` ciktisinda `RUNNING` gorunmeli.

> Public hostname ayarinda **URL alanina `http://localhost:5180`** yazin.

### B) Docker'li kurulum (KUR.bat ile kurduysaniz)

`.env` dosyasina token'i yazin:

```
TUNNEL_TOKEN=eyJ...
```

Sonra sistemi tunel profiliyle baslatin:

```bash
docker compose --env-file .env -f infra/docker-compose.prod.yml --profile uzak up -d
```

Kontrol:

```bash
docker logs denoor-tunnel --tail 20     # "Registered tunnel connection" gorunmeli
```

> Public hostname ayarinda **URL alanina `api:5180`** yazin — tunel sunucuya
> Docker agi uzerinden ulasir, bu yuzden `localhost` degil `api` yazilir.

---

Artik `https://panel.<alanadiniz>` acildiginda panel gelir. Kasalar ve tabletler
eskisi gibi yerel adresi (`http://192.168.1.10:5180`) kullanmaya devam eder —
onlar tunelden gecmez, internet kesintisinden etkilenmez.

## 4. Kapiyi kilitleyin — bu adim atlanmaz

Tunel acildiginda panelin giris ekrani **tum internete** gorunur olur. Sistemdeki
PIN'ler 4 hanelidir; ust uste hatali denemede 30 saniye kilitlenir ama internete
acik bir ekran icin bu tek basina yeterli degildir.

Cloudflare panelinde **Zero Trust > Access > Applications > Add an application**:

1. Tur: **Self-hosted**. Alan: `panel.<alanadiniz>`.
2. Policy: **Allow**, kural olarak **Emails** secin ve sahibinin (bir de sizin)
   e-posta adresinizi yazin.
3. Session duration: 24 saat gibi bir sure.

Bundan sonra adrese kim gelirse gelsin once Cloudflare'in giris ekranini gorur:
e-postaya tek kullanimlik kod gider, dogrulanmadan panelin giris ekrani bile
acilmaz. Yani iki kapi olur — once e-posta, sonra cihaz anahtari + PIN.

> Access'i kurmadan tuneli acik birakmayin.

## 5. Sahibi icin ayri bir yonetim cihazi tanimlayin

Sistemde yetki **rol ∩ cihaz** kuralina gore isler ve eslestirme kodlari **tek
kullanimliktir** — kafedeki yonetim cihazi icin uretilen kod kurulumda harcanir.
Sahibinin evdeki bilgisayari ya da telefonu icin panelden ayri bir cihaz acin:

**Yonetim > Cihazlar > Yeni cihaz** → ad: `Sahibi - Ev`, tur: yonetim paneli.
Cikan kodu sahibi kendi tarayicisinda bir kez girer; kod duser, tarayici kalici
anahtari saklar. Telefon icin ayri bir cihaz daha acin.

Boylece bir cihaz kaybolursa yalnizca o cihaz **Yonetim > Cihazlar**'dan
dusurulur; digerleri calismaya devam eder.

## Gunluk isleyis

- Tunel bilgisayar acilisinda kendiliginden baslar (Windows servisi ya da
  Docker'in `restart: always` ayari); elektrik gidip gelse de doner.
- Cloudflare tarafinda yapilacak bir bakim yoktur.
- Uzaktan erisimi tamamen kapatmak isterseniz:

  ```
  sc stop cloudflared          (Docker'siz kurulum)
  docker stop denoor-tunnel    (Docker'li kurulum)
  ```

  Sistem yerel agda calismaya devam eder; kasalar etkilenmez.

## Sorun giderme

| Belirti | Sebep / cozum |
|---------|---------------|
| `panel.<alanadi>` acilmiyor, Cloudflare 1033 hatasi | Tunel bagli degil. Docker'siz: `sc query cloudflared`. Docker'li: `docker logs denoor-tunnel`. Bilgisayarin interneti var mi? |
| Sayfa aciliyor ama 502 | Public hostname'deki URL yanlis. Docker'siz kurulumda `http://localhost:5180`, Docker'li kurulumda `api:5180` olmali. |
| Panel geliyor ama e-posta sormuyor | Access uygulamasi kurulmamis. 4. adimi tamamlayin. |
| Kasalar da etkilendi | Kasalar tunelden gecmemeli; yerel adresi (`http://192.168.1.10:5180`) kullandiklarindan emin olun. |
| Sahibi giremiyor, "eslestirme kodu" istiyor | Normal: her tarayici bir cihazdir. 5. adimdaki gibi ona ayri bir yonetim cihazi tanimlayin. |

## Sonraki adim (simdilik gerekmiyor)

Sahibi uzaktan yalnizca **bakmak** istiyorsa bu kurulum yeterlidir. Ileride
kasalarin da internet uzerinden calismasi istenirse (orn. ikinci bir sube),
o zaman POS'a cevrimdisi kuyruk yazilmasi gerekir: siparis/odeme/stok
hareketlerini cihazda biriktirip hat gelince sunucuyla uzlastiran bir katman.
Bu, mali fis ve kasa mutabakati yuzunden dikkat isteyen bir istir; bugunku
ihtiyac icin gereksizdir.
