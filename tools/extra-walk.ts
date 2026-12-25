/** Laeuft in jedem Zusatzkapitel kreuz und quer ueber das Wegenetz und meldet jede Stelle, an der man haengen bleibt. */
import { EXTRA } from '../src/levels';
import { buildLevel } from '../src/levels/types';
import { Bot } from '../src/gameplay/bot';
import { GameSession, NO_INPUT, type InputFrame } from '../src/gameplay/session';
import { rng } from '../src/engine/math';
const only = process.argv.slice(2).map(Number);
let bad = 0;
for (const e of EXTRA) {
  if (only.length && !only.includes(e.num)) continue;
  const L = buildLevel(await e.load()),
    N = L.nav,
    s = new GameSession(L, { seed: 1, quiet: true }),
    b = new Bot(s) as unknown as {
      route(x: number, y: number, z: number): void;
      walk(f: InputFrame): InputFrame;
      path: unknown[];
      i: number;
    },
    r = rng(e.num);
  let m = 0,
    ways = 0;
  const stuck = new Set<string>();
  for (let k = 0; k < 60; k++) {
    let n = Math.floor(r() * N.size);
    while (L.sealed[n] || N.door[n] >= 0) n = Math.floor(r() * N.size);
    const p = s.player;
    b.route(N.x[n], N.y[n], N.z[n]);
    if (!b.path.length) continue;
    ways++;
    let still = 0,
      lx = p.x,
      lz = p.z;
    for (let t = 0; t < 60 * 150 && b.i < b.path.length; t++) {
      for (const f of s.foes) f.grace = 9;
      (s as unknown as { stage: number }).stage = 0;
      s.tick(1 / 60, b.walk({ ...NO_INPUT, sprint: true }));
      m += Math.hypot(p.x - lx, p.z - lz);
      still = Math.hypot(p.x - lx, p.z - lz) < 0.004 ? still + 1 : Math.max(0, still - 3);
      lx = p.x;
      lz = p.z;
      if (still > 60 * 7 || t === 60 * 150 - 1) {
        stuck.add(`${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`);
        p.place(N.x[n], N.y[n], N.z[n], 0);
        break;
      }
    }
  }
  bad += stuck.size;
  console.log(
    `${e.num} ${e.city.de}: ${ways} Wege, ${Math.round(m)} m, haengen geblieben: ${stuck.size}${stuck.size ? ' bei ' + [...stuck].join(' | ') : ''}`,
  );
}
process.exit(bad ? 1 : 0);
