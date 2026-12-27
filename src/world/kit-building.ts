import { Frame, type Lot, type WorldBuilder, type SignStyle } from './builder';
import { type Mat, type RGB } from './materials';
import { DADO, floorPlan, stairwell, STOREY, type Gap, type PlanOpt, type Room } from './kit-interior';
import { pick } from '../engine/math';
import { opensAt, plansFor, uOf } from './home-plans';

export type OpKind =
  'win' | 'win3' | 'tall' | 'shop' | 'stair' | 'factory' | 'hole' | 'door' | 'gate' | 'balc' | 'vent' | 'arch' | 'ribbon' | 'old';
export interface Opening {
  x: number;
  y: number;
  w: number;
  h: number;
  k: OpKind;
  lit?: boolean;
  /** Ersetzt diese Oeffnung; deren Zufallszahlen werden trotzdem gezogen, damit der Rest der Stadt gleich bleibt */ was?: Opening;
}
/** Offenes Fenster einer Wohnung: Mass im Licht; die Bruestung ist `sill` hoch. Balkontuer im ersten Stock. */
export const PANE = { w: 1.3, h: 1.45, sill: 0.45 },
  GLASSDOOR = { w: 1.14, h: 2.1 };
export interface WallOpt {
  tint?: RGB;
  frame?: RGB;
  lit?: number;
  depth?: number;
  seams?: [number, number];
  plinth?: number;
  plinthMat?: Mat;
  balcMat?: Mat;
  balcTint?: RGB;
  ped?: boolean;
}
const mul = (a: RGB, k: number): RGB => [a[0] * k, a[1] * k, a[2] * k];
const WHITE: RGB = [0.66, 0.66, 0.63];

