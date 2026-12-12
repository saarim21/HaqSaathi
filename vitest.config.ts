import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@shared': path.resolve(__dirname, 'shared'),
      '@frontend': path.resolve(__dirname, 'frontend/src'),
    },
  },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
});
