-- DropIndex
DROP INDEX "StoreVariant_stock_idx";

-- AlterTable
ALTER TABLE "Area" ADD COLUMN     "outletId" TEXT;

-- AlterTable
ALTER TABLE "Attendance" ADD COLUMN     "outletId" TEXT;

-- AlterTable
ALTER TABLE "CafeTable" ADD COLUMN     "outletId" TEXT;

-- AlterTable
ALTER TABLE "CashMovement" ADD COLUMN     "outletId" TEXT;

-- AlterTable
ALTER TABLE "Device" ADD COLUMN     "outletId" TEXT;

-- AlterTable
ALTER TABLE "Expense" ADD COLUMN     "outletId" TEXT;

-- AlterTable
ALTER TABLE "FiscalDocument" ADD COLUMN     "outletId" TEXT;

-- AlterTable
ALTER TABLE "GoodsReceipt" ADD COLUMN     "outletId" TEXT;

-- AlterTable
ALTER TABLE "GoodsReceiptLine" ADD COLUMN     "outletId" TEXT;

-- AlterTable
-- (stok sutunlari goc sonunda dusurulur)

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "outletId" TEXT;

-- AlterTable
ALTER TABLE "OrderLine" ADD COLUMN     "outletId" TEXT;

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "outletId" TEXT;

-- AlterTable
ALTER TABLE "Refund" ADD COLUMN     "outletId" TEXT;

-- AlterTable
ALTER TABLE "Shift" ADD COLUMN     "outletId" TEXT;

-- AlterTable
ALTER TABLE "StockCount" ADD COLUMN     "outletId" TEXT;

-- AlterTable
ALTER TABLE "StockCountLine" ADD COLUMN     "outletId" TEXT;

-- AlterTable
ALTER TABLE "StockMove" ADD COLUMN     "outletId" TEXT;

-- AlterTable
ALTER TABLE "StoreReturn" ADD COLUMN     "outletId" TEXT;

-- AlterTable
ALTER TABLE "StoreReturnLine" ADD COLUMN     "outletId" TEXT;

-- AlterTable
ALTER TABLE "StoreSale" ADD COLUMN     "outletId" TEXT;

-- AlterTable
ALTER TABLE "StoreSaleLine" ADD COLUMN     "outletId" TEXT;

-- AlterTable
ALTER TABLE "StoreStockMove" ADD COLUMN     "outletId" TEXT;

-- AlterTable
-- (stok sutunlari goc sonunda dusurulur)

-- AlterTable
ALTER TABLE "ZReport" ADD COLUMN     "outletId" TEXT;

-- CreateTable
CREATE TABLE "Outlet" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL DEFAULT '',
    "name" TEXT NOT NULL,
    "kind" "SalesChannel" NOT NULL,
    "code" TEXT,
    "address" TEXT,
    "phone" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Outlet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OutletUser" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL DEFAULT '',
    "outletId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "OutletUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IngredientStock" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL DEFAULT '',
    "outletId" TEXT NOT NULL,
    "ingredientId" TEXT NOT NULL,
    "currentQty" DECIMAL(12,3) NOT NULL DEFAULT 0,
    "criticalQty" DECIMAL(12,3) NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IngredientStock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VariantStock" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL DEFAULT '',
    "outletId" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "stock" INTEGER NOT NULL DEFAULT 0,
    "criticalStock" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VariantStock_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Outlet_tenantId_active_sortOrder_idx" ON "Outlet"("tenantId", "active", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "Outlet_tenantId_name_key" ON "Outlet"("tenantId", "name");

-- CreateIndex
CREATE INDEX "OutletUser_tenantId_idx" ON "OutletUser"("tenantId");

-- CreateIndex
CREATE INDEX "OutletUser_userId_idx" ON "OutletUser"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "OutletUser_outletId_userId_key" ON "OutletUser"("outletId", "userId");

-- CreateIndex
CREATE INDEX "IngredientStock_tenantId_idx" ON "IngredientStock"("tenantId");

-- CreateIndex
CREATE INDEX "IngredientStock_outletId_idx" ON "IngredientStock"("outletId");

