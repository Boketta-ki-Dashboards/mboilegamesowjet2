// Nimmt Beweisbilder im echten Spiel auf (Produktions-Build ueber `npm run preview`).
// Aufruf: node tools/evidence.mjs <gruppe> [ausgabeordner]   Gruppen: ui, vorkuta, map, 2..10, formats, polar
// Szenen werden ueber den Testzugang gestellt (Position, Blick, Zustand des Verfolgers); gezeichnet wird immer vom Spiel selbst.
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { POLAR, polar } from './evidence-polar.mjs';
const group = process.argv[2] ?? 'ui',
  out = process.argv[3] ?? 'docs/evidence',
  URL_ = process.env.GAME_URL ?? 'http://localhost:4173/';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const problems = [];
async function open({ w = 1280, h = 800, quality = 'high', test = true, difficulty = 'easy', unlocked = 10 } = {}) {
  const p = await browser.newPage({ viewport: { width: w, height: h }, locale: 'de-DE' });
  p.on('pageerror', (e) => problems.push(e.message));
  p.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  const all = Array.from({ length: unlocked }, (_, i) => i + 1);
  await p.addInitScript(
    (s) => window.localStorage.getItem('vorkuta1976.save') ?? window.localStorage.setItem('vorkuta1976.save', s),
    JSON.stringify({
      schemaVersion: 3,
      unlocked: all,
      completed: all.slice(0, 2),
      current: 3,
      warned: true,
      archive: ['l01-p01', 'l01-p02', 'l01-p03', 'l01-p04', 'l01-p05', 'l01-p06', 'l02-p01', 'l02-p02', 'l02-p03'],
      stats: { 1: { best: 742, runs: 1, deaths: 2 }, 2: { best: 815, runs: 1, deaths: 1 } },
      settings: { lang: 'de', quality, difficulty },
    }),
  );
  await p.goto(`${URL_}${test ? '?test=1&seed=2' : ''}`);
  return p;
}
const shot = async (p, name) => {
  await sharp(await p.screenshot())
    .jpeg({ quality: 80, mozjpeg: true })
    .toFile(`${out}/${name}.jpg`);
  console.log(name);
};
const load = async (p, n) => {
  await p.evaluate(() => window.__game.freeze(true));
  await p.evaluate((k) => window.__game.play(k), n);
  await p.waitForFunction((k) => window.__game.state().state === 'PLAYING' && window.__game.state().level === k, n, { timeout: 90000 });
};
/** Szene stellen: o = { x, z, y?, yaw, pitch, light, enemy?: { x, z, state, stage, knife }, locker?, intro?, map? } */
const scene = (p, o) =>
  p.evaluate((q) => {
    const A = window.__game.app,
      s = A.session,
      v = A.view,
      c = A.built.b.col,
      P = s.player,
      E = s.enemy;
    if (q.x !== undefined) {
      const g = c.ground(q.x, q.z, q.y ?? A.built.b.baseH(q.x, q.z) + 0.8, 0.9);
      P.place(q.x, g.y, q.z, q.yaw ?? 0);
      P.zone = g.zone;
    }
    P.pitch = q.pitch ?? 0;
    s.light.on = !!q.light;
    if (q.enemy) {
      Object.assign(E, {
        x: q.enemy.x,
        z: q.enemy.z,
        y: c.ground(q.enemy.x, q.enemy.z, P.y + 0.5).y,
        state: q.enemy.state ?? 'WATCH',
        stage: q.enemy.stage ?? 6,
      });
      E.yaw = Math.atan2(P.x - E.x, P.z - E.z);
      E.speed = E.state === 'CHASE' ? 3.8 : 0;
      E.walked = 0.6;
      E.p = { ...E.p, knife: !!q.enemy.knife };
    }
    if (q.locker !== undefined) {
      const l = A.built.b.lockers[q.locker];
      Object.assign(s, { hidden: l.id, lockerPhase: 'in' });
      Object.assign(P, { x: l.x, y: l.y, vy: l.y, z: l.z, yaw: l.yaw + Math.PI, pitch: 0 });
    } else Object.assign(s, { hidden: -1, lockerPhase: 'none' });
    if (q.capture !== undefined) Object.assign(s, { state: 'capture', captureT: q.capture });
    A.hud.toggleMap(!!q.map);
    A.hud.el.classList.toggle('off', !!q.intro || q.capture !== undefined);
    // Aufnahmeort zuerst ohne Zugriff zeichnen: die Zugriffskamera startet am letzten Kamerastandort
    if (q.capture !== undefined) {
      s.state = 'playing';
      v.update(0.05, s, { map: false, intro: 0, paused: false });
      Object.assign(s, { state: 'capture', captureT: q.capture });
    }
    for (let i = 0; i < 16; i++) v.update(0.05, s, { map: !!q.map, intro: q.intro ?? 0, paused: false });
    s.focus = null;
    // Einblendungen vom Kapitelstart ablaufen lassen
    for (let i = 0; i < 40; i++) A.hud.update(0.5, v.cam, A.input.device);
    v.render();
  }, o);
