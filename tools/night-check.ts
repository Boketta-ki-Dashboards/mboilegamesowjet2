// Prueft die Stadtkonfiguration am gebauten Kapitel: Mischa, Geraete, Fluchtwege, Runden, Engpaesse, Haltepunkte.
// Aufruf: npx tsx tools/night-check.ts [stadt ...]
import { buildLevel, type BuiltLevel } from '../src/levels/types';
import { LEVELS, entry } from '../src/levels/index';
import { validateLevel } from '../src/levels/validate';
import { SPRINT } from '../src/player/player';
import { Friend } from '../src/gameplay/friend';
import { escape } from './finale-paths';

export interface NightReport {
  errors: string[];
  /** Laengen beider Fluchtwege ab Plakat 9 in Metern */ routes: number[];
  shortest: Record<number, number>;
}
export function checkNight(L: BuiltLevel): NightReport {
  const { b, nav: N, def } = L,
    n = def.night,
    E: string[] = [],
    node = (x: number, z: number, y?: number, r = 1.6): number => {
      const k = N.nearest(x, y ?? b.baseH(x, z) + 0.2, z, r);
      return k >= 0 && Math.hypot(N.x[k] - x, N.z[k] - z) < r ? k : -1;
    },
    reach = (x: number, z: number, what: string, y?: number): void => {
      const k = node(x, z, y);
      if (k < 0) E.push(`${what} (${x}, ${z}): kein begehbarer Punkt`);
      else if (!N.path(b.spawn.x, b.spawn.y, b.spawn.z, N.x[k], N.y[k], N.z[k], 400000)) E.push(`${what} (${x}, ${z}): nicht erreichbar`);
    };
  const M = new Friend(L, n.start, n.friend, {
      closed: () => false,
      doorOpen: () => true,
      doorLocked: () => false,
      openDoor: () => undefined,
    }),
    F = M.meetAt,
    A = M.start,
    toStart = N.distance(b.spawn.x, b.spawn.y, b.spawn.z, A.x, b.spawn.y, A.z);
  if (Math.hypot(A.x - n.start.x, A.z - n.start.z) > 0.25)
    E.push(`Mischas Startplatz liegt in einem Hindernis (${A.x.toFixed(1)}, ${A.z.toFixed(1)})`);
  if (toStart < 4 || toStart > 8.2) E.push(`Mischas Startplatz: ${toStart.toFixed(1)} m Laufweg, Ziel 4 bis 8`);
  if (!b.col.los(b.spawn.x, b.spawn.y + 1.64, b.spawn.z, A.x, M.y + 1.5, A.z)) E.push('Mischa ist vom Start aus nicht zu sehen');
  if (Math.abs(M.y - b.spawn.y) > 1.2) E.push('Mischas Startplatz liegt auf einer anderen Hoehe');
  if (Math.hypot(F.x - n.friend.x, F.z - n.friend.z) > 0.25)
    E.push(`Mischa steht in einem Hindernis, verschoben nach ${F.x.toFixed(1)}, ${F.z.toFixed(1)}`);
  reach(n.friend.x, n.friend.z, 'Mischa');
  for (const S of [F, A]) {
    for (const l of b.lockers) if (Math.hypot(l.x - S.x, l.z - S.z) < 1.2) E.push('Mischa steht vor einem Schrank');
    for (const d of b.doors) if (Math.hypot(d.x - S.x, d.z - S.z) < 1.5) E.push('Mischa steht vor einer Tuer');
  }
  for (const d of b.devices) {
    const x = d.x + Math.sin(d.yaw) * 0.9,
      z = d.z + Math.cos(d.yaw) * 0.9;
    reach(x, z, `Geraet ${d.kind}`, d.y - 1.2);
    if (d.kind !== 'plan') {
      reach(d.at.x, d.at.z, `Wirkort ${d.kind}`, d.kind === 'phone' ? undefined : d.y - 1.2);
      if (d.fork) reach(d.fork.x, d.fork.z, `Abzweigung ${d.kind}`);
    }
  }
  n.variants.forEach((v) => {
    v.beat.forEach(([x, z]) => reach(x, z, `Runde ${v.id}`));
    v.first.forEach(([x, z]) => reach(x, z, `Erstauftritt ${v.id}`));
  });
  n.haunts?.forEach((h) => reach(h.x, h.z, 'Haltepunkt', h.y));
  n.cuts?.forEach((c) => reach(c.x, c.z, 'Engpass', c.y));
  n.crowd?.forEach((c) => {
    reach(...c.from, 'Pendler von');
    reach(...c.to, 'Pendler nach');
  });
  const p9 = b.posters.find((p) => p.n === 9)!,
    routes = n.routes.map((r, i) => {
      let [x, y, z] = [p9.x + p9.nx, p9.y - 1.5, p9.z + p9.nz],
        sum = 0,
        // Vom Fundort selbst zaehlt auch: beide Wege beginnen dort
        seen = Math.hypot(x - F.x, z - F.z) < 34 && b.col.los(x, y + 1.64, z, F.x, F.y + 1.5, F.z);
      for (const [vx, vz] of [...r.via, [b.exit.x, b.exit.z] as [number, number]]) {
        const last = vx === b.exit.x && vz === b.exit.z,
          k = last
            ? N.nearest(vx, b.exit.y, vz)
            : N.nearest(vx, i === 0 && def.num === 10 ? 0.2 : b.baseH(vx, vz) + 0.2, vz, 2.5) >= 0
              ? N.nearest(vx, b.baseH(vx, vz) + 0.2, vz, 2.5)
              : N.nearest(vx, 1.1, vz, 2.5);
        if (k < 0) {
          E.push(`Weg ${i + 1}: Punkt ${vx}, ${vz} nicht begehbar`);
          return Infinity;
        }
        const d = N.distance(x, y, z, N.x[k], N.y[k], N.z[k]);
        if (!isFinite(d)) E.push(`Weg ${i + 1}: Abschnitt bis ${vx}, ${vz} nicht verbunden`);
        sum += d;
        [x, y, z] = [N.x[k], N.y[k], N.z[k]];
        const q = N.path(x, y, z, F.x, F.y, F.z, 200000);
        void q;
        if (Math.hypot(x - F.x, z - F.z) < 34 && b.col.los(x, y + 1.64, z, F.x, F.y + 1.5, F.z)) seen = true;
      }
      if (!seen) E.push(`Weg ${i + 1}: Mischa ist von keinem Wegpunkt aus zu sehen`);
      return sum - b.exit.r;
    }),
    shortest = Object.fromEntries([7, 8, 9].map((k) => [k, escape(L, k)]));
  const best = Math.min(...Object.values(shortest)) / SPRINT;
  if (best < 8 || best > 17) E.push(`Guenstigster letzter Fund: ${best.toFixed(1)} s, Ziel 8 bis 15`);
  return { errors: E, routes, shortest };
}
if (process.argv[1]?.includes('night-check')) {
  const want = process.argv.slice(2).map(Number);
  for (let i = 0; i < LEVELS.length; i++) {
    if (want.length && !want.includes(i + 1)) continue;
    const L = buildLevel(await entry(i + 1)!.load()),
      v = validateLevel(L),
      r = checkNight(L);
    console.log(
      `${i + 1} ${L.def.city.de}: Wege ${r.routes.map((q) => `${q.toFixed(0)} m / ${(q / SPRINT).toFixed(1)} s`).join(' und ')}; letzter Fund`,
      Object.entries(r.shortest)
        .map(([k, d]) => `P${k} ${(d / SPRINT).toFixed(1)} s`)
        .join(', '),
      '; Rundweg',
      v.stats.route,
    );
    for (const e of [...v.errors.map((q) => 'VALIDATOR ' + q), ...v.warnings.map((q) => 'warn ' + q), ...r.errors]) console.log('   ', e);
  }
}
