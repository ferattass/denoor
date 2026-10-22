import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { formatTRY, formatTelefon, normalizeTelefon, telefonAramasi } from '@denoor/shared';
import { useToast } from '../app/providers';
import { ApiError, api } from '../lib/api';
import type { CustomerAccount } from '../lib/types';
import { Modal } from './Modal';

interface Props {
  /** Su an secili hesap — "Hesabi kaldir" dugmesi icin */
  selectedId?: string | null;
  onSelect: (account: CustomerAccount | null) => void;
  onClose: () => void;
  /**
   * Magaza satisinda kisi "cari" degil MUSTERI'dir: amaci veresiye degil,
   * satisi kisiye baglayip yillar sonra iadesini bulabilmek. Baslik ve
   * metinler buna gore degisir; kayit mantigi ayni kalir.
   */
  mode?: 'cari' | 'musteri';
}

/**
 * Satisa musteri / cari hesap baglama.
 *
 * Musteri kasada bekletilmesin: once TELEFONDAN aranir, yoksa ayni
 * pencereden ad + telefonla acilir. Numara kimliktir — daha once kayitli
 * bir numara girilirse sunucu yeni kayit acmaz, mevcut musteriyi dondurur;
 * boylece ayni kisi "Ahmet" ve "Ahmet Bey" diye ikiye bolunmez ve eski
 * alisverisleri iade ekraninda gorunur.
 *
 * Iskonto ve borc siniri burada verilmez — onlar isletme sahibinin Cari
 * Hesaplar ekranindan koydugu kalici kararlardir.
 */
