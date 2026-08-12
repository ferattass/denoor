import { useEffect } from 'react'
import { KULLANICI_LISTE, useApp, yetkili } from './store'
import type { Cihaz } from './types'
import Login from './components/Login'
import { PageHead, Sidebar, StatusBar, Toast, TopBar, type NavGrup } from './components/Shell'
import TablePlan from './components/cafe/TablePlan'
import Pos from './components/cafe/Pos'
import Receipt from './components/cafe/Receipt'
import DayEnd from './components/cafe/DayEnd'
import Kitchen from './components/kitchen/Kitchen'
import StoreSale from './components/store/StoreSale'
import StoreStock from './components/store/StoreStock'
import Returns from './components/store/Returns'
import Timesheet from './components/staff/Timesheet'
import Panel from './components/admin/Panel'

const CIHAZLAR: { id: Cihaz; ad: string; ic: string }[] = [
  { id: 'kasa', ad: 'Kafe Kasası', ic: '🖥' },
  { id: 'magaza', ad: 'Mağaza Kasası', ic: '🏬' },
  { id: 'ipad', ad: 'Garson iPad', ic: '📱' },
  { id: 'mutfak', ad: 'Mutfak Telefonu', ic: '📞' },
  { id: 'panel', ad: 'Admin Paneli', ic: '📊' },
]

/* ---------- demo çubuğu ---------- */
function DemoBar() {
  const cihaz = useApp((s) => s.cihaz)
  const setCihaz = useApp((s) => s.setCihaz)
  const kullanici = useApp((s) => s.kullanici)
  const girisYap = useApp((s) => s.girisYap)
  const cikisYap = useApp((s) => s.cikisYap)

  const roller = KULLANICI_LISTE.filter((k) =>
    ['u1', 'u2', cihaz === 'mutfak' ? 'u4' : cihaz === 'magaza' ? 'u5' : 'u3'].includes(k.id),
  )

  return (
    <div className="demobar">
      <span className="brand">DENOOR DEMO</span>
      <div className="sep" />
      <div className="grp">
        <span>Cihaz</span>
        {CIHAZLAR.map((c) => (
          <button
            key={c.id}
            className={'dchip' + (cihaz === c.id ? ' on' : '')}
            onClick={() => setCihaz(c.id)}
          >
            {c.ic} {c.ad}
          </button>
        ))}
      </div>
      <div className="sep" />
      <div className="grp">
        <span>Rol</span>
        {roller.map((k) => (
          <button
            key={k.id}
            className={'dchip role' + (kullanici?.id === k.id ? ' on' : '')}
            onClick={() => girisYap(k)}
          >
            {k.rol === 'admin' ? 'Admin' : k.rol === 'mudur' ? 'Müdür' : 'Personel'} · {k.ad.split(' ')[0]}
          </button>
        ))}
        {kullanici && (
          <button className="dchip" onClick={cikisYap}>
            Çıkış
          </button>
        )}
      </div>
      <span className="hint">Rolü değiştir → menü ve yetkiler değişir</span>
    </div>
  )
}

