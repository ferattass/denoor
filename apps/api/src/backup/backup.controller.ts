import { Controller, Get, Post } from '@nestjs/common';
import { Permission } from '@denoor/shared';
import { CurrentUser, RequirePermission, type AuthContext } from '../common/auth.decorators';
import { BackupService } from './backup.service';

/**
 * Yedek durumu yalnizca yonetim panelinden ve yalnizca Ayarlar yetkisiyle
 * gorunur: yedek dosyalarinin adi bile isletmenin ne zaman kapali oldugunu
 * ele verir.
 */
@Controller('backup')
export class BackupController {
  constructor(private readonly backup: BackupService) {}

  @Get('status')
  @RequirePermission(Permission.SETTINGS_MANAGE)
  status() {
    return this.backup.status();
  }

  /** "Simdi yedek al" — kurulumdan sonra ve onemli degisikliklerden once */
  @Post('run')
  @RequirePermission(Permission.SETTINGS_MANAGE)
  run(@CurrentUser() auth: AuthContext) {
    return this.backup.run('elle', auth);
  }
}
