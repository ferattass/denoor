import { useMemo } from 'react';
import { barkodKodla } from '../lib/barkod';

/** Okuyucunun cubuklari bulabilmesi icin iki yanda birakilan bos alan (modul) */
const SESSIZ_BOLGE = 11;

/**
 * Barkod cizimi.
 *
 * SVG tek birim yuksekliginde cizilir ve kutusuna esnetilir: etiketin olcusu
 * ne olursa olsun cubuklar genislige yayilir. Yan yana cubuklar tek dikdortgen
 * olarak cizilir; termal yazicida araya ince beyaz cizgi dusmez.
 */
export function Barkod({
  deger,
  sessiz = SESSIZ_BOLGE,
  modulMm,
}: {
  deger: string;
  /** Iki yandaki bos alan (modul). Etikette kenar boslugu zaten var, kisaltilabilir. */
  sessiz?: number;
  /**
   * Bir modulun kagittaki genisligi (mm). Verilirse barkod esnetilmez, tam bu
   * olcude cizilir: yazicinin nokta katina oturan cubuk bulaniklasmaz.
   */
  modulMm?: number;
}) {
  const barkod = useMemo(() => barkodKodla(deger), [deger]);

  if (!barkod) {
    return <div className="barkod--yok">Bu barkod çizilemez (Türkçe harf içeriyor olabilir)</div>;
  }

  const { moduller } = barkod;
  const cubuklar: Array<{ x: number; genislik: number }> = [];
  for (let index = 0; index < moduller.length; ) {
    if (moduller[index] !== '1') {
      index += 1;
      continue;
    }
    let son = index;
    while (son < moduller.length && moduller[son] === '1') son += 1;
    cubuklar.push({ x: sessiz + index, genislik: son - index });
    index = son;
  }
  const toplamModul = moduller.length + sessiz * 2;

  return (
    <svg
      viewBox={`0 0 ${toplamModul} 1`}
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      role="img"
      aria-label={`Barkod ${deger}`}
      style={modulMm ? { width: `${(toplamModul * modulMm).toFixed(3)}mm` } : undefined}
    >
      {cubuklar.map((cubuk) => (
        <rect key={cubuk.x} x={cubuk.x} y={0} width={cubuk.genislik} height={1} fill="#000" />
      ))}
    </svg>
  );
}
