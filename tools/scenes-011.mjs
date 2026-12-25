/** Szenen zu 0.11 fuer tools/evidence-100.mjs; Helfer wie in scenes-100.mjs. Geist in echter Spielzeit, nicht gestellt. */
const gaze = `const up = () => v.update(1 / 60, s, { map: false, intro: 0, paused: false }); posters(4); put(-30, 34, 0.4); s.clock.left = 0; s.enemy.grace = 99; s.enemy.state = 'DORMANT'; s.o.quiet = false; ghost(9, 0.0, 'STAND', 3); s.ghost.lift = 0; s.ghost.gaze = 0; s.ghost.direct = 0; draw(16);`,
  after = (n) =>
    `${gaze} let i = 0; while (s.ghost.state !== 'HIT' && i++ < 60) { sim(1); up(); } for (let k = 0; k < ${n}; k++) { sim(1); up(); } v.render(); A.hud.update(0.02, v.cam, 'kb'); return [s.ghost.state, i, s.time];`;
export const SCENES = {
  'g1-steht': { level: 1, fresh: true, run: gaze },
  'g2-ansturm': {
    level: 1,
    fresh: true,
    run: `${gaze} let i = 0; while (s.ghost.state !== 'RUSH' && i++ < 60) { sim(1); up(); } for (let k = 0; k < 11; k++) { sim(1); up(); } v.render(); return [s.ghost.state, s.ghost.dist(P)];`,
  },
  'g3-aufprall': { level: 1, fresh: true, run: after(6) },
  'g4-aufprall-spaet': { level: 1, fresh: true, run: after(18) },
  'g5-riss': { level: 1, fresh: true, run: after(30) },
  'g6-oeffnet': { level: 1, fresh: true, run: after(44) },
  'g7-nach-1s': { level: 1, fresh: true, run: after(66) },
  'm1-start': { level: 1, fresh: true, run: `const F = s.friend; look(F.x, F.y + 1.2, F.z); draw(16);` },
};
const up = `const up = (n = 1) => { for (let i = 0; i < n; i++) { sim(1); v.update(1 / 60, s, { map: false, intro: 0, paused: false }); } }; const hud = () => { v.render(); A.hud.update(0.02, v.cam, 'kb'); };`,
  room = `${up} posters(3); s.collected.add('l06-p04'); s.collected.add('l06-p06'); s.stage = 5; E.stage = 5; window.__game.setup('zimmer');`;
