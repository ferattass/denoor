import { BOLUMLER, MASALAR } from '../../seed'
import { TL, hesapla, useApp } from '../../store'
import { PageHead } from '../Shell'

const dakika = (ts: number) => Math.max(0, Math.floor((Date.now() - ts) / 60000))

/** Masa planı — image.png'deki "Kafe Masa Planı" ekranı */
export default function TablePlan() {
  const bolumId = useApp((s) => s.bolumId)
  const setBolum = useApp((s) => s.setBolum)
  const adisyonlar = useApp((s) => s.adisyonlar)
  const masaSec = useApp((s) => s.masaSec)
  const setEkran = useApp((s) => s.setEkran)

  const masalar = MASALAR.filter((m) => m.bolumId === bolumId)
  const dolu = adisyonlar.filter((a) => a.satirlar.length > 0).length
  const toplam = adisyonlar.reduce((t, a) => t + hesapla(a).toplam, 0)

  return (
    <>
      <PageHead
        baslik="Masa Planı"
        alt={`${dolu} masa dolu · açık hesap toplamı ${TL(toplam)}`}
        sag={
          <button className="btn ghost" onClick={() => setEkran('hizli')}>
            ⚡ Hızlı Satış
          </button>
        }
      />

      <div className="label" style={{ marginBottom: 9 }}>
        Aktif Bölge
      </div>
      <div className="chiprow" style={{ marginBottom: 18 }}>
        {BOLUMLER.map((b) => (
          <button
            key={b.id}
            className={'chip dark' + (bolumId === b.id ? ' on' : '')}
            onClick={() => setBolum(b.id)}
          >
            {b.id === 'b1' ? '🏠' : b.id === 'b2' ? '🌿' : '🪜'} {b.ad}
          </button>
        ))}
      </div>

      <div className="tablegrid">
        {masalar.map((m) => {
          const a = adisyonlar.find((x) => x.masaId === m.id && x.satirlar.length > 0)
          const h = a ? hesapla(a) : null
          const sure = a ? dakika(a.acilis) : 0
          const durum = !a ? '' : a.hesapIstendi ? 'pay' : sure > 90 ? 'late' : 'busy'
          return (
            <button key={m.id} className={'table ' + durum} onClick={() => masaSec(m.id)}>
              <div className="r1">
                <span className="no num">{m.ad}</span>
                {!a && <span className="tag">● Boş</span>}
                {a?.hesapIstendi && <span className="tag mint">🧾 Hesap İstedi</span>}
                {a && !a.hesapIstendi && sure > 90 && <span className="tag red">⏱ {sure} dk</span>}
              </div>

              {!a ? (
                <div className="mid">🪑</div>
              ) : (
                <div className="foot">
                  <div className="label">{a.hesapIstendi ? 'Tahsil Edilecek' : 'Güncel Hesap'}</div>
                  <div className="amount num">{TL(h!.toplam)}</div>
                </div>
              )}
              {a && !a.hesapIstendi && sure <= 90 && <span className="dur num">{sure} dk</span>}
            </button>
          )
        })}
      </div>

      <button className="fab" onClick={() => setEkran('hizli')}>
        🛵 Paket Servis
      </button>
    </>
  )
}
