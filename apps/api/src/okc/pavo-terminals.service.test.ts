import { Logger } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { decryptSecret, encryptSecret } from '../common/crypto';
import type { Env } from '../config/env';
import type { PrismaService } from '../prisma/prisma.service';
import { PavoTerminalsService } from './pavo-terminals.service';

/**
 * Pavo yonlendirmesinin iki kurali korunur:
 *  - eslesmemis / pasif / kapali entegrasyonda fis ESKI yoldan gider
 *  - cihaz anahtari veritabanina ve loglara duz metin olarak dusmez
 */
const SECRET = 'test-pavo-secret-key-123';

function env(overrides: Partial<Env> = {}): Env {
  return {
    PAVO_ENABLED: true,
    PAVO_BASE_URL: 'https://pavo.test/api/',
    PAVO_APP_TOKEN: 'APP-TOKEN',
    PAVO_API_KEY: 'API-KEY',
    PAVO_REFERER_APP: 'Orvia',
    PAVO_REFERER_APP_VERSION: '1.0.0',
    PAVO_SOURCE_FINGERPRINT: 'orvia',
    PAVO_TERMINAL_AUTH: 'bearer',
    PAVO_PAYMENT_TIMEOUT_MS: 180_000,
    PAVO_SECRET_KEY: SECRET,
    ...overrides,
  } as Env;
}

const TERMINAL = {
  id: 'pt-1',
  tenantId: 't-1',
  outletId: 'o-1',
  label: 'Kasa Pavo',
  merchantUid: 'MERCHANT',
  serialNo: 'PAV960000079',
  terminalApiKeyEnc: null as string | null,
  pairingId: 177,
  pairingCode: '529263',
  pairedAt: new Date('2026-10-22T12:00:00Z'),
  active: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

function fakePrisma(terminal: typeof TERMINAL | null) {
  return {
    pavoTerminal: {
      findFirst: vi.fn(async () => terminal),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({ ...TERMINAL, ...data })),
    },
  };
}

const target = { tenantId: 't-1', outletId: 'o-1', deviceId: 'd-1' };

describe('gizli deger sifreleme', () => {
  it('acilir, oynanmis degeri ve yanlis parolayi reddeder', () => {
    const sealed = encryptSecret('terminal-key-1', SECRET);
    expect(sealed.startsWith('v1:')).toBe(true);
    expect(sealed).not.toContain('terminal-key-1');
    expect(decryptSecret(sealed, SECRET)).toBe('terminal-key-1');
    // Ayni deger iki kez ayni sifreli metni vermez (rastgele iv)
    expect(encryptSecret('terminal-key-1', SECRET)).not.toBe(sealed);

    const tampered = sealed.slice(0, -2) + (sealed.endsWith('A') ? 'BB' : 'AA');
    expect(() => decryptSecret(tampered, SECRET)).toThrow();
    expect(() => decryptSecret(sealed, 'baska-parola-baska-parola')).toThrow();
  });
});

describe('Pavo yonlendirmesi', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('entegrasyon kapaliyken veritabanina bile bakmaz', async () => {
    const prisma = fakePrisma(TERMINAL);
    const service = new PavoTerminalsService(env({ PAVO_ENABLED: false }), prisma as unknown as PrismaService);
    expect(await service.driverFor(target)).toBeNull();
    expect(prisma.pavoTerminal.findFirst).not.toHaveBeenCalled();
  });

  it('birimi bilinmeyen istek (acilis, gece isi) Pavo ya gitmez', async () => {
    const prisma = fakePrisma(TERMINAL);
    const service = new PavoTerminalsService(env(), prisma as unknown as PrismaService);
    expect(await service.driverFor({ tenantId: 't-1', outletId: '', deviceId: '' })).toBeNull();
    expect(await service.driverFor(undefined)).toBeNull();
  });

  it('yalniz aktif ve eslesmis cihazi arar; sonucu onbellekte tutar', async () => {
    const prisma = fakePrisma(null);
    const service = new PavoTerminalsService(env(), prisma as unknown as PrismaService);
    expect(await service.driverFor(target)).toBeNull();
    expect(await service.driverFor(target)).toBeNull();
    expect(prisma.pavoTerminal.findFirst).toHaveBeenCalledTimes(1);
    expect(prisma.pavoTerminal.findFirst.mock.calls[0]).toEqual([
      { where: { outletId: 'o-1', active: true, pairedAt: { not: null } } },
    ]);
  });

  it('terminal basina tek surucu kurar (cihaz kuyrugu paylasilir)', async () => {
    const prisma = fakePrisma(TERMINAL);
    const service = new PavoTerminalsService(env(), prisma as unknown as PrismaService);
    const first = await service.driverFor(target);
    const second = await service.driverFor(target);
    expect(first?.name).toBe('pavo-unicloud');
    expect(second).toBe(first);
  });

  describe('cihaz anahtari', () => {
    let logged: string[];

    beforeEach(() => {
      logged = [];
      for (const level of ['log', 'debug', 'warn', 'error', 'verbose'] as const) {
        vi.spyOn(Logger.prototype, level).mockImplementation((message: unknown) => {
          logged.push(String(message));
        });
      }
      vi.stubGlobal('fetch', async (input: string | URL, init?: RequestInit) => {
        const path = String(input).replace('https://pavo.test/api/', '');
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        if (path === 'ApiAuthentication/Authenticate') {
          return Response.json({ accessToken: `access-${body.apiKey as string}` });
        }
        if (path === 'Merchant/TerminalApiKey/CreateTerminalApikeyForUniCloud') {
          return Response.json({ Success: true, Message: null, Data: 'terminal-key-SECRET' });
        }
        return new Response('not found', { status: 404 });
      });
    });

    it('uretilen anahtar sifreli yazilir, loglara dusmez', async () => {
      const prisma = fakePrisma({ ...TERMINAL });
      const service = new PavoTerminalsService(env(), prisma as unknown as PrismaService);
      const driver = await service.driverFor(target);
      await driver!.connect();

      const saved = prisma.pavoTerminal.update.mock.calls[0]?.[0] as {
        where: { id: string };
        data: { terminalApiKeyEnc: string };
      };
      expect(saved.where).toEqual({ id: 'pt-1' });
      expect(saved.data.terminalApiKeyEnc).not.toContain('terminal-key-SECRET');
      expect(decryptSecret(saved.data.terminalApiKeyEnc, SECRET)).toBe('terminal-key-SECRET');

      const all = logged.join('\n');
      for (const secret of ['terminal-key-SECRET', 'APP-TOKEN', 'API-KEY', 'access-']) {
        expect(all).not.toContain(secret);
      }
    });

    it('kayitli anahtari acip kullanir, yenisini uretmez', async () => {
      const prisma = fakePrisma({ ...TERMINAL, terminalApiKeyEnc: encryptSecret('stored-key', SECRET) });
      const service = new PavoTerminalsService(env(), prisma as unknown as PrismaService);
      const driver = await service.driverFor(target);
      await driver!.connect();
      expect(prisma.pavoTerminal.update).not.toHaveBeenCalled();
    });
  });
});
