/**
 * KAFE KOPRUSU.
 *
 * Sunucu buluttaki bir VPS'e tasindi. VPS, kafenin yerel agindaki
 * (192.168.x.x) yazarkasaya ve termal yaziciya ULASAMAZ — o cihazlar disari
 * acilmaz, acilmamalidir da.
 *
 * Cozum, komut yonunu tersine cevirmek:
 *
 *   VPS ──"su fisi kes"──> BU PROGRAM ──yerel ag──> yazarkasa
 *   VPS <────"fis no"───── BU PROGRAM <──────────── yazarkasa
 *
 * Baglantiyi HER ZAMAN bu program acar. Bu yuzden kafede port acmak, sabit
 * IP almak ya da guvenlik duvarini delmek gerekmez.
 *
 * Kimlik: cihaz anahtari. Anahtar, kasa ilk eslestirildiginde tarayicinin
 * hafizasina yazilir; buradan okunup baglantida sunucuya gosterilir. Sunucu
 * o anahtarin hangi isletme ve birime ait oldugunu bilir ve yalnizca o
 * birimin komutlarini gonderir.
 */
const os = require('node:os');
const { io } = require('socket.io-client');
const { okcModulunuYukle } = require('./okc-yukle');

const KOPRU_SURUM = '1.0.0';

class Kopru {
  /**
   * @param {(mesaj: string) => void} gunluk
   */
  constructor(gunluk) {
    this.gunluk = gunluk ?? (() => undefined);
    this.okcModulu = okcModulunuYukle(this.gunluk);
    this.soket = null;
    this.ajan = null;
    this.cihazlar = null;
    this.adres = null;
    this.anahtar = null;
    this.durumBilgisi = {
      bagli: false,
      mesaj: this.okcModulu
        ? 'Kopru henuz baslatilmadi'
        : 'Yazarkasa surucusu yuklenemedi; fis kesilemez',
      yazarkasa: null,
      yazici: null,
      sonKomut: null,
      sonHata: null,
    };
  }

  /** Kopru calisabilir durumda mi (surucu yuklendi mi) */
  get kullanilabilir() {
    return this.okcModulu !== null;
  }

  durum() {
    return { ...this.durumBilgisi, adres: this.adres, surum: KOPRU_SURUM };
  }

  /**
   * Adres ya da cihaz anahtari degistiginde cagrilir.
   * Ikisi de ayniysa hicbir sey yapilmaz: baglanti bosuna kesilmez.
   */
  ayarla(adres, anahtar) {
    if (!this.kullanilabilir) return;
    if (this.adres === adres && this.anahtar === anahtar) return;

    this.adres = adres;
    this.anahtar = anahtar;
    this.kapat();

    if (!adres) {
      this.durumu({ bagli: false, mesaj: 'Sunucu adresi yok' });
      return;
    }
    if (!anahtar) {
      // Kasa henuz eslestirilmemis. Personel ekrana eslestirme kodunu
      // girdiginde anahtar olusur ve kopru kendiliginden baglanir.
      this.durumu({ bagli: false, mesaj: 'Cihaz henuz eslestirilmedi' });
      return;
    }
    this.bagla();
  }

