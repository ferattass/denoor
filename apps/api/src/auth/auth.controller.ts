import { Body, Controller, Get, Headers, Post } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser, Public, type AuthContext } from '../common/auth.decorators';
import { zodBody } from '../common/zod-validation.pipe';
import { AuthService } from './auth.service';

const loginSchema = z.object({
  userId: z.string().min(1, 'Kullanici secilmeli'),
  pin: z.string().regex(/^\d{4,6}$/, 'PIN 4-6 haneli olmali'),
  outletId: z.string().optional(),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(10, 'Yenileme anahtari gecersiz'),
});

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /** PIN ekraninda listelenecek kullanicilar */
  @Public()
  @Get('users')
  users(@Headers('x-device-token') deviceToken?: string) {
    return this.auth.loginCandidates(deviceToken);
  }

  @Public()
  @Post('login')
  login(
    @Body(zodBody(loginSchema)) body: z.infer<typeof loginSchema>,
    @Headers('x-device-token') deviceToken?: string,
  ) {
    return this.auth.login(deviceToken, body.userId, body.pin, body.outletId);
  }

  @Public()
  @Post('refresh')
  refresh(@Body(zodBody(refreshSchema)) body: z.infer<typeof refreshSchema>) {
    return this.auth.refresh(body.refreshToken);
  }

  /**
   * Acik oturumun sahibi ve yetkileri — sayfa yenilendiginde arayuz bunu okur.
   * Yetkiler sunucudan gelir; arayuz kendi kendine yetki uydurmaz.
   */
  @Get('me')
  me(@CurrentUser() auth: AuthContext) {
    return this.auth.describeSession(auth);
  }
}
