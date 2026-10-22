import { z } from 'zod';

/**
 * Kopru modunun ayarlari.
 *
 * NEDEN AYRI BIR DOSYA: `config/env.ts` icindeki `OKC_DRIVER` listesi
 * (`mock | gmp3-tcp`) bu calismanin kapsami disindaydi. Kopru modu bu yuzden
 * KENDI anahtarini kullanir:
 *
 *     OKC_BRIDGE=true
 *
 * `OKC_DRIVER=bridge` yazimi da desteklenir; o gun geldiginde `config/env.ts`
 * icindeki enum'a `'bridge'` eklemek yeterlidir, buradaki kod hazirdir.
 *
 * Kopru modunda `OKC_HOST` / `OKC_PORT` KULLANILMAZ: yazarkasanin IP'si artik
 * sunucunun degil, kafedeki koprunun bilgisidir ve cihaz kaydindan gelir.
 */
const schema = z.object({
  OKC_DRIVER: z.string().optional(),
  OKC_BRIDGE: z.string().optional(),
  /** Normal komutlarda koprunun cevap suresi */
  OKC_BRIDGE_TIMEOUT_MS: z.coerce.number().int().positive().default(20_000),
  /** Kart odemesi musteriyi cihaz basinda bekletir; cok daha uzun */
  OKC_BRIDGE_PAYMENT_TIMEOUT_MS: z.coerce.number().int().positive().default(180_000),
  /**
   * Sunucu acilisinda askidaki belgeler icin koprunun baglanmasi ne kadar
   * beklenir. Kurtarma bir OKUMA islemidir; beklemek guvenlidir.
   */
  OKC_BRIDGE_RECOVER_WAIT_MS: z.coerce.number().int().nonnegative().default(15_000),
});

export interface BridgeSettings {
  enabled: boolean;
  timeoutMs: number;
  paymentTimeoutMs: number;
  recoverWaitMs: number;
}

function isTrue(value: string | undefined): boolean {
  return value === 'true' || value === '1' || value === 'evet';
}

export function loadBridgeSettings(source: NodeJS.ProcessEnv = process.env): BridgeSettings {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Kopru ayarlari hatali:\n${details}`);
  }
  const env = parsed.data;
  return {
    enabled: isTrue(env.OKC_BRIDGE) || env.OKC_DRIVER === 'bridge',
    timeoutMs: env.OKC_BRIDGE_TIMEOUT_MS,
    paymentTimeoutMs: env.OKC_BRIDGE_PAYMENT_TIMEOUT_MS,
    recoverWaitMs: env.OKC_BRIDGE_RECOVER_WAIT_MS,
  };
}
