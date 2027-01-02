import { Frame, type WorldBuilder } from './builder';
import type { RGB } from './materials';
import { polar } from './kit-far';
import { railing } from './kit-interior';

/** Bausteine fuer Ordschonikidse: Kaukasus, Eisenbruecke, Steg, Moschee, Sendemast, Musikpavillon. */
export interface Peak {
  /** Richtung in Grad (0 = Norden, im Uhrzeigersinn) */ a: number;
  h: number;
  /** halbe Breite in Grad */ w: number;
  /** flacher Gipfel (Tafelberg): halbe Breite der Platte */ flat?: number;
}
/**
 * Bergkette mit Schnee. Felsflanken bis zur Schneegrenze, darueber zwei Helligkeiten: dem Mond zugewandte und abgewandte
 * Hangstuecke. Aus drei Netzen, unabhaengig von Lampen.
 */
export function massif(
  b: WorldBuilder,
  o: {
    from: number;
    to: number;
    r: number;
    peaks: Peak[];
    floor: number;
    line: number;
    haze: number;
    rough?: number;
    step?: number;
    moon?: 1 | -1;
  },
): void {
  const st = o.step ?? 1.1,
    n = Math.ceil((o.to - o.from) / st),
    rough = o.rough ?? 2.4,
    H: number[] = [],
    S: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = o.from + ((o.to - o.from) * i) / n;
    let h = o.floor;
    for (const p of o.peaks) {
      const d = Math.max(0, Math.abs(a - p.a) - (p.flat ?? 0)) / p.w;
      h = Math.max(h, o.floor + (p.h - o.floor) * (1 - Math.min(1, d)) ** 1.25);
    }
    const j = Math.sin(a * 1.7) * 0.6 + Math.sin(a * 4.3 + 1) * 0.5 + (b.r() - 0.5) * 1.4;
    H.push(h + j * rough * (h > o.floor + 2 ? 1 : 0.4));
    S.push(o.line + Math.sin(a * 2.9) * 3.4 + Math.sin(a * 0.7) * 3 + (b.r() - 0.5) * 9);
  }
  const P = (i: number, y: number, r = 0): [number, number, number] => {
    const a = o.from + ((o.to - o.from) * i) / n,
      [x, z] = polar(a, o.r - r);
    return [x, y, z];
  };
  const mesh = (L: [number, number, number][][], tint: RGB): void => {
    const pos: number[] = [],
      nor: number[] = [],
      uv: number[] = [],
      idx: number[] = [];
    for (const q of L) {
      const k = pos.length / 3;
      for (const v of q) {
        pos.push(...v);
        nor.push(0, 0, 1);
        uv.push(0, 0);
      }
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3, k, k + 2, k + 1, k, k + 3, k + 2);
    }
    if (pos.length) b.mesh(new Frame(0, 0, 0, 0), 'far', pos, nor, uv, idx, tint);
  };
  const rock: [number, number, number][][] = [],
    lit: [number, number, number][][] = [],
    shade: [number, number, number][][] = [];
  for (let i = 0; i < n; i++) {
    rock.push([P(i, -20), P(i + 1, -20), P(i + 1, H[i + 1]), P(i, H[i])]);
    const a = Math.min(S[i], H[i] - 0.2),
      c = Math.min(S[i + 1], H[i + 1] - 0.2);
    if (H[i] <= S[i] && H[i + 1] <= S[i + 1]) continue;
    // Schneerinnen laufen vom Gipfel weg schraeg talwaerts, unten auseinander
    const k = H[i + 1] > H[i] ? -1 : 1,
      up = (H[i + 1] - H[i]) * (o.moon ?? 1) > 0,
      la = k * Math.min(2.6, (H[i] - a) * 0.055),
      lc = k * Math.min(2.6, (H[i + 1] - c) * 0.055);
    (up ? lit : shade).push([P(i + la, a, 0.6), P(i + 1 + lc, c, 0.6), P(i + 1, H[i + 1], 0.6), P(i, H[i], 0.6)]);
    // Nebengrat: auf jeder dritten Bahn ein schmaler Streifen in der anderen Helligkeit
    if (i % 3 === 1 && H[i] - a > 6)
      (up ? shade : lit).push([
        P(i + la, a, 0.7),
        P(i + la + 0.4, a + 1, 0.7),
        P(i + 0.5, (H[i] + H[i + 1]) / 2 - 0.4, 0.7),
        P(i + 0.2, H[i] - 2.5, 0.7),
      ]);
  }
  mesh(rock, [o.haze, 0, 0]);
  mesh(lit, [o.haze, 0.27, 0]);
  mesh(shade, [o.haze, 0.13, 0]);
}
const IRON: RGB = [0.13, 0.17, 0.16];
/** Gusseiserne Strassenbruecke laengs x: Boegen unter der Fahrbahn, Gelaender mit Ringen, Kandelaber. */
export function ironBridge(b: WorldBuilder, z: number, half: number, w: number, y = 0.05): void {
  const f = new Frame(0, 0, z, 0),
    L = half * 2;
  b.box(f, 'cobble', 0, y - 0.07, 0, L, 0.14, w, { tint: [0.66, 0.64, 0.6] });
  b.box(f, 'mpaint', 0, y - 0.32, 0, L, 0.36, w + 0.3, { tint: IRON });
  b.walk(f, 0, 0, L + 0.2, w, y, y, 'metal');
  for (const s of [-1, 0, 1]) {
    const q = s * (w / 2 - 0.3);
    for (let i = 0; i < 2; i++) {
      const c = (i - 0.5) * half,
        pts: [number, number, number][] = [];
      for (let k = 0; k <= 12; k++) {
        const u = (k / 12) * 2 - 1;
        pts.push([c + u * half * 0.46, y - 0.6 - u * u * 2.3, q]);
      }
      b.tube(f, 'mpaint', pts, 0.13, 6, IRON);
      for (let k = 1; k < 12; k++)
        b.box(f, 'mpaint', pts[k][0], (pts[k][1] + y - 0.4) / 2, q, 0.07, y - 0.4 - pts[k][1], 0.07, { tint: IRON });
    }
  }
  // Mittelpfeiler
  b.box(f, 'stone', 0, y - 2.9, 0, 1.5, 4.6, w + 1.2, { tint: [0.56, 0.52, 0.46] });
  for (const s of [-1, 1]) {
    const q = s * (w / 2 + 0.05);
    b.solid(f, 0, q, L, 0.3, y - 1, y + 1.2, { see: true });
    for (const h of [0.14, 0.72, 1.08]) b.box(f, 'mpaint', 0, y + h, q, L, 0.06, 0.07, { tint: IRON });
    const n = Math.round(L / 1.15);
    for (let i = 0; i <= n; i++) {
      const x = -half + (i * L) / n;
      b.box(f, 'mpaint', x, y + 0.58, q, 0.07, 1.16, 0.09, { tint: IRON });
      if (i < n)
        b.tube(
          f,
          'mpaint',
          Array.from({ length: 11 }, (_, k): [number, number, number] => [
            x + L / n / 2 + Math.cos((k / 10) * 6.2832) * 0.25,
            y + 0.43 + Math.sin((k / 10) * 6.2832) * 0.25,
            q,
          ]),
          0.018,
          4,
          IRON,
        );
    }
    for (const x of [-half + 0.6, 0, half - 0.6]) {
      const g = f.sub(x, 0, q);
      b.box(g, 'mpaint', 0, y + 0.66, 0, 0.3, 1.32, 0.3, { tint: IRON });
      b.cyl(g, 'mpaint', 0, y + 1.3, 0, 0.07, 0.05, 2, 9, IRON);
      for (const e of [-1, 1]) {
        b.rod(g, 'mpaint', e * 0.24, y + 3.24, 0, 0.02, 0.02, 0.4, 5, IRON);
        b.lathe(
          g.sub(e * 0.42, y + 2.96, 0),
          'glow',
          0,
          0,
          [
            [0.03, 0],
            [0.16, 0.1],
            [0.14, 0.3],
            [0.03, 0.38],
          ],
          9,
          [1, 0.86, 0.62],
        );
      }
      if (x) b.lamp(g, 0, y + 3, -s * 0.5, [1, 0.8, 0.52], 13, 12);
    }
  }
  b.mapRect('stairs', f, 0, 0, L, w);
}
/** Schmaler Steg an zwei Seilen laengs x. */
export function ropeBridge(b: WorldBuilder, z: number, half: number, w: number, y = 0.04): void {
  const f = new Frame(0, 0, z, 0),
    L = half * 2,
    n = Math.round(L / 0.42);
  for (let i = 0; i < n; i++)
    b.box(f, 'woodG', -half + ((i + 0.5) * L) / n, y - 0.04, 0, 0.35, 0.07, w, {
      tint: [0.4 + b.r() * 0.1, 0.34, 0.27],
      ry: (b.r() - 0.5) * 0.05,
    });
  for (const q of [-0.36, 0.36]) b.box(f, 'metal', 0, y - 0.16, q * w, L, 0.16, 0.1, { tint: [0.3, 0.26, 0.22] });
  b.walk(f, 0, 0, L + 0.2, w, y, y, 'wood');
  for (const s of [-1, 1]) {
    const q = s * (w / 2 + 0.06);
    b.solid(f, 0, q, L, 0.14, y - 1, y + 1.25, { see: true });
    b.tube(
      f,
      'metal',
      Array.from({ length: 13 }, (_, k): [number, number, number] => {
        const u = (k / 12) * 2 - 1;
        return [u * half, y + 1.05 + u * u * 2.2, q];
      }),
      0.03,
      5,
      [0.24, 0.24, 0.24],
    );
    for (let i = 1; i < 12; i++) {
      const u = (i / 12) * 2 - 1,
        h = 1.05 + u * u * 2.2;
      b.box(f, 'metal', u * half, y + h / 2, q, 0.025, h, 0.025, { tint: [0.24, 0.24, 0.24] });
    }
    b.box(f, 'metal', 0, y + 0.55, q, L, 0.03, 0.03, { tint: [0.3, 0.3, 0.3] });
    for (const e of [-1, 1]) {
      b.box(f, 'stone', e * (half + 0.45), y + 1.55, q + s * 0.25, 0.7, 3.3, 0.6, { tint: [0.56, 0.52, 0.46] });
      b.solid(f, e * (half + 0.45), q + s * 0.25, 0.7, 0.6, -1, 3.2);
    }
  }
  b.mapRect('stairs', f, 0, 0, L, w);
}
/** Minarett: gestreifter Schaft, Umgang mit Gelaender, Laterne, Halbmond. Liefert die Hoehe des Umgangs. */
export function minaret(b: WorldBuilder, f: Frame, h: number): void {
  const A: RGB = [0.9, 0.82, 0.62],
    C: RGB = [0.72, 0.56, 0.4];
  b.box(f, 'plasterY', 0, 3, 0, 3, 6, 3, { tint: A });
  b.solid(f, 0, 0, 3, 3, -1, 8);
  const n = Math.round((h - 8) / 1.1);
  for (let i = 0; i < n; i++) {
    const r = 1.16 - (i / n) * 0.18;
    b.cyl(f, 'plasterY', 0, 6 + i * 1.1, 0, r, r - 0.018, 1.1, 12, i % 2 ? A : C);
  }
  const y = 6 + n * 1.1;
  b.cyl(f, 'plasterY', 0, y - 0.7, 0, 1, 1.8, 0.7, 14, A);
  b.cyl(f, 'stone', 0, y, 0, 1.85, 1.85, 0.16, 14, [0.7, 0.66, 0.56]);
  railing(
    b,
    f,
    Array.from({ length: 13 }, (_, k): [number, number, number] => [
      Math.cos((k / 12) * 6.2832) * 1.72,
      y + 0.14,
      Math.sin((k / 12) * 6.2832) * 1.72,
    ]),
    0.9,
    0.5,
    false,
  );
  b.cyl(f, 'plasterY', 0, y + 0.16, 0, 0.8, 0.74, 3, 12, A);
  b.cyl(f, 'mgreen', 0, y + 3.16, 0, 0.98, 0.9, 0.2, 12, [0.4, 0.5, 0.46]);
  b.cyl(f, 'mgreen', 0, y + 3.36, 0, 0.84, 0.03, 2.9, 12, [0.34, 0.46, 0.42]);
  b.rod(f, 'bronze', 0, y + 6.7, 0, 0.03, 0.03, 1, 6, [0.8, 0.62, 0.3]);
  b.tube(
    f,
    'bronze',
    Array.from({ length: 9 }, (_, k): [number, number, number] => {
      const a = 0.7 + (k / 8) * 4.9;
      return [Math.sin(a) * 0.34, y + 7.5 - Math.cos(a) * 0.34, 0];
    }),
    0.05,
    5,
    [0.85, 0.66, 0.32],
  );
}
/** Rippenkuppel auf achteckigem Tambour */
export function ribDome(b: WorldBuilder, f: Frame, y: number, r: number): void {
  b.cyl(f, 'plasterY', 0, y, 0, r * 1.02, r * 1.02, 2.2, 8, [0.9, 0.82, 0.62]);
  for (let i = 0; i < 8; i++) {
    const g = f.sub(0, 0, 0, (i * Math.PI) / 4);
    b.box(g, 'winDark', 0, y + 1.15, r * 0.95, r * 0.26, 1.2, 0.08, { tint: [0.5, 0.56, 0.6] });
  }
  b.lathe(
    f,
    'mgreen',
    0,
    0,
    [
      [r * 1.06, 2.2],
      [r * 1.1, 2.2 + r * 0.3],
      [r * 0.98, 2.2 + r * 0.66],
      [r * 0.68, 2.2 + r * 0.98],
      [r * 0.3, 2.2 + r * 1.2],
      [0.06, 2.2 + r * 1.34],
    ],
    20,
    [0.36, 0.5, 0.46],
    0,
    6.2832,
    y,
  );
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.2832,
      P: [number, number][] = [
        [1.07, 2.2],
        [1.11, 2.2 + r * 0.3],
        [0.99, 2.2 + r * 0.66],
        [0.69, 2.2 + r * 0.98],
        [0.31, 2.2 + r * 1.2],
      ];
    b.tube(
      f,
      'bronze',
      P.map(([q, h]): [number, number, number] => [Math.cos(a) * q * r, y + h, Math.sin(a) * q * r]),
      0.045,
      4,
      [0.6, 0.5, 0.3],
    );
  }
  b.rod(f, 'bronze', 0, y + 2.2 + r * 1.34 + 0.5, 0, 0.04, 0.03, 1.1, 6, [0.85, 0.66, 0.32]);
}
/** Gittermast mit Abspannungen, Querarmen und rotem Licht */
export function mast(b: WorldBuilder, x: number, z: number, h: number): Frame {
  const f = b.frame(x, z, 0),
    T: RGB = [0.46, 0.2, 0.15],
    W: RGB = [0.74, 0.72, 0.68],
    n = Math.round(h / 2.4),
    r = (k: number): number => 1.15 * (1 - (k / n) * 0.72);
  for (let i = 0; i < n; i++) {
    const c = i % 4 < 2 ? T : W,
      y0 = (i * h) / n,
      y1 = ((i + 1) * h) / n,
      a = r(i),
      e = r(i + 1),
      C: [number, number][] = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ];
    for (let k = 0; k < 4; k++) {
      const [p, q] = [C[k], C[(k + 1) % 4]];
      b.tube(
        f,
        'mpaint',
        [
          [p[0] * a, y0, p[1] * a],
          [p[0] * e, y1, p[1] * e],
        ],
        0.05,
        4,
        c,
      );
      b.tube(
        f,
        'mpaint',
        [
          [p[0] * a, y0, p[1] * a],
          [q[0] * e, y1, q[1] * e],
        ],
        0.028,
        4,
        c,
      );
      b.tube(
        f,
        'mpaint',
        [
          [p[0] * e, y1, p[1] * e],
          [q[0] * e, y1, q[1] * e],
        ],
        0.028,
        4,
        c,
      );
    }
  }
  b.box(f, 'concrete', 0, 0.2, 0, 3, 0.5, 3, { tint: [0.56, 0.55, 0.52] });
  b.solid(f, 0, 0, 2.5, 2.5, -1, 6, { see: true });
  for (const y of [h * 0.66, h * 0.86]) for (const s of [-1, 1]) b.rod(f, 'metal', s * 1.4, y, 0, 0.03, 0.03, 0.1, 5, W);
  b.box(f, 'metal', 0, h * 0.86, 0, 5.4, 0.07, 0.07, { tint: W });
  b.box(f, 'metal', 0, h * 0.66, 0, 0.07, 0.07, 6.4, { tint: W });
  b.rod(f, 'metal', 0, h + 1.6, 0, 0.035, 0.03, 3.4, 6, W);
  for (const y of [h + 0.2, h * 0.55]) b.box(f, 'glow', 0.3, y, 0.3, 0.24, 0.24, 0.24, { tint: [1, 0.13, 0.08] });
  for (const [dx, dz] of [
    [13, 6],
    [-13, 7],
    [1, -9],
  ])
    b.tube(
      f,
      'flat',
      [
        [0, h * 0.84, 0],
        [dx / 2, h * 0.41, dz / 2],
        [dx, 0.1, dz],
      ],
      0.016,
      4,
      [0.1, 0.1, 0.1],
    );
  return f;
}
/** Achteckiger Musikpavillon: Podest, acht Saeulen, flaches Zeltdach */
export function rotunda(b: WorldBuilder, x: number, z: number, yaw = 0): Frame {
  const f = b.frame(x, z, yaw),
    R = 3.1;
  b.cyl(f, 'stone', 0, -0.2, 0, R + 0.5, R + 0.5, 0.38, 8, [0.7, 0.67, 0.6]);
  b.box(f, 'terr', 0, 0.16, 0, 4.9, 0.05, 4.9, { tint: [0.86, 0.82, 0.74] });
  b.walk(f, 0, 0, (R + 0.3) * 1.8, (R + 0.3) * 1.8, 0.18, 0.18, 'stone');
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * 6.2832,
      px = Math.sin(a) * R,
      pz = Math.cos(a) * R;
    b.cyl(f, 'plaster2', px, 0.18, pz, 0.15, 0.13, 2.9, 10, [0.88, 0.84, 0.74]);
    b.box(f, 'plaster2', px, 3.14, pz, 0.46, 0.14, 0.46, { tint: [0.84, 0.8, 0.7] });
    b.solid(f, px, pz, 0.34, 0.34, 0, 3);
  }
  b.cyl(f, 'plaster2', 0, 3.2, 0, R + 0.5, R + 0.5, 0.34, 8, [0.86, 0.82, 0.72]);
  b.cyl(f, 'mgreen', 0, 3.54, 0, R + 0.8, 0.2, 1.3, 8, [0.3, 0.42, 0.38]);
  b.rod(f, 'mgreen', 0, 5.1, 0, 0.05, 0.05, 0.7, 6, [0.3, 0.42, 0.38]);
  b.roofMask(f, 0, 0, (R + 0.4) * 1.84, (R + 0.4) * 1.84, 3.2);
  return f;
}
