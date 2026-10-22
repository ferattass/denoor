import { mkdtemp, readFile, rm, stat, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { AuditService } from '../common/audit.service';
import type { Env } from '../config/env';
import { decryptFile } from './backup.crypto';
import { BackupService, pgDumpConnectionArgs } from './backup.service';

/**
 * Yedek akisinin tamami — gercek bir alt surec calistirilarak.
 *
 * pg_dump yerine ayni sekilde davranan (stdout'a veri yazip 0 ile cikan) bir
 * betik kullanilir; boylece Postgres kurulu olmadan da "surec baslatildi mi,
 * cikti sifrelenerek diske yazildi mi, hata halinde yarim dosya kaldi mi"
 * sorulari gercekten test edilir.
 */
const PASSPHRASE = 'test-parolasi-uzun';

let dir: string;
let auditRecords: Array<{ action: string; after: unknown }>;

const audit = {
  record: async (_auth: unknown, input: { action: string; after?: unknown }) => {
    auditRecords.push({ action: input.action, after: input.after });
  },
} as unknown as AuditService;

function envWith(pgdump: string, overrides: Partial<Env> = {}): Env {
  return {
    NODE_ENV: 'test',
    API_PORT: 5180,
    TZ: 'Europe/Istanbul',
    DATABASE_URL: 'postgresql://denoor:denoor@localhost:5433/denoor',
    JWT_SECRET: 'yeterince-uzun-bir-anahtar',
    JWT_ACCESS_TTL: '12h',
    JWT_REFRESH_TTL: '30d',
    OKC_DRIVER: 'mock',
    OKC_TIMEOUT_MS: 15_000,
    OKC_PAYMENT_TIMEOUT_MS: 120_000,
    BACKUP_ENABLED: false,
    BACKUP_CRON: '0 3 * * *',
    BACKUP_DIR: dir,
    BACKUP_PASSPHRASE: PASSPHRASE,
    BACKUP_RETENTION_DAYS: 14,
    BACKUP_PGDUMP: pgdump,
    BACKUP_S3_REGION: 'us-east-1',
    ...overrides,
  } as Env;
}

/** stdout'a veri yazip basariyla cikan sahte pg_dump */
async function fakeDump(content: string): Promise<string> {
  const script = join(dir, 'fake-pgdump.cjs');
  await writeFile(script, `process.stdout.write(${JSON.stringify(content)});\n`);
  return `node ${script}`;
}

/** Hata verip cikan sahte pg_dump */
async function failingDump(): Promise<string> {
  const script = join(dir, 'failing-pgdump.cjs');
  await writeFile(script, 'process.stderr.write("baglanti kurulamadi\\n"); process.exit(2);\n');
  return `node ${script}`;
}

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'denoor-service-'));
  auditRecords = [];
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('yedek alma', () => {
  it('dump ciktisini sifreleyerek yazar ve geri acilabilir', async () => {
    const service = new BackupService(envWith(await fakeDump('PGDMP sahte icerik'), {}), audit);

    const result = await service.run('elle');

    expect(result.error).toBeNull();
    expect(result.file).toMatch(/^denoor-\d{8}-\d{6}\.dump\.enc$/);
    expect(result.bytes).toBeGreaterThan(0);
    expect(result.uploaded).toBe(false);

    const restored = join(dir, 'geri.dump');
    await decryptFile(join(dir, result.file as string), restored, PASSPHRASE);
    expect(await readFile(restored, 'utf8')).toBe('PGDMP sahte icerik');
  });

  it('yedek dosyasi diskte duz durmaz', async () => {
    const service = new BackupService(envWith(await fakeDump('MUSTERI KAYITLARI')), audit);
    const result = await service.run('otomatik');

    const raw = await readFile(join(dir, result.file as string), 'latin1');
    expect(raw).not.toContain('MUSTERI');
  });

  it('dump hata verirse yarim dosya birakmaz', async () => {
    const service = new BackupService(envWith(await failingDump()), audit);

    await expect(service.run('elle')).rejects.toThrow(/pg_dump hata verdi \(2\)/);
    expect(await service.list()).toEqual([]);
    expect(auditRecords.map((row) => row.action)).toContain('backup.failed');
  });

  it('komut bulunamazsa anlasilir hata verir', async () => {
    const service = new BackupService(envWith('boyle-bir-komut-yok'), audit);

    await expect(service.run('elle')).rejects.toThrow(/BACKUP_PGDUMP/);
  });

  it('parola yoksa yedek almaz', async () => {
    const service = new BackupService(
      envWith(await fakeDump('x'), { BACKUP_PASSPHRASE: undefined }),
      audit,
    );

    await expect(service.run('otomatik')).rejects.toThrow(/BACKUP_PASSPHRASE/);
  });

  it('saklama suresi gecmis yedekleri siler, yenisini birakir', async () => {
    const service = new BackupService(
      envWith(await fakeDump('veri'), { BACKUP_RETENTION_DAYS: 7 }),
      audit,
    );

    const old = join(dir, 'denoor-20200101-030000.dump.enc');
    await writeFile(old, 'eski');
    const longAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    await utimes(old, longAgo, longAgo);

    const result = await service.run('otomatik');

    const names = (await service.list()).map((file) => file.name);
    expect(names).toContain(result.file);
    expect(names).not.toContain('denoor-20200101-030000.dump.enc');
    await expect(stat(old)).rejects.toThrow();
  });

  it('durum ekrani icin ozet doner', async () => {
    const service = new BackupService(await fakeDump('veri').then((cmd) => envWith(cmd)), audit);
    await service.run('elle');

    const status = await service.status();
    expect(status.enabled).toBe(false);
    expect(status.cloud).toBeNull();
    expect(status.nextRun).toBeNull();
    expect(status.running).toBe(false);
    expect(status.files).toHaveLength(1);
    expect(status.last?.trigger).toBe('elle');
    expect(auditRecords.map((row) => row.action)).toContain('backup.run');
  });

  it('yedek olmayan dosyalari listelemez', async () => {
    const service = new BackupService(envWith(await fakeDump('veri')), audit);
    await writeFile(join(dir, 'notlar.txt'), 'bu bir yedek degil');

    expect(await service.list()).toEqual([]);
  });
});

describe('pg_dump baglanti adresi', () => {
  it('Prisma schema parametresini cikarir (canlida yedegi durduran hata)', () => {
    expect(pgDumpConnectionArgs('postgresql://denoor:gizli@db:5432/denoor?schema=public')).toEqual([
      '--dbname=postgresql://denoor:gizli@db:5432/denoor',
    ]);
  });

  it('varsayilan disindaki semayi --schema olarak verir, diger parametreleri korur', () => {
    expect(pgDumpConnectionArgs('postgresql://u:p@h:5432/d?schema=kafe&sslmode=require')).toEqual([
      '--dbname=postgresql://u:p@h:5432/d?sslmode=require',
      '--schema=kafe',
    ]);
  });
});
