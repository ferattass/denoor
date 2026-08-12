import { describe, expect, it } from 'vitest';
import { loadEnv } from './env';

/**
 * Ayar hatasi kasada degil, acilista patlamali. Bu testler "sunucu yanlis
 * yapilandirilmisken yine de ayaga kalkti" durumunu engeller.
 */
const base = {
  DATABASE_URL: 'postgresql://denoor:denoor@localhost:5433/denoor',
  JWT_SECRET: 'yeterince-uzun-bir-anahtar',
};

describe('ortam ayarlari', () => {
  it('varsayilanlari doldurur', () => {
    const env = loadEnv({ ...base });
    expect(env.API_PORT).toBe(5180);
    expect(env.TZ).toBe('Europe/Istanbul');
    expect(env.OKC_DRIVER).toBe('mock');
    expect(env.BACKUP_ENABLED).toBe(false);
    expect(env.BACKUP_RETENTION_DAYS).toBe(14);
  });

  it('DATABASE_URL yoksa durur', () => {
    expect(() => loadEnv({ JWT_SECRET: base.JWT_SECRET })).toThrow(/DATABASE_URL/);
  });

  it('kisa JWT_SECRET kabul etmez', () => {
    expect(() => loadEnv({ ...base, JWT_SECRET: 'kisa' })).toThrow(/JWT_SECRET/);
  });

  it('uretimde ornek JWT_SECRET ile ayaga kalkmaz', () => {
    expect(() =>
      loadEnv({ ...base, NODE_ENV: 'production', JWT_SECRET: 'degistir-bunu-uzun-rastgele-bir-deger' }),
    ).toThrow(/uretimde/i);
  });

  it('gercek yazarkasa secilince adres ister', () => {
    expect(() => loadEnv({ ...base, OKC_DRIVER: 'gmp3-tcp' })).toThrow(/OKC_HOST/);
    const env = loadEnv({ ...base, OKC_DRIVER: 'gmp3-tcp', OKC_HOST: '192.168.1.50', OKC_PORT: '7500' });
    expect(env.OKC_PORT).toBe(7500);
  });

  it('yedekleme aciksa parolasiz calismaz', () => {
    expect(() => loadEnv({ ...base, BACKUP_ENABLED: 'true' })).toThrow(/BACKUP_PASSPHRASE/);
    expect(() => loadEnv({ ...base, BACKUP_ENABLED: 'true', BACKUP_PASSPHRASE: 'kisa' })).toThrow(
      /BACKUP_PASSPHRASE/,
    );
    const env = loadEnv({ ...base, BACKUP_ENABLED: 'true', BACKUP_PASSPHRASE: 'yeterince-uzun-parola' });
    expect(env.BACKUP_ENABLED).toBe(true);
  });

  it('yarim bulut ayarini reddeder', () => {
    expect(() => loadEnv({ ...base, BACKUP_S3_BUCKET: 'denoor-yedek' })).toThrow(/BACKUP_S3/);
    const env = loadEnv({
      ...base,
      BACKUP_S3_ENDPOINT: 'https://s3.example.com',
      BACKUP_S3_BUCKET: 'denoor-yedek',
      BACKUP_S3_KEY: 'anahtar',
      BACKUP_S3_SECRET: 'gizli',
    });
    expect(env.BACKUP_S3_REGION).toBe('us-east-1');
  });
});