Object.assign(SCENES, {
  'z1-vorzeichen': {
    level: 6,
    fresh: true,
    run: `${room} { const D = E.plan.door, a = Math.atan2(D.x - E.x, D.z - E.z); put(D.x + Math.sin(a) * 3.4, D.z + Math.cos(a) * 3.4); look(D.x, P.y + 0.7, D.z); } s.enemy.grace = 9; up(90); hud(); return [E.state, E.lurk, E.dist(P)];`,
  },
  'z2-wartet': {
    level: 6,
    run: `${room} const D = E.plan.door; put(D.x, D.z); look(E.x, E.y + 1.3, E.z); s.enemy.grace = 9; up(30); hud(); return [E.state, E.lurk, E.dist(P)];`,
  },
  'z3-schreck': {
    level: 6,
    run: `${room} const D = E.plan.door; put(D.x + (E.x - D.x) * 0.45, D.z + (E.z - D.z) * 0.45); look(E.x, E.y + 1.3, E.z); s.enemy.grace = 0; up(26); hud(); return [E.state, E.lurk, E.dist(P)];`,
  },
  'z4-taumeln': {
    level: 6,
    run: `${room} const D = E.plan.door; put(D.x + (E.x - D.x) * 0.45, D.z + (E.z - D.z) * 0.45); look(E.x, E.y + 1.3, E.z); s.enemy.grace = 0; up(26); look(E.x, E.y + 1.45, E.z); sim(1, { stun: true }); up(66 + 34); look(E.x, E.y + 1.2, E.z); up(3); hud(); return [E.state, E.lurk, E.dist(P), s.tally.stuns];`,
  },
  'z5-hinaus': {
    level: 6,
    fresh: true,
    run: `${room} const D = E.plan.door; put(D.x + (E.x - D.x) * 0.45, D.z + (E.z - D.z) * 0.45); look(E.x, E.y + 1.3, E.z); s.enemy.grace = 0; up(26); look(E.x, E.y + 1.45, E.z); sim(1, { stun: true }); sim(66 + 130); look(E.x, E.y + 1.2, E.z); up(3); hud(); return [E.state, E.lurk, E.dist(P), s.tally.stuns];`,
  },
  's1-spind': {
    level: 6,
    run: `${up} posters(4); window.__game.setup('spind'); const l = b.lockers[5]; put(l.x + Math.sin(l.yaw) * 2.6, l.z + Math.cos(l.yaw) * 2.6); s.enemy.grace = 9; look(l.x, l.y + 1.1, l.z); s.light.on = false; up(40); hud(); return [E.state, E.lurk, E.closed];`,
  },
  's2-heraus': {
    level: 6,
    run: `${up} posters(4); window.__game.setup('spind'); const l = b.lockers[5]; put(l.x + Math.sin(l.yaw) * 1.9, l.z + Math.cos(l.yaw) * 1.9); look(l.x, l.y + 1.3, l.z); E.burst(s.view()); up(22); hud(); return [E.state, E.lurk, E.closed];`,
  },
  'm2-karte-unterwegs': {
    level: 7,
    fresh: true,
    run: `${up} posters(6); s.collected.add('l07-p07'); s.stage = 7; s.friend.setCount(7, false); up(240); A.hud.toggleMap(true); show(1); return s.friend.phase;`,
  },
  'm3-begleitet': {
    level: 7,
    run: `${up} posters(9); window.__game.setup('bus'); s.exitOpen = true; s.friend.setCount(9, false); sim(300); look(s.friend.x, s.friend.y + 1.2, s.friend.z); up(12); hud(); return [s.friend.phase, s.friend.dist(P)];`,
  },
});
// Vorfuehrungen: nach n Sekunden Spielzeit, Blick auf den Vorfuehrenden oder den Beamten
const demo = (level, sec, at, from) => ({
  level,
  fresh: true,
  folk: true,
  run: `${up} for (let k = 0; k < ${Math.round(sec * 60)}; k++) { sim(1); if (k % 3 === 0) v.update(0.05, s, { map: false, intro: 0, paused: false }); } ${from ? `P.place(${from[0]}, c.ground(${from[0]}, ${from[1]}, b.baseH(${from[0]}, ${from[1]}) + 0.8, 0.9).y, ${from[1]}, 0);` : ''} const q = ${at === 'foe' ? 'E' : `(s.civ.list.find((o) => o.role === 'actor') ?? E)`}; look(q.x, q.y + 1.0, q.z); for (let i = 0; i < 10; i++) v.update(0.05, s, { map: false, intro: 0, paused: false }); v.render(); A.hud.update(0.02, v.cam, 'kb'); window.document.querySelectorAll('.obj').forEach((o) => (o.style.display = 'none')); return [E.state, E.gesture, s.demo.log.join(' ')];`,
});
Object.assign(SCENES, {
  'd01-spur': demo(1, 18, 'foe'),
  'd02-ventil': demo(2, 9, 'foe'),
  'd03-horn': demo(3, 16, 'civ'),
  'd04-bruecke': demo(4, 8, 'foe'),
  'd05-licht': demo(5, 12, 'civ'),
  'd06-blech': demo(6, 14.5, 'civ'),
  'd07-schicht': demo(7, 9, 'foe'),
  'd08-boe': demo(8, 11, 'civ'),
  'd09-etage': demo(9, 11, 'foe', [-9.5, -43.4]),
  'd10-telefon': demo(10, 14, 'foe'),
});
Object.assign(SCENES, {
  'k1-streifen': {
    level: 1,
    fresh: true,
    run: `${up} posters(1); const q = b.posters.find((o) => o.n === 2); put(q.x + q.nx * 1.7, q.z + q.nz * 1.7); look(q.x, q.y, q.z); up(6); show(0);`,
  },
  'k2-abschnitt': {
    level: 1,
    run: `${up} posters(1); const q = b.posters.find((o) => o.n === 9); put(q.x + q.nx * 4.2, q.z + q.nz * 4.2); look(q.x, q.y, q.z); up(6); show(0);`,
  },
  'k3-karte-9': {
    level: 1,
    run: `${up} posters(9); s.exitOpen = true; s.friend.setCount(9, false); const q = b.posters.find((o) => o.n === 9); put(q.x + q.nx * 2, q.z + q.nz * 2); up(6); A.hud.toggleMap(true); show(1);`,
  },
  'k4-dienstplan': {
    level: 10,
    fresh: true,
    run: `${up} posters(6); const d = b.devices.find((o) => o.kind === 'plan'); put(d.x + Math.sin(d.yaw) * 1.25, d.z + Math.cos(d.yaw) * 1.25, 0, 0, d.y); look(d.x, d.y, d.z); up(8); show(0); return s.rule.quiet;`,
  },
  'k5-milchglas': {
    level: 10,
    run: `${up} posters(9); put(-9, -71, 0, 0, 1.5); look(-16.6, 3.2, -75); up(8); show(0); return s.rule.quiet;`,
  },
  'k6-kapitelblatt': {
    level: 3,
    fresh: true,
    run: `const l = A.scr.loading(3); l.set(0.62); window.document.body.append(l.el); l.el.style.zIndex = 99; l.el.style.position = 'fixed'; l.el.style.inset = 0;`,
  },
});
const page_ = (code) =>
  `const D = A.save.data; D.completed = [1, 2, 3, 4, 5, 6, 7]; D.unlocked = [1, 2, 3, 4, 5, 6, 7, 8]; D.gear = { body: 'sohlen', kit: 'reserve' }; ${code}`;
