// Uebersicht der Motive aus src/world/kit-life.ts im wirklichen Spielbild: node tools/motif-sheet.mjs <ordner> [motiv ...]
// Startet einen eigenen Entwicklungsserver und stellt die Motive auf den Talplatz von Tbilissi.
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import sharp from 'sharp';
const [out, ...only] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const srv = await createServer({ server: { port: 5199, strictPort: true }, logLevel: 'error' });
await srv.listen();
const br = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  }),
  p = await br.newPage({ viewport: { width: 1200, height: 560 }, locale: 'de-DE' });
p.on('pageerror', (e) => console.log('FEHLER', e.message));
p.setDefaultTimeout(120000);
await p.goto('http://localhost:5199/?test=1');
await p.waitForSelector('.menu');
const names = await p.evaluate(async (only) => {
  const { MOTIFS } = await import('/src/world/kit-life.ts'),
    { entry } = await import('/src/levels/index.ts'),
    def = await entry(12).load(),
    old = def.build,
    N = Object.keys(MOTIFS).filter((k) => !only.length || only.includes(k));
  def.build = (b) => {
    old(b);
    let x = -46,
      row = 0;
    window.__at = [];
    for (const k of N) {
      const m = MOTIFS[k],
        w = Math.max(1, m.size[0]) + 0.7;
      if (x + w > -30) {
        x = -46;
        row++;
      }
      const f = b.frame(x + w / 2, 43 - row * 2.6 + (m.at === 'wall' ? 0 : 0), 0);
      if (m.at === 'wall') b.box(f, 'plaster2', 0, 1.4, -0.06, w - 0.1, 2.8, 0.1, { tint: [0.6, 0.55, 0.46] });
      m.make(b, m.at === 'wall' ? f.sub(0, m.y0 ?? 0, 0) : f, b.r);
      window.__at.push([k, x + w / 2, 43 - row * 2.6, m.size[2] + (m.at === 'wall' ? (m.y0 ?? 0) : 0)]);
      x += w;
    }
  };
  window.__game.freeze(true);
  window.__game.play(12);
  return N;
}, only);
await p.waitForFunction(() => window.__game.state().state === 'PLAYING');
const at = await p.evaluate(() => window.__at),
  rows = [...new Set(at.map((q) => q[2]))];
for (const [i, z] of rows.entries()) {
  const L = at.filter((q) => q[2] === z);
  for (let h = 0; h < 2; h++) {
    const mid = L.length > 1 ? (h ? L.slice(L.length >> 1) : L.slice(0, L.length >> 1)) : L;
    if (L.length === 1 && h) continue;
    const cx = (mid[0][1] + mid.at(-1)[1]) / 2,
      half = (mid.at(-1)[1] - mid[0][1]) / 2 + 1.2;
    await p.evaluate(
      ([cx, z, half]) => {
        const A = window.__game.app,
          s = A.session,
          v = A.view;
        s.civ.list = [];
        s.enemy.state = 'DORMANT';
        s.ghost.state = 'NONE';
        s.light.on = true;
        A.settings.retro = false;
        const d = Math.min(2.5, Math.max(1.9, half * 0.7));
        s.player.place(cx, 0.1, z + d + 3.2, 0);
        s.player.pitch = -0.22;
        for (let i = 0; i < 6; i++) v.update(1 / 60, s, { map: false, intro: 0, paused: false });
        v.cam.position.set(cx, 1.8, z + d + 0.1);
        v.cam.rotation.set(-0.34, 0, 0, 'YXZ');
        v.cam.fov = 78;
        v.cam.updateProjectionMatrix();
        v.render();
        document.querySelector('.hud')?.remove();
      },
      [cx, z, half],
    );
    await sharp(await p.screenshot())
      .jpeg({ quality: 80 })
      .toFile(`${out}/reihe-${String(i).padStart(2, '0')}${h ? 'b' : 'a'}.jpg`);
    console.log(i, h, mid.map((q) => q[0]).join(' '));
  }
}
console.log(names.length);
await br.close();
await srv.close();
