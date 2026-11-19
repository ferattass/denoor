import { Controller, Get, Param, Query } from "@nestjs/common";
import { Permission } from "@denoor/shared";
import { scopedOutlet } from "../common/outlet-scope";
import {
  CurrentUser,
  RequireAnyPermission,
  RequirePermission,
  type AuthContext,
} from "../common/auth.decorators";
import { resolveRange as range } from "./date-range";
import { isPeriodKey, resolvePeriod } from "./period";
import { ReportsService } from "./reports.service";
import { StockAuditService } from "./stock-audit.service";
import { TablesReportService } from "./tables.service";

@Controller("reports")
export class ReportsController {
  constructor(
    private readonly reports: ReportsService,
    private readonly tableReports: TablesReportService,
    private readonly stockAudit: StockAuditService,
  ) {}

  /**
   * Rapor hangi birime bakacak?
   *
   * Kasada oturan kisi YALNIZCA kendi birimini gorur: magaza tezgahi kafenin
   * cirosunu, masa doluluk oranini ve garson performansini gormez; kafe
   * kasasi da magazanin satisini gormez. Herkes kendi gununu kapatabilsin
   * diye rapor kapatilmaz, birime DARALTILIR.
   *
   * Yonetim (kar/zarar yetkisi olan) istedigi birime bakar; birim vermezse
   * butun isletme toplanir. Boylece "personel kendi tarafini, yonetim her
   * seyi gorur" kurali tek yerde durur.
   */
  private birim(auth: AuthContext, istenen?: string): string | undefined {
    return scopedOutlet(auth, istenen);
  }

  /** Kafe urun satis raporu: kafe kasasi ve yonetim */
  @Get("product-sales/cafe")
  @RequirePermission(Permission.REPORT_DAILY, Permission.REPORT_CAFE)
  cafeProductSales(
    @CurrentUser() auth: AuthContext,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("outletId") outletId?: string,
  ) {
    return this.reports.cafeProductSales(
      range(from, to),
      this.birim(auth, outletId),
    );
  }

  /**
   * Magaza urun satis raporu: magaza tezgahi ve yonetim.
   * Kafe kasasi magazanin satisini gormez (bkz. birim()).
   */
  @Get("product-sales/store")
  @RequirePermission(Permission.REPORT_DAILY)
  @RequireAnyPermission(Permission.STORE_SELL, Permission.REPORT_FINANCE)
  storeProductSales(
    @CurrentUser() auth: AuthContext,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("outletId") outletId?: string,
  ) {
    return this.reports.storeProductSales(
      range(from, to),
      this.birim(auth, outletId),
    );
  }

  /** Masalarda su an ne var: acik adisyonlar kalemleriyle (canli) */
  @Get("open-tables")
  @RequirePermission(Permission.REPORT_CAFE)
  openTables(
    @CurrentUser() auth: AuthContext,
    @Query("outletId") outletId?: string,
  ) {
    return this.reports.openTables(this.birim(auth, outletId));
  }

  /** Aralikta kapanan siparisler (kafe + magaza) kalemleriyle */
  @Get("orders")
  @RequirePermission(Permission.REPORT_DAILY)
  orderList(
    @CurrentUser() auth: AuthContext,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("outletId") outletId?: string,
  ) {
    return this.reports.orderList(range(from, to), this.birim(auth, outletId));
  }

  /** Kafede aralikta hic satilmayan urunler */
  @Get("unsold/cafe")
  @RequirePermission(Permission.REPORT_DAILY, Permission.REPORT_CAFE)
  cafeUnsold(
    @CurrentUser() auth: AuthContext,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("outletId") outletId?: string,
  ) {
    return this.reports.cafeUnsold(range(from, to), this.birim(auth, outletId));
  }

  /** Magazada aralikta hic satilmayan urunler (stoklu olanlar ustte) */
  @Get("unsold/store")
  @RequirePermission(Permission.REPORT_DAILY)
  @RequireAnyPermission(Permission.STORE_SELL, Permission.REPORT_FINANCE)
  storeUnsold(
    @CurrentUser() auth: AuthContext,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("outletId") outletId?: string,
  ) {
    return this.reports.storeUnsold(range(from, to), this.birim(auth, outletId));
  }

  /** Yonetim panelinin ana ekrani: kiyaslamali ozet, tek istekte */
  @Get("dashboard")
  @RequirePermission(Permission.REPORT_DAILY)
  dashboard(
    @CurrentUser() auth: AuthContext,
    @Query("date") date?: string,
    @Query("outletId") outletId?: string,
  ) {
    return this.reports.dashboard(
      date ? new Date(date) : new Date(),
      this.birim(auth, outletId),
    );
  }

