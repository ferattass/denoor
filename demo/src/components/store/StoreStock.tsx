import { useState } from 'react'
import { MAGAZA_KATEGORILER, MAGAZA_URUNLER } from '../../seed'
import { TL, useApp, yetkili } from '../../store'
import { PageHead } from '../Shell'

const AZ = 2

/** Mağaza stoğu — beden × renk matrisi. hersef.md 8.3 */
export default function StoreStock() {
  const varyantlar = useApp((s) => s.varyantlar)
  const kullanici = useApp((s) => s.kullanici)
  const bildir = useApp((s) => s.bildir)
  const [kat, setKat] = useState('hepsi')
  const [ara, setAra] = useState('')
  const [sadeceAz, setSadeceAz] = useState(false)
  const [acik, setAcik] = useState<string | null>('g-1')

  const q = ara.trim().toLocaleLowerCase('tr')
  const stokTop = (id: string) =>
    varyantlar.filter((v) => v.urunId === id).reduce((t, v) => t + v.adet, 0)

  const liste = MAGAZA_URUNLER.filter((u) => {
    if (kat !== 'hepsi' && u.kategoriId !== kat) return false
    if (q && !u.ad.toLocaleLowerCase('tr').includes(q) && !u.kod.toLowerCase().includes(q)) return false
    if (sadeceAz && stokTop(u.id) > 8) return false
    return true
  })

  const toplamAdet = varyantlar.reduce((t, v) => t + v.adet, 0)
  const toplamDeger = MAGAZA_URUNLER.reduce((t, u) => t + stokTop(u.id) * u.maliyet, 0)

  return (
    <>
      <PageHead
        baslik="Mağaza Stoğu"
        alt={`${toplamAdet} parça · ${MAGAZA_URUNLER.length} model`}
        sag={
          yetkili(kullanici, 'mal-kabul') ? (
            <button className="btn orange" onClick={() => bildir('Mal kabul ekranı — demo')}>
              ＋ Mal Kabul
            </button>
          ) : undefined
        }
      />

      <div className="statgrid" style={{ marginBottom: 16 }}>
        <div className="stat">
          <div className="label">Toplam Parça</div>
          <b className="num">{toplamAdet}</b>
          <small>rafta duran ürün</small>
        </div>
        <div className="stat">
          <div className="label">Model Sayısı</div>
          <b className="num">{MAGAZA_URUNLER.length}</b>
          <small>{varyantlar.length} varyant</small>
        </div>
        {yetkili(kullanici, 'rapor') && (
          <div className="stat warn">
            <div className="label">Stok Değeri (Alış)</div>
            <b className="num">{TL(toplamDeger)}</b>
            <small>bağlanmış para</small>
          </div>
        )}
        <div className="stat">
          <div className="label">Azalan Model</div>
          <b className="num">{MAGAZA_URUNLER.filter((u) => stokTop(u.id) <= 8).length}</b>
          <small>8 parçanın altında</small>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
        <div className="search">
          <span>🔍</span>
          <input
            placeholder="Model adı veya kod ara"
            value={ara}
            onChange={(e) => setAra(e.target.value)}
          />
        </div>
        <button
          className={'chip' + (sadeceAz ? ' on' : '')}
          onClick={() => setSadeceAz(!sadeceAz)}
        >
          Azalanlar
        </button>
      </div>

      <div className="chiprow" style={{ marginBottom: 16 }}>
        <button className={'chip dark' + (kat === 'hepsi' ? ' on' : '')} onClick={() => setKat('hepsi')}>
          Tümü
        </button>
        {MAGAZA_KATEGORILER.map((k) => (
          <button
            key={k.id}
            className={'chip dark' + (kat === k.id ? ' on' : '')}
            onClick={() => setKat(k.id)}
          >
            {k.ad}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
        {liste.map((u) => {
          const top = stokTop(u.id)
          const secili = acik === u.id
          return (
            <div className="card" key={u.id}>
              <button
                className="secthead"
                style={{ width: '100%', background: 'none' }}
                onClick={() => setAcik(secili ? null : u.id)}
              >
                <span
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    background: u.zemin,
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 18,
                  }}
                >
                  {u.emoji}
                </span>
                <div style={{ flex: 1, textAlign: 'left' }}>
                  <h3>{u.ad}</h3>
                  <div style={{ fontSize: 11.5, color: 'var(--text-faint)', fontWeight: 600 }}>
                    {u.kod} · {TL(u.fiyat)}
                    {yetkili(kullanici, 'rapor') && ` · alış ${TL(u.maliyet)}`}
                  </div>
                </div>
                <span className={'tag ' + (top === 0 ? 'red' : top <= 8 ? 'orange' : 'mint')}>
                  {top} parça
                </span>
                <span style={{ color: 'var(--text-faint)' }}>{secili ? '▲' : '▼'}</span>
              </button>

              {secili && (
                <div style={{ overflowX: 'auto' }}>
                  <table className="varmatrix">
                    <thead>
                      <tr>
                        <th>Renk \ Beden</th>
                        {u.bedenler.map((b) => (
                          <th key={b}>{b}</th>
                        ))}
                        <th>Toplam</th>
                      </tr>
                    </thead>
                    <tbody>
                      {u.renkler.map((r) => {
                        const satir = u.bedenler.map((b) =>
                          varyantlar.find((v) => v.urunId === u.id && v.beden === b && v.renk === r.ad),
                        )
                        const rt = satir.reduce((t, v) => t + (v?.adet ?? 0), 0)
                        return (
                          <tr key={r.ad}>
                            <td>
                              <span
                                style={{
                                  display: 'inline-block',
                                  width: 12,
                                  height: 12,
                                  borderRadius: 3,
                                  background: r.hex,
                                  border: '1px solid var(--border)',
                                  marginRight: 7,
                                  verticalAlign: -1,
                                }}
                              />
                              {r.ad}
                            </td>
                            {satir.map((v, i) => (
                              <td
                                key={i}
                                className={!v || v.adet === 0 ? 'z' : v.adet <= AZ ? 'low' : ''}
                              >
                                {v ? (v.adet === 0 ? '—' : v.adet) : '—'}
                              </td>
                            ))}
                            <td style={{ fontWeight: 700 }}>{rt}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )
        })}
        {!liste.length && (
          <div className="empty">
            <div className="big">📦</div>
            <p>Sonuç yok</p>
          </div>
        )}
      </div>
    </>
  )
}