-- CreateIndex
CREATE UNIQUE INDEX "IngredientStock_outletId_ingredientId_key" ON "IngredientStock"("outletId", "ingredientId");

-- CreateIndex
CREATE INDEX "VariantStock_tenantId_idx" ON "VariantStock"("tenantId");

-- CreateIndex
CREATE INDEX "VariantStock_outletId_stock_idx" ON "VariantStock"("outletId", "stock");

-- CreateIndex
CREATE UNIQUE INDEX "VariantStock_outletId_variantId_key" ON "VariantStock"("outletId", "variantId");

-- CreateIndex
CREATE INDEX "Area_outletId_idx" ON "Area"("outletId");

-- CreateIndex
CREATE INDEX "Attendance_outletId_idx" ON "Attendance"("outletId");

-- CreateIndex
CREATE INDEX "CafeTable_outletId_idx" ON "CafeTable"("outletId");

-- CreateIndex
CREATE INDEX "CashMovement_outletId_idx" ON "CashMovement"("outletId");

-- CreateIndex
CREATE INDEX "Device_outletId_idx" ON "Device"("outletId");

-- CreateIndex
CREATE INDEX "Expense_outletId_idx" ON "Expense"("outletId");

-- CreateIndex
CREATE INDEX "FiscalDocument_outletId_idx" ON "FiscalDocument"("outletId");

-- CreateIndex
CREATE INDEX "GoodsReceipt_outletId_idx" ON "GoodsReceipt"("outletId");

-- CreateIndex
CREATE INDEX "GoodsReceiptLine_outletId_idx" ON "GoodsReceiptLine"("outletId");

-- CreateIndex
CREATE INDEX "Order_outletId_idx" ON "Order"("outletId");

-- CreateIndex
CREATE INDEX "OrderLine_outletId_idx" ON "OrderLine"("outletId");

-- CreateIndex
CREATE INDEX "Payment_outletId_idx" ON "Payment"("outletId");

-- CreateIndex
CREATE INDEX "Refund_outletId_idx" ON "Refund"("outletId");

-- CreateIndex
CREATE INDEX "Shift_outletId_idx" ON "Shift"("outletId");

-- CreateIndex
CREATE INDEX "StockCount_outletId_idx" ON "StockCount"("outletId");

-- CreateIndex
CREATE INDEX "StockCountLine_outletId_idx" ON "StockCountLine"("outletId");

-- CreateIndex
CREATE INDEX "StockMove_outletId_idx" ON "StockMove"("outletId");

-- CreateIndex
CREATE INDEX "StoreReturn_outletId_idx" ON "StoreReturn"("outletId");

-- CreateIndex
CREATE INDEX "StoreReturnLine_outletId_idx" ON "StoreReturnLine"("outletId");

-- CreateIndex
CREATE INDEX "StoreSale_outletId_idx" ON "StoreSale"("outletId");

-- CreateIndex
CREATE INDEX "StoreSaleLine_outletId_idx" ON "StoreSaleLine"("outletId");

-- CreateIndex
CREATE INDEX "StoreStockMove_outletId_idx" ON "StoreStockMove"("outletId");

-- CreateIndex
CREATE INDEX "ZReport_outletId_idx" ON "ZReport"("outletId");


-- ---------------------------------------------------------------------------
-- VERI GOCU: tek birimli kurulumu coklu birime tasir
--
-- Her isletmeye "Kafe" ve "Magaza" birimi acilir, mevcut kayitlar hangi
-- birime aitse oraya baglanir, stok miktarlari yeni tablolara TASINIR.
-- ---------------------------------------------------------------------------

-- Her isletme icin kafe birimi
INSERT INTO "Outlet" (id, "tenantId", name, kind, code, "sortOrder", active, "createdAt", "updatedAt")
SELECT 'outlet-cafe-' || t.id, t.id, 'Kafe', 'CAFE', 'KAFE', 1, true, now(), now()
FROM "Tenant" t;

-- Her isletme icin magaza birimi
INSERT INTO "Outlet" (id, "tenantId", name, kind, code, "sortOrder", active, "createdAt", "updatedAt")
SELECT 'outlet-store-' || t.id, t.id, 'Magaza', 'STORE', 'MGZ', 2, true, now(), now()
FROM "Tenant" t;

