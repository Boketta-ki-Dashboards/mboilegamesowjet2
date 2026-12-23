import { defineConfig } from 'vitest/config';

// base './' haelt alle URLs relativ: laeuft unter GitHub-Pages-Unterpfaden ebenso wie auf der Domainwurzel.
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 900, sourcemap: false },
  test: { include: ['tests/unit/**/*.test.ts'], environment: 'node', testTimeout: 60000, hookTimeout: 60000 },
});
