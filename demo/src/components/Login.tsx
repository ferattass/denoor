import { useState } from 'react'
import { KULLANICI_LISTE, useApp } from '../store'
import type { Kullanici } from '../types'

const rolAd: Record<Kullanici['rol'], string> = {
  admin: 'Admin',
  mudur: 'Müdür',
  personel: 'Personel',
}

/** PIN girişi — hersef.md bölüm 4 */
export default function Login({ dar = false }: { dar?: boolean }) {
  const girisYap = useApp((s) => s.girisYap)
  const cihaz = useApp((s) => s.cihaz)
  const [secili, setSecili] = useState<Kullanici | null>(null)
  const [pin, setPin] = useState('')
  const [hata, setHata] = useState(false)

  // Cihaza uygun kullanıcıları öne al
  const liste = KULLANICI_LISTE.filter((k) => {
    if (cihaz === 'panel') return k.rol === 'admin'
    if (cihaz === 'magaza') return k.rol !== 'personel' || k.gorev === 'Mağaza'
    if (cihaz === 'mutfak') return k.rol !== 'personel' || k.gorev === 'Mutfak'
    if (cihaz === 'ipad') return k.gorev.includes('Garson') || k.rol !== 'personel'
    return true
  })

  function bas(d: string) {
    if (pin.length >= 4) return
    const yeni = pin + d
    setPin(yeni)
    setHata(false)
    if (yeni.length === 4) {
      setTimeout(() => {
        if (secili && yeni === secili.pin) girisYap(secili)
        else {
          setHata(true)
          setPin('')
        }
      }, 140)
    }
  }

  return (
    <div className="login">
      <div className="loginbox" style={dar ? { maxWidth: 320 } : undefined}>
        <div className="mark">☕</div>
        <h1>DENOOR</h1>
        <p className="sub">
          {secili ? `${secili.ad} — PIN gir` : 'Kullanıcı seç'}
        </p>

        {!secili ? (
          <div className="userlist">
            {liste.map((k) => (
              <button key={k.id} className="userbtn" onClick={() => setSecili(k)}>
                <div className={'av ' + k.rol}>{k.ad.charAt(0)}</div>
                <div style={{ flex: 1 }}>
                  <b>{k.ad}</b>
                  <small>
                    {rolAd[k.rol]} · {k.gorev}
                  </small>
                </div>
                <span className="tag">PIN {k.pin}</span>
              </button>
            ))}
          </div>
        ) : (
          <>
            <div className={'pindots' + (hata ? ' err' : '')}>
              {[0, 1, 2, 3].map((i) => (
                <i key={i} className={pin.length > i ? 'f' : ''} />
              ))}
            </div>
            <div className="keypad">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <button key={d} onClick={() => bas(d)}>
                  {d}
                </button>
              ))}
              <button
                onClick={() => {
                  setSecili(null)
                  setPin('')
                  setHata(false)
                }}
                style={{ fontSize: 13 }}
              >
                Geri
              </button>
              <button onClick={() => bas('0')}>0</button>
              <button onClick={() => setPin(pin.slice(0, -1))} style={{ fontSize: 17 }}>
                ⌫
              </button>
            </div>
            {hata && (
              <p style={{ color: 'var(--red)', fontSize: 12.5, marginTop: 14, fontWeight: 600 }}>
                Hatalı PIN
              </p>
            )}
          </>
        )}

        <p style={{ marginTop: 22, fontSize: 11.5, color: 'var(--text-faint)' }}>
          Demo — PIN'ler listede yazıyor
        </p>
      </div>
    </div>
  )
}