/** Wand mit echten, zurueckgesetzten Oeffnungen. Ebene z=0, x zentriert, y ab 0, sichtbar von +z. */
export function wall(b: WorldBuilder, f: Frame, w: number, h: number, mat: Mat, ops: Opening[], o: WallOpt = {}): void {
  const T: RGB = o.tint ?? [1, 1, 1],
    dep = o.depth ?? 0.16,
    pl = o.plinth ?? 0.7,
    fr = o.frame ?? WHITE;
  const ys = [
    ...new Set([0, pl, h, ...ops.flatMap((q) => [q.y, q.y + q.h])].map((v) => Math.round(Math.min(Math.max(v, 0), h) * 100) / 100)),
  ].sort((a, c) => a - c);
  for (let j = 0; j < ys.length - 1; j++) {
    const y0 = ys[j],
      y1 = ys[j + 1],
      ym = (y0 + y1) / 2,
      row = ops.filter((q) => q.y < ym && q.y + q.h > ym).sort((a, c) => a.x - c.x);
    let x = -w / 2;
    const m = y0 < pl - 0.01 ? (o.plinthMat ?? mat) : mat,
      t0 = y0 < 0.01 ? mul(T, 0.55) : y0 < pl ? mul(T, 0.75) : T,
      t1 = y0 < pl - 0.01 ? mul(T, 0.78) : T;
    const seg = (a: number, c: number): void => {
      if (c - a > 0.01) b.quad(f, m, [a, y0, 0], [c, y0, 0], [c, y1, 0], [a, y1, 0], { tints: [t0, t0, t1, t1] });
    };
    for (const q of row) {
      seg(x, q.x - q.w / 2);
      x = Math.max(x, q.x + q.w / 2);
    }
    seg(x, w / 2);
  }
  if (o.seams) {
    const [sx, sy] = o.seams;
    for (let y = sy; y < h - 0.5; y += sy) {
      // Plattenfugen enden an Fenstern und Tueren, statt quer ueber das Glas zu laufen
      let a = -w / 2;
      for (const q of [...ops.filter((k) => y > k.y - 0.02 && y < k.y + k.h + 0.02)].sort((p, k) => p.x - k.x)) {
        const c = q.x - q.w / 2;
        if (c - a > 0.05) b.box(f, 'flat', (a + c) / 2, y, 0.004, c - a, 0.035, 0.012, { tint: mul(T, 0.28), skip: 'kltrb' });
        a = Math.max(a, q.x + q.w / 2);
      }
      if (w / 2 - a > 0.05) b.box(f, 'flat', (a + w / 2) / 2, y, 0.004, w / 2 - a, 0.035, 0.012, { tint: mul(T, 0.28), skip: 'kltrb' });
    }
    for (let x = -w / 2 + sx; x < w / 2 - 0.5; x += sx)
      b.box(f, 'flat', x, h / 2 + 0.3, 0.004, 0.035, h - 0.6, 0.012, { tint: mul(T, 0.28), skip: 'klrtb' });
  }
  for (const q of ops) {
    const old = q.was;
    if (old) b.mute(() => wall(b, f, w, h, mat, [old], { ...o, seams: undefined }));
    const x0 = q.x - q.w / 2,
      x1 = q.x + q.w / 2,
      y0 = q.y,
      y1 = q.y + q.h,
      D = q.k === 'arch' || q.k === 'hole' ? 0.32 : dep,
      rv = mul(T, 0.62);
    if (q.k !== 'arch') {
      b.quad(f, mat, [x0, y0, 0], [x0, y0, -D], [x0, y1, -D], [x0, y1, 0], { tint: rv });
      b.quad(f, mat, [x1, y0, -D], [x1, y0, 0], [x1, y1, 0], [x1, y1, -D], { tint: rv });
      b.quad(f, mat, [x0, y1, -D], [x1, y1, -D], [x1, y1, 0], [x0, y1, 0], { tint: mul(T, 0.4) });
      if (q.k !== 'hole' && q.k !== 'door' && q.k !== 'gate')
        b.quad(f, mat, [x0, y0, 0], [x1, y0, 0], [x1, y0, -D], [x0, y0, -D], { tint: rv });
    }
    if (q.k === 'hole' || q.k === 'arch') continue;
    const cx = q.x,
      cy = (y0 + y1) / 2,
      z = -D;
    const glass = (gx: number, gy: number, gw: number, gh: number): void => {
      const lit = q.lit ?? b.r() < (o.lit ?? 0.16),
        v = Math.floor(b.r() * 16),
        u = (v % 4) / 4,
        t = Math.floor(v / 4) / 4,
        p = 0.004;
      b.pane(f, gx, gy, z + 0.01, gw, gh, lit, lit ? pick(b.r, WARM) : [0.8 + b.r() * 0.4, 1, 1], [
        u + p,
        t + p,
        u + 0.25 - p,
        t + p,
        u + 0.25 - p,
        t + 0.25 - p,
        u + p,
        t + 0.25 - p,
      ]);
    };
    const bar = (bx: number, by: number, bw: number, bh: number, t = fr): void =>
      b.box(f, 'enamel', bx, by, z + 0.045, bw, bh, 0.06, { tint: t, skip: 'k' });
    const frameR = (vs: number[], hs: number[], k = 0.06): void => {
      bar(cx, y0 + k / 2, q.w, k);
      bar(cx, y1 - k / 2, q.w, k);
      bar(x0 + k / 2, cy, k, q.h);
      bar(x1 - k / 2, cy, k, q.h);
      for (const v of vs) bar(x0 + q.w * v, cy, k, q.h);
      for (const v of hs) bar(cx, y0 + q.h * v, q.w, k);
    };
    const sill = (): void => b.box(f, 'metal', cx, y0 - 0.03, 0.05, q.w + 0.14, 0.035, 0.2, { tint: [0.42, 0.43, 0.44], skip: 'k' });
    switch (q.k) {
      case 'win':
      case 'win3':
      case 'old': {
        glass(cx, cy, q.w, q.h);
        frameR(
          q.k === 'win3' ? [0.33, 0.67] : q.k === 'old' ? [0.5] : [0.62],
          q.k === 'old' ? [0.7] : q.w > 1 && q.k === 'win' ? [] : [0.72],
        );
        if (q.k === 'win') b.box(f, 'enamel', x0 + q.w * 0.81, y0 + q.h * 0.72, z + 0.05, q.w * 0.36, 0.045, 0.05, { tint: fr, skip: 'k' });
        sill();
        if (o.ped) {
          b.box(f, mat, cx, y1 + 0.12, 0.08, q.w + 0.34, 0.1, 0.18, { tint: mul(T, 1.12) });
          for (const s of [-1, 1])
            b.box(f, mat, cx + (s * (q.w + 0.18)) / 2, cy, 0.035, 0.12, q.h + 0.1, 0.08, { tint: mul(T, 1.1), skip: 'k' });
          if (q.k === 'old' && q.y > 4 && q.y < 9)
            b.prism(
              f,
              mat,
              [
                [cx - q.w / 2 - 0.2, y1 + 0.17],
                [cx + q.w / 2 + 0.2, y1 + 0.17],
                [cx, y1 + 0.55],
              ],
              0,
              0.16,
              { tint: mul(T, 1.12) },
            );
        }
        break;
      }
      case 'tall':
        glass(cx, cy, q.w, q.h);
        frameR([0.5], [0.25, 0.5, 0.75], 0.07);
        sill();
        break;
      case 'ribbon': {
        const n = Math.round(q.w / 1.3);
        for (let i = 0; i < n; i++) glass(x0 + (q.w * (i + 0.5)) / n, cy, q.w / n, q.h);
        frameR(
          Array.from({ length: n - 1 }, (_, i) => (i + 1) / n),
          [0.66],
          0.05,
        );
        sill();
        break;
      }
      case 'stair':
        glass(cx, cy, q.w, q.h);
        frameR([0.33, 0.67], [0.33, 0.67], 0.05);
        sill();
        break;
      case 'factory': {
        const nx = Math.max(2, Math.round(q.w / 0.6)),
          ny = Math.max(2, Math.round(q.h / 0.6));
        for (let j = 0; j < Math.max(1, Math.round(q.h / 2)); j++) {
          const n = Math.max(1, Math.round(q.h / 2));
          glass(cx, y0 + (q.h * (j + 0.5)) / n, q.w, q.h / n);
        }
        frameR(
          Array.from({ length: nx - 1 }, (_, i) => (i + 1) / nx),
          Array.from({ length: ny - 1 }, (_, i) => (i + 1) / ny),
          0.035,
        );
        sill();
        break;
      }
      case 'shop': {
        const n = Math.max(1, Math.round(q.w / 1.8));
        for (let i = 0; i < n; i++) glass(x0 + (q.w * (i + 0.5)) / n, cy, q.w / n, q.h);
        frameR(
          Array.from({ length: n - 1 }, (_, i) => (i + 1) / n),
          [0.82],
          0.07,
        );
        break;
      }
      case 'balc': {
        glass(cx, cy + 0.2, q.w, q.h - 0.4);
        b.box(f, 'enamel', cx, y0 + 0.2, z + 0.03, q.w, 0.4, 0.04, { tint: mul(fr, 0.8), skip: 'k' });
        frameR([0.34, 0.67], []);
        balcony(b, f, cx, y0 - 0.12, Math.max(2.5, q.w + 0.9), o);
        break;
      }
      case 'door':
        b.box(f, 'wood', cx, cy, z + 0.04, q.w, q.h, 0.07, {
          tint: pick(b.r, [
            [0.42, 0.3, 0.22],
            [0.25, 0.33, 0.3],
            [0.36, 0.2, 0.16],
            [0.3, 0.33, 0.38],
          ] as RGB[]),
          skip: 'k',
        });
        b.box(f, 'flat', cx, cy, z + 0.08, 0.02, q.h, 0.01, { tint: [0.03, 0.03, 0.03], skip: 'k' });
        b.cyl(f, 'chrome', cx + 0.12, y0 + 1.02, z + 0.12, 0.018, 0.018, 0.2, 6, [0.5, 0.5, 0.48]);
        break;
      case 'gate':
        b.box(f, 'mpaint', cx, cy, z + 0.04, q.w, q.h, 0.08, { tint: [0.5, 0.62, 0.58], skip: 'k' });
        for (let i = 1; i < 6; i++)
          b.box(f, 'mpaint', x0 + (q.w * i) / 6, cy, z + 0.1, 0.07, q.h, 0.05, { tint: [0.42, 0.52, 0.48], skip: 'k' });
        for (const v of [0.12, 0.5, 0.88])
          b.box(f, 'mpaint', cx, y0 + q.h * v, z + 0.11, q.w, 0.09, 0.05, { tint: [0.42, 0.52, 0.48], skip: 'k' });
        break;
      case 'vent':
        b.box(f, 'rust', cx, cy, z + 0.03, q.w, q.h, 0.03, { tint: [0.5, 0.5, 0.5], skip: 'k' });
        for (let i = 1; i < 6; i++) b.box(f, 'flat', cx, y0 + (q.h * i) / 6, z + 0.06, q.w, 0.03, 0.05, { tint: [0.1, 0.1, 0.1], rx: 0.5 });
        break;
    }
  }
}
const WARM: RGB[] = [
  [1, 0.78, 0.46],
  [1, 0.7, 0.36],
  [1, 0.85, 0.6],
  [0.95, 0.72, 0.42],
  [1, 0.62, 0.32],
  [0.82, 0.92, 0.78],
];
function balcony(b: WorldBuilder, f: Frame, x: number, y: number, w: number, o: WallOpt): void {
  const t = o.balcTint ?? [0.5, 0.62, 0.62],
    m = o.balcMat ?? 'corr',
    d = 0.92;
  b.box(f, 'concrete', x, y, d / 2, w, 0.14, d, { tint: [0.7, 0.7, 0.68], skip: 'k' });
  b.box(f, m, x, y + 0.55, d - 0.03, w, 0.78, 0.045, { tint: t });
  for (const s of [-1, 1]) b.box(f, m, x + (s * w) / 2 - s * 0.02, y + 0.55, d / 2, 0.04, 0.78, d - 0.08, { tint: t });
  b.box(f, 'metal', x, y + 1.02, d - 0.03, w + 0.04, 0.045, 0.05, { tint: [0.35, 0.36, 0.37] });
  for (let i = 0; i <= 3; i++)
    b.box(f, 'metal', x - w / 2 + 0.03 + ((w - 0.06) * i) / 3, y + 0.55, d - 0.03, 0.04, 0.95, 0.06, { tint: [0.35, 0.36, 0.37] });
  const k = b.r();
  if (k < 0.15) b.box(f, 'woodG', x + w * 0.3, y + 0.75, d * 0.5, 0.5, 1.3, 0.35, { tint: [0.6, 0.5, 0.4] });
  else if (k < 0.27) {
    for (const s of [0, 0.12]) b.box(f, 'wood', x - w * 0.35 + s, y + 1.15, 0.25, 0.08, 2.1, 0.02, { rz: 0.07, tint: [0.7, 0.3, 0.2] });
  } else if (k < 0.4) {
    b.tube(
      f,
      'flat',
      [
        [x - w / 2, y + 1.9, d - 0.1],
        [x + w / 2, y + 1.88, d - 0.1],
      ],
      0.008,
      4,
      [0.3, 0.3, 0.3],
    );
    for (let i = 0; i < 3; i++)
      b.box(f, 'cloth', x - w * 0.3 + i * 0.6, y + 1.58, d - 0.1, 0.42, 0.6, 0.012, {
        tint: pick(b.r, [
          [0.8, 0.8, 0.78],
          [0.5, 0.55, 0.65],
          [0.6, 0.3, 0.28],
        ] as RGB[]),
      });
  }
}
/** Gesimsband rund ums Haus. Vier Leisten statt einer Platte: Eine Platte laege auch quer in jedem Treppenhaus. */
export function band(b: WorldBuilder, f: Frame, w: number, d: number, y: number, h: number, out: number, mat: Mat, tint: RGB): void {
  const t = out + 0.1;
  for (const s of [-1, 1]) {
    b.box(f, mat, 0, y, s * (d / 2 + out - t / 2), w + 2 * out, h, t, { tint, skip: s > 0 ? 'k' : 'f' });
    b.box(f, mat, s * (w / 2 + out - t / 2), y, 0, t, h, d - 0.2, { tint, skip: s > 0 ? 'lfk' : 'rfk' });
  }
}
export function cornice(b: WorldBuilder, f: Frame, w: number, d: number, y: number, mat: Mat, tint: RGB, k = 1): void {
  const s: [number, number][] = [
    [0.1, 0.14],
    [0.22, 0.12],
    [0.36, 0.16],
    [0.46, 0.1],
  ];
  let h = y;
  for (const [e, t] of s) {
    b.box(f, mat, 0, h + (t * k) / 2, 0, w + 2 * e * k, t * k, d + 2 * e * k, { tint: mul(tint, 1.05) });
    h += t * k;
  }
}
function roofTop(
  b: WorldBuilder,
  f: Frame,
  w: number,
  d: number,
  h: number,
  o: { antennas?: number; parapet?: number; mat?: Mat; over?: number },
): void {
  const p = o.parapet ?? 0.35,
    e = o.over ?? 0.12;
  b.quad(f, 'roof', [-w / 2, h, d / 2], [w / 2, h, d / 2], [w / 2, h, -d / 2], [-w / 2, h, -d / 2]);
  for (const [x, z, a, c] of [
    [0, d / 2 + e / 2 - 0.1, w + 2 * e, 0.3],
    [0, -d / 2 - e / 2 + 0.1, w + 2 * e, 0.3],
    [w / 2 + e / 2 - 0.1, 0, 0.3, d],
    [-w / 2 - e / 2 + 0.1, 0, 0.3, d],
  ])
    b.box(f, o.mat ?? 'concrete', x, h + p / 2 - 0.05, z, a, p + 0.1, c, { tint: [0.62, 0.62, 0.6] });
  for (let i = 0; i < Math.round(w / 14); i++) {
    const x = -w / 2 + 6 + i * 14 + b.r() * 3;
    const z = (b.r() - 0.5) * d * 0.4;
    b.box(f, 'brickR', x, h + 0.7, z, 0.9, 1.4, 0.6);
    b.box(f, 'concrete', x, h + 1.45, z, 1.1, 0.1, 0.8);
  }
  for (let i = 0; i < (o.antennas ?? 2); i++) {
    const x = (b.r() - 0.5) * w * 0.9,
      z = (b.r() - 0.5) * d * 0.5,
      a = 2 + b.r() * 2.2;
    b.box(f, 'flat', x, h + a / 2, z, 0.035, a, 0.035, { tint: [0.08, 0.08, 0.09] });
    for (let j = 0; j < 4; j++)
      b.box(f, 'flat', x, h + a - 0.1 - j * 0.22, z, 0.9 - j * 0.12, 0.02, 0.02, { tint: [0.08, 0.08, 0.09], ry: 0.6 });
  }
}
export function downpipe(b: WorldBuilder, f: Frame, x: number, z: number, h: number): void {
  b.tube(
    f,
    'metal',
    [
      [x, 0.35, z + 0.3],
      [x, 0.5, z + 0.1],
      [x, h - 0.3, z + 0.1],
      [x, h, z + 0.35],
    ],
    0.055,
    6,
    [0.5, 0.52, 0.52],
  );
}
/** Hauseingang mit Vordach, Stufe, Nummernschild, Lampe und Bank. */
export function porch(b: WorldBuilder, f: Frame, num: number, style = 0, light = true): void {
  if (style === 0) {
    b.box(f, 'concrete', 0, 2.62, 0.75, 2.7, 0.16, 1.55, { tint: [0.72, 0.72, 0.7] });
    for (const s of [-1, 1]) {
      b.cyl(f, 'metal', s * 1.22, 0, 1.4, 0.045, 0.045, 2.55, 7, [0.3, 0.35, 0.36]);
      b.solid(f, s * 1.22, 1.4, 0.1, 0.1, 0, 2.5, { see: true });
    }
  } else if (style === 1) {
    b.box(f, 'brickR', -1.35, 1.3, 0.7, 0.25, 2.6, 1.4);
    b.solid(f, -1.35, 0.7, 0.25, 1.4, 0, 2.6);
    b.box(f, 'concrete', 0.1, 2.68, 0.75, 3.1, 0.16, 1.6, { tint: [0.7, 0.7, 0.68] });
  } else {
    for (const s of [-1, 1]) {
      b.box(f, 'stone', s * 1.05, 1.45, 0.14, 0.42, 2.9, 0.28, { tint: [0.9, 0.86, 0.78] });
    }
    b.box(f, 'stone', 0, 3.0, 0.22, 2.9, 0.26, 0.5, { tint: [0.95, 0.9, 0.82] });
    b.prism(
      f,
      'stone',
      [
        [-1.35, 3.13],
        [1.35, 3.13],
        [0, 3.85],
      ],
      0,
      0.3,
      { tint: [0.92, 0.88, 0.8] },
    );
  }
  b.box(f, 'concrete', 0, 0.02, 0.8, 2.5, 0.14, 1.5, { tint: [0.6, 0.6, 0.58] });
  b.walk(f, 0, 0.8, 2.5, 1.55, 0.09, 0.09, 'concrete');
  b.sign(f, `ПОДЪЕЗД ${num}`, 'plate', -1.0, 2.05, 0.02 + (style === 2 ? 0.28 : 0), 0.5, 0.18);
  const lz = style === 2 ? 0.5 : 0.3;
  b.lathe(
    f,
    'glow',
    0,
    lz,
    [
      [0.001, -0.08],
      [0.07, -0.05],
      [0.075, 0.02],
      [0.05, 0.07],
    ],
    8,
    light ? [1, 0.72, 0.4] : [0.05, 0.05, 0.05],
    0,
    6.2832,
    2.45,
  );
  b.box(f, 'metal', 0, 2.52, lz - 0.1, 0.1, 0.06, 0.25, { tint: [0.2, 0.2, 0.2] });
  if (light) b.lamp(f, 0, 2.3, lz + 0.35, [1, 0.68, 0.36], 9, 11);
}
export interface Entry {
  bay: number;
  num: number;
  stair?: boolean;
  dado?: RGB;
  flats?: number;
  porch?: number;
  light?: boolean;
  locker?: boolean;
  name?: string;
  /** Seit 0.16 begehbar, vorher nur gemalte Tuer */ since16?: boolean;
}
export interface BlockOpt {
  len: number;
  d?: number;
  floors?: number;
  style?: 'panel' | 'brickW' | 'brickR' | 'plaster' | 'stalin' | 'old' | 'constr' | 'brezh';
  tint?: RGB;
  entries?: Entry[];
  lit?: number;
  shop?: { bays: [number, number]; name: string };
  balc?: boolean;
  balcTint?: RGB;
  label?: string;
  back?: boolean;
  antennas?: number;
  seed?: number;
}
export interface BlockInfo {
  f: Frame;
  w: number;
  d: number;
  h: number;
  zones: Map<number, number>;
  doors: Map<number, Frame>;
  front: (x: number, z?: number) => Frame;
  back: (x: number, z?: number) => Frame;
  side: (s: 1 | -1) => Frame;
}

