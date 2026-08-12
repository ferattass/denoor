/**
 * Basit sutun grafigi.
 *
 * Rapor ekranlarinda tek ihtiyacimiz "hangi gun/saat daha yogun" sorusuna
 * bakisla cevap vermek; bunun icin bir grafik kutuphanesi yuklemeye degmez.
 * Sutunlar en buyuk degere gore oranlanir, deger etiketleri ustte durur.
 */
export interface Bar {
  label: string;
  value: number;
  hint?: string;
}

export function BarChart({
  bars,
  format,
  tone = 'orange',
  emptyText = 'Bu aralikta kayit yok',
}: {
  bars: Bar[];
  format: (value: number) => string;
  tone?: 'orange' | 'navy';
  emptyText?: string;
}) {
  const peak = Math.max(0, ...bars.map((bar) => bar.value));
  if (bars.length === 0 || peak === 0) {
    return <div className="empty">{emptyText}</div>;
  }

  return (
    <div className="chart">
      {bars.map((bar, index) => (
        <div className="chart__col" key={`${bar.label}-${index}`} title={bar.hint ?? `${bar.label}: ${format(bar.value)}`}>
          <span className="chart__value">{bar.value > 0 ? format(bar.value) : ''}</span>
          <div
            className={`chart__bar${tone === 'navy' ? ' chart__bar--navy' : ''}`}
            style={{ height: `${Math.max(2, (bar.value / peak) * 100)}%` }}
          />
          <span className="chart__label">{bar.label}</span>
        </div>
      ))}
    </div>
  );
}
