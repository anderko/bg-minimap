import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The detail tiles (158 MB) are not in the repository: they are built by CI.
// In development they are read from the published site.
const TILES = 'https://anderko.github.io';

export default defineConfig({
  base: './',
  plugins: [react()],
  build: { target: 'es2022', chunkSizeWarningLimit: 1500 },
  server: {
    proxy: { '/tiles': { target: TILES, changeOrigin: true, rewrite: (p) => '/bg-minimap' + p } },
  },
  preview: {
    proxy: { '/tiles': { target: TILES, changeOrigin: true, rewrite: (p) => '/bg-minimap' + p } },
  },
});
