import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

// base './' haelt alle URLs relativ: laeuft unter GitHub-Pages-Unterpfaden ebenso wie auf der Domainwurzel.
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };
/**
 * Modelle, Texturen und Klaenge haben feste Dateinamen. Im Build liegen sie deshalb in einem Ordner, dessen Name sich mit dem
 * Inhalt aendert (Pruefsumme des Manifests). So kann kein Browser alte Dateien mit neuem Code mischen.
 */
const stamp =
  'a-' +
  createHash('sha256')
    .update(readFileSync(new URL('./public/assets/manifest.json', import.meta.url)))
    .digest('hex')
    .slice(0, 8);
const stampAssets = (): Plugin => {
  let out = 'dist';
  return {
    name: 'stamp-assets',
    apply: 'build',
    configResolved(c) {
      out = c.build.outDir;
    },
    closeBundle() {
      const from = join(out, 'assets'),
        to = join(from, stamp);
      mkdirSync(to, { recursive: true });
      for (const d of ['audio', 'characters', 'models', 'textures', 'ui', 'manifest.json'])
        if (existsSync(join(from, d))) renameSync(join(from, d), join(to, d));
    },
  };
};
export default defineConfig(({ command }) => ({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __ASSET_DIR__: JSON.stringify(command === 'build' ? `assets/${stamp}/` : 'assets/'),
  },
  base: './',
  plugins: [stampAssets()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    sourcemap: false,
    rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three/ }] } } },
  },
  test: { include: ['tests/unit/**/*.test.ts'], environment: 'node', testTimeout: 60000, hookTimeout: 60000 },
}));
