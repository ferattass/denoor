import { useState } from 'react'
import {
  BUGUN,
  HAFTALIK_CIRO,
  KULLANICILAR,
  MAGAZA_URUNLER,
  URUNLER,
  ayAdi,
  gunAdi,
  sonHafta,
} from '../../seed'
import { TL, bugunSatis, toplamCiro, useApp } from '../../store'
import { PageHead } from '../Shell'

const maliyetBul = (ad: string): number =>
  URUNLER.find((u) => u.ad === ad)?.maliyet ?? MAGAZA_URUNLER.find((u) => u.ad === ad)?.maliyet ?? 0

const GIDER_KALEM = ['Mal Alımı', 'Personel', 'Kira', 'Fatura', 'Vergi', 'Bakım', 'Diğer']

/** Admin paneli — hersef.md bölüm 10 */
export default function Panel({ ekran }: { ekran: string }) {
  const satislar = useApp((s) => s.satislar)
  const giderler = useApp((s) => s.giderler)
  const malzemeler = useApp((s) => s.malzemeler)
  const varyantlar = useApp((s) => s.varyantlar)
  const mesailer = useApp((s) => s.mesailer)
  const giderEkle = useApp((s) => s.giderEkle)
  const bildir = useApp((s) => s.bildir)

  const [gModal, setGModal] = useState(false)
  const [gKalem, setGKalem] = useState(GIDER_KALEM[0])
  const [gTutar, setGTutar] = useState('')
  const [gAcik, setGAcik] = useState('')

  /* --- hesaplar --- */
  const kafe = bugunSatis(satislar, 'kafe')
  const magaza = bugunSatis(satislar, 'magaza')
  const kafeCiro = toplamCiro(kafe)
  const magazaCiro = toplamCiro(magaza)
  const ciro = kafeCiro + magazaCiro
  const giderTop = giderler.reduce((t, g) => t + g.tutar, 0)
  const kar = ciro - giderTop

  const nakit = [...kafe, ...magaza].filter((s) => s.odeme === 'nakit').reduce((t, s) => t + s.toplam, 0)
  const kartT = [...kafe, ...magaza].filter((s) => s.odeme === 'kart').reduce((t, s) => t + s.toplam, 0)
  const diger = ciro - nakit - kartT

  const smm = [...kafe, ...magaza].reduce(
    (t, s) => t + s.satirlar.reduce((a, l) => a + maliyetBul(l.ad) * l.adet, 0),
    0,
  )
  const brut = ciro - smm

  const mutfakKritik = malzemeler.filter((m) => m.mevcut <= m.kritik)
  const magazaKritik = MAGAZA_URUNLER.map((u) => ({
    u,
    adet: varyantlar.filter((v) => v.urunId === u.id).reduce((t, v) => t + v.adet, 0),
  })).filter((x) => x.adet <= 6)

  const mutfakDeger = malzemeler.reduce((t, m) => t + m.mevcut * m.birimMaliyet, 0)
  const magazaDeger = MAGAZA_URUNLER.reduce(
    (t, u) => t + varyantlar.filter((v) => v.urunId === u.id).reduce((a, v) => a + v.adet, 0) * u.maliyet,
    0,
  )

  const hafta = HAFTALIK_CIRO.map((h, i) => (i === 6 ? { kafe: kafeCiro, magaza: magazaCiro } : h))
  const enYuksek = Math.max(...hafta.map((h) => h.kafe + h.magaza), 1)
  const gunler = sonHafta()

  const d = new Date()
  const tarihStr = `${d.getDate()} ${ayAdi[d.getMonth()]} ${d.getFullYear()} · ${gunAdi[d.getDay()]}`

  const calisan = KULLANICILAR.filter(
    (k) =>
      k.rol !== 'admin' &&
      mesailer.some((m) => m.kullaniciId === k.id && m.tarih === BUGUN && !m.izin && !m.cikis),
  )

  /* ================= ÖZET ================= */
  if (ekran === 'ozet')
    return (
      <>
        <PageHead
          baslik="Günlük Özet"
          alt={tarihStr}
          sag={
            <button className="btn orange" onClick={() => setGModal(true)}>
              ＋ Gider Ekle
            </button>
          }
        />

        <div className="statgrid" style={{ marginBottom: 14 }}>
          <div className="stat">
            <div className="label">Kafe</div>
            <b className="num">{TL(kafeCiro)}</b>
            <small>{kafe.length} adisyon</small>
          </div>
          <div className="stat">
            <div className="label">Mağaza</div>
            <b className="num">{TL(magazaCiro)}</b>
            <small>{magaza.length} satış</small>
          </div>
          <div className="stat hi">
            <div className="label">Toplam Ciro</div>
            <b className="num">{TL(ciro)}</b>
            <small>kafe + mağaza</small>
          </div>
          <div className="stat">
            <div className="label">Gider</div>
            <b className="num" style={{ color: 'var(--red)' }}>
              {TL(giderTop)}
            </b>
            <small>{giderler.length} kalem</small>
          </div>
          <div className={'stat ' + (kar >= 0 ? 'good' : '')}>
            <div className="label">Kâr</div>
            <b className="num">{TL(kar)}</b>
            <small>gelir − gider</small>
          </div>
        </div>

        <div className="splitrow" style={{ marginBottom: 14 }}>
          <div className="card">
            <div className="secthead">
              <h3>Haftalık Ciro</h3>
              <span className="tag">kafe + mağaza</span>
            </div>
            <div style={{ padding: '12px 16px 16px' }}>
              <div className="bars" style={{ height: 152 }}>
                {hafta.map((h, i) => (
                  <div className="b" key={i}>
                    <div
                      className="fill alt"
                      style={{ height: `${(h.magaza / enYuksek) * 100}%`, borderRadius: 0 }}
                      title={`Mağaza ${TL(h.magaza)}`}
                    />
                    <div
                      className="fill"
                      style={{ height: `${(h.kafe / enYuksek) * 100}%`, borderRadius: 0, marginTop: -1 }}
                      title={`Kafe ${TL(h.kafe)}`}
                    />
                    <small>{gunAdi[gunler[i].getDay()]}</small>
                  </div>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 16, marginTop: 12, fontSize: 11.5, color: 'var(--text-muted)' }}>
                <span>
                  <i style={{ display: 'inline-block', width: 11, height: 11, borderRadius: 3, background: 'var(--orange)', marginRight: 5, verticalAlign: -1 }} />
                  Kafe
                </span>
                <span>
                  <i style={{ display: 'inline-block', width: 11, height: 11, borderRadius: 3, background: 'var(--navy)', marginRight: 5, verticalAlign: -1 }} />
                  Mağaza
                </span>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="secthead">
              <h3>Kasa</h3>
            </div>
            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                { ad: '💵 Nakit', v: nakit, c: 'var(--green-mid)' },
                { ad: '💳 Kart', v: kartT, c: 'var(--navy)' },
                { ad: '📄 Diğer', v: diger, c: 'var(--orange)' },
              ].map((x) => (
                <div key={x.ad}>
                  <div style={{ display: 'flex', marginBottom: 5 }}>
                    <span style={{ fontSize: 13.5, fontWeight: 600 }}>{x.ad}</span>
                    <span className="num" style={{ marginLeft: 'auto', fontWeight: 700 }}>
                      {TL(x.v)}
                    </span>
                  </div>
                  <div style={{ height: 6, background: 'var(--neutral)', borderRadius: 4 }}>
                    <div style={{ width: `${ciro ? (x.v / ciro) * 100 : 0}%`, height: '100%', background: x.c, borderRadius: 4 }} />
                  </div>
                </div>
              ))}
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12, display: 'flex' }}>
                <span style={{ fontSize: 13, fontWeight: 700 }}>Kasada olması gereken nakit</span>
                <span className="num" style={{ marginLeft: 'auto', fontWeight: 800, fontSize: 16 }}>
                  {TL(nakit)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="splitrow">
          <div className="card">
            <div className="secthead">
              <h3>⚠ Kritik Stok</h3>
              <span className="tag red">{mutfakKritik.length + magazaKritik.length}</span>
            </div>
            <div>
              {mutfakKritik.map((m) => (
                <div className="critrow" key={m.id}>
                  <span style={{ fontSize: 17 }}>{m.emoji}</span>
                  <div className="nm">
                    {m.ad}
                    <small>Mutfak · alt sınır {m.kritik} {m.birim}</small>
                  </div>
                  <span className="val num">
                    {m.mevcut} {m.birim}
                  </span>
                </div>
              ))}
              {magazaKritik.map((x) => (
                <div className="critrow" key={x.u.id}>
                  <span style={{ fontSize: 17 }}>{x.u.emoji}</span>
                  <div className="nm">
                    {x.u.ad}
                    <small>Mağaza · {x.u.kod}</small>
                  </div>
                  <span className="val num">{x.adet} adet</span>
                </div>
              ))}
              {!mutfakKritik.length && !magazaKritik.length && (
                <div className="empty">
                  <p>Kritik stok yok</p>
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="secthead">
              <h3>Bugün Çalışanlar</h3>
              <span className="tag mint">{calisan.length} kişi</span>
            </div>
            <table className="tbl">
              <tbody>
                {KULLANICILAR.filter((k) => k.rol !== 'admin').map((k) => {
                  const kayit = mesailer.filter((m) => m.kullaniciId === k.id && m.tarih === BUGUN)
                  const bugunku = kayit[kayit.length - 1]
                  return (
                    <tr key={k.id}>
                      <td style={{ fontWeight: 600 }}>{k.ad}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{k.gorev}</td>
                      <td className="r">
                        {bugunku?.izin ? (
                          <span className="tag">İzinli</span>
                        ) : bugunku && !bugunku.cikis ? (
                          <span className="tag mint">● {bugunku.giris}'den beri</span>
                        ) : (
                          <span className="tag">Mesai kapalı</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {gModal && (
          <div className="overlay" onClick={() => setGModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="mhead">
                <h3>Gider Ekle</h3>
                <button className="iconbtn" onClick={() => setGModal(false)}>
                  ✕
                </button>
              </div>
              <div className="mbody">
                <div>
                  <div className="label" style={{ marginBottom: 8 }}>
                    Kalem
                  </div>
                  <div className="quickrow">
                    {GIDER_KALEM.map((k) => (
                      <button
                        key={k}
                        className={'chip' + (gKalem === k ? ' on' : '')}
                        onClick={() => setGKalem(k)}
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="field">
                  <label>Tutar (₺)</label>
                  <input type="number" autoFocus value={gTutar} onChange={(e) => setGTutar(e.target.value)} />
                </div>
                <div className="field">
                  <label>Açıklama</label>
                  <input value={gAcik} onChange={(e) => setGAcik(e.target.value)} placeholder="ör. Hal alımı" />
                </div>
                <button
                  className="btn dark big wide"
                  disabled={!Number(gTutar)}
                  onClick={() => {
                    giderEkle(gKalem, Number(gTutar), gAcik || gKalem)
                    setGModal(false)
                    setGTutar('')
                    setGAcik('')
                  }}
                >
                  Kaydet
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    )

  /* ================= GELİR ================= */
  if (ekran === 'gelir') {
    const hepsi = [...kafe, ...magaza].sort((a, b) => (a.saat < b.saat ? 1 : -1))
    return (
      <>
        <PageHead baslik="Gelir" alt={tarihStr} />
        <div className="statgrid" style={{ marginBottom: 16 }}>
          <div className="stat">
            <div className="label">Kafe Cirosu</div>
            <b className="num">{TL(kafeCiro)}</b>
            <small>%{ciro ? ((kafeCiro / ciro) * 100).toFixed(0) : 0} pay</small>
          </div>
          <div className="stat">
            <div className="label">Mağaza Cirosu</div>
            <b className="num">{TL(magazaCiro)}</b>
            <small>%{ciro ? ((magazaCiro / ciro) * 100).toFixed(0) : 0} pay</small>
          </div>
          <div className="stat hi">
            <div className="label">Toplam</div>
            <b className="num">{TL(ciro)}</b>
            <small>{hepsi.length} işlem</small>
          </div>
        </div>
        <div className="card">
          <div className="secthead">
            <h3>Bugünün Tüm Satışları</h3>
          </div>
          <table className="tbl">
            <thead>
              <tr>
                <th>Fiş</th>
                <th>Saat</th>
                <th>Yer</th>
                <th>Kasiyer</th>
                <th>Ödeme</th>
                <th className="r">Tutar</th>
              </tr>
            </thead>
            <tbody>
              {hepsi.map((s) => (
                <tr key={s.id}>
                  <td className="num" style={{ fontWeight: 600 }}>
                    {s.no}
                  </td>
                  <td className="num">{s.saat}</td>
                  <td>
                    <span className={'tag ' + (s.tip === 'kafe' ? 'orange' : 'dark')}>
                      {s.tip === 'kafe' ? 'Kafe' : 'Mağaza'}
                    </span>
                    {s.masa && <span style={{ marginLeft: 7, color: 'var(--text-muted)' }}>{s.masa}</span>}
                  </td>
                  <td>{s.kasiyer}</td>
                  <td style={{ color: 'var(--text-muted)' }}>{s.odeme}</td>
                  <td className="r num" style={{ fontWeight: 700 }}>
                    {TL(s.toplam)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    )
  }

  /* ================= GİDER ================= */
  if (ekran === 'gider')
    return (
      <>
        <PageHead
          baslik="Gider"
          alt={tarihStr}
          sag={
            <button className="btn orange" onClick={() => setGModal(true)}>
              ＋ Gider Ekle
            </button>
          }
        />
        <div className="statgrid" style={{ marginBottom: 16 }}>
          <div className="stat">
            <div className="label">Bugünkü Gider</div>
            <b className="num" style={{ color: 'var(--red)' }}>
              {TL(giderTop)}
            </b>
            <small>{giderler.length} kalem</small>
          </div>
          <div className="stat">
            <div className="label">Satılan Malın Maliyeti</div>
            <b className="num">{TL(smm)}</b>
            <small>bugün satılan ürünler</small>
          </div>
        </div>
        <div className="card">
          <div className="secthead">
            <h3>Gider Kalemleri</h3>
          </div>
          <table className="tbl">
            <thead>
              <tr>
                <th>Kalem</th>
                <th>Açıklama</th>
                <th className="r">Tutar</th>
              </tr>
            </thead>
            <tbody>
              {giderler.map((g) => (
                <tr key={g.id}>
                  <td>
                    <span className="tag">{g.kalem}</span>
                  </td>
                  <td>{g.aciklama}</td>
                  <td className="r num" style={{ fontWeight: 700, color: 'var(--red)' }}>
                    -{TL(g.tutar)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {gModal && (
          <div className="overlay" onClick={() => setGModal(false)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="mhead">
                <h3>Gider Ekle</h3>
                <button className="iconbtn" onClick={() => setGModal(false)}>
                  ✕
                </button>
              </div>
              <div className="mbody">
                <div className="quickrow">
                  {GIDER_KALEM.map((k) => (
                    <button key={k} className={'chip' + (gKalem === k ? ' on' : '')} onClick={() => setGKalem(k)}>
                      {k}
                    </button>
                  ))}
                </div>
                <div className="field">
                  <label>Tutar (₺)</label>
                  <input type="number" autoFocus value={gTutar} onChange={(e) => setGTutar(e.target.value)} />
                </div>
                <div className="field">
                  <label>Açıklama</label>
                  <input value={gAcik} onChange={(e) => setGAcik(e.target.value)} />
                </div>
                <button
                  className="btn dark big wide"
                  disabled={!Number(gTutar)}
                  onClick={() => {
                    giderEkle(gKalem, Number(gTutar), gAcik || gKalem)
                    setGModal(false)
                    setGTutar('')
                    setGAcik('')
                  }}
                >
                  Kaydet
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    )

  /* ================= KÂR / ZARAR ================= */
  if (ekran === 'kar')
    return (
      <>
        <PageHead baslik="Kâr / Zarar" alt={tarihStr} />
        <div className="statgrid" style={{ marginBottom: 16 }}>
          <div className="stat">
            <div className="label">Ciro</div>
            <b className="num">{TL(ciro)}</b>
          </div>
          <div className="stat">
            <div className="label">Satılan Malın Maliyeti</div>
            <b className="num">{TL(smm)}</b>
          </div>
          <div className="stat good">
            <div className="label">Brüt Kâr</div>
            <b className="num">{TL(brut)}</b>
            <small>%{ciro ? ((brut / ciro) * 100).toFixed(0) : 0} marj</small>
          </div>
          <div className="stat hi">
            <div className="label">Net Kâr</div>
            <b className="num">{TL(kar)}</b>
            <small>gider düşülmüş</small>
          </div>
        </div>

        <div className="card">
          <div className="secthead">
            <h3>Ürün Bazında Marj</h3>
            <span className="tag">bugün satılanlar</span>
          </div>
          <table className="tbl">
            <thead>
              <tr>
                <th>Ürün</th>
                <th className="c">Adet</th>
                <th className="r">Satış</th>
                <th className="r">Maliyet</th>
                <th className="r">Kâr</th>
                <th className="r">Marj</th>
              </tr>
            </thead>
            <tbody>
              {(() => {
                const m = new Map<string, { adet: number; satis: number; mal: number }>()
                for (const s of [...kafe, ...magaza])
                  for (const l of s.satirlar) {
                    const v = m.get(l.ad) ?? { adet: 0, satis: 0, mal: 0 }
                    v.adet += l.adet
                    v.satis += l.fiyat * l.adet
                    v.mal += maliyetBul(l.ad) * l.adet
                    m.set(l.ad, v)
                  }
                return [...m.entries()]
                  .sort((a, b) => b[1].satis - a[1].satis)
                  .map(([ad, v]) => {
                    const k = v.satis - v.mal
                    return (
                      <tr key={ad}>
                        <td style={{ fontWeight: 600 }}>{ad}</td>
                        <td className="c num">{v.adet}</td>
                        <td className="r num">{TL(v.satis)}</td>
                        <td className="r num" style={{ color: 'var(--text-muted)' }}>
                          {TL(v.mal)}
                        </td>
                        <td className="r num" style={{ fontWeight: 700, color: 'var(--green-mid)' }}>
                          {TL(k)}
                        </td>
                        <td className="r num">%{v.satis ? ((k / v.satis) * 100).toFixed(0) : 0}</td>
                      </tr>
                    )
                  })
              })()}
            </tbody>
          </table>
        </div>
      </>
    )

  /* ================= STOK DEĞERİ ================= */
  if (ekran === 'stokdeger')
    return (
      <>
        <PageHead baslik="Stok Değeri" alt="Elde kalan malın parasal karşılığı" />
        <div className="statgrid" style={{ marginBottom: 16 }}>
          <div className="stat">
            <div className="label">Mutfak</div>
            <b className="num">{TL(mutfakDeger)}</b>
            <small>{malzemeler.length} kalem</small>
          </div>
          <div className="stat">
            <div className="label">Mağaza</div>
            <b className="num">{TL(magazaDeger)}</b>
            <small>{varyantlar.reduce((t, v) => t + v.adet, 0)} parça</small>
          </div>
          <div className="stat hi">
            <div className="label">Toplam Bağlanmış Para</div>
            <b className="num">{TL(mutfakDeger + magazaDeger)}</b>
          </div>
        </div>
        <div className="splitrow">
          <div className="card">
            <div className="secthead">
              <h3>Mutfak Stoğu</h3>
            </div>
            <div style={{ maxHeight: 420, overflowY: 'auto' }}>
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Malzeme</th>
                    <th className="c">Mevcut</th>
                    <th className="r">Değer</th>
                  </tr>
                </thead>
                <tbody>
                  {malzemeler.map((m) => (
                    <tr key={m.id}>
                      <td>
                        {m.emoji} <b style={{ fontWeight: 600 }}>{m.ad}</b>
                      </td>
                      <td
                        className="c num"
                        style={m.mevcut <= m.kritik ? { color: 'var(--red)', fontWeight: 700 } : undefined}
                      >
                        {m.mevcut} {m.birim}
                      </td>
                      <td className="r num">{TL(m.mevcut * m.birimMaliyet)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="card">
            <div className="secthead">
              <h3>Mağaza Stoğu</h3>
            </div>
            <div style={{ maxHeight: 420, overflowY: 'auto' }}>
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Model</th>
                    <th className="c">Adet</th>
                    <th className="r">Değer</th>
                  </tr>
                </thead>
                <tbody>
                  {MAGAZA_URUNLER.map((u) => {
                    const a = varyantlar.filter((v) => v.urunId === u.id).reduce((t, v) => t + v.adet, 0)
                    return (
                      <tr key={u.id}>
                        <td>
                          {u.emoji} <b style={{ fontWeight: 600 }}>{u.ad}</b>
                        </td>
                        <td className="c num">{a}</td>
                        <td className="r num">{TL(a * u.maliyet)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </>
    )

  /* ================= KULLANICILAR ================= */
  if (ekran === 'kullanicilar')
    return (
      <>
        <PageHead
          baslik="Kullanıcı Yönetimi"
          alt="Rol, yetki ve PIN"
          sag={
            <button className="btn orange" onClick={() => bildir('Kullanıcı ekleme — demo')}>
              ＋ Personel Ekle
            </button>
          }
        />
        <div className="card">
          <table className="tbl">
            <thead>
              <tr>
                <th>Personel</th>
                <th>Rol</th>
                <th>Görev / İstasyon</th>
                <th className="c">PIN</th>
                <th className="r">Saatlik Ücret</th>
                <th className="c">Kart No</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {KULLANICILAR.map((k) => (
                <tr key={k.id}>
                  <td style={{ fontWeight: 600 }}>{k.ad}</td>
                  <td>
                    <span className={'tag ' + (k.rol === 'admin' ? 'dark' : k.rol === 'mudur' ? 'orange' : 'mint')}>
                      {k.rol === 'admin' ? 'Admin' : k.rol === 'mudur' ? 'Müdür' : 'Personel'}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-muted)' }}>
                    {k.gorev}
                    <div style={{ fontSize: 11.5, color: 'var(--text-faint)' }}>{k.istasyon}</div>
                  </td>
                  <td className="c num">••••</td>
                  <td className="r num">{k.ucretSaat ? TL(k.ucretSaat) : '—'}</td>
                  <td className="c" style={{ color: 'var(--text-faint)' }}>
                    {k.kartNo ?? 'tanımsız'}
                  </td>
                  <td className="r">
                    <button className="tag" onClick={() => bildir('PIN sıfırlandı', 'ok')}>
                      PIN sıfırla
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card" style={{ marginTop: 14, padding: 16 }}>
          <div className="label" style={{ marginBottom: 8 }}>
            Kart Sistemi
          </div>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>
            Kart okuyucu geldiğinde personel kartını okutarak giriş-çıkış yapacak, puantaj kendiliğinden
            dolacak. Sistemde <b>kart no</b> alanı ve dışarıdan kayıt kabul edecek uç şimdiden hazır —
            ustaların arayüzü bu panele bağlanabilecek.
          </p>
        </div>
      </>
    )

  /* ================= AYARLAR ================= */
  return (
    <>
      <PageHead baslik="Ayarlar" alt="İşletme, KDV, fiş, yazıcı" />
      <div className="splitrow">
        <div className="card" style={{ padding: 18 }}>
          <div className="label" style={{ marginBottom: 14 }}>
            İşletme
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field">
              <label>İşletme adı</label>
              <input defaultValue="DENOOR" />
            </div>
            <div className="field">
              <label>Adres</label>
              <input defaultValue="Cumhuriyet Cad. No:14" />
            </div>
            <div className="field">
              <label>Telefon</label>
              <input defaultValue="0212 000 00 00" />
            </div>
            <div className="field">
              <label>KDV oranı (%)</label>
              <input defaultValue="8" type="number" />
            </div>
          </div>
        </div>
        <div className="card" style={{ padding: 18 }}>
          <div className="label" style={{ marginBottom: 14 }}>
            Cihaz & Yazıcı
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field">
              <label>Fiş genişliği</label>
              <select defaultValue="80">
                <option value="58">58 mm</option>
                <option value="80">80 mm</option>
              </select>
            </div>
            <div className="field">
              <label>Fiş alt yazısı</label>
              <input defaultValue="Teşekkür ederiz" />
            </div>
            <div className="field">
              <label>Dil</label>
              <select defaultValue="tr">
                <option value="tr">Türkçe</option>
                <option value="ar">العربية</option>
              </select>
            </div>
            <button className="btn dark wide" onClick={() => bildir('Ayarlar kaydedildi', 'ok')}>
              Kaydet
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
