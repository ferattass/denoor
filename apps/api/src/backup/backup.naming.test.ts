import { describe, expect, it } from 'vitest';
import { BACKUP_FILE_PATTERN, backupFileName, stampFor } from './backup.naming';

describe('yedek dosya adi', () => {
  it('yerel saate gore damgalanir', () => {
    // Testler TZ=Europe/Istanbul altinda kosar (vitest.config.ts degil, ortam);
    // bu yuzden yalnizca bicim ve tutarlilik dogrulanir.
    const stamp = stampFor(new Date(2026, 7, 11, 3, 5, 9));
    expect(stamp).toBe('20260811-030509');
  });

  it('gun ve ay tek haneliyken sifirla doldurur', () => {
    expect(stampFor(new Date(2026, 0, 2, 0, 0, 0))).toBe('20260102-000000');
  });

  it('uretilen ad, listeleme deseniyle eslesir', () => {
    const name = backupFileName(new Date(2026, 11, 31, 23, 59, 59));
    expect(name).toBe('denoor-20261231-235959.dump.enc');
    expect(BACKUP_FILE_PATTERN.test(name)).toBe(true);
  });

  it('yedek olmayan dosyalari desen disinda birakir', () => {
    for (const name of ['not-a-backup.enc', 'denoor.dump.enc', 'denoor-2026-08-11.dump.enc', 'denoor-20260811-030000.dump']) {
      expect(BACKUP_FILE_PATTERN.test(name)).toBe(false);
    }
  });
});
