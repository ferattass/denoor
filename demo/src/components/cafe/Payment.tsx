import { useState } from 'react'
import { TL, hesapla, useApp } from '../../store'
import type { Odeme } from '../../types'

const TIPLER: { id: Odeme; ad: string; ic: string }[] = [
  { id: 'nakit', ad: 'Nakit', ic: '💵' },
  { id: 'kart', ad: 'Kart', ic: '💳' },
  { id: 'diger', ad: 'Diğer', ic: '📄' },
]

/** Ödeme ekranı — hersef.md 5.3 */
export default function Payment({ onKapat }: { onKapat: () => void }) {
  const masaId = useApp((s) => s.seciliMasaId)
  const adisyon = useApp((s) => s.adisyonlar.find((a) => a.masaId === masaId))
  const odemeAl = useApp((s) => s.odemeAl)
  const [tip, setTip] = useState<Odeme>('nakit')
  const [alinan, setAlinan] = useState('')
  const [bol, setBol] = useState(1)

  if (!adisyon) return null
  const h = hesapla(adisyon)
  const odenecek = h.toplam / bol
  const paraUstu = Math.max(0, (Number(alinan) || 0) - odenecek)

  return (
    <div className="overlay" onClick={onKapat}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="mhead">
          <h3>Ödeme Al</h3>
          <span className="tag dark">{adisyon.no}</span>
          <button className="iconbtn" onClick={onKapat}>
            ✕
          </button>
        </div>

        <div className="mbody">
          <div className="bigamount">
            <div className="label">Ödenecek Tutar</div>
            <b className="num">{TL(odenecek)}</b>
            {bol > 1 && (
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                {TL(h.toplam)} · {bol} kişiye bölündü
              </p>
            )}
          </div>

          <div>
            <div className="label" style={{ marginBottom: 8 }}>
              Hesap Böl
            </div>
            <div className="quickrow">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  className={'chip dark' + (bol === n ? ' on' : '')}
                  onClick={() => setBol(n)}
                >
                  {n === 1 ? 'Bölme' : `${n} kişi`}
                </button>
              ))}
            </div>
          </div>

          <div className="paygrid">
            {TIPLER.map((t) => (
              <button
                key={t.id}
                className={'paybtn' + (tip === t.id ? ' on' : '')}
                onClick={() => setTip(t.id)}
              >
                <span className="ic">{t.ic}</span>
                {t.ad}
              </button>
            ))}
          </div>

          {tip === 'nakit' && (
            <>
              <div className="field">
                <label>Müşteriden alınan</label>
                <input
                  type="number"
                  autoFocus
                  placeholder="0,00"
                  value={alinan}
                  onChange={(e) => setAlinan(e.target.value)}
                />
              </div>
              <div className="quickrow">
                {[50, 100, 200, 500].map((n) => (
                  <button key={n} className="chip" onClick={() => setAlinan(String(n))}>
                    {n} ₺
                  </button>
                ))}
                <button
                  className="chip"
                  onClick={() => setAlinan(odenecek.toFixed(2))}
                >
                  Tam
                </button>
              </div>
              {Number(alinan) > 0 && (
                <div className="changebox">
                  <span>Para Üstü</span>
                  <b className="num">{TL(paraUstu)}</b>
                </div>
              )}
            </>
          )}

          {tip === 'kart' && (
            <div className="changebox" style={{ background: 'var(--neutral)', borderColor: 'var(--border)' }}>
              <span style={{ color: 'var(--text-muted)' }}>Banka POS</span>
              <b style={{ fontSize: 14, color: 'var(--text-muted)' }}>Tutarı cihaza girin</b>
            </div>
          )}

          <button className="btn primary big wide" onClick={() => odemeAl(tip)}>
            ✓ Ödemeyi Tamamla — {TL(odenecek)}
          </button>
        </div>
      </div>
    </div>
  )
}
