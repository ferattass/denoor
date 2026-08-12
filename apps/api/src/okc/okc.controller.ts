import { Controller, Get, Post } from '@nestjs/common';
import { Permission } from '@denoor/shared';
import { RequirePermission } from '../common/auth.decorators';
import { OkcService } from './okc.service';

@Controller('okc')
export class OkcController {
  constructor(private readonly okc: OkcService) {}

  /** Kasa ekranindaki yazarkasa rozeti bunu okur */
  @Get('status')
  async status() {
    const status = await this.okc.status(true);
    return { ...status, driver: this.okc.name, fiscal: this.okc.isFiscal };
  }

  @Post('drawer')
  @RequirePermission(Permission.CASH_DRAWER_OPEN)
  async openDrawer() {
    await this.okc.openDrawer();
    return { ok: true };
  }
}
