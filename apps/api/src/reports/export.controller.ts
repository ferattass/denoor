import { BadRequestException, Controller, ForbiddenException, Get, Param, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { can, Permission } from '@denoor/shared';
import { CurrentUser, RequirePermission, type AuthContext } from '../common/auth.decorators';
import { SettingsService } from '../settings/settings.service';
import { resolveRange } from './date-range';
import { exportFileName, reportToCsv, reportToPreview } from './csv.util';
import { EXPORT_FINANCE_TYPES, EXPORT_TYPES, ExportService, type ExportType } from './export.service';
import { scopedOutlet } from '../common/outlet-scope';

/** ":type" parametresinin gecerli bir rapor turu olup olmadigini kontrol eder */
function parseType(value: string): ExportType {
  if ((EXPORT_TYPES as readonly string[]).includes(value)) return value as ExportType;
  throw new BadRequestException(
    `Bilinmeyen rapor turu: ${value}. Gecerli turler: ${EXPORT_TYPES.join(', ')}`,
  );
}

/**
 * Rapor disa aktarma uclari — Excel (CSV) indirme ve yazdirma on izlemesi.
 *
 * Rota `reports` altindaki mevcut ekranlarla ayni yetki mantigini kullanir;
 * yalnizca kar/zarar ve stok degeri REPORT_FINANCE ister (bkz.
 * EXPORT_FINANCE_TYPES) — bu yuzden tek route'ta REQUIRE_PERMISSION sabit
 * yazilamaz, kontrol PermissionsGuard'in kullandigi ayni kural motoruyla
 * (effectivePermissions) burada tekrar calistirilir.
 */
@Controller('reports/export')
export class ExportController {
  constructor(
    private readonly exportService: ExportService,
    private readonly settings: SettingsService,
  ) {}

  /** Yetkiyi rapor turune gore dogrular; finans/stok icin REPORT_FINANCE ister */
  private async assertAllowed(type: ExportType, auth: AuthContext): Promise<void> {
    if (!EXPORT_FINANCE_TYPES.has(type)) return;

    const settings = await this.settings.get();
    const allowed = can(
      { role: auth.role, deviceType: auth.deviceType },
      Permission.REPORT_FINANCE,
    );
    if (!allowed) {
      throw new ForbiddenException(
        `Bu raporu disa aktarma yetkiniz yok (${auth.role} / ${auth.deviceName}). Isletme sahibine bildirin.`,
      );
    }
  }

  /** Excel/CSV indirme. Turkce Excel'de dogru acilmasi icin bkz. csv.util.ts */
  @Get(':type')
  @RequirePermission(Permission.REPORT_DAILY)
  async download(
    @Param('type') typeParam: string,
    @CurrentUser() auth: AuthContext,
    @Res() res: Response,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('outletId') outletId?: string,
  ): Promise<void> {
    const type = parseType(typeParam);
    await this.assertAllowed(type, auth);

    const range = resolveRange(from, to);
    const report = await this.exportService.build(type, range, scopedOutlet(auth, outletId));
    const csv = reportToCsv(report);
    const filename = exportFileName(type, range.from, range.to);

    res.set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    });
    res.send(Buffer.from(csv, 'utf8'));
  }

  /** Yazdirma ekranindaki on izleme icin ayni raporun JSON hali */
  @Get(':type/preview')
  @RequirePermission(Permission.REPORT_DAILY)
  async preview(
    @Param('type') typeParam: string,
    @CurrentUser() auth: AuthContext,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('outletId') outletId?: string,
  ) {
    const type = parseType(typeParam);
    await this.assertAllowed(type, auth);

    const range = resolveRange(from, to);
    const report = await this.exportService.build(type, range, scopedOutlet(auth, outletId));
    return reportToPreview(report);
  }
}
