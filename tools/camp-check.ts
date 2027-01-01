/**
 * Belagerung und Entkommen (Auftrag 0.17, §2).
 *   npx tsx tools/camp-check.ts <staedte> [laeufe] [easy|normal|hard]
 * 1. Belagerung: Der Spieler ist weit weg und unhoerbar. Wie lange am Stueck und insgesamt steht ein Beamter am letzten Ziel?
 * 2. Entkommen: Die Jagd beginnt acht Meter vor dem Spieler am Ziel. Er flieht ohne Schrank, mit hoechstens zwei
 *    Blendungen, Ecken, Tueren und Ausdauer. Wie oft und wie schnell ist er ihn los?
 */
import type { Difficulty } from '../src/gameplay/difficulty';
import { posterId } from '../src/gameplay/progress';
import { GameSession, NO_INPUT, type SessionOpts } from '../src/gameplay/session';
import { entry } from '../src/levels/index';
import { buildLevel, type BuiltLevel } from '../src/levels/types';
import { Runner } from '../src/gameplay/runner';

const nums = process.argv[2].split(',').map(Number),
  runs = Number(process.argv[3] ?? 10),
  d = (process.argv[4] ?? 'normal') as Difficulty,
  DT = 1 / 60,
  /** Schritt vor der Flucht je Zusatzstadt */ LAST: Record<number, number> = { 11: 5, 12: 6, 13: 5, 14: 4, 15: 5 },
  pct = (v: number): string => Math.round(v * 100) + ' %';
/** Kurz vor dem letzten Ziel: acht Plakate bzw. letzter Aufgabenschritt */
function late(L: BuiltLevel, seed: number): GameSession {
  const n = L.def.num,
    o: SessionOpts = { seed, difficulty: d, plan: null, quiet: true };
  if (L.def.mission) o.mission = { step: LAST[n] ?? 4, v: { ver: 2, read: 1, slips: 1 } };
  else o.collected = [1, 2, 3, 4, 5, 6, 7, 8].map((k) => posterId(n, k));
  return new GameSession(L, o);
}
for (const n of nums) {
  const L = buildLevel(await entry(n)!.load()),
    N = L.nav;
  let most = 0,
    at = 0,
    all = 0,
    esc = 0,
    caught = 0;
  const T: number[] = [],
    C: number[] = [];
  for (let r = 0; r < runs; r++) {
    const s = late(L, 900 + r * 37),
      t = s.rounds.targets()[0];
    if (!t) continue;
    // Der Spieler steht im fernsten Winkel; `grace` haelt jede Wahrnehmung aus
    let far = 0;
    for (let i = 0, b = 0; i < N.size; i += 7) {
      const q = Math.hypot(N.x[i] - t.x, N.z[i] - t.z);
      if (q > b && !L.sealed[i]) {
        b = q;
        far = i;
      }
    }
    s.player.place(N.x[far], N.y[far], N.z[far], 0);
    let stay = 0;
    for (let k = 0; k < 60 * 240; k++) {
      for (const E of s.foes) E.grace = 1;
      s.tick(DT, { ...NO_INPUT, crouch: true });
      const near = s.foes.some((E) => E.visible && Math.hypot(E.x - t.x, E.z - t.z) < 11 && Math.abs(E.y - t.y) < 3);
      all += DT;
      if (near) at += DT;
      stay = near ? stay + DT : 0;
      most = Math.max(most, stay);
    }
    // Flucht
    const q = late(L, 400 + r * 53),
      g = q.rounds.targets()[0],
      R = new Runner(q, r, 2);
    const k = N.nearest(g.x, g.y, g.z, 4);
    if (k < 0) continue;
    q.player.place(N.x[k], N.y[k], N.z[k], 0);
    let f = -1;
    for (let i = 0, b = 1e9; i < N.size; i++) {
      const e = Math.hypot(N.x[i] - N.x[k], N.z[i] - N.z[k]);
      if (
        Math.abs(N.y[i] - N.y[k]) < 1 &&
        Math.abs(e - 8) < b &&
        !L.sealed[i] &&
        L.b.col.los(N.x[i], N.y[i] + 1.6, N.z[i], N.x[k], N.y[k] + 1.5, N.z[k])
      ) {
        b = Math.abs(e - 8);
        f = i;
      }
    }
    const E = q.foes[0];
    Object.assign(E, { x: N.x[f < 0 ? k : f], y: N.y[f < 0 ? k : f], z: N.z[f < 0 ? k : f], state: 'PATROL' });
    E.hunts(q.player);
    let time = 0,
      calm = 0;
    while (time < 180 && q.state === 'playing' && calm < 4) {
      q.tick(DT, R.step());
      time += DT;
      // Los ist man ihn, wenn keiner mehr jagt, einer heissen Spur nachlaeuft oder in der Naehe sucht
      const hot = q.foes.some(
        (o) =>
          o.state === 'CHASE' ||
          o.state === 'ALERT' ||
          ((o.state === 'FOLLOW' || o.state === 'SEARCH' || o.state === 'AMBUSH') && o.hot > 0),
      );
      calm = hot ? 0 : calm + DT;
    }
    if (q.state !== 'playing') {
      caught++;
      C.push(time);
    } else if (calm >= 4) {
      esc++;
      T.push(time - 4);
    }
  }
  T.sort((a, b) => a - b);
  console.log(
    `${String(n).padStart(2)} ${String(n).padEnd(3)} am Ziel ${pct(at / all).padStart(5)}, laengstens ${most.toFixed(0).padStart(3)} s | entkommen ${esc}/${runs}, gefasst ${caught} (${C.map((v) => v.toFixed(0)).join(' ')}), Median ${T.length ? T[T.length >> 1].toFixed(0) : '-'} s, laengstens ${T.length ? T[T.length - 1].toFixed(0) : '-'} s`,
  );
}
