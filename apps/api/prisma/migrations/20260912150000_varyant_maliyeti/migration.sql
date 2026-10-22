-- Magaza varyantina alis maliyeti eklenir.
--
-- Excel aktariminda her satirda "Maaliyet" sutunu geliyor ve bunun
-- tutulacagi bir yer yoktu; maliyet olmadan magaza tarafinda kar hesabi
-- yapilamaz. Varyant bazli, cunku ayni urunun farkli bedeni farkli
-- maliyetle alinabiliyor.
--
-- IF NOT EXISTS: bazi kurulumlarda sema "db push" ile guncellenmis olabilir.
ALTER TABLE "StoreVariant" ADD COLUMN IF NOT EXISTS "cost" INTEGER;