  /**
   * Masa raporu: hangi masa kac kez doldu, ortalama kac dakika oturuldu,
   * saat basina ne kazandirdi. Gunluk/haftalik/aylik ayni uctan gelir.
   */
  @Get("tables")
  @RequirePermission(Permission.REPORT_CAFE)
  tables(
    @CurrentUser() auth: AuthContext,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("outletId") outletId?: string,
  ) {
    const r = range(from, to);
    return this.tableReports.summary(r.from, r.to, this.birim(auth, outletId));
  }

  /** Tek masanin ziyaret dokumu — "bu masa bugun kac kez doldu" */
  @Get("tables/:tableId/visits")
  @RequirePermission(Permission.REPORT_CAFE)
  tableVisits(
    @Param("tableId") tableId: string,
    @Query("from") from?: string,
    @Query("to") to?: string,
  ) {
    const r = range(from, to);
    return this.tableReports.tableVisits(tableId, r.from, r.to);
  }

  /** Personel performansi: adisyon, ciro, iskonto orani, ortalama sure */
  @Get("staff-performance")
  @RequirePermission(Permission.REPORT_CAFE)
  staffPerformance(
    @CurrentUser() auth: AuthContext,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("outletId") outletId?: string,
  ) {
    const r = range(from, to);
    return this.tableReports.staff(r.from, r.to, this.birim(auth, outletId));
  }

  @Get("daily")
  @RequirePermission(Permission.REPORT_DAILY)
  daily(
    @CurrentUser() auth: AuthContext,
    @Query("date") date?: string,
    @Query("outletId") outletId?: string,
  ) {
    return this.reports.daily(
      date ? new Date(date) : new Date(),
      this.birim(auth, outletId),
    );
  }

  @Get("revenue-series")
  @RequirePermission(Permission.REPORT_DAILY)
  revenueSeries(
    @CurrentUser() auth: AuthContext,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("outletId") outletId?: string,
  ) {
    return this.reports.revenueSeries(
      range(from, to),
      this.birim(auth, outletId),
    );
  }

  @Get("top-products")
  @RequirePermission(Permission.REPORT_DAILY)
  topProducts(
    @CurrentUser() auth: AuthContext,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("limit") limit?: string,
    @Query("outletId") outletId?: string,
  ) {
    return this.reports.topProducts(
      range(from, to),
      limit ? Number(limit) : 20,
      this.birim(auth, outletId),
    );
  }

  @Get("hourly")
  @RequirePermission(Permission.REPORT_DAILY)
  hourly(
    @CurrentUser() auth: AuthContext,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("outletId") outletId?: string,
  ) {
    return this.reports.hourlyDistribution(
      range(from, to),
      this.birim(auth, outletId),
    );
  }

  /** Kar/zarar — varsayilan olarak yalnizca isletme sahibi gorur */
  @Get("finance")
  @RequirePermission(Permission.REPORT_FINANCE)
  finance(@Query("from") from?: string, @Query("to") to?: string) {
    return this.reports.finance(range(from, to));
  }

  @Get("stock-value")
  @RequirePermission(Permission.REPORT_FINANCE)
  stockValue(@Query("outletId") outletId?: string) {
    return this.reports.stockValue(outletId);
  }

  @Get("audit")
  @RequirePermission(Permission.AUDIT_VIEW)
  audit(@Query("limit") limit?: string, @Query("action") action?: string) {
    return this.reports.auditLog({
      ...(limit ? { limit: Number(limit) } : {}),
      ...(action ? { action } : {}),
    });
  }

  /**
   * Stok denetimi — isletme sahibinin uzaktan baktigi rapor.
   *
   * "ne aldik, ne kullandik, ne doktuk, sayimda ne eksik cikti, ne kalmadi"
   * sorularini tek ekranda cevaplar. `period` hazir donem (gun/hafta/ay/yil),
   * verilmezse from/to serbest aralik olarak kullanilir.
   */
  @Get("stock-audit")
  @RequirePermission(Permission.REPORT_FINANCE)
  stockAuditReport(
    @Query("period") period?: string,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("outletId") outletId?: string,
  ) {
    const aralik = isPeriodKey(period)
      ? resolvePeriod(period)
      : range(from, to);
    return this.stockAudit.report(aralik, outletId);
  }

  @Get("fiscal-documents")
  @RequirePermission(Permission.REPORT_DAILY)
  fiscalDocuments(
    @CurrentUser() auth: AuthContext,
    @Query("from") from?: string,
    @Query("to") to?: string,
    @Query("outletId") outletId?: string,
  ) {
    return this.reports.fiscalDocuments(
      range(from, to),
      this.birim(auth, outletId),
    );
  }
}
