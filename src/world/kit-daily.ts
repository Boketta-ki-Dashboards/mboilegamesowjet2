import type { Frame, P3, WorldBuilder } from './builder';
import type { RGB } from './materials';

/**
 * Fuenfzig Alltagsgegenstaende, alle Eigenbau und in Metern gemessen. Jeder steht im Nullpunkt seines Rahmens auf dem Boden
 * (oder haengt an der Wand z = 0) und zeigt nach +z. Kollision und Platz bestimmt der Katalog in daily.ts.
 */
type Make = (b: WorldBuilder, f: Frame, r: () => number) => void;
const RED: RGB = [0.56, 0.1, 0.07],
  GREY: RGB = [0.42, 0.44, 0.44],
  DARK: RGB = [0.08, 0.08, 0.09],
  WHITE: RGB = [0.84, 0.82, 0.76],
  BLUE: RGB = [0.13, 0.26, 0.46],
  WOOD: RGB = [0.52, 0.38, 0.25],
  YELL: RGB = [0.74, 0.55, 0.13],
  LAMP: RGB = [1, 0.82, 0.52];
const wheel = (b: WorldBuilder, f: Frame, x: number, y: number, z: number, R: number, w = 0.12, c: RGB = DARK): void => {
    const g = f.sub(x, y, z, 0);
    b.tube(
      g,
      'flat',
      Array.from({ length: 15 }, (_, i): P3 => [Math.cos((i / 14) * 6.2832) * R * 0.84, Math.sin((i / 14) * 6.2832) * R * 0.84, 0]),
      w * 0.62,
      6,
      c,
    );
    for (let i = 0; i < 4; i++) b.box(g, 'metal', 0, 0, 0, R * 1.6, 0.03, 0.03, { rz: (i * Math.PI) / 4, tint: GREY });
  },
  legs = (b: WorldBuilder, f: Frame, w: number, d: number, h: number, t = 0.05, c: RGB = GREY): void => {
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(f, 'metal', (x * w) / 2, h / 2, (z * d) / 2, t, h, t, { tint: c });
  },
  bottle = (b: WorldBuilder, f: Frame, x: number, y: number, z: number, c: RGB = [0.8, 0.84, 0.84]): void =>
    b.lathe(
      f,
      'enamel',
      x,
      z,
      [
        [0.034, 0],
        [0.036, 0.13],
        [0.016, 0.19],
        [0.015, 0.235],
        [0.004, 0.24],
      ],
      7,
      c,
      0,
      6.2832,
      y,
    );

