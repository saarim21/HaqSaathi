import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// Vite root is frontend/; the build still lands in ./dist so the server and Dockerfile are unchanged.
export default defineConfig({
  root: 'frontend',
  plugins: [react()],
  resolve: {
    alias: {
      '@shared': path.resolve(__dirname, 'shared'),
      '@frontend': path.resolve(__dirname, 'frontend/src'),
    },
  },
  server: { proxy: { '/api': 'http://localhost:3000' } },
  build: { outDir: '../dist', emptyOutDir: true },
});
