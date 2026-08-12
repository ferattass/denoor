import { useState } from 'react'
import { TL, useApp, yetkili } from '../../store'
import type { Malzeme, StokHareket } from '../../types'

type Sekme = 'dus' | 'stok' | 'giris' | 'fire'

const HIZLI: Record<string, number[]> = {
  kg: [0.5, 1, 2, 5],
  lt: [0.5, 1, 2, 5],
  adet: [1, 2, 5, 10],
  paket: [1, 2, 3, 5],
}

const FIRE_SEBEP = ['Kırıldı', 'Döküldü', 'Bozuldu', 'SKT geçti', 'Deneme']

/** Mutfak stok ekranı — telefon için. hersef.md bölüm 7 */
export default function Kitchen() {
  const malzemeler = useApp((s) => s.malzemeler)
  const gecmis = useApp((s) => s.stokGecmis)
  const stokHareket = useApp((s) => s.stokHareket)
  const kullanici = useApp((s) => s.kullanici)
  const cikisYap = useApp((s) => s.cikisYap)
  const mesaiBaslat = useApp((s) => s.mesaiBaslat)

  const [sekme, setSekme] = useState<Sekme>('dus')
  const [ara, setAra] = useState('')
  const [secili, setSecili] = useState<Malzeme | null>(null)
  const [miktar, setMiktar] = useState<number | null>(null)
  const [serbest, setSerbest] = useState('')
  const [sebep, setSebep] = useState(FIRE_SEBEP[0])

  const kritikler = malzemeler.filter((m) => m.mevcut <= m.kritik)
  const q = ara.trim().toLocaleLowerCase('tr')
  const liste = malzemeler.filter((m) => !q || m.ad.toLocaleLowerCase('tr').includes(q))
  const bugunku = gecmis.slice(0, 12)

  const secilenMiktar = miktar ?? (Number(serbest) || 0)

  function uygula(tip: StokHareket['tip']) {
    if (!secili || secilenMiktar <= 0) return
    stokHareket(secili.id, tip, secilenMiktar, tip === 'fire' ? sebep : undefined)
    setSecili(null)
    setMiktar(null)
    setSerbest('')
    setAra('')
  }

  const sekmeler: { id: Sekme; ad: string; gizli?: boolean }[] = [
    { id: 'dus', ad: 'Kullandım' },
    { id: 'stok', ad: 'Elde Kalan' },
    { id: 'giris', ad: 'Mal Kabul', gizli: !yetkili(kullanici, 'mal-kabul') },
    { id: 'fire', ad: 'Fire' },
  ]

  return (
    <div className="kitchen">
      {/* üst */}
      <div className="ktop">
        <div style={{ flex: 1 }}>
          <b>Mutfak Stoğu</b>
          <small>{kullanici?.ad}</small>
        </div>
        {kritikler.length > 0 && <span className="tag red">⚠ {kritikler.length}</span>}
        <button className="iconbtn" onClick={mesaiBaslat} title="Mesai başlat">
          ⏱
        </button>
        <button className="iconbtn" onClick={cikisYap} title="Çıkış">
          ⏻
        </button>
      </div>

      {/* sekmeler */}
      <div className="ktabs">
        {sekmeler
          .filter((s) => !s.gizli)
          .map((s) => (
            <button
              key={s.id}
              className={sekme === s.id ? 'on' : ''}
              onClick={() => {
                setSekme(s.id)
                setSecili(null)
                setMiktar(null)
                setSerbest('')
              }}
            >
              {s.ad}
            </button>
          ))}
      </div>

      <div className="kbody">
        {/* ---------- ELDE KALAN ---------- */}
        {sekme === 'stok' && (
          <>
            {kritikler.length > 0 && (
              <div className="card" style={{ padding: '11px 13px', borderColor: '#fca5a5', background: '#fff7f7' }}>
                <div className="label" style={{ color: 'var(--red)', marginBottom: 4 }}>
                  Alınacaklar Listesi
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                  {kritikler.map((m) => m.ad).join(' · ')}
                </div>
              </div>
            )}
            <div className="search" style={{ height: 42 }}>
              <span>🔍</span>
              <input placeholder="Malzeme ara" value={ara} onChange={(e) => setAra(e.target.value)} />
            </div>
            {liste.map((m) => (
              <div key={m.id} className={'matrow' + (m.mevcut <= m.kritik ? ' crit' : '')}>
                <span className="ic">{m.emoji}</span>
                <div className="nm">
                  <b>{m.ad}</b>
                  <small>
                    kritik: {m.kritik} {m.birim} · {TL(m.birimMaliyet)}/{m.birim}
                  </small>
                </div>
                <span className="amt num">
                  {m.mevcut} {m.birim}
                </span>
              </div>
            ))}
          </>
        )}

        {/* ---------- KULLANDIM / MAL KABUL / FİRE ---------- */}
        {sekme !== 'stok' && (
          <>
            {!secili ? (
              <>
                <div className="search" style={{ height: 44 }}>
                  <span>🔍</span>
                  <input
                    autoFocus
                    placeholder="Malzeme ara"
                    value={ara}
                    onChange={(e) => setAra(e.target.value)}
                  />
                </div>

                {!q && (
                  <>
                    <div className="label">Sık Kullanılanlar</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      {malzemeler.slice(0, 6).map((m) => (
                        <button
                          key={m.id}
                          className="matrow"
                          style={{ padding: '11px 12px' }}
                          onClick={() => setSecili(m)}
                        >
                          <span className="ic" style={{ width: 32, height: 32, fontSize: 15 }}>
                            {m.emoji}
                          </span>
                          <div className="nm">
                            <b style={{ fontSize: 13 }}>{m.ad}</b>
                            <small className="num">
                              {m.mevcut} {m.birim}
                            </small>
                          </div>
                        </button>
                      ))}
                    </div>
                    <div className="label" style={{ marginTop: 6 }}>
                      Tümü
                    </div>
                  </>
                )}

                {liste.map((m) => (
                  <button
                    key={m.id}
                    className={'matrow' + (m.mevcut <= m.kritik ? ' crit' : '')}
                    onClick={() => setSecili(m)}
                  >
                    <span className="ic">{m.emoji}</span>
                    <div className="nm">
                      <b>{m.ad}</b>
                      <small>elde kalan</small>
                    </div>
                    <span className="amt num">
                      {m.mevcut} {m.birim}
                    </span>
                  </button>
                ))}
              </>
            ) : (
              /* --- miktar giriş kutusu --- */
              <div className="usebox">
                <div className="cur">
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>
                      {secili.emoji} {secili.ad}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-faint)', marginTop: 2 }}>
                      {sekme === 'dus' ? 'kullanılan miktar' : sekme === 'giris' ? 'gelen miktar' : 'fire miktarı'}
                    </div>
                  </div>
                  <b className="num">
                    {secili.mevcut} {secili.birim}
                  </b>
                </div>

                <div className="amtrow">
                  {(HIZLI[secili.birim] ?? [1, 2, 5, 10]).map((n) => (
                    <button
                      key={n}
                      className={miktar === n ? 'on' : ''}
                      onClick={() => {
                        setMiktar(n)
                        setSerbest('')
                      }}
                    >
                      {n}
                    </button>
                  ))}
                </div>

                <div className="field">
                  <label>Serbest miktar ({secili.birim})</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={serbest}
                    onChange={(e) => {
                      setSerbest(e.target.value)
                      setMiktar(null)
                    }}
                  />
                </div>

                {sekme === 'fire' && (
                  <div>
                    <div className="label" style={{ marginBottom: 7 }}>
                      Sebep
                    </div>
                    <div className="quickrow">
                      {FIRE_SEBEP.map((s) => (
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
                )}

                {secilenMiktar > 0 && (
                  <div
                    className="changebox"
                    style={
                      sekme === 'giris'
                        ? undefined
                        : { background: 'var(--neutral)', borderColor: 'var(--border)' }
                    }
                  >
                    <span style={sekme === 'giris' ? undefined : { color: 'var(--text-muted)' }}>
                      Sonra kalacak
                    </span>
                    <b
                      className="num"
                      style={sekme === 'giris' ? undefined : { color: 'var(--text)' }}
                    >
                      {sekme === 'giris'
                        ? secili.mevcut + secilenMiktar
                        : Math.round((secili.mevcut - secilenMiktar) * 100) / 100}{' '}
                      {secili.birim}
                    </b>
                  </div>
                )}

                <button
                  className={'btn big wide ' + (sekme === 'fire' ? 'orange' : 'primary')}
                  disabled={secilenMiktar <= 0}
                  onClick={() => uygula(sekme === 'dus' ? 'cikis' : sekme === 'giris' ? 'giris' : 'fire')}
                >
                  {sekme === 'dus' ? 'KULLANDIM' : sekme === 'giris' ? 'STOĞA EKLE' : 'FİRE YAZ'}
                </button>
                <button
                  className="btn ghost wide"
                  onClick={() => {
                    setSecili(null)
                    setMiktar(null)
                    setSerbest('')
                  }}
                >
                  Vazgeç
                </button>
              </div>
            )}

            {/* bugünkü hareketler */}
            {!secili && (
              <>
                <div className="label" style={{ marginTop: 8 }}>
                  Bugün Düşülenler
                </div>
                <div className="loglist">
                  {bugunku.map((h) => (
                    <div key={h.id} className="logrow">
                      <span className="t num">{h.saat}</span>
                      <span className="n">
                        {h.ad}
                        {h.sebep && (
                          <span style={{ color: 'var(--text-faint)', fontWeight: 400 }}> · {h.sebep}</span>
                        )}
                      </span>
                      <span className={'v num ' + (h.tip === 'giris' ? 'in' : h.tip === 'fire' ? 'fire' : 'out')}>
                        {h.tip === 'giris' ? '+' : '−'}
                        {h.miktar} {h.birim}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}