/* ---------- menü tanımları ---------- */
function menu(cihaz: Cihaz, kullanici: ReturnType<typeof useApp.getState>['kullanici']): NavGrup[] {
  if (cihaz === 'kasa') {
    const g: NavGrup[] = [
      {
        baslik: 'Kafe Modülü',
        items: [
          { id: 'masalar', ad: 'Masa Planı', ico: '▦' },
          { id: 'adisyon', ad: 'Adisyon', ico: '🧾' },
          { id: 'hizli', ad: 'Hızlı Satış', ico: '⚡' },
        ],
      },
      {
        baslik: 'Mutfak',
        items: [{ id: 'mutfakstok', ad: 'Mutfak Stoğu', ico: '🥘' }],
      },
    ]
    if (yetkili(kullanici, 'mesai') || yetkili(kullanici, 'puantaj'))
      g.push({ baslik: 'Personel', items: [{ id: 'puantaj', ad: 'Puantaj', ico: '⏱' }] })
    return g
  }
  if (cihaz === 'magaza')
    return [
      {
        baslik: 'Mağaza Modülü',
        items: [
          { id: 'satis', ad: 'Satış', ico: '🛍' },
          { id: 'stok', ad: 'Stok', ico: '📦' },
          { id: 'iade', ad: 'İade / Değişim', ico: '↩' },
        ],
      },
      { baslik: 'Personel', items: [{ id: 'puantaj', ad: 'Puantaj', ico: '⏱' }] },
    ]
  if (cihaz === 'ipad')
    return [
      {
        baslik: 'Garson',
        items: [
          { id: 'masalar', ad: 'Masa Planı', ico: '▦' },
          { id: 'adisyon', ad: 'Adisyon', ico: '🧾' },
          { id: 'puantaj', ad: 'Mesaim', ico: '⏱' },
        ],
      },
    ]
  return [
    {
      baslik: 'Yönetim',
      items: [
        { id: 'ozet', ad: 'Günlük Özet', ico: '◎' },
        { id: 'gelir', ad: 'Gelir', ico: '↗' },
        { id: 'gider', ad: 'Gider', ico: '↘' },
        { id: 'kar', ad: 'Kâr / Zarar', ico: '⚖' },
        { id: 'stokdeger', ad: 'Stok Değeri', ico: '📦' },
      ],
    },
    {
      baslik: 'Personel & Sistem',
      items: [
        { id: 'puantaj', ad: 'Puantaj', ico: '⏱' },
        { id: 'kullanicilar', ad: 'Kullanıcılar', ico: '👥' },
        { id: 'ayarlar', ad: 'Ayarlar', ico: '⚙' },
      ],
    },
  ]
}

/* ---------- içerik yönlendirmesi ---------- */
function Icerik() {
  const cihaz = useApp((s) => s.cihaz)
  const ekran = useApp((s) => s.ekran)
  const kullanici = useApp((s) => s.kullanici)

  if (cihaz === 'panel') {
    if (ekran === 'puantaj') return <Timesheet />
    if (ekran === 'gunsonu') return <DayEnd tip="kafe" />
    return <Panel ekran={ekran} />
  }

  if (cihaz === 'magaza') {
    switch (ekran) {
      case 'satis':
        return <StoreSale />
      case 'stok':
        return <StoreStock />
      case 'iade':
        return <Returns />
      case 'puantaj':
        return <Timesheet />
      case 'gunsonu':
        return <DayEnd tip="magaza" />
      default:
        return <StoreSale />
    }
  }

  // kasa + ipad
  switch (ekran) {
    case 'masalar':
      return <TablePlan />
    case 'adisyon':
    case 'hizli':
      return <Pos />
    case 'mutfakstok':
      return <MutfakMasaustu />
    case 'puantaj':
      return <Timesheet />
    case 'gunsonu':
      return yetkili(kullanici, 'rapor') ? (
        <DayEnd tip="kafe" />
      ) : (
        <div className="empty">
          <div className="big">🔒</div>
          <p>Gün sonu raporunu yalnızca müdür ve admin görebilir.</p>
        </div>
      )
    default:
      return <TablePlan />
  }
}

