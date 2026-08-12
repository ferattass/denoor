import { isPartialDecimal, parseDecimal } from '../lib/format';

interface Props {
  id?: string;
  /** Ham metin — "0,8" gibi yarim yazimlar da tutulur */
  value: string;
  onChange: (text: string) => void;
  placeholder?: string;
  /** Sag tarafta gosterilecek birim (kg, lt, adet) */
  suffix?: string;
  autoFocus?: boolean;
  disabled?: boolean;
}

/**
 * Ondalikli sayi girisi.
 *
 * Degeri METIN olarak tutar. Sayiya cevrilmis halde tutulsa "0," yazildigi
 * anda 0'a duser ve kullanici "0,856" yazamaz — mutfakta en cok sikayet
 * edilen seylerden biri budur.
 */
export function DecimalInput({
  id,
  value,
  onChange,
  placeholder,
  suffix,
  autoFocus,
  disabled,
}: Props) {
  return (
    <div style={{ position: 'relative' }}>
      <input
        id={id}
        className="input"
        // "decimal" klavyede virgul/nokta tusunu getirir
        inputMode="decimal"
        value={value}
        placeholder={placeholder}
        autoFocus={autoFocus}
        disabled={disabled}
        style={suffix ? { paddingRight: 52 } : undefined}
        onChange={(event) => {
          const next = event.target.value;
          // Harf ve ikinci ayraci engelle, ama yazim sirasini bozma
          if (next === '' || isPartialDecimal(next)) onChange(next);
        }}
      />
      {suffix && (
        <span
          style={{
            position: 'absolute',
            right: 12,
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--text-muted)',
            fontSize: 13,
            pointerEvents: 'none',
          }}
        >
          {suffix}
        </span>
      )}
    </div>
  );
}

/** Girdi metnini sayiya cevirir; bos ya da gecersizse 0 doner */
export function decimalValue(text: string): number {
  return parseDecimal(text) ?? 0;
}
