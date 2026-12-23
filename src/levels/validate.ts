import type { BuiltLevel } from './types';
import { posterId, POSTERS_PER_LEVEL } from '../gameplay/progress';

export interface PosterReach {
  n: number;
  x: number;
  y: number;
  z: number;
  place: string;
  node: number;
}
export interface Report {
  errors: string[];
  warnings: string[];
  reach: PosterReach[];
  interiors: string[];
  stats: {
    nav: number;
    boxes: number;
    tris: number;
    batches: number;
    lamps: number;
    lockers: number;
    doors: number;
    props: number;
    route: number;
  };
}
/** Netzknoten, von dem aus ein Punkt mit freier Sicht aus Augenhoehe angesehen werden kann. */
export function standNode(L: BuiltLevel, x: number, y: number, z: number, nx: number, nz: number, max = 2.3): number {
  const N = L.nav,
    w = L.b.col;
  let best = -1,
    bs = 1e9;
  const ax = x + nx * 0.06,
    az = z + nz * 0.06;
  for (let i = 0; i < N.size; i++) {
    const dx = N.x[i] - x,
      dz = N.z[i] - z,
      h = Math.hypot(dx, dz);
    if (h > max || h < 0.55) continue;
    const e = N.y[i] + 1.64,
      dy = y - e;
    if (Math.hypot(h, dy) > 2.55 || Math.abs(dy) > 1.7) continue;
    const f = (dx * nx + dz * nz) / h;
    if (f < 0.35) continue;
    if (N.door[i] >= 0) continue;
    const s = Math.abs(h - 1.3) - f * 0.8 + N.tight[i] * 0.2;
    if (s < bs && w.los(N.x[i], e, N.z[i], ax, y, az, '', false)) {
      bs = s;
      best = i;
    }
  }
  return best;
}
export function validateLevel(L: BuiltLevel): Report {
  const { b, nav: N, def } = L,
    w = b.col,
    errors: string[] = [],
    warnings: string[] = [],
    reach: PosterReach[] = [];
  const E = (m: string): void => {
    errors.push(`${def.id}: ${m}`);
  };
  if (N.size < 4000) E(`Navigationsnetz zu klein (${N.size})`);
  const ns = b.posters.map((p) => p.n).sort((a, c) => a - c);
  if (ns.length !== POSTERS_PER_LEVEL || ns.some((v, i) => v !== i + 1)) E(`Plakate ${ns.join(',')} statt 1..9`);
  for (const p of [...b.posters].sort((a, c) => a.n - c.n)) {
    const id = posterId(def.num, p.n);
    if (w.los(p.x + p.nx * 0.08, p.y, p.z + p.nz * 0.08, p.x - p.nx * 0.45, p.y, p.z - p.nz * 0.45, '', false))
      E(`${id} haengt nicht an einer Wand (${p.place})`);
    const c = w.height(p.x + p.nx * 0.5, p.z + p.nz * 0.5);
    if (p.zone === 0 && p.y - p.h / 2 < c + 0.25) E(`${id} zu tief (${(p.y - p.h / 2 - c).toFixed(2)} m)`);
    const k = standNode(L, p.x, p.y, p.z, p.nx, p.nz);
    if (k < 0) {
      E(`${id} nicht erreichbar (${p.place} @ ${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)})`);
      continue;
    }
    reach.push({ n: p.n, x: N.x[k], y: N.y[k], z: N.z[k], place: p.place, node: k });
  }
  for (const l of b.lockers) {
    const x = l.x + Math.sin(l.yaw) * 0.85,
      z = l.z + Math.cos(l.yaw) * 0.85,
      k = N.nearest(x, l.y, z, 1);
    if (k < 0 || Math.hypot(N.x[k] - x, N.z[k] - z) > 0.75 || Math.abs(N.y[k] - l.y) > 0.8)
      E(`Schrank ${l.id} @ ${l.x.toFixed(1)},${l.z.toFixed(1)} nicht zugaenglich`);
  }
  if (b.lockers.length < 6) E(`nur ${b.lockers.length} Schraenke`);
  const inner = new Map<number, number>();
  for (let i = 0; i < N.size; i++) if (N.zone[i]) inner.set(N.zone[i], (inner.get(N.zone[i]) ?? 0) + 1);
  const interiors = [...inner].filter(([, n]) => n > 25).map(([z]) => b.zones[z].name);
  if (interiors.length < 2) E(`nur ${interiors.length} begehbare Innenraeume`);
  const ex = N.nearest(b.exit.x, b.exit.y, b.exit.z, 1.5);
  if (ex < 0) E('Ausgang nicht erreichbar');
  const lock = new Set(b.doors.filter((d) => d.locked === 'exit').map((d) => d.id));
  if (!lock.size) E('kein gesperrter Ausgang');
  // Ausgang darf ohne 9/9 nicht umgangen werden
  const s = N.nearest(b.spawn.x, b.spawn.y, b.spawn.z),
    seen = new Uint8Array(N.size),
    q = [s];
  seen[s] = 1;
  for (let i = 0; i < q.length; i++)
    for (let k = 0; k < 8; k++) {
      const m = N.link[q[i] * 8 + k];
      if (m >= 0 && !seen[m] && !lock.has(N.door[m])) {
        seen[m] = 1;
        q.push(m);
      }
    }
  if (ex >= 0 && seen[ex]) E('Ausgang ohne Freischaltung erreichbar');
  for (const r of reach) if (!seen[r.node]) E(`${posterId(def.num, r.n)} liegt hinter dem gesperrten Ausgang`);
  for (const p of b.patrol)
    if (N.nearest(p.x, p.y, p.z, 2) < 0) warnings.push(`${def.id}: Patrouillenpunkt ${p.x},${p.z} liegt nicht im Netz`);
  for (const p of b.watch)
    if (N.nearest(p.x, p.y, p.z, 2) < 0) warnings.push(`${def.id}: Beobachtungspunkt ${p.x},${p.z} liegt nicht im Netz`);
  b.batteries.forEach((p, i) => {
    if (N.nearest(p.x, p.y, p.z, 2.2) < 0) E(`Batterie ${i} nicht erreichbar`);
  });
  // Kein begehbarer Hohlraum unter Podesten/Boeden (Kopffreiheit 1,4 m)
  let under = 0,
    ux = 0,
    uz = 0;
  for (let i = 0; i < N.size; i++) {
    const g = w.ground(N.x[i], N.z[i], N.y[i] + 0.94, 0.46);
    if (g.y > N.y[i] + 0.3 && w.clear(N.x[i], N.z[i], 0.3, g.y).ok) {
      const h2 = w.height(N.x[i], N.z[i]);
      if (Math.abs(h2 - N.y[i]) < 0.06) {
        under++;
        ux = N.x[i];
        uz = N.z[i];
      }
    }
  }
  if (under > 12) warnings.push(`${def.id}: ${under} Knoten unter begehbaren Flaechen, z. B. ${ux.toFixed(1)},${uz.toFixed(1)}`);
  let route = 0,
    a = { x: b.spawn.x, y: b.spawn.y, z: b.spawn.z };
  for (const r of reach) {
    const d = N.distance(a.x, a.y, a.z, r.x, r.y, r.z);
    if (!isFinite(d)) E(`kein Weg zu ${posterId(def.num, r.n)}`);
    else route += d;
    a = r;
  }
  let tris = 0;
  b.batches.forEach((q2) => (tris += q2.idx.length / 3));
  return {
    errors,
    warnings,
    reach,
    interiors,
    stats: {
      nav: N.size,
      boxes: w.boxes.length,
      tris,
      batches: b.batches.size,
      lamps: b.lamps.length,
      lockers: b.lockers.length,
      doors: b.doors.length,
      props: b.props.length,
      route: Math.round(route),
    },
  };
}