/** Wie viel Haus links und rechts des Treppenhauses zu Wohnungen wird. Fest aus den Massen des Hauses, ohne Zufallszahl. */
function lot(
  b: WorldBuilder,
  f: Frame,
  o: { st: string; w: number; d: number; n: number; bayW: number; bx: number; no: number; k: number },
): Lot {
  const cfg = b.lotCfg[b.lots.length + o.k] ?? {},
    want = [9.6, 8.7, 10.4, 9.2][Math.abs(Math.round(f.x * 3 + f.z * 7 + o.k)) % 4],
    // Reste unter anderthalb Metern bis zur Hausecke nimmt die Wohnung mit
    wide = (room: number, w: number): number => (room < 4.9 ? 0 : room < w + 1.5 ? Math.min(room, 11.4) : w),
    right = wide(o.w / 2 - o.bx - 1.75, want),
    left = wide(o.bx - 1.75 + o.w / 2, want + (o.k % 2 ? -0.6 : 0.7));
  const q: Lot = {
    f,
    bx: o.bx,
    w: o.w,
    d: o.d,
    zone: 0,
    no: o.no,
    st: o.st,
    bay0: -o.w / 2 + o.bayW / 2,
    bayW: o.bayW,
    bays: o.n,
    r: cfg.no === 'r' ? 0 : right,
    // Hinter dem Treppenhaus muss ein Flur Platz haben
    l: cfg.no === 'l' || o.d < 9.9 ? 0 : left,
    out: [],
    cfg,
  };
  // Offenes Fenster: die erste moegliche Achse, hinter der in einem der Grundrisse ein Zimmer liegt
  for (const side of ['r', 'l'] as const) {
    if (!q[side]) continue;
    const P = plansFor(side, q);
    for (const a of cfg[side] ?? []) {
      const h = { u: uOf(q, side, Number(a.slice(1))), back: a[0] === 'b' };
      if (!P.some((p) => p.rooms.some((k) => opensAt(k, h, q.d - 0.6)))) continue;
      q.out.push({ side, face: h.back ? 'back' : 'front', bay: Number(a.slice(1)) });
      break;
    }
  }
  return q;
}

