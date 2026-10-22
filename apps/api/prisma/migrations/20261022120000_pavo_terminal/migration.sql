-- Pavo (OverPay) Android POS: birim basina mali fis cihazi.
-- Cihaz anahtari sifreli tutulur (terminalApiKeyEnc, PAVO_SECRET_KEY).

-- CreateTable
CREATE TABLE "PavoTerminal" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL DEFAULT '',
    "outletId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "merchantUid" TEXT NOT NULL,
    "serialNo" TEXT NOT NULL,
    "terminalApiKeyEnc" TEXT,
    "pairingId" INTEGER,
    "pairingCode" TEXT,
    "pairedAt" TIMESTAMP(3),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PavoTerminal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PavoTerminal_serialNo_key" ON "PavoTerminal"("serialNo");

-- CreateIndex
CREATE INDEX "PavoTerminal_tenantId_idx" ON "PavoTerminal"("tenantId");

-- CreateIndex
CREATE INDEX "PavoTerminal_outletId_active_idx" ON "PavoTerminal"("outletId", "active");

-- AddForeignKey
ALTER TABLE "PavoTerminal" ADD CONSTRAINT "PavoTerminal_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PavoTerminal" ADD CONSTRAINT "PavoTerminal_outletId_fkey" FOREIGN KEY ("outletId") REFERENCES "Outlet"("id") ON DELETE CASCADE ON UPDATE CASCADE;
