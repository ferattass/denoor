import { Body, Controller, Delete, Get, Headers, Post } from '@nestjs/common';
import { Permission } from '@denoor/shared';
import { z } from 'zod';
import { CurrentUser, RequirePermission, type AuthContext } from '../common/auth.decorators';
import { zodBody } from '../common/zod-validation.pipe';
import { NotificationsService } from './notifications.service';

/** Tarayicinin `PushSubscription.toJSON()` ciktisi */
const subscribeSchema = z.object({
  endpoint: z.string().url().max(1000),
  keys: z.object({
    // 65 baytlik anahtar base64url'de 87 karakter; 16 baytlik sir 22
    p256dh: z.string().min(80).max(200),
    auth: z.string().min(16).max(100),
  }),
});

const removeSchema = z.object({
  endpoint: z.string().min(1).max(1000),
});

/** Isletme sahibinin telefonuna kasa bildirimleri (Web Push) */
@Controller('notifications')
@RequirePermission(Permission.REPORT_DAILY)
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  /** Tarayici abone olurken `applicationServerKey` olarak kullanir */
  @Get('vapid-public-key')
  publicKey() {
    return { publicKey: this.notifications.publicKey };
  }

  @Post('subscriptions')
  subscribe(
    @CurrentUser() auth: AuthContext,
    @Body(zodBody(subscribeSchema)) body: z.infer<typeof subscribeSchema>,
    @Headers('user-agent') userAgent?: string,
  ) {
    return this.notifications.subscribe(auth, body, userAgent);
  }

  @Delete('subscriptions')
  unsubscribe(
    @CurrentUser() auth: AuthContext,
    @Body(zodBody(removeSchema)) body: z.infer<typeof removeSchema>,
  ) {
    return this.notifications.unsubscribe(auth, body.endpoint);
  }

  @Post('test')
  test(@CurrentUser() auth: AuthContext) {
    return this.notifications.sendTest(auth);
  }
}
