import { useMemo, useState } from 'react'
import { KATEGORILER, MASALAR, BOLUMLER, URUNLER } from '../../seed'
import { TL, hesapla, useApp, yetkili } from '../../store'
import Payment from './Payment'

const dakika = (ts: number) => Math.max(0, Math.floor((Date.now() - ts) / 60000))

/** Adisyon / satış ekranı — image.png'deki "Kafe Adisyon Ekranı" */
export default function Pos() {
  const masaId = useApp((s) => s.seciliMasaId)
  const adisyonlar = useApp((s) => s.adisyonlar)
  const cihaz = useApp((s) => s.cihaz)
  const kullanici = useApp((s) => s.kullanici)
  const urunEkle = useApp((s) => s.urunEkle)
  const adetDegistir = useApp((s) => s.adetDegistir)
  const satirSil = useApp((s) => s.satirSil)
  const notYaz = useApp((s) => s.notYaz)
  const ikramEt = useApp((s) => s.ikramEt)
  const iskontoUygula = useApp((s) => s.iskontoUygula)
  const mutfagaIlet = useApp((s) => s.mutfagaIlet)
  const hesapIste = useApp((s) => s.hesapIste)
  const masaSec = useApp((s) => s.masaSec)
  const bildir = useApp((s) => s.bildir)

  const [kat, setKat] = useState('hepsi')
  const [ara, setAra] = useState('')
  const [odeme, setOdeme] = useState(false)
  const [notFor, setNotFor] = useState<string | null>(null)
  const [notMetin, setNotMetin] = useState('')
  const [iskModal, setIskModal] = useState(false)
  const [iskTutar, setIskTutar] = useState('')
  const [cekmece, setCekmece] = useState(false)

  const adisyon = adisyonlar.find((a) => a.masaId === masaId)

  const urunler = useMemo(() => {
    const q = ara.trim().toLocaleLowerCase('tr')
    return URUNLER.filter(
      (u) =>
        (kat === 'hepsi' || u.kategoriId === kat) &&
        (!q || u.ad.toLocaleLowerCase('tr').includes(q)),
    )
  }, [kat, ara])

  if (!adisyon) {
    return (
      <div className="empty">
        <div className="big">🪑</div>
        <p>Masa seçilmedi</p>
        <button className="btn" onClick={() => masaSec(null)}>
          Masa planına dön
        </button>
      </div>
    )
  }

  const masa = MASALAR.find((m) => m.id === masaId)
  const bolum = BOLUMLER.find((b) => b.id === masa?.bolumId)
  const h = hesapla(adisyon)
  const sure = dakika(adisyon.acilis)
  const yeniSayi = adisyon.satirlar.filter((s) => s.yeni).length
  const odemeYetki = cihaz !== 'ipad'

  return (
    <div className="pos">
      {/* ----------- sol: ürün seçimi ----------- */}
      <div className="left">
        <div style={{ display: 'flex', gap: 10 }}>
          <div className="search">
            <span>🔍</span>
            <input
              placeholder="Ürün Ara (İsim veya Barkod)"
              value={ara}
              onChange={(e) => setAra(e.target.value)}
            />
          </div>
          <button className="btn" onClick={() => bildir('Barkod okuyucu bekleniyor…')}>
            ⌗ Barkod Okut
          </button>
        </div>

        <div className="chiprow">
          <button
            className={'chip' + (kat === 'hepsi' ? ' on' : '')}
            onClick={() => setKat('hepsi')}
          >
            Tümü
          </button>
          {KATEGORILER.map((k) => (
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
          {urunler.map((u) => (
            <button
              key={u.id}
              className={'prod' + (u.tukendi ? ' out' : '')}
              disabled={u.tukendi}
              onClick={() => urunEkle(u)}
            >
              <div className="pic" style={{ background: u.zemin }}>
                {u.emoji}
                {u.stok && <span className="stk">{u.stok}</span>}
              </div>
              <div className="info">
                <span className="nm">{u.ad}</span>
                <span className="pr num">{TL(u.fiyat)}</span>
              </div>
            </button>
          ))}
          {!urunler.length && (
            <div className="empty" style={{ gridColumn: '1/-1' }}>
              <div className="big">🔍</div>
              <p>Ürün bulunamadı</p>
            </div>
          )}
        </div>
      </div>

      {/* ----------- sağ: adisyon ----------- */}
      {/* Dikey tablette bu panel alttan açılan çekmeceye dönüşür (bkz. styles.css) */}
      <div className={'right' + (cekmece ? ' open' : '')}>
        <button className="sheetbar" onClick={() => setCekmece(!cekmece)}>
          <span className="grip" />
          <b>
            {adisyon.satirlar.length} kalem · {masa ? `Masa ${masa.ad}` : 'Paket'}
          </b>
          <span className="tut num">{TL(h.toplam)}</span>
          <span className="chev">{cekmece ? '▼' : '▲'}</span>
        </button>
        <div className="ticket">
          <div className="head">
            <div className="r1">
              <div style={{ flex: 1 }}>
                <h3>{masa ? `Masa ${masa.ad}` : 'Paket Servis'}</h3>
                <div className="zone">{masa ? bolum?.ad : 'Masasız satış'}</div>
              </div>
              <span className={'tag ' + (sure > 90 ? 'red' : 'dark')}>⏱ {sure} dk</span>
            </div>
            <div className="meta">
              <span className="tag">👤 GARSON: {adisyon.garson}</span>
              <span className="tag">🧾 {adisyon.no}</span>
              {adisyon.hesapIstendi && <span className="tag mint">HESAP İSTENDİ</span>}
            </div>
          </div>

          <div className="lines">
            {adisyon.satirlar.map((s) => (
              <div key={s.id} className={'line' + (s.yeni ? ' fresh' : '')}>
                {s.yeni && <span className="newtag">YENİ</span>}
                <div className="r1">
                  <span className="nm">{s.ad}</span>
                  <span className="tot num">{s.ikram ? 'İKRAM' : TL(s.fiyat * s.adet)}</span>
                </div>
                <div className="unit num">{TL(s.fiyat)} / Adet</div>
                {s.not && <div className="note">{s.not}</div>}
                <div className="r2">
                  <div className="qty">
                    <button onClick={() => adetDegistir(s.id, -1)}>−</button>
                    <span className="num">{s.adet}</span>
                    <button onClick={() => adetDegistir(s.id, 1)}>+</button>
                  </div>
                  <button
                    className="tag"
                    title="Not ekle"
                    onClick={() => {
                      setNotFor(s.id)
                      setNotMetin(s.not ?? '')
                    }}
                  >
                    ✎ Not
                  </button>
                  {yetkili(kullanici, 'iskonto') && (
                    <button
                      className={'tag' + (s.ikram ? ' green' : '')}
                      title="İkram et"
                      onClick={() => ikramEt(s.id)}
                    >
                      🎁
                    </button>
                  )}
                  <button className="trash" onClick={() => satirSil(s.id)}>
                    🗑
                  </button>
                </div>
              </div>
            ))}
            {!adisyon.satirlar.length && (
              <div className="empty" style={{ padding: '30px 10px' }}>
                <div className="big">🧾</div>
                <p style={{ fontSize: 13 }}>Soldan ürün seçin</p>
              </div>
            )}
          </div>

          <div className="totals">
            <div className="row">
              Ara Toplam <b className="num">{TL(h.ara)}</b>
            </div>
            <div
              className={'row' + (h.iskonto ? ' disc' : '')}
              style={{ cursor: 'pointer' }}
              onClick={() => {
                if (!yetkili(kullanici, 'iskonto')) {
                  return bildir('İskonto için müdür onayı gerekir', 'err')
                }
                setIskTutar(String(h.iskonto || ''))
                setIskModal(true)
              }}
            >
              🏷 İskonto {kullanici && `(${kullanici.rol === 'personel' ? 'Personel' : 'Müdür'})`}
              <b className="num">{h.iskonto ? '-' + TL(h.iskonto) : '—'}</b>
            </div>
            <div className="row">
              KDV (%8) <b className="num">{TL(h.kdv)}</b>
            </div>
            <div className="grand">
              <span>Genel Toplam</span>
              <b className="num">{TL(h.toplam)}</b>
            </div>
          </div>

          <div className="acts">
            <div className="pair">
              <button className="btn" onClick={() => bildir('Adisyon yazdırıldı')}>
                🖨 Yazdır
              </button>
              <button className="btn primary" onClick={mutfagaIlet}>
                🍴 Mutfağa İlet{yeniSayi ? ` (${yeniSayi})` : ''}
              </button>
            </div>
            {odemeYetki ? (
              <button
                className="btn dark big wide"
                disabled={!adisyon.satirlar.length}
                onClick={() => setOdeme(true)}
              >
                💳 Ödeme Al — {TL(h.toplam)}
              </button>
            ) : (
              <button
                className="btn orange big wide"
                onClick={() => {
                  hesapIste(adisyon.masaId)
                  bildir('Kasaya bildirildi: hesap istendi', 'ok')
                  masaSec(null)
                }}
              >
                🧾 Hesap İstendi Bildir
              </button>
            )}
          </div>
        </div>
      </div>

      {odeme && <Payment onKapat={() => setOdeme(false)} />}

      {/* not modalı */}
      {notFor && (
        <div className="overlay" onClick={() => setNotFor(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="mhead">
              <h3>Ürün Notu</h3>
              <button className="iconbtn" onClick={() => setNotFor(null)}>
                ✕
              </button>
            </div>
            <div className="mbody">
              <div className="quickrow">
                {['Şekersiz', 'Az Şekerli', 'Orta Şekerli', 'Sütsüz', 'Az Buzlu', 'Yanına Buz'].map(
                  (h2) => (
                    <button key={h2} className="chip" onClick={() => setNotMetin(h2)}>
                      {h2}
                    </button>
                  ),
                )}
              </div>
              <div className="field">
                <label>Serbest not</label>
                <input
                  autoFocus
                  value={notMetin}
                  onChange={(e) => setNotMetin(e.target.value)}
                  placeholder="ör. sıcak servis"
                />
              </div>
              <button
                className="btn dark big wide"
                onClick={() => {
                  notYaz(notFor, notMetin)
                  setNotFor(null)
                }}
              >
                Kaydet
              </button>
            </div>
          </div>
        </div>
      )}

      {/* iskonto modalı */}
      {iskModal && (
        <div className="overlay" onClick={() => setIskModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="mhead">
              <h3>İskonto Uygula</h3>
              <button className="iconbtn" onClick={() => setIskModal(false)}>
                ✕
              </button>
            </div>
            <div className="mbody">
              <div className="quickrow">
                {[5, 10, 15, 20].map((y) => (
                  <button
                    key={y}
                    className="chip"
                    onClick={() => setIskTutar(String(Math.round(h.ara * (y / 100) * 100) / 100))}
                  >
                    %{y}
                  </button>
                ))}
              </div>
              <div className="field">
                <label>İskonto tutarı (₺)</label>
                <input
                  autoFocus
                  type="number"
                  value={iskTutar}
                  onChange={(e) => setIskTutar(e.target.value)}
                />
              </div>
              <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Bu işlem kim yaptıysa kaydedilir ve gün sonu raporunda görünür.
              </p>
              <button
                className="btn dark big wide"
                onClick={() => {
                  iskontoUygula(Math.min(Number(iskTutar) || 0, h.ara))
                  setIskModal(false)
                }}
              >
                Uygula
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
