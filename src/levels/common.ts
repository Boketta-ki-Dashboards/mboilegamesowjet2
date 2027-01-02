import { Frame, mat4, type WorldBuilder } from '../world/builder';
import type { RGB } from '../world/materials';
import { hall, type BlockInfo, type HallInfo, type HallOpt } from '../world/kit-building';
import { innerWindow, notice, radiator, railing, stairsVis } from '../world/kit-interior';
import { AMBER, bench, fence, outdoorStairs, retaining, streetLamp } from '../world/kit-props';

export type Pt = [number, number];
/** Spielfeldgrenze aus plausiblen Bauten: Zaun mit gesperrten Zufahrten. */
export function closedRoad(b: WorldBuilder, x: number, z: number, yaw: number, w: number, text = 'ПРОЕЗД ЗАКРЫТ'): void {
  const f = b.frame(x, z, yaw, b.baseH(x, z));
  const n = Math.max(2, Math.round(w / 2.2));
  for (let i = 0; i < n; i++) {
    const q = -w / 2 + ((i + 0.5) * w) / n;
    b.prism(
      f.sub(q, 0, 0, Math.PI / 2),
      'concrete',
      [
        [-0.32, 0],
        [0.32, 0],
        [0.14, 0.82],
        [-0.14, 0.82],
      ],
      -w / n / 2 + 0.05,
      w / n / 2 - 0.05,
      { tint: [0.68, 0.68, 0.66], back: true },
    );
  }
  b.box(f, 'enamel', 0, 1.28, 0, Math.min(3.2, w), 0.24, 0.05, { tint: [0.62, 0.1, 0.07] });
  b.sign(f, text, 'street', 0, 1.62, 0.04, 2.4, 0.42);
  for (const s of [-1.3, 1.3]) b.box(f, 'metal', s, 0.9, 0, 0.06, 1.8, 0.06, { tint: [0.3, 0.3, 0.3] });
  b.solid(f, 0, 0, w + 0.4, 0.9, -2, 4, { see: true });
  b.mapPolys.push({
    kind: 'fence',
    pts: [
      [f.px(-w / 2, 0), f.pz(-w / 2, 0)],
      [f.px(w / 2, 0), f.pz(w / 2, 0)],
    ],
    w: 1.4,
  });
}
export function perimeter(b: WorldBuilder, pts: Pt[], kind: 'concrete' | 'mesh' | 'iron' | 'picket' = 'concrete', h = 2.4): void {
  fence(b, pts, kind, h);
}
export function lamps(b: WorldBuilder, L: [number, number, number][], o: Parameters<typeof streetLamp>[4] = {}): void {
  for (const [x, z, y] of L) streetLamp(b, x, z, y, o);
}
export function lampRow(
  b: WorldBuilder,
  a: Pt,
  c: Pt,
  n: number,
  side: number,
  o: Parameters<typeof streetLamp>[4] = {},
  skip: number[] = [],
): void {
  const dx = c[0] - a[0],
    dz = c[1] - a[1],
    l = Math.hypot(dx, dz),
    nx = -dz / l,
    nz = dx / l,
    yaw = Math.atan2(-nx * Math.sign(side), -nz * Math.sign(side));
  for (let i = 0; i < n; i++) {
    if (skip.includes(i)) continue;
    const t = (i + 0.5) / n;
    streetLamp(b, a[0] + dx * t + nx * side, a[1] + dz * t + nz * side, yaw, o);
  }
}
/** Rahmen an der Fassade zwischen zwei Fensterachsen (i = 0..n), Plakatflaeche. */
export const gapAt = (o: BlockInfo, i: number, bay = 3.2, z = 0.02): Frame => o.front(-o.w / 2 + i * bay, z);
export const gapBack = (o: BlockInfo, i: number, bay = 3.2, z = 0.02): Frame => o.back(-o.w / 2 + i * bay, z);
export function stock(b: WorldBuilder, f: Frame, x: number, z: number, ry = 0): void {
  b.prop('steel_frame_shelves_01', f, x, 0.12, z, ry, { s: 1, box: [1.0, 0.5, 1.7] });
  b.prop('russian_food_cans_01', f, x, 0.95, z, ry + 0.2, { s: 1.4 });
}
export function desk(b: WorldBuilder, f: Frame, x: number, y: number, z: number, ry = 0, radio = false): void {
  if (radio) b.spot('radio', f, x, y + 0.9, z);
  const g = f.sub(x, y, z, ry);
  b.prop('metal_office_desk', g, 0, 0, 0, 0, { s: 1, box: [1.5, 0.8, 0.8] });
  b.prop('painted_wooden_chair_01', g, 0.1, 0, -0.85, 0.2, { s: 1 });
  b.lathe(
    g,
    'enamel',
    0.5,
    0,
    [
      [0.08, 0.78],
      [0.02, 0.8],
      [0.015, 1.05],
    ],
    8,
    [0.1, 0.1, 0.1],
  );
  b.lathe(
    g,
    'enamel',
    0.5,
    0.1,
    [
      [0.13, 1.03],
      [0.05, 1.13],
    ],
    10,
    [0.1, 0.3, 0.22],
  );
  b.lathe(
    g,
    'glow',
    0.5,
    0.1,
    [
      [0.001, 1.02],
      [0.06, 1.045],
    ],
    8,
    [1, 0.8, 0.5],
  );
  b.lamp(g, 0.5, 0.98, 0.15, [1, 0.8, 0.5], 2.2, 4);
  if (radio) b.prop('vintage_radio_transceiver', g, -0.35, 0.78, 0, 0.1, { s: 0.7 });
  b.box(g, 'flat', 0.05, 0.785, 0.12, 0.3, 0.006, 0.21, { ry: 0.2, tint: [0.7, 0.66, 0.55] });
}
export function table(b: WorldBuilder, f: Frame, x: number, y: number, z: number, ry = 0, chairs = 2): void {
  const g = f.sub(x, y, z, ry);
  b.prop('WoodenTable_01', g, 0, 0, 0, 0, { s: 1, box: [1.2, 0.6, 0.8] });
  if (chairs > 0) b.prop('painted_wooden_chair_01', g, 0.2, 0, 0.75, 3.0, { s: 1 });
  if (chairs > 1) b.prop('painted_wooden_chair_01', g, -0.25, 0, -0.75, 0.15, { s: 1 });
}
export interface HangLamp {
  x: number;
  z: number;
  y: number;
}
export function factoryLamp(b: WorldBuilder, f: Frame, x: number, y: number, z: number, c: RGB = AMBER, int = 14, group = ''): void {
  b.cyl(f, 'flat', x, y, z, 0.012, 0.012, 1.4, 4, [0.05, 0.05, 0.05], false);
  b.lathe(
    f,
    'enamel',
    x,
    z,
    [
      [0.36, 0],
      [0.12, 0.18],
      [0.06, 0.32],
    ],
    14,
    [0.16, 0.26, 0.24],
    0,
    6.2832,
    y - 0.3,
  );
  b.lathe(
    f,
    'glow',
    x,
    z,
    [
      [0.001, -0.02],
      [0.09, 0.02],
      [0.05, 0.1],
    ],
    8,
    c,
    0,
    6.2832,
    y - 0.3,
  );
  b.lamp(f, x, y - 0.45, z, c, int, 13, { cone: true, group });
}
export function coats(b: WorldBuilder, f: Frame, x: number, y: number, z: number, ry: number, n = 5): void {
  const g = f.sub(x, y, z, ry);
  b.box(g, 'woodD', 0, 1.75, 0.03, n * 0.32, 0.12, 0.04, { tint: [0.5, 0.38, 0.28] });
  for (let i = 0; i < n; i++) {
    const q = (i - (n - 1) / 2) * 0.32;
    b.box(g, 'chrome', q, 1.72, 0.09, 0.02, 0.02, 0.1);
    if (b.r() < 0.7) {
      const t: RGB = [
        [0.1, 0.1, 0.11],
        [0.16, 0.13, 0.1],
        [0.12, 0.14, 0.12],
      ][Math.floor(b.r() * 3)] as RGB;
      b.lathe(
        g,
        'cloth',
        q,
        0.13,
        [
          [0.17, 0.55],
          [0.15, 1.1],
          [0.16, 1.5],
          [0.05, 1.7],
        ],
        8,
        t,
      );
    }
  }
}
/** Abfahrtshalle/Ausgangsgebaeude mit zwei Eingaengen, hinterer Ausgang gesperrt bis 9/9. */
export function terminal(
  b: WorldBuilder,
  x: number,
  z: number,
  yaw: number,
  o: {
    w?: number;
    d?: number;
    h?: number;
    mat: HallOpt['mat'];
    tint?: RGB;
    roof?: HallOpt['roof'];
    title: string;
    name: string;
    dado?: RGB;
    poster?: string;
    portico?: boolean;
  },
): HallInfo {
  const w = o.w ?? 15,
    d = o.d ?? 9,
    h = o.h ?? 4.6,
    W = w / 2 - 0.35,
    D = d / 2 - 0.3;
  const T = hall(b, x, z, yaw, {
    w,
    d,
    h,
    mat: o.mat,
    tint: o.tint,
    roof: o.roof,
    name: o.name,
    lit: 0.9,
    front: [
      { x: -w * 0.3, y: 0.95, w: w * 0.24, h: 2.1, k: 'shop', lit: true },
      { x: 0, y: 0.08, w: 1.7, h: 2.22, k: 'hole' },
      { x: w * 0.2, y: 0.95, w: w * 0.13, h: 2.1, k: 'shop', lit: true },
      // Zweiter Eingang fuer den gedeckten Fluchtweg
      { x: w * 0.36, y: 0.08, w: 1.46, h: 2.22, k: 'hole' },
    ],
    back: [
      { x: 0, y: 0.08, w: 2.2, h: 2.4, k: 'hole' },
      { x: -w * 0.32, y: 1.2, w: 1.6, h: 1.7, k: 'win3', lit: true },
      { x: w * 0.32, y: 1.2, w: 1.6, h: 1.7, k: 'win3', lit: true },
    ],
    left: [{ x: 0, y: 1.3, w: 1.5, h: 1.6, k: 'win3' }],
    right: [{ x: 0, y: 1.3, w: 1.5, h: 1.6, k: 'win3' }],
    rooms: [{ x0: -W, x1: W, z0: -D, z1: D, h: 3.5, floor: 'tile', dado: o.dado }],
    gaps: [
      { x0: -0.85, x1: 0.85, z0: D, z1: d / 2, h: 2.2, door: 'glass', double: true },
      { x0: w * 0.36 - 0.73, x1: w * 0.36 + 0.73, z0: D, z1: d / 2, h: 2.2, door: 'wood' },
      { x0: -1.1, x1: 1.1, z0: -d / 2, z1: -D, h: 2.4 },
    ],
  });
  const f = T.f;
  b.within(T.zone, () => {
    b.door(f, 0, 0.12, -d / 2 + 0.15, 0, 2.2, 2.38, 'grate', { double: true, locked: 'exit' });
    if (o.poster) b.poster(9, f, W, 1.65, D * 0.1, -Math.PI / 2, o.poster);
    else notice(b, f, W, 1.7, D * 0.1, -Math.PI / 2, 1.5, 1.05, 'СХЕМА');
    for (const q of [-1, 1]) {
      const g = f.sub(q * W * 0.55, 0.12, -D * 0.1);
      b.prop('painted_wooden_bench', g, 0, 0, 0, 0, { s: 1.2, box: [1.6, 0.6, 0.9] });
    }
    b.box(f, 'woodD', -W + 0.5, 0.67, D * 0.55, 0.9, 1.1, 2.0, { tint: [0.6, 0.45, 0.32] });
    b.box(f, 'glass', -W + 0.5, 1.6, D * 0.55, 0.05, 0.8, 2.0, { tint: [0.6, 0.7, 0.7] });
    b.solid(f, -W + 0.5, D * 0.55, 0.9, 2.0, 0, 2.2, { see: true });
    b.sign(f, 'КАССА', 'shop', -W + 0.98, 2.25, D * 0.55, 1.1, 0.28, Math.PI / 2);
    notice(b, f, W * 0.6, 1.7, -D, 0, 1.8, 1.1, 'РАСПИСАНИЕ');
    b.prop('wall_clock', f, -W * 0.55, 2.75, -D + 0.02, 0, { s: 1 });
    innerWindow(b, f, -W, 1.9, -D * 0.4, Math.PI / 2, 1.4, 1.4);
    radiator(b, f, -W, 0.12, -D * 0.4, Math.PI / 2);
    b.locker(f, W - 0.33, 0.12, -D + 0.75, -Math.PI / 2);
  });
  b.sign(T.F, o.title, 'neon', 0, h - 0.55, 0.06, Math.min(w * 0.8, o.title.length * 0.7), 0.85);
  b.sign(T.B, 'ВЫХОД', 'dark', 0, 2.75, 0.03, 1.4, 0.36);
  b.lamp(T.F, 0, 2.9, 1.6, [1, 0.8, 0.55], 14, 12, { group: 'exit' });
  b.lamp(T.B, 0, 2.9, 1.8, [1, 0.35, 0.2], 14, 12, { group: 'exit' });
  b.box(T.B, 'glow', 0, 3.05, 0.1, 0.9, 0.06, 0.08, { tint: [1, 0.3, 0.16] });
  const e = T.B;
  b.exit = { x: e.px(0, 3.2), y: e.y, z: e.pz(0, 3.2), r: 2.4 };
  return T;
}
/** Freistehendes Ausgangstor in einer Mauer; Ausgangspunkt liegt dahinter. */
export function exitGate(
  b: WorldBuilder,
  x: number,
  z: number,
  yaw: number,
  o: { w?: number; h?: number; title: string; mat?: HallOpt['mat']; tint?: RGB; /** 1 = zweiter Ausgang */ way?: number; star?: boolean },
): Frame {
  const f = b.frame(x, z, yaw, b.baseH(x, z)),
    w = o.w ?? 4.4,
    h = o.h ?? 4.2,
    m = o.mat ?? 'brickR';
  b.flatten(f, 0, 0, w + 4, 9, 3);
  for (const s of [-1, 1]) {
    b.box(f, m, s * (w / 2 + 0.55), h / 2, 0, 1.1, h, 1.1, { tint: o.tint });
    b.box(f, 'concrete', s * (w / 2 + 0.55), h + 0.12, 0, 1.4, 0.24, 1.4, { tint: [0.66, 0.66, 0.64] });
    b.solid(f, s * (w / 2 + 0.55), 0, 1.1, 1.1, -1, h);
    if (o.star !== false) b.star(f, 'enamel', s * (w / 2 + 0.55), h * 0.66, 0.56, 0.36, 0.08, [0.62, 0.06, 0.05]);
  }
  b.box(f, m, 0, h + 0.55, 0, w + 2.2, 0.9, 0.7, { tint: o.tint });
  b.sign(f, o.title, 'gold', 0, h + 0.55, 0.36, w * 0.95, 0.62);
  b.door(f, 0, 0, 0, 0, w, 3.0, 'grate', { double: true, locked: 'exit', way: o.way });
  b.lamp(f, 0, h - 0.2, 1.4, [1, 0.4, 0.22], 16, 13, { group: 'exit' });
  b.lamp(f, 0, h - 0.2, -2.2, [1, 0.6, 0.35], 14, 12, { group: 'exit' });
  for (const s of [-1, 1])
    b.lathe(
      f,
      'glow',
      s * (w / 2 + 0.55),
      0,
      [
        [0.001, 0],
        [0.16, 0.12],
        [0.14, 0.3],
        [0.001, 0.38],
      ],
      10,
      [1, 0.45, 0.25],
      0,
      6.2832,
      h + 0.24,
    );
  const e = { x: f.px(0, -3.4), y: f.y, z: f.pz(0, -3.4), r: 2.2 };
  if (o.way) b.exit2 = e;
  else b.exit = e;
  b.mapRect('stairs', f, 0, 0, w, 0.8);
  return f;
}
export function yardBenches(b: WorldBuilder, L: [number, number, number][]): void {
  for (const [x, z, y] of L) bench(b, x, z, y);
}
/** Foerderturm (Kopjor) als Bergbau-Landmarke mit rotem Stern. */
export function headframe(b: WorldBuilder, x: number, z: number, yaw: number, h = 34): void {
  b.spots.push({ kind: 'plant', x, y: h * 0.4, z, zone: 0 });
  const f = b.frame(x, z, yaw, b.baseH(x, z)),
    t: RGB = [0.1, 0.1, 0.11];
  const L = (a: [number, number, number], c: [number, number, number], r = 0.2): void => b.tube(f, 'flat', [a, c], r, 4, t);
  for (const s of [-1, 1]) for (const q of [-1, 1]) L([s * 3, 0, q * 3], [s * 2, h * 0.86, q * 2], 0.26);
  for (let i = 0; i < 7; i++) {
    const a = i / 7,
      c = (i + 1) / 7,
      wa = 3 - a,
      wc = 3 - c,
      ya = h * 0.86 * a,
      yc = h * 0.86 * c;
    for (const s of [-1, 1]) {
      L([s * wa, ya, -wa], [s * wc, yc, wc], 0.1);
      L([-wa, ya, s * wa], [wc, yc, s * wc], 0.1);
      L([s * wc, yc, -wc], [s * wc, yc, wc], 0.1);
      L([-wc, yc, s * wc], [wc, yc, s * wc], 0.1);
    }
  }
  for (const s of [-1, 1]) L([s * 2.2, h * 0.84, 2], [s * 3, 0, 17], 0.3);
  b.box(f, 'corr', 0, h * 0.88, 0, 5.4, 1.2, 5.4, { tint: [0.25, 0.25, 0.26] });
  for (const s of [-1, 1]) {
    const g = f.sub(s * 0.9, h * 0.95, 0, Math.PI / 2);
    b.tube(
      g,
      'flat',
      Array.from({ length: 19 }, (_, i) => [Math.cos(i * 0.349) * 2.1, Math.sin(i * 0.349) * 2.1, 0] as [number, number, number]),
      0.13,
      5,
      t,
    );
    for (let i = 0; i < 4; i++)
      b.tube(
        g,
        'flat',
        [
          [Math.cos(i * 0.785) * 2.1, Math.sin(i * 0.785) * 2.1, 0],
          [-Math.cos(i * 0.785) * 2.1, -Math.sin(i * 0.785) * 2.1, 0],
        ],
        0.05,
        4,
        t,
      );
  }
  for (const q of [0, Math.PI]) b.star(f.sub(0, 0, 0, q), 'glow', 0, h + 3.2, 0, 1.5, 0.25, [0.9, 0.06, 0.04]);
  b.box(f, 'flat', 0, h + 1.2, 0, 0.12, 2.4, 0.12, { tint: t });
  b.box(f, 'brickR', 9, 5, 2, 9, 10, 14, { tint: [0.4, 0.38, 0.37] });
  b.solid(f, 9, 2, 9, 14, -1, 10);
  b.box(f, 'corr', 5, 13, 2, 3, 2.4, 14, { rz: 0.5, tint: [0.3, 0.3, 0.3] });
  b.lamps.push({
    x,
    y: f.y + h + 3,
    z,
    color: [1, 0.08, 0.05],
    int: 0,
    range: 1,
    kind: 'accent',
    group: 'star',
    zone: 0,
    cone: false,
    phase: 0,
  });
}
/** Reine Fernsilhouetten ausserhalb des Spielfelds. */
export function farBlock(
  b: WorldBuilder,
  x: number,
  z: number,
  yaw: number,
  w: number,
  h: number,
  d = 12,
  lit = 0.12,
  tint: RGB = [0.3, 0.32, 0.36],
): void {
  const f = b.frame(x, z, yaw, b.baseH(Math.max(-130, Math.min(130, x)), Math.max(-130, Math.min(130, z))));
  b.box(f, 'panel', 0, h / 2, 0, w, h, d, { tint, skip: 'b' });
  // Ragt so ein Block ins Spielfeld, ist er wirklich fest
  b.solid(f, 0, 0, w, d, -2, h);
  b.box(f, 'concrete', 0, h + 0.3, 0, w + 0.4, 0.6, d + 0.4, { tint: [tint[0] * 0.8, tint[1] * 0.8, tint[2] * 0.8] });
  const fl = Math.floor(h / 2.9),
    n = Math.floor(w / 3.2);
  for (const s of [1, -1])
    for (let j = 0; j < fl; j++)
      for (let i = 0; i < n; i++) {
        const L = b.r() < lit;
        b.box(f, L ? 'winLit' : 'winDark', -w / 2 + ((i + 0.5) * w) / n, 1.7 + j * 2.9, (s * d) / 2, 1.4, 1.4, 0.06, {
          uv: 8,
          tint: L ? [0.95, 0.66, 0.36] : [0.8, 0.9, 1],
          skip: 'tblr' + (s > 0 ? 'k' : 'f'),
        });
      }
}
export const statueAt = (b: WorldBuilder, name: string, f: Frame, s: number): void => {
  b.props.push({ name: 'statue:' + name, m: mat4(f, s), zone: 0, bronze: true });
};

