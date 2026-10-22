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
  //
  // mock       : cihaz yokken calisir, basilan fis MALI DEGILDIR
  // gmp3-tcp   : sunucu GMP-3 yazarkasaya DOGRUDAN baglanir (mini PC kurulumu)
  // propay-tcp : sunucu Propay P1000 yazarkasaya DOGRUDAN baglanir
  // bridge     : sunucu VPS'te, yazarkasa kafedeki yerel agda. Komut kafede
  //              calisan kopruye gonderilir, o cihaza iletir. VPS kurulumunda
  //              TEK gecerli secenek — VPS yerel aga ulasamaz.
  OKC_DRIVER: z.enum(['mock', 'gmp3-tcp', 'propay-tcp', 'bridge']).default('mock'),
  OKC_HOST: z.string().optional(),
  OKC_PORT: z.coerce.number().int().positive().optional(),
  OKC_TIMEOUT_MS: z.coerce.number().int().positive().default(15_000),
  OKC_PAYMENT_TIMEOUT_MS: z.coerce.number().int().positive().default(120_000),

  // --- Pavo (OverPay) Android POS — UniCloud
  //
  // Burada yalnizca YAZILIM EVININ (bizim) Pavo kimligi durur; kafeye ozel
  // isyeri kimligi ve cihaz seri no veritabanindadir (PavoTerminal). Kapali
  // iken birimde Pavo kaydi olsa bile fisler eski yoldan gider.
  PAVO_ENABLED: z
    .string()
    .default('false')
    .transform((value) => value === 'true'),
  PAVO_BASE_URL: z.string().url().default('https://unicloud.overtech.com.tr/api/'),
  PAVO_APP_TOKEN: z.string().optional(),
  PAVO_API_KEY: z.string().optional(),
  PAVO_REFERER_APP: z.string().default('Orvia'),
  PAVO_REFERER_APP_VERSION: z.string().default('1.0.0'),
  /** Eslestirmede uygulamamizi tanitan kalici kimlik */
  PAVO_SOURCE_FINGERPRINT: z.string().default('orvia'),
  PAVO_TERMINAL_AUTH: z.enum(['bearer', 'reauth']).default('bearer'),
  PAVO_PAYMENT_TIMEOUT_MS: z.coerce.number().int().positive().default(180_000),
  /** Cihaz anahtarlarini sifreleyen parola. Degisirse kayitli anahtarlar acilamaz. */
  PAVO_SECRET_KEY: z.string().optional(),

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
  // Compose `OKC_PORT: ${OKC_PORT:-}` gibi satirlarda degiskeni BOS STRING
  // olarak gecirir. Bos string "verilmedi" demektir; oyle olmazsa z.coerce
  // onu 0'a cevirir ve .optional() alanlar bile dogrulamada patlar.
  const cleaned = Object.fromEntries(
    Object.entries(source).filter(([, value]) => value !== ''),
  );
  const parsed = schema.safeParse(cleaned);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Ortam ayarlari hatali:\n${details}`);
  }

  const env = parsed.data;
  // TCP ile dogrudan baglanan butun cihazlar adres ister; marka fark etmez.
  if (
    (env.OKC_DRIVER === 'gmp3-tcp' || env.OKC_DRIVER === 'propay-tcp') &&
    (!env.OKC_HOST || !env.OKC_PORT)
  ) {
    throw new Error(`OKC_DRIVER=${env.OKC_DRIVER} secildi ama OKC_HOST/OKC_PORT verilmedi`);
  }
  // Kopru modunda cihaz adresi sunucuda DEGIL, kafedeki cihaz kaydinda tutulur
  // (Device.okcConfig). Buraya OKC_HOST yazmak yanlis bir guven verir.
  if (env.OKC_DRIVER === 'bridge' && (env.OKC_HOST || env.OKC_PORT)) {
    throw new Error(
      'OKC_DRIVER=bridge secildiginde OKC_HOST/OKC_PORT kullanilmaz; ' +
        'yazarkasa adresi kafedeki cihaz kaydina yazilir',
    );
  }
  if (env.NODE_ENV === 'production' && env.JWT_SECRET.startsWith('degistir')) {
    throw new Error('Uretimde JWT_SECRET degistirilmeli');
  }

  if (env.PAVO_ENABLED) {
    if (!env.PAVO_APP_TOKEN || !env.PAVO_API_KEY) {
      throw new Error('PAVO_ENABLED=true icin PAVO_APP_TOKEN ve PAVO_API_KEY verilmeli');
    }
    if ((env.PAVO_SECRET_KEY ?? '').length < 16) {
      throw new Error('PAVO_ENABLED=true icin PAVO_SECRET_KEY en az 16 karakter olmali');
    }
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
