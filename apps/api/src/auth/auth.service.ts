import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Inject } from '@nestjs/common';
import { effectivePermissions, loginRolesFor, type DeviceType, type Role } from '@denoor/shared';
import { ENV } from '../config/env.module';
import type { Env } from '../config/env';
import { verifyPin } from '../common/crypto';
import { PrismaService } from '../prisma/prisma.service';
import { runAsSystem, runAsTenant } from '../prisma/tenant-context';
import { SettingsService } from '../settings/settings.service';
import { DevicesService } from '../devices/devices.service';

/** Ust uste hatali PIN denemesini yavaslatan basit sayac */
interface Attempt {
  count: number;
  blockedUntil: number;
}

const MAX_ATTEMPTS = 5;
const BLOCK_MS = 30_000;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly attempts = new Map<string, Attempt>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly devices: DevicesService,
    private readonly settings: SettingsService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  /**
   * PIN ekraninin ihtiyaci olan her sey (PIN bilgisi ICERMEZ).
   *
   * Kullanici listesiyle birlikte CIHAZIN KIMLIGI de doner. Ayni adres bes
   * ayri cihazda acildigi icin, giris ekrani hangi cihazda oldugunu
   * soylemezse personel neye baktigini bilemiyor.
   */
  async loginCandidates(deviceToken: string | undefined) {
    const device = await this.devices.resolveByToken(deviceToken);
    const [outlet, users, tenant] = await Promise.all([
      device.outletId
        ? this.prisma.outlet.findUnique({
            where: { id: device.outletId },
            select: { name: true },
          })
        : Promise.resolve(null),
      // Yalnizca O CIHAZA ait roller listelenir. Kafe kasasinda tek "Kafe"
      // karti cikar; kasiyer her acilista 13 kisilik listeden kendini
      // aramaz. Mutfak ve magazada kisi secilir, cunku stok hareketinin ve
      // puantajin kime yazildigi onemlidir.
      this.prisma.user.findMany({
        where: { active: true, role: { in: [...loginRolesFor(device.type as DeviceType)] } },
        orderBy: [{ role: 'asc' }, { name: 'asc' }],
        select: { id: true, name: true, role: true },
      }),
      // Giris ekrani kafenin adini gosterir (DENOOR'da DENOOR)
      runAsSystem(() =>
        this.prisma.tenant.findUnique({ where: { id: device.tenantId }, select: { name: true } }),
      ),
    ]);

    return {
      device: { name: device.name, type: device.type, outlet: outlet?.name ?? null },
      tenant: tenant ? { name: tenant.name } : null,
      users,
    };
  }

  async login(deviceToken: string | undefined, userId: string, pin: string, outletId?: string) {
    const device = await this.devices.resolveByToken(deviceToken);
    const key = `${device.id}:${userId}`;
    this.assertNotBlocked(key);

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user?.active || !verifyPin(pin, user.pinHash, user.pinSalt)) {
      const remaining = this.registerFailure(key);
      this.logger.warn(`Hatali PIN denemesi: ${device.name} / ${userId}`);
      throw new UnauthorizedException(
        remaining > 0
          ? `PIN hatali. ${remaining} deneme hakkiniz kaldi.`
          : 'Cok fazla hatali deneme. 30 saniye bekleyin.',
      );
    }

    this.attempts.delete(key);
    const now = new Date();
    await Promise.all([
      this.prisma.device.update({ where: { id: device.id }, data: { lastSeenAt: now } }),
      // Platform panelindeki "bu kafe calisiyor mu" gostergesi buradan beslenir.
      runAsSystem(() =>
        this.prisma.tenant.update({
          where: { id: device.tenantId },
          data: { lastSeenAt: now },
        }),
      ),
    ]);

    const settings = await this.settings.get();
    const permissions = [
      ...effectivePermissions({
        role: user.role as Role,
        deviceType: device.type as DeviceType,
      }),
    ];

    return {
      ...this.issueTokens(user.id, device.id, device.tenantId),
      user: { id: user.id, name: user.name, role: user.role },
      device: { id: device.id, name: device.name, type: device.type },
      outlet: await this.describeOutlet(device.outletId ?? outletId!, device.tenantId),
      tenant: await this.describeTenant(device.tenantId),
      permissions,
    };
  }

  /** Cihazin bagli oldugu birim */
  private async describeOutlet(outletId: string, tenantId: string) {
    const outlet = await runAsSystem(() =>
      this.prisma.outlet.findUnique({
        where: { id: outletId },
        select: { id: true, name: true, kind: true, tenantId: true },
      }),
    );
    // Istemcinin verdigi birim baska kafeninse "yok" sayilir.
    if (!outlet || outlet.tenantId !== tenantId) throw new UnauthorizedException('Cihazin birimi bulunamadi');
    return { id: outlet.id, name: outlet.name, kind: outlet.kind };
  }

  /**
   * Isletmenin abonelik durumu — arayuz bunu ust seritte gosterir.
   * Odeme gecikince personel de gorsun ki sahibi haberdar olsun.
   */
  private async describeTenant(tenantId: string) {
    const tenant = await runAsSystem(() =>
      this.prisma.tenant.findUnique({
        where: { id: tenantId },
        select: {
          id: true,
          name: true,
          slug: true,
          logoUrl: true,
          plan: true,
          status: true,
          trialEndsAt: true,
          currentPeriodEnd: true,
        },
      }),
    );
    if (!tenant) throw new UnauthorizedException('Isletme bulunamadi');
    return tenant;
  }

  /** Acik oturumun ozeti — /auth/me ve login ayni bicimi doner */
  async describeSession(auth: {
    tenantId: string;
    outletId: string;
    outletName: string;
    outletKind: 'CAFE' | 'STORE';
    userId: string;
    userName: string;
    role: Role;
    deviceId: string;
    deviceName: string;
    deviceType: DeviceType;
  }) {
    const settings = await this.settings.get();
    return {
      user: { id: auth.userId, name: auth.userName, role: auth.role },
      device: { id: auth.deviceId, name: auth.deviceName, type: auth.deviceType },
      outlet: { id: auth.outletId, name: auth.outletName, kind: auth.outletKind },
      // Abonelik durumu her sayfa yenilemesinde tazelenir; odeme gecikince
      // isletme bunu ekranin ustunde gorur.
      tenant: await this.describeTenant(auth.tenantId),
      permissions: [
        ...effectivePermissions({
          role: auth.role,
          deviceType: auth.deviceType,
          }),
      ],
    };
  }

  async refresh(refreshToken: string) {
    let payload: { sub: string; deviceId: string; tenantId?: string; type: string };
    try {
      payload = await this.jwt.verifyAsync(refreshToken);
    } catch {
      throw new UnauthorizedException('Oturum yenilenemedi, tekrar giris yapin');
    }
    if (payload.type !== 'refresh') throw new UnauthorizedException('Gecersiz yenileme anahtari');
    if (!payload.tenantId) throw new UnauthorizedException('Oturum eski surumden kalma, tekrar giris yapin');

    // Yenileme baglami middleware'de kurulamaz (Authorization basligi yok),
    // bu yuzden token'daki isletme burada acikca uygulanir.
    const { user, device } = await runAsTenant(payload.tenantId, async () => {
      const [foundUser, foundDevice] = await Promise.all([
        this.prisma.user.findUnique({ where: { id: payload.sub } }),
        this.prisma.device.findUnique({ where: { id: payload.deviceId } }),
      ]);
      return { user: foundUser, device: foundDevice };
    });

    if (!user?.active || !device?.active) {
      throw new UnauthorizedException('Kullanici veya cihaz pasif durumda');
    }
    return this.issueTokens(user.id, device.id, device.tenantId);
  }

  private issueTokens(userId: string, deviceId: string, tenantId: string) {
    const accessToken = this.jwt.sign(
      { sub: userId, deviceId, tenantId, type: 'access' },
      { expiresIn: this.env.JWT_ACCESS_TTL },
    );
    const refreshToken = this.jwt.sign(
      { sub: userId, deviceId, tenantId, type: 'refresh' },
      { expiresIn: this.env.JWT_REFRESH_TTL },
    );
    return { accessToken, refreshToken };
  }

  private assertNotBlocked(key: string): void {
    const attempt = this.attempts.get(key);
    if (attempt && attempt.blockedUntil > Date.now()) {
      const seconds = Math.ceil((attempt.blockedUntil - Date.now()) / 1000);
      throw new UnauthorizedException(`Cok fazla hatali deneme. ${seconds} saniye bekleyin.`);
    }
  }

  /** Kalan deneme hakkini doner */
  private registerFailure(key: string): number {
    const attempt = this.attempts.get(key) ?? { count: 0, blockedUntil: 0 };
    attempt.count += 1;
    if (attempt.count >= MAX_ATTEMPTS) {
      attempt.blockedUntil = Date.now() + BLOCK_MS;
      attempt.count = 0;
      this.attempts.set(key, attempt);
      return 0;
    }
    this.attempts.set(key, attempt);
    return MAX_ATTEMPTS - attempt.count;
  }
}