-- Kafe tarafi kayitlari
UPDATE "Area" SET "outletId" = 'outlet-cafe-' || "tenantId" WHERE "outletId" IS NULL;
UPDATE "CafeTable" SET "outletId" = 'outlet-cafe-' || "tenantId" WHERE "outletId" IS NULL;
UPDATE "Order" SET "outletId" = 'outlet-cafe-' || "tenantId" WHERE "outletId" IS NULL;
UPDATE "OrderLine" SET "outletId" = 'outlet-cafe-' || "tenantId" WHERE "outletId" IS NULL;
UPDATE "StockMove" SET "outletId" = 'outlet-cafe-' || "tenantId" WHERE "outletId" IS NULL;
UPDATE "GoodsReceipt" SET "outletId" = 'outlet-cafe-' || "tenantId" WHERE "outletId" IS NULL;
UPDATE "GoodsReceiptLine" SET "outletId" = 'outlet-cafe-' || "tenantId" WHERE "outletId" IS NULL;
UPDATE "StockCount" SET "outletId" = 'outlet-cafe-' || "tenantId" WHERE "outletId" IS NULL;
UPDATE "StockCountLine" SET "outletId" = 'outlet-cafe-' || "tenantId" WHERE "outletId" IS NULL;

-- Magaza tarafi kayitlari
UPDATE "StoreSale" SET "outletId" = 'outlet-store-' || "tenantId" WHERE "outletId" IS NULL;
UPDATE "StoreSaleLine" SET "outletId" = 'outlet-store-' || "tenantId" WHERE "outletId" IS NULL;
UPDATE "StoreReturn" SET "outletId" = 'outlet-store-' || "tenantId" WHERE "outletId" IS NULL;
UPDATE "StoreReturnLine" SET "outletId" = 'outlet-store-' || "tenantId" WHERE "outletId" IS NULL;
UPDATE "StoreStockMove" SET "outletId" = 'outlet-store-' || "tenantId" WHERE "outletId" IS NULL;

-- Cihaz: magaza kasasi magazaya, digerleri kafeye
UPDATE "Device" SET "outletId" =
  CASE WHEN type = 'STORE_REGISTER' THEN 'outlet-store-' || "tenantId"
       ELSE 'outlet-cafe-' || "tenantId" END
WHERE "outletId" IS NULL;

-- Vardiya: kanalina gore
UPDATE "Shift" SET "outletId" =
  CASE WHEN channel = 'STORE' THEN 'outlet-store-' || "tenantId"
       ELSE 'outlet-cafe-' || "tenantId" END
WHERE "outletId" IS NULL;

-- Kasa hareketi ve Z raporu: bagli olduklari vardiyanin birimi
UPDATE "CashMovement" c SET "outletId" = s."outletId"
FROM "Shift" s WHERE s.id = c."shiftId" AND c."outletId" IS NULL;

UPDATE "ZReport" z SET "outletId" = s."outletId"
FROM "Shift" s WHERE s.id = z."shiftId" AND z."outletId" IS NULL;

-- Mali belge / odeme: magaza satisina bagliysa magaza, degilse kafe
UPDATE "FiscalDocument" SET "outletId" =
  CASE WHEN "storeSaleId" IS NOT NULL THEN 'outlet-store-' || "tenantId"
       ELSE 'outlet-cafe-' || "tenantId" END
WHERE "outletId" IS NULL;

UPDATE "Payment" SET "outletId" =
  CASE WHEN "storeSaleId" IS NOT NULL THEN 'outlet-store-' || "tenantId"
       ELSE 'outlet-cafe-' || "tenantId" END
WHERE "outletId" IS NULL;

UPDATE "Refund" r SET "outletId" = d."outletId"
FROM "FiscalDocument" d WHERE d.id = r."documentId" AND r."outletId" IS NULL;
UPDATE "Refund" SET "outletId" = 'outlet-cafe-' || "tenantId" WHERE "outletId" IS NULL;

