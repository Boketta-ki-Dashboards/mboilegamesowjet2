/**
 * Prueft sichtbare Geometrie gegen begehbare Punkte: Liegt zwischen Knie und Augen eine waagerechte Flaeche, oder steht eine
 * sichtbare Wand quer im Weg, durch die man hindurchgeht? Die Kollision allein merkt solche Fehler nicht.
 *   npx tsx tools/visual-check.ts [stadt …]      mit ORTE=1 jede Haeufung einzeln: Mitte, Ausdehnung, Hoehe
 */
import { buildLevel } from '../src/levels/types';
import { entry, ALL_MAPS } from '../src/levels/index';

const nums = process.argv.slice(2).map(Number).filter(Boolean),
  EYE = 1.72,
  KNEE = 0.5,
  CELL = 1;
let bad = 0;
for (const n of nums.length ? nums : ALL_MAPS.map((q) => q.num)) {
  const L = buildLevel(await entry(n)!.load()),
    b = L.b,
    N = L.nav,
    H = new Map<string, number[]>(),
    T: { v: Float64Array; mat: string; zone: number; ny: number }[] = [];
  for (const q of b.batches.values()) {
    if (q.mat === 'far' || q.mat === 'glass' || q.mat === 'glow') continue;
    for (let i = 0; i < q.idx.length; i += 3) {
      const v = new Float64Array(9);
      for (let k = 0; k < 3; k++) for (let c = 0; c < 3; c++) v[k * 3 + c] = q.pos[q.idx[i + k] * 3 + c];
      const ux = v[3] - v[0],
        uy = v[4] - v[1],
        uz = v[5] - v[2],
        wx = v[6] - v[0],
        wy = v[7] - v[1],
        wz = v[8] - v[2],
        nx = uy * wz - uz * wy,
        ny = uz * wx - ux * wz,
        nz = ux * wy - uy * wx,
        l = Math.hypot(nx, ny, nz);
      // Kleinteile (Griffe, Rohre, Kabel) zaehlen nicht, nur Flaechen ab einem Zehntel Quadratmeter
      if (l < 0.2) continue;
      const id = T.push({ v, mat: q.mat, zone: q.zone, ny: ny / l }) - 1;
      const x0 = Math.min(v[0], v[3], v[6]),
        x1 = Math.max(v[0], v[3], v[6]),
        z0 = Math.min(v[2], v[5], v[8]),
        z1 = Math.max(v[2], v[5], v[8]);
      for (let a = Math.floor(x0 / CELL); a <= Math.floor(x1 / CELL); a++)
        for (let c = Math.floor(z0 / CELL); c <= Math.floor(z1 / CELL); c++) {
          const k = a + ',' + c,
            h = H.get(k);
          if (h) h.push(id);
          else H.set(k, [id]);
        }
    }
  }
  const near = (x: number, z: number): readonly number[] => H.get(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) ?? [];
  /** Hoehe des Dreiecks an der Stelle x, z oder NaN */
  const at = (v: Float64Array, x: number, z: number): number => {
    const d = (v[5] - v[8]) * (v[0] - v[6]) + (v[6] - v[3]) * (v[2] - v[8]);
    if (Math.abs(d) < 1e-9) return NaN;
    const a = ((v[5] - v[8]) * (x - v[6]) + (v[6] - v[3]) * (z - v[8])) / d,
      c = ((v[8] - v[2]) * (x - v[6]) + (v[0] - v[6]) * (z - v[8])) / d;
    return a < -1e-6 || c < -1e-6 || a + c > 1 + 1e-6 ? NaN : a * v[1] + c * v[4] + (1 - a - c) * v[7];
  };
  /** Schneidet die Strecke das Dreieck? */
  const cuts = (v: Float64Array, a: number[], d: number[]): boolean => {
    const e1 = [v[3] - v[0], v[4] - v[1], v[5] - v[2]],
      e2 = [v[6] - v[0], v[7] - v[1], v[8] - v[2]],
      p = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]],
      det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2];
    if (Math.abs(det) < 1e-9) return false;
    const s = [a[0] - v[0], a[1] - v[1], a[2] - v[2]],
      u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) / det;
    if (u < 0 || u > 1) return false;
    const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]],
      w = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det;
    if (w < 0 || u + w > 1) return false;
    const t = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det;
    return t > 0.001 && t < 0.999;
  };
  const spots: { k: string; c: number; x0: number; x1: number; z0: number; z1: number; h: number }[] = [],
    R = new Map<string, { c: number; x: number; y: number; z: number; h: number }>(),
    note = (k: string, i: number, h: number): void => {
      const [x, z] = [N.x[i], N.z[i]],
        w = spots.find((q) => q.k === k && x > q.x0 - 2.5 && x < q.x1 + 2.5 && z > q.z0 - 2.5 && z < q.z1 + 2.5);
      if (w) {
        w.c++;
        w.x0 = Math.min(w.x0, x);
        w.x1 = Math.max(w.x1, x);
        w.z0 = Math.min(w.z0, z);
        w.z1 = Math.max(w.z1, z);
      } else spots.push({ k, c: 1, x0: x, x1: x, z0: z, z1: z, h });
      const e = R.get(k);
      if (e) e.c++;
      else R.set(k, { c: 1, x: N.x[i], y: N.y[i], z: N.z[i], h });
    };
  // Nur was der Spieler vom Start aus wirklich erreicht
  const seen = new Uint8Array(N.size),
    Q = [N.nearest(b.spawn.x, b.spawn.y, b.spawn.z, 3)];
  seen[Q[0]] = 1;
  for (const v of b.vaults) for (const p of [v.a, v.b]) Q.push(N.nearest(p.x, p.y, p.z, 1));
  for (let i = 0; i < Q.length; i++) N.each(Q[i], (k) => void (seen[k] || ((seen[k] = 1), Q.push(k))));
  for (let i = 0; i < N.size; i++) {
    if (!seen[i]) continue;
    const [x, y, z] = [N.x[i], N.y[i], N.z[i]],
      g = b.col.ground(x, z, y + 0.05).y;
    for (const t of near(x, z)) {
      const q = T[t];
      if (Math.abs(q.ny) > 0.7) {
        const h = at(q.v, x, z) - g;
        if (h > KNEE && h < EYE) note(`Flaeche ${q.mat} in ${b.zones[N.zone[i]].name}`, i, h);
      }
    }
    for (const k of [0, 1]) {
      const m = N.link[i * 8 + k];
      if (m < 0 || N.door[i] >= 0 || N.door[m] >= 0) continue;
      const a = [x, g + 1.2, z],
        d = [N.x[m] - x, N.y[m] - y, N.z[m] - z];
      for (const t of near(x, z))
        if (Math.abs(T[t].ny) < 0.3 && cuts(T[t].v, a, d)) note(`Wand ${T[t].mat} in ${b.zones[N.zone[i]].name}`, i, 1.2);
    }
  }
  const all = [...R].sort((p, q) => q[1].c - p[1].c);
  bad += all.length;
  console.log(`${n} ${L.def.city.de}: ${T.length} Flaechen, ${all.length ? '' : 'in Ordnung'}`);
  for (const [k, e] of all) console.log(`    ${k}: ${e.c}x, zuerst ${e.x}, ${e.y.toFixed(2)}, ${e.z}, ${e.h.toFixed(2)} m ueber dem Boden`);
  if (process.env.ORTE)
    for (const q of spots.sort((a, c) => c.c - a.c))
      console.log(
        `      ${q.k.replace(' in outside', '')}: ${q.c}x bei ${((q.x0 + q.x1) / 2).toFixed(1)}, ${((q.z0 + q.z1) / 2).toFixed(1)} (${(q.x1 - q.x0).toFixed(1)} x ${(q.z1 - q.z0).toFixed(1)}), ${q.h.toFixed(2)} m`,
      );
}
process.exitCode = bad ? 1 : 0;
