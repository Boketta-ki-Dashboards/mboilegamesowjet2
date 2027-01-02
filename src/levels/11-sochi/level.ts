import type { LevelDef } from '../types';
import { at } from '../types';
import { block, hall, row } from '../../world/kit-building';
import { DADO, floorPlan, notice, radiator, railing, stairsVis, type Room } from '../../world/kit-interior';
import {
  bench,
  busStop,
  fence,
  kiosk,
  outdoorStairs,
  loudspeaker,
  monument,
  phoneBooth,
  sodaMachine,
  trash,
  AMBER,
  WHITEL,
} from '../../world/kit-props';
import { awning, balustrade, bedroom, cypress, flight, lawn, lounger, palm, parasol, pillar } from '../../world/kit-south';
import { baseLight } from '../../world/kit-light';
import { exitGate, farBlock, lampRow, lamps, perimeter, table, water } from '../common';
import type { RGB } from '../../world/materials';
import { smooth } from '../../engine/math';
import { farChurch, farMast, farRidge, farShip, lampDot, skyline } from '../../world/kit-far';
import { put, street } from '../../world/life';
import { Frame, type WorldBuilder } from '../../world/builder';
import { LIFE } from './life';
import { BOOKS, Sochi } from './mission';
import { night } from './night';

/** Leeres Becken: 15 x 8 m, 1,5 m tief, an beiden Schmalseiten laeuft der Boden flach aus. */
const POOL = { x: -14, z: 17, w: 15, d: 8, h: 1.5 };
const base = (x: number, z: number): number => {
  const dx = Math.abs(x - POOL.x),
    dz = Math.abs(z - POOL.z);
  if (dz > POOL.d / 2 + 0.5) return 0;
  return -POOL.h * (1 - smooth(POOL.w / 2 - 4.6, POOL.w / 2, dx));
};
const SUN: RGB = [1.02, 0.9, 0.62],
  UP = 3.1;
