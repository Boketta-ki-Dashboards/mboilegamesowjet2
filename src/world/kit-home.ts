import { Frame, type SearchPart, type WorldBuilder } from './builder';
import type { Mat, RGB } from './materials';
import type { Rng } from '../engine/math';

/**
 * Einrichtung sowjetischer Wohnungen der siebziger Jahre (0.16). Jedes Stueck baut sich an der Wand auf: z = 0 ist die Wand, +z
 * zeigt ins Zimmer, x ist die Mitte. Bewegliche Teile (Schubladen, Schranktueren) beschreibt es nur; gezeichnet und bewegt werden
 * sie in render/homeview.ts.
 */
export interface Item {
  w: number;
  d: number;
  h: number;
  /** darf vor keinem Fenster stehen */ tall?: boolean;
  /** haengt an der Wand und nimmt am Boden keinen Platz */ hang?: number;
  /** begehbar (Teppich) */ flat?: boolean;
  /** steht frei im Zimmer */ free?: boolean;
  /** laesst sich durchsuchen: Art und Augenhoehe */ search?: [kind: SearchKind, eye: number];
  make(b: WorldBuilder, f: Frame, r: Rng, c: Look): SearchPart[] | void;
}
export type SearchKind =
  | 'night'
  | 'wardrobe'
  | 'kitchen'
  | 'dresser'
  | 'desk'
  | 'case'
  | 'medicine'
  | 'tools'
  | 'books'
  | 'fridge'
  | 'coats'
  | 'bedbox'
  | 'pouch'
  | 'tin'
  | 'secret';
/** Farben einer Wohnung */
export interface Look {
  wood: RGB;
  cloth: RGB;
  accent: RGB;
  paint: RGB;
  /** verlassen: Staub, Risse, umgeworfene Dinge */ worn: boolean;
  /** brennt Licht? */ lit: boolean;
  /** 0..1 Zufallszahl fuer Varianten eines Moebels */ k: number;
}
type B = WorldBuilder;
const WHITE: RGB = [0.82, 0.81, 0.76],
  CREAM: RGB = [0.8, 0.74, 0.6],
  IRON: RGB = [0.16, 0.17, 0.18],
  BRASS: RGB = [0.72, 0.56, 0.28],
  GREY: RGB = [0.5, 0.5, 0.48],
  RED: RGB = [0.52, 0.12, 0.1],
  GREEN: RGB = [0.18, 0.34, 0.24],
  PAPER: RGB = [0.82, 0.78, 0.64],
  LINEN: RGB = [1.5, 1.46, 1.34],
  DARK: RGB = [0.05, 0.05, 0.05],
  LAMP: RGB = [1, 0.74, 0.42];
export const dim = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
/** Stab oder Scheibe in beliebiger Lage: rx, rz kippen die Achse aus der Senkrechten */
function rod(
  b: B,
  f: Frame,
  m: Mat,
  x: number,
  y: number,
  z: number,
  r0: number,
  r1: number,
  h: number,
  n: number,
  c: RGB,
  rx = 0,
  rz = 0,
): void {
  if (!rx && !rz) return b.rod(f, m, x, y, z, r0, r1, h, n, c);
  if (Math.abs(rx - Math.PI / 2) < 1e-6 && h < 0.08) return b.disc(f, m, x, y, z, r0, h, n, c);
  const a = [-Math.sin(rz) * Math.cos(rx), Math.cos(rz) * Math.cos(rx), Math.sin(rx)].map((q) => (q * h) / 2);
  b.tube(
    f,
    m,
    [
      [x - a[0], y - a[1], z - a[2]],
      [x + a[0], y + a[1], z + a[2]],
    ],
    Math.max(r0, r1),
    Math.min(n, 9),
    c,
  );
}
const bx = (
    b: B,
    f: Frame,
    m: Mat,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: RGB,
    o: { ry?: number; rx?: number; rz?: number; skip?: string } = {},
  ): void => b.box(f, m, x, y, z, w, h, d, { tint, ...o }),
  legs = (b: B, f: Frame, z: number, w: number, d: number, h: number, t: number, c: RGB, m: Mat = 'woodD'): void => {
    for (const x of [-1, 1])
      for (const q of [-1, 1]) bx(b, f, m, (x * (w - t)) / 2, h / 2, z + (q * (d - t)) / 2, t, h, t, c, { skip: 'tb' });
  },
  can = (b: B, f: Frame, m: Mat, x: number, y: number, z: number, r: number, h: number, c: RGB, n = 8): void =>
    rod(b, f, m, x, y + h / 2, z, r, r, h, n, c),
  /** Flaeche mit einem ganzen Muster (Teppich, Decke) */
  sheet = (b: B, f: Frame, m: Mat, x: number, y: number, z: number, w: number, d: number, tint: RGB = [1, 1, 1], nu = 1, nv = 1): void =>
    b.quad(f, m, [x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], {
      tint,
      uv: [0, 0, nu, 0, nu, nv, 0, nv],
    }),
  /** dasselbe an der Wand */
  hangs = (b: B, f: Frame, m: Mat, x: number, y: number, z: number, w: number, h: number, tint: RGB = [1, 1, 1], nu = 1, nv = 1): void =>
    b.quad(f, m, [x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z], {
      tint,
      uv: [0, 0, nu, 0, nu, nv, 0, nv],
    }),
  knob = (b: B, f: Frame, x: number, y: number, z: number): void => bx(b, f, 'chrome', x, y, z, 0.03, 0.03, 0.03, BRASS),
  books = (b: B, f: Frame, x0: number, x1: number, y: number, z: number, r: Rng, full = 0.92): void => {
    // Buchruecken in Gruppen: Werkausgaben haben gleiche Farben
    let x = x0;
    while (x < x1 - 0.05) {
      const n = 1 + Math.floor(r() * 5),
        w = 0.026 + r() * 0.022,
        h = 0.18 + r() * 0.08,
        c = ([RED, GREEN, [0.16, 0.2, 0.34], [0.34, 0.24, 0.14], [0.5, 0.46, 0.36], [0.22, 0.2, 0.2]] as RGB[])[Math.floor(r() * 6)];
      if (r() < full) {
        const k = Math.min(n, Math.floor((x1 - x) / w));
        if (k > 0) bx(b, f, 'cloth', x + (k * w) / 2, y + h / 2, z, k * w - 0.004, h, 0.15, dim(c, 1.5), { skip: 'bk' });
        // Goldener Strich ueber die ganze Reihe
        if (n > 3) bx(b, f, 'gold', x + (k * w) / 2, y + h * 0.72, z + 0.076, k * w - 0.006, 0.012, 0.002, BRASS, { skip: 'bktlr' });
        x += k * w + 0.004;
      } else x += 0.07;
    }
  },
  cloth = (b: B, f: Frame, x: number, y: number, z: number, w: number, d: number, m: Mat = 'lace', drop = 0.08): void => {
    sheet(b, f, m, x, y + 0.004, z, w, d, [1, 1, 1], Math.max(1, Math.round(w / 0.4)), Math.max(1, Math.round(d / 0.4)));
    if (drop)
      hangs(b, f, m, x, y - drop / 2 + 0.004, z + d / 2 + 0.002, w, drop, [0.92, 0.92, 0.92], Math.max(1, Math.round(w / 0.4)), 0.3);
  },
  glassOf = (b: B, f: Frame, x: number, y: number, z: number, tea = 0.7): void => {
    // Teeglas im Metallhalter
    can(b, f, 'chrome', x, y, z, 0.034, 0.06, [0.55, 0.55, 0.52], 7);
    if (tea) can(b, f, 'enamel', x, y + 0.06, z, 0.03, 0.035, [0.4, 0.17, 0.04], 7);
    bx(b, f, 'chrome', x + 0.045, y + 0.035, z, 0.02, 0.04, 0.008, [0.55, 0.55, 0.52]);
  },
  jar = (b: B, f: Frame, x: number, y: number, z: number, c: RGB, h = 0.2, r = 0.055): void => {
    can(b, f, 'enamel', x, y, z, r, h * 0.82, c, 7);
    can(b, f, 'chrome', x, y + h * 0.82, z, r * 0.8, h * 0.14, [0.6, 0.6, 0.56], 7);
  },
  lampShade = (b: B, f: Frame, x: number, y: number, z: number, r0: number, r1: number, h: number, c: RGB, lit = true): void => {
    b.lathe(
      f,
      lit ? 'glow' : 'cloth',
      x,
      z,
      [
        [r0, 0],
        [r1, h],
      ],
      9,
      lit ? dim(c, 0.2) : c,
      0,
      6.2832,
      y,
    );
  },
  door = (x: number, y: number, z: number, w: number, h: number, tint: RGB, side: 1 | -1, o: Partial<SearchPart> = {}): SearchPart => ({
    how: 'door',
    x,
    y,
    z,
    w,
    h,
    d: 0.024,
    mat: 'woodD',
    tint,
    side,
    to: 1.45,
    ...o,
  }),
  drawer = (x: number, y: number, z: number, w: number, h: number, d: number, tint: RGB, o: Partial<SearchPart> = {}): SearchPart => ({
    how: 'drawer',
    x,
    y,
    z,
    w,
    h,
    d,
    mat: 'woodD',
    tint,
    to: 0.24,
    ...o,
  });
/** Offener Korpus: Rueckwand, Seiten, Boden, Deckel; innen dunkel, damit eine offene Tuer etwas zeigt */
function shell(b: B, f: Frame, x: number, y: number, w: number, h: number, d: number, c: RGB, m: Mat = 'woodD'): void {
  const t = 0.028,
    q = dim(c, 0.4);
  bx(b, f, m, x, y + h / 2, 0.012, w - 2 * t, h, 0.02, q, { skip: 'klrtb' });
  for (const s of [-1, 1]) bx(b, f, m, x + (s * (w - t)) / 2, y + h / 2, d / 2, t, h, d, c, { skip: 'kb' });
  bx(b, f, m, x, y + h - t / 2, d / 2, w, t, d, c, { skip: 'k' });
  bx(b, f, m, x, y + t / 2, d / 2, w - 2 * t, t, d, q, { skip: 'klr' });
}
const M = (w: number, d: number, h: number, make: Item['make'], o: Partial<Item> = {}): Item => ({ w, d, h, make, ...o });

