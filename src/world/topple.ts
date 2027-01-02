import type { WorldBuilder } from './builder';
import type { Mat, RGB } from './materials';
import { TOPPLES } from './topple-spots';

/**
 * Umwerfbare Hindernisse (Auftrag 0.17, §12). Sie stehen an einer Wand und fallen quer in den Durchgang. Danach kann jeder langsam
 * darueber steigen; versperrt ist der Weg nie. Nur wer es eilig hat, verliert Zeit: Die Miliz zerschlaegt das Hindernis, wuchtet
 * es zurueck oder geht aussen herum.
 *
 * Rahmen: Ursprung am Boden in der Mitte der Wandkante, +z in den Durchgang, x die Wand entlang.
 */
export type ToppleKind = 'pallets' | 'shelf' | 'bottles' | 'stall' | 'cart' | 'tools' | 'barrier' | 'chests' | 'laundry' | 'buffet';
type V3 = [number, number, number];
export type Part = [
  mat: Mat,
  c: RGB,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  rx?: number,
  ry?: number,
  rz?: number,
];
/** Lage eines Stuecks: Versatz und Drehung um (x, y, z) in dieser Reihenfolge */
export type Pose = [V3, V3];
export interface Piece {
  parts: Part[];
  /** Ruhelage */ rest: Pose;
  /** gefallen */ fall: Pose;
  /** zerschlagen; fehlt bei Dingen, die zurueckgewuchtet werden */ gone?: Pose;
  /** Fall beginnt so viel spaeter (Sekunden) */ at?: number;
  /** Kippt starr um die Vorderkante statt zu fliegen */ tip?: number;
}
export interface ToppleDef {
  /** Breite an der Wand, Hoehe, Tiefe */ w: number;
  h: number;
  d: number;
  /** So weit reicht es nach dem Fall in den Raum */ reach: number;
  /** Hoehe, ueber die man danach steigt */ step: number;
  /** Zeit, die es die Miliz kostet */ delay: number;
  how: 'smash' | 'shove';
  surf: 'wood' | 'metal';
  /** Nur drinnen, nur draussen oder beides */ where: 'in' | 'out' | 'any';
  name: [string, string, string];
  pieces: Piece[];
}
const W1: RGB = [0.62, 0.5, 0.36],
  W2: RGB = [0.5, 0.39, 0.27],
  W3: RGB = [0.72, 0.6, 0.44],
  GR: RGB = [0.5, 0.56, 0.5],
  RU: RGB = [0.46, 0.33, 0.25],
  RED: RGB = [0.6, 0.16, 0.12],
  WH: RGB = [0.82, 0.8, 0.74],
  BL: RGB = [0.24, 0.34, 0.5],
  Z: V3 = [0, 0, 0],
  H = Math.PI / 2;
