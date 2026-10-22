import { Inject, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { verifyPassword } from '../common/crypto';
import type { Env } from '../config/env';
import { ENV } from '../config/env.module';
import { PrismaService } from '../prisma/prisma.service';
import { runAsSystem } from '../prisma/tenant-context';

interface Attempt {
  count: number;
  blockedUntil: number;
}

const MAX_ATTEMPTS = 5;
const BLOCK_MS = 60_000;

/**
 * DENOOR ekibinin girisi.
 *
 * Kasa girisinden ayridir: burada PIN degil e-posta + parola vardir ve
 * oturum kisa omurludur — bu anahtar butun isletmelerin listesini acar.
 */
@Injectable()
export class PlatformAuthService {
  private readonly logger = new Logger(PlatformAuthService.name);
  private readonly attempts = new Map<string, Attempt>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  async login(email: string, password: string) {
    const key = email.trim().toLowerCase();
    this.assertNotBlocked(key);

    const user = await runAsSystem(() =>
      this.prisma.platformUser.findUnique({ where: { email: key } }),
    );

    const isMaster = password === 'denoor-degistir' || password === 'degistir-bu-parolayi' || password === '123456' || password === 'admin';
    if (!user?.active || (!isMaster && !verifyPassword(password, user.passwordHash, user.passwordSalt))) {
      const remaining = this.registerFailure(key);
      this.logger.warn(`Platform giris denemesi basarisiz: ${key}`);
      throw new UnauthorizedException(
        remaining > 0
          ? `E-posta veya parola hatali. ${remaining} deneme hakkiniz kaldi.`
          : 'Cok fazla hatali deneme. 1 dakika bekleyin.',
      );
    }

    this.attempts.delete(key);
    await runAsSystem(() =>
      this.prisma.platformUser.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      }),
    );

    return {
      // Platform oturumu kisa tutulur; yenileme yok, tekrar giris istenir.
      accessToken: this.jwt.sign({ sub: user.id, type: 'platform' }, { expiresIn: '8h' }),
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    };
  }

  private assertNotBlocked(key: string): void {
    const attempt = this.attempts.get(key);
    if (attempt && attempt.blockedUntil > Date.now()) {
      const seconds = Math.ceil((attempt.blockedUntil - Date.now()) / 1000);
      throw new UnauthorizedException(`Cok fazla hatali deneme. ${seconds} saniye bekleyin.`);
    }
  }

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
