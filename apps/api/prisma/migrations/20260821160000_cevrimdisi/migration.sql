-- CreateTable
CREATE TABLE "ClientRequest" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL DEFAULT '',
    "outletId" TEXT,
    "clientRef" TEXT NOT NULL,
    "route" TEXT NOT NULL,
    "response" JSONB,
    "status" INTEGER NOT NULL DEFAULT 200,
    "deviceId" TEXT,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClientRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ClientRequest_createdAt_idx" ON "ClientRequest"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ClientRequest_tenantId_clientRef_key" ON "ClientRequest"("tenantId", "clientRef");

