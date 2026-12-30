import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 3000,
    strictPort: true,
    proxy: { '/api': 'http://localhost:8080' },
  },
  // La CSP no admite fuentes incrustadas, así que todo se sirve en archivos aparte.
  build: { assetsInlineLimit: 0 },
});