-- ---------------------------------------------------------------------------
-- STOK TASIMA — miktarlar silinmeden yeni tablolara aktarilir
-- ---------------------------------------------------------------------------

INSERT INTO "IngredientStock" (id, "tenantId", "outletId", "ingredientId", "currentQty", "criticalQty", "updatedAt")
SELECT 'is-' || i.id, i."tenantId", 'outlet-cafe-' || i."tenantId", i.id,
       i."currentQty", i."criticalQty", now()
FROM "Ingredient" i;

INSERT INTO "VariantStock" (id, "tenantId", "outletId", "variantId", stock, "criticalStock", "updatedAt")
SELECT 'vs-' || v.id, v."tenantId", 'outlet-store-' || v."tenantId", v.id,
       v.stock, v."criticalStock", now()
FROM "StoreVariant" v;

-- Tasima dogrulamasi: bagsiz kayit kalmissa goc BURADA durur.
DO $$
DECLARE
  bagsiz integer;
BEGIN
  SELECT count(*) INTO bagsiz FROM "Area" WHERE "outletId" IS NULL;
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "Area" tablosunda % kayit birime baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "CafeTable" WHERE "outletId" IS NULL;
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "CafeTable" tablosunda % kayit birime baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "Order" WHERE "outletId" IS NULL;
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "Order" tablosunda % kayit birime baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "OrderLine" WHERE "outletId" IS NULL;
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "OrderLine" tablosunda % kayit birime baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "StockMove" WHERE "outletId" IS NULL;
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "StockMove" tablosunda % kayit birime baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "GoodsReceipt" WHERE "outletId" IS NULL;
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "GoodsReceipt" tablosunda % kayit birime baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "GoodsReceiptLine" WHERE "outletId" IS NULL;
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "GoodsReceiptLine" tablosunda % kayit birime baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "StockCount" WHERE "outletId" IS NULL;
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "StockCount" tablosunda % kayit birime baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "StockCountLine" WHERE "outletId" IS NULL;
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "StockCountLine" tablosunda % kayit birime baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "StoreSale" WHERE "outletId" IS NULL;
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "StoreSale" tablosunda % kayit birime baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "StoreSaleLine" WHERE "outletId" IS NULL;
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "StoreSaleLine" tablosunda % kayit birime baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "StoreReturn" WHERE "outletId" IS NULL;
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "StoreReturn" tablosunda % kayit birime baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "StoreReturnLine" WHERE "outletId" IS NULL;
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "StoreReturnLine" tablosunda % kayit birime baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "StoreStockMove" WHERE "outletId" IS NULL;
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "StoreStockMove" tablosunda % kayit birime baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "Device" WHERE "outletId" IS NULL;
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "Device" tablosunda % kayit birime baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "Shift" WHERE "outletId" IS NULL;
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "Shift" tablosunda % kayit birime baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "CashMovement" WHERE "outletId" IS NULL;
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "CashMovement" tablosunda % kayit birime baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "ZReport" WHERE "outletId" IS NULL;
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "ZReport" tablosunda % kayit birime baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "FiscalDocument" WHERE "outletId" IS NULL;
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "FiscalDocument" tablosunda % kayit birime baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "Payment" WHERE "outletId" IS NULL;
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "Payment" tablosunda % kayit birime baglanamadi', bagsiz;
  END IF;
  SELECT count(*) INTO bagsiz FROM "Refund" WHERE "outletId" IS NULL;
  IF bagsiz > 0 THEN
    RAISE EXCEPTION 'Goc durduruldu: "Refund" tablosunda % kayit birime baglanamadi', bagsiz;
  END IF;
END $$;

