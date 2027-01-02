import { Frame, type WorldBuilder } from './builder';
import type { RGB } from './materials';
import { railing } from './kit-interior';
import { farBox, lampDot } from './kit-far';

/** Bausteine fuer Grosny: Kolonnen, Tanks, Fackel, Rohrbruecken, Waggons, Kompressoren, Denkmal der Voelkerfreundschaft. */
type P3 = [number, number, number];
const STEEL: RGB = [0.58, 0.57, 0.54],
  RUST: RGB = [0.44, 0.27, 0.18],
  DARK: RGB = [0.16, 0.16, 0.17];
/** Destillationskolonne: Zylinder mit Buehnen, Steigleiter, Kopfleitung und Lampen auf jeder Buehne */
export function tower(b: WorldBuilder, x: number, z: number, h: number, r: number, tint: RGB = STEEL, k = 0): void {
  const f = b.frame(x, z, k);
  b.cyl(f, 'concrete', 0, -0.2, 0, r + 0.5, r + 0.5, 0.8, 14, [0.5, 0.49, 0.46]);
  b.cyl(f, 'metal', 0, 0.6, 0, r, r, h, 16, tint);
  b.lathe(
    f,
    'metal',
    0,
    0,
    [
      [r, 0],
      [r * 0.8, r * 0.5],
      [r * 0.3, r * 0.75],
      [0.02, r * 0.8],
    ],
    16,
    tint,
    0,
    6.2832,
    h + 0.6,
  );
  const n = Math.max(2, Math.round(h / 5));
  for (let i = 1; i <= n; i++) {
    const y = 0.6 + (i * h) / (n + 0.3);
    b.cyl(f, 'metal', 0, y, 0, r + 0.9, r + 0.9, 0.08, 14, DARK);
    railing(
      b,
      f,
      Array.from({ length: 11 }, (_, q): P3 => [
        Math.cos((q / 10) * 6.2832) * (r + 0.84),
        y + 0.06,
        Math.sin((q / 10) * 6.2832) * (r + 0.84),
      ]),
      0.9,
      0.9,
      false,
    );
    b.box(f, 'glow', r + 0.3, y + 1.5, 0.6, 0.14, 0.14, 0.14, { tint: [1, 0.74, 0.4] });
    b.box(f, 'glow', -r - 0.3, y + 1.5, -0.6, 0.14, 0.14, 0.14, { tint: [1, 0.74, 0.4] });
    b.cyl(f, 'metal', 0, y - h / n / 2, 0, r + 0.05, r + 0.05, 0.07, 16, RUST);
  }
  for (const s of [-0.22, 0.22]) b.box(f, 'metal', s, h / 2, r + 0.22, 0.04, h, 0.04, { tint: DARK });
  for (let y = 0.4; y < h; y += 0.55) b.box(f, 'metal', 0, y, r + 0.22, 0.44, 0.03, 0.03, { tint: DARK });
  b.tube(
    f,
    'metal',
    [
      [0, h + 0.6 + r * 0.7, 0],
      [0, h + 1.9 + r, 0],
      [r + 0.5, h + 1.9 + r, 0],
      [r + 0.62, h - 2, 0],
      [r + 0.62, 2.2, 0],
      [r + 1.8, 2.2, 0],
    ],
    0.16,
    8,
    tint,
  );
  b.solid(f, 0, 0, r * 1.85, r * 1.85, -1, 7);
}
/** Lagertank mit Wendeltreppe und Nummer */
export function tank(b: WorldBuilder, x: number, z: number, r: number, h: number, no: string, yaw = 0): void {
  const f = b.frame(x, z, yaw);
  b.cyl(f, 'concrete', 0, -0.2, 0, r + 0.4, r + 0.4, 0.45, 28, [0.5, 0.49, 0.46]);
  b.cyl(f, 'metal', 0, 0.2, 0, r, r, h, 28, [0.72, 0.71, 0.66]);
  for (let i = 1; i < 4; i++) b.cyl(f, 'metal', 0, 0.2 + (i * h) / 4, 0, r + 0.03, r + 0.03, 0.06, 28, RUST);
  b.lathe(
    f,
    'metal',
    0,
    0,
    [
      [r, 0],
      [r * 0.6, 0.55],
      [0.02, 0.8],
    ],
    28,
    [0.66, 0.65, 0.6],
    0,
    6.2832,
    h + 0.2,
  );
  const S: P3[] = [];
  for (let i = 0; i <= 22; i++) {
    const a = (i / 22) * 2.9,
      y = 0.3 + (i / 22) * h;
    S.push([Math.sin(a) * (r + 0.75), y, Math.cos(a) * (r + 0.75)]);
    b.box(f.sub(Math.sin(a) * (r + 0.4), 0, Math.cos(a) * (r + 0.4), a), 'metal', 0, y, 0, 0.5, 0.05, 0.72, { tint: DARK });
  }
  railing(b, f, S, 0.9, 0.7, false);
  b.sign(f.sub(Math.sin(-0.5) * (r + 0.02), 0, Math.cos(-0.5) * (r + 0.02), -0.5), no, 'stencil', 0, h * 0.62, 0.02, 2.2, 1.3);
  for (let i = 0; i < 8; i++) b.solid(f.sub(0, 0, 0, (i * Math.PI) / 8), 0, 0, r * 1.84, r * 0.8, -1, h);
  b.mapRect('building', f, 0, 0, r * 1.7, r * 1.7);
}
/** Hochfackel: Schaft mit Abspannung, Flamme aus Leuchtkoerpern; das Licht kommt aus der Lampengruppe „flare“ */
export function flare(b: WorldBuilder, x: number, z: number, h: number): void {
  const f = b.frame(x, z, 0);
  b.cyl(f, 'metal', 0, 0, 0, 0.5, 0.34, h, 10, RUST);
  b.cyl(f, 'metal', 0, h, 0, 0.5, 0.56, 0.7, 10, DARK);
  for (const a of [0.4, 2.5, 4.6])
    b.tube(
      f,
      'flat',
      [
        [0, h * 0.82, 0],
        [Math.cos(a) * 9, 0.1, Math.sin(a) * 9],
      ],
      0.02,
      4,
      [0.08, 0.08, 0.08],
    );
  for (const [dx, y, r, k, c] of [
    [0, 0.7, 0.55, 2.3, [1, 0.9, 0.55]],
    [0.35, 1.9, 0.72, 2.9, [1, 0.56, 0.16]],
    [0.95, 3.6, 0.5, 2.6, [1, 0.3, 0.06]],
    [1.6, 5.4, 0.26, 1.7, [0.9, 0.16, 0.03]],
  ] as [number, number, number, number, RGB][])
    b.lathe(
      f.sub(dx, h + y, 0),
      'glow',
      0,
      0,
      [
        [0.02, 0],
        [r, k * 0.3],
        [r * 0.72, k * 0.62],
        [0.02, k],
      ],
      9,
      c,
    );
  b.solid(f, 0, 0, 1, 1, -1, 8);
}
/** Rohrbruecke zwischen zwei Punkten: Joche, drei bis fuenf Leitungen, Laufsteggelaender. Durchfahrt darunter frei. */
export function pipeRack(b: WorldBuilder, x0: number, z0: number, x1: number, z1: number, y = 4.8, n = 4): void {
  const L = Math.hypot(x1 - x0, z1 - z0),
    f = new Frame((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0)),
    m = Math.max(1, Math.round(L / 9)),
    W = 2.6;
  for (let i = 0; i <= m; i++) {
    const x = -L / 2 + (i * L) / m;
    for (const s of [-1, 1]) {
      b.box(f, 'metal', x, y / 2, (s * W) / 2, 0.2, y, 0.2, { tint: RUST });
      b.solid(f, x, (s * W) / 2, 0.3, 0.3, 0, y, { see: true });
    }
    b.box(f, 'metal', x, y, 0, 0.18, 0.2, W + 0.5, { tint: RUST });
    b.box(f, 'metal', x, y + 0.9, 0, 0.14, 0.14, W + 0.5, { tint: RUST });
    for (const s of [-1, 1]) b.box(f, 'metal', x, y + 0.5, (s * W) / 2, 0.12, 1, 0.12, { tint: RUST });
  }
  for (let k = 0; k < n; k++) {
    const up = k > 2,
      q = up ? (k - 3.5) * 1.1 : (k - 1) * 0.86,
      r = [0.26, 0.2, 0.3, 0.16, 0.22][k % 5],
      c: RGB = ([STEEL, [0.62, 0.5, 0.2], [0.72, 0.7, 0.64], [0.5, 0.18, 0.13], [0.34, 0.42, 0.36]] as RGB[])[k % 5];
    b.disc(f.sub(0, 0, q, Math.PI / 2), 'metal', 0, y + 0.12 + r + (up ? 0.88 : 0), 0, r, L + 0.6, 12, c);
    for (let i = 0; i < L / 6; i++)
      b.disc(f.sub(-L / 2 + 3 + i * 6, 0, q, Math.PI / 2), 'metal', 0, y + 0.12 + r + (up ? 0.88 : 0), 0, r + 0.07, 0.1, 12, c);
  }
}
/** Flansch mit Handrad: Ort, an dem Dampf austreten kann */
export function leak(b: WorldBuilder, f: Frame, x: number, y: number, z: number): void {
  b.cyl(f, 'metal', x, 0, z, 0.16, 0.16, y + 0.5, 10, [0.64, 0.6, 0.52]);
  b.cyl(f, 'metal', x, y - 0.1, z, 0.25, 0.25, 0.12, 12, RUST);
  b.cyl(f, 'metal', x, y + 0.5, z, 0.25, 0.25, 0.12, 12, RUST);
  b.disc(f, 'mpaint', x, y + 0.2, z + 0.28, 0.17, 0.03, 12, [0.6, 0.14, 0.1]);
  b.solid(f, x, z, 0.4, 0.4, 0, y + 0.6, { see: true });
}
/** Eisenbahnwagen laengs x: Kessel- oder gedeckter Gueterwagen */
export function wagon(b: WorldBuilder, x: number, z: number, kind: 'tank' | 'box', tint: RGB, no = '', yaw = 0): Frame {
  const f = b.frame(x, z, yaw, b.baseH(x, z));
  b.box(f, 'metal', 0, 1.0, 0, 11.6, 0.26, 2.5, { tint: DARK });
  for (const s of [-4, 4])
    for (const e of [-0.9, 0.9]) for (const q of [-0.76, 0.76]) b.disc(f, 'metal', s + e, 0.52, q, 0.47, 0.13, 16, [0.3, 0.28, 0.27]);
  for (const s of [-1, 1]) {
    b.disc(f.sub(s * 6, 0, 0, Math.PI / 2), 'metal', 0.8, 1.04, 0, 0.18, 0.3, 10, DARK);
    b.disc(f.sub(s * 6, 0, 0, Math.PI / 2), 'metal', -0.8, 1.04, 0, 0.18, 0.3, 10, DARK);
  }
  if (kind === 'tank') {
    const g = f.sub(0, 0, 0, Math.PI / 2);
    b.disc(g, 'metal', 0, 2.6, 0, 1.42, 10.6, 22, tint);
    for (const s of [-1, 1]) b.disc(g, 'metal', 0, 2.6, s * 5.42, 1.2, 0.3, 22, tint);
    b.cyl(f, 'metal', 0, 3.9, 0, 0.55, 0.55, 0.5, 14, tint);
    b.box(f, 'metal', 0, 4.14, 0, 5, 0.06, 0.7, { tint: DARK });
    b.box(f, 'mpaint', 0, 2.6, 0, 9, 0.34, 2.87, { tint: [0.5, 0.46, 0.38] });
    b.sign(f, 'НЕФТЬ', 'stencil', -2.6, 2.96, 1.4, 1.6, 0.44);
    b.solid(f, 0, 0, 11.6, 2.7, 0, 4.2);
  } else {
    b.box(f, 'woodG', 0, 2.52, 0, 11.2, 2.8, 2.66, { tint });
    for (let i = -5; i <= 5; i++)
      b.box(f, 'woodG', i * 1.1, 2.52, 0, 0.1, 2.84, 2.74, { tint: [tint[0] * 0.7, tint[1] * 0.7, tint[2] * 0.7] });
    b.box(f, 'metal', 0.3, 2.45, 1.4, 2.1, 2.5, 0.08, { tint: [tint[0] * 0.8, tint[1] * 0.8, tint[2] * 0.8] });
    b.box(f, 'corr', 0, 4.02, 0, 11.6, 0.16, 2.9, { tint: [0.36, 0.34, 0.33] });
    b.sign(f, no || '4-017-976', 'stencil', -3.2, 2.7, 1.39, 1.9, 0.4);
    b.solid(f, 0, 0, 11.6, 2.8, 0, 4.1);
  }
  b.mapRect('building', f, 0, 0, 11.6, 2.7);
  return f;
}
/** Kolbenkompressor mit Schwungrad, Zylindern und Manometern */
export function compressor(b: WorldBuilder, f: Frame, x: number, z: number, ry = 0): void {
  const g = f.sub(x, 0.12, z, ry),
    G: RGB = [0.3, 0.4, 0.34];
  b.box(g, 'concrete', 0, 0.2, 0, 5.2, 0.4, 2.6, { tint: [0.5, 0.49, 0.46] });
  b.box(g, 'mgreen', -0.5, 1.0, 0, 2.6, 1.2, 1.5, { tint: G });
  b.disc(g.sub(-0.4, 0, 0, Math.PI / 2), 'mgreen', 0, 1.75, 0, 0.55, 2.6, 16, G);
  for (const s of [-1, 1]) {
    b.disc(g.sub(-1.9, 0, s * 0.5, Math.PI / 2), 'metal', 0, 1.15, 0, 0.36, 1.3, 14, STEEL);
    b.cyl(g, 'mgreen', -2.1, 1.4, s * 0.5, 0.2, 0.2, 1, 10, G);
  }
  // Schwungrad
  b.disc(g, 'metal', 1.5, 1.5, 0.9, 1.15, 0.24, 26, [0.26, 0.26, 0.27]);
  b.disc(g, 'mpaint', 1.5, 1.5, 1.03, 1.0, 0.03, 26, [0.5, 0.16, 0.12]);
  for (let i = 0; i < 6; i++)
    b.box(g.sub(1.5, 1.5, 1.05), 'metal', Math.cos(i * 1.047) * 0.5, Math.sin(i * 1.047) * 0.5, 0, 1, 0.12, 0.05, {
      tint: DARK,
      rz: i * 1.047,
    });
  for (const q of [-0.3, 0, 0.3]) b.disc(g, 'enamel', -0.5 + q * 1.4, 1.36, 0.77, 0.14, 0.05, 14, [0.9, 0.88, 0.8]);
  b.tube(
    g,
    'metal',
    [
      [-2.1, 2.4, 0.5],
      [-2.1, 3.1, 0.5],
      [-2.1, 3.1, -0.5],
      [-2.1, 2.4, -0.5],
    ],
    0.14,
    8,
    STEEL,
  );
  b.tube(
    g,
    'metal',
    [
      [-2.1, 3.1, 0],
      [-2.1, 5, 0],
    ],
    0.18,
    8,
    STEEL,
  );
  b.solid(g, 0, 0, 5.2, 2.6, 0, 2.3, { see: true });
  b.spots.push({ kind: 'hum', x: g.px(0, 0), y: 1.4, z: g.pz(0, 0), zone: b.zone });
}
/** Denkmal „Völkerfreundschaft“ (1973): drei Figuren Schulter an Schulter auf einem Block */
export function threeFriends(b: WorldBuilder, f: Frame): void {
  const B: RGB = [0.34, 0.28, 0.2];
  for (const [w, h, y] of [
    [6.4, 0.3, 0.15],
    [5.2, 0.3, 0.45],
    [4, 2.2, 1.7],
  ])
    b.box(f, 'granite', 0, y, 0, w, h, w * 0.62, { tint: [0.56, 0.52, 0.5] });
  b.walk(f, 0, 0, 6.4, 4, 0.3, 0.3, 'stone');
  b.sign(f, 'ДРУЖБА НАРОДОВ', 'gold', 0, 1.9, 1.26, 2.9, 0.34);
  for (const k of [-1, 0, 1]) {
    const g = f.sub(k * 1.02, 2.8, k ? -0.12 : 0.12, -k * 0.16),
      h = k ? 0.94 : 1;
    b.lathe(
      g,
      'bronze',
      0,
      0,
      [
        [0.52, 0],
        [0.5, 0.7 * h],
        [0.4, 1.6 * h],
        [0.46, 2.3 * h],
        [0.5, 2.75 * h],
        [0.34, 2.98 * h],
        [0.13, 3.06 * h],
      ],
      14,
      B,
    );
    b.lathe(
      g,
      'bronze',
      0,
      0.03,
      [
        [0.1, 0],
        [0.19, 0.1],
        [0.23, 0.28],
        [0.2, 0.46],
        [0.1, 0.56],
        [0.01, 0.58],
      ],
      12,
      B,
      0,
      6.2832,
      3.04 * h,
    );
    // Papacha bei den beiden aeusseren
    if (k) b.cyl(g, 'bronze', 0, 3.42 * h, 0.01, 0.25, 0.28, 0.26, 12, B);
    for (const s of [-1, 1])
      b.tube(
        g,
        'bronze',
        [
          [s * 0.44, 2.66 * h, 0],
          [s * 0.66, 2.1 * h, 0.06],
          [s * 0.5, 1.56 * h, 0.3],
        ],
        0.13,
        7,
        B,
      );
  }
  b.tube(
    f,
    'bronze',
    [
      [-1.1, 5.3, 0],
      [-0.3, 5.42, 0.16],
      [0.4, 5.42, 0.16],
      [1.1, 5.3, 0],
    ],
    0.14,
    7,
    B,
  );
  b.solid(f, 0, 0, 4.2, 2.7, 0, 6);
}
/** Raffinerie am Horizont: Kolonnen, Schornsteine, Rohrgewirr und viele kleine Lampen. Breite w, Vorderseite zur Stadt. */
export function farRefinery(b: WorldBuilder, x: number, z: number, yaw: number, w: number, haze: number, k = 1): void {
  const f = new Frame(x, 0, z, yaw);
  farBox(b, f, 0, -10, w, 15 * k, 8, haze);
  for (let i = 0; i < w / 5; i++) {
    const px = -w / 2 + 2.5 + i * 5 + Math.sin(i * 7.1) * 1.6,
      h = (11 + ((i * 37) % 23)) * k,
      q = (1.2 + ((i * 13) % 5) * 0.34) * k;
    farBox(b, f, px, 0, q, h, q, haze);
    if (i % 4 === 1) farBox(b, f, px + 1.4, h * 0.8, 3.4, 0.5, 0.5, haze);
    if (i % 3 === 0) farBox(b, f, px, h * 0.5, q * 2.4, 0.3, q * 2, haze);
    for (let y = 4; y < h; y += 4.4) lampDot(b, f, px + ((y * 3) % 2) - 1, y, q, haze, 0.42, 0.9);
  }
}