export const D: Record<number, Make> = {
  // 01 Mineralwasserautomat: rot-weisser Kasten, Nische mit Glas und Spuelmulde, Muenzschlitz, Preisschild
  1: (b, f) => {
    b.box(f, 'enamel', 0, 1.0, -0.12, 0.86, 1.9, 0.56, { tint: WHITE });
    b.box(f, 'enamel', 0, 1.62, 0.17, 0.86, 0.62, 0.03, { tint: RED });
    b.box(f, 'enamel', 0, 0.36, 0.17, 0.86, 0.62, 0.03, { tint: RED });
    b.box(f, 'metal', 0, 0.98, 0.1, 0.5, 0.5, 0.02, { tint: [0.24, 0.26, 0.27] });
    for (const s of [-1, 1]) b.box(f, 'chrome', s * 0.26, 0.98, 0.16, 0.03, 0.52, 0.1, { tint: GREY });
    b.box(f, 'chrome', 0, 0.74, 0.18, 0.5, 0.03, 0.16, { tint: GREY });
    b.cyl(f, 'chrome', 0.12, 0.765, 0.18, 0.06, 0.06, 0.02, 14, [0.7, 0.72, 0.72]);
    b.cyl(f, 'chrome', -0.12, 1.16, 0.16, 0.018, 0.014, 0.12, 8, GREY);
    b.sign(f, 'ГАЗИРОВАННАЯ ВОДА', 'shop', 0, 1.74, 0.19, 0.78, 0.2);
    b.sign(f, '1 КОП.', 'plate', -0.2, 1.46, 0.19, 0.26, 0.12);
    b.sign(f, '3 КОП.', 'plate', 0.2, 1.46, 0.19, 0.26, 0.12);
    b.box(f, 'chrome', 0.36, 1.08, 0.18, 0.06, 0.12, 0.02, { tint: [0.6, 0.6, 0.56] });
    b.box(f, 'flat', 0.36, 1.1, 0.192, 0.006, 0.05, 0.004, { tint: DARK });
    b.box(f, 'glow', 0, 1.94, 0.02, 0.5, 0.03, 0.2, { tint: LAMP });
  },
  // 02 Kwasfass auf Anhaenger
  2: (b, f) => {
    const g = f.sub(0, 1.12, 0, Math.PI / 2);
    b.lathe(g.sub(0, 0, 0, 0), 'enamel', 0, 0, [[0.01, -0.02]], 3, YELL);
    // Liegender Tank: Ringe entlang der Laengsachse
    const n = 14,
      P: [number, number][] = [
        [-1.05, 0.3],
        [-0.95, 0.5],
        [-0.8, 0.58],
        [0.8, 0.58],
        [0.95, 0.5],
        [1.05, 0.3],
      ];
    for (let i = 0; i < P.length - 1; i++)
      for (let k = 0; k < n; k++) {
        const a = (k / n) * 6.2832,
          c = ((k + 1) / n) * 6.2832,
          q = (j: number, w: number): P3 => [P[j][0], 1.12 + Math.cos(w) * P[j][1], Math.sin(w) * P[j][1]];
        b.quad(f, 'enamel', q(i, c), q(i + 1, c), q(i + 1, a), q(i, a), { tint: YELL });
      }
    for (const s of [-1, 1]) b.cyl(f.sub(s * 1.05, 1.12, 0, 0), 'enamel', 0, 0, 0, 0.02, 0.02, 0.02, 4);
    b.sign(f, 'КВАС', 'stencil', 0, 1.2, 0.6, 1.1, 0.5);
    b.box(f, 'metal', 0, 0.5, 0, 2.2, 0.08, 0.7, { tint: [0.2, 0.3, 0.24] });
    for (const z of [-0.46, 0.46]) wheel(b, f, 0.1, 0.33, z, 0.33, 0.14);
    b.box(f, 'metal', -1.5, 0.46, 0, 0.9, 0.06, 0.07, { tint: [0.2, 0.3, 0.24] });
    b.box(f, 'metal', -1.86, 0.22, 0, 0.06, 0.46, 0.06, { tint: GREY });
    // Zapfstelle mit Hahn, Glaesern und Ablage
    b.box(f, 'chrome', 1.16, 0.84, 0, 0.16, 0.3, 0.5, { tint: GREY });
    b.cyl(f, 'chrome', 1.28, 0.86, 0, 0.02, 0.015, 0.12, 7, [0.7, 0.68, 0.5]);
    b.box(f, 'chrome', 1.32, 0.66, 0, 0.4, 0.02, 0.6, { tint: GREY });
    for (let i = 0; i < 4; i++)
      b.lathe(
        f,
        'enamel',
        1.3,
        -0.2 + i * 0.13,
        [
          [0.03, 0.67],
          [0.036, 0.78],
        ],
        8,
        [0.7, 0.76, 0.76],
      );
  },
  // 03 Milchverkaufsstand mit Theke, Klappe und Kisten: man kann von beiden Seiten hindurch
  3: (b, f) => {
    for (const s of [-1, 1]) {
      b.box(f, 'enamel', s * 1.5, 1.2, -0.7, 0.08, 2.4, 1.0, { tint: [0.52, 0.66, 0.74] });
      b.box(f, 'metal', s * 1.5, 1.2, 0.75, 0.07, 2.4, 0.07, { tint: WHITE });
    }
    b.box(f, 'corr', 0, 2.46, -0.05, 3.4, 0.08, 2.2, { rx: 0.06, tint: [0.5, 0.56, 0.58] });
    b.box(f, 'enamel', -0.35, 0.5, 0.3, 2.2, 1.0, 0.5, { tint: [0.52, 0.66, 0.74] });
    b.box(f, 'marble', -0.35, 1.03, 0.3, 2.3, 0.05, 0.62, { tint: [0.84, 0.84, 0.8] });
    b.sign(f, 'МОЛОКО · КЕФИР', 'shop', 0, 2.24, 0.82, 2.7, 0.32);
    for (let i = 0; i < 9; i++) b.box(f, 'woodG', -1.32 + i * 0.33, 0.03, -0.1, 0.29, 0.035, 1.9, { tint: [0.5, 0.42, 0.32] });
    for (let i = 0; i < 3; i++) bottle(b, f, -1.1 + i * 0.13, 1.06, 0.3, i % 2 ? [0.85, 0.87, 0.85] : [0.6, 0.76, 0.6]);
    D[5](b, f.sub(-1.05, 0, -0.75, 0.1), () => 0.5);
    D[5](b, f.sub(-0.4, 0, -0.8, -0.1), () => 0.5);
    D[4](b, f.sub(0.35, 0, -0.75, 0), () => 0.5);
    b.box(f, 'glow', 0, 2.36, 0.1, 0.9, 0.04, 0.12, { tint: LAMP });
  },
  // 04 Milchkanne mit Buegelverschluss
  4: (b, f) => {
    b.lathe(
      f,
      'chrome',
      0,
      0,
      [
        [0.15, 0],
        [0.165, 0.03],
        [0.165, 0.4],
        [0.1, 0.5],
        [0.1, 0.57],
        [0.125, 0.6],
        [0.125, 0.64],
        [0.02, 0.67],
      ],
      14,
      [0.62, 0.64, 0.64],
    );
    for (const s of [-1, 1])
      b.tube(
        f,
        'chrome',
        [
          [s * 0.15, 0.42, 0],
          [s * 0.21, 0.46, 0],
          [s * 0.2, 0.54, 0],
          [s * 0.11, 0.55, 0],
        ],
        0.012,
        5,
        GREY,
      );
    b.tube(
      f,
      'metal',
      [
        [-0.1, 0.6, 0.04],
        [0, 0.71, 0.05],
        [0.1, 0.6, 0.04],
      ],
      0.007,
      4,
      GREY,
    );
  },
  // 05 Drahtkasten mit Glasflaschen
  5: (b, f) => {
    const W = 0.46,
      T = 0.34;
    for (const y of [0.03, 0.14, 0.26]) {
      for (const z of [-T / 2, T / 2]) b.box(f, 'metal', 0, y, z, W, 0.012, 0.012, { tint: GREY });
      for (const x of [-W / 2, W / 2]) b.box(f, 'metal', x, y, 0, 0.012, 0.012, T, { tint: GREY });
    }
    for (let i = 0; i < 5; i++)
      for (const z of [-T / 2, T / 2]) b.box(f, 'metal', -W / 2 + (i * W) / 4, 0.145, z, 0.01, 0.25, 0.01, { tint: GREY });
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++)
        if ((i * 5 + j * 3) % 7)
          bottle(b, f, -W / 2 + 0.06 + i * 0.113, 0.03, -T / 2 + 0.06 + j * 0.11, j % 2 ? [0.62, 0.78, 0.64] : [0.82, 0.85, 0.82]);
  },
  // 06 Brotwagen mit Holzblechen
  6: (b, f) => {
    legs(b, f, 0.96, 0.62, 1.62, 0.045, [0.36, 0.42, 0.4]);
    for (let i = 0; i < 6; i++) {
      const y = 0.32 + i * 0.22,
        out = i === 3 ? 0.22 : 0;
      b.box(f, 'woodG', 0, y, out, 0.92, 0.025, 0.6, { tint: WOOD });
      for (const z of [-0.29, 0.29]) b.box(f, 'woodG', 0, y + 0.03, z + out, 0.92, 0.06, 0.02, { tint: WOOD });
      if (i !== 1)
        for (let k = 0; k < 4; k++)
          b.lathe(
            f.sub(-0.33 + k * 0.22, y + 0.02, out, 0),
            'flat',
            0,
            0,
            [
              [0.085, 0],
              [0.095, 0.04],
              [0.07, 0.085],
              [0.01, 0.1],
            ],
            8,
            [0.44 + (k % 2) * 0.06, 0.25, 0.1],
          );
    }
    b.box(f, 'metal', 0, 1.64, 0, 1.0, 0.04, 0.66, { tint: [0.36, 0.42, 0.4] });
    for (const x of [-0.42, 0.42]) for (const z of [-0.25, 0.25]) wheel(b, f, x, 0.09, z, 0.09, 0.05);
    b.sign(f, 'ХЛЕБ', 'plate', 0, 1.76, 0.3, 0.44, 0.16);
  },
  // 07 Ladenwaage mit Zifferblatt
  7: (b, f) => {
    b.box(f, 'woodD', 0, 0.42, 0, 0.9, 0.84, 0.6, { tint: WOOD });
    b.box(f, 'marble', 0, 0.86, 0, 0.98, 0.04, 0.66, { tint: WHITE });
    b.box(f, 'enamel', 0, 0.95, 0, 0.42, 0.14, 0.28, { tint: [0.6, 0.72, 0.7] });
    b.lathe(
      f,
      'chrome',
      -0.26,
      0,
      [
        [0.14, 1.05],
        [0.15, 1.07],
      ],
      14,
      GREY,
    );
    b.lathe(
      f,
      'chrome',
      0.26,
      0,
      [
        [0.14, 1.05],
        [0.15, 1.07],
      ],
      14,
      GREY,
    );
    for (const s of [-1, 1]) b.box(f, 'chrome', s * 0.26, 1.02, 0, 0.03, 0.08, 0.03, { tint: GREY });
    b.prism(
      f.sub(0, 1.02, 0, 0),
      'enamel',
      [
        [-0.2, 0],
        [0.2, 0],
        [0.24, 0.34],
        [0.14, 0.44],
        [-0.14, 0.44],
        [-0.24, 0.34],
      ],
      -0.04,
      0.04,
      { tint: [0.6, 0.72, 0.7] },
    );
    b.prism(
      f.sub(0, 1.08, 0.041, 0),
      'enamel',
      [
        [-0.12, 0],
        [0.12, 0],
        [0.18, 0.26],
        [0.1, 0.33],
        [-0.1, 0.33],
        [-0.18, 0.26],
      ],
      0,
      0.004,
      { tint: WHITE },
    );
    for (let i = 0; i < 9; i++)
      b.box(f, 'flat', Math.sin((i - 4) * 0.2) * 0.23, 1.1 + Math.cos((i - 4) * 0.2) * 0.23, 0.047, 0.004, 0.03, 0.002, {
        rz: -(i - 4) * 0.2,
        tint: DARK,
      });
    b.box(f, 'flat', 0.03, 1.2, 0.05, 0.006, 0.22, 0.002, { rz: -0.3, tint: RED });
  },
  // 08 Einkaufsnetz mit Einkaeufen, an einem Haken
  8: (b, f, r) => {
    b.box(f, 'metal', 0, 1.22, 0.03, 0.03, 0.03, 0.08, { tint: GREY });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 6.2832,
        R = 0.13;
      b.tube(
        f,
        'cloth',
        [
          [0, 1.2, 0.06],
          [Math.cos(a) * 0.05, 1.06, 0.1 + Math.sin(a) * 0.05],
          [Math.cos(a + 0.4) * R, 0.86, 0.13 + Math.sin(a + 0.4) * R * 0.8],
          [Math.cos(a) * 0.07, 0.7, 0.13 + Math.sin(a) * 0.06],
        ],
        0.004,
        3,
        [1.5, 1.3, 0.9],
      );
    }
    b.lathe(
      f,
      'flat',
      0.03,
      0.14,
      [
        [0.02, 0.72],
        [0.08, 0.75],
        [0.08, 0.8],
        [0.02, 0.84],
      ],
      8,
      [0.5, 0.3, 0.13],
    );
    bottle(b, f, -0.05, 0.74, 0.14);
    for (let i = 0; i < 3; i++)
      b.lathe(
        f,
        'flat',
        -0.02 + i * 0.05,
        0.1 + r() * 0.07,
        [
          [0.01, 0.82],
          [0.034, 0.85],
          [0.01, 0.89],
        ],
        7,
        [0.55, 0.16, 0.08],
      );
  },
  // 09 Zeitungsvitrine, beidseitig
  9: (b, f) => {
    for (const x of [-0.95, 0.95]) b.box(f, 'metal', x, 1.05, 0, 0.07, 2.1, 0.07, { tint: [0.3, 0.36, 0.34] });
    b.box(f, 'woodD', 0, 1.35, 0, 1.84, 1.24, 0.07, { tint: [0.42, 0.32, 0.22] });
    for (const s of [0, Math.PI]) {
      const g = f.sub(0, 0, 0, s);
      b.sign(g, 'ПРАВДА', 'news', -0.44, 1.32, 0.04, 0.78, 1.06);
      b.sign(g, 'ИЗВЕСТИЯ', 'news', 0.44, 1.32, 0.04, 0.78, 1.06);
      b.box(g, 'glass', 0, 1.33, 0.056, 1.78, 1.14, 0.006, { tint: [0.8, 0.88, 0.9] });
    }
    b.box(f, 'corr', 0, 2.06, 0, 2.1, 0.05, 0.5, { tint: GREY });
    b.sign(f, 'ГАЗЕТЫ', 'plate', 0, 2.2, 0.03, 0.7, 0.2);
  },
  // 10 Eiswagen
  10: (b, f) => {
    b.box(f, 'enamel', 0, 0.68, 0, 1.1, 0.72, 0.66, { tint: [0.7, 0.78, 0.8] });
    b.box(f, 'enamel', 0, 1.06, 0, 1.16, 0.06, 0.72, { tint: BLUE });
    for (const x of [-0.26, 0.26])
      b.lathe(
        f,
        'chrome',
        x,
        0,
        [
          [0.16, 1.09],
          [0.16, 1.12],
          [0.02, 1.17],
        ],
        14,
        GREY,
      );
    b.sign(f, 'МОРОЖЕНОЕ', 'shop', 0, 0.74, 0.336, 0.98, 0.26);
    for (const z of [-0.36, 0.36]) wheel(b, f, 0.26, 0.26, z, 0.26, 0.06);
    b.box(f, 'metal', -0.42, 0.16, 0, 0.05, 0.32, 0.05, { tint: GREY });
    b.tube(
      f,
      'chrome',
      [
        [0.55, 0.86, -0.28],
        [0.8, 0.98, -0.28],
        [0.8, 0.98, 0.28],
        [0.55, 0.86, 0.28],
      ],
      0.016,
      6,
      GREY,
    );
    b.cyl(f, 'metal', -0.44, 1.7, -0.26, 0.016, 0.016, 1.3, 6, GREY);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.2832,
        c = ((i + 1) / 6) * 6.2832,
        q = (w: number): P3 => [-0.44 + Math.cos(w) * 0.8, 2.06, -0.26 + Math.sin(w) * 0.8];
      b.quad(f, 'cloth', [-0.44, 2.36, -0.26], q(c), q(a), [-0.44, 2.36, -0.26], { tint: i % 2 ? [1.6, 1.5, 1.3] : [0.4, 0.8, 1.4] });
      b.quad(f, 'cloth', [-0.44, 2.36, -0.26], q(a), q(c), [-0.44, 2.36, -0.26], { tint: [0.3, 0.32, 0.36] });
    }
  },
  // 11 Telefonzelle, offene Haube mit Sockel und schwerem Hoerer
  11: (b, f) => {
    b.box(f, 'metal', 0, 0.55, -0.28, 0.14, 1.1, 0.12, { tint: GREY });
    b.box(f, 'enamel', 0, 1.55, -0.34, 0.92, 1.1, 0.05, { tint: BLUE });
    for (const s of [-1, 1]) {
      b.box(f, 'enamel', s * 0.45, 1.55, -0.02, 0.04, 1.1, 0.64, { tint: BLUE });
      b.sign(f.sub(s * 0.472, 1.7, -0.02, (s * Math.PI) / 2), 'ТЕЛЕФОН', 'plate', 0, 0, 0, 0.54, 0.16);
    }
    b.box(f, 'enamel', 0, 2.12, -0.04, 0.96, 0.05, 0.7, { tint: WHITE });
    b.box(f, 'glow', 0, 2.08, 0, 0.5, 0.03, 0.08, { tint: LAMP });
    b.box(f, 'metal', 0, 1.46, -0.22, 0.28, 0.46, 0.18, { tint: [0.3, 0.32, 0.32] });
    b.cyl(f.sub(0, 1.5, -0.125, 0), 'chrome', 0, 0, 0, 0.075, 0.075, 0.012, 16, GREY);
    b.sign(f, '2 КОП.', 'plate', 0, 1.64, -0.128, 0.16, 0.07);
    b.tube(
      f,
      'enamel',
      [
        [-0.2, 1.6, -0.16],
        [-0.22, 1.5, -0.14],
        [-0.2, 1.38, -0.16],
      ],
      0.026,
      7,
      DARK,
    );
    b.tube(
      f,
      'metal',
      [
        [-0.2, 1.37, -0.16],
        [-0.24, 1.18, -0.1],
        [-0.12, 1.12, -0.12],
        [-0.06, 1.24, -0.18],
      ],
      0.008,
      5,
      GREY,
    );
  },
  // 12 Blauer Postkasten mit Leerungsschild auf zwei Fuessen
  12: (b, f) => {
    for (const x of [-0.16, 0.16]) b.box(f, 'metal', x, 0.36, 0, 0.05, 0.72, 0.05, { tint: DARK });
    b.box(f, 'enamel', 0, 1.02, 0, 0.5, 0.66, 0.36, { tint: BLUE });
    b.prism(
      f.sub(0, 1.35, 0, 0),
      'enamel',
      [
        [-0.25, 0],
        [0.25, 0],
        [0.22, 0.09],
        [0.1, 0.14],
        [-0.1, 0.14],
        [-0.22, 0.09],
      ],
      -0.18,
      0.18,
      { tint: BLUE },
    );
    b.sign(f, 'ПОЧТА', 'plate', 0, 1.18, 0.184, 0.4, 0.13);
    b.box(f, 'flat', 0, 1.32, 0.182, 0.34, 0.035, 0.008, { tint: DARK });
    b.sign(f, '8 · 12 · 18', 'timetable', 0, 0.94, 0.184, 0.24, 0.26);
    b.box(f, 'gold', 0, 1.38, 0.184, 0.12, 0.05, 0.006);
  },
  // 13 Haltestellensaeule
  13: (b, f) => {
    b.cyl(f, 'metal', 0, 1.35, 0, 0.04, 0.04, 2.7, 9, YELL);
    b.cyl(f, 'concrete', 0, 0.06, 0, 0.22, 0.2, 0.12, 12, GREY);
    for (const s of [0, Math.PI]) {
      const g = f.sub(0, 0, 0, s);
      b.box(g, 'enamel', 0, 2.42, 0.028, 0.56, 0.4, 0.02, { tint: YELL });
      b.sign(g, 'А 3 · 8 · 12', 'plate', 0, 2.5, 0.042, 0.5, 0.16);
      b.sign(g, 'ОСТАНОВКА', 'plate', 0, 2.31, 0.042, 0.5, 0.12);
    }
    b.sign(f, 'РАСПИСАНИЕ', 'timetable', 0, 1.5, 0.05, 0.34, 0.5);
  },
  // 14 Fahrscheinentwerter an einer Stange
  14: (b, f) => {
    b.cyl(f, 'chrome', 0, 1.1, 0, 0.018, 0.018, 2.2, 8, GREY);
    b.box(f, 'enamel', 0, 1.36, 0.06, 0.13, 0.22, 0.11, { tint: [0.7, 0.3, 0.12] });
    b.box(f, 'flat', 0, 1.42, 0.118, 0.07, 0.012, 0.004, { tint: DARK });
    b.tube(
      f,
      'chrome',
      [
        [0.065, 1.4, 0.06],
        [0.13, 1.38, 0.07],
        [0.13, 1.28, 0.08],
      ],
      0.009,
      6,
      GREY,
    );
    b.sign(f, 'КОМПОСТЕР', 'plate', 0, 1.54, 0.03, 0.2, 0.06);
  },
  // 15 Zeitkartenkasten / Fahrkartenkasse zum Selbstbedienen
  15: (b, f) => {
    b.box(f, 'metal', 0, 0.98, 0.1, 0.34, 0.5, 0.18, { tint: [0.36, 0.42, 0.44] });
    b.box(f, 'glass', 0, 1.14, 0.196, 0.28, 0.14, 0.006, { tint: [0.8, 0.9, 0.9] });
    b.cyl(f.sub(0.21, 0.98, 0.1, 0), 'enamel', 0, 0, 0, 0.03, 0.03, 0.05, 10, DARK);
    for (let i = 0; i < 5; i++) b.box(f, 'flat', -0.08 + i * 0.03, 0.76, 0.22, 0.026, 0.13, 0.004, { tint: [0.8, 0.74, 0.56] });
    b.sign(f, 'КАССА', 'plate', 0, 1.3, 0.12, 0.3, 0.1);
    b.sign(f, '5 КОП.', 'plate', 0, 0.94, 0.195, 0.2, 0.08);
  },
  // 16 Kleine Abfahrtstafel mit Fallblaettern
  16: (b, f) => {
    b.box(f, 'metal', 0, 2.1, 0.07, 1.6, 0.86, 0.14, { tint: DARK });
    b.sign(f, 'ОТПРАВЛЕНИЕ', 'plate', 0, 2.44, 0.144, 1.4, 0.14);
    const T = ['12 ВОКЗАЛ  00:40', '8 ЦЕНТР    00:55', '3 ЗАВОД    01:10'];
    T.forEach((q, i) => {
      b.sign(f, q, 'dark', 0, 2.25 - i * 0.19, 0.144, 1.46, 0.15);
      b.box(f, 'flat', 0, 2.25 - i * 0.19, 0.15, 1.46, 0.006, 0.004, { tint: [0, 0, 0] });
    });
  },
  // 17 Runde Uhr mit Minutenzeiger am Ausleger
  17: (b, f) => {
    b.tube(
      f,
      'metal',
      [
        [0, 2.9, 0],
        [0, 2.9, 0.5],
        [0, 2.74, 0.5],
      ],
      0.025,
      6,
      DARK,
    );
    for (const s of [-1, 1]) {
      const g = f.sub(0, 2.4, 0.5, (s * Math.PI) / 2);
      const c = Array.from({ length: 24 }, (_, i): [number, number] => [
        Math.cos((i / 24) * 6.2832) * 0.32,
        Math.sin((i / 24) * 6.2832) * 0.32,
      ]);
      b.prism(g, 'enamel', c, 0, 0.07, { tint: DARK });
      b.prism(
        g,
        'glow',
        c.map(([x, y]) => [x * 0.9, y * 0.9] as [number, number]),
        0.07,
        0.074,
        { tint: [0.62, 0.6, 0.48] },
      );
      for (let i = 0; i < 12; i++)
        b.box(g, 'flat', Math.sin(i * 0.5236) * 0.25, Math.cos(i * 0.5236) * 0.25, 0.078, i % 3 ? 0.01 : 0.02, 0.045, 0.003, {
          rz: -i * 0.5236,
          tint: DARK,
        });
      b.box(g, 'flat', 0.05, 0.06, 0.082, 0.018, 0.17, 0.003, { rz: -0.7, tint: DARK });
      b.box(g, 'flat', -0.08, -0.07, 0.085, 0.012, 0.24, 0.003, { rz: 2.3, tint: DARK });
    }
  },
  // 18 Gepaeckschliessfaecher
  18: (b, f) => {
    b.box(f, 'mgreen', 0, 0.95, -0.26, 1.96, 1.9, 0.52, { tint: [0.46, 0.54, 0.5] });
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 3; j++) {
        const x = -0.72 + i * 0.48,
          y = 0.36 + j * 0.6,
          open = i === 2 && j === 1;
        b.box(f, 'enamel', x + (open ? 0.2 : 0), y, open ? 0.2 : 0.012, open ? 0.02 : 0.44, 0.54, open ? 0.42 : 0.02, {
          tint: [0.5, 0.6, 0.56],
        });
        if (!open) {
          b.sign(f, String(j * 4 + i + 1), 'plate', x, y + 0.16, 0.026, 0.12, 0.09);
          b.cyl(f.sub(x + 0.13, y, 0.03, 0), 'chrome', 0, 0, 0, 0.025, 0.025, 0.02, 9, GREY);
        } else b.box(f, 'flat', x, y, 0.003, 0.42, 0.52, 0.004, { tint: DARK });
      }
  },
  // 19 Zweiachsiger Gepaeckwagen
  19: (b, f) => {
    b.box(f, 'woodG', 0, 0.46, 0, 1.8, 0.07, 0.9, { tint: WOOD });
    for (const x of [-0.62, 0.62]) for (const z of [-0.38, 0.38]) wheel(b, f, x, 0.2, z, 0.2, 0.07);
    for (const x of [-0.62, 0.62]) b.box(f, 'metal', x, 0.3, 0, 0.06, 0.06, 0.8, { tint: DARK });
    b.tube(
      f,
      'metal',
      [
        [0.88, 0.48, -0.36],
        [0.94, 1.1, -0.36],
        [0.94, 1.1, 0.36],
        [0.88, 0.48, 0.36],
      ],
      0.022,
      6,
      GREY,
    );
    b.tube(
      f,
      'metal',
      [
        [-0.9, 0.42, 0],
        [-1.35, 0.22, 0],
        [-1.45, 0.24, -0.12],
      ],
      0.02,
      6,
      GREY,
    );
    for (const [x, y, z, w, h, c] of [
      [-0.4, 0.66, 0.1, 0.7, 0.34, [0.3, 0.18, 0.11]],
      [0.34, 0.62, -0.1, 0.56, 0.26, [0.2, 0.22, 0.24]],
      [-0.36, 0.94, 0.06, 0.52, 0.22, [0.4, 0.3, 0.18]],
    ] as [number, number, number, number, number, RGB][]) {
      b.box(f, 'leather', x, y, z, w, h, 0.4, { ry: x * 0.3, tint: c });
      b.box(f, 'flat', x, y + h / 2 + 0.02, z + 0.16, 0.14, 0.025, 0.02, { tint: DARK });
    }
  },
  // 20 Bus der Linie 8 mit betretbarem Innenraum. Kollision und Boden baut daily.ts mit denselben Massen
  20: (b, f) => {
    const L = 9,
      W = 2.5,
      F = 0.42,
      C: RGB = [0.24, 0.38, 0.6];
    b.box(f, 'metal', 0, F - 0.06, 0, L, 0.12, W, { tint: DARK });
    b.quad(f, 'lino', [-L / 2, F + 0.005, W / 2], [L / 2, F + 0.005, W / 2], [L / 2, F + 0.005, -W / 2], [-L / 2, F + 0.005, -W / 2], {
      tint: [0.6, 0.55, 0.5],
    });
    b.box(f, 'enamel', 0, 2.72, 0, L, 0.14, W, { tint: WHITE });
    // Rueckwand, Front und Fahrerseite; auf der Tuerseite (+z) bleiben zwei Einstiege frei
    const side = (z: number, x0: number, x1: number): void => {
      b.box(f, 'enamel', (x0 + x1) / 2, F + 0.45, z, x1 - x0, 0.9, 0.06, { tint: C });
      b.box(f, 'enamel', (x0 + x1) / 2, 2.52, z, x1 - x0, 0.3, 0.06, { tint: WHITE });
      const n = Math.max(1, Math.round((x1 - x0) / 1.4));
      for (let i = 0; i <= n; i++) b.box(f, 'enamel', x0 + ((x1 - x0) * i) / n, 1.86, z, 0.07, 1.1, 0.07, { tint: WHITE });
      b.box(f, 'glass', (x0 + x1) / 2, 1.86, z, x1 - x0, 1.06, 0.012, { tint: [0.7, 0.8, 0.84] });
    };
    side(-W / 2, -L / 2, L / 2);
    for (const [x0, x1] of [
      [-L / 2, -0.62],
      [0.62, 3.2],
      [4.3, L / 2],
    ] as const)
      side(W / 2, x0, x1);
    for (const s of [-1, 1]) {
      b.box(f, 'enamel', (s * L) / 2, F + 0.45, 0, 0.06, 0.9, W, { tint: C });
      b.box(f, 'enamel', (s * L) / 2, 2.52, 0, 0.06, 0.3, W, { tint: WHITE });
      b.box(f, 'glass', (s * L) / 2, 1.86, 0, 0.012, 1.06, W, { tint: [0.7, 0.8, 0.84] });
      for (const z of [-W / 2, 0, W / 2]) b.box(f, 'enamel', (s * L) / 2, 1.86, z, 0.07, 1.1, 0.07, { tint: WHITE });
    }
    for (const x of [-2.5, 2.1])
      for (const z of [-1, 1]) {
        const g = f.sub(x, 0.42, z * 1.284, z > 0 ? 0 : Math.PI);
        wheel(b, f, x, 0.42, z * 1.26, 0.42, 0.18, [0.05, 0.05, 0.055]);
        b.cyl(f.sub(x, 0.42, z * 1.31, z > 0 ? 0 : Math.PI), 'enamel', 0, 0, 0, 0.22, 0.22, 0.02, 14, [0.3, 0.32, 0.34]);
        b.cyl(f.sub(x, 0.42, z * 1.33, z > 0 ? 0 : Math.PI), 'enamel', 0, 0, 0, 0.09, 0.09, 0.03, 10, [0.6, 0.6, 0.56]);
        // Radkasten: dunkler Bogen auf dem Blech
        b.prism(
          g,
          'flat',
          Array.from({ length: 13 }, (_, i): [number, number] => [Math.cos((i / 12) * Math.PI) * 0.5, Math.sin((i / 12) * Math.PI) * 0.5]),
          -0.02,
          0.004,
          { tint: [0.03, 0.03, 0.035] },
        );
      }
    for (const [x0, x1] of [
      [-0.62, 0.62],
      [3.2, 4.3],
    ] as const)
      b.box(f, 'metal', (x0 + x1) / 2, 0.195, W / 2 + 0.17, x1 - x0, 0.05, 0.3, { tint: GREY });
    for (let i = 0; i < 5; i++) {
      const x = -3.4 + i * 1.1;
      for (const [y, h, d, r2] of [
        [F + 0.42, 0.1, 0.46, 0],
        [F + 0.72, 0.56, 0.08, 0.1],
      ] as const)
        b.box(f, 'leather', x + (h > 0.3 ? -0.22 : 0), y, -0.74, h > 0.3 ? 0.08 : d, h, 0.86, { rz: r2, tint: [0.36, 0.12, 0.09] });
      b.box(f, 'metal', x, F + 0.2, -0.74, 0.08, 0.4, 0.6, { tint: GREY });
    }
    for (const x of [-1.2, 1.4]) b.cyl(f, 'chrome', x, F + 1.1, 0.5, 0.018, 0.018, 2.2, 8, GREY);
    for (const z of [-0.3, 0.3]) b.box(f, 'chrome', 0, 2.44, z, L - 1.6, 0.03, 0.03, { tint: GREY });
    b.box(f, 'leather', 3.5, F + 0.42, -0.7, 0.5, 0.12, 0.5, { tint: DARK });
    b.box(f, 'leather', 3.24, F + 0.75, -0.7, 0.1, 0.6, 0.5, { tint: DARK });
    const g = f.sub(4.0, F + 0.86, -0.7, Math.PI / 2);
    b.tube(
      g,
      'enamel',
      Array.from({ length: 15 }, (_, i): P3 => [Math.cos(i * 0.4488) * 0.24, Math.sin(i * 0.4488) * 0.2, Math.sin(i * 0.4488) * 0.12]),
      0.015,
      6,
      DARK,
    );
    D[14](b, f.sub(-1.2, F, 0.5, Math.PI), () => 0.5);
    D[15](b, f.sub(1.4, F - 0.1, 0.42, Math.PI), () => 0.5);
    b.sign(f, '8 · ЦЕНТР', 'dark', 0, 2.52, W / 2 + 0.036, 1.5, 0.24);
    b.sign(f.sub(L / 2 + 0.036, 0, 0, Math.PI / 2), '8', 'dark', 0, 2.52, 0, 0.5, 0.26);
    for (const x of [-2.6, 0, 2.6]) b.box(f, 'glow', x, 2.63, 0, 0.6, 0.03, 0.2, { tint: LAMP });
    for (const z of [-0.9, 0.9]) b.box(f, 'enamel', L / 2 + 0.04, 0.78, z, 0.04, 0.2, 0.2, { tint: [0.8, 0.78, 0.66] });
  },
  // 21 Teppichklopfstange mit Teppich
  21: (b, f) => {
    for (const x of [-1.2, 1.2]) b.cyl(f, 'metal', x, 0.8, 0, 0.035, 0.035, 1.6, 8, [0.4, 0.44, 0.42]);
    b.box(f, 'metal', 0, 1.6, 0, 2.46, 0.06, 0.06, { tint: [0.4, 0.44, 0.42] });
    rug(b, f, 0.1, 0.98, 1.4, 1.16, 0.045);
    rug(b, f.sub(0, 0, 0, Math.PI), -0.1, 1.12, 1.4, 0.9, 0.045);
    b.tube(
      f,
      'woodG',
      [
        [1.05, 0.02, 0.12],
        [1.12, 0.62, 0.05],
      ],
      0.012,
      5,
      WOOD,
    );
    b.tube(
      f,
      'woodG',
      Array.from({ length: 11 }, (_, i): P3 => [1.14 + Math.sin(i * 0.628) * 0.09, 0.74 + Math.cos(i * 0.628) * 0.13, 0.04]),
      0.008,
      4,
      WOOD,
    );
  },
  // 22 Niedriges Karussell
  22: (b, f) => {
    b.cyl(f, 'metal', 0, 0.45, 0, 0.05, 0.05, 0.9, 10, DARK);
    b.cyl(f, 'metal', 0, 0.2, 0, 0.95, 0.95, 0.05, 18, [0.5, 0.2, 0.14]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.2832,
        c = Math.cos(a),
        s = Math.sin(a);
      b.tube(
        f,
        'enamel',
        [
          [c * 0.92, 0.22, s * 0.92],
          [c * 0.92, 0.78, s * 0.92],
          [c * 0.1, 0.86, s * 0.1],
        ],
        0.02,
        6,
        i % 2 ? YELL : BLUE,
      );
      b.box(f, 'woodG', c * 0.6, 0.4, s * 0.6, 0.4, 0.035, 0.28, { ry: -a, tint: i % 2 ? [0.6, 0.3, 0.2] : [0.3, 0.44, 0.5] });
    }
  },
  // 23 Kletterrakete
  23: (b, f) => {
    const R = (y: number): number => (y < 0.4 ? 0.85 : y < 2.4 ? 0.85 - (y - 0.4) * 0.06 : Math.max(0.02, 0.73 * (1 - (y - 2.4) / 1.5)));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.2832;
      b.tube(
        f,
        'enamel',
        [0, 0.4, 1.4, 2.4, 3.1, 3.9].map((y): P3 => [Math.cos(a) * R(y), y, Math.sin(a) * R(y)]),
        0.022,
        6,
        i % 2 ? RED : [0.6, 0.62, 0.62],
      );
    }
    for (const y of [0.4, 0.9, 1.4, 1.9, 2.4, 3.0])
      b.tube(
        f,
        'enamel',
        Array.from({ length: 13 }, (_, i): P3 => [Math.cos(i * 0.5236) * R(y), y, Math.sin(i * 0.5236) * R(y)]),
        0.018,
        5,
        [0.6, 0.62, 0.62],
      );
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * 6.2832;
      b.tube(
        f,
        'enamel',
        [
          [Math.cos(a) * 0.8, 1.1, Math.sin(a) * 0.8],
          [Math.cos(a) * 1.35, 0.3, Math.sin(a) * 1.35],
          [Math.cos(a) * 1.35, 0, Math.sin(a) * 1.35],
          [Math.cos(a) * 0.85, 0.3, Math.sin(a) * 0.85],
        ],
        0.025,
        6,
        RED,
      );
    }
    b.star(f, 'enamel', 0, 4.05, 0, 0.14, 0.03, [0.7, 0.1, 0.06]);
  },
  // 24 Wippe
  24: (b, f) => {
    for (const s of [-1, 1])
      b.tube(
        f,
        'metal',
        [
          [0, 0, s * 0.3],
          [0, 0.56, s * 0.1],
        ],
        0.03,
        6,
        DARK,
      );
    b.box(f, 'woodG', 0, 0.58, 0, 2.7, 0.05, 0.24, { rz: 0.17, tint: [0.3, 0.46, 0.4] });
    for (const s of [-1, 1]) {
      const x = s * 1.14,
        y = 0.58 + x * 0.17;
      b.tube(
        f,
        'metal',
        [
          [x - s * 0.28, y, -0.13],
          [x - s * 0.28, y + 0.3, -0.13],
          [x - s * 0.28, y + 0.3, 0.13],
          [x - s * 0.28, y, 0.13],
        ],
        0.014,
        5,
        YELL,
      );
      b.box(f, 'woodG', x, y + 0.04, 0, 0.36, 0.04, 0.3, { rz: 0.17, tint: [0.62, 0.3, 0.18] });
    }
    b.lathe(
      f,
      'flat',
      -1.2,
      0,
      [
        [0.16, 0],
        [0.2, 0.05],
        [0.16, 0.1],
      ],
      12,
      DARK,
    );
  },
  // 25 Kinderwagen: Wanne, geripptes Verdeck, vier Speichenraeder
  25: (b, f) => {
    const C: RGB = [0.34, 0.5, 0.95],
      E: RGB = [0.24, 0.38, 0.74];
    b.prism(
      f.sub(0, 0.5, 0, 0),
      'cloth',
      [
        [-0.36, 0.28],
        [-0.3, 0.04],
        [-0.2, 0],
        [0.24, 0],
        [0.34, 0.06],
        [0.42, 0.28],
      ],
      -0.2,
      0.2,
      { tint: C },
    );
    b.box(f, 'cloth', 0.12, 0.8, 0, 0.54, 0.05, 0.34, { tint: [1.6, 1.5, 1.3] });
    for (const z of [-0.205, 0.205]) b.box(f, 'chrome', 0.03, 0.785, z, 0.78, 0.014, 0.012, { tint: GREY });
    // Verdeck: Streifen um die Achse am Kopfende
    const O: [number, number] = [-0.06, 0.79],
      R = 0.34,
      q = (a: number): [number, number] => [O[0] - Math.cos(a) * R, O[1] + Math.sin(a) * R];
    for (let i = 0; i < 6; i++) {
      const [ax, ay] = q((i * Math.PI) / 9.5),
        [cx, cy] = q(((i + 1) * Math.PI) / 9.5),
        t = i % 2 ? C : E;
      b.quad(f, 'cloth', [ax, ay, 0.21], [cx, cy, 0.21], [cx, cy, -0.21], [ax, ay, -0.21], { tint: t });
      b.quad(f, 'cloth', [ax, ay, -0.21], [cx, cy, -0.21], [cx, cy, 0.21], [ax, ay, 0.21], { tint: [0.2, 0.26, 0.4] });
      const p = (k: number): [number, number][] => [O, [cx, cy], [ax, ay]].map(([x, y]) => [x * k, y]);
      for (const z of [-0.21, 0.21]) b.prism(f, 'cloth', p(1), z - 0.004, z + 0.004, { tint: t });
      b.box(f, 'cloth', cx, cy, 0, 0.018, 0.018, 0.43, { tint: DARK });
    }
    for (const x of [-0.3, 0.3]) for (const z of [-0.24, 0.24]) wheel(b, f, x, 0.17, z, 0.17, 0.03, [0.5, 0.48, 0.44]);
    for (const z of [-0.2, 0.2]) {
      b.tube(
        f,
        'chrome',
        [
          [-0.36, 0.2, z],
          [-0.1, 0.42, z],
          [0.36, 0.22, z],
        ],
        0.011,
        5,
        GREY,
      );
      b.tube(
        f,
        'chrome',
        [
          [0.3, 0.6, z],
          [0.56, 0.86, z],
          [0.7, 0.98, z],
        ],
        0.011,
        5,
        GREY,
      );
    }
    b.box(f, 'enamel', 0.7, 0.98, 0, 0.03, 0.03, 0.42, { tint: DARK });
  },
  // 26 Teppich ueber der Bruestung eines verglasten Balkons
  26: (b, f) => {
    b.box(f, 'concrete', 0, 2.74, 0.45, 2.3, 0.14, 0.9, { tint: [0.6, 0.6, 0.58] });
    b.box(f, 'panel', 0, 3.3, 0.88, 2.3, 1.0, 0.06, { tint: [0.5, 0.6, 0.62] });
    for (const s of [-1, 1]) b.box(f, 'panel', s * 1.12, 3.3, 0.45, 0.06, 1.0, 0.86, { tint: [0.5, 0.6, 0.62] });
    for (let i = 0; i <= 4; i++) b.box(f, 'woodG', -1.1 + i * 0.55, 4.4, 0.88, 0.05, 1.2, 0.05, { tint: WHITE });
    for (const y of [3.82, 5.0]) b.box(f, 'woodG', 0, y, 0.88, 2.26, 0.05, 0.05, { tint: WHITE });
    b.box(f, 'winLit', 0, 4.4, 0.86, 2.2, 1.14, 0.01, { uv: 8, tint: [0.8, 0.6, 0.36], skip: 'tblrk' });
    rug(b, f, 0.2, 3.36, 1.3, 0.94, 0.93);
  },
  // 27 Waescheleine mit Klammern: Laken, Hemd, Hose, Handtuch
  27: (b, f, r) => {
    for (const x of [-1.7, 1.7]) {
      b.cyl(f, 'metal', x, 1.0, 0, 0.035, 0.035, 2.0, 7, [0.4, 0.44, 0.42]);
      b.box(f, 'metal', x, 1.98, 0, 0.05, 0.05, 0.9, { tint: [0.4, 0.44, 0.42] });
    }
    const CUT: [number, number][][] = [
        [
          [-0.36, 0],
          [-0.35, -0.86],
          [0.34, -0.84],
          [0.36, 0],
        ],
        [
          [-0.24, 0],
          [-0.23, -0.44],
          [-0.36, -0.72],
          [-0.26, -0.78],
          [-0.13, -0.6],
          [-0.07, -0.62],
          [0.07, -0.62],
          [0.13, -0.6],
          [0.27, -0.8],
          [0.36, -0.73],
          [0.23, -0.44],
          [0.24, 0],
        ],
        [
          [-0.21, 0],
          [-0.24, -0.92],
          [-0.05, -0.93],
          [0, -0.3],
          [0.06, -0.93],
          [0.25, -0.9],
          [0.21, 0],
        ],
        [
          [-0.2, 0],
          [-0.19, -0.56],
          [0.2, -0.54],
          [0.2, 0],
        ],
      ],
      DYE: RGB[] = [
        [1.75, 1.7, 1.6],
        [0.5, 0.72, 1.2],
        [0.5, 0.48, 0.5],
        [1.15, 0.36, 0.3],
      ];
    for (const z of [-0.36, 0.36]) {
      b.tube(
        f,
        'cloth',
        [
          [-1.7, 1.98, z],
          [0, 1.88, z],
          [1.7, 1.98, z],
        ],
        0.005,
        3,
        [1.3, 1.2, 1],
      );
      for (let i = 0; i < 4; i++) {
        const x = -1.22 + i * 0.8 + r() * 0.08,
          k = (i + (z > 0 ? 2 : 0)) % 4,
          y = 1.885 + x * x * 0.03;
        b.prism(f.sub(x, y, z, (r() - 0.5) * 0.14), 'cloth', CUT[k], -0.006, 0.006, { tint: DYE[k] });
        for (const s of [-1, 1]) b.box(f, 'woodG', x + s * (k ? 0.17 : 0.3), y + 0.005, z, 0.014, 0.07, 0.03, { tint: [0.8, 0.62, 0.4] });
      }
    }
  },
  // 28 Dominotisch
  28: (b, f, r) => {
    b.box(f, 'woodG', 0, 0.72, 0, 1.4, 0.05, 0.74, { tint: [0.36, 0.44, 0.36] });
    for (const x of [-0.5, 0.5]) b.box(f, 'woodG', x, 0.35, 0, 0.1, 0.7, 0.5, { tint: WOOD });
    for (const z of [-0.7, 0.7]) {
      b.box(f, 'woodG', 0, 0.44, z, 1.4, 0.05, 0.26, { tint: [0.36, 0.44, 0.36] });
      for (const x of [-0.5, 0.5]) b.box(f, 'woodG', x, 0.21, z, 0.08, 0.42, 0.2, { tint: WOOD });
    }
    for (let i = 0; i < 9; i++) {
      const g = f.sub(-0.4 + i * 0.1, 0.752, Math.sin(i * 0.9) * 0.08, i % 3 === 1 ? 1.57 : 0);
      b.box(g, 'enamel', 0, 0, 0, 0.1, 0.012, 0.05, { tint: DARK });
      b.box(g, 'enamel', 0, 0.0065, 0, 0.004, 0.002, 0.046, { tint: WHITE });
      for (const s of [-1, 1]) b.box(g, 'enamel', s * 0.025, 0.0065, (r() - 0.5) * 0.02, 0.008, 0.002, 0.008, { tint: WHITE });
    }
    for (const [x, z] of [
      [0.52, 0.2],
      [-0.5, -0.24],
    ] as const)
      b.lathe(
        f,
        'enamel',
        x,
        z,
        [
          [0.03, 0.745],
          [0.034, 0.83],
        ],
        8,
        [0.7, 0.56, 0.4],
      );
  },
  // 29 Eingangsbrett mit handgeschriebenen Zetteln
  29: (b, f, r) => {
    b.box(f, 'woodD', 0, 1.55, 0.02, 1.1, 0.8, 0.04, { tint: [0.44, 0.33, 0.22] });
    b.sign(f, 'ДЛЯ ЖИЛЬЦОВ', 'plate', 0, 1.88, 0.045, 0.7, 0.1);
    for (let i = 0; i < 7; i++) {
      const x = -0.4 + (i % 4) * 0.27 + r() * 0.04,
        y = i < 4 ? 1.64 : 1.33,
        w = 0.17 + r() * 0.05,
        h = 0.2 + r() * 0.06,
        t = (r() - 0.5) * 0.16;
      b.box(f, 'flat', x, y, 0.044 + i * 0.0006, w, h, 0.003, { rz: t, tint: i % 3 ? [0.8, 0.76, 0.62] : [0.7, 0.74, 0.74] });
      for (let k = 0; k < 5; k++)
        b.box(f, 'flat', x - 0.01, y + h * 0.32 - k * 0.034, 0.048 + i * 0.0006, w * (0.7 - (k % 2) * 0.2), 0.006, 0.001, {
          rz: t,
          tint: [0.14, 0.16, 0.4],
        });
      if (i === 5)
        for (let k = 0; k < 6; k++)
          b.box(f, 'flat', x - w / 2 + (k + 0.5) * (w / 6), y - h / 2 - 0.02, 0.046, w / 7, 0.05, 0.002, { tint: [0.8, 0.76, 0.62] });
      b.box(f, 'chrome', x, y + h * 0.42, 0.052, 0.012, 0.012, 0.004, { tint: RED });
    }
  },
  // 30 Holzski mit Stoecken, an die Wand gelehnt
  30: (b, f) => {
    for (const [x, t] of [
      [-0.1, 0.05],
      [0.05, 0.02],
    ] as const) {
      b.box(f, 'woodG', x, 0.94, 0.16, 0.07, 1.86, 0.014, { rx: -0.09, rz: t, tint: [0.62, 0.32, 0.16] });
      b.box(f, 'woodG', x - 0.09, 1.93, 0.11, 0.055, 0.16, 0.012, { rx: 0.35, rz: t, tint: [0.62, 0.32, 0.16] });
      b.box(f, 'leather', x, 0.86, 0.19, 0.09, 0.07, 0.05, { tint: DARK });
    }
    for (const x of [0.2, 0.28]) {
      b.tube(
        f,
        'woodG',
        [
          [x, 0.03, 0.26],
          [x + 0.03, 1.3, 0.05],
        ],
        0.011,
        5,
        [0.6, 0.46, 0.26],
      );
      b.tube(
        f,
        'metal',
        Array.from({ length: 9 }, (_, i): P3 => [x + 0.005 + Math.cos(i * 0.785) * 0.055, 0.12, 0.245 + Math.sin(i * 0.785) * 0.055]),
        0.005,
        4,
        GREY,
      );
    }
  },
  // 31 Briefkastenwand
  31: (b, f) => {
    b.box(f, 'metal', 0, 1.35, 0.03, 1.32, 0.86, 0.06, { tint: DARK });
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 5; i++) {
        const x = -0.52 + i * 0.26,
          y = 1.07 + j * 0.28;
        b.box(f, 'enamel', x, y, 0.09, 0.24, 0.26, 0.14, { tint: (i + j) % 4 ? [0.3, 0.42, 0.5] : [0.34, 0.46, 0.4] });
        b.box(f, 'flat', x, y + 0.08, 0.162, 0.18, 0.018, 0.003, { tint: DARK });
        b.sign(f, String(j * 5 + i + 1), 'plate', x, y - 0.02, 0.163, 0.09, 0.07);
        if ((i * 3 + j) % 6 === 1) b.box(f, 'flat', x + 0.02, y + 0.12, 0.17, 0.13, 0.1, 0.02, { rx: 0.4, tint: [0.76, 0.73, 0.62] });
      }
  },
  // 32 Zaehlerschrank mit Porzellansicherungen, Tuer offen
  32: (b, f) => {
    b.box(f, 'metal', 0, 1.55, 0.05, 0.6, 0.8, 0.1, { tint: [0.36, 0.38, 0.38] });
    b.box(f, 'flat', 0, 1.55, 0.102, 0.54, 0.74, 0.004, { tint: [0.16, 0.15, 0.13] });
    b.box(f, 'metal', 0.43, 1.55, 0.36, 0.02, 0.8, 0.56, { ry: 0.5, tint: [0.36, 0.38, 0.38] });
    for (const x of [-0.13, 0.13]) {
      b.box(f, 'enamel', x, 1.72, 0.14, 0.18, 0.22, 0.08, { tint: DARK });
      b.box(f, 'glass', x, 1.74, 0.183, 0.13, 0.07, 0.004, { tint: [0.9, 0.95, 0.95] });
      b.sign(f, '0 4 8 1 7', 'plate', x, 1.74, 0.1805, 0.12, 0.04);
    }
    for (let i = 0; i < 4; i++)
      b.cyl(
        f.sub(-0.18 + i * 0.12, 1.36, 0.14, 0),
        'enamel',
        0,
        0,
        0,
        0.036,
        0.03,
        0.07,
        10,
        i === 2 ? [0.5, 0.42, 0.34] : [0.88, 0.86, 0.8],
      );
    for (const x of [-0.18, 0.06])
      b.tube(
        f,
        'cloth',
        [
          [x, 1.31, 0.13],
          [x + 0.04, 1.22, 0.14],
          [x + 0.1, 1.2, 0.12],
        ],
        0.007,
        4,
        [0.6, 0.5, 0.3],
      );
  },
  // 33 Gussheizkoerper mit Entlueftungsventil
  33: (b, f) => {
    for (let i = 0; i < 9; i++) {
      const x = -0.4 + i * 0.1;
      b.box(f, 'enamel', x, 0.46, 0.13, 0.07, 0.58, 0.15, { tint: [0.72, 0.7, 0.62] });
      b.box(f, 'enamel', x, 0.76, 0.13, 0.055, 0.04, 0.12, { tint: [0.72, 0.7, 0.62] });
      b.box(f, 'enamel', x, 0.15, 0.13, 0.055, 0.05, 0.12, { tint: [0.72, 0.7, 0.62] });
    }
    for (const y of [0.22, 0.7])
      b.tube(
        f,
        'enamel',
        [
          [-0.5, y, 0.13],
          [0.62, y, 0.13],
          [0.7, y, 0.05],
        ],
        0.028,
        7,
        [0.72, 0.7, 0.62],
      );
    b.box(f, 'gold', -0.53, 0.7, 0.13, 0.06, 0.03, 0.03);
    b.box(f, 'gold', -0.55, 0.74, 0.13, 0.012, 0.05, 0.03);
    b.lathe(
      f,
      'enamel',
      -0.56,
      0.16,
      [
        [0.05, 0],
        [0.075, 0.12],
      ],
      10,
      [0.62, 0.68, 0.7],
    );
  },
  // 34 Kuechenradio auf einem Wandbrett
  34: (b, f) => {
    b.box(f, 'woodG', 0, 1.42, 0.15, 0.66, 0.03, 0.28, { tint: WHITE });
    for (const x of [-0.24, 0.24]) b.box(f, 'metal', x, 1.33, 0.1, 0.02, 0.16, 0.18, { tint: GREY });
    b.box(f, 'woodD', 0, 1.6, 0.14, 0.5, 0.32, 0.22, { tint: [0.6, 0.36, 0.2] });
    b.box(f, 'cloth', -0.08, 1.62, 0.252, 0.3, 0.24, 0.004, { tint: [1.1, 0.86, 0.5] });
    b.box(f, 'glow', 0.16, 1.68, 0.253, 0.11, 0.06, 0.004, { tint: [0.9, 0.62, 0.26] });
    b.box(f, 'flat', 0.15, 1.68, 0.256, 0.004, 0.06, 0.002, { tint: RED });
    for (const y of [1.57, 1.51]) b.cyl(f.sub(0.16, y, 0.26, 0), 'enamel', 0, 0, 0, 0.018, 0.018, 0.02, 10, WHITE);
    b.lathe(
      f,
      'enamel',
      -0.28,
      0.16,
      [
        [0.035, 1.435],
        [0.05, 1.52],
        [0.03, 1.56],
      ],
      9,
      [0.5, 0.66, 0.7],
    );
  },
  // 35 Standfernseher im Holzgehaeuse mit Deckchen
  35: (b, f) => {
    legs(b, f.sub(0, 0, 0.26, 0), 0.62, 0.3, 0.34, 0.035, WOOD);
    b.box(f, 'woodD', 0, 0.68, 0.26, 0.76, 0.66, 0.44, { tint: [0.62, 0.38, 0.22] });
    b.box(f, 'enamel', -0.08, 0.74, 0.484, 0.5, 0.42, 0.012, { tint: DARK });
    b.box(f, 'glass', -0.08, 0.74, 0.492, 0.44, 0.35, 0.01, { tint: [0.3, 0.38, 0.4] });
    b.box(f, 'cloth', 0.02, 0.44, 0.483, 0.66, 0.1, 0.006, { tint: [0.9, 0.7, 0.4] });
    for (const y of [0.88, 0.78, 0.68]) b.cyl(f.sub(0.28, y, 0.49, 0), 'enamel', 0, 0, 0, 0.022, 0.022, 0.03, 10, WHITE);
    b.box(f, 'cloth', 0, 1.014, 0.26, 0.5, 0.008, 0.36, { ry: 0.78, tint: [1.8, 1.75, 1.6] });
    b.lathe(
      f,
      'enamel',
      0.18,
      0.2,
      [
        [0.04, 1.02],
        [0.06, 1.1],
        [0.025, 1.2],
        [0.035, 1.24],
      ],
      10,
      [0.3, 0.44, 0.6],
    );
    for (const s of [-1, 1])
      b.tube(
        f,
        'chrome',
        [
          [-0.12, 1.02, 0.22],
          [-0.12 + s * 0.24, 1.42, 0.14],
        ],
        0.005,
        4,
        GREY,
      );
  },
  // 36 Wandteppich
  36: (b, f) => rug(b, f, 0, 1.62, 2.0, 1.3, 0.018),
  // 37 Garderobe mit Filzstiefeln und Maenteln
  37: (b, f, r) => {
    b.box(f, 'woodD', 0, 1.78, 0.03, 1.3, 0.14, 0.04, { tint: WOOD });
    b.box(f, 'woodD', 0, 1.98, 0.14, 1.34, 0.03, 0.26, { tint: WOOD });
    for (let i = 0; i < 5; i++) {
      const x = -0.52 + i * 0.26;
      b.tube(
        f,
        'chrome',
        [
          [x, 1.78, 0.05],
          [x, 1.76, 0.12],
          [x, 1.8, 0.14],
        ],
        0.008,
        4,
        GREY,
      );
      if (i !== 3)
        b.lathe(
          f,
          'cloth',
          x,
          0.15,
          [
            [0.17, 0.7],
            [0.15, 1.2],
            [0.16, 1.6],
            [0.05, 1.76],
          ],
          8,
          (
            [
              [0.34, 0.32, 0.3],
              [0.5, 0.36, 0.26],
              [0.3, 0.36, 0.5],
              [0.56, 0.2, 0.18],
            ] as RGB[]
          )[Math.floor(r() * 4)],
        );
    }
    for (const x of [-0.4, 0])
      b.lathe(
        f,
        'cloth',
        x,
        0.14,
        [
          [0.12, 1.995],
          [0.13, 2.05],
          [0.1, 2.13],
          [0.02, 2.15],
        ],
        9,
        [0.42, 0.34, 0.28],
      );
    for (const x of [-0.42, -0.24, 0.16, 0.32]) {
      b.lathe(
        f,
        'cloth',
        x,
        0.18,
        [
          [0.06, 0.02],
          [0.065, 0.1],
          [0.062, 0.36],
          [0.066, 0.38],
        ],
        9,
        [0.66, 0.62, 0.56],
      );
      b.box(f, 'cloth', x, 0.06, 0.26, 0.11, 0.1, 0.16, { tint: [0.66, 0.62, 0.56] });
      b.box(f, 'flat', x, 0.012, 0.22, 0.12, 0.024, 0.26, { tint: DARK });
    }
  },
  // 38 Kuechentisch mit Wachstuch
  38: (b, f) => {
    legs(b, f, 1.06, 0.62, 0.72, 0.05, WOOD);
    b.box(f, 'enamel', 0, 0.75, 0, 1.24, 0.02, 0.8, { tint: [0.78, 0.76, 0.66] });
    for (let i = 0; i < 6; i++) b.box(f, 'enamel', -0.52 + i * 0.208, 0.7615, 0, 0.04, 0.002, 0.8, { tint: [0.5, 0.16, 0.12] });
    for (let i = 0; i < 4; i++) b.box(f, 'enamel', 0, 0.762, -0.3 + i * 0.2, 1.24, 0.002, 0.04, { tint: [0.5, 0.16, 0.12] });
    for (const z of [-0.41, 0.41]) b.box(f, 'enamel', 0, 0.68, z, 1.24, 0.16, 0.008, { tint: [0.74, 0.7, 0.6] });
    b.lathe(
      f,
      'enamel',
      -0.3,
      0.1,
      [
        [0.1, 0.765],
        [0.13, 0.79],
        [0.12, 0.79],
      ],
      14,
      WHITE,
    );
    b.lathe(
      f,
      'enamel',
      0.34,
      -0.16,
      [
        [0.034, 0.765],
        [0.038, 0.86],
      ],
      9,
      [0.7, 0.5, 0.3],
    );
    b.box(f, 'flat', 0.1, 0.8, 0.12, 0.24, 0.08, 0.12, { ry: 0.3, tint: [0.4, 0.24, 0.1] });
    b.lathe(
      f,
      'enamel',
      -0.05,
      -0.2,
      [
        [0.04, 0.765],
        [0.05, 0.82],
        [0.03, 0.85],
      ],
      9,
      [0.3, 0.46, 0.6],
    );
  },
  // 39 Teekessel auf einem Gaskocher
  39: (b, f) => {
    b.box(f, 'woodG', 0, 0.38, 0.2, 0.6, 0.76, 0.4, { tint: [0.66, 0.7, 0.66] });
    b.box(f, 'enamel', 0, 0.8, 0.2, 0.52, 0.09, 0.34, { tint: WHITE });
    for (const x of [-0.13, 0.13])
      b.lathe(
        f,
        'metal',
        x,
        0.2,
        [
          [0.09, 0.85],
          [0.09, 0.865],
          [0.03, 0.865],
        ],
        12,
        DARK,
      );
    b.lathe(
      f,
      'enamel',
      -0.13,
      0.2,
      [
        [0.1, 0.87],
        [0.12, 0.92],
        [0.1, 1.0],
        [0.05, 1.05],
        [0.05, 1.06],
        [0.012, 1.09],
      ],
      14,
      [0.2, 0.42, 0.34],
    );
    b.tube(
      f,
      'enamel',
      [
        [-0.02, 0.93, 0.2],
        [0.05, 0.98, 0.2],
        [0.07, 1.03, 0.2],
      ],
      0.014,
      6,
      [0.2, 0.42, 0.34],
    );
    b.tube(
      f,
      'metal',
      [
        [-0.22, 1.0, 0.2],
        [-0.21, 1.14, 0.2],
        [-0.05, 1.14, 0.2],
        [-0.04, 1.0, 0.2],
      ],
      0.008,
      5,
      DARK,
    );
    b.box(f, 'flat', -0.17, 0.93, 0.31, 0.03, 0.02, 0.006, { tint: DARK });
    for (const x of [-0.13, 0.13]) b.cyl(f.sub(x, 0.79, 0.38, 0), 'enamel', 0, 0, 0, 0.018, 0.018, 0.03, 9, DARK);
  },
  // 40 Kofferstapel mit Anhaengern
  40: (b, f) => {
    let y = 0;
    for (const [w, h, d, a, c] of [
      [0.86, 0.26, 0.5, 0.05, [0.3, 0.18, 0.1]],
      [0.74, 0.22, 0.44, -0.12, [0.22, 0.24, 0.22]],
      [0.6, 0.18, 0.38, 0.2, [0.42, 0.3, 0.17]],
    ] as [number, number, number, number, RGB][]) {
      const g = f.sub(0, y, 0, a);
      b.box(g, 'leather', 0, h / 2, 0, w, h, d, { tint: c });
      for (const x of [-0.3, 0.3])
        b.box(g, 'leather', x * w, h / 2, 0, 0.035, h + 0.008, d + 0.008, { tint: [c[0] * 0.6, c[1] * 0.6, c[2] * 0.6] });
      for (const x of [-1, 1])
        for (const q of [-1, 1]) b.box(g, 'metal', (x * w) / 2, h / 2, (q * d) / 2, 0.04, h + 0.01, 0.04, { tint: GREY });
      b.tube(
        g,
        'leather',
        [
          [-0.07, h / 2, d / 2],
          [-0.06, h / 2 + 0.03, d / 2 + 0.04],
          [0.06, h / 2 + 0.03, d / 2 + 0.04],
          [0.07, h / 2, d / 2],
        ],
        0.01,
        5,
        DARK,
      );
      b.box(g, 'flat', 0.13, h / 2 - 0.05, d / 2 + 0.012, 0.07, 0.11, 0.004, { rz: 0.2, tint: [0.78, 0.7, 0.5] });
      y += h;
    }
  },
  // 41 Ehrentafel mit gezeichneten Portraets
  41: (b, f, r) => {
    for (const x of [-1.15, 1.15]) b.box(f, 'metal', x, 1.0, 0, 0.08, 2.0, 0.08, { tint: GREY });
    b.box(f, 'enamel', 0, 1.42, 0, 2.4, 1.3, 0.06, { tint: [0.46, 0.07, 0.05] });
    b.sign(f, 'ЛУЧШИЕ ЛЮДИ ЦЕХА', 'gold', 0, 1.92, 0.034, 2.1, 0.2);
    for (let i = 0; i < 6; i++) {
      const x = -0.92 + i * 0.368,
        g = f.sub(x, 1.36, 0.032, 0),
        hair: RGB = i % 3 ? [0.12, 0.1, 0.09] : [0.4, 0.38, 0.36];
      b.box(g, 'flat', 0, 0, 0.002, 0.29, 0.42, 0.006, { tint: [0.66, 0.62, 0.52] });
      const o = (rx: number, ry: number, n = 12): [number, number][] =>
        Array.from({ length: n }, (_, k) => [Math.cos((k / n) * 6.2832) * rx, Math.sin((k / n) * 6.2832) * ry]);
      b.prism(
        g.sub(0, -0.13, 0, 0),
        'flat',
        [
          [-0.11, -0.07],
          [0.11, -0.07],
          [0.09, 0.03],
          [0.03, 0.06],
          [-0.03, 0.06],
          [-0.09, 0.03],
        ],
        0.006,
        0.009,
        { tint: [0.2 + r() * 0.1, 0.22, 0.26] },
      );
      b.prism(g.sub(0, 0.05, 0, 0), 'flat', o(0.066, 0.092), 0.007, 0.011, { tint: hair });
      b.prism(g.sub(0, 0.03, 0, 0), 'flat', o(0.054, 0.076), 0.008, 0.013, { tint: [0.56, 0.44, 0.36] });
      for (const s of [-1, 1]) b.box(g, 'flat', s * 0.02, 0.045, 0.014, 0.012, 0.006, 0.002, { tint: DARK });
      b.box(g, 'flat', 0, 0.004, 0.014, 0.022, 0.004, 0.002, { tint: [0.4, 0.2, 0.18] });
      b.box(g, 'flat', 0, -0.25, 0.004, 0.26, 0.05, 0.006, { tint: [0.8, 0.76, 0.62] });
    }
    b.star(f, 'gold', 0, 2.14, 0, 0.13, 0.03, [0.8, 0.6, 0.2]);
  },
  // 42 Keramikmosaik mit Bergleuten und Foerderturm
  42: (b, f, r) => {
    const W = 3.2,
      H = 2.0,
      n = 32,
      m = 20;
    b.box(f, 'concrete', 0, H / 2 + 0.35, -0.04, W + 0.3, H + 0.3, 0.1, { tint: GREY });
    // Bild als Raster: Himmel, Turm mit Rad, zwei Gestalten mit Lampen, Gleis
    const px = (i: number, j: number): RGB => {
      const x = i - 15.5,
        y = j;
      const man = (c: number): boolean => (Math.abs(x - c) < 2 && y > 1 && y < 9) || (Math.abs(x - c) < 1.2 && y >= 9 && y < 11.4);
      if (man(-9) || man(-4)) return y >= 9 ? [0.62, 0.44, 0.32] : [0.16, 0.2, 0.28];
      if (Math.hypot(x + 9, y - 11.8) < 0.8 || Math.hypot(x + 4, y - 11.8) < 0.8) return [0.95, 0.75, 0.25];
      if (Math.hypot(x - 7, y - 15) < 3 && Math.hypot(x - 7, y - 15) > 1.8) return [0.62, 0.12, 0.08];
      if (Math.abs(Math.abs(x - 7) - (15 - y) * 0.22) < 0.6 && y < 15 && y > 1) return [0.62, 0.12, 0.08];
      if (x > 2 && x < 12 && y % 5 === 0 && Math.abs(x - 7) < (15 - y) * 0.22) return [0.62, 0.12, 0.08];
      if (y < 2) return [0.2, 0.16, 0.13];
      return Math.hypot(x - 1, y - 21) < 7 ? [0.76, 0.58, 0.26] : y > 9 + Math.sin(i * 0.5) * 1.4 ? [0.26, 0.42, 0.56] : [0.4, 0.5, 0.5];
    };
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n;) {
        // Gleiche Nachbarn zu Streifen zusammenfassen, sonst wird es unnoetig fein
        const c = px(i, j);
        let e = i + 1;
        while (e < n && e - i < 3 && px(e, j).join() === c.join()) e++;
        const k = 0.82 + r() * 0.3;
        b.box(
          f,
          'enamel',
          -W / 2 + ((i + e) / 2) * (W / n),
          0.4 + (j + 0.5) * (H / m),
          0.016,
          (W / n) * (e - i) - 0.012,
          H / m - 0.012,
          0.02,
          { tint: [c[0] * k, c[1] * k, c[2] * k], skip: 'kltrb' },
        );
        i = e;
      }
  },
  // 43 Relief mit Hammer, Sichel und Aehren: heller Putz, tief genug fuer Schatten im Laternenlicht
  43: (b, f) => {
    const T: RGB = [0.86, 0.8, 0.68],
      G: RGB = [0.3, 0.25, 0.22];
    b.box(f, 'plaster2', 0, 2.5, 0.03, 2.6, 1.0, 0.06, { tint: G });
    for (const y of [2.0, 3.0]) b.box(f, 'plaster2', 0, y, 0.07, 2.74, 0.1, 0.14, { tint: T });
    for (const x of [-1.32, 1.32]) b.box(f, 'plaster2', x, 2.5, 0.07, 0.1, 1.1, 0.14, { tint: T });
    const g = f.sub(0, 2.49, 0.06, 0);
    // Sichel: nach oben spitz zulaufender Bogen
    for (let i = 0; i < 14; i++) {
      const a = -1.15 + i * 0.29,
        c = a + 0.3,
        w = (q: number): number => 0.058 * Math.min(1, (3.1 - q) / 1.7) + 0.006,
        q = (t: number, R: number): [number, number] => [Math.cos(t) * R * 0.3 + 0.02, Math.sin(t) * R * 0.3 + 0.02];
      b.prism(g, 'plaster2', [q(a, 1 - w(a) / 0.3), q(a, 1 + w(a) / 0.3), q(c, 1 + w(c) / 0.3), q(c, 1 - w(c) / 0.3)], 0, 0.06, {
        tint: T,
      });
    }
    b.box(g, 'plaster2', 0.1, -0.33, 0.03, 0.16, 0.07, 0.07, { rz: -0.45, tint: T });
    b.box(g, 'plaster2', -0.02, -0.02, 0.05, 0.065, 0.66, 0.08, { rz: 0.72, tint: T });
    b.box(g, 'plaster2', -0.22, 0.22, 0.055, 0.26, 0.13, 0.1, { rz: 0.72, tint: T });
    for (const s of [-1, 1]) {
      b.tube(
        g,
        'plaster2',
        [-1.2, -0.7, -0.2, 0.3, 0.8].map((a): P3 => [s * (0.55 + Math.cos(a) * 0.2), Math.sin(a) * 0.42, 0.02]),
        0.016,
        5,
        T,
      );
      for (let i = 0; i < 9; i++) {
        const a = -1.0 + i * 0.23,
          x = s * (0.55 + Math.cos(a) * 0.2),
          y = Math.sin(a) * 0.42;
        for (const d of [-1, 1])
          b.prism(
            g.sub(x + s * d * 0.055, y + 0.04, 0, 0),
            'plaster2',
            [
              [-0.028, -0.06],
              [0.028, -0.06],
              [0.034, 0.01],
              [s * d * 0.02, 0.085],
              [-0.034, 0.01],
            ],
            0,
            0.05,
            { tint: T },
          );
      }
    }
    b.star(g, 'plaster2', 0, 0.42, 0, 0.1, 0.05, T);
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) b.box(g, 'plaster2', s * 1.04, -0.24 + i * 0.24, 0.03, 0.3, 0.07, 0.05, { tint: T });
  },
  // 44 Stofffahne mit gefasstem Stern und gesticktem Emblem
  44: (b, f) => {
    b.cyl(f, 'woodG', 0, 1.35, 0.1, 0.02, 0.02, 2.7, 8, [0.6, 0.42, 0.2]);
    b.cyl(f, 'gold', 0, 2.74, 0.1, 0.03, 0.004, 0.12, 8);
    b.lathe(
      f,
      'metal',
      0,
      0.1,
      [
        [0.17, 0],
        [0.16, 0.05],
        [0.03, 0.1],
      ],
      12,
      DARK,
    );
    const n = 9,
      W = 1.0,
      z = (i: number): number => 0.1 + Math.sin(i * 0.95) * 0.05 * (i / n + 0.3);
    for (let i = 0; i < n; i++) {
      const a = 0.02 + (i * W) / n,
        c = 0.02 + ((i + 1) * W) / n,
        dy = (q: number): number => -q * 0.32;
      b.quad(f, 'cloth', [a, 1.85 + dy(a), z(i)], [c, 1.85 + dy(c), z(i + 1)], [c, 2.6 + dy(c), z(i + 1)], [a, 2.6 + dy(a), z(i)], {
        tint: [1.5, 0.14, 0.1],
      });
      b.quad(f, 'cloth', [a, 2.6 + dy(a), z(i)], [c, 2.6 + dy(c), z(i + 1)], [c, 1.85 + dy(c), z(i + 1)], [a, 1.85 + dy(a), z(i)], {
        tint: [1.1, 0.1, 0.07],
      });
      b.box(f, 'gold', (a + c) / 2, 1.85 + dy((a + c) / 2), (z(i) + z(i + 1)) / 2, W / n, 0.02, 0.012, { rz: -0.31 });
    }
    const g = f.sub(0.3, 2.24, 0.15, 0);
    b.star(g, 'gold', 0, 0.14, 0, 0.08, 0.008, [0.9, 0.7, 0.24]);
    b.tube(
      g,
      'gold',
      Array.from({ length: 10 }, (_, i): P3 => [Math.cos(-0.9 + i * 0.36) * 0.09, Math.sin(-0.9 + i * 0.36) * 0.09 - 0.04, 0.004]),
      0.009,
      5,
    );
    b.box(g, 'gold', 0, -0.04, 0.01, 0.016, 0.2, 0.01, { rz: 0.72 });
    b.box(g, 'gold', -0.065, 0.034, 0.01, 0.07, 0.036, 0.012, { rz: 0.72 });
  },
  // 45 Wandlautsprecher unter einem Blechdach
  45: (b, f) => {
    b.box(f, 'metal', 0, 2.5, 0.12, 0.06, 0.06, 0.26, { tint: GREY });
    b.box(f, 'corr', 0, 2.86, 0.24, 0.62, 0.03, 0.56, { rx: 0.3, tint: [0.44, 0.46, 0.46] });
    const g = f.sub(0, 2.52, 0.24, 0);
    // Trichter aus zwoelf Flaechen, Oeffnung nach vorn
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.2832,
        c = ((i + 1) / 12) * 6.2832,
        q = (w: number, R: number, z: number): P3 => [Math.cos(w) * R, Math.sin(w) * R, z];
      b.quad(g, 'metal', q(a, 0.06, 0), q(c, 0.06, 0), q(c, 0.2, 0.3), q(a, 0.2, 0.3), { tint: [0.5, 0.52, 0.5] });
      b.quad(g, 'metal', q(c, 0.06, 0), q(a, 0.06, 0), q(a, 0.2, 0.3), q(c, 0.2, 0.3), { tint: [0.16, 0.17, 0.17] });
    }
    b.box(g, 'metal', 0, 0, -0.07, 0.13, 0.13, 0.14, { tint: DARK });
    b.tube(
      f,
      'flat',
      [
        [0.05, 2.5, 0.1],
        [0.12, 2.2, 0.02],
        [0.1, 1.2, 0.02],
      ],
      0.008,
      4,
      DARK,
    );
  },
  // 46 Pfoertnerhaeuschen mit Schranke und Telefon
  46: (b, f) => {
    for (const s of [-1, 1]) b.box(f, 'woodG', s * 0.78, 1.15, 0, 0.06, 2.3, 1.5, { tint: [0.4, 0.5, 0.48] });
    b.box(f, 'woodG', 0, 1.15, -0.72, 1.6, 2.3, 0.06, { tint: [0.4, 0.5, 0.48] });
    b.box(f, 'woodG', 0, 0.5, 0.72, 1.6, 1.0, 0.06, { tint: [0.4, 0.5, 0.48] });
    b.box(f, 'winLit', 0, 1.5, 0.7, 1.5, 0.96, 0.02, { uv: 8, tint: [0.9, 0.68, 0.4], skip: 'tblr' });
    for (const x of [-0.76, 0, 0.76]) b.box(f, 'woodG', x, 1.5, 0.73, 0.05, 1.0, 0.06, { tint: WHITE });
    b.box(f, 'corr', 0, 2.36, 0, 1.9, 0.06, 1.9, { rx: 0.05, tint: GREY });
    b.sign(f, 'ПРОХОДНАЯ', 'plate', 0, 2.14, 0.76, 1.1, 0.2);
    b.box(f, 'metal', 0.5, 1.12, 0.84, 0.2, 0.22, 0.12, { tint: DARK });
    b.tube(
      f,
      'enamel',
      [
        [0.42, 1.26, 0.9],
        [0.5, 1.28, 0.92],
        [0.58, 1.26, 0.9],
      ],
      0.018,
      6,
      DARK,
    );
    // Schranke, halb offen: der Fussweg daneben bleibt frei
    b.box(f, 'metal', 1.25, 0.5, 0.5, 0.2, 1.0, 0.2, { tint: DARK });
    const g = f.sub(1.25, 0.98, 0.5, 0);
    for (let i = 0; i < 8; i++)
      b.box(g, 'enamel', 0.24 + i * 0.32 * 0.72, 0.03 + i * 0.32 * 0.69, 0, 0.32, 0.08, 0.05, { rz: 0.765, tint: i % 2 ? WHITE : RED });
    b.box(g, 'metal', -0.24, -0.2, 0, 0.26, 0.2, 0.14, { rz: 0.765, tint: GREY });
  },
  // 47 Schweisswagen mit Schlaeuchen
  47: (b, f) => {
    b.box(f, 'metal', 0, 0.16, 0, 0.62, 0.05, 0.4, { tint: DARK });
    for (const [x, c, h] of [
      [-0.14, [0.2, 0.36, 0.56], 1.3],
      [0.15, [0.7, 0.66, 0.58], 1.12],
    ] as [number, RGB, number][]) {
      b.lathe(
        f,
        'enamel',
        x,
        0,
        [
          [0.11, 0.19],
          [0.115, 0.24],
          [0.115, h - 0.2],
          [0.05, h - 0.06],
          [0.04, h],
        ],
        12,
        c,
      );
      b.box(f, 'gold', x, h + 0.04, 0.02, 0.06, 0.08, 0.07);
      b.cyl(f.sub(x, h + 0.06, 0.09, 0), 'chrome', 0, 0, 0, 0.035, 0.035, 0.02, 10, WHITE);
    }
    for (const x of [-0.3, 0.3]) wheel(b, f, x, 0.17, -0.2, 0.17, 0.06);
    b.tube(
      f,
      'metal',
      [
        [-0.26, 0.2, -0.2],
        [-0.26, 1.16, -0.3],
        [0.26, 1.16, -0.3],
        [0.26, 0.2, -0.2],
      ],
      0.018,
      6,
      [0.5, 0.2, 0.12],
    );
    for (const [x, c] of [
      [-0.14, [0.1, 0.2, 0.5]],
      [0.15, [0.5, 0.08, 0.06]],
    ] as [number, RGB][])
      b.tube(
        f,
        'flat',
        [
          [x, 1.1, 0.1],
          [x * 1.6, 0.7, 0.26],
          ...Array.from({ length: 14 }, (_, i): P3 => [
            0.1 + Math.cos(i * 0.9) * (0.24 + i * 0.006),
            0.04 + i * 0.004,
            0.52 + Math.sin(i * 0.9) * (0.2 + i * 0.006),
          ]),
        ],
        0.013,
        5,
        c,
      );
    b.tube(
      f,
      'gold',
      [
        [0.3, 0.12, 0.62],
        [0.52, 0.06, 0.74],
        [0.6, 0.05, 0.72],
      ],
      0.012,
      5,
    );
  },
  // 48 Fernwaermeleitung auf Saetteln mit Dehnungsbogen
  48: (b, f) => {
    const T: RGB = [0.62, 0.6, 0.54];
    for (const s of [-1, 1])
      b.tube(
        f,
        'sheet',
        [
          [-2.6, 0.62, s * 0.26],
          [-1.0, 0.62, s * 0.26],
          [-0.86, 0.76, s * 0.26],
          [-0.86, 2.3 - s * 0.26, s * 0.26],
          [-0.7, 2.46 - s * 0.26, s * 0.26],
          [0.7, 2.46 - s * 0.26, s * 0.26],
          [0.86, 2.3 - s * 0.26, s * 0.26],
          [0.86, 0.76, s * 0.26],
          [1.0, 0.62, s * 0.26],
          [2.6, 0.62, s * 0.26],
        ],
        0.17,
        9,
        T,
      );
    for (const x of [-2.1, -1.3, 1.3, 2.1]) b.box(f, 'concrete', x, 0.2, 0, 0.32, 0.4, 0.98, { tint: [0.56, 0.55, 0.52] });
    for (const x of [-1.7, 1.7])
      for (const s of [-1, 1])
        b.tube(
          f,
          'metal',
          Array.from({ length: 11 }, (_, i): P3 => [x, 0.62 + Math.cos(i * 0.628) * 0.178, s * 0.26 + Math.sin(i * 0.628) * 0.178]),
          0.012,
          4,
          DARK,
        );
    b.box(f, 'cloth', -0.86, 1.4, 0.26, 0.4, 0.5, 0.4, { tint: [0.9, 0.8, 0.5] });
    b.sign(f, 'НЕ СТОЯТЬ', 'plate', 1.7, 0.84, 0.44, 0.5, 0.14);
  },
  // 49 Baustellenleuchte mit Drahtkorb und Kabeltrommel
  49: (b, f) => {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * 6.2832;
      b.tube(
        f,
        'metal',
        [
          [Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36],
          [0, 1.2, 0],
        ],
        0.014,
        5,
        YELL,
      );
    }
    b.cyl(f, 'metal', 0, 1.42, 0, 0.012, 0.012, 0.46, 6, GREY);
    b.lathe(
      f,
      'glow',
      0,
      0,
      [
        [0.01, 1.64],
        [0.05, 1.68],
        [0.055, 1.76],
        [0.03, 1.84],
      ],
      10,
      [1, 0.8, 0.46],
    );
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.2832;
      b.tube(
        f,
        'metal',
        [
          [Math.cos(a) * 0.05, 1.62, Math.sin(a) * 0.05],
          [Math.cos(a) * 0.1, 1.74, Math.sin(a) * 0.1],
          [0, 1.92, 0],
        ],
        0.005,
        4,
        GREY,
      );
    }
    b.tube(
      f,
      'metal',
      Array.from({ length: 11 }, (_, i): P3 => [Math.cos(i * 0.628) * 0.1, 1.74, Math.sin(i * 0.628) * 0.1]),
      0.005,
      4,
      GREY,
    );
    const g = f.sub(0.62, 0.3, 0.1, 0.4);
    for (const s of [-1, 1]) {
      const c = Array.from({ length: 16 }, (_, i): [number, number] => [
        Math.cos((i / 16) * 6.2832) * 0.3,
        Math.sin((i / 16) * 6.2832) * 0.3,
      ]);
      b.prism(g, 'woodG', c, s * 0.14 - 0.015, s * 0.14 + 0.015, { tint: WOOD });
    }
    for (let i = 0; i < 5; i++)
      b.tube(
        g,
        'flat',
        Array.from({ length: 13 }, (_, k): P3 => [Math.cos(k * 0.5236) * 0.19, Math.sin(k * 0.5236) * 0.19, -0.09 + i * 0.045]),
        0.02,
        5,
        DARK,
      );
    b.tube(
      f,
      'flat',
      [
        [0.6, 0.12, 0.2],
        [0.34, 0.02, 0.32],
        [0.05, 0.02, 0.14],
        [0, 0.3, 0.02],
        [0, 1.2, 0.015],
      ],
      0.01,
      4,
      DARK,
    );
  },
  // 50 Umstellbarer Richtungspfeil: Pfosten und Tafel, der Pfeil selbst ist beweglich (things)
  50: (b, f) => {
    b.box(f, 'metal', 0, 1.0, 0, 0.08, 2.0, 0.08, { tint: GREY });
    b.cyl(f, 'concrete', 0, 0.05, 0, 0.24, 0.22, 0.1, 12, GREY);
    b.box(f, 'enamel', 0, 1.5, 0.05, 1.0, 0.62, 0.03, { tint: WHITE });
    b.sign(f, 'ЦЕХ 1', 'plate', -0.3, 1.7, 0.07, 0.32, 0.13);
    b.sign(f, 'ЦЕХ 2', 'plate', 0.3, 1.7, 0.07, 0.32, 0.13);
    b.cyl(f.sub(0, 1.44, 0.08, 0), 'chrome', 0, 0, 0, 0.03, 0.03, 0.03, 10, GREY);
    b.box(f, 'corr', 0, 1.86, 0.1, 1.1, 0.03, 0.26, { rx: 0.2, tint: GREY });
  },
};
/** Geknuepfter Teppich mit Medaillon, Borte und Fransen, senkrecht vor z. */
function rug(b: WorldBuilder, f: Frame, x: number, y: number, w: number, h: number, z: number): void {
  const L: [number, number, RGB][] = [
    [1, 1, [0.9, 0.18, 0.14]],
    [0.9, 0.86, [1.3, 1.05, 0.6]],
    [0.86, 0.8, [0.36, 0.1, 0.1]],
    [0.72, 0.6, [0.9, 0.18, 0.14]],
  ];
  L.forEach(([a, c, t], i) => b.box(f, 'cloth', x, y, z + i * 0.003, w * a, h * c, 0.008, { tint: t }));
  const D4 = (s: number, t: RGB, k: number): void =>
    b.box(f, 'cloth', x, y, z + 0.014 + k * 0.003, h * s, h * s, 0.004, { rz: Math.PI / 4, tint: t });
  D4(0.34, [1.3, 1.05, 0.6], 0);
  D4(0.27, [0.3, 0.4, 0.8], 1);
  D4(0.13, [1.3, 1.05, 0.6], 2);
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      b.box(f, 'cloth', x + sx * w * 0.27, y + sy * h * 0.18, z + 0.014, h * 0.12, h * 0.12, 0.004, {
        rz: Math.PI / 4,
        tint: [0.3, 0.4, 0.8],
      });
  for (let i = 0; i < Math.round(w / 0.07); i++)
    for (const s of [-1, 1])
      b.box(f, 'cloth', x - w / 2 + 0.035 + i * 0.07, y + s * (h / 2 + 0.025), z, 0.02, 0.05, 0.004, { tint: [1.4, 1.3, 1.0], skip: 'k' });
}
