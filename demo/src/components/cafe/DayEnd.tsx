import { TL, bugunSatis, toplamCiro, useApp } from '../../store'
import { PageHead } from '../Shell'
import type { Odeme } from '../../types'

const odemeAd: Record<Odeme, string> = { nakit: 'Nakit', kart: 'Kart', diger: 'Diğer' }
const odemeIc: Record<Odeme, string> = { nakit: '💵', kart: '💳', diger: '📄' }

/** Gün sonu raporu — hersef.md 5.6 / 8.4 */
export default function DayEnd({ tip }: { tip: 'kafe' | 'magaza' }) {
  const satislar = useApp((s) => s.satislar)
  const iadeler = useApp((s) => s.iadeler)
  const bildir = useApp((s) => s.bildir)

  const gunun = bugunSatis(satislar, tip)
  const ciro = toplamCiro(gunun)
  const adet = gunun.length
  const ort = adet ? ciro / adet : 0
  const iskontoTop = gunun.reduce((t, s) => t + s.iskonto, 0)
  const iadeTop = tip === 'magaza' ? iadeler.reduce((t, i) => t + i.tutar, 0) : 0

  const odemeKir = (['nakit', 'kart', 'diger'] as Odeme[]).map((o) => {
    const t = gunun.filter((s) => s.odeme === o).reduce((a, s) => a + s.toplam, 0)
    return { o, t, yuzde: ciro ? (t / ciro) * 100 : 0 }
  })

  const urunMap = new Map<string, { adet: number; tutar: number }>()
  for (const s of gunun)
    for (const l of s.satirlar) {
      const v = urunMap.get(l.ad) ?? { adet: 0, tutar: 0 }
      v.adet += l.adet
      v.tutar += l.fiyat * l.adet
      urunMap.set(l.ad, v)
    }
  const cokSatan = [...urunMap.entries()].sort((a, b) => b[1].adet - a[1].adet).slice(0, 8)

  const saatlik = Array.from({ length: 12 }, (_, i) => {
    const saat = i + 8
    const t = gunun
      .filter((s) => Number(s.saat.slice(0, 2)) === saat)
      .reduce((a, s) => a + s.toplam, 0)
    return { saat, t }
  })
  const enYuksek = Math.max(...saatlik.map((s) => s.t), 1)

  return (
    <>
      <PageHead
        baslik="Gün Sonu Raporu"
        alt={`${tip === 'kafe' ? 'Kafe' : 'Mağaza'} · bugün`}
        sag={
          <>
            <button className="btn ghost" onClick={() => bildir('Excel indirildi')}>
              ⬇ Excel
            </button>
            <button className="btn orange" onClick={() => bildir('Rapor yazdırıldı', 'ok')}>
              🖨 Yazdır
            </button>
          </>
        }
      />

      <div className="statgrid" style={{ marginBottom: 16 }}>
        <div className="stat hi">
          <div className="label">Toplam Ciro</div>
          <b className="num">{TL(ciro)}</b>
          <small>{adet} satış</small>
        </div>
        <div className="stat">
          <div className="label">Ortalama Fiş</div>
          <b className="num">{TL(ort)}</b>
          <small>satış başına</small>
        </div>
        <div className="stat">
          <div className="label">İskonto</div>
          <b className="num">{TL(iskontoTop)}</b>
          <small>toplam indirim</small>
        </div>
        <div className="stat">
          <div className="label">{tip === 'magaza' ? 'İade' : 'İkram'}</div>
          <b className="num">{TL(iadeTop)}</b>
          <small>{tip === 'magaza' ? `${iadeler.length} işlem` : 'bugün'}</small>
        </div>
      </div>

      <div className="splitrow" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="secthead">
            <h3>Ödeme Türü</h3>
          </div>
          <div style={{ padding: '6px 16px 14px' }}>
            {odemeKir.map((k) => (
              <div key={k.o} style={{ padding: '10px 0' }}>
                <div style={{ display: 'flex', gap: 8, marginBottom: 6, alignItems: 'baseline' }}>
                  <span style={{ fontSize: 13.5, fontWeight: 600 }}>
                    {odemeIc[k.o]} {odemeAd[k.o]}
                  </span>
                  <span className="num" style={{ marginLeft: 'auto', fontWeight: 700 }}>
                    {TL(k.t)}
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--text-faint)', width: 42, textAlign: 'right' }}>
                    %{k.yuzde.toFixed(0)}
                  </span>
                </div>
                <div style={{ height: 6, background: 'var(--neutral)', borderRadius: 4 }}>
                  <div
                    style={{
                      width: `${k.yuzde}%`,
                      height: '100%',
                      background: k.o === 'nakit' ? 'var(--green-mid)' : k.o === 'kart' ? 'var(--navy)' : 'var(--orange)',
                      borderRadius: 4,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="secthead">
            <h3>Saatlik Yoğunluk</h3>
          </div>
          <div style={{ padding: '10px 16px 16px' }}>
            <div className="bars">
              {saatlik.map((s) => (
                <div className="b" key={s.saat}>
                  <div
                    className="fill"
                    style={{ height: `${(s.t / enYuksek) * 100}%` }}
                    title={TL(s.t)}
                  />
                  <small>{s.saat}</small>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="splitrow">
        <div className="card">
          <div className="secthead">
            <h3>Çok Satanlar</h3>
          </div>
          <table className="tbl">
            <thead>
              <tr>
                <th>Ürün</th>
                <th className="c">Adet</th>
                <th className="r">Tutar</th>
              </tr>
            </thead>
            <tbody>
              {cokSatan.map(([ad, v]) => (
                <tr key={ad}>
                  <td style={{ fontWeight: 600 }}>{ad}</td>
                  <td className="c num">{v.adet}</td>
                  <td className="r num">{TL(v.tutar)}</td>
                </tr>
              ))}
              {!cokSatan.length && (
                <tr>
                  <td colSpan={3} style={{ color: 'var(--text-faint)' }}>
                    Bugün satış yok
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="card">
          <div className="secthead">
            <h3>Satış Listesi</h3>
            <span className="tag">{adet} kayıt</span>
          </div>
          <div style={{ maxHeight: 340, overflowY: 'auto' }}>
            <table className="tbl">
              <thead>
                <tr>
                  <th>Fiş</th>
                  <th>Saat</th>
                  <th>{tip === 'kafe' ? 'Masa' : 'Kasiyer'}</th>
                  <th>Ödeme</th>
                  <th className="r">Tutar</th>
                </tr>
              </thead>
              <tbody>
                {[...gunun].reverse().map((s) => (
                  <tr key={s.id}>
                    <td className="num" style={{ fontWeight: 600 }}>
                      {s.no}
                    </td>
                    <td className="num">{s.saat}</td>
                    <td>{tip === 'kafe' ? s.masa : s.kasiyer.split(' ')[0]}</td>
                    <td>
                      <span className="tag">{odemeAd[s.odeme]}</span>
                    </td>
                    <td className="r num" style={{ fontWeight: 700 }}>
                      {TL(s.toplam)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  )
}
