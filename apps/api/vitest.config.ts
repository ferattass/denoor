import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/**
 * Sunucu birim testleri.
 *
 * Ortak paketler derlenmis dist yerine kaynaktan okunur; boylece test
 * calistirmadan once build almak gerekmez. Veritabani gerektiren akislar
 * `scripts/smoke.mjs` ile ucdan uca denenir, burada degil.
 */
export default defineConfig({
  resolve: {
    alias: {
      '@denoor/shared': fileURLToPath(new URL('../../packages/shared/src/index.ts', import.meta.url)),
      '@denoor/okc': fileURLToPath(new URL('../../packages/okc/src/index.ts', import.meta.url)),
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
});
