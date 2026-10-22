/**
 * Arayuz ile ana surec arasindaki kucuk kopru.
 *
 * Sayfaya Node yetkisi verilmez; yalnizca burada acilan birkac fonksiyon
 * gorunur. Iki isi vardir:
 *
 *  1. Kurulum sayfasinin sunucu adresini denemesi.
 *  2. CIHAZ ANAHTARINI ana surece tasimak. Anahtar, kasa eslestirilirken
 *     tarayicinin hafizasina (localStorage) yaziliyor; yazarkasa koprusu de
 *     ayni anahtarla sunucuya baglanir. Boylece kopru icin ayri bir kurulum
 *     adimi, ikinci bir sifre ya da elle kopyalama gerekmez.
 */
const { contextBridge, ipcRenderer } = require('electron');

const ANAHTAR_ADI = 'denoor.deviceToken';

function anahtariOku() {
  try {
    return window.localStorage.getItem(ANAHTAR_ADI);
  } catch {
    // Kurulum sayfasinda (file://) hafiza olmayabilir; sorun degil.
    return null;
  }
}

let sonBildirilen = null;

function anahtariBildir() {
  const anahtar = anahtariOku();
  if (anahtar === sonBildirilen) return;
  sonBildirilen = anahtar;
  ipcRenderer.send('kopru-anahtar', anahtar);
}

window.addEventListener('DOMContentLoaded', anahtariBildir);
// Eslestirme sonrasi anahtar aninda olusur; sayfa yenilenmesini beklemeyiz.
// (storage olayi ayni sekmede tetiklenmedigi icin kisa araliklarla bakilir.)
setInterval(anahtariBildir, 5_000);

contextBridge.exposeInMainWorld('denoor', {
  adresDene: (adres) => ipcRenderer.invoke('adres-dene', adres),
  /** Arayuz isterse "kopru bagli mi" rozetini gosterebilsin */
  kopruDurumu: () => ipcRenderer.invoke('kopru-durum'),
  /**
   * Dogrudan yazdirma.
   *
   * Arayuz `window.print()` cagirirsa tarayicinin hedef/kopya soran penceresi
   * acilir; kasada bu her fiste bir engeldir. Bu fonksiyon ayni sayfayi
   * yaziciya soru sormadan gonderir. Tarayicida bu nesne olmadigi icin arayuz
   * kendiliginden `window.print()`e duser.
   */
  yazdir: () => ipcRenderer.invoke('yazdir'),
  /**
   * Barkod etiketi basma.
   *
   * Fisten ayri bir yaziciya gider (Ctrl+Shift+E ile secilir) ve kagit
   * boyutu etiketin kendisidir: `{ genislikMm, yukseklikMm }`. Sayfa her
   * etiketi ayri sayfa olarak hazirlar. Donus `yazdir` ile aynidir.
   */
  etiketYazdir: (boyut) => ipcRenderer.invoke('etiket-yazdir', boyut),
  /** Bu programin bir kopru oldugunu arayuz bilsin (tarayicida yok) */
  kopruVar: true,
});
