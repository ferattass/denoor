/**
 * @denoor/okc surucusunu bulur.
 *
 * Yazarkasa protokolu tek bir yerde yazili (packages/okc); kopru onu AYNEN
 * kullanir. Kopyalanmis ikinci bir surum olsaydi, cihaz degistiginde birini
 * guncelleyip digerini unutmak an meselesi olurdu.
 *
 * Modul iki farkli yerde durabilir:
 *   - gelistirmede: depo kokundeki node_modules (npm workspaces baglar)
 *   - kurulu surumde: DENOOR.exe yanindaki resources/node_modules
 */
const { join } = require('node:path');

function okcModulunuYukle(gunluk) {
  const adaylar = ['@denoor/okc'];

  if (process.resourcesPath) {
    adaylar.push(join(process.resourcesPath, 'node_modules', '@denoor', 'okc'));
  }
  // Depo icinden dogrudan calistirilirsa (npm start)
  adaylar.push(join(__dirname, '..', 'packages', 'okc', 'dist', 'index.js'));

  for (const aday of adaylar) {
    try {
      // eslint-disable-next-line global-require, import/no-dynamic-require
      return require(aday);
    } catch (hata) {
      gunluk?.(`okc yuklenemedi (${aday}): ${hata.message}`);
    }
  }
  return null;
}

module.exports = { okcModulunuYukle };
