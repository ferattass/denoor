import { useEffect, useState } from 'react'
import { useApp } from '../store'
import { ayAdi, gunAdi } from '../seed'

/* ---------- saat ---------- */
function useSaat() {
  const [t, setT] = useState(new Date())
  useEffect(() => {
    const id = setInterval(() => setT(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  return t
}

const iki = (n: number) => String(n).padStart(2, '0')

/* ---------- üst bar ---------- */
export function TopBar() {
  const t = useSaat()
  const k = useApp((s) => s.kullanici)
  const cikisYap = useApp((s) => s.cikisYap)
  const kritik = useApp((s) => s.malzemeler.filter((m) => m.mevcut <= m.kritik).length)

  return (
    <div className="topbar">
      <div className="logo">
        <span className="mark">☕</span>
        DENOOR
      </div>
      {k && (
        <div className="who">
          <b>
            {k.ad} <span style={{ display: 'inline', color: 'var(--text-faint)' }}>({k.gorev})</span>
          </b>
          <span>{k.istasyon}</span>
        </div>
      )}
      <div className="clock">
        <b className="num">
          {iki(t.getHours())}:{iki(t.getMinutes())}:{iki(t.getSeconds())}
        </b>
        <span>
          {t.getDate()} {ayAdi[t.getMonth()]} {t.getFullYear()} · {gunAdi[t.getDay()]}
        </span>
      </div>
      <button className="iconbtn" title={`${kritik} kritik stok`} style={{ position: 'relative' }}>
        🔔
        {kritik > 0 && (
          <span
            style={{
              position: 'absolute',
              top: -2,
              right: -2,
              background: 'var(--red)',
              color: '#fff',
              fontSize: 9,
              fontWeight: 800,
              width: 16,
              height: 16,
              borderRadius: '50%',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            {kritik}
          </span>
        )}
      </button>
      <button className="iconbtn" title="Ekranı kilitle" onClick={cikisYap}>
        🔒
      </button>
      <button className="iconbtn" title="Yardım">
        ?
      </button>
      <button className="iconbtn dark" title="Çıkış" onClick={cikisYap}>
        👤
      </button>
    </div>
  )
}

/* ---------- alt durum çubuğu ---------- */
export function StatusBar() {
  const cihaz = useApp((s) => s.cihaz)
  const acik = useApp((s) => s.adisyonlar.length)
  return (
    <div className="statusbar">
      <span>
        <i className="dot" />
        İnternet: Bağlı
      </span>
      <span>
        <i className="dot" />
        Yazıcı: Hazır
      </span>
      <div className="right">
        {cihaz !== 'panel' && cihaz !== 'magaza' && <span>Açık adisyon: {acik}</span>}
        <span>Sürüm 0.1 — Demo</span>
      </div>
    </div>
  )
}

/* ---------- sol menü ---------- */
export interface NavGrup {
  baslik: string
  items: { id: string; ad: string; ico: string; rozet?: number }[]
}

export function Sidebar({ gruplar, altButon }: { gruplar: NavGrup[]; altButon?: { ad: string; id: string } }) {
  const ekran = useApp((s) => s.ekran)
  const setEkran = useApp((s) => s.setEkran)
  return (
    <nav className="sidebar">
      {gruplar.map((g) => (
        <div key={g.baslik}>
          <div className="label">{g.baslik}</div>
          {g.items.map((it) => (
            <button
              key={it.id}
              className={'navitem' + (ekran === it.id ? ' on' : '')}
              title={it.ad}
              onClick={() => setEkran(it.id)}
            >
              <span className="ico">{it.ico}</span>
              {it.ad}
              {!!it.rozet && <span className="badge">{it.rozet}</span>}
            </button>
          ))}
        </div>
      ))}
      <div className="spacer" />
      {altButon && (
        <button className="btn-dayend" title={altButon.ad} onClick={() => setEkran(altButon.id)}>
          <span className="ico">📅</span>
          {altButon.ad}
        </button>
      )}
    </nav>
  )
}

/* ---------- toast ---------- */
export function Toast() {
  const toast = useApp((s) => s.toast)
  if (!toast) return null
  const ic = toast.tip === 'ok' ? '✓' : toast.tip === 'err' ? '!' : 'i'
  return (
    <div className={'toast ' + toast.tip}>
      <span>{ic}</span>
      {toast.mesaj}
    </div>
  )
}

/* ---------- sayfa başlığı ---------- */
export function PageHead({ baslik, alt, sag }: { baslik: string; alt?: string; sag?: React.ReactNode }) {
  return (
    <div className="pagehead">
      <div>
        <h2>{baslik}</h2>
        {alt && <p className="sub">{alt}</p>}
      </div>
      <div style={{ marginLeft: 'auto', display: 'flex', gap: 9, alignItems: 'center' }}>{sag}</div>
    </div>
  )
}
