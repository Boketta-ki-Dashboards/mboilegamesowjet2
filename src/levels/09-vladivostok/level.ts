import { escape } from '../../world/kit-annex';
import type { LevelDef } from '../types';
import { night } from './night';
import { at } from '../types';
import {
  AMBER,
  bench,
  board,
  bus,
  busStop,
  car,
  COOL,
  crane,
  crates,
  fence,
  flagpole,
  kiosk,
  monument,
  mosaicWall,
  phoneBooth,
  ship,
  streetBanner,
  trash,
  tree,
  truck,
  utility,
  wallBanner,
  WHITEL,
} from '../../world/kit-props';
import { archHouse, block, hall, row } from '../../world/kit-building';
import { DADO, notice, radiator } from '../../world/kit-interior';
import { closedRoad, coats, desk, exitGate, farBlock, gapAt, lampRow, lamps, perimeter, stock, table, terrace, water } from '../common';
import { smooth } from '../../engine/math';
import { quarter } from './quarter';

const H3 = 15,
  H2 = 10,
  H1 = 5;
type Ramp = [number, number, number, number, number, number];
const RAMPS: Ramp[] = [
  [60, 74, -66, -22, H3, H2],
  [-76, -62, -26, 18, H2, H1],
  [58, 72, 14, 58, H1, 0],
]; // Serpentine: x0,x1,zOben,zUnten,yOben,yUnten
const flat = (z: number): number =>
  H3 - (H3 - H2) * smooth(-41.4, -40.2, z) - (H2 - H1) * smooth(-1.4, -0.2, z) - H1 * smooth(38.6, 39.8, z);
