// Mischas Weg durch alle Staedte: 7. Fund -> Treffpunkt, 8. Fund -> zum Spieler, dann Begleitung bis zum Ausgang auf beiden Wegen.
// Aufruf: npx tsx tools/friend-walk.ts [stadt ...]
import { angDiff } from '../src/engine/math';
import { buildLevel, type BuiltLevel } from '../src/levels/types';
import { entry } from '../src/levels/index';
import { GameSession, NO_INPUT } from '../src/gameplay/session';
import { levelIds } from '../src/gameplay/progress';

const DT = 1 / 60;
export interface WalkReport {
  /** Sekunden vom 7. Fund bis zum Treffpunkt */ toMeet: number;
  /** Sekunden vom 8. Fund, bis er beim Spieler ist */ toJoin: number;
  /** Laengste Zeit weiter als 8 m weg, nachdem er da war */ lag: number;
  /** mittlerer Abstand waehrend der Begleitung */ mean: number;
  snaps: number;
  /** Abstand beim Ausgang */ end: number;
  second: boolean;
}
/** Der Spieler laeuft wirklich (Eingaben, Kollision), entlang des Netzes zu jedem Ziel. */
export function follow(L: BuiltLevel, way: 0 | 1, order: number[] = [7, 8, 9]): WalkReport {
  const s = new GameSession(L, { seed: 11, collected: levelIds(L.def.num).slice(0, 6), quiet: true }),
    b = L.b,
    N = L.nav,
    F = s.friend,
    R: WalkReport = { toMeet: -1, toJoin: -1, lag: 0, mean: 0, snaps: 0, end: 0, second: false };
  s.enemy.update = () => undefined;
  s.enemy.state = 'DORMANT';
  // Alles, was der Spieler selbst oeffnen wuerde
  const go = (x: number, y: number, z: number, near: number, each: () => void): boolean => {
    let path: { x: number; z: number; door: number }[] = [],
      i = 0,
      re = 0;
    for (let n = 0; n < 60 * 150; n++) {
      const p = s.player;
      if (Math.hypot(x - p.x, z - p.z) < near && Math.abs(y - p.y) < 1.6) return true;
      if (s.state === 'complete') return true;
      if ((re -= DT) <= 0 || i >= path.length) {
        path = N.path(p.x, p.y, p.z, x, y, z, 300000) ?? [];
        i = 1;
        re = 3;
      }
      const q = path[i];
      if (!q) {
        s.tick(DT, NO_INPUT);
        each();
        continue;
      }
      for (const k of path.slice(i, i + 3)) if (k.door >= 0 && Math.hypot(k.x - p.x, k.z - p.z) < 1.8) s.setDoor(k.door, true, 'player');
      if (Math.hypot(q.x - p.x, q.z - p.z) < 0.35) i++;
      const a = angDiff(p.yaw, Math.atan2(-(q.x - p.x), -(q.z - p.z)));
      s.light.on = false;
      s.tick(DT, { ...NO_INPUT, lookX: -Math.max(-0.12, Math.min(0.12, a)), mz: Math.abs(a) < 0.6 ? -1 : 0, sprint: true });
      each();
    }
    return false;
  };
  let joined = false,
    sum = 0,
    cnt = 0,
    far = 0,
    since = 0;
  const watch = (): void => {
    since += DT;
    if (s.stage === 7 && F.phase === 'meet' && R.toMeet < 0) R.toMeet = since;
    if (!joined && F.phase === 'follow') {
      joined = true;
      R.toJoin = since;
    }
    if (joined) {
      const d = F.dist(s.player);
      sum += d;
      cnt++;
      far = d > 8 ? far + DT : 0;
      R.lag = Math.max(R.lag, far);
    }
  };
  for (const n of order) {
    const q = b.posters.find((p) => p.n === n)!;
    if (!go(q.x + q.nx * 0.9, q.y - 1.5, q.z + q.nz * 0.9, 0.8, watch)) throw new Error(`Plakat ${n} nicht erreicht`);
    s.player.yaw = Math.atan2(q.nx, q.nz);
    s.player.pitch = 0;
    for (let i = 0; i < 40 && s.stage < 7 + order.indexOf(n); i++) {
      const p = s.player;
      p.yaw = Math.atan2(-(q.x - p.x), -(q.z - p.z));
      p.pitch = Math.atan2(q.y - p.eye, Math.hypot(q.x - p.x, q.z - p.z));
      s.tick(DT, { ...NO_INPUT, interact: i % 3 === 1 });
      watch();
    }
    if (s.stage !== 7 + order.indexOf(n)) throw new Error(`Plakat ${n} nicht genommen`);
    if (s.stage < 9) since = 0;
    if (s.stage === 7)
      // Zeit fuer den Weg zum Treffpunkt messen
      for (let i = 0; i < 60 * 90 && F.phase !== 'meet'; i++) {
        s.tick(DT, NO_INPUT);
        watch();
      }
    if (s.stage === 8 && F.offer === 2) R.second = true;
  }
  const e = b.exit;
  for (const [x, z] of L.def.night.routes[way].via) {
    const k = [b.baseH(x, z) + 0.2, 1.1, 0.2].map((y) => N.nearest(x, y, z, 2.5)).find((q) => q >= 0)!;
    if (!go(N.x[k], N.y[k], N.z[k], 1.2, watch)) throw new Error(`Wegpunkt ${x}, ${z} nicht erreicht`);
  }
  if (!go(e.x, e.y, e.z, 0.5, watch) || (s.state as string) !== 'complete') throw new Error('Ausgang nicht erreicht: ' + s.state);
  R.mean = sum / Math.max(1, cnt);
  R.snaps = F.snaps;
  R.end = F.dist(s.player);
  return R;
}
if (process.argv[1]?.includes('friend-walk')) {
  const want = process.argv.slice(2).map(Number);
  for (let i = 0; i < 10; i++) {
    if (want.length && !want.includes(i + 1)) continue;
    const L = buildLevel(await entry(i + 1)!.load());
    for (const [w, o] of [
      [0, [7, 8, 9]],
      [1, [9, 7, 8]],
    ] as const) {
      try {
        const r = follow(L, w, [...o]);
        console.log(
          `${i + 1} Weg ${w ? 'Б' : 'А'} Reihenfolge ${o.join('-')}: Treffpunkt ${r.toMeet.toFixed(0)} s, beim Spieler ${r.toJoin.toFixed(1)} s, Abstand im Mittel ${r.mean.toFixed(1)} m, abgehaengt hoechstens ${r.lag.toFixed(1)} s, angeschlossen ${r.snaps}, am Ausgang ${r.end.toFixed(1)} m`,
        );
      } catch (e) {
        console.log(`${i + 1} Weg ${w}: FEHLER ${(e as Error).message}`);
      }
    }
  }
}
