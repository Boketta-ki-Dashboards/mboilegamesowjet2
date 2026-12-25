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
