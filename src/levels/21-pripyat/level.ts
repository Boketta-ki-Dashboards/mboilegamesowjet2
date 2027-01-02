import type { LevelDef } from '../types';
import { at } from '../types';
import { night } from './night';
import { Pripyat, SPOTS } from './mission';
import { quarter } from './quarter';
import {
  AMBER,
  bench,
  board,
  bus,
  busStop,
  car,
  crates,
  fence,
  garages,
  honorBoard,
  kiosk,
  playground,
  rails,
  spruce,
  tree,
  truck,
  utility,
} from '../../world/kit-props';
import { block, hall, row } from '../../world/kit-building';
import { Frame, type WorldBuilder } from '../../world/builder';
import { DADO, notice, radiator } from '../../world/kit-interior';
import { coats, desk, exitGate, perimeter, shelfRow, stock, table } from '../common';
import {
  bumperCars,
  deadLamp,
  ferrisWheel,
  leaves,
  leftBehind,
  powerLine,
  pylon,
  substation,
  swingBoats,
  tape,
  tower16,
  warnSign,
} from '../../world/kit-pripyat';
import type { RGB } from '../../world/materials';

const H = Math.PI / 2,
  COLD: RGB = [0.72, 0.84, 1],
  PANEL: RGB = [0.82, 0.82, 0.78];
