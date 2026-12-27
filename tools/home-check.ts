import { entry } from '../src/levels';
import { buildLevel, type BuiltLevel } from '../src/levels/types';
import type { Home } from '../src/world/homes';

/**
 * Prueft alle Wohnungen einer Stadt wie zu Fuss: Von der Wohnungstuer aus wird mit Koerperbreite jeder Raum, jedes durchsuchbare
 * Moebel, jeder Schrank und jeder Fluchtweg gesucht; dazu das Wegenetz der Gegner. Aufruf: npx tsx tools/home-check.ts 1,2,3 [--tabelle]
 */
export interface HomeReport {
  no: number;
  /** nicht erreichbar */ rooms: string[];
  searches: string[];
  lockers: number;
  outs: string[];
  /** Raeume ohne Knoten fuer Gegner und Mischa */ nav: string[];
}
const CELL = 0.15,
  RAD = 0.28;
export function walkHome(L: BuiltLevel, h: Home): HomeReport {
  const { b, nav: N } = L,
    seen = new Map<string, boolean>(),
    Q: [number, number][] = [[0, 0]],
    at = (i: number, j: number): [number, number] => [h.in.x + i * CELL, h.in.z + j * CELL],
    free = (x: number, z: number): boolean => {
      const g = b.col.ground(x, z, h.y + 0.05);
      return Math.abs(g.y - h.y) < 0.05 && g.zone === h.zone && b.col.clear(x, z, RAD, h.y).ok;
    };
  seen.set('0,0', free(h.in.x, h.in.z));
  for (let k = 0; k < Q.length; k++)
    for (const [a, c] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const i = Q[k][0] + a,
        j = Q[k][1] + c,
        key = i + ',' + j;
      if (seen.has(key)) continue;
      const ok = free(...at(i, j));
      seen.set(key, ok);
      if (ok) Q.push([i, j]);
    }
  const near = (x: number, z: number, r: number): boolean => {
      for (const [i, j] of Q) {
        const [X, Z] = at(i, j);
        if (Math.hypot(X - x, Z - z) < r) return true;
      }
      return false;
    },
    node = (x: number, y: number, z: number, r: number): boolean => {
      const k = N.nearest(x, y, z, r);
      return k >= 0 && !L.sealed[k];
    },
    f = b.lots[h.lot].f,
    inside = (r: Home['rooms'][number], x: number, z: number, m: number): boolean => {
      const dx = x - r.x,
        dz = z - r.z;
      return Math.abs(dx * f.c - dz * f.s) < r.w / 2 - m && Math.abs(dx * f.s + dz * f.c) < r.d / 2 - m;
    };
  const R: HomeReport = { no: h.no, rooms: [], searches: [], lockers: 0, outs: [], nav: [] };
  for (const r of h.rooms) {
    let n = 0;
    for (const [i, j] of Q) if (inside(r, ...at(i, j), 0)) n++;
    if (n * CELL * CELL < Math.min(0.8, r.w * r.d * 0.12)) R.rooms.push(r.k);
    let m = 0;
    for (let k = 0; k < N.size; k++) if (N.zone[k] === h.zone && !L.sealed[k] && inside(r, N.x[k], N.z[k], 0)) m++;
    if (m < 1 || (r.w * r.d > 8 && m < 3)) R.nav.push(r.k);
  }
  for (const id of h.searches) {
    const q = b.searches[id],
      s = Math.sin(q.yaw),
      c = Math.cos(q.yaw);
    if (!near(q.x + s * (q.front + 0.5), q.z + c * (q.front + 0.5), 0.45)) R.searches.push(q.kind);
  }
  for (const id of h.lockers) {
    const l = b.lockers[id];
    if (!near(l.x + Math.sin(l.yaw) * 0.85, l.z + Math.cos(l.yaw) * 0.85, 0.45)) R.lockers++;
  }
  for (const o of h.outs) {
    if (o.kind === 'window') {
      const v = b.vaults[o.id];
      if (!near(v.b.x, v.b.z, 0.35)) R.outs.push('Fenster innen');
      if (!b.col.clear(v.a.x, v.a.z, 0.27, v.a.y + 0.02, 1.7).ok || !node(v.a.x, v.a.y, v.a.z, 0.8)) R.outs.push('Fenster aussen');
    } else {
      const d = b.doors[o.id],
        s = Math.sin(d.yaw),
        c = Math.cos(d.yaw);
      for (const k of [-1, 1])
        if (!node(d.x + s * 0.75 * k, d.y + 0.05, d.z + c * 0.75 * k, 0.7)) R.outs.push(o.kind + (k > 0 ? ' vorn' : ' hinten'));
    }
  }
  return R;
}
if (process.argv[1]?.endsWith('home-check.ts')) {
  const table = process.argv.includes('--tabelle');
  if (table)
    console.log(
      '| Stadt | Wohnhäuser | Wohngeschosse | Wohnungen | Typen | Grundrisse | Durchsuchbar | Schränke | Geheimnisse | Offene Fenster | Hoftreppen | Laubengänge | Geheimgänge | Fluchtwege zusammen |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    );
  for (const n of (process.argv[2] ?? '1').split(',').map(Number)) {
    const L = buildLevel(await entry(n)!.load()),
      { b } = L,
      H = b.homes,
      gal = b.lots.filter((q) => q.cfg.link && q.r && q.l).length,
      stairs = b.lots.filter((q) => q.cfg.link && q.cfg.steps && q.r && q.l).length,
      o = (k: string): number => H.reduce((a, h) => a + h.outs.filter((q) => q.kind === k).length, 0);
    if (table)
      console.log(
        `| ${L.def.city.de} | ${b.lots.length} | ${new Set(H.map((h) => h.lot + '|' + h.storey)).size} | ${H.length} | ${new Set(H.map((h) => h.type)).size} | ${new Set(H.map((h) => h.plan)).size} | ${H.reduce((a, h) => a + h.searches.length, 0)} | ${H.reduce((a, h) => a + h.lockers.length, 0)} | ${H.filter((h) => h.cache && h.cache.search >= 0).length + Math.min(2, H.length)} | ${o('window')} | ${stairs} | ${gal} | ${o('pass') / 2} | ${o('window') + stairs + gal + o('pass') / 2} |`,
      );
    for (const m of b.misfit) console.log(`${n} ${m}: kein passender Grundriss`);
    for (const h of H) {
      const r = walkHome(L, h);
      if (r.rooms.length + r.searches.length + r.lockers + r.outs.length + r.nav.length)
        console.log(`${n} Wohnung ${h.no} ${h.side}${h.storey} ${h.type} ${h.plan}:`, JSON.stringify(r));
    }
  }
}