/** Geschosshoehe und Lage des Kurfluegels; er steht westlich des Haupthauses, dazwischen bleibt ein Durchgang. */
const K = { x: -39, z: -6 };
/** Kurfluegel: unten Waescherei, oben zwei Behandlungszimmer, Balkon mit Aussentreppe. */
function cureWing(b: WorldBuilder): void {
  const H = hall(b, K.x, K.z, 0, {
    w: 18,
    d: 12,
    h: 6.9,
    mat: 'plasterY',
    tint: SUN,
    frame: [0.8, 0.78, 0.7],
    plinthMat: 'stone',
    lit: 0.2,
    kind: 'culture',
    label: 'КУРКОРПУС',
    name: 'Куркорпус',
    front: [
      { x: -6, y: 1.05, w: 1.5, h: 1.55, k: 'win3', lit: true },
      { x: 0, y: 0.08, w: 1.7, h: 2.3, k: 'hole' },
      { x: 6, y: 1.05, w: 1.5, h: 1.55, k: 'win3' },
      ...[-5.6, 0.4].map((x) => ({ x: x - 0.9, y: UP + 0.08, w: 1.1, h: 2.2, k: 'hole' as const })),
      ...[-5.6, 0.4, 6.2].map((x) => ({ x: x + 1.2, y: UP + 0.95, w: 1.4, h: 1.5, k: 'win3' as const })),
    ],
    back: [
      { x: 6.75, y: 0.95, w: 1.3, h: 1.35, k: 'hole' },
      { x: -6.8, y: 0.08, w: 1.2, h: 2.2, k: 'hole' },
      ...row(5, 17, UP + 0.95, 1.4, 1.5, 'win3', { skip: [2] }),
    ],
    left: [{ x: 0, y: UP + 0.95, w: 1.5, h: 1.5, k: 'win3' }],
    right: [{ x: 0, y: UP + 0.06, w: 2.1, h: 2.3, k: 'hole' }],
    plan: { solid: [-1, UP - 0.12], dado: DADO.blue, light: [1, 0.86, 0.62] },
    rooms: [
      { x0: -8.7, x1: 8.7, z0: -1.1, z1: 1.1, h: 2.75, floor: 'tile' },
      { x0: -8.7, x1: 8.7, z0: 1.4, z1: 5.65, h: 2.75, floor: 'tile', wall: 'tileW', dado: DADO.none },
      { x0: -4.4, x1: 4.4, z0: -5.65, z1: -1.4, h: UP + 0.05, floor: 'terr', noCeil: true },
      { x0: -8.7, x1: -4.8, z0: -5.65, z1: -1.4, h: 2.75, floor: 'tile' },
      { x0: 4.8, x1: 8.7, z0: -5.65, z1: -1.4, h: 2.75, floor: 'concF' },
    ],
    gaps: [
      { x0: -5, x1: -3.2, z0: 1.1, z1: 1.4, h: 2.3 },
      { x0: -0.85, x1: 0.85, z0: 5.65, z1: 6, h: 2.25, door: 'wood', double: true },
      { x0: -4.3, x1: -3.1, z0: -1.4, z1: -1.1, h: 2.2 },
      { x0: -7.4, x1: -6.2, z0: -1.4, z1: -1.1, h: 2.2 },
      { x0: 6.2, x1: 7.4, z0: -1.4, z1: -1.1, h: 2.2 },
      { x0: 6.2, x1: 7.4, z0: -6, z1: -5.65, h: 2.2, door: 'steel' },
      { x0: -7.4, x1: -6.1, z0: -6, z1: -5.65, sill: 0.95, h: 1.35 },
    ],
  });
  const f = H.f;
  floorPlan(
    b,
    f,
    { w: 18, d: 12, solidH: 6.9 },
    [
      { x0: -8.7, x1: 8.7, z0: -1.1, z1: 1.1, h: 2.75, floor: 'lino' },
      { x0: -4.4, x1: 3, z0: -5.65, z1: -1.4, h: 2.75, noFloor: true },
      { x0: 3, x1: 4.4, z0: -5.65, z1: -1.4, h: 2.75, floor: 'terr' },
      { x0: -8.7, x1: -2.8, z0: 1.4, z1: 5.65, h: 2.75, floor: 'tile', dado: DADO.none, tint: [0.8, 0.9, 0.88] },
      { x0: -2.4, x1: 3.4, z0: 1.4, z1: 5.65, h: 2.75, floor: 'tile', dado: DADO.none, tint: [0.9, 0.88, 0.78] },
    ],
    [
      { x0: 3.1, x1: 4.3, z0: -1.4, z1: -1.1, h: 2.2 },
      { x0: 8.7, x1: 9, z0: -1.05, z1: 1.05, h: 2.2 },
      { x0: -4.6, x1: -3.5, z0: 1.1, z1: 1.4, h: 2.15, door: 'wood' },
      { x0: 1.6, x1: 2.7, z0: 1.1, z1: 1.4, h: 2.15, door: 'wood' },
      { x0: -7.05, x1: -5.95, z0: 5.65, z1: 6, h: 2.15, door: 'glass' },
      { x0: -1.05, x1: 0.05, z0: 5.65, z1: 6, h: 2.15, door: 'glass' },
    ],
    H.zone,
    { y: UP, solid: [UP - 0.1, 6.9], dado: DADO.blue, light: [1, 0.86, 0.62] },
  );
  b.within(H.zone, () => {
    const g = f.sub(0, 0, -4.75, Math.PI / 2);
    flight(b, g, -0.8, 0.8, -3, 3, 0.12, UP, (q, k) => stairsVis(q, k, -0.8, 0.8, -3, 3, 0.12, UP, 'terr'), [true, false]);
    railing(
      b,
      g,
      [
        [-0.76, 0.12, -3],
        [-0.76, UP, 3],
      ],
      0.95,
      0.4,
    );
    railing(
      b,
      f,
      [
        [3.02, UP, -3.95],
        [3.02, UP, -1.45],
      ],
      0.95,
    );
    b.solid(f, 3.02, -2.7, 0.1, 2.6, UP, UP + 1, { see: true });
    // Rueckfenster zum Waeschehof
    b.vault('window', new Frame(f.x, f.y + 0.12, f.z, f.yaw), -6.75, -5.82, 0, 1.2, 0.95, 0.9);
    // Waescherei: Kessel, Mangel, Koerbe
    for (const x of [4.2, 6.4]) {
      b.rod(f, 'metal', x, 0.72, 4.8, 0.62, 0.62, 1.2, 14, [0.62, 0.64, 0.64]);
      b.rod(f, 'chrome', x, 1.36, 4.8, 0.66, 0.66, 0.08, 14, [0.6, 0.62, 0.62]);
      b.solid(f, x, 4.8, 1.3, 1.3, 0, 1.4, { see: true });
    }
    b.box(f, 'enamel', -6.6, 0.95, 5.0, 2.6, 0.5, 0.8, { tint: [0.76, 0.78, 0.74] });
    for (const y of [1.28, 1.48])
      b.tube(
        f,
        'cloth',
        [
          [-7.8, y, 5.0],
          [-6.6, y, 5.0],
          [-5.4, y, 5.0],
        ],
        0.1,
        8,
        [1.4, 1.36, 1.24],
      );
    b.solid(f, -6.6, 5.0, 2.7, 0.9, 0, 1.6, { see: true });
    for (const [x, z] of [
      [-2.2, 2.2],
      [2.4, 2.0],
      [7.6, 2.4],
    ]) {
      b.box(f, 'woodG', x, 0.42, z, 0.8, 0.6, 0.6, { tint: [0.76, 0.6, 0.4] });
      b.box(f, 'cloth', x, 0.76, z, 0.7, 0.12, 0.5, { tint: [1.5, 1.46, 1.34], ry: 0.2 });
      b.solid(f, x, z, 0.8, 0.6, 0, 0.8, { see: true });
    }
    b.sign(f, 'ПРАЧЕЧНАЯ', 'plate', -4.1, 2.45, 1.085, 1.3, 0.2, Math.PI);
    b.locker(f, 8.3, 0.12, 0, -Math.PI / 2);
    b.locker(f, -8.35, 0.12, -4.6, Math.PI / 2);
    // Behandlungszimmer: Liege, Lampe, Schreibtisch mit Mappe
    for (const [i, x] of [
      [0, -5.75],
      [1, 0.5],
    ] as const) {
      const q = f.sub(x, UP, 3.6);
      b.box(q, 'metal', -1.7, 0.36, 0.6, 0.8, 0.06, 1.9, { tint: [0.6, 0.62, 0.62] });
      b.box(q, 'cloth', -1.7, 0.46, 0.6, 0.78, 0.16, 1.86, { tint: [1.5, 1.5, 1.42] });
      b.solid(q, -1.7, 0.6, 0.85, 1.95, 0, 0.6, { see: true });
      b.box(q, 'woodD', 1.9, 0.72, 1.3, 1.2, 0.06, 0.64, { tint: [0.6, 0.44, 0.3] });
      for (const s of [-1, 1]) b.box(q, 'woodD', 1.9 + s * 0.52, 0.35, 1.3, 0.08, 0.7, 0.56, { tint: [0.56, 0.4, 0.28] });
      b.solid(q, 1.9, 1.3, 1.24, 0.68, 0, 0.8, { see: true });
      b.use('kur' + i, q, 1.9, 0.82, 1.08, Math.PI);
      b.prop('painted_wooden_chair_01', q, 1.8, 0, 0.45, 0.2, { s: 1 });
      b.sign(f, 'КАБ. ' + (i + 1), 'plate', x < -2 ? -2.95 : 3.0, UP + 1.75, 1.085, 0.44, 0.2, Math.PI);
      baseLight(b, q, 1.9, 2.4, 1.2, [1, 0.88, 0.66], 4, 5);
    }
    radiator(b, f, 6.4, UP, 1.09, Math.PI);
    notice(b, f, -8.67, UP + 1.6, 0, Math.PI / 2, 1.0, 0.8, 'РЕЖИМ');
  });
  // Balkon und Aussentreppe: der zweite Weg nach oben, von keinem Spiegel erfasst
  const G = H.F;
  b.box(G, 'concrete', 0, UP - 0.12, 0.9, 17.6, 0.2, 1.8, { tint: [0.9, 0.86, 0.74] });
  b.walk(G, 0, 0.9, 17.6, 1.86, UP, UP, 'stone');
  b.solid(G, 1, 0.95, 15.6, 1.7, UP - 0.22, UP - 0.04, { see: true });
  balustrade(
    b,
    [
      [K.x - 6.9, 1.72],
      [K.x + 8.7, 1.72],
    ],
    0.95,
    [0.9, 0.86, 0.74],
    UP,
  );
  for (const s of [-1, 1]) b.solid(G, s * 8.75, 0.9, 0.16, 1.9, UP - 0.2, UP + 1, { see: true });
  for (const x of [-4, 2, 8]) pillar(b, G, x, 1.55, UP - 0.2, 0.2, 'plaster2', [0.92, 0.88, 0.76]);
  outdoorStairs(b, K.x - 7.8, 1.76 + 3.1, 0, 1.7, 6.2, 0, UP, 'concrete', 'stone');
  b.sign(G, 'ВОДОЛЕЧЕБНИЦА', 'gold', 4.6, 2.75, 0.06, 3.4, 0.36);
  for (const x of [-3, 5]) b.lamp(G, x, UP + 2.2, 0.7, [1, 0.8, 0.5], 7, 8);
  // Spiegelgang: verglaste Bruecke im Obergeschoss, darunter bleibt der Weg zum Hof frei
  b.within(H.zone, () => {
    const g = new Frame(-27, 0, K.z, 0),
      L = 6.1;
    b.box(g, 'concrete', 0, UP - 0.14, 0, L, 0.24, 2.5, { tint: [0.84, 0.8, 0.68] });
    b.walk(g, 0, 0, L + 0.3, 2.1, UP, UP, 'lino');
    b.solid(g, 0, 0, L, 2.4, UP - 0.26, UP - 0.05, { see: true });
    b.box(g, 'lino', 0, UP + 0.004, 0, L, 0.01, 2.1, { tint: [0.6, 0.4, 0.34] });
    b.box(g, 'plaster2', 0, UP + 2.72, 0, L, 0.16, 2.6, { tint: [0.8, 0.77, 0.68] });
    for (const s of [-1, 1]) {
      b.box(g, 'plaster2', 0, UP + 0.44, s * 1.16, L, 0.9, 0.14, { tint: [0.9, 0.86, 0.74] });
      b.box(g, 'plaster2', 0, UP + 2.5, s * 1.16, L, 0.3, 0.14, { tint: [0.9, 0.86, 0.74] });
      b.box(g, 'glass', 0, UP + 1.62, s * 1.16, L, 1.46, 0.02, { tint: [0.7, 0.86, 0.9] });
      for (let i = -3; i <= 3; i++) b.box(g, 'woodG', i, UP + 1.62, s * 1.16, 0.06, 1.46, 0.07, { tint: [0.9, 0.86, 0.76] });
      b.solid(g, 0, s * 1.16, L, 0.16, UP - 0.2, UP + 0.9);
      b.solid(g, 0, s * 1.16, L, 0.1, UP + 0.9, UP + 2.7, { see: true });
    }
    // Zwei Wandspiegel im Gang; das Licht darin geht erst mit dem Gaestebuch an
    b.box(g, 'glow', 0, UP + 2.6, 0, 2.2, 0.05, 0.16, { tint: [1, 0.92, 0.74] });
    b.lamp(g, 0, UP + 2.3, 0, WHITEL, 16, 13, { group: 'gang' });
  });
  b.roofMask(new Frame(-27, 0, K.z, 0), 0, 0, 6.2, 2.5, UP + 2.6);
}
/** Waeschehof: Leinen mit Laken nehmen die Sicht, vier Wagen mit Waeschezeichen. */
function laundryYard(b: WorldBuilder): void {
  for (const [x, z, w] of [
    [-45, -17.5, 9],
    [-34, -20.5, 11],
    [-45, -23.5, 9],
  ] as const) {
    const g = b.frame(x, z, 0);
    b.tube(
      g,
      'flat',
      [
        [-w / 2, 2.5, 0],
        [0, 2.34, 0],
        [w / 2, 2.5, 0],
      ],
      0.012,
      4,
      [0.2, 0.2, 0.2],
    );
    for (const s of [-1, 1]) {
      b.box(g, 'metal', (s * w) / 2, 1.25, 0, 0.07, 2.5, 0.07, { tint: [0.5, 0.52, 0.5] });
      b.solid(g, (s * w) / 2, 0, 0.12, 0.12, 0, 2.5, { see: true });
    }
    const n = Math.round(w / 1.7);
    for (let i = 0; i < n; i++) {
      const cx = -w / 2 + ((i + 0.5) * w) / n;
      b.box(g, 'cloth', cx, 1.5, 0, 1.45, 1.55, 0.02, { tint: i % 3 === 1 ? [0.9, 1.05, 1.25] : [1.55, 1.5, 1.38] });
      // Laken: man geht hindurch, sieht aber nichts
      b.solid(g, cx, 0, 1.45, 0.05, 0.72, 2.3, { soft: true });
    }
  }
  for (let i = 0; i < 4; i++) {
    const g = b.frame(-36.6 + i * 2.5, -26.4, 0);
    b.use('wagen' + i, g, 0, 0.95, 0.46, 0);
    b.solid(g, 0, 0, 1.1, 0.75, 0, 1.0, { see: true, tag: 'wagen' + i });
  }
  // Ziel des Wagens im Durchgang unter dem Spiegelgang
  b.solid(b.frame(-25.3, 2.6, 0), 0, 0, 1.1, 0.8, 0, 1.75, { tag: 'wagenziel' });
  b.sign(b.frame(-32.6, -27.3, 0), 'БЕЛЬЁ', 'plate', 0, 1.9, 0, 1.0, 0.26);
  b.box(b.frame(-32.6, -27.34, 0), 'woodG', 0, 1.0, 0, 0.1, 2.0, 0.06, { tint: [0.6, 0.5, 0.38] });
}
/** Archiv im Gartenhaus: vier Gaestebuecher, eines gehoert zur fehlenden Nummer. */
function archive(b: WorldBuilder): void {
  const A = hall(b, -44.4, 16.6, Math.PI / 2, {
    w: 11,
    d: 7,
    h: 4.2,
    mat: 'plasterB',
    tint: [0.86, 0.92, 0.9],
    roof: 'gable',
    name: 'Архив',
    lit: 0.3,
    front: [
      { x: -2.6, y: 0.08, w: 1.5, h: 2.2, k: 'hole' },
      { x: 2.4, y: 1.1, w: 2.2, h: 1.4, k: 'win3' },
    ],
    right: [{ x: 0.4, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }],
    rooms: [{ x0: -5.2, x1: 5.2, z0: -3.2, z1: 3.2, h: 3.1, floor: 'woodF', dado: DADO.ochre }],
    gaps: [
      { x0: -3.35, x1: -1.85, z0: 3.2, z1: 3.5, h: 2.15, door: 'wood' },
      { x0: 5.2, x1: 5.5, z0: -1.05, z1: 0.25, sill: 0.95, h: 1.35 },
    ],
  });
  b.sign(A.F, 'АРХИВ', 'gold', -2.6, 2.85, 0.05, 1.6, 0.34);
  b.lamp(A.F, -2.6, 2.6, 1.0, AMBER, 7, 8);
  b.label('АРХИВ', -44.4, 16.6, 9);
  b.within(A.zone, () => {
    const g = A.f;
    for (const [x, z, ry] of [
      [-4.75, -0.9, Math.PI / 2],
      [-3.4, -2.9, 0],
      [-2.2, -2.9, 0],
      [-1.0, -2.9, 0],
      [3.2, -2.9, 0],
      [4.4, -2.9, 0],
    ] as const) {
      b.prop('steel_frame_shelves_01', g, x, 0.12, z, ry, { s: 1, box: [1.06, 0.52, 2.1] });
      const q = g.sub(x, 0.12, z, ry);
      for (const y of [0.14, 0.65, 1.15, 1.66])
        for (let i = 0; i < 7; i++) {
          const h = 0.24 + b.r() * 0.12;
          b.box(q, 'leather', -0.42 + i * 0.135, y + h / 2, 0.02, 0.07 + b.r() * 0.04, h, 0.24, {
            tint: (
              [
                [0.5, 0.2, 0.16],
                [0.24, 0.3, 0.26],
                [0.34, 0.28, 0.2],
              ] as RGB[]
            )[Math.floor(b.r() * 3)],
          });
        }
    }
    // Lesepult mit den vier Buechern
    b.box(g, 'woodD', 1.0, 0.9, 0.2, 3.4, 0.08, 0.9, { tint: [0.58, 0.42, 0.28] });
    for (const x of [-0.5, 2.5]) b.box(g, 'woodD', x, 0.5, 0.2, 0.1, 0.8, 0.8, { tint: [0.52, 0.38, 0.26] });
    b.solid(g, 1.0, 0.2, 3.4, 0.9, 0, 0.94, { see: true });
    BOOKS.forEach((no, i) => {
      b.use('buch' + i, g, -0.2 + i * 0.8, 1.14, 0.36, 0);
      b.sign(g, String(no), 'plate', -0.2 + i * 0.8, 0.8, 0.655, 0.36, 0.17);
    });
    baseLight(b, g.sub(1, 0, 0.2), 0, 2.4, 0.2, [1, 0.82, 0.54], 2.6, 6);
    b.locker(g, -4.85, 0.12, 2.0, Math.PI / 2);
    put(b, g, 'leiter', 1.4, 0.12, -3.16, 0);
    put(b, g, 'zeitstapel', 4.5, 0.12, 2.5, -0.4);
    put(b, g, 'packkisten', 3.6, 0.12, 2.4, Math.PI);
    b.vault('window', new Frame(g.x, g.y + 0.12, g.z, g.yaw), 5.35, -0.4, Math.PI / 2, 1.2, 0.95, 0.9);
  });
}
/** Weisse Gartenmauer mit der Lieferpforte; Ostgarten und Tor liegen dahinter. */
function gardenWall(b: WorldBuilder): void {
  const T: RGB = [0.94, 0.9, 0.78];
  for (const [z0, z1] of [
    [2.0, 6.1],
    [9.9, 34.2],
  ]) {
    const g = b.frame(22, (z0 + z1) / 2, 0);
    b.box(g, 'plaster2', 0, 1.2, 0, 0.36, 2.4, z1 - z0, { tint: T });
    b.box(g, 'roof', 0, 2.45, 0, 0.56, 0.12, z1 - z0 + 0.1, { tint: [0.56, 0.32, 0.24] });
    b.solid(g, 0, 0, 0.4, z1 - z0, -1, 2.5);
    b.mapPolys.push({
      kind: 'fence',
      pts: [
        [22, z0],
        [22, z1],
      ],
      w: 1,
    });
  }
  for (const z of [6.0, 10.0]) {
    const g = b.frame(22, z, 0);
    b.box(g, 'plaster2', 0, 1.45, 0, 0.6, 2.9, 0.6, { tint: T });
    b.solid(g, 0, 0, 0.6, 0.6, 0, 2.9);
  }
  b.barrier(b.frame(22, 8, Math.PI / 2, 0), 0, 0, 3.5, 0.16, 0, 2.4);
  const p = b.frame(21.55, 6.05, -Math.PI / 2);
  b.box(p, 'mpaint', 0, 1.2, 0.02, 0.22, 0.34, 0.1, { tint: [0.4, 0.42, 0.4] });
  b.use('riegel', p, 0, 1.2, 0.1, 0);
  b.sign(b.frame(21.66, 8, -Math.PI / 2), 'ХОЗ. ДВОР', 'plate', 0, 2.65, 0, 1.6, 0.26);
}
function hipWall(b: WorldBuilder, a: [number, number], c: [number, number], v: [number, number], yaw: number): void {
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]),
    f = b.frame((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, Math.atan2(-(c[1] - a[1]), c[0] - a[0]));
  b.box(f, 'plaster2', 0, 0.38, 0, L, 1.1, 0.4, { tint: [0.92, 0.88, 0.76] });
  b.box(f, 'concrete', 0, 0.93, 0, L + 0.04, 0.07, 0.5, { tint: [0.76, 0.73, 0.64] });
  b.solid(f, 0, 0, L, 0.42, -1, 0.96, { see: true });
  b.mapPolys.push({ kind: 'fence', pts: [a, c], w: 0.7 });
  b.vault('wall', b.frame(v[0], v[1], yaw, 0), 0, 0, 0, 1.8, 0.96);
}
export const level: LevelDef = {
  num: 11,
  id: 'l11',
  slug: '11-sochi',
  date: '7. August 1976, 01:20',
  seed: 1976111,
  city: { de: 'Sotschi', en: 'Sochi', ru: 'Сочи' },
  title: { de: 'Das letzte Zimmer', en: 'The Last Room', ru: 'Последний номер' },
  mechanicText: {
    de: 'Drei Zimmer sind belegt. In einem liegt, was du suchst.',
    en: 'Three rooms are taken. One holds what you are looking for.',
    ru: 'Заняты три номера. В одном лежит то, что ты ищешь.',
  },
  intro: {
    de: 'Im Sanatorium schliefen alle. Nur die Spiegel nicht.',
    en: 'Everyone at the sanatorium was asleep. Except the mirrors.',
    ru: 'В санатории спали все. Кроме зеркал.',
  },
  outro: {
    de: 'Vom Hang aus war das Haus dunkel. Dann ging in einem Zimmer das Licht an.',
    en: 'From the hillside the building was dark. Then a light came on in one room.',
    ru: 'С холма дом казался тёмным. Потом в одном номере зажёгся свет.',
  },
  exitText: {
    de: 'Zum Kleinbus hinter dem Osttor!',
    en: 'To the minibus beyond the east gate!',
    ru: 'К автобусу за восточными воротами!',
  },
  env: {
    fog: [0.05, 0.07, 0.086],
    fogDensity: 0.0155,
    skyTop: [0.012, 0.022, 0.042],
    skyLow: [0.07, 0.092, 0.11],
    hemiSky: [0.4, 0.48, 0.56],
    hemiGround: [0.24, 0.22, 0.17],
    hemi: 0.56,
    moon: [0.72, 0.8, 0.9],
    moonInt: 0.62,
    moonDir: [-0.42, 0.62, 0.66],
    weather: 'mist',
    precip: 0.35,
    wind: [0.4, -0.3],
    wet: 0.75,
    snowCover: 0,
    groundTex: 'gravel_floor',
    roadTex: 'asphalt_02',
    paveTex: 'square_concrete_pavers',
    pathTex: 'concrete_pavers',
    sat: 0.95,
    tint: [1.0, 1.01, 0.98],
    gain: 1.12,
    ambience: 'amb_sea',
    echo: 0.35,
    vis: 32,
  },
  civil: 0.95,
  terrain: { half: 70, base, drift: 0.05, berm: 0, ground: 'gravel', pathSurf: 'stone', roadSurf: 'asphalt' },
  mods: { hearing: 0.85, sight: 0.74 },
  night,
  mission: (h, n, v, s) => new Sochi(h, n, v, s),
  build(b) {
    b.path('pave', 6.4, [-52, 38.6], [50, 38.6]);
    b.path('pave', 4, [0, 2], [0, 36]);
    b.path('pave', 2.6, [0, 8], [42, 8], [49, 8]);
    b.path('pave', 2.4, [0, 26], [-28, 26], [-28, 9], [0, 9]);
    b.path('pave', 2.4, [26, 9], [26, 36]);
    b.path('pave', 2.2, [-27, 8], [-27, -16], [24, -16], [46, -16], [46, 6]);
    b.path('pave', 2.2, [-27, -16], [-30, -24], [-48, -25]);
    b.path('pave', 2.2, [-39, 1], [-39, 9], [-27, 9]);
    b.path('pave', 2.2, [-39, 19], [-28, 26]);
    b.path('pave', 2.4, [-44, 32], [-38, 36]);
    b.path('road', 7, [58.6, 60], [58.6, 0], [60, -16], [67, -30], [84, -40]);
    // ------------------------------------------------ Sanatorium
    const lit = 0.18,
      wins = (skip: number[], y: number): ReturnType<typeof row> => row(12, 46, y, 1.5, 1.55, 'win3', { skip });
    const front = [
      ...wins([5, 6], 1.05).map((q, i) => ({ ...q, lit: i === 8 })),
      { x: 0, y: 0.08, w: 1.7, h: 2.3, k: 'hole' as const },
      { x: -2.9, y: 0.95, w: 2.6, h: 1.7, k: 'win3' as const, lit: true },
      { x: 2.9, y: 0.95, w: 2.6, h: 1.7, k: 'win3' as const, lit: true },
      ...[-19.15, 19.15].map((x) => ({ x: x + 1.6, y: UP + 0.95, w: 1.3, h: 1.5, k: 'win3' as const })),
      ...[-13.25, 13.25].map((x) => ({ x: x + 1.6, y: UP + 0.95, w: 1.3, h: 1.5, k: 'win3' as const })),
      ...[-19.15, -13.25, 0, 13.25, 19.15].map((x) => ({
        x: x - (x ? 0.6 : 0),
        y: UP + 0.08,
        w: x ? 1.1 : 1.7,
        h: 2.2,
        k: 'hole' as const,
      })),
      { x: -8.2, y: UP + 0.95, w: 1.4, h: 1.5, k: 'win3' as const },
      { x: 8.2, y: UP + 0.95, w: 1.4, h: 1.5, k: 'win3' as const },
    ];
    // Zimmer je Geschoss: vorn 1 bis 4, hinten 5 bis 8. Offen sind nur die, in denen es etwas zu finden gibt
    const X: [number, number][] = [
        [-21.9, -16.4],
        [-16, -10.5],
        [10.5, 16],
        [16.4, 21.9],
      ],
      room = (i: number, tint: RGB): Room => ({
        x0: X[i % 4][0],
        x1: X[i % 4][1],
        z0: i < 4 ? 1.4 : -5.65,
        z1: i < 4 ? 5.65 : -1.4,
        h: 2.75,
        floor: 'woodF',
        dado: DADO.none,
        tint,
      }),
      mid = (i: number): number => (X[i % 4][0] + X[i % 4][1]) / 2 - 1.2,
      gap = (i: number) => ({
        x0: mid(i) - 0.5,
        x1: mid(i) + 0.5,
        z0: i < 4 ? 1.1 : -1.4,
        z1: i < 4 ? 1.4 : -1.1,
        h: 2.1,
        door: 'wood' as const,
      }),
      low = [2, 5],
      high = [0, 1, 2, 3];
    const S = hall(b, 0, -6, 0, {
      w: 48,
      d: 12,
      h: 6.9,
      mat: 'plasterY',
      tint: SUN,
      frame: [0.8, 0.78, 0.7],
      plinthMat: 'stone',
      lit,
      kind: 'culture',
      label: 'САНАТОРИЙ «ВОЛНА»',
      name: 'Санаторий',
      front,
      back: [
        ...row(12, 46, 1.05, 1.5, 1.55, 'win3', { skip: [5, 6] }),
        ...row(12, 46, UP + 0.95, 1.5, 1.55, 'win3', { skip: [5, 6] }),
        { x: 0, y: 2.2, w: 2.4, h: 2.6, k: 'tall' },
      ],
      left: [
        { x: 3.4, y: 1.05, w: 1.5, h: 1.5, k: 'win3' },
        { x: 0, y: UP + 0.06, w: 2.1, h: 2.3, k: 'hole' },
      ],
      right: [
        { x: 0, y: 0.08, w: 2.2, h: 2.3, k: 'hole' },
        { x: 0, y: UP + 0.06, w: 2.2, h: 2.3, k: 'hole' },
      ],
      plan: { solid: [-1, UP - 0.12], dado: DADO.ochre, light: [1, 0.8, 0.52] },
      rooms: [
        { x0: -22, x1: 22, z0: -1.1, z1: 1.1, h: 2.75, floor: 'lino' },
        { x0: -4.6, x1: 4.6, z0: 1.4, z1: 5.65, h: 2.75, floor: 'tile' },
        { x0: -4.4, x1: 4.4, z0: -5.65, z1: -1.4, h: UP + 0.05, floor: 'terr', noCeil: true },
        ...low.map((i) => room(i, i === 2 ? [0.78, 0.86, 0.8] : [0.9, 0.82, 0.7])),
      ],
      gaps: [
        { x0: -3.4, x1: 3.4, z0: 1.1, z1: 1.4, h: 2.6 },
        { x0: -0.85, x1: 0.85, z0: 5.65, z1: 6, h: 2.25, door: 'glass', double: true },
        { x0: -4.3, x1: -3.1, z0: -1.4, z1: -1.1, h: 2.2 },
        { x0: 22, x1: 24, z0: -1.05, z1: 1.05, h: 2.2, door: 'wood', double: true },
        ...low.map(gap),
      ],
    });
    const f = S.f;
    floorPlan(
      b,
      f,
      { w: 48, d: 12, solidH: 6.9 },
      [
        { x0: -22, x1: 22, z0: -1.1, z1: 1.1, h: 2.75, floor: 'lino' },
        { x0: -4.6, x1: 4.6, z0: 1.4, z1: 5.65, h: 2.75, floor: 'woodF' },
        { x0: -4.4, x1: 3, z0: -5.65, z1: -1.4, h: 2.75, noFloor: true },
        { x0: 3, x1: 4.4, z0: -5.65, z1: -1.4, h: 2.75, floor: 'terr' },
        ...high.map((i) =>
          room(
            i,
            (
              [
                [0.86, 0.8, 0.84],
                [0.78, 0.86, 0.88],
                [0.9, 0.86, 0.72],
                [0.82, 0.88, 0.78],
              ] as RGB[]
            )[i],
          ),
        ),
      ],
      [
        { x0: -3.4, x1: 3.4, z0: 1.1, z1: 1.4, h: 2.6 },
        { x0: -0.85, x1: 0.85, z0: 5.65, z1: 6, h: 2.2, door: 'glass', double: true },
        { x0: 3.1, x1: 4.3, z0: -1.4, z1: -1.1, h: 2.2 },
        { x0: 22, x1: 24, z0: -1.05, z1: 1.05, h: 2.2, door: 'wood', double: true },
        { x0: -24, x1: -22, z0: -1.05, z1: 1.05, h: 2.2 },
        ...high.map(gap),
        ...high.map((i) => ({
          x0: (X[i][0] + X[i][1]) / 2 - 1.15,
          x1: (X[i][0] + X[i][1]) / 2 - 0.05,
          z0: 5.65,
          z1: 6,
          h: 2.15,
          door: 'glass' as const,
        })),
      ],
      S.zone,
      { y: UP, solid: [UP - 0.1, 6.9], dado: DADO.ochre, light: [1, 0.8, 0.52] },
    );
    b.within(S.zone, () => {
      // Treppe hinten: 6 m Lauf nach Osten, oben ein Podest
      const g = f.sub(0, 0, -4.75, Math.PI / 2);
      flight(b, g, -0.8, 0.8, -3, 3, 0.12, UP, (q, k) => stairsVis(q, k, -0.8, 0.8, -3, 3, 0.12, UP, 'terr'), [true, false]);
      railing(
        b,
        g,
        [
          [-0.76, 0.12, -3],
          [-0.76, UP, 3],
        ],
        0.95,
        0.4,
      );
      railing(
        b,
        f,
        [
          [3.02, UP, -3.95],
          [3.02, UP, -1.45],
        ],
        0.95,
      );
      b.solid(f, 3.02, -2.7, 0.1, 2.6, UP, UP + 1, { see: true });
      notice(b, f, -4.38, 1.7, -3.2, Math.PI / 2, 1.2, 0.9, 'РАСПОРЯДОК ДНЯ');
      // Aufnahme mit Schluesselbrett
      b.box(f, 'woodD', -3.1, 0.67, 3.9, 0.7, 1.1, 2.6, { tint: [0.68, 0.48, 0.32] });
      b.box(f, 'marble', -3.1, 1.24, 3.9, 0.84, 0.05, 2.74, { tint: [0.8, 0.76, 0.7] });
      b.solid(f, -3.1, 3.9, 0.74, 2.6, 0, 1.25, { see: true });
      b.prop('painted_wooden_chair_01', f, -3.95, 0.12, 3.8, 1.4, { s: 1 });
      const k = f.sub(-1.9, 0, 1.44, 0);
      // Brett haengt an der Flurwand der Halle, Blick nach Sueden
      void k;
      b.box(f, 'woodD', 4.56, 1.68, 3.5, 0.05, 1.0, 1.42, { tint: [0.6, 0.42, 0.28] });
      b.sign(f, 'КЛЮЧИ', 'plate', 4.53, 2.32, 3.5, 0.5, 0.16, -Math.PI / 2);
      b.use('board', f, 4.5, 1.6, 3.5, -Math.PI / 2);
      baseLight(b, f.sub(4.4, 0, 3.5, -Math.PI / 2), 0, 2.5, 0.2, [1, 0.8, 0.5], 4, 5);
      b.sign(f, 'ПРИЁМ ОТДЫХАЮЩИХ', 'gold', -3.1, 2.45, 3.9, 2.4, 0.28, Math.PI / 2);
      b.prop('sofa_02', f, 2.6, 0.12, 5.05, Math.PI, { s: 1, box: [1.9, 0.9, 0.8] });
      b.prop('wall_clock', f, -4.56, 2.2, 2.2, Math.PI / 2, { s: 1 });
      b.locker(f, -4.26, 0.12, 5.1, Math.PI / 2);
      // Raeume
      const furnish = (i: number, y: number, no: number, t: RGB): void => {
        const [x0, x1] = X[i % 4],
          back = i >= 4,
          s = back ? -1 : 1,
          m = bedroom(b, f, x1 - 1.05, y, s * 4.1, back ? 0 : Math.PI, t);
        b.use('desk' + no, m, 0, 0.66, 0.06, 0);
        b.prop('painted_wooden_cabinet', f, x0 + 0.42, y, s * 4.6, Math.PI / 2, { s: 1, box: [0.95, 0.5, 1.7] });
        b.locker(f, x0 + 0.34, y, s * 2.4, Math.PI / 2);
        b.prop('GreenChair_01', f, x1 - 2.7, y, s * 5.0, back ? 0.4 : 2.6, { s: 1 });
        b.box(f, 'cloth', (x0 + x1) / 2, y + 0.012, s * 3.4, 2.2, 0.014, 1.4, { tint: [0.6, 0.2, 0.16] });
      };
      furnish(2, 0.12, 103, [0.5, 0.62, 0.7]);
      furnish(5, 0.12, 106, [0.66, 0.5, 0.42]);
      furnish(0, UP, 205, [0.7, 0.66, 0.44]);
      furnish(1, UP, 202, [0.44, 0.6, 0.56]);
      furnish(2, UP, 207, [0.66, 0.42, 0.44]);
      furnish(3, UP, 208, [0.52, 0.56, 0.72]);
      // Tuerschilder und verschlossene Zimmer
      const plate = (i: number, y: number, no: number, open: boolean): void => {
        const back = i >= 4,
          z = back ? -1.085 : 1.085,
          x = mid(i);
        if (!open) {
          b.box(f, 'woodD', x, y + 1.05, z, 1.0, 2.1, 0.05, { tint: [0.62, 0.42, 0.28] });
          b.box(f, 'chrome', x + 0.38, y + 1.05, z - Math.sign(z) * 0.04, 0.1, 0.03, 0.05);
        }
        b.sign(f, String(no), 'plate', x + 0.8, y + 1.75, z, 0.34, 0.2, back ? 0 : Math.PI);
      };
      for (let i = 0; i < 8; i++) {
        plate(i, 0.12, [101, 102, 103, 104, 105, 106, 107, 108][i], low.includes(i));
        // Oben tragen die Balkonzimmer die Nummern, die auf den Boegen stehen
        plate(i, UP, [205, 202, 207, 208, 201, 203, 204, 206][i], high.includes(i));
      }
      // Vorhaenge in den vier Flurboegen: Holzrahmen fest, Stoff beweglich
      for (const [i, x, y] of [
        [0, -7.6, 0.12],
        [1, 7.6, 0.12],
        [2, -7.6, UP],
        [3, 7.6, UP],
      ] as const) {
        for (const s of [-1, 1]) b.box(f, 'woodD', x, y + 1.3, s * 1.06, 0.18, 2.6, 0.08, { tint: [0.5, 0.36, 0.26] });
        b.box(f, 'woodD', x, y + 2.66, 0, 0.18, 0.14, 2.2, { tint: [0.5, 0.36, 0.26] });
        b.solid(f, x, 0, 0.06, 2.14, y, y + 2.56, { soft: true, tag: 'curtain' + i });
        b.use('curtain' + i, f, x, y + 1.35, 1.02, Math.PI);
      }
      for (const [x, y] of [
        [-18, 0.12],
        [18.4, 0.12],
        [-9.2, UP],
        [9.4, UP],
      ] as const)
        radiator(b, f, x, y, 1.09, Math.PI);
      b.sign(f, 'ТИХИЙ ЧАС', 'dark', 0, UP + 2.45, 1.42, 1.5, 0.26, 0);
      notice(b, f, -21.97, 1.7, 0.92, Math.PI / 2, 0.1, 0.1, '');
    });
    // Balkon ueber die ganze Front, unten eine Loggia
    const G = S.F;
    b.box(G, 'concrete', 0, UP - 0.12, 0.9, 46, 0.2, 1.8, { tint: [0.9, 0.86, 0.74] });
    b.walk(G, 0, 0.9, 46, 1.86, UP, UP, 'stone');
    b.solid(G, 0, 0.95, 46, 1.7, UP - 0.22, UP - 0.04, { see: true });
    balustrade(
      b,
      [
        [-23, 1.72],
        [23, 1.72],
      ],
      0.95,
      [0.9, 0.86, 0.74],
      UP,
    );
    for (const s of [-1, 1]) {
      b.box(G, 'plaster2', s * 22.9, UP + 0.5, 0.9, 0.2, 1, 1.8, { tint: [0.9, 0.86, 0.74] });
      b.solid(G, s * 22.9, 0.9, 0.2, 1.9, UP - 0.2, UP + 1, { see: true });
    }
    for (let x = -21; x <= 21; x += 6) if (Math.abs(x) > 2) pillar(b, G, x, 1.55, UP - 0.2, 0.2, 'plaster2', [0.92, 0.88, 0.76]);
    for (const x of [-17, -6, 6, 17]) {
      b.box(G, 'enamel', x, UP + 2.3, 0.1, 0.2, 0.2, 0.12, { tint: [0.8, 0.76, 0.6] });
      b.box(G, 'glow', x, UP + 2.2, 0.16, 0.16, 0.14, 0.08, { tint: [1, 0.78, 0.46] });
      b.lamp(G, x, UP + 2.2, 0.7, [1, 0.8, 0.5], 9, 9);
    }
    b.sign(G, 'САНАТОРИЙ «ВОЛНА»', 'neon', 0, 6.35, 0.08, 9.5, 0.8);
    b.lamp(G, 0, 2.7, 1.2, AMBER, 11, 11);
    b.sign(G, 'ВХОД', 'shop', 0, 2.62, 0.05, 1.3, 0.28);
    // ------------------------------------------------ Speisesaal
    const E = hall(b, 33, -5, 0, {
      w: 18,
      d: 14,
      h: 6.6,
      mat: 'plasterY',
      tint: [1.0, 0.92, 0.7],
      frame: [0.8, 0.78, 0.7],
      plinthMat: 'stone',
      name: 'Столовая',
      kind: 'culture',
      label: 'СТОЛОВАЯ',
      lit: 0.5,
      front: [
        ...[-6.2, -2.2, 6].map((x) => ({ x, y: 0.7, w: 2.8, h: 3.9, k: 'tall' as const, lit: x > 0 })),
        { x: 2.4, y: 0.08, w: 1.8, h: 2.3, k: 'hole' },
      ],
      right: [
        { x: -3, y: 0.7, w: 2.6, h: 3.8, k: 'tall' },
        { x: 3, y: 0.7, w: 2.6, h: 3.8, k: 'tall' },
      ],
      back: [{ x: -4, y: 1.4, w: 2.2, h: 1.6, k: 'win3' }],
      rooms: [
        { x0: -8.7, x1: 8.7, z0: -3.4, z1: 6.7, h: 5.9, floor: 'woodF', dado: DADO.red },
        { x0: -2, x1: 8.7, z0: -6.7, z1: -3.8, h: 2.9, floor: 'tile', dado: DADO.none, wall: 'tileW' },
      ],
      gaps: [
        { x0: -9, x1: -8.7, z0: -2.1, z1: 0.1, h: 5.8 },
        { x0: 1.5, x1: 3.3, z0: 6.7, z1: 7, h: 2.3, door: 'glass', double: true },
        { x0: 5.2, x1: 6.4, z0: -3.8, z1: -3.4, h: 2.2 },
      ],
    });
    b.within(E.zone, () => {
      const g = E.f;
      // Empore am Durchgang und Treppe hinunter in den Saal
      b.box(g, 'woodD', -7.95, UP - 0.1, -1.0, 1.9, 0.18, 2.3, { tint: [0.5, 0.36, 0.26] });
      b.walk(g, -7.95, -1, 2.0, 2.3, UP, UP, 'wood');
      b.solid(g, -7.95, -1, 1.8, 2.2, UP - 0.2, UP - 0.05, { see: true });
      flight(b, g, -8.65, -7.05, 0.1, 6.1, UP, 0.12, (q, k) => stairsVis(q, k, -8.65, -7.05, 6.1, 0.1, 0.12, UP, 'woodF'), [false, true]);
      railing(
        b,
        g,
        [
          [-7.05, UP, -2.1],
          [-7.05, UP, 0.1],
          [-7.1, 0.12, 6.1],
        ],
        0.95,
        0.3,
      );
      railing(
        b,
        g,
        [
          [-8.65, UP, -2.12],
          [-7.05, UP, -2.12],
        ],
        0.95,
        0.3,
      );
      b.solid(g, -7.05, -1, 0.1, 2.2, UP, UP + 1, { see: true });
      b.solid(g, -7.9, -2.14, 1.8, 0.1, UP, UP + 1, { see: true });
      for (const [x, z, r] of [
        [-3.4, -0.8, 0.2],
        [0.6, 1.4, -0.3],
        [4.6, -0.6, 0.1],
        [-3.8, 3.4, -0.1],
        [6, 3.2, 0.4],
      ] as const) {
        table(b, g, x, 0.12, z, r, 2);
        b.box(g, 'cloth', x, 0.905, z, 1.3, 0.012, 0.9, { ry: r, tint: [1.7, 1.66, 1.5] });
      }
      // Verstreute und umgekippte Stuehle
      for (const [x, z, r] of [
        [-1.4, 4.6, 2.2],
        [2.6, 3.7, 0.7],
        [-5.2, 0.8, 4],
        [7.4, 0.9, 1.2],
      ] as const)
        b.prop('painted_wooden_chair_01', g, x, 0.12, z, r, { s: 1 });
      b.box(g, 'tileW', -1.6, 1.05, -3.42, 5, 0.5, 0.1, { tint: [0.8, 0.8, 0.76] });
      b.sign(g, 'РАЗДАЧА', 'shop', -1.6, 2.3, -3.37, 2, 0.36);
      b.box(g, 'chrome', 1.4, 0.95, -5.4, 4.2, 0.08, 0.9, { tint: [0.6, 0.6, 0.58] });
      b.box(g, 'metal', 1.4, 0.5, -5.4, 4.1, 0.85, 0.8, { tint: [0.6, 0.62, 0.62] });
      b.solid(g, 1.4, -5.4, 4.2, 0.9, 0, 1, { see: true });
      b.locker(g, 8.35, 0.12, -4.6, -Math.PI / 2);
      b.locker(g, 8.35, 0.12, 5.6, -Math.PI / 2);
    });
    b.lamp(E.F, 2.4, 2.8, 1.3, AMBER, 10, 11);
    b.sign(E.F, 'СТОЛОВАЯ', 'neon', 0, 5.4, 0.08, 4.4, 0.7);
    // ------------------------------------------------ Garten und Becken
    const P = b.frame(POOL.x, POOL.z, 0, 0);
    for (const s of [-1, 1]) {
      const z = (s * (POOL.d + 1.2)) / 2;
      b.box(P, 'tileW', 0, -0.75, z, POOL.w + 0.4, 2.0, 1.3, { tint: [0.62, 0.78, 0.82] });
      b.box(P, 'plaster2', 0, 0.27, z, POOL.w + 0.8, 0.1, 1.5, { tint: [0.84, 0.8, 0.7] });
      b.solid(P, 0, z, POOL.w + 0.4, 1.3, -2, 0.3, { see: true });
      b.solid(P, 0, z + (s * 1.3) / 2, POOL.w, 0.06, 0, 1.0, { see: true });
    }
    for (let i = 0; i < 12; i++) {
      const a = -POOL.w / 2 + (i * POOL.w) / 12,
        c = a + POOL.w / 12,
        h = (x: number): number => base(POOL.x + x, POOL.z) + 0.05;
      b.quad(P, 'tileW', [a, h(a), 4.05], [c, h(c), 4.05], [c, h(c), -4.05], [a, h(a), -4.05], {
        tint: i % 2 ? [0.5, 0.7, 0.76] : [0.56, 0.76, 0.8],
      });
    }
    b.sign(P, 'КУПАНИЕ ЗАПРЕЩЕНО', 'plate', 5.2, 0.9, 5.3, 1.3, 0.3);
    b.box(P, 'metal', 5.2, 0.5, 5.27, 0.05, 1, 0.05, { tint: [0.6, 0.6, 0.56] });
    b.mapRect('plaza', P, 0, 0, POOL.w, POOL.d);
    for (const [x, z, r] of [
      [-9, 6.4, 3.0],
      [-6.8, 6.7, 3.3],
      [-2, 6.6, 3.1],
      [4, -6.4, 0.1],
      [-5, -6.3, -0.2],
    ] as const)
      lounger(b, P, x, z, r);
    parasol(b, P, -8, 7.2, [0.62, 0.2, 0.14], true);
    parasol(b, P, 1.4, -7, [0.18, 0.36, 0.46]);
    for (const [x, z, w, d] of [
      [-9.6, 30.6, 14, 5.4],
      [11, 30.6, 15, 5.4],
      [13, 18, 17, 10],
      [-33.6, 14, 7, 13],
      [36, 22, 15, 15],
    ] as const)
      lawn(b, x, z, w, d);
    for (const [x, z, h] of [
      [-3.4, 7, 7.4],
      [3.4, 7, 7],
      [-3.6, 22, 7.8],
      [3.6, 22, 7.2],
      [-3.6, 33, 6.6],
      [3.8, 33.4, 7.6],
      [-15, 31, 6.8],
      [16, 31, 7.2],
      [8, 15.6, 7.6],
      [19, 20, 6.8],
      [31, 25, 7.8],
      [40, 18, 7],
      [-34.6, 11, 7.6],
      [-33.4, 19, 6.8],
      [-24, 4.2, 7],
      [44, 32, 7.4],
      [-46, 32, 7.2],
    ] as const)
      palm(b, x, z, h);
    for (const [x, z] of [
      [-50.6, -30],
      [-22, -30],
      [-14, -30],
      [47, -6],
      [47, -12],
      [30, -20],
      [10, -20],
      [-10, -20],
    ] as const)
      cypress(b, x, z, 7 + b.r() * 2);
    monument(b, b.frame(13, 18, 0), 'sailor', { h: 1.6, s: 1.5, text: 'ЧЕРНОМОРЦАМ' });
    for (const [x, z, y] of [
      [-2.8, 14, Math.PI / 2],
      [2.8, 14, -Math.PI / 2],
      [-2.8, 28, Math.PI / 2],
      [2.8, 28, -Math.PI / 2],
      [-20, 35.2, 0],
      [20, 35.2, 0],
      [36, 35.2, 0],
    ] as const)
      bench(b, x, z, y);
    // ------------------------------------------------ Promenade und Meer
    water(b, -190, 190, 46.4, 190, -1.7);
    for (let x = -62; x < 64; x += 6.2) b.box(b.frame(x, 45.2, 0, 0), 'concrete', 0, -0.95, 0, 6.1, 2.1, 1.6, { tint: [0.7, 0.68, 0.6] });
    balustrade(
      b,
      [
        [-52, 43.6],
        [50, 43.6],
      ],
      0.95,
      [0.86, 0.83, 0.74],
      0,
    );
    cureWing(b);
    laundryYard(b);
    archive(b);
    gardenWall(b);
    // Pfoertnerhaus am Westende der Promenade: hier haengt der Schichtzettel
    kiosk(b, -46.4, 32.4, Math.PI / 2, 'ПРОХОДНАЯ', [0.86, 0.82, 0.66]);
    const q0 = b.frame(-43.2, 30.2, Math.PI / 2);
    b.box(q0, 'woodG', 0, 1.3, -0.04, 0.9, 1.1, 0.06, { tint: [0.6, 0.48, 0.34] });
    for (const s of [-1, 1]) b.box(q0, 'woodG', s * 0.4, 0.4, -0.04, 0.07, 0.8, 0.06, { tint: [0.6, 0.48, 0.34] });
    b.solid(q0, 0, -0.04, 0.9, 0.12, 0, 1.9, { see: true });
    b.use('schicht', q0, 0, 1.35, 0.04, 0);
    baseLight(b, q0, 0, 2.3, 0.6, AMBER, 5, 6);
    hipWall(b, [-24.2, 11.4], [-24.2, 24.4], [-24.2, 18], Math.PI / 2);
    hipWall(b, [30, 34.4], [43.6, 34.4], [36.6, 34.4], 0);
    kiosk(b, -30, 41.2, Math.PI, 'МОРОЖЕНОЕ', [0.4, 0.62, 0.66]);
    sodaMachine(b, b.frame(-22, 35, 0), 0, 0);
    phoneBooth(b, b.frame(24, 35.4, 0), 0, 0);
    for (let i = 0; i < 4; i++) {
      // Umkleiden am Strandaufgang
      const c = b.frame(32 + i * 2.1, 41.6, Math.PI);
      b.box(c, 'woodG', 0, 1.15, 0, 1.6, 2.3, 1.5, { tint: i % 2 ? [0.5, 0.66, 0.7] : [0.78, 0.74, 0.62] });
      b.box(c, 'woodD', 0, 1.0, 0.77, 0.8, 1.9, 0.04, { tint: [0.6, 0.6, 0.54] });
      b.solid(c, 0, 0, 1.6, 1.5, 0, 2.3);
    }
    b.locker(b.frame(41.4, 41.4, Math.PI), 0, 0, 0);
    awning(b, b.frame(-30, 40.2, Math.PI), 0, 2.7, 0, 3.4, 1.3, [0.18, 0.4, 0.5]);
    loudspeaker(b, 6.4, 34.6, Math.PI);
    loudspeaker(b, 30, 9.8, Math.PI);
    trash(b, b.frame(-18, 35, 0), 0, 0);
    trash(b, b.frame(4.2, 9.6, 0), 0, 0);
    lampRow(b, [-48, 35.6], [48, 35.6], 7, 0, { kind: 1, h: 4.2, int: 24, color: WHITEL, range: 14 });
    lamps(
      b,
      [
        [-2.6, 10.6, Math.PI / 2],
        [2.6, 18.6, -Math.PI / 2],
        [-2.6, 26, Math.PI / 2],
        [24.4, 14, Math.PI / 2],
        [24.4, 27, Math.PI / 2],
        [-29.4, 15, -Math.PI / 2],
        [43, 4, 0],
        [-29, -12, 0],
        [12, -17.6, 0],
        [40, -17.6, 0],
      ],
      { kind: 1, h: 3.6, int: 20, range: 13, color: WHITEL },
    );
    // ------------------------------------------------ Hinterhof und Rand
    block(b, -40, -35.6, 0, {
      len: 20,
      d: 11,
      style: 'plaster',
      floors: 3,
      tint: [0.92, 0.84, 0.72],
      lit: 0.12,
      entries: [{ bay: 2, num: 1, since16: true, locker: false, dado: DADO.blue, name: 'Дом персонала, подъезд 1' }],
    });
    b.locker(b.frame(-22, -12.7, Math.PI), 0, 0, 0);
    b.locker(b.frame(-27.6, 29.2, 0), 0, 0, 0);
    b.locker(b.frame(28.4, 12.2, 0), 0, 0, 0);
    busStop(b, 55.0, 22, -Math.PI / 2, 'САНАТОРИЙ', { modern: true });
    const xg = exitGate(b, 50, 8, -Math.PI / 2, { title: 'САНАТОРИЙ «ВОЛНА»', mat: 'plasterY', tint: [1, 0.9, 0.66], w: 4, h: 3.6 });
    void xg;
    perimeter(
      b,
      [
        [50, 4.95],
        [50, -42],
        [-52, -42],
        [-52, 43.6],
      ],
      'iron',
      2.2,
    );
    perimeter(
      b,
      [
        [50, 11.05],
        [50, 43.6],
      ],
      'iron',
      2.2,
    );
    fence(
      b,
      [
        [65, 60],
        [65, 0],
        [66.6, -14],
      ],
      'picket',
      1,
    );
    for (const [x, z, y, w, h] of [
      [-20, -60, 0.1, 40, 13],
      [34, -62, -0.12, 34, 15],
      [84, 26, -1.5, 30, 11],
      [-74, 6, 1.57, 44, 13],
    ] as const)
      farBlock(b, x, z, y, w, h, 12, 0.14, [0.44, 0.4, 0.34]);
    // Kaukasus hinter der Stadt; nach Sueden bleibt das Meer offen, nur ferne Schiffe und ein Leuchtfeuer
    farRidge(b, {
      r: 118,
      from: -96,
      to: 98,
      h: (d) => 15 + 7 * Math.sin(d * 0.07 + 0.6) + 4 * Math.sin(d * 0.19),
      haze: 0.3,
      jag: 2.4,
      step: 1.7,
    });
    farRidge(b, {
      r: 190,
      from: -104,
      to: 106,
      h: (d) => 44 + 14 * Math.sin(d * 0.045) + 8 * Math.sin(d * 0.13 + 2) + 4 * Math.sin(d * 0.31),
      haze: 0.72,
      step: 3,
    });
    skyline(b, { r: 92, from: -78, to: -22, y: 3, h: [6, 15], haze: 0.22, lit: 0.13, roof: 'mixed', gap: 0.25 });
    skyline(b, { r: 92, from: 18, to: 84, y: 3, h: [6, 17], haze: 0.22, lit: 0.13, roof: 'mixed', gap: 0.25 });
    farChurch(b, [-34, 104, 9], 12, 0.26);
    farMast(b, [48, 140, 26], 30, 0.5);
    farShip(b, [196, 178, -3], 62, 0.7);
    farShip(b, [152, 205, -4], 44, 0.84);
    lampDot(b, new Frame(118, 8, 96, -Math.PI * 0.8), 0, 0, 0, 0.4, 0.8, 1);
    street(b, LIFE);
    b.spawn = { x: -38, y: 0.3, z: 36.4, yaw: -Math.PI / 2 };
    b.landmarks.push(
      { x: 13, z: 18, name: 'МОРЯК' },
      { x: 0, z: 0, name: 'ВОЛНА' },
      { x: -44, z: 16, name: 'АРХИВ' },
      { x: -39, z: -21, name: 'ПРАЧЕЧНАЯ' },
    );
    b.label('НАБЕРЕЖНАЯ', 0, 41, 11);
    b.label('БАССЕЙН', POOL.x, POOL.z, 10);
    b.batteries.push({ x: 41, y: 0.3, z: -14 }, { x: -20, y: 0.3, z: -26 }, { x: 34, y: 0.3, z: 38 }, { x: -49.6, y: 0.3, z: -14 });
    b.patrol = [
      at(b, 0, 8),
      at(b, -20, 9),
      at(b, -27, -8),
      at(b, 10, -16),
      at(b, 45, -10),
      at(b, 36, 8),
      at(b, 26, 24),
      at(b, 4, 30),
      at(b, -26, 26),
      at(b, 0, -3, 0.12),
      at(b, -14, -6, 0.12),
      at(b, 16, -6, 0.12),
      at(b, 32, -3, 0.12),
      at(b, -14, -6, UP),
      at(b, 16, -6, UP),
      at(b, -36, -6, UP),
      at(b, -28, -22),
      at(b, -38, 10),
      at(b, -34, 26),
    ];
    b.watch = [
      at(b, 0, 12),
      at(b, 20, 9),
      at(b, -24, 9),
      at(b, 26, 32),
      at(b, -28, 20),
      at(b, 44, 0),
      at(b, 3, -3, 0.12),
      at(b, -20, -6, 0.12),
      at(b, 20, -6, UP),
      at(b, 0, -2, UP),
      at(b, 36, -2, 0.12),
      at(b, -36, 33),
      at(b, -30, -20),
      at(b, -40, -6, UP),
      at(b, 40, 36),
    ];
  },
};