/** 21 — ПРИПЯТЬ «Зона молчания». Fiktive Sonderakte, Herbst 1986: geraeumte Stadt, Freizeitpark, Schule, Kulturpalast, Bahnhof. */
export const level: LevelDef = {
  num: 21,
  id: 'l21',
  slug: '21-pripyat',
  seed: 19861011,
  date: '11. X. 1986 · 23:12',
  card: {
    over: { de: 'Zehn Jahre später', en: 'Ten years later', ru: 'Десять лет спустя' },
    big: 'ПРИПЯТЬ',
    rows: ['УКРАИНСКАЯ ССР', '1986'],
  },
  city: { de: 'Tschernobyl', en: 'Chernobyl', ru: 'Чернобыль' },
  title: { de: 'Die Zone des Schweigens', en: 'The Zone of Silence', ru: 'Зона молчания' },
  mechanicText: {
    de: 'Das Messgerät sagt, wo du nicht bleiben darfst. Und jemand hört alles, was du einschaltest.',
    en: 'The counter tells you where not to linger. And someone hears everything you turn on.',
    ru: 'Прибор скажет, где нельзя задерживаться. И кто-то слышит всё, что ты включаешь.',
  },
  intro: {
    de: 'Zehn Jahre später. Der Funkspruch kam aus einer Stadt, in der seit April niemand mehr wohnt.',
    en: 'Ten years later. The message came from a town where nobody has lived since April.',
    ru: 'Десять лет спустя. Радиограмма пришла из города, где с апреля никто не живёт.',
  },
  outro: {
    de: 'In einem Haus ging ein Licht an. Mischa sagte: „Nicht winken.“',
    en: 'A light went on in one of the houses. Misha said: “Don’t wave.”',
    ru: 'В одном из домов загорелся свет. Миша сказал: «Не маши».',
  },
  exitText: {
    de: 'Hinaus aus der Stadt!',
    en: 'Out of the town!',
    ru: 'Прочь из города!',
  },
  env: {
    fog: [0.05, 0.058, 0.062],
    fogDensity: 0.0128,
    skyTop: [0.006, 0.009, 0.013],
    skyLow: [0.056, 0.068, 0.074],
    hemiSky: [0.34, 0.42, 0.46],
    hemiGround: [0.15, 0.16, 0.14],
    hemi: 0.52,
    moon: [0.66, 0.78, 0.86],
    moonInt: 0.78,
    moonDir: [-0.5, 0.62, 0.42],
    weather: 'mist',
    precip: 0.5,
    wind: [0.9, 0.3],
    wet: 0.22,
    snowCover: 0,
    groundTex: 'brown_mud_02',
    roadTex: 'asphalt_02',
    paveTex: 'square_concrete_pavers',
    pathTex: 'concrete_pavers',
    sat: 0.66,
    tint: [0.98, 1.03, 0.98],
    gain: 1.24,
    ambience: 'amb_snow',
    echo: 0.62,
    vis: 44,
  },
  civil: 0,
  terrain: { half: 108, drift: 0.24, berm: 0, ground: 'gravel', pathSurf: 'concrete', roadSurf: 'asphalt' },
  mods: { sight: 0.84, hearing: 1.28, speed: 0.95 },
  night,
  mission: (h, n, v, seed) => new Pripyat(h, n, v, seed),
  build(b) {
    roads(b);
    checkpoint(b);
    house13(b);
    school(b);
    palace(b);
    park(b);
    exchange(b);
    east(b);
    west(b);
    depot(b);
    station(b);
    lost(b);
    edges(b);
    quarter(b);
    b.batteries.push({ x: -58, y: 0.4, z: 34 }, { x: 44, y: 0.4, z: -34 }, { x: 72, y: 0.4, z: 78 }, { x: -44, y: 0.4, z: -70 });
    const P = (L: [number, number][]): void => void (b.patrol = L.map(([x, z]) => at(b, x, z)));
    P([
      [-44, 30],
      [-44, 66],
      [-20, 12],
      [0, -22],
      [20, -18],
      [44, 14],
      [46, 60],
      [70, 16],
      [-8, -62],
      [30, -62],
      [-74, 12],
      [-56, -24],
      [14, 74],
    ]);
    b.watch = (
      [
        [-40, 14],
        [40, 12],
        [-18, -20],
        [26, -6],
        [-44, 72],
        [46, 74],
        [48, 36],
        [-50, 40],
        [-4, -60],
        [-36, -58],
        [38, -52],
        [80, 14],
        [-84, 10],
        [-30, -30],
        [12, 12],
      ] as [number, number][]
    ).map(([x, z]) => at(b, x, z));
  },
};
function roads(b: WorldBuilder): void {
  b.path('road', 9, [-4.9, 112], [-4.9, 8]);
  b.path('road', 9, [4.9, 112], [4.9, 8]);
  b.path('pave', 2.6, [-12.6, 92], [-12.6, 18]);
  b.path('pave', 2.6, [12.6, 92], [12.6, 18]);
  b.path('road', 8.4, [-112, 13], [112, 13]);
  b.path('road', 7.6, [-112, 75], [112, 75]);
  b.path('path', 2.6, [-44, 72], [-44, 16]);
  b.path('path', 2.6, [46, 72], [46, 18]);
  b.path('path', 2.4, [-44, 60], [-50, 64], [-66, 66], [-90, 66]);
  b.path('path', 2.4, [-44, 30], [-58, 32], [-90, 34]);
  b.path('path', 2.4, [-70, 10], [-72, -12], [-60, -28], [-34, -30]);
  b.path('path', 2.6, [-28, -26], [-30, -58], [-8, -62], [32, -62], [30, -28]);
  b.path('path', 2.4, [32, -62], [52, -58], [56, -44]);
  b.path('path', 2.2, [60, 10], [72, -2], [73, -14]);
  b.path('path', 2.4, [50, 72], [54, 66], [66, 66]);
  b.path('path', 2.2, [36, 78], [50, 86], [88, 90]);
  b.path('path', 2.4, [-70, 78], [-82, 80], [-94, 82]);
  b.plaza('pave', [-34, 8], [34, 8], [34, -32], [-34, -32]);
}
function checkpoint(b: WorldBuilder): void {
  // Einfahrt: Schranke offen, Wachhaus, Zelt des Messtrupps, Wassertanker zum Abwaschen
  const K = hall(b, 11, 95, -H, {
    w: 6.4,
    d: 5,
    h: 3,
    mat: 'brickW',
    tint: [0.78, 0.78, 0.74],
    name: 'КПП',
    lit: 0.7,
    front: [
      { x: -1.8, y: 0.08, w: 1.4, h: 2.15, k: 'hole' },
      { x: 1.2, y: 1, w: 2.4, h: 1.2, k: 'ribbon', lit: true },
    ],
    back: [{ x: -1.6, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }],
    rooms: [{ x0: -2.9, x1: 2.9, z0: -2.2, z1: 2.2, h: 2.6, floor: 'lino', dado: DADO.green }],
    gaps: [
      { x0: -2.5, x1: -1.1, z0: 2.2, z1: 2.5, h: 2.1 },
      { x0: 0.95, x1: 2.25, z0: -2.5, z1: -2.2, h: 1.35, sill: 0.95 },
    ],
  });
  b.sign(K.F, 'КПП · ПРИПЯТЬ', 'street', 0, 2.66, 0.05, 2.6, 0.4);
  b.lamp(K.F, -1.8, 2.5, 1, COLD, 9, 11, { group: 'flick' });
  b.vault('window', new Frame(K.f.x, K.f.y + 0.12, K.f.z, K.f.yaw), 1.6, -2.35, 0, 1.2, 0.95, 0.9);
  b.within(K.zone, () => {
    const g = K.f;
    desk(b, g, 0.9, 0.12, 1.2, Math.PI, true);
    b.box(g, 'flat', 0.4, 0.93, 1.3, 0.3, 0.03, 0.22, { tint: [0.76, 0.72, 0.6], ry: 0.2 });
    b.use('wachbuch', g, 0.4, 1.02, 1.05, Math.PI);
    coats(b, g, -2.86, 0.12, -0.8, H, 3);
    b.locker(g, 2.5, 0.12, -1.3, -H);
  });
  const S = b.frame(0, 90, 0);
  for (const s of [-1, 1]) {
    b.box(S, 'concrete', s * 10.2, 0.45, 0, 0.5, 0.9, 0.5, { tint: [0.7, 0.68, 0.6] });
    b.solid(S, s * 10.2, 0, 0.5, 0.5, 0, 1);
    b.tube(
      S,
      'mpaint',
      [
        [s * 10.2, 1, 0],
        [s * 8.6, 7.4, 0],
      ],
      0.07,
      6,
      [0.72, 0.2, 0.14],
    );
  }
  b.sign(b.frame(-15.6, 86, 0.5), 'ПРИПЯТЬ 1970', 'relief', 0, 1.5, 0, 4.6, 1.2);
  b.box(b.frame(-15.6, 86, 0.5), 'concrete', 0, 1, -0.3, 5, 2, 0.5, { tint: [0.74, 0.73, 0.7] });
  b.solid(b.frame(-15.6, 86, 0.5), 0, -0.3, 5, 0.5, 0, 2);
  // Zelt
  const Z = b.frame(-10.6, 97, H);
  b.flatten(Z, 0, 0, 7, 6, 2);
  for (const s of [-1, 1])
    b.quad(
      Z,
      'cloth',
      s > 0 ? [-3, 2.05, 2.2] : [3, 1.5, -2.2],
      s > 0 ? [3, 2.05, 2.2] : [-3, 1.5, -2.2],
      s > 0 ? [3, 2.6, 0] : [-3, 2.6, 0],
      s > 0 ? [-3, 2.6, 0] : [3, 2.6, 0],
      { tint: [0.34, 0.37, 0.27] },
    );
  b.quad(Z, 'cloth', [3, 0, -2.2], [-3, 0, -2.2], [-3, 1.5, -2.2], [3, 1.5, -2.2], { tint: [0.3, 0.33, 0.24] });
  for (const s of [-1, 1]) {
    b.quad(Z, 'cloth', [s * 3, 0, s * 2.2], [s * 3, 0, -s * 2.2], [s * 3, 1.5, -s * 2.2], [s * 3, 1.5, s * 2.2], {
      tint: [0.3, 0.33, 0.24],
    });
    b.solid(Z, s * 3, 0, 0.16, 4.4, 0, 2);
  }
  b.solid(Z, 0, -2.2, 6, 0.16, 0, 2);
  b.roofMask(Z, 0, 0, 6, 4.4, 2);
  table(b, Z, 0.4, 0, -1.2, 0);
  b.use('geiger', Z, 0.4, 1.0, -0.95, 0);
  b.box(Z, 'cloth', -2.2, 1.3, -2.05, 0.9, 1.4, 0.14, { tint: [0.2, 0.24, 0.2] });
  b.use('umhang', Z, -2.2, 1.35, -1.9, 0);
  b.lamp(Z, 0, 2.2, 0, AMBER, 7, 8);
  // Tankwagen mit Schlauch
  truck(b, -16.8, 78.6, H, [0.36, 0.4, 0.3]);
  const W0 = b.frame(-14.6, 80.4, 0);
  b.rod(W0, 'mgreen', 0, 0.5, 0, 0.3, 0.3, 1, 10, [0.4, 0.44, 0.34]);
  b.tube(
    W0,
    'leather',
    [
      [0, 0.9, 0],
      [0.6, 0.3, 0.6],
      [1.4, 0.06, 0.9],
      [2, 0.06, 0.2],
    ],
    0.045,
    7,
    [0.1, 0.1, 0.1],
  );
  b.solid(W0, 0, 0, 0.6, 0.6, 0, 1, { see: true });
  b.use('wasch0', W0, 0, 0.95, 0.34, 0);
  b.sign(W0, 'ПУСО · МОЙКА', 'board', 0, 1.5, 0, 1.2, 0.4);
  b.spawn = { x: 2, y: 0.3, z: 102, yaw: 0.06 };
  b.label('КПП', 11, 95, 9);
}
function house13(b: WorldBuilder): void {
  const A = hall(b, -28, 52, H, {
    w: 36,
    d: 12,
    h: 15,
    mat: 'panel',
    tint: PANEL,
    name: 'Дом 13',
    lit: 0,
    front: [
      { x: 0, y: 0.08, w: 1.7, h: 2.4, k: 'hole' },
      ...row(10, 36, 1.1, 1.5, 1.4, 'win3', { skip: [5] }).filter((q) => Math.abs(q.x) > 1.9),
      ...[4.1, 7.1, 10.1, 13].flatMap((y) => row(10, 36, y - 0.1, 1.5, 1.35, 'win3')).map((q, i) => (i === 21 ? { ...q, lit: true } : q)),
    ],
    back: [{ x: 0, y: 0.08, w: 1.5, h: 2.2, k: 'hole' }, ...[4.1, 7.1, 10.1, 13].flatMap((y) => row(9, 36, y - 0.1, 1.4, 1.35, 'win3'))],
    left: [{ x: 1.5, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }],
    rooms: [
      { x0: -2.4, x1: 2.4, z0: -5.6, z1: 5.6, h: 2.7, floor: 'concF', dado: DADO.green },
      { x0: -9, x1: -2.8, z0: -5.6, z1: 5.6, h: 2.6, floor: 'lino', wall: 'tapB', dado: DADO.none },
      { x0: -17.4, x1: -9.3, z0: -5.6, z1: 5.6, h: 2.6, floor: 'parq', wall: 'tapA', dado: DADO.none },
      { x0: 2.8, x1: 17.4, z0: 0.15, z1: 5.6, h: 2.6, floor: 'parq', wall: 'tapD', dado: DADO.none },
      { x0: 2.8, x1: 17.4, z0: -5.6, z1: -0.15, h: 2.6, floor: 'parq', wall: 'tapE', dado: DADO.none },
    ],
    gaps: [
      { x0: -0.8, x1: 0.8, z0: 5.6, z1: 6, h: 2.3 },
      { x0: -0.75, x1: 0.75, z0: -6, z1: -5.6, h: 2.15, door: 'steel' },
      // Offene Wohnungstueren
      { x0: -2.8, x1: -2.4, z0: 0.8, z1: 2.2, h: 2.15 },
      { x0: -9.3, x1: -9, z0: -2, z1: -0.6, h: 2.15 },
      { x0: 2.4, x1: 2.8, z0: 2.4, z1: 3.8, h: 2.15 },
      { x0: 2.4, x1: 2.8, z0: -3.8, z1: -2.4, h: 2.15 },
      { x0: -18, x1: -17.4, z0: 0.85, z1: 2.15, h: 1.35, sill: 0.95 },
    ],
  });
  b.sign(A.F, '13', 'plate', 1.5, 2.4, 0.05, 0.5, 0.4);
  b.sign(A.F, 'ул. ЛЕСИ УКРАИНКИ', 'street', 4.4, 2.9, 0.05, 2.6, 0.36);
  b.label('ДОМ 13', -28, 52, 11);
  b.lamp(A.F, 0, 2.7, 1.2, COLD, 7, 9, { group: 'flick' });
  b.vault('window', new Frame(A.f.x, A.f.y + 0.12, A.f.z, A.f.yaw), -17.7, 1.5, H, 1.2, 0.95, 0.9);
  // Eine Tuer steht offen, als waere gerade jemand hinausgegangen
  for (const [x, z, r] of [
    [-2.9, 0.86, 1.9],
    [2.9, 3.74, -1.2],
    [2.9, -2.46, -1.5],
  ] as const)
    b.box(A.f.sub(x, 0.12, z, 0), 'woodD', Math.sin(r) * 0.62 * Math.sign(x), 1.03, Math.cos(r) * 0.62, 0.05, 2.06, 1.24, {
      tint: [0.44, 0.3, 0.2],
      ry: r,
    });
  b.within(A.zone, () => {
    const g = A.f;
    notice(b, g, -2.38, 1.7, -2.6, H, 1.3, 1, 'СПИСОК ЖИЛЬЦОВ');
    b.use('liste', g, -2.3, 1.6, -2.6, H);
    b.use('tuer0', g, -2.36, 1.62, 2.55, H);
    b.use('tuer1', g, 2.36, 1.62, 2.05, -H);
    b.use('tuer2', g, 2.36, 1.62, -2.05, -H);
    leftBehind(b, g.px(1.3, 4.4), g.pz(1.3, 4.4), 0.5, 'wagen');
    b.lamp(g, 0, 2.5, 0, COLD, 5, 7, { group: 'flick' });
    // Wohnung links: Kueche, auf dem Tisch steht noch Geschirr; Wohnzimmer mit Tonband
    b.box(g, 'enamel', -4, 0.55, -5.2, 2.2, 0.86, 0.62, { tint: [0.8, 0.8, 0.76] });
    b.solid(g, -4, -5.2, 2.2, 0.62, 0, 1, { see: true });
    table(b, g, -5.9, 0.12, 2.2, 0.1, 1);
    for (const q of [-0.3, 0.2])
      b.lathe(
        g,
        'enamel',
        -5.9 + q,
        2.2 + q * 0.4,
        [
          [0.01, 0.9],
          [0.1, 0.91],
          [0.13, 0.95],
        ],
        10,
        [0.86, 0.84, 0.78],
      );
    b.prop('painted_wooden_cabinet', g, -8.5, 0.12, 4.9, Math.PI, { s: 1, box: [1, 0.5, 1] });
    // Ausgeschalteter Fernseher, Sofa, Teppich
    b.box(g, 'rugWine', -13.4, 1.7, -5.55, 3.4, 1.9, 0.03);
    b.box(g, 'woodD', -13, 0.42, 4.9, 1.5, 0.6, 0.6, { tint: [0.4, 0.28, 0.18] });
    b.solid(g, -13, 4.9, 1.5, 0.6, 0, 0.8, { see: true });
    b.prop('old_bed_frame', g, -16.5, 0.12, -3.6, 0, { s: 1, box: [0.9, 1.9, 0.7] });
    b.box(g, 'woodD', -11.4, 0.45, -4.8, 1.1, 0.66, 0.6, { tint: [0.46, 0.32, 0.2] });
    b.solid(g, -11.4, -4.8, 1.1, 0.6, 0, 0.8, { see: true });
    b.use('band0', g, -11.4, 1.02, -4.5, 0);
    b.locker(g, -16.9, 0.12, 4.6, H);
    // Wohnung vorn rechts: Fernseher vor einem einzelnen Stuhl
    b.prop('Television_01', g, 11, 0.62, 0.7, 0, { s: 1.1 });
    b.box(g, 'woodD', 11, 0.37, 0.6, 1.1, 0.5, 0.5, { tint: [0.4, 0.28, 0.18] });
    b.solid(g, 11, 0.6, 1.1, 0.5, 0, 1, { see: true });
    table(b, g, 14.6, 0.12, 4.2, 0.4, 1);
    b.use('band1', g, 14.6, 1.02, 3.9, 0);
    b.prop('painted_wooden_cabinet', g, 6, 0.12, 0.7, 0, { s: 1, box: [1, 0.5, 1] });
    b.locker(g, 16.9, 0.12, 1.2, -H);
    // Wohnung hinten rechts: Kinderzimmer
    b.prop('old_bed_frame', g, 15.9, 0.12, -3, 0, { s: 0.9, box: [0.9, 1.8, 0.7] });
    table(b, g, 9, 0.12, -4.6, 0, 1);
    b.use('band2', g, 9, 1.02, -4.3, 0);
    leftBehind(b, g.px(12.6, -2.2), g.pz(12.6, -2.2), 1, 'puppe');
    for (let i = 0; i < 7; i++)
      b.box(g, 'enamel', 12 + (i % 3) * 0.17 + i * 0.03, 0.2 + (i > 3 ? 0.14 : 0), -1.2 + (i % 2) * 0.2, 0.14, 0.14, 0.14, {
        tint: [
          [0.7, 0.16, 0.1],
          [0.16, 0.3, 0.6],
          [0.8, 0.6, 0.1],
        ][i % 3] as RGB,
        ry: i,
      });
  });
}
function school(b: WorldBuilder): void {
  const A = hall(b, -72, 52, 0, {
    w: 44,
    d: 15,
    h: 7.4,
    mat: 'brickW',
    tint: [0.86, 0.84, 0.78],
    name: 'Школа № 3',
    kind: 'culture',
    lit: 0,
    front: [
      { x: 0, y: 0.08, w: 2, h: 2.5, k: 'hole' },
      ...[-19, -15.6, -11, -7.4, 5.4, 8.4, 11.2, 15.6, 19].map((x) => ({ x, y: 1, w: 2.2, h: 1.8, k: 'ribbon' as const })),
      ...row(11, 44, 4.5, 2.6, 1.8, 'ribbon'),
    ],
    back: [
      { x: -16, y: 0.08, w: 1.5, h: 2.2, k: 'hole' },
      { x: 17, y: 0.08, w: 1.5, h: 2.2, k: 'hole' },
      ...row(11, 44, 4.5, 2.6, 1.8, 'ribbon'),
    ],
    left: [],
    right: [{ x: 1, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }],
    rooms: [
      { x0: -3, x1: 3, z0: -3.9, z1: 7.1, h: 3, floor: 'terr', dado: DADO.blue },
      { x0: -21.6, x1: 21.6, z0: -7.1, z1: -4.2, h: 3, floor: 'lino', dado: DADO.blue },
      { x0: 3.3, x1: 13, z0: -3.9, z1: 7.1, h: 3, floor: 'woodF', dado: DADO.green },
      { x0: 13.3, x1: 21.6, z0: -3.9, z1: 7.1, h: 3, floor: 'woodF', dado: DADO.ochre },
      { x0: -12.6, x1: -3.3, z0: -3.9, z1: 7.1, h: 3, floor: 'woodF', dado: DADO.ochre },
      { x0: -21.6, x1: -12.9, z0: -3.9, z1: 7.1, h: 4.6, floor: 'woodF', wall: 'plaster2', tint: [0.72, 0.72, 0.64], dado: DADO.green },
    ],
    gaps: [
      { x0: -1, x1: 1, z0: 7.1, z1: 7.5, h: 2.4 },
      { x0: -1, x1: 1, z0: -4.2, z1: -3.9, h: 2.5 },
      { x0: 5, x1: 6.5, z0: -4.2, z1: -3.9, h: 2.2, door: 'wood' },
      { x0: 15, x1: 16.5, z0: -4.2, z1: -3.9, h: 2.2 },
      { x0: -6.5, x1: -5, z0: -4.2, z1: -3.9, h: 2.2, door: 'wood' },
      { x0: -18, x1: -16.5, z0: -4.2, z1: -3.9, h: 2.2 },
      { x0: 15.25, x1: 16.75, z0: -7.5, z1: -7.1, h: 2.15, door: 'steel' },
      { x0: -17.75, x1: -16.25, z0: -7.5, z1: -7.1, h: 2.15, door: 'steel' },
      { x0: 21.6, x1: 22, z0: -1.65, z1: -0.35, h: 1.35, sill: 0.95 },
      { x0: 13, x1: 13.3, z0: 4, z1: 5.4, h: 2.2 },
    ],
    plan: { lamps: false },
  });
  b.sign(A.F, 'СРЕДНЯЯ ШКОЛА № 3', 'slogan', 0, 3.4, 0.08, 6.6, 0.6);
  b.label('ШКОЛА', -72, 52, 12);
  b.landmarks.push({ x: -72, z: 60, name: 'ШКОЛА' });
  b.vault('window', new Frame(A.f.x, A.f.y + 0.12, A.f.z, A.f.yaw), 21.8, -1, H, 1.2, 0.95, 0.9);
  b.within(A.zone, () => {
    const g = A.f;
    for (const x of [-16, -4, 9, 19]) b.lamp(g, x, 2.7, -5.6, COLD, x === 9 ? 6 : 0.1, 9, { group: 'flick' });
    b.lamp(g, 8, 2.7, 2, [1, 0.9, 0.7], 12, 12, { group: 'klasse' });
    b.lamp(g, 8, 2.7, 5.4, [1, 0.9, 0.7], 9, 11, { group: 'klasse' });
    // Klasse 9: Baenke, Hefte aufgeschlagen, Tafel an der Stirnwand
    for (let i = 0; i < 3; i++)
      for (let k = 0; k < 3; k++) {
        const x = 5 + i * 2.1,
          z = -1.4 + k * 2.5;
        b.box(g, 'woodD', x, 0.72, z, 0.55, 0.05, 1.2, { tint: [0.58, 0.44, 0.28] });
        b.box(g, 'metal', x, 0.42, z, 0.06, 0.6, 1, { tint: [0.3, 0.34, 0.36] });
        b.box(g, 'woodD', x - 0.5, 0.46, z, 0.34, 0.05, 1.1, { tint: [0.5, 0.36, 0.22] });
        b.box(g, 'flat', x, 0.755, z + 0.2, 0.2, 0.012, 0.28, { tint: [0.84, 0.82, 0.74], ry: b.r() });
        if (k < 3) b.solid(g, x - 0.2, z, 0.9, 1.2, 0, 0.9, { see: true });
      }
    b.box(g, 'flat', 12.96, 1.75, 1.4, 0.05, 1.3, 3.4, { tint: [0.06, 0.14, 0.1] });
    b.sign(g, '23:12  9 ≠ 8', 'dark', 12.92, 1.9, 1.4, 2.4, 0.7, -H);
    b.use('tafel', g, 12.86, 1.6, 1.4, -H);
    desk(b, g, 11.6, 0.12, -2.2, 2.2, false);
    b.use('foto', g, 11.5, 1.0, -2.2, -H);
    b.locker(g, 3.7, 0.12, 6.4, H);
    // Nebenraum: Gasmasken? Nein: Landkarten und ein Globus
    b.sign(g, 'КАРТА СССР', 'mosaic', 17.4, 1.8, 7.06, 4, 2, Math.PI);
    for (let i = 0; i < 4; i++) {
      b.box(g, 'woodD', 15 + i * 1.5, 0.72, 2, 0.55, 0.05, 1.2, { tint: [0.58, 0.44, 0.28] });
      b.solid(g, 15 + i * 1.5, 2, 0.6, 1.2, 0, 0.8, { see: true });
    }
    b.locker(g, 21, 0.12, 6.2, -H);
    // Bibliothek
    shelfRow(b, g, -12, -4, 0.12, 6.7, Math.PI, 5);
    shelfRow(b, g, -11, -7, 0.12, 2, 0, 3);
    for (let i = 0; i < 12; i++)
      b.box(g, 'flat', -10 + b.r() * 6, 0.14, -2.6 + b.r() * 3.4, 0.16, 0.03, 0.22, { tint: [0.5 + b.r() * 0.2, 0.4, 0.3], ry: b.r() * 6 });
    b.locker(g, -3.8, 0.12, -3.2, -H);
    // Turnhalle
    for (let i = 0; i < 12; i++) b.box(g, 'woodD', -21.5, 0.4 + i * 0.22, 2, 0.05, 0.04, 2.6, { tint: [0.66, 0.5, 0.3] });
    b.box(g, 'leather', -17, 0.7, 5, 1.5, 0.4, 0.5, { tint: [0.4, 0.26, 0.16] });
    b.solid(g, -17, 5, 1.5, 0.5, 0, 1, { see: true });
    coats(b, g, -2.96, 0.12, 4, H, 9);
    notice(b, g, 2.97, 1.8, 3, -H, 2, 1.2, 'РАСПИСАНИЕ УРОКОВ');
    radiator(b, g, -2, 0.12, 7.06, Math.PI);
    b.locker(g, -21.2, 0.12, -5.6, H);
  });
  playground(b, -84, 68, 0.2);
  for (const x of [-60, -72]) bench(b, x, 64, 0);
}
function palace(b: WorldBuilder): void {
  const A = hall(b, 0, -46, 0, {
    w: 46,
    d: 20,
    h: 9.6,
    mat: 'graniteW',
    tint: [0.8, 0.8, 0.76],
    name: 'ДК «Энергетик»',
    kind: 'culture',
    lit: 0,
    front: [
      { x: 0, y: 0.08, w: 2.4, h: 2.7, k: 'hole' },
      ...[-9.6, -5.4, 5.4, 9.6].map((x) => ({ x, y: 0.5, w: 3.4, h: 6.2, k: 'factory' as const })),
      { x: 17.5, y: 0.08, w: 1.6, h: 2.3, k: 'hole' },
      ...[-19, -15].map((x) => ({ x, y: 4.6, w: 2.8, h: 1.6, k: 'ribbon' as const })),
    ],
    back: [
      { x: 17, y: 0.08, w: 1.6, h: 2.3, k: 'hole' },
      { x: -17.4, y: 0.08, w: 1.6, h: 2.3, k: 'hole' },
      ...row(5, 30, 5.4, 2.8, 1.6, 'ribbon'),
    ],
    left: [{ x: 4, y: 1.2, w: 2, h: 1.4, k: 'ribbon' }],
    rooms: [
      { x0: -12, x1: 12, z0: 2, z1: 9.6, h: 6.4, floor: 'terr', wall: 'graniteW', tint: [0.66, 0.62, 0.54], dado: DADO.none },
      { x0: -12, x1: 12, z0: -9.6, z1: 1.7, h: 6.4, floor: 'woodF', wall: 'tapE', dado: DADO.none },
      { x0: 12.3, x1: 22.6, z0: -9.6, z1: 9.6, h: 3.4, floor: 'lino', dado: DADO.blue },
      { x0: -22.6, x1: -12.3, z0: -9.6, z1: -2, h: 3.2, floor: 'lino', dado: DADO.ochre },
      { x0: -22.6, x1: -12.3, z0: -1.7, z1: 9.6, h: 3.4, floor: 'parq', dado: DADO.red },
    ],
    gaps: [
      { x0: -1.2, x1: 1.2, z0: 9.6, z1: 10, h: 2.6 },
      { x0: -8, x1: -6.4, z0: 1.7, z1: 2, h: 2.4 },
      { x0: 6.4, x1: 8, z0: 1.7, z1: 2, h: 2.4 },
      { x0: 12, x1: 12.3, z0: 5, z1: 6.6, h: 2.3, door: 'wood' },
      { x0: -12.3, x1: -12, z0: -8, z1: -6.4, h: 2.3, door: 'wood' },
      { x0: -12.3, x1: -12, z0: 4, z1: 5.6, h: 2.3 },
      { x0: 16.7, x1: 18.3, z0: 9.6, z1: 10, h: 2.25, door: 'steel' },
      { x0: -17.8, x1: -16.2, z0: -10, z1: -9.6, h: 2.25, door: 'steel' },
      { x0: 16.6, x1: 18.2, z0: -10, z1: -9.6, h: 2.25, door: 'steel' },
      { x0: -18.4, x1: -16.9, z0: -2, z1: -1.7, h: 2.2, door: 'wood' },
    ],
    plan: { lamps: false },
  });
  b.box(A.F, 'concrete', 0, 7.6, 1.2, 30, 0.4, 2.8, { tint: [0.74, 0.74, 0.72] });
  for (const x of [-14, -7, 7, 14]) {
    b.box(A.F, 'graniteW', x, 3.7, 2.2, 0.5, 7.4, 0.5, { tint: [0.84, 0.84, 0.8] });
    b.solid(A.F, x, 2.2, 0.5, 0.5, -1, 7);
  }
  b.sign(A.F, 'ДВОРЕЦ КУЛЬТУРЫ', 'slogan', 0, 8.5, 0.08, 15, 1);
  b.sign(A.F, 'ЭНЕРГЕТИК', 'relief', 0, 6.9, 2.62, 8, 0.8);
  b.label('ДК «ЭНЕРГЕТИК»', 0, -46, 13);
  b.landmarks.push({ x: 0, z: -38, name: 'ДК' });
  b.within(A.zone, () => {
    const g = A.f;
    b.lamp(g, 0, 5.6, 6, COLD, 7, 13, { group: 'flick' });
    b.lamp(g, 17, 3, 0, COLD, 5, 10, { group: 'flick' });
    b.lamp(g, -17.5, 2.9, -6, AMBER, 6, 8);
    b.sign(g, 'cosmos', 'mosaic', 0, 3.6, 2.04, 8.6, 3.4);
    b.box(g, 'woodD', -9, 0.62, 8.6, 4.6, 1, 0.7, { tint: [0.44, 0.3, 0.2] });
    b.solid(g, -9, 8.6, 4.6, 0.7, 0, 1.2, { see: true });
    // Saal mit Stuhlreihen, Buehne, halb aufgezogener Vorhang
    for (let i = 0; i < 4; i++)
      for (const s of [-1, 1]) {
        b.box(g, 'leather', s * 5.2, 0.5, 0.2 - i * 1.35, 7.4, 0.12, 0.5, { tint: [0.36, 0.08, 0.07] });
        b.box(g, 'leather', s * 5.2, 0.86, 0.46 - i * 1.35, 7.4, 0.62, 0.1, { tint: [0.36, 0.08, 0.07] });
        b.solid(g, s * 5.2, 0.3 - i * 1.35, 7.4, 0.6, 0, 1.15, { see: true });
      }
    b.box(g, 'woodD', 0, 0.55, -7.6, 23.6, 0.86, 3.6, { tint: [0.34, 0.24, 0.16] });
    b.walk(g, 0, -7.6, 23.6, 3.6, 0.98, 0.98, 'wood');
    b.solid(g, 0, -7.6, 23.6, 3.56, 0, 0.94, { see: true });
    for (const s of [-1, 1]) {
      b.box(g, 'woodD', s * 11, 0.55, -5.4, 1.7, 0.43, 0.9, { tint: [0.4, 0.28, 0.18] });
      b.walk(g, s * 11, -5.2, 1.7, 1.5, 0.98, 0.12, 'wood');
      b.box(g, 'cloth', s * 8.4, 3.5, -6, 5.6, 5, 0.3, { tint: [0.4, 0.08, 0.07] });
    }
    for (let i = 0; i < 3; i++) b.sign(g, 'p' + i, 'photo', -4 + i * 4, 3.3, -9.5, 2.2, 2.8);
    // Zimmer des Technikers: Karte am Haken
    shelfRow(b, g, -21.6, -19, 0.12, -9.1, 0, 2, 'steel_frame_shelves_01');
    desk(b, g, -14.4, 0.12, -3.4, Math.PI, true);
    b.box(g, 'woodD', -22.5, 1.6, -5.6, 0.06, 0.8, 1.2, { tint: [0.4, 0.3, 0.2] });
    b.box(g, 'flat', -22.44, 1.6, -5.6, 0.03, 0.1, 0.16, { tint: [0.8, 0.76, 0.6] });
    b.use('kabinett', g, -22.38, 1.55, -5.6, H);
    b.locker(g, -12.8, 0.12, -4.2, -H);
    // Seitentrakt: Requisiten, Buesten, Plakatrollen; Kleiderablage
    coats(b, g, 22.56, 0.12, 6, -H, 8);
    b.locker(g, 22.2, 0.12, -7.6, -H);
    crates(b, g.sub(13.6, 0.12, -6), 0, 0, 0.4);
    for (let i = 0; i < 5; i++) b.rod(g.sub(21.4, 0.9, 1 + i * 0.2, 0), 'cloth', 0, 0, 0, 0.05, 0.05, 1.6, 7, [0.7, 0.66, 0.56]);
    b.locker(g, -22.2, 0.12, 8.6, H);
    for (let i = 0; i < 3; i++) b.prop('painted_wooden_bench', g, -20.4 + i * 2.6, 0.12, 3.4, 0, { s: 1, box: [1.5, 0.6, 0.6] });
  });
  // Platz: trockener Brunnen, Ehrentafel, zweite Waschstelle
  const F = b.frame(0, -12, 0);
  b.lathe(
    F,
    'graniteW',
    0,
    0,
    [
      [5.4, 0],
      [5.4, 0.5],
      [5, 0.52],
      [5, 0.1],
      [0.01, 0.1],
    ],
    24,
    [0.66, 0.65, 0.62],
  );
  for (const a of [0, Math.PI / 4]) b.solid(F.sub(0, 0, 0, a), 0, 0, 10.2, 10.2, 0, 0.55, { see: true });
  b.rod(F, 'metal', 0, 1, 0, 0.5, 0.2, 2, 10, [0.44, 0.46, 0.44]);
  honorBoard(b, -28, -18, H, 'ЛУЧШИЕ ЛЮДИ ГОРОДА', 6);
  const W1 = b.frame(28.6, -10, -H);
  b.rod(W1, 'mgreen', 0, 0.5, 0, 0.3, 0.3, 1, 10, [0.4, 0.44, 0.34]);
  b.tube(
    W1,
    'leather',
    [
      [0, 0.9, 0],
      [0.6, 0.3, 0.6],
      [1.6, 0.06, 0.7],
    ],
    0.045,
    7,
    [0.1, 0.1, 0.1],
  );
  b.solid(W1, 0, 0, 0.6, 0.6, 0, 1, { see: true });
  b.use('wasch1', W1, 0, 0.95, 0.34, 0);
  b.sign(W1, 'ПУСО · МОЙКА', 'board', 0, 1.5, 0, 1.2, 0.4);
}
function park(b: WorldBuilder): void {
  ferrisWheel(b, -25, -80, 0.25, 0.12);
  b.label('КОЛЕСО', -25, -88, 11);
  const S = bumperCars(b, 13, -80, -0.1);
  b.label('АВТОДРОМ', 13, -88, 10);
  swingBoats(b, -50, -76, 0.5);
  // Kassenhaus
  const K = b.frame(-6, -66, 0.3);
  b.flatten(K, 0, 0, 5, 5, 2);
  b.box(K, 'mpaint', 0, 1.3, 0, 2.6, 2.6, 2.2, { tint: [0.36, 0.52, 0.6] });
  b.box(K, 'sheet', 0, 2.72, 0, 3.2, 0.2, 2.8, { tint: [0.62, 0.24, 0.18] });
  b.box(K, 'winDark', 0, 1.6, 1.12, 1.5, 0.9, 0.04, { uv: 3, skip: 'kb' });
  b.box(K, 'woodD', 0, 1.1, 1.24, 1.7, 0.06, 0.34, { tint: [0.5, 0.36, 0.22] });
  b.sign(K, 'КАССА', 'shop', 0, 2.3, 1.14, 1.5, 0.34);
  b.solid(K, 0, 0, 2.6, 2.2, -1, 2.7);
  b.use('park0', K, 0, 1.35, 1.42, 0);
  const C = S.sub(-8.2, 0.24, 7.4, 0);
  b.box(C, 'mpaint', 0, 0.55, 0, 0.9, 1.1, 0.5, { tint: [0.5, 0.52, 0.5] });
  b.box(C, 'metal', 0, 1.14, 0, 1, 0.08, 0.6, { tint: [0.3, 0.3, 0.3] });
  b.solid(C, 0, 0, 0.9, 0.5, -0.4, 1.1, { see: true });
  b.use('park1', C, 0, 1.1, 0.34, 0);
  const R = b.frame(-25, -80, 0.25).sub(5.6, 0.28, 2.6, 0);
  b.box(R, 'mpaint', 0, 0.55, 0, 0.8, 1.1, 0.5, { tint: [0.7, 0.56, 0.16] });
  b.solid(R, 0, 0, 0.8, 0.5, -0.4, 1.1, { see: true });
  b.use('park2', R, 0, 1.1, 0.34, 0);
  b.locker(b.frame(25.4, -78, H), 0, 0, 0);
  b.locker(b.frame(-41, -66, 0.4), 0, 0, 0);
  kiosk(b, 2, -66.6, -0.2, 'МОРОЖЕНОЕ', [0.66, 0.74, 0.8]);
  for (const [x, z, r] of [
    [-14, -66, 0.2],
    [8, -67.5, -0.3],
    [-38, -70, 0.8],
  ])
    bench(b, x, z, r);
  // Stadion: Tribuene, Tor, Sprunggrube, Flutlichtmast
  const T = b.frame(70, -84, 0);
  b.flatten(T, 0, 0, 44, 26, 3);
  for (let i = 0; i < 4; i++) {
    b.box(T, 'concrete', 0, 0.25 + i * 0.4, -9 - i * 0.9, 30, 0.5 + i * 0.8, 0.9, { tint: [0.62, 0.62, 0.6] });
    b.box(T, 'woodD', 0, 0.55 + i * 0.8, -9 - i * 0.9, 30, 0.06, 0.4, { tint: [0.4, 0.34, 0.24] });
  }
  b.solid(T, 0, -10.4, 30, 3.8, -1, 2.4, { see: true });
  for (const s of [-1, 1]) {
    for (const q of [-1.8, 1.8]) b.rod(T, 'metal', s * 19, 1.1, 1 + q, 0.05, 0.05, 2.2, 6, [0.8, 0.8, 0.78]);
    b.tube(
      T,
      'metal',
      [
        [s * 19, 2.2, -0.8],
        [s * 19, 2.2, 2.8],
      ],
      0.05,
      6,
      [0.8, 0.8, 0.78],
    );
  }
  b.label('СТАДИОН', 70, -84, 12);
  deadLamp(b, 52, -94, 0.6);
  deadLamp(b, 90, -94, -0.6);
  // Schwimmhalle
  const P = hall(b, 72, -52, 0, {
    w: 32,
    d: 18,
    h: 8,
    mat: 'panel',
    tint: [0.8, 0.84, 0.84],
    name: 'Бассейн «Лазурный»',
    kind: 'culture',
    lit: 0,
    front: [
      { x: -11, y: 0.08, w: 1.8, h: 2.4, k: 'hole' },
      ...[-4.4, 0.4, 5.2, 10, 14].map((x) => ({ x, y: 1, w: 3.6, h: 5.4, k: 'factory' as const })),
    ],
    left: [{ x: -4, y: 0.08, w: 1.5, h: 2.2, k: 'hole' }],
    back: row(6, 32, 4.4, 3.6, 2, 'factory'),
    rooms: [
      { x0: -7.4, x1: 15.6, z0: -8.6, z1: 8.6, h: 7, floor: 'tile', wall: 'tileW', dado: DADO.none },
      { x0: -15.6, x1: -7.7, z0: 0.2, z1: 8.6, h: 3, floor: 'tile', dado: DADO.blue },
      { x0: -15.6, x1: -7.7, z0: -8.6, z1: -0.1, h: 3, floor: 'lino', dado: DADO.blue },
    ],
    gaps: [
      { x0: -11.9, x1: -10.1, z0: 8.6, z1: 9, h: 2.3 },
      { x0: -7.7, x1: -7.4, z0: 2, z1: 3.6, h: 2.3 },
      { x0: -12, x1: -10.5, z0: -0.1, z1: 0.2, h: 2.2, door: 'wood' },
      { x0: -7.7, x1: -7.4, z0: -6, z1: -4.5, h: 2.2, door: 'wood' },
      { x0: -16, x1: -15.6, z0: -4.75, z1: -3.25, h: 2.15, door: 'steel' },
    ],
    plan: { lamps: false },
  });
  b.sign(P.F, 'ЛАЗУРНЫЙ', 'neon', 4, 7.1, 0.08, 7, 0.9);
  b.label('БАССЕЙН', 72, -52, 11);
  b.landmarks.push({ x: 72, z: -44, name: 'БАССЕЙН' });
  b.within(P.zone, () => {
    const g = P.f;
    b.lamp(g, 4, 6, 0, COLD, 8, 16, { group: 'flick' });
    b.lamp(g, -11.6, 2.8, -4, AMBER, 6, 8);
    // Leeres Becken: umlaufender Rand, dunkler Grund mit Bahnen
    b.box(g, 'tileW', 5, 0.16, 0, 17.4, 0.08, 9.4, { tint: [0.5, 0.66, 0.7] });
    b.box(g, 'flat', 5, 0.205, 0, 16.6, 0.02, 8.6, { tint: [0.05, 0.09, 0.1] });
    for (let i = 0; i < 4; i++) b.box(g, 'flat', 5, 0.222, -3.2 + i * 2.15, 15, 0.01, 0.2, { tint: [0.14, 0.24, 0.27] });
    for (const s of [-1, 1]) {
      b.tube(
        g,
        'metal',
        [
          [-3.7, 0.2, s * 2],
          [-3.7, 1.1, s * 2],
          [-2.6, 1.1, s * 2],
          [-2.6, 0.2, s * 2],
        ],
        0.03,
        6,
        [0.66, 0.7, 0.7],
      );
      b.solid(g, 5, s * 4.6, 17.4, 0.3, 0, 0.5, { see: true });
      b.solid(g, 5 + s * 8.6, 0, 0.3, 9.4, 0, 0.5, { see: true });
    }
    b.box(g, 'concrete', 14, 1.4, 0, 1.4, 2.6, 1.6, { tint: [0.66, 0.7, 0.7] });
    b.box(g, 'woodD', 12.4, 2.72, 0, 3.4, 0.08, 0.6, { tint: [0.3, 0.4, 0.44] });
    b.solid(g, 14, 0, 1.4, 1.6, 0, 2.7);
    b.sign(g, 'sea', 'mosaic', -1, 3.6, -8.56, 6, 2.6);
    desk(b, g, -14, 0.12, -6.6, H, true);
    b.use('quelle2', g, -14.2, 1.02, -6.3, 0);
    b.locker(g, -15.2, 0.12, -1.2, H);
    for (let i = 0; i < 7; i++) b.box(g, 'metal', -15.3, 1.05, 1.4 + i * 0.66, 0.44, 1.84, 0.62, { tint: [0.44, 0.56, 0.6] });
    b.solid(g, -15.3, 3.4, 0.44, 4.8, 0, 2);
    b.locker(g, 15.2, 0.12, 7.4, -H);
  });
}
function exchange(b: WorldBuilder): void {
  const A = hall(b, 66, 26, Math.PI, {
    w: 24,
    d: 14,
    h: 6.6,
    mat: 'brickW',
    tint: [0.76, 0.76, 0.72],
    name: 'Узел связи',
    lit: 0,
    front: [
      { x: 6, y: 0.08, w: 1.7, h: 2.4, k: 'hole' },
      ...[-8.4, -4, 0.6].map((x) => ({ x, y: 1.1, w: 2.6, h: 1.6, k: 'ribbon' as const })),
      ...row(6, 24, 4.2, 2.6, 1.3, 'ribbon'),
    ],
    back: [{ x: 7, y: 0.08, w: 1.5, h: 2.2, k: 'hole' }],
    left: [{ x: -2, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }],
    rooms: [
      { x0: 2, x1: 11.6, z0: -0.4, z1: 6.6, h: 3, floor: 'terr', dado: DADO.blue },
      { x0: -11.6, x1: 1.7, z0: -0.4, z1: 6.6, h: 3, floor: 'metal', wall: 'sheet', tint: [0.6, 0.64, 0.62], dado: DADO.none },
      { x0: -11.6, x1: 11.6, z0: -6.6, z1: -0.7, h: 3, floor: 'lino', dado: DADO.green },
    ],
    gaps: [
      { x0: 5.15, x1: 6.85, z0: 6.6, z1: 7, h: 2.35 },
      { x0: 6, x1: 7.5, z0: -0.7, z1: -0.4, h: 2.2 },
      { x0: 1.7, x1: 2, z0: 2.4, z1: 3.9, h: 2.2, door: 'steel' },
      { x0: -8, x1: -6.5, z0: -0.7, z1: -0.4, h: 2.2, door: 'wood' },
      { x0: -7.75, x1: -6.25, z0: -7, z1: -6.6, h: 2.15, door: 'steel' },
      { x0: -12, x1: -11.6, z0: -2.65, z1: -1.35, h: 1.35, sill: 0.95 },
    ],
    plan: { lamps: false },
  });
  b.sign(A.F, 'УЗЕЛ СВЯЗИ · ПОЧТА', 'street', 4, 3.5, 0.06, 5, 0.5);
  b.label('УЗЕЛ СВЯЗИ', 66, 26, 11);
  b.vault('window', new Frame(A.f.x, A.f.y + 0.12, A.f.z, A.f.yaw), -11.8, -2, H, 1.2, 0.95, 0.9);
  // Antennenmast auf dem Dach
  const M = A.f.sub(-6, 6.7, 0);
  b.tube(
    M,
    'metal',
    [
      [0, 0, 0],
      [0, 15, 0],
    ],
    0.09,
    6,
    [0.6, 0.6, 0.6],
  );
  for (const y of [7, 10, 13])
    b.tube(
      M,
      'metal',
      [
        [-1.6, y, 0],
        [1.6, y, 0],
      ],
      0.035,
      5,
      [0.6, 0.6, 0.6],
    );
  for (const s of [-1, 1])
    b.tube(
      M,
      'flat',
      [
        [0, 13, 0],
        [s * 7, 0.2, 3],
      ],
      0.012,
      3,
      [0.2, 0.2, 0.2],
    );
  b.landmarks.push({ x: 66, z: 20, name: 'СВЯЗЬ' });
  b.within(A.zone, () => {
    const g = A.f;
    for (const x of [-8, -2.6]) b.lamp(g, x, 2.8, 3, COLD, 9, 10, { group: 'strom' });
    b.lamp(g, 7, 2.8, 3, COLD, 5, 9, { group: 'flick' });
    b.lamp(g, 0, 2.8, -3.6, COLD, 5, 9, { group: 'strom' });
    // Gestellreihen und drei Empfaenger nebeneinander
    for (let i = 0; i < 3; i++) {
      const x = -9.4 + i * 3.2;
      b.box(g, 'mgreen', x, 1.05, 0.1, 1.5, 1.9, 0.7, { tint: [0.44, 0.5, 0.46] });
      for (let k = 0; k < 4; k++) b.box(g, 'metal', x - 0.5 + k * 0.33, 1.7, 0.47, 0.22, 0.16, 0.03, { tint: [0.2, 0.22, 0.22] });
      b.box(g, 'glow', x + 0.5, 1.86, 0.48, 0.06, 0.06, 0.02, { tint: [0.9, 0.5, 0.14] });
      b.solid(g, x, 0.1, 1.5, 0.7, 0, 2);
      b.use('freq' + i, g, x, 1.3, 0.56, 0);
    }
    shelfRow(b, g, -11, -4, 0.12, 6.2, Math.PI, 4, 'steel_frame_shelves_01');
    b.locker(g, 1.2, 0.12, 5.9, -H);
    // Schalterhalle mit Telefonzellen
    for (let i = 0; i < 3; i++) {
      b.box(g, 'woodD', 11.2, 1.1, 0.4 + i * 1.3, 0.7, 2.1, 0.06, { tint: [0.44, 0.32, 0.22] });
      b.box(g, 'metal', 11.5, 1.5, 1 + i * 1.3, 0.14, 0.3, 0.2, { tint: [0.1, 0.1, 0.1] });
    }
    b.solid(g, 11.2, 1.9, 0.7, 4, 0, 2.2, { see: true });
    b.box(g, 'woodD', 4, 0.6, 0.6, 3.4, 1, 0.6, { tint: [0.5, 0.36, 0.24] });
    b.solid(g, 4, 0.6, 3.4, 0.6, 0, 1.2, { see: true });
    b.locker(g, -11.2, 0.12, -5.6, H);
    b.locker(g, 11.2, 0.12, -2, -H);
    stock(b, g, 2, -5.6, 0);
    crates(b, g.sub(-3, 0.12, -5.6), 0, 0, 0.3);
  });
}
function east(b: WorldBuilder): void {
  // Wohnblock mit betretbaren Wohnungen zwischen Allee und Osthof
  block(b, 30, 46, -H, {
    len: 42,
    style: 'brezh',
    floors: 5,
    tint: [0.8, 0.82, 0.8],
    balcTint: [0.5, 0.58, 0.6],
    lit: 0,
    entries: [{ bay: 4, num: 1, dado: DADO.blue, name: 'пр. Ленина, 15', light: false }],
    label: 'пр. ЛЕНИНА, 15',
  });
  tower16(b, -94, -4, H, false);
  tower16(b, 88, 42, -H);
  // Hotel am Platz: Halle im Erdgeschoss, darueber sieben Geschosse
  const G = hall(b, 50, -14, -H, {
    w: 30,
    d: 14,
    h: 23,
    mat: 'panel',
    tint: [0.84, 0.84, 0.82],
    name: 'Гостиница «Полесье»',
    lit: 0,
    front: [
      { x: 0, y: 0.08, w: 2.2, h: 2.6, k: 'hole' },
      ...[-12, -8.4, -4.8, 4.8, 8.4, 12].map((x) => ({ x, y: 0.6, w: 3, h: 2.5, k: 'factory' as const })),
      ...[4.2, 7, 9.8, 12.6, 15.4, 18.2].flatMap((y) => row(9, 30, y, 2.2, 1.5, 'ribbon')),
    ],
    back: [{ x: 9, y: 0.08, w: 1.5, h: 2.2, k: 'hole' }, ...[4.2, 9.8, 15.4].flatMap((y) => row(7, 30, y, 2, 1.4, 'ribbon'))],
    rooms: [
      { x0: -6, x1: 14.6, z0: -0.5, z1: 6.6, h: 3.1, floor: 'terr', dado: DADO.ochre },
      { x0: -14.6, x1: -6.3, z0: -0.5, z1: 6.6, h: 2.9, floor: 'parq', dado: DADO.red },
      { x0: -14.6, x1: 14.6, z0: -6.6, z1: -0.8, h: 2.9, floor: 'lino', dado: DADO.green },
    ],
    gaps: [
      { x0: -1.1, x1: 1.1, z0: 6.6, z1: 7, h: 2.5 },
      { x0: -6.3, x1: -6, z0: 2, z1: 3.5, h: 2.2, door: 'wood' },
      { x0: 3, x1: 4.6, z0: -0.8, z1: -0.5, h: 2.3 },
      { x0: -11.5, x1: -10, z0: -0.8, z1: -0.5, h: 2.2, door: 'wood' },
      { x0: -9.75, x1: -8.25, z0: -7, z1: -6.6, h: 2.15, door: 'steel' },
    ],
    plan: { lamps: false },
  });
  b.sign(G.f.sub(0, 24.6, 6.4), 'ГОТЕЛЬ ПОЛIССЯ', 'neon', 0, 0, 0, 15, 1.5);
  for (const x of [-7, 0, 7])
    b.tube(
      G.f,
      'metal',
      [
        [x, 23, 6.2],
        [x, 25.6, 6.2],
      ],
      0.05,
      5,
      [0.4, 0.4, 0.4],
    );
  b.label('ГОСТИНИЦА', 50, -14, 11, H);
  b.landmarks.push({ x: 43, z: -14, name: 'ОТЕЛЬ' });
  b.within(G.zone, () => {
    const g = G.f;
    b.lamp(g, 4, 2.9, 3, COLD, 6, 11, { group: 'flick' });
    b.lamp(g, -10.5, 2.7, 3, AMBER, 6, 8);
    b.box(g, 'woodD', 8.6, 0.65, 0.6, 5, 1.1, 0.7, { tint: [0.4, 0.28, 0.18] });
    b.solid(g, 8.6, 0.6, 5, 0.7, 0, 1.3, { see: true });
    for (let i = 0; i < 20; i++)
      b.box(g, 'metal', 6.6 + (i % 10) * 0.42, 1.5 + Math.floor(i / 10) * 0.36, -0.44, 0.05, 0.14, 0.03, { tint: [0.7, 0.6, 0.3] });
    for (const [x, z] of [
      [-3.6, 5.4],
      [12.6, 5.4],
    ])
      b.prop('painted_wooden_bench', g, x, 0.12, z, Math.PI, { s: 1.1, box: [1.6, 0.6, 0.6] });
    desk(b, g, -11.6, 0.12, 4.8, Math.PI, true);
    b.use('quelle1', g, -11.9, 1.02, 4.6, Math.PI);
    shelfRow(b, g, -14, -10, 0.12, -0.1, 0, 2);
    b.locker(g, -14.2, 0.12, 2, H);
    b.locker(g, 14.2, 0.12, 2.2, -H);
    b.locker(g, 14.2, 0.12, -5, -H);
    for (let i = 0; i < 6; i++) b.box(g, 'woodD', -12 + i * 4.6, 1.1, -6.56, 0.95, 2.04, 0.05, { tint: [0.48, 0.34, 0.24] });
  });
  // Umspannwerk hinter Maschendraht, Tor im Westen offen
  substation(b, 88, -16, -H);
  fence(
    b,
    [
      [74, -30],
      [74, -18.4],
    ],
    'mesh',
    2.4,
  );
  fence(
    b,
    [
      [74, -13.6],
      [74, 0],
      [100, 0],
    ],
    'mesh',
    2.4,
  );
  fence(
    b,
    [
      [74, -30],
      [104, -30],
    ],
    'mesh',
    2.4,
  );
  const C = b.frame(81.6, -7.4, Math.PI);
  b.box(C, 'mgreen', 0, 1, 0, 1.5, 2, 0.7, { tint: [0.48, 0.52, 0.46] });
  b.sign(C, 'НЕ ВКЛЮЧАТЬ', 'board', 0, 1.7, 0.38, 0.8, 0.24);
  b.solid(C, 0, 0, 1.5, 0.7, 0, 2);
  b.use('trafo', C, 0, 1.2, 0.5, 0);
  b.label('ПОДСТАНЦИЯ', 88, -16, 10);
  const a = pylon(b, 100, -44, 0.6),
    c = pylon(b, 62, -66 + 62, 0.9, 24);
  void c;
  powerLine(b, a, new Frame(150, 0, -70, 0.6));
  powerLine(b, new Frame(88, -14, -18, 0.6), a);
  // Werkstatt mit Notstromdiesel
  const W = hall(b, 64, 54, -H, {
    w: 20,
    d: 15,
    h: 6,
    mat: 'brickR',
    tint: [0.66, 0.5, 0.44],
    roof: 'barrel',
    name: 'Автомастерская',
    lit: 0.1,
    front: [
      { x: 4, y: 0.05, w: 4, h: 3.8, k: 'hole' },
      { x: -4, y: 1.8, w: 4.6, h: 2.6, k: 'factory' },
    ],
    left: [{ x: 2, y: 0.08, w: 1.5, h: 2.2, k: 'hole' }],
    right: [{ x: -3, y: 1.8, w: 3.4, h: 2, k: 'factory' }],
    back: [{ x: -5, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }],
    rooms: [
      { x0: -3, x1: 9.6, z0: -7.1, z1: 7.1, h: 5.2, wall: 'brickR', floor: 'concF', tint: [0.58, 0.5, 0.46], dado: DADO.none },
      { x0: -9.6, x1: -3.3, z0: -7.1, z1: 7.1, h: 3, floor: 'concF', wall: 'sheet', tint: [0.56, 0.58, 0.56], dado: DADO.none },
    ],
    gaps: [
      { x0: 2, x1: 6, z0: 7.1, z1: 7.5, h: 3.7 },
      { x0: -3.3, x1: -3, z0: -2, z1: -0.4, h: 2.3, door: 'steel' },
      { x0: -10, x1: -9.6, z0: 1.25, z1: 2.75, h: 2.15, door: 'steel' },
      { x0: 4.35, x1: 5.65, z0: -7.5, z1: -7.1, h: 1.35, sill: 0.95 },
    ],
    plan: { lamps: false },
  });
  b.sign(W.F, 'АТП-31015 · МАСТЕРСКАЯ', 'street', 0, 4.9, 0.08, 7, 0.5);
  b.label('МАСТЕРСКАЯ', 64, 54, 10, H);
  b.vault('window', new Frame(W.f.x, W.f.y + 0.12, W.f.z, W.f.yaw), 5, -7.3, 0, 1.2, 0.95, 0.9);
  b.within(W.zone, () => {
    const g = W.f;
    b.lamp(g, 3, 4.6, 0, COLD, 6, 11, { group: 'flick' });
    b.lamp(g, -6.6, 2.7, 2, COLD, 7, 9, { group: 'strom' });
    truck(b, g.px(4, -2.6), g.pz(4, -2.6), g.yaw + H, [0.3, 0.38, 0.32]);
    // Dieselaggregat
    b.box(g, 'mgreen', -6.6, 0.72, -4.4, 2.8, 1.1, 1.2, { tint: [0.4, 0.46, 0.34] });
    b.rod(g.sub(-5.6, 1.9, -4.4, 0), 'rust', 0, 0, 0, 0.09, 0.09, 1.5, 8, [0.36, 0.28, 0.24]);
    b.box(g, 'metal', -7.5, 1.44, -4.4, 0.8, 0.36, 0.9, { tint: [0.3, 0.3, 0.3] });
    b.solid(g, -6.6, -4.4, 2.8, 1.2, 0, 1.5);
    b.use('diesel', g, -6.6, 1.25, -3.66, 0);
    b.prop('bench_vice_01', g, 8.8, 1, 4.4, -H, { s: 1.2 });
    b.box(g, 'woodD', 8.9, 0.55, 4, 0.9, 0.9, 3.4, { tint: [0.44, 0.34, 0.24] });
    b.solid(g, 8.9, 4, 0.9, 3.4, 0, 1.1, { see: true });
    for (let i = 0; i < 4; i++) b.prop('old_tyre', g, -1.4, 0.12 + i * 0.26, -6.2, i, { s: 1 });
    b.solid(g, -1.4, -6.2, 0.9, 0.9, 0, 1.1, { see: true });
    b.locker(g, -9.2, 0.12, 5.6, H);
    b.locker(g, 9.2, 0.12, -5.6, -H);
  });
  utility(b, b.frame(52, 68, 0), 0, 0);
  garages(b, 84, 62, -H, 4);
}
function west(b: WorldBuilder): void {
  tower16(b, -62, 24, H, true, [
    [2, 5, 0],
    [0, 11, 3],
  ]);
  // Kaufhaus am Platz
  const A = hall(b, -48, -8, H, {
    w: 32,
    d: 20,
    h: 7,
    mat: 'panel',
    tint: [0.8, 0.78, 0.72],
    name: 'Универсам',
    lit: 0,
    front: [
      { x: 4, y: 0.08, w: 2, h: 2.5, k: 'hole' },
      ...[-13, -8.6, -4.2, 9.4, 13.4].map((x) => ({ x, y: 0.5, w: 3.6, h: 3, k: 'factory' as const })),
    ],
    back: [{ x: -9, y: 0.08, w: 1.5, h: 2.2, k: 'hole' }],
    left: [{ x: 3, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }],
    rooms: [
      { x0: -15.6, x1: 15.6, z0: -3, z1: 9.6, h: 4.2, floor: 'tile', dado: DADO.none },
      { x0: -4, x1: 15.6, z0: -9.6, z1: -3.3, h: 3, floor: 'concF', dado: DADO.green },
    ],
    gaps: [
      { x0: 3, x1: 5, z0: 9.6, z1: 10, h: 2.45 },
      { x0: 0, x1: 1.6, z0: -3.3, z1: -3, h: 2.3 },
      { x0: 8.25, x1: 9.75, z0: -10, z1: -9.6, h: 2.15, door: 'steel' },
      { x0: -16, x1: -15.6, z0: 2.35, z1: 3.65, h: 1.35, sill: 0.95 },
    ],
    plan: { lamps: false },
  });
  b.sign(A.F, 'УНИВЕРСАМ', 'neon', 0, 5.4, 0.08, 9, 1);
  b.label('УНИВЕРСАМ', -48, -8, 11, -H);
  b.landmarks.push({ x: -37, z: -8, name: 'УНИВЕРСАМ' });
  b.vault('window', new Frame(A.f.x, A.f.y + 0.12, A.f.z, A.f.yaw), -15.8, 3, H, 1.2, 0.95, 0.9);
  b.within(A.zone, () => {
    const g = A.f;
    b.lamp(g, 3, 3.9, 5, COLD, 7, 12, { group: 'flick' });
    b.lamp(g, 6, 2.7, -6.4, AMBER, 5, 8);
    for (const x of [-11, -6.4, -1.8, 9.6])
      for (const z of [0.4, 4]) {
        b.prop('Shelf_01', g, x, 0.12, z, H, { s: 1.2, box: [1.4, 0.4, 1.8] });
        if (b.r() < 0.6) b.prop('russian_food_cans_01', g, x, 1.1, z, 0.4, { s: 1.2 });
      }
    for (let i = 0; i < 4; i++) {
      const q = g.sub(11.6 + (i % 2) * 1.2, 0.12, 7.6 - Math.floor(i / 2) * 1, i * 0.5);
      for (const y of [0.45, 0.85]) b.box(q, 'metal', 0, y, 0, 0.5, 0.02, 0.7, { tint: [0.6, 0.62, 0.62] });
      b.tube(
        q,
        'metal',
        [
          [-0.25, 0.1, -0.35],
          [-0.25, 0.9, -0.35],
          [0.25, 0.9, -0.35],
          [0.25, 0.1, -0.35],
        ],
        0.014,
        4,
        [0.6, 0.62, 0.62],
      );
      b.solid(q, 0, 0, 0.5, 0.7, 0, 0.9, { see: true });
    }
    b.box(g, 'woodD', 7.4, 0.55, 7.4, 2.4, 0.9, 0.6, { tint: [0.5, 0.38, 0.26] });
    b.prop('CashRegister_01', g, 7.8, 1, 7.4, 0, { s: 1 });
    b.solid(g, 7.4, 7.4, 2.4, 0.6, 0, 1.1, { see: true });
    b.locker(g, 15.2, 0.12, -1.6, -H);
    b.locker(g, -15.2, 0.12, 8, H);
    crates(b, g.sub(12, 0.12, -8), 0, 0, 0.3);
    b.locker(g, -3.6, 0.12, -8.4, H);
    shelfRow(b, g, 2, 7, 0.12, -9.2, 0, 3, 'steel_frame_shelves_01');
  });
  // Kindergarten
  const K = hall(b, -76, -20, 0.1, {
    w: 24,
    d: 13,
    h: 6.4,
    mat: 'plasterY',
    tint: [0.94, 0.84, 0.6],
    name: 'Детский сад «Чебурашка»',
    lit: 0.06,
    front: [
      { x: 4, y: 0.08, w: 1.7, h: 2.35, k: 'hole' },
      ...[-9, -5, -1, 9].map((x) => ({ x, y: 1, w: 2.2, h: 1.6, k: 'win3' as const })),
      ...row(6, 24, 4, 2, 1.4, 'win3'),
    ],
    back: [{ x: 8, y: 0.08, w: 1.5, h: 2.2, k: 'hole' }],
    rooms: [
      { x0: -11.6, x1: 1.8, z0: -6.1, z1: 6.1, h: 2.9, floor: 'parq', wall: 'tapD', dado: DADO.none },
      { x0: 2.1, x1: 11.6, z0: -0.4, z1: 6.1, h: 2.9, floor: 'lino', dado: DADO.blue },
      { x0: 2.1, x1: 11.6, z0: -6.1, z1: -0.7, h: 2.9, floor: 'lino', dado: DADO.green },
    ],
    gaps: [
      { x0: 3.15, x1: 4.85, z0: 6.1, z1: 6.5, h: 2.3 },
      { x0: 1.8, x1: 2.1, z0: 2, z1: 3.5, h: 2.2 },
      { x0: 7, x1: 8.5, z0: -0.7, z1: -0.4, h: 2.2, door: 'wood' },
      { x0: -8.75, x1: -7.25, z0: -6.5, z1: -6.1, h: 2.15, door: 'steel' },
      { x0: 1.8, x1: 2.1, z0: -4, z1: -2.5, h: 2.2, door: 'wood' },
    ],
  });
  b.sign(K.F, 'ДЕТСКИЙ САД № 9', 'shop', 4, 3.1, 0.06, 3.6, 0.44);
  b.label('ДЕТСКИЙ САД', -76, -20, 10);
  b.within(K.zone, () => {
    const g = K.f;
    // Kleine Betten in zwei Reihen, kleine Stuehle, ein Schaukelpferd
    for (let i = 0; i < 5; i++)
      for (const z of [-4.8, -2.4]) {
        b.box(g, 'woodD', -10.6 + i * 1.5, 0.3, z, 0.66, 0.08, 1.4, { tint: [0.7, 0.54, 0.34] });
        b.box(g, 'quilt', -10.6 + i * 1.5, 0.4, z + 0.1, 0.6, 0.12, 1.1);
        for (const s of [-1, 1]) b.box(g, 'woodD', -10.6 + i * 1.5, 0.42, z + s * 0.7, 0.66, 0.5, 0.05, { tint: [0.66, 0.5, 0.3] });
      }
    b.solid(g, -7.6, -3.6, 7, 3.9, 0, 0.7, { see: true });
    for (let i = 0; i < 6; i++) {
      const q = g.sub(-9 + (i % 3) * 1.1, 0.12, 3.4 + Math.floor(i / 3) * 1.3, i);
      b.box(q, 'woodD', 0, 0.28, 0, 0.28, 0.04, 0.28, { tint: [0.76, 0.56, 0.3] });
      b.box(q, 'woodD', 0, 0.46, -0.13, 0.28, 0.32, 0.03, { tint: [0.76, 0.56, 0.3] });
    }
    b.sign(g, 'МЫ ЖДЁМ МАМУ', 'paper', -5, 1.8, 6.05, 1.6, 0.9, Math.PI);
    leftBehind(b, g.px(-3.4, 1), g.pz(-3.4, 1), 0.4, 'puppe');
    leftBehind(b, g.px(-1, 4.6), g.pz(-1, 4.6), 2.4, 'puppe');
    b.use('alter', g, 0, 1.2, 2.4, 0);
    b.locker(g, -11.2, 0.12, 5.2, H);
    b.locker(g, 11.2, 0.12, -5.2, -H);
    for (let i = 0; i < 8; i++)
      b.box(g, 'woodD', 11.36, 0.7, 0.4 + i * 0.5, 0.4, 1.2, 0.46, {
        tint: [
          [0.7, 0.5, 0.3],
          [0.5, 0.62, 0.6],
        ][i % 2] as RGB,
      });
    b.solid(g, 11.36, 2.2, 0.4, 4.2, 0, 1.4, { see: true });
    table(b, g, 6.4, 0.12, -4, 0.1);
  });
  playground(b, -58, -38, 0.5);
  block(b, -88, -62, 0.3, {
    len: 34,
    style: 'brezh',
    floors: 5,
    tint: [0.78, 0.76, 0.7],
    lit: 0,
    entries: [{ bay: 4, num: 1, stair: false, light: false }],
  });
}
function depot(b: WorldBuilder): void {
  // Buskolonne: In dieser Reihe standen sie im April, acht sind geblieben
  for (let i = 0; i < 6; i++)
    bus(b, -62 - i * 5.4, 93 + (i % 2) * 0.6, H + 0.05 * (i % 3), i % 3 ? [0.78, 0.66, 0.26] : [0.72, 0.74, 0.72]);
  const E = exitGate(b, -98, 84, H, { title: 'ЭВАКУАЦИЯ', mat: 'concrete', tint: [0.66, 0.66, 0.62], star: false, w: 5 });
  void E;
  fence(
    b,
    [
      [-98, 88],
      [-98, 107],
    ],
    'mesh',
    2.6,
  );
  fence(
    b,
    [
      [-98, 80],
      [-98, 68],
      [-99.4, 68],
    ],
    'mesh',
    2.6,
  );
  // Ausfahrt der Kolonne nach Norden: im Spiel geschlossen, in der Abfahrt offen
  b.solid(b.frame(-103.1, 68, 0, b.baseH(-103.1, 68)), 0, 0, 7.4, 0.2, 0, 2.6, { see: true });
  const K = b.frame(-88, 82.6, 2.4);
  b.box(K, 'mpaint', 0, 1.25, 0, 2.4, 2.5, 1.8, { tint: [0.44, 0.48, 0.42] });
  b.box(K, 'sheet', 0, 2.6, 0, 2.8, 0.16, 2.2, { tint: [0.5, 0.5, 0.5] });
  b.box(K, 'winDark', 0, 1.6, 0.92, 1.2, 0.8, 0.04, { uv: 3, skip: 'kb' });
  b.box(K, 'metal', 0, 1.12, 1.06, 0.5, 0.3, 0.26, { tint: [0.2, 0.24, 0.2] });
  b.solid(K, 0, 0, 2.4, 1.8, 0, 2.6);
  b.use('ruf', K, 0, 1.3, 1.24, 0);
  b.sign(K, 'ДИСПЕТЧЕР', 'plate', 0, 2.24, 0.93, 1.2, 0.24);
  b.label('АВТОКОЛОННА', -76, 98, 10);
  busStop(b, -60, 80.6, Math.PI, 'АВТОСТАНЦИЯ', { mosaic: true, tint: [0.7, 0.74, 0.74] });
}
function station(b: WorldBuilder): void {
  rails(b, [
    [24, 98],
    [112, 98],
  ]);
  rails(b, [
    [30, 103.4],
    [112, 103.4],
  ]);
  rails(b, [
    [50, 103.4],
    [62, 98],
  ]);
  const P = b.frame(66, 92.6, 0);
  b.box(P, 'concrete', 0, 0.2, 2.2, 44, 0.4, 2.6, { tint: [0.6, 0.6, 0.58] });
  b.walk(P, 0, 2.2, 44, 2.6, 0.4, 0.4, 'concrete');
  for (const s of [-1, 1]) b.walk(P, s * 23, 2.2, 2, 2.6, 0.2, 0.2, 'concrete');
  // Abgestellte Gueterwagen
  for (const [x, t] of [
    [36, [0.42, 0.24, 0.18]],
    [74, [0.34, 0.36, 0.3]],
  ] as [number, RGB][]) {
    const g = b.frame(x, 103.4, 0);
    b.box(g, 'mpaint', 0, 2.3, 0, 12.6, 2.9, 2.8, { tint: t });
    b.box(g, 'sheet', 0, 3.85, 0, 12.8, 0.24, 2.9, { tint: [0.4, 0.4, 0.4] });
    b.box(g, 'woodD', 0, 2.2, -1.44, 2.4, 2.4, 0.08, { tint: [0.3, 0.24, 0.2] });
    b.box(g, 'metal', 0, 0.72, 0, 12, 0.3, 1.8, { tint: [0.18, 0.18, 0.18] });
    for (const q of [-4.6, -3, 3, 4.6])
      for (const s of [-1, 1]) b.disc(g.sub(q, 0.46, s * 0.8, 0), 'metal', 0, 0, 0, 0.44, 0.12, 14, [0.24, 0.22, 0.2]);
    b.solid(g, 0, 0, 12.6, 2.8, 0, 4);
  }
  const A = hall(b, 62, 86.6, Math.PI, {
    w: 13,
    d: 7.4,
    h: 3.9,
    mat: 'brickR',
    tint: [0.7, 0.52, 0.44],
    roof: 'gable',
    name: 'Станция Янов',
    lit: 0.1,
    front: [
      { x: -3, y: 0.08, w: 1.5, h: 2.25, k: 'hole' },
      { x: 1, y: 1.1, w: 1.6, h: 1.5, k: 'win3' },
      { x: 4.4, y: 1.1, w: 1.6, h: 1.5, k: 'win3' },
    ],
    back: [
      { x: 3, y: 0.08, w: 1.5, h: 2.25, k: 'hole' },
      { x: -2, y: 1.1, w: 1.6, h: 1.5, k: 'win3' },
    ],
    rooms: [
      { x0: -6.1, x1: 0.4, z0: -3.4, z1: 3.4, h: 3, floor: 'woodF', dado: DADO.ochre },
      { x0: 0.7, x1: 6.1, z0: -3.4, z1: 3.4, h: 3, floor: 'woodF', dado: DADO.green },
    ],
    gaps: [
      { x0: -3.75, x1: -2.25, z0: 3.4, z1: 3.7, h: 2.2 },
      { x0: -3.75, x1: -2.25, z0: -3.7, z1: -3.4, h: 2.2, door: 'wood' },
      { x0: 0.4, x1: 0.7, z0: 0.4, z1: 1.9, h: 2.2, door: 'wood' },
    ],
  });
  b.sign(A.B, 'ЯНОВ', 'street', 0, 3.3, 0.06, 2.6, 0.5);
  b.label('СТ. ЯНОВ', 62, 86.6, 10);
  b.landmarks.push({ x: 62, z: 90, name: 'ЯНОВ' });
  b.within(A.zone, () => {
    const g = A.f;
    b.lamp(g, -3, 2.8, 0, COLD, 5, 8, { group: 'flick' });
    b.lamp(g, 3.4, 2.8, 0, AMBER, 6, 8);
    desk(b, g, 4.4, 0.12, 2.2, Math.PI, true);
    b.use('quelle0', g, 4.1, 1.02, 2, Math.PI);
    b.locker(g, 5.7, 0.12, -2.4, -H);
    b.prop('painted_wooden_bench', g, -5.2, 0.12, -1, H, { s: 1.1, box: [0.6, 1.6, 0.6] });
    b.locker(g, -5.7, 0.12, 2.6, H);
    notice(b, g, 0.38, 1.8, -1.6, -H, 1.4, 1, 'РАСПИСАНИЕ ПОЕЗДОВ');
  });
  // Weichenhebel
  const L = b.frame(48, 95.6, Math.PI);
  b.box(L, 'concrete', 0, 0.12, 0, 1, 0.24, 0.8, { tint: [0.56, 0.56, 0.54] });
  b.box(L, 'rust', 0, 0.5, -0.1, 0.4, 0.6, 0.4, { tint: [0.4, 0.3, 0.24] });
  b.tube(
    L,
    'metal',
    [
      [0.1, 0.7, 0],
      [0.34, 1.5, 0.1],
    ],
    0.03,
    6,
    [0.5, 0.5, 0.5],
  );
  b.disc(L.sub(0.34, 1.52, 0.1, 0), 'enamel', 0, 0, 0, 0.16, 0.05, 12, [0.72, 0.16, 0.1]);
  b.solid(L, 0, 0, 1, 0.8, 0, 1, { see: true });
  b.use('weiche', L, 0.2, 1.15, 0.5, 0);
  exitGate(b, 92, 92, -H, { title: 'ПУТЬ 1', mat: 'brickR', tint: [0.64, 0.5, 0.44], way: 1, star: false, w: 4.6 });
  fence(
    b,
    [
      [92, 88],
      [92, 82],
      [107, 82],
    ],
    'mesh',
    2.6,
  );
  fence(
    b,
    [
      [92, 95.6],
      [92, 96.6],
    ],
    'mesh',
    2.6,
  );
  fence(
    b,
    [
      [92, 99.6],
      [92, 107],
    ],
    'mesh',
    2.6,
  );
  const G = b.frame(92, 98.1, H);
  for (let i = 0; i < 7; i++) b.box(G, 'metal', -1.4 + i * 0.46, 1.2, 0, 0.04, 2.3, 0.04, { tint: [0.34, 0.34, 0.34] });
  for (const y of [0.3, 1.3, 2.3]) b.box(G, 'metal', 0, y, 0, 3, 0.06, 0.05, { tint: [0.34, 0.34, 0.34] });
  b.solid(G, 0, 0, 3.1, 0.2, 0, 2.6, { see: true });
}
function lost(b: WorldBuilder): void {
  // Abgestellte Loeschzuege in der Mitte der Allee: die am staerksten belastete Stelle
  for (const [x, z, y] of [
    [-3, 50, 1.4],
    [4.4, 42, 1.75],
    [-4.2, 38, 1.1],
  ])
    truck(b, x, z, y, [0.5, 0.12, 0.09]);
  for (const q of SPOTS) {
    // Schilder und Leine am Rand jeder belasteten Stelle
    const n = q.p > 0.75 ? 7 : 4;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + 0.4,
        r = q.r * 0.86,
        x = q.x + Math.cos(a) * r,
        z = q.z + Math.sin(a) * r;
      if (Math.abs(x) > 104 || Math.abs(z) > 104) continue;
      warnSign(b, x, z, Math.PI / 2 - a, q.p > 0.75 && i % 3 === 0);
    }
  }
  tape(b, [
    [-9.4, 62.4],
    [-4, 62],
    [2, 62.6],
    [9, 62],
  ]);
  tape(b, [
    [-9.4, 27.4],
    [-3, 27],
    [3.4, 27.6],
  ]);
  tape(b, [
    [-36, -72],
    [-30, -68.6],
    [-22, -68.4],
  ]);
  car(b, -19, 79.6, 0.1, [0.62, 0.6, 0.52]);
  car(b, 20, 70.4, Math.PI, [0.5, 0.2, 0.16]);
  car(b, 52, 9.6, 0.1, [0.3, 0.42, 0.5]);
  car(b, -30, 17, 0.06, [0.72, 0.7, 0.62]);
  truck(b, -52, 17.4, 0.1, [0.32, 0.36, 0.28]);
  bus(b, 40, 17.2, 0.03, [0.74, 0.62, 0.24]);
  for (const [x, z, y, w] of [
    [-16.4, 46, 0.4, 'koffer'],
    [-15, 30, 1.2, 'wagen'],
    [17, 60, 2, 'koffer'],
    [-45.6, 50, 0.9, 'rad'],
    [47.6, 44, 0.3, 'rad'],
    [-20, 4, 0.5, 'puppe'],
    [10, -20, 1.9, 'koffer'],
    [-33, -46, 0.4, 'wagen'],
    [-74, 64, 0.8, 'rad'],
    [60, 9, 2.4, 'puppe'],
    [-68, 79, 1.1, 'koffer'],
    [56, 91, 0.3, 'koffer'],
  ] as [number, number, number, 'koffer' | 'puppe' | 'wagen' | 'rad'][])
    leftBehind(b, x, z, y, w);
  board(b, 16.4, 20, 0.6, 'ВНИМАНИЕ! ВНИМАНИЕ!', 2.4);
  board(b, -26, 3, H + 0.2, 'ОБЪЯВЛЕНИЕ ОБ ЭВАКУАЦИИ', 2.6);
}
function edges(b: WorldBuilder): void {
  for (let z = 22; z < 90; z += 17) for (const s of [-1, 1]) deadLamp(b, s * 11, z, s > 0 ? -H : H);
  for (let x = -96; x < 100; x += 24) deadLamp(b, x, 18.6, Math.PI);
  for (let x = -90; x < 90; x += 26) if (Math.abs(x) > 16) deadLamp(b, x, 80, Math.PI);
  for (const [x, z] of [
    [-24, -2],
    [24, -2],
    [-24, -26],
    [24, -28],
  ])
    deadLamp(b, x, z, 0.4);
  // Pappeln auf dem Mittelstreifen, Kiefern am Rand; das Laub liegt noch auf den Wegen
  for (let z = 24; z < 86; z += 9) if (Math.abs(z - 45) > 9) tree(b, 0, z, 8 + b.r() * 2, true);
  for (const [x, z] of [
    [-44, 44],
    [-50, 20],
    [-96, 46],
    [-92, 26],
    [-58, 66],
    [40, 60],
    [50, 50],
    [54, 34],
    [42, 24],
    [78, 34],
    [-90, -6],
    [-60, -46],
    [-38, -44],
    [38, -46],
    [44, -66],
    [-4, -74],
    [-60, -66],
    [-64, -84],
    [28, -94],
    [-10, -96],
    [-44, -92],
    [18, 92],
    [30, 88],
    [42, 82],
    [-34, 92],
    [-46, 86],
    [84, 80],
    [98, 60],
    [98, 20],
    [60, -28],
    [90, -62],
  ] as [number, number][])
    (b.r() < 0.35 ? spruce : tree)(b, x, z, 7 + b.r() * 4, b.r() < 0.6);
  for (let i = 0; i < 46; i++) {
    const x = (b.r() - 0.5) * 190,
      z = (b.r() - 0.5) * 190;
    leaves(b, x, z, 0.7 + b.r() * 1.5);
  }
  for (const [a, c] of [
    [
      [-107, 107],
      [-107, 17.4],
    ],
    [
      [-107, 8.6],
      [-107, -107],
    ],
    [
      [-107, -107],
      [107, -107],
    ],
    [
      [107, -107],
      [107, 8.6],
    ],
    [
      [107, 17.4],
      [107, 107],
    ],
    [
      [-107, 107],
      [-9.6, 107],
    ],
    [
      [9.6, 107],
      [107, 107],
    ],
  ] as [[number, number], [number, number]][])
    perimeter(b, [a, c], 'mesh', 2.8);
  for (const [x, z, y] of [
    [-105, 13, H],
    [105, 13, -H],
    [0, 106, Math.PI],
  ] as const) {
    const f = b.frame(x, z, y);
    for (let i = 0; i < 4; i++) {
      b.box(f, 'concrete', (i - 1.5) * (x ? 2.3 : 4.8), 0.5, 0, x ? 2.1 : 4.4, 1, 0.9, { tint: [0.62, 0.62, 0.6] });
      b.solid(f, (i - 1.5) * (x ? 2.3 : 4.8), 0, x ? 2.3 : 4.8, 0.9, 0, 2.6, { see: true });
    }
    b.sign(f, 'ЗОНА · ПРОЕЗД ЗАКРЫТ', 'board', 0, 1.9, 0.2, 3, 0.8);
    for (const s of [-1, 1]) b.rod(f, 'metal', s * 1.4, 1.2, 0.1, 0.04, 0.04, 2.4, 6, [0.4, 0.4, 0.4]);
  }
}
