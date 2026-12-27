import { Frame, type WorldBuilder, type P3, mat4 } from './builder';
import { type Mat, type RGB } from './materials';
import { railing, stairsVis } from './kit-interior';
import { pick } from '../engine/math';
import { type Surface } from './collision';

const DK: RGB = [0.12, 0.13, 0.14],
  GR: RGB = [0.36, 0.38, 0.39];
export const AMBER: RGB = [1, 0.66, 0.32],
  COOL: RGB = [0.72, 0.86, 1],
  SODA: RGB = [1, 0.56, 0.2],
  WHITEL: RGB = [1, 0.9, 0.74];
/** Strassenlaterne. kind: 0 Betonmast mit Ausleger, 1 gusseiserner Kandelaber, 2 Tellerlampe am Holzmast. */
export function streetLamp(
  b: WorldBuilder,
  x: number,
  z: number,
  yaw: number,
  o: { kind?: 0 | 1 | 2; color?: RGB; int?: number; range?: number; group?: string; h?: number; on?: boolean } = {},
): void {
  const f = b.frame(x, z, yaw, b.baseH(x, z)),
    k = o.kind ?? 0,
    c = o.color ?? AMBER,
    on = o.on !== false,
    em: RGB = on ? c : [0.04, 0.04, 0.04];
  if (k === 1) {
    const h = o.h ?? 4.2;
    b.lathe(
      f,
      'metal',
      0,
      0,
      [
        [0.26, 0],
        [0.24, 0.35],
        [0.13, 0.5],
        [0.08, 0.8],
        [0.06, h - 0.9],
        [0.09, h - 0.85],
        [0.05, h - 0.8],
      ],
      10,
      DK,
    );
    b.tube(
      f,
      'metal',
      [
        [-0.55, h - 0.35, 0],
        [-0.4, h - 0.65, 0],
        [0, h - 0.8, 0],
        [0.4, h - 0.65, 0],
        [0.55, h - 0.35, 0],
      ],
      0.03,
      6,
      DK,
    );
    for (const s of [-0.55, 0.55]) {
      b.lathe(
        f,
        'glow',
        s,
        0,
        [
          [0.03, -0.18],
          [0.15, -0.08],
          [0.17, 0.04],
          [0.11, 0.16],
          [0.001, 0.19],
        ],
        10,
        em,
        0,
        6.2832,
        h - 0.1,
      );
      b.lathe(
        f,
        'metal',
        s,
        0,
        [
          [0.1, 0.14],
          [0.04, 0.24],
          [0.001, 0.3],
        ],
        8,
        DK,
        0,
        6.2832,
        h - 0.1,
      );
    }
    if (on) b.lamp(f, 0, h - 0.15, 0, c, o.int ?? 26, o.range ?? 17, { group: o.group ?? '' });
  } else if (k === 2) {
    const h = o.h ?? 6;
    b.cyl(f, 'woodG', 0, -0.2, 0, 0.13, 0.1, h + 0.2, 8, [0.5, 0.45, 0.4]);
    b.tube(
      f,
      'metal',
      [
        [0, h - 0.5, 0],
        [0, h - 0.25, 0.6],
        [0, h - 0.35, 1.0],
      ],
      0.025,
      6,
      DK,
    );
    b.lathe(
      f,
      'enamel',
      0,
      1.0,
      [
        [0.3, -0.12],
        [0.1, 0.03],
        [0.05, 0.12],
      ],
      12,
      [0.3, 0.36, 0.34],
      0,
      6.2832,
      h - 0.42,
    );
    b.lathe(
      f,
      'glow',
      0,
      1.0,
      [
        [0.001, -0.16],
        [0.07, -0.12],
        [0.06, -0.02],
      ],
      8,
      em,
      0,
      6.2832,
      h - 0.42,
    );
    if (on) b.lamp(f, 0, h - 0.62, 1.0, c, o.int ?? 24, o.range ?? 16, { cone: true, group: o.group ?? '' });
  } else {
    const h = o.h ?? 6.6;
    b.lathe(
      f,
      'concrete',
      0,
      0,
      [
        [0.2, 0],
        [0.17, 1],
        [0.1, h],
      ],
      8,
      [0.62, 0.62, 0.6],
    );
    b.tube(
      f,
      'metal',
      [
        [0, h - 0.1, 0],
        [0, h + 0.5, 0.35],
        [0, h + 0.62, 1.1],
        [0, h + 0.6, 1.5],
      ],
      0.035,
      6,
      GR,
    );
    b.box(f, 'metal', 0, h + 0.6, 1.72, 0.26, 0.15, 0.62, { tint: GR });
    b.box(f, 'glow', 0, h + 0.51, 1.72, 0.19, 0.06, 0.5, { tint: em });
    if (on) b.lamp(f, 0, h + 0.4, 1.72, c, o.int ?? 32, o.range ?? 19, { cone: true, group: o.group ?? '' });
  }
  b.solid(f, 0, 0, 0.36, 0.36, -1, 5, { see: true });
}
export function bench(b: WorldBuilder, x: number, z: number, yaw: number): void {
  const f = b.frame(x, z, yaw, b.baseH(x, z));
  for (const s of [-0.75, 0.75]) {
    b.box(f, 'concrete', s, 0.2, 0, 0.12, 0.42, 0.42, { tint: [0.6, 0.6, 0.58] });
    b.box(f, 'metal', s, 0.65, -0.24, 0.05, 0.55, 0.05, { tint: DK, rx: -0.18 });
  }
  for (let i = 0; i < 4; i++) b.box(f, 'wood', 0, 0.44, -0.17 + i * 0.12, 1.85, 0.035, 0.095, { tint: [0.45, 0.6, 0.5] });
  for (let i = 0; i < 3; i++)
    b.box(f, 'wood', 0, 0.62 + i * 0.13, -0.25 - i * 0.022, 1.85, 0.095, 0.03, { tint: [0.45, 0.6, 0.5], rx: -0.18 });
  b.solid(f, 0, 0, 1.9, 0.5, 0, 0.85, { see: true });
}
export function monument(
  b: WorldBuilder,
  f: Frame,
  name: string,
  o: { h?: number; ped?: 0 | 1 | 2; s?: number; text?: string; light?: boolean; bronze?: boolean } = {},
): void {
  const p = o.ped ?? 0,
    h = o.h ?? 2.6,
    s = o.s ?? 1.7,
    t: RGB = [0.66, 0.6, 0.6];
  for (let i = 0; i < 3; i++) {
    b.box(f, 'granite', 0, 0.09 + i * 0.18, 0, 5.6 - i * 0.9, 0.18, 5.6 - i * 0.9, { tint: [0.7, 0.7, 0.72], skip: 'b' });
    b.walk(f, 0, 0, 5.6 - i * 0.9, 5.6 - i * 0.9, 0.18 * (i + 1), 0.18 * (i + 1), 'stone');
  }
  if (p === 0) {
    b.box(f, 'graniteW', 0, 0.54 + 0.2, 0, 2.5, 0.4, 2.5, { tint: t });
    b.box(f, 'graniteW', 0, 0.94 + h / 2, 0, 1.75, h, 1.75, { tint: t });
    b.box(f, 'graniteW', 0, 0.94 + h + 0.1, 0, 2.1, 0.22, 2.1, { tint: [t[0] * 1.15, t[1] * 1.15, t[2] * 1.15] });
  } else if (p === 1) {
    b.lathe(
      f,
      'graniteW',
      0,
      0,
      [
        [1.7, 0.5],
        [1.6, 0.9],
        [1.25, 1.0],
        [1.15, 0.94 + h],
        [1.4, 1.0 + h],
        [1.4, 1.2 + h],
        [0.01, 1.21 + h],
      ],
      20,
      t,
    );
  } else {
    b.box(f, 'graniteW', 0, 0.54 + h * 0.4, 0, 3.6, h * 0.8 + 0.4, 1.6, { tint: t });
    b.box(f, 'graniteW', 0, 0.94 + h * 0.9, 0, 2.2, h * 0.25, 1.5, { tint: t });
  }
  const top = p === 1 ? 1.2 + h : p === 2 ? 0.94 + h * 1.02 : 0.94 + h + 0.21;
  b.props.push({ name: 'statue:' + name, m: mat4(f.sub(0, top, 0), s), zone: 0, bronze: o.bronze !== false });
  if (o.text)
    b.sign(f, o.text, 'gold', 0, 0.94 + h * 0.55, p === 1 ? 1.24 : p === 2 ? 0.82 : 0.885, p === 2 ? 2.8 : 1.5, p === 2 ? 0.7 : 0.45);
  b.solid(f, 0, 0, p === 2 ? 3.6 : 2.5, p === 2 ? 1.7 : 2.5, 0, 4.5);
  if (o.light !== false)
    for (const q of [-1, 1]) {
      b.box(f, 'metal', q * 2.0, 0.72, 2.0, 0.35, 0.22, 0.25, { tint: DK, rx: -0.6 });
      b.box(f, 'glow', q * 2.0, 0.78, 1.9, 0.26, 0.12, 0.05, { tint: WHITEL, rx: -0.6 });
    }
  if (o.light !== false && p !== 2) {
    // Scheinwerfer am Mast, wie an grossen Plaetzen ueblich: Gesicht und Haende bleiben auch nachts lesbar
    const y = top + 1.5;
    b.cyl(f, 'metal', -3.3, 0, 3.7, 0.07, 0.045, y, 8, [0.3, 0.32, 0.33]);
    b.box(f, 'metal', -3.22, y + 0.1, 3.62, 0.42, 0.3, 0.26, { tint: [0.3, 0.33, 0.33], ry: 2.4 });
    b.box(f, 'glow', -3.1, y + 0.1, 3.49, 0.32, 0.22, 0.03, { tint: WHITEL, ry: 2.4 });
    b.solid(f, -3.3, 3.7, 0.24, 0.24, 0, y, { see: true });
    b.lamp(f, -2.95, y + 0.1, 3.3, WHITEL, 30, 11, { kind: 'accent' });
  }
  if (o.light !== false) b.lamp(f, 0, 1.3, 3.5, WHITEL, 36, 17, { kind: 'accent' });
}
export function obelisk(b: WorldBuilder, f: Frame, h = 11, text = 'СЛАВА ТРУДУ', star = true): void {
  for (let i = 0; i < 3; i++) {
    b.box(f, 'granite', 0, 0.09 + i * 0.18, 0, 6 - i, 0.18, 6 - i, { tint: [0.68, 0.68, 0.7] });
    b.walk(f, 0, 0, 6 - i, 6 - i, 0.18 * (i + 1), 0.18 * (i + 1), 'stone');
  }
  b.box(f, 'graniteW', 0, 1.24, 0, 2.3, 1.4, 2.3, { tint: [0.7, 0.62, 0.6] });
  const p = (w: number, y: number): P3[] => [
    [-w, y, w],
    [w, y, w],
    [w, y, -w],
    [-w, y, -w],
  ];
  const a = p(0.72, 1.94),
    c = p(0.42, h);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    b.quad(f, 'graniteW', a[i], a[j], c[j], c[i], { tint: [0.78, 0.7, 0.68] });
  }
  const e = p(0.02, h + 0.8);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    b.quad(f, 'graniteW', c[i], c[j], e[j], e[i], { tint: [0.85, 0.78, 0.76] });
  }
  if (star) {
    for (const q of [0, Math.PI]) b.star(f.sub(0, 0, 0, q), 'enamel', 0, h + 1.25, 0, 0.75, 0.16, [0.75, 0.05, 0.04]);
    b.lamp(f, 0, h + 1.2, 0.9, [1, 0.12, 0.08], 6, 9, { kind: 'accent' });
  }
  for (const q of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) b.sign(f.sub(0, 0, 0, q), text, 'gold', 0, 1.3, 1.16, 1.9, 0.5);
  b.solid(f, 0, 0, 2.3, 2.3, 0, 8);
  b.lamp(f, 1.8, 0.9, 2.2, WHITEL, 16, 11, { kind: 'accent' });
}
/** Freistehende Anschlagtafel; gibt den Rahmen zurueck, auf dem Plakate haengen (Mitte y≈1.55). */
export function board(b: WorldBuilder, x: number, z: number, yaw: number, title = 'АФИША', w = 2.6): Frame {
  const f = b.frame(x, z, yaw, b.baseH(x, z));
  for (const s of [-1, 1]) b.box(f, 'metal', (s * w) / 2, 1.2, 0, 0.09, 2.6, 0.09, { tint: [0.25, 0.33, 0.32] });
  b.box(f, 'woodG', 0, 1.5, 0, w, 1.5, 0.06, { tint: [0.62, 0.55, 0.45] });
  b.box(f, 'corr', 0, 2.52, 0.08, w + 0.4, 0.05, 0.6, { tint: [0.4, 0.42, 0.42], rx: 0.18 });
  b.sign(f, title, 'shop', 0, 2.36, 0.05, w * 0.7, 0.22);
  b.solid(f, 0, 0, w + 0.1, 0.16, 0, 2.3);
  return f.sub(0, 0, 0.032);
}
export function flagpole(b: WorldBuilder, x: number, z: number, yaw = 0, h = 7.5): void {
  const f = b.frame(x, z, yaw, b.baseH(x, z));
  b.cyl(f, 'metal', 0, 0, 0, 0.07, 0.035, h, 8, [0.55, 0.56, 0.57]);
  b.lathe(
    f,
    'gold',
    0,
    0,
    [
      [0.001, 0],
      [0.06, 0.03],
      [0.05, 0.1],
      [0.001, 0.2],
    ],
    8,
    [0.8, 0.6, 0.25],
    0,
    6.2832,
    h,
  );
  b.animated.push({ kind: 'flag', m: mat4(f.sub(0.04, h - 0.75, 0)), w: 2.3, h: 1.15 });
  b.solid(f, 0, 0, 0.2, 0.2, 0, 4, { see: true });
}
export function streetBanner(b: WorldBuilder, x: number, z: number, yaw: number, w: number, text: string, y = 5.6): void {
  const f = b.frame(x, z, yaw, b.baseH(x, z));
  for (const s of [-1, 1]) {
    b.cyl(f, 'metal', (s * w) / 2, 0, 0, 0.08, 0.06, y + 0.8, 8, GR);
    b.solid(f, (s * w) / 2, 0, 0.2, 0.2, 0, 4, { see: true });
  }
  b.tube(
    f,
    'flat',
    [
      [-w / 2, y + 0.6, 0],
      [0, y + 0.42, 0],
      [w / 2, y + 0.6, 0],
    ],
    0.012,
    4,
    DK,
  );
  b.animated.push({ kind: 'banner', m: mat4(f.sub(0, y, 0)), w: w - 1, h: 0.95, text });
}
export function wallBanner(b: WorldBuilder, f: Frame, x: number, y: number, z: number, w: number, h: number, text: string): void {
  b.sign(f, text, 'slogan', x, y, z, w, h);
  b.box(f, 'metal', x, y + h / 2 + 0.03, z - 0.02, w + 0.1, 0.05, 0.05, { tint: DK });
}
/** Leuchtdach mit Losung (kyrillische Einzelbuchstaben auf Traggeruest). */
export function roofSlogan(b: WorldBuilder, f: Frame, y: number, w: number, text: string): void {
  b.box(f, 'metal', 0, y + 0.05, 0, w, 0.06, 0.06, { tint: DK });
  b.box(f, 'metal', 0, y + 0.55, 0, w, 0.04, 0.04, { tint: DK });
  for (let i = 0; i <= Math.round(w / 2); i++)
    b.box(f, 'metal', -w / 2 + i * (w / Math.round(w / 2)), y - 0.1, -0.3, 0.05, 1.4, 0.05, { tint: DK, rx: 0.4 });
  b.sign(f, text, 'neon', 0, y + 0.55, 0.05, w, 1.25);
}
export function tree(b: WorldBuilder, x: number, z: number, h = 7, birch = true): void {
  const f = b.frame(x, z, b.r() * 6.28, b.baseH(x, z)),
    t: RGB = birch ? [0.62, 0.62, 0.6] : [0.16, 0.13, 0.11],
    d: RGB = birch ? [0.3, 0.28, 0.27] : [0.13, 0.11, 0.1],
    q = b.r;
  const trunk: P3[] = [];
  let px = 0,
    pz = 0;
  for (let i = 0; i <= 5; i++) {
    trunk.push([px, (h * i) / 5, pz]);
    px += (q() - 0.5) * 0.35;
    pz += (q() - 0.5) * 0.35;
  }
  for (let i = 0; i < 5; i++) b.tube(f, 'woodG', [trunk[i], trunk[i + 1]], 0.13 * (1 - i / 6) + 0.02, 6, t);
  for (let i = 0; i < 13; i++) {
    const k = 0.32 + q() * 0.62,
      s = Math.min(4, Math.floor(k * 5)),
      a = trunk[s],
      c = trunk[s + 1],
      u = k * 5 - s,
      o: P3 = [a[0] + (c[0] - a[0]) * u, h * k, a[2] + (c[2] - a[2]) * u],
      an = q() * 6.28,
      l = (1.25 - k) * h * 0.36,
      up = 0.5 + q() * 0.6,
      m: P3 = [o[0] + Math.cos(an) * l * 0.5, o[1] + l * 0.5 * up, o[2] + Math.sin(an) * l * 0.5],
      e: P3 = [o[0] + Math.cos(an + 0.2) * l, o[1] + l * up * (birch ? 0.55 : 0.95), o[2] + Math.sin(an + 0.2) * l];
    b.tube(f, 'woodG', [o, m, e], 0.03 * (1.3 - k), 4, d);
    for (let j = 0; j < 2; j++) {
      const w = an + (q() - 0.5) * 2;
      b.tube(
        f,
        'woodG',
        [m, [m[0] + Math.cos(w) * l * 0.5, m[1] + l * 0.3 * (birch ? 0.4 : 1), m[2] + Math.sin(w) * l * 0.5]],
        0.013,
        3,
        d,
      );
    }
  }
  b.solid(f, 0, 0, 0.3, 0.3, -0.5, 4, { see: true });
}
export function spruce(b: WorldBuilder, x: number, z: number, h = 8): void {
  const f = b.frame(x, z, b.r() * 6, b.baseH(x, z));
  b.cyl(f, 'woodG', 0, 0, 0, 0.16, 0.05, h * 0.9, 7, [0.25, 0.2, 0.17]);
  for (let i = 0; i < 7; i++) {
    const y = h * (0.12 + i * 0.125),
      r = h * 0.2 * (1 - i / 7.6);
    b.lathe(
      f,
      'flat',
      0,
      0,
      [
        [r, 0],
        [r * 0.55, h * 0.07],
        [r * 0.15, h * 0.17],
      ],
      9,
      [0.035, 0.06, 0.045],
      b.r() * 2,
      6.2832,
      y,
    );
  }
  b.solid(f, 0, 0, 0.5, 0.5, -0.5, 4);
}
export function fence(b: WorldBuilder, pts: [number, number][], kind: 'concrete' | 'mesh' | 'picket' | 'iron' = 'concrete', h = 2.3): void {
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, c] = [pts[i], pts[i + 1]],
      L = Math.hypot(c[0] - a[0], c[1] - a[1]),
      yaw = Math.atan2(-(c[1] - a[1]), c[0] - a[0]),
      seg = kind === 'concrete' ? 3 : 2.4,
      n = Math.max(1, Math.round(L / seg)),
      w = L / n;
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n,
        x = a[0] + (c[0] - a[0]) * t,
        z = a[1] + (c[1] - a[1]) * t,
        f = b.frame(x, z, yaw, b.baseH(x, z));
      if (kind === 'concrete') {
        b.box(f, 'rough', 0, h / 2, 0, w - 0.06, h, 0.12, { tint: [0.72, 0.72, 0.7] });
        for (let q = 0; q < 4; q++)
          for (let r = 0; r < 3; r++)
            b.box(f, 'rough', -w / 2 + (w * (q + 0.5)) / 4, h * 0.2 + r * h * 0.28, 0.075, w / 4 - 0.12, h * 0.2, 0.04, {
              tint: [0.62, 0.62, 0.6],
              skip: 'k',
            });
        b.box(f, 'rough', w / 2, h / 2, 0, 0.18, h + 0.12, 0.2, { tint: [0.6, 0.6, 0.58] });
      } else if (kind === 'mesh') {
        b.box(f, 'metal', w / 2, h / 2, 0, 0.06, h, 0.06, { tint: GR });
        for (const y of [0.15, h * 0.5, h - 0.05]) b.box(f, 'metal', 0, y, 0, w, 0.03, 0.03, { tint: GR });
        for (let q = 0; q < 16; q++)
          b.box(f, 'flat', -w / 2 + (w * q) / 16, h / 2, 0, 0.012, h - 0.1, 0.012, { tint: [0.2, 0.21, 0.22], skip: 'tb' });
      } else if (kind === 'picket') {
        for (const y of [0.3, h * 0.75]) b.box(f, 'woodG', 0, y, -0.03, w, 0.08, 0.04, { tint: [0.5, 0.5, 0.48] });
        for (let q = 0; q < 14; q++)
          b.box(f, 'wood', -w / 2 + (w * (q + 0.5)) / 14, h / 2, 0, 0.1, h * (0.94 + b.r() * 0.08), 0.022, { tint: [0.4, 0.5, 0.45] });
      } else {
        b.box(f, 'metal', w / 2, h / 2, 0, 0.09, h + 0.15, 0.09, { tint: DK });
        for (const y of [0.2, h - 0.2]) b.box(f, 'metal', 0, y, 0, w, 0.05, 0.04, { tint: DK });
        for (let q = 0; q < 12; q++) b.box(f, 'metal', -w / 2 + (w * (q + 0.5)) / 12, h / 2, 0, 0.024, h, 0.024, { tint: DK, skip: 'tb' });
      }
    }
    const m = b.frame((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, yaw);
    b.solid(m, 0, 0, L, 0.3, -6, h + 6, { see: kind !== 'concrete' });
    if (kind === 'concrete') {
      const q = b.col.boxes[b.col.boxes.length - 1];
      q.y1 = Math.max(b.baseH(a[0], a[1]), b.baseH(c[0], c[1])) + h + (h < 2 ? 3 : 0);
    }
    b.mapPolys.push({ kind: 'fence', pts: [a, c], w: 0.6 });
  }
}
/** Fahrzeuge: kantige, zeittypische Limousine, Bus, Lkw. */
export function car(b: WorldBuilder, x: number, z: number, yaw: number, tint: RGB = [0.55, 0.52, 0.42], volga = false): void {
  const f = b.frame(x, z, yaw, b.baseH(x, z)),
    L = volga ? 4.8 : 4.1,
    w = volga ? 0.9 : 0.8,
    k = L / 4.1;
  const side: [number, number][] = [
    [-2.02, 0.42],
    [-1.98, 0.86],
    [-1.2, 0.93],
    [-0.55, 1.4],
    [0.62, 1.42],
    [1.1, 0.95],
    [1.95, 0.84],
    [2.05, 0.42],
  ].map(([a, c]) => [a * k, c]) as [number, number][];
  b.cars.push({ x, z, yaw, L });
  const g = f.sub(0, 0, 0, 0);
  const low: [number, number][] = [side[0], side[1], side[2], side[5], side[6], side[7]];
  const G = new Frame(g.x, g.y, g.z, g.yaw);
  b.prism(G, 'enamel', low, -w, w, { tint, back: true, center: [0, 0.6] });
  const cab: [number, number][] = [
    [-1.18 * k, 0.92],
    [-0.55 * k, 1.42],
    [0.6 * k, 1.44],
    [1.08 * k, 0.94],
  ];
  b.prism(G, 'enamel', cab, -w * 0.86, w * 0.86, { tint, back: true, center: [0, 1.1] });
  for (const s of [-1, 1]) {
    b.quad(
      G,
      'winDark',
      s > 0 ? [-1.02 * k, 0.97, w * 0.87] : [0.95 * k, 0.97, -w * 0.87],
      s > 0 ? [0.95 * k, 0.97, w * 0.87] : [-1.02 * k, 0.97, -w * 0.87],
      s > 0 ? [0.55 * k, 1.36, w * 0.87] : [-0.5 * k, 1.36, -w * 0.87],
      s > 0 ? [-0.5 * k, 1.36, w * 0.87] : [0.55 * k, 1.36, -w * 0.87],
      { tint: [0.9, 1, 1], uv: [0, 0, 0.24, 0, 0.24, 0.24, 0, 0.24] },
    );
    b.box(G, 'enamel', 0, 1.16, s * w * 0.875, 0.06, 0.46, 0.02, { tint });
    b.box(G, 'chrome', 0, 0.72, s * (w + 0.005), L * 0.92, 0.03, 0.015, { tint: [0.6, 0.6, 0.6] });
    for (const q of [-1.28, 1.25]) {
      const wf = f.sub(q * k, 0.33, s * (w - 0.06), s > 0 ? 0 : Math.PI);
      b.lathe(
        new Frame(wf.x, wf.y, wf.z, wf.yaw),
        'flat',
        0,
        0,
        [
          [0.001, 0],
          [0.001, 0],
        ],
        3,
      );
      wheel(b, wf);
    }
  }
  b.quad(G, 'winDark', [-1.2 * k, 0.95, -w * 0.8], [-1.2 * k, 0.95, w * 0.8], [-0.6 * k, 1.4, w * 0.74], [-0.6 * k, 1.4, -w * 0.74], {
    uv: [0, 0, 0.24, 0, 0.24, 0.24, 0, 0.24],
  });
  b.quad(G, 'winDark', [1.1 * k, 0.96, w * 0.8], [1.1 * k, 0.96, -w * 0.8], [0.65 * k, 1.41, -w * 0.74], [0.65 * k, 1.41, w * 0.74], {
    uv: [0, 0, 0.24, 0, 0.24, 0.24, 0, 0.24],
  });
  for (const e of [-1, 1]) {
    b.box(G, 'chrome', e * (L / 2 + 0.03), 0.48, 0, 0.09, 0.13, w * 2.05, { tint: [0.62, 0.62, 0.62] });
    for (const s of [-1, 1])
      b.box(G, e > 0 ? 'chrome' : 'enamel', e * (L / 2 - 0.02), 0.68, s * w * 0.74, 0.06, 0.15, 0.2, {
        tint: e > 0 ? [0.8, 0.8, 0.75] : [0.4, 0.03, 0.03],
      });
  }
  b.box(G, 'flat', L / 2, 0.66, 0, 0.05, 0.13, w * 1.1, { tint: DK });
  b.box(G, 'flat', 0, 0.3, 0, L * 0.9, 0.2, w * 1.7, { tint: [0.03, 0.03, 0.03] });
  b.solid(f, 0, 0, L, w * 2, 0, 1.4, { see: true });
}
function wheel(b: WorldBuilder, f: Frame, r = 0.32, t = 0.2): void {
  const n = 14,
    pos: number[] = [],
    nor: number[] = [],
    uv: number[] = [],
    idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * 6.2832,
      c = Math.cos(a),
      s = Math.sin(a);
    pos.push(c * r, s * r, t / 2, c * r, s * r, -t / 2);
    nor.push(c, s, 0, c, s, 0);
    uv.push(i, 0, i, 1);
    if (i < n) {
      const k = i * 2;
      idx.push(k, k + 1, k + 3, k, k + 3, k + 2);
    }
  }
  b.mesh(f, 'flat', pos, nor, uv, idx, [0.035, 0.035, 0.037]);
  const disc = (rr: number, z: number, tint: RGB): void => {
    const p: [number, number][] = Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 6.2832) * rr, Math.sin((i / n) * 6.2832) * rr]);
    b.prism(f, 'enamel', p, z - 0.01, z, { tint, center: [0, 0] });
  };
  disc(r, t / 2, [0.03, 0.03, 0.03]);
  disc(r * 0.62, t / 2 + 0.015, [0.42, 0.42, 0.4]);
}
export function bus(b: WorldBuilder, x: number, z: number, yaw: number, tint: RGB = [0.62, 0.24, 0.16], tram = false): void {
  const f = b.frame(x, z, yaw, b.baseH(x, z)),
    L = tram ? 13 : 9,
    w = 1.25,
    H = 2.85;
  b.box(f, 'enamel', 0, 0.95, 0, L, 1.1, w * 2, { tint });
  b.box(f, 'enamel', 0, 1.95, 0, L - 0.05, 0.95, w * 2 - 0.05, { tint: [0.82, 0.78, 0.66] });
  b.box(f, 'enamel', 0, H - 0.2, 0, L - 0.15, 0.42, w * 2 - 0.15, { tint: [0.8, 0.76, 0.64] });
  b.box(f, 'metal', 0, H + 0.05, 0, L - 0.7, 0.14, w * 1.5, { tint: [0.5, 0.5, 0.48] });
  const n = tram ? 9 : 6;
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++) {
      const q = -L / 2 + 0.5 + ((L - 1) * (i + 0.5)) / n;
      b.box(f, 'winDark', q, 1.95, s * (w - 0.015), (L - 1) / n - 0.16, 0.78, 0.02, { uv: 5 });
    }
  for (const e of [-1, 1]) {
    b.box(f, 'winDark', e * (L / 2 - 0.02), 1.98, 0, 0.03, 0.9, w * 1.75, { uv: 5 });
    for (const s of [-0.85, 0.85]) b.box(f, 'chrome', e * (L / 2 + 0.01), 0.85, s, 0.05, 0.22, 0.22, { tint: [0.8, 0.8, 0.75] });
  }
  if (tram) {
    b.sign(f.sub(L / 2 + 0.02, 0, 0, Math.PI / 2), '3 · ВОКЗАЛ', 'dark', 0, 2.62, 0.02, 1.3, 0.24);
    b.tube(
      f,
      'metal',
      [
        [-1, H + 0.1, 0],
        [0.4, H + 1.0, 0],
        [-0.8, H + 1.9, 0],
      ],
      0.03,
      5,
      DK,
    );
    b.box(f, 'metal', -0.8, H + 1.92, 0, 0.06, 0.05, 1.5, { tint: DK });
    b.box(f, 'flat', 0, 0.28, 0, L * 0.7, 0.4, w * 1.5, { tint: [0.05, 0.05, 0.05] });
  } else
    for (const q of [-L * 0.3, L * 0.32]) for (const s of [-1, 1]) wheel(b, f.sub(q, 0.46, s * (w - 0.1), s > 0 ? 0 : Math.PI), 0.46, 0.3);
  b.solid(f, 0, 0, L, w * 2, 0, 3);
}
export function truck(b: WorldBuilder, x: number, z: number, yaw: number, tint: RGB = [0.2, 0.32, 0.3]): void {
  const f = b.frame(x, z, yaw, b.baseH(x, z));
  b.box(f, 'enamel', 2.1, 1.15, 0, 1.6, 0.9, 1.25, { tint });
  b.box(f, 'enamel', 0.9, 1.55, 0, 1.3, 1.7, 2.1, { tint });
  b.box(f, 'winDark', 1.56, 2.0, 0, 0.03, 0.62, 1.8, { uv: 5 });
  for (const s of [-1, 1]) {
    b.box(f, 'winDark', 0.95, 2.0, s * 1.055, 0.85, 0.58, 0.02, { uv: 5 });
    b.box(f, 'enamel', 2.1, 0.95, s * 0.88, 1.3, 0.16, 0.5, { tint });
    b.box(f, 'chrome', 2.92, 1.2, s * 0.62, 0.06, 0.24, 0.24, { tint: [0.8, 0.8, 0.75] });
    for (const q of [2.1, -1.5, -2.6]) wheel(b, f.sub(q, 0.5, s * 0.88, s > 0 ? 0 : Math.PI), 0.5, 0.28);
  }
  b.box(f, 'woodG', -1.8, 1.55, 0, 4, 0.12, 2.3, { tint: [0.5, 0.45, 0.4] });
  for (const s of [-1, 1]) b.box(f, 'woodG', -1.8, 1.9, s * 1.13, 4, 0.65, 0.05, { tint: [0.35, 0.45, 0.4] });
  for (const q of [-3.8, 0.2]) b.box(f, 'woodG', q, 1.9, 0, 0.05, 0.65, 2.3, { tint: [0.35, 0.45, 0.4] });
  b.box(f, 'flat', -0.4, 0.75, 0, 6, 0.2, 1, { tint: [0.05, 0.05, 0.05] });
  b.solid(f, -0.45, 0, 6.8, 2.3, 0, 2.3);
}
export function kiosk(
  b: WorldBuilder,
  x: number,
  z: number,
  yaw: number,
  name: string,
  tint: RGB = [0.35, 0.5, 0.55],
  y = b.baseH(x, z),
): Frame {
  const f = b.frame(x, z, yaw, y);
  b.flatten(f, 0, 0, 4, 3.5, 2);
  b.box(f, 'mpaint', 0, 0.55, 0, 3, 1.1, 2.2, { tint });
  b.box(f, 'mpaint', 0, 1.7, -0.12, 2.9, 1.25, 1.9, { tint });
  for (const [s, u] of [
    [-1, 0.25],
    [1, 0.5],
  ] as const)
    b.pane(f, s * 0.625, 1.72, 0.866, 1.25, 1.0, true, [0.9, 0.62, 0.34], [u + 0.01, 0.01, u + 0.24, 0.01, u + 0.24, 0.24, u + 0.01, 0.24]);
  for (let i = 0; i < 5; i++) b.box(f, 'enamel', -1.25 + i * 0.625, 1.72, 0.88, 0.05, 1.05, 0.05, { tint: [0.6, 0.6, 0.57] });
  b.box(f, 'corr', 0, 2.5, 0.15, 3.7, 0.1, 3, { tint: [0.45, 0.46, 0.46], rx: 0.05 });
  b.box(f, 'woodG', 0, 1.12, 1.18, 2.7, 0.05, 0.35, { tint: [0.6, 0.55, 0.5] });
  b.sign(f, name, 'shop', 0, 2.72, 1.3, 2.6, 0.42);
  b.solid(f, 0, 0, 3, 2.3, -1, 2.6);
  b.roofMask(f, 0, 0, 3.6, 2.8, 2.5);
  b.mapRect('building', f, 0, 0, 3, 2.3);
  b.lamp(f, 0, 1.8, 1.5, [1, 0.72, 0.42], 8, 9, { group: 'shop' });
  b.spot('radio', f, 0, 1.6, 0);
  return f.sub(0, 0, -1.1, Math.PI);
}
export function busStop(
  b: WorldBuilder,
  x: number,
  z: number,
  yaw: number,
  name: string,
  o: { modern?: boolean; tint?: RGB; mosaic?: boolean } = {},
): Frame {
  const f = b.frame(x, z, yaw, b.baseH(x, z));
  b.flatten(f, 0, 0, 6, 3.5, 2);
  b.box(f, 'pavers', 0, 0.05, 0.3, 5.4, 0.12, 3, { tint: [0.7, 0.7, 0.7] });
  b.walk(f, 0, 0.3, 5.4, 3, 0.11, 0.11, 'concrete');
  b.box(f, 'concrete', 0, 1.35, -0.95, 4.8, 2.5, 0.16, { tint: o.tint ?? [0.72, 0.74, 0.72] });
  for (const s of [-1, 1]) {
    b.box(f, 'concrete', s * 2.35, 1.35, -0.35, 0.16, 2.5, 1.3, { tint: o.tint ?? [0.72, 0.74, 0.72] });
    b.solid(f, s * 2.35, -0.35, 0.16, 1.3, 0, 2.6);
  }
  if (o.modern) {
    // Das geknickte Dach liegt auf hoeheren Wangen und einem Mittelpfeiler auf
    for (const s of [-1, 1]) b.box(f, 'concrete', s * 2.35, 2.82, -0.35, 0.16, 0.5, 1.3, { tint: o.tint ?? [0.72, 0.74, 0.72] });
    b.box(f, 'concrete', 0, 2.72, -0.95, 1.6, 0.32, 0.16, { tint: o.tint ?? [0.72, 0.74, 0.72] });
    for (let i = 0; i < 6; i++)
      b.box(f, 'concrete', -2.6 + i * 1.04, 2.85 + Math.abs(i - 2.5) * 0.12, -0.05, 1.1, 0.12, 2.6, {
        rz: (i - 2.5) * -0.09,
        tint: [0.7, 0.7, 0.68],
      });
  } else b.box(f, 'concrete', 0, 2.7, -0.05, 5.4, 0.18, 2.5, { tint: [0.68, 0.68, 0.66] });
  b.box(f, 'woodG', 0, 0.55, -0.62, 4.2, 0.07, 0.42, { tint: [0.6, 0.5, 0.4] });
  for (const s of [-1.8, 0, 1.8]) b.box(f, 'concrete', s, 0.3, -0.62, 0.14, 0.46, 0.36, { tint: [0.6, 0.6, 0.58] });
  b.solid(f, 0, -0.75, 4.6, 0.5, 0, 0.65, { see: true });
  b.solid(f, 0, -0.95, 4.8, 0.2, 0, 2.7);
  if (o.mosaic) b.sign(f, 'stop', 'mosaic', 1.0, 1.6, -0.86, 2.4, 1.5);
  b.sign(f, name, 'street', 0, 2.72, 1.22, 2.6, 0.3);
  b.sign(f, name, 'timetable', 2.26, 1.45, -0.35, 0.5, 0.8, -Math.PI / 2);
  b.roofMask(f, 0, 0, 5.2, 2.5, 2.6);
  b.mapRect('building', f, 0, -0.4, 4.8, 1.4);
  b.lamp(f, 0, 2.45, 0.1, COOL, 9, 9);
  b.box(f, 'glow', 0, 2.58, 0.1, 0.8, 0.05, 0.1, { tint: COOL });
  return f.sub(-1.2, 0, -0.862);
}
export function sodaMachine(b: WorldBuilder, f: Frame, x: number, z: number, ry = 0): void {
  const g = f.sub(x, 0, z, ry);
  b.box(g, 'enamel', 0, 0.95, 0, 0.8, 1.85, 0.7, { tint: [0.5, 0.52, 0.5] });
  b.box(g, 'enamel', 0, 1.5, 0.36, 0.72, 0.62, 0.03, { tint: [0.62, 0.1, 0.07] });
  b.sign(g, 'ГАЗИРОВАННАЯ ВОДА', 'shop', 0, 1.62, 0.38, 0.68, 0.2);
  b.box(g, 'flat', 0, 0.98, 0.33, 0.42, 0.36, 0.1, { tint: [0.03, 0.03, 0.03] });
  b.cyl(g, 'glass', 0, 0.83, 0.36, 0.035, 0.045, 0.12, 8, [0.7, 0.8, 0.8]);
  b.box(g, 'glow', 0, 1.36, 0.385, 0.5, 0.05, 0.01, { tint: [1, 0.7, 0.4] });
  b.solid(g, 0, 0, 0.82, 0.72, 0, 1.9);
}
export function phoneBooth(b: WorldBuilder, f: Frame, x: number, z: number, ry = 0): void {
  const g = f.sub(x, 0, z, ry);
  for (const [a, c] of [
    [-0.45, -0.45],
    [0.45, -0.45],
    [-0.45, 0.45],
    [0.45, 0.45],
  ])
    b.box(g, 'enamel', a, 1.15, c, 0.07, 2.3, 0.07, { tint: [0.55, 0.12, 0.08] });
  b.box(g, 'enamel', 0, 2.32, 0, 1.02, 0.18, 1.02, { tint: [0.55, 0.12, 0.08] });
  b.box(g, 'metal', 0, 1.15, -0.45, 0.85, 2.2, 0.04, { tint: GR });
  for (const s of [-1, 1]) b.box(g, 'glass', s * 0.45, 1.3, 0, 0.02, 1.7, 0.83, { tint: [0.6, 0.7, 0.75] });
  b.box(g, 'enamel', 0, 1.42, -0.34, 0.32, 0.5, 0.18, { tint: [0.12, 0.13, 0.14] });
  b.sign(g, 'ТЕЛЕФОН', 'shop', 0, 2.32, 0.52, 0.85, 0.14);
  b.spot('phone', g, 0, 1.4, 0);
  b.solid(g, 0, 0, 1, 1, 0, 2.4, { see: true });
}
/** Waermetrasse auf Stuetzen, optional mit Portal zum Unterqueren. */
export function heatPipe(b: WorldBuilder, pts: [number, number][], y = 0.9, r = 0.34, n = 2): void {
  for (let k = 0; k < n; k++) {
    const off = (k - (n - 1) / 2) * r * 2.5;
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, c] = [pts[i], pts[i + 1]],
        L = Math.hypot(c[0] - a[0], c[1] - a[1]),
        nx = -(c[1] - a[1]) / L,
        nz = (c[0] - a[0]) / L;
      const f = new Frame(0, 0, 0, 0),
        ya = b.baseH(a[0], a[1]) + y,
        yb = b.baseH(c[0], c[1]) + y;
      b.tube(
        f,
        'sheet',
        [
          [a[0] + nx * off, ya, a[1] + nz * off],
          [c[0] + nx * off, yb, c[1] + nz * off],
        ],
        r,
        10,
        [0.6, 0.6, 0.57],
      );
    }
  }
  for (let i = 0; i < pts.length - 1; i++) {
    // Undichte Stelle: hier tritt Dampf aus
    const sx = pts[i][0] * 0.4 + pts[i + 1][0] * 0.6,
      sz = pts[i][1] * 0.4 + pts[i + 1][1] * 0.6;
    b.spots.push({ kind: 'steam', x: sx, y: b.baseH(sx, sz) + y + r, z: sz, zone: 0 });
    const [a, c] = [pts[i], pts[i + 1]],
      L = Math.hypot(c[0] - a[0], c[1] - a[1]),
      yaw = Math.atan2(-(c[1] - a[1]), c[0] - a[0]),
      m = Math.max(1, Math.round(L / 5));
    for (let k = 0; k <= m; k++) {
      const x = a[0] + ((c[0] - a[0]) * k) / m,
        z = a[1] + ((c[1] - a[1]) * k) / m,
        f = b.frame(x, z, yaw, b.baseH(x, z));
      b.box(f, 'concrete', 0, (y - r) / 2 - 0.1, 0, 0.3, Math.max(0.1, y - r + 0.2), n * r * 2.4, { tint: [0.6, 0.6, 0.58] });
      if (y > 2) b.solid(f, 0, 0, 0.34, n * r * 2.4, 0, y);
    }
    if (y < 2) {
      const f = b.frame((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, yaw, Math.min(b.baseH(a[0], a[1]), b.baseH(c[0], c[1])));
      b.solid(f, 0, 0, L, n * r * 2.4, -2, y + r, { see: true });
      b.mapPolys.push({ kind: 'fence', pts: [a, c], w: 1 });
    }
  }
}
export function chimney(b: WorldBuilder, x: number, z: number, h: number, r = 2.2, stripes = true): void {
  b.spots.push({ kind: 'plant', x, y: h * 0.4, z, zone: 0 });
  const f = b.frame(x, z, 0, b.baseH(x, z));
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = i / n,
      c = (i + 1) / n;
    b.lathe(
      f,
      stripes && i > 5 ? 'enamel' : 'brickR',
      0,
      0,
      [
        [r * (1 - a * 0.45), h * a],
        [r * (1 - c * 0.45), h * c],
      ],
      16,
      stripes && i > 5 ? (i % 2 ? [0.5, 0.5, 0.5] : [0.4, 0.08, 0.06]) : [0.55, 0.5, 0.48],
    );
  }
  b.lathe(
    f,
    'concrete',
    0,
    0,
    [
      [r * 0.6, 0],
      [r * 0.62, 0.8],
    ],
    16,
    [0.5, 0.5, 0.5],
    0,
    6.2832,
    h,
  );
  for (const q of [0, 2.1, 4.2])
    b.lamps.push({
      x: x + Math.sin(q) * r * 0.65,
      y: f.y + h * 0.985,
      z: z + Math.cos(q) * r * 0.65,
      color: [1, 0.1, 0.06],
      int: 0,
      range: 1,
      kind: 'accent',
      group: 'beacon',
      zone: 0,
      cone: false,
      phase: q,
    });
  b.solid(f, 0, 0, r * 1.7, r * 1.7, -1, 30);
  b.mapPolys.push({
    kind: 'building',
    pts: Array.from({ length: 12 }, (_, i) => [x + Math.cos(i * 0.5236) * r, z + Math.sin(i * 0.5236) * r]),
  });
}
export function crane(b: WorldBuilder, x: number, z: number, yaw: number, h = 22, tint: RGB = [0.45, 0.33, 0.12]): void {
  const f = b.frame(x, z, yaw, b.baseH(x, z));
  const L = (a: P3, c: P3, r = 0.16): void => b.tube(f, 'flat', [a, c], r, 4, [tint[0] * 0.4, tint[1] * 0.4, tint[2] * 0.4]);
  for (const s of [-1, 1])
    for (const q of [-1, 1]) {
      L([s * 3, 0, q * 3], [s * 1.6, h * 0.45, q * 1.6], 0.24);
      for (let i = 0; i < 4; i++) {
        const t0 = i / 4,
          t1 = (i + 1) / 4,
          w0 = 3 - 1.4 * t0,
          w1 = 3 - 1.4 * t1;
        L([s * w0, h * 0.45 * t0, -w0], [s * w1, h * 0.45 * t1, w1], 0.08);
        L([-w0, h * 0.45 * t0, s * w0], [w1, h * 0.45 * t1, s * w1], 0.08);
      }
    }
  b.box(f, 'enamel', 0, h * 0.5, 0, 4.2, 2.6, 3.6, { tint: [tint[0] * 0.6, tint[1] * 0.6, tint[2] * 0.6] });
  b.box(f, 'winLit', 1.4, h * 0.5 + 0.3, 1.82, 1, 1, 0.03, { tint: [0.9, 0.6, 0.3], uv: 4 });
  for (const s of [-1, 1]) {
    L([s * 0.8, h * 0.55, 1], [s * 0.3, h * 1.02, 15], 0.18);
    L([s * 0.8, h * 0.62, -1], [s * 0.3, h * 1.02, 15], 0.1);
  }
  for (let i = 0; i < 8; i++) {
    const t = i / 8,
      u = (i + 1) / 8;
    L([-0.8 + 0.5 * t, h * (0.55 + 0.47 * t), 1 + 14 * t], [0.8 - 0.5 * u, h * (0.55 + 0.47 * u), 1 + 14 * u], 0.06);
  }
  L([0, h * 0.55, -2], [0, h * 0.95, -1.5], 0.2);
  L([0, h * 0.95, -1.5], [0, h * 1.02, 15], 0.05);
  L([0, h * 1.02, 15], [0, h * 0.5, 15], 0.04);
  b.box(f, 'flat', 0, h * 0.49, 15, 0.5, 0.7, 0.4, { tint: DK });
  b.solid(f, 0, 0, 6.6, 6.6, -1, 6, { see: true });
}
export function ship(b: WorldBuilder, x: number, y: number, z: number, yaw: number, s = 1, tint: RGB = [0.05, 0.06, 0.08]): void {
  const f = new Frame(x, y, z, yaw),
    L = 46 * s,
    W = 6.5 * s,
    H = 6 * s;
  const deck: [number, number][] = [
    [-L / 2, -W],
    [L * 0.32, -W],
    [L / 2, 0],
    [L * 0.32, W],
    [-L / 2, W],
  ];
  for (let i = 0; i < 5; i++) {
    const a = deck[i],
      c = deck[(i + 1) % 5];
    b.quad(f, 'mpaint', [c[0], -1, c[1]], [a[0], -1, a[1]], [a[0] * 1.02, H, a[1] * 1.05], [c[0] * 1.02, H, c[1] * 1.05], { tint });
    b.quad(
      f,
      'mpaint',
      [c[0], -1.2, c[1]],
      [a[0], -1.2, a[1]],
      [a[0] * 1.004, 0.9 * s, a[1] * 1.01],
      [c[0] * 1.004, 0.9 * s, c[1] * 1.01],
      { tint: [0.2, 0.05, 0.04] },
    );
  }
  b.box(f, 'metal', 0, H - 0.1, 0, L * 0.86, 0.2, W * 1.9, { tint: [0.12, 0.12, 0.12] });
  b.box(f, 'enamel', -L * 0.3, H + 3 * s, 0, 11 * s, 6 * s, W * 1.5, { tint: [0.4, 0.4, 0.38] });
  b.box(f, 'enamel', -L * 0.3, H + 7 * s, 0, 8 * s, 2.4 * s, W * 1.7, { tint: [0.42, 0.42, 0.4] });
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 6; i++)
      for (const q of [-1, 1])
        b.box(
          f,
          b.r() < 0.45 ? 'glow' : 'flat',
          -L * 0.3 + (i - 2.5) * 1.6 * s,
          H + (1.4 + j * 1.7) * s,
          q * W * 0.755,
          0.5 * s,
          0.5 * s,
          0.05,
          { tint: [0.8, 0.55, 0.28] },
        );
  b.cyl(f, 'enamel', -L * 0.36, H + 8 * s, 0, 1.3 * s, 1.2 * s, 4 * s, 12, [0.4, 0.07, 0.05]);
  for (const m of [0.02, 0.24]) {
    b.cyl(f, 'flat', L * m, H, 0, 0.25 * s, 0.15 * s, 14 * s, 6, [0.12, 0.11, 0.1]);
    for (const q of [-1, 1])
      b.tube(
        f,
        'flat',
        [
          [L * m, H + 3 * s, 0],
          [L * (m + q * 0.11), H + 11 * s, 0],
        ],
        0.12 * s,
        5,
        [0.12, 0.11, 0.1],
      );
  }
  b.lamps.push({
    x: f.px(-L * 0.3, 0),
    y: y + H + 9 * s,
    z: f.pz(-L * 0.3, 0),
    color: [1, 0.85, 0.6],
    int: 0,
    range: 1,
    kind: 'accent',
    group: 'beacon2',
    zone: 0,
    cone: false,
    phase: 0,
  });
}
export function playground(b: WorldBuilder, x: number, z: number, yaw: number): void {
  const f = b.frame(x, z, yaw, b.baseH(x, z));
  for (const s of [-1.6, 1.6]) {
    b.tube(
      f,
      'mpaint',
      [
        [s, 0, 0.8],
        [s, 2.2, 0],
        [s, 0, -0.8],
      ],
      0.04,
      6,
      [0.2, 0.35, 0.45],
    );
  }
  b.tube(
    f,
    'mpaint',
    [
      [-1.6, 2.2, 0],
      [1.6, 2.2, 0],
    ],
    0.04,
    6,
    [0.45, 0.3, 0.12],
  );
  b.animated.push({ kind: 'swing', m: mat4(f.sub(-0.6, 2.2, 0)), w: 0.5, h: 1.65 });
  b.animated.push({ kind: 'swing', m: mat4(f.sub(0.7, 2.2, 0)), w: 0.5, h: 1.65 });
  b.solid(f, 0, 0, 3.4, 0.5, 0, 2, { see: true });
  b.spot('swing', f, 0, 1.6, 0);
  const g = f.sub(6, 0, 1, 0.4);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    b.tube(
      g,
      'mpaint',
      [
        [Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95],
        [Math.cos(a) * 0.95, 2.6, Math.sin(a) * 0.95],
        [Math.cos(a) * 0.55, 3.6, Math.sin(a) * 0.55],
        [0, 4.5, 0],
      ],
      0.028,
      5,
      i % 2 ? [0.55, 0.1, 0.07] : [0.16, 0.32, 0.45],
    );
  }
  for (const y of [0.6, 1.2, 1.8, 2.4, 3.2]) {
    const r = y > 2.6 ? 0.7 : 0.95;
    b.tube(
      g,
      'mpaint',
      Array.from({ length: 13 }, (_, i) => [Math.cos(i * 0.5236) * r, y, Math.sin(i * 0.5236) * r] as P3),
      0.024,
      5,
      [0.5, 0.42, 0.14],
    );
  }
  b.star(g, 'enamel', 0, 4.75, 0, 0.32, 0.08, [0.6, 0.05, 0.04]);
  b.solid(g, 0, 0, 1.8, 1.8, 0, 3, { see: true });
  const m = f.sub(1.5, 0, 5.5);
  b.cyl(m, 'woodG', 0, 0, 0, 0.09, 0.08, 2.1, 7, [0.6, 0.58, 0.5]);
  b.lathe(
    m,
    'enamel',
    0,
    0,
    [
      [1.25, 2.0],
      [1.1, 2.3],
      [0.6, 2.55],
      [0.001, 2.62],
    ],
    14,
    [0.5, 0.09, 0.06],
  );
  b.lathe(
    m,
    'enamel',
    0,
    0,
    [
      [0.001, 2.05],
      [1.25, 2.0],
    ],
    14,
    [0.55, 0.52, 0.45],
  );
  for (let i = 0; i < 7; i++)
    b.box(m, 'enamel', Math.cos(i * 0.9) * 0.75, 2.47, Math.sin(i * 0.9) * 0.75, 0.24, 0.04, 0.24, { tint: [0.7, 0.68, 0.62] });
  for (const [a, c, w, d] of [
    [0, 1.5, 3, 0.18],
    [0, -1.5, 3, 0.18],
    [1.5, 0, 0.18, 3],
    [-1.5, 0, 0.18, 3],
  ])
    b.box(m, 'woodG', a, 0.15, c, w, 0.3, d, { tint: [0.5, 0.48, 0.42] });
  b.solid(m, 0, 0, 0.3, 0.3, 0, 2, { see: true });
}
export function honorBoard(b: WorldBuilder, x: number, z: number, yaw: number, title = 'ДОСКА ПОЧЁТА', n = 6): Frame {
  const f = b.frame(x, z, yaw, b.baseH(x, z)),
    w = n * 0.95 + 0.8;
  b.box(f, 'graniteW', 0, 0.3, 0, w + 0.6, 0.6, 0.7, { tint: [0.6, 0.55, 0.54] });
  b.box(f, 'plaster2', 0, 1.75, 0, w, 2.4, 0.26, { tint: [0.6, 0.18, 0.14] });
  b.sign(f, title, 'gold', 0, 2.62, 0.14, w * 0.7, 0.42);
  for (let i = 0; i < n; i++) b.sign(f, 'p' + i, 'honor', -w / 2 + 0.88 + i * 0.95, 1.6, 0.14, 0.72, 0.98);
  b.star(f, 'gold', 0, 3.4, 0, 0.42, 0.1, [0.8, 0.6, 0.25]);
  b.box(f, 'corr', 0, 3.0, 0.1, w + 0.4, 0.06, 0.8, { tint: [0.4, 0.4, 0.4], rx: 0.1 });
  b.solid(f, 0, 0, w + 0.6, 0.7, 0, 0.6, { see: true });
  b.solid(f, 0, 0, w, 0.26, 0, 3);
  b.mapRect('building', f, 0, 0, w, 0.7);
  b.lamp(f, 0, 2.7, 1.6, WHITEL, 9, 8);
  return f.sub(0, 0, 0.14);
}
export function mosaicWall(b: WorldBuilder, x: number, z: number, yaw: number, motif: string, w = 7, h = 3.6): Frame {
  const f = b.frame(x, z, yaw, b.baseH(x, z));
  b.box(f, 'concrete', 0, h / 2 + 0.2, 0, w + 0.5, h + 0.5, 0.5, { tint: [0.66, 0.66, 0.64] });
  b.sign(f, motif, 'mosaic', 0, h / 2 + 0.35, 0.262, w, h);
  b.solid(f, 0, 0, w + 0.5, 0.5, -1, h);
  b.mapRect('building', f, 0, 0, w, 0.6);
  b.lamp(f, 0, 0.5, 2.4, WHITEL, 14, 9, { kind: 'accent' });
  for (const s of [-1, 1]) {
    b.box(f, 'metal', s * 1.5, 0.2, 2.2, 0.3, 0.25, 0.2, { tint: DK, rx: 0.5 });
  }
  return f;
}
export function crates(b: WorldBuilder, f: Frame, x: number, z: number, ry = 0): void {
  b.prop('wooden_crate_01', f, x, 0, z, ry, { s: 1.1, box: [0.95, 0.7, 0.75] });
  b.prop('old_military_crate', f, x + 0.95, 0, z + 0.1, ry + 0.4, { s: 1 });
  b.prop('Barrel_01', f, x - 0.85, 0, z - 0.1, ry, { s: 1, tint: [0.4, 0.5, 0.5], box: [0.6, 0.6, 0.9] });
}
export function garages(b: WorldBuilder, x: number, z: number, yaw: number, n: number): void {
  const f = b.frame(x, z, yaw),
    w = 3.2;
  b.flatten(f, 0, 0, n * w, 6.5);
  for (let i = 0; i < n; i++) {
    const g = f.sub(-((n - 1) * w) / 2 + i * w, 0, 0);
    const t = pick(b.r, [
      [0.55, 0.62, 0.55],
      [0.6, 0.45, 0.36],
      [0.45, 0.5, 0.55],
      [0.6, 0.58, 0.5],
    ] as RGB[]);
    b.box(g, 'brickW', 0, 1.25, 0, w - 0.08, 2.5, 5.8, { tint: [0.65, 0.63, 0.6] });
    b.box(g, 'corr', 0, 2.58, 0, w + 0.1, 0.1, 6.2, { tint: [0.5, 0.48, 0.46], rx: 0.03 });
    b.box(g, 'mpaint', 0, 1.05, 2.93, 2.5, 2.05, 0.05, { tint: t });
    b.box(g, 'flat', 0, 1.05, 2.965, 0.03, 2.05, 0.01, { tint: DK });
    b.sign(g, String(11 + i * 3), 'plate', 0.8, 1.75, 2.97, 0.28, 0.18);
  }
  b.solid(f, 0, 0, n * w, 5.9, -1, 2.6);
  b.roofMask(f, 0, 0, n * w, 6, 2.6);
  b.mapRect('building', f, 0, 0, n * w, 5.9);
}
export function utility(b: WorldBuilder, f: Frame, x: number, z: number, ry = 0): void {
  b.prop('utility_box_01', f, x, 0, z, ry, { s: 1, box: [1.0, 0.7, 1.4] });
}
export function trash(b: WorldBuilder, f: Frame, x: number, z: number): void {
  b.prop('metal_trash_can', f, x, 0, z, b.r() * 6, { s: 1, box: [0.7, 0.5, 0.9] });
}
/** Aussentreppe von unten (lokal z = +run/2) nach oben (z = -run/2) mit Gelaendern. */
export function outdoorStairs(
  b: WorldBuilder,
  x: number,
  z: number,
  yaw: number,
  w: number,
  run: number,
  y0: number,
  y1: number,
  mat: Mat = 'granite',
  surf: Surface = 'stone',
): Frame {
  const f = new Frame(x, 0, z, yaw);
  stairsVis(b, f, -w / 2, w / 2, run / 2, -run / 2, y0, y1, mat, false);
  b.walk(f, 0, 0, w, run + 0.1, y1, y0, surf);
  b.box(f, 'concrete', 0, (y0 + y1) / 2 - 0.9, 0, w, 1.2, run, { rx: Math.atan2(y1 - y0, run), tint: [0.5, 0.5, 0.5] });
  for (const s of [-1, 1]) {
    railing(
      b,
      f,
      [
        [s * (w / 2 - 0.05), y0, run / 2],
        [s * (w / 2 - 0.05), y1, -run / 2],
      ],
      0.95,
      1.1,
      false,
    );
    b.solid(f, s * (w / 2 + 0.02), 0, 0.12, run, y0 - 1, Math.max(y0, y1) + 1, { see: true });
  }
  // Unter dem Lauf ist kein Durchgang, solange man sich dort den Kopf stiesse
  for (let i = 0; i < 6; i++) {
    const t0 = i / 6,
      lo = y0 + (y1 - y0) * t0;
    if (y1 <= y0 || lo - 1.5 > y0 + 1.9) continue;
    b.solid(f, 0, run / 2 - ((i + 0.5) / 6) * run, w, run / 6, y0 - 1, Math.max(y0 - 0.9, lo - 0.3), { see: true });
  }
  b.mapRect('stairs', f, 0, 0, w, run);
  return f;
}
/** Stuetzmauer entlang einer Linie, Krone auf y1, mit Gelaender. */
export function retaining(
  b: WorldBuilder,
  pts: [number, number][],
  y0: number,
  y1: number,
  mat: Mat = 'graniteW',
  rail = true,
  tint: RGB = [0.62, 0.62, 0.62],
): void {
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, c] = [pts[i], pts[i + 1]],
      L = Math.hypot(c[0] - a[0], c[1] - a[1]),
      f = new Frame((a[0] + c[0]) / 2, 0, (a[1] + c[1]) / 2, Math.atan2(-(c[1] - a[1]), c[0] - a[0]));
    b.box(f, mat, 0, (y0 + y1) / 2 - 0.4, 0, L + 0.3, y1 - y0 + 1.0, 0.7, { tint });
    b.box(f, 'concrete', 0, y1 + 0.14, 0, L + 0.4, 0.14, 0.85, { tint: [0.66, 0.66, 0.64] });
    if (rail)
      railing(
        b,
        f,
        [
          [-L / 2, y1 + 0.2, 0],
          [L / 2, y1 + 0.2, 0],
        ],
        0.9,
        0.9,
        false,
      );
    b.solid(f, 0, 0, L + 0.2, 0.8, y0 - 1, y1 + 0.2);
    b.solid(f, 0, 0, L + 0.2, 0.5, y1, y1 + 1.1, { see: true });
    b.mapPolys.push({ kind: 'fence', pts: [a, c], w: 1.2 });
  }
}
export function rails(b: WorldBuilder, pts: [number, number][], ties = true): void {
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, c] = [pts[i], pts[i + 1]],
      L = Math.hypot(c[0] - a[0], c[1] - a[1]),
      x = (a[0] + c[0]) / 2,
      z = (a[1] + c[1]) / 2,
      f = b.frame(x, z, Math.atan2(-(c[1] - a[1]), c[0] - a[0]), b.baseH(x, z));
    for (const s of [-0.76, 0.76]) b.box(f, 'metal', 0, 0.06, s, L, 0.1, 0.07, { tint: [0.5, 0.48, 0.46] });
    if (ties) for (let k = 0; k < L / 0.7; k++) b.box(f, 'woodG', -L / 2 + k * 0.7, 0.01, 0, 0.22, 0.08, 2.4, { tint: [0.3, 0.26, 0.23] });
  }
  b.mapPolys.push({ kind: 'rail', pts, w: 1.6 });
}
export function mound(b: WorldBuilder, x: number, z: number, r = 1.2, h = 0.55): void {
  const f = b.frame(x, z, b.r() * 6, b.baseH(x, z));
  b.lathe(
    f,
    'snow',
    0,
    0,
    [
      [r, -0.15],
      [r * 0.85, h * 0.35],
      [r * 0.5, h * 0.85],
      [0.01, h],
    ],
    10,
    [0.95, 0.96, 1],
  );
}
/** Schneewehe entlang einer Wand (lokale x-Laenge). */
export function drift(b: WorldBuilder, f: Frame, x: number, z: number, L: number, h = 0.5, d = 1.1): void {
  const n = Math.max(2, Math.round(L / 1.6));
  for (let i = 0; i < n; i++) {
    const a = -L / 2 + (L * i) / n,
      c = -L / 2 + (L * (i + 1)) / n,
      ha = i === 0 ? 0.03 : h * (0.6 + 0.4 * Math.sin(i * 1.7 + f.x)),
      hc = i === n - 1 ? 0.03 : h * (0.6 + 0.4 * Math.sin((i + 1) * 1.7 + f.x));
    b.quad(f, 'snow', [x + a, -0.08, z + d], [x + c, -0.08, z + d], [x + c, hc * 0.55, z + d * 0.4], [x + a, ha * 0.55, z + d * 0.4]);
    b.quad(f, 'snow', [x + a, ha * 0.55, z + d * 0.4], [x + c, hc * 0.55, z + d * 0.4], [x + c, hc, z], [x + a, ha, z]);
  }
}

/** Strassenlautsprecher am Mast («колокольчик»): vier Trichter; Quelle fuer Durchsagen. */
export function loudspeaker(b: WorldBuilder, x: number, z: number, yaw = 0, h = 5.6, y = b.baseH(x, z)): void {
  const f = b.frame(x, z, yaw, y);
  b.cyl(f, 'woodG', 0, 0, 0, 0.11, 0.09, h + 0.5, 8, [0.42, 0.38, 0.32]);
  for (const a of [0, 1]) {
    const g = f.sub(0, h, 0, a * Math.PI);
    b.lathe(
      g.sub(0, 0, 0.12),
      'enamel',
      0,
      0,
      [
        [0.05, 0],
        [0.07, 0.1],
        [0.13, 0.24],
        [0.27, 0.34],
        [0.28, 0.35],
      ],
      14,
      [0.42, 0.45, 0.44],
    );
    b.box(g, 'enamel', 0, 0.05, 0.12, 0.16, 0.2, 0.2, { tint: [0.3, 0.33, 0.33] });
  }
  b.solid(f, 0, 0, 0.24, 0.24, 0, h, { see: true });
  b.spot('speaker', f, 0, h, 0);
}