export const HOME = {
  // ------------------------------------------------------------------ Wohnzimmer
  /** Gemusterter roter Wandteppich */
  tapestry: M(
    2.1,
    0.03,
    1.4,
    (b, f, r) => {
      hangs(b, f, (['rugRed', 'rugWine', 'rugBlue'] as Mat[])[Math.floor(r() * 3)], 0, 0, 0.022, 2.1, 1.4);
      bx(b, f, 'woodD', 0, 0.71, 0.02, 2.16, 0.025, 0.02, [0.5, 0.36, 0.24]);
      // Fransen
      hangs(b, f, 'cloth', 0, -0.73, 0.02, 2.06, 0.06, [1.1, 0.9, 0.6], 20, 1);
    },
    { hang: 1.62 },
  ),
  rug: M(
    2.6,
    1.7,
    0.01,
    (b, f, r) => {
      sheet(b, f, (['rugRed', 'rugWine', 'rugBlue', 'rugGreen'] as Mat[])[Math.floor(r() * 4)], 0, 0.012, 0.85, 2.6, 1.7);
    },
    { flat: true, free: true },
  ),
  runner: M(
    2.4,
    0.7,
    0.01,
    (b, f) => {
      sheet(b, f, 'rugRun', 0, 0.011, 0.35, 2.4, 0.7, [1, 1, 1], 4, 1);
    },
    { flat: true, free: true },
  ),
  /** Flickenteppich */
  patchRug: M(
    1.4,
    0.8,
    0.01,
    (b, f, r) => {
      for (let i = 0; i < 9; i++)
        sheet(b, f, 'cloth', -0.62 + i * 0.155, 0.011, 0.4, 0.153, 0.8, [0.5 + r() * 0.9, 0.4 + r() * 0.6, 0.35 + r() * 0.7]);
    },
    { flat: true, free: true },
  ),
  /** Schrankwand: Fernsehfach, Glasteil, Tueren unten */
  wallUnit: M(
    2.7,
    0.46,
    2.05,
    (b, f, r, c) => {
      const W = c.wood,
        parts: SearchPart[] = [];
      for (const x of [-0.9, 0, 0.9]) {
        shell(b, f, x, 0.06, 0.9, 0.78, 0.46, W);
        for (const s of [-1, 1] as const) parts.push(door(x + s * 0.222, 0.45, 0.462, 0.435, 0.72, dim(W, 1.12), s));
      }
      bx(b, f, 'woodD', 0, 0.03, 0.21, 2.66, 0.06, 0.4, dim(W, 0.5), { skip: 'kb' });
      // Aufsatz: links Buecher, Mitte Glas mit Kristall, rechts offene Faecher
      for (const x of [-0.9, 0, 0.9]) shell(b, f, x, 0.84, 0.9, 1.2, 0.34, W);
      for (const y of [1.22, 1.6])
        for (const x of [-0.9, 0, 0.9]) bx(b, f, 'woodD', x, y, 0.17, 0.84, 0.02, 0.32, dim(W, 0.9), { skip: 'k' });
      for (const y of [0.87, 1.23, 1.61]) books(b, f, -1.3, -0.5, y, 0.2, r);
      for (const y of [0.87, 1.23, 1.61])
        for (let i = 0; i < 5; i++) {
          const x = -0.32 + i * 0.16;
          if ((i + y * 10) % 3 < 2.2)
            b.lathe(
              f,
              'chrome',
              x,
              0.17,
              [
                [0.028, 0],
                [0.008, 0.03],
                [0.008, 0.07],
                [0.036, 0.14],
              ],
              6,
              [0.75, 0.8, 0.85],
              0,
              6.2832,
              y,
            );
          else bx(b, f, 'enamel', x, y + 0.06, 0.17, 0.09, 0.12, 0.09, [0.85, 0.82, 0.74]);
        }
      bx(b, f, 'glass', 0, 1.44, 0.345, 0.84, 1.12, 0.008, [0.8, 0.9, 0.95], { skip: 'klrtb' });
      bx(b, f, 'woodD', 0, 1.44, 0.35, 0.03, 1.14, 0.02, W, { skip: 'ktb' });
      can(b, f, 'enamel', 0.75, 0.87, 0.18, 0.07, 0.2, [0.5, 0.2, 0.16]);
      jar(b, f, 1.05, 0.87, 0.18, [0.2, 0.35, 0.5], 0.24);
      b.sign(f, 'f' + Math.floor(r() * 4), 'photo', 0.9, 1.4, 0.2, 0.2, 0.26);
      books(b, f, 0.52, 1.0, 1.61, 0.2, r, 0.7);
      return parts;
    },
    { tall: true, search: ['dresser', 0.5] },
  ),
  /** Glasvitrine mit Kristall */
  vitrine: M(
    0.9,
    0.4,
    1.75,
    (b, f, r, c) => {
      shell(b, f, 0, 0.12, 0.9, 1.62, 0.4, c.wood);
      legs(b, f, 0.2, 0.86, 0.36, 0.14, 0.05, c.wood);
      for (const y of [0.5, 0.88, 1.28]) {
        bx(b, f, 'glass', 0, y, 0.2, 0.84, 0.012, 0.36, [0.7, 0.85, 0.9], { skip: 'klr' });
        for (let i = 0; i < 5; i++)
          b.lathe(
            f,
            'chrome',
            -0.32 + i * 0.16,
            0.2 + (i % 2) * 0.07,
            r() < 0.5
              ? [
                  [0.03, 0],
                  [0.008, 0.03],
                  [0.008, 0.08],
                  [0.04, 0.16],
                ]
              : [
                  [0.05, 0],
                  [0.065, 0.05],
                  [0.05, 0.1],
                ],
            7,
            [0.8, 0.86, 0.9],
            0,
            6.2832,
            y + 0.008,
          );
      }
      for (const s of [-1, 1]) {
        bx(b, f, 'glass', s * 0.215, 0.95, 0.4, 0.4, 1.5, 0.008, [0.8, 0.9, 0.95], { skip: 'klrtb' });
        bx(b, f, 'woodD', s * 0.425, 0.95, 0.405, 0.04, 1.56, 0.02, c.wood, { skip: 'k' });
      }
      bx(b, f, 'woodD', 0, 0.95, 0.405, 0.04, 1.56, 0.02, c.wood, { skip: 'k' });
    },
    { tall: true },
  ),
  /** Buecherregal bis unter die Decke */
  bookcase: M(
    1.2,
    0.32,
    2.1,
    (b, f, r, c) => {
      shell(b, f, 0, 0.02, 1.2, 2.06, 0.32, c.wood);
      for (let i = 0; i < 6; i++) {
        const y = 0.06 + i * 0.335;
        if (i) bx(b, f, 'woodD', 0, y - 0.012, 0.16, 1.14, 0.022, 0.29, dim(c.wood, 0.9), { skip: 'klr' });
        books(b, f, -0.56, 0.56, y, 0.17, r, c.worn ? 0.5 : 0.94);
      }
      // Ein Buch laesst sich herausziehen
      return [drawer(0.18, 1.2, 0.2, 0.05, 0.24, 0.16, [0.6, 0.16, 0.12], { mat: 'cloth', to: 0.14 })];
    },
    { tall: true, search: ['books', 1.25] },
  ),
  /** Roehrenfernseher auf Beinen */
  tv: M(0.74, 0.5, 1.22, (b, f, r, c) => {
    legs(b, f, 0.27, 0.6, 0.36, 0.56, 0.035, dim(c.wood, 0.8));
    bx(b, f, 'woodD', 0, 0.82, 0.27, 0.74, 0.52, 0.4, dim(c.wood, 1.15));
    bx(b, f, 'enamel', 0, 0.82, 0.05, 0.44, 0.36, 0.1, [0.08, 0.08, 0.08]);
    bx(b, f, 'enamel', -0.09, 0.84, 0.474, 0.5, 0.4, 0.01, [0.1, 0.1, 0.1], { skip: 'k' });
    b.sign(f, c.k < 0.34 ? 'on' : 'off', 'tv', -0.09, 0.845, 0.482, 0.44, 0.34);
    for (const y of [0.95, 0.85]) rod(b, f, 'chrome', 0.27, y, 0.485, 0.035, 0.035, 0.03, 8, [0.6, 0.58, 0.5], Math.PI / 2);
    bx(b, f, 'cloth', 0.27, 0.68, 0.474, 0.12, 0.14, 0.006, [0.5, 0.42, 0.3], { skip: 'k' });
    cloth(b, f, 0, 1.08, 0.27, 0.5, 0.36, 'lace', 0.06);
    for (const s of [-1, 1])
      b.tube(
        f,
        'chrome',
        [
          [0, 1.1, 0.25],
          [s * 0.26, 1.52, 0.2],
        ],
        0.005,
        4,
        GREY,
      );
    if (r() < 0.6)
      b.lathe(
        f,
        'enamel',
        0.14,
        0.28,
        [
          [0.03, 0],
          [0.05, 0.05],
          [0.02, 0.11],
          [0.028, 0.13],
        ],
        7,
        [0.3, 0.4, 0.6],
        0,
        6.2832,
        1.09,
      );
    b.spot('radio', f, 0, 0.9, 0.5);
  }),
  /** Radiotruhe mit Plattenspieler */
  radiola: M(1.05, 0.42, 0.86, (b, f, r, c) => {
    legs(b, f, 0.21, 0.98, 0.36, 0.3, 0.04, dim(c.wood, 0.8));
    bx(b, f, 'woodD', 0, 0.56, 0.21, 1.05, 0.52, 0.42, dim(c.wood, 1.1));
    bx(b, f, 'cloth', -0.24, 0.6, 0.422, 0.5, 0.36, 0.006, [0.75, 0.62, 0.42], { skip: 'k' });
    bx(b, f, 'glow', 0.27, 0.72, 0.422, 0.4, 0.08, 0.006, [0.5, 0.36, 0.14], { skip: 'k' });
    for (const x of [0.12, 0.42]) rod(b, f, 'chrome', x, 0.52, 0.43, 0.03, 0.03, 0.03, 8, BRASS, Math.PI / 2);
    cloth(b, f, -0.2, 0.82, 0.21, 0.5, 0.36);
    can(b, f, 'enamel', 0.25, 0.82, 0.21, 0.15, 0.015, [0.03, 0.03, 0.03], 12);
    can(b, f, 'enamel', 0.25, 0.835, 0.21, 0.05, 0.004, RED, 8);
    void r;
  }),
  sofa: M(2.0, 0.86, 0.85, (b, f, r, c) => {
    const q = dim(c.cloth, 1.25);
    bx(b, f, 'cloth', 0, 0.28, 0.47, 1.86, 0.26, 0.74, dim(q, 0.8), { skip: 'b' });
    for (const x of [-0.46, 0.46]) bx(b, f, 'cloth', x, 0.45, 0.5, 0.9, 0.13, 0.68, q, { skip: 'b' });
    bx(b, f, 'cloth', 0, 0.62, 0.13, 1.86, 0.46, 0.2, q, { rx: -0.12, skip: 'b' });
    for (const s of [-1, 1]) bx(b, f, 'woodD', s * 0.96, 0.42, 0.45, 0.08, 0.36, 0.74, c.wood);
    legs(b, f, 0.46, 1.86, 0.7, 0.15, 0.05, c.wood);
    // Kissen und Decke ueber der Lehne
    bx(b, f, 'cloth', -0.7, 0.62, 0.36, 0.36, 0.34, 0.12, dim(c.accent, 1.4), { rx: -0.35, rz: 0.16 });
    if (r() < 0.6) bx(b, f, 'cloth', 0.45, 0.88, 0.14, 0.7, 0.03, 0.34, dim(c.accent, 1.1), { rx: -0.1 });
  }),
  armchair: M(0.78, 0.8, 0.86, (b, f, _r, c) => {
    const q = dim(c.cloth, 1.25);
    bx(b, f, 'cloth', 0, 0.36, 0.44, 0.6, 0.18, 0.6, q);
    bx(b, f, 'cloth', 0, 0.64, 0.14, 0.6, 0.5, 0.14, q, { rx: -0.16 });
    for (const s of [-1, 1]) {
      bx(b, f, 'woodD', s * 0.35, 0.54, 0.42, 0.06, 0.05, 0.62, c.wood);
      for (const z of [0.16, 0.68]) bx(b, f, 'woodD', s * 0.35, 0.27, z, 0.05, 0.54, 0.05, c.wood, { rx: z < 0.3 ? 0.08 : -0.08 });
    }
    cloth(b, f, 0, 0.82, 0.13, 0.36, 0.14, 'lace', 0.18);
  }),
  /** Couchtisch mit Zeitungen */
  coffee: M(0.95, 0.5, 0.52, (b, f, r, c) => {
    bx(b, f, 'woodD', 0, 0.49, 0.25, 0.95, 0.035, 0.5, dim(c.wood, 1.2));
    legs(b, f, 0.25, 0.8, 0.38, 0.48, 0.035, dim(c.wood, 0.8));
    b.sign(f.sub(0.1, 0.512, 0.24, 0), 'ПРАВДА', 'news', 0, 0, 0, 0.01, 0.01);
    for (let i = 0; i < 3; i++)
      bx(b, f, 'flat', 0.14 + i * 0.012, 0.512 + i * 0.006, 0.24, 0.34, 0.005, 0.25, dim(PAPER, 0.9 + i * 0.06), { ry: 0.2 + r() * 0.3 });
    can(b, f, 'enamel', -0.25, 0.508, 0.2, 0.06, 0.02, [0.3, 0.2, 0.12]);
    for (let i = 0; i < 3; i++) rod(b, f, 'flat', -0.25 + i * 0.02, 0.532, 0.2 + i * 0.012, 0.005, 0.005, 0.05, 4, PAPER, 1.4);
  }),
  floorLamp: M(0.44, 0.44, 1.65, (b, f, _r, c) => {
    can(b, f, 'metal', 0, 0, 0.22, 0.14, 0.03, IRON, 10);
    can(b, f, 'metal', 0, 0.03, 0.22, 0.014, 1.3, BRASS, 6);
    lampShade(b, f, 0, 1.3, 0.22, 0.21, 0.12, 0.3, c.lit ? [1, 0.52, 0.2] : [0.6, 0.45, 0.3], c.lit);
    for (let i = 0; i < 9; i++)
      bx(b, f, 'cloth', Math.sin(i * 0.7) * 0.205, 1.27, 0.22 + Math.cos(i * 0.7) * 0.205, 0.012, 0.07, 0.012, [0.9, 0.6, 0.3]);
    b.lamp(f, 0, 1.35, 0.3, LAMP, 5, 6.5);
  }),
  deskLamp: M(0.2, 0.2, 0.4, (b, f, _r, c) => {
    can(b, f, 'metal', 0, 0, 0.12, 0.075, 0.02, BRASS, 8);
    can(b, f, 'metal', 0, 0.02, 0.12, 0.01, 0.26, BRASS, 5);
    lampShade(b, f, 0, 0.26, 0.12, 0.13, 0.07, 0.12, c.lit ? [0.1, 0.62, 0.3] : GREEN, c.lit);
    b.lamp(f, 0, 0.25, 0.2, [1, 0.8, 0.5], 2.6, 4.5);
  }),
  /** Familienfotos in Rahmen */
  photos: M(
    1.3,
    0.03,
    0.9,
    (b, f, r) => {
      for (const [x, y, w, h] of [
        [-0.42, 0.08, 0.34, 0.44],
        [0.02, 0.2, 0.28, 0.2],
        [0.02, -0.14, 0.28, 0.36],
        [0.42, 0.06, 0.32, 0.4],
      ] as const) {
        bx(b, f, 'woodD', x, y, 0.012, w + 0.05, h + 0.05, 0.02, [0.5, 0.36, 0.24], { skip: 'k' });
        b.sign(f, 'f' + Math.floor(r() * 6), 'photo', x, y, 0.024, w, h);
      }
    },
    { hang: 1.62 },
  ),
  /** Schwarz-Weiss-Portraet eines Verwandten mit Trauerflor */
  portrait: M(
    0.5,
    0.03,
    0.64,
    (b, f, r) => {
      bx(b, f, 'woodD', 0, 0, 0.012, 0.48, 0.62, 0.02, [0.34, 0.25, 0.18], { skip: 'k' });
      b.sign(f, 'p' + Math.floor(r() * 5), 'photo', 0, 0, 0.024, 0.4, 0.54);
      bx(b, f, 'cloth', 0.15, -0.24, 0.03, 0.26, 0.05, 0.006, DARK, { rz: 0.7 });
    },
    { hang: 1.72 },
  ),
  plant: M(0.42, 0.42, 1.3, (b, f, r, c) => {
    can(b, f, 'enamel', 0, 0, 0.21, 0.15, 0.26, [0.5, 0.28, 0.18], 9);
    can(b, f, 'flat', 0, 0.24, 0.21, 0.135, 0.02, [0.09, 0.06, 0.04], 8);
    // Ficus: Stamm mit breiten, haengenden Blaettern
    can(b, f, 'woodG', 0, 0.26, 0.21, 0.012, 0.85, [0.5, 0.42, 0.3], 5);
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4,
        y = 0.45 + i * 0.075,
        l = c.worn ? 0.1 : 0.2;
      bx(
        b,
        f,
        'flat',
        Math.sin(a) * l * 0.62,
        y,
        0.21 + Math.cos(a) * l * 0.62,
        0.11,
        0.012,
        l,
        c.worn ? [0.3, 0.22, 0.1] : [0.08 + r() * 0.05, 0.22 + r() * 0.08, 0.08],
        {
          ry: a,
          rx: c.worn ? 0.9 : 0.4,
        },
      );
    }
  }),
  /** Tropfpflanzen auf dem Fensterbrett */
  sillPlants: M(
    1.0,
    0.2,
    0.4,
    (b, f, r, c) => {
      for (let i = 0; i < 4; i++) {
        const x = -0.38 + i * 0.25;
        can(b, f, 'enamel', x, 0, 0.1, 0.055, 0.1, [0.5, 0.3, 0.2], 7);
        for (let k = 0; k < 6; k++)
          bx(
            b,
            f,
            'flat',
            x + Math.sin(k * 1.05) * 0.05,
            0.16 + r() * 0.06,
            0.1 + Math.cos(k * 1.05) * 0.05,
            0.045,
            0.16,
            0.012,
            c.worn ? [0.28, 0.2, 0.1] : [0.12, 0.3 + r() * 0.1, 0.1],
            { ry: k * 1.05, rx: 0.3 },
          );
        if (!c.worn && i % 2) bx(b, f, 'flat', x, 0.27, 0.1, 0.07, 0.05, 0.07, [0.72, 0.16, 0.2]);
      }
    },
    { hang: 0.92 },
  ),
  /** Pendeluhr */
  clock: M(
    0.36,
    0.16,
    0.86,
    (b, f, _r, c) => {
      bx(b, f, 'woodD', 0, 0, 0.07, 0.32, 0.8, 0.14, dim(c.wood, 0.85), { skip: 'k' });
      b.prism(
        f.sub(0, 0.4, 0.0),
        'woodD',
        [
          [-0.2, 0],
          [0.2, 0],
          [0, 0.14],
        ],
        0,
        0.15,
        { tint: c.wood },
      );
      b.sign(f, 'ходики', 'clock', 0, 0.19, 0.145, 0.25, 0.25);
      bx(b, f, 'flat', 0, -0.17, 0.142, 0.22, 0.34, 0.004, [0.03, 0.025, 0.02], { skip: 'k' });
      bx(b, f, 'gold', 0, -0.12, 0.146, 0.012, 0.22, 0.004, BRASS, { skip: 'k' });
      rod(b, f, 'gold', 0, -0.24, 0.15, 0.04, 0.04, 0.01, 9, BRASS, Math.PI / 2);
      b.spot('hum', f, 0, 0, 0.2);
    },
    { hang: 1.75 },
  ),
  /** Esstisch, gedeckt fuer zwei */
  dining: M(
    1.25,
    0.85,
    0.78,
    (b, f, r, c) => {
      bx(b, f, 'woodD', 0, 0.74, 0.425, 1.25, 0.04, 0.85, c.wood);
      legs(b, f, 0.425, 1.15, 0.75, 0.72, 0.06, c.wood);
      cloth(b, f, 0, 0.762, 0.425, 1.25, 0.85, 'oil', 0.16);
      if (c.worn) return;
      for (const s of [-1, 1]) {
        can(b, f, 'enamel', s * 0.36, 0.768, 0.42, 0.115, 0.014, WHITE, 10);
        can(b, f, 'enamel', s * 0.36, 0.78, 0.42, 0.075, 0.006, r() < 0.5 ? [0.5, 0.16, 0.08] : [0.62, 0.5, 0.3], 8);
        for (const k of [-1, 1]) bx(b, f, 'chrome', s * 0.36, 0.77, 0.42 + k * 0.15, 0.17, 0.006, 0.018, [0.6, 0.6, 0.58]);
        glassOf(b, f, s * 0.36 + 0.02, 0.768, 0.42 - 0.24);
      }
      can(b, f, 'enamel', 0, 0.768, 0.3, 0.06, 0.09, [0.8, 0.78, 0.7]);
      bx(b, f, 'flat', 0.02, 0.8, 0.6, 0.24, 0.07, 0.12, [0.32, 0.17, 0.08], { ry: 0.3 });
    },
    { free: true },
  ),
  chair: M(0.42, 0.46, 0.92, (b, f, _r, c) => {
    bx(b, f, 'woodD', 0, 0.45, 0.25, 0.4, 0.035, 0.4, dim(c.wood, 1.15));
    legs(b, f, 0.25, 0.38, 0.38, 0.44, 0.035, c.wood);
    for (const s of [-1, 1]) bx(b, f, 'woodD', s * 0.17, 0.69, 0.07, 0.032, 0.48, 0.032, c.wood, { rx: -0.06 });
    for (const y of [0.88, 0.7]) bx(b, f, 'woodD', 0, y, 0.055, 0.34, 0.07, 0.022, c.wood);
  }),
  stool: M(0.34, 0.34, 0.46, (b, f, _r, c) => {
    bx(b, f, 'woodG', 0, 0.44, 0.17, 0.34, 0.035, 0.34, dim(c.paint, 1.1));
    legs(b, f, 0.17, 0.3, 0.3, 0.43, 0.035, dim(c.paint, 0.9), 'woodG');
  }),
  piano: M(
    1.45,
    0.62,
    1.24,
    (b, f, _r, c) => {
      const W: RGB = dim(c.wood, 0.5);
      bx(b, f, 'woodD', 0, 0.62, 0.17, 1.45, 1.22, 0.34, W);
      bx(b, f, 'woodD', 0, 0.66, 0.46, 1.45, 0.12, 0.3, W);
      bx(b, f, 'enamel', 0, 0.725, 0.49, 1.24, 0.02, 0.16, WHITE, { skip: 'kb' });
      for (let i = 0; i < 25; i++)
        if (i % 7 !== 2 && i % 7 !== 6) bx(b, f, 'enamel', -0.6 + i * 0.05, 0.742, 0.455, 0.022, 0.02, 0.09, DARK, { skip: 'kb' });
      for (const s of [-1, 1]) bx(b, f, 'woodD', s * 0.68, 0.3, 0.54, 0.07, 0.6, 0.08, W);
      bx(b, f, 'flat', 0.05, 0.94, 0.37, 0.42, 0.28, 0.012, PAPER, { rx: -0.18 });
      for (let i = 0; i < 4; i++)
        bx(b, f, 'flat', 0.05, 0.85 + i * 0.06, 0.385 - i * 0.011, 0.36, 0.006, 0.004, DARK, { rx: -0.18, skip: 'ktblr' });
      cloth(b, f, -0.3, 1.23, 0.17, 0.5, 0.3, 'lace', 0.08);
      b.sign(f, 'p3', 'photo', -0.35, 1.36, 0.16, 0.17, 0.22);
    },
    { tall: true },
  ),
  /** Bajan auf einem Stuhl */
  bayan: M(0.5, 0.5, 0.95, (b, f, r, c) => {
    HOME.chair.make(b, f, r, c);
    bx(b, f, 'enamel', -0.13, 0.62, 0.27, 0.1, 0.3, 0.22, [0.4, 0.06, 0.06]);
    bx(b, f, 'enamel', 0.13, 0.62, 0.27, 0.1, 0.3, 0.22, [0.4, 0.06, 0.06]);
    for (let i = 0; i < 6; i++)
      bx(b, f, 'cloth', -0.065 + i * 0.026, 0.62, 0.27, 0.014, 0.28, 0.2, i % 2 ? [0.9, 0.2, 0.15] : [0.2, 0.18, 0.16]);
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 3; k++) bx(b, f, 'enamel', 0.185, 0.53 + i * 0.05, 0.21 + k * 0.05, 0.012, 0.02, 0.02, WHITE);
  }),
  /** Notenstaender mit Geige */
  musicStand: M(0.55, 0.5, 1.25, (b, f) => {
    for (let i = 0; i < 3; i++)
      b.tube(
        f,
        'metal',
        [
          [0, 0.3, 0.25],
          [Math.sin(i * 2.1) * 0.22, 0.01, 0.25 + Math.cos(i * 2.1) * 0.22],
        ],
        0.008,
        4,
        IRON,
      );
    can(b, f, 'metal', 0, 0.25, 0.25, 0.01, 0.75, IRON, 5);
    bx(b, f, 'metal', 0, 1.06, 0.25, 0.46, 0.3, 0.01, IRON, { rx: -0.3 });
    bx(b, f, 'flat', 0, 1.07, 0.262, 0.4, 0.27, 0.006, PAPER, { rx: -0.3 });
  }),
  /** Schreibtisch mit drei Schubladen */
  desk: M(
    1.3,
    0.66,
    0.78,
    (b, f, r, c) => {
      bx(b, f, 'woodD', 0, 0.75, 0.33, 1.3, 0.04, 0.66, c.wood);
      bx(b, f, 'cloth', -0.1, 0.773, 0.35, 0.7, 0.006, 0.44, [0.24, 0.42, 0.3], { skip: 'b' });
      shell(b, f, 0.42, 0.02, 0.42, 0.71, 0.6, c.wood);
      for (const z of [0.06, 0.58]) bx(b, f, 'woodD', -0.61, 0.36, z, 0.05, 0.73, 0.05, c.wood);
      HOME.deskLamp.make(b, f.sub(-0.45, 0.77, 0.12), r, c);
      bx(b, f, 'flat', 0.05, 0.782, 0.38, 0.22, 0.01, 0.3, PAPER, { ry: 0.12 });
      can(b, f, 'enamel', 0.46, 0.77, 0.16, 0.035, 0.1, [0.14, 0.14, 0.16]);
      for (let i = 0; i < 3; i++) rod(b, f, 'flat', 0.46 + i * 0.01, 0.89, 0.16, 0.004, 0.004, 0.15, 4, [0.6, 0.3, 0.1], 0.1 * i);
      return [0, 1, 2].map((i) => drawer(0.42, 0.62 - i * 0.22, 0.595, 0.36, 0.2, 0.4, dim(c.wood, 1.2)));
    },
    { search: ['desk', 0.66] },
  ),
  typewriter: M(0.4, 0.36, 0.24, (b, f) => {
    bx(b, f, 'enamel', 0, 0.06, 0.18, 0.38, 0.12, 0.32, [0.14, 0.2, 0.18]);
    rod(b, f, 'metal', 0, 0.17, 0.08, 0.028, 0.028, 0.42, 7, DARK, 0, Math.PI / 2);
    bx(b, f, 'flat', 0, 0.26, 0.07, 0.22, 0.18, 0.004, PAPER, { rx: -0.15 });
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 9; i++)
        bx(b, f, 'enamel', -0.14 + i * 0.035, 0.115 - j * 0.012, 0.22 + j * 0.036, 0.022, 0.014, 0.022, [0.6, 0.58, 0.5], { skip: 'b' });
  }),
  globe: M(0.34, 0.34, 0.5, (b, f) => {
    can(b, f, 'woodD', 0, 0, 0.17, 0.1, 0.03, [0.4, 0.26, 0.16]);
    can(b, f, 'metal', 0, 0.03, 0.17, 0.01, 0.12, BRASS, 5);
    b.lathe(
      f,
      'enamel',
      0,
      0.17,
      [
        [0.001, -0.14],
        [0.1, -0.1],
        [0.14, 0],
        [0.1, 0.1],
        [0.001, 0.14],
      ],
      9,
      [0.16, 0.34, 0.48],
      0,
      6.2832,
      0.29,
    );
    for (const [a, y, s] of [
      [0.4, 0.05, 0.1],
      [2, 0, 0.12],
      [4.2, -0.04, 0.08],
    ])
      bx(b, f, 'enamel', Math.sin(a) * 0.125, 0.29 + y, 0.17 + Math.cos(a) * 0.125, s, s * 0.7, 0.03, [0.45, 0.4, 0.18], { ry: a });
  }),
  chess: M(0.6, 0.6, 0.62, (b, f, r, c) => {
    bx(b, f, 'woodD', 0, 0.5, 0.3, 0.56, 0.04, 0.56, c.wood);
    can(b, f, 'woodD', 0, 0, 0.3, 0.04, 0.5, c.wood, 7);
    can(b, f, 'woodD', 0, 0, 0.3, 0.2, 0.03, c.wood, 9);
    for (let i = 0; i < 8; i++)
      for (let k = 0; k < 8; k++)
        if ((i + k) % 2) sheet(b, f, 'flat', -0.21 + i * 0.06, 0.523, 0.09 + k * 0.06, 0.06, 0.06, [0.1, 0.07, 0.05]);
    for (let i = 0; i < 11; i++)
      can(
        b,
        f,
        'enamel',
        -0.21 + Math.floor(r() * 8) * 0.06,
        0.523,
        0.09 + Math.floor(r() * 8) * 0.06,
        0.014,
        0.05 + r() * 0.04,
        i % 2 ? CREAM : DARK,
        5,
      );
  }),
  /** Sammlung: Orden, Muenzen und Schmetterlinge unter Glas */
  collection: M(
    1.3,
    0.05,
    0.95,
    (b, f, r) => {
      for (const [x, y] of [
        [-0.33, 0.24],
        [0.33, 0.24],
        [-0.33, -0.24],
        [0.33, -0.24],
      ]) {
        bx(b, f, 'woodD', x, y, 0.02, 0.6, 0.42, 0.036, [0.42, 0.3, 0.2], { skip: 'k' });
        bx(b, f, 'cloth', x, y, 0.04, 0.52, 0.34, 0.004, x * y > 0 ? [0.5, 0.08, 0.08] : [1.3, 1.25, 1.05], { skip: 'k' });
        for (let i = 0; i < 4; i++)
          for (let k = 0; k < 2; k++) {
            const u = x - 0.19 + i * 0.125,
              v = y - 0.08 + k * 0.16;
            if (x * y > 0) rod(b, f, 'gold', u, v, 0.045, 0.026, 0.026, 0.008, 7, k ? BRASS : [0.6, 0.6, 0.58], Math.PI / 2);
            else
              for (const s of [-1, 1])
                bx(b, f, 'flat', u + s * 0.026, v, 0.046, 0.042, 0.055, 0.003, [0.3 + r() * 0.5, 0.2 + r() * 0.4, 0.1 + r() * 0.5], {
                  rz: s * 0.4,
                  skip: 'ktblr',
                });
          }
      }
    },
    { hang: 1.6 },
  ),
  /** Schaukasten mit Samowaren und Porzellan */
  showcase: M(1.1, 0.5, 0.98, (b, f, r, c) => {
    legs(b, f, 0.25, 1.06, 0.46, 0.62, 0.05, c.wood);
    bx(b, f, 'woodD', 0, 0.66, 0.25, 1.1, 0.08, 0.5, c.wood);
    bx(b, f, 'cloth', 0, 0.702, 0.25, 1.02, 0.004, 0.42, [0.2, 0.3, 0.5]);
    bx(b, f, 'glass', 0, 0.84, 0.25, 1.06, 0.28, 0.46, [0.8, 0.9, 0.95], { skip: 'b' });
    for (let i = 0; i < 7; i++) {
      const x = -0.42 + i * 0.14;
      b.lathe(
        f,
        i % 3 ? 'enamel' : 'gold',
        x,
        0.25 + (i % 2) * 0.1 - 0.05,
        [
          [0.03, 0],
          [0.045, 0.05],
          [0.02, 0.1],
          [0.03, 0.14],
        ],
        7,
        i % 3 ? [0.3 + r() * 0.5, 0.3, 0.5 + r() * 0.3] : BRASS,
        0,
        6.2832,
        0.705,
      );
    }
  }),
  /** Kleine Bueste auf einem Sockel */
  bust: M(0.4, 0.4, 1.5, (b, f, _r, c) => {
    bx(b, f, 'woodD', 0, 0.5, 0.2, 0.32, 1.0, 0.32, dim(c.wood, 0.8));
    bx(b, f, 'cloth', 0, 1.004, 0.2, 0.36, 0.01, 0.36, [0.8, 0.12, 0.1]);
    b.prop('marble_bust_01', f, 0, 1.01, 0.2, 0, { s: 0.75, tint: [0.7, 0.68, 0.62] });
  }),
  /** Spulentonbandgeraet mit Kopfhoerern */
  recorder: M(0.7, 0.45, 0.95, (b, f, _r, c) => {
    bx(b, f, 'woodD', 0, 0.6, 0.22, 0.7, 0.035, 0.45, c.wood);
    legs(b, f, 0.22, 0.64, 0.4, 0.58, 0.04, c.wood);
    bx(b, f, 'enamel', 0, 0.7, 0.2, 0.46, 0.17, 0.34, [0.3, 0.32, 0.3]);
    for (const s of [-1, 1]) {
      can(b, f, 'chrome', s * 0.115, 0.79, 0.16, 0.095, 0.012, [0.5, 0.5, 0.48], 10);
      can(b, f, 'enamel', s * 0.115, 0.802, 0.16, 0.06, 0.006, [0.25, 0.12, 0.06], 9);
    }
    bx(b, f, 'glow', 0.12, 0.74, 0.372, 0.09, 0.03, 0.004, [0.3, 0.5, 0.14]);
    b.tube(
      f,
      'flat',
      [
        [-0.24, 0.63, 0.34],
        [-0.3, 0.72, 0.36],
        [-0.2, 0.76, 0.38],
        [-0.12, 0.64, 0.4],
      ],
      0.012,
      5,
      DARK,
    );
    for (const x of [-0.27, -0.13]) rod(b, f, 'flat', x, 0.65, 0.37, 0.035, 0.035, 0.03, 8, DARK, 1.2);
  }),
  /** Funktisch der Miliz: Sendeempfaenger und Karte */
  radioTable: M(1.1, 0.6, 1.1, (b, f, r, c) => {
    bx(b, f, 'woodD', 0, 0.74, 0.3, 1.1, 0.04, 0.6, c.wood);
    legs(b, f, 0.3, 1.02, 0.52, 0.72, 0.05, c.wood);
    b.prop('vintage_radio_transceiver', f, -0.22, 0.76, 0.26, 0.1, { s: 0.85 });
    bx(b, f, 'flat', 0.27, 0.764, 0.32, 0.42, 0.005, 0.34, [0.7, 0.68, 0.52], { ry: -0.15 });
    bx(b, f, 'enamel', 0.42, 0.79, 0.14, 0.12, 0.05, 0.16, DARK);
    b.spot('radio', f, 0, 1, 0.4);
    void r;
  }),
  /** Milizuniform auf dem Buegel, Muetze darueber */
  uniform: M(
    0.62,
    0.2,
    1.5,
    (b, f) => {
      const U: RGB = [0.34, 0.4, 0.5];
      bx(b, f, 'metal', 0, 0.52, 0.1, 0.05, 0.05, 0.16, IRON);
      bx(b, f, 'cloth', 0, 0.02, 0.1, 0.48, 0.86, 0.12, U);
      for (const s of [-1, 1]) bx(b, f, 'cloth', s * 0.28, 0.06, 0.1, 0.13, 0.72, 0.11, dim(U, 0.92), { rz: s * 0.1 });
      bx(b, f, 'cloth', 0, -0.62, 0.09, 0.34, 0.6, 0.08, dim(U, 0.8));
      for (let i = 0; i < 4; i++) bx(b, f, 'gold', 0.02, 0.28 - i * 0.16, 0.164, 0.025, 0.025, 0.008, BRASS);
      for (const s of [-1, 1]) bx(b, f, 'cloth', s * 0.18, 0.44, 0.11, 0.12, 0.02, 0.09, [0.6, 0.06, 0.06]);
      can(b, f, 'cloth', 0, 0.62, 0.13, 0.13, 0.06, U, 10);
      can(b, f, 'cloth', 0, 0.6, 0.13, 0.105, 0.03, [0.7, 0.08, 0.08], 10);
      bx(b, f, 'enamel', 0, 0.6, 0.25, 0.17, 0.012, 0.07, DARK, { rx: 0.35 });
    },
    { hang: 1.15, tall: true },
  ),
  /** Stehende Kamera, auf das Fenster gerichtet */
  camera: M(0.6, 0.6, 1.4, (b, f) => {
    for (let i = 0; i < 3; i++)
      b.tube(
        f,
        'woodG',
        [
          [0, 1.1, 0.3],
          [Math.sin(i * 2.1) * 0.26, 0.01, 0.3 + Math.cos(i * 2.1) * 0.26],
        ],
        0.014,
        4,
        [0.6, 0.46, 0.3],
      );
    bx(b, f, 'enamel', 0, 1.2, 0.3, 0.17, 0.12, 0.09, DARK);
    rod(b, f, 'metal', 0, 1.2, 0.18, 0.05, 0.05, 0.24, 9, [0.12, 0.12, 0.13], Math.PI / 2);
  }),
  /** Pinnwand mit Fotos und Faeden */
  pinboard: M(
    1.4,
    0.04,
    1.0,
    (b, f, r, c) => {
      bx(b, f, 'cloth', 0, 0, 0.014, 1.4, 1.0, 0.026, [0.95, 0.72, 0.45], { skip: 'k' });
      const P: [number, number][] = [
        [-0.5, 0.26],
        [-0.1, 0.3],
        [0.42, 0.24],
        [-0.42, -0.2],
        [0.06, -0.12],
        [0.48, -0.24],
      ];
      P.forEach(([x, y], i) => {
        b.sign(
          f,
          i === 4 ? 's0' : i === 1 && c.k > 0.5 ? 'm0' : 'p' + ((i * 2 + Math.floor(r() * 3)) % 6),
          'photo',
          x,
          y,
          0.032,
          0.2,
          0.26,
        );
        bx(b, f, 'enamel', x, y + 0.12, 0.036, 0.018, 0.018, 0.012, [0.8, 0.1, 0.08]);
      });
      for (const i of [0, 1, 2, 3, 5])
        b.tube(
          f,
          'flat',
          [
            [P[i][0], P[i][1] + 0.12, 0.044],
            [P[4][0], P[4][1] + 0.12, 0.044],
          ],
          0.003,
          3,
          [0.7, 0.05, 0.04],
        );
    },
    { hang: 1.6 },
  ),
  fileCabinet: M(
    0.5,
    0.6,
    1.35,
    (b, f) => {
      shell(b, f, 0, 0, 0.5, 1.35, 0.58, [0.55, 0.6, 0.52], 'mpaint');
      return [0, 1, 2, 3].map((i) => drawer(0, 1.16 - i * 0.325, 0.575, 0.44, 0.3, 0.4, [0.62, 0.68, 0.58], { mat: 'mpaint', to: 0.3 }));
    },
    { tall: true, search: ['desk', 1.0] },
  ),
  // ------------------------------------------------------------------ Kueche
  /** Kuechenschrank: Schubladen oben, Tueren unten, Haengeschrank darueber */
  kitchen: M(
    1.3,
    0.52,
    2.1,
    (b, f, r, c) => {
      const P = c.paint;
      shell(b, f, 0, 0.06, 1.3, 0.8, 0.5, P, 'woodG');
      bx(b, f, 'woodG', 0, 0.88, 0.26, 1.34, 0.04, 0.54, [0.9, 0.86, 0.76]);
      // Haengeschrank mit Glastueren
      const q = f.sub(0, 1.4, 0);
      shell(b, q, 0, 0, 1.3, 0.68, 0.3, P, 'woodG');
      bx(b, q, 'woodG', 0, 0.34, 0.15, 1.24, 0.02, 0.28, P);
      for (const s of [-1, 0, 1]) bx(b, q, 'woodG', s * 0.425, 0.34, 0.31, 0.4, 0.62, 0.02, dim(P, 1.1), { skip: 'k' });
      for (const s of [-0.62, -0.23, 0.23, 0.62]) knob(b, q, s * 0.92, 0.12, 0.325);
      bx(b, f, 'woodG', -0.35, 0.92, 0.36, 0.3, 0.025, 0.2, [1.2, 0.9, 0.6], { ry: 0.14 });
      bx(b, f, 'chrome', -0.3, 0.94, 0.36, 0.22, 0.006, 0.03, [0.6, 0.6, 0.58], { ry: 0.5 });
      // Brotkasten
      bx(b, f, 'woodG', 0.36, 1.0, 0.2, 0.4, 0.2, 0.26, [1.05, 0.72, 0.4]);
      bx(b, f, 'flat', 0.36, 1.0, 0.332, 0.36, 0.012, 0.004, DARK);
      for (let i = 0; i < 3; i++)
        can(b, f, 'enamel', -0.08 + i * 0.09, 0.9, 0.14, 0.036, 0.1, ([RED, [0.85, 0.8, 0.7], [0.2, 0.34, 0.5]] as RGB[])[i], 7);
      void r;
      return [
        ...[-0.43, 0, 0.43].map((x) => drawer(x, 0.75, 0.5, 0.4, 0.16, 0.34, dim(P, 1.15), { mat: 'woodG' as Mat })),
        ...(
          [
            [-0.43, -1],
            [0, 1],
            [0.43, 1],
          ] as [number, 1 | -1][]
        ).map(([x, s]) => door(x, 0.37, 0.5, 0.4, 0.56, dim(P, 1.15), s, { mat: 'woodG' })),
      ];
    },
    { tall: true, search: ['kitchen', 0.75] },
  ),
  /** Gasherd mit Toepfen und Wasserkessel */
  stove: M(0.6, 0.6, 1.1, (b, f, r) => {
    bx(b, f, 'enamel', 0, 0.44, 0.3, 0.58, 0.82, 0.56, [0.8, 0.8, 0.76]);
    bx(b, f, 'enamel', 0, 0.4, 0.585, 0.46, 0.4, 0.012, [0.86, 0.86, 0.82]);
    bx(b, f, 'flat', 0, 0.46, 0.593, 0.3, 0.16, 0.004, DARK);
    bx(b, f, 'chrome', 0, 0.62, 0.61, 0.4, 0.025, 0.03, GREY);
    for (let i = 0; i < 5; i++) rod(b, f, 'enamel', -0.2 + i * 0.1, 0.78, 0.59, 0.022, 0.022, 0.03, 7, DARK, Math.PI / 2);
    bx(b, f, 'metal', 0, 0.862, 0.3, 0.54, 0.02, 0.5, IRON);
    bx(b, f, 'enamel', 0, 1.0, 0.02, 0.58, 0.28, 0.02, [0.8, 0.8, 0.76]);
    // Emailletopf und Kessel
    can(b, f, 'enamel', -0.14, 0.875, 0.18, 0.11, 0.15, r() < 0.5 ? [0.16, 0.3, 0.42] : [0.7, 0.66, 0.5], 10);
    can(b, f, 'enamel', -0.14, 1.025, 0.18, 0.115, 0.02, [0.1, 0.1, 0.12], 10);
    b.lathe(
      f,
      'enamel',
      0.14,
      0.38,
      [
        [0.1, 0],
        [0.11, 0.08],
        [0.06, 0.15],
        [0.02, 0.17],
      ],
      9,
      [0.5, 0.1, 0.08],
      0,
      6.2832,
      0.875,
    );
    b.tube(
      f,
      'enamel',
      [
        [0.22, 0.93, 0.38],
        [0.3, 1.02, 0.38],
      ],
      0.016,
      5,
      [0.5, 0.1, 0.08],
    );
    b.tube(
      f,
      'metal',
      [
        [0.06, 1.0, 0.38],
        [0.14, 1.12, 0.38],
        [0.22, 1.0, 0.38],
      ],
      0.008,
      4,
      IRON,
    );
    // Gasrohr
    b.tube(
      f,
      'enamel',
      [
        [0.36, 0, 0.05],
        [0.36, 0.7, 0.05],
        [0.26, 0.7, 0.05],
      ],
      0.016,
      5,
      [0.7, 0.62, 0.3],
    );
  }),
  /** Alter Kuehlschrank mit gerundeter Front */
  fridge: M(
    0.62,
    0.6,
    1.45,
    (b, f, r) => {
      const C: RGB = [0.8, 0.8, 0.76];
      shell(b, f, 0, 0.05, 0.6, 1.36, 0.5, C, 'enamel');
      bx(b, f, 'enamel', 0, 0.03, 0.26, 0.54, 0.06, 0.44, DARK);
      for (const y of [0.5, 0.85]) bx(b, f, 'chrome', 0, y, 0.25, 0.54, 0.01, 0.44, GREY);
      jar(b, f, -0.15, 0.51, 0.3, [0.22, 0.32, 0.12], 0.22);
      jar(b, f, 0.08, 0.51, 0.26, [0.5, 0.14, 0.08], 0.2);
      can(b, f, 'enamel', 0.05, 0.86, 0.28, 0.1, 0.1, [0.6, 0.62, 0.6]);
      bx(b, f, 'enamel', 0, 1.35, 0.3, 0.3, 0.03, 0.02, C);
      cloth(b, f, 0, 1.415, 0.27, 0.42, 0.36, 'lace', 0.05);
      if (r() < 0.7) can(b, f, 'enamel', 0.1, 1.42, 0.25, 0.08, 0.14, [0.7, 0.4, 0.2]);
      return [door(0, 0.76, 0.52, 0.58, 1.28, [0.86, 0.86, 0.82], -1, { mat: 'enamel', d: 0.07 })];
    },
    { tall: true, search: ['fridge', 0.95] },
  ),
  /** Spuele mit Tropfbrett und Geschirrtuch */
  sink: M(0.95, 0.52, 1.25, (b, f, r, c) => {
    bx(b, f, 'woodG', 0, 0.4, 0.25, 0.92, 0.78, 0.48, c.paint);
    for (const s of [-1, 1]) bx(b, f, 'woodG', s * 0.23, 0.4, 0.495, 0.42, 0.66, 0.015, dim(c.paint, 1.12));
    bx(b, f, 'enamel', 0, 0.82, 0.26, 0.95, 0.05, 0.52, WHITE);
    bx(b, f, 'enamel', -0.2, 0.847, 0.27, 0.42, 0.006, 0.36, [0.3, 0.3, 0.29]);
    b.tube(
      f,
      'chrome',
      [
        [-0.2, 1.05, 0.02],
        [-0.2, 1.1, 0.12],
        [-0.2, 1.0, 0.24],
      ],
      0.014,
      5,
      GREY,
    );
    for (const x of [-0.28, -0.12]) rod(b, f, 'chrome', x, 1.05, 0.05, 0.024, 0.024, 0.04, 6, GREY, Math.PI / 2);
    for (let i = 0; i < 5; i++) rod(b, f, 'enamel', 0.12 + i * 0.05, 0.94, 0.26, 0.09, 0.09, 0.012, 9, WHITE, 0, Math.PI / 2 - 0.2);
    bx(b, f, 'cloth', 0.4, 1.2, 0.02, 0.26, 0.46, 0.02, r() < 0.5 ? [1.4, 1.3, 1.2] : [0.9, 0.5, 0.4]);
    for (const y of [1.06, 1.3]) bx(b, f, 'cloth', 0.4, y, 0.032, 0.262, 0.03, 0.004, [0.7, 0.12, 0.1]);
    b.spot('steam', f, -0.2, 1, 0.3);
  }),
  /** Kuechentisch mit Wachstuch, Teeglaesern und Zuckerdose */
  kTable: M(0.95, 0.68, 0.78, (b, f, r, c) => {
    bx(b, f, 'woodG', 0, 0.73, 0.34, 0.95, 0.04, 0.68, c.paint);
    legs(b, f, 0.34, 0.88, 0.6, 0.72, 0.05, c.paint, 'woodG');
    cloth(b, f, 0, 0.75, 0.34, 0.95, 0.68, 'oil', 0.14);
    glassOf(b, f, -0.2, 0.756, 0.3, c.worn ? 0 : 1);
    if (!c.worn) glassOf(b, f, 0.24, 0.756, 0.42);
    can(b, f, 'enamel', 0.02, 0.756, 0.22, 0.05, 0.08, [0.75, 0.72, 0.66]);
    can(b, f, 'enamel', 0.02, 0.836, 0.22, 0.02, 0.02, [0.5, 0.1, 0.08], 6);
    if (r() < 0.6) bx(b, f, 'flat', -0.26, 0.77, 0.52, 0.22, 0.006, 0.16, PAPER, { ry: 0.5 });
  }),
  samovar: M(0.36, 0.36, 0.56, (b, f) => {
    can(b, f, 'gold', 0, 0, 0.18, 0.1, 0.04, BRASS);
    b.lathe(
      f,
      'gold',
      0,
      0.18,
      [
        [0.05, 0],
        [0.13, 0.1],
        [0.15, 0.24],
        [0.1, 0.34],
        [0.06, 0.38],
        [0.075, 0.44],
      ],
      11,
      [0.8, 0.62, 0.32],
      0,
      6.2832,
      0.04,
    );
    for (const s of [-1, 1]) bx(b, f, 'gold', s * 0.17, 0.3, 0.18, 0.06, 0.04, 0.03, BRASS);
    b.tube(
      f,
      'gold',
      [
        [0, 0.16, 0.3],
        [0, 0.15, 0.37],
        [0, 0.11, 0.38],
      ],
      0.012,
      5,
      BRASS,
    );
    b.lathe(
      f,
      'enamel',
      0,
      0.18,
      [
        [0.05, 0],
        [0.065, 0.05],
        [0.03, 0.1],
      ],
      8,
      WHITE,
      0,
      6.2832,
      0.49,
    );
  }),
  /** Wandbrett mit Einmachglaesern */
  jars: M(
    1.2,
    0.24,
    0.62,
    (b, f, r) => {
      for (const y of [0, 0.32]) {
        bx(b, f, 'woodG', 0, y, 0.12, 1.2, 0.025, 0.24, [0.9, 0.72, 0.5]);
        for (let i = 0; i < 8; i++)
          if (r() < 0.86)
            jar(
              b,
              f,
              -0.52 + i * 0.148,
              y + 0.013,
              0.12,
              (
                [
                  [0.2, 0.32, 0.1],
                  [0.52, 0.12, 0.07],
                  [0.6, 0.36, 0.1],
                  [0.3, 0.08, 0.18],
                  [0.62, 0.56, 0.4],
                ] as RGB[]
              )[Math.floor(r() * 5)],
              0.17 + r() * 0.07,
            );
      }
      for (const s of [-1, 1]) bx(b, f, 'metal', s * 0.5, -0.06, 0.06, 0.02, 0.12, 0.12, IRON);
    },
    { hang: 1.45 },
  ),
  /** Kartoffelsack und Eimer */
  sacks: M(0.8, 0.45, 0.6, (b, f, r) => {
    b.lathe(
      f,
      'cloth',
      -0.18,
      0.22,
      [
        [0.18, 0],
        [0.22, 0.2],
        [0.17, 0.42],
        [0.08, 0.5],
      ],
      8,
      [0.95, 0.78, 0.52],
      0,
      6.2832,
      0,
    );
    for (let i = 0; i < 5; i++)
      b.lathe(
        f,
        'flat',
        0.06 + r() * 0.18,
        0.12 + r() * 0.3,
        [
          [0.001, 0],
          [0.04, 0.02],
          [0.04, 0.045],
          [0.001, 0.065],
        ],
        5,
        [0.36, 0.26, 0.15],
        0,
        6.2832,
        0,
      );
    b.lathe(
      f,
      'metal',
      0.27,
      0.2,
      [
        [0.1, 0],
        [0.14, 0.26],
      ],
      9,
      [0.55, 0.56, 0.56],
      0,
      6.2832,
      0,
    );
  }),
  /** Runde Waschmaschine «Рига» mit Wringer */
  washer: M(0.52, 0.52, 0.95, (b, f) => {
    can(b, f, 'enamel', 0, 0.12, 0.26, 0.24, 0.62, [0.72, 0.78, 0.74], 12);
    for (let i = 0; i < 3; i++) can(b, f, 'metal', Math.sin(i * 2.1) * 0.17, 0, 0.26 + Math.cos(i * 2.1) * 0.17, 0.018, 0.12, IRON, 5);
    can(b, f, 'chrome', 0, 0.74, 0.26, 0.2, 0.03, GREY, 12);
    for (const y of [0.84, 0.9]) rod(b, f, 'cloth', 0, y, 0.12, 0.03, 0.03, 0.36, 7, [1.3, 1.28, 1.2], 0, Math.PI / 2);
  }),
  // ------------------------------------------------------------------ Schlafzimmer
  /** Metallbett mit gemusterter Decke und Kissenberg */
  ironBed: M(
    0.98,
    2.05,
    1.05,
    (b, f, r, c) => {
      for (const [z, h] of [
        [0.04, 1.05],
        [2.0, 0.8],
      ]) {
        for (const s of [-1, 1]) {
          can(b, f, 'chrome', s * 0.45, 0, z, 0.02, h, GREY, 6);
          b.lathe(
            f,
            'gold',
            s * 0.45,
            z,
            [
              [0.001, 0],
              [0.032, 0.025],
              [0.001, 0.06],
            ],
            6,
            BRASS,
            0,
            6.2832,
            h,
          );
        }
        for (const y of [h - 0.04, 0.5]) bx(b, f, 'chrome', 0, y, z, 0.9, 0.024, 0.024, GREY);
        for (let i = -2; i <= 2; i++) bx(b, f, 'chrome', i * 0.15, (h + 0.46) / 2, z, 0.014, h - 0.54, 0.014, GREY);
      }
      bx(b, f, 'cloth', 0, 0.4, 1.02, 0.9, 0.22, 1.92, [1.2, 1.15, 1.0]);
      if (c.worn) {
        bx(b, f, 'cloth', 0.1, 0.53, 1.3, 0.7, 0.05, 0.9, [0.5, 0.46, 0.4], { ry: 0.3 });
        return [{ how: 'lid', x: 0, y: 0.45, z: 1.02, w: 0.9, h: 0.16, d: 1.9, mat: 'cloth', tint: [1, 0.94, 0.8], to: 0.5 }];
      }
      sheet(b, f, 'quilt', 0, 0.525, 1.15, 0.96, 1.66, [1, 1, 1], 2, 3);
      for (const s of [-1, 1])
        b.quad(
          f,
          'quilt',
          [s * 0.48, 0.2, 1.15 + s * 0.83],
          [s * 0.48, 0.2, 1.15 - s * 0.83],
          [s * 0.48, 0.525, 1.15 - s * 0.83],
          [s * 0.48, 0.525, 1.15 + s * 0.83],
          { uv: [0, 0, 3, 0, 3, 0.6, 0, 0.6] },
        );
      bx(b, f, 'cloth', 0, 0.62, 0.3, 0.72, 0.2, 0.42, LINEN);
      bx(b, f, 'cloth', 0, 0.8, 0.27, 0.56, 0.17, 0.34, LINEN);
      cloth(b, f, 0, 0.89, 0.27, 0.5, 0.36, 'lace', 0.12);
      void r;
      return [{ how: 'lid', x: 0, y: 0.31, z: 1.02, w: 0.88, h: 0.05, d: 1.88, mat: 'cloth', tint: [1.3, 1.22, 1.05], to: 0.16 }];
    },
    { search: ['bedbox', 0.45] },
  ),
  /** Hoelzernes Ehebett */
  bed: M(
    1.55,
    2.1,
    1.0,
    (b, f, _r, c) => {
      bx(b, f, 'woodD', 0, 0.5, 0.04, 1.55, 1.0, 0.06, c.wood);
      bx(b, f, 'woodD', 0, 0.32, 2.06, 1.55, 0.6, 0.05, c.wood);
      for (const s of [-1, 1]) bx(b, f, 'woodD', s * 0.75, 0.28, 1.05, 0.04, 0.22, 2.0, c.wood);
      bx(b, f, 'cloth', 0, 0.38, 1.05, 1.44, 0.24, 1.94, [1.3, 1.25, 1.1]);
      sheet(b, f, 'quilt', 0, 0.508, 1.3, 1.5, 1.45, [1, 1, 1], 3, 3);
      for (const s of [-1, 1])
        b.quad(
          f,
          'quilt',
          [s * 0.752, 0.28, 1.3 + s * 0.72],
          [s * 0.752, 0.28, 1.3 - s * 0.72],
          [s * 0.752, 0.508, 1.3 - s * 0.72],
          [s * 0.752, 0.508, 1.3 + s * 0.72],
          { uv: [0, 0, 3, 0, 3, 0.45, 0, 0.45] },
        );
      for (const s of [-1, 1]) bx(b, f, 'cloth', s * 0.36, 0.58, 0.34, 0.6, 0.15, 0.42, LINEN, { rx: -0.12 });
      return [drawer(0.35, 0.16, 2.06, 0.62, 0.2, 0.6, dim(c.wood, 1.15), { to: 0.34 })];
    },
    { search: ['bedbox', 0.35] },
  ),
  cot: M(0.66, 1.2, 0.95, (b, f, r, c) => {
    for (const s of [-1, 1]) {
      bx(b, f, 'woodG', s * 0.31, 0.92, 0.6, 0.04, 0.04, 1.2, c.paint);
      for (let i = 0; i < 9; i++) bx(b, f, 'woodG', s * 0.31, 0.65, 0.08 + i * 0.13, 0.018, 0.52, 0.018, c.paint);
    }
    for (const z of [0.02, 1.18]) bx(b, f, 'woodG', 0, 0.62, z, 0.62, 0.62, 0.03, c.paint);
    legs(b, f, 0.6, 0.62, 1.16, 0.4, 0.04, c.paint, 'woodG');
    bx(b, f, 'cloth', 0, 0.42, 0.6, 0.58, 0.1, 1.12, LINEN);
    bx(b, f, 'cloth', 0, 0.49, 0.72, 0.56, 0.05, 0.8, dim(c.accent, 1.5));
    if (r() < 0.8) {
      // Stoffbaer
      b.lathe(
        f,
        'cloth',
        0.08,
        0.26,
        [
          [0.001, 0],
          [0.06, 0.05],
          [0.05, 0.12],
          [0.001, 0.15],
        ],
        6,
        [0.7, 0.46, 0.26],
        0,
        6.2832,
        0.48,
      );
      b.lathe(
        f,
        'cloth',
        0.08,
        0.26,
        [
          [0.001, 0],
          [0.045, 0.04],
          [0.001, 0.09],
        ],
        6,
        [0.7, 0.46, 0.26],
        0,
        6.2832,
        0.61,
      );
    }
  }),
  /** Nachttisch mit Lampe und Brille */
  night: M(
    0.46,
    0.4,
    0.62,
    (b, f, r, c) => {
      shell(b, f, 0, 0.12, 0.46, 0.46, 0.38, c.wood);
      legs(b, f, 0.19, 0.44, 0.34, 0.12, 0.04, c.wood);
      cloth(b, f, 0, 0.582, 0.19, 0.34, 0.3, 'lace', 0.05);
      HOME.deskLamp.make(b, f.sub(-0.08, 0.585, 0), r, c);
      bx(b, f, 'flat', 0.13, 0.598, 0.24, 0.1, 0.02, 0.14, [0.4, 0.16, 0.12], { ry: 0.3 });
      return [drawer(0, 0.46, 0.38, 0.4, 0.16, 0.3, dim(c.wood, 1.2)), door(0, 0.26, 0.38, 0.4, 0.2, dim(c.wood, 1.2), 1)];
    },
    { search: ['night', 0.5] },
  ),
  /** Kleiderschrank zum Durchsuchen */
  wardrobe: M(
    1.15,
    0.58,
    2.05,
    (b, f, r, c) => {
      shell(b, f, 0, 0.08, 1.15, 1.95, 0.56, c.wood);
      legs(b, f, 0.28, 1.1, 0.5, 0.08, 0.06, c.wood);
      bx(b, f, 'metal', 0, 1.78, 0.28, 1.08, 0.025, 0.025, GREY);
      for (let i = 0; i < 6; i++)
        bx(b, f, 'cloth', -0.42 + i * 0.16, 1.24, 0.28, 0.09, 0.96, 0.42, [0.3 + r() * 0.7, 0.25 + r() * 0.5, 0.2 + r() * 0.6], {
          skip: 'b',
        });
      // Koffer auf dem Schrank
      if (r() < 0.6) bx(b, f, 'leather', -0.15, 2.14, 0.3, 0.6, 0.18, 0.38, [0.5, 0.32, 0.2]);
      return ([-1, 1] as const).map((s) => door(s * 0.285, 1.05, 0.565, 0.56, 1.88, dim(c.wood, 1.14), s));
    },
    { tall: true, search: ['wardrobe', 1.2] },
  ),
  /** Kommode mit Haekeldecke und Porzellan */
  dresser: M(
    1.05,
    0.48,
    1.2,
    (b, f, r, c) => {
      shell(b, f, 0, 0.1, 1.05, 0.78, 0.46, c.wood);
      legs(b, f, 0.23, 1.0, 0.42, 0.1, 0.06, c.wood);
      cloth(b, f, 0, 0.885, 0.23, 0.9, 0.4, 'lace', 0.1);
      b.sign(f, 'f' + Math.floor(r() * 6), 'photo', -0.3, 1.0, 0.2, 0.16, 0.2);
      for (let i = 0; i < 5; i++) {
        // Porzellanelefanten in Reihe
        const x = 0.02 + i * 0.09,
          k = 1 - i * 0.13;
        bx(b, f, 'enamel', x, 0.89 + 0.03 * k, 0.22, 0.055 * k, 0.045 * k, 0.03 * k, CREAM);
        bx(b, f, 'enamel', x - 0.036 * k, 0.89 + 0.036 * k, 0.22, 0.03 * k, 0.034 * k, 0.028 * k, CREAM);
      }
      return [0, 1, 2].map((i) => drawer(0, 0.74 - i * 0.24, 0.46, 0.96, 0.21, 0.34, dim(c.wood, 1.18)));
    },
    { search: ['dresser', 0.72] },
  ),
  /** Frisiertisch mit dreiteiligem Spiegel */
  vanity: M(1.0, 0.42, 1.6, (b, f, _r, c) => {
    bx(b, f, 'woodD', 0, 0.6, 0.21, 1.0, 0.04, 0.42, c.wood);
    for (const s of [-1, 1]) bx(b, f, 'woodD', s * 0.36, 0.3, 0.2, 0.24, 0.58, 0.38, c.wood);
    bx(b, f, 'winDark', 0, 1.12, 0.05, 0.46, 0.94, 0.02, [1.6, 1.7, 1.9], { skip: 'k' });
    for (const s of [-1, 1]) bx(b, f, 'winDark', s * 0.36, 1.07, 0.1, 0.24, 0.8, 0.02, [1.6, 1.7, 1.9], { ry: -s * 0.5, skip: 'k' });
    bx(b, f, 'woodD', 0, 1.61, 0.05, 0.5, 0.05, 0.04, c.wood);
    for (let i = 0; i < 4; i++)
      b.lathe(
        f,
        i % 2 ? 'chrome' : 'enamel',
        -0.26 + i * 0.17,
        0.26,
        [
          [0.02, 0],
          [0.028, 0.05],
          [0.008, 0.08],
          [0.014, 0.1],
        ],
        6,
        i % 2 ? [0.8, 0.7, 0.8] : [0.5, 0.2, 0.3],
        0,
        6.2832,
        0.62,
      );
  }),
  /** Ankleidespiegel */
  mirror: M(
    0.5,
    0.06,
    1.5,
    (b, f, _r, c) => {
      bx(b, f, 'woodD', 0, 0, 0.02, 0.52, 1.5, 0.04, c.wood, { skip: 'k' });
      bx(b, f, 'winDark', 0, 0, 0.044, 0.42, 1.38, 0.006, [1.7, 1.8, 2.0], { skip: 'k' });
    },
    { hang: 1.15, tall: true },
  ),
  /** Halb gepackter Koffer */
  suitcase: M(
    0.72,
    0.5,
    0.3,
    (b, f, r) => {
      const C: RGB = [0.62, 0.4, 0.24];
      bx(b, f, 'leather', 0, 0.1, 0.25, 0.7, 0.18, 0.46, C, { skip: 't' });
      bx(b, f, 'cloth', 0, 0.15, 0.25, 0.64, 0.06, 0.4, [0.9, 0.8, 0.66]);
      for (let i = 0; i < 3; i++)
        bx(b, f, 'cloth', -0.2 + i * 0.2, 0.19, 0.24 + r() * 0.05, 0.17, 0.04, 0.3, [0.4 + r() * 0.8, 0.4 + r() * 0.5, 0.4 + r() * 0.7], {
          ry: r() * 0.3 - 0.15,
        });
      for (const s of [-1, 1]) bx(b, f, 'chrome', s * 0.33, 0.1, 0.485, 0.04, 0.04, 0.01, BRASS);
      return [{ how: 'lid', x: 0, y: 0.21, z: 0.25, w: 0.7, h: 0.05, d: 0.46, mat: 'leather', tint: C, to: 1.75 }];
    },
    { search: ['case', 0.25] },
  ),
  /** Holztruhe mit Eisenband */
  chest: M(
    1.0,
    0.52,
    0.56,
    (b, f) => {
      bx(b, f, 'woodG', 0, 0.22, 0.26, 0.98, 0.42, 0.5, [0.72, 0.5, 0.34], { skip: 't' });
      bx(b, f, 'cloth', 0, 0.4, 0.26, 0.92, 0.02, 0.44, [0.4, 0.3, 0.24]);
      for (const x of [-0.36, 0.36]) bx(b, f, 'metal', x, 0.22, 0.512, 0.05, 0.42, 0.01, IRON);
      return [{ how: 'lid', x: 0, y: 0.48, z: 0.26, w: 1.0, h: 0.09, d: 0.52, mat: 'woodG', tint: [0.78, 0.55, 0.38], to: 1.25 }];
    },
    { search: ['bedbox', 0.45] },
  ),
  /** Naehmaschine auf gusseisernem Gestell */
  sewing: M(0.9, 0.44, 1.05, (b, f, _r, c) => {
    bx(b, f, 'woodD', 0, 0.74, 0.22, 0.9, 0.035, 0.44, c.wood);
    for (const s of [-1, 1]) {
      bx(b, f, 'metal', s * 0.36, 0.37, 0.08, 0.03, 0.72, 0.03, IRON, { rx: 0.14 });
      bx(b, f, 'metal', s * 0.36, 0.37, 0.36, 0.03, 0.72, 0.03, IRON, { rx: -0.14 });
    }
    rod(b, f, 'metal', 0.3, 0.36, 0.22, 0.15, 0.15, 0.02, 12, IRON, 0, Math.PI / 2);
    bx(b, f, 'metal', 0, 0.12, 0.22, 0.34, 0.02, 0.24, IRON);
    bx(b, f, 'enamel', 0, 0.78, 0.2, 0.42, 0.04, 0.16, DARK);
    bx(b, f, 'enamel', 0.16, 0.9, 0.2, 0.07, 0.22, 0.08, DARK);
    bx(b, f, 'enamel', 0, 0.99, 0.2, 0.36, 0.07, 0.08, DARK);
    bx(b, f, 'enamel', -0.16, 0.9, 0.2, 0.05, 0.18, 0.06, DARK);
    bx(b, f, 'gold', 0, 0.99, 0.242, 0.2, 0.025, 0.003, BRASS);
    bx(b, f, 'cloth', -0.2, 0.765, 0.28, 0.4, 0.02, 0.3, [0.9, 0.5, 0.5], { ry: 0.2 });
  }),
  /** Kleider ueber einem Stuhl */
  clothes: M(0.5, 0.5, 0.98, (b, f, r, c) => {
    HOME.chair.make(b, f, r, c);
    bx(b, f, 'cloth', 0, 0.74, 0.08, 0.46, 0.44, 0.09, [0.4, 0.44, 0.6], { rx: -0.08 });
    bx(b, f, 'cloth', 0.06, 0.49, 0.28, 0.4, 0.05, 0.34, [0.9, 0.86, 0.78], { ry: 0.24 });
    bx(b, f, 'cloth', -0.14, 0.4, 0.42, 0.12, 0.26, 0.03, [0.9, 0.86, 0.78]);
  }),
  /** Briefbuendel */
  letters: M(0.3, 0.24, 0.1, (b, f, r) => {
    for (let i = 0; i < 4; i++)
      bx(b, f, 'flat', r() * 0.02, 0.008 + i * 0.012, 0.12, 0.2, 0.01, 0.13, dim(PAPER, 0.85 + r() * 0.3), { ry: r() * 0.2 });
    bx(b, f, 'cloth', 0, 0.03, 0.12, 0.02, 0.055, 0.136, [0.7, 0.1, 0.1]);
  }),
  // ------------------------------------------------------------------ Flur
  /** Garderobe mit Wintermaenteln, Hut und Schal */
  coatRack: M(
    1.1,
    0.34,
    1.95,
    (b, f, r, c) => {
      bx(b, f, 'woodD', 0, 1.35, 0.015, 1.1, 1.0, 0.025, dim(c.wood, 0.9), { skip: 'k' });
      bx(b, f, 'woodD', 0, 1.88, 0.14, 1.1, 0.03, 0.28, c.wood);
      for (let i = 0; i < 5; i++) bx(b, f, 'chrome', -0.42 + i * 0.21, 1.66, 0.05, 0.02, 0.02, 0.07, GREY);
      for (let i = 0; i < 3; i++) {
        const C: RGB = (
            [
              [0.36, 0.32, 0.28],
              [0.3, 0.36, 0.5],
              [0.5, 0.34, 0.24],
              [0.22, 0.24, 0.24],
            ] as RGB[]
          )[Math.floor(r() * 4)],
          x = -0.42 + i * 0.21 + (i > 1 ? 0.2 : 0);
        bx(b, f, 'cloth', x, 1.14, 0.13, 0.3, 0.98, 0.16, C);
        bx(b, f, 'cloth', x, 1.6, 0.13, 0.2, 0.1, 0.17, [0.5, 0.42, 0.34]);
      }
      can(b, f, 'cloth', -0.3, 1.895, 0.15, 0.12, 0.09, [0.3, 0.26, 0.22], 9);
      bx(b, f, 'cloth', 0.3, 1.94, 0.15, 0.3, 0.08, 0.2, dim(c.accent, 1.2));
      return [door(0.19, 1.0, 0.225, 0.28, 0.74, [0.34, 0.34, 0.42], 1, { mat: 'cloth', d: 0.03, to: 0.75 })];
    },
    { tall: true, search: ['coats', 1.2] },
  ),
  /** Schuhregal mit Hausschuhen und Filzstiefeln */
  shoes: M(0.8, 0.32, 0.5, (b, f, r, c) => {
    for (const y of [0.1, 0.32]) bx(b, f, 'woodG', 0, y, 0.16, 0.8, 0.02, 0.3, c.paint);
    for (const s of [-1, 1]) bx(b, f, 'woodG', s * 0.39, 0.2, 0.16, 0.025, 0.4, 0.3, c.paint);
    for (let i = 0; i < 4; i++) {
      const C: RGB = (
          [
            [0.12, 0.1, 0.09],
            [0.3, 0.18, 0.1],
            [0.5, 0.12, 0.12],
            [0.25, 0.3, 0.4],
          ] as RGB[]
        )[Math.floor(r() * 4)],
        y = i < 2 ? 0.11 : 0.33,
        x = i % 2 ? 0.18 : -0.2;
      for (const s of [-1, 1]) bx(b, f, 'leather', x + s * 0.05, y + 0.035, 0.17, 0.08, 0.07, 0.24, C);
    }
  }),
  umbrella: M(0.28, 0.28, 0.85, (b, f) => {
    b.lathe(
      f,
      'metal',
      0,
      0.14,
      [
        [0.1, 0],
        [0.11, 0.42],
      ],
      8,
      [0.3, 0.4, 0.36],
      0,
      6.2832,
      0,
    );
    rod(b, f, 'cloth', 0.02, 0.45, 0.14, 0.03, 0.014, 0.7, 6, DARK, 0.1, 0.06);
    rod(b, f, 'woodD', -0.03, 0.45, 0.13, 0.014, 0.014, 0.85, 5, [0.5, 0.32, 0.2], 0.06, -0.08);
  }),
  /** Waehlscheibentelefon auf einem Brett */
  phone: M(
    0.4,
    0.26,
    0.4,
    (b, f, r) => {
      bx(b, f, 'woodD', 0, 0, 0.13, 0.4, 0.03, 0.26, [0.5, 0.36, 0.25]);
      const C: RGB = r() < 0.5 ? [0.05, 0.05, 0.055] : [0.45, 0.08, 0.07];
      bx(b, f, 'enamel', 0, 0.06, 0.13, 0.2, 0.08, 0.17, C);
      rod(b, f, 'chrome', 0, 0.1, 0.16, 0.055, 0.055, 0.02, 11, WHITE, 0.4);
      rod(b, f, 'enamel', 0, 0.112, 0.165, 0.03, 0.03, 0.02, 9, C, 0.4);
      bx(b, f, 'enamel', 0, 0.135, 0.09, 0.24, 0.035, 0.045, C);
      for (const s of [-1, 1]) bx(b, f, 'enamel', s * 0.1, 0.12, 0.09, 0.05, 0.05, 0.055, C);
      b.tube(
        f,
        'flat',
        [
          [-0.1, 0.05, 0.1],
          [-0.17, -0.12, 0.06],
          [-0.12, -0.3, 0.02],
        ],
        0.007,
        4,
        DARK,
      );
      bx(b, f, 'flat', 0.15, 0.02, 0.17, 0.08, 0.01, 0.12, PAPER);
      b.spot('phone', f, 0, 0.1, 0.15);
    },
    { hang: 0.95 },
  ),
  calendar: M(
    0.34,
    0.02,
    0.46,
    (b, f) => {
      b.sign(f, 'дек', 'calendar', 0, 0, 0.012, 0.32, 0.44);
    },
    { hang: 1.55 },
  ),
  bicycle: M(
    1.7,
    0.3,
    1.0,
    (b, f, _r, c) => {
      const R = 0.31;
      for (const x of [-0.55, 0.55]) {
        const P: [number, number, number][] = [];
        for (let i = 0; i <= 14; i++) P.push([x + Math.cos((i / 14) * 6.2832) * R, Math.sin((i / 14) * 6.2832) * R, 0.16]);
        b.tube(f, 'flat', P, 0.017, 5, DARK);
        for (let i = 0; i < 4; i++) bx(b, f, 'chrome', x, 0, 0.16, 0.006, R * 2, 0.006, GREY, { rz: i * 0.785, skip: 'tb' });
      }
      for (const [p, q] of [
        [
          [-0.55, 0],
          [-0.15, -0.02],
        ],
        [
          [-0.15, -0.02],
          [0.4, 0.34],
        ],
        [
          [-0.55, 0],
          [-0.28, 0.36],
        ],
        [
          [-0.28, 0.36],
          [0.38, 0.38],
        ],
        [
          [-0.15, -0.02],
          [-0.3, 0.46],
        ],
        [
          [0.36, 0.5],
          [0.55, 0],
        ],
      ] as const)
        b.tube(
          f,
          'enamel',
          [
            [p[0], p[1], 0.16],
            [q[0], q[1], 0.16],
          ],
          0.016,
          5,
          dim(c.accent, 0.9),
        );
      bx(b, f, 'leather', -0.31, 0.49, 0.16, 0.22, 0.05, 0.1, DARK);
      b.tube(
        f,
        'chrome',
        [
          [0.36, 0.5, 0.02],
          [0.36, 0.52, 0.16],
          [0.36, 0.5, 0.3],
        ],
        0.012,
        5,
        GREY,
      );
    },
    { hang: 1.62, tall: true },
  ),
  broom: M(0.4, 0.3, 1.4, (b, f) => {
    rod(b, f, 'woodG', -0.08, 0.72, 0.08, 0.012, 0.012, 1.25, 5, [0.8, 0.62, 0.42], 0.05);
    b.lathe(
      f,
      'cloth',
      -0.08,
      0.1,
      [
        [0.1, 0],
        [0.03, 0.22],
      ],
      7,
      [1.1, 0.85, 0.45],
      0,
      6.2832,
      0,
    );
    b.lathe(
      f,
      'metal',
      0.1,
      0.16,
      [
        [0.08, 0],
        [0.11, 0.2],
      ],
      8,
      [0.5, 0.52, 0.54],
      0,
      6.2832,
      0,
    );
    bx(b, f, 'cloth', 0.12, 0.2, 0.2, 0.16, 0.12, 0.06, [0.5, 0.5, 0.46], { rx: 0.2 });
  }),
  /** Werkzeugkasten */
  toolbox: M(
    0.62,
    0.36,
    0.34,
    (b, f) => {
      const C: RGB = [0.5, 0.62, 0.56];
      bx(b, f, 'mpaint', 0, 0.12, 0.18, 0.6, 0.22, 0.32, C, { skip: 't' });
      for (let i = 0; i < 4; i++)
        rod(
          b,
          f,
          i % 2 ? 'metal' : 'woodD',
          -0.18 + i * 0.12,
          0.2,
          0.18,
          0.014,
          0.014,
          0.26,
          5,
          i % 2 ? GREY : [0.6, 0.3, 0.16],
          Math.PI / 2,
        );
      return [
        { how: 'door', x: 0, y: 0.25, z: 0.18, w: 0.6, h: 0.04, d: 0.32, mat: 'mpaint', tint: C, side: -1, to: 0 },
        { how: 'lid', x: 0, y: 0.25, z: 0.18, w: 0.6, h: 0.04, d: 0.32, mat: 'mpaint', tint: C, to: 1.4 },
      ].slice(1) as SearchPart[];
    },
    { search: ['tools', 0.3] },
  ),
  /** Aktentasche am Garderobenhaken */
  satchel: M(
    0.42,
    0.18,
    0.5,
    (b, f, _r, c) => {
      const C: RGB = c.k < 0.5 ? [0.46, 0.28, 0.17] : [0.24, 0.2, 0.17];
      bx(b, f, 'woodD', 0, 0.44, 0.015, 0.3, 0.07, 0.03, [0.7, 0.52, 0.36], { skip: 'k' });
      bx(b, f, 'metal', 0, 0.42, 0.05, 0.02, 0.02, 0.07, BRASS);
      for (const s of [-1, 1]) bx(b, f, 'leather', s * 0.1, 0.33, 0.07, 0.014, 0.2, 0.012, C, { rz: s * 0.5 });
      bx(b, f, 'leather', 0, 0.08, 0.075, 0.38, 0.28, 0.12, C, { skip: 't' });
      bx(b, f, 'leather', 0, 0.1, 0.075, 0.36, 0.2, 0.1, dim(C, 0.45));
      return [{ how: 'lid', x: 0, y: 0.225, z: 0.075, w: 0.385, h: 0.02, d: 0.13, mat: 'leather', tint: dim(C, 1.15), to: 1.9 }];
    },
    { hang: 1.05, search: ['pouch', 0.15] },
  ),
  /** Wandbord mit Blechkassette */
  tinShelf: M(
    0.56,
    0.24,
    0.3,
    (b, f, _r, c) => {
      const C: RGB = c.k < 0.34 ? [0.5, 0.16, 0.12] : c.k < 0.67 ? [0.22, 0.32, 0.42] : [0.42, 0.44, 0.38];
      bx(b, f, 'woodD', 0, 0, 0.12, 0.56, 0.03, 0.23, [0.72, 0.54, 0.38], { skip: 'k' });
      for (const s of [-1, 1]) bx(b, f, 'metal', s * 0.2, -0.07, 0.07, 0.02, 0.12, 0.02, IRON, { rx: 0.6 });
      bx(b, f, 'mpaint', 0.06, 0.085, 0.12, 0.3, 0.14, 0.19, C, { skip: 't' });
      bx(b, f, 'cloth', 0.06, 0.07, 0.12, 0.28, 0.02, 0.17, DARK);
      bx(b, f, 'chrome', 0.06, 0.11, 0.218, 0.04, 0.05, 0.01, BRASS);
      bx(b, f, 'cloth', -0.19, 0.05, 0.12, 0.11, 0.07, 0.15, PAPER);
      return [{ how: 'lid', x: 0.06, y: 0.165, z: 0.12, w: 0.305, h: 0.025, d: 0.195, mat: 'mpaint', tint: dim(C, 1.1), to: 1.5 }];
    },
    { hang: 1.3, search: ['tin', 0.15] },
  ),
  ladder: M(0.5, 0.2, 2.0, (b, f) => {
    for (const s of [-1, 1]) bx(b, f, 'woodG', s * 0.2, 0.98, 0.1, 0.045, 1.98, 0.03, [0.9, 0.75, 0.55], { rx: 0.06 });
    for (let i = 0; i < 6; i++) bx(b, f, 'woodG', 0, 0.25 + i * 0.3, 0.13 - i * 0.014, 0.38, 0.03, 0.05, [0.85, 0.7, 0.5]);
  }),
  // ------------------------------------------------------------------ Bad
  bath: M(1.55, 0.72, 0.62, (b, f, _r, c) => {
    bx(b, f, 'enamel', 0, 0.36, 0.7, 1.5, 0.46, 0.05, c.worn ? [0.5, 0.46, 0.38] : WHITE);
    bx(b, f, 'enamel', 0, 0.36, 0.04, 1.5, 0.46, 0.05, WHITE);
    for (const s of [-1, 1]) bx(b, f, 'enamel', s * 0.75, 0.36, 0.37, 0.05, 0.46, 0.7, WHITE);
    bx(b, f, 'enamel', 0, 0.2, 0.37, 1.46, 0.04, 0.62, c.worn ? [0.3, 0.24, 0.16] : [0.66, 0.64, 0.58]);
    bx(b, f, 'enamel', 0, 0.6, 0.37, 1.58, 0.035, 0.06, WHITE, { skip: 'k' });
    for (const [x, z, w, d] of [
      [0, 0.71, 1.6, 0.08],
      [0, 0.04, 1.6, 0.08],
      [-0.76, 0.37, 0.08, 0.72],
      [0.76, 0.37, 0.08, 0.72],
    ])
      bx(b, f, 'enamel', x, 0.6, z, w, 0.03, d, WHITE);
    for (const x of [-0.6, 0.6]) for (const z of [0.12, 0.62]) can(b, f, 'metal', x, 0, z, 0.025, 0.14, IRON, 5);
    b.tube(
      f,
      'chrome',
      [
        [0.6, 0.85, 0.02],
        [0.6, 0.86, 0.14],
        [0.6, 0.78, 0.2],
      ],
      0.014,
      5,
      GREY,
    );
    b.tube(
      f,
      'chrome',
      [
        [0.68, 0.9, 0.03],
        [0.68, 1.85, 0.03],
        [0.6, 1.9, 0.2],
      ],
      0.01,
      5,
      GREY,
    );
  }),
  /** Waschbecken mit Medizinschrank */
  basin: M(
    0.58,
    0.46,
    1.85,
    (b, f) => {
      b.lathe(
        f,
        'enamel',
        0,
        0.25,
        [
          [0.06, 0],
          [0.2, 0.1],
          [0.24, 0.18],
          [0.21, 0.18],
          [0.14, 0.1],
          [0.001, 0.08],
        ],
        10,
        WHITE,
        0,
        6.2832,
        0.66,
      );
      can(b, f, 'metal', 0, 0, 0.12, 0.025, 0.7, GREY, 6);
      b.tube(
        f,
        'chrome',
        [
          [0, 0.86, 0.02],
          [0, 0.98, 0.06],
          [0, 0.96, 0.17],
        ],
        0.013,
        5,
        GREY,
      );
      const q = f.sub(0, 1.3, 0);
      shell(b, q, 0, 0, 0.46, 0.5, 0.15, [0.78, 0.78, 0.74], 'enamel');
      bx(b, q, 'enamel', 0, 0.25, 0.07, 0.4, 0.012, 0.12, WHITE);
      for (let i = 0; i < 4; i++) {
        can(
          b,
          q,
          'enamel',
          -0.14 + i * 0.09,
          0.03,
          0.07,
          0.022,
          0.1,
          ([[0.3, 0.16, 0.06], WHITE, [0.2, 0.36, 0.26], [0.5, 0.1, 0.08]] as RGB[])[i],
          6,
        );
        can(b, q, 'enamel', -0.12 + i * 0.09, 0.26, 0.07, 0.024, 0.08, ([WHITE, [0.3, 0.16, 0.06], WHITE, [0.4, 0.3, 0.5]] as RGB[])[i], 6);
      }
      return [door(0, 1.55, 0.155, 0.45, 0.48, [1.5, 1.6, 1.75], -1, { mat: 'winDark', d: 0.02 })];
    },
    { tall: true, search: ['medicine', 1.5] },
  ),
  /** Toilette mit hochhaengendem Spuelkasten und Kette */
  toilet: M(0.46, 0.68, 1.95, (b, f) => {
    b.lathe(
      f,
      'enamel',
      0,
      0.42,
      [
        [0.12, 0],
        [0.1, 0.16],
        [0.18, 0.36],
        [0.2, 0.4],
        [0.15, 0.4],
        [0.08, 0.26],
      ],
      10,
      WHITE,
      0,
      6.2832,
      0,
    );
    b.lathe(
      f,
      'woodD',
      0,
      0.42,
      [
        [0.2, 0],
        [0.2, 0.025],
        [0.13, 0.025],
        [0.13, 0],
      ],
      10,
      [0.6, 0.4, 0.26],
      0,
      6.2832,
      0.4,
    );
    bx(b, f, 'enamel', 0, 1.75, 0.12, 0.42, 0.3, 0.2, WHITE);
    b.tube(
      f,
      'enamel',
      [
        [0, 1.6, 0.1],
        [0, 0.4, 0.1],
        [0, 0.32, 0.24],
      ],
      0.025,
      6,
      [0.6, 0.6, 0.56],
    );
    b.tube(
      f,
      'chrome',
      [
        [0.17, 1.62, 0.18],
        [0.17, 1.05, 0.18],
      ],
      0.004,
      3,
      GREY,
    );
    bx(b, f, 'woodD', 0.17, 1.02, 0.18, 0.03, 0.09, 0.03, [0.6, 0.4, 0.26]);
    // Zeitungsblaetter am Nagel
    bx(b, f, 'flat', -0.17, 0.95, 0.012, 0.13, 0.18, 0.02, PAPER);
  }),
  /** Waescheleine quer ueber der Wanne */
  washline: M(
    1.4,
    0.5,
    0.7,
    (b, f, r) => {
      for (const z of [0.12, 0.38]) {
        b.tube(
          f,
          'flat',
          [
            [-0.7, 0.3, z],
            [0.7, 0.28, z],
          ],
          0.005,
          3,
          WHITE,
        );
        for (let i = 0; i < 4; i++)
          if (r() < 0.8)
            bx(
              b,
              f,
              'cloth',
              -0.5 + i * 0.32,
              0.1 - r() * 0.05,
              z,
              0.2 + r() * 0.08,
              0.38 + r() * 0.12,
              0.012,
              r() < 0.5 ? LINEN : [0.5 + r() * 0.6, 0.5, 0.5 + r() * 0.6],
            );
      }
    },
    { hang: 1.75 },
  ),
  /** Durchlauferhitzer mit blauer Flamme */
  geyser: M(
    0.4,
    0.26,
    0.75,
    (b, f, _r, c) => {
      bx(b, f, 'enamel', 0, 0, 0.13, 0.38, 0.72, 0.22, [0.8, 0.8, 0.75], { skip: 'k' });
      if (!c.worn) bx(b, f, 'glow', 0, -0.18, 0.245, 0.07, 0.035, 0.004, [0.1, 0.24, 0.75], { skip: 'k' });
      b.tube(
        f,
        'metal',
        [
          [0, 0.36, 0.13],
          [0, 0.72, 0.13],
          [0, 0.78, 0.0],
        ],
        0.05,
        7,
        GREY,
      );
      for (const x of [-0.1, 0.1])
        b.tube(
          f,
          'chrome',
          [
            [x, -0.36, 0.1],
            [x, -0.7, 0.05],
          ],
          0.012,
          5,
          GREY,
        );
    },
    { hang: 1.55 },
  ),
  towels: M(
    0.6,
    0.08,
    0.7,
    (b, f, r) => {
      bx(b, f, 'woodG', 0, 0.3, 0.02, 0.6, 0.07, 0.03, [0.9, 0.85, 0.75]);
      for (const x of [-0.16, 0.14]) bx(b, f, 'cloth', x, -0.02, 0.05, 0.22, 0.6, 0.03, r() < 0.5 ? LINEN : [0.6 + r() * 0.6, 0.6, 0.6]);
    },
    { hang: 1.4 },
  ),
  // ------------------------------------------------------------------ Besonderes
  /** Schaukelstuhl; bewegt sich manchmal von selbst (homeview.ts) */
  rocker: M(0.66, 0.9, 1.05, (b, f) => {
    b.spot('swing', f, 0, 0.5, 0.45);
  }),
  /** Modelleisenbahn */
  trainSet: M(1.3, 0.8, 0.85, (b, f, r, c) => {
    bx(b, f, 'woodD', 0, 0.68, 0.4, 1.3, 0.04, 0.8, c.wood);
    legs(b, f, 0.4, 1.2, 0.7, 0.66, 0.05, c.wood);
    bx(b, f, 'cloth', 0, 0.704, 0.4, 1.26, 0.01, 0.76, [0.3, 0.42, 0.24]);
    const P: [number, number, number][] = [];
    for (let i = 0; i <= 20; i++) P.push([Math.cos((i / 20) * 6.2832) * 0.52, 0.716, 0.4 + Math.sin((i / 20) * 6.2832) * 0.28]);
    b.tube(f, 'metal', P, 0.009, 4, GREY);
    for (let i = 0; i < 4; i++) {
      const a = 0.9 + i * 0.28;
      bx(b, f, 'enamel', Math.cos(a) * 0.52, 0.755, 0.4 + Math.sin(a) * 0.28, 0.13, 0.06, 0.05, i ? [0.2, 0.34, 0.24] : [0.55, 0.1, 0.08], {
        ry: -a + Math.PI / 2 + 0.3,
      });
    }
    for (let i = 0; i < 3; i++) bx(b, f, 'enamel', -0.2 + i * 0.2, 0.75, 0.4 + (r() - 0.5) * 0.14, 0.09, 0.08, 0.08, CREAM);
  }),
  /** Bahnerlaterne, Signalscheibe und Muetze an der Wand */
  railGear: M(
    1.0,
    0.2,
    0.7,
    (b, f) => {
      bx(b, f, 'woodD', 0, 0.22, 0.02, 1.0, 0.09, 0.03, [0.5, 0.36, 0.25]);
      b.lathe(
        f,
        'metal',
        -0.32,
        0.11,
        [
          [0.07, 0],
          [0.07, 0.03],
          [0.055, 0.04],
          [0.055, 0.17],
          [0.07, 0.19],
          [0.02, 0.24],
        ],
        8,
        [0.2, 0.22, 0.2],
        0,
        6.2832,
        -0.14,
      );
      b.lathe(
        f,
        'glow',
        -0.32,
        0.11,
        [
          [0.056, 0.05],
          [0.056, 0.16],
        ],
        8,
        [0.6, 0.06, 0.03],
        0,
        6.2832,
        -0.14,
      );
      rod(b, f, 'enamel', 0.02, -0.02, 0.05, 0.13, 0.13, 0.012, 12, [0.7, 0.08, 0.06], Math.PI / 2);
      rod(b, f, 'enamel', 0.02, -0.02, 0.055, 0.08, 0.08, 0.012, 12, WHITE, Math.PI / 2);
      can(b, f, 'cloth', 0.34, 0.06, 0.13, 0.12, 0.07, [0.2, 0.22, 0.3], 10);
      bx(b, f, 'enamel', 0.34, 0.06, 0.25, 0.16, 0.012, 0.06, DARK, { rx: 0.35 });
      bx(b, f, 'gold', 0.34, 0.1, 0.252, 0.05, 0.03, 0.006, BRASS);
    },
    { hang: 1.6 },
  ),
  /** Verschlossene Schatulle mit vier Zahlenraedern */
  casket: M(
    0.38,
    0.28,
    0.22,
    (b, f) => {
      const C: RGB = [0.5, 0.26, 0.16];
      bx(b, f, 'woodD', 0, 0.07, 0.14, 0.36, 0.13, 0.25, C);
      bx(b, f, 'gold', 0, 0.09, 0.268, 0.14, 0.05, 0.008, BRASS);
      for (let i = 0; i < 4; i++) rod(b, f, 'chrome', -0.045 + i * 0.03, 0.09, 0.27, 0.018, 0.018, 0.018, 8, WHITE, 0, Math.PI / 2);
      return [{ how: 'lid', x: 0, y: 0.155, z: 0.14, w: 0.37, h: 0.05, d: 0.26, mat: 'woodD', tint: dim(C, 1.15), to: 1.3 }];
    },
    { search: ['secret', 0.12] },
  ),
  /** Lose Diele: darunter ein Hohlraum */
  looseBoard: M(
    0.7,
    0.24,
    0.02,
    (b, f) => {
      bx(b, f, 'flat', 0, 0.006, 0.12, 0.62, 0.008, 0.18, DARK);
      return [{ how: 'lid', x: 0, y: 0.02, z: 0.12, w: 0.68, h: 0.02, d: 0.22, mat: 'woodG', tint: [0.8, 0.62, 0.44], to: 0.9 }];
    },
    { flat: true, search: ['secret', 0.05] },
  ),
  /** Wandfach hinter einem Bild */
  wallSafe: M(
    0.46,
    0.05,
    0.56,
    (b, f) => {
      bx(b, f, 'flat', 0, 0, 0.004, 0.34, 0.4, 0.006, DARK, { skip: 'k' });
      return [{ how: 'slide', x: 0, y: 0, z: 0.022, w: 0.44, h: 0.54, d: 0.025, mat: 'woodD', tint: [0.42, 0.3, 0.2], to: 0.4 }];
    },
    { hang: 1.5, search: ['secret', 0] },
  ),
  /** Volksempfaenger, dessen Rueckwand sich abnehmen laesst */
  hollowRadio: M(
    0.5,
    0.3,
    1.0,
    (b, f, _r, c) => {
      bx(b, f, 'woodD', 0, 0.35, 0.16, 0.5, 0.7, 0.32, c.wood);
      bx(b, f, 'woodD', 0, 0.85, 0.15, 0.46, 0.3, 0.22, dim(c.wood, 1.2));
      return [door(0, 0.85, 0.265, 0.42, 0.26, [0.95, 0.8, 0.55], 1, { mat: 'cloth', d: 0.012 })];
    },
    { search: ['secret', 0.85] },
  ),
  // ------------------------------------------------------------------ Verfall
  /** Umgestuerzter Stuhl, Scherben und Putz */
  debris: M(1.1, 0.9, 0.3, (b, f, r) => {
    const g = f.sub(0.1, 0.2, 0.5, 0.7);
    bx(b, g, 'woodD', 0, 0, 0, 0.4, 0.035, 0.4, [0.5, 0.4, 0.3], { rx: 1.4 });
    for (const s of [-1, 1]) bx(b, g, 'woodD', s * 0.17, -0.1, 0.22, 0.032, 0.032, 0.44, [0.45, 0.36, 0.27]);
    for (let i = 0; i < 16; i++)
      bx(
        b,
        f,
        i % 3 ? 'plaster2' : 'flat',
        (r() - 0.5) * 1.05,
        0.012,
        r() * 0.86,
        0.05 + r() * 0.11,
        0.02,
        0.05 + r() * 0.09,
        i % 3 ? [0.7, 0.7, 0.66] : PAPER,
        { ry: r() * 3 },
      );
  }),
  /** Mit Tuechern verhaengtes Moebel */
  shrouded: M(1.2, 0.7, 1.0, (b, f, r) => {
    const C: RGB = [1.1, 1.08, 1.0];
    bx(b, f, 'cloth', 0, 0.36, 0.36, 1.16, 0.72, 0.62, C, { skip: 'b' });
    bx(b, f, 'cloth', -0.1, 0.8, 0.16, 0.8, 0.28, 0.24, dim(C, 0.9), { skip: 'b' });
    for (let i = 0; i < 8; i++)
      bx(b, f, 'cloth', -0.52 + i * 0.15, 0.3, 0.685, 0.03, 0.6, 0.03, dim(C, 0.7 + r() * 0.2), { rz: (r() - 0.5) * 0.1 });
  }),
  /** Kreis aus abgebrannten Kerzen um ein Foto */
  candles: M(1.0, 1.0, 0.2, (b, f, r) => {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.2832,
        h = 0.05 + r() * 0.09,
        x = Math.sin(a) * 0.38,
        z = 0.5 + Math.cos(a) * 0.38;
      can(b, f, 'enamel', x, 0, z, 0.02, h, [0.8, 0.74, 0.58], 6);
      if (i % 3 === 0)
        b.lathe(
          f,
          'glow',
          x,
          z,
          [
            [0.001, 0],
            [0.01, 0.015],
            [0.001, 0.045],
          ],
          5,
          [1, 0.6, 0.2],
          0,
          6.2832,
          h,
        );
    }
    b.lamp(f, 0, 0.3, 0.5, [1, 0.55, 0.22], 2.2, 4);
    const g = f.sub(0, 0.02, 0.5);
    b.quad(g, 'flat', [-0.12, 0, 0.15], [0.12, 0, 0.15], [0.12, 0, -0.15], [-0.12, 0, -0.15], { tint: [0.4, 0.38, 0.34] });
  }),
  /** Leere Wiege; schaukelt manchmal */
  cradle: M(0.7, 0.9, 0.8, (b, f, r) => {
    b.spot('swing', f, 0, 0.4, 0.45);
    void r;
  }),
  birdcage: M(0.4, 0.4, 1.7, (b, f) => {
    can(b, f, 'metal', 0, 0, 0.2, 0.13, 0.02, IRON);
    can(b, f, 'metal', 0, 0.02, 0.2, 0.012, 1.1, IRON, 5);
    can(b, f, 'metal', 0, 1.1, 0.2, 0.16, 0.03, BRASS, 10);
    for (let i = 0; i < 10; i++)
      bx(b, f, 'metal', Math.sin(i * 0.628) * 0.15, 1.32, 0.2 + Math.cos(i * 0.628) * 0.15, 0.006, 0.4, 0.006, BRASS, { skip: 'tb' });
    b.lathe(
      f,
      'metal',
      0,
      0.2,
      [
        [0.155, 0],
        [0.1, 0.1],
        [0.01, 0.15],
      ],
      10,
      BRASS,
      0,
      6.2832,
      1.52,
    );
  }),
  // ------------------------------------------------------------------ Kleinteile an Wand und Decke
  switch: M(
    0.08,
    0.02,
    0.12,
    (b, f) => {
      bx(b, f, 'enamel', 0, 0, 0.012, 0.075, 0.075, 0.02, [0.7, 0.68, 0.6], { skip: 'k' });
      bx(b, f, 'enamel', 0, 0.008, 0.028, 0.02, 0.03, 0.014, [0.1, 0.09, 0.08]);
    },
    { hang: 1.35 },
  ),
  socket: M(
    0.08,
    0.02,
    0.08,
    (b, f) => {
      rod(b, f, 'enamel', 0, 0, 0.012, 0.04, 0.04, 0.024, 9, [0.62, 0.58, 0.5], Math.PI / 2);
      for (const s of [-1, 1]) bx(b, f, 'flat', s * 0.012, 0, 0.026, 0.007, 0.007, 0.002, DARK);
    },
    { hang: 0.3 },
  ),
} satisfies Record<string, Item>;
export type ItemId = keyof typeof HOME;
export const item = (id: ItemId): Item => HOME[id];

