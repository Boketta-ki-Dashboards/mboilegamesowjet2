import { Frame, type WorldBuilder } from './builder';
import type { RGB } from './materials';

/**
 * Strassenleben (0.14): kleine und mittlere Dinge, aus denen die Szenen in life.ts zusammengesetzt sind. Jedes Motiv baut sich um
 * den Ursprung seines Rahmens, Vorderseite nach +z. Kollision setzt life.ts nach `size`.
 */
export interface Motif {
  name: string;
  /** Breite, Tiefe, Hoehe */ size: [number, number, number];
  /** ground = steht frei, wall = haengt oder lehnt an einer Hauswand, flat = liegt begehbar auf dem Boden */ at:
    'ground' | 'wall' | 'flat';
  /** Unterkante haengender Dinge */ y0?: number;
  /** Man kann hindurchsehen */ see?: boolean;
  make(b: WorldBuilder, f: Frame, r: () => number): void;
}
const WOOD: RGB = [0.86, 0.68, 0.48],
  IRON: RGB = [0.2, 0.21, 0.22],
  ZINC: RGB = [0.5, 0.52, 0.54],
  RED: RGB = [0.6, 0.12, 0.09],
  GREEN: RGB = [0.2, 0.34, 0.27],
  BLUE: RGB = [0.2, 0.3, 0.44],
  CREAM: RGB = [0.82, 0.78, 0.66],
  CARD: RGB = [0.6, 0.47, 0.32],
  PAPER: RGB = [0.88, 0.84, 0.72];

type B = WorldBuilder;
const box = (
    b: B,
    f: Frame,
    m:
      'metal' | 'woodD' | 'woodG' | 'enamel' | 'cloth' | 'flat' | 'rust' | 'concrete' | 'mgreen' | 'chrome' | 'glow' | 'stone' | 'plaster2',
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: RGB,
    ry = 0,
    rz = 0,
  ): void => b.box(f, m, x, y, z, w, h, d, { tint, ry, rz }),
  legs = (b: B, f: Frame, w: number, d: number, h: number, t: number, c: RGB, m: 'metal' | 'woodG' = 'woodG'): void => {
    for (const x of [-1, 1]) for (const z of [-1, 1]) box(b, f, m, (x * (w - t)) / 2, h / 2, (z * (d - t)) / 2, t, h, t, c);
  },
  jar = (
    b: B,
    f: Frame,
    x: number,
    y: number,
    z: number,
    rad: number,
    h: number,
    c: RGB,
    m: 'enamel' | 'metal' | 'chrome' = 'enamel',
  ): void => b.rod(f, m, x, y + h / 2, z, rad, rad, h, 9, c),
  /** Offener Karton mit Faechern; man sieht hinein */
  carton = (b: B, f: Frame, x: number, y: number, z: number, w: number, h: number, d: number, ry = 0, c = CARD): void => {
    const g = f.sub(x, y, z, ry);
    box(b, g, 'flat', 0, 0.01, 0, w, 0.02, d, c);
    for (const s of [-1, 1]) {
      box(b, g, 'flat', (s * w) / 2, h / 2, 0, 0.012, h, d, c);
      box(b, g, 'flat', 0, h / 2, (s * d) / 2, w, h, 0.012, c);
      b.box(g, 'flat', s * (w / 2 + 0.05), h - 0.02, 0, 0.12, 0.01, d * 0.96, { tint: c, rz: s * -0.6 });
    }
  },
  can = (b: B, f: Frame, x: number, y: number, z: number, c: RGB): void => {
    b.rod(f, 'metal', x, y + 0.055, z, 0.038, 0.038, 0.11, 10, [0.62, 0.62, 0.6]);
    b.rod(f, 'enamel', x, y + 0.055, z, 0.0395, 0.0395, 0.075, 10, c, false);
  };

/** Metallregal eines Betriebs, wirklich benutzt: schwere Teile unten, Greifbares in der Mitte, Verstaubtes oben. Bretter: 0,13 / 0,64 / 1,14 / 1,65 m. */
export function workShelf(b: B, f: Frame, x: number, y: number, z: number, ry = 0, k = 0): void {
  b.prop('steel_frame_shelves_01', f, x, y, z, ry, { s: 1, box: [1.06, 0.52, 2.1], see: false });
  const g = f.sub(x, y, z, ry);
  // Unten: Kiste, Zahnraeder, Rohrkruemmer
  b.prop('wooden_crate_01', g, -0.27, 0.135, 0, 0.06, { s: 0.55 });
  for (const [cx, cz, rad] of [
    [0.12, 0.02, 0.13],
    [0.32, -0.04, 0.1],
  ] as const) {
    b.rod(g, 'rust', cx, 0.17, cz, rad, rad, 0.07, 14, [0.42, 0.36, 0.3]);
    b.rod(g, 'metal', cx, 0.2, cz, rad * 0.4, rad * 0.4, 0.09, 10, IRON);
  }
  // Zweites Brett: Ventile und eine Olkanne
  for (const cx of [-0.36, -0.2, -0.04]) {
    b.rod(g, 'metal', cx, 0.7, 0.02, 0.05, 0.05, 0.1, 9, [0.36, 0.33, 0.24]);
    b.rod(g, 'enamel', cx, 0.77, 0.02, 0.075, 0.075, 0.012, 12, RED);
  }
  b.prop('metal_jug', g, 0.28, 0.645, 0, 0.7, { s: 0.8 });
  // Griffhoehe: offener Sicherungskarton (leere Faecher), Handschuhe, Lieferschein
  carton(b, g, -0.26, 1.145, 0.02, 0.34, 0.11, 0.24, 0.12);
  for (const cx of [-0.34, -0.26, -0.18]) box(b, g, 'flat', cx, 1.19, 0.02, 0.006, 0.08, 0.2, [0.5, 0.4, 0.28]);
  for (const s of [0, 1]) {
    const h = g.sub(0.12 + s * 0.05, 1.15 + s * 0.022, 0.03 + s * 0.02, 0.5 - s * 0.9);
    box(b, h, 'cloth', 0, 0.012, 0, 0.1, 0.024, 0.13, [0.62, 0.5, 0.34]);
    for (const q of [-0.036, -0.012, 0.012, 0.036]) box(b, h, 'cloth', q, 0.012, 0.1, 0.02, 0.02, 0.08, [0.62, 0.5, 0.34]);
  }
  b.sign(g, 'НАКЛАДНАЯ № ' + (214 + k * 7), 'paper', 0.4, 1.153, 0.03, 0.16, 0.22, 0);
  box(b, g, 'flat', 0.39, 1.148, 0.04, 0.16, 0.004, 0.22, PAPER, -0.3);
  // Oben: zwei verstaubte Leerpackungen
  carton(b, g, -0.2, 1.655, -0.02, 0.3, 0.2, 0.26, -0.1, [0.44, 0.38, 0.31]);
  box(b, g, 'flat', 0.24, 1.655 + 0.09, 0, 0.34, 0.18, 0.24, [0.42, 0.38, 0.33], 0.2);
  // Abrieb und Schatten am Fuss
  box(b, g, 'flat', 0, 0.004, 0.06, 1.24, 0.006, 0.66, [0.11, 0.1, 0.09]);
  box(b, g, 'flat', 0.1, 0.006, 0.62, 0.9, 0.004, 0.5, [0.24, 0.225, 0.2]);
}
/** Hakenleiste mit Werkzeug und nummeriertem Pruefzettel; Wandmontage. */
export function toolBoard(b: B, f: Frame, x: number, y: number, z: number, ry = 0, no = '12'): void {
  const g = f.sub(x, y, z, ry);
  box(b, g, 'woodG', 0, 0, 0.012, 1.5, 0.07, 0.024, WOOD);
  for (let i = 0; i < 6; i++) box(b, g, 'metal', -0.65 + i * 0.26, -0.02, 0.045, 0.012, 0.03, 0.05, IRON);
  // Hammer, Zange, zwei Schluessel, Saege
  box(b, g, 'woodG', -0.65, -0.17, 0.04, 0.026, 0.28, 0.026, [0.6, 0.46, 0.3]);
  box(b, g, 'metal', -0.65, -0.03, 0.04, 0.12, 0.036, 0.036, IRON);
  for (const s of [-1, 1]) b.box(g, 'metal', -0.39 + s * 0.016, -0.14, 0.035, 0.016, 0.22, 0.014, { tint: RED, rz: s * 0.09 });
  for (const [i, l] of [
    [2, 0.26],
    [3, 0.2],
  ] as const) {
    box(b, g, 'chrome', -0.65 + i * 0.26, -0.04 - l / 2, 0.035, 0.024, l, 0.008, ZINC);
    b.rod(g, 'chrome', -0.65 + i * 0.26, -0.05 - l, 0.035, 0.026, 0.026, 0.01, 8, ZINC);
  }
  box(b, g, 'chrome', 0.39, -0.16, 0.035, 0.05, 0.3, 0.004, ZINC);
  box(b, g, 'woodG', 0.39, -0.02, 0.035, 0.08, 0.1, 0.022, WOOD);
  b.sign(g, 'ПРОВЕРЕНО № ' + no, 'paper', 0.72, -0.16, 0.012, 0.18, 0.24);
}
/** Kabeltrommel mit heraushaengendem Rest */
export function cableDrum(b: B, f: Frame, x: number, y: number, z: number, ry = 0, k = 1): void {
  const g = f.sub(x, y, z, ry);
  for (const h of [0.05, 0.75]) b.rod(g, 'woodG', 0, h * k, 0, 0.55 * k, 0.55 * k, 0.09 * k, 18, WOOD);
  b.rod(g, 'metal', 0, 0.4 * k, 0, 0.33 * k, 0.33 * k, 0.62 * k, 18, [0.1, 0.1, 0.11]);
  for (let i = 0; i < 4; i++) b.rod(g, 'metal', 0, (0.18 + i * 0.14) * k, 0, 0.345 * k, 0.345 * k, 0.05 * k, 18, [0.15, 0.15, 0.16]);
  b.tube(
    g,
    'metal',
    [
      [0.32 * k, 0.5 * k, 0.12 * k],
      [0.6 * k, 0.34 * k, 0.3 * k],
      [0.7 * k, 0.03, 0.42 * k],
      [0.9 * k, 0.025, 0.74 * k],
      [0.66 * k, 0.025, 1.0 * k],
      [0.4 * k, 0.025, 0.86 * k],
    ],
    0.018 * k,
    6,
    [0.09, 0.09, 0.1],
  );
}

