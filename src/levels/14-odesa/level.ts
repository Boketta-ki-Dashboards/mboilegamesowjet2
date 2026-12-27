import type { LevelDef } from '../types';
import { at } from '../types';
import { archHouse, block, hall } from '../../world/kit-building';
import { DADO, notice, radiator, railing } from '../../world/kit-interior';
import {
  bench,
  busStop,
  crates,
  fence,
  kiosk,
  loudspeaker,
  monument,
  outdoorStairs,
  phoneBooth,
  rails,
  ship,
  sodaMachine,
  trash,
  truck,
  AMBER,
  COOL,
  WHITEL,
} from '../../world/kit-props';
import { balustrade, leafTree } from '../../world/kit-south';
import { baseLight } from '../../world/kit-light';
import { coats, desk, exitGate, farBlock, lampRow, lamps, perimeter, stock, table, terrace, water } from '../common';
import { smooth } from '../../engine/math';
import { farChurch, farCrane, farRidge, farShip, lampDot, skyline } from '../../world/kit-far';
import { put, street } from '../../world/life';
import { Frame, type WorldBuilder } from '../../world/builder';
import { LIFE } from './life';
import type { RGB } from '../../world/materials';
import { CRANE, CRATES, Odesa } from './mission';
import { night } from './night';

const H2 = 9,
  H1 = 4.5;
/** Sueden = Oberstadt (9 m), Mitte = Zollhof (4,5 m), Norden = Kai (0 m), dahinter das Meer. */
const base = (_x: number, z: number): number =>
  H1 * smooth(-13.8, -12.6, z) + (H2 - H1) * smooth(18.2, 19.4, z) - 3 * smooth(-46.6, -48.4, z);
