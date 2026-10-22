import { useState } from 'react';

/**
 * Rapor tarih araligi.
 *
 * Isletme sahibi cogu zaman "bugun", "bu ay" der; elle tarih girmek istisnadir.
 * Bu yuzden hazir dilimler onde, gun secimi arkada durur.
 */
export interface Range {
  from: string;
  to: string;
}

export type Preset = 'bugün' | 'hafta' | 'ay' | 'son30' | 'özel';

export function isoDate(date: Date): string {
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function rangeFor(preset: Exclude<Preset, 'özel'>, today = new Date()): Range {
  const to = isoDate(today);
  switch (preset) {
    case 'bugün':
      return { from: to, to };
    case 'hafta': {
      // Hafta pazartesi baslar
      const monday = new Date(today);
      monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
      return { from: isoDate(monday), to };
    }
    case 'ay':
      return { from: isoDate(new Date(today.getFullYear(), today.getMonth(), 1)), to };
    case 'son30': {
      const start = new Date(today);
      start.setDate(today.getDate() - 29);
      return { from: isoDate(start), to };
    }
  }
}

const LABELS: Array<{ key: Exclude<Preset, 'özel'>; label: string }> = [
  { key: 'bugün', label: 'Bugün' },
  { key: 'hafta', label: 'Bu hafta' },
  { key: 'ay', label: 'Bu ay' },
  { key: 'son30', label: 'Son 30 gün' },
];

export function useRange(initial: Exclude<Preset, 'özel'> = 'ay') {
  const [preset, setPreset] = useState<Preset>(initial);
  const [range, setRange] = useState<Range>(() => rangeFor(initial));

  const choose = (next: Exclude<Preset, 'özel'>): void => {
    setPreset(next);
    setRange(rangeFor(next));
  };
  const edit = (patch: Partial<Range>): void => {
    setPreset('özel');
    setRange((current) => ({ ...current, ...patch }));
  };

  return { preset, range, choose, edit, query: `from=${range.from}&to=${range.to}` };
}

export function RangeFilter({
  preset,
  range,
  onChoose,
  onEdit,
  children,
}: {
  preset: Preset;
  range: Range;
  onChoose: (preset: Exclude<Preset, 'özel'>) => void;
  onEdit: (patch: Partial<Range>) => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="filters">
      {LABELS.map((item) => (
        <button
          key={item.key}
          type="button"
          className={`chip chip--navy${preset === item.key ? ' chip--active' : ''}`}
          onClick={() => onChoose(item.key)}
        >
          {item.label}
        </button>
      ))}
      <input
        type="date"
        className="input"
        value={range.from}
        max={range.to}
        onChange={(event) => onEdit({ from: event.target.value })}
      />
      <span style={{ color: 'var(--text-muted)' }}>—</span>
      <input
        type="date"
        className="input"
        value={range.to}
        min={range.from}
        onChange={(event) => onEdit({ to: event.target.value })}
      />
      {children}
    </div>
  );
}
