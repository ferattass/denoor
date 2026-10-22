import { addDays, startOfDay } from '../common/dates';
import type { DateRange } from './date-range';

/**
 * Isletme sahibinin baktigi hazir donemler.
 *
 * "Bu ay" ile "son 30 gun" ayni sey DEGILDIR: sahibi ay sonunda ayin
 * tamamini gormek ister, kayan 30 gunluk pencereyi degil. Kayan pencere
 * kullanilirsa aylik fire rakami her gun degisir ve iki rapor birbirini
 * tutmaz.
 */
export type PeriodKey = 'gun' | 'hafta' | 'ay' | 'yil';

export const PERIOD_LABEL: Record<PeriodKey, string> = {
  gun: 'Bugün',
  hafta: 'Bu hafta',
  ay: 'Bu ay',
  yil: 'Bu yıl',
};

export function isPeriodKey(value: unknown): value is PeriodKey {
  return value === 'gun' || value === 'hafta' || value === 'ay' || value === 'yil';
}

/**
 * Donemin baslangici ve bitisi.
 *
 * Bitis, donemin SONRAKI basidir (yarim acik aralik): boylece gunun son
 * saniyesinde yazilan hareket disarida kalmaz. Hafta pazartesi baslar —
 * Turkiye'de is haftasi boyle sayilir.
 */
export function resolvePeriod(period: PeriodKey, now: Date = new Date()): DateRange {
  const today = startOfDay(now);

  switch (period) {
    case 'gun':
      return { from: today, to: addDays(today, 1) };

    case 'hafta': {
      // getDay(): 0 pazar, 1 pazartesi ... Pazartesiye kac gun geri gidilecek?
      const gunIndeksi = (today.getDay() + 6) % 7;
      const pazartesi = addDays(today, -gunIndeksi);
      return { from: pazartesi, to: addDays(pazartesi, 7) };
    }

    case 'ay': {
      const from = new Date(today.getFullYear(), today.getMonth(), 1);
      const to = new Date(today.getFullYear(), today.getMonth() + 1, 1);
      return { from, to };
    }

    case 'yil': {
      const from = new Date(today.getFullYear(), 0, 1);
      const to = new Date(today.getFullYear() + 1, 0, 1);
      return { from, to };
    }
  }
}
