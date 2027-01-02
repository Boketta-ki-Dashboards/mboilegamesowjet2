import { Frame, type WorldBuilder } from './builder';
import type { RGB } from './materials';
import { farBox, polar } from './kit-far';

/**
 * Jekaterinburg (1976 Swerdlowsk): Bauten, die es damals wirklich gab. Der Weisse Turm von Uralmasch (Wasserturm, 1931), das
 * Haus Sewastjanow am Stadtteich (1866, damals Haus der Gewerkschaften) und das Hotel Iset im Halbrund (1932) als Fernbild.
 * Nach Ansichten vereinfacht, nicht vermessen.
 */
const WHITE: RGB = [0.94, 0.93, 0.9],
  DK: RGB = [0.09, 0.09, 0.1];

/** Weisser Turm: runder Behaelter auf Pfeilerscheiben, daneben der schlanke Treppenschacht mit durchgehendem Fensterband. */
export function whiteTower(b: WorldBuilder, x: number, z: number, yaw: number): void {
  const f = b.frame(x, z, yaw),
    H = 15.5,
    R = 4.3;
  b.flatten(f, 0, 0, 12, 12, 3);
  b.box(f, 'concrete', 0, 0.16, 0, 10.4, 0.32, 9.4, { tint: [0.6, 0.6, 0.58] });
  b.solid(f, 0, 0, 10.4, 9.4, -1, 0.3, { see: true });
  // Vier Scheiben im Kreuz, dazwischen sieht man hindurch
  for (const [px, pz, w, d] of [
    [-2.7, 0, 0.55, 3],
    [2.7, 0, 0.55, 3],
    [0, -2.7, 3, 0.55],
    [0, 2.7, 3, 0.55],
  ]) {
    b.box(f, 'plaster2', px, H / 2, pz, w, H, d, { tint: WHITE });
    b.solid(f, px, pz, w, d, -1, H);
  }
  for (const y of [5.2, 10.4]) b.box(f, 'plaster2', 0, y, 0, 5.8, 0.34, 5.8, { tint: [0.84, 0.83, 0.8] });
  // Treppenschacht
  b.box(f, 'plaster2', 5.1, 11.6, 0, 2.5, 23.2, 3.1, { tint: WHITE });
  b.solid(f, 5.1, 0, 2.5, 3.1, -1, 23);
  for (const s of [-1, 1]) {
    for (let y = 2.4; y < 21; y += 2.05)
      b.box(f, y > 15 && y < 18 ? 'winLit' : 'winDark', 5.1, y, s * 1.57, 0.95, 1.7, 0.04, { uv: 3, skip: 'kb' });
  }
  b.box(f, 'woodD', 6.38, 1.35, 0, 0.06, 2.1, 1.1, { tint: [0.34, 0.26, 0.2] });
  // Unterer Kranz mit Fensterband, darueber der glatte Behaelter
  b.lathe(
    f,
    'plaster2',
    0,
    0,
    [
      [0.01, H],
      [R - 0.5, H],
      [R - 0.5, H + 1.9],
      [R, H + 1.95],
      [R, H + 8.8],
      [R + 0.16, H + 8.85],
      [R + 0.16, H + 9.2],
      [R - 0.3, H + 9.25],
      [0.01, H + 9.9],
    ],
    32,
    WHITE,
  );
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2,
      g = f.sub(Math.sin(a) * (R - 0.48), H + 0.95, Math.cos(a) * (R - 0.48), a);
    b.box(g, i % 5 === 2 ? 'winLit' : 'winDark', 0, 0, 0, 1.05, 1.0, 0.03, { uv: 3, skip: 'kb' });
  }
  // Rostfahnen unter dem Kranz
  for (let i = 0; i < 9; i++) {
    const a = b.r() * 6.28,
      g = f.sub(Math.sin(a) * (R + 0.02), H + 7.4 - b.r() * 1.2, Math.cos(a) * (R + 0.02), a);
    b.box(g, 'plaster2', 0, 0, 0, 0.12 + b.r() * 0.16, 2.2 + b.r() * 1.6, 0.012, { tint: [0.56, 0.46, 0.38], skip: 'kb' });
  }
  b.rod(f, 'metal', 0, H + 11.2, 0, 0.05, 0.03, 2.8, 6, [0.3, 0.3, 0.3]);
  b.lathe(
    f,
    'glow',
    0,
    0,
    [
      [0.001, H + 12.55],
      [0.14, H + 12.7],
      [0.001, H + 12.9],
    ],
    8,
    [1, 0.16, 0.1],
  );
  // Strahler am Fuss: Der Turm ist das Wahrzeichen und nachts von weitem zu sehen
  b.lamp(f, -5.6, 1.2, 6.4, [0.95, 0.97, 1], 46, 30, { kind: 'accent' });
  b.lamp(f, 6.2, 1.2, 6.4, [1, 0.86, 0.66], 26, 24, { kind: 'accent' });
  b.sign(f, 'БЕЛАЯ БАШНЯ', 'plate', 6.42, 2.75, 0, 1.1, 0.22, Math.PI / 2);
  b.landmarks.push({ x, z, name: 'БАШНЯ' });
}