Object.assign(SCENES, {
  'u1-tasche': { level: 1, fresh: true, run: page_(`A.toMenu(); A.show('gear'); await new Promise((r) => setTimeout(r, 200));`) },
  'u2-kapitel': {
    level: 1,
    fresh: true,
    run: page_(
      `A.toMenu(); A.show('chapters'); await new Promise((r) => setTimeout(r, 200)); window.document.querySelector('.probes').scrollIntoView();`,
    ),
  },
  'u3-hoerraum': { level: 1, fresh: true, run: page_(`A.toMenu(); A.show('listen'); await new Promise((r) => setTimeout(r, 200));`) },
  'u4-gespraech': {
    level: 10,
    fresh: true,
    run: `${up} s.clock.left = 0; const w = s.civ.actor('woman', { x: P.x, y: P.y, z: P.z }); Object.assign(w, { role: 'resident', t: 99, x: P.x - Math.sin(P.yaw) * 2, z: P.z - Math.cos(P.yaw) * 2 }); w.yaw = P.yaw; look(w.x, w.y + 1.35, w.z); up(2); sim(1, { interact: true }); up(50); hud(); return [s.talk?.line, w.act];`,
  },
  'u5-schein': {
    level: 7,
    fresh: true,
    run: `s.tally.stuns = 3; s.tally.escapes = 2; s.tally.feat = 41; ending(0.99); A.outroT = 99; await new Promise((r) => setTimeout(r, 60)); A.showResult(); return A.state;`,
  },
  'u6-kompass': {
    level: 1,
    fresh: true,
    run: `${up} s.mods.compass = true; posters(9); s.exitOpen = true; s.friend.setCount(9, false); const q = b.posters.find((o) => o.n === 9); put(q.x + q.nx * 3, q.z + q.nz * 3, 0); up(4); hud(); show(0);`,
  },
});
// Luftbilder rund um die Ausgaenge: Grundlage fuer die Abfahrtsfilme
const air = (level, cam, look, k = 0.35) => ({
  level,
  fresh: true,
  run: `posters(9); s.exitOpen = true; put(b.exit.x, b.exit.z); draw(8); s.friend.setCount(9, false); const C = v.cam; C.position.set(${cam}); C.lookAt(${look}); C.fov = 62; C.far = 400; C.updateProjectionMatrix(); C.updateMatrixWorld(); v.level.shared.uFogD.value *= ${k}; v.body.c.root.visible = false; v.pipe.p.retro = 0; v.pipe.p.fade = 0; v.render(); A.hud.el.style.display = 'none';`,
});
Object.assign(SCENES, {
  'l01': air(1, [96, 24, -112], [62, 0, -76]),
  'l02': air(2, [92, 24, -108], [58, 0, -70]),
  'l03': air(3, [92, 22, -84], [60, 0, -46]),
  'l04': air(4, [-86, 24, -100], [-54, 0, -60]),
  'l05': air(5, [98, 24, -112], [62, 0, -76]),
  'l06': air(6, [112, 24, 34], [72, 0, 12]),
  'l07': air(7, [98, 26, 104], [62, 0, 62]),
  'l08': air(8, [94, 24, -106], [62, 0, -70]),
  'l09': air(9, [-100, 24, 74], [-62, 0, 48]),
  'l10': air(10, [-84, 24, -30], [-46, 0, -66]),
});
/** Abfahrt: mehrere Filmzeiten nacheinander aus einem Durchlauf; jedes Bild ist ein eigener Szenenname. */
const film = (level, t) => ({
  level,
  fresh: true,
  run: `posters(9); s.exitOpen = true; s.friend.setCount(9, false); put(b.exit.x, b.exit.z, P.yaw, 0, b.exit.y); draw(6); s.finish(); await new Promise((r) => setTimeout(r, 40)); for (let u = 0; u < ${t}; u += 0.05) s.epilogue(0.05, u); for (let i = 0; i < 24; i++) v.outro(0.05, Math.max(0, ${t} - 0.6 + i * 0.025), s, false); A.cur?.classList.toggle('inside', ${t} >= 2 && ${t} < 5); A.cur?.classList.toggle('out', ${t} >= 5); v.render();`,
});
for (let n = 1; n <= 10; n++)
  for (const [k, t] of [
    ['a', 0.9],
    ['b', 3.8],
    ['c', 6.6],
    ['d', 10.2],
  ])
    SCENES[`f${String(n).padStart(2, '0')}${k}`] = film(n, t);
