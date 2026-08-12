import { useState } from 'react'
import { TL, bugunSatis, useApp, yetkili } from '../../store'
import { PageHead } from '../Shell'
import type { Satis } from '../../types'

const SEBEPLER = ['Beden uymadı', 'Beğenilmedi', 'Defolu', 'Yanlış ürün']

/** İade / değişim — hersef.md 8.2 */
export default function Returns() {
  const satislar = useApp((s) => s.satislar)
  const iadeler = useApp((s) => s.iadeler)
  const varyantlar = useApp((s) => s.varyantlar)
  const iadeAl = useApp((s) => s.iadeAl)
  const kullanici = useApp((s) => s.kullanici)
  const bildir = useApp((s) => s.bildir)

  const [ara, setAra] = useState('')
  const [secili, setSecili] = useState<Satis | null>(null)
  const [satirIdx, setSatirIdx] = useState<number | null>(null)
  const [sebep, setSebep] = useState(SEBEPLER[0])

  const magazaSatis = bugunSatis(satislar, 'magaza')
  const q = ara.trim().toLocaleLowerCase('tr')
  const liste = magazaSatis.filter(
    (s) => !q || s.no.toLowerCase().includes(q) || s.satirlar.some((l) => l.ad.toLocaleLowerCase('tr').includes(q)),
  )

  function tamamla() {
    if (!secili || satirIdx === null) return
    if (!yetkili(kullanici, 'iade')) return bildir('İade için müdür onayı gerekir', 'err')
    const l = secili.satirlar[satirIdx]
    const v = varyantlar.find((x) => `${x.beden} • ${x.renk}` === l.detay && l.ad)
    iadeAl({
      satisNo: secili.no,
      varyantId: v?.id ?? null,
      urun: l.ad,
      detay: l.detay ?? '',
      adet: 1,
      tutar: l.fiyat,
      sebep,
      kullanici: kullanici?.ad ?? '—',
    })
    setSecili(null)
    setSatirIdx(null)
  }

  return (
    <>
      <PageHead
        baslik="İade / Değişim"
        alt="Fiş numarası veya ürün adıyla satış bul"
        sag={<span className="tag">{iadeler.length} iade bugün</span>}
      />

      <div className="search" style={{ marginBottom: 16, maxWidth: 460 }}>
        <span>🔍</span>
        <input
          placeholder="Fiş no (ör. M-0089) veya ürün adı"
          value={ara}
          onChange={(e) => setAra(e.target.value)}
        />
      </div>

      <div className="splitrow">
        <div className="card">
          <div className="secthead">
            <h3>Bugünün Satışları</h3>
            <span className="tag">{liste.length}</span>
          </div>
          <table className="tbl">
            <thead>
              <tr>
                <th>Fiş</th>
                <th>Saat</th>
                <th>Ürün</th>
                <th className="r">Tutar</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {liste.map((s) => (
                <tr key={s.id}>
                  <td className="num" style={{ fontWeight: 600 }}>
                    {s.no}
                  </td>
                  <td className="num">{s.saat}</td>
                  <td>
                    {s.satirlar[0].ad}
                    {s.satirlar.length > 1 && (
                      <span style={{ color: 'var(--text-faint)' }}> +{s.satirlar.length - 1}</span>
                    )}
                  </td>
                  <td className="r num" style={{ fontWeight: 700 }}>
                    {TL(s.toplam)}
                  </td>
                  <td className="r">
                    <button
                      className="tag orange"
                      onClick={() => {
                        setSecili(s)
                        setSatirIdx(0)
                      }}
                    >
                      İade Al
                    </button>
                  </td>
                </tr>
              ))}
              {!liste.length && (
                <tr>
                  <td colSpan={5} style={{ color: 'var(--text-faint)' }}>
                    Kayıt yok
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="card">
          <div className="secthead">
            <h3>İade Geçmişi</h3>
          </div>
          <table className="tbl">
            <thead>
              <tr>
                <th>Saat</th>
                <th>Ürün</th>
                <th>Sebep</th>
                <th className="r">Tutar</th>
              </tr>
            </thead>
            <tbody>
              {iadeler.map((i) => (
                <tr key={i.id}>
                  <td className="num">{i.saat}</td>
                  <td>
                    <b style={{ fontWeight: 600 }}>{i.urun}</b>
                    <div style={{ fontSize: 11.5, color: 'var(--text-faint)' }}>{i.detay}</div>
                  </td>
                  <td>
                    <span className="tag">{i.sebep}</span>
                  </td>
                  <td className="r num" style={{ fontWeight: 700, color: 'var(--red)' }}>
                    -{TL(i.tutar)}
                  </td>
                </tr>
              ))}
              {!iadeler.length && (
                <tr>
                  <td colSpan={4} style={{ color: 'var(--text-faint)' }}>
                    Bugün iade yok
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {secili && (
        <div className="overlay" onClick={() => setSecili(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="mhead">
              <h3>İade — {secili.no}</h3>
              <button className="iconbtn" onClick={() => setSecili(null)}>
                ✕
              </button>
            </div>
            <div className="mbody">
              <div>
                <div className="label" style={{ marginBottom: 8 }}>
                  İade edilecek ürün
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {secili.satirlar.map((l, i) => (
                    <button
                      key={i}
                      className="userbtn"
                      style={satirIdx === i ? { borderColor: 'var(--navy)' } : undefined}
                      onClick={() => setSatirIdx(i)}
                    >
                      <div style={{ flex: 1 }}>
                        <b>{l.ad}</b>
                        <small>
                          {l.detay} · {l.adet} adet
                        </small>
                      </div>
                      <span className="num" style={{ fontWeight: 700 }}>
                        {TL(l.fiyat)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="label" style={{ marginBottom: 8 }}>
                  Sebep
                </div>
                <div className="quickrow">
                  {SEBEPLER.map((s) => (
                    <button
                      key={s}
                      className={'chip' + (sebep === s ? ' on' : '')}
                      onClick={() => setSebep(s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                İade onaylanınca para geri verilir ve ürün stoğa geri girer. İşlem kaydı tutulur.
              </p>

              <div style={{ display: 'flex', gap: 9 }}>
                <button className="btn" style={{ flex: 1 }} onClick={() => bildir('Değişim — demo')}>
                  ⇄ Değişim
                </button>
                <button className="btn orange" style={{ flex: 1.4 }} onClick={tamamla}>
                  ↩ İadeyi Onayla
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
