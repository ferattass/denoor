import 'reflect-metadata';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { loadEnv } from './config/env';
import { UPLOAD_DIR } from './uploads/uploads.controller';

// Ham SQL toplamlari BigInt doner; JSON'a cevrilebilmesi icin.
// (Kurus tutarlari Number.MAX_SAFE_INTEGER'in cok altinda kalir.)
(BigInt.prototype as unknown as { toJSON: () => number }).toJSON = function toJSON(this: bigint) {
  return Number(this);
};

async function bootstrap(): Promise<void> {
  const env = loadEnv();
  process.env.TZ = env.TZ;

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: env.NODE_ENV === 'production' ? ['log', 'warn', 'error'] : ['debug', 'log', 'warn', 'error'],
  });

  // Urun fotograflari sunucunun diskinden servis edilir (internet gerekmez)
  app.useStaticAssets(UPLOAD_DIR, { prefix: '/uploads/', maxAge: '7d' });
  app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: false }));
  // Kasa, tabletler ve mutfak telefonu ayni yerel agdan baglanir; koken
  // kisitlamasi yerine cihaz anahtari + JWT ile korunur.
  app.enableCors({ origin: true, credentials: true });
  app.setGlobalPrefix('api');
  app.enableShutdownHooks();

  // Kafedeki mini PC'de tek surec calisir: derlenmis arayuz de bu sunucudan
  // servis edilir. Boylece kasalar http://<mini-pc>:5180 adresine baglanir,
  // ayrica nginx kurmaya gerek kalmaz.
  const webDist = env.WEB_DIST ? resolve(env.WEB_DIST) : null;
  const hasWeb = webDist !== null && existsSync(join(webDist, 'index.html'));
  if (hasWeb) {
    app.useStaticAssets(webDist, { index: false });
    // Tarayicida sayfa yenilenince (/panel/giderler gibi) yine arayuz acilsin.
    app.use((request: Request, response: Response, next: NextFunction) => {
      if (request.method !== 'GET' || request.path.startsWith('/api') || request.path.startsWith('/uploads')) {
        next();
        return;
      }
      response.sendFile(join(webDist, 'index.html'));
    });
  }

  await app.listen(env.API_PORT, '0.0.0.0');

  const logger = new Logger('DENOOR');
  logger.log(`Sunucu hazir: http://localhost:${env.API_PORT}/api`);
  logger.log(`Yazarkasa surucusu: ${env.OKC_DRIVER}`);
  if (env.WEB_DIST && !hasWeb) {
    logger.warn(`WEB_DIST verildi ama index.html bulunamadi: ${webDist}`);
  } else if (hasWeb) {
    logger.log(`Arayuz servis ediliyor: http://localhost:${env.API_PORT}/`);
  }
}

void bootstrap();
