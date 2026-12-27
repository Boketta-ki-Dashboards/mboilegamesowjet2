/**
 * Sucht freie Plaetze fuer die Nebenorte der Fassung 0.16 (world/places.ts): ein begehbares Haus mit zwei Ausgaengen und Hofmauern
 * links und rechts, die moeglichst an vorhandene Waende anschliessen, damit eine wirkliche Abkuerzung entsteht.
 *   npx tsx tools/place-find.ts 1 [2 ...]      gibt Vorschlaege aus, geschrieben wird von Hand nach world/place-spots.ts
 */
import { entry } from '../src/levels';
import { buildLevel } from '../src/levels/types';
import { SPOTS } from '../src/world/place-spots';

const seg = (px: number, pz: number, a: [number, number], b: [number, number]): number => {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t);
};
for (const num of process.argv.slice(2).map(Number)) {
  delete SPOTS[num];
  const def = await entry(num).load(),
    L = buildLevel(def),
    { b, nav: N } = L,
    C = b.col,
    H = (x: number, z: number): number => b.baseH(x, z),
    half = def.terrain.half,
    roads = b.paths.filter((p) => p.kind === 'road'),
    ways = b.paths.filter((p) => p.kind !== 'road'),
    onRoad = (x: number, z: number, m: number): boolean =>
      roads.some((p) => p.pts.some((q, i) => i > 0 && seg(x, z, p.pts[i - 1], q) < p.w / 2 + m)),
    onWay = (x: number, z: number): boolean => ways.some((p) => p.pts.some((q, i) => i > 0 && seg(x, z, p.pts[i - 1], q) < p.w / 2 + 0.2)),
    // Von zu Fuss erreichbar, nicht hinter dem Ausgang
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
  const free = (x: number, z: number, r: number, h: number): boolean => {
      if (Math.abs(x) > half - 5 || Math.abs(z) > half - 5) return false;
      const y = H(x, z);
      if (Math.abs(y - h) > 0.55) return false;
      const g = C.ground(x, z, y + 0.5);
      return !g.zone && Math.abs(g.y - y) < 0.25 && C.clear(x, z, r, y + 0.1, 1.8).ok;
    },
    kept = (x: number, z: number, m: number): boolean =>
      b.keep.some(([a, c, r]) => Math.hypot(a - x, c - z) < r * 0.8 + m) ||
      Math.hypot(b.exit.x - x, b.exit.z - z) < 13 ||
      Math.hypot(b.spawn.x - x, b.spawn.z - z) < 11,
    solidAt = (x: number, z: number): boolean => !C.clear(x, z, 0.3, H(x, z) + 0.6, 1.2).ok;
  interface Cand {
    x: number;
    z: number;
    yaw: number;
    w: number;
    d: number;
    left: [number, boolean, number];
    right: [number, boolean, number];
    s: number;
  }
  const out: Cand[] = [];
  for (const [w, d] of [
    [7.6, 6.6],
    [6.8, 6.2],
    [6.2, 5.8],
  ])
    for (let x = -half + 8; x <= half - 8; x += 1.5)
      for (let z = -half + 8; z <= half - 8; z += 1.5) {
        const h = H(x, z);
        if (onRoad(x, z, d / 2) || kept(x, z, 2) || !free(x, z, 0.5, h)) continue;
        const k0 = N.nearest(x, h + 0.2, z, 1.5);
        if (k0 < 0 || !main[k0]) continue;
        for (const yaw of [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4]) {
          const c = Math.cos(yaw),
            s = Math.sin(yaw),
            W = (lx: number, lz: number): [number, number] => [x + lx * c + lz * s, z - lx * s + lz * c];
          let ok = true;
          for (let i = -w / 2 - 0.9; ok && i <= w / 2 + 0.91; i += 0.7)
            for (let j = -d / 2 - 1.5; ok && j <= d / 2 + 1.51; j += 0.7) {
              const [a, e] = W(i, j);
              ok =
                free(a, e, 0.45, h) &&
                !onRoad(a, e, 0.4) &&
                !kept(a, e, 0.2) &&
                !(Math.abs(i) < w / 2 && Math.abs(j) < d / 2 && onWay(a, e));
            }
          if (!ok) continue;
          // Vor beiden Tueren muss man wirklich ankommen
          const door = [W(-1.2, d / 2 + 1.3), W(1.2, -d / 2 - 1.3)].every(([a, e]) => {
            const k = N.nearest(a, H(a, e) + 0.2, e, 1);
            return k >= 0 && main[k];
          });
          if (
            !door ||
            b.life.some(
              (q) => Math.abs((q.x - x) * c - (q.z - z) * s) < w / 2 + 0.4 && Math.abs((q.x - x) * s + (q.z - z) * c) < d / 2 + 0.4,
            )
          )
            continue;
          const wall = (sgn: number): [number, boolean, number] => {
            let len = 0,
              abut = false;
            for (let t = 0.9; t <= 11; t += 0.45) {
              const [a, e] = W(sgn * (w / 2 + t), 0);
              // Durch eine offene Tuer lief die Mauer einmal quer durch ein Foyer: vor Tueren und in Raeumen ist Schluss
              if (C.ground(a, e, H(a, e) + 0.6).zone || b.doors.some((o) => Math.hypot(o.x - a, o.z - e) < 2)) {
                len = 0;
                break;
              }
              if (onRoad(a, e, 0.6) || kept(a, e, 0.5) || Math.abs(H(a, e) - h) > 1.1 || Math.abs(a) > half - 4 || Math.abs(e) > half - 4)
                break;
              if (solidAt(a, e)) {
                abut = true;
                break;
              }
              len = t;
            }
            if (!abut) len = Math.min(len, 6.5);
            // Stelle zum Uebersteigen: beide Seiten frei
            let low = -1;
            for (let t = 1.5; t <= len - 1.6 && low < 0; t += 0.4)
              if ([-2.2, -1.5, -0.85, 0.85, 1.5, 2.2].every((q) => free(...W(sgn * (w / 2 + t), q), 0.45, H(...W(sgn * (w / 2 + t), 0)))))
                low = t;
            return [Math.round((len + (abut ? 0.35 : 0)) * 100) / 100, abut, low];
          };
          const left = wall(-1),
            right = wall(1),
            lows = (left[2] > 0 ? 1 : 0) + (right[2] > 0 ? 1 : 0);
          if (!lows) continue;
          const near = Math.min(...[...b.posters, ...b.patrol].map((q) => Math.hypot(q.x - x, q.z - z))),
            old = Math.min(...b.vaults.map((q) => Math.hypot(q.x - x, q.z - z)), 99);
          if (old < 11) continue;
          out.push({
            x,
            z,
            yaw,
            w,
            d,
            left,
            right,
            s:
              lows * 3 +
              (left[1] ? 2.4 : 0) +
              (right[1] ? 2.4 : 0) +
              w * 0.5 -
              Math.abs(near - 14) * 0.09 +
              Math.min(old, 30) * 0.05 -
              (left[0] < 2.5 && !left[1] ? 1 : 0),
          });
        }
      }
  out.sort((p, q) => q.s - p.s);
  const best: Cand[] = [];
  for (const c of out) {
    if (best.every((q) => Math.hypot(q.x - c.x, q.z - c.z) > Math.max(18, half * 0.34))) best.push(c);
    if (best.length > 3) break;
  }
  console.log(`${num} ${def.city.de}: ${out.length} moegliche Plaetze`);
  const r2 = (v: number): number => Math.round(v * 100) / 100;
  for (const c of best)
    console.log(
      `  { x: ${c.x}, z: ${c.z}, yaw: ${r2(c.yaw)}, w: ${c.w}, d: ${c.d}, left: [${r2(c.left[0])}, ${r2(c.left[2])}], right: [${r2(c.right[0])}, ${r2(c.right[2])}] }, // ${r2(c.s)} ${c.left[1] ? 'L' : '-'}${c.right[1] ? 'R' : '-'}`,
    );
}
