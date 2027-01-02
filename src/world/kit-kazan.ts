import { Frame, type WorldBuilder } from './builder';
import type { Mat, RGB } from './materials';
import { railing } from './kit-interior';
import { AMBER, SODA } from './kit-props';
import { polar } from './kit-far';
import { lancet } from './kit-ural';

/**
 * Kasan im Winter 1976. Was hier steht, stand damals: Kreml mit weisser Mauer, Spasski-Turm (1556), Soejembikae-Turm,
 * Verkuendigungskathedrale, Glockenturm der Epiphanienkirche (1897), Mardschani-Moschee (1770), Universitaet, Zirkus (1967), der
 * Bogen am Schwarzen See. Die Kul-Scharif-Moschee und alles nach 1976 fehlt mit Absicht. Nach Ansichten vereinfacht.
 */
const CHALK: RGB = [0.96, 0.95, 0.92],
  TENT: RGB = [0.34, 0.42, 0.36],
  RED: RGB = [0.66, 0.34, 0.28];

const pyramid = (b: WorldBuilder, f: Frame, mat: Mat, y: number, r: number, h: number, n: number, tint: RGB, top = 0.05): void =>
  b.lathe(
    f,
    mat,
    0,
    0,
    [
      [r, y],
      [r * 0.55 + top * 0.45, y + h * 0.42],
      [top, y + h],
    ],
    n,
    tint,
  );