/** Mehrfamilienhaus. (x,z) = Mitte, Front zeigt nach lokal +z. */
export function block(b: WorldBuilder, x: number, z: number, yaw: number, o: BlockOpt): BlockInfo {
  const st = o.style ?? 'panel',
    bayW = { panel: 3.2, brickW: 3.2, brickR: 3.2, plaster: 3.2, stalin: 3.6, old: 2.7, constr: 3.4, brezh: 3.3 }[st],
    n = Math.max(3, Math.round(o.len / bayW)),
    w = n * bayW,
    d = o.d ?? (st === 'old' ? 12 : st === 'stalin' ? 14 : 12),
    fh = { panel: 2.8, brickW: 2.8, brickR: 2.8, plaster: 2.9, stalin: 3.4, old: 3.5, constr: 3.1, brezh: 2.8 }[st],
    floors = o.floors ?? (st === 'brezh' ? 9 : 5),
    base = st === 'stalin' || st === 'old' ? 0.9 : 0.75,
    h = base + floors * fh + (st === 'brezh' ? 1.2 : 0.4);
  const f = b.frame(x, z, yaw),
    mat: Mat = {
      panel: 'panel',
      brickW: 'brickW',
      brickR: 'brickR',
      plaster: 'plaster',
      stalin: 'plasterY',
      old: 'plasterY',
      constr: 'plaster2',
      brezh: 'panel',
    }[st] as Mat,
    T: RGB = o.tint ?? [1, 1, 1],
    ent = o.entries ?? [],
    zones = new Map<number, number>(),
    doors = new Map<number, Frame>();
  b.flatten(f, 0, 0, w + 1.5, d + 1.5);
  const bx = (i: number): number => -w / 2 + (i + 0.5) * bayW,
    F = f.sub(0, 0, d / 2),
    K = f.sub(0, 0, -d / 2, Math.PI);
  const WO: WallOpt = {
    tint: T,
    lit: o.lit ?? 0.17,
    plinthMat: st === 'stalin' ? 'graniteW' : 'rough',
    plinth: base,
    seams: st === 'panel' || st === 'brezh' ? [bayW, fh] : undefined,
    balcTint: o.balcTint,
    balcMat: st === 'stalin' ? 'plaster2' : st === 'brezh' ? 'concrete' : 'corr',
    ped: st === 'stalin' || st === 'old',
    frame: st === 'old' ? [0.42, 0.34, 0.26] : undefined,
  };
  const lots = ent
      .filter((e) => e.stair !== false)
      .map((e, k): Lot => lot(b, f, { st, w, d, n, bayW, bx: bx(e.bay), no: e.flats ?? e.num * 4 - 3, k })),
    // Oeffnungen der Wohnungen in der Fassade: offenes Fenster unten, Balkontuer hinten im ersten Stock
    holed = (back: boolean, i: number, k: number, was: Opening): Opening => {
      const X = was.x;
      for (const L of lots) {
        const e = Math.round((L.bx - bx(0)) / bayW);
        if (k === 0 && L.out.some((q) => (q.face === 'back') === back && q.bay === i))
          return { x: X, y: STOREY[0] + PANE.sill, w: PANE.w, h: PANE.h, k: 'arch', was };
        // Die Stahltreppe laeuft an der Wand entlang: dort haengen keine Balkone
        if (back && k === 1 && L.cfg.link && L.cfg.steps && was.k === 'balc' && (i - e) * (L.cfg.steps === 'r' ? 1 : -1) > 1)
          return { x: X, y: was.y + 0.75, w: 1.35, h: 1.45, k: 'win', lit: false, was };
        if (back && k === 1 && L.cfg.link && Math.abs(i - e) <= 1)
          return i === e
            ? was.k === 'balc'
              ? { x: X, y: was.y + 0.75, w: 1.35, h: 1.45, k: 'win', lit: false, was }
              : was
            : { x: X, y: STOREY[1], w: GLASSDOOR.w, h: GLASSDOOR.h, k: 'arch', was };
        // Neben dem Laubengang bleibt kein Platz fuer einen eigenen Balkon
        if (back && k === 1 && L.cfg.link && Math.abs(i - e) === 2 && was.k === 'balc')
          return { x: X, y: was.y + 0.75, w: 1.35, h: 1.45, k: 'win', lit: false, was };
      }
      return was;
    };
  const mk = (back: boolean): Opening[] => {
    const q: Opening[] = [];
    for (let i = 0; i < n; i++) {
      const e = back ? undefined : ent.find((k) => k.bay === i),
        shop = !back && o.shop && i >= o.shop.bays[0] && i <= o.shop.bays[1];
      for (let k = 0; k < floors; k++) {
        const y = base + k * fh + 0.85,
          X = back ? -bx(i) : bx(i);
        if (e) {
          if (k === 0) {
            const o0: Opening = { x: X, y: 0.04, w: 1.36, h: 2.2, k: e.stair === false ? 'door' : 'hole' };
            q.push(e.since16 ? { ...o0, was: { ...o0, k: 'door' } } : o0);
          }
          if (k > 0)
            q.push({
              x: X + (e.stair === false || e.since16 ? 0 : 0.42),
              y: base + k * fh - 0.55,
              w: 1.6,
              h: 1.5,
              k: 'stair',
              lit: e.light !== false && b.r() < 0.75,
            });
          continue;
        }
        if (shop && k === 0) {
          q.push({ x: X, y: 0.75, w: bayW - 0.5, h: 2.0, k: 'shop', lit: b.r() < 0.5 });
          continue;
        }
        if (st === 'constr') {
          if (i % 4 === 1 && k >= 0) q.push({ x: X + bayW, y, w: bayW * 2.6, h: 1.5, k: 'ribbon' });
          else if (i % 4 === 0) q.push({ x: X, y: y, w: 1.1, h: 1.5, k: 'win' });
          continue;
        }
        if (st === 'old') {
          q.push({ x: X, y: y - 0.1, w: 1.15, h: k === 0 ? 1.9 : 2.15, k: 'old' });
          continue;
        }
        if (st === 'stalin') {
          const bal = o.balc !== false && !back && k > 0 && k < floors - 1 && i % 5 === 2;
          q.push(bal ? { x: X, y: base + k * fh + 0.12, w: 1.5, h: 2.35, k: 'balc' } : { x: X, y, w: 1.45, h: 1.85, k: 'win3' });
          continue;
        }
        const near = !back && ent.some((k2) => Math.abs(k2.bay - i) === 1),
          bal = o.balc !== false && k > 0 && !near && (st === 'brezh' ? (i + (back ? 1 : 0)) % 2 === 0 : (i + (back ? 0 : 1)) % 3 !== 0);
        q.push(
          bal
            ? { x: X, y: base + k * fh + 0.12, w: 1.9, h: 2.25, k: 'balc' }
            : { x: X, y, w: i % 2 ? 1.75 : 1.35, h: 1.45, k: i % 2 ? 'win3' : 'win' },
        );
      }
    }
    return q;
  };
  /** Achsen und Geschosse stehen in fester Reihenfolge; ersetzt wird nach Lage, gezogen wie bisher */
  const swap = (back: boolean, q: Opening[]): Opening[] =>
    lots.length
      ? q.map((o1) => {
          const i = Math.round(((back ? -o1.x : o1.x) - bx(0)) / bayW),
            k = Math.max(0, Math.round((o1.y - base - (o1.k === 'balc' ? 0.12 : 0.85)) / fh));
          return o1.k === 'hole' || o1.k === 'stair' || o1.k === 'door' || o1.k === 'shop' ? o1 : holed(back, i, k, o1);
        })
      : q;
  const front = swap(false, mk(false));
  wall(b, F, w, h, mat, front, WO);
  wall(b, K, w, h, mat, swap(true, mk(true)), WO);
  for (const s of [1, -1] as const) {
    const S = f.sub((s * w) / 2, 0, 0, (s * Math.PI) / 2),
      ops: Opening[] = [];
    if (st !== 'old')
      for (let k = 0; k < floors; k++) ops.push({ x: st === 'constr' ? 0 : -1.4, y: base + k * fh + 0.9, w: 0.95, h: 1.4, k: 'win' });
    wall(b, S, d, h, st === 'panel' || st === 'brezh' ? 'panel' : mat, ops, {
      ...WO,
      seams: st === 'panel' || st === 'brezh' ? [d / 2, fh] : undefined,
      ped: false,
    });
  }
  if (st === 'stalin') {
    band(b, f, w, d, base + fh + 0.02, 0.22, 0.12, 'stone', [1, 0.95, 0.86]);
    cornice(b, f, w, d, h - 0.1, 'plaster2', [0.95, 0.9, 0.8], 1.3);
    for (let i = 0; i <= n; i += 5)
      b.box(F, 'plaster2', -w / 2 + i * bayW, h / 2 + 1.8, 0.07, 0.55, h - 4.4, 0.16, { tint: [0.98, 0.93, 0.84], skip: 'k' });
    // Putzfugen: nur auf der Wand, vor Fenstern, Tueren und Laeden setzen sie aus
    for (let y = 0.95; y < fh + base - 0.2; y += 0.48) {
      const cut = front
        .filter((q) => y > q.y - 0.12 && y < q.y + q.h + 0.12)
        .map((q) => [q.x - q.w / 2 - 0.14, q.x + q.w / 2 + 0.14])
        .sort((p, q) => p[0] - q[0]);
      let x = -w / 2;
      for (const [p, q] of [...cut, [w / 2, w / 2]]) {
        if (p - x > 0.1) b.box(F, 'flat', (x + p) / 2, y, 0.004, p - x, 0.04, 0.01, { tint: mul(T, 0.2), skip: 'kltrb' });
        x = Math.max(x, q);
      }
    }
  }
  if (st === 'old') {
    band(b, f, w, d, base + fh + 0.05, 0.2, 0.15, 'plaster2', mul(T, 1.1));
    cornice(b, f, w, d, h - 0.1, 'plaster2', mul(T, 1.05), 1.2);
  }
  if (st === 'constr') {
    b.box(f, 'plaster2', 0, h + 0.1, 0, w + 0.5, 0.25, d + 0.5, { tint: mul(T, 0.95) });
    const cx = w / 2,
      R = 3.4;
    b.lathe(
      f,
      'plaster2',
      cx,
      d / 2 - R + 0.6,
      [
        [R, 0],
        [R, h + 2.2],
        [R - 0.2, h + 2.2],
      ],
      20,
      T,
      0,
      Math.PI,
      0,
    );
    b.lathe(
      f,
      'plaster2',
      cx,
      d / 2 - R + 0.6,
      [
        [R, h + 2.2],
        [0.01, h + 2.25],
      ],
      20,
      [0.6, 0.6, 0.6],
      0,
      Math.PI,
      0,
    );
    for (let k = 0; k < 5; k++) {
      const a = 0.35 + k * 0.6;
      for (let q = 0; q < floors; q++) {
        const g = f.sub(cx + Math.sin(a) * (R + 0.01), 0, d / 2 - R + 0.6 + Math.cos(a) * (R + 0.01), a);
        b.box(g, b.r() < 0.5 ? 'winLit' : 'winDark', 0, base + q * fh + 1.6, 0.01, 1.2, 2.2, 0.03, {
          tint: [1, 0.8, 0.5],
          skip: 'k',
          uv: 6,
        });
        b.box(g, 'enamel', 0, base + q * fh + 1.6, 0.03, 0.06, 2.2, 0.05, { tint: WHITE });
        b.box(g, 'enamel', 0, base + q * fh + 1.6, 0.03, 1.2, 0.06, 0.05, { tint: WHITE });
      }
    }
    b.solid(f, cx + 1.5, d / 2 - R + 0.6, 3.6, 5.6, -1, h);
  }
  if (st === 'brezh') {
    b.box(f, 'concrete', 0, h - 0.5, 0, w + 0.3, 1.0, d + 0.3, { tint: [0.6, 0.62, 0.64] });
    b.box(f, 'brickW', w * 0.2, h + 1.3, 0, 5, 2.6, 4, { tint: [0.7, 0.7, 0.7] });
  }
  roofTop(b, f, w, d, h + (st === 'stalin' || st === 'old' ? 0.55 : 0), {
    antennas: o.antennas ?? Math.round(w / 14),
    mat: st === 'panel' ? 'concrete' : mat,
    parapet: st === 'stalin' ? 0.9 : 0.35,
    over: st === 'stalin' ? 0 : 0.2,
  });
  // Ganz an der Hausecke, sonst liefe das Rohr vor dem aeussersten Fenster herunter
  for (const s of [-1, 1]) downpipe(b, F, s * (w / 2 - 0.12), 0, h);
  // Kollision: massiver Koerper mit ausgesparten Treppenhaeusern
  const cuts = ent
    .filter((e) => e.stair !== false)
    .map((e) => ({ a: bx(e.bay) - 1.75, c: bx(e.bay) + 1.75 }))
    .sort((p, q) => p.a - q.a);
  const lo = STOREY[0] - 0.2,
    hi = 6.7,
    mass = (a: number, c: number, y0: number, y1: number): void => {
      if (c - a > 0.001) b.solid(f, (a + c) / 2, 0, c - a, d, y0, y1);
    };
  let X = -w / 2;
  for (const c of cuts) {
    const L = lots.find((q) => Math.abs(q.bx - (c.a + c.c) / 2) < 0.01)!,
      a = c.a - L.l,
      e = c.c + L.r;
    mass(X, a, -1, h);
    // Neben und hinter dem Treppenhaus liegen in den beiden begehbaren Geschossen die Wohnungen (homes.ts setzt ihre Mauern)
    for (const [p, q] of [
      [a, c.a],
      [c.c, e],
    ]) {
      mass(p, q, -1, lo);
      mass(p, q, hi, h);
    }
    b.solid(f, L.bx, -3.91, 3.5, d - 7.82, -1, L.l ? lo : h);
    b.solid(f, L.bx, 0, 3.5, d, hi, h);
    X = e;
  }
  mass(X, w / 2, -1, h);
  b.lots.push(...lots);
  for (const e of ent) {
    const g = f.sub(bx(e.bay), 0, d / 2);
    doors.set(e.num, g);
    porch(b, g, e.num, e.porch ?? (st === 'stalin' || st === 'old' ? 2 : st === 'brickR' ? 1 : 0), e.light !== false);
    const L = lots.find((q) => Math.abs(q.bx - bx(e.bay)) < 0.01);
    if (!L || e.stair === false) continue;
    L.zone = stairwell(b, g, {
      num: e.num,
      dado: e.dado,
      flats: e.flats,
      locker: e.locker,
      name: e.name,
      homes: { r: L.r > 0, l: L.l > 0 },
    });
    zones.set(e.num, L.zone);
  }
  if (o.shop) {
    const a = bx(o.shop.bays[0]) - bayW / 2,
      c = bx(o.shop.bays[1]) + bayW / 2;
    b.box(F, 'concrete', (a + c) / 2, 3.0, 0.45, c - a, 0.14, 0.95, { tint: [0.65, 0.65, 0.63] });
    b.sign(F, o.shop.name, 'neon', (a + c) / 2, 3.42, 0.5, Math.min(c - a, o.shop.name.length * 0.62), 0.7);
    b.lamp(F, (a + c) / 2, 2.6, 1.6, [1, 0.78, 0.5], 9, 11);
  }
  b.roofMask(f, 0, 0, w, d, h);
  b.mapRect('building', f, 0, 0, w, d);
  if (o.label) b.label(o.label, x, z, 10, -yaw);
  return {
    f,
    w,
    d,
    h,
    zones,
    doors,
    front: (lx, lz = 0) => F.sub(lx, 0, lz),
    back: (lx, lz = 0) => K.sub(-lx, 0, lz),
    side: (s) => f.sub((s * w) / 2, 0, 0, (s * Math.PI) / 2),
  };
}

