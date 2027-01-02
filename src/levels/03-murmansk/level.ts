import type { LevelDef } from '../types';
import { gangway, hornLight } from '../../world/kit-devices';
import { night } from './night';
import { at } from '../types';
import {
  bench,
  board,
  bus,
  busStop,
  car,
  crane,
  crates,
  fence,
  flagpole,
  monument,
  mosaicWall,
  mound,
  phoneBooth,
  ship,
  streetBanner,
  trash,
  tree,
  truck,
  COOL,
  WHITEL,
  AMBER,
  wallBanner,
} from '../../world/kit-props';
import { block, hall, portico, row } from '../../world/kit-building';
import { DADO, innerWindow, notice, radiator, stairPoster } from '../../world/kit-interior';
import { closedRoad, coats, desk, farBlock, gapAt, lampRow, lamps, perimeter, shelfRow, table, terminal, terrace, water } from '../common';
import { smooth } from '../../engine/math';
import { quarter } from './quarter';

const T0 = 0,
  T1 = 4.6,
  T2 = 9.4;
/** Drei Terrassen: Hafen (0 m), Mitte (4,6 m), Oberstadt (9,4 m). Rampenstrassen im Westen und Osten. */
const base = (x: number, z: number): number => {
  const up =
    z > 34.6
      ? T2
      : z > 33.3
        ? T1 + (T2 - T1) * smooth(33.3, 34.6, z)
        : z > -7.4
          ? T1
          : z > -8.7
            ? T0 + (T1 - T0) * smooth(-8.7, -7.4, z)
            : T0;
  const w = smooth(-60.5, -62.5, x) * smooth(-83, -81, x),
    e = smooth(58.5, 60.5, x) * smooth(81, 79, x);
  const rw = z > 58 ? T2 : z > 10 ? T1 + ((T2 - T1) * (z - 10)) / 48 : up,
    re = z > 28 ? up : z > -34 ? T0 + (T1 - T0) * Math.min(1, (z + 34) / 48) : T0;
  return up + (rw - up) * w * (z > 10 ? 1 : 0) + (re - up) * e * (z < 28 ? 1 : 0) + (z < -61 ? -3 * smooth(-61, -63, z) : 0);
};
export const level: LevelDef = {
  num: 3,
  id: 'l03',
  slug: '03-murmansk',
  seed: 19760303,
  date: '19. I. 1977 · 23:12',
  city: { de: 'Murmansk', en: 'Murmansk', ru: 'Мурманск' },
  title: { de: 'Das Hafenlicht', en: 'The Harbour Light', ru: 'Портовый огонь' },
  mechanicText: {
    de: 'Vor dem Horn blinkt ein Hafenlicht. Solange es tönt, hört er dich kaum.',
    en: 'A harbour light blinks before the horn. While it sounds he can barely hear you.',
    ru: 'Перед гудком мигает портовый огонь. Пока гудит, он почти не слышит тебя.',
  },
  intro: {
    de: 'Der Leuchtturm antwortete. Es war nicht unsere Stimme.',
    en: 'The lighthouse answered. It was not our voice.',
    ru: 'Маяк ответил. Это был не наш голос.',
  },
  outro: {
    de: 'Das Schiff hatte keinen Namen am Bug. Nur eine frische, leere Stelle.',
    en: 'The ship had no name on its bow. Only a fresh, empty patch.',
    ru: 'На носу корабля не было имени. Только свежее пустое место.',
  },
  exitText: {
    de: 'Hinunter zur Hafenpassage im Nordosten!',
    en: 'Down to the harbour passage in the north-east!',
    ru: 'Вниз, к портовому проходу на северо-востоке!',
  },
  env: {
    fog: [0.058, 0.078, 0.088],
    fogDensity: 0.0235,
    skyTop: [0.012, 0.02, 0.026],
    skyLow: [0.078, 0.105, 0.118],
    hemiSky: [0.32, 0.46, 0.55],
    hemiGround: [0.17, 0.21, 0.24],
    hemi: 0.56,
    moon: [0.5, 0.68, 0.8],
    moonInt: 0.32,
    moonDir: [0.3, 0.8, -0.35],
    weather: 'mist',
    precip: 0.8,
    wind: [1.4, 0.8],
    wet: 0.45,
    snowCover: 0.55,
    groundTex: 'snow_03',
    roadTex: 'asphalt_02',
    paveTex: 'concrete_pavers',
    pathTex: 'gravel_floor',
    sat: 0.84,
    tint: [0.92, 1.02, 1.06],
    gain: 1.04,
    ambience: 'amb_sea',
    amb2: 'amb_snow',
    echo: 0.35,
    vis: 33,
  },
  civil: 0.7,
  dress: {
    news: 1,
    mail: 2,
    speakers: 2,
    props: [
      ['Barrel_01', 3, [0.6, 0.6, 0.9]],
      ['old_military_crate', 2, [1.0, 0.6, 0.6]],
    ],
  },
  terrain: { half: 95, base, drift: 0.3, berm: 0.2, ground: 'snow', pathSurf: 'stone', roadSurf: 'wet' },
  night,
  build(b) {
    b.path('road', 7, [-99, 46], [-20, 44], [40, 45], [99, 48]);
    b.path('road', 7, [-71.5, 58], [-71.5, 10], [-70, 2]);
    b.path('road', 6.5, [-99, 2], [-40, 0], [20, 4], [69, 14]);
    b.path('road', 7, [69.5, 22], [69.5, -34], [60, -44]);
    b.path('road', 8, [-92, -48], [-20, -46], [60, -46], [92, -48]);
    b.path('path', 2.4, [-20, 46], [-18, 58]);
    b.path('path', 2.6, [-6, 40], [-6, 26], [-8, 6]);
    b.path('path', 2.4, [44, 40], [44, 24], [36, 12], [28, 6]);
    b.path('path', 2.4, [8, 0], [8, -18], [8, -44]);
    b.path('path', 2.2, [-48, 0], [-48, -20], [-52, -44]);
    b.plaza('pave', [-44, 8], [-16, 6], [-16, 28], [-44, 28]);
    terrace(b, 33.3, -60.6, 95, T1, T2, [
      { x: -6, w: 3.4 },
      { x: 44, w: 3 },
    ]);
    terrace(b, 33.3, -95, -83.4, T1, T2, []);
    terrace(b, -8.7, -95, 58.6, T0, T1, [
      { x: 8, w: 4 },
      { x: -48, w: 2.8 },
    ]);
    terrace(b, -8.7, 81.4, 95, T0, T1, []);
    for (const [x, z0, z1] of [
      [-60.7, 33.3, 14],
      [-83.3, 33.3, 14],
      [58.7, -8.7, 12],
      [81.2, -8.7, 12],
    ] as const) {
      fence(
        b,
        [
          [x, z0],
          [x, z1],
        ],
        'iron',
        1.05,
      );
    }
    fence(
      b,
      [
        [-83.3, 57],
        [-83.3, 34],
      ],
      'iron',
      1.05,
    );
    fence(
      b,
      [
        [-60.7, 57],
        [-60.7, 34],
      ],
      'iron',
      1.05,
    );
    fence(
      b,
      [
        [58.7, -9],
        [58.7, -32],
      ],
      'iron',
      1.05,
    );
    fence(
      b,
      [
        [81.2, -9],
        [81.2, -32],
      ],
      'iron',
      1.05,
    );
    // Oberstadt
    const A = block(b, -20, 66, Math.PI, {
      len: 48,
      style: 'brickW',
      tint: [0.74, 0.8, 0.84],
      balcTint: [0.3, 0.46, 0.56],
      lit: 0.24,
      entries: [
        { bay: 7, num: 1, stair: false },
        { bay: 11, num: 2, stair: false },
      ],
      label: 'ул. Полярные Зори, 8',
    });
    const p1 = A.doors.get(1)!;
    b.poster(1, p1, 1.62, 1.62, 0.02, 0, 'Wohnblockportal');
    b.spawn = { x: -7.6, y: T2 + 0.3, z: 38.4, yaw: 0.12 };
    b.locker(A.front(9, 0.36), 0, 0, 0);
    const D = block(b, 52, 67, Math.PI - 0.05, {
      len: 42,
      style: 'panel',
      tint: [0.72, 0.8, 0.86],
      balcTint: [0.62, 0.5, 0.36],
      lit: 0.18,
      entries: [
        { bay: 3, num: 1, stair: false },
        { bay: 9, num: 2, dado: DADO.blue, name: 'Hanghaus, Aufgang 2' },
      ],
      label: 'Дом 14',
    });
    stairPoster(b, D.doors.get(2)!, D.zones.get(2)!, 5, 1, 'Blockflur am Hang');
    block(b, -88, 74, Math.PI / 2, {
      len: 26,
      style: 'brickR',
      tint: [0.7, 0.66, 0.64],
      lit: 0.1,
      entries: [{ bay: 3, num: 1, stair: false }],
    });
    const bs = busStop(b, 22, 39.5, 0.0 + Math.PI, 'ПОРТ', { modern: true, tint: [0.62, 0.72, 0.74] });
    void bs;
    const bd = board(b, 28.6, 39.8, Math.PI, 'РАСПИСАНИЕ', 1.9);
    b.poster(2, bd, 0, 1.52, 0.01, 0, 'Haltestellentafel');
    bus(b, 6, 47.5, 0.03, [0.2, 0.4, 0.56], false);
    car(b, -40, 48.4, 0.0, [0.42, 0.44, 0.4], true);
    for (const [x, z] of [
      [-46, 56],
      [10, 56],
      [20, 60],
      [26, 76],
      [-2, 80],
    ])
      tree(b, x, z, 6 + b.r() * 2);
    bench(b, -14, 37, 0);
    bench(b, 6, 37, 0);
    phoneBooth(b, b.frame(-28, 38, Math.PI), 0, 0);
    trash(b, b.frame(0, 60, 0), 0, 0);
    // Mitte: Gedenkplatz, Seefahrerklub
    const m = b.frame(-30, 18, 0);
    b.flatten(m, 0, 0, 7, 7, 2);
    monument(b, m, 'sailor', { h: 2.2, s: 2.0, text: 'МОРЯКАМ СЕВЕРА' });
    b.landmarks.push({ x: -30, z: 18, name: 'МОРЯК' });
    for (const s of [-1, 1]) b.prop('lifebuoy', b.frame(-30 + s * 5.5, 18, 0), 0, 0.5, 0, 0, { s: 1 });
    const wl = b.frame(-44.4, 18, Math.PI / 2);
    b.box(wl, 'graniteW', 0, 1.0, 0, 11, 2.0, 0.5, { tint: [0.58, 0.6, 0.62] });
    b.box(wl, 'granite', 0, 2.05, 0, 11.3, 0.12, 0.7, { tint: [0.7, 0.7, 0.72] });
    b.solid(wl, 0, 0, 11, 0.5, 0, 2);
    b.sign(wl, 'НИКТО НЕ ЗАБЫТ', 'gold', -2.2, 1.45, 0.262, 5, 0.5);
    b.sign(wl, '1941 – 1945', 'gold', -2.2, 0.85, 0.262, 2.6, 0.4);
    b.poster(3, wl, 3.6, 1.22, 0.262, 0, 'Mauer des Gedenkplatzes');
    b.mapRect('building', wl, 0, 0, 11, 0.6);
    fence(
      b,
      [
        [-16.5, 28.4],
        [-16.5, 15],
      ],
      'iron',
      1.1,
    );
    const K = hall(b, 24, 20, Math.PI + 0.04, {
      w: 26,
      d: 13,
      h: 8,
      mat: 'plasterB',
      tint: [0.8, 0.9, 0.92],
      name: 'Дом моряков',
      kind: 'culture',
      lit: 0.35,
      ped: true,
      front: [
        ...row(7, 26, 1.1, 1.5, 2.1, 'win3', { skip: [3] }),
        { x: 0, y: 0.58, w: 2.0, h: 2.5, k: 'hole' },
        ...row(7, 26, 4.8, 1.5, 2, 'win3'),
      ],
      back: [...row(6, 26, 1.1, 1.4, 1.8, 'win3', { skip: [4] }), ...row(6, 26, 4.8, 1.4, 1.8, 'win3')],
      left: row(2, 13, 1.1, 1.4, 1.8, 'win3'),
      right: row(2, 13, 1.1, 1.4, 1.8, 'win3'),
      rooms: [
        { x0: -6, x1: 6, z0: -4, z1: 6.2, h: 4, floor: 'terr', dado: DADO.blue },
        { x0: -12.6, x1: -6.35, z0: -4, z1: 6.2, h: 3.2, floor: 'woodF', dado: DADO.ochre },
      ],
      gaps: [
        { x0: -1, x1: 1, z0: 6.2, z1: 6.5, h: 2.5, door: 'glass', double: true },
        { x0: -6.35, x1: -6, z0: 0, z1: 1.5, h: 2.15, door: 'wood' },
      ],
      plan: { y: 0.6 },
    });
    portico(b, K.F, 9, 0.6, 3.6, 4, 2.6, { title: 'ДОМ МОРЯКОВ', tint: [0.86, 0.94, 0.96] });
    b.label('ДОМ МОРЯКОВ', 24, 20, 12);
    b.poster(6, K.F, 7.42, 1.65, 0.02, 0, 'Neben dem Haus der Seeleute');
    b.within(K.zone, () => {
      const g = K.f;
      b.sign(g, 'sea', 'mosaic', 0, 2.75, -3.97, 7.5, 3);
      b.prop('painted_wooden_bench', g, 4.8, 0.6, -2.2, -0.4, { s: 1.1, box: [1.6, 0.6, 0.9] });
      b.locker(g, 5.64, 0.6, 3.4, -Math.PI / 2);
      shelfRow(b, g, -12.2, -7, 0.6, -3.6, 0, 4);
      table(b, g, -9.5, 0.6, 2.5, 0.4);
      b.prop('vintage_radio_transceiver', g, -9.5, 1.36, 2.5, 0.6, { s: 0.7 });
      notice(b, g, -5.98, 2.4, 4, Math.PI / 2, 1.8, 1.2, 'СПИСОК СУДОВ');
      innerWindow(b, g, -9.5, 2.4, 6.2, Math.PI, 2, 1.7);
    });
    for (const x of [-8, 8]) b.lamp(K.F, x, 0.8, 3.6, [0.8, 0.92, 1], 14, 12, { kind: 'accent' });
    // Hafen
    const S = hall(b, -50, -34, 0.05, {
      w: 22,
      d: 11,
      h: 5,
      mat: 'corr',
      tint: [0.42, 0.5, 0.52],
      roof: 'barrel',
      name: 'Портовый склад № 2',
      lit: 0.5,
      plinth: 0.5,
      front: [
        { x: 5, y: 0.05, w: 3.4, h: 3.3, k: 'hole' },
        { x: -7, y: 1.2, w: 3, h: 1.4, k: 'win3', lit: true },
      ],
      back: [{ x: -6, y: 0.08, w: 1.5, h: 2.2, k: 'hole' }],
      right: [{ x: 0, y: 1.6, w: 4, h: 1.4, k: 'factory' }],
      rooms: [
        { x0: -2.4, x1: 10.6, z0: -5.2, z1: 5.2, h: 4.4, wall: 'sheet', floor: 'concF', tint: [0.55, 0.6, 0.6], dado: DADO.none },
        { x0: -10.6, x1: -2.75, z0: -5.2, z1: 5.2, h: 2.9, floor: 'woodF', dado: DADO.green },
      ],
      gaps: [
        { x0: 3.3, x1: 6.7, z0: 5.2, z1: 5.5, h: 3.3 },
        { x0: -2.75, x1: -2.4, z0: 0.6, z1: 2.1, h: 2.15, door: 'wood' },
        { x0: -6.75, x1: -5.25, z0: -5.5, z1: -5.2, h: 2.15, door: 'steel' },
      ],
    });
    b.sign(S.F, 'СКЛАД № 2', 'neon', 0, 4.35, 0.08, 4.6, 0.7);
    b.lamp(S.F, 5, 3.7, 1.2, COOL, 12, 12);
    b.within(S.zone, () => {
      const g = S.f;
      b.poster(4, g, -8, 1.6, -5.17, 0, 'Schuppenbüro');
      desk(b, g, -5, 0.12, 3.6, Math.PI, true);
      b.locker(g, -10.2, 0.12, -1, Math.PI / 2);
      stock(g);
      crates(b, g.sub(8, 0.12, -3.4), 0, 0, 0.2);
      crates(b, g.sub(1.2, 0.12, -3.8), 0, 0, 1.4);
      crates(b, g.sub(8.4, 0.12, 2.6), 0, 0, 2.2);
      b.prop('lifebuoy', g, 10.55, 2, 0, -Math.PI / 2, { s: 1 });
      b.locker(g, -1.98, 0.12, -3, Math.PI / 2);
      coats(b, g, -10.6, 0.12, 2.8, Math.PI / 2, 5);
    });
    function stock(g: typeof S.f): void {
      b.prop('steel_frame_shelves_01', g, -10.2, 0.12, -3.6, Math.PI / 2, { s: 1, box: [1, 0.5, 1.8] });
    }
    const C = hall(b, 26, -28, Math.PI + 0.02, {
      w: 18,
      d: 9,
      h: 4,
      mat: 'brickR',
      tint: [0.7, 0.66, 0.66],
      roof: 'gable',
      name: 'Портовая столовая',
      lit: 0.8,
      front: [
        { x: -4.6, y: 0.9, w: 5.6, h: 1.8, k: 'shop', lit: true },
        { x: 1.6, y: 0.08, w: 1.6, h: 2.2, k: 'hole' },
        { x: 6, y: 1.2, w: 2, h: 1.4, k: 'win3' },
      ],
      back: [
        { x: 5.5, y: 0.08, w: 1.5, h: 2.2, k: 'hole' },
        { x: -3, y: 1.3, w: 1.6, h: 1.3, k: 'win3' },
      ],
      left: [{ x: 0, y: 1.3, w: 1.6, h: 1.3, k: 'win3' }],
      rooms: [{ x0: -8.6, x1: 8.6, z0: -4.1, z1: 4.2, h: 3, floor: 'tile', dado: DADO.blue }],
      gaps: [
        { x0: 0.8, x1: 2.4, z0: 4.2, z1: 4.5, h: 2.15, door: 'glass', double: true },
        { x0: 4.8, x1: 6.2, z0: -4.5, z1: -4.1, h: 2.15, door: 'wood' },
      ],
    });
    b.sign(C.F, 'СТОЛОВАЯ «ЯКОРЬ»', 'neon', -3.6, 3.4, 0.06, 6.6, 0.66);
    b.within(C.zone, () => {
      const g = C.f;
      b.poster(8, g, -8.57, 1.6, 1.4, Math.PI / 2, 'Hafenkantine');
      for (const [x, z] of [
        [-6.2, 2.4],
        [-3, 2.6],
        [-6, -0.4],
        [-2.8, -0.2],
      ])
        table(b, g, x, 0.12, z, b.r() * 0.2);
      b.box(g, 'enamel', -4, 0.6, -2.7, 7, 0.96, 0.65, { tint: [0.4, 0.52, 0.58] });
      b.solid(g, -4, -2.7, 7, 0.65, 0, 1.6, { see: true });
      b.prop('CashRegister_01', g, -1.4, 1.1, -2.7, 0.1, { s: 1 });
      b.prop('russian_food_cans_01', g, -5, 1.1, -2.7, 0.4, { s: 1.4 });
      b.locker(g, 8.2, 0.12, 1.4, -Math.PI / 2);
      notice(b, g, 3, 1.8, -4.08, 0, 1.4, 0.9, 'МЕНЮ');
      innerWindow(b, g, 6, 1.9, 4.2, Math.PI);
      radiator(b, g, 6, 0.12, 4.2, Math.PI);
    });
    const l7 = board(b, 11.8, -21.8, Math.PI / 2 + 0.35, 'ОСТОРОЖНО', 2);
    b.poster(7, l7, 0, 1.5, 0.01, 0, 'Fuß der beleuchteten Treppe');
    for (const z of [-10, -14, -18]) lamps(b, [[5.2, z, Math.PI / 2]], { kind: 1, color: WHITEL, int: 16, range: 11, h: 3.4 });
    b.locker(b.frame(-1.5, -10.2, Math.PI), 0, 0, 0);
    b.locker(b.frame(-40, 31.8, Math.PI), 0, 0, 0);
    b.locker(b.frame(52.4, 31.8, Math.PI), 0, 0, 0);
    const t = terminal(b, 72, -53, 0, {
      w: 16,
      d: 8.4,
      h: 4.4,
      mat: 'brickW',
      tint: [0.7, 0.78, 0.82],
      title: 'ПОРТОПУНКТ',
      name: 'Abfertigungsstelle',
      dado: DADO.green,
    });
    b.label('ПОРТОПУНКТ', 72, -48, 11);
    fence(
      b,
      [
        [52, -56],
        [64.2, -56.6],
      ],
      'mesh',
      2.6,
    );
    fence(
      b,
      [
        [79.8, -56.6],
        [94.8, -56],
      ],
      'mesh',
      2.6,
    );
    fence(
      b,
      [
        [52, -56],
        [52, -61],
      ],
      'mesh',
      2.6,
    );
    void t;
    // Letztes Plakat an der Kaimauer, weit vor der Abfertigung
    const kb = board(b, 31, -57.4, 0, 'ПРИЧАЛ 3', 2.4);
    b.poster(9, kb, 0, 1.5, 0.01, 0, 'Tafel am Kai');
    lamps(b, [[27.6, -56.6, 0]], { kind: 2, color: COOL, int: 16 });
    hornLight(b, 40, 27.6, -54);
    hornLight(b, -2, 0, -57.6, 9);
    hornLight(b, -52, 4.6, 12.6, 7);
    hornLight(b, 22, 9.4, 38.6, 6);
    // Stapel als Deckung hinter der Kantine und vor der Abfertigung
    crates(b, b.frame(54, -34, 0.3), 0, 0);
    crates(b, b.frame(58.6, -38.6, 1.3), 0, 0);
    crates(b, b.frame(70, -37.4, 0.1), 0, 0);
    ship(b, 100, -1.4, -76, 0.02, 0.72, [0.06, 0.09, 0.11]);
    gangway(b, 74.6, -61.6, Math.PI, 6.4, 2.2);
    water(b, -140, 140, -140, -61.6, -1.5);
    for (let x = -92; x < 95; x += 6.2) b.box(b.frame(x, -61.4, 0, 0), 'concrete', 0, -1, 0, 6.1, 2.3, 1.6, { tint: [0.55, 0.57, 0.58] });
    fence(
      b,
      [
        [-94, -60.2],
        [52, -60.2],
      ],
      'iron',
      1.1,
    );
    fence(
      b,
      [
        [52, -61],
        [94, -61],
      ],
      'iron',
      1.1,
    );
    ship(b, -22, -1.6, -84, 0.03, 1.1);
    ship(b, 58, -1.6, -104, -0.1, 1.3, [0.12, 0.05, 0.05]);
    ship(b, -90, -1.6, -112, 0.4, 0.9);
    crane(b, -74, -53, 0.2, 24);
    crane(b, 40, -54, -0.15, 27, [0.2, 0.36, 0.4]);
    b.prop('ocean_buoy', b.frame(-30, -56, 0.4), 0, 0, 0, 0, { s: 1, box: [1.6, 1.6, 2] });
    truck(b, -8, -50, 0.06, [0.24, 0.3, 0.26]);
    crates(b, b.frame(-22, -40, 0.4), 0, 0);
    crates(b, b.frame(46, -38, 1), 0, 0);
    crates(b, b.frame(-78, -40, 0.2), 0, 0);
    mosaicWall(b, -20, -14, Math.PI, 'sea', 7.5, 3.6);
    streetBanner(b, -2, 2.5, 0.12, 10, 'ФЛОТУ — БЫТЬ!');
    flagpole(b, -40, 28);
    flagpole(b, -22, 28);
    mound(b, -56, 24, 1.4, 0.6);
    mound(b, 48, -20, 1.5, 0.6);
    tree(b, 48, 8, 6);
    tree(b, 54, 24, 6.5);
    tree(b, -52, 12, 6);
    block(b, -78, -20, Math.PI / 2, {
      len: 22,
      style: 'brickR',
      floors: 3,
      tint: [0.6, 0.58, 0.58],
      lit: 0.12,
      entries: [{ bay: 3, num: 1, stair: false }],
    });
    lampRow(b, [-90, 46], [96, 47], 7, -5.4, { int: 28 });
    lampRow(b, [-58, 1], [54, 7], 5, 4.8, { kind: 2 });
    lampRow(b, [-86, -47], [56, -46], 6, 6, { color: COOL, int: 34 });
    lamps(
      b,
      [
        [-64, 40, Math.PI / 2],
        [-64, 20, Math.PI / 2],
        [62.6, 6, Math.PI / 2],
        [62.6, -20, Math.PI / 2],
      ],
      { kind: 2 },
    );
    lamps(
      b,
      [
        [-18, 10, 2.6],
        [-42, 10, 0.8],
      ],
      { kind: 1, color: WHITEL },
    );
    lamps(
      b,
      [
        [-1.5, 36.4, 2.8],
        [49, 36.4, 2.6],
        [-1.6, 24, 2.2],
        [40, 23, 0.8],
        [-44, -19, 1.2],
      ],
      { kind: 2, color: AMBER, int: 18 },
    );
    wallBanner(b, A.f.sub(0, 0, A.d / 2), -16, 4.6, 0.05, 9, 0.9, 'СЛАВА СОВЕТСКИМ МОРЯКАМ');
    void gapAt;
    perimeter(b, [
      [-94, -60],
      [-94, -3],
    ]);
    perimeter(b, [
      [-94, 6],
      [-94, 41],
    ]);
    perimeter(b, [
      [-94, 51],
      [-94, 94],
      [94, 94],
      [94, 53],
    ]);
    perimeter(b, [
      [94, 43],
      [94, -44],
    ]);
    perimeter(b, [
      [94, -52],
      [94, -61],
    ]);
    closedRoad(b, -92, 46, Math.PI / 2, 9);
    closedRoad(b, 92, 48, -Math.PI / 2, 9);
    closedRoad(b, -92, 1.6, Math.PI / 2, 8);
    closedRoad(b, -90, -48, Math.PI / 2, 11);
    closedRoad(b, 90, -48, -Math.PI / 2, 8, 'ПИРС ЗАКРЫТ');
    for (const [x, z, y, w, h] of [
      [-60, 122, 0, 60, 15],
      [20, 126, 0, 70, 27],
      [90, 120, -0.2, 44, 27],
      [-124, 60, 1.5, 50, 15],
      [126, 40, 1.6, 50, 15],
      [126, -20, 1.5, 40, 15],
    ] as const)
      farBlock(b, x, z, y, w, h);
    quarter(b);
    b.batteries.push({ x: 60, y: T2 + 0.4, z: 57 }, { x: -58, y: 0.4, z: -26 }, { x: 34, y: T1 + 0.4, z: 9 });
    b.patrol = [
      at(b, -40, 44),
      at(b, 30, 44),
      at(b, 70, 46),
      at(b, -71, 30),
      at(b, -30, 2),
      at(b, 20, 4),
      at(b, 69, 0),
      at(b, 8, -30),
      at(b, -30, -46),
      at(b, 40, -46),
      at(b, -60, -46),
      at(b, -6, 20),
    ];
    b.watch = [
      at(b, -30, 41),
      at(b, 14, 41),
      at(b, 58, 44),
      at(b, -56, 4),
      at(b, 0, 8),
      at(b, 46, 14),
      at(b, -24, 30),
      at(b, 14, -24),
      at(b, -36, -42),
      at(b, 56, -40),
      at(b, -70, -44),
      at(b, 69, -28),
      at(b, -10, 56),
    ];
  },
};
