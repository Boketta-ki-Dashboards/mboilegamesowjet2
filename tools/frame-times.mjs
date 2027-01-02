/* global performance */
// Bildzeiten zweier Builds entlang derselben Kamerafahrt, ein Bild je 1/60 s Spielzeit. Beide laufen verschraenkt, abwechselnd zehn
// Bilder: Schwankungen des Rechners treffen so beide gleich.
//   node tools/frame-times.mjs <ausgabe.json> <url alt> <url neu> docs/messungen/kamerafahrten.json <1|10|13>
// Rechenzeit = Skript und Zeichenbefehle im Hauptfaden. Bildzeit = bis das Bild wirklich fertig ist, hier von der Softwaregrafik.
// Das Fenster ist winzig: So zaehlen Befehle, Dreiecke und Schatten, nicht die Pixelarbeit, fuer die Softwaregrafik kein Massstab
// ist. Das sind keine Werte fuer eine echte Grafikkarte.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
const [out, old, now, ways, city] = process.argv.slice(2),
  W = JSON.parse(readFileSync(ways, 'utf8'))[city],
  R = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : {},
  LIMIT = Number(process.env.SEK ?? 50) * 1000;
const b = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
  args: [...(process.env.CHROME ? ['--headless=new'] : []), '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const open = async (url) => {
  const c = await b.newContext({ viewport: { width: 96, height: 56 } }),
    p = await c.newPage();
  p.setDefaultTimeout(110000);
  await p.addInitScript(
    (s) => window.localStorage.setItem('vorkuta1976.save', s),
    JSON.stringify({
      schemaVersion: 3,
      warned: true,
      warnedGhost: true,
      unlocked: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      extra: { completed: [11, 12, 13, 14, 15, 16, 17, 18], stats: {}, checkpoint: null, charm: 0 },
      settings: { quality: process.env.Q ?? 'medium', retro: true, adaptive: false },
    }),
  );
  await p.goto(url + '?test=1&seed=2');
  await p.waitForFunction(() => window.__game?.app);
  await p.evaluate((k) => {
    window.__game.freeze(true);
    window.__game.play(k);
  }, Number(city));
  while ((await p.evaluate(() => window.__game.state().state)) !== 'PLAYING') await p.waitForTimeout(300);
  await p.evaluate(async (way) => {
    const A = window.__game.app,
      s = A.session,
      v = A.view,
      P = s.player,
      gl = A.r.getContext(),
      px = new Uint8Array(4),
      o = { map: false, intro: 0, paused: false };
    await v.warm(A.r);
    s.enemy.grace = 1e6;
    // Tueren am Weg stehen offen
    s.level.b.doors.forEach((d, k) => way.some((q) => Math.hypot(q[0] - d.x, q[2] - d.z) < 1.5) && (s.doorOn[k] = true));
    const one = (q) => {
      const g = s.level.b.col.ground(q[0], q[2], q[1] + 0.3);
      P.place(q[0], g.y, q[2], q[3]);
      P.zone = g.zone;
      A.r.info.reset();
      const t = performance.now();
      v.update(1 / 60, s, o);
      v.render();
      const m = performance.now();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return [m - t, performance.now() - t, A.r.info.render.calls, A.r.info.render.triangles];
    };
    // Beim ersten Zeichnen uebersetzt die Grafik noch
    for (let i = 0; i < 12; i++) one(way[0]);
    window.__go = (L) => L.map(one);
  }, W);
  return p;
};
const A = await open(old),
  B = await open(now),
  a = [],
  c = [],
  t0 = Date.now();
for (let i = 0; i < W.length && Date.now() - t0 < LIMIT; i += 10) {
  const part = W.slice(i, i + 10),
    run = (p) => p.evaluate((L) => window.__go(L), part);
  // Auch die Reihenfolge wechselt
  if ((i / 10) % 2) {
    c.push(...(await run(B)));
    a.push(...(await run(A)));
  } else {
    a.push(...(await run(A)));
    c.push(...(await run(B)));
  }
}
const f = (L, k) => {
  const q = L.map((r) => r[k]).sort((x, y) => x - y),
    at = (u) => q[Math.min(q.length - 1, Math.floor(q.length * u))],
    slow = q.slice(-Math.max(1, Math.round(q.length / 100))),
    r = (x) => Math.round(x * 10) / 10;
  return { mitte: r(at(0.5)), p95: r(at(0.95)), langsamstes1Prozent: r(slow.reduce((x, y) => x + y, 0) / slow.length) };
};
const sum = (L) => ({ rechenzeit: f(L, 0), bildzeit: f(L, 1), aufrufe: f(L, 2), dreiecke: f(L, 3) });
(R[city] ??= []).push({ bilder: a.length, alt: sum(a), neu: sum(c) });
writeFileSync(out, JSON.stringify(R, null, 1) + '\n');
const r = R[city].at(-1);
console.log(city, r.bilder, 'Bilder');
for (const k of ['rechenzeit', 'bildzeit', 'aufrufe', 'dreiecke'])
  console.log(
    `  ${k.padEnd(10)}`,
    Object.keys(r.alt[k])
      .map((q) => `${q} ${r.alt[k][q]} -> ${r.neu[k][q]}`)
      .join(' | '),
  );
if (process.env.SPITZEN)
  for (const [n, L] of [
    ['alt', a],
    ['neu', c],
  ])
    console.log(
      '  Rechenspitzen',
      n,
      L.map((q, i) => [q[0], i, q[2]])
        .sort((x, y) => y[0] - x[0])
        .slice(0, 8)
        .map(([t, i, k]) => `${t.toFixed(0)} ms Bild ${i} (${k} Aufrufe)`)
        .join(', '),
    );
await b.close();
