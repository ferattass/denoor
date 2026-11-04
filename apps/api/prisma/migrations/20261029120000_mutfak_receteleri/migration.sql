-- CreateTable
CREATE TABLE "KitchenRecipe" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL DEFAULT '',
    "name" TEXT NOT NULL,
    "group" TEXT NOT NULL,
    "components" JSONB NOT NULL,
    "steps" JSONB NOT NULL,
    "yieldNote" TEXT,
    "note" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KitchenRecipe_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "KitchenRecipe_tenantId_name_key" ON "KitchenRecipe"("tenantId", "name");

-- CreateIndex
CREATE INDEX "KitchenRecipe_tenantId_group_sortOrder_idx" ON "KitchenRecipe"("tenantId", "group", "sortOrder");

-- AddForeignKey
ALTER TABLE "KitchenRecipe" ADD CONSTRAINT "KitchenRecipe_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
