import { Frame, type WorldBuilder } from './builder';
import type { RGB } from './materials';
import { farBox, polar } from './kit-far';
import { railing } from './kit-interior';

/**
 * Prypjat im Herbst 1986, ein halbes Jahr nach der Raeumung: Alles steht noch, nichts ist verfallen. Vorbilder: Riesenrad und
 * Autoscooter, Kulturpalast „Energetik“, Hotel „Polissja“, Sechzehngeschosser mit Wappen, Schwimmhalle „Lasurny“, das Kraftwerk
 * mit dem Lueftungskamin am Horizont. Nach Ansichten vereinfacht. Es kommen keine Personen oder Namen der Katastrophe vor.
 */
const YEL: RGB = [1, 0.74, 0.1],
  STEEL: RGB = [0.56, 0.58, 0.58];

/** Riesenrad mit zwanzig gelben Gondeln; `turn` dreht es aus der Nullstellung */
export function ferrisWheel(b: WorldBuilder, x: number, z: number, yaw: number, turn = 0.1): void {
  const f = b.frame(x, z, yaw),
    R = 11.4,
    C = 13.4,
    N = 20;
  b.flatten(f, 0, 0, 14, 10, 3);
  b.box(f, 'concrete', 0, 0.14, 0, 13, 0.28, 8, { tint: [0.6, 0.6, 0.58] });
  // Nur begehbar, kein Kasten: Ein Kasten in Stufenhoehe sperrt im Wegenetz den Rand
  b.walk(f, 0, 0, 13.4, 8.4, 0.28, 0.28, 'concrete');
  // Stuetzen: je Seite ein steiles A
  for (const s of [-1, 1]) {
    for (const q of [-1, 1]) {
      b.tube(
        f,
        'metal',
        [
          [q * 5.4, 0.2, s * 2.9],
          [0, C, s * 1.15],
        ],
        0.2,
        8,
        STEEL,
      );
      b.solid(f, q * 5.2, s * 2.85, 0.6, 0.6, 0, 3, { see: true });
    }
    b.tube(
      f,
      'metal',
      [
        [-3.1, C * 0.43, s * 2.15],
        [3.1, C * 0.43, s * 2.15],
      ],
      0.09,
      6,
      STEEL,
    );
  }
  b.tube(
    f,
    'metal',
    [
      [0, C, -1.5],
      [0, C, 1.5],
    ],
    0.34,
    12,
    [0.4, 0.4, 0.4],
  );
  const P = (i: number, r: number, zz: number): [number, number, number] => {
    const a = (i / N) * Math.PI * 2 + turn;
    return [Math.sin(a) * r, C + Math.cos(a) * r, zz];
  };
  for (const s of [-1, 1]) {
    const zz = s * 0.72;
    for (const r of [R, R * 0.72])
      b.tube(
        f,
        'metal',
        Array.from({ length: N + 1 }, (_, i) => P(i, r, zz)),
        r === R ? 0.085 : 0.05,
        6,
        [0.66, 0.68, 0.68],
      );
    for (let i = 0; i < N; i++) b.tube(f, 'metal', [[0, C, zz * 0.6], P(i, R, zz)], 0.034, 4, [0.62, 0.64, 0.64]);
  }
  for (let i = 0; i < N; i++) {
    const [gx, gy] = P(i, R, 0),
      g = f.sub(gx, gy - 1.55, 0, 0);
    b.tube(
      f,
      'metal',
      [
        [gx, gy, -0.75],
        [gx, gy, 0.75],
      ],
      0.05,
      5,
      STEEL,
    );
    // Die untersten Gondeln haengen in Kopfhoehe ueber dem Podest
    if (gy < 4.2) b.solid(f, gx, 0, 1.7, 1.7, gy - 2.2, gy, { see: true });
    // Gondel: runder Boden, Bruestung, vier Stangen, Dach
    b.lathe(
      g,
      'enamel',
      0,
      0,
      [
        [0.01, -0.5],
        [0.72, -0.44],
        [0.86, -0.1],
        [0.84, 0.16],
      ],
      12,
      YEL,
    );
    b.lathe(
      g,
      'enamel',
      0,
      0,
      [
        [0.96, 1.16],
        [0.6, 1.42],
        [0.01, 1.52],
      ],
      12,
      i % 2 ? YEL : [0.82, 0.58, 0.1],
    );
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * 6.283 + 0.78;
      b.rod(g, 'metal', Math.sin(a) * 0.78, 0.65, Math.cos(a) * 0.78, 0.02, 0.02, 1.05, 5, STEEL);
    }
  }
  // Kassenhaus und Gelaender am Einstieg
  railing(
    b,
    f.sub(0, 0.28, 3.9),
    [
      [-6.4, 0, 0],
      [-1.2, 0, 0],
    ],
    0.95,
    0.5,
    false,
  );
  railing(
    b,
    f.sub(0, 0.28, 3.9),
    [
      [1.2, 0, 0],
      [6.4, 0, 0],
    ],
    0.95,
    0.5,
    false,
  );
  b.solid(f, -3.8, 3.9, 5.2, 0.2, 0, 1.3, { see: true });
  b.solid(f, 3.8, 3.9, 5.2, 0.2, 0, 1.3, { see: true });
  b.landmarks.push({ x, z, name: 'КОЛЕСО' });
  b.mapRect('culture', f, 0, 0, 13, 8);
}
/** Autoscooter: offene Halle mit Drahtnetz unter dem Dach, die Wagen stehen, wie man sie verliess */
export function bumperCars(b: WorldBuilder, x: number, z: number, yaw: number): Frame {
  const f = b.frame(x, z, yaw),
    W = 19,
    D = 13;
  b.flatten(f, 0, 0, W + 2, D + 2, 3);
  b.box(f, 'metal', 0, 0.12, 0, W, 0.24, D, { tint: [0.4, 0.4, 0.4] });
  b.walk(f, 0, 0, W + 0.4, D + 0.4, 0.24, 0.24, 'metal');
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const px = -W / 2 + 0.3 + (i * (W - 0.6)) / 3;
      b.rod(f, 'metal', px, 2.2, s * (D / 2 - 0.3), 0.11, 0.11, 4, 8, [0.34, 0.42, 0.5]);
      b.solid(f, px, s * (D / 2 - 0.3), 0.3, 0.3, 0, 4, { see: true });
    }
    b.box(f, 'mpaint', 0, 0.48, s * (D / 2 - 0.1), s > 0 ? 0.01 : W, 0.5, 0.2, { tint: [0.36, 0.46, 0.56] });
  }
  b.solid(f, 0, -(D / 2 - 0.1), W, 0.2, 0, 0.8, { see: true });
  for (const s of [-1, 1]) {
    b.box(f, 'mpaint', s * (W / 2 - 0.1), 0.48, 0, 0.2, 0.5, D, { tint: [0.36, 0.46, 0.56] });
    b.solid(f, s * (W / 2 - 0.1), 0, 0.2, D, 0, 0.8, { see: true });
  }
  b.box(f, 'sheet', 0, 4.35, 0, W + 1.4, 0.24, D + 1.4, { tint: [0.52, 0.56, 0.58] });
  b.box(f, 'mpaint', 0, 4.0, D / 2 + 0.64, W + 1.4, 0.7, 0.08, { tint: [0.7, 0.24, 0.16] });
  b.sign(f, 'АВТОДРОМ', 'slogan', 0, 4.02, D / 2 + 0.7, 6, 0.56);
  for (let i = 0; i < 10; i++)
    b.tube(
      f,
      'flat',
      [
        [-W / 2, 4.1, -D / 2 + (i * D) / 9],
        [W / 2, 4.1, -D / 2 + (i * D) / 9],
      ],
      0.01,
      3,
      [0.3, 0.3, 0.3],
    );
  b.roofMask(f, 0, 0, W, D, 4.2);
  for (const [cx, cz, a, t] of [
    [-6.4, -3, 0.4, [0.66, 0.16, 0.12]],
    [-4.2, 2.4, 2.1, [0.2, 0.36, 0.56]],
    [-0.6, -1.2, 1.2, [0.78, 0.6, 0.14]],
    [2.6, 3.4, 4.1, [0.66, 0.16, 0.12]],
    [4.8, -3.8, 0.1, [0.24, 0.46, 0.34]],
    [7, 0.6, 5.2, [0.2, 0.36, 0.56]],
  ] as [number, number, number, RGB][]) {
    const c = f.sub(cx, 0.24, cz, a);
    b.lathe(
      c,
      'leather',
      0,
      0,
      [
        [0.01, 0.12],
        [0.86, 0.12],
        [0.92, 0.26],
        [0.86, 0.38],
        [0.7, 0.4],
      ],
      14,
      [0.08, 0.08, 0.08],
    );
    b.box(c, 'enamel', 0, 0.48, 0.1, 1.16, 0.4, 1.3, { tint: t });
    b.box(c, 'enamel', 0, 0.72, -0.5, 1.1, 0.66, 0.16, { tint: t, rx: 0.2 });
    b.box(c, 'leather', 0, 0.62, -0.18, 0.9, 0.14, 0.5, { tint: [0.14, 0.12, 0.1] });
    b.rod(c, 'metal', 0, 2.0, -0.62, 0.022, 0.016, 3.5, 6, [0.5, 0.5, 0.5]);
    b.disc(c.sub(0, 0.95, 0.26, 0), 'metal', 0, 0, 0, 0.17, 0.03, 12, [0.1, 0.1, 0.1]);
    b.solid(c, 0, 0, 1.6, 1.7, 0, 1, { see: true });
  }
  b.landmarks.push({ x, z, name: 'АВТОДРОМ' });
  b.mapRect('culture', f, 0, 0, W, D);
  return f;
}
/** Schiffschaukeln im Gestell */
export function swingBoats(b: WorldBuilder, x: number, z: number, yaw: number): void {
  const f = b.frame(x, z, yaw);
  b.flatten(f, 0, 0, 12, 5, 2);
  for (let i = 0; i < 5; i++) {
    const px = -5.2 + i * 2.6;
    for (const s of [-1, 1])
      b.tube(
        f,
        'metal',
        [
          [px, 0, s * 1.7],
          [px, 4.2, 0],
        ],
        0.07,
        6,
        [0.3, 0.42, 0.5],
      );
    b.solid(f, px, 0, 0.24, 3.2, 0, 2.4, { see: true });
    if (i === 4) break;
    const g = f.sub(px + 1.3, 1.1, [0.5, -0.3, 0, 0.7][i], 0);
    b.solid(f, px + 1.3, [0.5, -0.3, 0, 0.7][i], 1, 2.5, 0, 1.7, { see: true });
    b.box(g, 'mpaint', 0, 0, 0, 0.8, 0.5, 2.2, { tint: i % 2 ? [0.66, 0.18, 0.14] : [0.24, 0.4, 0.58] });
    for (const s of [-1, 1]) {
      b.box(g, 'mpaint', 0, 0.3, s * 1.15, 0.8, 0.5, 0.14, { tint: [0.8, 0.76, 0.66], rx: s * 0.4 });
      b.tube(
        f,
        'metal',
        [
          [px + 1.3, 4.2, 0],
          [px + 1.3, 1.5, [0.5, -0.3, 0, 0.7][i] + s * 0.9],
        ],
        0.022,
        5,
        STEEL,
      );
    }
  }
  b.tube(
    f,
    'metal',
    [
      [-5.4, 4.2, 0],
      [5.4, 4.2, 0],
    ],
    0.1,
    8,
    [0.3, 0.42, 0.5],
  );
}
/** Warnschild mit dem dreifluegeligen Zeichen an einem Pfahl; steht am Rand belasteter Stellen */
export function warnSign(b: WorldBuilder, x: number, z: number, yaw: number, bad = false): void {
  const f = b.frame(x, z, yaw, b.baseH(x, z));
  b.rod(f, 'woodG', 0, 0.75, 0, 0.04, 0.045, 1.6, 6, [0.44, 0.36, 0.26]);
  const g = f.sub(0, 1.52, 0.05);
  b.prism(
    g,
    'enamel',
    [
      [-0.34, -0.26],
      [0.34, -0.26],
      [0, 0.34],
    ],
    0,
    0.02,
    { tint: YEL },
  );
  b.prism(
    g,
    'enamel',
    [
      [-0.4, -0.3],
      [0.4, -0.3],
      [0, 0.42],
    ],
    -0.02,
    0,
    { tint: [0.08, 0.08, 0.07] },
  );
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * 6.283 + Math.PI / 2,
      w = 0.5;
    b.prism(
      g,
      'flat',
      [
        [Math.cos(a - w) * 0.045, -0.06 + Math.sin(a - w) * 0.045],
        [Math.cos(a - w) * 0.155, -0.06 + Math.sin(a - w) * 0.155],
        [Math.cos(a) * 0.165, -0.06 + Math.sin(a) * 0.165],
        [Math.cos(a + w) * 0.155, -0.06 + Math.sin(a + w) * 0.155],
        [Math.cos(a + w) * 0.045, -0.06 + Math.sin(a + w) * 0.045],
      ],
      0.02,
      0.026,
      { tint: [0.06, 0.06, 0.05] },
    );
  }
  b.disc(g.sub(0, -0.06, 0.03, 0), 'flat', 0, 0, 0, 0.028, 0.006, 10, [0.06, 0.06, 0.05]);
  if (bad) b.sign(f, 'СТОЙ · ОПАСНО', 'board', 0, 1.02, 0.06, 0.74, 0.24);
  b.solid(f, 0, 0, 0.2, 0.2, 0, 1.6, { see: true });
}
/** Flatterleine zwischen Pfaehlen */
export function tape(b: WorldBuilder, pts: [number, number][]): void {
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i],
      f = b.frame(x, z, 0, b.baseH(x, z));
    b.rod(f, 'woodG', 0, 0.5, 0, 0.03, 0.035, 1.1, 5, [0.5, 0.42, 0.3]);
    if (!i) continue;
    const [u, w] = pts[i - 1],
      o = new Frame(0, 0, 0, 0),
      y = b.baseH(x, z) + 0.95;
    for (let k = 0; k < 6; k++) {
      const a = k / 6,
        c = (k + 1) / 6,
        q = (t: number): [number, number, number] => [u + (x - u) * t, y - Math.sin(t * Math.PI) * 0.16, w + (z - w) * t];
      b.tube(o, 'flat', [q(a), q(c)], 0.022, 4, k % 2 ? [0.75, 0.72, 0.66] : [0.66, 0.12, 0.08]);
    }
  }
}
/** Sechzehngeschosser: schmaler Turm mit Loggien und dem Emblem auf dem Dach; nur von aussen. */
export function tower16(
  b: WorldBuilder,
  x: number,
  z: number,
  yaw: number,
  emblem = true,
  lights: [side: 0 | 2, floor: number, col: number][] = [],
): void {
  const f = b.frame(x, z, yaw),
    W = 21,
    D = 13,
    n = 16,
    h = 2.75,
    H = n * h + 1;
  b.flatten(f, 0, 0, W + 2, D + 2, 3);
  b.box(f, 'panel', 0, H / 2, 0, W, H, D, { tint: [0.8, 0.8, 0.77] });
  b.solid(f, 0, 0, W, D, -1, H);
  for (const s of [0, 2]) {
    const g = f.sub(0, 0, s ? -D / 2 : D / 2, s ? Math.PI : 0);
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 6; k++) {
        const px = -W / 2 + ((k + 0.5) * W) / 6,
          y = 1 + i * h + 1.5,
          // Im Erdgeschoss keine Balkone, sonst liefe man hindurch
          lo = i > 0 && k % 3 === 1;
        b.box(g, 'winDark', px, y, 0.02, lo ? 2.1 : 1.3, 1.35, 0.04, { uv: 3, skip: 'kb' });
        // Fenster, von denen am Ende der Nacht genau eines angeht
        if (lights.some((q) => q[0] === s && q[1] === i && q[2] === k))
          b.pane(g, px, y, 0.055, 1.25, 1.3, true, [1, 0.9, 0.7], [0, 0, 1, 0, 1, 1, 0, 1]);
        if (lo) {
          b.box(g, 'sheet', px, y - 0.86, 0.5, 2.5, 0.9, 0.06, { tint: (i + k) % 3 ? [0.66, 0.7, 0.72] : [0.52, 0.62, 0.66], skip: 'k' });
          b.box(g, 'concrete', px, y - 1.32, 0.28, 2.6, 0.1, 0.6, { tint: [0.6, 0.6, 0.6], skip: 'k' });
        }
      }
    for (let i = 1; i < n; i++) b.box(g, 'flat', 0, 1 + i * h, 0.012, W, 0.05, 0.02, { tint: [0.36, 0.36, 0.36], skip: 'kb' });
  }
  b.box(f, 'concrete', 0, H + 1.2, 0, 7, 2.4, 6, { tint: [0.62, 0.62, 0.6] });
  if (emblem) {
    // Ehernes Wappen auf einem Gitterrahmen
    const g = f.sub(0, H + 4.6, D / 2 - 1);
    for (const s of [-1, 1])
      b.tube(
        f,
        'metal',
        [
          [s * 1.8, H, D / 2 - 1],
          [s * 1.8, H + 7, D / 2 - 1],
        ],
        0.07,
        5,
        STEEL,
      );
    b.sign(g, 'emblem', 'relief', 0, 0, 0.1, 4.4, 4.4);
  }
  b.roofMask(f, 0, 0, W, D, H);
  b.mapRect('building', f, 0, 0, W, D);
  b.landmarks.push({ x, z, name: '16' });
}
/** Umspannwerk: Transformatoren, Portale mit Isolatoren, Sammelschienen */
export function substation(b: WorldBuilder, x: number, z: number, yaw: number): Frame {
  const f = b.frame(x, z, yaw);
  b.flatten(f, 0, 0, 24, 16, 3);
  for (const px of [-7, 0, 7]) {
    const g = f.sub(px, 0, -3);
    b.box(g, 'concrete', 0, 0.16, 0, 4, 0.32, 3, { tint: [0.56, 0.56, 0.54] });
    b.box(g, 'mgreen', 0, 1.5, 0, 2.6, 2.4, 1.6, { tint: [0.5, 0.56, 0.52] });
    for (let i = 0; i < 6; i++) b.box(g, 'mgreen', -1.1 + i * 0.44, 1.5, 1, 0.12, 2, 0.4, { tint: [0.42, 0.48, 0.44] });
    b.rod(g.sub(0.9, 3.05, 0, 0), 'mgreen', 0, 0, 0, 0.3, 0.3, 0.7, 12, [0.46, 0.52, 0.48]);
    for (const q of [-0.8, 0, 0.8])
      b.lathe(
        g,
        'enamel',
        q,
        -0.3,
        [
          [0.1, 2.7],
          [0.17, 2.8],
          [0.08, 2.9],
          [0.16, 3],
          [0.08, 3.1],
          [0.14, 3.2],
          [0.03, 3.5],
        ],
        9,
        [0.36, 0.2, 0.12],
      );
    b.solid(g, 0, 0.2, 3.2, 2.4, 0, 2.8);
  }
  for (const s of [-1, 1]) {
    b.tube(
      f,
      'metal',
      [
        [s * 10, 0, 3.4],
        [s * 10, 7.4, 3.4],
      ],
      0.14,
      6,
      STEEL,
    );
    b.solid(f, s * 10, 3.4, 0.4, 0.4, 0, 6, { see: true });
  }
  b.tube(
    f,
    'metal',
    [
      [-10, 7.2, 3.4],
      [10, 7.2, 3.4],
    ],
    0.12,
    6,
    STEEL,
  );
  for (let i = 0; i < 3; i++) {
    const px = -6 + i * 6;
    b.lathe(
      f.sub(px, 0, 3.4, 0),
      'enamel',
      0,
      0,
      [
        [0.03, 5.9],
        [0.15, 6],
        [0.07, 6.15],
        [0.15, 6.3],
        [0.07, 6.45],
        [0.15, 6.6],
        [0.03, 7.1],
      ],
      9,
      [0.34, 0.2, 0.12],
    );
    b.tube(
      f,
      'flat',
      [
        [px, 5.9, 3.4],
        [px * 1.1 + 0.6, 4.6, 0],
        [px * 1.16 + 0.1, 3.4, -3],
      ],
      0.018,
      4,
      [0.1, 0.1, 0.1],
    );
  }
  return f;
}
/** Hochspannungsmast */
export function pylon(b: WorldBuilder, x: number, z: number, yaw: number, H = 24): Frame {
  const f = b.frame(x, z, yaw, b.baseH(x, z));
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      b.tube(
        f,
        'metal',
        [
          [sx * 1.9, 0, sz * 1.9],
          [sx * 0.5, H * 0.66, sz * 0.5],
          [sx * 0.2, H, sz * 0.2],
        ],
        0.07,
        5,
        STEEL,
      );
      for (let i = 0; i < 5; i++) {
        const a = i / 5,
          c = (i + 1) / 5,
          w = (t: number): number => 1.9 - 1.4 * t,
          y = (t: number): number => t * H * 0.66;
        b.tube(
          f,
          'metal',
          [
            [sx * w(a), y(a), sz * w(a)],
            [-sx * w(c), y(c), sz * w(c)],
          ],
          0.028,
          4,
          STEEL,
        );
      }
    }
  b.solid(f, 0, 0, 3.9, 3.9, 0, 3, { see: true });
  for (const [y, w] of [
    [H * 0.7, 5.4],
    [H * 0.82, 4.2],
    [H * 0.94, 3],
  ])
    for (const s of [-1, 1]) {
      b.tube(
        f,
        'metal',
        [
          [0, y + 0.7, 0],
          [s * w, y, 0],
          [0, y - 0.1, 0],
        ],
        0.05,
        4,
        STEEL,
      );
      b.rod(f, 'enamel', s * w, y - 0.6, 0, 0.06, 0.06, 1.1, 6, [0.3, 0.2, 0.14]);
    }
  return f;
}
/** Leitungen zwischen zwei Masten derselben Hoehe */
export function powerLine(b: WorldBuilder, A: Frame, B: Frame, H = 24): void {
  const o = new Frame(0, 0, 0, 0);
  for (const [y, w] of [
    [H * 0.7 - 1.1, 5.4],
    [H * 0.82 - 1.1, 4.2],
    [H * 0.94 - 1.1, 3],
  ])
    for (const s of [-1, 1]) {
      const p: [number, number, number] = [A.px(s * w, 0), A.y + y, A.pz(s * w, 0)],
        q: [number, number, number] = [B.px(s * w, 0), B.y + y, B.pz(s * w, 0)];
      b.tube(o, 'flat', [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 2.6, (p[2] + q[2]) / 2], q], 0.022, 4, [0.08, 0.08, 0.09]);
    }
}
/** Das Kraftwerk am Horizont: lange Maschinenhalle, Bloecke, rot-weisser Lueftungskamin, Kraene. Nur Silhouette, kein Licht im Block. */
export function farPlant(b: WorldBuilder, deg: number, r: number, haze: number): void {
  const [x, z] = polar(deg, r),
    f = new Frame(x, -2, z, (-deg * Math.PI) / 180);
  farBox(b, f, 0, 0, 96, 11, 14, haze);
  farBox(b, f, -34, 0, 20, 21, 12, haze);
  farBox(b, f, -12, 0, 18, 21, 12, haze);
  farBox(b, f, 14, 0, 20, 24, 12, haze);
  // Im Bau befindliche Umhuellung: Stufen aus Waenden neben dem dritten Block
  farBox(b, f, 32, 0, 15, 24, 12, haze - 0.03);
  farBox(b, f, 38, 0, 12, 18, 14, haze - 0.03);
  farBox(b, f, 44, 0, 9, 12, 15, haze - 0.03);
  for (let i = 0; i < 6; i++)
    b.box(f, 'far', 23.5, 24 + i * 6.2 + 3.1, 1.2, 2.6 - i * 0.1, 6.2, 2.4, {
      tint: [haze + (i % 2 ? 0.06 : -0.05), i % 2 ? 0.02 : 0.05, i % 2 ? 0 : -1],
      skip: 'kb',
    });
  for (const s of [-1, 1]) b.box(f, 'far', 23.5 + s * 2.4, 34, 1, 0.3, 20, 0.3, { tint: [haze, 0, 0], skip: 'kb' });
  for (const [cx, ch, d] of [
    [-52, 40, 1],
    [54, 46, -1],
    [62, 38, -1],
  ]) {
    farBox(b, f, cx, 0, 1, ch, 1, haze);
    b.box(f, 'far', cx + d * 9, ch - 1, 0.4, 24, 0.9, 0.9, { tint: [haze, 0, 0], skip: 'kb' });
    b.box(f, 'far', cx, ch + 1.6, 0.6, 0.8, 0.8, 0.5, { tint: [haze, 1.4, -1], skip: 'kb' });
  }
  for (const px of [-44, -26, 2, 20]) b.box(f, 'far', px, 7, 7.2, 1.2, 0.6, 0.1, { tint: [haze, 0.5, 0.2], skip: 'kb' });
  b.box(f, 'far', 23.5, 61.6, 1.3, 1, 1, 0.5, { tint: [haze, 1.5, -1], skip: 'kb' });
}
/** Strassenleuchte, die nicht mehr brennt */
export function deadLamp(b: WorldBuilder, x: number, z: number, yaw: number): void {
  const f = b.frame(x, z, yaw, b.baseH(x, z));
  b.rod(f, 'concrete', 0, 3.6, 0, 0.13, 0.08, 7.4, 8, [0.56, 0.56, 0.54]);
  b.tube(
    f,
    'metal',
    [
      [0, 7.2, 0],
      [0, 7.7, 0.7],
      [0, 7.75, 1.6],
    ],
    0.045,
    5,
    [0.36, 0.38, 0.38],
  );
  b.box(f, 'metal', 0, 7.7, 1.9, 0.24, 0.12, 0.7, { tint: [0.4, 0.42, 0.42] });
  b.solid(f, 0, 0, 0.3, 0.3, 0, 4, { see: true });
}
/** Laub: flache, verwehte Haufen an Kanten und unter Baeumen */
export function leaves(b: WorldBuilder, x: number, z: number, r: number): void {
  const o = new Frame(0, 0, 0, 0),
    n = 9,
    y = b.baseH(x, z),
    c: RGB[] = [
      [0.46, 0.3, 0.12],
      [0.52, 0.36, 0.14],
      [0.36, 0.24, 0.12],
    ],
    pos = [x, y + 0.07, z],
    nor = [0, 1, 0],
    uv = [x, z],
    idx: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283,
      k = r * (0.6 + b.r() * 0.6);
    pos.push(x + Math.cos(a) * k, y + 0.012, z + Math.sin(a) * k);
    nor.push(0, 1, 0);
    uv.push(x + Math.cos(a) * k, z + Math.sin(a) * k);
  }
  for (let i = 0; i < n; i++) idx.push(0, 1 + ((i + 1) % n), 1 + i);
  b.mesh(o, 'cloth', pos, nor, uv, idx, c[Math.floor(b.r() * 3)]);
}
/** Zurueckgelassene Dinge auf dem Weg: Koffer, Puppe, Kinderwagen */
export function leftBehind(b: WorldBuilder, x: number, z: number, yaw: number, what: 'koffer' | 'puppe' | 'wagen' | 'rad'): void {
  const f = b.frame(x, z, yaw, b.baseH(x, z));
  if (what === 'koffer') {
    b.box(f, 'leather', 0, 0.2, 0, 0.62, 0.4, 0.2, { tint: [0.42, 0.26, 0.16] });
    b.box(f, 'leather', 0.5, 0.11, 0.3, 0.5, 0.22, 0.36, { tint: [0.26, 0.3, 0.34], ry: 0.5 });
    b.solid(f, 0.1, 0.1, 0.9, 0.5, 0, 0.45, { see: true });
  } else if (what === 'puppe') {
    b.lathe(
      f,
      'cloth',
      0,
      0,
      [
        [0.11, 0.02],
        [0.09, 0.1],
        [0.05, 0.19],
        [0.01, 0.2],
      ],
      9,
      [0.66, 0.3, 0.34],
    );
    b.lathe(
      f,
      'flat',
      0,
      0,
      [
        [0.03, 0.19],
        [0.055, 0.24],
        [0.05, 0.29],
        [0.01, 0.32],
      ],
      9,
      [0.86, 0.72, 0.6],
    );
  } else if (what === 'wagen') {
    b.lathe(
      f.sub(0, 0.5, 0, 0),
      'cloth',
      0,
      0,
      [
        [0.05, 0],
        [0.3, 0.05],
        [0.36, 0.3],
      ],
      12,
      [0.24, 0.32, 0.42],
    );
    b.quad(f, 'cloth', [-0.34, 0.8, -0.1], [0.34, 0.8, -0.1], [0.3, 1.1, -0.3], [-0.3, 1.1, -0.3], { tint: [0.24, 0.32, 0.42] });
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) b.disc(f.sub(sx * 0.3, 0.13, sz * 0.28, Math.PI / 2), 'metal', 0, 0, 0, 0.13, 0.03, 12, [0.2, 0.2, 0.2]);
    b.tube(
      f,
      'metal',
      [
        [-0.3, 0.6, 0.3],
        [-0.3, 1, 0.64],
        [0.3, 1, 0.64],
        [0.3, 0.6, 0.3],
      ],
      0.014,
      5,
      STEEL,
    );
    b.solid(f, 0, 0, 0.7, 0.9, 0, 0.9, { see: true });
  } else {
    for (const s of [-1, 1])
      b.tube(
        f,
        'metal',
        Array.from({ length: 13 }, (_, i): [number, number, number] => [
          s * 0.34 + Math.cos(i * 0.5236) * 0.24,
          0.05 + 0.03 * s,
          Math.sin(i * 0.5236) * 0.24,
        ]),
        0.012,
        4,
        [0.14, 0.14, 0.14],
      );
    b.tube(
      f,
      'metal',
      [
        [-0.34, 0.08, 0],
        [0, 0.1, 0.3],
        [0.34, 0.08, 0],
        [-0.05, 0.1, 0],
      ],
      0.014,
      4,
      [0.5, 0.16, 0.12],
    );
  }
}
