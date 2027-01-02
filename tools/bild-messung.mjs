// Vergleicht zwei Builds an denselben Kameras: Zeichenaufrufe, Dreiecke, Ladezeit. Orte: Start, zwei Rundenpunkte, drei Innenraeume, je sechs Blickrichtungen.
// Aufruf: node tools/bild-messung.mjs <ausgabe.json> <url> <stadt ...>   (Softwaregrafik, daher keine Bilder je Sekunde)
import { chromium } from '@playwright/test';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const [out, url, ...nums] = process.argv.slice(2),
  R = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : {},
  b = await chromium.launch({
    // Vollstaendiges Chromium, falls die abgespeckte Testversion beim Laden haengt
    executablePath: process.env.CHROME || undefined,
    args: [...(process.env.CHROME ? ['--headless=new'] : []), '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
for (const n of nums.map(Number)) {
  const p = await b.newPage({ viewport: { width: 96, height: 60 } });
  await p.addInitScript(
    (s) => window.localStorage.setItem('vorkuta1976.save', s),
    JSON.stringify({ schemaVersion: 4, warned: true, settings: { arrival: false, quality: 'medium' } }),
  );
  await p.goto(url + '?test=1');
  await p.waitForSelector('.menu');
  await p.waitForTimeout(300);
  const t0 = Date.now();
  await p.evaluate((k) => {
    window.__game.freeze(true);
    window.__game.play(k);
  }, n);
  for (let w = 0; w < 200 && (await p.evaluate(() => window.__game.state().state)) !== 'PLAYING'; w++) await p.waitForTimeout(400);
  const load = Date.now() - t0;
  R[n] = await p.evaluate(() => {
    const G = window.__game,
      A = G.app,
      P = A.session.player,
      L = A.session.level,
      spots = [[P.x, P.y, P.z], ...[0, 5].map((i) => L.b.patrol[i]).map((q) => [q.x, q.y, q.z])],
      C = [],
      T = [];
    for (const [x, y, z] of spots) {
      P.place(x, y, z, 0);
      for (let i = 0; i < 6; i++) {
        P.yaw = (i * Math.PI) / 3;
        const s = G.step(1);
        C.push(s.gl.calls);
        T.push(s.gl.tris);
      }
    }
    const m = (a) => Math.round(a.reduce((x, y) => x + y, 0) / a.length);
    // Innenraeume: Mitte der ersten drei Raeume mit begehbarem Boden, Tueren geschlossen
    const IC = [],
      IT = [],
      N = L.nav;
    for (const z of L.b.zones.filter((q) => q.id)) {
      if (IC.length >= 18) break;
      const k = N.nearest(z.x, z.y0 + 0.3, z.z, 3);
      if (k < 0 || N.zone[k] !== z.id) continue;
      P.place(N.x[k], N.y[k], N.z[k], 0);
      P.zone = z.id;
      for (let i = 0; i < 6; i++) {
        P.yaw = (i * Math.PI) / 3;
        const s = G.step(1);
        IC.push(s.gl.calls);
        IT.push(s.gl.tris);
      }
    }
    return {
      aufrufe: m(C),
      aufrufeMax: Math.max(...C),
      dreiecke: m(T),
      dreieckeMax: Math.max(...T),
      innenAufrufe: m(IC),
      innenAufrufeMax: Math.max(...IC),
      innenDreiecke: m(IT),
      innenDreieckeMax: Math.max(...IT),
      objekte: (L.b.life ?? []).length,
      arten: new Set((L.b.life ?? []).map((q) => q.id)).size,
    };
  });
  R[n].laden = load;
  writeFileSync(out, JSON.stringify(R, null, 1) + '\n');
  console.log(n, JSON.stringify(R[n]));
  await p.close();
}
await b.close();