export interface HallOpt {
  w: number;
  d: number;
  h: number;
  mat: Mat;
  tint?: RGB;
  roof?: 'flat' | 'gable' | 'saw' | 'barrel';
  roofMat?: Mat;
  front?: Opening[];
  back?: Opening[];
  left?: Opening[];
  right?: Opening[];
  rooms?: Room[];
  gaps?: Gap[];
  plan?: PlanOpt;
  name: string;
  lit?: number;
  label?: string;
  kind?: 'building' | 'culture';
  plinth?: number;
  plinthMat?: Mat;
  ped?: boolean;
  frame?: RGB;
  noFlat?: boolean;
}
export interface HallInfo {
  f: Frame;
  zone: number;
  h: number;
  F: Frame;
  B: Frame;
  L: Frame;
  R: Frame;
}
/** Einzelgebaeude mit frei definierten Oeffnungen und begehbarem Grundriss (lokale Koordinaten, +z = Front). */
export function hall(b: WorldBuilder, x: number, z: number, yaw: number, o: HallOpt): HallInfo {
  const f = b.frame(x, z, yaw),
    { w, d, h } = o,
    F = f.sub(0, 0, d / 2),
    B = f.sub(0, 0, -d / 2, Math.PI),
    R = f.sub(w / 2, 0, 0, Math.PI / 2),
    L = f.sub(-w / 2, 0, 0, -Math.PI / 2),
    W: WallOpt = {
      tint: o.tint,
      lit: o.lit ?? 0.3,
      plinth: o.plinth ?? 0.55,
      plinthMat: o.plinthMat ?? 'rough',
      ped: o.ped,
      frame: o.frame,
    };
  if (!o.noFlat) b.flatten(f, 0, 0, w + 2, d + 2);
  wall(b, F, w, h, o.mat, o.front ?? [], W);
  wall(b, B, w, h, o.mat, o.back ?? [], W);
  wall(b, R, d, h, o.mat, o.right ?? [], W);
  wall(b, L, d, h, o.mat, o.left ?? [], W);
  const rm = o.roofMat ?? 'corr';
  let top = h;
  if (o.roof === 'gable') {
    const k = w * 0.24,
      e = 0.45;
    top = h + k;
    for (const s of [-1, 1]) {
      const a = Math.atan2(k, w / 2),
        l = Math.hypot(k, w / 2) + e;
      b.box(f, rm, (s * (w / 2 + e * Math.cos(a))) / 2, h + k / 2 - (e * Math.sin(a)) / 2 + 0.05, 0, l, 0.1, d + 2 * e, {
        rz: -s * a,
        tint: [0.6, 0.6, 0.62],
      });
    }
    for (const G of [F, B])
      b.prism(
        G,
        o.mat,
        [
          [-w / 2, h],
          [w / 2, h],
          [0, h + k],
        ],
        -0.05,
        0,
        { tint: o.tint },
      );
  } else if (o.roof === 'saw') {
    const n = Math.max(2, Math.round(d / 7)),
      s = d / n;
    for (let i = 0; i < n; i++) {
      const z0 = -d / 2 + i * s;
      b.quad(f, rm, [-w / 2, h, z0 + s], [w / 2, h, z0 + s], [w / 2, h + 2.4, z0], [-w / 2, h + 2.4, z0], { tint: [0.6, 0.6, 0.62] });
      wall(
        b,
        f.sub(0, h, z0, Math.PI),
        w,
        2.4,
        'concrete',
        Array.from({ length: Math.round(w / 3) }, (_, k) => ({
          x: -w / 2 + (k + 0.5) * (w / Math.round(w / 3)),
          y: 0.45,
          w: w / Math.round(w / 3) - 0.35,
          h: 1.6,
          k: 'factory' as const,
          lit: b.r() < 0.4,
        })),
        { plinth: 0 },
      );
      for (const q of [-1, 1]) {
        const g = f.sub((q * w) / 2, h, 0, (q * Math.PI) / 2),
          a = -q * z0,
          c = -q * (z0 + s);
        b.prism(
          g,
          o.mat,
          [
            [a, 0],
            [c, 0],
            [a, 2.4],
          ],
          -0.05,
          0,
          { tint: o.tint },
        );
      }
    }
    top = h + 2.4;
  } else if (o.roof === 'barrel') {
    const k = 1.8,
      seg = 10,
      pos: [number, number][] = Array.from({ length: seg + 1 }, (_, i) => {
        const a = -1 + (2 * i) / seg;
        return [(a * (w + 0.6)) / 2, h + k * Math.sqrt(1 - a * a * 0.96) - 0.3];
      });
    for (let i = 0; i < seg; i++)
      b.quad(
        f,
        rm,
        [pos[i][0], pos[i][1], d / 2 + 0.3],
        [pos[i + 1][0], pos[i + 1][1], d / 2 + 0.3],
        [pos[i + 1][0], pos[i + 1][1], -d / 2 - 0.3],
        [pos[i][0], pos[i][1], -d / 2 - 0.3],
        { tint: [0.62, 0.62, 0.64] },
      );
    for (const G of [F, B]) b.prism(G, o.mat, [...pos, [w / 2, h], [-w / 2, h]], -0.05, 0, { tint: o.tint, center: [0, h + 0.4] });
    top = h + k;
  } else roofTop(b, f, w, d, h, { antennas: 0, parapet: 0.4, mat: o.mat });
  const zone = o.rooms ? b.room(o.name, f, 0, 0, Math.hypot(w, d) / 2, h) : 0;
  if (o.rooms) {
    floorPlan(b, f, { w, d, solidH: h }, o.rooms, o.gaps ?? [], zone, { dado: DADO.green, ...o.plan });
    for (const r of o.rooms) b.mapRect('room', f, (r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, r.x1 - r.x0, r.z1 - r.z0);
  } else b.solid(f, 0, 0, w, d, -1, h);
  b.roofMask(f, 0, 0, w + 0.4, d + 0.4, h);
  const poly = b.mapPolys.length;
  b.mapRect(o.kind ?? 'building', f, 0, 0, w, d);
  if (o.rooms) {
    const q = b.mapPolys.splice(poly, 1)[0];
    b.mapPolys.splice(poly - o.rooms.length, 0, q);
  }
  if (o.label) b.label(o.label, x, z, 11, -yaw);
  void top;
  return { f, zone, h, F, B, L, R };
}
export const row = (
  n: number,
  w: number,
  y: number,
  ww: number,
  wh: number,
  k: OpKind,
  o: { lit?: boolean; skip?: number[]; off?: number } = {},
): Opening[] =>
  Array.from({ length: n }, (_, i) => ({ x: -w / 2 + ((i + 0.5) * w) / n + (o.off ?? 0), y, w: ww, h: wh, k, lit: o.lit })).filter(
    (_, i) => !o.skip?.includes(i),
  );
/** Saeule mit Entasis, Basis und Kapitell. */
export function column(
  b: WorldBuilder,
  f: Frame,
  x: number,
  z: number,
  y0: number,
  h: number,
  r: number,
  mat: Mat = 'plaster2',
  tint: RGB = [0.98, 0.93, 0.82],
  solid = true,
): void {
  b.box(f, mat, x, y0 + 0.09, z, r * 2.7, 0.18, r * 2.7, { tint });
  b.lathe(
    f,
    mat,
    x,
    z,
    [
      [r * 1.25, 0.18],
      [r * 1.3, 0.28],
      [r * 1.08, 0.38],
      [r, 0.5],
      [r * 1.01, h * 0.35],
      [r * 0.84, h - 0.5],
      [r * 0.95, h - 0.42],
      [r * 1.15, h - 0.25],
      [r * 1.25, h - 0.2],
    ],
    14,
    tint,
    0,
    6.2832,
    y0,
  );
  b.box(f, mat, x, y0 + h - 0.1, z, r * 2.7, 0.2, r * 2.7, { tint });
  if (solid) b.solid(f, x, z, r * 1.9, r * 1.9, y0 - 1, y0 + h);
}
/** Klassischer Portikus mit Freitreppe und Giebel vor einer Frontebene. */
export function portico(
  b: WorldBuilder,
  F: Frame,
  w: number,
  y0: number,
  h: number,
  n: number,
  dep: number,
  o: { mat?: Mat; tint?: RGB; title?: string; emblem?: boolean; steps?: number; titleStyle?: SignStyle } = {},
): void {
  const mat = o.mat ?? 'plaster2',
    t = o.tint ?? [0.98, 0.92, 0.8];
  b.box(F, 'granite', 0, y0 / 2, dep / 2, w + 0.4, y0, dep, { tint: [0.7, 0.7, 0.7], skip: 'k' });
  b.walk(F, 0, dep / 2 - 0.02, w + 0.4, dep + 0.06, y0, y0, 'stone');
  b.solid(F, 0, dep / 2, w + 0.4, dep - 0.04, -1.5, y0 - 0.03, { see: true });
  const st = o.steps ?? Math.max(1, Math.round(y0 / 0.16)),
    run = st * 0.34;
  for (let i = 0; i < st; i++)
    b.box(F, 'granite', 0, (y0 * (i + 0.5)) / st, dep + run - (i + 0.5) * 0.34, w - 0.6, y0 / st, 0.36, {
      tint: [0.75, 0.75, 0.75],
      skip: 'kb',
    });
  for (let i = 0; i < st; i++)
    b.box(F, 'granite', 0, (y0 * i) / st / 2, dep + run - (i + 0.5) * 0.34, w - 0.62, (y0 * i) / st, 0.34, {
      tint: [0.6, 0.6, 0.6],
      skip: 'kbt',
    });
  b.walk(F, 0, dep + run / 2, w - 0.6, run + 0.04, y0, 0, 'stone');
  for (const s of [-1, 1]) {
    b.box(F, 'granite', s * (w / 2 - 0.05), y0 / 2 + 0.1, dep + run / 2, 0.5, y0 + 0.2, run, { tint: [0.62, 0.62, 0.62] });
    b.solid(F, s * (w / 2 - 0.05), dep + run / 2, 0.5, run, -1, y0 + 0.2, { see: true });
  }
  for (let i = 0; i < n; i++) column(b, F, -w / 2 + 0.7 + ((w - 1.4) * i) / (n - 1), dep - 0.6, y0, h, Math.min(0.42, h * 0.065), mat, t);
  b.box(F, mat, 0, y0 + h + 0.45, dep / 2, w + 0.3, 0.9, dep + 0.1, { tint: t });
  b.box(F, mat, 0, y0 + h + 0.98, dep / 2 + 0.1, w + 0.9, 0.18, dep + 0.5, { tint: t });
  b.quad(F, 'plaster2', [-w / 2, y0 + h - 0.01, 0], [w / 2, y0 + h - 0.01, 0], [w / 2, y0 + h - 0.01, dep], [-w / 2, y0 + h - 0.01, dep], {
    tint: [0.55, 0.52, 0.46],
  });
  const g = w * 0.13 + 0.7,
    top = y0 + h + 1.07;
  b.prism(
    F,
    mat,
    [
      [-w / 2 - 0.35, top],
      [w / 2 + 0.35, top],
      [0, top + g],
    ],
    0,
    dep - 0.05,
    { tint: [t[0] * 0.9, t[1] * 0.9, t[2] * 0.9] },
  );
  for (const s of [-1, 1]) {
    const a = Math.atan2(g, w / 2 + 0.35),
      l = Math.hypot(g, w / 2 + 0.35) + 0.3;
    b.box(F, mat, (s * (w / 2 + 0.35)) / 2, top + g / 2 + 0.08, dep / 2 + 0.12, l, 0.2, dep + 0.55, { rz: -s * a, tint: t });
  }
  if (o.title) b.sign(F, o.title, o.titleStyle ?? 'gold', 0, y0 + h + 0.46, dep + 0.07, Math.min(w * 0.85, o.title.length * 0.62), 0.62);
  if (o.emblem !== false) {
    b.sign(F, 'emblem', 'relief', 0, top + g * 0.4, dep - 0.03, g * 0.95, g * 0.95);
  }
  b.roofMask(F, 0, dep / 2, w, dep, y0 + h);
  b.mapRect('stairs', F, 0, dep + run / 2, w, run);
}

/** Haus mit Tordurchfahrt: zwei Baukoerper, darueber durchlaufende Obergeschosse. gap = Mitte der Durchfahrt (lokal x). */
export function archHouse(
  b: WorldBuilder,
  x: number,
  z: number,
  yaw: number,
  o: BlockOpt & { gap: number; gw?: number; gh?: number },
): { l: BlockInfo; r: BlockInfo; mid: Frame } {
  const gw = o.gw ?? 3.6,
    gh = o.gh ?? 3.9,
    f = b.frame(x, z, yaw),
    w1 = o.gap - gw / 2 + o.len / 2,
    w2 = o.len - w1 - gw,
    st = o.style ?? 'old',
    bay = st === 'stalin' ? 3.6 : st === 'old' ? 2.7 : 3.2,
    r1 = Math.max(3, Math.round(w1 / bay)) * bay,
    r2 = Math.max(3, Math.round(w2 / bay)) * bay;
  const mk = (cx: number, len: number, e: Entry[] | undefined): BlockInfo =>
    block(b, f.px(cx, 0), f.pz(cx, 0), yaw, { ...o, len, entries: e, label: undefined });
  const eL = o.entries?.filter((e) => e.num < 10),
    eR = o.entries?.filter((e) => e.num >= 10).map((e) => ({ ...e, num: e.num - 9 }));
  const l = mk(o.gap - gw / 2 - r1 / 2, r1, eL),
    r = mk(o.gap + gw / 2 + r2 / 2, r2, eR),
    d = l.d,
    m = f.sub(o.gap, 0, 0),
    T = o.tint ?? [1, 1, 1],
    mat: Mat = st === 'stalin' || st === 'old' ? 'plasterY' : 'plaster';
  b.flatten(f, o.gap, 0, gw + 1, d + 1.5);
  const fh = st === 'old' ? 3.5 : st === 'stalin' ? 3.4 : 2.8,
    ops: Opening[] = [];
  for (let y = gh + 0.9; y + 2 < l.h; y += fh) ops.push({ x: 0, y, w: 1.3, h: 1.9, k: st === 'old' ? 'old' : 'win3' });
  for (const [q, s] of [
    [d / 2, 0],
    [-d / 2, Math.PI],
  ]) {
    const g = m.sub(0, 0, q, s);
    wall(b, g, gw + 0.04, l.h, mat, [{ x: 0, y: 0, w: gw, h: gh, k: 'arch' }, ...ops], { tint: T, ped: true, lit: 0.2, plinth: 0.01 });
    const n = 9,
      R = gw / 2;
    b.prism(
      g,
      'stone',
      [
        ...Array.from({ length: n }, (_, i): [number, number] => {
          const a = (i / (n - 1)) * Math.PI;
          return [-Math.cos(a) * (R + 0.02), gh - 0.9 + Math.sin(a) * 0.86];
        }),
        [R + 0.02, gh + 0.02],
        [-R - 0.02, gh + 0.02],
      ],
      -0.3,
      0.06,
      { tint: [T[0] * 0.9, T[1] * 0.9, T[2] * 0.9], center: [0, gh - 0.01] },
    );
    b.star(g, 'gold', 0, gh + 0.35, 0.06, 0.2, 0.06, [0.5, 0.4, 0.2]);
  }
  b.quad(m, 'plaster2', [-gw / 2, gh, -d / 2], [gw / 2, gh, -d / 2], [gw / 2, gh, d / 2], [-gw / 2, gh, d / 2], {
    tint: [0.42, 0.4, 0.36],
  });
  b.box(m, 'roof', 0, l.h + 0.7, 0, gw + 0.4, 0.3, d + 0.3, { tint: [0.5, 0.5, 0.52] });
  for (const s of [-1, 1]) b.box(m, 'stone', s * (gw / 2 - 0.05), 0.35, 0, 0.12, 0.7, d, { tint: [0.6, 0.56, 0.5] });
  b.solid(m, 0, 0, gw, d, gh, l.h);
  b.roofMask(m, 0, 0, gw, d, gh);
  b.lathe(
    m,
    'glow',
    0,
    0,
    [
      [0.001, -0.14],
      [0.09, -0.08],
      [0.08, 0.04],
    ],
    8,
    [1, 0.7, 0.38],
    0,
    6.2832,
    gh - 0.3,
  );
  b.lamp(m, 0, gh - 0.55, 0, [1, 0.68, 0.38], 9, 10);
  b.mapRect('stairs', m, 0, 0, gw * 0.7, 0.01);
  if (o.label) b.label(o.label, x, z, 10, -yaw);
  return { l, r, mid: m };
}