const plank = (b: B, f: Frame, n: number, w: number, y: number, d: number, c: RGB): void => {
  for (let i = 0; i < n; i++) box(b, f, 'woodG', 0, y, -d / 2 + (d / n) * (i + 0.5), w, 0.035, (d / n) * 0.8, c);
};
const M = (name: string, size: [number, number, number], at: Motif['at'], make: Motif['make'], o: Partial<Motif> = {}): Motif => ({
  name,
  size,
  at,
  make,
  ...o,
});
export const MOTIFS = {
  // ---------------------------------------------------------------- Strassenraum
  bank: M('Parkbank aus Latten', [1.7, 0.6, 0.85], 'ground', (b, f) => {
    for (const s of [-1, 1]) {
      box(b, f, 'metal', s * 0.68, 0.22, 0, 0.05, 0.44, 0.46, IRON);
      b.box(f, 'metal', s * 0.68, 0.62, -0.24, 0.05, 0.5, 0.04, { tint: IRON, rx: 0.2 });
    }
    plank(b, f, 4, 1.7, 0.45, 0.46, GREEN);
    for (const y of [0.62, 0.77]) box(b, f, 'woodG', 0, y, -0.25, 1.7, 0.1, 0.03, GREEN);
  }),
  korb: M('Papierkorb aus Blech', [0.42, 0.42, 0.75], 'ground', (b, f, r) => {
    b.lathe(
      f,
      'metal',
      0,
      0,
      [
        [0.13, 0.12],
        [0.2, 0.66],
        [0.21, 0.68],
        [0.185, 0.66],
        [0.12, 0.14],
      ],
      10,
      GREEN,
    );
    for (const s of [-1, 1]) box(b, f, 'metal', s * 0.24, 0.36, 0, 0.03, 0.72, 0.03, IRON);
    for (let i = 0; i < 3; i++) box(b, f, 'flat', (r() - 0.5) * 0.2, 0.63, (r() - 0.5) * 0.2, 0.12, 0.03, 0.09, PAPER, r() * 3);
  }),
  gully: M('Gullydeckel', [0.7, 0.7, 0.01], 'flat', (b, f) => {
    b.rod(f, 'metal', 0, 0.006, 0, 0.34, 0.34, 0.012, 18, [0.17, 0.17, 0.18]);
    for (let i = -2; i <= 2; i++) box(b, f, 'flat', i * 0.1, 0.0135, 0, 0.035, 0.003, 0.42 - Math.abs(i) * 0.09, [0.05, 0.05, 0.055]);
  }),
  schacht: M('Schachtabdeckung', [0.9, 0.62, 0.01], 'flat', (b, f) => {
    box(b, f, 'metal', 0, 0.007, 0, 0.9, 0.014, 0.6, [0.2, 0.2, 0.2]);
    for (let i = -4; i <= 4; i++) box(b, f, 'metal', i * 0.095, 0.0155, 0, 0.02, 0.004, 0.54, [0.27, 0.27, 0.27]);
    for (const s of [-1, 1]) box(b, f, 'flat', s * 0.36, 0.017, 0, 0.03, 0.004, 0.12, [0.04, 0.04, 0.04]);
  }),
  poller: M('Poller aus Gusseisen', [0.26, 0.26, 0.85], 'ground', (b, f) => {
    b.lathe(
      f,
      'metal',
      0,
      0,
      [
        [0.12, 0],
        [0.12, 0.08],
        [0.075, 0.13],
        [0.065, 0.62],
        [0.1, 0.66],
        [0.1, 0.72],
        [0.05, 0.82],
        [0.001, 0.85],
      ],
      10,
      [0.16, 0.17, 0.17],
    );
  }),
  saeule: M('Litfaßsäule', [1.2, 1.2, 3], 'ground', (b, f, r) => {
    b.rod(f, 'concrete', 0, 0.15, 0, 0.6, 0.58, 0.3, 18, [0.5, 0.5, 0.48]);
    b.rod(f, 'plaster2', 0, 1.4, 0, 0.5, 0.5, 2.2, 18, [0.66, 0.6, 0.5]);
    b.rod(f, 'metal', 0, 2.58, 0, 0.62, 0.56, 0.14, 18, GREEN);
    b.rod(f, 'metal', 0, 2.78, 0, 0.1, 0.5, 0.26, 18, GREEN);
    const T = ['ЦИРК', 'КОНЦЕРТ', 'КИНО', 'ЛЕКЦИЯ', 'СПОРТ'];
    for (let i = 0; i < 5; i++) {
      const g = f.sub(0, 0, 0, (i / 5) * Math.PI * 2 + 0.2);
      b.sign(g, T[(i + Math.floor(r() * 5)) % 5], 'paper', 0, 1.1 + (i % 2) * 0.55, 0.505, 0.5, 0.7);
    }
  }),
  gelaender: M(
    'Rohrgeländer',
    [2.4, 0.1, 1],
    'ground',
    (b, f) => {
      for (const x of [-1.15, 0, 1.15]) box(b, f, 'metal', x, 0.5, 0, 0.05, 1, 0.05, [0.4, 0.42, 0.42]);
      for (const y of [0.52, 0.98])
        b.tube(
          f,
          'metal',
          [
            [-1.18, y, 0],
            [1.18, y, 0],
          ],
          0.026,
          7,
          [0.4, 0.42, 0.42],
        );
    },
    { see: true },
  ),
  streu: M('Streugutkiste', [1.25, 0.75, 0.8], 'ground', (b, f) => {
    box(b, f, 'woodG', 0, 0.3, 0, 1.2, 0.56, 0.7, [0.44, 0.36, 0.24]);
    for (const y of [0.18, 0.42]) box(b, f, 'metal', 0, y, 0.355, 1.22, 0.03, 0.01, IRON);
    b.box(f, 'woodG', 0, 0.68, -0.05, 1.28, 0.04, 0.8, { tint: [0.38, 0.31, 0.21], rx: 0.22 });
    b.sign(f, 'ПЕСОК', 'stencil', 0, 0.3, 0.362, 0.7, 0.24);
  }),
  bock: M(
    'Absperrbock',
    [1.5, 0.6, 1],
    'ground',
    (b, f) => {
      for (const s of [-1, 1])
        for (const z of [-1, 1]) b.box(f, 'woodG', s * 0.6, 0.45, z * 0.16, 0.05, 0.94, 0.05, { tint: WOOD, rx: z * -0.3 });
      for (let i = 0; i < 6; i++) box(b, f, 'enamel', -0.625 + i * 0.25, 0.84, 0, 0.25, 0.16, 0.04, i % 2 ? RED : CREAM);
    },
    { see: true },
  ),
  laterneholz: M(
    'Bauzaunlampe',
    [0.2, 0.2, 1.1],
    'ground',
    (b, f) => {
      box(b, f, 'woodG', 0, 0.48, 0, 0.05, 0.96, 0.05, WOOD);
      b.rod(f, 'enamel', 0, 1.02, 0, 0.07, 0.07, 0.14, 9, RED);
      b.rod(f, 'glow', 0, 1.02, 0, 0.055, 0.055, 0.145, 9, [0.9, 0.25, 0.12]);
    },
    { see: true },
  ),
  // ---------------------------------------------------------------- Alltag
  konserven: M('Konservenpyramide auf einer Kiste', [0.8, 0.5, 0.8], 'ground', (b, f) => {
    b.prop('wooden_crate_01', f, 0, 0, 0, 0, { s: 0.95 });
    for (let l = 0; l < 3; l++)
      for (let i = 0; i < 4 - l; i++) can(b, f, -0.13 + i * 0.088 + l * 0.044, 0.325 + l * 0.111, 0.02, l % 2 ? BLUE : RED);
  }),
  schach: M('Schachtisch mit angefangener Partie', [1.5, 1.3, 0.85], 'ground', (b, f, r) => {
    b.rod(f, 'concrete', 0, 0.36, 0, 0.16, 0.22, 0.72, 10, [0.55, 0.54, 0.5]);
    box(b, f, 'stone', 0, 0.75, 0, 0.8, 0.06, 0.8, [0.62, 0.6, 0.55]);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++)
        if ((i + j) % 2) box(b, f, 'flat', -0.28 + i * 0.08, 0.782, -0.28 + j * 0.08, 0.08, 0.002, 0.08, [0.16, 0.12, 0.09]);
    for (let i = 0; i < 11; i++) {
      const h = 0.05 + r() * 0.05,
        c: RGB = i % 2 ? [0.12, 0.1, 0.08] : [0.8, 0.74, 0.6];
      b.rod(f, 'woodD', -0.28 + Math.floor(r() * 8) * 0.08, 0.782 + h / 2, -0.28 + Math.floor(r() * 8) * 0.08, 0.012, 0.022, h, 7, c);
    }
    for (const s of [-1, 1]) {
      b.rod(f, 'concrete', s * 0.62, 0.21, 0, 0.15, 0.17, 0.42, 9, [0.55, 0.54, 0.5]);
      b.rod(f, 'woodD', s * 0.62, 0.44, 0, 0.19, 0.19, 0.04, 12, WOOD);
    }
  }),
  teetisch: M('Tischchen mit Teegläsern', [0.9, 0.65, 0.95], 'ground', (b, f) => {
    legs(b, f, 0.85, 0.6, 0.72, 0.05, WOOD);
    box(b, f, 'cloth', 0, 0.735, 0, 0.9, 0.03, 0.65, [0.62, 0.3, 0.24]);
    for (const [x, z] of [
      [-0.2, 0.08],
      [0.12, -0.1],
      [0.26, 0.14],
    ] as const) {
      b.rod(f, 'chrome', x, 0.79, z, 0.036, 0.034, 0.07, 9, ZINC);
      b.rod(f, 'enamel', x, 0.83, z, 0.032, 0.03, 0.09, 9, [0.42, 0.18, 0.06]);
    }
    b.rod(f, 'enamel', -0.05, 0.82, 0.16, 0.06, 0.07, 0.13, 10, BLUE);
    for (let i = 0; i < 4; i++)
      box(b, f, 'enamel', 0.02 + i * 0.026, 0.757, -0.02 - (i % 2) * 0.02, 0.018, 0.014, 0.018, [0.94, 0.94, 0.9], i);
  }),
  becher: M('Zapfhahn mit Emaillebecher an der Kette', [0.4, 0.4, 1.1], 'ground', (b, f) => {
    b.rod(f, 'metal', 0, 0.45, 0, 0.055, 0.07, 0.9, 10, GREEN);
    b.rod(f, 'metal', 0, 0.93, 0, 0.08, 0.06, 0.08, 10, GREEN);
    b.tube(
      f,
      'chrome',
      [
        [0, 0.8, 0.05],
        [0, 0.82, 0.15],
        [0, 0.74, 0.18],
      ],
      0.016,
      6,
      ZINC,
    );
    b.rod(f, 'enamel', 0.1, 0.62, 0.06, 0.045, 0.04, 0.08, 10, [0.86, 0.86, 0.82]);
    b.rod(f, 'enamel', 0.1, 0.665, 0.06, 0.047, 0.047, 0.01, 10, BLUE);
    box(b, f, 'metal', 0, 0.02, 0.2, 0.32, 0.03, 0.32, [0.22, 0.22, 0.22]);
  }),
  melonen: M('Obstkisten', [1.5, 0.85, 0.75], 'ground', (b, f, r) => {
    for (const [x, y] of [
      [-0.38, 0],
      [0.38, 0],
      [-0.1, 0.3],
    ] as const) {
      const g = f.sub(x, y, y ? -0.12 : 0, (r() - 0.5) * 0.16);
      for (const s of [-1, 1]) {
        box(b, g, 'woodG', 0, 0.14, s * 0.24, 0.66, 0.2, 0.016, [0.66, 0.54, 0.36]);
        box(b, g, 'woodG', s * 0.33, 0.14, 0, 0.016, 0.24, 0.48, [0.66, 0.54, 0.36]);
      }
      box(b, g, 'woodG', 0, 0.03, 0, 0.66, 0.02, 0.48, [0.56, 0.46, 0.3]);
      const c: RGB = y ? [0.7, 0.28, 0.12] : x < 0 ? [0.3, 0.42, 0.14] : [0.62, 0.5, 0.14];
      for (let i = 0; i < 9; i++)
        b.lathe(
          g,
          'enamel',
          -0.22 + (i % 3) * 0.22,
          -0.14 + Math.floor(i / 3) * 0.14,
          [
            [0.001, 0.12],
            [0.06, 0.15],
            [0.075, 0.2],
            [0.055, 0.25],
            [0.001, 0.27],
          ],
          8,
          c,
        );
    }
  }),
  zeitstapel: M('Verschnürte Zeitungsstapel', [0.8, 0.45, 0.4], 'ground', (b, f, r) => {
    for (const [x, n] of [
      [-0.19, 3],
      [0.2, 2],
    ] as const) {
      for (let i = 0; i < n; i++)
        box(b, f, 'flat', x, 0.06 + i * 0.115, 0, 0.32, 0.105, 0.42, [0.74 - i * 0.04, 0.71 - i * 0.04, 0.62], (r() - 0.5) * 0.12);
      box(b, f, 'flat', x, n * 0.0575, 0, 0.33, n * 0.116, 0.012, [0.3, 0.22, 0.14]);
    }
  }),
  // ---------------------------------------------------------------- Wohnen
  schlitten: M('Kinderschlitten', [0.95, 0.42, 0.3], 'ground', (b, f) => {
    for (const s of [-1, 1])
      b.tube(
        f,
        'metal',
        [
          [-0.46, 0.02, s * 0.15],
          [0.34, 0.02, s * 0.15],
          [0.46, 0.09, s * 0.15],
          [0.45, 0.2, s * 0.15],
        ],
        0.013,
        5,
        IRON,
      );
    for (let i = 0; i < 4; i++) box(b, f, 'woodG', -0.02, 0.225, -0.13 + i * 0.087, 0.84, 0.018, 0.066, [0.66, 0.24, 0.16]);
    for (const x of [-0.32, 0.26]) box(b, f, 'metal', x, 0.12, 0, 0.02, 0.2, 0.3, IRON);
  }),
  rad: M(
    'Abgestelltes Fahrrad',
    [1.7, 0.5, 1],
    'ground',
    (b, f) => {
      const w = (x: number): void => {
        const P: [number, number, number][] = [];
        for (let i = 0; i <= 16; i++) P.push([x + Math.cos((i / 16) * 6.283) * 0.32, 0.33 + Math.sin((i / 16) * 6.283) * 0.32, 0]);
        b.tube(f, 'metal', P, 0.018, 5, [0.1, 0.1, 0.1]);
        for (let i = 0; i < 4; i++) b.box(f, 'chrome', x, 0.33, 0, 0.008, 0.62, 0.008, { tint: ZINC, rz: (i * Math.PI) / 4 });
      };
      w(-0.52);
      w(0.52);
      const t = (...p: [number, number, number][]): void => b.tube(f, 'enamel', p, 0.018, 6, BLUE);
      t([-0.52, 0.33, 0], [-0.16, 0.78, 0], [0.36, 0.76, 0], [-0.08, 0.32, 0], [-0.52, 0.33, 0]);
      t([-0.08, 0.32, 0], [-0.17, 0.86, 0]);
      t([0.52, 0.33, 0], [0.34, 0.9, 0]);
      box(b, f, 'cloth', -0.19, 0.89, 0, 0.24, 0.05, 0.13, [0.14, 0.1, 0.08]);
      b.tube(
        f,
        'chrome',
        [
          [0.24, 0.95, 0.24],
          [0.34, 0.93, 0.05],
          [0.34, 0.93, -0.05],
          [0.24, 0.95, -0.24],
        ],
        0.013,
        5,
        ZINC,
      );
    },
    { see: true },
  ),
  blumen: M('Blumenkasten mit Geranien', [1.1, 0.34, 0.5], 'ground', (b, f, r) => {
    box(b, f, 'concrete', 0, 0.16, 0, 1.1, 0.3, 0.32, [0.6, 0.58, 0.54]);
    box(b, f, 'flat', 0, 0.315, 0, 1.0, 0.02, 0.24, [0.12, 0.09, 0.07]);
    for (let i = 0; i < 9; i++) {
      const x = -0.44 + i * 0.11,
        h = 0.1 + r() * 0.1;
      box(b, f, 'cloth', x, 0.32 + h / 2, (r() - 0.5) * 0.12, 0.1, h, 0.1, [0.14, 0.26, 0.1], r() * 3);
      if (i % 2) box(b, f, 'cloth', x, 0.34 + h, (r() - 0.5) * 0.1, 0.06, 0.05, 0.06, [0.62, 0.12, 0.1], r() * 3);
    }
  }),
  fassregen: M('Regentonne unter dem Fallrohr', [0.65, 0.65, 0.95], 'ground', (b, f) => {
    b.prop('Barrel_01', f, 0, 0, 0, 0.4, { s: 1 });
    b.rod(f, 'flat', 0, 0.86, 0, 0.27, 0.27, 0.01, 14, [0.06, 0.08, 0.1]);
  }),
  holzstapel: M('Gestapeltes Brennholz', [1.6, 0.5, 0.95], 'ground', (b, f, r) => {
    for (let l = 0; l < 6; l++)
      for (let i = 0; i < 9 - (l % 2); i++)
        b.box(f, 'woodG', -0.7 + i * 0.175 + (l % 2) * 0.087, 0.08 + l * 0.145, 0, 0.14, 0.13, 0.44 + r() * 0.05, {
          tint: [0.5 + r() * 0.16, 0.38, 0.24],
          rz: r() * 0.5,
        });
    for (const s of [-1, 1]) box(b, f, 'woodG', s * 0.8, 0.5, 0, 0.05, 1, 0.05, WOOD);
  }),
  hausnummer: M(
    'Emaillierte Hausnummer mit Lampe',
    [0.42, 0.24, 0.5],
    'wall',
    (b, f, r) => {
      b.sign(f, String(3 + Math.floor(r() * 46)), 'street', 0, 0.12, 0.02, 0.36, 0.24);
      b.rod(f, 'enamel', 0, 0.4, 0.12, 0.03, 0.1, 0.07, 10, [0.2, 0.26, 0.24]);
      box(b, f, 'metal', 0, 0.42, 0.05, 0.02, 0.02, 0.14, IRON);
      b.rod(f, 'glow', 0, 0.35, 0.12, 0.034, 0.03, 0.05, 8, [1, 0.8, 0.5]);
    },
    { y0: 2.1 },
  ),
  blumenbrett: M(
    'Blumenbrett an der Wand',
    [1.1, 0.3, 0.5],
    'wall',
    (b, f, r) => {
      box(b, f, 'woodG', 0, 0, 0.15, 1.1, 0.04, 0.28, WOOD);
      for (const s of [-1, 1]) b.box(f, 'metal', s * 0.4, -0.12, 0.1, 0.02, 0.24, 0.02, { tint: IRON, rx: 0.7 });
      for (let i = 0; i < 4; i++) {
        b.rod(f, 'enamel', -0.4 + i * 0.27, 0.1, 0.15, 0.08, 0.06, 0.15, 9, [0.52, 0.26, 0.16]);
        for (let k = 0; k < 3; k++)
          box(
            b,
            f,
            'cloth',
            -0.4 + i * 0.27 + (r() - 0.5) * 0.1,
            0.24 + r() * 0.07,
            0.15 + (r() - 0.5) * 0.08,
            0.07,
            0.14,
            0.07,
            [0.13, 0.27, 0.1],
            r() * 3,
          );
      }
    },
    { y0: 1.35 },
  ),
  // ---------------------------------------------------------------- Arbeit
  werkbank: M('Werkbank mit Schraubstock', [1.8, 0.75, 1.2], 'ground', (b, f) => {
    legs(b, f, 1.7, 0.66, 0.84, 0.08, WOOD);
    box(b, f, 'woodG', 0, 0.87, 0, 1.8, 0.06, 0.72, [0.44, 0.34, 0.23]);
    box(b, f, 'woodG', 0, 0.28, 0, 1.6, 0.03, 0.56, WOOD);
    box(b, f, 'metal', 0.6, 0.98, 0.18, 0.12, 0.16, 0.2, BLUE);
    box(b, f, 'metal', 0.6, 1.02, 0.32, 0.12, 0.08, 0.05, BLUE);
    b.tube(
      f,
      'chrome',
      [
        [0.5, 0.95, 0.38],
        [0.7, 0.95, 0.38],
      ],
      0.011,
      5,
      ZINC,
    );
    box(b, f, 'metal', -0.4, 0.95, 0.02, 0.44, 0.12, 0.2, RED);
    box(b, f, 'chrome', 0.1, 0.91, 0.12, 0.26, 0.014, 0.03, ZINC, 0.5);
  }),
  isolatoren: M('Ersatzisolatoren im Lattenrost', [1.1, 0.7, 0.6], 'ground', (b, f) => {
    plank(b, f, 5, 1.05, 0.1, 0.66, WOOD);
    for (const x of [-0.42, 0, 0.42]) box(b, f, 'woodG', x, 0.04, 0, 0.09, 0.08, 0.66, WOOD);
    for (let i = 0; i < 6; i++) {
      const x = -0.36 + (i % 3) * 0.36,
        z = i < 3 ? -0.16 : 0.16;
      b.lathe(
        f,
        'enamel',
        x,
        z,
        [
          [0.06, 0.12],
          [0.11, 0.17],
          [0.05, 0.22],
          [0.1, 0.28],
          [0.045, 0.33],
          [0.085, 0.39],
          [0.04, 0.44],
          [0.03, 0.52],
          [0.001, 0.53],
        ],
        11,
        i % 2 ? [0.34, 0.18, 0.1] : [0.72, 0.72, 0.68],
      );
    }
  }),
  manometer: M(
    'Rohrschelle mit Druckanzeige',
    [0.7, 0.3, 1],
    'wall',
    (b, f) => {
      b.tube(
        f,
        'metal',
        [
          [-0.2, 0, 0.12],
          [-0.2, 1, 0.12],
        ],
        0.045,
        8,
        GREEN,
      );
      for (const y of [0.15, 0.85]) box(b, f, 'metal', -0.2, y, 0.06, 0.16, 0.04, 0.14, IRON);
      b.tube(
        f,
        'metal',
        [
          [-0.2, 0.55, 0.12],
          [0.1, 0.55, 0.12],
          [0.1, 0.68, 0.12],
        ],
        0.018,
        6,
        ZINC,
      );
      const g = f.sub(0.1, 0.78, 0.1);
      b.sign(g, '6', 'clock', 0, 0, 0.045, 0.2, 0.2);
      box(b, g, 'metal', 0, 0, 0.02, 0.23, 0.23, 0.04, IRON);
    },
    { y0: 0.9 },
  ),
  trommel: M('Kabeltrommel', [1.3, 1.5, 0.85], 'ground', (b, f) => cableDrum(b, f, -0.1, 0, -0.2)),
  sicherungskasten: M(
    'Verteilerkasten am Haus',
    [0.7, 0.24, 0.9],
    'wall',
    (b, f) => {
      box(b, f, 'mgreen', 0, 0.45, 0.11, 0.66, 0.9, 0.2, [0.42, 0.46, 0.44]);
      box(b, f, 'metal', 0, 0.45, 0.215, 0.6, 0.84, 0.01, [0.5, 0.54, 0.52]);
      box(b, f, 'chrome', 0.24, 0.45, 0.225, 0.03, 0.12, 0.02, ZINC);
      b.sign(f, '380 В', 'plate', 0, 0.68, 0.222, 0.34, 0.12);
      b.tube(
        f,
        'metal',
        [
          [0.2, 0.9, 0.08],
          [0.2, 2.2, 0.05],
        ],
        0.018,
        5,
        IRON,
      );
    },
    { y0: 0.95 },
  ),
  sackkarre: M('Sackkarre mit Säcken', [0.75, 0.8, 1.4], 'ground', (b, f) => {
    b.prop('hand_truck', f, 0, 0, -0.2, 0, { s: 1 });
    for (const y of [0.22, 0.5]) box(b, f, 'cloth', 0, y, 0.08, 0.56, 0.26, 0.36, [0.56, 0.47, 0.34], 0.03);
  }),
  palette: M('Holzpaletten', [1.2, 0.9, 0.48], 'ground', (b, f, r) => {
    for (let l = 0; l < 3; l++) {
      const g = f.sub((r() - 0.5) * 0.06, l * 0.15, 0, (r() - 0.5) * 0.12);
      plank(b, g, 6, 1.2, 0.125, 0.88, [0.52, 0.42, 0.29]);
      for (const z of [-0.38, 0, 0.38]) box(b, g, 'woodG', 0, 0.06, z, 1.2, 0.09, 0.09, [0.45, 0.36, 0.25]);
    }
  }),
  eimer: M('Eimer mit Putzlappen und Besen', [0.8, 0.5, 1.4], 'ground', (b, f) => {
    b.lathe(
      f,
      'metal',
      -0.16,
      0,
      [
        [0.1, 0.01],
        [0.145, 0.3],
        [0.15, 0.31],
        [0.13, 0.29],
        [0.09, 0.03],
      ],
      12,
      ZINC,
    );
    box(b, f, 'cloth', -0.12, 0.3, 0.05, 0.22, 0.05, 0.16, [0.4, 0.4, 0.36], 0.5);
    b.box(f, 'cloth', -0.02, 0.2, 0.1, 0.03, 0.22, 0.14, { tint: [0.4, 0.4, 0.36], rz: 0.1 });
    b.box(f, 'woodG', 0.24, 0.72, -0.08, 0.026, 1.3, 0.026, { tint: [0.6, 0.48, 0.32], rx: 0.12 });
    b.box(f, 'cloth', 0.24, 0.12, 0.0, 0.3, 0.2, 0.07, { tint: [0.44, 0.34, 0.16], rx: 0.12 });
  }),
  kreidetafel: M('Kreidetafel im Ständer', [0.8, 0.6, 1.3], 'ground', (b, f) => {
    for (const z of [-1, 1]) b.box(f, 'woodG', 0, 0.62, z * 0.18, 0.74, 1.2, 0.03, { tint: [0.13, 0.15, 0.14], rx: z * -0.26 });
    for (const s of [-1, 1])
      for (const z of [-1, 1]) b.box(f, 'woodG', s * 0.38, 0.62, z * 0.18, 0.05, 1.28, 0.045, { tint: WOOD, rx: z * -0.26 });
    b.sign(f.sub(0, 0, 0), 'ЧАЙ · ХЛЕБ', 'stencil', 0, 0.78, 0.26, 0.6, 0.16);
  }),
  packkisten: M('Packkisten mit Plane', [1.9, 1.1, 1.25], 'ground', (b, f, r) => {
    b.prop('old_military_crate', f, -0.42, 0, 0, 0.08, { s: 1 });
    for (const [x, y, z] of [
      [0.5, 0, 0.08],
      [0.5, 0.36, 0.02],
      [0.46, 0.72, 0],
    ] as const)
      b.prop('wooden_crate_01', f, x, y, z, (r() - 0.5) * 0.24, { s: 1.02 });
    b.box(f, 'cloth', -0.42, 0.62, 0.02, 1.0, 0.03, 0.8, { tint: [0.26, 0.3, 0.22], rz: 0.05 });
  }),
  reifen: M('Alte Reifen', [1, 0.9, 0.6], 'ground', (b, f) => {
    b.prop('old_tyre', f, 0, 0, 0, 0.3, { s: 1 });
    b.prop('old_tyre', f, 0.05, 0.22, 0.03, 1.4, { s: 0.96 });
  }),
  leiter: M(
    'Leiter an der Wand',
    [0.6, 0.5, 2.6],
    'wall',
    (b, f) => {
      const g = f;
      for (const s of [-1, 1]) b.box(g, 'woodG', s * 0.2, 1.28, 0.24, 0.05, 2.6, 0.04, { tint: WOOD, rx: -0.16 });
      for (let i = 0; i < 8; i++) box(b, g, 'woodG', 0, 0.25 + i * 0.3, 0.41 - i * 0.049, 0.42, 0.035, 0.03, WOOD);
    },
    { y0: 0 },
  ),
  // ---------------------------------------------------------------- Verkehr und Orientierung
  fahrplan: M(
    'Fahrplankasten',
    [0.8, 0.2, 2],
    'ground',
    (b, f) => {
      for (const s of [-1, 1]) box(b, f, 'metal', s * 0.34, 1, 0, 0.05, 2, 0.05, GREEN);
      box(b, f, 'metal', 0, 1.42, 0, 0.72, 0.96, 0.07, GREEN);
      b.sign(f, 'РАСПИСАНИЕ', 'timetable', 0, 1.4, 0.04, 0.62, 0.84);
      b.sign(f, 'РАСПИСАНИЕ', 'timetable', 0, 1.4, -0.04, 0.62, 0.84, Math.PI);
      b.box(f, 'metal', 0, 1.96, 0, 0.84, 0.04, 0.22, { tint: GREEN });
    },
    { see: true },
  ),
  kontrolluhr: M(
    'Kontrolluhr mit Kartenfächern',
    [0.95, 0.26, 1.1],
    'wall',
    (b, f) => {
      box(b, f, 'woodD', -0.24, 0.55, 0.11, 0.4, 1.0, 0.2, WOOD);
      b.sign(f, '1', 'clock', -0.24, 0.8, 0.215, 0.3, 0.3);
      box(b, f, 'chrome', -0.24, 0.36, 0.23, 0.12, 0.05, 0.04, ZINC);
      box(b, f, 'metal', 0.22, 0.5, 0.05, 0.42, 0.8, 0.08, [0.44, 0.44, 0.4]);
      for (let i = 0; i < 8; i++)
        box(b, f, 'flat', 0.12 + (i % 2) * 0.2, 0.2 + Math.floor(i / 2) * 0.19, 0.1, 0.12, 0.12, 0.01, i % 3 ? PAPER : [0.7, 0.62, 0.44]);
    },
    { y0: 0.95 },
  ),
  strassenschild: M(
    'Straßenschild am Mast',
    [0.7, 0.2, 2.7],
    'ground',
    (b, f, r) => {
      box(b, f, 'metal', 0, 1.35, 0, 0.055, 2.7, 0.055, [0.42, 0.44, 0.44]);
      const T = ['УЛ. МИРА', 'УЛ. ЛЕНИНА', 'УЛ. ТРУДА', 'УЛ. ГАГАРИНА', 'ПЕР. СЕВЕРНЫЙ', 'УЛ. ПОБЕДЫ'];
      b.sign(f, T[Math.floor(r() * T.length)], 'street', 0.1, 2.45, 0.035, 0.95, 0.22);
      b.sign(f, T[Math.floor(r() * T.length)], 'street', 0.1, 2.45, -0.035, 0.95, 0.22, Math.PI);
    },
    { see: true },
  ),
  ausweisbrett: M(
    'Brett für Werksausweise',
    [1, 0.12, 0.8],
    'wall',
    (b, f, r) => {
      box(b, f, 'woodD', 0, 0.4, 0.03, 1, 0.8, 0.05, WOOD);
      b.sign(f, 'ПРОПУСКА', 'plate', 0, 0.72, 0.06, 0.6, 0.1);
      for (let i = 0; i < 15; i++) {
        const x = -0.4 + (i % 5) * 0.2,
          y = 0.54 - Math.floor(i / 5) * 0.2;
        box(b, f, 'metal', x, y + 0.07, 0.065, 0.012, 0.012, 0.03, IRON);
        if (r() < 0.75) box(b, f, 'flat', x, y, 0.066, 0.09, 0.12, 0.008, r() < 0.5 ? RED : PAPER);
      }
    },
    { y0: 1.1 },
  ),
  aushang: M(
    'Schaukasten der Hausgemeinschaft',
    [1.2, 0.16, 0.9],
    'wall',
    (b, f) => {
      box(b, f, 'woodD', 0, 0.45, 0.05, 1.2, 0.9, 0.1, [0.36, 0.26, 0.17]);
      for (const [x, y, t] of [
        [-0.32, 0.5, 'ОБЪЯВЛЕНИЕ'],
        [0.08, 0.42, 'ГРАФИК'],
        [0.4, 0.56, 'ДЕЖУРСТВО'],
      ] as const)
        b.sign(f, t, 'paper', x, y, 0.107, 0.3, 0.42);
    },
    { y0: 1.05 },
  ),
  // ---------------------------------------------------------------- Zurueckgelassenes: erzaehlt, wer eben noch da war
  flasche: M('Weggerollte Flasche', [0.3, 0.3, 0.08], 'flat', (b, f, r) => {
    const g = f.sub(0, 0.035, 0, r() * 6);
    b.tube(
      g,
      'enamel',
      [
        [-0.11, 0, 0],
        [0.05, 0, 0],
      ],
      0.034,
      8,
      [0.2, 0.34, 0.2],
    );
    b.tube(
      g,
      'enamel',
      [
        [0.05, 0, 0],
        [0.13, 0, 0],
      ],
      0.014,
      6,
      [0.2, 0.34, 0.2],
    );
  }),
  zigaretten: M('Ausgetretene Zigaretten', [0.5, 0.5, 0.02], 'flat', (b, f, r) => {
    for (let i = 0; i < 6; i++) {
      const g = f.sub((r() - 0.5) * 0.4, 0.008, (r() - 0.5) * 0.4, r() * 6);
      box(b, g, 'flat', 0, 0, 0, 0.034, 0.008, 0.009, PAPER);
      box(b, g, 'flat', 0.022, 0, 0, 0.012, 0.008, 0.009, [0.2, 0.14, 0.08]);
    }
  }),
  handschuh: M('Verlorener Handschuh', [0.3, 0.3, 0.03], 'flat', (b, f, r) => {
    const g = f.sub(0, 0.012, 0, r() * 6);
    box(b, g, 'cloth', 0, 0, 0, 0.11, 0.022, 0.12, [0.42, 0.2, 0.16]);
    for (const q of [-0.036, -0.012, 0.012, 0.036]) box(b, g, 'cloth', q, 0, 0.09, 0.02, 0.018, 0.07, [0.42, 0.2, 0.16]);
    b.box(g, 'cloth', 0.07, 0, 0.02, 0.05, 0.018, 0.02, { tint: [0.42, 0.2, 0.16], ry: 0.6 });
  }),
  zeitung: M('Durchnässte Zeitung', [0.6, 0.5, 0.01], 'flat', (b, f, r) => {
    for (let i = 0; i < 3; i++)
      box(
        b,
        f,
        'flat',
        (r() - 0.5) * 0.24,
        0.006 + i * 0.004,
        (r() - 0.5) * 0.2,
        0.36,
        0.004,
        0.27,
        [0.56 + i * 0.05, 0.54 + i * 0.05, 0.47],
        r() * 3,
      );
  }),
  // ---------------------------------------------------------------- Ortstypisch
  streuer: M(
    'Schneeschaufel und Eispickel',
    [0.8, 0.4, 1.5],
    'wall',
    (b, f) => {
      b.box(f, 'woodG', -0.2, 0.86, 0.16, 0.032, 1.3, 0.032, { tint: WOOD, rx: -0.14 });
      b.box(f, 'metal', -0.2, 0.2, 0.26, 0.4, 0.42, 0.02, { tint: ZINC, rx: -0.14 });
      b.box(f, 'metal', 0.24, 0.72, 0.14, 0.03, 1.4, 0.03, { tint: IRON, rx: -0.12 });
      b.box(f, 'metal', 0.24, 0.07, 0.22, 0.1, 0.14, 0.02, { tint: IRON, rx: -0.12 });
    },
    { y0: 0 },
  ),
  schneezaun: M(
    'Schneezaun aus Latten',
    [2.6, 0.7, 1.3],
    'ground',
    (b, f) => {
      for (let i = 0; i < 6; i++) b.box(f, 'woodG', 0, 0.25 + i * 0.19, 0, 2.6, 0.09, 0.02, { tint: [0.42, 0.37, 0.31] });
      for (const x of [-1.1, 0, 1.1]) {
        b.box(f, 'woodG', x, 0.62, 0.03, 0.06, 1.3, 0.04, { tint: WOOD, rx: 0.12 });
        b.box(f, 'woodG', x, 0.55, -0.24, 0.05, 1.2, 0.04, { tint: WOOD, rx: -0.42 });
      }
    },
    { see: true },
  ),
  kohlen: M('Kohlenkiste mit Schaufel', [1.4, 0.95, 0.9], 'ground', (b, f, r) => {
    for (const s of [-1, 1]) {
      box(b, f, 'woodG', 0, 0.28, s * 0.44, 1.4, 0.56, 0.05, [0.3, 0.25, 0.2]);
      box(b, f, 'woodG', s * 0.68, 0.28, 0, 0.05, 0.56, 0.86, [0.3, 0.25, 0.2]);
    }
    for (let i = 0; i < 26; i++)
      box(
        b,
        f,
        'stone',
        (r() - 0.5) * 1.2,
        0.46 + r() * 0.16,
        (r() - 0.5) * 0.7,
        0.14 + r() * 0.1,
        0.12,
        0.13,
        [0.045, 0.045, 0.05],
        r() * 3,
        r(),
      );
    b.box(f, 'woodG', 0.3, 0.78, 0.1, 0.03, 0.9, 0.03, { tint: WOOD, rz: 0.4 });
  }),
  netze: M('Fischernetze mit Schwimmern', [1.6, 1, 0.55], 'ground', (b, f, r) => {
    for (let i = 0; i < 7; i++)
      b.tube(
        f,
        'cloth',
        Array.from(
          { length: 7 },
          (_, k) =>
            [-0.7 + k * 0.23, 0.08 + Math.sin(k * 1.1 + i) * 0.05 + i * 0.05, -0.3 + i * 0.09 + Math.sin(k * 2 + i) * 0.1] as [
              number,
              number,
              number,
            ],
        ),
        0.045,
        5,
        [0.2, 0.27, 0.24],
      );
    for (let i = 0; i < 6; i++)
      b.rod(f, 'enamel', (r() - 0.5) * 1.3, 0.38 + r() * 0.08, (r() - 0.5) * 0.6, 0.06, 0.06, 0.1, 9, [0.62, 0.3, 0.12]);
  }),
  tau: M('Aufgeschossenes Tau am Eisenpoller', [1, 1, 0.65], 'ground', (b, f) => {
    b.lathe(
      f,
      'metal',
      0,
      0,
      [
        [0.2, 0],
        [0.17, 0.08],
        [0.13, 0.4],
        [0.22, 0.48],
        [0.22, 0.56],
        [0.001, 0.62],
      ],
      12,
      [0.17, 0.17, 0.18],
    );
    for (let i = 0; i < 4; i++) {
      const R = 0.3 + (i % 2) * 0.05;
      b.tube(
        f,
        'cloth',
        Array.from(
          { length: 17 },
          (_, k) => [Math.cos((k / 16) * 6.283) * R, 0.035 + i * 0.05, Math.sin((k / 16) * 6.283) * R] as [number, number, number],
        ),
        0.028,
        5,
        [0.56, 0.48, 0.34],
      );
    }
  }),
  boot: M('Umgedrehtes Ruderboot', [3, 1.3, 0.75], 'ground', (b, f) => {
    for (const x of [-0.9, 0.9]) box(b, f, 'woodG', x, 0.09, 0, 0.12, 0.18, 1.1, WOOD);
    // Rumpf aus Spanten: vorn und hinten spitz, Kiel oben
    const pos: number[] = [],
      nor: number[] = [],
      uv: number[] = [],
      idx: number[] = [],
      n = 14,
      m = 10;
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        x = -1.5 + 3 * u,
        w = 0.62 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0.02, u))), 0.62),
        h = 0.36 + 0.14 * Math.sin(Math.PI * u);
      for (let k = 0; k <= m; k++) {
        const a = Math.PI * (k / m);
        pos.push(x, 0.18 + Math.pow(Math.sin(a), 0.8) * h, Math.cos(a) * w);
        nor.push(0, Math.sin(a), Math.cos(a));
        uv.push(u * 3, k / m);
        if (i < n && k < m) {
          const q = i * (m + 1) + k;
          idx.push(q, q + m + 1, q + 1, q + 1, q + m + 1, q + m + 2);
        }
      }
    }
    b.mesh(f, 'woodG', pos, nor, uv, idx, [0.42, 0.62, 0.8]);
    b.tube(
      f,
      'woodG',
      [
        [-1.45, 0.56, 0],
        [-0.6, 0.67, 0],
        [0.6, 0.67, 0],
        [1.45, 0.56, 0],
      ],
      0.035,
      5,
      WOOD,
    );
  }),
  samowar: M('Samowar auf dem Teetisch', [0.9, 0.65, 1.3], 'ground', (b, f) => {
    legs(b, f, 0.85, 0.6, 0.72, 0.05, WOOD);
    box(b, f, 'woodD', 0, 0.735, 0, 0.9, 0.04, 0.65, [0.4, 0.28, 0.18]);
    b.lathe(
      f,
      'chrome',
      0,
      0,
      [
        [0.1, 0.76],
        [0.06, 0.8],
        [0.14, 0.9],
        [0.15, 1.05],
        [0.09, 1.13],
        [0.05, 1.18],
        [0.07, 1.24],
        [0.001, 1.26],
      ],
      14,
      [0.62, 0.48, 0.24],
    );
    b.tube(
      f,
      'chrome',
      [
        [0, 0.88, 0.13],
        [0, 0.88, 0.2],
        [0, 0.84, 0.22],
      ],
      0.013,
      5,
      [0.62, 0.48, 0.24],
    );
    for (const x of [-0.28, 0.3]) jar(b, f, x, 0.755, 0.12, 0.034, 0.09, [0.44, 0.2, 0.08]);
  }),
  teppichrolle: M('Zusammengerollte Teppiche', [1.7, 0.7, 0.55], 'ground', (b, f) => {
    for (const [y, z, c] of [
      [0.15, -0.16, RED],
      [0.15, 0.16, BLUE],
      [0.4, 0, [0.5, 0.32, 0.14] as RGB],
    ] as const) {
      b.tube(
        f,
        'cloth',
        [
          [-0.8, y, z],
          [0.8, y, z],
        ],
        0.145,
        10,
        c,
      );
      for (const s of [-1, 1])
        b.tube(
          f,
          'cloth',
          [
            [s * 0.8, y, z],
            [s * 0.82, y, z],
          ],
          0.09,
          9,
          CREAM,
        );
    }
  }),
  tonkruege: M('Tonkrüge', [1.2, 0.8, 0.95], 'ground', (b, f, r) => {
    for (const [x, z, s] of [
      [-0.32, 0, 1],
      [0.28, -0.1, 0.8],
      [0.06, 0.24, 0.55],
    ] as const)
      b.lathe(
        f,
        'plaster2',
        x,
        z,
        [
          [0.1 * s, 0],
          [0.24 * s, 0.26 * s],
          [0.28 * s, 0.48 * s],
          [0.16 * s, 0.78 * s],
          [0.12 * s, 0.86 * s],
          [0.16 * s, 0.92 * s],
          [0.12 * s, 0.9 * s],
        ],
        14,
        [0.6 + r() * 0.08, 0.34, 0.2],
      );
  }),
  weinfass: M('Weinfässer auf dem Bock', [1.1, 1.7, 1.05], 'ground', (b, f) => {
    for (const z of [-0.42, 0.42]) {
      const g = f.sub(0, 0.58, z);
      b.tube(
        g,
        'woodG',
        [
          [-0.42, 0, 0],
          [-0.2, 0, 0],
          [0.2, 0, 0],
          [0.42, 0, 0],
        ],
        0.36,
        14,
        [0.62, 0.42, 0.26],
      );
      for (const x of [-0.42, 0.42]) box(b, g, 'woodG', x, 0, 0, 0.02, 0.5, 0.5, [0.5, 0.36, 0.24], 0, 0);
      for (const x of [-0.32, -0.12, 0.12, 0.32])
        b.tube(
          g,
          'metal',
          [
            [x - 0.02, 0, 0],
            [x + 0.02, 0, 0],
          ],
          0.372,
          14,
          IRON,
        );
    }
    for (const x of [-0.28, 0.28]) box(b, f, 'woodG', x, 0.11, 0, 0.12, 0.22, 1.6, WOOD);
  }),
  strandkorb: M('Zusammengeklappte Liegestühle', [1, 0.5, 1.3], 'ground', (b, f) => {
    for (let i = 0; i < 4; i++) {
      const g = f.sub(-0.3 + i * 0.2, 0, 0, 0.05 * i);
      for (const z of [-1, 1]) b.box(g, 'woodG', 0, 0.62, z * 0.2, 0.035, 1.24, 0.035, { tint: WOOD, rz: 0.08 });
      b.box(g, 'cloth', 0.02, 0.66, 0, 0.015, 0.95, 0.36, { tint: i % 2 ? [0.7, 0.66, 0.54] : [0.24, 0.4, 0.44], rz: 0.08 });
    }
  }),
  kranhaken: M('Kranhaken auf Holzbohlen', [1, 0.8, 0.75], 'ground', (b, f) => {
    for (const z of [-0.25, 0.25]) box(b, f, 'woodG', 0, 0.06, z, 1, 0.12, 0.2, WOOD);
    b.rod(f, 'metal', 0, 0.44, 0, 0.12, 0.12, 0.2, 12, [0.6, 0.46, 0.12]);
    b.tube(
      f,
      'metal',
      [
        [0, 0.36, 0],
        [0.02, 0.24, 0],
        [0.18, 0.18, 0],
        [0.24, 0.3, 0],
        [0.17, 0.38, 0],
      ],
      0.045,
      7,
      IRON,
    );
  }),
  gleisbock: M('Weichenlaterne', [0.5, 0.5, 1.2], 'ground', (b, f) => {
    b.rod(f, 'metal', 0, 0.42, 0, 0.04, 0.05, 0.84, 8, IRON);
    box(b, f, 'metal', 0, 0.98, 0, 0.26, 0.28, 0.26, [0.13, 0.13, 0.14]);
    for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2])
      box(b, f.sub(0, 0.98, 0, a), 'glow', 0, 0, 0.132, 0.14, 0.14, 0.004, a % Math.PI ? [0.5, 0.75, 0.95] : [1, 0.86, 0.6]);
    b.rod(f, 'metal', 0, 1.15, 0, 0.05, 0.14, 0.08, 10, IRON);
  }),
  kofferradio: M('Spankorb und Kofferradio', [0.8, 0.45, 0.5], 'ground', (b, f) => {
    b.lathe(
      f,
      'woodD',
      -0.2,
      0,
      [
        [0.13, 0.01],
        [0.19, 0.22],
        [0.175, 0.22],
        [0.12, 0.03],
      ],
      12,
      [0.6, 0.46, 0.28],
    );
    b.tube(
      f,
      'woodD',
      [
        [-0.38, 0.2, 0],
        [-0.34, 0.42, 0],
        [-0.06, 0.42, 0],
        [-0.02, 0.2, 0],
      ],
      0.012,
      5,
      WOOD,
    );
    box(b, f, 'enamel', 0.24, 0.13, 0, 0.3, 0.2, 0.1, [0.4, 0.13, 0.1]);
    box(b, f, 'chrome', 0.18, 0.13, 0.052, 0.14, 0.13, 0.006, ZINC);
    b.rod(f, 'chrome', 0.34, 0.34, 0, 0.004, 0.004, 0.24, 5, ZINC);
  }),
} satisfies Record<string, Motif>;
export type MotifId = keyof typeof MOTIFS;
