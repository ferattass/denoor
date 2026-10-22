import { Module } from '@nestjs/common';
import { ExportController } from './export.controller';
import { ExportService } from './export.service';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import { StockAuditService } from './stock-audit.service';
import { TablesReportService } from './tables.service';

@Module({
  controllers: [ReportsController, ExportController],
  providers: [ReportsService, TablesReportService, ExportService, StockAuditService],
  exports: [ReportsService, TablesReportService, StockAuditService],
})
export class ReportsModule {}
