/**
 * Bilder fuer Kapitelkarte und Missionsakte aus dem laufenden Spiel: ch16 bis ch18 aus der Ankunftsfahrt, plan01 bis plan18 aus
 * der Karte im Spiel. Aufruf bei laufendem `vite preview`: node tools/ui-pictures.mjs http://localhost:4173/ <ordner>
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
const [url, out] = process.argv.slice(2),
  SHOT = { 16: 3.1, 17: 3.6, 18: 1.2 };
mkdirSync(out, { recursive: true });
const list = (process.env.NUM ?? Array.from({ length: 18 }, (_, i) => i + 1).join()).split(',').map(Number);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const n of list) {
  const p = await b.newPage({ viewport: { width: 960, height: 600 } });
  await p.addInitScript(
    (s) => window.localStorage.setItem('vorkuta1976.save', s),
    JSON.stringify({ schemaVersion: 3, warned: true, settings: { lang: 'de', quality: SHOT[n] ? 'high' : 'low', grain: false } }),
  );
  await p.goto(url + '?test=1&seed=2&dev=1');
  await p.waitForFunction(() => window.__game?.app);
  p.setDefaultTimeout(120000);
  await p.evaluate((k) => (window.__game.freeze(true), window.__game.play(k)), n);
  await p.waitForFunction(() => window.__game.state().state === 'PLAYING');
  const d = await p.evaluate(() => window.__game.plan(300));
  writeFileSync(`${out}/plan${String(n).padStart(2, '0')}.webp`, Buffer.from(d.split(',')[1], 'base64'));
  if (SHOT[n]) {
    await p.evaluate((t) => (window.__game.app.hud.el.classList.add('off'), window.__game.flight(t)), SHOT[n]);
    await p.screenshot({ path: `${out}/ch${n}.png` });
  }
  await p.close();
}
await b.close();
