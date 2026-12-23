import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

// base './' haelt alle URLs relativ: laeuft unter GitHub-Pages-Unterpfaden ebenso wie auf der Domainwurzel.
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };
export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    sourcemap: false,
    rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three/ }] } } },
  },
  test: { include: ['tests/unit/**/*.test.ts'], environment: 'node', testTimeout: 60000, hookTimeout: 60000 },
});
