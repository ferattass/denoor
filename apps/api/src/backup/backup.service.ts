import { spawn } from 'node:child_process';
import { mkdir, readFile, readdir, rm, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { ConflictException, Inject, Injectable, Logger } from '@nestjs/common';
import type { OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { CronJob } from 'cron';
import { AuditService } from '../common/audit.service';
import type { AuthContext } from '../common/auth.decorators';
import type { Env } from '../config/env';
import { ENV } from '../config/env.module';
import { encryptStream } from './backup.crypto';
import { BACKUP_FILE_PATTERN, backupFileName } from './backup.naming';
import { putObject, type S3Config } from './s3';

export interface BackupResult {
  startedAt: string;
  finishedAt: string;
  trigger: 'otomatik' | 'elle';
  file: string | null;
  bytes: number;
  /** Buluta yuklendi mi; bulut ayarli degilse false */
  uploaded: boolean;
  error: string | null;
}

export interface BackupFile {
  name: string;
  bytes: number;
  createdAt: string;
}

/**
 * Gece yedegi.
 *
 * Kafedeki mini PC bir gun calinabilir, diski olebilir ya da yanlislikla
 * bicimlendirilebilir. Bu yuzden her gece veritabaninin tamami alinir,
 * SIFRELENIR (bkz. backup.crypto) ve varsa buluta gonderilir. Veri hicbir
 * zaman diske duz yazilmaz: pg_dump ciktisi dogrudan sifreleyiciye akar.
 *
 * Yedek almak internet gerektirmez; bulut yuklemesi basarisiz olsa bile yerel
 * dosya alinmis olur ve durum ekraninda "yuklenemedi" olarak gorunur.
 */
@Injectable()
export class BackupService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger('Backup');
  private job: CronJob | null = null;
  private running = false;
  private last: BackupResult | null = null;

  constructor(
    @Inject(ENV) private readonly env: Env,
    private readonly audit: AuditService,
  ) {}

  onModuleInit(): void {
    if (!this.env.BACKUP_ENABLED) {
      this.logger.warn('Yedekleme kapali (BACKUP_ENABLED=false)');
      return;
    }
    this.job = new CronJob(
      this.env.BACKUP_CRON,
      () => {
        void this.run('otomatik').catch(() => undefined);
      },
      null,
      true,
      this.env.TZ,
    );
    this.logger.log(`Gece yedegi planlandi: ${this.env.BACKUP_CRON} (${this.env.TZ})`);
  }

  onModuleDestroy(): void {
    this.job?.stop();
  }

  get directory(): string {
    return resolve(this.env.BACKUP_DIR);
  }

  private get cloud(): S3Config | null {
    const { BACKUP_S3_ENDPOINT, BACKUP_S3_BUCKET, BACKUP_S3_KEY, BACKUP_S3_SECRET } = this.env;
    if (!BACKUP_S3_ENDPOINT || !BACKUP_S3_BUCKET || !BACKUP_S3_KEY || !BACKUP_S3_SECRET) return null;
    return {
      endpoint: BACKUP_S3_ENDPOINT,
      region: this.env.BACKUP_S3_REGION,
      bucket: BACKUP_S3_BUCKET,
      accessKeyId: BACKUP_S3_KEY,
      secretAccessKey: BACKUP_S3_SECRET,
    };
  }

  /** Yedek al: pg_dump -> sifrele -> buluta gonder -> eskileri temizle */
  async run(trigger: 'otomatik' | 'elle', auth: AuthContext | null = null): Promise<BackupResult> {
    if (!this.env.BACKUP_PASSPHRASE) {
      throw new ConflictException('BACKUP_PASSPHRASE tanimli degil; sifresiz yedek alinmaz');
    }
    if (this.running) {
      throw new ConflictException('Yedek zaten aliniyor');
    }

    this.running = true;
    const startedAt = new Date();
    const name = backupFileName(startedAt);
    const path = join(this.directory, name);
    let bytes = 0;
    let uploaded = false;
    let error: string | null = null;

    try {
      await mkdir(this.directory, { recursive: true });
      await this.dumpInto(path, this.env.BACKUP_PASSPHRASE);
      bytes = (await stat(path)).size;

      const cloud = this.cloud;
      if (cloud) {
        try {
          await putObject(cloud, `denoor/${name}`, await readFile(path));
          uploaded = true;
        } catch (cause) {
          // Yerel yedek duruyor; internet gelince elle tekrar denenebilir.
          error = `Bulut yuklemesi basarisiz: ${(cause as Error).message}`;
          this.logger.error(error);
        }
      }

      await this.prune();
      this.logger.log(
        `Yedek alindi: ${name} (${(bytes / 1024 / 1024).toFixed(1)} MB)` +
          (cloud ? (uploaded ? ' — buluta yuklendi' : ' — bulut YUKLENEMEDI') : ' — yalnizca yerel'),
      );
    } catch (cause) {
      error = (cause as Error).message;
      this.logger.error(`Yedek alinamadi: ${error}`);
      await rm(path, { force: true });
      this.finish(startedAt, trigger, null, 0, false, error);
      await this.audit.record(auth, {
        action: 'backup.failed',
        entity: 'backup',
        after: { trigger, error },
      });
      throw cause;
    } finally {
      this.running = false;
    }

    const result = this.finish(startedAt, trigger, name, bytes, uploaded, error);
    await this.audit.record(auth, {
      action: 'backup.run',
      entity: 'backup',
      entityId: name,
      after: { trigger, bytes, uploaded, error },
    });
    return result;
  }

  async status(): Promise<{
    enabled: boolean;
    cron: string;
    timezone: string;
    retentionDays: number;
    directory: string;
    cloud: { endpoint: string; bucket: string } | null;
    nextRun: string | null;
    running: boolean;
    last: BackupResult | null;
    files: BackupFile[];
  }> {
    const cloud = this.cloud;
    return {
      enabled: this.env.BACKUP_ENABLED,
      cron: this.env.BACKUP_CRON,
      timezone: this.env.TZ,
      retentionDays: this.env.BACKUP_RETENTION_DAYS,
      directory: this.directory,
      cloud: cloud ? { endpoint: cloud.endpoint, bucket: cloud.bucket } : null,
      nextRun: this.job ? this.job.nextDate().toJSDate().toISOString() : null,
      running: this.running,
      last: this.last,
      files: await this.list(),
    };
  }

  async list(): Promise<BackupFile[]> {
    let names: string[];
    try {
      names = await readdir(this.directory);
    } catch {
      return [];
    }

    const files = await Promise.all(
      names
        .filter((name) => BACKUP_FILE_PATTERN.test(name))
        .map(async (name) => {
          const info = await stat(join(this.directory, name));
          return { name, bytes: info.size, createdAt: info.mtime.toISOString() };
        }),
    );
    return files.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  /** pg_dump ciktisini diske duz yazmadan sifreleyerek kaydeder */
  private async dumpInto(path: string, passphrase: string): Promise<void> {
    const parts = this.env.BACKUP_PGDUMP.split(' ').filter(Boolean);
    const command = parts[0] ?? 'pg_dump';
    const args = [
      ...parts.slice(1),
      '--format=custom',
      '--no-owner',
      '--no-privileges',
      ...pgDumpConnectionArgs(this.env.BACKUP_DATABASE_URL ?? this.env.DATABASE_URL),
    ];

    const child = spawn(command, args, { windowsHide: true });
    let stderr = '';
    child.stderr.on('data', (chunk: Buffer) => {
      stderr += chunk.toString();
    });

    const spawnFailed = new Promise<never>((_, reject) => {
      child.on('error', (cause) =>
        reject(new Error(`"${command}" calistirilamadi: ${cause.message} (BACKUP_PGDUMP ayarina bakin)`)),
      );
    });
    const exited = new Promise<void>((done, reject) => {
      child.on('close', (code) => {
        if (code === 0) done();
        else reject(new Error(`pg_dump hata verdi (${code ?? '?'}): ${stderr.trim().slice(0, 300)}`));
      });
    });

    await Promise.race([
      Promise.all([encryptStream(child.stdout, path, passphrase), exited]),
      spawnFailed,
    ]);
  }

  /** Saklama suresi gecmis yedekleri siler */
  private async prune(): Promise<void> {
    const limit = Date.now() - this.env.BACKUP_RETENTION_DAYS * 24 * 60 * 60 * 1000;
    for (const file of await this.list()) {
      if (Date.parse(file.createdAt) < limit) {
        await rm(join(this.directory, file.name), { force: true });
        this.logger.log(`Eski yedek silindi: ${file.name}`);
      }
    }
  }

  private finish(
    startedAt: Date,
    trigger: 'otomatik' | 'elle',
    file: string | null,
    bytes: number,
    uploaded: boolean,
    error: string | null,
  ): BackupResult {
    this.last = {
      startedAt: startedAt.toISOString(),
      finishedAt: new Date().toISOString(),
      trigger,
      file,
      bytes,
      uploaded,
      error,
    };
    return this.last;
  }
}

/**
 * Prisma baglanti adresini pg_dump'in anlayacagi hale getirir.
 *
 * Prisma adresin sonuna `?schema=public` ister; libpq bu parametreyi tanimaz
 * ve pg_dump "invalid URI query parameter" diyerek hic yedek almaz. Canlida
 * gece yedegi bu yuzden gunlerce sessizce alinmadi. Sema parametresi adresten
 * cikarilir; varsayilan disinda bir semaysa --schema olarak verilir.
 */
export function pgDumpConnectionArgs(databaseUrl: string): string[] {
  let url: URL;
  try {
    url = new URL(databaseUrl);
  } catch {
    return [`--dbname=${databaseUrl}`];
  }
  const schema = url.searchParams.get('schema');
  url.searchParams.delete('schema');
  return [`--dbname=${url.toString()}`, ...(schema && schema !== 'public' ? [`--schema=${schema}`] : [])];
}
