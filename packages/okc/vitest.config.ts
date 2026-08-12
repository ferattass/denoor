import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

/**
 * Testlerde @denoor/shared'i derlenmis dist yerine dogrudan kaynaktan okuruz;
 * boylece her degisiklikte once build almak gerekmez.
 */
export default defineConfig({
  resolve: {
    alias: {
      '@denoor/shared': fileURLToPath(new URL('../shared/src/index.ts', import.meta.url)),
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
  },
});
