import { useMemo, useState } from 'react'
import { KDV_ORANI, MAGAZA_KATEGORILER, MAGAZA_URUNLER } from '../../seed'
import { TL, useApp } from '../../store'
import type { MagazaUrun, Odeme, Varyant } from '../../types'

const TIPLER: { id: Odeme; ad: string; ic: string }[] = [
  { id: 'nakit', ad: 'Nakit', ic: '💵' },
  { id: 'kart', ad: 'Kart', ic: '💳' },
  { id: 'diger', ad: 'Diğer', ic: '📄' },
]

/** Mağaza satış ekranı — hersef.md 8.1 */
export default function StoreSale() {
  const varyantlar = useApp((s) => s.varyantlar)
  const sepet = useApp((s) => s.sepet)
  const sepeteEkle = useApp((s) => s.sepeteEkle)
  const sepetAdet = useApp((s) => s.sepetAdet)
  const sepetSil = useApp((s) => s.sepetSil)
  const sepetTemizle = useApp((s) => s.sepetTemizle)
  const magazaOdeme = useApp((s) => s.magazaOdeme)
  const bildir = useApp((s) => s.bildir)

  const [kat, setKat] = useState('hepsi')
  const [ara, setAra] = useState('')
  const [secili, setSecili] = useState<MagazaUrun | null>(null)
  const [beden, setBeden] = useState('')
  const [renk, setRenk] = useState('')
  const [odeme, setOdeme] = useState(false)
  const [tip, setTip] = useState<Odeme>('kart')
  const [alinan, setAlinan] = useState('')
  const [cekmece, setCekmece] = useState(false)

  const urunler = useMemo(() => {
    const q = ara.trim().toLocaleLowerCase('tr')
    return MAGAZA_URUNLER.filter(
      (u) =>
        (kat === 'hepsi' || u.kategoriId === kat) &&
        (!q || u.ad.toLocaleLowerCase('tr').includes(q) || u.kod.toLowerCase().includes(q)),
    )
  }, [kat, ara])

  const stokTop = (urunId: string) =>
    varyantlar.filter((v) => v.urunId === urunId).reduce((t, v) => t + v.adet, 0)

  const varyantBul = (urunId: string, b: string, r: string) =>
    varyantlar.find((v) => v.urunId === urunId && v.beden === b && v.renk === r)

  const ara2 = sepet.reduce((t, s) => t + s.fiyat * s.adet, 0)
  const kdv = ara2 * KDV_ORANI
  const toplam = ara2 + kdv
  const paraUstu = Math.max(0, (Number(alinan) || 0) - toplam)

  /* barkodla ekleme */
  function barkodDene(kod: string) {
    const v = varyantlar.find((x) => x.barkod === kod.trim())
    if (!v) return false
    sepeteEkle(v)
    setAra('')
    return true
  }

  function urunAc(u: MagazaUrun) {
    setSecili(u)
    setBeden('')
    setRenk(u.renkler.length === 1 ? u.renkler[0].ad : '')
  }

  const seciliVaryant = secili && beden && renk ? varyantBul(secili.id, beden, renk) : undefined

  return (
    <div className="pos">
      {/* sol */}
      <div className="left">
        <div style={{ display: 'flex', gap: 10 }}>
          <div className="search">
            <span>⌗</span>
            <input
              placeholder="Barkod okut veya ürün ara"
              value={ara}
              onChange={(e) => setAra(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !barkodDene(ara)) bildir('Barkod bulunamadı', 'err')
              }}
            />
          </div>
          <button
            className="btn"
            onClick={() => {
              const v = varyantlar.find((x) => x.adet > 0)
              if (v) {
                sepeteEkle(v)
                bildir('Barkod okundu: ' + v.barkod, 'ok')
              }
            }}
          >
            ⌗ Barkod Okut
          </button>
        </div>

        <div className="chiprow">
          <button className={'chip' + (kat === 'hepsi' ? ' on' : '')} onClick={() => setKat('hepsi')}>
            Tümü
          </button>
          {MAGAZA_KATEGORILER.map((k) => (
            <button
              key={k.id}
              className={'chip' + (kat === k.id ? ' on' : '')}
              onClick={() => setKat(k.id)}
            >
              {k.ad}
            </button>
          ))}
        </div>

        <div className="prodgrid">
          {urunler.map((u) => {
            const st = stokTop(u.id)
            return (
              <button
                key={u.id}
                className={'prod' + (st === 0 ? ' out' : '')}
                disabled={st === 0}
                onClick={() => urunAc(u)}
              >
                <div className="pic" style={{ background: u.zemin }}>
                  {u.emoji}
                  <span className="stk">{st === 0 ? 'Tükendi' : `Stok: ${st}`}</span>
                </div>
                <div className="info">
                  <span className="nm">{u.ad}</span>
                  <span style={{ fontSize: 10.5, color: 'var(--text-faint)', fontWeight: 600 }}>
                    {u.kod}
                  </span>
                  <span className="pr num">{TL(u.fiyat)}</span>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* sağ: sepet — dikey tablette alttan açılan çekmece */}
      <div className={'right' + (cekmece ? ' open' : '')}>
        <button className="sheetbar" onClick={() => setCekmece(!cekmece)}>
          <span className="grip" />
          <b>{sepet.reduce((t, s) => t + s.adet, 0)} parça sepette</b>
          <span className="tut num">{TL(toplam)}</span>
          <span className="chev">{cekmece ? '▼' : '▲'}</span>
        </button>
        <div className="ticket">
          <div className="head">
            <div className="r1">
              <div style={{ flex: 1 }}>
                <h3>Sepet</h3>
                <div className="zone">Mağaza · Üst Kat</div>
              </div>
              {sepet.length > 0 && (
                <button className="tag red" onClick={sepetTemizle}>
                  Temizle
                </button>
              )}
            </div>
          </div>

          <div className="lines">
            {sepet.map((s) => (
              <div key={s.varyantId} className="line">
                <div className="r1">
                  <span className="nm">{s.ad}</span>
                  <span className="tot num">{TL(s.fiyat * s.adet)}</span>
                </div>
                <div className="unit">{s.detay}</div>
                <div className="r2">
                  <div className="qty">
                    <button onClick={() => sepetAdet(s.varyantId, -1)}>−</button>
                    <span className="num">{s.adet}</span>
                    <button onClick={() => sepetAdet(s.varyantId, 1)}>+</button>
                  </div>
                  <span className="unit num" style={{ marginLeft: 4 }}>
                    {TL(s.fiyat)}
                  </span>
                  <button className="trash" onClick={() => sepetSil(s.varyantId)}>
                    🗑
                  </button>
                </div>
              </div>
            ))}
            {!sepet.length && (
              <div className="empty" style={{ padding: '30px 10px' }}>
                <div className="big">🛍</div>
                <p style={{ fontSize: 13 }}>Barkod okutun veya ürün seçin</p>
              </div>
            )}
          </div>

          <div className="totals">
            <div className="row">
              Ara Toplam <b className="num">{TL(ara2)}</b>
            </div>
            <div className="row">
              KDV (%8) <b className="num">{TL(kdv)}</b>
            </div>
            <div className="grand">
              <span>Genel Toplam</span>
              <b className="num">{TL(toplam)}</b>
            </div>
          </div>

          <div className="acts">
            <button
              className="btn dark big wide"
              disabled={!sepet.length}
              onClick={() => setOdeme(true)}
            >
              💳 Ödeme Al — {TL(toplam)}
            </button>
          </div>
        </div>
      </div>

      {/* varyant seçimi */}
      {secili && (
        <div className="overlay" onClick={() => setSecili(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="mhead">
              <span style={{ fontSize: 22 }}>{secili.emoji}</span>
              <div style={{ flex: 1 }}>
                <h3>{secili.ad}</h3>
                <div style={{ fontSize: 11.5, color: 'var(--text-faint)', fontWeight: 600 }}>
                  {secili.kod} · {TL(secili.fiyat)}
                </div>
              </div>
              <button className="iconbtn" onClick={() => setSecili(null)}>
                ✕
              </button>
            </div>
            <div className="mbody">
              <div>
                <div className="label" style={{ marginBottom: 8 }}>
                  Renk
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  {secili.renkler.map((r) => (
                    <button
                      key={r.ad}
                      className={'swatch' + (renk === r.ad ? ' on' : '')}
                      style={{ background: r.hex }}
                      title={r.ad}
                      onClick={() => setRenk(r.ad)}
                    />
                  ))}
                  {renk && (
                    <span style={{ alignSelf: 'center', fontSize: 13, fontWeight: 600 }}>{renk}</span>
                  )}
                </div>
              </div>

              <div>
                <div className="label" style={{ marginBottom: 8 }}>
                  Beden
                </div>
                <div className="sizechips">
                  {secili.bedenler.map((b) => {
                    const v = renk ? varyantBul(secili.id, b, renk) : undefined
                    const yok = !renk || !v || v.adet === 0
                    return (
                      <button
                        key={b}
                        className={'sizechip' + (beden === b ? ' on' : '')}
                        disabled={yok}
                        onClick={() => setBeden(b)}
                      >
                        {b}
                        <small>{renk ? (v ? `${v.adet} adet` : '—') : 'renk seç'}</small>
                      </button>
                    )
                  })}
                </div>
              </div>

              {seciliVaryant && (
                <div className="changebox" style={{ background: 'var(--neutral)', borderColor: 'var(--border)' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Barkod</span>
                  <b className="num" style={{ fontSize: 15, color: 'var(--text)' }}>
                    {seciliVaryant.barkod}
                  </b>
                </div>
              )}

              <button
                className="btn primary big wide"
                disabled={!seciliVaryant}
                onClick={() => {
                  if (seciliVaryant) {
                    sepeteEkle(seciliVaryant as Varyant)
                    setSecili(null)
                  }
                }}
              >
                Sepete Ekle — {TL(secili.fiyat)}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ödeme */}
      {odeme && (
        <div className="overlay" onClick={() => setOdeme(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="mhead">
              <h3>Ödeme Al</h3>
              <span className="tag dark">{sepet.length} kalem</span>
              <button className="iconbtn" onClick={() => setOdeme(false)}>
                ✕
              </button>
            </div>
            <div className="mbody">
              <div className="bigamount">
                <div className="label">Ödenecek Tutar</div>
                <b className="num">{TL(toplam)}</b>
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
                      value={alinan}
                      onChange={(e) => setAlinan(e.target.value)}
                    />
                  </div>
                  <div className="quickrow">
                    {[500, 1000, 2000].map((n) => (
                      <button key={n} className="chip" onClick={() => setAlinan(String(n))}>
                        {n} ₺
                      </button>
                    ))}
                    <button className="chip" onClick={() => setAlinan(toplam.toFixed(2))}>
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
              <button
                className="btn primary big wide"
                onClick={() => {
                  magazaOdeme(tip)
                  setOdeme(false)
                  setAlinan('')
                }}
              >
                ✓ Satışı Tamamla
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