/** Starrer Koerper: kippt um die vordere Unterkante in den Gang */
const slab = (parts: Part[], d: number, gone?: Pose): Piece => ({
  parts,
  rest: [Z, Z],
  fall: [
    [0, d, d],
    [H, 0, 0],
  ],
  tip: d,
  ...(gone ? { gone } : {}),
});
const pallet = (c: RGB): Part[] => {
  const P: Part[] = [];
  for (let i = 0; i < 5; i++) P.push(['woodG', c, 1.16, 0.15, 0.022, 0, 0.1 + i * 0.25, 0.055]);
  for (const x of [-0.52, 0, 0.52]) P.push(['woodG', W2, 0.09, 1.2, 0.08, x, 0.6, 0.004]);
  for (const y of [0.1, 0.6, 1.1]) P.push(['woodG', c, 1.16, 0.12, 0.02, 0, y, -0.046]);
  return P;
};
const crate = (w: number, h: number, d: number, c: RGB): Part[] => {
  const P: Part[] = [['woodG', c, w, h, d, 0, 0, 0]];
  for (const s of [-1, 1]) {
    P.push(['woodG', W2, 0.07, h + 0.02, 0.025, s * (w / 2 - 0.05), 0, d / 2 + 0.008]);
    P.push(['woodG', W2, w + 0.02, 0.07, 0.025, 0, s * (h / 2 - 0.05), d / 2 + 0.01]);
  }
  P.push(['woodG', W2, 0.06, Math.hypot(w, h) * 0.86, 0.02, 0, 0, d / 2 + 0.006, 0, 0, Math.atan2(w, h)]);
  return P;
};
/** Kasten mit zwoelf Flaschen */
const bottles = (c: RGB): Part[] => {
  const P: Part[] = [
    ['woodG', c, 0.5, 0.05, 0.36, 0, -0.12, 0],
    ['woodG', c, 0.5, 0.2, 0.025, 0, -0.04, 0.17],
    ['woodG', c, 0.5, 0.2, 0.025, 0, -0.04, -0.17],
    ['woodG', c, 0.025, 0.26, 0.36, 0.24, -0.02, 0],
    ['woodG', c, 0.025, 0.26, 0.36, -0.24, -0.02, 0],
  ];
  for (let i = 0; i < 8; i++) {
    const x = -0.17 + (i % 4) * 0.113,
      z = i < 4 ? -0.08 : 0.08;
    P.push(['enamel', [0.12, 0.3, 0.16], 0.07, 0.2, 0.07, x, 0, z], ['enamel', [0.14, 0.32, 0.18], 0.028, 0.09, 0.028, x, 0.14, z]);
  }
  return P;
};
const shelf = (mat: Mat, c: RGB, w: number, h: number, d: number, n: number, back: boolean): Part[] => {
  const P: Part[] = [];
  for (const x of [-1, 1]) for (const z of [0.03, d - 0.03]) P.push([mat, c, 0.045, h, 0.045, x * (w / 2 - 0.023), h / 2, z]);
  for (let i = 0; i < n; i++) P.push([mat, c, w - 0.02, 0.03, d - 0.01, 0, 0.12 + (i * (h - 0.2)) / (n - 1), d / 2]);
  if (back) P.push([mat, [c[0] * 0.7, c[1] * 0.7, c[2] * 0.7], w, h - 0.05, 0.02, 0, h / 2, 0.012]);
  return P;
};
/** Kleinkram, der im Fachhoehe steht und beim Kippen davonfliegt */
const loose = (p: Part, x: number, y: number, z: number, out: number, side: number, at: number): Piece => ({
  parts: [p],
  rest: [[x, y, z], Z],
  fall: [
    [x + side, p[3] / 2 > 0.12 ? 0.1 : p[3] / 2, out],
    [1.5, side * 2, 0.2],
  ],
  gone: [
    [x + side * 1.3, p[3] / 2 > 0.12 ? 0.1 : p[3] / 2, out + 0.15],
    [1.5, side * 3, 0.2],
  ],
  at,
});
export const TOPPLE: Record<ToppleKind, ToppleDef> = {
  pallets: {
    w: 1.2,
    h: 1.75,
    d: 0.5,
    reach: 2.1,
    step: 0.28,
    delay: 1.8,
    how: 'smash',
    surf: 'wood',
    where: 'any',
    name: ['Paletten', 'Pallets', 'Поддоны'],
    pieces: [0, 1, 2].map((i): Piece => ({
      parts: pallet([W1, W3, W2][i]),
      rest: [
        [i * 0.03 - 0.03, 0.02, 0.08 + i * 0.11],
        [-0.1, 0, i * 0.02 - 0.02],
      ],
      fall: [
        [i * 0.06 - 0.06, 0.1 + (2 - i) * 0.09, 0.45 + i * 0.28],
        [H - 0.03 * i, 0, i * 0.1 - 0.08],
      ],
      gone: [
        [(i - 1) * 0.55, 0.05, 0.25 + i * 0.1],
        [H, 0, (i - 1) * 0.7],
      ],
      at: (2 - i) * 0.09,
    })),
  },
  shelf: {
    w: 1.15,
    h: 2.05,
    d: 0.4,
    reach: 2.45,
    step: 0.36,
    delay: 2.6,
    how: 'shove',
    surf: 'metal',
    where: 'in',
    name: ['Metallregal', 'Metal shelf', 'Стеллаж'],
    pieces: [
      slab(shelf('metal', GR, 1.15, 2.05, 0.4, 5, false), 0.4),
      loose(['rust', RED, 0.16, 0.2, 0.16, 0, 0, 0], -0.3, 1.2, 0.2, 2.5, -0.35, 0.05),
      loose(['rust', BL, 0.2, 0.15, 0.18, 0, 0, 0], 0.25, 1.66, 0.2, 2.75, 0.4, 0.02),
      loose(['woodG', W1, 0.34, 0.2, 0.26, 0, 0, 0], 0.05, 0.7, 0.2, 1.9, 0.75, 0.1),
    ],
  },
  bottles: {
    w: 1.1,
    h: 1.5,
    d: 0.45,
    reach: 2,
    step: 0.26,
    delay: 2.1,
    how: 'smash',
    surf: 'wood',
    where: 'any',
    name: ['Getränkekisten', 'Bottle crates', 'Ящики с бутылками'],
    pieces: Array.from({ length: 10 }, (_, i): Piece => {
      const c = i % 2,
        r = i >> 1;
      return {
        parts: bottles([W1, W2, W3][(i * 2) % 3]),
        rest: [
          [c ? 0.27 : -0.27, 0.15 + r * 0.29, 0.22],
          [0, (i % 3) * 0.05 - 0.05, 0],
        ],
        fall: [
          [(c ? 0.28 : -0.28) + ((i * 5) % 3) * 0.06 - 0.06, r < 1 ? 0.15 : 0.14, 0.3 + r * 0.38],
          [r < 1 ? 0.1 : H * ((i % 3) - 0.4), i * 0.7, r * 0.5],
        ],
        gone: [
          [(c ? 0.45 : -0.45) + ((i * 7) % 5) * 0.06, 0.1, 0.16 + ((i * 3) % 4) * 0.09],
          [H * (i % 2), i * 0.9, 0.3],
        ],
        at: (4 - r) * 0.05,
      };
    }),
  },
  stall: {
    w: 1.7,
    h: 2.05,
    d: 0.75,
    reach: 2.6,
    step: 0.36,
    delay: 3,
    how: 'smash',
    surf: 'wood',
    where: 'out',
    name: ['Marktstand', 'Market stall', 'Прилавок'],
    pieces: [
      slab(
        [
          ['woodG', W1, 1.66, 0.05, 0.7, 0, 0.88, 0.38],
          ['woodG', W2, 1.62, 0.3, 0.03, 0, 0.7, 0.71],
          ...([-1, 1] as const).flatMap((x): Part[] => [
            ['woodG', W2, 0.06, 2, 0.06, x * 0.79, 1, 0.05],
            ['woodG', W2, 0.06, 1.84, 0.06, x * 0.79, 0.92, 0.69],
            ['woodG', W2, 0.05, 0.05, 0.7, x * 0.79, 0.2, 0.37],
          ]),
        ],
        0.75,
        [
          [0.2, 0.06, 0.35],
          [H, 0, 0.15],
        ],
      ),
      {
        parts: Array.from({ length: 6 }, (_, i): Part => ['cloth', i % 2 ? WH : RED, 0.3, 0.015, 0.95, -0.75 + i * 0.3, 0, 0]),
        rest: [
          [0, 1.97, 0.42],
          [0.22, 0, 0],
        ],
        fall: [
          [0.1, 0.4, 1.75],
          [0.12, 0.25, 0.08],
        ],
        gone: [
          [-0.5, 0.05, 0.5],
          [0.02, 0.9, 0.02],
        ],
        at: 0.1,
      },
      loose(['woodG', W3, 0.42, 0.18, 0.32, 0, 0, 0], -0.5, 1, 0.38, 2.3, -0.3, 0.05),
      loose(['woodG', W3, 0.42, 0.18, 0.32, 0, 0, 0], 0.15, 1, 0.38, 2.5, 0.25, 0.03),
    ],
  },
  cart: {
    w: 1,
    h: 1.75,
    d: 0.55,
    reach: 2.25,
    step: 0.34,
    delay: 2.4,
    how: 'shove',
    surf: 'wood',
    where: 'any',
    name: ['Handwagen', 'Handcart', 'Тележка'],
    pieces: [
      slab(
        [
          ['woodG', W1, 0.84, 1.3, 0.05, 0, 0.72, 0.12],
          ['woodG', W2, 0.05, 1.3, 0.22, -0.42, 0.72, 0.22],
          ['woodG', W2, 0.05, 1.3, 0.22, 0.42, 0.72, 0.22],
          ['woodG', W2, 0.84, 0.05, 0.22, 0, 0.09, 0.22],
          ['woodG', W2, 0.05, 0.5, 0.05, -0.3, 1.58, 0.14],
          ['woodG', W2, 0.05, 0.5, 0.05, 0.3, 1.58, 0.14],
          ['metal', RU, 0.66, 0.035, 0.035, 0, 1.8, 0.14],
          ...([-1, 1] as const).flatMap((x): Part[] =>
            [0, 1, 2, 3].map((k): Part => ['metal', RU, 0.05, 0.42, 0.06, x * 0.49, 0.48, 0.3, (k * Math.PI) / 4, 0, 0]),
          ),
          ['metal', RU, 1, 0.04, 0.04, 0, 0.48, 0.3],
        ],
        0.45,
      ),
    ],
  },
  tools: {
    w: 1.2,
    h: 1.9,
    d: 0.38,
    reach: 2.3,
    step: 0.34,
    delay: 2.8,
    how: 'shove',
    surf: 'wood',
    where: 'in',
    name: ['Werkzeugregal', 'Tool rack', 'Стойка с инструментом'],
    pieces: [
      slab(
        [
          ...shelf('woodG', W1, 1.2, 1.9, 0.38, 4, true),
          ['metal', GR, 0.05, 0.7, 0.03, -0.35, 1.35, 0.06, 0, 0, 0.1],
          ['metal', RU, 0.3, 0.3, 0.02, 0.2, 1.4, 0.05],
        ],
        0.38,
      ),
      loose(['metal', RED, 0.42, 0.2, 0.22, 0, 0, 0], -0.2, 0.8, 0.2, 2.3, -0.3, 0.06),
      loose(['rust', GR, 0.16, 0.19, 0.16, 0, 0, 0], 0.35, 0.8, 0.2, 2.55, 0.3, 0.04),
      loose(['woodG', W3, 0.05, 0.9, 0.05, 0, 0, 0], 0.5, 0.95, 0.3, 1.9, 0.55, 0.1),
    ],
  },
  barrier: {
    w: 1.5,
    h: 1.3,
    d: 0.5,
    reach: 1.8,
    step: 0.24,
    delay: 1.5,
    how: 'shove',
    surf: 'wood',
    where: 'out',
    name: ['Bauabsperrung', 'Barrier', 'Ограждение'],
    pieces: [0, 1, 2].map((i): Piece => ({
      parts: [
        ...[0.32, 0.72, 1.12].flatMap((y): Part[] =>
          [0, 1, 2, 3, 4].map((k): Part => ['flat', k % 2 ? WH : RED, 0.29, 0.16, 0.025, -0.58 + k * 0.29, y, 0]),
        ),
        ['woodG', W2, 0.07, 1.25, 0.05, -0.62, 0.62, -0.035],
        ['woodG', W2, 0.07, 1.25, 0.05, 0.62, 0.62, -0.035],
      ],
      rest: [
        [i * 0.04 - 0.04, 0, 0.1 + i * 0.13],
        [-0.12, 0, 0],
      ],
      fall: [
        [i * 0.12 - 0.12, 0.05 + (2 - i) * 0.075, 0.45 + i * 0.16],
        [H - 0.02, 0, i * 0.12 - 0.12],
      ],
      at: (2 - i) * 0.07,
    })),
  },
  chests: {
    w: 1.2,
    h: 2.1,
    d: 0.72,
    reach: 2.5,
    step: 0.38,
    delay: 3.4,
    how: 'smash',
    surf: 'wood',
    where: 'any',
    name: ['Transportkisten', 'Shipping crates', 'Транспортные ящики'],
    pieces: [
      {
        parts: crate(1.1, 0.7, 0.66, W1),
        rest: [[0, 0.36, 0.38], Z],
        fall: [
          [0, 0.36, 0.42],
          [0, 0.08, 0],
        ],
        gone: [
          [-0.1, 0.05, 0.4],
          [H, 0, 0.2],
        ],
        at: 0.14,
      },
      {
        parts: crate(1, 0.66, 0.6, W3),
        rest: [
          [0.05, 1.05, 0.36],
          [0, 0.09, 0],
        ],
        fall: [
          [-0.06, 0.31, 1.2],
          [H, 0, 0.12],
        ],
        gone: [
          [0.5, 0.05, 0.3],
          [H, 0, 0.9],
        ],
        at: 0.06,
      },
      {
        parts: crate(0.9, 0.62, 0.56, W2),
        rest: [
          [-0.05, 1.7, 0.34],
          [0, -0.12, 0],
        ],
        fall: [
          [0.1, 0.29, 2.02],
          [H * 2 + 0.05, 0.3, 0],
        ],
        gone: [
          [-0.55, 0.05, 0.5],
          [H, 0, -0.6],
        ],
      },
    ],
  },
  laundry: {
    w: 1.45,
    h: 1.65,
    d: 0.5,
    reach: 2.1,
    step: 0.2,
    delay: 1.6,
    how: 'smash',
    surf: 'wood',
    where: 'any',
    name: ['Wäscheständer', 'Clothes rack', 'Сушилка с бельём'],
    pieces: [
      slab(
        [
          ...([-1, 1] as const).flatMap((x): Part[] => [
            ['woodG', W3, 0.035, 1.7, 0.035, x * 0.68, 0.82, 0.14, 0.14],
            ['woodG', W3, 0.035, 1.7, 0.035, x * 0.68, 0.82, 0.36, -0.14],
          ]),
          ...[0.55, 1.05, 1.58].map((y): Part => ['woodG', W3, 1.4, 0.025, 0.025, 0, y, 0.25]),
          ['cloth', WH, 0.62, 0.78, 0.012, -0.3, 1.18, 0.27],
          ['cloth', [0.62, 0.66, 0.74], 0.5, 0.62, 0.012, 0.36, 1.26, 0.26],
          ['cloth', [0.7, 0.5, 0.46], 0.3, 0.4, 0.012, 0.1, 0.84, 0.29],
        ],
        0.4,
        [
          [-0.35, 0.04, 0.35],
          [H, 0, 0.5],
        ],
      ),
    ],
  },
  buffet: {
    w: 1.1,
    h: 2,
    d: 0.45,
    reach: 2.45,
    step: 0.4,
    delay: 3.9,
    how: 'shove',
    surf: 'wood',
    where: 'in',
    name: ['Altes Büfett', 'Old sideboard', 'Старый буфет'],
    pieces: [
      slab(
        [
          ['woodD', W1, 1.1, 0.95, 0.45, 0, 0.48, 0.225],
          ['woodD', W2, 1.14, 0.05, 0.48, 0, 0.97, 0.235],
          ['woodD', W1, 1.04, 0.95, 0.3, 0, 1.47, 0.15],
          ['woodD', W2, 1.12, 0.06, 0.36, 0, 1.97, 0.17],
          ...([-1, 1] as const).flatMap((x): Part[] => [
            ['woodD', W3, 0.48, 0.72, 0.02, x * 0.26, 0.42, 0.455],
            ['woodD', W3, 0.46, 0.8, 0.02, x * 0.25, 1.46, 0.305],
            ['chrome', WH, 0.03, 0.07, 0.03, x * 0.06, 0.5, 0.475],
          ]),
        ],
        0.45,
      ),
    ],
  },
};
export const KINDS = Object.keys(TOPPLE) as ToppleKind[];
/** Was in welcher Stadt herumsteht; der Rest ergibt sich aus Platz und Breite des Durchgangs */
export interface TopplePlace {
  id: number;
  kind: ToppleKind;
  x: number;
  y: number;
  z: number;
  yaw: number;
  zone: number;
  /** Reichweite nach dem Fall, am Gegenueber gekappt */ reach: number;
  /** Kollisionskasten der stehenden Form */ box: number;
  /** Flaeche, ueber die man nach dem Fall steigt (Nummer in col.floors) */ floor: number;
}
/** Dauer des Falls bis zum Aufschlag */ export const FALL = 0.62;
/** Hindernisse einer Stadt aufstellen: Kasten fuer die stehende Form, unsichtbare Trittflaeche fuer die gefallene. */
export function placeTopples(b: WorldBuilder, num: number): void {
  for (const [kind, x, y, z, yaw, reach] of TOPPLES[num] ?? []) {
    const T = TOPPLE[kind],
      f = b.frame(x, z, yaw, y),
      zone = b.col.ground(x + Math.sin(yaw) * T.d * 0.5, z + Math.cos(yaw) * T.d * 0.5, y + 0.3).zone,
      box = b.solid(f, 0, T.d / 2, T.w, T.d, 0, T.h, { tag: 'topple' + b.topples.length }),
      near = T.d * 0.35;
    const k = b.col.floors.length;
    b.col.addFloor(
      f.px(0, (near + reach) / 2),
      f.pz(0, (near + reach) / 2),
      T.w + 0.1,
      reach - near,
      yaw,
      // Ohne Hoehe gibt es die Flaeche nicht: erst der Fall legt sie an
      Number.NaN,
      Number.NaN,
      T.surf,
      zone,
    );
    b.topples.push({ id: b.topples.length, kind, x, y, z, yaw, zone, reach, box, floor: k });
  }
}
