import { type Frame, type P3, type WorldBuilder } from './builder';
import type { Mat, RGB } from './materials';

/** Bauteile der fuenf suedlichen Naechte: Palmen, Laubbaeume, Balustraden, Holzbalkone, Marktstaende. Alles Eigenbau. */
const LEAF: RGB = [0.13, 0.2, 0.09];

/** Langes Blatt aus gebogenen Streifen, von beiden Seiten sichtbar. */
function frond(b: WorldBuilder, f: Frame, y: number, L: number, w: number, up: number, tint: RGB): void {
  const n = 5,
    P: [number, number][] = Array.from({ length: n + 1 }, (_, i) => {
      const u = i / n;
      return [u * L * (1 - 0.12 * u), y + up * u - (up + L * 0.42) * u * u];
    });
  for (let i = 0; i < n; i++) {
    const [z0, y0] = P[i],
      [z1, y1] = P[i + 1],
      a = w * Math.sin(Math.PI * (0.12 + (0.86 * i) / n)),
      c = w * Math.sin(Math.PI * (0.12 + (0.86 * (i + 1)) / n)) * (i === n - 1 ? 0.05 : 1);
    // Zwei Haelften, leicht gefaltet: die Mittelrippe bleibt als Kante lesbar
    for (const s of [-1, 1]) {
      const A: P3 = [0, y0, z0],
        B: P3 = [s * a, y0 - a * 0.42, z0],
        C: P3 = [s * c, y1 - c * 0.42, z1],
        D: P3 = [0, y1, z1],
        t: RGB = s > 0 ? tint : [tint[0] * 0.78, tint[1] * 0.78, tint[2] * 0.78];
      b.quad(f, 'cloth', A, B, C, D, { tint: t });
      b.quad(f, 'cloth', D, C, B, A, { tint: [t[0] * 0.7, t[1] * 0.7, t[2] * 0.7] });
    }
  }
}
export function palm(b: WorldBuilder, x: number, z: number, h = 7, r: () => number = b.r): void {
  const f = b.frame(x, z, r() * 6.28, b.baseH(x, z)),
    lx = (r() - 0.5) * 0.9,
    n = 7;
  const at = (u: number): P3 => [lx * u * u, h * u, 0];
  for (let i = 0; i < n; i++) b.tube(f, 'woodG', [at(i / n), at((i + 1) / n)], 0.19 - 0.07 * (i / n), 8, [0.42, 0.34, 0.25]);
  for (let i = 1; i < 12; i++) {
    const p = at(i / 12);
    b.cyl(f, 'woodG', p[0], p[1], 0, 0.2 - 0.06 * (i / 12), 0.235 - 0.07 * (i / 12), 0.1, 8, [0.3, 0.24, 0.17], false);
  }
  const t = at(1);
  for (let i = 0; i < 18; i++) {
    const k = i % 2;
    frond(b, f.sub(t[0], 0, 0, (i / 18) * 6.283 + r() * 0.3), h, 2.5 + r() * 0.7 - k * 0.4, 0.46, k ? 1.25 : 0.3, [
      LEAF[0] * (0.9 + r() * 0.5),
      LEAF[1] * (0.9 + r() * 0.4),
      LEAF[2],
    ]);
  }
  b.solid(f, 0, 0, 0.4, 0.4, 0, h);
}
/** Laubbaum mit mehreren dichten Kronenballen: Kastanie, Platane, Maulbeerbaum. */
export function leafTree(b: WorldBuilder, x: number, z: number, h = 7.5, tint: RGB = LEAF, r: () => number = b.r): void {
  const f = b.frame(x, z, r() * 6.28, b.baseH(x, z)),
    k = h * 0.42;
  b.tube(
    f,
    'woodG',
    [
      [0, 0, 0],
      [0.05, k * 0.6, 0.04],
      [0.02, k, 0],
    ],
    0.19,
    8,
    [0.3, 0.26, 0.2],
  );
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57 + r();
    b.tube(
      f,
      'woodG',
      [
        [0.02, k * 0.92, 0],
        [Math.cos(a) * h * 0.13, k * 1.25, Math.sin(a) * h * 0.13],
        [Math.cos(a) * h * 0.22, k * 1.55, Math.sin(a) * h * 0.22],
      ],
      0.08,
      5,
      [0.3, 0.26, 0.2],
    );
  }
  for (let i = 0; i < 9; i++) {
    const a = r() * 6.28,
      d = i === 0 ? 0 : (0.09 + r() * 0.17) * h,
      R = (0.13 + r() * 0.08) * h,
      y = k * 1.2 + r() * h * 0.38,
      s = 0.8 + r() * 0.5;
    b.lathe(
      f,
      'cloth',
      Math.cos(a) * d,
      Math.sin(a) * d,
      [
        [0.02, 0],
        [R * 0.72, R * 0.22],
        [R, R * 0.75],
        [R * 0.82, R * 1.3],
        [R * 0.36, R * 1.62],
        [0.02, R * 1.7],
      ],
      9,
      [tint[0] * s, tint[1] * s, tint[2] * s],
      0,
      6.2832,
      y,
    );
  }
  b.solid(f, 0, 0, 0.42, 0.42, 0, h);
}
/** Zypresse: schlanke dunkle Spindel. */
export function cypress(b: WorldBuilder, x: number, z: number, h = 8): void {
  const f = b.frame(x, z, b.r() * 6, b.baseH(x, z));
  b.cyl(f, 'woodG', 0, 0.4, 0, 0.1, 0.09, 0.8, 7, [0.3, 0.25, 0.2]);
  b.lathe(
    f,
    'cloth',
    0,
    0,
    [
      [0.05, 0.5],
      [h * 0.085, h * 0.16],
      [h * 0.09, h * 0.42],
      [h * 0.055, h * 0.76],
      [0.01, h],
    ],
    9,
    [0.075, 0.13, 0.075],
  );
  b.solid(f, 0, 0, 0.5, 0.5, 0, 3);
}
/** Balustrade aus Dockengelaender, helle Kueste. */
export function balustrade(b: WorldBuilder, pts: [number, number][], h = 0.95, tint: RGB = [0.86, 0.83, 0.74], y?: number): void {
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, c] = [pts[i], pts[i + 1]],
      L = Math.hypot(c[0] - a[0], c[1] - a[1]),
      yaw = Math.atan2(-(c[1] - a[1]), c[0] - a[0]),
      mx = (a[0] + c[0]) / 2,
      mz = (a[1] + c[1]) / 2,
      f = b.frame(mx, mz, yaw, y ?? b.baseH(mx, mz)),
      n = Math.max(2, Math.round(L / 0.3));
    b.box(f, 'plaster2', 0, 0.09, 0, L, 0.18, 0.3, { tint });
    b.box(f, 'plaster2', 0, h - 0.06, 0, L, 0.12, 0.28, { tint });
    for (let k = 0; k < n; k++)
      if (k % 10 === 0) b.box(f, 'plaster2', -L / 2 + ((k + 0.5) * L) / n, h / 2, 0, 0.26, h, 0.26, { tint });
      else
        b.lathe(
          f,
          'plaster2',
          -L / 2 + ((k + 0.5) * L) / n,
          0,
          [
            [0.06, 0.18],
            [0.045, 0.26],
            [0.085, 0.42],
            [0.04, 0.66],
            [0.06, h - 0.12],
          ],
          6,
          tint,
        );
    b.solid(f, 0, 0, L, 0.3, -1, h, { see: true });
  }
}
/** Liegestuhl aus Latten, wie er abends am Becken stehen bleibt. */
export function lounger(b: WorldBuilder, f: Frame, x: number, z: number, ry: number, tint: RGB = [0.62, 0.58, 0.5]): void {
  const g = f.sub(x, 0, z, ry);
  for (let i = 0; i < 9; i++) b.box(g, 'woodG', 0, 0.34, -0.5 + i * 0.14, 0.6, 0.025, 0.1, { tint });
  for (let i = 0; i < 6; i++) b.box(g, 'woodG', 0, 0.42 + i * 0.1, 0.68 + i * 0.075, 0.6, 0.1, 0.025, { tint, rx: 0.6 });
  for (const [a, c] of [
    [-0.28, -0.5],
    [0.28, -0.5],
    [-0.28, 0.6],
    [0.28, 0.6],
  ] as const)
    b.box(g, 'woodG', a, 0.17, c, 0.05, 0.34, 0.05, { tint });
  b.solid(g, 0, 0.1, 0.62, 1.5, 0, 0.45, { see: true });
}
export function parasol(b: WorldBuilder, f: Frame, x: number, z: number, c: RGB = [0.62, 0.2, 0.14], shut = false): void {
  b.cyl(f, 'metal', x, 1.2, z, 0.03, 0.03, 2.4, 7, [0.7, 0.7, 0.66]);
  b.cyl(f, 'concrete', x, 0.08, z, 0.3, 0.26, 0.16, 12, [0.6, 0.6, 0.58]);
  if (shut)
    b.lathe(
      f,
      'cloth',
      x,
      z,
      [
        [0.05, 1.0],
        [0.14, 1.3],
        [0.06, 2.5],
      ],
      8,
      c,
    );
  else
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.2832,
        q = ((i + 1) / 8) * 6.2832,
        t: RGB = i % 2 ? c : [0.8, 0.76, 0.64];
      b.quad(
        f,
        'cloth',
        [x, 2.55, z],
        [x + Math.cos(q) * 1.4, 2.1, z + Math.sin(q) * 1.4],
        [x + Math.cos(a) * 1.4, 2.1, z + Math.sin(a) * 1.4],
        [x, 2.55, z],
        { tint: t },
      );
      b.quad(
        f,
        'cloth',
        [x, 2.55, z],
        [x + Math.cos(a) * 1.4, 2.1, z + Math.sin(a) * 1.4],
        [x + Math.cos(q) * 1.4, 2.1, z + Math.sin(q) * 1.4],
        [x, 2.55, z],
        { tint: [t[0] * 0.55, t[1] * 0.55, t[2] * 0.55] },
      );
    }
  b.solid(f, x, z, 0.5, 0.5, 0, 1, { see: true });
}
/** Offener Holzbalkon mit gedrechselten Stuetzen (Tbilissi). Rahmen: Fassade bei z = 0, Blick +z. */
export function carvedBalcony(
  b: WorldBuilder,
  f: Frame,
  x: number,
  y: number,
  w: number,
  d = 1.5,
  h = 2.5,
  tint: RGB = [0.36, 0.46, 0.44],
): void {
  b.box(f, 'woodG', x, y - 0.09, d / 2, w, 0.18, d, { tint: [0.4, 0.33, 0.26] });
  for (let i = 0; i < Math.round(w / 1.6); i++)
    b.box(f, 'woodD', x - w / 2 + 0.4 + i * 1.6, y - 0.32, d * 0.35, 0.12, 0.3, d * 0.7, { tint: [0.4, 0.33, 0.26] });
  const n = Math.max(2, Math.round(w / 1.5));
  for (let i = 0; i <= n; i++) {
    const q = x - w / 2 + (w * i) / n;
    b.lathe(
      f,
      'woodG',
      q,
      d - 0.08,
      [
        [0.07, y],
        [0.07, y + 0.9],
        [0.045, y + 1.0],
        [0.075, y + 1.3],
        [0.045, y + h - 0.3],
        [0.08, y + h],
      ],
      8,
      tint,
    );
    if (i < n)
      for (const s of [-1, 1]) {
        // Geschnitzter Zwickel zwischen den Stuetzen
        const m = q + w / n / 2;
        b.quad(
          f,
          'woodG',
          [m, y + h, d - 0.07],
          [m + (s * w) / n / 2, y + h, d - 0.07],
          [m + (s * w) / n / 2, y + h - 0.55, d - 0.07],
          [m, y + h - 0.16, d - 0.07],
          { tint },
        );
        b.quad(
          f,
          'woodG',
          [m, y + h - 0.16, d - 0.075],
          [m + (s * w) / n / 2, y + h - 0.55, d - 0.075],
          [m + (s * w) / n / 2, y + h, d - 0.075],
          [m, y + h, d - 0.075],
          { tint },
        );
      }
  }
  b.box(f, 'woodG', x, y + 0.9, d - 0.08, w, 0.08, 0.09, { tint });
  b.box(f, 'woodG', x, y + 0.12, d - 0.08, w, 0.06, 0.05, { tint });
  for (let i = 0; i < Math.round(w / 0.17); i++)
    b.box(f, 'woodG', x - w / 2 + 0.08 + i * 0.17, y + 0.5, d - 0.08, 0.05, 0.74, 0.02, { tint });
  b.box(f, 'corr', x, y + h + 0.1, d / 2, w + 0.3, 0.06, d + 0.4, { rx: 0.13, tint: [0.42, 0.3, 0.24] });
}
/** Weinlaube: Pfosten, Draehte und Laub ueber einem Hof. */
export function vine(b: WorldBuilder, f: Frame, x: number, z: number, w: number, d: number, h = 2.6): void {
  for (const [a, c] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as const) {
    b.box(f, 'woodG', x + (a * w) / 2, h / 2, z + (c * d) / 2, 0.09, h, 0.09, { tint: [0.4, 0.34, 0.27] });
    b.solid(f, x + (a * w) / 2, z + (c * d) / 2, 0.14, 0.14, 0, h, { see: true });
  }
  for (let i = 0; i <= Math.round(d / 0.8); i++) b.box(f, 'woodG', x, h, z - d / 2 + i * 0.8, w, 0.05, 0.05, { tint: [0.4, 0.34, 0.27] });
  for (let i = 0; i < w * d * 2.4; i++) {
    const q = f.sub(x + (b.r() - 0.5) * w, h - 0.02 - b.r() * b.r() * 0.45, z + (b.r() - 0.5) * d, b.r() * 6),
      s = 0.16 + b.r() * 0.16,
      t: RGB = [0.1 + b.r() * 0.08, 0.17 + b.r() * 0.1, 0.07];
    b.quad(q, 'cloth', [-s, 0.05, -s], [s, 0, -s], [s, 0.05, s], [-s, 0, s], { tint: t });
    b.quad(q, 'cloth', [-s, 0, s], [s, 0.05, s], [s, 0, -s], [-s, 0.05, -s], { tint: t });
  }
}
/** Marktstand: Bretter, Kisten, Fruechte, Markise in einer Farbe. Kante bei z = 0, Kundschaft bei +z. */
export function stall(b: WorldBuilder, f: Frame, x: number, z: number, ry: number, c: RGB, w = 2.6): void {
  const g = f.sub(x, 0, z, ry);
  b.box(g, 'woodG', 0, 0.42, -0.45, w, 0.84, 0.9, { tint: [0.5, 0.42, 0.32] });
  b.box(g, 'woodG', 0, 0.87, -0.4, w + 0.1, 0.06, 1.05, { tint: [0.6, 0.5, 0.38] });
  for (let i = 0; i < 3; i++) {
    const q = -w / 2 + ((i + 0.5) * w) / 3,
      t: RGB = (
        [
          [0.6, 0.22, 0.08],
          [0.62, 0.5, 0.12],
          [0.3, 0.42, 0.12],
          [0.45, 0.1, 0.12],
        ] as RGB[]
      )[Math.floor(b.r() * 4)];
    b.box(g, 'woodG', q, 0.97, -0.35, w / 3 - 0.12, 0.14, 0.7, { tint: [0.44, 0.35, 0.24] });
    for (let k = 0; k < 14; k++)
      b.lathe(
        g,
        'flat',
        q + (b.r() - 0.5) * (w / 3 - 0.3),
        -0.35 + (b.r() - 0.5) * 0.52,
        [
          [0.01, 0],
          [0.055, 0.03],
          [0.055, 0.07],
          [0.01, 0.1],
        ],
        6,
        [t[0] * (0.7 + b.r() * 0.5), t[1] * (0.7 + b.r() * 0.5), t[2]],
        0,
        6.2832,
        1.03 + b.r() * 0.03,
      );
  }
  for (const s of [-1, 1]) b.box(g, 'woodG', (s * w) / 2, 1.25, 0.12, 0.07, 2.5, 0.07, { tint: [0.4, 0.33, 0.25] });
  awning(b, g, 0, 2.45, -0.8, w + 0.3, 1.5, c);
  b.solid(g, 0, -0.42, w, 0.95, 0, 1.05, { see: true });
}
/** Gestreifte Markise: von z nach vorn abfallend. */
export function awning(b: WorldBuilder, f: Frame, x: number, y: number, z: number, w: number, d: number, c: RGB): void {
  const n = Math.max(3, Math.round(w / 0.45));
  for (let i = 0; i < n; i++) {
    const a = x - w / 2 + (w * i) / n,
      e = a + w / n,
      t: RGB = i % 2 ? c : [0.74, 0.69, 0.56];
    b.quad(f, 'cloth', [a, y - 0.42, z + d], [e, y - 0.42, z + d], [e, y, z], [a, y, z], { tint: t });
    b.quad(f, 'cloth', [a, y, z], [e, y, z], [e, y - 0.42, z + d], [a, y - 0.42, z + d], { tint: [t[0] * 0.5, t[1] * 0.5, t[2] * 0.5] });
    b.quad(f, 'cloth', [a, y - 0.64, z + d], [e, y - 0.64, z + d], [e, y - 0.42, z + d], [a, y - 0.42, z + d], { tint: t });
  }
}
/** Saeule mit gestuftem Kapitell; `mat` und Farbe bestimmen den Ort. */
export function pillar(
  b: WorldBuilder,
  f: Frame,
  x: number,
  z: number,
  h: number,
  r = 0.28,
  mat: Mat = 'plaster2',
  tint: RGB = [0.8, 0.76, 0.66],
): void {
  b.box(f, mat, x, 0.15, z, r * 2.8, 0.3, r * 2.8, { tint });
  b.lathe(
    f,
    mat,
    x,
    z,
    [
      [r * 1.15, 0.3],
      [r, 0.5],
      [r * 0.86, h - 0.6],
      [r * 1.1, h - 0.45],
      [r * 1.5, h - 0.2],
    ],
    10,
    tint,
  );
  b.box(f, mat, x, h - 0.1, z, r * 3.1, 0.2, r * 3.1, { tint });
  b.solid(f, x, z, r * 2.3, r * 2.3, 0, h);
}
/** Einfaches Zimmer eines Sanatoriums: Bett, Nachttisch, Stuhl. Liefert die Oberkante des Nachttischs. */
export function bedroom(b: WorldBuilder, f: Frame, x: number, y: number, z: number, ry: number, tint: RGB = [0.62, 0.66, 0.62]): Frame {
  const g = f.sub(x, y, z, ry);
  b.prop('old_bed_frame', g, 0, 0, 0, 0, { s: 1, box: [0.95, 2, 0.6], see: true });
  b.box(g, 'cloth', 0, 0.5, 0.02, 0.86, 0.16, 1.86, { tint: [1.5, 1.45, 1.3] });
  b.box(g, 'cloth', 0, 0.6, 0.25, 0.9, 0.05, 1.36, { tint });
  b.box(g, 'cloth', 0, 0.63, -0.72, 0.62, 0.13, 0.4, { tint: [1.7, 1.66, 1.5] });
  const n = g.sub(0.82, 0, -0.7);
  b.box(n, 'woodD', 0, 0.29, 0, 0.44, 0.58, 0.4, { tint: [0.62, 0.45, 0.3] });
  b.box(n, 'woodD', 0, 0.4, 0.205, 0.38, 0.18, 0.02, { tint: [0.76, 0.56, 0.38] });
  b.box(n, 'chrome', 0, 0.4, 0.225, 0.08, 0.02, 0.02);
  b.solid(n, 0, 0, 0.44, 0.4, 0, 0.6, { see: true });
  return n;
}
/** Rasenbeet mit Bordstein; niedrig genug zum Darueberlaufen. */
export function lawn(b: WorldBuilder, x: number, z: number, w: number, d: number, yaw = 0, tint: RGB = [0.11, 0.17, 0.08]): void {
  const f = b.frame(x, z, yaw, b.baseH(x, z));
  b.box(f, 'cloth', 0, 0.04, 0, w - 0.2, 0.12, d - 0.2, { tint });
  for (const s of [-1, 1]) {
    b.box(f, 'concrete', 0, 0.06, (s * d) / 2, w, 0.16, 0.14, { tint: [0.72, 0.7, 0.64] });
    b.box(f, 'concrete', (s * w) / 2, 0.06, 0, 0.14, 0.16, d, { tint: [0.72, 0.7, 0.64] });
  }
  b.walk(f, 0, 0, w, d, 0.1, 0.1, 'gravel');
}
/**
 * Gerader Treppenlauf in Rahmenkoordinaten von z0 (h0) nach z1 (h1): Stufen, begehbare Schraege und Fuellung darunter,
 * sodass niemand durch die Stufen laeuft. `side` = Gelaender links und rechts.
 */
