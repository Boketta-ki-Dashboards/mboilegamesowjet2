/**
 * Sucht Plaetze fuer umwerfbare Hindernisse (Auftrag 0.17, §12): an einer geraden Wand, in einem Durchgang, den das Hindernis nach
 * dem Fall wirklich versperrt, auf Wegen, die man bei einer Flucht benutzt, und weit weg von Tueren, Aufgaben, Schraenken, Gleisen.
 *   npx tsx tools/topple-find.ts 1,2,3 [--write]
 * Eintrag: [Art, x, y, z, Drehung, Reichweite]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { rng } from '../src/engine/math';
import { entry } from '../src/levels';
import { buildLevel } from '../src/levels/types';
import { KINDS, TOPPLE, type ToppleKind } from '../src/world/topple';
import { TOPPLES } from '../src/world/topple-spots';

const FILE = 'src/world/topple-spots.ts';
const seg = (px: number, pz: number, a: readonly [number, number], b: readonly [number, number]): number => {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t);
};
/** Was in der Stadt naheliegt, bekommt den Vorzug */
const LIKE: Record<number, ToppleKind[]> = {
  1: ['pallets', 'tools', 'chests', 'laundry'],
  2: ['shelf', 'barrier', 'pallets', 'tools'],
  3: ['chests', 'pallets', 'shelf', 'cart'],
  4: ['buffet', 'bottles', 'laundry', 'cart'],
  5: ['barrier', 'pallets', 'bottles', 'tools'],
  6: ['tools', 'shelf', 'pallets', 'barrier'],
  7: ['cart', 'buffet', 'bottles', 'pallets'],
  8: ['chests', 'laundry', 'pallets', 'shelf'],
  9: ['chests', 'bottles', 'pallets', 'cart'],
  10: ['bottles', 'buffet', 'barrier', 'stall'],
  11: ['stall', 'bottles', 'laundry', 'cart'],
  12: ['laundry', 'stall', 'bottles', 'buffet'],
  13: ['cart', 'barrier', 'chests', 'bottles'],
  14: ['chests', 'stall', 'bottles', 'pallets'],
  15: ['stall', 'cart', 'laundry', 'chests'],
  16: ['barrier', 'buffet', 'bottles', 'cart'],
  17: ['cart', 'stall', 'chests', 'laundry'],
  18: ['pallets', 'barrier', 'chests', 'tools'],
};
type Row = (typeof TOPPLES)[number][number];
export async function find(num: number, log = false): Promise<Row[]> {
  delete TOPPLES[num];
  const def = await entry(num)!.load(),
    L = buildLevel(def),
    { b, nav: N } = L,
    C = b.col,
    roads = b.paths.filter((p) => p.kind === 'road'),
    flats = new Set(b.homes.map((h) => h.zone)),
    inHome = (x: number, z: number, y: number): boolean => flats.has(C.ground(x, z, y + 0.3).zone),
    main = new Uint8Array(N.size),
    Q = [N.nearest(b.spawn.x, b.spawn.y, b.spawn.z)];
  main[Q[0]] = 1;
  for (let i = 0; i < Q.length; i++)
    for (let k = 0; k < 8; k++) {
      const m = N.link[Q[i] * 8 + k];
      if (m >= 0 && !main[m] && !L.sealed[m]) {
        main[m] = 1;
        Q.push(m);
      }
    }
  const clear = (x: number, z: number, y: number, r = 0.04, h = 1.5): boolean =>
      C.clear(x, z, r, y + 0.05, h).ok && C.clear(x, z, r, y + 0.05, h).door < 0,
    flat = (x: number, z: number, y: number): boolean => Math.abs(C.ground(x, z, y + 0.3).y - y) < 0.1,
    NI = def.night,
    /** [x, z, Abstand] */ shy: [number, number, number][] = [
      ...b.posters.map((q): [number, number, number] => [q.x, q.z, 2.6]),
      ...b.devices.map((q): [number, number, number] => [q.x, q.z, 2.2]),
      ...b.doors.map((q): [number, number, number] => [q.x, q.z, 2]),
      ...b.lockers.map((q): [number, number, number] => [q.x, q.z, 1.9]),
      ...b.portals.map((q): [number, number, number] => [q.x, q.z, 2.3]),
      ...b.vaults.map((q): [number, number, number] => [q.x, q.z, 2.3]),
      ...b.batteries.map((q): [number, number, number] => [q.x, q.z, 1.3]),
      ...[...b.patrol, ...b.watch].map((q): [number, number, number] => [q.x, q.z, 1.2]),
      ...b.keep.map(([x, z, r]): [number, number, number] => [x, z, r * 0.8]),
      [b.exit.x, b.exit.z, 6],
      [b.spawn.x, b.spawn.z, 5],
      [NI.start.x, NI.start.z, 3],
      [NI.friend.x, NI.friend.z, 3],
    ];
  // Wo in einer Nacht wirklich gelaufen wird: kuerzeste Wege zwischen allem, was zaehlt
  const P = [b.spawn, b.exit, ...b.posters, ...b.lockers, ...b.patrol, ...b.devices.filter((_, i) => i % 2 === 0), ...b.batteries],
    r = rng(num * 77 + 5),
    heat = new Map<string, [number, number, number]>(),
    K = (x: number, z: number): string => Math.round(x / 1.5) + ',' + Math.round(z / 1.5);
  for (let i = 0; i < 420; i++) {
    const a = P[Math.floor(r() * P.length)],
      c = P[Math.floor(r() * P.length)];
    if (a === c) continue;
    const w = N.path(a.x, a.y, a.z, c.x, c.y, c.z, 90000, (n) => 1 + ((n * 7919 + i * 31) % 17) / 40);
    for (let k = 1; w && k < w.length; k++) {
      const l = Math.hypot(w[k].x - w[k - 1].x, w[k].z - w[k - 1].z),
        n = Math.ceil(l / 1.5);
      for (let m = 0; m < n; m++) {
        const key = K(w[k - 1].x + ((w[k].x - w[k - 1].x) * m) / n, w[k - 1].z + ((w[k].z - w[k - 1].z) * m) / n),
          h = heat.get(key) ?? [0, 0, 0];
        h[0]++;
        h[1] += Math.abs((w[k].x - w[k - 1].x) / (l || 1));
        h[2] += Math.abs((w[k].z - w[k - 1].z) / (l || 1));
        heat.set(key, h);
      }
    }
  }
  // Wirkliche Wandrichtungen in der Naehe jedes Punkts statt fester Himmelsrichtungen
  const near = new Map<string, number[]>();
  for (const q of C.boxes) {
    if (q.door >= 0 || q.soft || q.y1 - q.y0 < 1.2 || Math.max(q.hx, q.hz) < 0.5) continue;
    const yaw = Math.atan2(q.s, q.c),
      R = q.r + 2;
    for (let i = Math.floor((q.x - R) / 2); i <= (q.x + R) / 2; i++)
      for (let k = Math.floor((q.z - R) / 2); k <= (q.z + R) / 2; k++) {
        const l = near.get(i + ',' + k) ?? [];
        for (let m = 0; m < 4; m++) {
          const v = Math.atan2(Math.sin(yaw + (m * Math.PI) / 2), Math.cos(yaw + (m * Math.PI) / 2));
          if (!l.some((o) => Math.abs(Math.sin((o - v) / 2)) < 0.01)) l.push(v);
        }
        near.set(i + ',' + k, l);
      }
  }
  const C0: { row: Row; s: number; gap: number; inside: boolean; zone: number }[] = [];
  for (let i = 0; i < N.size; i++) {
    if (!main[i]) continue;
    const H = heat.get(K(N.x[i], N.z[i])) ?? [0.15, 0, 0];
    const x = N.x[i],
      y = N.y[i],
      z = N.z[i],
      zone = N.zone[i];
    if (flats.has(zone) || shy.some(([a, c, q]) => Math.hypot(a - x, c - z) < q)) continue;
    for (const yaw of near.get(Math.floor(x / 2) + ',' + Math.floor(z / 2)) ?? []) {
      const s = Math.sin(yaw),
        c = Math.cos(yaw);
      // Der Weg laeuft an der Wand entlang, nicht auf sie zu
      if (Math.abs(H[1] * s) + Math.abs(H[2] * c) > H[0] * 0.55) continue;
      const wall = (o: number): number => {
        for (let d = 0.1; d < 1.9; d += 0.04) if (!clear(x + c * o - s * d, z - s * o - c * d, y)) return d;
        return 9;
      };
      const a = wall(0);
      if (a > 1.8 || [-0.55, -0.3, 0.3, 0.55].some((o) => Math.abs(wall(o) - a) > 0.07)) continue;
      const ox = x - s * (a - 0.06),
        oz = z - c * (a - 0.06),
        at = (lx: number, lz: number): [number, number] => [ox + c * lx + s * lz, oz - s * lx + c * lz];
      // Die Wand muss hoch genug sein, sonst steht das Regal an einer Bruestung
      const [wx, wz] = at(0, -0.14);
      if (C.clear(wx, wz, 0.05, y + 1.3, 0.3).ok) continue;
      let gap = 9;
      for (const lx of [-0.5, 0, 0.5])
        for (let d = 0.2; d < 5; d += 0.05) {
          const [px, pz] = at(lx, d);
          if (!clear(px, pz, y)) {
            gap = Math.min(gap, d);
            break;
          }
        }
      if (gap > 4.6) continue;
      for (const kind of KINDS) {
        const T = TOPPLE[kind];
        if ((T.where === 'in' && !zone) || (T.where === 'out' && zone)) continue;
        if (gap - T.d < 1.25 || T.reach > gap + 0.25 || gap - T.reach > 0.85) continue;
        const reach = Math.min(T.reach, gap - 0.04);
        let ok = true;
        for (let lx = -T.w / 2; ok && lx <= T.w / 2 + 0.01; lx += T.w / 6)
          for (let lz = 0.1; ok && lz <= reach; lz += 0.2) {
            const [px, pz] = at(lx, lz);
            ok =
              clear(px, pz, y, 0.05) &&
              flat(px, pz, y) &&
              C.ground(px, pz, y + 0.3).zone === zone &&
              !inHome(px, pz, y) &&
              !roads.some((p) => p.pts.some((q, k) => k > 0 && seg(px, pz, p.pts[k - 1], q) < p.w / 2 + 0.4));
          }
        // Zu beiden Seiten muss der Gang weitergehen, sonst versperrt es nur eine Ecke
        for (const e of [-1, 1]) {
          const [px, pz] = at(e * (T.w / 2 + 0.9), T.d + 0.55);
          const k = N.nearest(px, y, pz, 0.5);
          if (k < 0 || !main[k]) ok = false;
        }
        // Platz fuer einen Kopf ueber dem stehenden Hindernis
        const [hx, hz] = at(0, T.d / 2);
        if (!ok || !C.clear(hx, hz, 0.1, y + 0.1, T.h + 0.1).ok) continue;
        C0.push({
          row: [kind, +ox.toFixed(3), +y.toFixed(3), +oz.toFixed(3), +yaw.toFixed(4), +reach.toFixed(2)],
          s:
            Math.sqrt(H[0]) *
            (gap - T.reach < 0.9 ? 1.25 - Math.max(0, gap - T.reach) * 0.6 : 0.35) *
            (LIKE[num]?.includes(kind) ? 1.35 : 1),
          gap,
          inside: zone > 0,
          zone,
        });
      }
    }
  }
  C0.sort((a, b) => b.s - a.s);
  const want = num > 10 ? 6 : 8,
    out: typeof C0 = [],
    used: Partial<Record<ToppleKind, number>> = {};
  /** Probe aufs Exempel: Was kostet es, daran vorbeizukommen? Meter Umweg, oder die Raeumzeit, wenn es keinen gibt. */
  const worth = ([kind, x, y, z, yaw, reach]: Row): number => {
    const T = TOPPLE[kind],
      s = Math.sin(yaw),
      c = Math.cos(yaw),
      mid = T.d + 0.55,
      W = (e: number): number => N.nearest(x + c * e + s * mid, y, z - s * e + c * mid, 1),
      a = W(-T.w / 2 - 1.1),
      e = W(T.w / 2 + 1.1),
      way = (): number => {
        const w = a < 0 || e < 0 ? null : N.path(N.x[a], N.y[a], N.z[a], N.x[e], N.y[e], N.z[e], 90000);
        let l = 0;
        for (let k = 1; w && k < w.length; k++) l += Math.hypot(w[k].x - w[k - 1].x, w[k].z - w[k - 1].z);
        return w ? l : -1;
      },
      m = (T.d * 0.35 + reach) / 2,
      put = (k: number): number => N.weigh(x + s * m, y, z + c * m, T.w / 2 + 0.3, (reach - T.d * 0.35) / 2 + 0.3, yaw, k);
    // Der Platz der stehenden Form ist schon vorher kein Weg
    N.weigh(x + (s * T.d) / 2, y, z + (c * T.d) / 2, T.w / 2 + 0.25, T.d / 2 + 0.25, yaw, 60);
    const p0 = way();
    put(40);
    const p1 = way();
    put(1);
    N.weigh(x + (s * T.d) / 2, y, z + (c * T.d) / 2, T.w / 2 + 0.25, T.d / 2 + 0.25, yaw, 1);
    return p0 < 0 || p0 > T.w + 4.2 ? -1 : p1 - p0 < 0.5 ? 99 : p1 - p0;
  };
  const known = new Map<(typeof C0)[number], number>();
  // Erst verteilt und hoechstens zur Haelfte drinnen, dann dichter
  for (const [space, half] of [
    [19, 0.5],
    [13, 0.5],
    [9, 0.5],
    [9, 1],
  ])
    for (const q of C0) {
      if (out.length >= want) break;
      if (out.some((o) => Math.hypot(o.row[1] - q.row[1], o.row[3] - q.row[3]) < space && Math.abs(o.row[2] - q.row[2]) < 2.2)) continue;
      // Hoechstens zwei gleiche, und nicht alle drinnen
      if ((used[q.row[0]] ?? 0) >= 2 || (q.inside && out.filter((o) => o.inside).length >= want * half)) continue;
      if (!known.has(q)) known.set(q, worth(q.row));
      if (known.get(q)! < 7) continue;
      out.push(q);
      used[q.row[0]] = (used[q.row[0]] ?? 0) + 1;
    }
  if (log) {
    console.log(
      num,
      def.name?.de ?? '',
      'Kandidaten',
      C0.length,
      'geprueft',
      known.size,
      '-> gewaehlt',
      out.length,
      'drinnen',
      out.filter((q) => q.inside).length,
    );
    for (const q of out)
      console.log(
        '   ',
        q.row.join(' '),
        'Gang',
        q.gap.toFixed(2),
        'Zone',
        q.zone,
        'Umweg',
        known.get(q)!.toFixed(1),
        'Wert',
        q.s.toFixed(1),
      );
  }
  return out.map((q) => q.row);
}
if (process.argv[1]?.endsWith('topple-find.ts')) {
  const all: Record<number, Row[]> = {};
  for (const n of process.argv[2].split(',').map(Number)) all[n] = await find(n, true);
  if (process.argv.includes('--write')) {
    // Nur die eigenen Zeilen ersetzen: Mehrere Staedte koennen nacheinander gesucht werden
    const head = readFileSync(FILE, 'utf8').split('export const TOPPLES')[0],
      old = (await import('../src/world/topple-spots')).TOPPLES;
    const rows = { ...old, ...all };
    writeFileSync(
      FILE,
      head +
        'export const TOPPLES: Record<number, [ToppleKind, number, number, number, number, number][]> = {\n' +
        Object.entries(rows)
          .map(([n, R]) => `  ${n}: [\n${R.map((q) => `    ['${q[0]}', ${q.slice(1).join(', ')}],`).join('\n')}\n  ],`)
          .join('\n') +
        '\n};\n',
    );
  }
}