/** Kasadan bakınca mutfak stoğu — telefon ekranının masaüstü hâli */
function MutfakMasaustu() {
  const malzemeler = useApp((s) => s.malzemeler)
  const gecmis = useApp((s) => s.stokGecmis)
  const kritik = malzemeler.filter((m) => m.mevcut <= m.kritik)
  return (
    <>
      <PageHead
        baslik="Mutfak Stoğu"
        alt={`${malzemeler.length} kalem · ${kritik.length} kritik`}
        sag={<span className="tag">Düşüm mutfaktaki telefondan yapılır</span>}
      />
      {kritik.length > 0 && (
        <div className="card" style={{ marginBottom: 14, borderColor: '#fca5a5', background: '#fff7f7' }}>
          <div className="secthead" style={{ borderColor: '#fca5a5' }}>
            <h3 style={{ color: 'var(--red)' }}>⚠ Alınacaklar Listesi</h3>
            <span className="tag red">{kritik.length}</span>
          </div>
          {kritik.map((m) => (
            <div className="critrow" key={m.id}>
              <span style={{ fontSize: 17 }}>{m.emoji}</span>
              <div className="nm">
                {m.ad}
                <small>alt sınır {m.kritik} {m.birim}</small>
              </div>
              <span className="val num">
                {m.mevcut} {m.birim}
              </span>
            </div>
          ))}
        </div>
      )}
      <div className="splitrow">
        <div className="card">
          <div className="secthead">
            <h3>Elde Kalan</h3>
          </div>
          <div style={{ maxHeight: 460, overflowY: 'auto' }}>
            <table className="tbl">
              <thead>
                <tr>
                  <th>Malzeme</th>
                  <th className="c">Mevcut</th>
                  <th className="c">Kritik</th>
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
                      style={m.mevcut <= m.kritik ? { color: 'var(--red)', fontWeight: 700 } : { fontWeight: 600 }}
                    >
                      {m.mevcut} {m.birim}
                    </td>
                    <td className="c num" style={{ color: 'var(--text-faint)' }}>
                      {m.kritik}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="card">
          <div className="secthead">
            <h3>Son Hareketler</h3>
          </div>
          <table className="tbl">
            <thead>
              <tr>
                <th>Saat</th>
                <th>Malzeme</th>
                <th>Kim</th>
                <th className="r">Miktar</th>
              </tr>
            </thead>
            <tbody>
              {gecmis.slice(0, 14).map((h) => (
                <tr key={h.id}>
                  <td className="num">{h.saat}</td>
                  <td>
                    <b style={{ fontWeight: 600 }}>{h.ad}</b>
                    {h.sebep && (
                      <div style={{ fontSize: 11.5, color: 'var(--text-faint)' }}>{h.sebep}</div>
                    )}
                  </td>
                  <td style={{ color: 'var(--text-muted)' }}>{h.kullanici.split(' ')[0]}</td>
                  <td
                    className="r num"
                    style={{
                      fontWeight: 700,
                      color: h.tip === 'giris' ? 'var(--green-mid)' : h.tip === 'fire' ? 'var(--red)' : 'var(--text)',
                    }}
                  >
                    {h.tip === 'giris' ? '+' : '−'}
                    {h.miktar} {h.birim}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

/* ---------- uygulama ---------- */
export default function App() {
  const cihaz = useApp((s) => s.cihaz)
  const kullanici = useApp((s) => s.kullanici)
  const ekran = useApp((s) => s.ekran)
  const seciliMasaId = useApp((s) => s.seciliMasaId)
  const masaSec = useApp((s) => s.masaSec)

  // Hızlı satış / paket servis — masasız adisyon
  useEffect(() => {
    if (ekran === 'hizli' && seciliMasaId !== 'paket') masaSec('paket')
  }, [ekran, seciliMasaId, masaSec])

  const sinif = cihaz === 'mutfak' ? 'phone' : cihaz === 'ipad' ? 'tablet' : ''

  return (
    <>
      <DemoBar />
      <div className="stage">
        <div className={'device ' + sinif}>
          {!kullanici ? (
            <Login dar={cihaz === 'mutfak'} />
          ) : cihaz === 'mutfak' ? (
            <Kitchen />
          ) : (
            <>
              <TopBar />
              <div className="body">
                <Sidebar
                  gruplar={menu(cihaz, kullanici)}
                  altButon={
                    // Gün sonu raporunu sadece müdür ve admin görür
                    cihaz === 'ipad' || !yetkili(kullanici, 'rapor')
                      ? undefined
                      : { ad: cihaz === 'panel' ? 'Rapor Al' : 'Gün Sonu Raporu', id: 'gunsonu' }
                  }
                />
                <div className="main">
                  <div className="content">
                    <Icerik />
                  </div>
                  <StatusBar />
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      <Receipt />
      <Toast />
    </>
  )
}