const base = (x: number, z: number): number => {
  let h = flat(z);
  for (const [x0, x1, z0, z1, a, c] of RAMPS) {
    const m = smooth(x0 - 1.4, x0 + 0.2, x) * smooth(x1 + 1.4, x1 - 0.2, x);
    if (m > 0 && z > z0 && z < z1) h += (a + ((c - a) * (z - z0)) / (z1 - z0) - h) * m;
  }
  return h - 3 * smooth(69, 71, z);
};
/** 09 — ВЛАДИВОСТОК „Der Nebel ueber der Bucht“. Vier Ebenen (15/10/5/0 m), eine Serpentine und fuenf Treppen, dichter Seenebel. */
export const level: LevelDef = {
  num: 9,
  id: 'l09',
  slug: '09-vladivostok',
  seed: 19760909,
  date: '30. X. 1977 · 23:12',
  city: { de: 'Wladiwostok', en: 'Vladivostok', ru: 'Владивосток' },
  title: { de: 'Der Nebel über der Bucht', en: 'The Fog over the Bay', ru: 'Туман над бухтой' },
  mechanicText: {
    de: 'Vier Ebenen. Von oben siehst du, an welcher Treppe er wartet.',
    en: 'Four levels. From above you can see which stairs he is watching.',
    ru: 'Четыре уровня. Сверху видно, у какой лестницы он ждёт.',
  },
  intro: {
    de: 'Der Nebel kam die Treppe herauf und wartete an jeder Stufe.',
    en: 'The fog came up the stairs and paused on every step.',
    ru: 'Туман поднимался по лестнице и ждал на каждой ступени.',
  },
  outro: {
    de: 'Neuntausend Kilometer Gleise. Ich hörte sie alle auf einmal.',
    en: 'Nine thousand kilometres of track. I heard all of it at once.',
    ru: 'Девять тысяч километров рельсов. Я услышал их все сразу.',
  },
  exitText: {
    de: 'Hinunter zur Hafenausfahrt im Südwesten!',
    en: 'Down to the harbour exit in the south-west!',
    ru: 'Вниз, к выезду из порта на юго-западе!',
  },
  env: {
    fog: [0.074, 0.086, 0.086],
    fogDensity: 0.0265,
    skyTop: [0.02, 0.026, 0.028],
    skyLow: [0.088, 0.1, 0.098],
    hemiSky: [0.38, 0.45, 0.46],
    hemiGround: [0.19, 0.2, 0.18],
    hemi: 0.54,
    moon: [0.56, 0.64, 0.62],
    moonInt: 0.18,
    moonDir: [0.4, 0.8, 0.4],
    weather: 'mist',
    precip: 0.9,
    wind: [0.9, -0.5],
    wet: 0.9,
    snowCover: 0,
    groundTex: 'gravel_floor',
    roadTex: 'asphalt_02',
    paveTex: 'cobblestone_floor_04',
    pathTex: 'concrete_pavers',
    sat: 0.8,
    tint: [0.96, 1.03, 1.0],
    gain: 1.1,
    ambience: 'amb_sea',
    amb2: 'amb_rain',
    echo: 0.4,
    vis: 29,
  },
  civil: 0.8,
  dress: { news: 1, mail: 2, speakers: 2, laundry: 1, props: [['old_military_crate', 2, [1.0, 0.6, 0.6]]] },
  terrain: { half: 92, base, drift: 0.12, berm: 0, ground: 'gravel', pathSurf: 'stone', roadSurf: 'wet' },
  // Vier offene Hangstufen, wenige Treppen: Er sieht und hoert hier etwas weniger weit, sonst reisst keine Jagd ab (gemessen, 0.16)
  mods: { hearing: 0.85, sight: 0.78 },
  night,
  build(b) {
    b.path('road', 7, [-96, -58], [-20, -56], [66, -68]);
    b.path('road', 7, [67, -66], [67, -20], [40, -14], [-20, -22], [-69, -28]);
    b.path('road', 7, [-69, -26], [-69, 18], [-40, 24], [20, 20], [65, 12]);
    b.path('road', 7, [65, 14], [65, 58], [30, 56], [-60, 54]);
    b.path('pave', 3, [-30, -54], [-30, -40]);
    b.path('pave', 3, [-30, -32], [-14, -20], [6, -2]);
    b.path('pave', 3, [24, -54], [24, -42]);
    b.path('pave', 2.6, [24, -30], [36, -4]);
    b.path('pave', 3, [6, 10], [-6, 24], [-24, 38]);
    b.path('pave', 2.6, [36, 10], [32, 38]);
    b.path('pave', 3, [-24, 48], [-20, 56]);
    b.plaza('pave', [-14, -34], [16, -34], [16, -8], [-14, -8]);
    const TT: [number, number, number] = [0.62, 0.58, 0.52];
    const cuts = (edge: number, yo: number, yu: number, segs: [number, number][], st: { x: number; w: number; flat?: boolean }[]): void => {
      for (const [a, c] of segs)
        terrace(
          b,
          edge,
          a,
          c,
          yu,
          yo,
          st.filter((s) => s.x > a && s.x < c),
          'stone',
          TT,
          true,
        );
    };
    cuts(
      -40.2,
      H3,
      H2,
      [
        [-92, 58.6],
        [75.4, 92],
      ],
      [
        { x: -30, w: 3.4 },
        { x: 24, w: 3 },
      ],
    );
    cuts(
      -0.2,
      H2,
      H1,
      [
        [-92, -77.4],
        [-60.6, 92],
      ],
      [
        { x: 6, w: 3.6 },
        { x: 36, w: 2.8 },
      ],
    );
    cuts(
      39.8,
      H1,
      0,
      [
        [-92, 56.6],
        [73.4, 92],
      ],
      [
        { x: -24, w: 3.4 },
        { x: 32, w: 3 },
        // Balkon der Bootswerkstatt
        { x: 51.8, w: 2.4, flat: true },
      ],
    );
    for (const [x0, x1, z0, z1] of RAMPS)
      for (const x of [x0 - 0.9, x1 + 0.9])
        fence(
          b,
          [
            [x, z0 + 5],
            [x, z1 - 5],
          ],
          'iron',
          1.05,
        );
    // Ebene 4: Hangstrasse, Start
    const A = block(b, -58, -74, 0.02, {
      len: 42,
      style: 'old',
      floors: 4,
      tint: [0.86, 0.72, 0.56],
      lit: 0.24,
      entries: [
        { bay: 4, num: 1, stair: false },
        { bay: 11, num: 2, stair: false },
      ],
      label: 'Светланская, 20',
    });
    const B = block(b, 4, -78, -0.02, {
      len: 48,
      style: 'brickR',
      floors: 4,
      tint: [0.72, 0.6, 0.54],
      balcTint: [0.36, 0.46, 0.46],
      lit: 0.2,
      entries: [
        { bay: 4, num: 1, stair: false },
        { bay: 11, num: 2, dado: DADO.green, name: 'Oberer Hof, Aufgang 2' },
      ],
      label: 'Светланская, 24',
    });
    b.poster(1, gapAt(B, 7), 0, 1.6, 0, 0, 'Obere Wohnhofwand');
    b.spawn = { x: -14, y: H3 + 0.4, z: -52, yaw: -0.35 };
    b.locker(A.front(12, 0.36), 0, 0, 0);
    b.locker(b.frame(48, -50, Math.PI), 0, 0, 0);
    car(b, -40, -58.8, 0.02, [0.34, 0.4, 0.42]);
    bus(b, 30, -59.4, -0.13, [0.62, 0.24, 0.16], false);
    bench(b, -20, -44, 0);
    bench(b, -40, -44, 0);
    phoneBooth(b, b.frame(10, -45, 0), 0, 0);
    for (const x of [-76, -8, 44]) tree(b, x, -47, 6.5, false);
    kiosk(b, -52, -47.4, Math.PI, 'ТАБАК', [0.4, 0.44, 0.36]);
    // Ebene 3: Gedenkstelle, Durchgangshaus
    const m = b.frame(0, -22, Math.PI);
    b.flatten(m, 0, 0, 8, 8, 2);
    monument(b, b.frame(0, -22, 0), 'sailor', { h: 2.8, s: 2.2, text: 'МОРЯКАМ ТИХОГО ОКЕАНА' });
    b.landmarks.push({ x: 0, z: -22, name: 'МОРЯК' });
    const pb = board(b, -20.6, -30.6, 0.9, 'ПАМЯТЬ', 2.2);
    b.poster(2, pb, 0, 1.5, 0.01, 0, 'Weg zur Gedenkstelle');
    for (const s of [-1, 1]) {
      flagpole(b, s * 9, -32);
      bench(b, s * 9, -16, (s * -Math.PI) / 2);
    }
    mosaicWall(b, 14.6, -30.6, -0.5, 'sea', 6, 3.2);
    const AH = archHouse(b, -44, -12, Math.PI + 0.0, {
      len: 34,
      gap: -4,
      style: 'old',
      floors: 3,
      tint: [0.76, 0.8, 0.74],
      lit: 0.2,
      entries: [{ bay: 2, num: 1, stair: false }],
      label: 'Проходной двор',
    });
    b.poster(4, AH.mid.sub(-1.78, 0, -1.2, Math.PI / 2), 0, 1.55, 0.02, 0, 'Hausdurchgang');
    busStop(b, 46, -21.4, Math.PI + 0.2, 'ОБЗОРНАЯ', { modern: true });
    const bs = board(b, 39.6, -20.4, Math.PI + 0.2, 'ТРАМВАЙ 6', 2);
    b.poster(3, bs, 0, 1.5, 0.01, 0, 'Haltestelle');
    b.locker(b.frame(-52, -37.6, 0), 0, 0, 0);
    b.locker(b.frame(50, -4.4, Math.PI), 0, 0, 0);
    tree(b, 30, -34, 6.5, false);
    tree(b, -10, -4, 6, false);
    car(b, 12, -17, 0.16, [0.14, 0.15, 0.17], true);
    trash(b, b.frame(20, -10, 0), 0, 0);
    // Ebene 2: Serviceflur, Wohnhof
    const S = hall(b, -10, 32 - 2.4, Math.PI, {
      w: 26,
      d: 9,
      h: 6.2,
      mat: 'brickR',
      tint: [0.7, 0.6, 0.56],
      name: 'Служебный корпус',
      lit: 0.35,
      ped: true,
      front: [
        ...row(6, 26, 1.3, 1.4, 1.8, 'win3', { skip: [1] }),
        { x: -6.5, y: 0.08, w: 1.5, h: 2.3, k: 'hole' },
        ...row(6, 26, 4, 1.4, 1.6, 'win3'),
      ],
      back: row(6, 26, 4, 1.4, 1.6, 'win3'),
      right: [{ x: 0.4, y: 0.08, w: 1.5, h: 2.2, k: 'hole' }],
      rooms: [
        { x0: -12.6, x1: 12.6, z0: -1.6, z1: 0.9, h: 2.9, floor: 'lino', dado: DADO.blue },
        { x0: -9, x1: -4, z0: 1.25, z1: 4.2, h: 2.9, floor: 'tile', dado: DADO.blue },
        { x0: 2, x1: 9, z0: 1.25, z1: 4.2, h: 2.9, floor: 'lino', dado: DADO.ochre },
      ],
      gaps: [
        { x0: -7.25, x1: -5.75, z0: 4.2, z1: 4.5, h: 2.25, door: 'wood' },
        { x0: -7.25, x1: -5.75, z0: 0.9, z1: 1.25, h: 2.2 },
        { x0: 4.6, x1: 6.1, z0: 0.9, z1: 1.25, h: 2.15, door: 'wood' },
        { x0: 12.6, x1: 13, z0: -1.15, z1: 0.35, h: 2.15, door: 'steel' },
      ],
    });
    b.sign(S.F, 'СЛУЖБА ПОРТА', 'shop', -6.5, 2.75, 0.04, 2.6, 0.36);
    b.lamp(S.F, -6.5, 2.7, 1.2, AMBER, 9, 10);
    b.within(S.zone, () => {
      const g = S.f;
      b.poster(8, g, 0, 1.6, -1.58, 0, 'Serviceflur');
      b.locker(g, -12.2, 0.12, -0.3, Math.PI / 2);
      for (let i = 0; i < 4; i++) {
        b.box(g, 'woodD', -9 + i * 6 + (i > 1 ? 0.8 : 0), 1.15, -1.57, 0.95, 2.06, 0.05, { tint: [0.5, 0.36, 0.26] });
      }
      b.box(g, 'enamel', 8.4, 1.5, 0.84, 0.3, 0.45, 0.16, { tint: [0.08, 0.08, 0.09] });
      desk(b, g, 7.4, 0.12, 2.6, -Math.PI / 2, true);
      notice(b, g, 3.4, 1.8, 0.88, Math.PI, 1.4, 0.9, 'ТЕЛЕФОНЫ');
      radiator(b, g, 10.6, 0.12, -1.58, 0);
    });
    const E = block(b, 34, 28, 0.0 + Math.PI, {
      len: 26,
      d: 11,
      style: 'brickW',
      floors: 4,
      tint: [0.76, 0.8, 0.8],
      balcTint: [0.5, 0.4, 0.3],
      lit: 0.22,
      entries: [{ bay: 5, num: 1, dado: DADO.ochre, name: 'Treppenhof, Aufgang 1' }],
      label: 'Океанский, 9',
    });
    void E;
    const st = board(b, -20.6, 36.6, 0 - 0.5, 'ЛЕСТНИЦА', 2);
    b.poster(7, st, 0, 1.5, 0.01, 0, 'Treppenpodest mit Tafel');
    block(b, -46, 9, 0.05, {
      len: 24,
      d: 11,
      style: 'old',
      floors: 3,
      tint: [0.8, 0.66, 0.58],
      lit: 0.18,
      entries: [{ bay: 4, num: 1, stair: false }],
    });
    tree(b, 18, 30, 6, false);
    tree(b, -34, 32, 6.5, false);
    utility(b, b.frame(12, 14, 0), 0, 0);
    b.locker(b.frame(16, 1.8, 0), 0, 0, 0);
    b.locker(b.frame(-46, 37.6, Math.PI), 0, 0, 0);
    car(b, -20, 25.6, 0.12, [0.5, 0.44, 0.3]);
    streetBanner(b, 28, 18.6, 0.1 + Math.PI / 2, 9, 'ОКЕАНУ — ТРУД!');
    // Ebene 1: Hafen
    const O = hall(b, 8, 47.6, 0, {
      w: 18,
      d: 8,
      h: 3.8,
      mat: 'brickW',
      tint: [0.72, 0.76, 0.76],
      roof: 'gable',
      name: 'Портовая контора',
      lit: 0.7,
      front: [
        { x: -4.6, y: 0.08, w: 1.5, h: 2.2, k: 'hole' },
        { x: 1, y: 1.2, w: 2.4, h: 1.3, k: 'win3', lit: true },
        { x: 5.6, y: 1.2, w: 2.4, h: 1.3, k: 'win3', lit: true },
      ],
      left: [{ x: 0, y: 1.2, w: 1.6, h: 1.3, k: 'win3' }],
      rooms: [
        { x0: -8.6, x1: -1, z0: -3.7, z1: 3.7, h: 2.9, floor: 'lino', dado: DADO.green },
        { x0: -0.6, x1: 8.6, z0: -3.7, z1: 3.7, h: 2.9, floor: 'woodF', dado: DADO.green },
      ],
      gaps: [
        { x0: -5.35, x1: -3.85, z0: 3.7, z1: 4, h: 2.15, door: 'wood' },
        { x0: -1, x1: -0.6, z0: -0.6, z1: 0.9, h: 2.15, door: 'wood' },
        // Fluchtfenster zur Gasse: das Buero war eine Sackgasse (0.16)
        { x0: 0.5, x1: 1.8, z0: -4, z1: -3.7, sill: 0.95, h: 1.35 },
      ],
    });
    b.sign(O.F, 'КОНТОРА ПОРТА', 'neon', 2.6, 3.2, 0.06, 5.4, 0.62);
    b.lamp(O.F, -4.6, 2.7, 1.1, AMBER, 9, 10);
    b.within(O.zone, () => {
      const g = O.f;
      b.poster(5, g, 8.58, 1.6, -1, -Math.PI / 2, 'Hafenbüro');
      escape(b, g, 1.15, -3.85, 'z');
      desk(b, g, 3, 0.12, -2.2, 0.05, true);
      desk(b, g, 6, 0.12, 1.8, Math.PI);
      b.locker(g, -0.24, 0.12, 2.8, Math.PI / 2);
      coats(b, g, -8.6, 0.12, 0, Math.PI / 2, 5);
      table(b, g, -6.4, 0.12, -2, 0.2);
      stock(b, g, 5.6, -3.4, 0);
    });
    const Wh = hall(b, -40, 47.4, 0.0, {
      w: 20,
      d: 9,
      h: 5.4,
      mat: 'corr',
      tint: [0.4, 0.46, 0.46],
      roof: 'barrel',
      name: 'x',
      lit: 0.3,
      front: [
        { x: 4, y: 0, w: 4.4, h: 4.2, k: 'gate' },
        { x: -5, y: 2.6, w: 4, h: 1.2, k: 'factory' },
      ],
      label: 'СКЛАД 7',
    });
    b.poster(6, Wh.R, 2.4, 1.6, 0.02, 0, 'Seitenwand der Lagerhalle');
    b.sign(Wh.F, 'СКЛАД 7', 'neon', -5, 4.55, 0.08, 3.6, 0.6);
    b.lamp(Wh.F, 4, 4.4, 1.6, COOL, 13, 13);
    water(b, -170, 170, 69.6, 170, -1.4);
    for (let x = -89; x < 92; x += 6.2) b.box(b.frame(x, 69.4, 0, 0), 'concrete', 0, -1, 0, 6.1, 2.2, 1.4, { tint: [0.54, 0.56, 0.55] });
    fence(
      b,
      [
        [-82.6, 67.6],
        [-93, 67.6],
      ],
      'iron',
      1.1,
    );
    // Anlegestelle der Faehre: im Spiel hinter dem Tor und nicht zu erreichen
    b.solid(b.frame(-80, 67.6, 0, b.baseH(-80, 67.6)), 0, 0, 5.2, 0.2, 0, 1.6, { see: true });
    fence(
      b,
      [
        [-77.4, 67.6],
        [93, 67.6],
      ],
      'iron',
      1.1,
    );
    ship(b, 20, -1.6, 92, 0.05, 1.2);
    ship(b, -64, -1.6, 104, -0.1, 1, [0.04, 0.07, 0.09]);
    crane(b, 46, 62.6, Math.PI, 23, [0.42, 0.3, 0.1]);
    crane(b, -8, 63, Math.PI + 0.2, 21, [0.2, 0.34, 0.36]);
    crates(b, b.frame(-22, 63, 0.4), 0, 0);
    crates(b, b.frame(24, 64, 1.1), 0, 0);
    truck(b, 18, 60.4, 0.04, [0.26, 0.3, 0.3]);
    b.locker(b.frame(27.4, 43.6, 0), 0, 0, 0);
    b.locker(b.frame(-52.6, 51.4, -Math.PI / 2), 0, 0, 0);
    exitGate(b, -72, 55, Math.PI / 2, { title: 'ПОРТ · ВЫЕЗД', mat: 'brickR', tint: [0.64, 0.54, 0.5] });
    fence(
      b,
      [
        [-72, 40.1],
        [-72, 51.2],
      ],
      'concrete',
      2.8,
    );
    fence(
      b,
      [
        [-72, 58.8],
        [-72, 67.8],
      ],
      'concrete',
      2.8,
    );
    // Die Tafel am Tor bleibt Wegweiser; das letzte Plakat haengt draussen am Kai
    const eb = board(b, -68.4, 62.4, Math.PI / 2 + 0.3, 'ВЫЕЗД', 2.2);
    b.sign(eb, '← ВЫЕЗД', 'arrow', 0, 1.5, 0.03, 1.6, 0.46);
    const qb = board(b, -27.4, 65.8, Math.PI, 'ПРИЧАЛ', 2.2);
    b.poster(9, qb, 0, 1.5, 0.01, 0, 'Tafel am Kai');
    b.label('ВЫЕЗД', -66, 58, 10);
    wallBanner(b, B.f.sub(0, 0, B.d / 2), 0, 5.0, 0.05, 11, 0.9, 'СЛАВА ТИХООКЕАНЦАМ');
    lampRow(b, [-88, -57], [54, -66], 5, 4.8, { kind: 1, h: 4.4, int: 28 });
    lampRow(b, [-58, -27], [52, -16], 4, -4.8, { kind: 2, int: 26 });
    lampRow(b, [-56, 22], [52, 14], 4, 4.8, { kind: 2, int: 26 });
    lampRow(b, [-62, 55], [54, 57], 5, 5, { color: COOL, int: 34 });
    lamps(
      b,
      [
        [58.2, -52, Math.PI / 2],
        [58.2, -30, Math.PI / 2],
        [-60, -14, -Math.PI / 2],
        [-60, 8, -Math.PI / 2],
        [56, 26, Math.PI / 2],
        [56, 46, Math.PI / 2],
      ],
      { kind: 2, int: 20 },
    );
    for (const [x, z, y] of [
      [-27.4, -42.4, 0],
      [26.6, -42.4, 0],
      [9, -2.6, 0],
      [38.4, -2.6, 0],
      [-21.4, 37.4, 0],
      [34.6, 37.4, 0],
    ] as const)
      lamps(b, [[x, z, y]], { kind: 1, h: 3.4, int: 20, range: 13, color: WHITEL });
    perimeter(
      b,
      [
        [-91, -62],
        [-91, -91],
        [91, -91],
        [91, 68],
      ],
      'concrete',
      2.8,
    );
    perimeter(
      b,
      [
        [-91, -53],
        [-91, 68],
      ],
      'concrete',
      2.8,
    );
    closedRoad(b, -89, -57.6, Math.PI / 2, 9);
    for (const [x, z, y, w, h] of [
      [-50, -122, 0, 60, 34],
      [30, -124, 0, 70, 30],
      [124, -60, 1.57, 60, 32],
      [-124, -40, 1.57, 60, 30],
    ] as const)
      farBlock(b, x, z, y, w, h, 14, 0.12, [0.3, 0.32, 0.31]);
    quarter(b);
    b.batteries.push({ x: 70, y: H3 + 0.4, z: -80 }, { x: 74, y: H1 + 0.4, z: 4 }, { x: 50, y: 0.4, z: 46 });
    b.patrol = [
      at(b, -40, -56),
      at(b, 40, -62),
      at(b, 67, -44),
      at(b, 20, -14),
      at(b, -30, -22),
      at(b, -69, -6),
      at(b, -30, 24),
      at(b, 30, 14),
      at(b, 65, 36),
      at(b, 20, 56),
      at(b, -40, 56),
      at(b, 0, -40 + 4),
    ];
    b.watch = [
      at(b, -24, -46),
      at(b, 20, -48),
      at(b, 54, -62),
      at(b, 30, -10),
      at(b, -24, -28),
      at(b, -56, -24),
      at(b, 0, 14),
      at(b, 46, 20),
      at(b, -52, 26),
      at(b, -14, 60),
      at(b, 36, 58),
      at(b, -58, 60),
      at(b, 8, -34),
    ];
  },
};
