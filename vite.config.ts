/// <reference types="vitest" />
import { defineConfig } from 'vite';

// `base: './'` keeps asset paths relative so the build works on GitHub Pages
// (served from /aftermath/) and on Vercel (served from /) without changes.
export default defineConfig({
  base: './',
  server: { port: 5173, open: false },
  build: { target: 'es2022', chunkSizeWarningLimit: 2000 },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
