import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Inject } from '@nestjs/common';
import { effectivePermissions, type DeviceType, type Role } from '@denoor/shared';
import { ENV } from '../config/env.module';
import type { Env } from '../config/env';
import { verifyPin } from '../common/crypto';
import { PrismaService } from '../prisma/prisma.service';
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

  /** PIN ekraninda gosterilecek kullanici listesi (PIN bilgisi ICERMEZ) */
  async loginCandidates(deviceToken: string | undefined) {
    await this.devices.resolveByToken(deviceToken);
    return this.prisma.user.findMany({
      where: { active: true },
      orderBy: [{ role: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, role: true },
    });
  }

  async login(deviceToken: string | undefined, userId: string, pin: string) {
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
    await this.prisma.device.update({
      where: { id: device.id },
      data: { lastSeenAt: new Date() },
    });

    const settings = await this.settings.get();
    const permissions = [
      ...effectivePermissions({
        role: user.role as Role,
        deviceType: device.type as DeviceType,
        managerCanSeeFinance: settings.managerCanSeeFinance,
      }),
    ];

    return {
      ...this.issueTokens(user.id, device.id),
      user: { id: user.id, name: user.name, role: user.role },
      device: { id: device.id, name: device.name, type: device.type },
      permissions,
    };
  }

  /** Acik oturumun ozeti — /auth/me ve login ayni bicimi doner */
  async describeSession(auth: {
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
      permissions: [
        ...effectivePermissions({
          role: auth.role,
          deviceType: auth.deviceType,
          managerCanSeeFinance: settings.managerCanSeeFinance,
        }),
      ],
    };
  }

  async refresh(refreshToken: string) {
    let payload: { sub: string; deviceId: string; type: string };
    try {
      payload = await this.jwt.verifyAsync(refreshToken);
    } catch {
      throw new UnauthorizedException('Oturum yenilenemedi, tekrar giris yapin');
    }
    if (payload.type !== 'refresh') throw new UnauthorizedException('Gecersiz yenileme anahtari');

    const [user, device] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: payload.sub } }),
      this.prisma.device.findUnique({ where: { id: payload.deviceId } }),
    ]);
    if (!user?.active || !device?.active) {
      throw new UnauthorizedException('Kullanici veya cihaz pasif durumda');
    }
    return this.issueTokens(user.id, device.id);
  }

  private issueTokens(userId: string, deviceId: string) {
    const accessToken = this.jwt.sign(
      { sub: userId, deviceId, type: 'access' },
      { expiresIn: this.env.JWT_ACCESS_TTL },
    );
    const refreshToken = this.jwt.sign(
      { sub: userId, deviceId, type: 'refresh' },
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
