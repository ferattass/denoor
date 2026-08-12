import { useRef, useState } from 'react';
import { useToast } from '../app/providers';
import { tokens } from '../lib/api';

/**
 * Urun fotografi secme ve yukleme.
 *
 * Fotograf sunucuya gonderilmeden ONCE tarayicida kucultulur: telefonla
 * cekilen 4 MB'lik kare 800 px'e inip ~150 KB olur. Boylece kafedeki mini
 * PC'nin diski dolmaz ve kasa ekraninda gorseller aninda acilir.
 */
const MAX_EDGE = 800;
const JPEG_QUALITY = 0.85;

async function shrink(file: File): Promise<Blob> {
  // GIF hareketli olabilir; kucultursek hareket kaybolur, oldugu gibi gonderilir.
  if (file.type === 'image/gif') return file;

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size < 400_000) return file;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d');
  if (!context) return file;
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

  return new Promise<Blob>((resolve) => {
    canvas.toBlob(
      (blob) => resolve(blob ?? file),
      'image/jpeg',
      JPEG_QUALITY,
    );
  });
}

interface Props {
  value: string | null;
  onChange: (url: string | null) => void;
  /** Kare onizleme kenar uzunlugu */
  size?: number;
  label?: string;
}

export function ImagePicker({ value, onChange, size = 96, label = 'Fotograf' }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const pick = async (file: File) => {
    setBusy(true);
    try {
      const blob = await shrink(file);
      const form = new FormData();
      form.append('file', blob, file.name.replace(/\.[^.]+$/, '') + (blob.type === 'image/jpeg' ? '.jpg' : ''));

      const response = await fetch('/api/uploads/image', {
        method: 'POST',
        headers: {
          ...(tokens.device ? { 'X-Device-Token': tokens.device } : {}),
          ...(tokens.access ? { Authorization: `Bearer ${tokens.access}` } : {}),
        },
        body: form,
      });
      if (!response.ok) {
        const error = (await response.json().catch(() => null)) as { message?: string } | null;
        throw new Error(error?.message ?? 'Fotograf yuklenemedi');
      }
      const result = (await response.json()) as { url: string };
      onChange(result.url);
      toast.show('Fotograf yuklendi', 'success');
    } catch (error) {
      toast.show((error as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field">
      <label>{label}</label>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          style={{
            width: size,
            height: size,
            borderRadius: 'var(--r-card)',
            border: '1px dashed var(--border-strong)',
            background: value ? `center/cover no-repeat url(${value})` : 'var(--neutral)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 24,
            color: 'var(--text-faint)',
            overflow: 'hidden',
            flexShrink: 0,
          }}
          title="Fotograf sec"
        >
          {!value && (busy ? '…' : '＋')}
        </button>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
          >
            {busy ? 'Yukleniyor...' : value ? 'Degistir' : 'Fotograf sec'}
          </button>
          {value && (
            <button type="button" className="btn btn--danger" onClick={() => onChange(null)}>
              Kaldir
            </button>
          )}
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            Telefondan cekebilirsiniz, otomatik kucultulur
          </span>
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        // Tablette dogrudan kamerayi acar
        capture={undefined}
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void pick(file);
          event.target.value = '';
        }}
      />
    </div>
  );
}

/** Listelerde kucuk gorsel; gorsel yoksa emoji/harf gosterir */
export function Thumb({
  url,
  fallback = '📦',
  size = 40,
  radius = 10,
}: {
  url?: string | null;
  fallback?: string;
  size?: number;
  /** Sekme/rozet gibi yerlerde yuvarlak icin buyuk deger verin */
  radius?: number;
}) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        flexShrink: 0,
        background: url ? `center/cover no-repeat url(${url})` : 'var(--neutral)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: size * 0.45,
      }}
    >
      {!url && fallback}
    </div>
  );
}
