import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { cloudflare } from '@cloudflare/vite-plugin';

// The Cloudflare plugin runs worker/index.ts (API and tiles) next to the frontend,
// in the same runtime as production, with a local database and bucket.
export default defineConfig({
  base: '/',
  plugins: [react(), cloudflare()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1500,
    // three.js and React change rarely: in their own files they stay cached across app updates
    rollupOptions: { output: { manualChunks: (id) => (id.includes('node_modules/three') ? 'three' : /node_modules\/(react|react-dom|scheduler)\//.test(id) ? 'react' : undefined) } },
  },
});
