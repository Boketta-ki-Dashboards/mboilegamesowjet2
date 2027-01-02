import type { LevelDef } from '../types';
import { at } from '../types';
import { block, hall, portico, row } from '../../world/kit-building';
import { DADO, radiator } from '../../world/kit-interior';
import {
  bench,
  board,
  car,
  fence,
  garages,
  kiosk,
  outdoorStairs,
  phoneBooth,
  rails,
  retaining,
  trash,
  tree,
  utility,
  AMBER,
  WHITEL,
} from '../../world/kit-props';
import { carvedBalcony, leafTree, stall, vine } from '../../world/kit-south';
import { baseLight } from '../../world/kit-light';
import { ironBridge, massif, mast, minaret, ribDome, ropeBridge, rotunda } from '../../world/kit-terek';
import { closedRoad, coats, desk, exitGate, farBlock, lampRow, lamps, perimeter, stock, table, terrace, water } from '../common';
import { farBridge, farRidge, skyline } from '../../world/kit-far';
import { street } from '../../world/life';
import { cableDrum, toolBoard, workShelf } from '../../world/kit-life';
import { smooth } from '../../engine/math';
import type { Frame, WorldBuilder } from '../../world/builder';
import type { RGB } from '../../world/materials';
import { Ordzhonikidze } from './mission';
import { LIFE } from './life';
import { night } from './night';

/** Terek laengs z in der Mitte. Rechtes Ufer 0, unterer Kai -2,4; die Anhoehe am linken Ufer steigt in zwei Stufen. */
const H1 = 5,
  H2 = 10.5,
  Q = -2.4,
  E1 = -30,
  E2 = -53,
  HX = -14.5;
const base = (x: number, z: number): number => {
  const w = 1 - smooth(HX - 0.6, HX + 0.6, x),
    quay = x > 10 && x < 30 ? (1 - smooth(14.9, 15.7, x)) * smooth(-31.6, -30.8, z) * (1 - smooth(-5.2, -4.4, z)) : 0,
    bed = smooth(-10.4, -9.4, x) * (1 - smooth(9.4, 10.4, x));
  return w * (H1 * (1 - smooth(E1 - 0.6, E1 + 0.6, z)) + (H2 - H1) * (1 - smooth(E2 - 0.6, E2 + 0.6, z))) + Q * quay - 5.4 * bed;
};
const STONE: RGB = [0.62, 0.58, 0.5],
  LANT: RGB = [1, 0.8, 0.52];
