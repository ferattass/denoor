-- Eslestirme kodu artik tek kullanimlik degil.
-- pairingUsesLeft: kodun kac cihaz daha baglayabilecegi (yonetim belirler).
-- pairedFromId   : ayni kodla acilan cihazin, kodun sahibi olan cihaz kaydi.
--
-- IF NOT EXISTS kullaniliyor: bazi kurulumlarda sema "db push" ile guncellenmis
-- olabilir, o zaman bu adim sessizce gecilir.
ALTER TABLE "Device" ADD COLUMN IF NOT EXISTS "pairingUsesLeft" INTEGER NOT NULL DEFAULT 10;
ALTER TABLE "Device" ADD COLUMN IF NOT EXISTS "pairedFromId" TEXT;

-- Bu goc calismadan once var olan cihazlarda kod tek kullanimlikti; eslesmemis
-- olanlarin hakki 1'de kalir ki mevcut kurulumun davranisi kendiliginden
-- degismesin. Yonetim panelden yeni kod uretince 10 (ya da girdigi sayi) olur.
UPDATE "Device" SET "pairingUsesLeft" = 1 WHERE "pairingCode" IS NOT NULL;
UPDATE "Device" SET "pairingUsesLeft" = 0 WHERE "pairingCode" IS NULL;

CREATE INDEX IF NOT EXISTS "Device_pairedFromId_idx" ON "Device"("pairedFromId");