/** Deckenlampe: Stoffschirm mit Fransen, Glaskugel oder nackte Birne */
export function ceiling(b: B, f: Frame, x: number, y: number, z: number, kind: 'shade' | 'ball' | 'bulb', lit: boolean, int = 6): void {
  const c: RGB = kind === 'shade' ? [1, 0.6, 0.28] : [1, 0.8, 0.54];
  b.cyl(f, 'flat', x, y - 0.42, z, 0.008, 0.008, 0.42, 4, DARK, false);
  if (kind === 'shade') {
    b.lathe(
      f,
      lit ? 'glow' : 'cloth',
      x,
      z,
      [
        [0.24, 0],
        [0.2, 0.13],
        [0.06, 0.2],
      ],
      10,
      lit ? [0.2, 0.09, 0.03] : [0.6, 0.36, 0.2],
      0,
      6.2832,
      y - 0.62,
    );
    for (let i = 0; i < 10; i++)
      bx(b, f, 'cloth', x + Math.sin(i * 0.628) * 0.235, y - 0.65, z + Math.cos(i * 0.628) * 0.235, 0.014, 0.08, 0.014, [0.85, 0.5, 0.25], {
        skip: 'tb',
      });
  } else
    b.lathe(
      f,
      lit ? 'glow' : 'enamel',
      x,
      z,
      kind === 'ball'
        ? [
            [0.001, 0],
            [0.09, 0.04],
            [0.11, 0.11],
            [0.05, 0.19],
          ]
        : [
            [0.001, 0],
            [0.03, 0.02],
            [0.034, 0.05],
            [0.018, 0.09],
          ],
      8,
      lit ? (kind === 'ball' ? [0.62, 0.5, 0.34] : [1, 0.8, 0.5]) : [0.5, 0.5, 0.46],
      0,
      6.2832,
      y - (kind === 'ball' ? 0.6 : 0.5),
    );
  // Auch ausgeschaltete Lampen gibt es: ein Schreckmoment kann sie einschalten (gameplay/homes.ts)
  b.lamp(f, x, y - 0.6, z, c, int, 8);
}
/** Gardine: Tuell vor der Scheibe, schwere Vorhaenge an den Seiten */
export function curtains(b: B, f: Frame, y: number, w: number, h: number, c: RGB, shut: number, r: Rng): void {
  bx(b, f, 'woodD', 0, y + h / 2 + 0.16, 0.16, w + 0.6, 0.04, 0.04, [0.5, 0.36, 0.25]);
  hangs(b, f, 'lace', 0, y + 0.02, 0.13, w + 0.1, h + 0.22, [1, 1, 1], Math.round((w + 0.1) / 0.45), Math.round((h + 0.2) / 0.45));
  const L = y + h / 2 + 0.14;
  for (const s of [-1, 1]) {
    const cover = 0.24 + shut * (w / 2 + 0.05),
      n = Math.max(3, Math.round(cover / 0.09));
    for (let i = 0; i < n; i++) {
      const x = s * (w / 2 + 0.24 - ((i + 0.5) * cover) / n);
      bx(b, f, 'cloth', x, L / 2 + 0.02, 0.17 + (i % 2) * 0.03, cover / n + 0.012, L, 0.03, dim(c, 0.82 + r() * 0.3 + (i % 2) * 0.12), {
        skip: 'tb',
      });
    }
  }
}
/** Bewegliche Moebel ohne Suche: die Teile zeichnet homeview.ts, die Kollision setzt homes.ts */
export const ROCKING: ItemId[] = ['rocker', 'cradle'];
