import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { cloudflare } from '@cloudflare/vite-plugin';

// The Cloudflare plugin runs worker/index.ts (API and tiles) next to the frontend,
// in the same runtime as production, with a local database and bucket.
export default defineConfig({
  base: '/',
  plugins: [react(), cloudflare()],
  build: { target: 'es2022', chunkSizeWarningLimit: 1500 },
});
