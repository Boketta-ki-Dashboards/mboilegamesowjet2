/**
 * Setzt die Alltagsszenen aus tools/life-spec.ts an wirkliche Waende und schreibt feste Koordinaten nach
 * src/levels/<stadt>/life.ts. Tueren, Fenster, Schilder, Geraete, Spinde, Plakate, Ueberstiege und Laufwege bleiben frei.
 *   npx tsx tools/life-place.ts 12 [13 ...]
 */
import { readdirSync, writeFileSync } from 'node:fs';
import { rng } from '../src/engine/math';
import { entry } from '../src/levels';
import { buildLevel } from '../src/levels/types';
import { MOTIFS, type MotifId } from '../src/world/kit-life';
import { SPEC } from './life-spec';

const deg = (a: number): number => Math.round((((a * 180) / Math.PI) % 360) * 10) / 10,
  r2 = (v: number): number => Math.round(v * 100) / 100;
for (const num of process.argv.slice(2).map(Number)) {
  const dir = 'src/levels/' + readdirSync('src/levels').find((d) => d.startsWith(String(num).padStart(2, '0') + '-')),
    file = dir + '/life.ts';
  // Mit leerer Liste bauen, damit alte Plaetze den neuen nicht im Weg stehen
  writeFileSync(file, 'export const LIFE = [] as const;\n');
  const L = buildLevel(await entry(num).load()),
    { b, nav: N } = L,
    C = b.col,
    R = rng(num * 7919);
  interface Face {
    x: number;
    z: number;
    nx: number;
    nz: number;
    half: number;
    y: number;
    top: number;
    /** Wegrand statt Wand: nur Stehendes und Liegendes */ edge?: boolean;
  }
  const faces: Face[] = [];
  for (const q of C.boxes) {
    if (q.see || q.door >= 0) continue;
    for (const [lx, lz, h] of [
      [q.hx, 0, q.hz],
      [-q.hx, 0, q.hz],
      [0, q.hz, q.hx],
      [0, -q.hz, q.hx],
    ]) {
      if (h < 1.2) continue;
      const x = q.x + lx * q.c + lz * q.s,
        z = q.z - lx * q.s + lz * q.c,
        l = Math.hypot(lx, lz),
        nx = (lx * q.c + lz * q.s) / l,
        nz = (-lx * q.s + lz * q.c) / l,
        g = C.ground(x + nx * 0.6, z + nz * 0.6, b.baseH(x + nx * 0.6, z + nz * 0.6) + 0.5, 0.9);
      if (q.y0 > g.y + 0.3 || q.y1 < g.y + 1.9 || g.zone) continue;
      faces.push({ x, z, nx, nz, half: h, y: g.y, top: q.y1 });
    }
  }
  // Wegraender: dort stehen Baenke, Koerbe und Kisten auch ohne Wand im Ruecken
  for (const p of b.paths)
    for (let i = 1; i < p.pts.length; i++) {
      const [ax, az] = p.pts[i - 1],
        [cx, cz] = p.pts[i],
        l = Math.hypot(cx - ax, cz - az);
      for (let t = 4; t < l - 3; t += 4)
        for (const s of [-1, 1]) {
          const nx = (-(cz - az) / l) * s,
            nz = ((cx - ax) / l) * s,
            o = p.w / 2 + 1.7,
            x = ax + ((cx - ax) * t) / l - nx * o,
            z = az + ((cz - az) * t) / l - nz * o;
          // Nicht mitten auf einem anderen Weg
          if (
            b.paths.some((q) =>
              q.pts.some((e, k) => {
                if (!k) return false;
                const [ux, uz] = q.pts[k - 1],
                  L2 = (e[0] - ux) ** 2 + (e[1] - uz) ** 2,
                  m = Math.max(0, Math.min(1, ((x - ux) * (e[0] - ux) + (z - uz) * (e[1] - uz)) / L2));
                return Math.hypot(x - ux - (e[0] - ux) * m, z - uz - (e[1] - uz) * m) < q.w / 2 + 0.7;
              }),
            )
          )
            continue;
          faces.push({ x, z, nx, nz, half: 3.4, y: b.baseH(x, z), top: 99, edge: true });
        }
    }
  const avoid: [number, number, number][] = [
      ...b.doors.map((q): [number, number, number] => [q.x, q.z, q.w / 2 + 1.5]),
      ...b.devices.map((q): [number, number, number] => [q.x, q.z, 1.7]),
      ...b.lockers.map((q): [number, number, number] => [q.x + Math.sin(q.yaw) * 0.4, q.z + Math.cos(q.yaw) * 0.4, 1.5]),
      ...b.posters.map((q): [number, number, number] => [q.x + q.nx * 0.6, q.z + q.nz * 0.6, 1.7]),
      ...b.vaults.flatMap((q): [number, number, number][] => [
        [q.a.x, q.a.z, 1.5],
        [q.b.x, q.b.z, 1.5],
      ]),
      ...b.batteries.map((q): [number, number, number] => [q.x, q.z, 1.1]),
      ...b.keep.map((q): [number, number, number] => [q[0], q[1], Math.min(q[2], 1.8)]),
      ...b.daily.map((q): [number, number, number] => [q.x, q.z, 1.1]),
      ...b.life.filter((q) => !q.zone).map((q): [number, number, number] => [q.x, q.z, 1.1]),
      [b.spawn.x, b.spawn.z, 3.2],
      [b.exit.x, b.exit.z, 5.5],
      ...b.patrol.map((q): [number, number, number] => [q.x, q.z, 1.2]),
    ],
    put: { x: number; z: number; r: number }[] = [],
    free = (x: number, z: number, r: number): boolean =>
      avoid.every((q) => Math.hypot(q[0] - x, q[1] - z) > q[2] + r * 0.5) && put.every((q) => Math.hypot(q.x - x, q.z - z) > q.r + r);
  const signs = b.signs.filter((q) => !q.zone).map((q) => ({ x: q.m[12], y: q.m[13], z: q.m[14], w: q.w, h: q.h }));
  /** Passt das Motiv mit Mitte s Meter neben der Wandmitte? Liefert Ort und Drehung. */
  const fit = (f: Face, id: MotifId, s: number): [number, number, number] | null => {
    const m = MOTIFS[id],
      [w, d, h] = m.size,
      wall = m.at === 'wall';
    if (Math.abs(s) + w / 2 > f.half - 0.15 || (f.edge && wall)) return null;
    const tx = f.nz,
      tz = -f.nx,
      out = wall ? 0.03 : m.at === 'flat' ? 1.0 + R() * 1.3 : d / 2 + 0.12,
      x = f.x + tx * s + f.nx * out,
      z = f.z + tz * s + f.nz * out;
    if (!free(x, z, Math.max(0.3, w / 2))) return null;
    const y0 = f.y + (m.y0 ?? 0);
    if (wall) {
      if (y0 + h > f.top - 0.2) return null;
      for (const q of [...b.panes, ...signs])
        if (Math.hypot(q.x - x, q.z - z) < (q.w + w) / 2 + 0.12 && Math.abs(q.y - (y0 + h / 2)) < (q.h + h) / 2 + 0.1) return null;
      for (const q of b.lamps) if (!q.zone && Math.hypot(q.x - x, q.z - z) < w / 2 + 0.5 && Math.abs(q.y - y0 - h / 2) < 1) return null;
    } else {
      // Hoher Gegenstand nie vor ein Fenster
      if (h > 1.15) for (const q of b.panes) if (Math.hypot(q.x - x, q.z - z) < (q.w + w) / 2 && q.y - q.h / 2 < f.y + h) return null;
      for (let a = -w / 2; a <= w / 2 + 0.01; a += Math.min(0.3, w / 2))
        for (let e = -d / 2; e <= d / 2 + 0.01; e += Math.min(0.3, d / 2)) {
          const px = x + tx * a + f.nx * e,
            pz = z + tz * a + f.nz * e,
            g = C.ground(px, pz, f.y + 0.3, 0.6);
          if (Math.abs(g.y - f.y) > 0.17 || g.zone) return null;
          const q = C.resolve(px, pz, 0.05, f.y + 0.05, 1.6);
          if (q.hit && Math.hypot(q.x - px, q.z - pz) > 0.02) return null;
        }
    }
    // Davor muss man bequem vorbeikommen
    for (let e = 0.4; e <= 2.0; e += 0.4)
      for (const a of [-w / 2, 0, w / 2]) {
        const px = x + tx * a + f.nx * (d / 2 + e),
          pz = z + tz * a + f.nz * (d / 2 + e);
        if (!C.clear(px, pz, 0.28, C.ground(px, pz, f.y + 0.3, 0.7).y).ok) return null;
      }
    const k = N.nearest(x + f.nx * (d / 2 + 0.9), f.y, z + f.nz * (d / 2 + 0.9), 1);
    if (k < 0 || Math.abs(N.y[k] - f.y) > 0.5 || L.sealed[k]) return null;
    return [r2(x), r2(z), deg(Math.atan2(f.nx, f.nz) + (wall ? 0 : (R() - 0.5) * 0.07) + (m.at === 'flat' ? (R() - 0.5) * 2.4 : 0))];
  };
  const out: string[] = [],
    count: Record<string, number> = {};
  let n = 0,
    miss = 0;
  for (const g of SPEC[num]) {
    const [cx, cz, r0] = g.near,
      r = r0 * 1.7,
      cand = faces
        .flatMap((f) => {
          const L: { f: Face; s: number; d: number }[] = [];
          for (let s = -f.half + 0.6; s <= f.half - 0.6; s += 1.1) {
            const d = Math.hypot(f.x + f.nz * s + f.nx - cx, f.z - f.nx * s + f.nz - cz);
            // Waende gehen vor, ein Wegrand zaehlt wie ein weiter entfernter Platz
            if (d < r) L.push({ f, s, d: d + (f.edge ? r * 0.35 : 0) });
          }
          return L;
        })
        .sort((a, q) => a.d - q.d);
    // Beste Wand: dort passt am meisten der Szene nebeneinander hin, moeglichst nah am gewuenschten Ort
    let best: { id: MotifId; p: [number, number, number] }[] = [],
      bs = -1;
    for (const c of cand.slice(0, 140)) {
      const mark = put.length,
        got: typeof best = [];
      let lo = c.s,
        hi = c.s;
      for (const id of g.ids) {
        const w = MOTIFS[id].size[0],
          flat = MOTIFS[id].at !== 'ground';
        let p: [number, number, number] | null = null;
        for (let t = 0; t < 14 && !p; t++) {
          const right = (got.length + t) % 2 === 0,
            j = Math.floor(t / 2) * 0.45,
            s =
              !got.length && t < 2
                ? c.s
                : flat && t < 6
                  ? c.s + (R() - 0.5) * Math.max(2.5, hi - lo)
                  : right
                    ? hi + w / 2 + 0.3 + j
                    : lo - w / 2 - 0.3 - j;
          p = fit(c.f, id, s);
          if (p && !flat) {
            lo = Math.min(lo, s - w / 2);
            hi = Math.max(hi, s + w / 2);
          }
        }
        if (!p) continue;
        got.push({ id, p });
        put.push({ x: p[0], z: p[1], r: Math.max(0.18, Math.min(w, MOTIFS[id].size[1] + 0.35) / 2) });
      }
      put.length = mark;
      const s = got.length - c.d / r;
      if (s > bs) {
        bs = s;
        best = got;
      }
      if (got.length === g.ids.length) break;
    }
    if (best.length < g.ids.length) {
      miss += g.ids.length - best.length;
      console.log(`  ${num} „${g.name}“: ${best.length}/${g.ids.length} gesetzt`);
    }
    if (!best.length) continue;
    out.push(`  // ${g.name}`);
    for (const { id, p } of best) {
      put.push({ x: p[0], z: p[1], r: Math.max(0.18, Math.min(MOTIFS[id].size[0], MOTIFS[id].size[1] + 0.35) / 2) });
      out.push(`  ['${id}', ${p.join(', ')}],`);
      count[id] = (count[id] ?? 0) + 1;
      n++;
    }
  }
  writeFileSync(
    file,
    `import type { MotifId } from '../../world/kit-life';\n\n/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */\nexport const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [\n${out.join('\n')}\n];\n`,
  );
  console.log(`${num}: ${n} Motive im Freien, ${Object.keys(count).length} Arten, ${miss} ohne Platz; Innenraeume ${b.life.length}`);
}
