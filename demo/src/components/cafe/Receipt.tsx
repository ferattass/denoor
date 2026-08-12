import { TL, useApp } from '../../store'
import { ayAdi } from '../../seed'

const odemeAd = { nakit: 'Nakit', kart: 'Kredi Kartı', diger: 'Diğer' }

/** Termal fiş (80mm) — hersef.md 5.4 */
export default function Receipt() {
  const fis = useApp((s) => s.sonFis)
  const kapat = useApp((s) => s.fisKapat)
  const bildir = useApp((s) => s.bildir)
  if (!fis) return null

  const d = new Date()
  const tarih = `${String(d.getDate()).padStart(2, '0')} ${ayAdi[d.getMonth()]} ${d.getFullYear()}`

  return (
    <div className="overlay" onClick={kapat}>
      <div className="modal" style={{ maxWidth: 370 }} onClick={(e) => e.stopPropagation()}>
        <div className="mhead">
          <h3>Fiş Önizleme</h3>
          <span className="tag mint">80mm</span>
          <button className="iconbtn" onClick={kapat}>
            ✕
          </button>
        </div>
        <div className="mbody">
          <div className="receipt">
            <div className="ctr bold" style={{ fontSize: 14 }}>
              DENOOR {fis.tip === 'kafe' ? 'KAFE' : 'MAĞAZA'}
            </div>
            <div className="ctr" style={{ fontSize: 11 }}>
              Cumhuriyet Cad. No:14 · 0212 000 00 00
            </div>
            <hr />
            <div className="rw">
              <span>Tarih: {tarih}</span>
              <span>{fis.saat}</span>
            </div>
            <div className="rw">
              <span>{fis.masa ? `Masa: ${fis.masa}` : 'Mağaza Satışı'}</span>
              <span>Fiş: {fis.no}</span>
            </div>
            <div className="rw">
              <span>Kasiyer: {fis.kasiyer}</span>
            </div>
            <hr />
            {fis.satirlar.map((s, i) => (
              <div key={i}>
                <div className="rw">
                  <span>
                    {s.adet}x {s.ad}
                  </span>
                  <span>{(s.fiyat * s.adet).toFixed(2)}</span>
                </div>
                {s.detay && <div style={{ fontSize: 11, opacity: 0.7 }}>&nbsp;&nbsp;({s.detay})</div>}
              </div>
            ))}
            <hr />
            <div className="rw">
              <span>Ara Toplam</span>
              <span>{fis.araToplam.toFixed(2)}</span>
            </div>
            {fis.iskonto > 0 && (
              <div className="rw">
                <span>İskonto</span>
                <span>-{fis.iskonto.toFixed(2)}</span>
              </div>
            )}
            <div className="rw">
              <span>KDV %8</span>
              <span>{fis.kdv.toFixed(2)}</span>
            </div>
            <div className="rw bold" style={{ fontSize: 14, marginTop: 4 }}>
              <span>TOPLAM</span>
              <span>{fis.toplam.toFixed(2)}</span>
            </div>
            <div className="rw">
              <span>{odemeAd[fis.odeme]}</span>
              <span>{fis.toplam.toFixed(2)}</span>
            </div>
            <hr />
            <div className="ctr">Teşekkür ederiz</div>
            <div className="ctr" style={{ fontSize: 10, marginTop: 4 }}>
              www.denoor.com
            </div>
          </div>

          <div style={{ display: 'flex', gap: 9 }}>
            <button className="btn" style={{ flex: 1 }} onClick={() => bildir('PDF kaydedildi')}>
              📄 PDF
            </button>
            <button
              className="btn dark"
              style={{ flex: 1 }}
              onClick={() => {
                bildir('Fiş yazdırıldı', 'ok')
                kapat()
              }}
            >
              🖨 Yazdır
            </button>
          </div>
          <button className="btn ghost wide" onClick={kapat}>
            Kapat — {TL(fis.toplam)} tahsil edildi
          </button>
        </div>
      </div>
    </div>
  )
}
