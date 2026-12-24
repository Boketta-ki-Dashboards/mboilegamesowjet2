// Bilder zu 0.10.0. Aufruf: node tools/evidence-100.mjs <ausgabeordner> <vorsilbe> [szene ...]
// GAME_URL waehlt den Build; so entstehen Vorher- und Nachher-Bild aus derselben Kameraposition, mit gleichem Startwert,
// gleicher Spielzeit (Lichtphase) und eingeschaltetem PS1-Filter.
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { SCENES, stage } from './scenes-100.mjs';
const [out = 'docs/evidence', prefix = 'v100-', ...only] = process.argv.slice(2),
  URL_ = process.env.GAME_URL ?? 'http://localhost:4173/';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, locale: 'de-DE' }),
  problems = [];
page.on('pageerror', (e) => problems.push(e.message));
await page.addInitScript(
  (s) => window.localStorage.setItem('vorkuta1976.save', s),
  JSON.stringify({
    schemaVersion: 3,
    unlocked: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    completed: [1, 2],
    current: 3,
    warned: true,
    warnedGhost: true,
    archive: [],
    stats: { 2: { best: 815, runs: 1, deaths: 1 } },
    settings: { lang: 'de', quality: process.env.QUALITY ?? 'high', difficulty: 'normal', retro: process.env.RETRO !== '0' },
  }),
);
await page.goto(`${URL_}?test=1&seed=2`);
await page.waitForFunction(() => window.__game?.app);
await page.evaluate(() => window.__game.freeze(true));
let level = 0;
for (const [name, sc] of Object.entries(SCENES)) {
  if (only.length && !only.some((o) => name.startsWith(o))) continue;
  if (sc.level !== level || sc.fresh) {
    await page.evaluate((k) => window.__game.play(k), sc.level);
    await page.waitForFunction((k) => window.__game.state().state === 'PLAYING' && window.__game.state().level === k, sc.level, {
      timeout: 90000,
    });
    level = sc.level;
  }
  const r = await stage(page, sc);
  if (r !== undefined && r !== null) console.log(name, JSON.stringify(r));
  await page.waitForTimeout(300);
  await sharp(await page.screenshot())
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(`${out}/${prefix}${name}.jpg`);
  console.log(name);
}
await browser.close();
if (problems.length) {
  console.log('FEHLER', problems);
  process.exitCode = 1;
}
