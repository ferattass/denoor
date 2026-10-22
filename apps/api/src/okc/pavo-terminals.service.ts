import { BadRequestException, Inject, Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import type { PavoTerminal } from '@prisma/client';
import { OkcError, PavoUniCloudDriver } from '@denoor/okc';
import { decryptSecret, encryptSecret } from '../common/crypto';
import { ENV } from '../config/env.module';
import type { Env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import { runAsTenant } from '../prisma/tenant-context';
import type { OkcRequestTarget } from './okc-context';

/** Panelde gosterilen hali — anahtar asla disari cikmaz */
export interface PavoTerminalView {
  id: string;
  outletId: string;
  label: string;
  merchantUid: string;
  serialNo: string;
  active: boolean;
  paired: boolean;
  pairingCode: string | null;
  pairedAt: Date | null;
  hasTerminalKey: boolean;
}

/**
 * Birimlerin Pavo cihazlari.
 *
 * Bir birimde aktif ve ESLESMIS bir Pavo kaydi varsa o birimin mali fisleri
 * Pavo bulutuna gider (OkcService bunu sorar). Kayit yoksa, eslesme bitmemisse
 * ya da PAVO_ENABLED kapaliysa hicbir sey degismez: eski surucu calisir.
 *
 * Surucu terminal basina BIR kez kurulur ve saklanir. Iki neden var:
 * surucu ayni cihaza giden talepleri kendi icinde siraya koyar (iki kasa ayni
 * anda odeme gonderirse cihaz karismasin) ve yetki tokenini tutar.
 */
@Injectable()
export class PavoTerminalsService {
  private readonly logger = new Logger(PavoTerminalsService.name);
  /** outletId -> aktif ve eslesmis terminal (yoksa null) */
  private readonly byOutlet = new Map<string, { terminal: PavoTerminal | null; at: number }>();
  /** terminalId -> surucu */
  private readonly drivers = new Map<string, { driver: PavoUniCloudDriver; signature: string }>();
  private static readonly CACHE_MS = 60_000;

  constructor(
    @Inject(ENV) private readonly env: Env,
    private readonly prisma: PrismaService,
  ) {}

  get enabled(): boolean {
    return this.env.PAVO_ENABLED;
  }

  /** Bu istegin birimi Pavo'ya mi bagli; bagliysa surucusu */
  async driverFor(target: OkcRequestTarget | undefined): Promise<PavoUniCloudDriver | null> {
    if (!this.enabled || !target?.outletId) return null;
    const terminal = await this.terminalOf(target.tenantId, target.outletId);
    return terminal ? this.driverOf(terminal) : null;
  }

  // ------------------------------------------------------------ panel islemleri

  async list(tenantId: string): Promise<PavoTerminalView[]> {
    const rows = await runAsTenant(tenantId, () =>
      this.prisma.pavoTerminal.findMany({ orderBy: [{ outletId: 'asc' }, { createdAt: 'asc' }] }),
    );
    return rows.map(view);
  }

  async create(
    tenantId: string,
    input: { outletId: string; label: string; merchantUid: string; serialNo: string },
  ): Promise<PavoTerminalView> {
    const serialNo = input.serialNo.trim().toUpperCase();
    const created = await runAsTenant(tenantId, async () => {
      const outlet = await this.prisma.outlet.findUnique({ where: { id: input.outletId } });
      if (!outlet) throw new NotFoundException('Birim bulunamadi');
      // Bir birimde tek aktif Pavo: fisin hangi cihazdan cikacagi belirsiz kalmasin.
      const existing = await this.prisma.pavoTerminal.findFirst({
        where: { outletId: input.outletId, active: true },
      });
      if (existing) {
        throw new BadRequestException(`Bu birimde zaten aktif bir Pavo cihazi var (${existing.serialNo})`);
      }
      return this.prisma.pavoTerminal.create({
        data: {
          outletId: input.outletId,
          label: input.label.trim(),
          merchantUid: input.merchantUid.trim(),
          serialNo,
        },
      });
    }).catch((error: unknown) => {
      if ((error as { code?: string }).code === 'P2002') {
        throw new BadRequestException(`${serialNo} seri numarali cihaz baska bir kayitta tanimli`);
      }
      throw error;
    });
    this.forget(created);
    return view(created);
  }

  /**
   * Eslestirmeyi baslatir. Donen kod Pavo cihazinin ekraninda onaylanir;
   * onaydan sonra `checkPairing` ile kayit eslesmis olarak isaretlenir.
   */
  async startPairing(tenantId: string, terminalId: string): Promise<PavoTerminalView> {
    const terminal = await this.find(tenantId, terminalId);
    if (!terminal.active) throw new BadRequestException('Pasif cihaz eslestirilemez');
    const pairing = await this.callCloud(() => this.driverOf(terminal).pair(terminal.outletId));
    const updated = await runAsTenant(tenantId, () =>
      this.prisma.pavoTerminal.update({
        where: { id: terminal.id },
        data: {
          pairingId: pairing.pairingId,
          pairingCode: pairing.pairingCode,
          pairedAt: pairing.approved ? (pairing.approvedAt ?? new Date()) : null,
        },
      }),
    );
    this.forget(updated);
    return view(updated);
  }

  async checkPairing(tenantId: string, terminalId: string): Promise<PavoTerminalView> {
    const terminal = await this.find(tenantId, terminalId);
    if (terminal.pairingId === null) throw new BadRequestException('Once eslestirme baslatilmali');
    const pairing = await this.callCloud(() => this.driverOf(terminal).checkPairing(terminal.pairingId!));
    const updated = await runAsTenant(tenantId, () =>
      this.prisma.pavoTerminal.update({
        where: { id: terminal.id },
        data: {
          pairedAt: pairing.approved && pairing.active ? (pairing.approvedAt ?? new Date()) : null,
        },
      }),
    );
    this.forget(updated);
    return view(updated);
  }

  /** Cihazi devreden cikarir; birimin fisleri eski yoldan gitmeye devam eder */
  async deactivate(tenantId: string, terminalId: string): Promise<PavoTerminalView> {
    // Entegrasyon kapaliyken de cihaz devreden cikarilabilmeli.
    const terminal = await this.find(tenantId, terminalId, false);
    const updated = await runAsTenant(tenantId, () =>
      this.prisma.pavoTerminal.update({ where: { id: terminal.id }, data: { active: false } }),
    );
    this.forget(updated);
    return view(updated);
  }

  // ------------------------------------------------------------ ic isler

  private async find(tenantId: string, terminalId: string, requireEnabled = true): Promise<PavoTerminal> {
    if (requireEnabled && !this.enabled) throw new BadRequestException('Pavo entegrasyonu sunucuda kapali (PAVO_ENABLED)');
    const terminal = await runAsTenant(tenantId, () =>
      this.prisma.pavoTerminal.findUnique({ where: { id: terminalId } }),
    );
    if (!terminal) throw new NotFoundException('Pavo cihazi bulunamadi');
    return terminal;
  }

  private async terminalOf(tenantId: string, outletId: string): Promise<PavoTerminal | null> {
    const cached = this.byOutlet.get(outletId);
    if (cached && Date.now() - cached.at < PavoTerminalsService.CACHE_MS) return cached.terminal;

    const terminal = await runAsTenant(tenantId, () =>
      this.prisma.pavoTerminal.findFirst({
        where: { outletId, active: true, pairedAt: { not: null } },
      }),
    );
    this.byOutlet.set(outletId, { terminal, at: Date.now() });
    return terminal;
  }

  private driverOf(terminal: PavoTerminal): PavoUniCloudDriver {
    // Isyeri ya da seri no degistiyse eski surucunun tokeni de gecersizdir.
    const signature = `${terminal.merchantUid}|${terminal.serialNo}`;
    const cached = this.drivers.get(terminal.id);
    if (cached?.signature === signature) return cached.driver;

    const secret = this.env.PAVO_SECRET_KEY!;
    let terminalApiKey: string | undefined;
    if (terminal.terminalApiKeyEnc) {
      try {
        terminalApiKey = decryptSecret(terminal.terminalApiKeyEnc, secret);
      } catch {
        // Parola degismis: anahtar acilamiyor. Yenisi uretilir, eskisi ezilir.
        this.logger.warn(`Pavo cihaz anahtari acilamadi, yeniden uretilecek: ${terminal.serialNo}`);
      }
    }

    const driver = new PavoUniCloudDriver({
      baseUrl: this.env.PAVO_BASE_URL,
      appToken: this.env.PAVO_APP_TOKEN!,
      apiKey: this.env.PAVO_API_KEY!,
      merchantUid: terminal.merchantUid,
      serialNo: terminal.serialNo,
      ...(terminalApiKey ? { terminalApiKey } : {}),
      onTerminalApiKey: async (key) => {
        await runAsTenant(terminal.tenantId, () =>
          this.prisma.pavoTerminal.update({
            where: { id: terminal.id },
            data: { terminalApiKeyEnc: encryptSecret(key, secret) },
          }),
        );
      },
      sourceFingerprint: this.env.PAVO_SOURCE_FINGERPRINT,
      terminalReference: terminal.label,
      refererApp: this.env.PAVO_REFERER_APP,
      refererAppVersion: this.env.PAVO_REFERER_APP_VERSION,
      terminalAuth: this.env.PAVO_TERMINAL_AUTH,
      paymentTimeoutMs: this.env.PAVO_PAYMENT_TIMEOUT_MS,
      // Yalnizca olay adi loglanir; govde token ve anahtar tasiyabilir.
      logger: (event) => this.logger.debug(`${terminal.serialNo} ${event}`),
    });
    this.drivers.set(terminal.id, { driver, signature });
    return driver;
  }

  /** Kayit degisti: birim onbellegi dusurulur, pasiflesen cihazin surucusu atilir */
  private forget(terminal: PavoTerminal): void {
    this.byOutlet.delete(terminal.outletId);
    if (!terminal.active) this.drivers.delete(terminal.id);
  }

  private async callCloud<T>(task: () => Promise<T>): Promise<T> {
    try {
      return await task();
    } catch (error) {
      if (error instanceof OkcError) throw new ServiceUnavailableException(error.userMessage);
      throw error;
    }
  }
}

function view(terminal: PavoTerminal): PavoTerminalView {
  return {
    id: terminal.id,
    outletId: terminal.outletId,
    label: terminal.label,
    merchantUid: terminal.merchantUid,
    serialNo: terminal.serialNo,
    active: terminal.active,
    paired: terminal.pairedAt !== null,
    pairingCode: terminal.pairingCode,
    pairedAt: terminal.pairedAt,
    hasTerminalKey: terminal.terminalApiKeyEnc !== null,
  };
}
