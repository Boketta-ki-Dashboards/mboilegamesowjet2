// Bilder zu 0.10.0. Aufruf: node tools/evidence-100.mjs <ausgabeordner> <vorsilbe> [szene ...]
// GAME_URL waehlt den Build; so entstehen Vorher- und Nachher-Bild aus derselben Kameraposition, mit gleichem Startwert,
// gleicher Spielzeit (Lichtphase) und eingeschaltetem PS1-Filter.
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { SCENES as S100, stage } from './scenes-100.mjs';
import { SCENES as S011 } from './scenes-011.mjs';
import { SCENES as S012 } from './scenes-012.mjs';
import { SCENES as S013 } from './scenes-013.mjs';
import { SCENES as S014 } from './scenes-014.mjs';
import { SCENES as SDAY } from './scenes-daily.mjs';
const SCENES = { ...S100, ...S011, ...S012, ...S013, ...S014, ...SDAY };
const [out = 'docs/evidence', prefix = 'v100-', ...only] = process.argv.slice(2),
  URL_ = process.env.GAME_URL ?? 'http://localhost:4173/';
const [width, height] = (process.env.SIZE ?? '1280x800').split('x').map(Number);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: Number(process.env.DPR ?? 1),
    locale: 'de-DE',
    hasTouch: !!process.env.TOUCH,
    isMobile: !!process.env.TOUCH,
  }),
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
    extra: { completed: [11, 12, 13, 14, 15, 16, 17, 18], stats: {}, checkpoint: null, charm: 0 },
    stats: { 2: { best: 815, runs: 1, deaths: 1 } },
    settings: { lang: 'de', quality: process.env.QUALITY ?? 'high', difficulty: 'normal', retro: process.env.RETRO !== '0' },
  }),
);
await page.goto(`${URL_}?test=1&seed=2`);
await page.waitForFunction(() => window.__game?.app);
await page.evaluate((t) => {
  window.__game.freeze(true);
  if (t) window.document.body.classList.add('tch');
}, !!process.env.TOUCH);
page.setDefaultTimeout(120000);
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
  // Ergebnis- und Schlussseiten liegen ueber dem Spiel: danach das Kapitel frisch starten
  if (/^[lz]-/.test(name)) level = 0;
  if (r !== undefined && r !== null) console.log(name, JSON.stringify(r));
  await page.waitForTimeout(300);
  await sharp(await page.screenshot({ timeout: 120000 }))
    .resize({ width: Math.min(1920, width * Number(process.env.DPR ?? 1)) })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(`${out}/${prefix}${name}.jpg`);
  console.log(name);
}
await browser.close();
if (problems.length) {
  console.log('FEHLER', problems);
  process.exitCode = 1;
}
