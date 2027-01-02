// Bildvergleich: Fehlt durch das Ausblenden irgendwo etwas Sichtbares? Gleiche Kamera, einmal mit und einmal ohne.
//   node tools/cull-check.mjs <url> <stadt,stadt> [proben je raum] [proben draussen]
import { chromium } from '@playwright/test';
const [url = 'http://localhost:4173/', list = '10', inner = '3', outer = '14'] = process.argv.slice(2);
const browser = await chromium.launch({
  // Vollstaendiges Chromium, falls die abgespeckte Testversion beim Laden haengt
  executablePath: process.env.CHROME || undefined,
  args: [
    ...(process.env.CHROME ? ['--headless=new'] : []),
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
  ],
});
let bad = 0;
for (const city of list.split(',').map(Number)) {
  const page = await browser.newPage({ viewport: { width: 240, height: 150 } });
  page.setDefaultTimeout(90000);
  await page.addInitScript(
    (s) => window.localStorage.setItem('vorkuta1976.save', s),
    JSON.stringify({
      schemaVersion: 3,
      warned: true,
      warnedGhost: true,
      unlocked: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      extra: { completed: [11, 12, 13, 14, 15, 16, 17, 18], stats: {}, checkpoint: null, charm: 0 },
      settings: { quality: 'low', retro: false, grain: false, bloom: false },
    }),
  );
  await page.goto(url + '?test=1&seed=2');
  await page.waitForFunction(() => window.__game?.app);
  await page.evaluate((k) => {
    window.__game.freeze(true);
    window.__game.play(k);
  }, city);
  while ((await page.evaluate(() => window.__game.state().state)) !== 'PLAYING') await page.waitForTimeout(500);
  const R = await page.evaluate(
    ([inn, outn]) => {
      const g = window.__game,
        A = g.app,
        s = A.session,
        v = A.view,
        lv = v.level,
        P = s.player,
        N = s.level.nav,
        by = new Map(),
        W = A.pipe.sw,
        H = A.pipe.sh,
        a = new Uint16Array(W * H * 4),
        b = new Uint16Array(W * H * 4),
        out = { n: 0, bad: [], saved: 0 };
      let seed = 7;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < N.size; i++) {
        const z = N.zone[i];
        if (!by.has(z)) by.set(z, []);
        by.get(z).push(i);
      }
      const shot = (buf) => {
        v.render();
        A.r.readRenderTargetPixels(A.pipe.hdr, 0, 0, W, H, buf);
      };
      // Hintergrundfarbe im selben Zahlenformat
      const keep = v.scene.children.map((c) => c.visible);
      v.scene.children.forEach((c) => (c.visible = false));
      shot(a);
      const bg = [a[0], a[1]];
      v.scene.children.forEach((c, k) => (c.visible = keep[k]));
      s.enemy.grace = 1e6;
      for (const [z, L] of by)
        for (let q = 0; q < (z ? inn : outn); q++) {
          const i = L[Math.floor(rnd() * L.length)],
            yaw = rnd() * Math.PI * 2,
            // Jede zweite Probe mit offenen Tueren
            open = q % 2 === 1;
          if (z) s.level.b.doors.forEach((d, k) => (s.doorA[k] = open ? 1 : 0));
          // Im Rahmen einer geschlossenen Tuer kann niemand stehen
          if (z && !open && s.level.b.doors.some((d) => Math.abs(d.y - N.y[i]) < 1.5 && Math.hypot(d.x - N.x[i], d.z - N.z[i]) < 0.36))
            continue;
          P.place(N.x[i], N.y[i], N.z[i], yaw);
          P.zone = z;
          P.pitch = (rnd() - 0.4) * 0.5;
          A.session.fxTime = 0;
          v.update(0, s, { map: false, intro: 0, paused: false });
          v.update(0, s, { map: false, intro: 0, paused: false });
          const zone = s.level.b.col.ground(v.cam.position.x, v.cam.position.z, v.cam.position.y - 0.45).zone;
          A.r.info.reset();
          shot(a);
          const c0 = A.r.info.render.calls;
          lv.everything = true;
          lv.cull(v.cam, zone);
          A.r.info.reset();
          shot(b);
          out.saved += A.r.info.render.calls - c0;
          lv.everything = false;
          // Echtes Loch: Hintergrundfarbe, wo sonst etwas steht. Schmale Leisten am Tuersturz zaehlen erst ab zwei Prozent.
          let d = 0,
            hole = 0;
          for (let k = 0; k < a.length; k += 4)
            if (Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) > 260) {
              d++;
              if (a[k] === bg[0] && a[k + 1] === bg[1]) hole++;
            }
          out.n++;
          if (hole > 6 || d > (W * H) / 50)
            out.bad.push([z, N.x[i], N.y[i].toFixed(2), N.z[i], yaw.toFixed(2), P.pitch.toFixed(2), open ? 'offen' : 'zu', hole, d]);
        }
      return out;
    },
    [Number(inner), Number(outer)],
  );
  bad += R.bad.length;
  console.log(`${city}: ${R.n} Proben, ${R.bad.length} Abweichungen, im Mittel ${Math.round(R.saved / R.n)} Aufrufe gespart`);
  for (const q of R.bad.slice(0, 8)) console.log('   Raum', q.join(' '));
  await page.close();
}
await browser.close();
process.exitCode = bad ? 1 : 0;