export function flight(
  b: WorldBuilder,
  f: Frame,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  h0: number,
  h1: number,
  vis: (b: WorldBuilder, f: Frame) => void,
  side: [boolean, boolean] = [true, true],
): void {
  vis(b, f);
  const up = z1 > z0,
    a = Math.min(z0, z1),
    c = Math.max(z0, z1),
    lo = Math.min(h0, h1),
    hi = Math.max(h0, h1),
    n = 7;
  b.walk(f, (x0 + x1) / 2, (a + c) / 2, x1 - x0, c - a + 0.06, up ? h0 : h1, up ? h1 : h0, 'stone');
  for (let i = 0; i < n; i++) {
    // Keil unter dem Lauf, in Scheiben; oben bleibt Durchgangshoehe frei
    const za = a + ((c - a) * i) / n,
      zb = a + ((c - a) * (i + 1)) / n,
      ya = up ? h0 + ((h1 - h0) * i) / n : h0 + ((h1 - h0) * (n - i - 1)) / n;
    if (ya - lo > 1.9 || ya - lo < 0.1) continue;
    b.solid(f, (x0 + x1) / 2, (za + zb) / 2, x1 - x0, zb - za, lo - 0.2, ya - 0.06, { see: true });
  }
  for (const [on, x] of [
    [side[0], x0 + 0.04],
    [side[1], x1 - 0.04],
  ] as const)
    if (on)
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n,
          y = up ? h0 + (h1 - h0) * k : h1 + (h0 - h1) * k;
        b.solid(f, x, a + (c - a) * k, 0.08, (c - a) / n, y - 0.6, y + 1, { see: true });
      }
  void hi;
}
