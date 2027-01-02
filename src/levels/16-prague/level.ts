import type { LevelDef } from '../types';
import { at } from '../types';
import { block, hall, row } from '../../world/kit-building';
import { DADO, radiator } from '../../world/kit-interior';
import { bench, car, fence, kiosk, phoneBooth, rails, retaining, trash, tree, utility, AMBER, WHITEL } from '../../world/kit-props';
import { balustrade, leafTree, pillar } from '../../world/kit-south';
import { baseLight } from '../../world/kit-light';
import { arcade, column, farCastle, farStoneBridge, tramWires } from '../../world/kit-prague';
import { farBlock, coats, desk, exitGate, lampRow, lamps, perimeter, stock, table, terrace, water } from '../common';
import { farChurch, farRidge, skyline } from '../../world/kit-far';
import { put, street } from '../../world/life';
import { cableDrum, toolBoard, workShelf } from '../../world/kit-life';
import { smooth } from '../../engine/math';
import type { Frame, WorldBuilder } from '../../world/builder';
import type { RGB } from '../../world/materials';
import { LINE, Prague } from './mission';
import { LIFE } from './life';
import { night } from './night';
import { czech } from './czech';

/** Uferstrasse und Uferpromenade 0, Oberstadt 3,4; im Suedwesten faellt die Rampe zur Faehre auf -3. */
const H1 = 3.4,
  EDGE = -22.6,
  EAST = 43.6;
const base = (x: number, z: number): number => {
  const h =
      H1 * (1 - smooth(EDGE - 0.6, EDGE + 0.6, z)) * (1 - smooth(EAST, EAST + 0.8, x)) -
      3 * (1 - smooth(-67, -58.4, x)) * smooth(39, 40.2, z),
    k = smooth(x < -57 ? 55.4 : 53.4, x < -57 ? 56.2 : 54.6, z);
  return h + (-6.4 - h) * k;
};
const WALL: RGB = [0.66, 0.6, 0.5],
  LANT: RGB = [1, 0.72, 0.38];
