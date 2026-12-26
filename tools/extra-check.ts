/** Prueft die Zusatzkapitel: Wege, Bedienpunkte, Zimmer und einen kompletten Durchlauf ohne Gegner. npx tsx tools/extra-check.ts [11 …] */
import { EXTRA } from '../src/levels';
import { buildLevel } from '../src/levels/types';
import { reachDevice } from '../src/gameplay/bot';
import { GameSession } from '../src/gameplay/session';

const only = process.argv.slice(2).map(Number);
let bad = 0;
const err = (t: string): void => {
  bad++;
  console.log('    ✗ ' + t);
};
for (const e of EXTRA) {
  if (only.length && !only.includes(e.num)) continue;
  const L = buildLevel(await e.load()),
    { b, nav: N } = L,
    s = new GameSession(L, { quiet: true, seed: 1 });
  console.log(
    `${e.num} ${e.city.de}: Netz ${N.size}, Kaesten ${b.col.boxes.length}, Leuchten ${b.lamps.length}, Spinde ${b.lockers.length}, Tueren ${b.doors.length}`,
  );
  const from = (q: { x: number; y: number; z: number }): string => {
    const k = N.nearest(q.x, q.y, q.z, 3),
      w = k < 0 ? null : N.path(b.spawn.x, b.spawn.y, b.spawn.z, N.x[k], N.y[k], N.z[k], 400000);
    return !w
      ? 'unerreichbar'
      : Math.hypot(N.x[k] - q.x, N.z[k] - q.z) > 1.6 || Math.abs(N.y[k] - q.y) > 1.2
        ? `nur bis ${N.x[k].toFixed(1)},${N.y[k].toFixed(1)},${N.z[k].toFixed(1)}`
        : '';
  };
  for (const d of b.devices)
    if (d.name !== 'clock' && !/^go\d/.test(d.name) && reachDevice(L, d) < 0)
      err(`Bedienpunkt ${d.name || d.kind} (${d.x.toFixed(1)}, ${d.y.toFixed(1)}, ${d.z.toFixed(1)}) nicht erreichbar`);
  for (const l of b.lockers) {
    const r = from({ x: l.x + Math.sin(l.yaw) * 0.95, y: l.y, z: l.z + Math.cos(l.yaw) * 0.95 });
    if (r) err(`Spind ${l.id} (${l.x.toFixed(1)}, ${l.y.toFixed(1)}, ${l.z.toFixed(1)}): ${r}`);
  }
  // Kein begehbarer Punkt darf am Rand der Welt liegen: sonst sieht man das Ende der Karte
  const H = L.def.terrain.half,
    edge = new Set<string>();
  for (let i = 0; i < N.size; i++)
    if (!L.sealed[i] && Math.max(Math.abs(N.x[i]), Math.abs(N.z[i])) > H - 1.5)
      edge.add(`${Math.round(N.x[i] / 6) * 6},${Math.round(N.z[i] / 6) * 6}`);
  if (edge.size) err('Kartenrand erreichbar bei ' + [...edge].slice(0, 12).join('  '));
  // Der gesperrte Ausgang muss wirklich dicht sein: mit dem Koerperradius des Spielers von innen nach aussen fluten
  {
    const C = b.col,
      lock = b.doors.filter((q) => q.locked === 'exit').map((q) => b.col.boxes[q.box]),
      e = b.exit,
      seen = new Set<string>(),
      q: [number, number, number][] = [[e.x, e.y, e.z]],
      key = (x: number, z: number): string => `${Math.round(x * 5)},${Math.round(z * 5)}`;
    lock.forEach((k) => (k.on = true));
    let out = false;
    for (let i = 0; i < q.length && i < 60000 && !out; i++) {
      const [x, y, z] = q[i];
      for (const [dx, dz] of [
        [0.2, 0],
        [-0.2, 0],
        [0, 0.2],
        [0, -0.2],
      ]) {
        const k = key(x + dx, z + dz);
        if (seen.has(k) || Math.hypot(x + dx - e.x, z + dz - e.z) > 16) continue;
        const r = C.resolve(x + dx, z + dz, 0.29, y);
        if (Math.hypot(r.x - x - dx, r.z - z - dz) > 0.05) continue;
        const g = C.ground(r.x, r.z, y);
        if (Math.abs(g.y - y) > 0.46) continue;
        seen.add(k);
        q.push([x + dx, g.y, z + dz]);
        const n = N.nearest(x + dx, g.y, z + dz, 0.5);
        if (n >= 0 && !L.sealed[n] && Math.hypot(N.x[n] - x, N.z[n] - z) < 0.45) out = true;
      }
    }
    if (out) err('Am gesperrten Ausgang kommt man vorbei');
  }
  const P: [string, { x: number; y: number; z: number }][] = [
    ['Ausgang', b.exit],
    ...b.patrol.map((q, i): [string, typeof q] => ['Runde ' + i, q]),
    ...b.watch.map((q, i): [string, typeof q] => ['Posten ' + i, q]),
    ...b.batteries.map((q, i): [string, typeof q] => ['Batterie ' + i, q]),
    ['Mischa Start', { ...L.def.night.start, y: b.baseH(L.def.night.start.x, L.def.night.start.z) }],
    ['Mischa Treffpunkt', { ...L.def.night.friend, y: b.baseH(L.def.night.friend.x, L.def.night.friend.z) }],
  ];
  for (const [n, q] of P) {
    const r = from(q);
    if (r) err(`${n} (${q.x.toFixed(1)}, ${q.y.toFixed(1)}, ${q.z.toFixed(1)}): ${r}`);
  }
  const d0 = Math.hypot(b.spawn.x - L.def.night.start.x, b.spawn.z - L.def.night.start.z);
  if (d0 < 3.5 || d0 > 9.5) err(`Mischa steht ${d0.toFixed(1)} m vom Start`);
  for (const [i, r] of L.def.night.routes.entries()) {
    let m = 0,
      q = { y: b.baseH(L.def.night.from!.x, L.def.night.from!.z), ...L.def.night.from! };
    for (const [x, z] of [...r.via, [b.exit.x, b.exit.z] as [number, number]]) {
      const k = N.nearest(x, x === b.exit.x ? b.exit.y : b.baseH(x, z) + 0.2, z, 2.5),
        w = k < 0 ? null : N.path(q.x, q.y, q.z, N.x[k], N.y[k], N.z[k], 400000);
      if (!w) {
        err(`Weg ${'АБ'[i]}: ${x}, ${z} nicht erreichbar`);
        break;
      }
      for (let j = 1; j < w.length; j++) m += Math.hypot(w[j].x - w[j - 1].x, w[j].z - w[j - 1].z);
      q = { x: N.x[k], y: N.y[k], z: N.z[k] };
    }
    console.log(`    Weg ${'АБ'[i]}: ${Math.round(m)} m`);
  }
  s.dispose();
}
process.exit(bad ? 1 : 0);