export function CariSecici({ selectedId, onSelect, onClose, mode = 'cari' }: Props) {
  const client = useQueryClient();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [yeni, setYeni] = useState<{ name: string; phone: string } | null>(null);

  const musteri = mode === 'musteri';
  const baslik = musteri ? 'Müşteri' : 'Cari Hesap';

  const accounts = useQuery({
    queryKey: ['accounts', search.trim()],
    queryFn: () =>
      api.get<CustomerAccount[]>(`/accounts${search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''}`),
  });

  const create = useMutation({
    mutationFn: () =>
      api.post<CustomerAccount>('/accounts', {
        name: yeni!.name.trim(),
        ...(yeni!.phone.trim() ? { phone: yeni!.phone.trim() } : {}),
      }),
    onSuccess: (account) => {
      void client.invalidateQueries({ queryKey: ['accounts'] });
      void client.invalidateQueries({ queryKey: ['store-customers'] });
      // Numara kayitliysa sunucu ESKI musteriyi dondurur; kasiyer yeni kayit
      // actigini sanmasin diye mesaj buna gore yazilir.
      const eski = (accounts.data ?? []).some((row) => row.id === account.id);
      toast.show(
        eski || account.balance !== 0
          ? `${account.name} zaten kayıtlı — satış o müşteriye eklendi`
          : `${account.name} kaydedildi`,
        'success',
      );
      onSelect(account);
    },
    onError: (error) =>
      toast.show(
        error instanceof ApiError ? error.message : `${baslik} kaydedilemedi`,
        'error',
      ),
  });

  /** Arama kutusuna yazilan sey telefonsa yeni kayitta numara alanina duser */
  function yeniKayitAc() {
    const metin = search.trim();
    const telefon = telefonAramasi(metin);
    setYeni(telefon ? { name: '', phone: metin } : { name: metin, phone: '' });
  }

  // Magazada numara ZORUNLU: telefonsuz musteri kaydi iade gununde ise
  // yaramaz, kisi bulunamaz. Cari hesapta ise numara istege bagli kalir.
  const numaraHane = normalizeTelefon(yeni?.phone)?.length ?? 0;
  const numaraGecerli = musteri
    ? numaraHane >= 10
    : !yeni?.phone.trim() || numaraHane >= 10;

  return (
    <Modal
      title={baslik}
      onClose={onClose}
      actions={
        yeni ? (
          <>
            <button type="button" className="btn" onClick={() => setYeni(null)}>
              Geri
            </button>
            <button
              type="button"
              className="btn btn--primary"
              disabled={yeni.name.trim().length < 2 || !numaraGecerli || create.isPending}
              onClick={() => create.mutate()}
            >
              {musteri ? 'Kaydet ve seç' : 'Hesabı aç ve seç'}
            </button>
          </>
        ) : (
          <>
            {selectedId && (
              <button type="button" className="btn btn--danger" onClick={() => onSelect(null)}>
                {musteri ? 'Müşteriyi kaldır' : 'Hesabı kaldır'}
              </button>
            )}
            <button type="button" className="btn" onClick={yeniKayitAc}>
              {musteri ? '+ Yeni müşteri' : '+ Yeni hesap'}
            </button>
          </>
        )
      }
    >
      {yeni ? (
        <>
          <div className="field">
            <label htmlFor="cari-tel">Telefon</label>
            <input
              id="cari-tel"
              className="input"
              inputMode="tel"
              value={yeni.phone}
              onChange={(event) => setYeni({ ...yeni, phone: event.target.value })}
              placeholder="0555 123 45 67"
              autoFocus={!yeni.name}
            />
            <p className="hint">
              Numara müşterinin kimliğidir: aynı numara zaten kayıtlıysa yeni kayıt açılmaz, satış o
              kişiye eklenir.
              {musteri ? ' Mağazada telefon zorunludur.' : ' Boş bırakılabilir.'}
            </p>
          </div>
          <div className="field">
            <label htmlFor="cari-ad">{musteri ? 'Ad soyad' : 'Ad soyad / firma'}</label>
            <input
              id="cari-ad"
              className="input"
              value={yeni.name}
              onChange={(event) => setYeni({ ...yeni, name: event.target.value })}
              autoFocus={Boolean(yeni.name)}
            />
          </div>
          {!numaraGecerli && (
            <p className="hint">
              {musteri && numaraHane === 0
                ? 'Telefon zorunlu — müşteri iadeye geldiğinde numarasından bulunur.'
                : 'Telefon 10 hane olmalı (0555 123 45 67).'}
            </p>
          )}
        </>
      ) : (
        <>
          <input
            className="input"
            type="search"
            inputMode="tel"
            placeholder="Telefon ya da ad ara..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            autoFocus
            style={{ marginBottom: 12 }}
          />
          {accounts.data?.length === 0 && (
            <div className="empty">
              {search.trim()
                ? `Kayıt yok — "${musteri ? '+ Yeni müşteri' : '+ Yeni hesap'}" ile açın`
                : musteri
                  ? 'Henüz müşteri yok'
                  : 'Henüz cari hesap yok'}
            </div>
          )}
          <div style={{ display: 'grid', gap: 8, maxHeight: 360, overflowY: 'auto' }}>
            {(accounts.data ?? []).map((account) => (
              <button
                key={account.id}
                type="button"
                className={`btn${account.id === selectedId ? ' btn--primary' : ''}`}
                style={{ justifyContent: 'space-between', minHeight: 56, textAlign: 'left' }}
                onClick={() => onSelect(account)}
              >
                <span style={{ display: 'grid', gap: 2 }}>
                  <strong>{account.name}</strong>
                  <span style={{ fontSize: 12, opacity: 0.75 }}>
                    {account.phone ? formatTelefon(account.phone) : 'Telefon yok'}
                    {account.discountPercent > 0 ? ` · %${account.discountPercent} iskonto` : ''}
                  </span>
                </span>
                <span className="num" style={{ fontSize: 13 }}>
                  {account.balance > 0 ? `Borç ${formatTRY(account.balance)}` : 'Borç yok'}
                </span>
              </button>
            ))}
          </div>
        </>
      )}
    </Modal>
  );
}