/** Kleiner Ausguck mit Bruestung und Peilgeraet; die Vorderseite zeigt ins Tal */
function lookout(b: WorldBuilder, x: number, z: number, yaw: number, y: number, id: string, no: string): void {
  const f = b.frame(x, z, yaw, y);
  b.box(f, 'stone', 0, 0.02, 0, 5.6, 0.1, 3.6, { tint: STONE });
  for (const [a, c, w, r] of [
    [0, 1.7, 5.6, 0],
    [-2.7, 0.2, 3, Math.PI / 2],
    [2.7, 0.2, 3, Math.PI / 2],
  ]) {
    b.box(f, 'stone', a, 0.48, c, w, 0.96, 0.3, { tint: STONE, ry: r });
    if (r) b.solid(f, a, c, 0.3, w, -1, 1.02, { see: true });
    else b.solid(f, a, c, w, 0.3, -1, 1.02, { see: true });
  }
  const g = f.sub(0, 0, 1.15, Math.PI);
  b.rod(g, 'metal', 0, 0.55, 0, 0.05, 0.05, 1.1, 8, [0.3, 0.32, 0.32]);
  b.box(g, 'mgreen', 0, 1.18, 0, 0.44, 0.26, 0.2, { tint: [0.34, 0.42, 0.34] });
  b.tube(
    g,
    'metal',
    Array.from({ length: 15 }, (_, k): [number, number, number] => [
      Math.cos((k / 14) * 6.2832) * 0.34,
      1.68 + Math.sin((k / 14) * 6.2832) * 0.34,
      0,
    ]),
    0.018,
    5,
    [0.66, 0.64, 0.58],
  );
  b.solid(g, 0, 0, 0.4, 0.24, 0, 1.3, { see: true });
  b.use(id, g, 0, 1.24, 0.14, 0);
  b.sign(g, no, 'plate', 0, 0.86, 0.06, 0.34, 0.26);
  baseLight(b, g, 0, 2.5, 0.8, LANT, 2.5, 5);
}
/** Verteilerkasten auf Sockel, moeglicher Stoersender */
function junction(b: WorldBuilder, x: number, z: number, yaw: number, id: string): void {
  const f = b.frame(x, z, yaw);
  b.box(f, 'concrete', 0, 0.16, 0, 1.1, 0.34, 0.6, { tint: [0.56, 0.55, 0.52] });
  b.box(f, 'mgreen', 0, 0.98, 0, 0.96, 1.34, 0.46, { tint: [0.36, 0.44, 0.38] });
  for (const s of [-1, 1]) b.box(f, 'metal', s * 0.24, 0.98, 0.235, 0.44, 1.22, 0.015, { tint: [0.34, 0.42, 0.36] });
  b.sign(f, 'СВЯЗЬ', 'plate', 0, 0.62, 0.25, 0.5, 0.16);
  b.rod(f, 'metal', 0.34, 2.2, 0, 0.012, 0.012, 1.2, 5, [0.5, 0.5, 0.5]);
  b.solid(f, 0, 0, 1, 0.5, 0, 1.7);
  b.use(id, f, 0, 1.04, 0.3, 0);
  baseLight(b, f, 0, 2.4, 0.7, WHITEL, 3, 5);
}
export const level: LevelDef = {
  num: 17,
  id: 'l17',
  slug: '17-ordzhonikidze',
  date: '17. November 1976, 00:25',
  seed: 1976170,
  city: { de: 'Ordschonikidse (heute Wladikawkas)', en: 'Ordzhonikidze (today Vladikavkaz)', ru: 'Орджоникидзе' },
  title: { de: 'Die Stimme der Berge', en: 'The Voice of the Mountains', ru: 'Голос гор' },
  mechanicText: {
    de: 'Wer funkt, wird gepeilt. Er geht nicht zu dir, er geht voraus.',
    en: 'Whoever transmits is located. He does not come to you, he goes ahead.',
    ru: 'Кто выходит в эфир, того пеленгуют. Он идёт не к тебе, а вперёд тебя.',
  },
  intro: {
    de: 'Die Berge standen so nah, als hätten sie sich bewegt. Im Radio zählte eine Stimme bis neun.',
    en: 'The mountains stood so close they might have moved. On the radio a voice was counting to nine.',
    ru: 'Горы стояли так близко, будто сдвинулись. По радио голос считал до девяти.',
  },
  outro: {
    de: 'Hinter der Brücke begann der Fels. Die Stimme sprach weiter.',
    en: 'Beyond the bridge the rock began. The voice went on speaking.',
    ru: 'За мостом начались скалы. Голос продолжал говорить.',
  },
  exitText: { de: 'Der Weg ist frei!', en: 'The way is clear!', ru: 'Путь свободен!' },
  env: {
    fog: [0.05, 0.062, 0.088],
    fogDensity: 0.0118,
    skyTop: [0.008, 0.013, 0.032],
    skyLow: [0.07, 0.085, 0.125],
    hemiSky: [0.34, 0.44, 0.68],
    hemiGround: [0.2, 0.21, 0.24],
    hemi: 0.58,
    moon: [0.68, 0.8, 1.0],
    moonInt: 0.92,
    moonDir: [-0.5, 0.6, -0.3],
    weather: 'clear',
    precip: 0.06,
    wind: [1.5, 0.5],
    wet: 0,
    snowCover: 0.24,
    groundTex: 'gravel_floor',
    roadTex: 'asphalt_02',
    paveTex: 'square_concrete_pavers',
    pathTex: 'gravel_floor',
    sat: 0.9,
    tint: [0.95, 1.0, 1.09],
    gain: 1.06,
    ambience: 'amb_city',
    amb2: 'amb_wind',
    echo: 0.5,
    vis: 44,
  },
  civil: 0.6,
  dress: { news: 1, mail: 2, speakers: 2, laundry: 1 },
  terrain: { half: 78, base, drift: 0.12, berm: 0.1, ground: 'gravel', pathSurf: 'stone', roadSurf: 'asphalt' },
  mods: { sight: 0.82, hearing: 0.88, speed: 0.96 },
  night,
  mission: (h, n, v, s) => new Ordzhonikidze(h, n, v, s),
  build(b) {
    // ------------------------------------------------ Strassen und Wege
    b.path('road', 5.4, [36.8, -60], [36.8, 72]);
    b.path('road', 5.4, [48.2, -60], [48.2, 72]);
    b.path('pave', 5.2, [42.5, -50], [42.5, 66]);
    b.path('road', 7, [-62, 10], [-10.6, 10]);
    b.path('road', 7, [10.6, 10], [53, 10]);
    b.path('road', 5.4, [-16.6, 52], [-16.6, -27]);
    b.path('road', 6, [13, 57], [36, 57]);
    b.path('pave', 3, [12.4, 3], [12.4, 50]);
    b.path('path', 2.6, [18.4, 4], [18.4, -46]);
    b.path('path', 2.4, [-12.3, -28], [-12.3, -50]);
    b.path('path', 2.6, [-22, -32], [-22, -42], [-32, -44], [-32, -50]);
    b.path('path', 2.4, [-20, -40], [-66, -33]);
    b.path('path', 3, [-32, -55], [-32, -60], [-60, -58]);
    b.path('path', 2.6, [-64, -43], [-64, -36]);
    b.path('path', 2.6, [-32, -58], [-22, -60]);
    b.path('pave', 3, [-20, 32], [-24, 32]);
    b.path('path', 3, [-44, 12], [-44, 48]);
    b.plaza('pave', [33, -53], [52, -53], [52, -42], [33, -42]);
    for (const x of [36.8, 48.2])
      rails(
        b,
        [
          [x, -60],
          [x, 72],
        ],
        false,
      );
    // Gleise des Gueterbahnhofs hinter dem Tor, mit Bruecke und Tunnelmund am linken Ufer
    rails(b, [
      [11, -62.4],
      [78, -62.4],
    ]);
    rails(b, [
      [11, -67.4],
      [78, -67.4],
    ]);
    b.box(b.frame(0, -64.9, 0, 0), 'metal', 0, -0.25, 0, 22.6, 0.5, 8.4, { tint: [0.24, 0.26, 0.26] });
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const x = -10 + i * 2.5;
        b.box(b.frame(x, -64.9 + s * 4.2, 0, 0), 'metal', 0, 1.2, 0, 0.14, 2.5, 0.14, { tint: [0.24, 0.26, 0.26] });
        if (i < 8)
          b.tube(
            b.frame(x, -64.9 + s * 4.2, 0, 0),
            'metal',
            [
              [0, i % 2 ? 0 : 2.4, 0],
              [2.5, i % 2 ? 2.4 : 0, 0],
            ],
            0.06,
            4,
            [0.24, 0.26, 0.26],
          );
      }
    const TU = b.frame(-13.4, -64.9, Math.PI / 2, 0);
    b.box(TU, 'stone', 0, 3.6, -0.6, 11, 8.4, 1.6, { tint: STONE });
    b.box(TU, 'flat', 0, 2.4, 0.22, 7.6, 5.2, 0.04, { tint: [0.01, 0.01, 0.012] });
    // ------------------------------------------------ Terek
    water(b, -9.9, 9.9, -130, 130, -3.3);
    const bank = (x: number, z0: number, z1: number, y0 = -5, y1 = 0): void =>
      retaining(
        b,
        [
          [x, z0],
          [x, z1],
        ],
        y0,
        y1,
        'stone',
        true,
        STONE,
      );
    bank(-10.4, -61, -43.4);
    bank(-10.4, -40.6, 5.7);
    bank(-10.4, 14.3, 54);
    bank(10.4, -61, -43.4);
    bank(10.4, -40.6, -31.4);
    bank(10.4, -31, -5, -5.4, Q);
    bank(10.4, -4.6, 5.7);
    bank(10.4, 14.3, 53.6);
    bank(10.4, 60.4, 76);
    bank(-10.4, 60.4, 76);
    // Unterer Kai mit Treppen an beiden Enden
    bank(15.3, -31, -5, Q, 0);
    for (const [z, e] of [
      [-5, 1],
      [-31, -1],
    ] as const) {
      retaining(
        b,
        [
          [10.4, z],
          [11.5, z],
        ],
        Q,
        0,
        'stone',
        true,
        STONE,
      );
      retaining(
        b,
        [
          [14, z],
          [15.3, z],
        ],
        Q,
        0,
        'stone',
        true,
        STONE,
      );
      outdoorStairs(b, 12.75, z - e * 2.4, e > 0 ? Math.PI : 0, 2.3, 4.8, Q, 0);
      b.walk(b.frame(12.75, z + e * 0.7, 0, 0), 0, 0, 2.3, 1.8, 0.02, 0.02, 'stone');
    }
    for (const z of [-24, -12]) {
      const f = b.frame(11.3, z, 0, Q);
      b.cyl(f, 'metal', 0, 0, 0, 0.16, 0.13, 0.5, 10, [0.2, 0.2, 0.2]);
      b.cyl(f, 'metal', 0, 0.5, 0, 0.2, 0.18, 0.08, 10, [0.2, 0.2, 0.2]);
    }
    // ------------------------------------------------ Bruecken
    ironBridge(b, 10, 10.9, 7.4);
    b.label('ЧУГУННЫЙ МОСТ', 0, 10, 9);
    ropeBridge(b, -42, 10.9, 2.1);
    const K = b.frame(-11.9, -42, -Math.PI / 2);
    b.barrier(K, 0, 0.5, 2.3, 0.14, 0, 2.2);
    for (const y of [0.55, 0.95, 1.35])
      b.box(K, 'metal', 0, y, 0.5, 2.2, 0.05, 0.05, { tint: [0.3, 0.27, 0.24], rz: y === 0.95 ? 0.16 : -0.1 });
    b.box(K, 'mpaint', 1.44, 1.05, 0.36, 0.26, 0.34, 0.16, { tint: [0.5, 0.16, 0.12] });
    b.use('kette', K, 1.44, 1.05, 0.5, 0);
    b.sign(K, 'ПРОХОД ЗАКРЫТ', 'street', 0, 2.9, 0.46, 2.1, 0.34);
    b.label('МОСТКИ', 0, -42, 7);
    const splice = (f: Frame, id: string): void => {
      b.box(f, 'mgreen', 0, 1, 0, 0.42, 0.5, 0.2, { tint: [0.4, 0.46, 0.4] });
      b.tube(
        f,
        'flat',
        [
          [-0.1, 0.76, 0.06],
          [-0.3, 0.5, 0.2],
          [-0.05, 0.3, 0.3],
          [0.2, 0.42, 0.24],
        ],
        0.024,
        5,
        [0.05, 0.05, 0.05],
      );
      b.use(id, f, 0, 1, 0.14, 0);
      baseLight(b, f, 0, 2.2, 0.5, LANT, 2, 4);
    };
    splice(b.frame(0.4, -42.92, 0, 0), 'kabel0');
    splice(b.frame(14.86, -20, -Math.PI / 2, Q), 'kabel1');
    // ------------------------------------------------ Prospekt, Westseite
    const A = block(b, 27, -34.5, Math.PI / 2, {
      len: 26,
      d: 10,
      style: 'old',
      floors: 3,
      tint: [0.92, 0.72, 0.54],
      lit: 0.3,
      back: true,
      entries: [{ bay: 4, num: 1, dado: DADO.blue, name: 'Проспект Мира, 8', light: true }],
    });
    b.sign(A.front(7, 0.03), 'ПРОСПЕКТ МИРА 8', 'street', 0, 3.3, 0.02, 2.2, 0.34);
    b.sign(A.front(-8.6, 0.03), 'ДЗУЛ · ХЛЕБ', 'shop', 0, 2.9, 0.02, 3, 0.5);
    for (const x of [-10, 1.4, 9.8]) carvedBalcony(b, A.front(x, 0), 0, 4.5, 2.6, 1.1, 2.6, [0.34, 0.24, 0.18]);
    const R = hall(b, 27, -9, Math.PI / 2, {
      w: 14,
      d: 10,
      h: 7.6,
      mat: 'plasterY',
      tint: [0.9, 0.86, 0.72],
      roof: 'gable',
      roofMat: 'roof',
      name: 'Радиоклуб ДОСААФ',
      lit: 0.5,
      kind: 'culture',
      label: 'РАДИОКЛУБ',
      front: [
        { x: -4, y: 0.08, w: 1.7, h: 2.5, k: 'hole' },
        { x: 0.6, y: 1, w: 1.9, h: 1.8, k: 'tall', lit: true },
        { x: 4.2, y: 1, w: 1.9, h: 1.8, k: 'tall' },
        ...row(4, 14, 4.4, 1.5, 1.9, 'tall'),
      ],
      back: [
        { x: -3.6, y: 0.08, w: 1.5, h: 2.3, k: 'hole' },
        { x: 0, y: 1.1, w: 1.6, h: 1.5, k: 'win3' },
        ...row(4, 14, 4.4, 1.5, 1.9, 'tall'),
      ],
      rooms: [
        { x0: -6.7, x1: -1, z0: -4.7, z1: 4.7, h: 3.2, floor: 'woodF', dado: DADO.blue },
        { x0: -0.8, x1: 6.7, z0: -4.7, z1: 4.7, h: 3.2, floor: 'woodF', dado: DADO.blue },
      ],
      gaps: [
        { x0: -4.85, x1: -3.15, z0: 4.7, z1: 5, h: 2.45, door: 'wood' },
        { x0: 2.85, x1: 4.35, z0: -5, z1: -4.7, h: 2.25, door: 'wood' },
        { x0: -1, x1: -0.8, z0: -0.7, z1: 0.7, h: 2.2, door: 'wood' },
      ],
    });
    b.sign(R.F, 'РАДИОКЛУБ ДОСААФ', 'slogan', 0, 3.72, 0.06, 7, 0.6);
    b.lamp(R.F, -4, 2.9, 1.1, LANT, 9, 9);
    b.lamp(R.B, -3.6, 2.6, 1.1, LANT, 8, 8);
    b.within(R.zone, () => {
      const g = R.f;
      b.box(g, 'woodD', 3.6, 0.5, 0.6, 3.6, 0.86, 1.1, { tint: [0.5, 0.38, 0.27] });
      b.solid(g, 3.6, 0.6, 3.6, 1.1, 0, 0.98, { see: true });
      b.use('geraet', g, 3.2, 1.04, 0.9, 0);
      for (const [x, h] of [
        [2.3, 0.34],
        [4.3, 0.42],
        [4.9, 0.28],
      ]) {
        b.box(g, 'mpaint', x, 0.95 + h / 2, 0.4, 0.44, h, 0.34, { tint: [0.34, 0.37, 0.36] });
        b.disc(g, 'glow', x + 0.1, 0.95 + h * 0.6, 0.575, 0.05, 0.01, 10, [0.5, 1, 0.6]);
      }
      toolBoard(b, g, 5.2, 1.9, -4.68, 0, '3');
      workShelf(b, g, 6.3, 0.12, 2.9, -Math.PI / 2, 1);
      b.sign(g, 'ПОЗЫВНЫЕ', 'paper', 2, 1.9, -4.66, 1.1, 1.4);
      b.sign(g.sub(-6.66, 0, 1.4, Math.PI / 2), 'ПЕРЕДАЧА НА КЛЮЧЕ', 'paper', 0, 1.9, 0, 1.3, 1.5);
      for (const z of [-1.8, 0.4, 2.6]) {
        b.box(g, 'woodG', -4.9, 0.74, z, 2.6, 0.06, 0.6, { tint: [0.5, 0.38, 0.27] });
        b.solid(g, -4.9, z, 2.6, 0.6, 0, 0.78, { see: true });
        for (const s of [-1.1, 1.1]) b.box(g, 'metal', -4.9 + s, 0.42, z, 0.06, 0.6, 0.5, { tint: [0.3, 0.32, 0.32] });
        for (const s of [-0.7, 0.6]) b.box(g, 'bronze', -4.9 + s, 0.81, z, 0.16, 0.05, 0.08, { tint: [0.7, 0.55, 0.3] });
      }
      b.locker(g, -1.45, 0.12, 3.8, -Math.PI / 2);
      b.locker(g, 0.1, 0.12, -4.3, 0);
      coats(b, g, -6.6, 0.12, -3.6, Math.PI / 2, 3);
      radiator(b, g, 4.2, 0.12, 4.64, Math.PI);
      b.lamp(g, 3.4, 2.8, 0.6, WHITEL, 11, 10);
      b.lamp(g, -4, 2.8, 0, LANT, 10, 9);
      b.box(g, 'glow', 3.4, 3.06, 0.6, 0.34, 0.06, 0.34, { tint: [1, 0.95, 0.85] });
      b.box(g, 'glow', -4, 3.06, 0, 0.34, 0.06, 0.34, { tint: [1, 0.85, 0.6] });
      b.spots.push({ kind: 'hum', x: g.px(4.3, 0.4), y: 1.2, z: g.pz(4.3, 0.4), zone: b.zone });
    });
    const C = block(b, 27, 28, Math.PI / 2, {
      len: 26,
      d: 10,
      style: 'old',
      floors: 3,
      tint: [0.8, 0.84, 0.7],
      lit: 0.26,
      back: true,
      entries: [{ bay: 4, num: 2, dado: DADO.green, name: 'Проспект Мира, 14', light: true }],
    });
    b.sign(C.front(-8.6, 0.03), 'ФОТОАТЕЛЬЕ', 'shop', 0, 2.9, 0.02, 3, 0.5);
    b.sign(C.front(7, 0.03), 'ПРОСПЕКТ МИРА 14', 'street', 0, 3.3, 0.02, 2.2, 0.34);
    for (const x of [-10, 1.4, 9.8]) carvedBalcony(b, C.front(x, 0), 0, 4.5, 2.6, 1.1, 2.6, [0.3, 0.3, 0.2]);
    // ------------------------------------------------ Prospekt, Ostseite
    const E = block(b, 60, -38, -Math.PI / 2, { len: 28.8, style: 'stalin', floors: 4, tint: [0.94, 0.84, 0.66], lit: 0.3 });
    b.sign(E.front(6, 0.03), 'ГАСТРОНОМ', 'neon', 0, 3.9, 0.04, 5, 0.7);
    const TH = hall(b, 61, -9, -Math.PI / 2, {
      w: 22,
      d: 14,
      h: 11,
      mat: 'plasterY',
      tint: [0.96, 0.84, 0.6],
      roof: 'gable',
      roofMat: 'roof',
      name: 'x',
      lit: 0.3,
      kind: 'culture',
      label: 'ТЕАТР',
      front: [...row(3, 9, 0.9, 1.9, 3, 'door'), ...row(5, 20, 5.4, 1.5, 2.6, 'tall')],
    });
    portico(b, TH.F, 15, 0.9, 8, 6, 2.6, { title: 'РУССКИЙ ТЕАТР', tint: [0.96, 0.9, 0.76], titleStyle: 'gold', steps: 4 });
    b.lamp(TH.F, -5, 5, 4, LANT, 16, 14);
    b.lamp(TH.F, 5, 5, 4, LANT, 16, 14);
    const G = block(b, 60, 30, -Math.PI / 2, { len: 32.4, style: 'stalin', floors: 4, tint: [0.86, 0.76, 0.66], lit: 0.26 });
    b.sign(G.front(-8, 0.03), 'КНИГИ', 'shop', 0, 3.2, 0.04, 3, 0.56);
    b.sign(G.front(7, 0.03), 'АПТЕКА', 'shop', 0, 3.2, 0.04, 3, 0.56);
    // ------------------------------------------------ Boulevard
    for (let z = -46; z < 66; z += 8) {
      if (Math.abs(z - 10) < 7 || Math.abs(z + 24) < 6) continue;
      const x = (z + 46) % 16 ? 44.4 : 40.6;
      leafTree(b, x, z, 5.4 + b.r() * 1.4, [0.3, 0.22, 0.12]);
    }
    for (const z of [-38, -6, 22, 34, 54]) {
      bench(b, 41, z, Math.PI / 2);
      bench(b, 44, z + 2, -Math.PI / 2);
    }
    const P = rotunda(b, 42.5, -24);
    b.label('ПАВИЛЬОН', 42.5, -24, 7);
    b.box(P, 'woodD', 0, 0.66, -0.9, 2.9, 0.96, 0.5, { tint: [0.46, 0.34, 0.24] });
    b.box(P, 'mgreen', 0, 1.4, -1.02, 2.8, 0.56, 0.2, { tint: [0.34, 0.42, 0.36] });
    b.solid(P, 0, -1.06, 2.9, 0.4, 0, 1.7, { see: true });
    for (const i of [0, 1, 2]) {
      const x = (i - 1) * 0.94;
      for (const k of [-0.16, 0, 0.16]) b.disc(P, 'metal', x + k, 1.3, -0.9, 0.035, 0.03, 10, [0.16, 0.16, 0.17]);
      b.use('welle' + i, P, x, 1.3, -0.84, 0);
    }
    b.rod(P, 'metal', -1.7, 1.15, 0.4, 0.02, 0.02, 1.9, 6, [0.4, 0.4, 0.4]);
    b.cyl(P, 'metal', -1.7, 0.18, 0.4, 0.2, 0.2, 0.04, 12, [0.3, 0.3, 0.3]);
    b.box(P, 'metal', -1.7, 2.06, 0.46, 0.1, 0.14, 0.14, { tint: [0.6, 0.6, 0.58] });
    b.use('mikro1', P, -1.7, 1.6, 0.5, 0);
    b.lamp(P, 0, 2.9, 0.5, LANT, 12, 11);
    b.box(P, 'glow', 0, 3.14, 0.2, 0.4, 0.06, 0.4, { tint: [1, 0.86, 0.6] });
    // Kosta Chetagurow vor dem Theater
    const KO = b.frame(42.5, -4, -Math.PI / 2);
    b.box(KO, 'granite', 0, 0.2, 0, 2.6, 0.4, 2.6, { tint: [0.6, 0.56, 0.54] });
    b.box(KO, 'granite', 0, 1.3, 0, 1.1, 2.2, 1.1, { tint: [0.56, 0.5, 0.5] });
    b.prop('marble_bust_01', KO, 0, 2.4, 0, 0, { s: 1.7 });
    b.sign(KO, 'КОСТА ХЕТАГУРОВ', 'gold', 0, 1.5, 0.56, 1, 0.2);
    b.sign(KO, '1859 – 1906', 'gold', 0, 1.24, 0.56, 0.7, 0.16);
    b.solid(KO, 0, 0, 2.6, 2.6, 0, 3);
    kiosk(b, 42.5, 27, Math.PI / 2, 'СОЮЗПЕЧАТЬ', [0.3, 0.42, 0.5]);
    junction(b, 42.5, 47, Math.PI, 'stoer2');
    board(b, 33, 18, Math.PI / 2, 'АФИША');
    phoneBooth(b, b.frame(33, 42, Math.PI / 2), 0, 0);
    tramWiresZ(b);
    // ------------------------------------------------ Hoefe am rechten Ufer
    const TP = b.frame(20.4, -42.4, -Math.PI / 2);
    b.box(TP, 'brickR', 0, 1.35, -0.9, 3.6, 2.7, 2, { tint: [0.78, 0.66, 0.58] });
    b.box(TP, 'concrete', 0, 2.78, -0.9, 4, 0.16, 2.4, { tint: [0.56, 0.55, 0.52] });
    b.solid(TP, 0, -0.9, 3.6, 2, 0, 2.8);
    b.sign(TP, 'ТП-14 · 380 В', 'street', 0, 2.44, 0.12, 1.7, 0.28);
    b.box(TP, 'mgreen', 0, 1.26, 0.14, 2.2, 1.5, 0.1, { tint: [0.4, 0.46, 0.42] });
    for (const i of [0, 1, 2]) {
      b.cyl(TP, 'enamel', (i - 1) * 0.66, 0.96, 0.26, 0.07, 0.07, 0.26, 12, [0.86, 0.84, 0.78]);
      b.use('sich' + i, TP, (i - 1) * 0.66, 1.22, 0.24, 0);
    }
    b.lamp(TP, 0, 2.7, 0.9, WHITEL, 7, 8);
    b.spots.push({ kind: 'hum', x: 20.4, y: 1.4, z: -42.4, zone: 0 });
    garages(b, 25.6, 46.4, Math.PI, 3);
    vine(b, b.frame(18, 30, 0), 0, 0, 4, 3.4);
    table(b, b.frame(18, 30, 0.2), 0, 0, 0, 0, 2);
    stall(b, b.frame(16.6, 17.4, 0), 0, 0, 0, [0.5, 0.2, 0.16]);
    trash(b, b.frame(20.6, -18, 0), 0, 0);
    trash(b, b.frame(20.4, 42, 0), 0, 0);
    utility(b, b.frame(21.3, 14.4, -Math.PI / 2), 0, 0);
    // ------------------------------------------------ Linkes Ufer: Museum unter den Minaretten
    const M = hall(b, -31, 32, Math.PI / 2, {
      w: 18,
      d: 12,
      h: 8.6,
      mat: 'plasterY',
      tint: [0.92, 0.84, 0.64],
      name: 'Музей',
      lit: 0.25,
      kind: 'culture',
      label: 'МУЗЕЙ',
      front: [
        { x: 0, y: 0.08, w: 2, h: 3.1, k: 'hole' },
        ...[-6.6, -3.6, 3.6, 6.6].map((x) => ({ x, y: 1.4, w: 1.3, h: 3.4, k: 'tall' as const, lit: x === 3.6 })),
      ],
      back: [{ x: 4.4, y: 0.08, w: 1.5, h: 2.3, k: 'hole' }, ...[-6, -2].map((x) => ({ x, y: 1.4, w: 1.3, h: 3.4, k: 'tall' as const }))],
      rooms: [{ x0: -8.7, x1: 8.7, z0: -5.7, z1: 5.7, h: 6.4, floor: 'terr', dado: DADO.none }],
      gaps: [
        { x0: -1, x1: 1, z0: 5.7, z1: 6, h: 3.1, door: 'wood' },
        { x0: -5.15, x1: -3.65, z0: -6, z1: -5.7, h: 2.25, door: 'wood' },
      ],
    });
    for (const x of [-7.4, -2.2, 2.2, 7.4]) b.box(M.F, 'stone', x, 4.2, 0.12, 0.5, 8.4, 0.3, { tint: [0.8, 0.66, 0.5] });
    for (const y of [1, 5.3, 8.3]) b.box(M.F, 'stone', 0, y, 0.1, 18.2, 0.24, 0.3, { tint: [0.74, 0.58, 0.42] });
    for (let i = 0; i < 18; i++) b.box(M.F, 'stone', -8.5 + i, 8.95, 0.02, 0.5, 0.9, 0.34, { tint: [0.9, 0.82, 0.62] });
    ribDome(b, M.f, 8.6, 4);
    for (const s of [-1, 1]) minaret(b, b.frame(-26, 32 + s * 10.8, Math.PI / 2), 27);
    b.sign(M.F, 'КРАЕВЕДЧЕСКИЙ МУЗЕЙ', 'plate', 0, 3.6, 0.3, 3, 0.4);
    b.lamp(M.F, -2.6, 3, 1.4, LANT, 12, 11, { group: 'west' });
    b.lamp(M.F, 2.6, 3, 1.4, LANT, 12, 11, { group: 'west' });
    b.within(M.zone, () => {
      const g = M.f;
      for (const [x, z, t] of [
        [-5, 2.6, 'КОБАНСКАЯ КУЛЬТУРА'],
        [5, 2.6, 'ДАРЬЯЛ'],
        [-5.4, -2, 'АЛАНИЯ'],
        [1.6, -2.2, 'КАЗБЕК · 5033 М'],
      ] as const) {
        b.box(g, 'woodD', x, 0.55, z, 2.2, 0.86, 0.9, { tint: [0.42, 0.3, 0.2] });
        b.box(g, 'glass', x, 1.18, z, 2.1, 0.42, 0.82, { tint: [0.74, 0.84, 0.84] });
        for (let i = 0; i < 4; i++)
          b.box(g, 'bronze', x - 0.7 + i * 0.46, 1.03, z + (i % 2) * 0.16 - 0.08, 0.16, 0.07, 0.1, { tint: [0.56, 0.44, 0.24], ry: i });
        b.solid(g, x, z, 2.2, 0.9, 0, 1.4, { see: true });
        b.sign(g, t, 'plate', x, 0.72, z + 0.47, 1.5, 0.18);
      }
      b.prop('marble_bust_01', g, 7.6, 0.12, -4.6, -0.6, { s: 1.5 });
      desk(b, g, 7, 0.12, 4.2, Math.PI, true);
      b.use('horch0', g, 7, 1.05, 3.7, Math.PI);
      b.locker(g, -8.3, 0.12, 3.6, Math.PI / 2);
      b.locker(g, 8.3, 0.12, -1.6, -Math.PI / 2);
      b.lamp(g, -3, 4.6, 0, LANT, 13, 12, { group: 'west' });
      b.lamp(g, 5, 4.6, 0, LANT, 13, 12);
      for (const x of [-3, 5]) b.box(g, 'glow', x, 4.9, 0, 0.5, 0.12, 0.5, { tint: [1, 0.84, 0.56] });
    });
    junction(b, -43.6, 38, -Math.PI / 2, 'stoer0');
    // Werkstatt fuer Rundfunkgeraete
    const W = hall(b, -38, -3, 0, {
      w: 12,
      d: 8,
      h: 4.4,
      mat: 'plasterB',
      tint: [0.7, 0.78, 0.76],
      roof: 'gable',
      roofMat: 'roof',
      name: 'Радиомастерская',
      lit: 0.4,
      front: [
        { x: -3.4, y: 0.08, w: 1.5, h: 2.2, k: 'hole' },
        { x: 1.4, y: 1, w: 3.4, h: 1.6, k: 'shop', lit: true },
      ],
      right: [{ x: 0, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }],
      back: [{ x: 3.4, y: 0.08, w: 1.4, h: 2.2, k: 'hole' }],
      rooms: [{ x0: -5.7, x1: 5.7, z0: -3.7, z1: 3.7, h: 3.1, floor: 'woodF', dado: DADO.green }],
      gaps: [
        { x0: -4.15, x1: -2.65, z0: 3.7, z1: 4, h: 2.15, door: 'wood' },
        { x0: 5.7, x1: 6, z0: -0.65, z1: 0.65, sill: 0.95, h: 1.35 },
        { x0: -4.1, x1: -2.7, z0: -4, z1: -3.7, h: 2.15, door: 'steel' },
      ],
    });
    b.sign(W.F, 'РЕМОНТ РАДИО И ТЕЛЕВИЗОРОВ', 'shop', 1, 3.2, 0.05, 5.4, 0.5);
    b.lamp(W.F, -3.4, 2.5, 1, LANT, 8, 9, { group: 'west' });
    b.vault('window', W.f.sub(0, 0.12, 0), 5.85, 0, Math.PI / 2, 1.2, 0.95, 0.9);
    b.within(W.zone, () => {
      const g = W.f;
      const q = g.sub(0.6, 0, -3.68);
      b.box(q, 'woodD', 0, 1.3, 0.16, 2.6, 2.1, 0.32, { tint: [0.44, 0.32, 0.22] });
      b.box(q, 'flat', 0, 1.3, 0.325, 2.44, 1.94, 0.01, { tint: [0.1, 0.08, 0.07] });
      for (const y of [0.5, 0.98, 1.9]) b.box(q, 'woodD', 0, y, 0.34, 2.44, 0.04, 0.2, { tint: [0.5, 0.37, 0.26] });
      for (const i of [0, 1, 2]) {
        const x = (i - 1) * 0.78;
        b.cyl(q, 'glass', x, 1.0, 0.34, 0.07, 0.06, 0.3, 12, [0.86, 0.94, 0.94]);
        b.cyl(q, 'metal', x, 0.98, 0.34, 0.075, 0.075, 0.05, 12, [0.2, 0.2, 0.2]);
        b.use('roehre' + i, q, x, 1.46, 0.42, 0);
      }
      b.solid(q, 0, 0.16, 2.6, 0.4, 0, 2.3);
      b.box(g, 'woodD', -1.2, 0.5, 1.5, 2.8, 0.86, 0.9, { tint: [0.5, 0.38, 0.27] });
      b.solid(g, -1.2, 1.5, 2.8, 0.9, 0, 0.98, { see: true });
      for (const [x, w, h] of [
        [-2, 0.62, 0.46],
        [-0.9, 0.5, 0.36],
      ]) {
        b.box(g, 'woodG', x, 0.94 + h / 2, 1.4, w, h, 0.4, { tint: [0.46, 0.3, 0.19] });
        b.box(g, 'winDark', x - 0.06, 0.95 + h / 2, 1.605, w * 0.6, h * 0.66, 0.01, { tint: [0.5, 0.6, 0.62] });
      }
      b.use('horch1', g, -0.9, 1.2, 1.66, 0);
      b.locker(g, -5.35, 0.12, -1.2, Math.PI / 2);
      workShelf(b, g, 5.05, 0.12, 2.5, -Math.PI / 2, 0);
      cableDrum(b, g, 4.4, 0.12, -2.7, 0.2);
      b.solid(g, 4.4, -2.7, 1, 1, 0, 0.95, { see: true });
      b.lamp(g, -0.6, 2.7, 0.4, LANT, 11, 10, { group: 'west' });
      b.lamp(g, 2, 2.6, -2.4, WHITEL, 6, 7);
      b.box(g, 'glow', -0.6, 2.96, 0.4, 0.3, 0.06, 0.3, { tint: [1, 0.86, 0.6] });
    });
    const D = block(b, -57, -9, Math.PI / 2, {
      len: 15.4,
      d: 10,
      style: 'old',
      floors: 2,
      tint: [0.72, 0.6, 0.5],
      lit: 0.2,
      back: true,
      entries: [{ bay: 3, num: 3, dado: DADO.blue, name: 'Осетинская слободка, 3', light: true }],
    });
    carvedBalcony(b, D.front(5.2, 0), 0, 4.5, 2.6, 1.2, 2.6, [0.36, 0.26, 0.2]);
    const I = block(b, -57, 30, Math.PI / 2, {
      len: 21,
      d: 10,
      style: 'old',
      floors: 2,
      tint: [0.86, 0.78, 0.6],
      lit: 0.24,
      back: true,
      entries: [{ bay: 5, num: 4, dado: DADO.green, name: 'Осетинская слободка, 11', light: true }],
    });
    for (const x of [-7.6, -1]) carvedBalcony(b, I.front(x, 0), 0, 4.5, 2.6, 1.2, 2.6, [0.3, 0.34, 0.26]);
    vine(b, b.frame(-48, 24, 0), 0, 0, 3.6, 4);
    table(b, b.frame(-48, 24, 0.1), 0, 0, 0, 0, 2);
    leafTree(b, -47.6, 45, 6.4, [0.3, 0.22, 0.12]);
    tree(b, -49, -18, 6, false);
    tree(b, -28, -18, 6, false);
    car(b, -20.6, -6, Math.PI / 2, [0.62, 0.58, 0.46]);
    car(b, 50.4, 59, -Math.PI / 2, [0.3, 0.38, 0.46]);
    // ------------------------------------------------ Anhoehe
    terrace(
      b,
      E1,
      -70,
      HX,
      0,
      H1,
      [
        { x: -22, w: 2.6 },
        { x: -46, w: 2.2 },
      ],
      'stone',
      STONE,
      true,
    );
    terrace(
      b,
      E2,
      -70,
      HX,
      H1,
      H2,
      [
        { x: -32, w: 2.6 },
        { x: -65.2, w: 2.2 },
      ],
      'stone',
      STONE,
      true,
    );
    retaining(
      b,
      [
        [HX + 0.4, E1],
        [HX + 0.4, E2],
      ],
      0,
      H1,
      'stone',
      true,
      STONE,
    );
    retaining(
      b,
      [
        [HX + 0.4, E2],
        [HX + 0.4, -75],
      ],
      0,
      H2,
      'stone',
      true,
      STONE,
    );
    const J = block(b, -52, -44, 0, { len: 18.9, d: 8, style: 'old', floors: 1, tint: [0.78, 0.7, 0.56], lit: 0.2, back: true });
    b.sign(J.front(0, 0.03), 'ГОРНОСПАСАТЕЛИ', 'plate', 0, 3, 0.02, 2.6, 0.36);
    stock(b, b.frame(-38, -47, 0, H1), 0, 0, 0);
    lookout(b, -18.6, -37, Math.PI / 2, H1, 'hoch0', '1');
    lookout(b, -47, -56.2, 0, H2, 'hoch1', '2');
    mast(b, -23.4, -67, 30);
    b.label('МАЧТА', -23.4, -67, 7);
    b.lamp(b.frame(-23.4, -67, 0, H2), 2, 4, 2, [1, 0.24, 0.16], 22, 22, { group: 'mast' });
    b.lamp(b.frame(-31, -61, 0, H2), 0, 5, 3, WHITEL, 20, 18, { group: 'mast' });
    const Z = hall(b, -37, -67, 0, {
      w: 13,
      d: 8,
      h: 4.6,
      mat: 'brickW',
      tint: [0.84, 0.82, 0.76],
      name: 'Радиоцентр',
      lit: 0.4,
      label: 'РАДИОЦЕНТР',
      front: [
        { x: 3.4, y: 0.08, w: 1.5, h: 2.2, k: 'hole' },
        { x: -1.6, y: 1.1, w: 3.4, h: 1.5, k: 'factory', lit: true },
      ],
      left: [{ x: 0, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }],
      rooms: [{ x0: -6.2, x1: 6.2, z0: -3.7, z1: 3.7, h: 3.4, floor: 'lino', dado: DADO.blue }],
      gaps: [
        { x0: 2.65, x1: 4.15, z0: 3.7, z1: 4, h: 2.15, door: 'steel' },
        { x0: -6.5, x1: -6.2, z0: -0.65, z1: 0.65, sill: 0.95, h: 1.35 },
      ],
    });
    b.sign(Z.F, 'РАДИОЦЕНТР · ВХОД ВОСПРЕЩЁН', 'slogan', 0, 3.6, 0.05, 6, 0.5);
    b.lamp(Z.F, 3.4, 2.5, 1, LANT, 9, 9);
    b.vault('window', Z.f.sub(0, 0.12, 0), -6.35, 0, -Math.PI / 2, 1.2, 0.95, 0.9);
    b.within(Z.zone, () => {
      const g = Z.f;
      for (let i = 0; i < 5; i++) {
        const q = g.sub(-4.4 + i * 1.5, 0, -3.66);
        b.box(q, 'mgreen', 0, 1.15, 0.3, 1.4, 2.06, 0.6, { tint: [0.4, 0.46, 0.44] });
        b.box(q, 'flat', 0, 1.6, 0.605, 1.16, 0.62, 0.01, { tint: [0.08, 0.1, 0.09] });
        for (const k of [-0.36, 0, 0.36])
          b.disc(q, i === 2 ? 'glow' : 'enamel', k, 1.6, 0.615, 0.1, 0.015, 12, i === 2 ? [1, 0.6, 0.25] : [0.86, 0.84, 0.76]);
        b.solid(q, 0, 0.3, 1.4, 0.6, 0, 2.2);
        if (i === 2) b.use('sender', q, 0, 1.06, 0.66, 0);
      }
      const q = g.sub(-2.4, 0, 1.5);
      b.box(q, 'woodD', 0, 0.72, 0, 2.4, 0.07, 0.9, { tint: [0.46, 0.33, 0.23] });
      for (const s of [-1, 1]) b.box(q, 'woodD', s * 1.05, 0.42, 0, 0.1, 0.6, 0.8, { tint: [0.46, 0.33, 0.23] });
      b.solid(q, 0, 0, 2.4, 0.9, 0, 0.78, { see: true });
      b.rod(q, 'metal', -0.3, 0.96, 0, 0.012, 0.012, 0.4, 6, [0.5, 0.5, 0.5]);
      b.box(q, 'metal', -0.3, 1.2, 0.04, 0.1, 0.16, 0.1, { tint: [0.3, 0.3, 0.3] });
      b.box(q, 'mpaint', 0.5, 0.94, -0.06, 0.6, 0.36, 0.4, { tint: [0.34, 0.4, 0.36] });
      b.use('mikro0', q, -0.3, 1.12, 0.14, 0);
      b.use('horch2', q, 0.5, 0.98, 0.2, 0);
      b.locker(g, 5.85, 0.12, -1.4, -Math.PI / 2);
      b.locker(g, -1, 0.12, 3.3, Math.PI);
      radiator(b, g, 1.2, 0.12, 3.66, Math.PI);
      coats(b, g, 6.1, 0.12, 2, -Math.PI / 2, 2);
      b.lamp(g, -2.4, 3, 0.4, WHITEL, 11, 10);
      b.lamp(g, 3, 3, 0, LANT, 9, 9);
      for (const x of [-2.4, 3]) b.box(g, 'glow', x, 3.24, 0.2, 0.34, 0.06, 0.34, { tint: [1, 0.94, 0.82] });
      b.spots.push({ kind: 'hum', x: g.px(-1, -3), y: 1.4, z: g.pz(-1, -3), zone: b.zone });
    });
    // ------------------------------------------------ Bahnhof und Suedbruecke: die beiden Ausgaenge
    exitGate(b, 30, -54, 0, { title: 'К ПОЕЗДАМ', mat: 'stone', tint: [0.8, 0.72, 0.6], w: 4.2, h: 3.8, way: 1, star: false });
    junction(b, 47.4, -50.6, 0, 'stoer1');
    const SG = b.frame(37.6, -52.6, 0);
    b.box(SG, 'concrete', 0, 0.16, 0, 1, 0.34, 0.8, { tint: [0.56, 0.55, 0.52] });
    b.box(SG, 'mpaint', 0, 0.7, 0, 0.34, 0.8, 0.4, { tint: [0.3, 0.33, 0.34] });
    b.rod(SG, 'metal', 0.05, 1.3, 0.1, 0.03, 0.026, 0.8, 8, [0.6, 0.6, 0.6]);
    b.solid(SG, 0, -0.1, 0.9, 0.5, 0, 1.3, { see: true });
    b.sign(SG, 'СИГНАЛ 2', 'plate', 0, 0.86, 0.21, 0.32, 0.14);
    b.use('signal', SG, 0, 1.1, 0.3, 0);
    baseLight(b, SG, 0, 2.5, 0.6, AMBER, 3, 6);
    exitGate(b, 17.4, 57, Math.PI / 2, { title: 'ЮЖНЫЙ МОСТ', mat: 'stone', tint: [0.7, 0.66, 0.58], w: 4.6, h: 3.8, star: false });
    const BM = b.frame(20, 52.6, Math.PI / 2);
    b.box(BM, 'mpaint', 0, 0.58, 0, 0.42, 1.16, 0.42, { tint: [0.72, 0.68, 0.58] });
    b.rod(BM, 'metal', 0, 1.22, 0, 0.14, 0.14, 0.12, 14, [0.5, 0.16, 0.12]);
    b.solid(BM, 0, 0, 0.44, 0.44, 0, 1.3, { see: true });
    b.sign(BM, 'ШЛАГБАУМ', 'plate', 0, 0.8, 0.22, 0.36, 0.14);
    b.use('baum', BM, 0, 1.12, 0.3, 0);
    baseLight(b, BM, 0, 2.5, 0.6, AMBER, 3, 6);
    const SF = b.frame(0, 57, 0, 0);
    b.box(SF, 'asphalt', 0, -0.04, 0, 23, 0.14, 7, { tint: [0.5, 0.5, 0.5] });
    b.box(SF, 'concrete', 0, -0.42, 0, 23, 0.64, 7.6, { tint: [0.58, 0.57, 0.54] });
    for (const s of [-1, 1]) {
      b.box(SF, 'concrete', 0, 0.5, s * 3.6, 23, 0.9, 0.26, { tint: [0.64, 0.62, 0.58] });
      for (const x of [-9, 0, 9]) b.lamp(SF, x, 4, s * 3, LANT, x ? 0 : 12, 14);
      for (const x of [-9, 0, 9]) {
        b.cyl(SF, 'metal', x, 0.9, s * 3.6, 0.06, 0.045, 3.2, 8, [0.24, 0.26, 0.26]);
        b.box(SF, 'glow', x, 4.1, s * 3.4, 0.3, 0.12, 0.3, { tint: [1, 0.82, 0.54] });
      }
    }
    b.walk(SF, 0, 0, 23, 6.8, 0.03, 0.03, 'asphalt');
    b.path('road', 6, [-10.6, 57], [-40, 60], [-78, 70]);
    // ------------------------------------------------ Mauern, Uebersteige, Verstecke
    const wall = (p: [number, number][], h = 2.2): void => fence(b, p, 'concrete', h);
    wall([
      [22, -46],
      [16.4, -46],
    ]);
    wall([
      [16, 15],
      [16, 20],
    ]);
    wall([
      [16, 23],
      [16, 46],
    ]);
    wall([
      [22, 44],
      [16, 44],
    ]);
    wall([
      [-46, 15],
      [-46, 19],
    ]);
    wall([
      [-25, -18],
      [-25, -10],
    ]);
    wall([
      [-25, -7],
      [-25, 4],
    ]);
    wall([
      [-44, -20],
      [-30, -20],
    ]);
    const low = (x: number, z: number, L: number, yaw: number, y = 0): void => {
      const f = b.frame(x, z, yaw, y);
      b.box(f, 'stone', 0, 0.3, 0, L, 1.2, 0.42, { tint: STONE });
      b.box(f, 'concrete', 0, 0.93, 0, L + 0.04, 0.08, 0.5, { tint: [0.56, 0.53, 0.47] });
      b.solid(f, 0, 0, L, 0.44, -1, 0.97, { see: true });
      b.vault('wall', f, 0, 0, 0, 1.8, 0.96);
    };
    low(16, 21.5, 3, Math.PI / 2);
    low(-25, -8.5, 3, Math.PI / 2);
    low(-42, -33.6, 3.4, Math.PI / 2, H1);
    b.locker(b.frame(20.9, -29.5, -Math.PI / 2), 0, 0, 0);
    b.locker(b.frame(20.9, 24, -Math.PI / 2), 0, 0, 0);
    b.locker(b.frame(32.9, -19, Math.PI / 2), 0, 0, 0);
    b.locker(b.frame(52.2, 51, -Math.PI / 2), 0, 0, 0);
    b.locker(b.frame(-50.9, 44, Math.PI / 2), 0, 0, 0);
    b.locker(b.frame(-29, -18.6, 0), 0, 0, 0);
    b.locker(b.frame(-40.6, -48.5, 0, H1), 0, 0, 0);
    b.locker(b.frame(-56, -70.6, 0, H2), 0, 0, 0);
    b.locker(b.frame(14.6, -14, -Math.PI / 2, Q), 0, 0, 0);
    // ------------------------------------------------ Laternen
    const pro: Parameters<typeof lampRow>[5] = { kind: 1, h: 4.2, int: 18, range: 14, color: LANT };
    lampRow(b, [39.3, -48], [39.3, 64], 7, 0, pro, [3]);
    lampRow(b, [45.7, -40], [45.7, 62], 6, 0, pro, [3]);
    lampRow(b, [11.9, 18], [11.9, 48], 3, 0, { kind: 1, h: 3.4, int: 14, range: 12, color: LANT });
    lampRow(b, [-13.4, 48], [-13.4, -24], 5, 0, { kind: 1, h: 3.6, int: 15, range: 13, color: LANT, group: 'west' }, [2]);
    lamps(
      b,
      [
        [-44, 6, 0],
        [-30, 15, 0],
        [-46, -14, 0],
        [-44, 46, 0],
      ],
      { kind: 1, h: 3.4, int: 13, range: 12, color: LANT, group: 'west' },
    );
    lamps(
      b,
      [
        [-26, -36, 0],
        [-44, -36.4, 0],
        [-34, -56.6, 0],
        [-58, -60, 0],
      ],
      { kind: 1, h: 3.2, int: 12, range: 11, color: LANT, group: 'west' },
    );
    lamps(
      b,
      [
        [19.6, -25, 0],
        [18.8, -8, 0],
        [24, 50.5, 0],
        [34, -49, 0],
      ],
      { kind: 1, h: 3.2, int: 12, range: 11, color: LANT },
    );
    lamps(b, [[14, -26, 0]], { kind: 1, h: 3, int: 10, range: 10, color: LANT, group: 'flick' });
    // ------------------------------------------------ Grenzen
    for (const p of [
      [
        [16.4, -46],
        [16.4, -54],
        [26.6, -54],
      ],
      [
        [11, -46],
        [16.4, -46],
      ],
      [
        [33.4, -54],
        [68, -54],
      ],
      [
        [68, -54],
        [68, 68],
      ],
      [
        [68, 68],
        [17.4, 68],
        [17.4, 60.8],
      ],
      [
        [17.4, 53.2],
        [17.4, 50.6],
        [10.8, 50.6],
      ],
      [
        [-10.8, 52],
        [-70, 52],
      ],
      [
        [-70, 52],
        [-70, -75],
      ],
      [
        [-70, -75],
        [HX, -75],
      ],
      [
        [-14, -50.5],
        [-10.8, -50.5],
      ],
    ] as [number, number][][])
      perimeter(b, p, 'concrete', 2.8);
    closedRoad(b, 36.8, 66.6, 0, 5.4);
    closedRoad(b, 48.2, 66.6, 0, 5.4);
    for (const [x, z, y, w, h] of [
      [88, -20, -Math.PI / 2, 60, 18],
      [88, 44, -Math.PI / 2, 46, 15],
      [-88, 10, Math.PI / 2, 50, 9],
    ] as const)
      farBlock(b, x, z, y, w, h, 12, 0.2, [0.4, 0.36, 0.32]);
    // ------------------------------------------------ Kaukasus: Vorberge, Tafelberg, Hauptkamm mit Kasbek
    farRidge(b, {
      r: 118,
      from: 96,
      to: 268,
      h: (d) => 15 + 7 * Math.sin(d * 0.09) + 4 * Math.sin(d * 0.23 + 1),
      haze: 0.16,
      step: 2,
      jag: 1.6,
    });
    massif(b, {
      from: 92,
      to: 272,
      r: 176,
      floor: 24,
      line: 50,
      haze: 0.3,
      moon: -1,
      peaks: [
        { a: 104, h: 44, w: 14 },
        { a: 124, h: 62, w: 13 },
        // Stolowaja: breite Platte suedoestlich der Stadt
        { a: 146, h: 74, w: 15, flat: 9 },
        { a: 170, h: 58, w: 12 },
        { a: 214, h: 66, w: 15 },
        { a: 236, h: 54, w: 14 },
        { a: 258, h: 46, w: 14 },
      ],
    });
    massif(b, {
      from: 150,
      to: 250,
      r: 232,
      floor: 40,
      line: 66,
      haze: 0.5,
      moon: -1,
      rough: 3,
      peaks: [
        { a: 166, h: 92, w: 12 },
        // Kasbek
        { a: 190, h: 132, w: 19 },
        { a: 207, h: 98, w: 12 },
        { a: 228, h: 92, w: 13 },
      ],
    });
    skyline(b, { r: 100, from: -62, to: 62, y: 0, h: [7, 17], haze: 0.24, lit: 0.18, gap: 0.08 });
    skyline(b, { r: 122, from: 62, to: 104, y: 0, h: [9, 22], haze: 0.34, lit: 0.14 });
    skyline(b, { r: 118, from: 258, to: 300, y: 0, h: [6, 12], haze: 0.34, lit: 0.12, roof: 'old' });
    farBridge(b, -26, 104, 26, 104, 2, 0.26, 4);
    street(b, LIFE);
    b.spawn = { x: 37.4, y: 0.3, z: -46.5, yaw: Math.PI };
    b.landmarks.push(
      { x: -31, z: 32, name: 'МИНАРЕТЫ' },
      { x: -23.4, z: -67, name: 'МАЧТА' },
      { x: 0, z: 10, name: 'ЧУГУННЫЙ МОСТ' },
      { x: 61, z: -9, name: 'ТЕАТР' },
    );
    b.batteries.push({ x: 13, y: Q + 0.3, z: -27 }, { x: -40, y: 0.3, z: 46 }, { x: -62, y: H2 + 0.3, z: -70 }, { x: 20.5, y: 0.3, z: 38 });
    b.patrol = [
      at(b, 42.5, -40),
      at(b, 36.8, -14),
      at(b, 42.5, 10),
      at(b, 48, 34),
      at(b, 42, 60),
      at(b, 24, 56),
      at(b, 13, 30),
      at(b, 18, -6),
      at(b, 18.4, -32),
      at(b, 0, 10, 0.05),
      at(b, -17, 30),
      at(b, -44, 14),
      at(b, -30, 8),
      at(b, -17, -18),
      at(b, -24, -40),
      at(b, -50, -36),
      at(b, -38, -58),
    ];
    b.watch = [
      at(b, 33.5, -20),
      at(b, 42.5, 20),
      at(b, 52, 4),
      at(b, 12.6, 14),
      at(b, 13, -40),
      at(b, -13, 14),
      at(b, -20, 48),
      at(b, -48, 10),
      at(b, -13, -36),
      at(b, -18, -46),
      at(b, -60, -56),
      at(b, 50, -48),
    ];
  },
};
/** Oberleitung des Prospekts: dieselben Teile wie in Prag, hier laengs z */
function tramWiresZ(b: WorldBuilder): void {
  const DK: RGB = [0.09, 0.09, 0.1];
  for (let z = -48; z <= 64; z += 28) {
    for (const x of [33.2, 51.8]) {
      const f = b.frame(x, z, 0);
      b.cyl(f, 'metal', 0, 0, 0, 0.11, 0.08, 7.2, 9, [0.26, 0.28, 0.27]);
      b.solid(f, 0, 0, 0.26, 0.26, 0, 6, { see: true });
    }
    b.tube(
      b.frame(0, z, 0, 0),
      'flat',
      [
        [33.2, 6.9, 0],
        [42.5, 6.1, 0],
        [51.8, 6.9, 0],
      ],
      0.014,
      4,
      DK,
    );
  }
  for (const x of [36.8, 48.2])
    b.tube(
      b.frame(x, 0, 0, 0),
      'flat',
      [
        [0, 5.75, -72],
        [0, 5.7, 0],
        [0, 5.75, 84],
      ],
      0.012,
      4,
      DK,
    );
}
