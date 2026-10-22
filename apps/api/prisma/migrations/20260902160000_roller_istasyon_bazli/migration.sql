-- Roller kidem basamagindan (ADMIN/MANAGER/STAFF) istasyona gecirildi.
--
-- Esleme:
--   ADMIN    -> SAHIP    (isletme sahibi, uzaktan bakar)
--   MANAGER  -> SAHIP    (mudur katmani kaldirildi; bu hesaplar sahiplikti)
--   STAFF    -> KAFE     (guvenli varsayilan: en dar kasa yetkisi)
--
-- STAFF -> KAFE varsayilani bilincli: mevcut personelin mutfak mi magaza mi
-- oldugu veritabaninda yazmiyor. Kafe rolu kasayi kapsar, mutfak stogunu ve
-- magaza satisini KAPSAMAZ; yanlis tarafa fazla yetki verilmemis olur.
-- Isletme sahibi Yonetim > Kullanicilar'dan dogru rolu secer.

ALTER TYPE "Role" RENAME TO "Role_eski";

CREATE TYPE "Role" AS ENUM ('SAHIP', 'KAFE', 'MAGAZA', 'MUTFAK');

ALTER TABLE "User" ALTER COLUMN "role" DROP DEFAULT;

ALTER TABLE "User"
  ALTER COLUMN "role" TYPE "Role"
  USING (
    CASE "role"::text
      WHEN 'ADMIN'   THEN 'SAHIP'
      WHEN 'MANAGER' THEN 'SAHIP'
      ELSE 'KAFE'
    END
  )::"Role";

ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'KAFE';

DROP TYPE "Role_eski";