  bagla() {
    const { BridgeAgent, BRIDGE_NAMESPACE, BridgeEvent, MockOkcDriver } = this.okcModulu;

    // Ayar sunucudan gelene kadar sahte cihazla basla: kopru bagli gorunur,
    // fis kesilmez. Sessizce yok olmaktansa "mali degil" demek dogrudur.
    const baslangic = new MockOkcDriver({ latencyMs: 0 });
    this.ajan = new BridgeAgent({
      okc: baslangic,
      printer: null,
      agentVersion: KOPRU_SURUM,
      hostname: os.hostname(),
      logger: (olay, ayrinti) =>
        this.gunluk(`${olay}${ayrinti ? ` ${JSON.stringify(ayrinti)}` : ''}`),
    });

    const hedef = `${this.adres}${BRIDGE_NAMESPACE}`;
    this.gunluk(`Kopru baglaniyor: ${hedef}`);

    const soket = io(hedef, {
      auth: { deviceToken: this.anahtar },
      transports: ['websocket', 'polling'],
      // Kafenin interneti dalgalidir; hizli ve inatci geri donus.
      reconnection: true,
      reconnectionDelay: 1_000,
      reconnectionDelayMax: 10_000,
      timeout: 15_000,
    });
    this.soket = soket;

    soket.on('connect', () => {
      this.durumu({ bagli: true, mesaj: 'Sunucuya bagli', sonHata: null });
      soket.emit(BridgeEvent.HELLO, this.ajan.hello());
    });

    soket.on('disconnect', (sebep) => {
      this.durumu({ bagli: false, mesaj: `Baglanti koptu (${sebep})` });
    });

    soket.on('connect_error', (hata) => {
      this.durumu({ bagli: false, mesaj: 'Sunucuya ulasilamiyor', sonHata: hata.message });
    });

    soket.on(BridgeEvent.CONFIG, (ayar) => this.ayarUygula(ayar));

    soket.on(BridgeEvent.COMMAND, (komut) => {
      // Ajan istisna sizdirmaz; yine de sozunu tutmazsa sunucu cevapsiz
      // kalmasin diye burada da yakalanir.
      this.ajan
        .handle(komut)
        .then((cevap) => {
          this.durumu({ sonKomut: `${komut?.kind ?? '?'} — ${cevap.ok ? 'tamam' : 'hata'}` });
          soket.emit(BridgeEvent.RESPONSE, cevap);
        })
        .catch((hata) => {
          this.gunluk(`Komut islenemedi: ${hata.message}`);
          soket.emit(BridgeEvent.RESPONSE, {
            v: 1,
            id: komut?.id ?? '',
            kind: komut?.kind ?? 'okc.ping',
            ok: false,
            error: {
              family: 'okc',
              code: 'UNKNOWN',
              message: hata.message,
              userMessage: 'Kafedeki kasa programinda beklenmeyen hata.',
              indeterminate: false,
            },
          });
        });
    });
  }

  /**
   * Sunucudan gelen cihaz ayarini uygular.
   *
   * Yazarkasanin IP'si degisince kafeye gidip her bilgisayarda dosya
   * duzenlenmez: yonetim panelinden degistirilir, kopru ilk baglantida alir.
   */
  ayarUygula(ayar) {
    if (!this.ajan) return; // kopru bu arada kapatilmis
    if (!ayar || ayar.error) {
      this.durumu({ bagli: false, mesaj: `Sunucu reddetti: ${ayar?.error ?? 'bilinmeyen sebep'}` });
      return;
    }
    const { createBridgeDevices, BridgeEvent } = this.okcModulu;

    const eski = this.cihazlar;
    let cihazlar;
    try {
      cihazlar = createBridgeDevices(ayar, (olay, ayrinti) =>
        this.gunluk(`${olay}${ayrinti ? ` ${JSON.stringify(ayrinti)}` : ''}`),
      );
    } catch (hata) {
      this.durumu({ mesaj: `Cihaz ayari uygulanamadi: ${hata.message}`, sonHata: hata.message });
      return;
    }

    this.cihazlar = cihazlar;
    this.ajan.setDevices(cihazlar);
    if (eski?.okc && eski.okc !== cihazlar.okc) {
      Promise.resolve(eski.okc.disconnect()).catch(() => undefined);
    }

    // Cihazi simdiden acmayi dene: "yazarkasa cevrimdisi" rozeti ilk
    // satisi beklemeden dogru gorunsun.
    Promise.resolve(cihazlar.okc.connect())
      .then(() => this.gunluk(`Yazarkasa hazir: ${cihazlar.okc.name}`))
      .catch((hata) => this.gunluk(`Yazarkasaya baglanilamadi: ${hata.message}`));

    this.durumu({
      yazarkasa:
        ayar.okc?.driver && ayar.okc.driver !== 'mock'
          ? `${ayar.okc.driver} — ${ayar.okc.host}:${ayar.okc.port}`
          : 'sahte cihaz (mali fis kesilmez)',
      yazici: ayar.printer ? `${ayar.printer.host}:${ayar.printer.port ?? 9100}` : 'tanimli degil',
      mesaj: 'Sunucuya bagli',
    });

    // Ayar degisince kendimizi yeniden tanitiriz: sunucu artik gercek
    // cihaz mi sahte mi oldugunu bilsin (fis "MALI" mi yazacak).
    this.soket?.emit(BridgeEvent.HELLO, this.ajan.hello());
  }

  kapat() {
    if (this.soket) {
      this.soket.removeAllListeners();
      this.soket.close();
      this.soket = null;
    }
    if (this.ajan) {
      Promise.resolve(this.ajan.close()).catch(() => undefined);
      this.ajan = null;
    }
    this.cihazlar = null;
  }

  durumu(degisiklik) {
    this.durumBilgisi = { ...this.durumBilgisi, ...degisiklik };
  }
}

module.exports = { Kopru, KOPRU_SURUM };
