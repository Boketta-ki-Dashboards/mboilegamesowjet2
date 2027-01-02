import type { LevelDef } from '../types';
import { at } from '../types';
import { block, hall, row } from '../../world/kit-building';
import { DADO, radiator } from '../../world/kit-interior';
import {
  bench,
  board,
  busStop,
  car,
  chimney,
  fence,
  heatPipe,
  phoneBooth,
  rails,
  sodaMachine,
  trash,
  truck,
  utility,
  WHITEL,
} from '../../world/kit-props';
import { leafTree, stall, vine } from '../../world/kit-south';
import { baseLight } from '../../world/kit-light';
import { compressor, farRefinery, flare, leak, pipeRack, tank, threeFriends, tower, wagon } from '../../world/kit-oil';
import { closedRoad, coats, desk, exitGate, factoryLamp, farBlock, lampRow, lamps, perimeter, stock, table, underpass } from '../common';
import { farChimney, farRidge, skyline } from '../../world/kit-far';
import { street } from '../../world/life';
import { cableDrum, toolBoard, workShelf } from '../../world/kit-life';
import type { Frame } from '../../world/builder';
import type { RGB } from '../../world/materials';
import { Grozny } from './mission';
import { LIFE } from './life';
import { night } from './night';

const SOD: RGB = [1, 0.6, 0.26],
  FIRE: RGB = [1, 0.42, 0.12],
  SOOT: RGB = [0.3, 0.27, 0.25];