/** Mauerzug mit Blendboegen, Schiessscharten und Holzdach auf Stuetzen. */
export function kremlinWall(b: WorldBuilder, a: [number, number], c: [number, number], h = 5.6, y = 0): void {
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]),
    f = new Frame((a[0] + c[0]) / 2, y, (a[1] + c[1]) / 2, Math.atan2(-(c[1] - a[1]), c[0] - a[0])),
    n = Math.max(1, Math.round(L / 3.4)),
    w = L / n;
  b.box(f, 'plaster2', 0, h / 2 - 1.4, 0, L, h + 2.8, 1.4, { tint: CHALK });
  b.box(f, 'plaster2', 0, 0.3, 0, L, 1.1, 1.8, { tint: [0.84, 0.83, 0.8] });
  for (const s of [-1, 1]) {
    const g = f.sub(0, 0, s * 0.7, s > 0 ? 0 : Math.PI);
    for (let i = 0; i < n; i++) {
      const x = -L / 2 + (i + 0.5) * w;
      b.box(g, 'plaster2', x - w / 2, h / 2, 0.06, 0.34, h, 0.16, { tint: [0.9, 0.89, 0.86], skip: 'k' });
      b.box(g, 'flat', x, h - 1.25, 0.012, 0.16, 0.66, 0.02, { tint: [0.06, 0.06, 0.07], skip: 'kb' });
    }
    b.box(g, 'plaster2', 0, h - 0.06, 0.1, L, 0.24, 0.3, { tint: [0.9, 0.89, 0.86], skip: 'k' });
  }
  // Satteldach aus Brettern
  for (const s of [-1, 1])
    b.quad(
      f,
      'woodG',
      s > 0 ? [-L / 2, h + 0.3, 1.1] : [L / 2, h + 0.3, -1.1],
      s > 0 ? [L / 2, h + 0.3, 1.1] : [-L / 2, h + 0.3, -1.1],
      s > 0 ? [L / 2, h + 1.25, 0] : [-L / 2, h + 1.25, 0],
      s > 0 ? [-L / 2, h + 1.25, 0] : [L / 2, h + 1.25, 0],
      { tint: [0.34, 0.3, 0.26] },
    );
  b.solid(f, 0, 0, L, 1.5, -3, h + 1);
  b.mapPolys.push({ kind: 'fence', pts: [a, c], w: 1.6 });
}
/** Runder Eckturm mit Zeltdach */
export function roundTower(b: WorldBuilder, x: number, z: number, y: number, r = 3.4, h = 8): void {
  const f = new Frame(x, y, z, 0);
  b.lathe(
    f,
    'plaster2',
    0,
    0,
    [
      [r + 0.35, -3],
      [r + 0.3, 0.6],
      [r, 0.9],
      [r, h - 0.9],
      [r + 0.35, h - 0.5],
      [r + 0.35, h],
      [r, h + 0.05],
    ],
    24,
    CHALK,
  );
  pyramid(b, f, 'woodG', h, r + 0.55, 4.6, 12, [0.34, 0.3, 0.26]);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.283,
      g = f.sub(Math.sin(a) * r, 0, Math.cos(a) * r, a);
    b.box(g, 'flat', 0, h - 1.9, 0.02, 0.2, 0.7, 0.06, { tint: [0.06, 0.06, 0.07], skip: 'kb' });
    b.box(g, 'flat', 0, 3.4, 0.02, 0.2, 0.7, 0.06, { tint: [0.06, 0.06, 0.07], skip: 'kb' });
  }
  // Rund: zwei gekreuzte Quadrate bis an den Sockel
  for (const a of [0, Math.PI / 4]) b.solid(f.sub(0, 0, 0, a), 0, 0, (r + 0.3) * 1.88, (r + 0.3) * 1.88, -3, h + 2);
  b.mapRect('building', f, 0, 0, r * 1.8, r * 1.8);
}
/** Spasski-Turm: weisser Torturm mit Uhr und Zeltspitze; die Durchfahrt laeuft entlang der lokalen z-Achse. */
export function spasskaya(b: WorldBuilder, x: number, z: number, yaw: number, y: number): Frame {
  const f = new Frame(x, y, z, yaw),
    W = 9.6,
    D = 8,
    gw = 3.8,
    H = 11;
  for (const s of [-1, 1]) {
    b.box(f, 'plaster2', s * (W / 4 + gw / 4), H / 2 - 1, 0, W / 2 - gw / 2, H + 2, D, { tint: CHALK });
    b.solid(f, s * (W / 4 + gw / 4), 0, W / 2 - gw / 2, D, -3, H);
  }
  b.box(f, 'plaster2', 0, (H + 4.4) / 2, 0, gw + 0.02, H - 4.4, D, { tint: CHALK });
  b.solid(f, 0, 0, gw, D, 4.4, H);
  b.roofMask(f, 0, 0, W, D, 4.4);
  for (const s of [-1, 1]) {
    const g = f.sub(0, 0, (s * D) / 2, s > 0 ? 0 : Math.PI);
    // Torbogen, Ikonennische, Lisenen
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * ((i + 0.5) / 7);
      b.box(g, 'plaster2', Math.cos(a) * (gw / 2 + 0.2), 3.2 + Math.sin(a) * 1.35, 0.1, 0.9, 0.34, 0.3, {
        tint: [0.86, 0.85, 0.82],
        rz: a - Math.PI / 2,
      });
    }
    for (const q of [-1, 1]) {
      b.box(g, 'plaster2', q * (W / 2 - 0.35), H / 2, 0.08, 0.6, H, 0.2, { tint: [0.9, 0.89, 0.86], skip: 'k' });
      b.box(g, 'plaster2', q * (gw / 2 + 0.3), 1.6, 0.08, 0.5, 3.2, 0.2, { tint: [0.9, 0.89, 0.86], skip: 'k' });
    }
    b.box(g, 'plaster2', 0, H - 0.1, 0.16, W + 0.3, 0.4, 0.36, { tint: [0.88, 0.87, 0.84], skip: 'k' });
    b.box(g, 'plaster2', 0, 6.1, 0.08, W - 0.6, 0.26, 0.2, { tint: [0.88, 0.87, 0.84], skip: 'k' });
  }
  // Drei schmaler werdende Achteckgeschosse, Uhr, Zelt, Stern
  const tier = (r: number, y0: number, h: number, mat: Mat, t: RGB): void =>
    b.lathe(
      f,
      mat,
      0,
      0,
      [
        [r, y0],
        [r, y0 + h - 0.3],
        [r + 0.3, y0 + h - 0.25],
        [r + 0.3, y0 + h],
        [r * 0.7, y0 + h + 0.05],
      ],
      8,
      t,
    );
  tier(3.9, H, 5.2, 'plaster2', CHALK);
  tier(3.1, H + 5.2, 4.2, 'plaster2', CHALK);
  tier(2.4, H + 9.4, 3, 'brickR', RED);
  pyramid(b, f, 'sheet', H + 12.4, 2.6, 7, 8, TENT, 0.12);
  for (let i = 0; i < 4; i++) {
    const g = f.sub(Math.sin((i * Math.PI) / 2) * 3.0, H + 7.2, Math.cos((i * Math.PI) / 2) * 3.0, (i * Math.PI) / 2);
    b.disc(g, 'enamel', 0, 0, 0, 1.15, 0.12, 24, [0.06, 0.08, 0.1]);
    b.sign(g, '23:12', 'clock', 0, 0, 0.1, 2, 2);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283 + 0.39,
      g = f.sub(Math.sin(a) * 2.25, H + 10.7, Math.cos(a) * 2.25, a);
    b.box(g, 'flat', 0, 0, 0, 0.7, 1.5, 0.1, { tint: [0.05, 0.05, 0.06], skip: 'kb' });
  }
  b.star(f, 'glow', 0, H + 20.1, 0, 0.75, 0.16, [1, 0.2, 0.12]);
  b.lamp(f, 0, H + 20, 1, [1, 0.3, 0.2], 10, 18, { kind: 'accent' });
  for (const s of [-1, 1]) {
    b.lamp(f, 0, 3.9, s * (D / 2 + 1), AMBER, 12, 13);
    b.lamp(f, 5.5, 0.8, s * (D / 2 + 5), [0.95, 0.97, 1], 34, 30, { kind: 'accent' });
  }
  b.mapRect('culture', f, -(W + gw) / 4, 0, (W - gw) / 2, D);
  b.mapRect('culture', f, (W + gw) / 4, 0, (W - gw) / 2, D);
  b.landmarks.push({ x, z, name: 'СПАССКАЯ' });
  return f;
}
/** Soejembikae-Turm: sieben Stufen aus rotem Backstein, leicht geneigt, oben die goldene Kugel. */
export function soyembika(b: WorldBuilder, x: number, z: number, y: number): void {
  const f = new Frame(x, y, z, 0.1),
    T: [number, number][] = [
      [9.6, 6.2],
      [8, 5],
      [6.4, 4.4],
      [5, 3.4],
      [4, 2.8],
      [3.1, 2.4],
    ];
  let h = 0;
  T.forEach(([w, t], i) => {
    // Jede Stufe rueckt ein wenig nach Nordosten: der Turm lehnt sich
    const lean = h * 0.022,
      g = f.sub(lean, h, -lean * 0.7, 0);
    if (i < 3) {
      b.box(g, 'brickR', 0, t / 2 - (i ? 0 : 1), 0, w, t + (i ? 0 : 2), w, { tint: RED });
      for (let k = 0; k < 4; k++) {
        const q = g.sub(Math.sin((k * Math.PI) / 2) * (w / 2), 0, Math.cos((k * Math.PI) / 2) * (w / 2), (k * Math.PI) / 2);
        for (const s of [-1, 1])
          b.box(q, 'plaster2', s * (w / 2 - 0.3), t / 2, 0.06, 0.4, t, 0.16, { tint: [0.84, 0.74, 0.66], skip: 'k' });
        b.box(q, 'plaster2', 0, t - 0.14, 0.1, w + 0.2, 0.28, 0.24, { tint: [0.84, 0.74, 0.66], skip: 'k' });
        b.box(q, 'flat', 0, t * 0.48, 0.02, i ? 0.9 : 2.2, i ? 1.9 : 3.4, 0.06, { tint: [0.05, 0.045, 0.05], skip: 'kb' });
      }
    } else
      b.lathe(
        g,
        'brickR',
        0,
        0,
        [
          [w / 2, 0],
          [w / 2, t - 0.25],
          [w / 2 + 0.22, t - 0.2],
          [w / 2 + 0.22, t],
          [w / 2 - 0.4, t + 0.02],
        ],
        8,
        RED,
      );
    h += t;
  });
  const g = f.sub(h * 0.022, 0, -h * 0.016, 0);
  pyramid(b, g, 'sheet', h, 1.7, 6.6, 8, TENT, 0.06);
  b.rod(g, 'metal', 0, h + 7.6, 0, 0.05, 0.04, 2.2, 6, [0.5, 0.45, 0.3]);
  b.lathe(
    g,
    'gold',
    0,
    0,
    [
      [0.01, h + 7.4],
      [0.3, h + 7.7],
      [0.01, h + 8.05],
    ],
    12,
    [1, 0.78, 0.3],
  );
  b.solid(f, 0, 0, 9.4, 9.4, -3, 8);
  b.lamp(f, 7.2, 1, 7.4, [1, 0.86, 0.66], 44, 34, { kind: 'accent' });
  b.lamp(f, -7.2, 1, 7.4, [1, 0.8, 0.56], 26, 26, { kind: 'accent' });
  b.mapRect('culture', f, 0, 0, 9.6, 9.6);
  b.landmarks.push({ x, z, name: 'СЮЮМБИКЕ' });
}
/** Kuppeln der Verkuendigungskathedrale auf einem Hallendach */
export function domes(b: WorldBuilder, f: Frame, y: number): void {
  const dome = (x: number, z: number, r: number, h: number, t: RGB): void => {
    const g = f.sub(x, y, z, 0);
    b.lathe(
      g,
      'plaster2',
      0,
      0,
      [
        [r * 0.78, 0],
        [r * 0.78, h],
        [r * 0.9, h + 0.05],
      ],
      16,
      CHALK,
    );
    b.lathe(
      g,
      'sheet',
      0,
      0,
      [
        [r * 0.9, h],
        [r, h + r * 0.45],
        [r * 0.86, h + r * 1.05],
        [r * 0.4, h + r * 1.55],
        [r * 0.1, h + r * 1.85],
        [0.03, h + r * 2.2],
      ],
      18,
      t,
    );
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.283,
        q = g.sub(Math.sin(a) * r * 0.78, 0, Math.cos(a) * r * 0.78, a);
      b.box(q, 'flat', 0, h * 0.5, 0.02, r * 0.18, h * 0.6, 0.05, { tint: [0.05, 0.05, 0.07], skip: 'kb' });
    }
  };
  dome(0, 0, 2.2, 3.2, [0.62, 0.55, 0.3]);
  for (const [x, z] of [
    [-5, -3.4],
    [5, -3.4],
    [-5, 3.4],
    [5, 3.4],
  ])
    dome(x, z, 1.35, 2.4, [0.24, 0.38, 0.52]);
}
/** Glockenturm der Epiphanienkirche: roter Backstein, vier Geschosse, offene Glockenstube, schlanke Spitze */
export function bellTower(b: WorldBuilder, x: number, z: number, yaw: number): void {
  const f = b.frame(x, z, yaw),
    K: RGB = [0.72, 0.4, 0.32];
  b.flatten(f, 0, 0, 10, 10, 2);
  let h = 0;
  for (const [w, t] of [
    [7.4, 8],
    [6.4, 6],
  ]) {
    b.box(f, 'brickR', 0, h + t / 2, 0, w, t, w, { tint: K });
    for (let k = 0; k < 4; k++) {
      const q = f.sub(Math.sin((k * Math.PI) / 2) * (w / 2), h, Math.cos((k * Math.PI) / 2) * (w / 2), (k * Math.PI) / 2);
      for (const s of [-1, 1]) {
        b.cyl(q, 'brickR', s * (w / 2 - 0.5), 0, 0.14, 0.26, 0.26, t - 0.4, 10, [0.8, 0.5, 0.42]);
        b.cyl(q, 'brickR', s * (w / 2 - 1.2), 0, 0.14, 0.2, 0.2, t - 0.4, 10, [0.8, 0.5, 0.42]);
      }
      b.box(q, 'brickR', 0, t - 0.2, 0.14, w + 0.4, 0.4, 0.4, { tint: [0.82, 0.54, 0.46], skip: 'k' });
      lancet(b, q, 0, h ? 1.2 : 2.6, 1.4, h ? 2.4 : 2.8, !h && k === 0, [0.86, 0.62, 0.52]);
    }
    h += t;
  }
  // Glockenstube: acht Pfeiler, drei Glocken
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283 + 0.39;
    b.cyl(f, 'brickR', Math.sin(a) * 2.5, h, Math.cos(a) * 2.5, 0.42, 0.42, 5, 8, K);
  }
  b.lathe(
    f,
    'brickR',
    0,
    0,
    [
      [3.1, h],
      [3.1, h + 0.4],
      [0.01, h + 0.45],
    ],
    8,
    [0.8, 0.5, 0.42],
  );
  for (const [px, pz, r] of [
    [0, 0, 0.9],
    [1.3, 0.6, 0.45],
    [-1.2, 0.5, 0.5],
  ])
    b.lathe(
      f.sub(px, h + 3.9 - r * 1.5, pz, 0),
      'bronze',
      0,
      0,
      [
        [r, 0],
        [r * 0.8, r * 0.3],
        [r * 0.55, r * 1.1],
        [r * 0.2, r * 1.45],
        [0.01, r * 1.5],
      ],
      14,
      [0.6, 0.5, 0.3],
    );
  b.lathe(
    f,
    'brickR',
    0,
    0,
    [
      [3.2, h + 5],
      [3.3, h + 5.6],
      [2.4, h + 5.9],
      [2.2, h + 8.6],
      [2.5, h + 8.8],
      [2.5, h + 9.2],
    ],
    8,
    K,
  );
  pyramid(b, f, 'sheet', h + 9.2, 2.5, 7.6, 8, [0.4, 0.46, 0.42], 0.06);
  b.solid(f, 0, 0, 7.4, 7.4, -1, h + 6);
  b.lamp(f, 5, 0.8, 5.4, [1, 0.84, 0.62], 34, 30, { kind: 'accent' });
  b.lamp(f, -5, 0.8, 5.4, [1, 0.7, 0.44], 20, 22, { kind: 'accent' });
  b.mapRect('culture', f, 0, 0, 7.4, 7.4);
  b.landmarks.push({ x, z, name: 'КОЛОКОЛЬНЯ' });
}
/** Mardschani-Moschee: barockes Steinhaus mit Minarett ueber dem Dachfirst. Nur von aussen, still und geschlossen. */
export function mosque(b: WorldBuilder, x: number, z: number, yaw: number): void {
  const f = b.frame(x, z, yaw),
    T: RGB = [0.8, 0.9, 0.84],
    W = 14,
    D = 9,
    H = 7;
  b.flatten(f, 0, 0, W + 2, D + 2);
  b.box(f, 'plaster2', 0, H / 2, 0, W, H, D, { tint: T });
  b.solid(f, 0, 0, W, D, -1, H);
  for (const [s, w] of [
    [0, W],
    [1, D],
    [2, W],
    [3, D],
  ] as const) {
    const r = s % 2 ? W / 2 : D / 2,
      q = f.sub(Math.sin((s * Math.PI) / 2) * r, 0, Math.cos((s * Math.PI) / 2) * r, (s * Math.PI) / 2),
      n = s % 2 ? 3 : 5;
    for (let i = 0; i < n; i++) {
      const u = -w / 2 + ((i + 0.5) * w) / n;
      for (const y of [1.1, 4.4]) lancet(b, q, u, y, 0.85, 1.4, y > 4 && i === 1 && s === 0, CHALK);
      b.box(q, 'plaster2', u - w / n / 2, H / 2, 0.06, 0.22, H, 0.16, { tint: CHALK, skip: 'k' });
    }
    for (const y of [3.6, H - 0.1]) b.box(q, 'plaster2', 0, y, 0.1, w + 0.2, 0.24, 0.26, { tint: CHALK, skip: 'k' });
  }
  // Walmdach
  const o = 0.4;
  b.quad(f, 'sheet', [-W / 2 - o, H, D / 2 + o], [W / 2 + o, H, D / 2 + o], [W / 2 - 3, H + 2.4, 0], [-W / 2 + 3, H + 2.4, 0], {
    tint: TENT,
  });
  b.quad(f, 'sheet', [W / 2 + o, H, -D / 2 - o], [-W / 2 - o, H, -D / 2 - o], [-W / 2 + 3, H + 2.4, 0], [W / 2 - 3, H + 2.4, 0], {
    tint: TENT,
  });
  for (const s of [-1, 1])
    b.quad(
      f,
      'sheet',
      [(s * W) / 2 + s * o, H, s * (D / 2 + o)],
      [(s * W) / 2 + s * o, H, -s * (D / 2 + o)],
      [s * (W / 2 - 3), H + 2.4, 0],
      [s * (W / 2 - 3), H + 2.4, 0],
      { tint: TENT },
    );
  const m = f.sub(0, H + 1.6, 0);
  b.lathe(
    m,
    'plaster2',
    0,
    0,
    [
      [1.25, 0],
      [1.15, 3.4],
      [1.5, 3.6],
      [1.5, 3.9],
      [0.95, 4],
      [0.85, 7],
      [1.1, 7.15],
      [1.1, 7.4],
      [0.7, 7.45],
      [0.65, 9.4],
      [0.8, 9.5],
    ],
    16,
    T,
  );
  pyramid(b, m, 'sheet', 9.5, 0.82, 4.2, 12, TENT, 0.04);
  b.tube(
    m,
    'gold',
    Array.from({ length: 9 }, (_, i): [number, number, number] => [
      Math.cos(0.9 + i * 0.56) * 0.34,
      14.35 + Math.sin(0.9 + i * 0.56) * 0.34,
      0,
    ]),
    0.05,
    6,
    [1, 0.8, 0.34],
  );
  b.lamp(f, 0, 3.2, D / 2 + 1.2, AMBER, 9, 11);
  b.lamp(f, -5.4, 0.7, D / 2 + 3, [0.94, 0.97, 1], 20, 20, { kind: 'accent' });
  b.roofMask(f, 0, 0, W, D, H);
  b.mapRect('culture', f, 0, 0, W, D);
  b.landmarks.push({ x, z, name: 'МЕЧЕТЬ' });
}
/** Zirkus: zwei aufeinander gelegte Schalen auf schraegen Stuetzen */
export function circus(b: WorldBuilder, x: number, z: number, yaw: number): void {
  const f = b.frame(x, z, yaw),
    R = 15;
  b.flatten(f, 0, 0, R * 2 + 2, R * 2 + 2);
  b.lathe(
    f,
    'graniteW',
    0,
    0,
    [
      [R * 0.62, 0],
      [R * 0.62, 3.6],
    ],
    32,
    [0.6, 0.64, 0.66],
  );
  b.lathe(
    f,
    'plaster2',
    0,
    0,
    [
      [R * 0.6, 3.2],
      [R * 0.8, 4],
      [R, 6.4],
      [R + 0.1, 6.9],
    ],
    40,
    [0.84, 0.86, 0.88],
  );
  b.lathe(
    f,
    'winLit',
    0,
    0,
    [
      [R + 0.02, 6.9],
      [R + 0.02, 7.9],
    ],
    40,
    [0.6, 0.66, 0.7],
  );
  b.lathe(
    f,
    'sheet',
    0,
    0,
    [
      [R + 0.3, 7.9],
      [R * 0.94, 8.7],
      [R * 0.66, 10.2],
      [R * 0.3, 11.1],
      [0.01, 11.4],
    ],
    40,
    [0.66, 0.7, 0.74],
  );
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * 6.283,
      s = Math.sin(a),
      c = Math.cos(a);
    b.tube(
      f,
      'concrete',
      [
        [s * R * 0.76, 0, c * R * 0.76],
        [s * R * 0.99, 6.4, c * R * 0.99],
      ],
      0.2,
      6,
      [0.66, 0.66, 0.66],
    );
  }
  for (let i = 0; i < 9; i++) {
    const a = -0.5 + i * 0.125,
      g = f.sub(Math.sin(a) * R * 0.625, 0, Math.cos(a) * R * 0.625, a);
    b.box(g, 'winLit', 0, 1.7, 0.02, 1.0, 2.6, 0.03, { uv: 4, skip: 'kb' });
  }
  const s = f.sub(0, 0, R * 0.99);
  b.sign(s, 'ЦИРК', 'neon', 0, 9.1, 0.4, 5.6, 1.6);
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 4;
    b.solid(f.sub(0, 0, 0, a), 0, 0, R * 1.66, R * 0.68, -1, 8);
  }
  b.lamp(f, 0, 2.6, R * 0.62 + 1.6, AMBER, 22, 22);
  b.lamp(f, 0, 9, R + 2.4, [1, 0.34, 0.26], 20, 24, { kind: 'accent' });
  b.mapPolys.push({
    kind: 'culture',
    pts: Array.from({ length: 20 }, (_, i) => [
      f.px(Math.sin((i / 20) * 6.283) * R, Math.cos((i / 20) * 6.283) * R),
      f.pz(Math.sin((i / 20) * 6.283) * R, Math.cos((i / 20) * 6.283) * R),
    ]),
  });
  b.landmarks.push({ x, z, name: 'ЦИРК' });
}
/** Bogen am Schwarzen See: wer hineinspricht, wird am anderen Fuss gehoert */
export function echoArch(b: WorldBuilder, x: number, z: number, yaw: number): Frame {
  const f = b.frame(x, z, yaw),
    R = 3,
    n = 12;
  b.flatten(f, 0, 0, 9, 4, 2);
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * (i + 0.5)) / n;
    b.box(f, 'graniteW', Math.cos(a) * R, 0.4 + Math.sin(a) * R, 0, 0.96, 0.9, 1.5, { tint: [0.72, 0.7, 0.66], rz: a - Math.PI / 2 });
  }
  for (const s of [-1, 1]) {
    b.box(f, 'graniteW', s * R, 0.3, 0, 1.3, 0.9, 1.8, { tint: [0.66, 0.64, 0.6] });
    b.solid(f, s * R, 0, 1.1, 1.6, -1, 2.6);
  }
  b.lamp(f, 0, 2.9, 0, AMBER, 9, 11);
  b.landmarks.push({ x, z, name: 'АРКА' });
  return f;
}
/** Wachhaus, Sperrzaun und feste Teile einer Kontrollstelle. Die Schranke selbst bewegt sich und wird in render/effects.ts gezeichnet. */
export function checkpoint(b: WorldBuilder, x: number, z: number, yaw: number, w: number, side: 1 | -1): void {
  const f = b.frame(x, z, yaw, b.baseH(x, z));
  b.barrier(f, 0, 0, w, 0.5, 0, 2.2);
  for (const s of [-1, 1]) {
    b.box(f, 'concrete', s * (w / 2 + 0.35), 0.5, 0, 0.6, 1, 0.9, { tint: [0.6, 0.6, 0.58] });
    b.solid(f, s * (w / 2 + 0.35), 0, 0.6, 0.9, -1, 1.1);
  }
  const h = f.sub(side * (w / 2 + 2.1), 0, -0.2);
  b.box(h, 'mpaint', 0, 1.2, 0, 1.7, 2.4, 1.7, { tint: [0.36, 0.44, 0.42] });
  b.box(h, 'sheet', 0, 2.5, 0, 2.1, 0.16, 2.1, { tint: [0.5, 0.5, 0.5] });
  for (const s of [0, 1, 3]) {
    const q = h.sub(Math.sin((s * Math.PI) / 2) * 0.86, 0, Math.cos((s * Math.PI) / 2) * 0.86, (s * Math.PI) / 2);
    b.box(q, 'winLit', 0, 1.6, 0, 1, 0.8, 0.03, { uv: 4, skip: 'kb' });
  }
  b.solid(h, 0, 0, 1.8, 1.8, -1, 2.6);
  b.sign(h, 'КПП', 'street', 0, 2.24, 0.88, 0.8, 0.24);
  b.lamp(h, 0, 2.2, 1.5, SODA, 9, 10);
}
/** Kanal mit Ufermauern; man kann auf dem Eis unter den Bruecken hindurch. */
export function canal(b: WorldBuilder, x: number, z0: number, z1: number, half: number, bed: number, gaps: [number, number][]): void {
  for (const s of [-1, 1]) {
    let a = z0;
    for (const [g0, g1] of [...gaps, [z1, z1] as [number, number]]) {
      if (g0 - a > 0.5) {
        const L = g0 - a,
          f = new Frame(x + s * (half + 0.3), 0, (a + g0) / 2, Math.PI / 2);
        b.box(f, 'graniteW', 0, bed / 2 - 0.3, 0, L, -bed + 0.8, 0.6, { tint: [0.56, 0.55, 0.54] });
        b.box(f, 'concrete', 0, 0.14, 0, L + 0.1, 0.16, 0.74, { tint: [0.7, 0.69, 0.66] });
        b.solid(f, 0, 0, L, 0.84, bed - 2, 1.2, { see: true });
        railing(
          b,
          f,
          [
            [-L / 2 + 0.05, 0.22, 0],
            [L / 2 - 0.05, 0.22, 0],
          ],
          0.95,
          0.4,
          false,
        );
      }
      a = g1;
    }
  }
}
/** Steg ueber den Kanal entlang der x-Achse */
export function footbridge(b: WorldBuilder, x: number, z: number, half: number, w: number, bed: number, road = false): void {
  const f = new Frame(x, 0, z, 0),
    L = half * 2 + 2.4;
  b.box(f, 'concrete', 0, 0.02, 0, L, 0.3, w, { tint: [0.6, 0.59, 0.57] });
  if (road) b.box(f, 'asphalt', 0, 0.185, 0, L, 0.04, w - 0.6, { tint: [0.5, 0.5, 0.52] });
  b.walk(f, 0, 0, L, w, 0.2, 0.2, 'stone');
  // Widerlager schliessen die Ufermauer unter der Bruecke
  for (const s of [-1, 1]) {
    b.box(f, 'graniteW', s * (half + 0.3), bed / 2 - 0.2, 0, 0.6, -bed + 0.2, w + 0.4, { tint: [0.52, 0.51, 0.5] });
    b.solid(f, s * (half + 0.3), 0, 0.6, w + 0.4, bed - 2, -0.1);
  }
  for (const s of [-1, 1]) {
    const g = f.sub(0, 0, (s * w) / 2);
    b.solid(g, 0, 0, L, 0.3, -0.12, 1.3, { see: true });
    railing(
      b,
      g,
      [
        [-L / 2, 0.2, 0],
        [L / 2, 0.2, 0],
      ],
      1.05,
      0.3,
      false,
    );
  }
}
/** Ferne Silhouette: Minarette und Kirchtuerme der Altstadt, kein Bau nach 1976 */
export function farSpires(b: WorldBuilder, L: [number, number, number][], haze: number): void {
  for (const [a, r, h] of L) {
    const [x, z] = polar(a, r),
      f = new Frame(x, 0, z, 0);
    b.lathe(
      f,
      'far',
      0,
      0,
      [
        [2, -4],
        [1.7, h * 0.62],
        [2.2, h * 0.64],
        [1.3, h * 0.66],
        [0.04, h],
      ],
      8,
      [haze, 0, 0],
    );
  }
}