const G = {
  /** 0.9.1; optional nur bestimmte Nummern: `polar docs/evidence 01 02` */
  async polar() {
    const only = process.argv.slice(4),
      p = await open({ quality: 'high' });
    await load(p, 1);
    for (const k of Object.keys(POLAR)) {
      if (only.length && !only.some((o) => k.startsWith(o))) continue;
      const r = await polar(p, k);
      if (r) console.log(JSON.stringify(r));
      await p.waitForTimeout(400);
      await shot(p, '091-' + k);
    }
  },
  async ui() {
    const p = await open({ quality: 'medium', test: false });
    await p.waitForSelector('.splash');
    await p.waitForTimeout(900);
    await shot(p, 'ui-01-studio');
    await p.keyboard.press('Space');
    await p.waitForSelector('.menu');
    await p.waitForFunction(() => Number(window.getComputedStyle(document.querySelector('.still')).opacity) < 0.05, null, {
      timeout: 60000,
    });
    await p.waitForTimeout(1500);
    await shot(p, 'ui-02-hauptmenue');
    await p.close();
    const q = await open({ quality: 'low' });
    await q.waitForSelector('.menu');
    for (const [n, f] of [
      ['chapters', 'ui-03-kapitelwahl'],
      ['archive', 'ui-04-archiv'],
      ['controls', 'ui-05-steuerung'],
      ['settings', 'ui-06-einstellungen'],
      ['credits', 'ui-07-credits'],
    ]) {
      await q.evaluate((k) => {
        window.__game.app.stack = ['menu'];
        window.__game.app.show(k);
      }, n);
      await q.waitForTimeout(500);
      if (n === 'archive') await q.locator('.p:not(.no)').nth(2).click();
      await shot(q, f);
    }
    await q.evaluate(() => {
      window.__game.app.settings.lang = 'ru';
      window.__game.app.toMenu();
    });
    await q.getByRole('button', { name: 'Русский' }).click();
    await q.waitForTimeout(400);
    await shot(q, 'ui-08-menue-russisch');
    await q.getByRole('button', { name: 'Deutsch' }).click();
    await load(q, 1);
    const S = (h) => q.evaluate(h);
    await S(() => window.__game.app.session.bus.emit('gameover', {}));
    await q.waitForTimeout(900);
    await shot(q, 'ui-09-game-over');
    await S(() => window.__game.app.session.bus.emit('complete', {}));
    await q.waitForTimeout(900);
    await shot(q, 'ui-10-kapitel-geschafft');
    await S(() => {
      const a = window.__game.app;
      a.level = 10;
      a.session.bus.emit('complete', {});
    });
    await q.waitForTimeout(900);
    await shot(q, 'ui-11-finale');
  },
  async vorkuta() {
    const p = await open();
    await p.waitForSelector('.menu');
    await load(p, 1);
    const L = [
      ['01-intro-figur', { x: -28, z: 44, yaw: -0.72, light: 1, intro: 0.2 }],
      ['02-blick-nach-unten', { x: -28, z: 44, yaw: -0.72, pitch: -1.05, light: 1 }],
      ['03-wohnhof', { x: -28, z: 44, yaw: -0.72, pitch: 0.08, light: 1 }],
      ['04-kulturhaus', { x: 10, z: -20, yaw: 0.15, pitch: 0.1, light: 0 }],
      ['05-treppenhaus', { x: -34.6, z: 57.2, y: 0.4, yaw: 2.75, pitch: 0.06, light: 1 }],
      ['06-plakat', { x: -35.7, z: 58.5, y: 0.4, yaw: -1.57, pitch: 0.0, light: 1 }],
      ['07-miliz-beobachtet', { x: -28, z: 44, yaw: -0.72, pitch: 0.03, light: 1, enemy: { x: -24, z: 39.6, state: 'WATCH' } }],
      ['08-verfolgung', { x: -28, z: 44, yaw: -0.72, pitch: 0.02, light: 1, enemy: { x: -26.6, z: 42.4, state: 'CHASE', knife: true } }],
      ['09-stun', { x: -28, z: 44, yaw: -0.72, pitch: 0.02, light: 1, enemy: { x: -26.0, z: 41.8, state: 'STUNNED', knife: true } }],
      ['10-blick-aus-schrank', { locker: 0 }],
      ['11-foyer-mosaik', { x: 10, z: -57.4, y: 1.2, yaw: 0.0, pitch: 0.12, light: 1 }],
      ['12-zugriff', { x: -28, z: 44, yaw: -0.72, enemy: { x: -27.4, z: 43.3, state: 'CAPTURE', knife: true }, capture: 1.15 }],
    ];
    for (const [n, o] of L) {
      await scene(p, o);
      await shot(p, 'l01-' + n);
    }
  },
  async map() {
    const p = await open({ quality: 'low' });
    await p.waitForSelector('.menu');
    await load(p, 1);
    await p.evaluate(() => window.__game.app.hud.toggleMap(true));
    for (const k of [0, 3, 6, 9]) {
      await p.evaluate((n) => {
        const G = window.__game;
        G.bot(true);
        for (let i = 0; i < 2000 && G.state().collected.length < n; i++) G.step(20, {}, false);
        if (n === 9) for (let i = 0; i < 200 && !G.state().exit; i++) G.step(20, {}, false);
        G.step(1);
      }, k);
      await p.waitForTimeout(500);
      await shot(p, `l01-karte-${k}-von-9`);
    }
  },
  async formats() {
    for (const [n, w, h, q, touch] of [
      ['16x9-low', 1280, 720, 'low'],
      ['16x9-high', 1280, 720, 'high'],
      ['21x9', 1720, 720, 'medium'],
      ['handy-quer', 844, 390, 'low', 1],
    ]) {
      const p = await open({ w, h, quality: q });
      await p.waitForSelector('.menu');
      if (touch)
        await p.evaluate(() => {
          window.__game.app.input.device = 'touch';
          document.body.classList.add('tch');
        });
      await load(p, 1);
      await scene(p, { x: -28, z: 44, yaw: -0.72, pitch: 0.05, light: 1 });
      await shot(p, 'format-' + n);
      await p.close();
    }
  },
};
/** Wahrzeichenblick je Stadt; dieselben Standorte wie die Kapitelbilder. */
const CITY = {
  2: { x: -8, z: 36, yaw: -0.35, pitch: 0.16 },
  3: { x: -30, z: 31, y: 5, yaw: 0, pitch: 0.14 },
  4: { x: 8, z: -37, yaw: 0.12, pitch: 0.13 },
  5: { x: -46, z: 36, yaw: 0.95, pitch: 0.08 },
  6: { x: 38, z: 26, yaw: 2.95, pitch: 0.1 },
  7: { x: 5, z: -17, yaw: 0.08, pitch: 0.17 },
  8: { x: -1, z: -11, y: 5.6, yaw: 0.02, pitch: 0.12 },
  9: { x: 4, z: -9, y: 10.4, yaw: 0.2, pitch: 0.13 },
  10: { x: 4, z: -10, yaw: 0.42, pitch: 0.17 },
};
if (CITY[group]) {
  const p = await open(),
    V = CITY[group],
    id = `l${String(group).padStart(2, '0')}`;
  await p.waitForSelector('.menu');
  await load(p, Number(group));
  await scene(p, V);
  await shot(p, `${id}-1-wahrzeichen`);
  // Innenraeume: schraeg vor den Plakaten in Gebaeuden
  const inside = await p.evaluate(() => {
    const B = window.__game.app.built.b;
    return B.posters
      .filter((q) => q.zone > 0)
      .map((q) => {
        // Freier Standort mit Sicht auf das Plakat, moeglichst weit entfernt
        for (const d of [3.4, 2.9, 2.4, 1.9])
          for (const e of [1.1, -1.1, 0.5, -0.5]) {
            const x = q.x + q.nx * d - q.nz * e,
              z = q.z + q.nz * d + q.nx * e,
              g = B.col.ground(x, z, q.y - 1.2, 0.9);
            if (
              Math.abs(g.y + 1.55 - q.y) < 0.6 &&
              B.col.clear(x, z, 0.35, g.y).ok &&
              B.col.los(x, g.y + 1.64, z, q.x + q.nx * 0.1, q.y - 0.4, q.z + q.nz * 0.1, '', false)
            )
              return { n: q.n, x, z, y: g.y + 0.3, px: q.x, pz: q.z, d };
          }
        return null;
      })
      .filter(Boolean)
      .sort((m, n) => n.d - m.d);
  });
  for (const q of inside.slice(0, 2)) {
    await scene(p, { x: q.x, z: q.z, y: q.y, yaw: Math.atan2(-(q.px - q.x), -(q.pz - q.z)) + 0.16, pitch: 0.02, light: 1 });
    await shot(p, `${id}-2-innen-plakat-${q.n}`);
  }
  const d = 3.1,
    f = V.yaw - 0.12;
  await scene(p, {
    ...V,
    pitch: 0.02,
    light: 1,
    enemy: { x: V.x - Math.sin(f) * d, z: V.z - Math.cos(f) * d, state: 'CHASE', knife: true },
  });
  await shot(p, `${id}-3-verfolgung`);
} else await G[group]();
await browser.close();
if (problems.length) {
  console.error(problems);
  process.exit(1);
}
