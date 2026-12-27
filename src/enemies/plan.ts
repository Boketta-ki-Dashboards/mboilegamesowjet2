import { rng } from '../engine/math';
import type { BuiltLevel } from '../levels/types';

/** Hoechstens ein geplanter Hinterhalt je Versuch: ein Zimmer mit Plakat oder ein leerer Spind; oft auch keiner. */
export interface Plan {
  kind: 'room' | 'locker';
  /** Plakatnummer oder Spindnummer */ ref: number;
  /** Wartepunkt; beim Spind der Platz davor */ x: number;
  y: number;
  z: number;
  /** Eingang, an dem man die Vorzeichen bemerkt */ door: { x: number; y: number; z: number };
  zone: number;
  key: string;
}
export interface Portal {
  x: number;
  y: number;
  z: number;
  /** Punkt draussen */ ox: number;
  oy: number;
  oz: number;
}
const cache = new WeakMap<BuiltLevel, Map<number, Portal[]>>(),
  roomCache = new WeakMap<BuiltLevel, Plan[]>(),
  closetCache = new WeakMap<BuiltLevel, Plan[]>();
/** Uebergaenge einer Zone ins Freie, aus dem Wegenetz gelesen: Tueren, Tore und offene Durchgaenge. */
/** Mit `own` nur die Oeffnungen dieses einen Raums; sonst zaehlt das ganze Haus samt Wohnungen, Laubengang und offenen Fenstern. */
export function portals(L: BuiltLevel, zone: number, own = false): Portal[] {
  if (zone <= 0) return [];
  let m = cache.get(L);
  if (!m) cache.set(L, (m = new Map()));
  const H = own ? 0 : L.b.house(zone),
    key = own ? -zone : H,
    had = m.get(key);
  if (had) return had;
  const N = L.nav,
    out: Portal[] = [];
  for (let k = 0; k < N.size; k++) {
    if (own ? N.zone[k] !== zone : N.zone[k] <= 0 || L.b.house(N.zone[k]) !== H) continue;
    N.each(k, (j) => {
      if (N.zone[j] !== 0 || L.sealed[j] || out.some((q) => Math.hypot(q.x - N.x[k], q.z - N.z[k]) < 2.6)) return;
      out.push({ x: N.x[k], y: N.y[k], z: N.z[k], ox: N.x[j], oy: N.y[j], oz: N.z[j] });
    });
  }
  m.set(key, out);
  return out;
}
/** Geeignete Zimmer: Platz zum Ausweichen oder zweiter Ausgang, Wartepunkt neben dem Weg zum Plakat und nie im Eingang. */
export function rooms(L: BuiltLevel): Plan[] {
  const had = roomCache.get(L);
  if (had) return had;
  const { b, nav: N } = L,
    R: Plan[] = [];
  for (const p of b.posters) {
    if (!p.zone) continue;
    const y = p.y - 1.5,
      floor: number[] = [];
    for (let k = 0; k < N.size; k++)
      if (N.zone[k] === p.zone && Math.abs(N.y[k] - y) < 1.1 && Math.hypot(N.x[k] - p.x, N.z[k] - p.z) < 16) floor.push(k);
    const D = portals(L, p.zone, true),
      area = floor.length * N.cell * N.cell;
    if (!D.length || area < 40 || (area < 60 && D.length < 2)) continue;
    const at = N.nearest(p.x + p.nx, y, p.z + p.nz, 1.6);
    if (at < 0) continue;
    // Eingang, der zuerst zum Plakat fuehrt
    let way: { x: number; y: number; z: number }[] | null = null,
      door = D[0],
      bl = 1e9;
    for (const d of D) {
      const w = N.path(d.x, d.y, d.z, N.x[at], N.y[at], N.z[at], 60000);
      if (!w) continue;
      let l = 0;
      for (let i = 1; i < w.length; i++) l += Math.hypot(w[i].x - w[i - 1].x, w[i].z - w[i - 1].z);
      if (l < bl) {
        bl = l;
        way = w;
        door = d;
      }
    }
    if (!way) continue;
    let best = -1,
      bs = -1e9;
    for (const k of floor) {
      const x = N.x[k],
        z = N.z[k],
        dp = Math.hypot(x - p.x, z - p.z),
        dd = Math.min(...D.map((q) => (Math.abs(q.y - N.y[k]) < 1.5 ? Math.hypot(q.x - x, q.z - z) : 9)));
      if (dp < 2.2 || dp > 7.5 || dd < 3 || N.door[k] >= 0) continue;
      let off = 1e9;
      for (let i = 1; i < way.length; i++) {
        const a = way[i - 1],
          c = way[i],
          l = Math.hypot(c.x - a.x, c.z - a.z) || 1,
          t = Math.max(0, Math.min(1, ((x - a.x) * (c.x - a.x) + (z - a.z) * (c.z - a.z)) / (l * l)));
        off = Math.min(off, Math.hypot(a.x + (c.x - a.x) * t - x, a.z + (c.z - a.z) * t - z));
      }
      if (off < 1.7) continue;
      if (b.lockers.some((l) => Math.hypot(l.x - x, l.z - z) < 1.3)) continue;
      if (!b.col.los(x, N.y[k] + 1.6, z, p.x + p.nx * 0.5, p.y, p.z + p.nz * 0.5)) continue;
      const s = N.tight[k] * 1.6 - Math.abs(off - 2.6) * 0.5 - Math.abs(dp - 4) * 0.3;
      if (s > bs) {
        bs = s;
        best = k;
      }
    }
    if (best < 0) continue;
    // Grosse Hallen: die Vorzeichen gehoeren dorthin, wo der Weg ihm nahe kommt, nicht an das ferne Tor
    let near = door as { x: number; y: number; z: number };
    if (Math.hypot(door.x - N.x[best], door.z - N.z[best]) > 9)
      search: for (let i = 1; i < way.length; i++) {
        const a = way[i - 1],
          c = way[i],
          n = Math.max(1, Math.ceil(Math.hypot(c.x - a.x, c.z - a.z) / 0.5));
        for (let j = 1; j <= n; j++) {
          const q = { x: a.x + ((c.x - a.x) * j) / n, y: a.y + ((c.y - a.y) * j) / n, z: a.z + ((c.z - a.z) * j) / n };
          if (Math.hypot(q.x - N.x[best], q.z - N.z[best]) > 7) continue;
          near = q;
          break search;
        }
      }
    if (best >= 0)
      R.push({
        kind: 'room',
        ref: p.n,
        x: N.x[best],
        y: N.y[best],
        z: N.z[best],
        door: { x: near.x, y: near.y, z: near.z },
        zone: p.zone,
        key: 'room' + p.n,
      });
  }
  roomCache.set(L, R);
  return R;
}
/** Spinde, zu denen es in Reichweite einen sicheren zweiten gibt. */
export function closets(L: BuiltLevel): Plan[] {
  const had = closetCache.get(L);
  if (had) return had;
  const { b, nav: N } = L,
    F = b.lockers.map((l) => {
      const x = l.x + Math.sin(l.yaw) * 0.9,
        z = l.z + Math.cos(l.yaw) * 0.9,
        k = N.nearest(x, l.y, z, 1);
      return k < 0 || L.sealed[k] ? null : { id: l.id, x: N.x[k], y: N.y[k], z: N.z[k], zone: N.zone[k] };
    }),
    R: Plan[] = [];
  for (const f of F) {
    if (!f) continue;
    const other = F.some(
      (o) => o && o.id !== f.id && Math.hypot(o.x - f.x, o.z - f.z) < 45 && N.distance(f.x, f.y, f.z, o.x, o.y, o.z) < 60,
    );
    if (!other || Math.hypot(f.x - b.exit.x, f.z - b.exit.z) < 14 || Math.hypot(f.x - b.spawn.x, f.z - b.spawn.z) < 12) continue;
    // Auf Treppenabsaetzen ist kein Platz, um auszuweichen
    if (f.zone && portals(L, f.zone, true).length < 2 && N.around(f.x, f.y, f.z, 4) < 60) continue;
    R.push({ kind: 'locker', ref: f.id, x: f.x, y: f.y, z: f.z, door: { x: f.x, y: f.y, z: f.z }, zone: f.zone, key: 'locker' + f.id });
  }
  closetCache.set(L, R);
  return R;
}
/** Was diese Nacht geplant ist. `avoid` schliesst die Stelle des letzten Versuchs aus. */
export function choose(L: BuiltLevel, seed: number, avoid = ''): Plan | null {
  const r = rng(seed ^ 0x2c91),
    u = r(),
    kind = u < 0.36 ? 'room' : u < 0.58 ? 'locker' : null;
  if (!kind) return null;
  const P = (kind === 'room' ? rooms(L) : closets(L)).filter((q) => q.key !== avoid);
  return P.length ? P[Math.floor(r() * P.length)] : null;
}
