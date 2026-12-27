import type { LevelDef } from '../types';
import { at } from '../types';
import { block, hall } from '../../world/kit-building';
import { DADO, notice, radiator, railing } from '../../world/kit-interior';
import {
  bench,
  car,
  fence,
  kiosk,
  loudspeaker,
  outdoorStairs,
  retaining,
  phoneBooth,
  rails,
  sodaMachine,
  trash,
  AMBER,
  COOL,
  WHITEL,
} from '../../world/kit-props';
import { leafTree, pillar } from '../../world/kit-south';
import { baseLight } from '../../world/kit-light';
import { coats, desk, exitGate, farBlock, lampRow, lamps, perimeter, stock } from '../common';
import { clamp, smooth } from '../../engine/math';
import { farChurch, farMast, farRidge, skyline } from '../../world/kit-far';
import { yardWall } from '../../world/kit-annex';
import { put, street } from '../../world/life';
import { Frame, type WorldBuilder } from '../../world/builder';
import { LIFE } from './life';
import { station } from './decor';
import type { RGB } from '../../world/materials';
import { Kyiv } from './mission';
import { night } from './night';

/** Unterfuehrung bei x = -36: Rampe im Sueden und Norden, dazwischen 2,7 m tief unter den Gleisen. */
const TUN = { x: -36, w: 2.6, h: 2.7 };
/** Stufen zur Insel: das Gelaende liegt darunter, sonst ragt die Boeschung durch die Treppe. */
const STEP = { x0: -33.35, x1: -28.05, z0: -16.1, z1: -13.1 };
/** Gepaeckkeller an der Ostseite: 1,7 m unter dem Vorplatz, vorn eine Rampe, hinten eine Treppe zum Bahnsteig. */
const CELLAR = { x: 38, z: 22, h: 1.7 };
/** Hang hinter dem Gleisfeld */
const HILL = 3.2;
const cellar = (x: number, z: number): number => {
  const box = smooth(29.9, 30.7, x) * smooth(46.1, 45.3, x) * smooth(15.5, 16.1, z) * smooth(28.4, 27.8, z),
    ramp = smooth(34.3, 34.9, x) * smooth(41.7, 41.1, x) * (z > 27.6 ? clamp((33.6 - z) / 5.8, 0, 1) : 0),
    back = x > 36.3 && x < 39.7 && z > 10.6 && z < 16.2 ? clamp((z - 10.6) / 5.0, 0, 1) + 0.2 : 0;
  return -CELLAR.h * Math.max(box, ramp, back);
};
const base = (x: number, z: number): number => {
  if (x > TUN.x && x < STEP.x1 + 0.2 && z > STEP.z0 - 0.2 && z < STEP.z1 + 0.2)
    return -TUN.h + (Math.max(0, x - STEP.x0) / (STEP.x1 - STEP.x0)) * (TUN.h + 0.02) - 0.3;
  const up = HILL * smooth(-41.0, -42.2, z),
    m = smooth(TUN.w + 1.1, TUN.w, Math.abs(x - TUN.x));
  if (m <= 0) return up + cellar(x, z);
  return up - TUN.h * smooth(19, 8.5, z) * smooth(-37.4, -28.2, z) * m;
};
const CHEST: RGB = [0.12, 0.17, 0.08];
/** Fussgaengerbruecke ueber alle Gleise: drei Treppen, Fachwerkwangen, Licht von oben. */
const BR = { x: 18, y: 4.8, z0: 6.4, z1: -35 };
function footbridge(b: WorldBuilder): void {
  const L = BR.z0 - BR.z1,
    g = new Frame(BR.x, 0, (BR.z0 + BR.z1) / 2, 0),
    T: RGB = [0.3, 0.36, 0.34],
    S = [5, -14.3, -33.6];
  b.box(g, 'woodG', 0, BR.y - 0.06, 0, 2.3, 0.1, L, { tint: [0.46, 0.4, 0.32] });
  b.box(g, 'mgreen', 0, BR.y - 0.24, 0, 2.5, 0.24, L, { tint: T });
  b.walk(g, 0, 0, 2.2, L, BR.y, BR.y, 'wood');
  b.solid(g, 0, 0, 2.4, L, BR.y - 0.36, BR.y - 0.1, { see: true });
  const side = (x: number, z0: number, z1: number): void => {
    const c = (z0 + z1) / 2 - g.z,
      l = z1 - z0;
    b.box(g, 'mgreen', x, BR.y + 1.12, c, 0.07, 0.1, l, { tint: T });
    b.box(g, 'mgreen', x, BR.y + 0.55, c, 0.03, 0.06, l, { tint: T });
    const n = Math.max(1, Math.round(l / 2.2));
    for (let i = 0; i <= n; i++) b.box(g, 'mgreen', x, BR.y + 0.55, c - l / 2 + (i * l) / n, 0.07, 1.2, 0.07, { tint: T });
    for (let i = 0; i < n; i++)
      b.tube(
        g,
        'mgreen',
        [
          [x, BR.y + (i % 2 ? 0.05 : 1.08), c - l / 2 + (i * l) / n],
          [x, BR.y + (i % 2 ? 1.08 : 0.05), c - l / 2 + ((i + 1) * l) / n],
        ],
        0.028,
        4,
        T,
      );
    b.solid(g, x, c, 0.12, l, BR.y - 0.3, BR.y + 1.15, { see: true });
  };
  side(-1.14, BR.z1, BR.z0);
  let z = BR.z0;
  for (const s of S) {
    side(1.14, s + 1.02, z);
    z = s - 1.02;
  }
  side(1.14, BR.z1, z);
  for (const q of [BR.z0, BR.z1]) {
    b.box(g, 'mgreen', 0, BR.y + 0.6, q - g.z, 2.3, 1.16, 0.07, { tint: T });
    b.solid(g, 0, q - g.z, 2.3, 0.12, BR.y - 0.3, BR.y + 1.15, { see: true });
  }
  for (const s of S) {
    outdoorStairs(b, BR.x + 1.1 + 4.3, s, Math.PI / 2, 1.9, 8.6, 0, BR.y, 'metal', 'metal');
    // Unter dem oberen Ende bleibt nichts begehbar
    b.solid(new Frame(BR.x + 2.6, 0, s, 0), 0, 0, 3, 1.9, -1, 3.1, { see: true });
    for (const k of [-0.8, 0.8]) b.box(new Frame(BR.x, 0, s + k, 0), 'mgreen', 0.9, 2.3, 0, 0.16, 4.7, 0.16, { tint: T });
    b.solid(new Frame(BR.x, 0, s, 0), 0.9, 0, 0.3, 1.9, -1, 4.4, { see: true });
    b.box(new Frame(BR.x + 0.9, 0, s, 0), 'glow', 0, BR.y + 2.5, 0, 0.3, 0.12, 0.3, { tint: [1, 0.92, 0.78] });
    b.box(new Frame(BR.x + 0.9, 0, s, 0), 'mgreen', 0.26, BR.y + 1.5, 1.0, 0.07, 2.2, 0.07, { tint: T });
    b.lamp(new Frame(BR.x, 0, s, 0), 0.6, BR.y + 2.4, 0, WHITEL, 15, 13);
  }
  for (const s of [-4.9, -23.9]) {
    for (const k of [-0.9, 0.9]) b.box(new Frame(BR.x, 0, s, 0), 'mgreen', k, 2.3, 0, 0.2, 4.7, 0.2, { tint: T });
    b.solid(new Frame(BR.x, 0, s, 0), 0, 0, 2.1, 0.3, -1, 4.4, { see: true });
  }
  b.mapRect('stairs', g, 0, 0, 2.4, L);
  b.label('МІСТ · МОСТ', BR.x, -26, 8);
  b.sign(new Frame(28.4, 0, 6.3, 0), 'МІСТ ↑', 'arrow', 0, 1.9, 0, 1.5, 0.36, Math.PI / 2);
}
/** Gepaeckausgabe im Keller: vier Koffer mit Anhaenger, hinten die Diensttreppe zum Bahnsteig. */
function luggage(b: WorldBuilder): void {
  const H = hall(b, CELLAR.x, CELLAR.z, 0, {
      w: 15,
      d: 12,
      h: 4.9,
      mat: 'brickW',
      tint: [0.84, 0.84, 0.76],
      name: 'Камера хранения',
      label: 'БАГАЖ',
      lit: 0.4,
      front: [
        { x: 0, y: 0.08, w: 2.4, h: 2.5, k: 'hole' },
        ...[-5, 5].map((x) => ({ x, y: 2.6, w: 2.4, h: 1.1, k: 'win3' as const, lit: x > 0 })),
      ],
      back: [{ x: 0, y: 0.08, w: 1.9, h: 2.4, k: 'hole' }],
      left: [{ x: 0, y: 2.6, w: 2.2, h: 1.1, k: 'win3' }],
      plan: { light: [1, 0.8, 0.54] },
      rooms: [
        { x0: -7.2, x1: 7.2, z0: -1.4, z1: 5.7, h: 3.7, floor: 'concF', dado: DADO.green },
        { x0: -7.2, x1: 7.2, z0: -5.7, z1: -1.7, h: 3.0, floor: 'concF', dado: DADO.none },
      ],
      gaps: [
        { x0: -1.2, x1: 1.2, z0: 5.7, z1: 6, h: 2.5, door: 'wood', double: true },
        { x0: -0.95, x1: 0.95, z0: -6, z1: -5.7, h: 2.4, door: 'steel' },
        { x0: -6.4, x1: -5, z0: -1.7, z1: -1.4, h: 2.3 },
        { x0: 4.6, x1: 6, z0: -1.7, z1: -1.4, h: 2.3 },
      ],
    }),
    f = H.f;
  b.sign(H.F, 'КАМЕРА СХОВУ · БАГАЖ', 'shop', 0, 3.6, 0.06, 4.6, 0.5);
  b.lamp(H.F, 0, 3.0, 1.3, AMBER, 11, 11);
  b.label('БАГАЖ', CELLAR.x, CELLAR.z, 9);
  b.within(H.zone, () => {
    // Ausgabetheke mit Klappe
    b.box(f, 'woodD', 0, 0.62, 0.4, 7.6, 1.0, 0.7, { tint: [0.56, 0.4, 0.28] });
    b.box(f, 'metal', 0, 1.15, 0.4, 7.7, 0.05, 0.8, { tint: [0.7, 0.72, 0.72] });
    b.solid(f, 0, 0.4, 7.6, 0.74, 0, 1.18, { see: true });
    // Vier Koffer stehen einzeln auf Boecken, der Anhaenger haengt nach vorn
    for (const [i, x, z, y] of [
      [0, -5.7, -5.05, 0],
      [1, -2.4, -5.05, 0],
      [2, 2.4, -5.05, 0],
      [3, 5.7, -5.05, 0],
    ] as const) {
      const g = f.sub(x, 0.12, z, y);
      b.box(g, 'woodG', 0, 0.36, 0, 1.3, 0.08, 0.8, { tint: [0.56, 0.48, 0.36] });
      for (const s of [-1, 1]) b.box(g, 'woodG', s * 0.52, 0.17, 0, 0.1, 0.34, 0.7, { tint: [0.5, 0.42, 0.32] });
      const t: RGB = (
        [
          [0.42, 0.24, 0.15],
          [0.2, 0.24, 0.22],
          [0.34, 0.14, 0.12],
          [0.46, 0.38, 0.24],
        ] as RGB[]
      )[i];
      b.box(g, 'leather', 0, 0.68, 0, 0.86, 0.56, 0.34, { tint: t });
      for (const s of [-0.26, 0.26]) b.box(g, 'chrome', s, 0.7, 0.18, 0.06, 0.09, 0.02);
      b.tube(
        g,
        'leather',
        [
          [-0.12, 0.96, 0],
          [-0.08, 1.05, 0],
          [0.08, 1.05, 0],
          [0.12, 0.96, 0],
        ],
        0.018,
        5,
        [0.2, 0.14, 0.1],
      );
      b.solid(g, 0, 0, 1.3, 0.8, 0, 1.0, { see: true });
      b.use('koffer' + i, g, 0, 0.96, 0.44, 0);
      baseLight(b, g, 0, 2.5, 0.8, [1, 0.82, 0.56], 4, 5);
    }
    for (const [x, z, y] of [
      [-6.9, 2.6, Math.PI / 2],
      [-6.9, 4.2, Math.PI / 2],
      [6.9, 3.6, -Math.PI / 2],
    ] as const) {
      b.prop('steel_frame_shelves_01', f, x, 0.12, z, y, { s: 1, box: [1.06, 0.52, 2.1] });
      const q = f.sub(x, 0.12, z, y);
      for (const h of [0.14, 0.65, 1.15, 1.66])
        for (const k of [-0.24, 0.24])
          b.box(q, 'leather', k, h + 0.15, 0.02, 0.42, 0.28, 0.34, { tint: b.r() < 0.5 ? [0.4, 0.24, 0.15] : [0.2, 0.22, 0.2] });
    }
    put(b, f, 'sackkarre', 4.6, 0.12, 4.7, 2.6);
    put(b, f, 'packkisten', -4.2, 0.12, 5.1, Math.PI);
    put(b, f, 'zeitstapel', 3.2, 0.12, 5.2, 0.4);
    put(b, f, 'sicherungskasten', 0, 0.12, -1.38, 0);
    b.locker(f, 6.85, 0.12, 0.9, -Math.PI / 2);
    b.locker(f, -6.85, 0.12, -2.6, Math.PI / 2);
    notice(b, f, -2.6, 1.8, -1.36, 0, 1.5, 0.9, 'ПРАВИЛА');
  });
  // Rampe vorn, Diensttreppe hinten
  for (const s of [-1, 1]) {
    const g = new Frame(CELLAR.x + s * 3.5, 0, 30.6, 0);
    b.box(g, 'granite', 0, -0.72, 0, 0.5, 2.0, 5.6, { tint: [0.62, 0.62, 0.6] });
    b.solid(g, 0, 0, 0.5, 5.6, -3, 0.3);
    railing(
      b,
      g,
      [
        [0, 0.28, -2.8],
        [0, 0.28, 2.8],
      ],
      0.85,
      0.5,
      false,
    );
    b.solid(g, 0, 0, 0.1, 5.6, 0.2, 1.15, { see: true });
    const q = new Frame(CELLAR.x + s * 1.75, 0, 13.3, 0);
    b.box(q, 'granite', 0, -0.72, 0, 0.5, 2.0, 5.6, { tint: [0.6, 0.6, 0.58] });
    b.solid(q, 0, 0, 0.5, 5.6, -3, 0.3);
    b.solid(q, 0, 0, 0.1, 5.6, 0.2, 1.15, { see: true });
    railing(
      b,
      q,
      [
        [0, 0.28, -2.8],
        [0, 0.28, 2.8],
      ],
      0.85,
      0.5,
      false,
    );
  }
  outdoorStairs(b, CELLAR.x, 13.1, 0, 2.9, 5.2, -CELLAR.h, 0.02, 'granite', 'stone');
}
/** Stellwerk oben am Hang: drei Hebel mit der Wagenreihung des Abschnitts darueber. */
function signalBox(b: WorldBuilder): void {
  const H = hall(b, -12, -49.4, 0, {
      w: 10,
      d: 6.6,
      h: 4.2,
      mat: 'brickW',
      tint: [0.9, 0.86, 0.74],
      roof: 'gable',
      name: 'Стрелочный пост',
      lit: 0.9,
      front: [
        { x: -1.6, y: 1.05, w: 2.6, h: 1.5, k: 'win3', lit: true },
        { x: 1.9, y: 1.05, w: 2.6, h: 1.5, k: 'win3', lit: true },
      ],
      right: [{ x: 0.4, y: 0.08, w: 1.4, h: 2.3, k: 'hole' }],
      left: [{ x: 0, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }],
      rooms: [{ x0: -4.7, x1: 4.7, z0: -3, z1: 3, h: 3, floor: 'woodF', dado: DADO.blue }],
      gaps: [
        { x0: 4.7, x1: 5, z0: -1.05, z1: 0.25, h: 2.2, door: 'wood' },
        { x0: -5, x1: -4.7, z0: -0.65, z1: 0.65, sill: 0.95, h: 1.35 },
      ],
    }),
    f = H.f;
  b.sign(H.F, 'ПОСТ 2', 'plate', 0, 3.3, 0.05, 1.5, 0.4);
  b.lamp(H.R, 0.4, 2.7, 0.9, AMBER, 8, 9);
  b.label('ПОСТ 2', -12, -49.4, 9);
  b.within(H.zone, () => {
    b.vault('window', new Frame(f.x, f.y + 0.12, f.z, 0), -4.85, 0, -Math.PI / 2, 1.2, 0.95, 0.9);
    // Hebelbank an der Rueckwand
    b.box(f, 'metal', 0, 0.3, -2.4, 5.6, 0.36, 0.7, { tint: [0.24, 0.27, 0.27] });
    b.box(f, 'mgreen', 0, 2.05, -2.96, 5.8, 1.5, 0.05, { tint: [0.3, 0.38, 0.34] });
    b.solid(f, 0, -2.45, 5.6, 0.9, 0, 0.9, { see: true });
    for (let i = 0; i < 3; i++) {
      const g = f.sub(-1.9 + i * 1.9, 0, -1.94, 0);
      b.use('hebel' + i, g, 0, 1.08, 0, 0);
      b.sign(f, 'I'.repeat(i + 1), 'plate', -1.9 + i * 1.9, 2.94, -2.92, 0.5, 0.28);
      baseLight(b, g, 0, 2.7, 0.3, [1, 0.84, 0.6], 3, 4.5);
    }
    desk(b, f, 2.6, 0.12, 2.1, Math.PI, true);
    b.locker(f, -4.35, 0.12, -2.2, Math.PI / 2);
    put(b, f, 'samowar', -2.8, 0.12, 2.4, Math.PI);
  });
}
/** Hangweg hinter dem Gleisfeld: Wohnhaeuser, Treppen, eine Gartenmauer zum Uebersteigen. */
function hillside(b: WorldBuilder): void {
  retaining(
    b,
    [
      [-50, -41.6],
      [-45.6, -41.6],
    ],
    0,
    HILL,
    'stone',
    true,
    [0.6, 0.58, 0.54],
  );
  retaining(
    b,
    [
      [-42.4, -41.6],
      [32.4, -41.6],
    ],
    0,
    HILL,
    'stone',
    true,
    [0.6, 0.58, 0.54],
  );
  retaining(
    b,
    [
      [35.6, -41.6],
      [50, -41.6],
    ],
    0,
    HILL,
    'stone',
    true,
    [0.6, 0.58, 0.54],
  );
  for (const x of [-44, 34]) outdoorStairs(b, x, -39.75, 0, 2.8, 5.2, 0, HILL, 'granite', 'stone');
  b.path('pave', 2.6, [-46, -44.4], [46, -44.4]);
  for (const [x, l, t, n, no] of [
    [-34, 26, [0.9, 0.82, 0.66], 4, 7],
    [8, 34, [0.82, 0.86, 0.78], 5, 9],
    [42, 18, [0.94, 0.8, 0.64], 4, 0],
  ] as [number, number, RGB, number, number][])
    block(b, x, -62.5, 0, {
      len: l,
      d: 10,
      style: 'stalin',
      floors: n,
      tint: t,
      lit: 0.22,
      // Zwei der drei Haeuser oberhalb der Gleise sind begehbar
      entries: [no ? { bay: 1, num: 1, since16: true, locker: false, name: `Будинок ${no}, під’їзд 1` } : { bay: 1, num: 1, stair: false }],
    });
  const wall = (x: number, z0: number, z1: number): void => {
    const f = b.frame(x, (z0 + z1) / 2, 0, HILL);
    b.box(f, 'stone', 0, 0.4, 0, 0.42, 1.1, z1 - z0, { tint: [0.62, 0.58, 0.5] });
    b.box(f, 'concrete', 0, 0.94, 0, 0.52, 0.06, z1 - z0 + 0.04, { tint: [0.6, 0.6, 0.56] });
    b.solid(f, 0, 0, 0.44, z1 - z0, -1, 0.96, { see: true });
    b.mapPolys.push({
      kind: 'fence',
      pts: [
        [x, z0],
        [x, z1],
      ],
      w: 0.7,
    });
  };
  // Bahnmeisterei am unteren Weg: Mauer quer zum Lauf, eine Luecke und eine niedrige Stelle
  yardWall(
    b,
    b.frame(0, 0, 0, 0),
    [-4, -41.2],
    [-4, -30.2],
    [
      { at: 3.2, w: 2.4, low: true },
      { at: 7.4, w: 2.8 },
    ],
  );
  wall(12, -57.2, -46.4);
  b.vault('wall', b.frame(12, -51.6, Math.PI / 2, HILL), 0, 0, 0, 1.8, 0.96);
  for (const [x, z] of [
    [-26, -53],
    [24, -52],
    [40, -52],
    [2, -53],
  ] as const)
    leafTree(b, x, z, 6.6 + b.r(), CHEST);
  for (const [x, z, y] of [
    [-22, -55.6, 0],
    [20, -55.6, 0],
  ] as const)
    bench(b, x, z, y);
  b.locker(b.frame(-38, -56.2, 0, HILL), 0, 0, 0);
  b.locker(b.frame(27, -46.2, Math.PI, HILL), 0, 0, 0);
  lamps(
    b,
    [
      [-30, -43.4, 0],
      [0, -43.4, 0],
      [22, -43.4, 0],
      [44, -44, 0],
      [-16, -56.6, Math.PI],
      [30, -56.6, Math.PI],
    ],
    { kind: 2, int: 17, range: 13 },
  );
  b.label('КРУТИЙ СПУСК', -30, -47, 9);
}
export const level: LevelDef = {
  num: 13,
  id: 'l13',
  slug: '13-kyiv',
  date: '4. September 1976, 01:28',
  seed: 1976131,
  city: { de: 'Kiew', en: 'Kyiv', ru: 'Киев' },
  title: { de: 'Der falsche Bahnsteig', en: 'The Wrong Platform', ru: 'Не та платформа' },
  mechanicText: {
    de: 'Eine Fahrkarte, zwei Züge, zwei Lügen.',
    en: 'One ticket, two trains, two lies.',
    ru: 'Один билет, два поезда, две лжи.',
  },
  intro: {
    de: 'Die Bahnhofsuhr sprang zurück. Der Zug nicht.',
    en: 'The station clock jumped back. The train did not.',
    ru: 'Вокзальные часы прыгнули назад. Поезд — нет.',
  },
  outro: {
    de: 'Im Spiegel des letzten Wagens stand der Kontrolleur. Er sah auf die Uhr.',
    en: 'In the mirror of the last carriage stood the inspector. He was looking at the clock.',
    ru: 'В зеркале последнего вагона стоял контролёр. Он смотрел на часы.',
  },
  exitText: {
    de: 'Zum letzten Zug am Ostende der Insel!',
    en: 'To the last train at the island’s east end!',
    ru: 'К последнему поезду на восточном конце!',
  },
  env: {
    fog: [0.042, 0.058, 0.098],
    fogDensity: 0.0165,
    skyTop: [0.01, 0.018, 0.05],
    skyLow: [0.06, 0.082, 0.14],
    hemiSky: [0.36, 0.44, 0.64],
    hemiGround: [0.18, 0.18, 0.2],
    hemi: 0.54,
    moon: [0.6, 0.7, 0.95],
    moonInt: 0.3,
    moonDir: [0.3, 0.7, 0.5],
    weather: 'rain',
    precip: 0.45,
    wind: [0.6, 0.3],
    wet: 1,
    snowCover: 0,
    groundTex: 'gravel_floor',
    roadTex: 'asphalt_02',
    paveTex: 'concrete_pavers',
    pathTex: 'concrete_pavers',
    sat: 0.96,
    tint: [0.96, 0.99, 1.08],
    gain: 1.12,
    ambience: 'amb_rain',
    amb2: 'amb_city',
    echo: 0.5,
    vis: 32,
  },
  // Die Reisenden, Schlangen und Traeger stellt der Bahnhof selbst (station.ts)
  civil: 0.55,
  terrain: { half: 70, base, drift: 0.03, berm: 0, ground: 'gravel', pathSurf: 'stone', roadSurf: 'wet' },
  night,
  mission: (h, n, v, s) => new Kyiv(h, n, v, s),
  build(b) {
    b.path('road', 8, [-60, 46], [60, 46]);
    b.path('pave', 5, [-50, 37], [50, 37]);
    b.plaza('pave', [-24, 24], [24, 24], [24, 35], [-24, 35]);
    b.plaza('pave', [-30, 0.4], [44, 0.4], [44, 8.6], [-30, 8.6]);
    b.plaza('pave', [-28, -19], [48, -19], [48, -9.6], [-28, -9.6]);
    b.path('pave', 4.4, [-36, 36], [-36, 18]);
    b.path('pave', 3, [-36, -38.6], [-30, -36], [44, -35], [46, -26]);
    b.path('pave', 3, [24, 33], [38, 34.6]);
    // ------------------------------------------------ Empfangsgebaeude
    const S = hall(b, 0, 16, 0, {
      w: 44,
      d: 15,
      h: 7.6,
      mat: 'plasterY',
      tint: [0.86, 0.9, 0.78],
      frame: [0.76, 0.76, 0.7],
      plinthMat: 'granite',
      name: 'Вокзал',
      kind: 'culture',
      label: 'ВОКЗАЛ',
      lit: 0.5,
      front: [
        ...[-18.4, -14.2, 14.2, 18.4].map((x) => ({ x, y: 1.1, w: 2, h: 3.2, k: 'tall' as const, lit: x < 0 })),
        ...[-8.4, -4.8, 4.8, 8.4].map((x) => ({ x, y: 1.0, w: 2.2, h: 4.8, k: 'tall' as const, lit: true })),
        { x: 0, y: 0.08, w: 2.6, h: 2.5, k: 'hole' },
      ],
      back: [
        ...[-8.4, -5, 5, 8.4].map((x) => ({ x, y: 1.0, w: 2.2, h: 4.8, k: 'tall' as const, lit: true })),
        { x: 0, y: 0.08, w: 4.4, h: 2.7, k: 'hole' },
        { x: -17, y: 0.08, w: 2.2, h: 2.4, k: 'hole' },
        { x: 14.5, y: 0.08, w: 1.5, h: 2.3, k: 'hole' },
      ],
      left: [{ x: 0, y: 1.1, w: 1.8, h: 2.8, k: 'tall' }],
      right: [{ x: 0, y: 1.1, w: 1.8, h: 2.8, k: 'tall' }],
      plan: { int: 1.5, light: [1, 0.84, 0.6] },
      rooms: [
        { x0: -11.6, x1: 11.6, z0: -7.1, z1: 7.1, h: 5.8, floor: 'terr', wall: 'tileW', dado: DADO.none, tint: [0.8, 0.88, 0.84] },
        { x0: -21.6, x1: -12, z0: -0.4, z1: 7.1, h: 3.1, floor: 'lino', dado: DADO.blue },
        { x0: 12, x1: 21.6, z0: -7.1, z1: 7.1, h: 3.4, floor: 'concF', dado: DADO.green },
        { x0: -21.6, x1: -12, z0: -7.1, z1: -0.8, h: 3.1, floor: 'concF', dado: DADO.ochre },
      ],
      gaps: [
        { x0: -1.3, x1: 1.3, z0: 7.1, z1: 7.5, h: 2.4, door: 'glass', double: true },
        { x0: -2.2, x1: 2.2, z0: -7.5, z1: -7.1, h: 2.7 },
        { x0: -12, x1: -11.6, z0: 3, z1: 4.1, h: 2.2, door: 'wood' },
        { x0: 11.6, x1: 12, z0: -2.4, z1: -0.6, h: 2.4 },
        { x0: 16.9, x1: 19.1, z0: -7.5, z1: -7.1, h: 2.4 },
        { x0: -15.2, x1: -13.8, z0: -7.5, z1: -7.1, h: 2.3, door: 'steel' },
        { x0: -18.6, x1: -17.3, z0: -0.8, z1: -0.4, sill: 0.95, h: 1.35 },
      ],
    });
    b.sign(S.F, 'КИЇВ', 'neon', 0, 6.7, 0.08, 5, 1.1);
    b.sign(S.B, 'КИЇВ · КИЕВ', 'neon', 0, 6.5, 0.08, 7, 0.9);
    b.lamp(S.F, 0, 3.3, 1.6, AMBER, 14, 13);
    b.within(S.zone, () => {
      const g = S.f;
      for (const x of [-7, 7]) for (const z of [-3, 3]) pillar(b, g, x, z, 5.9, 0.34, 'marble', [0.78, 0.8, 0.74]);
      // Tafel an der Westwand der Halle, Uhr ueber dem Ausgang zu den Gleisen
      const w = g.sub(-11.56, 0, -2.6, Math.PI / 2);
      b.use('flap', w, 0, 1.55, 0.06, 0);
      b.sign(w, 'ВІДПРАВЛЕННЯ · ОТПРАВЛЕНИЕ', 'plate', 0, 4.42, 0.05, 3.6, 0.3);
      b.box(w, 'metal', 0, 1.0, 0.24, 1.4, 0.08, 0.4, { tint: [0.4, 0.42, 0.42] });
      b.lamp(w, 0, 3.6, 2.2, COOL, 7, 9);
      const c = g.sub(0, 0, -7.06);
      b.device('use', c, 0, 4.15, 0.07, 0);
      b.devices[b.devices.length - 1].name = 'clock';
      b.sign(c, 'ДО ПОЇЗДІВ · К ПОЕЗДАМ', 'dark', 0, 3.0, 0.05, 3.4, 0.34);
      // Schalterfront: drei Fenster zum Schalterraum
      for (const [i, z] of [
        [1, 0.9],
        [2, 5.6],
      ] as const) {
        const q = g.sub(-11.57, 0, z, Math.PI / 2);
        b.box(q, 'woodD', 0, 1.75, 0.02, 1.2, 1.3, 0.05, { tint: [0.6, 0.42, 0.28] });
        b.box(q, 'winLit', 0, 1.75, 0.05, 1, 1.05, 0.02, { uv: 8, tint: [0.9, 0.7, 0.42], skip: 'tblrk' });
        b.box(q, 'marble', 0, 1.08, 0.18, 1.3, 0.05, 0.34, { tint: [0.7, 0.7, 0.66] });
        b.sign(q, `КАСА ${i}`, 'shop', 0, 2.6, 0.05, 1.1, 0.26);
      }
      for (const [x, z, r] of [
        [-3.6, 1.2, 0],
        [3.6, 1.2, 0],
        [-3.6, 4.4, Math.PI],
        [3.6, 4.4, Math.PI],
        [7.4, -5.4, -0.6],
      ] as const)
        b.prop('painted_wooden_bench', g, x, 0.12, z, r, { s: 1.25, box: [1.7, 0.6, 0.9] });
      b.box(g, 'leather', 14.2, 0.26, -5.6, 0.66, 0.26, 0.42, { ry: 0.2, tint: [0.36, 0.22, 0.14] });
      b.box(g, 'leather', 14.2, 0.51, -5.6, 0.56, 0.24, 0.36, { ry: -0.1, tint: [0.2, 0.22, 0.2] });
      b.use('ticket', g, 14.2, 0.7, -5.6, 0);
      for (const [x, z, s] of [
        [-4.6, 5.2, 0],
        [4.8, 5.3, 1],
        [9.8, 5.8, 2],
      ] as const)
        for (let k = 0; k <= s; k++)
          b.box(g, 'leather', x, 0.24 + k * 0.26, z, 0.62 - k * 0.08, 0.24, 0.34, {
            ry: k * 0.3 + x,
            tint: k % 2 ? [0.36, 0.22, 0.14] : [0.24, 0.2, 0.18],
          });
      b.locker(g, 11.25, 0.12, 4.6, -Math.PI / 2);
      sodaMachine(b, g.sub(-10.9, 0.12, -6.2, Math.PI / 2), 0, 0);
      // Schalterraum mit dem handgeschriebenen Dienstplan
      desk(b, g, -14, 0.12, 5.6, Math.PI, true);
      desk(b, g, -18, 0.12, 5.6, Math.PI);
      b.box(g, 'woodD', -21.56, 1.7, 2.6, 0.05, 1.3, 1.6, { tint: [0.5, 0.36, 0.26] });
      for (let i = 0; i < 7; i++) b.box(g, 'flat', -21.52, 2.2 - i * 0.16, 2.6, 0.01, 0.012, 1.2, { tint: [0.2, 0.2, 0.3] });
      b.box(g, 'flat', -21.53, 1.7, 2.6, 0.012, 1.15, 1.4, { tint: [0.82, 0.78, 0.64] });
      b.use('roster', g, -21.5, 1.65, 2.6, Math.PI / 2);
      baseLight(b, g.sub(-21.4, 0, 2.6, Math.PI / 2), 0, 2.6, 0.3, [1, 0.8, 0.5], 4, 6);
      coats(b, g, -14.6, 0.12, -0.36, 0, 4);
      // Dienstgang: durch das Fenster ist der Plan an der Seitenwand zu lesen
      b.vault('window', new Frame(g.x, g.y + 0.12, g.z, 0), -17.95, -0.6, 0, 1.2, 0.95, 0.9);
      b.use('luke', g, -19.4, 1.45, -0.84, Math.PI);
      b.box(g, 'enamel', -19.4, 1.5, -0.81, 0.5, 0.34, 0.03, { tint: [0.8, 0.76, 0.64] });
      b.sign(g, 'ОКНО', 'plate', -19.4, 1.5, -0.83, 0.44, 0.2, Math.PI);
      b.locker(g, -21.25, 0.12, -5.6, Math.PI / 2);
      put(b, g, 'werkbank', -19.2, 0.12, -6.7, 0);
      b.locker(g, -12.36, 0.12, 6.2, -Math.PI / 2);
      radiator(b, g, -17, 0.12, 7.06, Math.PI);
      // Gepaeck: Regale, Waage, Karren; die Rampe fuehrt ans Gleis
      for (let i = 0; i < 3; i++) stock(b, g, 14 + i * 2.6, 6.4, 0);
      b.prop('hand_truck', g, 14.4, 0.12, 0.4, 0.8, { s: 1, box: [0.6, 0.6, 1.1] });
      for (let i = 0; i < 9; i++)
        b.box(g, 'leather', 20.4 + (i % 3) * 0.06, 0.26 + Math.floor(i / 3) * 0.27, -4 + (i % 3) * 0.8, 0.7, 0.25, 0.5, {
          ry: i,
          tint: i % 2 ? [0.34, 0.2, 0.13] : [0.2, 0.22, 0.2],
        });
      b.solid(g, 20.6, -3.2, 0.9, 2.6, 0, 1, { see: true });
      b.locker(g, 21.25, 0.12, 3.4, -Math.PI / 2);
      notice(b, g, 12.03, 1.7, 3.4, Math.PI / 2, 1.5, 1, 'БАГАЖ');
    });
    // Hallensperre: zwei Gelaender lassen einen schmalen Durchgang
    for (const s of [-1, 1]) {
      const f = b.frame(s * 3.2, 8.2, 0);
      railing(
        b,
        f,
        [
          [-1.6, 0, 0],
          [1.6, 0, 0],
        ],
        1.0,
        0.4,
        false,
      );
      b.solid(f, 0, 0, 3.4, 0.14, 0, 1.1, { see: true });
    }
    // ------------------------------------------------ Bahnsteige und Gleise
    for (const z of [-2.6, -7.2, -21.6, -26.2])
      rails(b, [
        [-62, z],
        [62, z],
      ]);
    for (const [x0, x1, z] of [
      [-29, 43, 0.2],
      [-27, 48, -9.4],
      [-27, 48, -19.2],
    ] as const)
      b.box(b.frame((x0 + x1) / 2, z, 0), 'concrete', 0, 0.04, 0, x1 - x0, 0.1, 0.34, { tint: [0.86, 0.84, 0.76] });
    rails(b, [
      [62, -7.2],
      [80, -7.2],
      [100, -8.6],
      [124, -14],
    ]);
    // Zaeune zwischen den Gleisen: hinueber geht es durch die Unterfuehrung, ueber die Bruecke und spaeter ueber den Gepaeckuebergang
    for (const [z, x0, x1] of [
      [-0.75, -31, 25.8],
      [-0.75, 34.2, 48],
      [-4.9, -31, 25.8],
      [-4.9, 34.2, 48],
      [-23.9, -31, 25.8],
      [-23.9, 34.2, 48],
    ] as const)
      fence(
        b,
        [
          [x0, z],
          [x1, z],
        ],
        'mesh',
        1.7,
      );
    // Schranken an den drei Sperren des Uebergangs; offen sind sie erst nach dem Signal
    for (const z of [-0.75, -4.9, -23.9]) b.barrier(b.frame(30, z, 0), 0, 0, 8.3, 0.2, 0, 1.25);
    // Die Schranken stehen niedrig: darueber hinweg sieht man, hinueber kommt man nicht
    for (const q of b.doors.slice(-3)) b.col.boxes[q.box].see = true;
    fence(
      b,
      [
        [-31, 9.4],
        [-31, -0.75],
      ],
      'mesh',
      1.8,
    );
    fence(
      b,
      [
        [-31, -4.9],
        [-31, -12.6],
      ],
      'mesh',
      1.8,
    );
    fence(
      b,
      [
        [-31, -16.6],
        [-31, -29.6],
      ],
      'mesh',
      1.8,
    );
    for (let i = 0; i < 7; i++) b.box(b.frame(30, -0.6 - i * 1.4, 0), 'woodG', 0, 0.09, 0, 8, 0.1, 1.2, { tint: [0.4, 0.34, 0.28] });
    for (let i = 0; i < 6; i++) b.box(b.frame(30, -20.6 - i * 1.4, 0), 'woodG', 0, 0.09, 0, 8, 0.1, 1.2, { tint: [0.4, 0.34, 0.28] });
    const G = b.frame(30, 3.4, 0);
    for (const s of [-1, 1]) {
      b.box(G, 'enamel', s * 4.3, 0.6, 0, 0.16, 1.2, 0.16, { tint: s > 0 ? [0.8, 0.8, 0.74] : [0.7, 0.14, 0.1] });
      b.solid(G, s * 4.3, 0, 0.2, 0.2, 0, 1.2, { see: true });
    }
    b.sign(b.frame(25.2, 3.6, 0), 'БАГАЖ · ПЕРЕХОД', 'plate', 0, 2.0, 0, 1.6, 0.26);
    b.box(b.frame(25.2, 3.56, 0), 'metal', 0, 1, 0, 0.06, 2, 0.06, { tint: [0.4, 0.42, 0.42] });
    // Bahnsteigdaecher auf Gussstuetzen
    for (const [z, x0, x1] of [
      [4.6, -24, 12],
      [-14.3, -20, 12],
      [-14.3, 30, 44],
    ] as const) {
      const f = b.frame((x0 + x1) / 2, z, 0),
        w = x1 - x0;
      for (let x = -w / 2 + 2; x <= w / 2 - 1; x += 8) {
        b.lathe(
          f,
          'mgreen',
          x,
          0,
          [
            [0.2, 0],
            [0.12, 0.4],
            [0.09, 2.6],
            [0.16, 3.2],
          ],
          10,
          [0.36, 0.44, 0.38],
        );
        b.solid(f, x, 0, 0.28, 0.28, 0, 3.3);
        for (const s of [-1, 1])
          b.tube(
            f,
            'mgreen',
            [
              [x, 2.6, 0],
              [x, 3.1, s * 1.0],
              [x, 3.35, s * 2.4],
            ],
            0.05,
            5,
            [0.36, 0.44, 0.38],
          );
      }
      for (const s of [-1, 1])
        b.quad(
          f,
          'corr',
          [-w / 2, 3.35, s < 0 ? 0 : 2.9],
          [w / 2, 3.35, s < 0 ? 0 : 2.9],
          [w / 2, s < 0 ? 3.7 : 3.35, s < 0 ? -2.9 : 0],
          [-w / 2, s < 0 ? 3.7 : 3.35, s < 0 ? -2.9 : 0],
          { tint: [0.4, 0.42, 0.42] },
        );
      b.box(f, 'sheet', 0, 3.42, 0, w, 0.08, 5.8, { tint: [0.42, 0.44, 0.44] });
      b.roofMask(f, 0, 0, w, 5.8, 3.3);
      for (let x = -w / 2 + 6; x < w / 2; x += 8) {
        b.box(f, 'glow', x, 3.3, 0, 1.2, 0.06, 0.16, { tint: [0.86, 0.95, 1] });
        b.lamp(f, x, 3.1, 0, COOL, 13, 11, x0 === 30 ? { group: 'ost' } : {});
      }
    }
    for (const [x, z, y] of [
      [-14, 5.4, Math.PI],
      [12, 5.4, Math.PI],
      [-6, -13.2, 0],
      [22, -13.2, 0],
      [-22, -15.6, Math.PI],
    ] as const)
      bench(b, x, z, y);
    // Stempelsaeulen an vier Gleisen; 2 und 3 stehen auf der Insel
    for (const [i, x, z, y] of [
      [1, 8, 1.4, Math.PI],
      [2, -10, -10.6, Math.PI],
      [3, 10, -18, 0],
      [4, 14, -31.6, Math.PI],
    ] as const) {
      const f = b.frame(x, z, 0);
      b.box(f, 'metal', 0, 0.55, 0, 0.16, 1.1, 0.16, { tint: [0.36, 0.4, 0.42] });
      b.box(f, 'mpaint', 0, 1.25, 0, 0.34, 0.42, 0.24, { tint: [0.7, 0.2, 0.14] });
      b.sign(f, String(i), 'plate', 0, 1.98, 0.14, 0.56, 0.56, 0);
      b.sign(f, String(i), 'plate', 0, 1.98, -0.14, 0.56, 0.56, Math.PI);
      b.box(f, 'metal', 0, 1.7, 0, 0.06, 0.5, 0.06, { tint: [0.36, 0.4, 0.42] });
      b.box(f, 'enamel', 0, 1.98, 0, 0.62, 0.62, 0.24, { tint: [0.1, 0.16, 0.3] });
      b.solid(f, 0, 0, 0.36, 0.28, 0, 1.5, { see: true });
      b.use('stamp' + i, f, 0, 1.28, y ? -0.15 : 0.15, y);
      baseLight(b, f, 0, 2.5, 0, [1, 0.8, 0.5], 5, 6);
    }
    // Abgestellte Waggons: Deckung zwischen den Gleisen
    for (const [x, z, t] of [
      [-14, -26.2, [0.3, 0.18, 0.14]],
      [2, -26.2, [0.2, 0.26, 0.22]],
      [42.4, -26.2, [0.32, 0.2, 0.14]],
    ] as [number, number, RGB][]) {
      const f = b.frame(x, z, 0);
      b.box(f, 'corr', 0, 2.1, 0, 12, 2.6, 2.8, { tint: t });
      b.box(f, 'metal', 0, 0.7, 0, 12.4, 0.2, 2.6, { tint: [0.14, 0.14, 0.15] });
      b.box(f, 'corr', 0, 3.5, 0, 12.3, 0.16, 3, { tint: [0.3, 0.3, 0.3] });
      for (const q of [-4.6, -3, 3, 4.6])
        for (const s of [-1, 1]) b.disc(f.sub(q, 0.46, s * 0.76, 0), 'metal', 0, 0, 0, 0.45, 0.12, 14, [0.2, 0.2, 0.2]);
      b.box(f, 'woodG', 0, 2.0, 1.42, 2.2, 2.2, 0.08, { tint: [t[0] * 1.3, t[1] * 1.3, t[2] * 1.3] });
      b.solid(f, 0, 0, 12, 2.8, 0, 3.6);
    }
    // ------------------------------------------------ Unterfuehrung
    const U = b.frame(TUN.x, 0, 0, 0);
    for (const s of [-1, 1]) {
      const wallAt = (z0: number, z1: number): void => {
        const f = b.frame(TUN.x + s * (TUN.w + 0.75), (z0 + z1) / 2, 0, 0);
        b.box(f, 'tileW', 0, -1.35, 0, 1.5, 2.9, z1 - z0, { tint: [0.74, 0.8, 0.8] });
        b.box(f, 'granite', 0, 0.14, 0, 1.6, 0.12, z1 - z0, { tint: [0.6, 0.6, 0.6] });
        b.solid(f, 0, 0, 1.5, z1 - z0, -3, 0.2);
        b.solid(f, s * 0.1, 0, 0.2, z1 - z0, 0, 1.15, { see: true });
        if (z0 > -1 || z0 < -30)
          railing(
            b,
            f,
            [
              [0, 0.2, -(z1 - z0) / 2],
              [0, 0.2, (z1 - z0) / 2],
            ],
            0.95,
            0.5,
            false,
          );
      };
      wallAt(-0.4, 19);
      if (s < 0) wallAt(-37, -0.4);
      else {
        wallAt(-13.2, -0.4);
        wallAt(-37, -16.0);
      }
    }
    b.box(U, 'concrete', 0, -0.17, -14, 8.6, 0.34, 27.6, { tint: [0.56, 0.56, 0.54] });
    b.solid(U, 0, -14, 5.4, 27.6, -0.34, 0.6);
    b.box(U, 'tileW', 0, 0.35, -0.3, 8.6, 0.9, 0.3, { tint: [0.6, 0.7, 0.72] });
    b.sign(U, 'ПЕРЕХІД · ПЕРЕХОД', 'dark', 0, 0.36, -0.13, 4, 0.5);
    b.roofMask(U, 0, -14, 8.6, 27.6, -0.4);
    for (const z of [-3, -10, -20, -26]) {
      b.box(U, 'glow', 0, -0.38, z, 1.1, 0.05, 0.18, { tint: [0.9, 1, 0.86] });
      b.lamp(U, 0, -0.6, z, [0.86, 1, 0.8], 9, 9, z === -20 ? { group: 'flick' } : {});
    }
    // Wangen links und rechts der Stufen
    for (const z of [STEP.z0 - 0.35, STEP.z1 + 0.35]) {
      b.box(b.frame(-30.2, z, 0, 0), 'granite', 0, -1.2, 0, 5.2, 2.6, 0.7, { tint: [0.6, 0.6, 0.6] });
      b.solid(b.frame(-30.2, z, 0, 0), 0, 0, 5.2, 0.7, -3, 0.12);
      b.solid(b.frame(-30.2, z, 0, 0), 0, 0, 5.2, 0.12, 0, 1.0, { see: true });
    }
    outdoorStairs(b, -30.7, -14.6, -Math.PI / 2, 2.6, 5.3, -TUN.h, 0.02, 'granite', 'stone');
    b.locker(b.frame(-38.2, -11, Math.PI / 2, -TUN.h), 0, 0, 0);
    b.sign(b.frame(-31.4, 20.6, 0.2), 'НА ПЕРОНИ ↓', 'arrow', 0, 1.9, 0, 1.7, 0.4);
    // ------------------------------------------------ Vorplatz und Kastanienallee
    for (let i = 0; i < 9; i++) leafTree(b, -48 + i * 12, 40.8, 7.4 + b.r() * 1.4, CHEST);
    for (let i = 0; i < 6; i++) leafTree(b, -30 + i * 12, 52.4, 7.6 + b.r(), CHEST);
    footbridge(b);
    // Vorortzug auf Gleis 1: steht er da, trennt er Hallenbahnsteig und Insel
    b.solid(b.frame(10, -2.6, 0, 0), 0, 0, 56, 2.8, 0.5, 3.8, { tag: 'zug' });
    luggage(b);
    hillside(b);
    signalBox(b);
    // Tunnelmund am Westende von Gleis 1: hier verschwindet der Vorortzug
    for (const s of [-1, 1]) b.box(b.frame(-52, -2.6 + s * 2.9, 0), 'granite', 0, 2.6, 0, 6, 5.2, 1.5, { tint: [0.5, 0.5, 0.5] });
    b.solid(b.frame(-52, -2.6, 0), 0, 0, 6, 7.3, -1, 5.2);
    b.box(b.frame(-52, -2.6, 0), 'granite', 0, 5.4, 0, 6, 1.4, 7.4, { tint: [0.54, 0.54, 0.54] });
    b.box(b.frame(-53.6, -2.6, 0), 'flat', 0, 2.4, 0, 0.1, 4.8, 4.4, { tint: [0.005, 0.006, 0.008] });
    kiosk(b, 25.6, 31, Math.PI, 'ГАЗЕТИ', [0.36, 0.44, 0.56]);
    kiosk(b, -14, 33, Math.PI, 'КАВА · КОФЕ', [0.5, 0.36, 0.26]);
    phoneBooth(b, b.frame(20, 26.4, 0), 0, 0);
    phoneBooth(b, b.frame(21.6, 26.4, 0), 0, 0);
    car(b, 10, 43.6, 0.02, [0.5, 0.48, 0.36]);
    car(b, -20, 48.4, Math.PI, [0.2, 0.24, 0.3], true);
    for (const [x, z, y] of [
      [-8, 34, 0],
      [6, 34, 0],
      [40, 34, 0],
    ] as const)
      bench(b, x, z, y);
    trash(b, b.frame(3.8, 24.6, 0), 0, 0);
    b.locker(b.frame(24.6, 13, Math.PI / 2), 0, 0, 0);
    b.locker(b.frame(-27, 24.4, 0), 0, 0, 0);
    b.locker(b.frame(44, -17.6, 0), 0, 0, 0);
    b.locker(b.frame(-10, -30.6, Math.PI), 0, 0, 0);
    loudspeaker(b, -8, 6.6, 0);
    loudspeaker(b, 16, -12.4, 0);
    loudspeaker(b, 14, 34.4, 0);
    // Seitliche Abschluesse des Gebaeudes: vorn und hinten bleiben getrennt
    fence(
      b,
      [
        [-22, 12],
        [-32.4, 12],
      ],
      'iron',
      2.1,
    );
    fence(
      b,
      [
        [22, 12],
        [36.1, 12],
      ],
      'iron',
      2.1,
    );
    fence(
      b,
      [
        [39.9, 12],
        [50, 12],
      ],
      'iron',
      2.1,
    );
    b.sign(b.frame(35, 11.9, Math.PI), 'СЛУЖБОВИЙ ВХІД', 'plate', 0, 1.6, 0.06, 1.7, 0.26);
    block(b, -44, 60, Math.PI, { len: 26, d: 10, style: 'stalin', floors: 4, tint: [0.92, 0.84, 0.66], lit: 0.22, entries: [] });
    block(b, 6, 60.6, Math.PI, { len: 34, d: 10, style: 'stalin', floors: 5, tint: [0.84, 0.86, 0.76], lit: 0.2, entries: [] });
    block(b, 48, 60, Math.PI, { len: 22, d: 10, style: 'stalin', floors: 4, tint: [0.94, 0.8, 0.62], lit: 0.24, entries: [] });
    lampRow(b, [-46, 41], [50, 41], 6, 2.2, { kind: 1, h: 4.6, int: 24, color: WHITEL, range: 15 });
    lamps(
      b,
      [
        [-32.2, 27, -Math.PI / 2],
        [-24, -32, 0],
        [0, -32, 0],
        [12, -37, 0],
        [42, -31, 0],
        [44, 6.8, 0],
        [30, 35.4, 0],
      ],
      { kind: 2, int: 18, range: 13 },
    );
    exitGate(b, 50, -11.6, -Math.PI / 2, { title: 'ДО ОСТАННЬОГО ПОЇЗДА', mat: 'brickW', tint: [0.8, 0.82, 0.76], w: 4.6, h: 3.8 });
    perimeter(
      b,
      [
        [50, -8.25],
        [50, 56],
      ],
      'concrete',
      2.6,
    );
    perimeter(
      b,
      [
        [50, -14.95],
        [50, -58],
      ],
      'concrete',
      2.6,
    );
    perimeter(
      b,
      [
        [-50, 56],
        [-50, -58],
      ],
      'concrete',
      2.6,
    );
    b.solid(b.frame(0, 55.2, 0), 0, 0, 100, 0.6, -1, 3, { see: true });
    // Vor den Haustueren bleibt die Grenze offen
    for (const [x0, x1] of [
      [-50, -42.1],
      [-40.3, -3.7],
      [-1.9, 50],
    ])
      b.solid(b.frame((x0 + x1) / 2, -57.6, 0, HILL), 0, 0, x1 - x0, 0.6, -1, 3, { see: true });
    for (const [x, z, y, w, h] of [
      [92, 40, 1.57, 50, 24],
      [-92, 20, 1.57, 60, 22],
      [-30, 98, 0.05, 60, 26],
    ] as const)
      farBlock(b, x, z, y, w, h, 12, 0.16, [0.34, 0.36, 0.42]);
    // Kiewer Hoehen: Wohnhaenge uebereinander, darueber Kuppeln und der Fernsehturm
    farRidge(b, { r: 150, from: -84, to: 86, h: (d) => 26 + 9 * Math.sin(d * 0.06 + 1) + 4 * Math.sin(d * 0.17), haze: 0.5, step: 2.4 });
    skyline(b, { r: 92, from: -74, to: 76, y: 8, h: [9, 18], haze: 0.24, lit: 0.17, roof: 'old', gap: 0.14 });
    skyline(b, { r: 122, from: -78, to: 80, y: 19, h: [8, 17], haze: 0.4, lit: 0.13, roof: 'mixed', gap: 0.2 });
    skyline(b, { r: 118, from: 100, to: 260, h: [12, 27], haze: 0.4, lit: 0.12, roof: 'mixed', gap: 0.1 });
    farChurch(b, [22, 148, 32], 20, 0.52);
    farChurch(b, [14, 156, 33], 14, 0.55);
    farMast(b, [-30, 190, 26], 74, 0.66);
    street(b, LIFE);
    station(b, S.zone);
    b.spawn = { x: -42, y: 0.3, z: 38, yaw: -Math.PI / 2 };
    b.landmarks.push(
      { x: 0, z: 16, name: 'ВОКЗАЛ' },
      { x: 18, z: -14, name: 'МІСТ' },
      { x: -12, z: -49, name: 'ПОСТ 2' },
      { x: 38, z: 22, name: 'БАГАЖ' },
    );
    b.label('ОСТРІВНА ПЛАТФОРМА', 10, -14.3, 9);
    b.label('ТОННЕЛЬ', -36, -8, 9);
    b.batteries.push({ x: 40, y: 0.3, z: 5 }, { x: -36, y: -2.4, z: -4 }, { x: 46, y: 0.3, z: -36 }, { x: -46, y: 3.5, z: -50 });
    b.patrol = [
      at(b, 0, 5),
      at(b, 16, 5),
      at(b, 30, 2),
      at(b, 30, -13),
      at(b, 10, -14),
      at(b, -14, -14),
      at(b, -24, -14),
      at(b, -20, 5),
      at(b, 0, 27),
      at(b, 0, 16, 0.12),
      at(b, 17, 14, 0.12),
      at(b, 40, -14),
      at(b, 38, 22, 0.12),
      at(b, 18, -10, BR.y),
      at(b, -10, -35),
      at(b, -4, -44.4),
      at(b, 34, -45),
    ];
    b.watch = [
      at(b, -8, 4),
      at(b, 22, 6),
      at(b, 34, -12),
      at(b, 0, -12.4),
      at(b, -20, -12),
      at(b, 6, 20, 0.12),
      at(b, -30, 34),
      at(b, 24, 28),
      at(b, 0, -34.6),
      at(b, 40, -32),
      at(b, 18, -4, BR.y),
      at(b, -30, -45),
      at(b, 6, -45),
      at(b, 38, 34.4),
    ];
  },
};
