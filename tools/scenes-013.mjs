/** Szenen zu 0.13 fuer tools/evidence-100.mjs: Ermittler, Kontrolle, Griff, Sperre. Helfer wie in scenes-100.mjs. */
const kit = `const U = s.bureau, up = (n = 1, f = null) => { for (let i = 0; i < n; i++) { if (f) f(i); s.tick(1 / 60, Object.assign({ mx: 0, mz: 0, lookX: 0, lookY: 0, sprint: false, crouch: false, interact: false, light: false, stun: false }, window.__in ?? {})); window.__in = null; v.update(1 / 60, s, { map: false, intro: 0, paused: false }); } }, hud = () => { v.render(); A.hud.update(0.02, v.cam, 'kb'); }, quiet = () => { s.enemy.setStage = () => undefined; s.enemy.state = 'DORMANT'; s.enemy.grace = 1e6; s.civ.list = []; }, man = (d, st = 'stand', side = 0) => { const a = U.recruit({ x: P.x - Math.sin(P.yaw) * d + Math.cos(P.yaw) * side, y: P.y, z: P.z - Math.cos(P.yaw) * d - Math.sin(P.yaw) * side }, st, null); a.c.yaw = Math.atan2(P.x - a.c.x, P.z - a.c.z); return a; };`;
export const SCENES = {
  'kgb-k1-drei': {
    level: 4,
    fresh: true,
    run: `${kit} quiet(); put(-6, 46, 0.2); for (const [i, x] of [-1.3, 0, 1.3].entries()) { const a = man(3.3, 'stand', x); a.p.id = [100, 104, 108][i]; a.p.prop = i === 1 ? 'none' : 'case'; } s.light.on = true; P.pitch = -0.12; up(40); hud(); return s.civ.list.map((c) => [c.x, c.z, c.kind]);`,
  },
  'kgb-k2-gesicht': {
    level: 4,
    fresh: true,
    run: `${kit} quiet(); put(-6, 46, 0.2); const a = man(1.15); s.light.on = true; up(30); hud();`,
  },
  'kgb-k3-frage': {
    level: 4,
    fresh: true,
    run: `${kit} quiet(); put(-6, 46, 0.2); U.susp.set(45); const a = man(1.7, 'approach'); a.called = true; for (let i = 0; i < 200 && !s.talk; i++) up(1); up(20); hud(); return [s.talk?.line, U.control?.n];`,
  },
  'kgb-k4-griff': {
    level: 4,
    fresh: true,
    run: `${kit} quiet(); put(-6, 46, 0.2); const a = man(1.2); U.seize(a); up(34, (i) => { if (i % 9 === 3) window.__in = { mash: true }; }); hud(); return [U.grab?.hits, a.st];`,
  },
  'kgb-k5-ruck': { folk: true, level: 4, run: `${kit} window.__in = { mash: true }; up(3); hud(); return [U.grab?.hits];` },
  'kgb-k6-sturz': {
    folk: true,
    level: 4,
    run: `${kit} for (let i = 0; i < 60 && U.grab; i++) { window.__in = { mash: i % 5 === 0 }; up(1); } up(20); hud(); return [U.agents[0]?.st, U.agents[0]?.c.actT];`,
  },
  'kgb-k7-liegt': { folk: true, level: 4, run: `${kit} up(100); P.pitch = -0.5; up(2); hud(); return [U.agents[0]?.st];` },
  'kgb-k8-steht-auf': {
    folk: true,
    level: 4,
    run: `${kit} up(165); P.pitch = -0.3; up(2); hud(); return [U.agents[0]?.st, U.agents[0]?.c.actT];`,
  },
  'kgb-k9-ruft': {
    level: 4,
    fresh: true,
    run: `${kit} quiet(); put(-6, 46, 0.2); const a = man(6); a.p.knows = true; up(60); hud(); return [a.c.act];`,
  },
  'kgb-w1-sperre': {
    folk: true,
    level: 1,
    fresh: true,
    run: `${kit} up(3); s.enemy.setStage = () => undefined; window.__game.setup('sperre'); s.enemy.state = 'DORMANT'; const m1 = U.jobs.find((j) => j.k === 'block').c; up(110); s.light.on = true; put(m1.x + (P.x - m1.x) * 0.42, m1.z + (P.z - m1.z) * 0.42); up(3); look(m1.x, m1.y + 1.35, m1.z); up(3); hud(); return [m1.act, s.focus?.key];`,
  },
  'kgb-w2-schieben': {
    folk: true,
    level: 1,
    run: `${kit} const m1 = U.jobs.find((j) => j.k === 'block')?.c; put(m1.x + (P.x - m1.x) * 0.42, m1.z + (P.z - m1.z) * 0.42); look(m1.x, m1.y + 1.4, m1.z); window.__in = { mash: true }; up(24); hud(); return [!!U.shove, m1?.act];`,
  },
  'kgb-w3-zeitung': {
    folk: true,
    level: 4,
    fresh: true,
    run: `${kit} s.enemy.grace = 1e6; up(3); const m1 = s.civ.list.find((k) => k.persona && k.kind === 'man') ?? s.civ.list[0]; put(-6, 46, 0.2); Object.assign(m1, { x: P.x - Math.sin(P.yaw) * 2.4, z: P.z - Math.cos(P.yaw) * 2.4, y: P.y, pose: 'read', t: 99, act: 'none', path: [], i: 0, speed: 0, yaw: P.yaw + Math.PI + Math.PI, role: 'resident' }); m1.yaw = Math.atan2(P.x - m1.x, P.z - m1.z); s.light.on = true; up(50); hud(); return [m1.kind, m1.pose, m1.persona?.duty];`,
  },
  // Mundbewegung: dieselbe Person mit geschlossenem und mit sprechendem Mund
  ...Object.fromEntries(
    ['man', 'woman', 'worker', 'miner', 'agent', 'misha'].flatMap((k) =>
      [0, 1].map((m) => [
        `mund-${k}-${m}`,
        {
          level: 4,
          fresh: m === 0,
          folk: true,
          run: `${kit} const K = '${k}'; if (!${m}) { up(3); s.enemy.grace = 1e6; s.enemy.state = 'DORMANT'; put(-6, 46, 0.2); if (K === 'agent') { s.civ.list = []; window.__m = man(0.95).c; } else if (K === 'misha') { s.civ.list = []; const F = s.friend; Object.assign(F, { x: P.x - Math.sin(P.yaw) * 0.95, z: P.z - Math.cos(P.yaw) * 0.95, y: P.y }); F.yaw = Math.atan2(P.x - F.x, P.z - F.z); F.update = () => {}; F.active = F.visible = true; window.__m = F; } else { const c = s.civ.list.find((q) => q.kind === K) ?? s.civ.list[0]; s.civ.list = [c]; Object.assign(c, { kind: K, x: P.x - Math.sin(P.yaw) * 0.95, z: P.z - Math.cos(P.yaw) * 0.95, y: P.y, pose: 'stand', t: 99, act: 'none', path: [], i: 0, speed: 0, role: 'resident', head: 0 }); c.yaw = Math.atan2(P.x - c.x, P.z - c.z); window.__m = c; } s.light.on = true; P.pitch = -0.04; up(25); } s.voiced = { who: window.__m, k: ${m} }; const a = [window.__m.x, window.__m.z]; for (let i = 0; i < 3; i++) v.update(1 / 60, s, { map: false, intro: 0, paused: false }); hud(); return [K, s.voiced.k, window.__m.kind, a];`,
        },
      ]),
    ),
  ),
  'car-1-steht': {
    level: 1,
    fresh: true,
    run: `${kit} s.enemy.grace = 1e6; put(12, 1, 0); for (let i = 0; i < 40 && !s.surveil.bring('wait'); i++) put(12 + i, 0.5, i); const Q = s.surveil.car; for (let i = 0; i < 1600 && Q.state !== 'stand'; i++) up(1); const q = Q.pose(); put(q.x + Math.cos(q.h) * 4.2 + Math.sin(q.h) * 2.6, q.z - Math.sin(q.h) * 4.2 + Math.cos(q.h) * 2.6); look(q.x, P.y + 0.7, q.z); s.light.on = false; up(40); look(q.x, P.y + 0.7, q.z); up(1); hud(); return [Q.state, q.x, q.z];`,
  },
  'car-2-seite': {
    level: 1,
    folk: true,
    run: `${kit} const q = s.surveil.car.pose(); put(q.x + Math.sin(q.h) * 4.4 - Math.cos(q.h) * 0.4, q.z + Math.cos(q.h) * 4.4 + Math.sin(q.h) * 0.4); look(q.x, P.y + 0.75, q.z); s.light.on = true; up(6); look(q.x, P.y + 0.75, q.z); up(1); hud(); return [s.surveil.car.state];`,
  },
  'car-3-heck': {
    level: 1,
    folk: true,
    run: `${kit} const q = s.surveil.car.pose(); put(q.x - Math.cos(q.h) * 5 + Math.sin(q.h) * 1.6, q.z + Math.sin(q.h) * 5 + Math.cos(q.h) * 1.6); look(q.x, P.y + 0.7, q.z); s.light.on = false; up(20); look(q.x, P.y + 0.7, q.z); up(1); hud(); return [s.surveil.car.state];`,
  },
  'car-4-steigt-aus': {
    folk: true,
    level: 10,
    fresh: true,
    run: `${kit} s.enemy.grace = 1e6; const Q = s.surveil.car; put(20, 0, 0); for (let i = 0; i < 60 && !s.surveil.bring('drop'); i++) put(-60 + i * 2, -2, i); for (let i = 0; i < 1800 && !U.agents.some((a) => a.st === 'emerge'); i++) { if (i % 30 === 0) s.time -= 0; up(1); } const q = Q.pose(); put(q.x + Math.sin(q.h) * 5.2 + Math.cos(q.h) * 2.4, q.z + Math.cos(q.h) * 5.2 - Math.sin(q.h) * 2.4); look(q.x, P.y + 0.9, q.z); s.light.on = true; up(26); look(q.x, P.y + 0.9, q.z); up(1); hud(); return [Q.state, Q.door, U.agents.map((a) => a.st)];`,
  },
  'papier-1': {
    level: 1,
    fresh: true,
    run: `${kit} s.enemy.grace = 1e6; const q = s.surveil.finds[0]; put(q.x - Math.sin(q.yaw) * 1.1, q.z - Math.cos(q.yaw) * 1.1, 0, 0, q.y + 0.4); look(q.x, q.y + 0.1, q.z); s.light.on = true; up(8); look(q.x, q.y + 0.1, q.z); up(1); hud(); return [q.id, s.focus?.key, s.surveil.finds.map((f) => [f.id, f.zone])];`,
  },
  'papier-2-zeitung': {
    level: 1,
    run: `${kit} U.papers = ['news']; const q = s.surveil.seats[0]; put(q.x, q.z, 0.4); up(5); const k = s.focus?.key; U.reading = 20; up(60); hud(); return [k];`,
  },
  gardine: {
    level: 4,
    fresh: true,
    run: `${kit} s.enemy.grace = 1e6; let n = null; for (const [i, q] of b.windows.entries()) { if (!s.windowOn(i) || q.y > 6) continue; const x = q.x + q.nx * 8, z = q.z + q.nz * 8; if (!c.clear(x, z, 0.4, b.baseH(x, z), 1.7).ok) continue; put(x, z); look(q.x, q.y, q.z); up(1); if (c.los(P.x, P.eye, P.z, q.x + q.nx * 0.15, q.y, q.z + q.nz * 0.15)) { n = i; break; } } s.surveil.arm(); s.light.on = false; up(90); hud(); return [n, [...s.surveil.curtains]];`,
  },
};
