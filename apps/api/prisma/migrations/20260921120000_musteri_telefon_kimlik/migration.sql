-- Musteri kimligi = telefon numarasi.
--
-- Numara serbest metin olarak tutuldugu surece "0555 123 45 67" ile
-- "+90 555 1234567" ayri iki musteri olur; kisi uc yil sonra iade icin
-- geldiginde eski alisverisi bulunamaz. Bu yuzden kayitli numaralar tek
-- bicime (yalin 10 hane) cevrilir ve bundan sonra uygulama da ayni bicimde
-- yazar (packages/shared/src/phone.ts).
UPDATE "CustomerAccount" AS c
SET "phone" = CASE WHEN s.d3 = '' THEN NULL ELSE s.d3 END
FROM (
  SELECT
    id,
    CASE
      WHEN length(d2) = 11 AND left(d2, 1) = '0' THEN substr(d2, 2)
      ELSE d2
    END AS d3
  FROM (
    SELECT
      id,
      CASE
        WHEN length(d1) = 12 AND left(d1, 2) = '90' THEN substr(d1, 3)
        ELSE d1
      END AS d2
    FROM (
      SELECT
        id,
        CASE
          WHEN left(d0, 2) = '00' THEN substr(d0, 3)
          ELSE d0
        END AS d1
      FROM (
        SELECT id, regexp_replace("phone", '[^0-9]', '', 'g') AS d0
        FROM "CustomerAccount"
        WHERE "phone" IS NOT NULL
      ) AS a
    ) AS b
  ) AS e
) AS s
WHERE c.id = s.id;

-- Kasada telefonla arama her satista yapilir; tarama yerine indeks okunsun.
CREATE INDEX IF NOT EXISTS "CustomerAccount_tenantId_phone_idx" ON "CustomerAccount"("tenantId", "phone");