/** Hauszeichen und rote Strassentafel */
function plaque(b: WorldBuilder, f: Frame, x: number, y: number, text: string, no: string): void {
  b.sign(f, text, 'praha', x, y, 0.05, 1.5, 0.42);
  b.sign(f, no, 'praha', x + 1.1, y, 0.05, 0.42, 0.42);
}
/** Versteck: Nische mit losem Stein, darueber das Zeichen (bewegliches Teil der Aufgabe) */
function niche(b: WorldBuilder, f: Frame, id: string): void {
  b.box(f, 'stone', 0, 0.9, 0.16, 1.1, 1.8, 0.5, { tint: [0.7, 0.64, 0.54] });
  b.box(f, 'stone', 0, 1.9, 0.18, 1.3, 0.16, 0.62, { tint: [0.58, 0.53, 0.45] });
  b.box(f, 'flat', 0, 0.95, 0.4, 0.5, 0.46, 0.06, { tint: [0.06, 0.055, 0.05] });
  b.box(f, 'brickR', -0.06, 0.82, 0.46, 0.24, 0.13, 0.12, { tint: [0.7, 0.6, 0.55], ry: 0.3 });
  b.solid(f, 0, 0.16, 1.2, 0.56, 0, 2);
  b.use(id, f, 0, 0.98, 0.5, 0);
  baseLight(b, f, 0, 2.5, 0.7, LANT, 3, 5);
}
/** Haltestelle: Saeule, Fahrplankasten, Bank, Wetterdach */
function stop(b: WorldBuilder, x: number, z: number, yaw: number, name: string, id: string): void {
  const f = b.frame(x, z, yaw);
  for (const s of [-1, 1]) {
    b.box(f, 'metal', s * 2, 1.2, -0.5, 0.08, 2.4, 0.08, { tint: [0.3, 0.34, 0.32] });
    b.solid(f, s * 2, -0.5, 0.14, 0.14, 0, 2.4, { see: true });
  }
  b.box(f, 'corr', 0, 2.48, -0.1, 4.6, 0.07, 1.7, { tint: [0.4, 0.44, 0.42], rx: -0.06 });
  b.box(f, 'glass', 0, 1.35, -0.52, 3.9, 1.5, 0.03, { tint: [0.6, 0.7, 0.7] });
  b.box(f, 'woodG', 0, 0.46, -0.24, 2.4, 0.07, 0.42, { tint: [0.5, 0.36, 0.24] });
  for (const s of [-0.9, 0.9]) b.box(f, 'metal', s, 0.22, -0.24, 0.07, 0.44, 0.36, { tint: [0.2, 0.22, 0.22] });
  b.solid(f, 0, -0.34, 4, 0.5, 0, 2.3, { see: true });
  b.roofMask(f, 0, -0.1, 4.6, 1.7, 2.4);
  const p = f.sub(3.1, 0, 0);
  b.cyl(p, 'metal', 0, 0, 0, 0.045, 0.045, 2.9, 9, [0.5, 0.12, 0.1]);
  b.disc(p.sub(0, 2.7, 0, 0), 'enamel', 0, 0, 0.03, 0.26, 0.04, 20, [0.78, 0.1, 0.08]);
  b.sign(p, name, 'praha', 0, 2.24, 0.05, 1.1, 0.34);
  b.box(p, 'mpaint', 0, 1.45, 0.03, 0.72, 0.92, 0.06, { tint: [0.34, 0.4, 0.36] });
  b.solid(p, 0, 0, 0.2, 0.2, 0, 2.6, { see: true });
  b.use(id, p, 0, 1.42, 0.13, 0);
  b.lamp(f, 0, 2.3, 0.3, LANT, 8, 8);
  b.label(name, x, z, 7);
}
export const level: LevelDef = {
  num: 16,
  id: 'l16',
  slug: '16-prague',
  date: '9. Oktober 1976, 23:50',
  seed: 1976160,
  city: { de: 'Prag', en: 'Prague', ru: 'Прага' },
  title: { de: 'Die letzte Straßenbahn', en: 'The Last Tram', ru: 'Последний трамвай' },
  mechanicText: {
    de: 'Die Bahn nimmt ihm die Sicht und verschluckt deine Schritte.',
    en: 'The tram blocks his view and swallows your footsteps.',
    ru: 'Трамвай закрывает ему обзор и глушит твои шаги.',
  },
  intro: {
    de: 'Hinter den Fenstern liefen Radios. Auf der Straße war niemand. Nur die Bahn kam noch.',
    en: 'Radios played behind the windows. No one was on the street. Only the tram still came.',
    ru: 'За окнами играло радио. На улице никого. Только трамвай ещё ходил.',
  },
  outro: {
    de: 'Der letzte Wagen fuhr ohne Fahrer. Er hielt trotzdem an jeder Haltestelle.',
    en: 'The last tram ran without a driver. It still stopped at every stop.',
    ru: 'Последний вагон шёл без водителя. И всё же останавливался на каждой остановке.',
  },
  exitText: { de: 'Der Weg ist frei!', en: 'The way is clear!', ru: 'Путь свободен!' },
  env: {
    fog: [0.06, 0.056, 0.058],
    fogDensity: 0.0175,
    skyTop: [0.02, 0.022, 0.034],
    skyLow: [0.1, 0.082, 0.07],
    hemiSky: [0.42, 0.42, 0.48],
    hemiGround: [0.28, 0.21, 0.14],
    hemi: 0.5,
    moon: [0.66, 0.7, 0.82],
    moonInt: 0.26,
    moonDir: [-0.4, 0.66, 0.5],
    weather: 'rain',
    precip: 0.75,
    wind: [0.35, 0.2],
    wet: 1,
    snowCover: 0,
    groundTex: 'cobblestone_floor_04',
    roadTex: 'cobblestone_floor_04',
    paveTex: 'concrete_pavers',
    pathTex: 'cobblestone_floor_04',
    sat: 0.95,
    tint: [1.05, 1.0, 0.93],
    gain: 1.12,
    ambience: 'amb_rain',
    echo: 0.6,
    vis: 34,
  },
  civil: 0.4,
  terrain: { half: 78, base, drift: 0.04, berm: 0, ground: 'stone', pathSurf: 'stone', roadSurf: 'wet' },
  // Testspieler 0 von 15: enge Gassen, wenig Ausweichraum. Darum langsamer und weniger Zeugen als anderswo
  mods: { sight: 0.74, hearing: 0.78, speed: 0.9 },
  night,
  mission: (h, n, v, s) => new Prague(h, n, v, s),
  build(b) {
    b.tongue = czech;
    // ------------------------------------------------ Uferstrasse mit zwei Gleisen
    b.path('road', 9, [-90, 8.1], [90, 8.1]);
    for (const z of LINE.z)
      rails(
        b,
        [
          [-77, z],
          [77, z],
        ],
        false,
      );
    b.path('pave', 2.2, [-77, 2.3], [50, 2.3]);
    b.path('pave', 2, [-77, 13.8], [50, 13.8]);
    b.path('pave', 7, [-58, 45.4], [44, 45.4]);
    b.path('pave', 3, [8.8, 14], [8.8, 42]);
    b.path('pave', 3, [43.4, 14], [43.4, 42]);
    b.path('pave', 4, [-44, -26.4], [42, -26.4]);
    b.plaza('pave', [-13, -46], [8, -46], [8, -25], [-13, -25]);
    b.path('pave', 2.4, [-12, 2], [-12, -10]);
    b.path('pave', 2.2, [28, -9], [28, -18]);
    b.path('pave', 3, [44, 2], [47, -10], [56, -10]);
    b.plaza('pave', [-71, -4.6], [-48.4, -4.6], [-48.4, 3.2], [-71, 3.2]);
    tramWires(b, -72, 72, LINE.z, [3.2, 12.9]);
    terrace(
      b,
      EDGE,
      -47,
      EAST,
      0,
      H1,
      [
        { x: -41, w: 2.2 },
        // Die Treppenwange (0,4 breit) endet vor der Mauer der Werkstatt
        { x: -1.4, w: 2.6 },
        { x: 30, w: 2.2 },
      ],
      'stone',
      WALL,
      true,
    );
    retaining(
      b,
      [
        [EAST + 0.4, EDGE],
        [EAST + 0.4, -47],
      ],
      0,
      H1,
      'stone',
      true,
      WALL,
    );
    // ------------------------------------------------ Suedseite: Haeuser zwischen Strasse und Fluss
    const A = block(b, -39, 19.8, Math.PI, {
      len: 26,
      d: 10,
      style: 'old',
      floors: 3,
      tint: [0.94, 0.84, 0.62],
      lit: 0.3,
      back: true,
      entries: [{ bay: 4, num: 12, dado: DADO.blue, name: 'Dům č. 12', light: true }],
    });
    plaque(b, A.front(7.2, 0.02), 0, 3.4, 'NÁBŘEŽNÍ', '12');
    // Haus des Concierge: Durchgang mit Briefkaesten zwischen Strasse und Uferhof
    const K = hall(b, -21, 19.8, Math.PI, {
      w: 9,
      d: 10,
      h: 7.4,
      mat: 'plasterB',
      tint: [0.84, 0.82, 0.74],
      roof: 'gable',
      roofMat: 'roof',
      name: 'Domovník',
      lit: 0.5,
      front: [
        { x: -2.6, y: 0.08, w: 1.6, h: 2.4, k: 'hole' },
        { x: 1.9, y: 1.1, w: 1.5, h: 1.5, k: 'old', lit: true },
        ...row(3, 9, 4.3, 1.1, 1.7, 'old'),
      ],
      back: [
        { x: -2.2, y: 0.08, w: 1.5, h: 2.3, k: 'hole' },
        { x: 2, y: 1.1, w: 1.3, h: 1.4, k: 'old' },
        ...row(3, 9, 4.3, 1.1, 1.7, 'old'),
      ],
      rooms: [{ x0: -4.2, x1: 4.2, z0: -4.7, z1: 4.7, h: 3.1, floor: 'terr', dado: DADO.green }],
      gaps: [
        { x0: -3.4, x1: -1.8, z0: 4.7, z1: 5, h: 2.35, door: 'wood' },
        { x0: 1.45, x1: 2.95, z0: -5, z1: -4.7, h: 2.25, door: 'wood' },
      ],
    });
    plaque(b, K.F, 1.9, 3.3, 'U TŘÍ LIP', '14');
    b.lamp(K.F, -2.6, 2.8, 1, LANT, 9, 9);
    b.within(K.zone, () => {
      const g = K.f,
        q = g.sub(-4.18, 0, 0.6, Math.PI / 2);
      b.box(q, 'woodD', 0, 1.5, 0.05, 2.5, 1.5, 0.1, { tint: [0.4, 0.28, 0.19] });
      for (const i of [0, 1, 2]) {
        const x = (i - 1) * 0.78;
        b.box(q, 'mpaint', x, 1.32, 0.17, 0.52, 0.42, 0.16, { tint: [0.28, 0.42, 0.4] });
        b.box(q, 'flat', x, 1.45, 0.255, 0.34, 0.035, 0.01, { tint: [0.05, 0.05, 0.05] });
        b.use('schranka' + i, q, x, 1.34, 0.27, 0);
      }
      b.sign(q, 'DOPISY', 'plate', 0, 2.36, 0.11, 0.9, 0.2);
      baseLight(b, q, 0, 2.6, 0.6, LANT, 5, 7);
      b.lamp(g, 0.6, 2.8, -0.6, WHITEL, 9, 9);
      b.box(g, 'glow', 0.6, 2.98, -0.6, 0.3, 0.05, 0.3, { tint: [1, 0.9, 0.7] });
      // Loge mit Theke
      b.box(g, 'woodD', 2.5, 0.62, 1.4, 3.3, 1.1, 0.16, { tint: [0.46, 0.33, 0.22] });
      b.box(g, 'glass', 2.5, 1.6, 1.4, 3.2, 0.9, 0.03, { tint: [0.7, 0.8, 0.8] });
      b.solid(g, 2.5, 1.4, 3.3, 0.18, 0, 2.1, { see: true });
      desk(b, g, 2.9, 0.12, 3.2, Math.PI / 2, true);
      b.locker(g, 3.88, 0.12, -0.8, -Math.PI / 2);
      coats(b, g, 0.2, 0.12, 4.62, Math.PI, 3);
      radiator(b, g, -1, 0.12, -4.66, 0);
      put(b, g, 'schlitten', -3.3, 0.12, -3.9, 0.3);
    });
    // 21,6 m lang: Der Giebel stoesst aussen an das Haus des Concierge, nicht in dessen Flur
    const B2 = block(b, -5.68, 19.8, Math.PI, { len: 21, d: 10, style: 'old', floors: 3, tint: [0.84, 0.66, 0.54], lit: 0.24, back: true });
    plaque(b, B2.front(-7.6, 0.02), 0, 3.4, 'NÁBŘEŽNÍ', '16');
    const C = block(b, 26, 20.8, Math.PI, { len: 26, d: 10, style: 'old', floors: 3, tint: [0.78, 0.8, 0.66], lit: 0.28, back: true });
    arcade(b, C.front(0, 0), 26, 7, 1.7, [0.86, 0.82, 0.7]);
    b.sign(C.front(-6, 0.03), 'POTRAVINY', 'shop', 0, 2.9, 0.02, 3.2, 0.5);
    b.sign(C.front(5.6, 0.03), 'KAVÁRNA', 'shop', 0, 2.9, 0.02, 2.8, 0.5);
    // ------------------------------------------------ Nordseite
    const D = block(b, -30, -3.6, 0, {
      len: 15.4,
      d: 10,
      style: 'old',
      floors: 2,
      tint: [0.9, 0.72, 0.56],
      lit: 0.26,
      back: true,
      entries: [{ bay: 3, num: 5, dado: DADO.green, name: 'Dům č. 5', light: true }],
    });
    plaque(b, D.front(-5.4, 0.02), 0, 3.3, 'NÁBŘEŽNÍ', '5');
    b.sign(D.front(4.8, 0.03), 'ZASTAVÁRNA', 'shop', 0, 2.9, 0.02, 2.8, 0.46);
    const F = block(b, 14, -3.6, 0, { len: 24, d: 10, style: 'old', floors: 3, tint: [0.74, 0.78, 0.8], lit: 0.22, back: true });
    plaque(b, F.front(-9.6, 0.02), 0, 3.4, 'NÁBŘEŽNÍ', '9');
    b.sign(F.front(2, 0.03), 'KNIHY', 'shop', 0, 2.9, 0.02, 2.2, 0.46);
    // Werkstatt im Mittelhof
    const W = hall(b, -9, -16, 0, {
      w: 12,
      d: 8,
      h: 4.2,
      mat: 'brickR',
      tint: [0.84, 0.74, 0.66],
      roof: 'gable',
      roofMat: 'roof',
      name: 'Dílna',
      lit: 0.5,
      front: [
        { x: -3.4, y: 0.08, w: 1.5, h: 2.2, k: 'hole' },
        { x: 1.6, y: 1.1, w: 3.2, h: 1.6, k: 'factory', lit: true },
      ],
      left: [{ x: 0.6, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }],
      right: [{ x: 0, y: 1.2, w: 1.8, h: 1.3, k: 'win3' }],
      rooms: [{ x0: -5.7, x1: 5.7, z0: -3.7, z1: 3.7, h: 3.1, floor: 'concF', dado: DADO.green }],
      gaps: [
        { x0: -4.15, x1: -2.65, z0: 3.7, z1: 4, h: 2.15 },
        { x0: -6, x1: -5.7, z0: -0.05, z1: 1.25, sill: 0.95, h: 1.35 },
      ],
    });
    // Tuer der Aufgabe: geht erst mit dem Schluessel auf
    b.barrier(W.f.sub(0, 0, 0), -3.4, 3.86, 1.5, 0.14, 0, 2.2);
    b.box(W.f, 'woodG', -2.75, 1.14, 4.14, 0.16, 2.1, 0.7, { tint: [0.34, 0.42, 0.36] });
    b.sign(W.F, 'DÍLNA', 'plate', -3.4, 2.64, 0.05, 1.2, 0.3);
    b.lamp(W.F, -3.4, 2.5, 1, LANT, 7, 8);
    b.vault('window', W.f.sub(0, 0.12, 0), -5.85, 0.6, -Math.PI / 2, 1.2, 0.95, 0.9);
    b.within(W.zone, () => {
      const g = W.f;
      b.box(g, 'woodD', 1.6, 0.5, -3.2, 3, 0.9, 0.8, { tint: [0.5, 0.4, 0.3] });
      b.solid(g, 1.6, -3.2, 3, 0.8, 0, 1, { see: true });
      b.prop('bench_vice_01', g, 2.7, 0.98, -3.1, 0, { s: 1 });
      b.use('balik', g, 1.1, 1.08, -2.95, 0);
      b.rod(g, 'metal', 1.75, 0.99, -3, 0.018, 0.018, 1.1, 8, [0.5, 0.5, 0.5]);
      toolBoard(b, g, 1.6, 1.8, -3.68, 0, '9');
      b.lamp(g, 1.4, 2.5, -2, AMBER, 9, 8);
      b.lamp(g, -3, 2.7, 0.6, AMBER, 9, 9);
      b.box(g, 'glow', 1.4, 2.72, -2, 0.3, 0.06, 0.3, { tint: [1, 0.8, 0.5] });
      b.locker(g, 5.35, 0.12, -2.4, -Math.PI / 2);
      workShelf(b, g, 5.05, 0.12, 2.4, -Math.PI / 2, 1);
      cableDrum(b, g, -4.6, 0.12, -2.6, 0.4);
      b.solid(g, -4.6, -2.6, 1, 1, 0, 0.95, { see: true });
      put(b, g, 'rad', 3.2, 0.12, 3.5, Math.PI);
      put(b, g, 'eimer', 0.4, 0.12, 3.4, Math.PI);
    });
    // ------------------------------------------------ Remise
    const R = hall(b, -60, -13, 0, {
      w: 22,
      d: 16,
      h: 7,
      mat: 'brickR',
      tint: [0.86, 0.76, 0.68],
      roof: 'gable',
      roofMat: 'roof',
      name: 'Vozovna',
      lit: 0.4,
      kind: 'culture',
      label: 'VOZOVNA',
      front: [
        { x: -7, y: 0.02, w: 4, h: 4.7, k: 'hole' },
        { x: 0, y: 0.02, w: 4, h: 4.7, k: 'gate' },
        { x: 7, y: 0.02, w: 4, h: 4.7, k: 'hole' },
      ],
      right: [
        { x: 2.6, y: 0.08, w: 1.4, h: 2.2, k: 'hole' },
        { x: -4, y: 2.4, w: 4, h: 2.2, k: 'factory', lit: true },
      ],
      back: row(4, 22, 2.6, 3, 2.2, 'factory'),
      rooms: [{ x0: -10.6, x1: 10.6, z0: -7.7, z1: 7.7, h: 5.6, floor: 'concF', dado: DADO.green }],
      gaps: [
        { x0: -9, x1: -5, z0: 7.7, z1: 8, h: 4.65 },
        { x0: 5, x1: 9, z0: 7.7, z1: 8, h: 4.65 },
        { x0: 10.7, x1: 11, z0: -3.3, z1: -1.9, h: 2.15, door: 'steel' },
      ],
    });
    b.sign(R.F, 'VOZOVNA', 'neon', 0, 5.9, 0.06, 6, 0.9);
    ['1', '2', '3'].forEach((t, i) => b.sign(R.F, t, 'praha', -7 + i * 7, 5, 0.06, 0.5, 0.5));
    for (const x of [-7, 7]) b.lamp(R.F, x, 4.6, 1.6, AMBER, 14, 13);
    for (const i of [0, 1, 2]) {
      const x = -67 + i * 7;
      rails(
        b,
        [
          [x, -4.9],
          [x, 1.5],
          [x + 3.4, 5.4],
        ],
        false,
      );
    }
    b.within(R.zone, () => {
      const g = R.f;
      for (const x of [-7, 0, 7])
        for (const s of [-0.76, 0.76]) b.box(g, 'metal', x + s, 0.135, 0, 0.07, 0.03, 15.2, { tint: [0.5, 0.48, 0.46] });
      // Zwei abgestellte Wagen, einer mit offener Verkleidung
      for (const [x, k] of [
        [0, 0],
        [7, 1],
      ]) {
        const t: RGB = k ? [0.52, 0.16, 0.12] : [0.6, 0.15, 0.11];
        b.box(g, 'mpaint', x, 1.25, -0.9, 2.4, 1.3, 12.6, { tint: t });
        b.box(g, 'enamel', x, 2.95, -0.9, 2.34, 0.5, 12.4, { tint: [0.84, 0.78, 0.62] });
        b.box(g, 'winDark', x, 2.3, -0.9, 2.36, 0.86, 12.2, { tint: [0.5, 0.55, 0.6] });
        for (let i = 0; i < 9; i++) b.box(g, 'enamel', x, 2.3, -6.8 + i * 1.48, 2.4, 0.88, 0.12, { tint: [0.8, 0.74, 0.58] });
        b.box(g, 'flat', x, 0.5, -0.9, 2.1, 0.5, 11.4, { tint: [0.06, 0.06, 0.06] });
        b.sign(g, k ? '9' : '22', 'plate', x, 2.96, 5.44, 0.5, 0.36);
        b.solid(g, x, -0.9, 2.5, 12.7, 0, 3.3);
      }
      const o = g.sub(-10.55, 0, -2, Math.PI / 2);
      b.box(o, 'woodD', 0, 1.6, 0.03, 1.7, 1.5, 0.06, { tint: [0.42, 0.3, 0.2] });
      b.use('tabule', o, 0, 1.5, 0.14, 0);
      baseLight(b, o, 0, 2.7, 0.7, WHITEL, 7, 8);
      desk(b, g, -9.2, 0.12, -6.4, 0, true);
      b.locker(g, -10.25, 0.12, 2, Math.PI / 2);
      b.locker(g, 10.25, 0.12, 3.6, -Math.PI / 2);
      workShelf(b, g, -4, 0.12, -7.1, 0, 0);
      put(b, g, 'werkbank', 3.5, 0.12, -7, 0);
      put(b, g, 'sackkarre', -3.6, 0.12, 5.6, 0.4);
      for (const [x, z] of [
        [-7, 1],
        [-7, -5],
        [3.5, 3],
      ])
        b.lamp(g, x, 4.9, z, AMBER, 13, 11);
      b.spots.push({ kind: 'hum', x: g.px(3, -6), y: 2, z: g.pz(3, -6), zone: b.zone });
    });
    // Weichenkaesten auf dem Vorplatz
    for (const i of [0, 1, 2]) {
      const f = b.frame(-64.6 + i * 7, 1.2, 0);
      b.box(f, 'mgreen', 0, 0.42, 0, 0.56, 0.84, 0.4, { tint: [0.42, 0.48, 0.44] });
      b.sign(f, String(i + 1), 'praha', 0, 0.56, 0.206, 0.26, 0.26);
      b.solid(f, 0, 0, 0.56, 0.4, 0, 0.9, { see: true });
      b.use('vyh' + i, f, 0, 1, 0.06, 0);
      baseLight(b, f, 0, 2.3, 0.6, i % 2 ? WHITEL : AMBER, 3, 6);
    }
    // ------------------------------------------------ Kellertuer im Hof hinter dem Pfandhaus
    const Q = b.frame(-31, -21.6, 0);
    b.box(Q, 'stone', 0, 1.25, -0.1, 2.6, 2.5, 0.5, { tint: [0.6, 0.55, 0.47] });
    b.box(Q, 'woodD', 0, 1.02, 0.17, 1.1, 2, 0.08, { tint: [0.3, 0.2, 0.14] });
    for (const y of [0.5, 1.5]) b.box(Q, 'metal', 0, y, 0.22, 1, 0.06, 0.02, { tint: [0.2, 0.2, 0.2] });
    b.box(Q, 'glow', 0, 0.05, 0.22, 0.9, 0.02, 0.01, { tint: [0.9, 0.6, 0.3] });
    b.solid(Q, 0, 0, 2.6, 0.5, 0, 2.5);
    b.use('kontakt', Q, 0, 1.3, 0.28, 0);
    baseLight(b, Q, 0, 2.5, 0.6, LANT, 3, 5);
    // Verstecke
    niche(b, b.frame(20, -21.9, 0), 'klic0');
    niche(b, b.frame(14, 38.6, Math.PI), 'klic1');
    niche(b, b.frame(-26, -30.6, 0, H1), 'klic2');
    // ------------------------------------------------ Haltestellen, Trafik
    stop(b, -24, 13.85, Math.PI, 'NÁBŘEŽNÍ', 'rad0');
    stop(b, 20, 2, 0, 'U MLÝNA', 'rad1');
    for (const [id, x, z, y] of [
      ['dvere0', -15.3, 12.9, Math.PI],
      ['dvere1', 19.3, 3.5, 0],
    ] as const)
      b.use(id, b.frame(x, z, y), 0, 1.35, 0, 0);
    kiosk(b, -2.4, 0.9, 0, 'TRAFIKA', [0.3, 0.42, 0.36]);
    b.use('trafika', b.frame(-2.4, 0.9, 0), 0.4, 1.35, 1.35, 0);
    column(b, -14.6, 1.6, ['DIVADLO', 'KONCERT', 'KINO']);
    column(b, 36.6, 1.6, ['KINO', 'VÝSTAVA', 'DIVADLO']);
    // ------------------------------------------------ Oberstadt
    const I1 = block(b, -30.5, -38, 0, {
      len: 21,
      d: 10,
      style: 'old',
      floors: 2,
      tint: [0.92, 0.86, 0.7],
      lit: 0.24,
      back: true,
      entries: [{ bay: 5, num: 3, dado: DADO.blue, name: 'Dům č. 3', light: true }],
    });
    plaque(b, I1.front(8, 0.02), 0, 3.3, 'HORNÍ ULIČKA', '3');
    const I2 = block(b, 22, -38, 0, { len: 24, d: 10, style: 'old', floors: 2, tint: [0.72, 0.6, 0.52], lit: 0.2, back: true });
    plaque(b, I2.front(-9.5, 0.02), 0, 3.3, 'HORNÍ ULIČKA', '8');
    // Kleine Kirche am Platz, Brunnen davor
    const S = hall(b, -2.6, -50.5, 0, {
      w: 13,
      d: 9,
      h: 10,
      mat: 'plasterY',
      tint: [0.9, 0.84, 0.68],
      roof: 'gable',
      roofMat: 'roof',
      name: 'x',
      lit: 0.1,
      front: [
        { x: 0, y: 0.1, w: 2.2, h: 3.4, k: 'door' },
        { x: -4, y: 4.4, w: 1.2, h: 3, k: 'tall' },
        { x: 4, y: 4.4, w: 1.2, h: 3, k: 'tall' },
      ],
    });
    for (const x of [-5.6, -2.2, 2.2, 5.6]) pillar(b, S.F, x, 0.3, 8.6, 0.3, 'plaster2', [0.92, 0.86, 0.72]);
    for (const x of [-4.6, 4.6]) {
      b.box(S.F, 'plasterY', x, 12, -1.6, 3, 4, 3, { tint: [0.9, 0.84, 0.68] });
      b.rod(S.F, 'mgreen', x, 14.6, -1.6, 1.9, 1.5, 1.4, 12, [0.3, 0.44, 0.38]);
      b.rod(S.F, 'mgreen', x, 16.1, -1.6, 1.3, 0.2, 2, 12, [0.3, 0.44, 0.38]);
    }
    const V = b.frame(-2.6, -35, 0, H1);
    b.cyl(V, 'stone', 0, 0, 0, 2.2, 2.3, 0.62, 22, [0.72, 0.68, 0.6]);
    b.cyl(V, 'water', 0, 0.5, 0, 1.95, 1.95, 0.02, 22, [0.2, 0.26, 0.28]);
    b.cyl(V, 'stone', 0, 0.3, 0, 0.3, 0.24, 1.9, 12, [0.68, 0.64, 0.56]);
    b.prop('marble_bust_01', V, 0, 2.2, 0, 0, { s: 1.3 });
    b.solid(V, 0, 0, 4.3, 4.3, 0, 0.7, { see: true });
    b.label('HORNÍ NÁMĚSTÍ', -2.6, -35, 8);
    // Hausglocke an der Pforte des Osthofs: lockt ihn an
    const G = b.frame(33.6, -12, -Math.PI / 2);
    b.box(G, 'stone', 0, 1.1, -0.1, 0.9, 2.2, 0.4, { tint: WALL });
    b.rod(G, 'bronze', 0, 2.36, 0.24, 0.2, 0.08, 0.24, 14, [0.7, 0.55, 0.3]);
    b.solid(G, 0, 0, 0.9, 0.4, 0, 2.2);
    b.use('zvonek', G, 0, 1.3, 0.2, 0);
    // ------------------------------------------------ Ostschleife: Umformer und letzter Wagen
    const E = hall(b, 39, -15, Math.PI / 2, {
      w: 7.4,
      d: 6,
      h: 4,
      mat: 'brickW',
      tint: [0.82, 0.76, 0.66],
      name: 'Měnírna',
      lit: 0.5,
      front: [
        { x: -1.9, y: 0.08, w: 1.4, h: 2.2, k: 'hole' },
        { x: 1.6, y: 1.2, w: 2, h: 1.4, k: 'factory', lit: true },
      ],
      left: [{ x: 0.4, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }],
      rooms: [{ x0: -3.4, x1: 3.4, z0: -2.7, z1: 2.7, h: 3, floor: 'concF', dado: DADO.green }],
      gaps: [
        { x0: -2.6, x1: -1.2, z0: 2.7, z1: 3, h: 2.15, door: 'steel' },
        { x0: -3.7, x1: -3.4, z0: -0.25, z1: 1.05, sill: 0.95, h: 1.35 },
      ],
    });
    b.sign(E.F, 'MĚNÍRNA', 'plate', -1.9, 2.62, 0.05, 1.5, 0.3);
    b.lamp(E.F, -1.9, 2.5, 1, WHITEL, 8, 9);
    b.vault('window', E.f.sub(0, 0.12, 0), -3.55, 0.4, -Math.PI / 2, 1.2, 0.95, 0.9);
    b.within(E.zone, () => {
      const g = E.f;
      for (const i of [0, 1, 2]) {
        const h = g.sub(-1 + i * 1.1, 0, -2.68);
        b.box(h, 'mgreen', 0, 1.1, 0.2, 0.95, 2.2, 0.4, { tint: [0.4, 0.46, 0.44] });
        b.disc(h, 'enamel', 0, 1.7, 0.4, 0.17, 0.02, 14, [0.9, 0.88, 0.8]);
        b.solid(h, 0, 0.2, 0.95, 0.4, 0, 2.2);
      }
      const h = g.sub(0.1, 0, -2.68);
      b.box(h, 'mpaint', 0, 1.1, 0.45, 0.3, 0.44, 0.08, { tint: [0.66, 0.14, 0.1] });
      b.sign(h, 'PROUD', 'plate', 0, 1.42, 0.45, 0.4, 0.14);
      b.use('proud', h, 0, 1.1, 0.52, 0);
      b.lamp(g, 0.4, 2.7, 0, WHITEL, 9, 8);
      b.locker(g, 3.05, 0.12, 1.2, -Math.PI / 2);
      put(b, g, 'isolatoren', 1.6, 0.12, 2.4, Math.PI);
      b.spots.push({ kind: 'hum', x: g.px(0, -2), y: 1.5, z: g.pz(0, -2), zone: b.zone });
    });
    exitGate(b, 50, -10, -Math.PI / 2, { title: 'SMYČKA', mat: 'stone', tint: [0.84, 0.76, 0.64], w: 4.4, h: 3.8, star: false });
    b.label('SMYČKA', 56, -10, 8);
    // ------------------------------------------------ Uferpromenade
    balustrade(
      b,
      [
        [-54, 51],
        [47, 51],
      ],
      1,
      [0.72, 0.68, 0.58],
    );
    retaining(
      b,
      [
        [-57, 53],
        [48, 53],
      ],
      -5,
      0,
      'stone',
      false,
      WALL,
    );
    for (let x = -96; x < -57.2; x += x < -67 ? 9.6 : 1.94) {
      const w = x < -67 ? 9.6 : 1.94;
      retaining(
        b,
        [
          [x, 55.5],
          [Math.min(-57, x + w), 55.5],
        ],
        -6.4,
        base(x + w / 2, 54),
        'stone',
        false,
        WALL,
      );
    }
    water(b, -130, 130, 55.6, 112, -4.6);
    for (const x of [-46, -32, -18, -4, 11, 25, 39]) leafTree(b, x, 41.8 + (x % 3) * 0.3, 7.4 + b.r());
    for (const [x, z] of [
      [-39, 49.6],
      [-12, 49.6],
      [18, 49.6],
      [36, 49.6],
    ])
      bench(b, x, z, Math.PI);
    exitGate(b, -54.6, 45.4, Math.PI / 2, { title: 'PŘÍVOZ', mat: 'stone', tint: [0.7, 0.64, 0.54], w: 3.6, h: 3.4, way: 1, star: false });
    const ch = b.frame(-53.2, 43, Math.PI / 2);
    b.box(ch, 'mgreen', 0, 0.55, 0, 0.3, 1.1, 0.3, { tint: [0.36, 0.42, 0.4] });
    b.rod(ch, 'metal', 0, 1.14, 0, 0.16, 0.16, 0.1, 14, [0.4, 0.38, 0.34]);
    b.solid(ch, 0, 0, 0.34, 0.34, 0, 1.1, { see: true });
    b.use('retez', ch, 0, 1.1, 0.14, 0);
    // ------------------------------------------------ Hoefe, Mauern, Uebersteige
    const wall = (p: [number, number][], h = 2.3): void => fence(b, p, 'concrete', h);
    wall([
      [-47.4, -6],
      [-47.4, -11],
    ]);
    wall([
      [-47.4, -14],
      [-47.4, -22],
    ]);
    wall([
      [-20, 1],
      [-20, -6],
    ]);
    wall([
      [-20, -9],
      [-20, -22],
    ]);
    wall([
      [1.4, -9],
      [1.4, -12],
    ]);
    wall([
      [1.4, -15],
      [1.4, -22],
    ]);
    wall([
      [34, 1],
      [34, -10.4],
    ]);
    wall([
      [34, -13.6],
      [34, -22],
    ]);
    wall([
      [-26, 25.4],
      [-26, 38],
    ]);
    wall([
      [3.6, 25.4],
      [3.6, 31],
    ]);
    wall([
      [3.6, 34],
      [3.6, 38.4],
    ]);
    wall(
      [
        [-52.4, 39],
        [-28, 39],
      ],
      1.9,
    );
    wall(
      [
        [-24.4, 39],
        [3.6, 39],
      ],
      1.9,
    );
    wall(
      [
        [12.6, 39],
        [39.2, 39],
      ],
      1.9,
    );
    const low = (x: number, z: number, L: number, yaw: number): void => {
      const f = b.frame(x, z, yaw);
      b.box(f, 'stone', 0, 0.3, 0, L, 1.2, 0.42, { tint: WALL });
      b.box(f, 'concrete', 0, 0.93, 0, L + 0.04, 0.08, 0.5, { tint: [0.56, 0.53, 0.47] });
      b.solid(f, 0, 0, L, 0.44, -1, 0.97, { see: true });
      b.vault('wall', f, 0, 0, 0, 1.8, 0.96);
    };
    low(-47.4, -12.5, 3, Math.PI / 2);
    low(-20, -7.5, 3, Math.PI / 2);
    low(3.6, 32.5, 3, Math.PI / 2);
    low(-26.2, 39, 3.6, 0);
    // Schuppen und Verstecke
    b.locker(b.frame(-44, -20.4, 0), 0, 0, 0);
    b.locker(b.frame(26, -9.6, Math.PI), 0, 0, 0);
    b.locker(b.frame(-33, 26, 0), 0, 0, 0);
    b.locker(b.frame(31, 27, 0), 0, 0, 0);
    b.locker(b.frame(-16, -30, 0.2, H1), 0, 0, 0);
    b.locker(b.frame(36, -31.8, 0, H1), 0, 0, 0);
    b.locker(b.frame(41.4, 37, -Math.PI / 2), 0, 0, 0);
    utility(b, b.frame(-36.4, -9.6, Math.PI), 0, 0);
    trash(b, b.frame(-23, -10, 0), 0, 0);
    trash(b, b.frame(22, 27, 0), 0, 0);
    phoneBooth(b, b.frame(-8, 15, Math.PI), 0, 0);
    car(b, 31, 13, 0.02, [0.62, 0.58, 0.46]);
    car(b, -3, -25, 0.03, [0.3, 0.38, 0.46]);
    table(b, b.frame(-14, 31, 0.3), 0, 0, 0, 0, 2);
    stock(b, b.frame(28, 36, 0), 0, 0, Math.PI);
    for (const [x, z] of [
      [-36, -16],
      [12, -15],
      [-40, 33],
      [24, 33],
      [-8, 33],
    ])
      tree(b, x, z, 6.2, false);
    lampRow(b, [-70, 2.4], [44, 2.4], 6, 0, { kind: 1, h: 3.6, int: 17, range: 13, color: LANT });
    lampRow(b, [-46, 14.2], [44, 14.2], 5, 0, { kind: 1, h: 3.6, int: 15, range: 12, color: LANT }, [4]);
    lampRow(b, [-50, 47.6], [44, 47.6], 6, 0, { kind: 1, h: 3.4, int: 15, range: 12, color: LANT });
    lamps(
      b,
      [
        [-34, -24.6, 0],
        [-12, -24.6, 0],
        [12, -24.6, 0],
        [36, -24.6, 0],
        [6, -42, 0],
      ],
      { kind: 1, h: 3.2, int: 13, range: 11, color: LANT },
    );
    lamps(
      b,
      [
        [8.8, 28, 0],
        [-27, -14, 0],
        [22, -14, 0],
      ],
      { kind: 1, h: 3, int: 11, range: 10, color: LANT, group: 'flick' },
    );
    // ------------------------------------------------ Grenzen
    for (const p of [
      [
        [50, 3],
        [50, -6.8],
      ],
      [
        [50, -13.2],
        [50, -48],
      ],
      [
        [-47, -48],
        [50, -48],
      ],
      [
        [-47.4, -22],
        [-47.4, -48],
      ],
      [
        [-71.6, 3],
        [-71.6, -4],
      ],
      [
        [-71.6, 13.6],
        [-71.6, 40],
      ],
      [
        [-54.6, 42.6],
        [-54.6, 39.6],
        [-71.6, 39.6],
      ],
      [
        [-54.6, 48.2],
        [-54.6, 52.6],
      ],
      [
        [50, 13.6],
        [48, 13.6],
        [48, 52.6],
      ],
    ] as [number, number][][])
      perimeter(b, p, 'concrete', 2.8);
    // Die Gleise laufen weiter, der Mensch nicht: Ketten und Schild an beiden Enden
    for (const [x, y] of [
      [-71.4, Math.PI / 2],
      [49.6, -Math.PI / 2],
    ] as const) {
      const f = b.frame(x, 8.1, y);
      b.solid(f, 0, 0, 11, 0.5, -1, 4, { see: true });
      for (const s of [-5.1, 5.1]) {
        b.box(f, 'stone', s, 1.6, 0, 0.7, 3.2, 0.7, { tint: WALL });
        b.sign(f, 'VSTUP ZAKÁZÁN', 'praha', s * 0.985, 2.2, 0.37, 0.66, 0.22);
      }
    }
    car(b, -66, 31, 1.2, [0.5, 0.2, 0.16]);
    // Mittlere Tiefe
    for (const [x, z, y, w, h] of [
      [68, 32, -1.4, 30, 15],
      [-86, 24, 1.5, 34, 14],
      [80, -30, -1.45, 30, 14],
    ] as const)
      farBlock(b, x, z, y, w, h, 12, 0.2, [0.44, 0.34, 0.28]);
    // Ferne: Daecher der Kleinseite, darueber Burg und Dom; flussab die steinerne Bruecke
    farRidge(b, { r: 150, from: -70, to: 64, h: (d) => 20 + 12 * Math.exp(-(((d + 14) / 26) ** 2)), haze: 0.6, step: 2.4, jag: 1.2 });
    farCastle(b, -30, -128, 0.2, 31, 0.42, 1.05);
    skyline(b, { r: 92, from: -52, to: 50, y: 5, h: [7, 15], haze: 0.26, lit: 0.18, roof: 'old', gap: 0.05 });
    skyline(b, { r: 112, from: 52, to: 118, y: 0, h: [9, 19], haze: 0.34, lit: 0.14, roof: 'old' });
    skyline(b, { r: 112, from: -124, to: -56, y: 0, h: [9, 18], haze: 0.34, lit: 0.14, roof: 'old' });
    skyline(b, { r: 130, from: 126, to: 236, y: 0, h: [9, 20], haze: 0.46, lit: 0.16, roof: 'old', gap: 0.04 });
    farStoneBridge(b, 62, 58, 86, 128, 2.4, 0.34);
    farChurch(b, [38, 108, 8], 15, 0.32);
    farChurch(b, [168, 128, 0], 17, 0.46);
    street(b, LIFE);
    b.spawn = { x: 39, y: 0.3, z: 46, yaw: Math.PI / 2 };
    b.landmarks.push(
      { x: -60, z: -13, name: 'VOZOVNA' },
      { x: -2.6, z: -44, name: 'KOSTEL' },
      { x: -9, z: -16, name: 'DÍLNA' },
      { x: 0, z: 48, name: 'NÁBŘEŽÍ' },
    );
    b.batteries.push({ x: 6, y: H1 + 0.3, z: -28 }, { x: -49, y: 0.3, z: 31 }, { x: 30, y: 0.3, z: -19 }, { x: -40, y: 0.3, z: -12 });
    b.patrol = [
      at(b, -44, 4),
      at(b, -22, 4),
      at(b, 0, 12.6),
      at(b, 28, 4),
      at(b, 44, 20),
      at(b, 30, 44),
      at(b, -2, 44),
      at(b, -34, 44),
      at(b, 8.8, 30),
      at(b, -12, -5),
      at(b, -32, -12),
      at(b, 14, -12),
      at(b, -41, -27),
      at(b, -4, -28),
      at(b, 30, -27),
      at(b, -50, 1),
    ];
    b.watch = [
      at(b, -36, 12.8),
      at(b, 6, 4),
      at(b, 40, 6),
      at(b, 8.8, 20),
      at(b, -20, 44),
      at(b, 20, 44),
      at(b, -14, -3),
      at(b, -10, -40),
      at(b, 18, -26),
      at(b, -30, -26),
      at(b, -46, 8),
      at(b, 43, 34),
    ];
  },
};
