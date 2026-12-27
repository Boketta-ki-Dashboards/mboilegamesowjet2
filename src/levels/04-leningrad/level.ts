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
  crates,
  fence,
  flagpole,
  kiosk,
  monument,
  phoneBooth,
  rails,
  sodaMachine,
  trash,
  tree,
  WHITEL,
} from '../../world/kit-props';
import { archHouse, block, hall, portico, row } from '../../world/kit-building';
import { Frame } from '../../world/builder';
import { DADO, innerWindow, notice, radiator, stairPoster } from '../../world/kit-interior';
import { closedRoad, coats, desk, farBlock, gapAt, lampRow, lamps, perimeter, shelfRow, table, terminal, water } from '../common';
import { quarter } from './quarter';

/** 04 — ЛЕНИНГРАД „Das Echo der Fassaden“. Sued: Prospekt mit geschlossener Front · Mitte: Hinterhoefe hinter Tordurchfahrten · Kanal mit zwei Bruecken · Nord: Kulturfassade, Archiv, Bahnhof. */
export const level: LevelDef = {
  num: 4,
  id: 'l04',
  slug: '04-leningrad',
  seed: 19760404,
  date: '2. II. 1977 · 23:12',
  city: { de: 'Leningrad', en: 'Leningrad', ru: 'Ленинград' },
  title: { de: 'Das Echo der Fassaden', en: 'The Echo of the Façades', ru: 'Эхо фасадов' },
  mechanicText: {
    de: 'Zwei Brücken, viele Höfe. Sieh hin, welche Brücke er nimmt.',
    en: 'Two bridges, many courtyards. Watch which bridge he takes.',
    ru: 'Два моста, много дворов. Смотри, какой мост он займёт.',
  },
  intro: {
    de: 'Ich wohnte hier einmal. Hof neun. Oder ich werde es noch.',
    en: 'I lived here once. Yard nine. Or I shall.',
    ru: 'Я когда-то здесь жил. Двор девять. Или ещё буду.',
  },
  outro: {
    de: 'Auf dem Bahnsteig stand ein Mann und winkte. Ich saß schon im Zug.',
    en: 'A man stood waving on the platform. I was already on the train.',
    ru: 'На перроне стоял человек и махал рукой. Я уже сидел в поезде.',
  },
  exitText: {
    de: 'Durch den Bahnhof zum Bahnsteig im Nordwesten!',
    en: 'Through the station to the platform, north-west!',
    ru: 'Через вокзал на платформу, на северо-запад!',
  },
  env: {
    fog: [0.07, 0.066, 0.052],
    fogDensity: 0.0225,
    skyTop: [0.016, 0.017, 0.018],
    skyLow: [0.1, 0.09, 0.066],
    hemiSky: [0.36, 0.38, 0.4],
    hemiGround: [0.2, 0.18, 0.14],
    hemi: 0.5,
    moon: [0.55, 0.56, 0.52],
    moonInt: 0.16,
    moonDir: [0.2, 0.8, 0.5],
    weather: 'rain',
    precip: 0.85,
    wind: [0.8, 0.3],
    wet: 1,
    snowCover: 0,
    groundTex: 'cobblestone_floor_04',
    roadTex: 'asphalt_02',
    paveTex: 'square_concrete_pavers',
    pathTex: 'gravel_floor',
    sat: 0.9,
    tint: [1.05, 1.0, 0.9],
    gain: 1.08,
    ambience: 'amb_rain',
    amb2: 'amb_city',
    echo: 0.95,
    vis: 32,
  },
  civil: 0.8,
  dress: { news: 2, mail: 3, speakers: 2, laundry: 1 },
  terrain: {
    half: 85,
    drift: 0.02,
    berm: 0,
    ground: 'stone',
    pathSurf: 'stone',
    roadSurf: 'wet',
    base: (x, z) => {
      const d = Math.abs(z + 14 + x * 0.09) * 0.996;
      return d < 5.6 ? -2.4 : d < 6.8 ? -2.4 + ((d - 5.6) / 1.2) * 2.4 : 0;
    },
  },
  mods: { hearing: 1, sight: 0.88 },
  night,
  build(b) {
    b.path('road', 13, [-89, 56], [89, 56]);
    b.path('road', 6, [-89, 3.4], [-30, -1.8], [89, -12.5]);
    b.path('road', 6, [-89, -15.6], [89, -31.6]);
    b.path('road', 7, [-38, -20], [-40, -48], [-62, -58]);
    b.path('road', 7, [36, -28], [38, -52], [89, -56]);
    b.path('pave', 4, [-89, 47], [89, 47]);
    b.path('pave', 4, [-89, 65], [89, 65]);
    b.plaza('pave', [-24, -34], [30, -39], [30, -56], [-24, -54]);
    b.path('pave', 5.4, [-38, 4], [-38, -24]);
    b.path('pave', 5.4, [36, -4], [36, -30]);
    // Kanal: Wasser, Bruestungen, zwei Bruecken
    const c = (x: number): number => -14 - x * 0.09;
    water(b, -130, 130, -40, 14, -1.35);
    b.mapPolys[0].pts = [
      [-89, c(-89) - 6.2],
      [89, c(89) - 6.2],
      [89, c(89) + 6.2],
      [-89, c(-89) + 6.2],
    ];
    const G: RGB3 = [0.62, 0.5, 0.47];
    for (const s of [-1, 1])
      for (const [x0, x1] of [
        [-87, -41],
        [-35, 33],
        [39, 87],
      ]) {
        for (let x = x0; x < x1 - 0.1; x += (x1 - x0) / Math.round((x1 - x0) / 8)) {
          const q = (x1 - x0) / Math.round((x1 - x0) / 8),
            f = new Frame(x + q / 2, 0, c(x + q / 2) + s * 6.5, Math.atan2(0.09, 1));
          b.box(f, 'graniteW', 0, -1.3, 0, q + 0.1, 2.6, 0.7, { tint: G });
          b.box(f, 'graniteW', -q / 2, 0.55, 0, 0.5, 1.1, 0.55, { tint: G });
        }
        fence(
          b,
          [
            [x0, c(x0) + s * 6.5],
            [x1, c(x1) + s * 6.5],
          ],
          'iron',
          1.0,
        );
      }
    for (const x of [-38, 36]) {
      const f = new Frame(x, 0, c(x), Math.atan2(0.09, 1));
      b.box(f, 'graniteW', 0, -0.32, 0, 6, 0.5, 14.6, { tint: G });
      b.box(f, 'cobble', 0, -0.03, 0, 5.4, 0.1, 14.4, { tint: [0.7, 0.68, 0.64] });
      b.walk(f, 0, 0, 5.8, 14.6, 0.02, 0.02, 'stone');
      for (const s of [-1, 1]) {
        b.box(f, 'graniteW', s * 2.85, 0.5, 0, 0.35, 1.0, 14, { tint: G });
        b.solid(f, s * 2.9, 0, 0.4, 14.2, -3, 1.3, { see: true });
        for (const z of [-6.6, 6.6]) {
          b.lathe(
            f,
            'metal',
            s * 2.85,
            z,
            [
              [0.12, 1],
              [0.07, 1.3],
              [0.05, 3.1],
            ],
            8,
            [0.08, 0.1, 0.09],
          );
          b.lathe(
            f,
            'glow',
            s * 2.85,
            z,
            [
              [0.05, 3.1],
              [0.19, 3.3],
              [0.2, 3.6],
              [0.001, 3.85],
            ],
            10,
            WHITEL,
          );
        }
      }
      b.lamp(f, 0, 3.4, 6.6, WHITEL, 18, 14);
      b.lamp(f, 0, 3.4, -6.6, WHITEL, 18, 14);
      b.mapRect('stairs', f, 0, 0, 5.4, 14);
      b.box(f, 'graniteW', 0, -1.4, 0, 1.4, 2, 9, { tint: G });
    }
    // Prospekt: geschlossene Nordfront mit zwei Tordurchfahrten, Suedfront als Abschluss
    const A = archHouse(b, -46, 38, 0, {
      len: 70,
      gap: 18,
      style: 'old',
      floors: 4,
      tint: [1, 0.84, 0.56],
      lit: 0.2,
      entries: [{ bay: 6, num: 1, stair: false }],
      label: 'Проспект, 17',
    });
    const B2 = archHouse(b, 30, 38, 0, {
      len: 68,
      gap: 12,
      style: 'old',
      floors: 5,
      tint: [0.72, 0.84, 0.8],
      lit: 0.18,
      entries: [{ bay: 4, num: 1, stair: false }],
      shop: { bays: [8, 11], name: 'БУЛОЧНАЯ' },
      label: 'Проспект, 21',
    });
    b.within(0, () => {
      b.poster(1, A.mid.sub(-1.78, 0, 1.6, Math.PI / 2), 0, 1.55, 0.02, 0, 'Durchfahrt Prospekt 17');
    });
    for (const [x, w, t, fl] of [
      [-62, 46, [0.9, 0.72, 0.6], 5],
      [-12, 48, [0.86, 0.86, 0.74], 4],
      [40, 52, [0.94, 0.8, 0.52], 5],
    ] as const)
      block(b, x, 76, Math.PI, {
        len: w,
        style: 'old',
        floors: fl,
        tint: [...t],
        lit: 0.22,
        back: false,
        entries: [{ bay: 4, num: 1, stair: false }],
      });
    void B2;
    rails(
      b,
      [
        [-84, 54.6],
        [84, 54.6],
      ],
      false,
    );
    rails(
      b,
      [
        [-84, 58.2],
        [84, 58.2],
      ],
      false,
    );
    bus(b, 40, 58.2, 0, [0.62, 0.2, 0.14], true);
    const ts = busStop(b, 4, 50.2, 0, 'ТРАМВАЙ 3', { tint: [0.76, 0.74, 0.66] });
    void ts;
    const tb = board(b, -2.6, 47.2, 0.0, 'ТРАМВАЙ', 2);
    b.poster(2, tb, 0, 1.5, 0.01, 0, 'Tramhaltestelle Prospekt');
    kiosk(b, -14, 48, 0, 'СОЮЗПЕЧАТЬ', [0.3, 0.42, 0.36]);
    car(b, -60, 61.4, 0, [0.12, 0.13, 0.14], true);
    car(b, 14, 61.6, 0.02, [0.5, 0.44, 0.3]);
    lampRow(b, [-80, 48.6], [80, 48.6], 7, 0.01, { kind: 1, h: 4.8, int: 32, range: 20 });
    lampRow(b, [-70, 63.6], [70, 63.6], 6, 0.01, { kind: 1, h: 4.8, int: 28 });
    // Hoefe: Seitenfluegel teilen drei Brunnenhoefe, Durchgaenge zwischen ihnen
    const W1 = block(b, -6.4, 17, Math.PI / 2, {
      len: 24.4,
      d: 9,
      style: 'old',
      floors: 4,
      tint: [0.78, 0.74, 0.62],
      lit: 0.18,
      entries: [{ bay: 4, num: 1, dado: DADO.ochre, name: 'Hof 9, Aufgang 1', porch: 0 }],
      label: 'Двор 9',
    });
    stairPoster(b, W1.doors.get(1)!, W1.zones.get(1)!, 4, 2, 'Pinnwand im Treppenhaus, Hof 9');
    const W2 = block(b, -56, 16, Math.PI / 2, {
      len: 19,
      d: 9,
      style: 'old',
      floors: 3,
      tint: [0.7, 0.6, 0.5],
      lit: 0.14,
      entries: [{ bay: 3, num: 1, stair: false, porch: 0 }],
    });
    const W3 = block(b, 58, 15, -Math.PI / 2, {
      len: 22,
      d: 9,
      style: 'old',
      floors: 4,
      tint: [0.66, 0.7, 0.68],
      lit: 0.16,
      entries: [{ bay: 3, num: 1, stair: false, porch: 0 }],
    });
    b.poster(6, W3.front(-W3.w / 2 + 2.7, 0.02), 0, 1.5, 0, 0, 'Hofmauer der Hausverwaltung');
    b.sign(W3.front(3.6, 0.03), 'ЖЭК № 9', 'plate', 0, 2.9, 0, 1.6, 0.4);
    void W2;
    fence(
      b,
      [
        [-51, 11],
        [-51, 7.3],
      ],
      'concrete',
      3,
    );
    fence(
      b,
      [
        [-20, 9.3],
        [-11.2, 8.4],
      ],
      'concrete',
      3,
    );
    fence(
      b,
      [
        [-1.6, 7.6],
        [16, 6.2],
      ],
      'concrete',
      3,
    );
    fence(
      b,
      [
        [21, 5.8],
        [42, 4.2],
      ],
      'concrete',
      3,
    );
    fence(
      b,
      [
        [47, 3.9],
        [53, 3.5],
      ],
      'concrete',
      3,
    );
    for (const [x, z] of [
      [-30, 20],
      [30, 18],
      [44, 22],
    ])
      tree(b, x, z, 7, false);
    trash(b, b.frame(-14, 24, 0), 0, 0);
    crates(b, b.frame(20, 25, 0.1), 0, 0);
    crates(b, b.frame(-44, 24, 0.2), 0, 0);
    b.locker(b.frame(-11.3, 27.6, -Math.PI / 2), 0, 0, 0);
    b.locker(b.frame(52.6, 26, -Math.PI / 2), 0, 0, 0);
    b.locker(b.frame(-50.9, 24, Math.PI / 2), 0, 0, 0);
    yard(-30, 22);
    yard(31.8, 23);
    yard(12, 14);
    function yard(x: number, z: number): void {
      lamps(b, [[x, z, b.r() * 6]], { kind: 2, h: 4.6, int: 18, color: AMBER });
    }
    const L = hall(b, 22, 19.4, Math.PI, {
      w: 15,
      d: 9.6,
      h: 5,
      mat: 'plasterY',
      tint: [0.8, 0.86, 0.72],
      name: 'Книжная лавка',
      lit: 0.7,
      ped: true,
      frame: [0.3, 0.2, 0.12],
      front: [
        { x: -4, y: 0.8, w: 4.4, h: 2.3, k: 'shop', lit: true },
        { x: 1.4, y: 0.08, w: 1.5, h: 2.2, k: 'hole' },
        { x: 5, y: 0.8, w: 2.6, h: 2.3, k: 'shop', lit: true },
      ],
      back: [
        { x: -5, y: 0.08, w: 1.5, h: 2.2, k: 'hole' },
        { x: 2, y: 1.2, w: 1.4, h: 1.8, k: 'old' },
      ],
      rooms: [
        { x0: -7.1, x1: 7.1, z0: -0.6, z1: 4.5, h: 3.6, floor: 'woodF', dado: [0.4, 0.26, 0.18] },
        { x0: -7.1, x1: 7.1, z0: -4.5, z1: -0.95, h: 3.2, floor: 'woodF', dado: [0.4, 0.26, 0.18] },
      ],
      gaps: [
        { x0: 0.65, x1: 2.15, z0: 4.5, z1: 4.8, h: 2.15, door: 'glass' },
        { x0: -2.2, x1: -0.7, z0: -0.95, z1: -0.6, h: 2.2 },
        { x0: 4.25, x1: 5.75, z0: -4.8, z1: -4.5, h: 2.15, door: 'wood' },
      ],
    });
    b.sign(L.F, 'КНИГИ', 'neon', -4, 3.9, 0.06, 3.4, 0.8);
    b.lamp(L.F, 1.4, 3, 1.2, AMBER, 9, 10);
    b.within(L.zone, () => {
      const g = L.f;
      shelfRow(b, g, -6.9, -2.6, 0.12, -4.2, 0, 3);
      shelfRow(b, g, 0.4, 3.6, 0.12, -4.2, 0, 2);
      shelfRow(b, g, 2.6, 6.6, 0.12, -0.3, 0, 3);
      b.poster(5, g, -7.08, 1.65, -2.4, Math.PI / 2, 'Leseraum der Buchhandlung');
      for (const x of [-4.6, 2.6]) table(b, g, x, 0.12, -2.4, 0.1);
      b.prop('GreenChair_01', g, -5.8, 0.12, 1.2, 0.8, { s: 1, box: [0.7, 0.7, 0.9] });
      b.locker(g, 6.75, 0.12, -2.6, -Math.PI / 2);
      b.box(g, 'woodD', -2.6, 0.62, 2.6, 3.4, 1.0, 0.6, { tint: [0.55, 0.38, 0.26] });
      b.solid(g, -2.6, 2.6, 3.4, 0.6, 0, 1.4, { see: true });
      b.prop('CashRegister_01', g, -1.6, 1.12, 2.6, Math.PI, { s: 1 });
      radiator(b, g, 3.6, 0.12, 4.5, Math.PI);
    });
    // Nordufer
    const kb = board(b, -12, -21.6, Math.PI + 0.09, 'НАБЕРЕЖНАЯ', 2.2);
    b.poster(7, kb, 0, 1.5, 0.01, 0, 'Anschlagtafel am Kanalufer');
    const K = hall(b, 4, -66, 0, {
      w: 38,
      d: 18,
      h: 12,
      mat: 'plasterY',
      tint: [1, 0.9, 0.62],
      name: 'Малый театр оперы',
      kind: 'culture',
      ped: true,
      lit: 0.35,
      plinth: 1.1,
      plinthMat: 'graniteW',
      front: [
        ...row(11, 38, 1.7, 1.3, 2.6, 'old', { skip: [4, 5, 6] }),
        { x: 0, y: 1.08, w: 2.4, h: 2.9, k: 'hole' },
        ...row(11, 38, 6.4, 1.4, 3, 'old'),
      ],
      left: row(4, 18, 6.4, 1.3, 2.8, 'old'),
      right: row(4, 18, 6.4, 1.3, 2.8, 'old'),
      rooms: [
        { x0: -10, x1: 10, z0: -3, z1: 8.7, h: 5, floor: 'marble', wall: 'plaster2', tint: [0.92, 0.8, 0.62], dado: [0.5, 0.2, 0.18] },
      ],
      gaps: [{ x0: -1.2, x1: 1.2, z0: 8.7, z1: 9, h: 2.85, door: 'glass', double: true }],
      plan: { y: 1.1, int: 1.3 },
    });
    portico(b, K.F, 18, 1.1, 6.4, 6, 4, { title: 'АКАДЕМИЧЕСКИЙ ТЕАТР', tint: [1, 0.96, 0.84] });
    b.label('ТЕАТР', 4, -66, 14);
    b.poster(3, K.F, 10.4, 1.7, 0.02, 0, 'Kulturfassade');
    for (const x of [-15, -6, 6, 15]) b.lamp(K.F, x, 0.9, 5.2, WHITEL, 18, 14, { kind: 'accent' });
    b.within(K.zone, () => {
      const g = K.f;
      b.sign(g, 'music', 'mosaic', 0, 3.6, -2.97, 8.4, 3.6);
      for (const s of [-1, 1])
        for (const z of [0, 5]) {
          b.lathe(
            g,
            'marble',
            s * 6.2,
            z,
            [
              [0.42, 1.1],
              [0.34, 1.5],
              [0.3, 5.6],
              [0.44, 6.1],
            ],
            14,
            [0.7, 0.62, 0.55],
          );
          b.solid(g, s * 6.2, z, 0.66, 0.66, 0, 6);
        }
      b.prop('sofa_02', g, -9.1, 1.1, 2.6, Math.PI / 2, { s: 1, box: [1.4, 0.8, 0.9] });
      b.prop('sofa_02', g, 9.1, 1.1, 2.6, -Math.PI / 2, { s: 1, box: [1.4, 0.8, 0.9] });
      b.locker(g, 9.6, 1.1, -1.8, -Math.PI / 2);
      coats(b, g, -10, 1.1, 6.6, Math.PI / 2, 8);
      notice(b, g, 6, 2.8, -2.98, 0, 1.6, 1.1, 'АФИША');
    });
    monument(b, b.frame(-10, -45), 'kolkhoznitsa', { h: 2.2, s: 1.8, ped: 1, text: 'ИСКУССТВО НАРОДУ' });
    b.landmarks.push({ x: -10, z: -45, name: 'СТАТУЯ' });
    for (const s of [-1, 1]) {
      bench(b, 16 + s * 5, -44, 0);
      flagpole(b, 4 + s * 15, -52);
    }
    const R = hall(b, 62, -44, -Math.PI / 2, {
      w: 17,
      d: 12,
      h: 7.4,
      mat: 'brickR',
      tint: [0.72, 0.6, 0.54],
      name: 'Районный архив',
      lit: 0.25,
      ped: true,
      front: [
        { x: -4.6, y: 0.08, w: 1.5, h: 2.4, k: 'hole' },
        { x: 0.6, y: 1.2, w: 1.3, h: 2, k: 'old' },
        { x: 4.6, y: 1.2, w: 1.3, h: 2, k: 'old' },
        ...row(4, 17, 4.6, 1.3, 1.9, 'old'),
      ],
      left: row(3, 12, 1.2, 1.3, 1.9, 'old'),
      rooms: [
        { x0: -8.1, x1: -1.4, z0: -5.6, z1: 5.7, h: 3.4, floor: 'lino', dado: DADO.green },
        { x0: -1, x1: 8.1, z0: -5.6, z1: 5.7, h: 3.4, floor: 'woodF', dado: DADO.green },
      ],
      gaps: [
        { x0: -5.35, x1: -3.85, z0: 5.7, z1: 6, h: 2.35, door: 'wood', double: true },
        { x0: -1.4, x1: -1, z0: 1.2, z1: 2.7, h: 2.15, door: 'steel' },
        { x0: -0.5, x1: 0.7, z0: -6, z1: -5.6, sill: 0.95, h: 1.35 }, // Fluchtfenster (0.16)
      ],
    });
    b.label('АРХИВ', 62, -44, 12);
    b.sign(R.F, 'РАЙОННЫЙ АРХИВ', 'gold', -4.6, 3.0, 0.05, 3.6, 0.34);
    b.lamp(R.F, -4.6, 2.9, 1.3, AMBER, 10, 10);
    b.within(R.zone, () => {
      const g = R.f;
      for (const z of [-3.6, -0.6]) shelfRow(b, g, 1.4, 7.6, 0.12, z, 0, 5);
      shelfRow(b, g, -0.4, 5.4, 0.12, 5.35, Math.PI, 4);
      b.poster(8, g, 8.08, 1.65, 2.4, -Math.PI / 2, 'Archivraum');
      escape(b, g, 0.1, -5.8, 'z');
      desk(b, g, -6, 0.12, -3.4, 0.1, true);
      b.locker(g, -1.76, 0.12, -4.4, -Math.PI / 2);
      innerWindow(b, g, -8.1, 1.9, 2.4, Math.PI / 2);
    });
    const t = terminal(b, -64, -70, 0.0, {
      w: 22,
      d: 10,
      h: 6.4,
      mat: 'plasterY',
      tint: [0.94, 0.86, 0.6],
      title: 'ВОКЗАЛ',
      name: 'Bahnhof',
      dado: DADO.ochre,
    });
    b.label('ВОКЗАЛ', -64, -64, 12);
    const pf = t.B.sub(0, 0, 6);
    b.box(pf, 'concrete', 0, 0.05, 0, 30, 0.2, 7, { tint: [0.6, 0.6, 0.58] });
    rails(b, [
      [-85, -84],
      [-40, -84],
    ]);
    fence(
      b,
      [
        [-85, -65.4],
        [-75.2, -65.4],
      ],
      'iron',
      2.6,
    );
    fence(
      b,
      [
        [-52.8, -65.4],
        [-46, -65.4],
        [-46, -85],
      ],
      'iron',
      2.6,
    );
    phoneBooth(b, b.frame(-48, -52, 0.6), 0, 0);
    sodaMachine(b, b.frame(-52.6, -64.6, 0), 0, 0);
    car(b, -42, -56, 1.2, [0.3, 0.34, 0.3], true);
    // Haus mit Durchfahrt: der gedeckte Weg vom Kanal in die Hinterhoefe des Bahnhofs
    archHouse(b, -67, -37, Math.PI + 0.09, {
      len: 32,
      gap: 14,
      style: 'old',
      floors: 4,
      tint: [0.82, 0.62, 0.5],
      lit: 0.18,
      entries: [{ bay: 1, num: 1, stair: false }],
    });
    fence(
      b,
      [
        [-84, -50.6],
        [-73.4, -50],
      ],
      'concrete',
      2.6,
    );
    fence(
      b,
      [
        [-69.4, -49.8],
        [-52.4, -48.8],
      ],
      'concrete',
      2.6,
    );
    lamps(b, [[-76, -56, 1.2]], { kind: 2, color: AMBER, int: 14 });
    // Letztes Plakat am Nordufer neben der Bruecke
    const nb = board(b, -52, -20.4, Math.PI + 0.09, 'ОБЪЯВЛЕНИЯ', 2.2);
    b.poster(9, nb, 0, 1.5, 0.01, 0, 'Tafel an der Westbrücke');
    block(b, 66, -72, 0, {
      len: 34,
      style: 'old',
      floors: 5,
      tint: [0.7, 0.78, 0.72],
      lit: 0.16,
      entries: [{ bay: 4, num: 1, stair: false }],
    });
    b.locker(b.frame(20.4, -54.4, -Math.PI / 2 + 0.0), 0, 0, 0);
    b.locker(b.frame(-50.4, -44, -Math.PI / 2 - 0.09), 0, 0, 0);
    lampRow(b, [-80, 0], [80, -14.4], 5, 3, { kind: 1, int: 24 });
    // Die fuenfte staende im Archiv und rueckt deshalb davor
    lampRow(b, [-80, -20], [80, -34.6], 5, -3.4, { kind: 1, int: 24 }, [4]);
    lamps(b, [[53.4, -35.5, 0.09]], { kind: 1, int: 24 });
    lamps(
      b,
      [
        [-34, -44, 1],
        [-54, -54, 1],
        [44, -46, 2],
        [26, -38, 0],
        [-20, -36, 0],
        [48, -60, 0.5],
      ],
      { kind: 1 },
    );
    perimeter(
      b,
      [
        [-84, 49],
        [-84, 7],
      ],
      'concrete',
      3,
    );
    perimeter(
      b,
      [
        [-84, 0],
        [-84, -84],
        [-80, -84],
      ],
      'concrete',
      3,
    );
    // Bahnsteigkante: hier ist die Mauer offen, dahinter liegt das Gleis der Vorortbahn
    b.solid(b.frame(-61, -84, 0, b.baseH(-61, -84)), 0, 0, 38, 0.2, 0, 3, { see: true });
    {
      const g = b.frame(-60, -87.2, 0, b.baseH(-60, -84));
      for (const s of [-1, 1]) b.box(g, 'metal', -10, 0.1, s * 0.76, 170, 0.12, 0.07, { tint: [0.42, 0.4, 0.38] });
      for (let i = 0; i < 112; i++) b.box(g, 'woodD', -94 + i * 1.5, 0.03, 0, 0.24, 0.08, 2.6, { tint: [0.3, 0.26, 0.22] });
      b.box(g, 'concrete', 0, 0.12, 2.35, 38, 0.24, 1.1, { tint: [0.62, 0.61, 0.58] });
      b.box(g, 'enamel', 0, 0.246, 1.95, 38, 0.012, 0.16, { tint: [0.78, 0.72, 0.3] });
      for (const x of [-13, 9]) b.sign(g, 'ЛЕНИНГРАД', 'plate', x, 2.4, 2.7, 2.4, 0.5, Math.PI);
    }
    perimeter(
      b,
      [
        [-42, -84],
        [84, -84],
        [84, -60],
      ],
      'concrete',
      3,
    );
    perimeter(
      b,
      [
        [84, -51],
        [84, 49],
      ],
      'concrete',
      3,
    );
    perimeter(
      b,
      [
        [-84, 64],
        [-84, 84],
        [84, 84],
        [84, 64],
      ],
      'concrete',
      3,
    );
    closedRoad(b, -82, 56, Math.PI / 2, 15);
    closedRoad(b, 82, 56, -Math.PI / 2, 15);
    closedRoad(b, -82.4, 3, Math.PI / 2, 7);
    closedRoad(b, 82.4, -55, -Math.PI / 2, 9);
    for (const [x, z, y, w, h] of [
      [-118, 20, 1.57, 60, 20],
      [118, 10, 1.57, 60, 22],
      [0, -112, 0, 90, 20],
      [-118, -60, 1.57, 50, 18],
      [118, -60, 1.57, 50, 24],
    ] as const)
      farBlock(b, x, z, y, w, h, 12, 0.1, [0.34, 0.31, 0.27]);
    b.spawn = { x: -21, y: 0.3, z: 50.5, yaw: 0.62 };
    quarter(b);
    b.batteries.push({ x: 54, y: 0.3, z: 8 }, { x: -78, y: 0.3, z: -24 }, { x: 24, y: 0.3, z: -57 });
    b.patrol = [
      at(b, -30, 47),
      at(b, 40, 47),
      at(b, -30, 18),
      at(b, 30, 12),
      at(b, 8, 12),
      at(b, -60, 3),
      at(b, 60, -10),
      at(b, -38, -36),
      at(b, 10, -44),
      at(b, 38, -44),
      at(b, -56, -56),
      at(b, 0, -28),
    ];
    b.watch = [
      at(b, -70, 50),
      at(b, 30, 51),
      at(b, -42, 14),
      at(b, 40, 12),
      at(b, 0, 1),
      at(b, -26, -24),
      at(b, 24, -46),
      at(b, 48, -38),
      at(b, -46, -50),
      at(b, 76, -36),
      at(b, -76, -20),
      at(b, 60, 49),
    ];
    void gapAt;
  },
};
type RGB3 = [number, number, number];
