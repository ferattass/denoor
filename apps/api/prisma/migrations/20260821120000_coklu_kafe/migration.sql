-- CreateEnum
CREATE TYPE "TenantPlan" AS ENUM ('TRIAL', 'BASIC', 'PRO', 'ENTERPRISE');

-- CreateEnum
CREATE TYPE "TenantStatus" AS ENUM ('TRIAL', 'ACTIVE', 'PAST_DUE', 'SUSPENDED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "PlatformRole" AS ENUM ('OWNER', 'SUPPORT', 'BILLING');

-- CreateEnum
CREATE TYPE "SubscriptionEventType" AS ENUM ('CREATED', 'TRIAL_STARTED', 'ACTIVATED', 'RENEWED', 'PAYMENT_RECEIVED', 'PAYMENT_MISSED', 'PLAN_CHANGED', 'SUSPENDED', 'RESUMED', 'CANCELLED', 'NOTE');

-- DropIndex
DROP INDEX "FiscalDocument_clientRef_key";

-- DropIndex
DROP INDEX "Ingredient_name_key";

-- DropIndex
DROP INDEX "Order_code_key";

-- DropIndex
DROP INDEX "StoreSale_code_key";

-- DropIndex
DROP INDEX "StoreVariant_barcode_key";

-- AlterTable
ALTER TABLE "Area" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Attendance" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "AuditLog" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "CafeTable" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "CashMovement" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Category" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Device" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Expense" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "FiscalDocument" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "GoodsReceipt" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "GoodsReceiptLine" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Ingredient" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "OrderLine" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "RecipeItem" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Refund" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Setting" DROP CONSTRAINT "Setting_pkey",
ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '',
ADD CONSTRAINT "Setting_pkey" PRIMARY KEY ("tenantId", "key");

-- AlterTable
ALTER TABLE "Shift" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "StockCount" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "StockCountLine" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "StockMove" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "StoreProduct" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "StoreReturn" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "StoreReturnLine" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "StoreSale" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "StoreSaleLine" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "StoreStockMove" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "StoreVariant" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "ZReport" ADD COLUMN     "tenantId" TEXT NOT NULL DEFAULT '';

-- CreateTable
CREATE TABLE "Tenant" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "legalName" TEXT,
    "taxNumber" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "city" TEXT,
    "address" TEXT,
    "logoUrl" TEXT,
    "timezone" TEXT NOT NULL DEFAULT 'Europe/Istanbul',
    "currency" TEXT NOT NULL DEFAULT 'TRY',
    "plan" "TenantPlan" NOT NULL DEFAULT 'TRIAL',
    "status" "TenantStatus" NOT NULL DEFAULT 'TRIAL',
    "trialEndsAt" TIMESTAMP(3),
    "currentPeriodStart" TIMESTAMP(3),
    "currentPeriodEnd" TIMESTAMP(3),
    "monthlyFee" INTEGER NOT NULL DEFAULT 0,
    "deviceLimit" INTEGER NOT NULL DEFAULT 0,
    "graceDays" INTEGER NOT NULL DEFAULT 7,
    "lastSeenAt" TIMESTAMP(3),
    "activatedAt" TIMESTAMP(3),
    "suspendedAt" TIMESTAMP(3),
    "suspendReason" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Tenant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlatformUser" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "passwordSalt" TEXT NOT NULL,
    "role" "PlatformRole" NOT NULL DEFAULT 'SUPPORT',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlatformUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubscriptionEvent" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "type" "SubscriptionEventType" NOT NULL,
    "amount" INTEGER,
    "plan" "TenantPlan",
    "periodStart" TIMESTAMP(3),
    "periodEnd" TIMESTAMP(3),
    "note" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SubscriptionEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TenantMetricDaily" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "cafeRevenue" INTEGER NOT NULL DEFAULT 0,
    "storeRevenue" INTEGER NOT NULL DEFAULT 0,
    "revenue" INTEGER NOT NULL DEFAULT 0,
    "expenses" INTEGER NOT NULL DEFAULT 0,
    "materialCost" INTEGER NOT NULL DEFAULT 0,
    "profit" INTEGER NOT NULL DEFAULT 0,
    "orderCount" INTEGER NOT NULL DEFAULT 0,
    "storeSaleCount" INTEGER NOT NULL DEFAULT 0,
    "guestCount" INTEGER NOT NULL DEFAULT 0,
    "avgTicket" INTEGER NOT NULL DEFAULT 0,
    "discountTotal" INTEGER NOT NULL DEFAULT 0,
    "treatTotal" INTEGER NOT NULL DEFAULT 0,
    "voidTotal" INTEGER NOT NULL DEFAULT 0,
    "refundTotal" INTEGER NOT NULL DEFAULT 0,
    "cashDiff" INTEGER NOT NULL DEFAULT 0,
    "laborMinutes" INTEGER NOT NULL DEFAULT 0,
    "laborCost" INTEGER NOT NULL DEFAULT 0,
    "activeDeviceCount" INTEGER NOT NULL DEFAULT 0,
    "computedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TenantMetricDaily_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlatformAuditLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "tenantId" TEXT,
    "action" TEXT NOT NULL,
    "before" JSONB,
    "after" JSONB,
    "ip" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlatformAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Tenant_slug_key" ON "Tenant"("slug");

-- CreateIndex
CREATE INDEX "Tenant_status_plan_idx" ON "Tenant"("status", "plan");

-- CreateIndex
CREATE INDEX "Tenant_currentPeriodEnd_idx" ON "Tenant"("currentPeriodEnd");

-- CreateIndex
CREATE UNIQUE INDEX "PlatformUser_email_key" ON "PlatformUser"("email");

-- CreateIndex
CREATE INDEX "PlatformUser_active_idx" ON "PlatformUser"("active");

-- CreateIndex
CREATE INDEX "SubscriptionEvent_tenantId_createdAt_idx" ON "SubscriptionEvent"("tenantId", "createdAt");

-- CreateIndex
CREATE INDEX "SubscriptionEvent_type_createdAt_idx" ON "SubscriptionEvent"("type", "createdAt");

-- CreateIndex
CREATE INDEX "TenantMetricDaily_day_idx" ON "TenantMetricDaily"("day");

-- CreateIndex
CREATE UNIQUE INDEX "TenantMetricDaily_tenantId_day_key" ON "TenantMetricDaily"("tenantId", "day");

-- CreateIndex
CREATE INDEX "PlatformAuditLog_createdAt_idx" ON "PlatformAuditLog"("createdAt");

-- CreateIndex
CREATE INDEX "PlatformAuditLog_tenantId_createdAt_idx" ON "PlatformAuditLog"("tenantId", "createdAt");

-- CreateIndex
CREATE INDEX "Area_tenantId_idx" ON "Area"("tenantId");

-- CreateIndex
CREATE INDEX "Attendance_tenantId_idx" ON "Attendance"("tenantId");

-- CreateIndex
CREATE INDEX "AuditLog_tenantId_idx" ON "AuditLog"("tenantId");

-- CreateIndex
CREATE INDEX "CafeTable_tenantId_idx" ON "CafeTable"("tenantId");

-- CreateIndex
CREATE INDEX "CashMovement_tenantId_idx" ON "CashMovement"("tenantId");

-- CreateIndex
CREATE INDEX "Category_tenantId_idx" ON "Category"("tenantId");

-- CreateIndex
CREATE INDEX "Device_tenantId_idx" ON "Device"("tenantId");

-- CreateIndex
CREATE INDEX "Expense_tenantId_idx" ON "Expense"("tenantId");

-- CreateIndex
CREATE INDEX "FiscalDocument_tenantId_idx" ON "FiscalDocument"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "FiscalDocument_tenantId_clientRef_key" ON "FiscalDocument"("tenantId", "clientRef");

-- CreateIndex
CREATE INDEX "GoodsReceipt_tenantId_idx" ON "GoodsReceipt"("tenantId");

-- CreateIndex
CREATE INDEX "GoodsReceiptLine_tenantId_idx" ON "GoodsReceiptLine"("tenantId");

-- CreateIndex
CREATE INDEX "Ingredient_tenantId_idx" ON "Ingredient"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "Ingredient_tenantId_name_key" ON "Ingredient"("tenantId", "name");

-- CreateIndex
CREATE INDEX "Order_tenantId_idx" ON "Order"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "Order_tenantId_code_key" ON "Order"("tenantId", "code");

-- CreateIndex
CREATE INDEX "OrderLine_tenantId_idx" ON "OrderLine"("tenantId");

-- CreateIndex
CREATE INDEX "Payment_tenantId_idx" ON "Payment"("tenantId");

-- CreateIndex
CREATE INDEX "Product_tenantId_idx" ON "Product"("tenantId");

-- CreateIndex
CREATE INDEX "RecipeItem_tenantId_idx" ON "RecipeItem"("tenantId");

-- CreateIndex
CREATE INDEX "Refund_tenantId_idx" ON "Refund"("tenantId");

-- CreateIndex
CREATE INDEX "Shift_tenantId_idx" ON "Shift"("tenantId");

-- CreateIndex
CREATE INDEX "StockCount_tenantId_idx" ON "StockCount"("tenantId");

-- CreateIndex
CREATE INDEX "StockCountLine_tenantId_idx" ON "StockCountLine"("tenantId");

-- CreateIndex
CREATE INDEX "StockMove_tenantId_idx" ON "StockMove"("tenantId");

-- CreateIndex
CREATE INDEX "StoreProduct_tenantId_idx" ON "StoreProduct"("tenantId");

-- CreateIndex
CREATE INDEX "StoreReturn_tenantId_idx" ON "StoreReturn"("tenantId");

-- CreateIndex
CREATE INDEX "StoreReturnLine_tenantId_idx" ON "StoreReturnLine"("tenantId");

-- CreateIndex
CREATE INDEX "StoreSale_tenantId_idx" ON "StoreSale"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "StoreSale_tenantId_code_key" ON "StoreSale"("tenantId", "code");

-- CreateIndex
CREATE INDEX "StoreSaleLine_tenantId_idx" ON "StoreSaleLine"("tenantId");

-- CreateIndex
CREATE INDEX "StoreStockMove_tenantId_idx" ON "StoreStockMove"("tenantId");

-- CreateIndex
CREATE INDEX "StoreVariant_tenantId_idx" ON "StoreVariant"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "StoreVariant_tenantId_barcode_key" ON "StoreVariant"("tenantId", "barcode");

-- CreateIndex
CREATE INDEX "User_tenantId_idx" ON "User"("tenantId");

-- CreateIndex
CREATE INDEX "ZReport_tenantId_idx" ON "ZReport"("tenantId");


-- ---------------------------------------------------------------------------
-- VERI GOCU: tek kafelik kurulumu coklu kafeye tasir
--
-- Bu goc oncesinde calisan bir DENOOR kurulumu varsa butun kayitlari
-- "varsayilan isletme"ye baglanir. Yeni (bos) kurulumda hicbir sey yapmaz;
-- kafeyi seed veya platform paneli olusturur.
-- ---------------------------------------------------------------------------

INSERT INTO "Tenant" (
  id, slug, name, plan, status, "activatedAt", "createdAt", "updatedAt"
)
SELECT
  'tenant-varsayilan', 'denoor-merkez', 'DENOOR', 'PRO', 'ACTIVE', now(), now(), now()
WHERE EXISTS (SELECT 1 FROM "User")
   OR EXISTS (SELECT 1 FROM "Product")
   OR EXISTS (SELECT 1 FROM "Device");

UPDATE "Area" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "Attendance" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "AuditLog" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "CafeTable" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "CashMovement" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "Category" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "Device" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "Expense" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "FiscalDocument" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "GoodsReceipt" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "GoodsReceiptLine" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "Ingredient" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "Order" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "OrderLine" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "Payment" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "Product" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "RecipeItem" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "Refund" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "Setting" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "Shift" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "StockCount" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "StockCountLine" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "StockMove" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "StoreProduct" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "StoreReturn" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "StoreReturnLine" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "StoreSale" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "StoreSaleLine" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "StoreStockMove" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "StoreVariant" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "User" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';
UPDATE "ZReport" SET "tenantId" = 'tenant-varsayilan' WHERE "tenantId" = '';

-- Bagsiz kayit kalmadigini dogrula: kalmissa goc burada durur, yarim
-- uygulanmis bir semayla devam etmez.
DO $$
DECLARE
  bagsiz integer;
BEGIN
  SELECT count(*) INTO bagsiz FROM "Area" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "Area" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "Attendance" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "Attendance" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "AuditLog" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "AuditLog" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "CafeTable" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "CafeTable" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "CashMovement" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "CashMovement" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "Category" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "Category" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "Device" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "Device" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "Expense" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "Expense" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "FiscalDocument" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "FiscalDocument" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "GoodsReceipt" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "GoodsReceipt" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "GoodsReceiptLine" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "GoodsReceiptLine" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "Ingredient" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "Ingredient" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "Order" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "Order" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "OrderLine" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "OrderLine" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "Payment" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "Payment" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "Product" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "Product" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "RecipeItem" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "RecipeItem" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "Refund" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "Refund" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "Setting" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "Setting" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "Shift" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "Shift" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "StockCount" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "StockCount" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "StockCountLine" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "StockCountLine" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "StockMove" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "StockMove" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "StoreProduct" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "StoreProduct" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "StoreReturn" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "StoreReturn" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "StoreReturnLine" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "StoreReturnLine" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "StoreSale" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "StoreSale" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "StoreSaleLine" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "StoreSaleLine" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "StoreStockMove" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "StoreStockMove" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "StoreVariant" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "StoreVariant" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "User" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "User" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "ZReport" WHERE "tenantId" = '';
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "ZReport" tablosunda % kayit isletmeye baglanamadi', bagsiz;
  END IF;
END $$;

-- AddForeignKey
ALTER TABLE "SubscriptionEvent" ADD CONSTRAINT "SubscriptionEvent_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubscriptionEvent" ADD CONSTRAINT "SubscriptionEvent_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "PlatformUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TenantMetricDaily" ADD CONSTRAINT "TenantMetricDaily_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlatformAuditLog" ADD CONSTRAINT "PlatformAuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "PlatformUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Device" ADD CONSTRAINT "Device_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Setting" ADD CONSTRAINT "Setting_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Category" ADD CONSTRAINT "Category_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecipeItem" ADD CONSTRAINT "RecipeItem_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Area" ADD CONSTRAINT "Area_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CafeTable" ADD CONSTRAINT "CafeTable_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderLine" ADD CONSTRAINT "OrderLine_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FiscalDocument" ADD CONSTRAINT "FiscalDocument_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Shift" ADD CONSTRAINT "Shift_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CashMovement" ADD CONSTRAINT "CashMovement_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ZReport" ADD CONSTRAINT "ZReport_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ingredient" ADD CONSTRAINT "Ingredient_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMove" ADD CONSTRAINT "StockMove_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceipt" ADD CONSTRAINT "GoodsReceipt_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceiptLine" ADD CONSTRAINT "GoodsReceiptLine_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockCount" ADD CONSTRAINT "StockCount_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockCountLine" ADD CONSTRAINT "StockCountLine_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoreProduct" ADD CONSTRAINT "StoreProduct_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoreVariant" ADD CONSTRAINT "StoreVariant_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoreSale" ADD CONSTRAINT "StoreSale_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoreSaleLine" ADD CONSTRAINT "StoreSaleLine_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoreReturn" ADD CONSTRAINT "StoreReturn_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoreReturnLine" ADD CONSTRAINT "StoreReturnLine_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoreStockMove" ADD CONSTRAINT "StoreStockMove_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

