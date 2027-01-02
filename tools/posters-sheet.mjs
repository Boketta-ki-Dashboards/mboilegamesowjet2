// Druckbogen aller 90 Plakate. Aufruf: node tools/posters-sheet.mjs <ausgabe.jpg> [breite je plakat] [kapitel ...]
import { build } from 'esbuild';
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
const [out, w = '240', ...lv] = process.argv.slice(2),
  r = await build({
    stdin: {
      contents: `import { drawPoster } from './src/posters/art'; import { POSTERS } from './src/posters/registry'; window.P = { drawPoster, POSTERS };`,
      resolveDir: process.cwd(),
      loader: 'ts',
    },
    bundle: true,
    write: false,
    format: 'iife',
  });
const b = await chromium.launch(),
  p = await b.newPage();
// Schriften kommen aus den installierten Fontsource-Paketen des Projekts
const FF = [
  'oswald/files/oswald-cyrillic-700-normal',
  'oswald/files/oswald-cyrillic-500-normal',
  'oswald/files/oswald-latin-700-normal',
  'pt-serif/files/pt-serif-cyrillic-400-normal',
  'pt-serif/files/pt-serif-cyrillic-700-normal',
];
await p.route('http://sheet.local/**', (q) => {
  const u = new URL(q.request().url()).pathname;
  return u === '/'
    ? q.fulfill({ contentType: 'text/html', body: '<!doctype html>' })
    : q.fulfill({ path: 'node_modules/@fontsource/' + u.slice(1) });
});
await p.goto('http://sheet.local/');
await p.addScriptTag({ content: r.outputFiles[0].text });
const d = await p.evaluate(
  async ([w, lv, ff]) => {
    for (const f of ff) {
      const [, n, sub, wt] = /files\/(oswald|pt-serif)-(cyrillic|latin)-(\d+)/.exec(f),
        F = new FontFace(n === 'oswald' ? 'Oswald' : 'PT Serif', `url(http://sheet.local/${f}.woff2)`, {
          weight: wt,
          unicodeRange: sub === 'latin' ? 'U+0000-00FF' : 'U+0400-04FF,U+2116',
        });
      document.fonts.add(await F.load());
    }
    const L = window.P.POSTERS.filter((q) => !lv.length || lv.includes(q.level)),
      H = Math.round(w * 1.5),
      c = document.createElement('canvas');
    c.width = 9 * (w + 8);
    c.height = Math.ceil(L.length / 9) * (H + 8);
    const g = c.getContext('2d');
    g.fillStyle = '#333';
    g.fillRect(0, 0, c.width, c.height);
    L.forEach((q, i) => {
      const k = document.createElement('canvas');
      k.width = w * 2;
      k.height = H * 2;
      window.P.drawPoster(k.getContext('2d'), w * 2, H * 2, q.spec, q.level * 10 + q.n);
      g.drawImage(k, (i % 9) * (w + 8) + 4, Math.floor(i / 9) * (H + 8) + 4, w, H);
    });
    return c.toDataURL('image/jpeg', 0.88);
  },
  [Number(w), lv.map(Number), FF],
);
writeFileSync(out, Buffer.from(d.split(',')[1], 'base64'));
await b.close();
