/**
 * Bilder fuer Kapitelkarte und Missionsakte aus dem laufenden Spiel. chNN: ein Blick in die echte Karte von einem freien Standort
 * (CAM) oder aus der Ankunftsfahrt (SHOT, Sekunde); planNN: die Karte im Spiel. Aufruf bei laufendem `vite preview`:
 *   NUM=6,19,20,21 node tools/ui-pictures.mjs http://localhost:4173/ <ordner>
 * Danach chNN.png mit 960x600 als WebP (Guete 78) nach public/assets/ui legen.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
const [url, out] = process.argv.slice(2),
  SHOT = { 16: 3.1, 17: 3.6, 18: 1.2 },
  // Standort, Blickpunkt, Oeffnung, Nebel: zeigt, woran man die Stadt erkennt
  CAM = {
    6: [[10, 16, 20], [8, 6, 64], 60, 0.5],
    19: [[-8, 6, -60], [-44, 2, -24], 60, 0.5],
    20: [[-4, 7, -18], [-44, 12, -50], 60, 0.5],
    21: [[-2, 8, -58], [-50, 12, -78], 58, 0.5],
  };
mkdirSync(out, { recursive: true });
const list = (process.env.NUM ?? Array.from({ length: 21 }, (_, i) => i + 1).join()).split(',').map(Number);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const n of list) {
  const shot = SHOT[n] || CAM[n],
    p = await b.newPage({ viewport: { width: 960, height: 600 } });
  await p.addInitScript(
    (s) => window.localStorage.setItem('vorkuta1976.save', s),
    JSON.stringify({
      schemaVersion: 4,
      warned: true,
      settings: { lang: 'de', arrival: false, quality: shot ? 'high' : 'low', grain: false },
    }),
  );
  await p.goto(url + '?test=1&seed=2&dev=1');
  await p.waitForFunction(() => window.__game?.app);
  p.setDefaultTimeout(120000);
  await p.evaluate((k) => (window.__game.freeze(true), window.__game.play(k)), n);
  for (let i = 0; i < 400 && (await p.evaluate(() => window.__game.state().state)) !== 'PLAYING'; i++) await p.waitForTimeout(200);
  const nn = String(n).padStart(2, '0'),
    save = (f, d) => writeFileSync(`${out}/${f}`, Buffer.from(d.split(',')[1], 'base64'));
  save(`plan${nn}.webp`, await p.evaluate(() => window.__game.plan(300)));
  if (shot) {
    await p.evaluate(() => (window.__game.app.hud.el.classList.add('off'), window.__game.step(8)));
    save(
      `ch${nn}.png`,
      await p.evaluate(
        ([t, c]) => {
          const g = window.__game,
            a = g.app;
          if (c) {
            for (const e of a.session.foes) e.grace = 1e6;
            for (let i = 0; i < 6; i++)
              a.view.arrive(0.1, a.session, { path: [c[0], c[0]], look: [c[1], c[1]], dur: 1, fov: [c[2], c[2]], fog: c[3] }, 1, 0, true);
            a.view.render();
          } else g.flight(t);
          const v = [...document.querySelectorAll('canvas')].sort((x, y) => y.width * y.height - x.width * x.height)[0];
          return v.toDataURL('image/png');
        },
        [SHOT[n] ?? 0, CAM[n] ?? null],
      ),
    );
  }
  console.log(nn);
  await p.close();
}
await b.close();
