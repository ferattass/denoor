import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // Ortak paketi kaynaktan okuruz: her degisiklikte build almak gerekmesin.
      '@denoor/shared': fileURLToPath(new URL('../../packages/shared/src/index.ts', import.meta.url)),
    },
  },
  server: {
    port: 5190,
    // iPad ve telefonlar ayni WiFi'dan baglanabilsin
    host: true,
    proxy: {
      '/api': { target: 'http://localhost:5180', changeOrigin: true },
      // Urun fotograflari sunucunun diskinden gelir
      '/uploads': { target: 'http://localhost:5180', changeOrigin: true },
      // Socket.IO kendi yolunu kullanir (/socket.io); namespace (/realtime)
      // bu yolun icinde tasinir, ayri bir HTTP yolu degildir.
      '/socket.io': { target: 'http://localhost:5180', ws: true, changeOrigin: true },
    },
  },
  /**
   * Derleme damgasi.
   *
   * "Kasa yeni surumu aldi mi?" sorusu tahminle cevaplanamaz; ekranin
   * altinda yazar. Saha cagrilarinin yarisi eski surumle konusmaktan
   * cikiyor.
   */
  define: {
    __SURUM__: JSON.stringify(
      new Date().toLocaleString('tr-TR', {
        timeZone: 'Europe/Istanbul',
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }),
    ),
  },
  build: { outDir: 'dist', sourcemap: true },
});
