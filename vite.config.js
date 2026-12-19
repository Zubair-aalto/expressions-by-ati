import { defineConfig } from 'vite';

// Relative base so the build works on GitHub Pages (/expressions-by-ati/) or any host.
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 900 },
});
