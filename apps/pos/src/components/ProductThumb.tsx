import type { CSSProperties } from 'react';

/**
 * Urun/kategori/malzeme adindan uretilen kimlikli yer tutucu.
 *
 * Gorseli olmayan kalemler kasada hep ayni emoji ile (☕/👕) gorunuyordu ve
 * isletme sahibi "bu cheesecake yazmasin, resmi olsun" diyordu — cunku emoji
 * urunler arasinda hicbir ayrim yapmiyor. Bunun yerine adin ilk harf(ler)i ve
 * ada bagli SABIT bir renk kullanilir: ayni urun her acilista ayni renkte
 * kalir (rastgele degil, isme bagli hash), boylece gorsel eklenene kadar da
 * kalemler birbirinden ayirt edilebilir.
 */

// Yalnizca styles.css'te tanimli degiskenler — yeni renk uydurulmaz.
// Ust uste komsu olabilecek renkler (orange/orange-dark gibi) bilerek
// birbirinden uzak tutuldu ki yan yana kartlar kolay ayirt edilsin.
const PALETTE = [
  'var(--orange)',
  'var(--navy)',
  'var(--green-mid)',
  'var(--red)',
  'var(--navy-soft)',
  'var(--orange-dark)',
] as const;

/** Basit toplam-hash: kriptografik olmasi gerekmiyor, sadece isme bagli sabit bir dagilim yeterli */
function hashOf(text: string): number {
  let hash = 0;
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 31 + text.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function colorFor(name: string): string {
  const hash = hashOf(name.trim().toLocaleLowerCase('tr'));
  return PALETTE[hash % PALETTE.length] ?? PALETTE[0];
}

function initialsFor(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0];
  if (!first) return '?';
  const second = words[1];
  if (second) return `${first[0] ?? ''}${second[0] ?? ''}`.toUpperCase();
  return first.slice(0, 2).toUpperCase();
}

interface ProductThumbProps {
  /** Gorsel yoksa bas harfler ve renk buradan turetilir */
  name: string;
  imageUrl?: string | null;
  /** 'tile': tablo/liste icin kucuk kare. 'card': kasa urun kartinin ust alani */
  variant?: 'tile' | 'card';
  /** Sadece 'tile' icin gecerli: kenar uzunlugu */
  size?: number;
  /** Sadece 'tile' icin gecerli: kose yuvarlakligi */
  radius?: number;
}

export function ProductThumb({ name, imageUrl, variant = 'tile', size = 40, radius = 10 }: ProductThumbProps) {
  if (variant === 'card') {
    // .product-card__art zaten kasa kartinda sabit yukseklik/hizalama saglar;
    // burada sadece arka plani (fotograf ya da renk) degistiriyoruz.
    const style: CSSProperties = imageUrl
      ? { background: `center/cover no-repeat url(${imageUrl})` }
      : { background: colorFor(name), color: '#fff' };
    return (
      <div className="product-card__art" style={style}>
        {!imageUrl && <span style={{ fontWeight: 700, fontSize: 22, letterSpacing: '0.02em' }}>{initialsFor(name)}</span>}
      </div>
    );
  }

  const style: CSSProperties = {
    width: size,
    height: size,
    borderRadius: radius,
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    ...(imageUrl
      ? { background: `center/cover no-repeat url(${imageUrl})` }
      : { background: colorFor(name), color: '#fff', fontWeight: 700, fontSize: size * 0.4 }),
  };

  return <div style={style}>{!imageUrl && initialsFor(name)}</div>;
}
