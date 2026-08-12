import { Controller, Get, Query } from '@nestjs/common';
import { Permission } from '@denoor/shared';
import { RequirePermission } from '../common/auth.decorators';
import { resolveRange as range } from './date-range';
import { ReportsService } from './reports.service';

@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('daily')
  @RequirePermission(Permission.REPORT_DAILY)
  daily(@Query('date') date?: string) {
    return this.reports.daily(date ? new Date(date) : new Date());
  }

  @Get('revenue-series')
  @RequirePermission(Permission.REPORT_DAILY)
  revenueSeries(@Query('from') from?: string, @Query('to') to?: string) {
    return this.reports.revenueSeries(range(from, to));
  }

  @Get('top-products')
  @RequirePermission(Permission.REPORT_DAILY)
  topProducts(@Query('from') from?: string, @Query('to') to?: string, @Query('limit') limit?: string) {
    return this.reports.topProducts(range(from, to), limit ? Number(limit) : 20);
  }

  @Get('hourly')
  @RequirePermission(Permission.REPORT_DAILY)
  hourly(@Query('from') from?: string, @Query('to') to?: string) {
    return this.reports.hourlyDistribution(range(from, to));
  }

  /** Kar/zarar — varsayilan olarak yalnizca isletme sahibi gorur */
  @Get('finance')
  @RequirePermission(Permission.REPORT_FINANCE)
  finance(@Query('from') from?: string, @Query('to') to?: string) {
    return this.reports.finance(range(from, to));
  }

  @Get('stock-value')
  @RequirePermission(Permission.REPORT_FINANCE)
  stockValue() {
    return this.reports.stockValue();
  }

  @Get('audit')
  @RequirePermission(Permission.AUDIT_VIEW)
  audit(@Query('limit') limit?: string, @Query('action') action?: string) {
    return this.reports.auditLog({
      ...(limit ? { limit: Number(limit) } : {}),
      ...(action ? { action } : {}),
    });
  }

  @Get('fiscal-documents')
  @RequirePermission(Permission.REPORT_DAILY)
  fiscalDocuments(@Query('from') from?: string, @Query('to') to?: string) {
    return this.reports.fiscalDocuments(range(from, to));
  }
}
