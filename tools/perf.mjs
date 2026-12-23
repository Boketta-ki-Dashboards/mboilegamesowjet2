// Misst Downloadmenge, Zeichenaufrufe, Dreiecke und CPU-Zeit je Kapitel im Produktions-Build (npm run preview).
// Die GPU-Zeit haengt vom Rechner ab und wird hier bewusst nicht als Spielwert ausgegeben. Aufruf: node tools/perf.mjs [low|medium|high]
import { chromium } from '@playwright/test';
const q = process.argv[2] ?? 'medium',
  only = process.argv.slice(3).map(Number),
  URL_ = process.env.GAME_URL ?? 'http://localhost:4173/';
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const n of only.length ? only : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
  const p = await b.newPage({ viewport: { width: 480, height: 300 } });
  let bytes = 0;
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Network.enable');
  cdp.on('Network.loadingFinished', (e) => (bytes += e.encodedDataLength));
  await p.addInitScript(
    (s) => window.localStorage.setItem('vorkuta1976.save', s),
    JSON.stringify({ schemaVersion: 3, warned: true, settings: { quality: q } }),
  );
  await p.goto(URL_ + '?test=1');
  await p.waitForSelector('.menu');
  await p.waitForTimeout(400);
  const menu = bytes;
  await p.evaluate((k) => {
    window.__game.freeze(true);
    window.__game.play(k);
  }, n);
  await p.waitForFunction(() => window.__game.state().state === 'PLAYING', null, { timeout: 90000 });
  await p.waitForTimeout(800);
  const r = await p.evaluate(() => {
    const G = window.__game,
      A = G.app,
      t = (k, f) => {
        const a = window.performance.now();
        for (let i = 0; i < k; i++) f();
        return (window.performance.now() - a) / k;
      };
    let calls = 0,
      tris = 0;
    // Rundumblick am Startpunkt: hoechster Wert zaehlt
    for (let i = 0; i < 6; i++) {
      A.session.player.yaw += Math.PI / 3;
      const s = G.step(1);
      calls = Math.max(calls, s.gl.calls);
      tris = Math.max(tris, s.gl.tris);
    }
    G.bot(true);
    return {
      calls,
      tris,
      tick: t(1200, () => A.tick({})),
      view: t(120, () => A.view.update(1 / 60, A.session, { map: false, intro: 0, paused: false })),
      mem: G.state().mem,
    };
  });
  console.log(
    `| ${n} | ${(menu / 1048576).toFixed(1)} | ${((bytes - menu) / 1048576).toFixed(1)} | ${r.calls} | ${Math.round(r.tris / 1000)} | ${r.tick.toFixed(2)} | ${r.view.toFixed(2)} | ${r.mem.geometries} / ${r.mem.textures} |`,
  );
  await p.close();
}
await b.close();