const WARM: [number, number, number] = [0.84, 0.72, 0.54];
/** Kranfuehrerstand auf der Hoehe des Zollhofs: offener Steg von Sueden, Eisentreppe aus dem Werkstatthof von Westen. */
const ST = { x: 13, z: -29.4, y: H1 };
function craneStand(b: WorldBuilder): void {
  const g = new Frame(ST.x, 0, ST.z, 0),
    T: RGB = [0.42, 0.34, 0.16];
  const rail = (x0: number, z0: number, x1: number, z1: number): void => {
    railing(
      b,
      g,
      [
        [x0, ST.y, z0],
        [x1, ST.y, z1],
      ],
      1.0,
      0.5,
      false,
    );
    b.solid(g, (x0 + x1) / 2, (z0 + z1) / 2, Math.max(0.1, Math.abs(x1 - x0)), Math.max(0.1, Math.abs(z1 - z0)), ST.y - 0.2, ST.y + 1.05, {
      see: true,
    });
  };
  // Plattform
  b.box(g, 'metal', 0, ST.y - 0.08, 0, 4.8, 0.14, 3.2, { tint: [0.34, 0.35, 0.35] });
  b.walk(g, 0, 0, 4.8, 3.2, ST.y, ST.y, 'metal');
  b.solid(g, 0, 0, 4.7, 3.1, ST.y - 0.3, ST.y - 0.06, { see: true });
  for (const x of [-2.2, 2.2])
    for (const z of [-1.4, 1.4]) {
      b.box(g, 'mpaint', x, ST.y / 2, z, 0.18, ST.y, 0.18, { tint: T });
      b.solid(g, x, z, 0.24, 0.24, 0, ST.y, { see: true });
    }
  rail(-2.35, -1.55, 2.35, -1.55);
  rail(2.35, -1.55, 2.35, 1.55);
  rail(1.1, 1.55, 2.35, 1.55);
  rail(-2.35, 1.55, -1.1, 1.55);
  rail(-2.35, 0.95, -2.35, 1.55);
  // Dach und Rueckwand gegen den Regen, zum Wasser offen
  b.box(g, 'corr', 0.7, ST.y + 2.6, -0.5, 3.8, 0.08, 2.5, { tint: [0.4, 0.42, 0.4], rx: 0.06 });
  b.roofMask(g, 0.7, -0.5, 3.8, 2.5, ST.y + 2.5);
  for (const x of [-1.1, 2.3]) for (const z of [-1.5, 0.5]) b.box(g, 'mpaint', x, ST.y + 1.3, z, 0.08, 2.6, 0.08, { tint: T });
  b.box(g, 'woodG', 2.28, ST.y + 1.75, -0.5, 0.05, 1.3, 1.9, { tint: [0.5, 0.46, 0.38] });
  const P = g.sub(0.5, ST.y, -1.05, Math.PI);
  b.box(P, 'mgreen', 0, 0.58, 0, 1.7, 1.12, 0.42, { tint: [0.46, 0.5, 0.44] });
  b.solid(P, 0, 0, 1.7, 0.42, 0, 1.14, { see: true });
  const Q = g.sub(0.5, ST.y, -1.05, 0);
  b.sign(Q, 'К МОРЮ', 'plate', -0.44, 0.86, 0.22, 0.7, 0.17);
  b.sign(Q, 'К СКЛАДУ', 'plate', 0.44, 0.86, 0.22, 0.7, 0.17);
  b.use('left', Q, -0.44, 1.2, 0.14, 0);
  b.use('right', Q, 0.44, 1.2, 0.14, 0);
  baseLight(b, Q, 0, 2.3, 0.5, [1, 0.8, 0.5], 9, 9);
  b.label('КРАН № 2', ST.x, ST.z - 5, 8);
  // Steg vom Zollhof
  const L = -12.4 - (ST.z + 1.6),
    s = new Frame(ST.x, 0, ST.z + 1.6 + L / 2, 0);
  b.box(s, 'woodG', 0, ST.y - 0.05, 0, 2.0, 0.1, L, { tint: [0.5, 0.42, 0.32] });
  b.box(s, 'mpaint', 0, ST.y - 0.2, 0, 2.1, 0.18, L, { tint: T });
  b.walk(s, 0, 0, 2.0, L + 0.5, ST.y + 0.01, ST.y + 0.01, 'wood');
  b.solid(s, 0, 0, 2.0, L, ST.y - 0.34, ST.y - 0.08, { see: true });
  for (const k of [-1, 1]) {
    railing(
      b,
      s,
      [
        [k * 1.02, ST.y, -L / 2],
        [k * 1.02, ST.y, L / 2 - 0.7],
      ],
      1.0,
      0.7,
      false,
    );
    b.solid(s, k * 1.05, -0.35, 0.1, L - 0.7, ST.y - 0.2, ST.y + 1.05, { see: true });
    for (const z of [-3.6, 3.2]) {
      b.box(s, 'mpaint', k * 0.92, ST.y / 2 - 0.1, z, 0.16, ST.y, 0.16, { tint: T });
      b.solid(s, k * 0.92, z, 0.2, 0.2, 0, ST.y - 0.3, { see: true });
    }
  }
  b.mapRect('stairs', s, 0, 0, 2, L);
  b.lamp(s, 0, ST.y + 3.0, 3, COOL, 13, 12);
  b.box(s, 'mpaint', 1.1, ST.y + 1.5, 3, 0.07, 3.1, 0.07, { tint: T });
  b.box(s, 'glow', 0.6, ST.y + 3.05, 3, 0.5, 0.06, 0.14, { tint: [0.86, 0.95, 1] });
  // Eisentreppe aus dem Werkstatthof
  outdoorStairs(b, 7.0, -29.6, -Math.PI / 2, 1.8, 7.2, 0, ST.y, 'metal', 'metal');
  b.solid(new Frame(9.4, 0, -29.6, 0), 0, 0, 2.4, 1.8, -1, 2.7, { see: true });
}
/** Halle 7 zum Durchgehen und der Werkstatthof dahinter. */
function workshopYard(b: WorldBuilder): void {
  const H = hall(b, -8, -33.6, 0, {
      w: 14,
      d: 8,
      h: 6.2,
      mat: 'brickR',
      tint: [0.66, 0.6, 0.54],
      roof: 'barrel',
      name: 'Склад 7',
      lit: 0.2,
      front: [
        { x: -3.4, y: 0.06, w: 2.6, h: 3, k: 'hole' },
        { x: 3.4, y: 3.4, w: 3, h: 1.2, k: 'factory' },
      ],
      back: [{ x: 3.4, y: 3.4, w: 3, h: 1.2, k: 'factory' }],
      right: [{ x: 1.4, y: 0.06, w: 2, h: 2.5, k: 'hole' }],
      left: [{ x: 0.6, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }],
      label: 'СКЛАД 7',
      rooms: [{ x0: -6.7, x1: 6.7, z0: -3.7, z1: 3.7, h: 4.6, floor: 'concF', dado: DADO.none }],
      gaps: [
        { x0: -4.7, x1: -2.1, z0: 3.7, z1: 4, h: 3 },
        { x0: 6.7, x1: 7, z0: -2.4, z1: -0.4, h: 2.5 },
        { x0: -7, x1: -6.7, z0: -0.05, z1: 1.25, sill: 0.95, h: 1.35 },
      ],
    }),
    f = H.f;
  b.sign(H.B, 'СКЛАД 7', 'neon', 3.4, 5.2, 0.06, 3.6, 0.6);
  b.lamp(H.B, 0, 4.6, 1.6, COOL, 13, 13);
  b.lamp(H.F, -3.4, 3.4, 1.2, AMBER, 9, 9);
  const q = H.B.sub(-1.2, 0, 0.03);
  b.box(q, 'enamel', 0, 1.65, 0.02, 1.3, 1.3, 0.04, { tint: [0.84, 0.8, 0.68] });
  b.use('mark1', q, 0, 1.6, 0.08, 0);
  baseLight(b, q, 0, 2.7, 0.4, [1, 0.82, 0.55], 6, 7);
  b.within(H.zone, () => {
    b.vault('window', new Frame(f.x, f.y + 0.12, f.z, 0), -6.85, 0.6, -Math.PI / 2, 1.2, 0.95, 0.9);
    for (const [x, z, h] of [
      [1.4, 2.4, 1.5],
      [2.6, 2.6, 0.9],
      [-0.6, -2.6, 1.4],
      [-2, -2.8, 0.8],
    ] as const) {
      b.box(f, 'woodG', x, 0.12 + h / 2, z, 1.15, h, 1.0, { tint: [0.62, 0.5, 0.34], ry: x * 0.05 });
      b.solid(f, x, z, 1.15, 1.0, 0, h + 0.12, h < 1.2 ? { see: true } : {});
    }
    stock(b, f, -6.2, -2.6, Math.PI / 2);
    b.locker(f, 5.2, 0.12, -3.3, 0);
    put(b, f, 'sackkarre', 4.9, 0.12, 2.9, 2.7);
    put(b, f, 'trommel', 5.6, 0.12, 1.4, 0.4);
    baseLight(b, f, 0, 4.2, 0, [1, 0.78, 0.5], 9, 10);
  });
  // Werkstatthof: Mauer, Durchlass zum Kai, Uebersteigstelle nach Sueden
  fence(
    b,
    [
      [-1, -37.2],
      [5.2, -37.2],
    ],
    'concrete',
    2.4,
  );
  fence(
    b,
    [
      [7.8, -37.2],
      [10.8, -37.2],
    ],
    'concrete',
    2.4,
  );
  fence(
    b,
    [
      [10.8, -37.2],
      [10.8, -31.2],
    ],
    'concrete',
    2.4,
  );
  fence(
    b,
    [
      [10.8, -27.8],
      [10.8, -25.8],
    ],
    'concrete',
    2.4,
  );
  fence(
    b,
    [
      [-1, -29.6],
      [-1, -25.8],
    ],
    'concrete',
    2.4,
  );
  const w = b.frame(4.9, -25.8, 0);
  b.box(w, 'brickR', 0, 0.45, 0, 11.8, 0.96, 0.38, { tint: [0.62, 0.5, 0.42] });
  b.box(w, 'concrete', 0, 0.95, 0, 11.9, 0.06, 0.5, { tint: [0.62, 0.6, 0.54] });
  b.solid(w, 0, 0, 11.8, 0.42, -1, 0.97, { see: true });
  b.mapPolys.push({
    kind: 'fence',
    pts: [
      [-1, -25.8],
      [10.8, -25.8],
    ],
    w: 0.7,
  });
  b.vault('wall', b.frame(1.6, -25.8, 0, 0), 0, 0, 0, 1.8, 0.97);
  const g = b.frame(5, -31, 0, 0);
  put(b, g, 'werkbank', -0.4, 0, -5.5, 0);
  put(b, g, 'reifen', 3.6, 0, -4.6, 0.6);
  put(b, g, 'trommel', -4.6, 0, 3.6, 0.3);
  b.sign(b.frame(4.2, -36.98, 0), 'МАСТЕРСКИЕ', 'plate', 0, 1.8, 0, 1.7, 0.28);
  b.label('МАСТЕРСКИЕ', 5, -33, 7);
}
/** Verzweigter Schuppen zwischen den Hallen: drei Raeume, vier Zugaenge und ein Fenster. */
function maze(b: WorldBuilder): void {
  const H = hall(b, -31, -33, 0, {
      w: 20,
      d: 11,
      h: 4.8,
      mat: 'woodG',
      tint: [0.6, 0.5, 0.36],
      roof: 'gable',
      name: 'Сарай',
      lit: 0.15,
      front: [
        { x: 0, y: 0.06, w: 2, h: 2.5, k: 'hole' },
        { x: 6, y: 1.5, w: 1.6, h: 1.1, k: 'win3' },
      ],
      back: [
        { x: 6.5, y: 0.06, w: 1.8, h: 2.4, k: 'hole' },
        { x: -6.4, y: 0.95, w: 1.3, h: 1.35, k: 'hole' },
      ],
      left: [{ x: 2.4, y: 0.06, w: 1.8, h: 2.4, k: 'hole' }],
      right: [{ x: 2.4, y: 0.06, w: 1.8, h: 2.4, k: 'hole' }],
      rooms: [
        { x0: -9.7, x1: -3.6, z0: -5.2, z1: 5.2, h: 3.4, floor: 'woodF', dado: DADO.none },
        { x0: -3.3, x1: 3.3, z0: -5.2, z1: 5.2, h: 3.4, floor: 'woodF', dado: DADO.none },
        { x0: 3.6, x1: 9.7, z0: -5.2, z1: 5.2, h: 3.4, floor: 'woodF', dado: DADO.none },
      ],
      gaps: [
        { x0: -1, x1: 1, z0: 5.2, z1: 5.5, h: 2.5 },
        { x0: -7.4, x1: -5.6, z0: -5.5, z1: -5.2, h: 2.4 },
        { x0: 5.75, x1: 7.05, z0: -5.5, z1: -5.2, sill: 0.95, h: 1.35 },
        { x0: -10, x1: -9.7, z0: 1.5, z1: 3.3, h: 2.4 },
        { x0: 9.7, x1: 10, z0: -3.3, z1: -1.5, h: 2.4 },
        { x0: -3.6, x1: -3.3, z0: -3.6, z1: -2, h: 2.4 },
        { x0: 3.3, x1: 3.6, z0: 2, z1: 3.6, h: 2.4 },
      ],
    }),
    f = H.f;
  b.sign(H.F, 'СЕТИ · КАНАТЫ', 'plate', 0, 3.1, 0.05, 2.6, 0.34);
  b.lamp(H.F, 0, 2.9, 1.0, AMBER, 8, 8);
  b.label('СЕТИ', -31, -33, 8);
  b.within(H.zone, () => {
    b.vault('window', new Frame(f.x, f.y + 0.12, f.z, 0), 6.4, -5.35, 0, 1.2, 0.95, 0.9);
    for (const [x, z] of [
      [-6.6, 0.4],
      [0, -1.4],
      [6.4, 0.6],
    ] as const)
      baseLight(b, f, x, 3.0, z, [1, 0.76, 0.46], 6, 7);
    put(b, f, 'netze', -7.6, 0.12, 4.4, Math.PI);
    put(b, f, 'netze', 8.6, 0.12, 4.4, Math.PI);
    put(b, f, 'boot', 0, 0.12, -4.0, 0.1);
    put(b, f, 'tau', -4.6, 0.12, 4.4, 0);
    put(b, f, 'tau', 2.3, 0.12, 0.6, 1);
    put(b, f, 'packkisten', 5, 0.12, -4.6, 0);
    put(b, f, 'laterneholz', 2.6, 0.12, 4.6, 0);
    for (const [x, z, w, d] of [
      [-6.6, -1.2, 2.6, 0.7],
      [6.4, -0.8, 0.7, 2.6],
    ] as const) {
      b.box(f, 'woodD', x, 0.9, z, w, 1.6, d, { tint: [0.44, 0.34, 0.24] });
      b.solid(f, x, z, w, d, 0, 1.75);
    }
    b.locker(f, -9.35, 0.12, -4.4, Math.PI / 2);
    b.locker(f, 9.35, 0.12, 1.2, -Math.PI / 2);
  });
}
/** Pfoertnerhaus der Oberstadt mit der Schichtkarte; das Fenster geht zum Hang hinaus. */
function porter(b: WorldBuilder): void {
  const H = hall(b, 33, 27, 0, {
      w: 8,
      d: 6,
      h: 3.9,
      mat: 'stone',
      tint: WARM,
      roof: 'gable',
      name: 'Проходная порта',
      lit: 0.7,
      front: [
        { x: -1.4, y: 0.08, w: 1.4, h: 2.3, k: 'hole' },
        { x: 1.7, y: 1.05, w: 2, h: 1.4, k: 'win3', lit: true },
      ],
      back: [{ x: -1.6, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }],
      rooms: [{ x0: -3.7, x1: 3.7, z0: -2.7, z1: 2.7, h: 2.9, floor: 'woodF', dado: DADO.blue }],
      gaps: [
        { x0: -2.05, x1: -0.75, z0: 2.7, z1: 3, h: 2.2, door: 'wood' },
        { x0: 0.95, x1: 2.25, z0: -3, z1: -2.7, sill: 0.95, h: 1.35 },
      ],
    }),
    f = H.f;
  b.sign(H.F, 'ПРОХОДНАЯ', 'shop', -1.4, 2.85, 0.05, 2, 0.32);
  b.lamp(H.F, -1.4, 2.7, 0.9, AMBER, 9, 10);
  b.label('ПРОХОДНАЯ', 33, 27, 8);
  b.landmarks.push({ x: 33, z: 27, name: 'ПРОХОДНАЯ' });
  b.within(H.zone, () => {
    b.vault('window', new Frame(f.x, f.y + 0.12, f.z, 0), 1.6, -2.85, 0, 1.2, 0.95, 0.9);
    desk(b, f, 2.4, 0.12, 1.8, Math.PI, true);
    b.use('schicht', f, -3.62, 1.55, -0.4, Math.PI / 2);
    baseLight(b, f.sub(-3.4, 0, -0.4, Math.PI / 2), 0, 2.5, 0.4, [1, 0.8, 0.5], 4, 5);
    b.locker(f, 3.35, 0.12, -1.4, -Math.PI / 2);
    coats(b, f, -2.2, 0.12, -2.68, 0, 3);
    put(b, f, 'kontrolluhr', -3.6, 0.12, 1.4, Math.PI / 2);
    put(b, f, 'ausweisbrett', 0.2, 0.12, -2.66, 0);
  });
}
/** Westviertel: Netzmacher am Zollhof, neue Treppen nach oben und unten. */
function netmaker(b: WorldBuilder): void {
  const H = hall(b, -63, -4.4, 0, {
      w: 12,
      d: 8,
      h: 4.4,
      mat: 'stone',
      tint: [0.8, 0.7, 0.54],
      roof: 'gable',
      name: 'Сетевязальная',
      lit: 0.5,
      front: [
        { x: 2.6, y: 0.08, w: 1.6, h: 2.4, k: 'hole' },
        { x: -2.6, y: 1.05, w: 2.2, h: 1.5, k: 'win3', lit: true },
      ],
      left: [{ x: 0.4, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }],
      rooms: [{ x0: -5.7, x1: 5.7, z0: -3.7, z1: 3.7, h: 3.1, floor: 'woodF', dado: DADO.ochre }],
      gaps: [
        { x0: 1.8, x1: 3.4, z0: 3.7, z1: 4, h: 2.3, door: 'wood' },
        { x0: -6, x1: -5.7, z0: -0.25, z1: 1.05, sill: 0.95, h: 1.35 },
      ],
    }),
    f = H.f;
  b.sign(H.F, 'АРТЕЛЬ «ЧАЙКА»', 'shop', 2.6, 3.0, 0.05, 2.8, 0.36);
  b.lamp(H.F, 2.6, 2.8, 1.0, AMBER, 8, 9);
  b.label('АРТЕЛЬ', -63, -4.4, 8);
  b.within(H.zone, () => {
    b.vault('window', new Frame(f.x, f.y + 0.12, f.z, 0), -5.85, 0.4, -Math.PI / 2, 1.2, 0.95, 0.9);
    // Ein Kinderboot auf dem Tisch, zwei Tassen, ein Brief ohne Absender
    table(b, f, -0.6, 0.12, 0.8, 0.2, 2);
    b.prism(
      f.sub(-0.7, 0.92, 0.8, 0.5),
      'woodG',
      [
        [-0.22, 0],
        [0.22, 0],
        [0.16, 0.1],
        [-0.16, 0.1],
      ],
      -0.07,
      0.07,
      { tint: [0.5, 0.2, 0.14] },
    );
    b.box(f, 'flat', -0.3, 0.915, 0.62, 0.2, 0.006, 0.28, { ry: 0.4, tint: [0.84, 0.8, 0.68] });
    notice(b, f, 1.2, 1.6, -3.66, 0, 1.1, 0.8, 'СЫНУ');
    put(b, f, 'netze', -4.2, 0.12, -3.0, 0);
    put(b, f, 'tau', 4.6, 0.12, -2.8, 0);
    put(b, f, 'samowar', -4.6, 0.12, 2.9, Math.PI);
    put(b, f, 'laterneholz', 5.0, 0.12, 2.6, 0);
    b.locker(f, 5.35, 0.12, -0.6, -Math.PI / 2);
    baseLight(b, f, -0.6, 2.7, 0.8, [1, 0.78, 0.5], 7, 8);
  });
}
export const level: LevelDef = {
  num: 14,
  id: 'l14',
  slug: '14-odesa',
  date: '18. September 1976, 02:05',
  seed: 1976141,
  city: { de: 'Odessa', en: 'Odesa', ru: 'Одесса' },
  title: { de: 'Zwei am Hafen', en: 'Two at the Harbour', ru: 'Двое в порту' },
  mechanicText: {
    de: 'Sie sind zu zweit. Aber keiner von beiden weiß alles.',
    en: 'There are two of them. But neither knows everything.',
    ru: 'Их двое. Но ни один не знает всего.',
  },
  intro: {
    de: 'Der eine folgte mir. Der andere wartete schon am Tor.',
    en: 'One followed me. The other was already waiting at the gate.',
    ru: 'Один шёл за мной. Другой уже ждал у ворот.',
  },
  outro: {
    de: 'Vom Wasser aus standen sie zum ersten Mal nebeneinander.',
    en: 'From the water, for the first time, they stood side by side.',
    ru: 'С воды было видно: впервые они стояли рядом.',
  },
  exitText: { de: 'Durch das Kaitor zum Boot!', en: 'Through the quay gate to the boat!', ru: 'Через ворота причала к катеру!' },
  env: {
    fog: [0.068, 0.074, 0.078],
    fogDensity: 0.0175,
    skyTop: [0.018, 0.024, 0.036],
    skyLow: [0.1, 0.1, 0.1],
    hemiSky: [0.42, 0.46, 0.52],
    hemiGround: [0.26, 0.22, 0.16],
    hemi: 0.52,
    moon: [0.72, 0.74, 0.78],
    moonInt: 0.42,
    moonDir: [-0.5, 0.6, -0.5],
    weather: 'mist',
    precip: 0.25,
    wind: [0.7, -0.4],
    wet: 0.35,
    snowCover: 0,
    groundTex: 'cobblestone_floor_04',
    roadTex: 'asphalt_02',
    paveTex: 'square_concrete_pavers',
    pathTex: 'concrete_pavers',
    sat: 0.92,
    tint: [1.03, 1.0, 0.95],
    gain: 1.12,
    ambience: 'amb_sea',
    amb2: 'amb_industry',
    echo: 0.45,
    vis: 32,
  },
  civil: 1.0,
  terrain: { half: 80, base, drift: 0.05, berm: 0, ground: 'stone', pathSurf: 'stone', roadSurf: 'asphalt' },
  mods: { sight: 0.8, hearing: 0.85 },
  night,
  mission: (h, n, v, s) => new Odesa(h, n, v, s),
  build(b) {
    b.path('road', 7, [-76, 40], [56, 40]);
    b.path('pave', 5, [-8, 38], [-8, 20]);
    b.plaza('pave', [-16, 22], [2, 22], [2, 34], [-16, 34]);
    b.path('road', 6, [-73, 4], [52, 4]);
    b.path('pave', 3, [-56, 38], [-56, 20]);
    b.path('pave', 2.6, [-56, 10], [-56, 4]);
    b.path('pave', 2.6, [-70.5, 2], [-70.5, -12]);
    b.path('pave', 4, [-8, 16], [-8, -11]);
    b.path('pave', 2.6, [27, 14], [27, -11]);
    b.path('road', 6.4, [-72, -21], [38, -21]);
    b.plaza('pave', [-73, -46], [41, -46], [41, -40], [-73, -40]);
    terrace(
      b,
      18.8,
      -78,
      56,
      H1,
      H2,
      [
        { x: -8, w: 6 },
        { x: 40, w: 2.4 },
        { x: -56, w: 2.4 },
      ],
      'stone',
      WARM,
    );
    terrace(
      b,
      -13.2,
      -78,
      56,
      0,
      H1,
      [
        { x: -8, w: 6 },
        { x: 27, w: 2.6 },
        { x: -40, w: 2.4 },
        { x: -70.5, w: 2.4 },
        { x: ST.x, w: 2.2, flat: true },
      ],
      'stone',
      WARM,
    );
    // Uebergang: Steg von der Oberstadt ueber den Zollhof hinweg, Abstieg direkt am Kai
    const B0 = b.frame(20, 0, 0, 0);
    b.box(B0, 'concrete', 0, H2 - 0.16, 3.2, 3, 0.3, 32.4, { tint: [0.66, 0.6, 0.5] });
    b.walk(B0, 0, 3.2, 3, 32.6, H2, H2, 'concrete');
    b.solid(B0, 0, 2.8, 2.8, 30.6, H2 - 0.32, H2 - 0.04, { see: true });
    for (const s of [-1, 1]) {
      railing(
        b,
        B0,
        [
          [s * 1.42, H2, -13],
          [s * 1.42, H2, 18.6],
        ],
        1.0,
        0.5,
        false,
      );
      b.solid(B0, s * 1.46, 2.9, 0.1, 31.6, H2 - 0.2, H2 + 1.05, { see: true });
    }
    for (const z of [12, 0, -10]) {
      b.box(B0, 'stone', 0, (H2 + H1) / 2 - 0.2, z, 1.4, H2 - H1, 1.2, { tint: WARM });
      b.solid(B0, 0, z, 1.4, 1.2, H1 - 1, H2 - 0.3);
    }
    outdoorStairs(b, 20, -13 - 8.8, Math.PI, 2.6, 17.6, 0, H2, 'granite', 'stone');
    for (const s of [-1, 1]) b.box(B0, 'stone', s * 1.5, 3.4, -17.6, 0.3, 6.8, 9, { tint: WARM });
    // Unter dem Lauf ist zu, solange man nicht stehen kann
    b.solid(B0, 0, -27.6, 2.6, 5.4, -1, 0.9, { see: true });
    // ------------------------------------------------ Oberstadt
    archHouse(b, -34, 50, Math.PI, {
      len: 30,
      d: 10,
      gap: -3,
      style: 'old',
      floors: 3,
      tint: [0.94, 0.78, 0.56],
      lit: 0.24,
      entries: [{ bay: 2, num: 4, stair: false }],
    });
    block(b, 6, 50, Math.PI, {
      len: 34,
      d: 10,
      style: 'old',
      floors: 3,
      tint: [0.88, 0.84, 0.72],
      lit: 0.22,
      entries: [{ bay: 3, num: 6, dado: DADO.ochre, name: 'Подъезд 6' }],
    });
    block(b, 42, 50, Math.PI, {
      len: 26,
      d: 10,
      style: 'old',
      floors: 2,
      tint: [0.9, 0.7, 0.58],
      lit: 0.24,
      entries: [{ bay: 2, num: 8, stair: false }],
    });
    block(b, -64, 50, Math.PI, {
      len: 22,
      d: 10,
      style: 'old',
      floors: 2,
      tint: [0.92, 0.82, 0.64],
      lit: 0.26,
      entries: [{ bay: 2, num: 2, stair: false }],
    });
    porter(b);
    netmaker(b);
    maze(b);
    workshopYard(b);
    craneStand(b);
    block(b, -66, 12.4, 0, {
      len: 14,
      d: 8,
      style: 'plaster',
      floors: 2,
      tint: [0.88, 0.72, 0.56],
      lit: 0.2,
      entries: [{ bay: 1, num: 3, stair: false }],
    });
    monument(b, b.frame(-8, 30, 0), 'sailor', { h: 2.2, s: 1.7, text: 'МОРЯКАМ-ЧЕРНОМОРЦАМ' });
    b.landmarks.push({ x: -8, z: 30, name: 'МОРЯК' });
    balustrade(
      b,
      [
        [-73, 20.4],
        [-57.6, 20.4],
      ],
      0.95,
      [0.82, 0.74, 0.6],
    );
    balustrade(
      b,
      [
        [-54.4, 20.4],
        [-11.6, 20.4],
      ],
      0.95,
      [0.82, 0.74, 0.6],
    );
    balustrade(
      b,
      [
        [-4.4, 20.4],
        [18, 20.4],
      ],
      0.95,
      [0.82, 0.74, 0.6],
    );
    balustrade(
      b,
      [
        [22, 20.4],
        [38.2, 20.4],
      ],
      0.95,
      [0.82, 0.74, 0.6],
    );
    for (let i = 0; i < 8; i++) if (i !== 3) leafTree(b, -46 + i * 13, 34.6, 6.6 + b.r() * 1.4, [0.15, 0.18, 0.08]);
    for (const [x, z, y] of [
      [-20, 23, 0],
      [4, 23, 0],
      [22, 23, 0],
    ] as const)
      bench(b, x, z, y);
    kiosk(b, 14, 33, Math.PI, 'ПИВО · ВОДЫ', [0.36, 0.5, 0.5]);
    sodaMachine(b, b.frame(-24, 34, Math.PI), 0, 0);
    phoneBooth(b, b.frame(26, 34, Math.PI), 0, 0);
    busStop(b, -2, 35.4, Math.PI, 'МОРВОКЗАЛ');
    // ------------------------------------------------ Zollhof mit durchgehender Halle
    const Z = hall(b, 4, -4, 0, {
      w: 26,
      d: 11,
      h: 5.4,
      mat: 'brick',
      tint: [0.86, 0.72, 0.56],
      roof: 'gable',
      name: 'Таможня',
      kind: 'culture',
      label: 'ТАМОЖНЯ',
      lit: 0.5,
      front: [
        { x: -6, y: 0.06, w: 3, h: 3, k: 'hole' },
        { x: 6, y: 1.3, w: 2, h: 2, k: 'win3', lit: true },
        { x: 10, y: 1.3, w: 2, h: 2, k: 'win3' },
        { x: 1, y: 1.3, w: 2, h: 2, k: 'win3', lit: true },
      ],
      left: [{ x: 2, y: 0.06, w: 2, h: 2.4, k: 'hole' }],
      right: [{ x: 0, y: 0.06, w: 2.4, h: 2.6, k: 'hole' }],
      back: [-9, -3, 3, 9].map((x) => ({ x, y: 1.3, w: 2, h: 2, k: 'win3' as const })),
      rooms: [{ x0: -12.6, x1: 12.6, z0: -5.1, z1: 5.1, h: 4, floor: 'concF', dado: DADO.green }],
      gaps: [
        { x0: -7.5, x1: -4.5, z0: 5.1, z1: 5.5, h: 3 },
        { x0: -13, x1: -12.6, z0: -3, z1: -1, h: 2.3, door: 'steel' },
        { x0: 12.6, x1: 13, z0: -1.2, z1: 1.2, h: 2.6 },
      ],
    });
    b.sign(Z.F, 'МИТНИЦЯ · ТАМОЖНЯ', 'neon', 3, 4.5, 0.06, 7.4, 0.6);
    b.lamp(Z.F, -6, 3.4, 1.3, AMBER, 12, 12);
    b.within(Z.zone, () => {
      const g = Z.f;
      for (const [x, z] of [
        [-1.5, -1.6],
        [3.6, 1.2],
        [8.4, -1.8],
      ] as const) {
        b.box(g, 'woodD', x, 0.62, z, 3.4, 0.9, 1.2, { tint: [0.5, 0.4, 0.3] });
        b.box(g, 'metal', x, 1.1, z, 3.5, 0.06, 1.3, { tint: [0.5, 0.52, 0.52] });
        b.solid(g, x, z, 3.4, 1.2, 0, 1.15, { see: true });
        b.box(g, 'leather', x - 0.6, 1.28, z, 0.7, 0.28, 0.46, { ry: 0.3, tint: [0.32, 0.2, 0.14] });
      }
      stock(b, g, -11.8, 3.4, Math.PI / 2);
      b.box(g, 'woodD', -8.4, 1.72, -5.06, 6.4, 1.3, 0.05, { tint: [0.44, 0.34, 0.24] });
      b.sign(g, 'ПЛОМБЫ', 'plate', -8.4, 2.6, -5.04, 1.6, 0.28);
      for (let i = 0; i < 4; i++) {
        b.use('plombe' + i, g, -10.8 + i * 1.6, 1.6, -4.98, 0);
        if (i % 2) baseLight(b, g, -11.6 + i * 1.6, 2.9, -4.2, [1, 0.82, 0.56], 5, 6);
      }
      stock(b, g, 6, -4.7, 0);
      desk(b, g, 11, 0.12, 3.8, Math.PI, true);
      coats(b, g, 1.5, 0.12, -5.06, 0, 4);
      b.locker(g, -12.25, 0.12, 0.8, Math.PI / 2);
      b.locker(g, 12.25, 0.12, -4, -Math.PI / 2);
      notice(b, g, -9.6, 1.9, 5.06, Math.PI, 1.8, 1.2, 'ДОСМОТР');
      radiator(b, g, -3, 0.12, -5.06, 0);
    });
    block(b, -38, 11, 0, {
      len: 26,
      d: 9,
      style: 'plaster',
      floors: 2,
      tint: [0.84, 0.76, 0.62],
      lit: 0.14,
      entries: [{ bay: 2, num: 2, stair: false }],
    });
    fence(
      b,
      [
        [-24, -11],
        [-24, -2],
      ],
      'concrete',
      2.3,
    );
    fence(
      b,
      [
        [-24, 7.6],
        [-24, 17],
      ],
      'concrete',
      2.3,
    );
    truck(b, 44, 9, 0.2, [0.36, 0.32, 0.22]);
    crates(b, b.frame(36, -7.6, 0.4), 0, 0);
    crates(b, b.frame(48, -6, 1.2), 0, 0);
    // ------------------------------------------------ Kai: zwei Hallen, Kran, Kisten
    const shed = (x: number, z: number, w: number, d: number, yaw: number, no: string, t: RGB, mark: number): void => {
      const H = hall(b, x, z, yaw, {
        w,
        d,
        h: 6.2,
        mat: 'brickR',
        tint: t,
        roof: 'barrel',
        name: 'x',
        lit: 0.2,
        front: [
          { x: -w * 0.25, y: 0, w: 4, h: 4.2, k: 'gate' },
          { x: w * 0.25, y: 3.4, w: 3, h: 1.2, k: 'factory' },
        ],
        label: `СКЛАД ${no}`,
      });
      b.sign(H.F, `СКЛАД ${no}`, 'neon', w * 0.25, 5.2, 0.06, 3.6, 0.6);
      b.lamp(H.F, 0, 4.6, 1.6, COOL, 13, 13);
      const f = H.F.sub(w * 0.06, 0, 0.03);
      b.box(f, 'enamel', 0, 1.65, 0.02, 1.3, 1.3, 0.04, { tint: [0.84, 0.8, 0.68] });
      b.use('mark' + mark, f, 0, 1.6, 0.08, 0);
      baseLight(b, f, 0, 2.7, 0.4, [1, 0.82, 0.55], 6, 7);
    };
    shed(-60, -33, 22, 9, 0, '3', [0.78, 0.62, 0.52], 0);
    rails(b, [
      [-72, -43],
      [40, -43],
    ]);
    // Kran: Portal ueber dem Kai
    const K = b.frame(CRANE.x, CRANE.z, 0, 0);
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        b.tube(
          K,
          'mpaint',
          [
            [sx * 2.4, 0, sz * 2.4],
            [sx * 1.1, 8, sz * 1.1],
            [sx * 0.9, CRANE.top, sz * 0.9],
          ],
          0.2,
          6,
          [0.5, 0.36, 0.12],
        );
        b.solid(K, sx * 2.35, sz * 2.35, 0.5, 0.5, 0, 6, { see: true });
      }
    for (const y of [4, 8, 12])
      for (const s of [-1, 1]) {
        const r = 2.4 - y * 0.12;
        b.box(K, 'mpaint', 0, y, s * r, r * 2, 0.16, 0.16, { tint: [0.5, 0.36, 0.12] });
        b.box(K, 'mpaint', s * r, y, 0, 0.16, 0.16, r * 2, { tint: [0.5, 0.36, 0.12] });
      }
    // Zwei Ladeflaechen mit je drei Kisten, dazwischen Platz zum Vorbeigehen
    CRATES.forEach(([x, z, y], i) => {
      const f = b.frame(x, z, y, 0);
      b.solid(f, 0, 0, 2.2, 1.6, 0, 1.9);
      b.use('crate' + i, f, 0, 1.3, 0.86, 0);
    });
    for (const [t, x, z] of [
      ['А', -1.6, -39.0],
      ['Б', -4.8, -18.4],
    ] as const) {
      const f = b.frame(x, z, 0, 0);
      b.box(f, 'metal', 0, 1.2, 0, 0.07, 2.4, 0.07, { tint: [0.4, 0.42, 0.42] });
      b.sign(f, 'ПЛОЩАДКА ' + t, 'street', 0, 2.35, 0.05, 1.9, 0.4);
      baseLight(b, f, 0.6, 2.8, 0.4, [1, 0.82, 0.55], 6, 8);
    }
    // Handsirene am Kai: lockt genau einen der beiden an
    const HN = b.frame(-19, -43.8, 0, 0);
    b.box(HN, 'mpaint', 0, 0.6, 0, 0.3, 1.2, 0.3, { tint: [0.56, 0.16, 0.1] });
    b.lathe(
      HN,
      'mpaint',
      0,
      1.2,
      [
        [0.08, 0],
        [0.1, 0.2],
        [0.26, 0.5],
      ],
      12,
      [0.56, 0.16, 0.1],
    );
    b.solid(HN, 0, 0, 0.4, 0.4, 0, 1.6, { see: true });
    b.use('horn', HN, 0, 1.1, 0.2, 0);
    b.sign(HN, 'СИРЕНА', 'plate', 0, 0.9, 0.16, 0.3, 0.12);
    // Sperren: Kiste vor dem Tor, zwei Ablagen; jede laesst daneben mindestens 2,6 m frei
    const [gx, gz] = CRANE.gate;
    b.barrier(b.frame(gx, gz, 0, 0), 0, 0, 3.4, 3.2, 0, 2.7);
    b.barrier(b.frame(CRANE.left[0], CRANE.left[1], 0, 0), 0, 0, 3.4, 3.2, 0, 2.7);
    b.barrier(b.frame(CRANE.right[0], CRANE.right[1], 0, 0), 0, 0, 3.4, 3.2, 0, 2.7);
    // Hof vor dem Tor: Mauer mit zwei Oeffnungen, eine zur Kaikante, eine zur Hallengasse; davor steht die Last
    fence(
      b,
      [
        [31, -46.2],
        [31, -31.8],
      ],
      'concrete',
      2.6,
    );
    fence(
      b,
      [
        [31, -28.2],
        [31, -13.6],
      ],
      'concrete',
      2.6,
    );
    fence(
      b,
      [
        [16.6, -36.8],
        [27, -36.8],
      ],
      'mesh',
      2.1,
    );
    fence(
      b,
      [
        [16.6, -24.4],
        [18.4, -24.4],
      ],
      'mesh',
      2.1,
    );
    fence(
      b,
      [
        [21.6, -24.4],
        [27, -24.4],
      ],
      'mesh',
      2.1,
    );
    const xg = exitGate(b, 40, -36, Math.PI / 2 - Math.PI, { title: 'ПРИЧАЛ 2', mat: 'brickR', tint: [0.74, 0.6, 0.5], w: 4.2, h: 3.6 });
    void xg;
    fence(
      b,
      [
        [40, -32.85],
        [40, -13.6],
      ],
      'concrete',
      2.6,
    );
    fence(
      b,
      [
        [40, -39.15],
        [40, -46],
      ],
      'concrete',
      2.6,
    );
    fence(
      b,
      [
        [40, -46],
        [31, -46],
      ],
      'iron',
      1.2,
    );
    // Taue, Poller, Netze
    for (let x = -64; x < 40; x += 9) {
      const f = b.frame(x, -45.6, 0, 0);
      b.lathe(
        f,
        'metal',
        0,
        0,
        [
          [0.24, 0],
          [0.16, 0.2],
          [0.16, 0.5],
          [0.3, 0.62],
          [0.22, 0.76],
          [0.02, 0.8],
        ],
        12,
        [0.2, 0.2, 0.2],
      );
      b.solid(f, 0, 0, 0.5, 0.5, 0, 0.8, { see: true });
      if (x % 2)
        b.tube(
          f,
          'cloth',
          Array.from(
            { length: 26 },
            (_, i) =>
              [Math.cos(i * 0.7) * (0.5 + i * 0.008), 0.04 + Math.floor(i / 9) * 0.06, 1 + Math.sin(i * 0.7) * (0.5 + i * 0.008)] as [
                number,
                number,
                number,
              ],
          ),
          0.035,
          5,
          [0.9, 0.76, 0.5],
        );
    }
    fence(
      b,
      [
        [-74, -46.4],
        [40, -46.4],
      ],
      'iron',
      1.05,
    );
    water(b, -190, 190, -190, -47.4, -1.3);
    for (let x = -76; x < 58; x += 6.2) b.box(b.frame(x, -47.2, 0, 0), 'concrete', 0, -0.9, 0, 6.1, 1.9, 1.2, { tint: [0.6, 0.58, 0.52] });
    ship(b, -36, -1.5, -66, 0.06, 1.1, [0.1, 0.07, 0.06]);
    truck(b, -44, -17, 0.04, [0.3, 0.34, 0.36]);
    for (const [x, z, y] of [
      [-73, -26, Math.PI / 2],
      [9.6, -16, 0],
      [37.6, -15.4, Math.PI],
      [-18, 9.4, Math.PI],
    ] as const)
      b.locker(b.frame(x, z, y), 0, 0, 0);
    b.locker(b.frame(-46, 22.6, 0), 0, 0, 0);
    b.locker(b.frame(-73, 8, Math.PI / 2), 0, 0, 0);
    b.locker(b.frame(52.2, 0, -Math.PI / 2), 0, 0, 0);
    trash(b, b.frame(-14, 22.4, 0), 0, 0);
    loudspeaker(b, -14, -18, 0);
    loudspeaker(b, 10, 14, 0);
    lampRow(b, [-68, 35.6], [48, 35.6], 7, -2, { kind: 1, h: 4.4, int: 22, color: WHITEL, range: 14 });
    lampRow(b, [-68, 0.4], [46, 0.4], 6, 0, { kind: 2, int: 20 });
    lampRow(b, [-66, -17.6], [14, -17.6], 5, 0, { color: COOL, int: 26 });
    lamps(
      b,
      [
        [-30, -44.6, 0],
        [-52, -44.6, 0],
        [2, -44.6, 0],
        [18, -44.6, 0],
        [35.6, -28, Math.PI / 2],
        [-12.4, 14, 0],
        [-3.6, -16.6, 0],
      ],
      { kind: 2, int: 18, range: 13 },
    );
    perimeter(
      b,
      [
        [-74, 46.6],
        [-74, -46.4],
      ],
      'concrete',
      2.8,
    );
    perimeter(
      b,
      [
        [55, 46.6],
        [55, -13.2],
      ],
      'concrete',
      2.8,
    );
    // Luecken zwischen den Haeusern; hinter dem Torbogen liegt ein Hof mit zwei Zugaengen
    for (const [x0, x1] of [
      [-78, -75],
      [-53, -48.4],
      [22.4, 29.6],
      [54.4, 56],
    ])
      perimeter(
        b,
        [
          [x0, 46.2],
          [x1, 46.2],
        ],
        'concrete',
        2.8,
      );
    perimeter(
      b,
      [
        [-49.4, 46],
        [-49.4, 58.6],
        [-10.6, 58.6],
        [-10.6, 46],
      ],
      'concrete',
      2.8,
    );
    for (const [x, z, y, w, h] of [
      [-30, 76, 3.1, 60, 18],
      [40, 78, 3.1, 50, 22],
      [94, 0, 1.57, 60, 20],
      [-108, 14, 1.57, 60, 22],
    ] as const)
      farBlock(b, x, z, y, w, h, 12, 0.18, [0.42, 0.36, 0.3]);
    // Drei Tiefen: Kaikraene und Speicher, Reede mit Schiffen, dahinter Kueste und Leuchtfeuer
    farRidge(b, { r: 205, from: 48, to: 96, h: (d) => 7 + 3 * Math.sin(d * 0.13), haze: 0.76, step: 3 });
    farRidge(b, { r: 205, from: -98, to: -58, h: (d) => 9 + 4 * Math.sin(d * 0.11 + 1), haze: 0.76, step: 3 });
    farCrane(b, [36, 104, -1], 24, 0.34, true);
    farCrane(b, [44, 112, -1], 27, 0.4, true);
    farCrane(b, [-52, 120, -1], 25, 0.42, true);
    farCrane(b, [-60, 126, -1], 25, 0.46, true);
    farShip(b, [14, 128, -2], 58, 0.5);
    farShip(b, [-18, 170, -3], 70, 0.66);
    farShip(b, [30, 190, -3], 46, 0.8);
    lampDot(b, new Frame(70, 7, -138, 0.4), 0, 0, 0, 0.36, 0.9, 1);
    skyline(b, { r: 104, from: 104, to: 256, y: 8, h: [9, 18], haze: 0.3, lit: 0.14, roof: 'old', gap: 0.12 });
    skyline(b, { r: 136, from: 98, to: 262, y: 12, h: [12, 25], haze: 0.5, lit: 0.1, roof: 'mixed', gap: 0.1 });
    farChurch(b, [172, 126, 12], 18, 0.44);
    street(b, LIFE);
    b.spawn = { x: -40, y: H2 + 0.3, z: 38, yaw: -Math.PI / 2 };
    b.label('ВЕРХНИЙ ГОРОД', 20, 38, 9);
    b.label('ПРИЧАЛ', -10, -42, 10);
    b.batteries.push(
      { x: 46, y: H1 + 0.3, z: -8 },
      { x: -46, y: 0.3, z: -40 },
      { x: 49, y: H2 + 0.3, z: 25 },
      { x: -72, y: H1 + 0.3, z: -9 },
    );
    b.patrol = [
      at(b, -30, 38),
      at(b, 20, 38),
      at(b, -8, 26),
      at(b, -20, 4),
      at(b, 12, 8),
      at(b, 40, 4),
      at(b, 27, -8),
      at(b, -30, -23),
      at(b, 0, -23.4),
      at(b, 10, -42),
      at(b, -30, -42),
      at(b, 26, -30),
      at(b, 8, -4, H1 + 0.12),
      at(b, -56, 28),
      at(b, -60, 4),
      at(b, -62, -22),
      at(b, -31, -31, 0.12),
    ];
    b.watch = [
      at(b, 10, 28),
      at(b, -30, 26),
      at(b, 34, 26),
      at(b, -30, 0),
      at(b, 28, 8),
      at(b, 48, 0),
      at(b, -44, -24),
      at(b, 12, -18),
      at(b, 26, -40),
      at(b, -8, -42),
      at(b, 34, -20),
      at(b, -4, -16),
      at(b, -64, 26),
      at(b, -56, -42),
      at(b, -70, 4),
    ];
  },
};
