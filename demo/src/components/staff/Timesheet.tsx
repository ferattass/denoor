import { BUGUN, KULLANICILAR, gunAdi, isoGun, sonHafta } from '../../seed'
import { TL, useApp, yetkili } from '../../store'
import { PageHead } from '../Shell'
import type { Mesai } from '../../types'

const dk = (h: string) => {
  const [a, b] = h.split(':').map(Number)
  return a * 60 + b
}

/** Bir mesai kaydının saat karşılığı */
function sure(m: Mesai, simdi: string): number {
  if (m.izin) return 0
  const c = m.cikis ?? simdi
  return Math.max(0, (dk(c) - dk(m.giris)) / 60)
}

const NORMAL = 8

/** Personel & puantaj — hersef.md bölüm 9 */
export default function Timesheet() {
  const mesailer = useApp((s) => s.mesailer)
  const kullanici = useApp((s) => s.kullanici)
  const mesaiBaslat = useApp((s) => s.mesaiBaslat)
  const mesaiBitir = useApp((s) => s.mesaiBitir)

  const simdi = new Date()
  const simdiStr = `${String(simdi.getHours()).padStart(2, '0')}:${String(simdi.getMinutes()).padStart(2, '0')}`
  const gunler = sonHafta()
  const personel = KULLANICILAR.filter((k) => k.rol !== 'admin')

  const benimAcik = mesailer.find(
    (m) => m.kullaniciId === kullanici?.id && m.tarih === BUGUN && !m.cikis && !m.izin,
  )
  const benimBugun = mesailer.filter((m) => m.kullaniciId === kullanici?.id && m.tarih === BUGUN)
  const benimSaat = benimBugun.reduce((t, m) => t + sure(m, simdiStr), 0)

  const bugunCalisan = personel.filter((k) =>
    mesailer.some((m) => m.kullaniciId === k.id && m.tarih === BUGUN && !m.izin),
  )

  return (
    <>
      <PageHead
        baslik="Personel & Puantaj"
        alt={`${bugunCalisan.length} kişi bugün çalıştı · son 7 gün`}
      />

      {/* kendi mesain */}
      {kullanici && (
        <div className="card" style={{ padding: 16, marginBottom: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <div className={'av ' + kullanici.rol} style={{ width: 44, height: 44, borderRadius: '50%', display: 'grid', placeItems: 'center', fontWeight: 700, background: 'var(--navy)', color: '#fff' }}>
              {kullanici.ad.charAt(0)}
            </div>
            <div style={{ flex: 1, minWidth: 160 }}>
              <b style={{ fontSize: 15 }}>{kullanici.ad}</b>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {benimAcik
                  ? `Mesai açık — ${benimAcik.giris}'den beri`
                  : benimBugun.length
                    ? 'Bugünkü mesai kapandı'
                    : 'Bugün mesai başlatılmadı'}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="label">Bugün</div>
              <b className="num" style={{ fontSize: 22, fontWeight: 800 }}>
                {benimSaat.toFixed(1)} sa
              </b>
            </div>
            {benimAcik ? (
              <button className="btn orange" onClick={mesaiBitir}>
                ⏹ Mesai Bitir
              </button>
            ) : (
              <button className="btn primary" onClick={mesaiBaslat}>
                ▶ Mesai Başlat
              </button>
            )}
          </div>
        </div>
      )}

      {!yetkili(kullanici, 'puantaj') ? (
        <div className="empty">
          <div className="big">🔒</div>
          <p>Puantaj tablosunu yalnızca müdür ve admin görebilir.</p>
        </div>
      ) : (
        <>
          <div className="card" style={{ overflowX: 'auto', marginBottom: 16 }}>
            <div className="secthead">
              <h3>Haftalık Puantaj</h3>
              <span className="tag">saat</span>
            </div>
            <table className="tbl punt">
              <thead>
                <tr>
                  <th>Personel</th>
                  {gunler.map((g) => (
                    <th key={g.toISOString()} className="c">
                      {gunAdi[g.getDay()]}
                      <div style={{ fontWeight: 400, opacity: 0.6 }}>{g.getDate()}</div>
                    </th>
                  ))}
                  <th className="c">Toplam</th>
                  {kullanici?.rol === 'admin' && <th className="r">Hakediş</th>}
                </tr>
              </thead>
              <tbody>
                {personel.map((k) => {
                  let toplam = 0
                  const hucreler = gunler.map((g) => {
                    const t = isoGun(g)
                    const kayitlar = mesailer.filter((m) => m.kullaniciId === k.id && m.tarih === t)
                    if (!kayitlar.length) return { tip: 'yok' as const, v: 0 }
                    if (kayitlar[0].izin) return { tip: 'izin' as const, v: 0 }
                    const s = kayitlar.reduce((a, m) => a + sure(m, simdiStr), 0)
                    toplam += s
                    return { tip: s > NORMAL ? ('over' as const) : ('ok' as const), v: s }
                  })
                  return (
                    <tr key={k.id}>
                      <td>
                        <b style={{ fontWeight: 600 }}>{k.ad}</b>
                        <div style={{ fontSize: 11.5, color: 'var(--text-faint)' }}>{k.gorev}</div>
                      </td>
                      {hucreler.map((h, i) => (
                        <td
                          key={i}
                          className={
                            'c ' +
                            (h.tip === 'yok' ? 'absent' : h.tip === 'izin' ? 'izin' : h.tip === 'over' ? 'over' : '')
                          }
                        >
                          {h.tip === 'yok' ? '—' : h.tip === 'izin' ? 'İzin' : h.v.toFixed(1)}
                        </td>
                      ))}
                      <td className="c tot num">{toplam.toFixed(1)}</td>
                      {kullanici?.rol === 'admin' && (
                        <td className="r num" style={{ fontWeight: 700 }}>
                          {TL(toplam * k.ucretSaat)}
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
            <div style={{ padding: '10px 16px', display: 'flex', gap: 16, fontSize: 11.5, color: 'var(--text-muted)', flexWrap: 'wrap' }}>
              <span>
                <i style={{ display: 'inline-block', width: 11, height: 11, borderRadius: 3, background: 'var(--orange-tint)', border: '1px solid var(--orange-light)', marginRight: 5, verticalAlign: -1 }} />
                Fazla mesai (8 sa üstü)
              </span>
              <span>
                <i style={{ display: 'inline-block', width: 11, height: 11, borderRadius: 3, background: 'var(--red-light)', marginRight: 5, verticalAlign: -1 }} />
                Gelmedi
              </span>
              <span>
                <i style={{ display: 'inline-block', width: 11, height: 11, borderRadius: 3, background: 'var(--neutral)', marginRight: 5, verticalAlign: -1 }} />
                İzinli
              </span>
            </div>
          </div>

          <div className="card">
            <div className="secthead">
              <h3>Bugün</h3>
            </div>
            <table className="tbl">
              <thead>
                <tr>
                  <th>Personel</th>
                  <th>Görev</th>
                  <th className="c">Giriş</th>
                  <th className="c">Çıkış</th>
                  <th className="c">Süre</th>
                  <th className="r">Durum</th>
                </tr>
              </thead>
              <tbody>
                {personel.map((k) => {
                  const kayit = mesailer.filter((m) => m.kullaniciId === k.id && m.tarih === BUGUN)
                  const izin = kayit[0]?.izin
                  const s = kayit.reduce((a, m) => a + sure(m, simdiStr), 0)
                  const acik = kayit.some((m) => !m.cikis && !m.izin)
                  return (
                    <tr key={k.id}>
                      <td style={{ fontWeight: 600 }}>{k.ad}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{k.gorev}</td>
                      <td className="c num">{izin ? '—' : (kayit[0]?.giris ?? '—')}</td>
                      <td className="c num">{izin ? '—' : (kayit[kayit.length - 1]?.cikis ?? '—')}</td>
                      <td className="c num" style={{ fontWeight: 700 }}>
                        {izin || !kayit.length ? '—' : s.toFixed(1) + ' sa'}
                      </td>
                      <td className="r">
                        {izin ? (
                          <span className="tag">İzinli</span>
                        ) : acik ? (
                          <span className="tag mint">● Çalışıyor</span>
                        ) : kayit.length ? (
                          <span className="tag">Çıkış yaptı</span>
                        ) : (
                          <span className="tag red">Gelmedi</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  )
}
