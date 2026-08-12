import { z } from 'zod';

/**
 * Ortam ayarlari tek yerden ve DOGRULANARAK okunur.
 *
 * Eksik veya hatali ayar, sunucu ayaga kalkarken anlasilir bir mesajla
 * durdurulur; kasada satis sirasinda "undefined" seklinde patlamaz.
 */
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().positive().default(5180),
  TZ: z.string().default('Europe/Istanbul'),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL zorunlu'),

  JWT_SECRET: z.string().min(16, 'JWT_SECRET en az 16 karakter olmali'),
  JWT_ACCESS_TTL: z.string().default('12h'),
  JWT_REFRESH_TTL: z.string().default('30d'),

  // --- yazarkasa
  OKC_DRIVER: z.enum(['mock', 'gmp3-tcp']).default('mock'),
  OKC_HOST: z.string().optional(),
  OKC_PORT: z.coerce.number().int().positive().optional(),
  OKC_TIMEOUT_MS: z.coerce.number().int().positive().default(15_000),
  OKC_PAYMENT_TIMEOUT_MS: z.coerce.number().int().positive().default(120_000),

  // --- arayuz
  // Uretimde derlenmis arayuz (apps/pos/dist) sunucunun kendisinden servis
  // edilir; kafede ayrica bir web sunucusu kurmaya gerek kalmaz.
  WEB_DIST: z.string().optional(),

  // --- yedekleme
  BACKUP_ENABLED: z
    .string()
    .default('false')
    .transform((value) => value === 'true'),
  BACKUP_CRON: z.string().default('0 3 * * *'),
  BACKUP_DIR: z.string().default('./infra/backups'),
  BACKUP_PASSPHRASE: z.string().optional(),
  BACKUP_RETENTION_DAYS: z.coerce.number().int().positive().default(14),
  /** pg_dump/pg_restore komutu. Bosluklu hali de yazilabilir:
   *  "docker exec -i denoor-db pg_dump" */
  BACKUP_PGDUMP: z.string().default('pg_dump'),
  /** pg_dump baska bir konteynerde kosuyorsa oradan gorunen baglanti adresi */
  BACKUP_DATABASE_URL: z.string().optional(),
  BACKUP_S3_ENDPOINT: z.string().optional(),
  BACKUP_S3_REGION: z.string().default('us-east-1'),
  BACKUP_S3_BUCKET: z.string().optional(),
  BACKUP_S3_KEY: z.string().optional(),
  BACKUP_S3_SECRET: z.string().optional(),
});

export type Env = z.infer<typeof schema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Ortam ayarlari hatali:\n${details}`);
  }

  const env = parsed.data;
  if (env.OKC_DRIVER === 'gmp3-tcp' && (!env.OKC_HOST || !env.OKC_PORT)) {
    throw new Error('OKC_DRIVER=gmp3-tcp secildi ama OKC_HOST/OKC_PORT verilmedi');
  }
  if (env.NODE_ENV === 'production' && env.JWT_SECRET.startsWith('degistir')) {
    throw new Error('Uretimde JWT_SECRET degistirilmeli');
  }

  // Sifresiz yedek, calinabilen bir musteri/ciro veritabani demektir.
  if (env.BACKUP_ENABLED && (env.BACKUP_PASSPHRASE ?? '').length < 12) {
    throw new Error(
      'BACKUP_ENABLED=true icin BACKUP_PASSPHRASE en az 12 karakter olmali (kaybolursa yedekler acilamaz)',
    );
  }
  // Buluta gonderim ya tam yapilandirilir ya da hic yapilmaz; yarim ayar
  // "yedek aliniyor saniyorum ama hicbir yere gitmiyor" demektir.
  const s3 = [env.BACKUP_S3_ENDPOINT, env.BACKUP_S3_BUCKET, env.BACKUP_S3_KEY, env.BACKUP_S3_SECRET];
  if (s3.some(Boolean) && !s3.every(Boolean)) {
    throw new Error(
      'Bulut yedegi icin BACKUP_S3_ENDPOINT, BACKUP_S3_BUCKET, BACKUP_S3_KEY ve BACKUP_S3_SECRET birlikte verilmeli',
    );
  }
  return env;
}