-- Artik doldular: sutunlar zorunlu yapilabilir
ALTER TABLE "Area" ALTER COLUMN "outletId" SET NOT NULL;
ALTER TABLE "CafeTable" ALTER COLUMN "outletId" SET NOT NULL;
ALTER TABLE "Order" ALTER COLUMN "outletId" SET NOT NULL;
ALTER TABLE "OrderLine" ALTER COLUMN "outletId" SET NOT NULL;
ALTER TABLE "StockMove" ALTER COLUMN "outletId" SET NOT NULL;
ALTER TABLE "GoodsReceipt" ALTER COLUMN "outletId" SET NOT NULL;
ALTER TABLE "GoodsReceiptLine" ALTER COLUMN "outletId" SET NOT NULL;
ALTER TABLE "StockCount" ALTER COLUMN "outletId" SET NOT NULL;
ALTER TABLE "StockCountLine" ALTER COLUMN "outletId" SET NOT NULL;
ALTER TABLE "StoreSale" ALTER COLUMN "outletId" SET NOT NULL;
ALTER TABLE "StoreSaleLine" ALTER COLUMN "outletId" SET NOT NULL;
ALTER TABLE "StoreReturn" ALTER COLUMN "outletId" SET NOT NULL;
ALTER TABLE "StoreReturnLine" ALTER COLUMN "outletId" SET NOT NULL;
ALTER TABLE "StoreStockMove" ALTER COLUMN "outletId" SET NOT NULL;
ALTER TABLE "Device" ALTER COLUMN "outletId" SET NOT NULL;
ALTER TABLE "Shift" ALTER COLUMN "outletId" SET NOT NULL;
ALTER TABLE "CashMovement" ALTER COLUMN "outletId" SET NOT NULL;
ALTER TABLE "ZReport" ALTER COLUMN "outletId" SET NOT NULL;
ALTER TABLE "FiscalDocument" ALTER COLUMN "outletId" SET NOT NULL;
ALTER TABLE "Payment" ALTER COLUMN "outletId" SET NOT NULL;
ALTER TABLE "Refund" ALTER COLUMN "outletId" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "Outlet" ADD CONSTRAINT "Outlet_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OutletUser" ADD CONSTRAINT "OutletUser_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OutletUser" ADD CONSTRAINT "OutletUser_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OutletUser" ADD CONSTRAINT "OutletUser_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IngredientStock" ADD CONSTRAINT "IngredientStock_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IngredientStock" ADD CONSTRAINT "IngredientStock_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IngredientStock" ADD CONSTRAINT "IngredientStock_ingredientId_fkey" FOREIGN KEY ("ingredientId") REFERENCES "Ingredient"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VariantStock" ADD CONSTRAINT "VariantStock_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VariantStock" ADD CONSTRAINT "VariantStock_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VariantStock" ADD CONSTRAINT "VariantStock_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "StoreVariant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Device" ADD CONSTRAINT "Device_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Area" ADD CONSTRAINT "Area_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CafeTable" ADD CONSTRAINT "CafeTable_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderLine" ADD CONSTRAINT "OrderLine_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FiscalDocument" ADD CONSTRAINT "FiscalDocument_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Refund" ADD CONSTRAINT "Refund_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Shift" ADD CONSTRAINT "Shift_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CashMovement" ADD CONSTRAINT "CashMovement_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ZReport" ADD CONSTRAINT "ZReport_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockMove" ADD CONSTRAINT "StockMove_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceipt" ADD CONSTRAINT "GoodsReceipt_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoodsReceiptLine" ADD CONSTRAINT "GoodsReceiptLine_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockCount" ADD CONSTRAINT "StockCount_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StockCountLine" ADD CONSTRAINT "StockCountLine_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoreSale" ADD CONSTRAINT "StoreSale_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoreSaleLine" ADD CONSTRAINT "StoreSaleLine_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoreReturn" ADD CONSTRAINT "StoreReturn_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoreReturnLine" ADD CONSTRAINT "StoreReturnLine_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoreStockMove" ADD CONSTRAINT "StoreStockMove_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attendance" ADD CONSTRAINT "Attendance_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Expense" ADD CONSTRAINT "Expense_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- ---------------------------------------------------------------------------
-- Stok artik IngredientStock / VariantStock icinde; eski sutunlar dusurulur.
-- Bu adim EN SONDA yapilir ki tasima sirasinda veri elde olsun.
-- ---------------------------------------------------------------------------
ALTER TABLE "Ingredient" DROP COLUMN "criticalQty", DROP COLUMN "currentQty";
ALTER TABLE "StoreVariant" DROP COLUMN "criticalStock", DROP COLUMN "stock";