/** Gelaendekante entlang x bei z = edge. Oben liegt bei +z, mit flip bei -z. Stuetzmauer mit Luecken, Treppen auf der unteren Seite. */
export function terrace(
  b: WorldBuilder,
  edge: number,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  /** `flat` = nur eine Luecke im Gelaender, zum Beispiel fuer einen Steg */ stairs: {
    x: number;
    w: number;
    run?: number;
    flat?: boolean;
  }[],
  mat: 'graniteW' | 'concrete' | 'stone' | 'brickR' | 'brickW' = 'graniteW',
  tint: RGB = [0.62, 0.62, 0.62],
  flip = false,
): Frame[] {
  let x = x0;
  const S = [...stairs].sort((a, c) => a.x - c.x),
    out: Frame[] = [],
    sg = flip ? -1 : 1;
  for (const s of S) {
    if (s.x - s.w / 2 - 0.1 > x)
      retaining(
        b,
        [
          [x, edge],
          [s.x - s.w / 2 - 0.12, edge],
        ],
        y0,
        y1,
        mat,
        true,
        tint,
      );
    x = s.x + s.w / 2 + 0.12;
    if (s.flat) {
      const g = new Frame(s.x, 0, edge, 0);
      b.box(g, mat, 0, (y0 + y1) / 2 - 0.1, 0, s.w + 0.3, y1 - y0, 0.6, { tint });
      b.solid(g, 0, 0, s.w + 0.3, 0.5, y0 - 1, y1 - 0.05);
      continue;
    }
    const run = s.run ?? (y1 - y0) * 1.95;
    out.push(outdoorStairs(b, s.x, edge - (sg * run) / 2, flip ? 0 : Math.PI, s.w, run, y0, y1));
    const f = new Frame(s.x, 0, edge, flip ? Math.PI : 0);
    b.box(f, 'granite', 0, y1 - 0.1, 0.95, s.w, 0.24, 2.1, { tint: [0.7, 0.7, 0.7] });
    b.walk(f, 0, 0.95, s.w, 2.2, y1 + 0.02, y1 + 0.02, 'stone');
    for (const q of [-1, 1]) {
      b.box(f, mat, q * (s.w / 2 + 0.28), (y0 + y1) / 2 - 0.2, -run / 2, 0.36, y1 - y0 + 0.6, run, { tint });
      b.solid(f, q * (s.w / 2 + 0.28), -run / 2, 0.4, run, y0 - 1, y1 + 0.2);
    }
  }
  if (x1 > x)
    retaining(
      b,
      [
        [x, edge],
        [x1, edge],
      ],
      y0,
      y1,
      mat,
      true,
      tint,
    );
  return out;
}
/** Fussgaengerunterfuehrung entlang z unter einer Strasse. Treppen oeffnen sich an beiden Enden nach aussen. */
export function underpass(
  b: WorldBuilder,
  x: number,
  zc: number,
  half: number,
  o: { w?: number; depth?: number; run?: number; name?: string; sign?: string } = {},
): { zone: number; f: Frame } {
  const w = o.w ?? 4,
    D = o.depth ?? 3.5,
    run = o.run ?? 6.6,
    f = new Frame(x, 0, zc, 0),
    zone = b.room(o.name ?? 'Подземный переход', new Frame(x, -D, zc, 0), 0, 0, half + 4, D - 0.4),
    T: RGB = [0.8, 0.86, 0.84];
  b.within(zone, () => {
    b.quad(f, 'terr', [-w / 2, -D, half], [w / 2, -D, half], [w / 2, -D, -half], [-w / 2, -D, -half], { tint: [0.8, 0.8, 0.78] });
    b.quad(f, 'plaster2', [-w / 2, -0.72, -half], [w / 2, -0.72, -half], [w / 2, -0.72, half], [-w / 2, -0.72, half], {
      tint: [0.6, 0.6, 0.58],
    });
    b.walk(f, 0, 0, w + 0.1, half * 2 + 0.1, -D, -D, 'stone');
    for (const s of [-1, 1]) {
      b.quad(
        f,
        'tileW',
        s < 0 ? [-w / 2, -D, half] : [w / 2, -D, -half],
        s < 0 ? [-w / 2, -D, -half] : [w / 2, -D, half],
        s < 0 ? [-w / 2, -0.72, -half] : [w / 2, -0.72, half],
        s < 0 ? [-w / 2, -0.72, half] : [w / 2, -0.72, -half],
        { tint: T },
      );
      b.solid(f, s * (w / 2 + 0.2), 0, 0.4, half * 2, -D - 1, -0.6);
    }
    for (let i = 0; i < Math.round(half / 3.2); i++) {
      const z = -half + (half * 2 * (i + 0.5)) / Math.round(half / 3.2);
      b.box(f, 'metal', 0, -0.78, z, 0.3, 0.08, 1.3, { tint: [0.2, 0.2, 0.2] });
      b.box(f, 'glow', 0, -0.84, z, 0.16, 0.05, 1.1, { tint: [0.8, 0.95, 1] });
      b.lamp(f, 0, -1.05, z, [0.8, 0.94, 1], 5, 8);
    }
  });
  for (const s of [-1, 1]) {
    const g = new Frame(x, 0, zc + s * (half + run / 2), s > 0 ? 0 : Math.PI);
    b.portal(zone, f, 0, -D / 2, s * half, s > 0 ? 0 : Math.PI, w, D);
    b.holes.push({
      x0: x - w / 2 - 0.05,
      x1: x + w / 2 + 0.05,
      z0: Math.min(zc + s * half, zc + s * (half + run)),
      z1: Math.max(zc + s * half, zc + s * (half + run)),
    });
    stairsVis(b, g, -w / 2, w / 2, run / 2, -run / 2, 0.02, -D, 'granite', false);
    b.walk(g, 0, 0, w, run + 0.06, -D, 0.02, 'stone');
    for (const q of [-1, 1]) {
      const h = new Frame(g.px((q * w) / 2, 0), 0, g.pz((q * w) / 2, 0), g.yaw + (q < 0 ? Math.PI / 2 : -Math.PI / 2));
      b.quad(h, 'graniteW', [-run / 2, -D, 0], [run / 2, -D, 0], [run / 2, 0.1, 0], [-run / 2, 0.1, 0], { tint: [0.7, 0.68, 0.66] });
      b.box(g, 'graniteW', q * (w / 2 + 0.2), 0.45, 0, 0.4, 1.0, run + 0.4, { tint: [0.66, 0.62, 0.6] });
      b.solid(g, q * (w / 2 + 0.2), 0, 0.4, run + 0.4, -D - 1, 1.0, { see: true });
      railing(
        b,
        g,
        [
          [q * (w / 2 - 0.12), 0.02, run / 2],
          [q * (w / 2 - 0.12), -D, -run / 2],
        ],
        0.9,
        1.2,
        false,
      );
    }
    b.box(g, 'graniteW', 0, -0.05, -run / 2 - 0.2, w + 0.8, 1.35, 0.4, { tint: [0.66, 0.62, 0.6] });
    b.solid(g, 0, -run / 2 - 0.2, w + 0.8, 0.4, -0.6, 1.0, { see: true });
    b.sign(g, o.sign ?? 'ПЕРЕХОД', 'street', 0, 0.28, -run / 2 + 0.02, 1.8, 0.36);
    b.lamp(g, 0, 2.2, -run / 2 + 1, [0.8, 0.94, 1], 9, 9);
    for (const q of [-1, 1]) {
      b.cyl(g, 'metal', q * (w / 2 + 0.2), 0.9, run / 2, 0.05, 0.04, 2.1, 7, [0.25, 0.27, 0.28]);
      b.lathe(
        g,
        'glow',
        q * (w / 2 + 0.2),
        run / 2,
        [
          [0.001, 3],
          [0.15, 3.1],
          [0.15, 3.3],
          [0.001, 3.4],
        ],
        10,
        [0.8, 0.94, 1],
      );
    }
    b.mapRect('stairs', g, 0, 0, w, run);
  }
  b.roofMask(f, 0, 0, w, half * 2, -0.6);
  b.mapPolys.push({
    kind: 'room',
    pts: [
      [x - w / 2, zc - half],
      [x + w / 2, zc - half],
      [x + w / 2, zc + half],
      [x - w / 2, zc + half],
    ],
  });
  return { zone, f };
}
/** Wasserflaeche mit Kante. */
export function water(b: WorldBuilder, x0: number, x1: number, z0: number, z1: number, y: number): void {
  const f = new Frame(0, 0, 0, 0),
    n = 6;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const a = x0 + ((x1 - x0) * i) / n,
        c = x0 + ((x1 - x0) * (i + 1)) / n,
        d = z0 + ((z1 - z0) * j) / n,
        e = z0 + ((z1 - z0) * (j + 1)) / n;
      b.quad(f, 'water', [a, y, e], [c, y, e], [c, y, d], [a, y, d]);
    }
  // Niemand laeuft auf dem Grund: Gesperrt ist nur, wer tiefer als knietief stuende; Stege und Kais darueber bleiben frei
  b.solid(f, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y - 8, y - 0.35, { see: true });
  b.mapPolys.unshift({
    kind: 'water',
    pts: [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ],
  });
}
export const shelfRow = (
  b: WorldBuilder,
  f: Frame,
  x0: number,
  x1: number,
  y: number,
  z: number,
  ry: number,
  n: number,
  name = 'wooden_bookshelf_worn',
): void => {
  for (let i = 0; i < n; i++) b.prop(name, f, x0 + ((x1 - x0) * (i + 0.5)) / n, y, z, ry, { s: 1.05, box: [1.2, 0.45, 1.9] });
};