/** Ventilstand mit Handrad und Kreisanzeige */
function valveStand(b: Parameters<LevelDef['build']>[0], f: Frame, id: string): void {
  b.cyl(f, 'metal', -0.34, 0, -0.1, 0.13, 0.13, 2.5, 12, [0.64, 0.6, 0.52]);
  b.cyl(f, 'metal', 0.34, 0, -0.1, 0.13, 0.13, 2.5, 12, [0.6, 0.32, 0.18]);
  b.box(f, 'metal', 0, 0.96, -0.06, 0.9, 0.26, 0.26, { tint: [0.36, 0.38, 0.38] });
  b.disc(f, 'metal', 0, 1.1, 0.02, 0.05, 0.24, 8, [0.4, 0.4, 0.4]);
  b.solid(f, 0, -0.1, 0.96, 0.34, 0, 2.4, { see: true });
  b.use(id, f, 0, 1.1, 0.16, 0);
}
export const level: LevelDef = {
  num: 18,
  id: 'l18',
  slug: '18-grozny',
  date: '28. August 1976, 23:55',
  seed: 1976180,
  city: { de: 'Grosny', en: 'Grozny', ru: 'Грозный' },
  title: { de: 'Das schwarze Feuer', en: 'The Black Fire', ru: 'Чёрный огонь' },
  mechanicText: {
    de: 'Der Kompressor übertönt dich, der Dampf verdeckt dich. Beides lässt sich umstellen.',
    en: 'The compressor drowns you out, the steam hides you. Both can be switched.',
    ru: 'Компрессор тебя заглушает, пар тебя прячет. И то и другое можно переключить.',
  },
  intro: {
    de: 'Die Nacht war warm und roch nach Öl. Hinter den Häusern brannte etwas, das niemand löschen wollte.',
    en: 'The night was warm and smelled of oil. Behind the houses something burned that nobody meant to put out.',
    ru: 'Ночь была тёплой и пахла нефтью. За домами горело то, что никто не собирался тушить.',
  },
  outro: {
    de: 'Die Fackel blieb lange zu sehen. Davor standen neun Schatten.',
    en: 'The flare stayed in sight for a long time. Nine shadows stood before it.',
    ru: 'Факел ещё долго был виден. Перед ним стояли девять теней.',
  },
  exitText: { de: 'Der Weg ist frei!', en: 'The way is clear!', ru: 'Путь свободен!' },
  env: {
    fog: [0.105, 0.064, 0.036],
    fogDensity: 0.0162,
    skyTop: [0.03, 0.02, 0.022],
    skyLow: [0.2, 0.1, 0.045],
    hemiSky: [0.5, 0.36, 0.28],
    hemiGround: [0.34, 0.2, 0.11],
    hemi: 0.5,
    moon: [1.0, 0.62, 0.36],
    moonInt: 0.5,
    moonDir: [0.7, 0.42, 0.24],
    weather: 'mist',
    precip: 0.18,
    wind: [0.3, 0.1],
    wet: 0.1,
    snowCover: 0,
    groundTex: 'gravel_floor',
    roadTex: 'asphalt_02',
    paveTex: 'concrete_pavers',
    pathTex: 'gravel_floor',
    sat: 1.0,
    tint: [1.1, 0.99, 0.88],
    gain: 1.1,
    ambience: 'amb_industry',
    echo: 0.5,
    vis: 30,
  },
  civil: 0.42,
  dress: { news: 1, mail: 1, speakers: 2, laundry: 1 },
  terrain: { half: 78, drift: 0.06, berm: 0, ground: 'gravel', pathSurf: 'concrete', roadSurf: 'asphalt' },
  mods: { sight: 0.68, hearing: 0.72, speed: 0.89 },
  night,
  mission: (h, n, v, s) => new Grozny(h, n, v, s),
  build(b) {
    // ------------------------------------------------ Wege
    b.path('road', 7, [-52, -76], [-52, 64]);
    b.path('pave', 2.2, [-57, -70], [-57, 56]);
    b.path('pave', 2.2, [-47, -70], [-47, 33]);
    b.path('road', 7, [-52, 7], [-38, 7]);
    b.path('road', 7, [-28, 9], [62, 9]);
    b.path('road', 6, [18, -44], [18, 40]);
    b.path('path', 3, [-28, 9], [-28, -40], [18, -40]);
    b.path('path', 3, [6, -40], [6, -48]);
    b.path('path', 3, [42, 9], [42, 6]);
    b.path('path', 3, [42, -20], [42, -24]);
    b.path('path', 3, [28, -28], [34, -28]);
    b.path('path', 3, [-22, 13], [-22, 33]);
    b.path('path', 3, [-30, 41], [18, 40]);
    b.path('path', 2.4, [-46, -36], [-36, -36]);
    b.plaza('pave', [-46, -62], [-36, -62], [-36, -48], [-46, -48]);
    // ------------------------------------------------ Wohnviertel an der Strasse
    const H1 = block(b, -64, -26, Math.PI / 2, {
      len: 26,
      d: 10,
      style: 'old',
      floors: 3,
      tint: [0.94, 0.78, 0.54],
      lit: 0.3,
      back: true,
      entries: [{ bay: 4, num: 1, dado: DADO.green, name: 'Ул. Нефтяников, 9', light: true }],
    });
    b.sign(H1.front(7, 0.03), 'УЛ. НЕФТЯНИКОВ 9', 'street', 0, 3.3, 0.02, 2.2, 0.34);
    b.sign(H1.front(-8.8, 0.03), 'БЕПИГ · ХЛЕБ', 'shop', 0, 2.9, 0.02, 3.2, 0.5);
    const H2 = block(b, -65, 10, Math.PI / 2, {
      len: 32,
      style: 'brickW',
      floors: 5,
      tint: [0.9, 0.78, 0.62],
      balcTint: [0.5, 0.6, 0.56],
      lit: 0.26,
      entries: [{ bay: 4, num: 2, dado: DADO.blue, name: 'Ул. Нефтяников, 13', light: true }],
    });
    b.sign(H2.front(9, 0.03), 'УЛ. НЕФТЯНИКОВ 13', 'street', 0, 3.1, 0.02, 2.2, 0.34);
    const H3 = block(b, -64, 43, Math.PI / 2, {
      len: 21,
      d: 10,
      style: 'old',
      floors: 2,
      tint: [0.84, 0.66, 0.52],
      lit: 0.24,
      back: true,
      entries: [{ bay: 5, num: 3, dado: DADO.green, name: 'Ул. Нефтяников, 21', light: true }],
    });
    b.sign(H3.front(-8, 0.03), 'УЛ. НЕФТЯНИКОВ 21', 'street', 0, 3.1, 0.02, 2.2, 0.34);
    threeFriends(b, b.frame(-41, -55, -Math.PI / 2));
    b.label('ДРУЖБА НАРОДОВ', -41, -55, 8);
    // Teestube
    const T = hall(b, -41.6, -22, -Math.PI / 2, {
      w: 12,
      d: 9,
      h: 4,
      mat: 'plasterY',
      tint: [0.9, 0.78, 0.6],
      roof: 'gable',
      roofMat: 'roof',
      name: 'Чайная',
      lit: 0.5,
      front: [
        { x: -3.6, y: 0.08, w: 1.5, h: 2.2, k: 'hole' },
        { x: 2.6, y: 1, w: 3.4, h: 1.5, k: 'shop', lit: true },
      ],
      back: [{ x: 2, y: 0.08, w: 1.4, h: 2.2, k: 'hole' }],
      left: [{ x: 1, y: 1.05, w: 1.2, h: 1, k: 'win3', lit: true }],
      rooms: [{ x0: -5.7, x1: 5.7, z0: -4.2, z1: 4.2, h: 2.9, floor: 'terr', dado: DADO.green }],
      gaps: [
        { x0: -4.35, x1: -2.85, z0: 4.2, z1: 4.5, h: 2.15, door: 'wood' },
        { x0: -2.7, x1: -1.3, z0: -4.5, z1: -4.2, h: 2.15, door: 'wood' },
      ],
    });
    b.sign(T.F, 'ЧАЙНАЯ · ЧАЙХАНА', 'shop', 1.6, 3.1, 0.05, 4.6, 0.5);
    b.lamp(T.F, -3.6, 2.5, 1, SOD, 9, 9);
    const HA = T.F.sub(5, 0, 0.02);
    b.box(HA, 'woodD', 0, 1.42, 0.06, 1, 0.9, 0.12, { tint: [0.4, 0.28, 0.19] });
    b.box(HA, 'glow', 0, 1.42, 0.125, 0.8, 0.72, 0.01, { tint: [0.6, 0.36, 0.16] });
    b.box(HA, 'woodD', 0, 0.96, 0.18, 1.1, 0.06, 0.3, { tint: [0.46, 0.33, 0.22] });
    b.use('kontakt', HA, 0, 1.4, 0.2, 0);
    b.within(T.zone, () => {
      const g = T.f;
      table(b, g, -3, 0.12, -1.6, 0.2, 2);
      table(b, g, 0.8, 0.12, 1.6, -0.1, 3);
      table(b, g, 2.6, 0.12, -2.4, 0, 2);
      b.box(g, 'woodD', 4.5, 0.56, 0.2, 0.7, 1, 5, { tint: [0.46, 0.33, 0.22] });
      b.solid(g, 4.5, 0.2, 0.7, 5, 0, 1.1, { see: true });
      b.locker(g, -5.35, 0.12, -2.6, Math.PI / 2);
      coats(b, g, -5.6, 0.12, 1, Math.PI / 2, 3);
      b.lamp(g, 0, 2.5, 0, SOD, 12, 10);
      b.box(g, 'glow', 0, 2.76, 0, 0.34, 0.06, 0.34, { tint: [1, 0.72, 0.4] });
    });
    // Umkleide mit Duschraum
    const U = hall(b, -42, 24, -Math.PI / 2, {
      w: 14,
      d: 8,
      h: 4,
      mat: 'brickW',
      tint: [0.84, 0.8, 0.72],
      name: 'Раздевалка',
      lit: 0.4,
      front: [
        { x: -4, y: 0.08, w: 1.5, h: 2.2, k: 'hole' },
        { x: 2, y: 1.6, w: 4, h: 0.9, k: 'factory', lit: true },
      ],
      back: [{ x: -4.6, y: 0.08, w: 1.4, h: 2.2, k: 'hole' }],
      rooms: [
        { x0: -6.7, x1: 2.8, z0: -3.7, z1: 3.7, h: 3, floor: 'terr', dado: DADO.blue },
        { x0: 3, x1: 6.7, z0: -3.7, z1: 3.7, h: 3, floor: 'tileW', dado: DADO.blue },
      ],
      gaps: [
        { x0: -4.75, x1: -3.25, z0: 3.7, z1: 4, h: 2.15, door: 'wood' },
        { x0: 3.9, x1: 5.3, z0: -4, z1: -3.7, h: 2.15, door: 'steel' },
        { x0: 2.8, x1: 3, z0: -0.6, z1: 0.6, h: 2.1 },
      ],
    });
    b.sign(U.F, 'БЫТОВОЙ КОРПУС', 'plate', -4, 2.7, 0.05, 2, 0.34);
    b.lamp(U.F, -4, 2.5, 1, SOD, 8, 9);
    b.within(U.zone, () => {
      const g = U.f,
        q = g.sub(-0.6, 0, -3.68);
      for (let i = 0; i < 6; i++) b.box(q, 'mgreen', -2.3 + i * 0.92, 1.05, 0.24, 0.88, 1.9, 0.48, { tint: [0.36, 0.42, 0.38] });
      b.solid(q, 0, 0.24, 5.6, 0.48, 0, 2);
      for (const i of [0, 1, 2]) b.use('spind' + i, q, -1.38 + i * 1.84, 1.26, 0.56, 0);
      b.box(g, 'woodG', -1.4, 0.44, 0.4, 3.6, 0.07, 0.42, { tint: [0.5, 0.38, 0.27] });
      for (const s of [-1.5, 1.5]) b.box(g, 'metal', -1.4 + s, 0.26, 0.4, 0.06, 0.34, 0.36, { tint: [0.3, 0.32, 0.32] });
      b.solid(g, -1.4, 0.4, 3.6, 0.42, 0, 0.48, { see: true });
      b.locker(g, -6.35, 0.12, -0.4, Math.PI / 2);
      coats(b, g, 2.7, 0.12, 2.4, -Math.PI / 2, 3);
      for (const z of [-2.4, 0, 2.4]) {
        b.tube(
          g,
          'metal',
          [
            [6.62, 1, z],
            [6.62, 2.2, z],
            [6.2, 2.3, z],
          ],
          0.02,
          5,
          [0.6, 0.6, 0.6],
        );
        b.cyl(g, 'metal', 6.2, 2.2, z, 0.09, 0.05, 0.08, 10, [0.6, 0.6, 0.6]);
      }
      radiator(b, g, -2, 0.12, 3.66, Math.PI);
      b.lamp(g, -2, 2.6, 0, WHITEL, 11, 10);
      b.lamp(g, 4.8, 2.6, 0, SOD, 6, 7, { group: 'flick' });
      b.box(g, 'glow', -2, 2.86, 0, 1.2, 0.06, 0.16, { tint: [1, 0.95, 0.86] });
    });
    // ------------------------------------------------ Werkstor
    const PR = hall(b, -33.4, 7, -Math.PI / 2, {
      w: 10,
      d: 8,
      h: 4.6,
      mat: 'plasterY',
      tint: [0.86, 0.72, 0.5],
      name: 'Проходная',
      lit: 0.5,
      kind: 'culture',
      label: 'ПРОХОДНАЯ',
      front: [
        { x: -1.6, y: 0.08, w: 1.7, h: 2.4, k: 'hole' },
        { x: 2.6, y: 1, w: 2, h: 1.6, k: 'win3', lit: true },
      ],
      back: [
        { x: 1.6, y: 0.08, w: 1.7, h: 2.4, k: 'hole' },
        { x: -2.6, y: 1, w: 2, h: 1.6, k: 'win3', lit: true },
      ],
      rooms: [{ x0: -4.7, x1: 4.7, z0: -3.7, z1: 3.7, h: 3.1, floor: 'terr', dado: DADO.green }],
      gaps: [
        { x0: -2.45, x1: -0.75, z0: 3.7, z1: 4, h: 2.35, door: 'wood' },
        { x0: -2.45, x1: -0.75, z0: -4, z1: -3.7, h: 2.35, door: 'wood' },
      ],
    });
    b.sign(PR.F, 'НЕФТЕПЕРЕРАБАТЫВАЮЩИЙ ЗАВОД', 'slogan', 0, 3.7, 0.06, 8, 0.56);
    b.lamp(PR.F, -1.6, 2.7, 1.1, SOD, 11, 10);
    b.lamp(PR.B, 1.6, 2.7, 1.1, SOD, 9, 9);
    b.within(PR.zone, () => {
      const g = PR.f;
      // Drehkreuz zwischen Schranken
      for (const x of [-4.1, 1.7]) {
        b.box(g, 'metal', x === -4.1 ? -3.9 : 2, 0.66, 0, x === -4.1 ? 1.6 : 5.2, 1.08, 0.12, { tint: [0.34, 0.36, 0.36] });
        b.solid(g, x === -4.1 ? -3.9 : 2, 0, x === -4.1 ? 1.6 : 5.2, 0.16, 0, 1.3, { see: true });
      }
      b.cyl(g, 'metal', -0.72, 0.12, 0, 0.08, 0.08, 1, 10, [0.5, 0.5, 0.5]);
      for (let i = 0; i < 3; i++) b.disc(g.sub(-0.72, 0, 0, i * 2.094 + 0.6), 'metal', 0, 0.96, 0.42, 0.025, 0.84, 7, [0.7, 0.7, 0.68]);
      b.barrier(g, -1.9, 0, 2.4, 0.16, 0, 2.1);
      b.box(g, 'glass', 2.6, 1.7, 1.4, 3.8, 1.3, 0.04, { tint: [0.7, 0.8, 0.8] });
      b.box(g, 'woodD', 2.6, 0.6, 1.4, 3.8, 1, 0.14, { tint: [0.46, 0.33, 0.22] });
      b.solid(g, 2.6, 1.4, 3.8, 0.16, 0, 2.3, { see: true });
      desk(b, g, 3, 0.12, 2.9, Math.PI, true);
      b.locker(g, 4.35, 0.12, -2.4, -Math.PI / 2);
      b.sign(g.sub(-4.66, 0, 0.9, Math.PI / 2), 'ПРЕДЪЯВИ ПРОПУСК', 'plate', 0, 1.9, 0, 1.5, 0.4);
      b.lamp(g, 0, 2.8, 1.2, WHITEL, 10, 9);
      b.box(g, 'glow', 0, 3.04, 1.2, 1.2, 0.06, 0.16, { tint: [1, 0.95, 0.86] });
    });
    // ------------------------------------------------ Kompressorhalle
    const M = hall(b, -4, -14, 0, {
      w: 32,
      d: 16,
      h: 9.4,
      mat: 'brickR',
      tint: [0.8, 0.66, 0.56],
      roof: 'saw',
      name: 'Компрессорная',
      lit: 0.7,
      label: 'КОМПРЕССОРНАЯ',
      front: [
        { x: -9, y: 0.02, w: 3.4, h: 3.6, k: 'hole' },
        ...[-3.4, 2, 7.4, 12.6].map((x) => ({ x, y: 2, w: 3.8, h: 3.4, k: 'factory' as const, lit: x > 0 })),
      ],
      right: [{ x: 3, y: 0.08, w: 1.6, h: 2.3, k: 'hole' }],
      back: [
        { x: -5, y: 0.08, w: 1.6, h: 2.3, k: 'hole' },
        ...[-11, 1, 7, 12].map((x) => ({ x, y: 2.4, w: 3.8, h: 3, k: 'factory' as const, lit: x > 5 })),
      ],
      rooms: [{ x0: -15.6, x1: 15.6, z0: -7.6, z1: 7.6, h: 7.4, floor: 'concF', dado: DADO.green }],
      gaps: [
        { x0: -10.7, x1: -7.3, z0: 7.6, z1: 8, h: 3.55 },
        { x0: 15.6, x1: 16, z0: -3.8, z1: -2.2, h: 2.25, door: 'steel' },
        { x0: 4.2, x1: 5.8, z0: -8, z1: -7.6, h: 2.25, door: 'steel' },
      ],
    });
    b.sign(M.F, 'КОМПРЕССОРНАЯ', 'neon', 2, 6.8, 0.06, 7, 0.7);
    for (const x of [-9, 8]) factoryLamp(b, M.F, x, 4.6, 0.7, SOD, 14);
    b.within(M.zone, () => {
      const g = M.f;
      for (const x of [-4.4, 2.8, 10]) compressor(b, g, x, -2.6, Math.PI / 2);
      for (const x of [-4.4, 2.8, 10])
        b.tube(
          g,
          'metal',
          [
            [x + 0.1, 5.2, -0.6],
            [x + 0.1, 6, -0.6],
            [x + 0.1, 6, -7.3],
          ],
          0.2,
          8,
          [0.58, 0.56, 0.5],
        );
      b.disc(g.sub(0, 0, -7.1, Math.PI / 2), 'metal', 0, 6.4, 0, 0.34, 30, 14, [0.62, 0.5, 0.24]);
      const q = g.sub(-15.56, 0, 1.6, Math.PI / 2);
      b.box(q, 'woodD', 0, 1.55, 0.05, 3.4, 1.9, 0.1, { tint: [0.44, 0.32, 0.22] });
      for (const i of [0, 1, 2]) {
        const x = (i - 1) * 1.02;
        b.box(q, 'metal', x, 1.34, 0.13, 0.07, 0.62, 0.03, { tint: [0.62, 0.62, 0.6], rz: 0.1 });
        b.disc(q, 'metal', x + 0.03, 1.66, 0.13, 0.11, 0.03, 8, [0.62, 0.62, 0.6]);
        b.use('werk' + i, q, x, 1.4, 0.2, 0);
      }
      baseLight(b, q, 0, 3, 0.9, WHITEL, 6, 7);
      valveStand(b, g.sub(-12.4, 0, -7.1), 'ventil0');
      workShelf(b, g, -15.1, 0.12, -4, Math.PI / 2, 1);
      toolBoard(b, g, 13.4, 1.8, 7.55, Math.PI, '7');
      b.locker(g, -6.4, 0.12, 7.25, Math.PI);
      b.locker(g, 15.25, 0.12, 4.6, -Math.PI / 2);
      cableDrum(b, g, 13.6, 0.12, -6, 0.4);
      b.solid(g, 13.6, -6, 1.1, 1.1, 0, 1, { see: true });
      desk(b, g, 7, 0.12, 6.6, Math.PI, true);
      for (const [x, z] of [
        [-11, 1],
        [-1, 3.4],
        [6.4, -3.4],
        [12.4, 3],
      ]) {
        b.lamp(g, x, 5.2, z, SOD, 34, 17, { group: 'werk' });
        b.box(g, 'metal', x, 6.5, z, 0.5, 0.3, 0.5, { tint: [0.3, 0.32, 0.32] });
      }
    });
    // ------------------------------------------------ Schlosserei mit Schichtbuch
    const W = hall(b, 36, 24, Math.PI, {
      w: 24,
      d: 14,
      h: 7.4,
      mat: 'brickW',
      tint: [0.8, 0.72, 0.6],
      roof: 'gable',
      roofMat: 'roof',
      name: 'Слесарный цех',
      lit: 0.6,
      label: 'ЦЕХ № 2',
      front: [
        { x: 7.4, y: 0.02, w: 3, h: 3.2, k: 'hole' },
        ...[-8, -3, 2].map((x) => ({ x, y: 1.5, w: 3.4, h: 2.6, k: 'factory' as const, lit: x < 0 })),
      ],
      right: [{ x: -2, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }],
      back: [{ x: 6, y: 0.08, w: 1.5, h: 2.2, k: 'hole' }, ...[-7, -1].map((x) => ({ x, y: 1.8, w: 3.2, h: 2.2, k: 'factory' as const }))],
      rooms: [{ x0: -11.6, x1: 11.6, z0: -6.6, z1: 6.6, h: 5.4, floor: 'concF', dado: DADO.green }],
      gaps: [
        { x0: 5.9, x1: 8.9, z0: 6.6, z1: 7, h: 3.15 },
        { x0: 11.6, x1: 12, z0: 1.35, z1: 2.65, sill: 0.95, h: 1.35 },
        { x0: -6.75, x1: -5.25, z0: -7, z1: -6.6, h: 2.15, door: 'steel' },
      ],
    });
    b.sign(W.F, 'ЦЕХ № 2', 'plate', 7.4, 3.7, 0.06, 2.2, 0.5);
    factoryLamp(b, W.F, 7.4, 4.2, 0.7, SOD, 13);
    b.vault('window', W.f.sub(0, 0.12, 0), 11.8, 2, Math.PI / 2, 1.2, 0.95, 0.95);
    b.within(W.zone, () => {
      const g = W.f;
      desk(b, g, -9.4, 0.12, -5, 0, true);
      b.use('buch', g, -9.4, 1.0, -4.5, 0);
      b.box(g, 'flat', -9.4, 0.92, -4.8, 0.5, 0.05, 0.36, { tint: [0.84, 0.78, 0.62] });
      for (const x of [-4, 1.2]) {
        b.box(g, 'mgreen', x, 0.72, -1, 3.2, 1.2, 1, { tint: [0.34, 0.42, 0.38] });
        b.disc(g.sub(x - 1, 0, -1, Math.PI / 2), 'metal', 0, 1.56, 0, 0.36, 0.7, 14, [0.5, 0.5, 0.5]);
        b.disc(g.sub(x + 0.5, 0, -1, Math.PI / 2), 'metal', 0, 1.56, 0, 0.1, 2, 12, [0.64, 0.64, 0.62]);
        b.solid(g, x, -1, 3.2, 1, 0, 1.7, { see: true });
      }
      workShelf(b, g, 2.4, 0.12, -6.1, 0, 0);
      toolBoard(b, g, -1.4, 1.9, -6.55, 0, '2');
      b.locker(g, 11.2, 0.12, -3.4, -Math.PI / 2);
      b.locker(g, -11.2, 0.12, 2.4, Math.PI / 2);
      stock(b, g, 9, -5, 0);
      cableDrum(b, g, -8, 0.12, 4.4, 0.7);
      b.solid(g, -8, 4.4, 1.1, 1.1, 0, 1, { see: true });
      for (const [x, z] of [
        [-8, -2],
        [0, 1.6],
        [7.6, 1],
      ]) {
        b.lamp(g, x, 4.1, z, SOD, 24, 14, { group: 'werk' });
        b.box(g, 'metal', x, 4.9, z, 0.5, 0.3, 0.5, { tint: [0.3, 0.32, 0.32] });
      }
    });
    // ------------------------------------------------ Archiv
    const A = hall(b, -10, 30, Math.PI, {
      w: 20,
      d: 12,
      h: 7,
      mat: 'plasterY',
      tint: [0.8, 0.7, 0.56],
      roof: 'gable',
      roofMat: 'roof',
      name: 'Архив завода',
      lit: 0.15,
      label: 'АРХИВ',
      front: [
        { x: 5, y: 0.08, w: 1.8, h: 2.5, k: 'hole' },
        ...[-7, -3, 1].map((x) => ({ x, y: 1, w: 1.7, h: 1.9, k: 'tall' as const })),
        ...row(5, 20, 4, 1.4, 1.8, 'tall'),
      ],
      back: [{ x: 5, y: 0.08, w: 1.7, h: 2.4, k: 'hole' }, ...[-6, -1].map((x) => ({ x, y: 1.3, w: 1.5, h: 1.5, k: 'win3' as const }))],
      rooms: [
        { x0: 0.1, x1: 9.7, z0: -5.7, z1: 5.7, h: 3.1, floor: 'woodF', dado: DADO.blue },
        { x0: -9.7, x1: -0.1, z0: -5.7, z1: 5.7, h: 3.1, floor: 'concF', dado: DADO.green },
      ],
      gaps: [
        { x0: 4.1, x1: 5.9, z0: 5.7, z1: 6, h: 2.45, door: 'wood' },
        { x0: -0.1, x1: 0.1, z0: -1.9, z1: -0.5, h: 2.2, door: 'wood' },
        { x0: -5.85, x1: -4.15, z0: -6, z1: -5.7, h: 2.35 },
      ],
    });
    b.sign(A.F, 'ЗАВОДОУПРАВЛЕНИЕ · АРХИВ', 'plate', 5, 3.1, 0.06, 3.6, 0.44);
    b.lamp(A.F, 5, 2.8, 1.1, SOD, 9, 9, { group: 'arch' });
    b.within(A.zone, () => {
      const g = A.f,
        q = g.sub(-9.66, 0, 1.2, Math.PI / 2);
      for (const i of [0, 1, 2]) {
        const x = (i - 1) * 1.5;
        b.box(q, 'mgreen', x, 1.1, 0.28, 1.3, 2, 0.56, { tint: [0.38, 0.42, 0.38] });
        for (const y of [0.45, 0.93, 1.41, 1.89]) b.box(q, 'metal', x, y, 0.565, 1.2, 0.42, 0.02, { tint: [0.42, 0.46, 0.42] });
        b.solid(q, x, 0.28, 1.3, 0.56, 0, 2.1);
        b.use('akte' + i, q, x, 1.16, 0.66, 0);
      }
      for (const z of [-2.6, 4.4]) {
        b.box(g, 'woodD', -3.2, 1.2, z, 3.4, 2.2, 0.5, { tint: [0.44, 0.32, 0.22] });
        for (const y of [0.5, 1.05, 1.6])
          for (let i = 0; i < 9; i++)
            b.box(g, 'flat', -4.6 + i * 0.35, y, z, 0.3, 0.36 + (i % 3) * 0.03, 0.56, {
              tint: [0.2 + ((i * 5) % 4) * 0.05, 0.16 + ((i * 3) % 3) * 0.04, 0.11],
            });
        b.solid(g, -3.2, z, 3.4, 0.5, 0, 2.3);
      }
      desk(b, g, 7.4, 0.12, -3.6, Math.PI, true);
      table(b, g, 2.6, 0.12, -3.4, 0.1, 2);
      b.locker(g, 9.35, 0.12, 2.6, -Math.PI / 2);
      b.locker(g, -0.5, 0.12, 3.4, -Math.PI / 2);
      coats(b, g, 1.4, 0.12, 5.6, Math.PI, 2);
      b.lamp(g, 5, 2.8, 0, SOD, 11, 10, { group: 'arch' });
      b.lamp(g, -5, 2.8, 0, WHITEL, 11, 10, { group: 'arch' });
    });
    const SU = A.f.sub(-5, 0, -5.4);
    // ------------------------------------------------ Block drei: ausgebrannt
    const B3 = hall(b, 42, -31, 0, {
      w: 20,
      d: 12,
      h: 7.6,
      mat: 'brickR',
      tint: SOOT,
      name: 'Блок № 3',
      lit: 0,
      label: 'БЛОК 3',
      front: [
        { x: 0, y: 0.02, w: 3, h: 3.2, k: 'hole' },
        ...[-7, -3.6, 3.6, 7].map((x) => ({ x, y: 1.6, w: 2.4, h: 2.8, k: 'factory' as const })),
      ],
      left: [{ x: 0, y: 0.08, w: 1.6, h: 2.3, k: 'hole' }],
      rooms: [
        { x0: -9.6, x1: 4.4, z0: -5.6, z1: 5.6, h: 5.6, floor: 'concF', dado: DADO.none },
        { x0: 4.6, x1: 9.6, z0: -5.6, z1: 5.6, h: 3.2, floor: 'concF', dado: DADO.green },
      ],
      gaps: [
        { x0: -1.5, x1: 1.5, z0: 5.6, z1: 6, h: 3.15 },
        { x0: -10, x1: -9.6, z0: -0.8, z1: 0.8, h: 2.25, door: 'steel' },
        { x0: 4.4, x1: 4.6, z0: -0.7, z1: 0.7, h: 2.2, door: 'steel' },
      ],
    });
    b.sign(B3.F, 'БЛОК № 3', 'plate', 0, 3.8, 0.06, 2.4, 0.5);
    b.sign(B3.F, 'ВХОД ВОСПРЕЩЁН', 'street', -3.6, 1.1, 0.06, 2, 0.34);
    for (const [x, w] of [
      [-7, 2.8],
      [-3.6, 2.7],
      [3.6, 2.8],
      [7, 2.6],
    ])
      b.box(B3.F, 'flat', x, 5.4, 0.02, w, 2.4, 0.01, { tint: [0.03, 0.025, 0.02] });
    b.within(B3.zone, () => {
      const g = B3.f;
      // Verkohlte Traeger, verzogene Rohre, neun Helme
      for (const [x, z, r, y] of [
        [-6, -2, 0.4, 2.2],
        [-3, -4, -0.5, 1.8],
        [-7.6, 2.8, 0.9, 1.6],
        [1.6, -3.6, 0.3, 2.4],
      ])
        b.box(g, 'metal', x, y, z, 4.6, 0.24, 0.24, { tint: [0.1, 0.085, 0.07], rz: r, ry: r * 2 });
      b.solid(g, -6, -2.4, 3.6, 1.4, 0, 1.6);
      b.tube(
        g,
        'metal',
        [
          [-9, 4, -5],
          [-4, 4.4, -4.6],
          [-1, 2.6, -4.4],
          [2.6, 3, -5],
        ],
        0.24,
        9,
        [0.16, 0.11, 0.08],
      );
      b.tube(
        g,
        'metal',
        [
          [-9, 3.2, -5.1],
          [-5, 2.6, -4.9],
          [-2, 3.4, -4.9],
          [3.4, 3.8, -5.2],
        ],
        0.16,
        9,
        [0.2, 0.12, 0.08],
      );
      for (let i = 0; i < 9; i++) {
        const q = g.sub(-1.9 + i * 0.62, 0.12, 4.9 - (i % 2) * 0.16, i);
        b.lathe(
          q,
          'mpaint',
          0,
          0,
          [
            [0.17, 0],
            [0.165, 0.08],
            [0.11, 0.15],
            [0.01, 0.17],
          ],
          12,
          [0.5, 0.24 + (i % 3) * 0.05, 0.1],
        );
        b.cyl(q, 'mpaint', 0, 0, 0.02, 0.2, 0.2, 0.015, 12, [0.4, 0.2, 0.08]);
      }
      const q = g.sub(7.2, 0, -5.56);
      for (const x of [-1.5, 0, 1.5]) {
        b.box(q, 'mgreen', x, 1.15, 0.28, 1.36, 2.1, 0.56, { tint: [0.26, 0.29, 0.26] });
        b.solid(q, x, 0.28, 1.36, 0.56, 0, 2.2);
      }
      b.box(q, 'metal', 0, 1.3, 0.6, 0.5, 0.7, 0.1, { tint: [0.3, 0.3, 0.3] });
      b.use('schalter', q, 0, 1.3, 0.7, 0);
      valveStand(b, g.sub(9.1, 0, 2.6, -Math.PI / 2), 'ventil1');
      b.locker(g, -9.2, 0.12, 4, Math.PI / 2);
      b.locker(g, 5.1, 0.12, 4.4, Math.PI / 2);
      b.lamp(g, 7, 2.7, 0, SOD, 8, 8, { group: 'flick' });
      b.lamp(g, -4, 3.6, 1, FIRE, 5, 11, { group: 'flare' });
    });
    // ------------------------------------------------ Waescherei im Suedhof
    const L = hall(b, 10, 43, 0, {
      w: 12,
      d: 5,
      h: 3.8,
      mat: 'brickW',
      tint: [0.86, 0.82, 0.76],
      name: 'x',
      lit: 0.5,
      back: [
        { x: -3, y: 1.1, w: 1.2, h: 1, k: 'win3', lit: true },
        { x: 3.4, y: 0.08, w: 1.2, h: 2.2, k: 'door' },
      ],
    });
    b.sign(L.B, 'ПРАЧЕЧНАЯ', 'plate', 3.4, 2.7, 0.05, 1.8, 0.34);
    const KL = L.B.sub(0.2, 0, 0.02);
    b.box(KL, 'metal', 0, 1.3, 0.05, 0.8, 0.56, 0.1, { tint: [0.4, 0.44, 0.42] });
    b.box(KL, 'flat', 0, 1.3, 0.105, 0.62, 0.36, 0.01, { tint: [0.03, 0.03, 0.03] });
    b.use('abgabe', KL, 0, 1.3, 0.16, 0);
    b.lamp(L.B, 0.2, 2.5, 0.9, SOD, 8, 8);
    // ------------------------------------------------ Zaeune und Werksmauer
    const wall = (p: [number, number][], h = 2.5): void => fence(b, p, 'concrete', h);
    wall([
      [-34, -48],
      [-34, -37.5],
    ]);
    wall([
      [-34, -34.5],
      [-34, 1.9],
    ]);
    wall([
      [-34, 12.1],
      [-34, 38],
    ]);
    wall([
      [-34, 44],
      [-34, 46],
      [20, 46],
    ]);
    wall([
      [20, 46],
      [66, 46],
    ]);
    const low = (x: number, z: number, W0: number, yaw: number): void => {
      const f = b.frame(x, z, yaw);
      b.box(f, 'concrete', 0, 0.3, 0, W0, 1.2, 0.34, { tint: [0.56, 0.54, 0.5] });
      b.box(f, 'concrete', 0, 0.93, 0, W0 + 0.04, 0.08, 0.44, { tint: [0.62, 0.6, 0.55] });
      b.solid(f, 0, 0, W0, 0.36, -1, 0.97, { see: true });
      b.vault('wall', f, 0, 0, 0, 1.8, 0.96);
    };
    low(-34, -36, 3, Math.PI / 2);
    fence(
      b,
      [
        [27, -48],
        [27, -29.9],
      ],
      'mesh',
      2.3,
    );
    fence(
      b,
      [
        [27, -26.1],
        [27, -12.2],
        [40, -12.2],
      ],
      'mesh',
      2.3,
    );
    fence(
      b,
      [
        [44, -12.2],
        [66, -12.2],
      ],
      'mesh',
      2.3,
    );
    // Ueber dem Tunnelmund: Gitter auf der Brueckenmauer, darunter bleibt der Durchgang frei
    const GT = b.frame(42, -12.2, 0);
    for (let i = 0; i <= 14; i++) b.box(GT, 'metal', -2 + i * 0.286, 1.66, 0, 0.03, 1.3, 0.03, { tint: [0.3, 0.3, 0.3] });
    b.box(GT, 'metal', 0, 2.3, 0, 4.1, 0.05, 0.05, { tint: [0.3, 0.3, 0.3] });
    b.solid(GT, 0, 0, 4.1, 0.2, -0.5, 2.3, { see: true });
    // Suedhof: zu bis auf Hintertuer und niedrige Mauer
    wall([
      [-34, 35],
      [-24, 35],
    ]);
    low(-22, 35, 4, 0);
    wall([
      [0, 35],
      [20, 35],
    ]);
    wall([
      [20, 35],
      [20, 46],
    ]);
    // Umformerhaus macht die Gasse westlich des Archivs schmal
    const TR = b.frame(-29, 29.4, 0);
    b.box(TR, 'brickR', 0, 1.9, 0, 9.6, 3.8, 9.6, { tint: [0.7, 0.58, 0.5] });
    b.box(TR, 'concrete', 0, 3.9, 0, 10, 0.2, 10, { tint: [0.5, 0.49, 0.46] });
    b.solid(TR, 0, 0, 9.6, 9.6, 0, 4);
    b.mapRect('building', TR, 0, 0, 9.6, 9.6);
    b.sign(TR, 'ТП-3', 'street', 0, 2.7, 4.84 - 9.68, 1.2, 0.3, Math.PI);
    b.spots.push({ kind: 'hum', x: -29, y: 2, z: 24, zone: 0 });
    // ------------------------------------------------ Dampfstellen, in der Reihenfolge aus mission.ts
    leak(b, b.frame(27, -30, 0), 0, 1.1, 0);
    b.barrier(b.frame(27, -28, Math.PI / 2), 0, 0, 3.8, 0.5, 0, 2.3);
    leak(b, b.frame(-2, -25.7, 0), 0, 1.1, 0);
    b.barrier(b.frame(-2, -23.8, Math.PI / 2), 0, 0, 3.8, 0.5, 0, 2.3);
    const TN = underpass(b, 42, -7, 5.4, { w: 3.1, run: 6.6, name: 'Кабельный тоннель', sign: 'ТОННЕЛЬ № 3' });
    b.within(TN.zone, () => {
      const g = b.frame(42, -7, 0, -3.5);
      for (const x of [-1.34, 1.34])
        for (const y of [0.5, 1.1, 1.7]) b.disc(g, 'metal', x, y, 0, 0.1, 10.6, 9, y === 1.1 ? [0.6, 0.3, 0.16] : [0.56, 0.54, 0.48]);
      b.barrier(g, 0, 0, 3, 0.5, 0, 2.4);
    });
    b.barrier(b.frame(-22, 30, 0), 0, 0, 3.8, 0.5, 0, 2.3);
    leak(b, b.frame(-24, 30, Math.PI / 2), 0, 1.1, 0);
    b.within(A.zone, () => {
      b.barrier(SU, 0, 0, 1.7, 0.5, 0, 2.3);
      b.use('schutt', SU, 0, 1, 0.5, 0);
    });
    // Wartungsluke: Gitterkaefig ueber der suedlichen Tunneltreppe
    const HK = b.frame(42, 5.1, 0);
    b.barrier(HK, 0, 0, 3.2, 0.16, 0, 2.2);
    for (const s of [-1, 1]) {
      b.box(HK, 'metal', s * 1.7, 1.15, 0, 0.16, 2.3, 0.16, { tint: [0.5, 0.2, 0.13] });
      b.solid(HK, s * 1.7, 0, 0.2, 0.2, 0, 2.3);
    }
    b.box(HK, 'metal', 0, 2.26, 0, 3.5, 0.14, 0.16, { tint: [0.5, 0.2, 0.13] });
    b.box(HK, 'mpaint', 2.1, 1.1, 0.06, 0.5, 0.7, 0.16, { tint: [0.56, 0.44, 0.16] });
    for (const [dx, dy] of [
      [-0.16, 0.24],
      [0.16, 0.24],
      [-0.16, -0.24],
      [0.16, -0.24],
    ])
      b.disc(HK, 'metal', 2.1 + dx, 1.1 + dy, 0.15, 0.035, 0.03, 6, [0.7, 0.7, 0.68]);
    b.box(HK, 'metal', 2.1, 0.4, 0.04, 0.12, 0.8, 0.12, { tint: [0.4, 0.4, 0.4] });
    b.use('luke', HK, 2.1, 1.1, 0.2, 0);
    b.sign(HK, 'ТОЛЬКО ДЛЯ ПЕРСОНАЛА', 'street', 0, 2.56, 0.02, 2.6, 0.32);
    baseLight(b, HK, 1.6, 2.7, 0.8, SOD, 5, 7);
    // ------------------------------------------------ Anlagen
    pipeRack(b, -28, 14.4, 62, 14.4, 4.8, 5);
    pipeRack(b, 22.6, -44, 22.6, 12, 4.8, 4);
    pipeRack(b, 30, -17, 62, -17, 4.4, 4);
    for (const [x, z, h, r] of [
      [58, -25, 22, 1.5],
      [61.5, -33, 17, 1.2],
      [58.4, -40, 25, 1.7],
      [34, -43, 14, 1.1],
    ])
      tower(b, x, z, h, r);
    for (const [x, z, no] of [
      [58, 24, '11'],
      [58, 38, '12'],
    ] as const)
      tank(b, x, z, 5.4, 8, no, x);
    flare(b, 50, -44, 26);
    b.lamp(b.frame(50, -44, 0), 1, 28, 2, FIRE, 190, 74, { group: 'flare' });
    b.lamp(b.frame(36, -18, 0), 0, 9, 0, FIRE, 26, 30, { group: 'flare' });
    chimney(b, 62, 4, 30, 1.9);
    heatPipe(
      b,
      [
        [-20, 19.6],
        [-4, 19.6],
        [-4, 16.2],
      ],
      0.9,
      0.24,
      2,
    );
    // ------------------------------------------------ Gleise und Wagen
    rails(b, [
      [-33, -27],
      [14, -27],
    ]);
    wagon(b, -14.4, -27, 'box', [0.42, 0.22, 0.15], '2-119-976');
    wagon(b, 2.6, -27, 'tank', [0.14, 0.13, 0.13]);
    rails(b, [
      [-33, -33],
      [25, -33],
    ]);
    wagon(b, -24, -33, 'tank', [0.16, 0.14, 0.13]);
    wagon(b, -10.6, -33, 'box', [0.3, 0.34, 0.26], '5-880-214');
    for (const z of [-56.4, -61.4, -66.4])
      rails(b, [
        [-33, z],
        [78, z],
      ]);
    for (const [x, z, k] of [
      [-22, -61.4, 0],
      [-9, -61.4, 0],
      [4, -61.4, 1],
      [17, -61.4, 0],
      [30, -61.4, 0],
      [44, -66.4, 1],
      [57, -66.4, 1],
      [-14, -66.4, 1],
    ])
      wagon(b, x, z, k ? 'box' : 'tank', k ? [0.4, 0.2, 0.14] : [0.15, 0.14, 0.13]);
    exitGate(b, 6, -48, 0, { title: 'ТОВАРНЫЙ ДВОР', mat: 'brickR', tint: [0.72, 0.58, 0.48], w: 4.2, h: 3.8 });
    const BR = b.frame(11.4, -46.4, 0);
    b.cyl(BR, 'metal', 0, 0, 0, 0.1, 0.1, 1.02, 10, [0.4, 0.4, 0.4]);
    b.disc(BR, 'mpaint', 0, 1.1, 0.06, 0.34, 0.05, 18, [0.62, 0.14, 0.1]);
    b.disc(BR, 'metal', 0, 1.1, 0.09, 0.07, 0.07, 10, [0.3, 0.3, 0.3]);
    b.solid(BR, 0, -0.06, 0.4, 0.24, 0, 1.3, { see: true });
    b.sign(BR, 'ТОРМОЗ', 'plate', 0, 0.7, 0.11, 0.5, 0.16);
    b.use('bremse', BR, 0, 1.1, 0.16, 0);
    baseLight(b, BR, 0, 2.6, 0.8, SOD, 4, 7);
    // ------------------------------------------------ Bus der Nachtschicht
    exitGate(b, -34, 41, Math.PI / 2, { title: 'АВТОБУС', mat: 'brickR', tint: [0.72, 0.58, 0.48], w: 3.6, h: 3.6, way: 1 });
    const ST = b.frame(-31.4, 45.4, Math.PI);
    b.box(ST, 'mpaint', 0, 1.3, 0, 0.5, 0.66, 0.24, { tint: [0.5, 0.42, 0.3] });
    b.box(ST, 'metal', 0, 0.5, -0.02, 0.1, 1, 0.1, { tint: [0.36, 0.36, 0.36] });
    b.disc(ST, 'enamel', 0, 1.42, 0.125, 0.16, 0.02, 18, [0.92, 0.9, 0.82]);
    b.solid(ST, 0, 0, 0.5, 0.24, 0, 1.7, { see: true });
    b.sign(ST, 'КОМПОСТЕР', 'plate', 0, 1.1, 0.13, 0.42, 0.13);
    b.use('stempel', ST, 0, 1.3, 0.2, 0);
    baseLight(b, ST, 0, 2.6, 0.8, SOD, 4, 7);
    busStop(b, -45.6, 32.4, -Math.PI / 2, 'ЗАВОД');
    b.path('road', 7, [-41, 36], [-42, 64]);
    // ------------------------------------------------ Strasse: Kleinkram
    sodaMachine(b, b.frame(-46.6, 16, -Math.PI / 2), 0, 0);
    phoneBooth(b, b.frame(-46.4, -12, -Math.PI / 2), 0, 0);
    board(b, -58.4, -44, Math.PI / 2, 'КИНО');
    stall(b, b.frame(-46, -40, -Math.PI / 2), 0, 0, 0, [0.5, 0.36, 0.16]);
    vine(b, b.frame(-38.6, -10, 0), 0, 0, 5, 3.4);
    table(b, b.frame(-38.6, -10, 0.1), 0, 0, 0, 0, 2);
    car(b, -54.3, 33, Math.PI / 2, [0.62, 0.56, 0.42]);
    truck(b, 10, 20, 0.1, [0.36, 0.4, 0.3]);
    // Deckung auf der langen Werkstrasse
    truck(b, -14.5, 7.2, 0.04, [0.3, 0.36, 0.42]);
    truck(b, 31, 11.2, 3.1, [0.42, 0.34, 0.2]);
    stock(b, b.frame(-22.6, 5.6, 0), 0, 0, 0.3);
    stock(b, b.frame(6, 11.6, 0), 0, 0, 1.2);
    truck(b, 26.5, 41, Math.PI / 2, [0.42, 0.3, 0.18]);
    for (const [x, z] of [
      [-58, -52],
      [-58, -60],
      [-46.6, -2],
      [-58, 30],
      [-46.6, 1.2],
      [-37, -44],
      [-45.4, -66],
    ])
      leafTree(b, x, z, 6 + b.r() * 1.6, [0.16, 0.2, 0.08]);
    for (const [x, z, y] of [
      [-44.6, -52, 0],
      [-44.6, -58, Math.PI],
      [-58.3, -8, Math.PI / 2],
    ] as const)
      bench(b, x, z, y);
    for (const [x, z] of [
      [-45.6, 20],
      [-26, 15],
      [14, 24],
      [30, 15.4],
    ])
      trash(b, b.frame(x, z, 0), 0, 0);
    utility(b, b.frame(-8, 19.4, 0), 0, 0);
    stock(b, b.frame(26, 6, 0), 0, 0, 0);
    stock(b, b.frame(-18, 42, 0), 0, 0, 0.4);
    b.locker(b.frame(-37.6, -28.4, 0), 0, 0, 0);
    b.locker(b.frame(-36.4, 33.4, Math.PI), 0, 0, 0);
    b.locker(b.frame(-58.6, -4, Math.PI / 2), 0, 0, 0);
    b.locker(b.frame(13, 4.6, -Math.PI / 2), 0, 0, 0);
    b.locker(b.frame(30.4, -14.4, Math.PI), 0, 0, 0);
    b.locker(b.frame(20.4, -36, Math.PI / 2), 0, 0, 0);
    b.locker(b.frame(50, 15.8, 0), 0, 0, 0);
    b.locker(b.frame(-3, 45, Math.PI), 0, 0, 0);
    b.locker(b.frame(-32.8, -14, Math.PI / 2), 0, 0, 0);
    // ------------------------------------------------ Licht
    const str: Parameters<typeof lampRow>[5] = { kind: 1, h: 4.6, int: 17, range: 14, color: SOD };
    lampRow(b, [-47.9, -66], [-47.9, 52], 7, 0, str, [4]);
    lampRow(b, [-56.2, -58], [-56.2, 44], 5, 0, str, [3]);
    lampRow(b, [-22, 12], [54, 12], 6, 0, { ...str, group: 'werk' });
    lampRow(b, [14.8, -38], [14.8, -4], 3, 0, { ...str, group: 'werk' });
    lamps(
      b,
      [
        [-26, -36, 0],
        [-30, -6, 0],
        [-8, -42, 0],
        [32, -22, 0],
      ],
      { ...str, int: 13 },
    );
    lamps(
      b,
      [
        [-20, 37.6, 0],
        [4, 37, 0],
        [-31, 37, 0],
        [34, 38, 0],
      ],
      { ...str, int: 12 },
    );
    lamps(b, [[-41, -47, 0]], { ...str, int: 13, group: 'flick' });
    // ------------------------------------------------ Grenzen
    for (const p of [
      [
        [-72.6, -72],
        [-36, -72],
        [-36, -62],
      ],
      [
        [-36, -48],
        [-34, -48],
        [3.2, -48],
      ],
      [
        [-36, -62],
        [-36, -48],
      ],
      [
        [8.8, -48],
        [66, -48],
      ],
      [
        [66, -48],
        [66, 46],
      ],
      [
        // Hinter den Haeusern vorbei, nicht durch ihre Wohnungen
        [-72.6, -72],
        [-72.6, 57],
        [-47.2, 57],
      ],
      [
        [-47.2, 57],
        [-47.2, 35],
        [-34.6, 35],
      ],
      [
        [-34.6, 46.4],
        [-34.6, 60],
      ],
    ] as [number, number][][])
      perimeter(b, p, 'concrete', 2.8);
    closedRoad(b, -52, 55.6, 0, 7);
    closedRoad(b, -52, -70.6, Math.PI, 7);
    for (const [x, z, y, w, h] of [
      [-88, -20, Math.PI / 2, 60, 14],
      [-88, 44, Math.PI / 2, 46, 15],
      [-6, 84, Math.PI, 56, 13],
      [44, 84, Math.PI, 50, 16],
    ] as const)
      farBlock(b, x, z, y, w, h, 12, 0.18, [0.44, 0.34, 0.26]);
    // ------------------------------------------------ Ferne: Raffinerie ringsum, Grat im Norden
    farRefinery(b, 30, -104, 0, 90, 0.16, 1.1);
    farRefinery(b, 112, -30, -Math.PI / 2, 90, 0.24, 1.2);
    farRefinery(b, -52, -120, 0.2, 60, 0.3, 1);
    for (const [a, r, h] of [
      [6, 118, 46],
      [22, 126, 54],
      [66, 124, 50],
      [104, 130, 44],
      [338, 130, 40],
    ])
      farChimney(b, [a, r], h, 0.3);
    skyline(b, { r: 112, from: 120, to: 262, y: 0, h: [8, 20], haze: 0.34, lit: 0.18 });
    skyline(b, { r: 130, from: 262, to: 330, y: 0, h: [8, 16], haze: 0.44, lit: 0.14 });
    farRidge(b, {
      r: 170,
      from: -80,
      to: 60,
      h: (d) => 15 + 6 * Math.sin(d * 0.07 + 1) + 3 * Math.sin(d * 0.21),
      haze: 0.6,
      step: 3,
      jag: 1,
    });
    for (const [x, z, s] of [
      [66, -112, 1.5],
      [-20, -118, 1.1],
      [120, 10, 1.3],
    ]) {
      // Ferne Fackeln
      const f = b.frame(x, z, 0, 0);
      b.lathe(
        f,
        'glow',
        0,
        0,
        [
          [0.1, 0],
          [1.1 * s, 1.6 * s],
          [0.7 * s, 3.4 * s],
          [0.05, 5.6 * s],
        ],
        8,
        [1, 0.5, 0.14],
        0,
        6.2832,
        34,
      );
    }
    street(b, LIFE);
    b.spawn = { x: -50, y: 0.3, z: -64, yaw: Math.PI };
    b.landmarks.push(
      { x: -4, z: -14, name: 'КОМПРЕССОРНАЯ' },
      { x: 42, z: -31, name: 'БЛОК 3' },
      { x: -33.4, z: 7, name: 'ПРОХОДНАЯ' },
      { x: -10, z: 30, name: 'АРХИВ' },
    );
    b.batteries.push({ x: -38, y: 0.3, z: -46 }, { x: 24.6, y: 0.3, z: 24 }, { x: 31, y: 0.3, z: -44 }, { x: 16, y: 0.3, z: 42 });
    b.patrol = [
      at(b, -52, 30),
      at(b, -52, -10),
      at(b, -52, -48),
      at(b, -44, 7),
      at(b, -24, 9),
      at(b, -27, -12),
      at(b, -20, -38),
      at(b, 8, -38),
      at(b, 18, -20),
      at(b, 18, 8),
      at(b, 44, 9),
      at(b, 52, 13),
      at(b, 18, 30),
      at(b, 32, -22),
      at(b, 50, -20),
      at(b, -22, 24),
    ];
    b.watch = [
      at(b, -46.8, 9),
      at(b, -57, -34),
      at(b, -47, 28),
      at(b, -24, 6),
      at(b, 14, 12),
      at(b, 24, -6),
      at(b, 20, 34),
      at(b, 46, 12),
      at(b, -30, -30),
      at(b, 10, -44),
      at(b, 30, -24),
      at(b, -14, 21),
    ];
  },
};