/** Oberleitung an beliebiger Strasse. `f` liegt in der Strassenachse, x laeuft mit ihr; `at` nennt die Mastpaare. */
export function trolley(b: WorldBuilder, f: Frame, at: readonly number[], tracks: [number, number], edge: number): void {
  const a = at[0] - 16,
    c = at[at.length - 1] + 16;
  for (const x of at) {
    for (const e of [-edge, edge]) {
      const g = f.sub(x, 0, e);
      b.cyl(g, 'metal', 0, 0, 0, 0.12, 0.085, 7.4, 9, [0.24, 0.27, 0.25]);
      b.rod(g, 'metal', 0, 0.35, 0, 0.18, 0.16, 0.7, 9, [0.2, 0.22, 0.21]);
      b.solid(g, 0, 0, 0.28, 0.28, 0, 6, { see: true });
    }
    b.tube(
      f,
      'flat',
      [
        [x, 7.0, -edge],
        [x, 6.2, 0],
        [x, 7.0, edge],
      ],
      0.014,
      4,
      DK,
    );
  }
  for (const q of tracks) {
    // Fahrdraht haengt zwischen den Masten leicht durch
    for (let i = -1; i < at.length; i++) {
      const p = i < 0 ? a : at[i],
        n = i + 1 < at.length ? at[i + 1] : c;
      b.tube(
        f,
        'flat',
        [
          [p, 6.12, q],
          [(p + n) / 2, 5.94, q],
          [n, 6.12, q],
        ],
        0.012,
        4,
        DK,
      );
    }
  }
}

/** Spitzbogenfenster mit heller Fassung in lokaler Ebene z, Blick nach +z. */
export function lancet(b: WorldBuilder, F: Frame, x: number, y: number, w: number, h: number, lit: boolean, trim: RGB): void {
  const top = y + h;
  b.box(F, lit ? 'winLit' : 'winDark', x, y + h / 2, 0.03, w, h, 0.03, { uv: 3, skip: 'kb' });
  b.prism(
    F,
    lit ? 'winLit' : 'winDark',
    [
      [x - w / 2, top],
      [x + w / 2, top],
      [x + w * 0.27, top + w * 0.52],
      [x, top + w * 0.8],
      [x - w * 0.27, top + w * 0.52],
    ],
    0.01,
    0.045,
  );
  for (const s of [-1, 1]) {
    b.box(F, 'plaster2', x + s * (w / 2 + 0.07), y + h / 2, 0.07, 0.14, h + 0.1, 0.14, { tint: trim, skip: 'k' });
    b.box(F, 'plaster2', x + s * w * 0.4, top + w * 0.26, 0.07, 0.14, w * 0.68, 0.14, { tint: trim, skip: 'k', rz: s * 0.44 });
    b.box(F, 'plaster2', x + s * w * 0.15, top + w * 0.72, 0.07, 0.14, w * 0.46, 0.14, { tint: trim, skip: 'k', rz: s * 0.86 });
  }
  b.box(F, 'plaster2', x, y - 0.06, 0.1, w + 0.4, 0.12, 0.2, { tint: trim, skip: 'k' });
  b.box(F, 'flat', x, y + h / 2, 0.055, 0.05, h + w * 0.6, 0.02, { tint: [0.8, 0.8, 0.76], skip: 'kb' });
  b.box(F, 'flat', x, y + h * 0.62, 0.055, w, 0.05, 0.02, { tint: [0.8, 0.8, 0.76], skip: 'kb' });
}

/** Hotel Iset: zehn Geschosse im Halbrund, nur als Silhouette mit einzelnen hellen Fenstern. */
export function farIset(b: WorldBuilder, deg: number, r: number, haze: number): void {
  const [x, z] = polar(deg, r),
    c = new Frame(x, 0, z, (-deg * Math.PI) / 180),
    R = 15,
    n = 12;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + ((i + 0.5) / n) * Math.PI,
      g = c.sub(Math.sin(a) * R, 0, Math.cos(a) * R - 8, a);
    farBox(b, g, 0, -6, 4.1, 41, 5, haze);
    for (let y = 2; y < 33; y += 3.2)
      if (b.r() < 0.34) b.box(g, 'far', 0, y, 0.1, 2.3, 1.2, 0.02, { tint: [haze, 0.36 + b.r() * 0.3, 1], skip: 'kb' });
  }
  farBox(b, c, 0, 35, 8, 3, 6, haze);
}
