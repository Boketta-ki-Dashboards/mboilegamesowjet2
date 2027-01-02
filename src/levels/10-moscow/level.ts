import type { LevelDef } from '../types';
import { guardPlan, lightMast, wallPhone } from '../../world/kit-devices';
import { night } from './night';
import { at } from '../types';
import {
  bench,
  board,
  bus,
  car,
  fence,
  flagpole,
  honorBoard,
  kiosk,
  monument,
  mosaicWall,
  phoneBooth,
  sodaMachine,
  spruce,
  streetBanner,
  trash,
  tree,
  utility,
  wallBanner,
  WHITEL,
} from '../../world/kit-props';
import { crates } from '../../world/kit-props';
import { archHouse, block, column, hall, portico, row } from '../../world/kit-building';
import { Frame, type WorldBuilder } from '../../world/builder';
import { DADO, innerWindow, notice, radiator, stairPoster } from '../../world/kit-interior';
import { closedRoad, coats, desk, farBlock, lampRow, lamps, perimeter, shelfRow, table, underpass } from '../common';
import { quarter } from './quarter';

const GOLD: [number, number, number] = [1, 0.82, 0.52];
/** Silhouette eines stalinistischen Hochhauses (allgemeiner Typ, kein konkretes Gebaeude). */
function tower(b: WorldBuilder, x: number, z: number, s: number): void {
  const f = b.frame(x, z, 0, 0),
    T: [number, number, number] = [0.42, 0.36, 0.3];
  let y = 0;
  for (const [w, h] of [
    [44, 22],
    [30, 20],
    [21, 20],
    [14, 18],
    [8, 12],
  ] as const) {
    b.box(f, 'plasterY', 0, y + (h * s) / 2, 0, w * s, h * s, w * s * 0.8, { tint: T, skip: 'b' });
    for (const q of [-1, 1]) {
      b.box(f, 'plasterY', q * w * s * 0.46, y + h * s + 1.4 * s, w * s * 0.36, 2.4 * s, 3.4 * s, 2.4 * s, { tint: T });
    }
    for (const q of [1, -1])
      for (let j = 1; j < Math.floor(h / 3.4); j++)
        for (let i = 0; i < Math.floor(w / 3); i++)
          if (b.r() < 0.3)
            b.box(f, 'winLit', (-w / 2 + (i + 0.5) * 3) * s, y + (j * 3.4 + 0.4) * s, (q * w * s * 0.8) / 2, 1.1 * s, 1.7 * s, 0.1, {
              uv: 8,
              tint: [1, 0.74, 0.42],
              skip: 'tblr',
            });
    y += h * s;
  }
  b.lathe(
    f,
    'gold',
    0,
    0,
    [
      [3 * s, 0],
      [1.4 * s, 9 * s],
      [0.4 * s, 22 * s],
      [0.05, 26 * s],
    ],
    10,
    [0.55, 0.42, 0.2],
    0,
    6.2832,
    y,
  );
  for (const q of [0, Math.PI]) b.star(f.sub(0, 0, 0, q), 'glow', 0, y + 28 * s, 0, 2.6 * s, 0.5, [0.95, 0.07, 0.04]);
  b.lamps.push({
    x,
    y: y + 28 * s,
    z,
    color: [1, 0.09, 0.05],
    int: 0,
    range: 1,
    kind: 'accent',
    group: 'star',
    zone: 0,
    cone: false,
    phase: 0,
  });
}
/** 10 — МОСКВА „Der letzte Anschlag“. Wohnhof, Boulevard, Denkmalplatz, Metro, Lichtspielhaus, Archiv. Nach 9/9 fuehrt die Flucht durch die Rueckseite des Archivs. */
export const level: LevelDef = {
  num: 10,
  id: 'l10',
  slug: '10-moscow',
  seed: 19761010,
  date: '14. XII. 1977 · 23:12',
  city: { de: 'Moskau', en: 'Moscow', ru: 'Москва' },
  title: { de: 'Der letzte Anschlag', en: 'The Last Notice', ru: 'Последнее объявление' },
  mechanicText: {
    de: 'Einundachtzig hängen wieder. Neun fehlen. Das Archiv ist geöffnet.',
    en: 'Eighty-one hang again. Nine are missing. The archive is open.',
    ru: 'Восемьдесят один снова на месте. Девяти не хватает. Архив открыт.',
  },
  intro: {
    de: 'Ich kannte den Hof. Ich kannte das Licht im dritten Stock.\nIch wusste nur nicht mehr, von welcher Seite.',
    en: 'I knew the yard. I knew the light on the third floor.\nI just no longer knew from which side.',
    ru: 'Я знал этот двор. Я знал свет на третьем этаже.\nТолько не помнил, с какой стороны.',
  },
  outro: { de: 'Neunzig.', en: 'Ninety.', ru: 'Девяносто.' },
  exitText: {
    de: 'Hinter dem Aktenraum! Durch den Lichthof hinaus!',
    en: 'Behind the file room! Out through the light court!',
    ru: 'За хранилищем! Через световой двор наружу!',
  },
  env: {
    fog: [0.082, 0.056, 0.05],
    fogDensity: 0.0215,
    skyTop: [0.018, 0.012, 0.016],
    skyLow: [0.128, 0.07, 0.05],
    hemiSky: [0.42, 0.36, 0.4],
    hemiGround: [0.24, 0.17, 0.15],
    hemi: 0.52,
    moon: [0.7, 0.56, 0.5],
    moonInt: 0.26,
    moonDir: [0.3, 0.75, 0.55],
    weather: 'snow',
    precip: 0.55,
    wind: [0.5, 0.2],
    wet: 0.25,
    snowCover: 0.6,
    groundTex: 'snow_field_aerial',
    roadTex: 'asphalt_snow',
    paveTex: 'square_concrete_pavers',
    pathTex: 'gravel_floor',
    sat: 0.94,
    tint: [1.08, 0.98, 0.92],
    gain: 1.08,
    ambience: 'amb_city',
    amb2: 'amb_snow',
    echo: 0.6,
    vis: 34,
  },
  civil: 0.6,
  dress: { news: 1, mail: 2, speakers: 3 },
  terrain: { half: 95, drift: 0.24, berm: 0.28, ground: 'snow', pathSurf: 'stone', roadSurf: 'asphalt' },
  mods: { sight: 1.05, speed: 1.02 },
  night,
  build(b) {
    b.path('road', 13, [-99, 6], [99, 2]);
    b.path('road', 7, [-34, 99], [-34, 12]);
    b.path('road', 7, [-24, 99], [-24, 12]);
    b.path('pave', 4.6, [-29, 97], [-29, 14]);
    b.path('road', 7, [62, -4], [64, -60], [99, -64]);
    b.path('pave', 4, [-99, 16], [99, 12]);
    b.path('pave', 4, [-99, -5], [99, -9]);
    b.plaza('pave', [-44, -9], [52, -9], [52, -44], [-44, -44]);
    b.path('pave', 3, [-40, 62], [-56, 50], [-74, 52]);
    b.path('pave', 2.6, [-56, 50], [-58, 24], [-48, 14]);
    b.path('pave', 2.6, [-18, 54], [6, 48], [28, 54], [52, 44], [54, 14]);
    b.path('pave', 2.6, [36, 56], [42, 84]);
    // Suedwest: Wohnhof (Start)
    const A = block(b, -72, 76, Math.PI, {
      len: 40,
      style: 'stalin',
      floors: 6,
      tint: [1, 0.86, 0.66],
      lit: 0.24,
      entries: [
        { bay: 3, num: 1, stair: false },
        { bay: 7, num: 2, stair: false },
      ],
      label: 'Бульвар, 9',
    });
    b.poster(1, A.doors.get(1)!, 2.0, 1.6, 0.02, 0, 'Hauseingang am Boulevard');
    b.spawn = { x: -64, y: 0.4, z: 56, yaw: 0.5 };
    const A2 = block(b, -86, 45, Math.PI / 2, {
      len: 22,
      style: 'stalin',
      floors: 6,
      tint: [0.96, 0.82, 0.66],
      lit: 0.22,
      entries: [{ bay: 3, num: 1, stair: false }],
    });
    void A2;
    const A3 = archHouse(b, -66, 24.5, Math.PI + 0.0, {
      len: 40,
      gap: 4,
      style: 'stalin',
      floors: 5,
      tint: [1, 0.88, 0.7],
      lit: 0.2,
      entries: [{ bay: 1, num: 1, stair: false }],
      label: 'Бульвар, 7',
    });
    void A3;
    for (const [x, z] of [
      [-60, 44],
      [-74, 60],
      [-48, 58],
    ])
      tree(b, x, z, 7);
    bench(b, -66, 46, 0.4);
    b.locker(A.front(12, 0.36), 0, 0, 0);
    b.locker(b.frame(-46.6, 34, Math.PI / 2), 0, 0, 0);
    utility(b, b.frame(-54, 64, 0), 0, 0);
    for (let z = 90; z > 18; z -= 10) {
      for (const s of [-1, 1]) tree(b, -29 + s * 3.2, z, 7, false);
      if (z % 20 === 10) bench(b, -26.4, z - 5, -Math.PI / 2);
    }
    lampRow(b, [-29, 92], [-29, 20], 5, 0.01, { kind: 1, h: 4.8, int: 30, range: 19, color: GOLD });
    // Suedost: zweiter Wohnblock, Hof
    const C = block(b, 8, 76, Math.PI, {
      len: 48,
      style: 'stalin',
      floors: 5,
      tint: [0.94, 0.8, 0.68],
      lit: 0.24,
      entries: [
        { bay: 3, num: 1, stair: false },
        { bay: 9, num: 2, dado: DADO.red, name: 'Дом 5, подъезд 2' },
      ],
      label: 'Дом 5',
    });
    stairPoster(b, C.doors.get(2)!, C.zones.get(2)!, 5, 2, 'Zweites Wohnhaus, Flur');
    const E = archHouse(b, 14, 26, Math.PI, {
      len: 58,
      gap: -6,
      style: 'stalin',
      floors: 6,
      tint: [1, 0.84, 0.64],
      lit: 0.22,
      entries: [{ bay: 2, num: 1, stair: false }],
      shop: { bays: [5, 7], name: 'ГАСТРОНОМ' },
      label: 'ул. Горького, 14',
    });
    void E;
    block(b, 80, 34, -Math.PI / 2, {
      len: 44,
      style: 'stalin',
      floors: 6,
      tint: [0.9, 0.78, 0.66],
      lit: 0.2,
      entries: [
        { bay: 3, num: 1, stair: false },
        { bay: 9, num: 2, stair: false },
      ],
      label: 'Дом 16',
    });
    fence(
      b,
      [
        [44.6, 25],
        [52, 24],
      ],
      'iron',
      2.4,
    );
    mosaicWall(b, 44, 62, -0.6, 'metro', 7, 3.6);
    for (const [x, z] of [
      [20, 44],
      [38, 40],
      [-4, 56],
      [50, 58],
      [40, 76],
    ])
      tree(b, x, z, 7, b.r() < 0.4);
    bench(b, 14, 46, 0.2);
    trash(b, b.frame(-10, 60, 0), 0, 0);
    b.locker(b.frame(-12, 40, Math.PI), 0, 0, 0);
    b.locker(b.frame(68.4, 50, -Math.PI / 2), 0, 0, 0);
    // Denkmalplatz
    const m = new Frame(-6, 0, -26, 0);
    b.flatten(m, 0, 0, 8, 8, 2);
    monument(b, m, 'lenin', { h: 4.2, s: 2.9, text: 'ЛЕНИН' });
    b.landmarks.push({ x: -6, z: -26, name: 'ПАМЯТНИК' });
    const pb = board(b, 12, -14, 0.4, 'ВЕЧЕРНИЙ ВЕСТНИК', 2.6);
    b.poster(2, pb, 0, 1.5, 0.01, 0, 'Anschlagtafel am Denkmalplatz');
    for (let i = 0; i < 6; i++) {
      flagpole(b, -26 + i * 2.6, -12.4);
      flagpole(b, 18 + i * 2.6, -12.4);
    }
    for (const s of [-1, 1]) {
      spruce(b, -6 + s * 13, -34, 7.5);
      spruce(b, -6 + s * 17, -36, 8);
    }
    honorBoard(b, 22, -30, -0.5, 'СЛАВА ТРУДУ', 6);
    sodaMachine(b, b.frame(-22, -42.8, 0), 0, 0);
    sodaMachine(b, b.frame(-21, -42.8, 0), 0, 0);
    kiosk(b, 34, -14, -0.3, 'СОЮЗПЕЧАТЬ', [0.42, 0.24, 0.18]);
    streetBanner(b, -10, 4, Math.PI / 2, 15, 'СЛАВА ВЕЛИКОМУ ОКТЯБРЮ!', 6.2);
    streetBanner(b, 40, 2.6, Math.PI / 2, 15, 'МИР НАРОДАМ', 6.2);
    // Metro: Rundpavillon
    const M = new Frame(-46, 0, -28, 0);
    b.flatten(M, 0, 0, 13, 13, 3);
    const Mh = hall(b, -46, -28, Math.PI / 2, {
      w: 13,
      d: 11,
      h: 5.4,
      mat: 'marble',
      tint: [0.92, 0.84, 0.72],
      name: 'Вестибюль метро',
      lit: 0.8,
      front: [
        { x: -3.2, y: 0.08, w: 1.7, h: 2.6, k: 'hole' },
        { x: 3.2, y: 0.08, w: 1.7, h: 2.6, k: 'hole' },
        { x: 0, y: 0.6, w: 2.4, h: 3.2, k: 'shop', lit: true },
      ],
      left: [{ x: 0, y: 1.2, w: 3, h: 2.6, k: 'shop', lit: true }],
      right: [{ x: 0, y: 1.2, w: 3, h: 2.6, k: 'shop', lit: true }],
      rooms: [{ x0: -6.1, x1: 6.1, z0: -5.2, z1: 5.1, h: 4.6, floor: 'marble', wall: 'marble', tint: [0.86, 0.78, 0.68], dado: DADO.none }],
      gaps: [
        { x0: -4.05, x1: -2.35, z0: 5.1, z1: 5.5, h: 2.6, door: 'glass' },
        { x0: 2.35, x1: 4.05, z0: 5.1, z1: 5.5, h: 2.6, door: 'glass' },
      ],
      plan: { int: 1.3, light: GOLD },
    });
    b.lathe(
      Mh.f,
      'plaster2',
      0,
      0,
      [
        [4.8, 5.4],
        [4.8, 6.6],
        [4.4, 7],
        [2.6, 8.6],
        [0.01, 9.2],
      ],
      28,
      [0.9, 0.82, 0.7],
    );
    for (const q of [0, Math.PI]) b.sign(Mh.f.sub(0, 0, 0, q), 'М', 'neon', 0, 10.4, 0, 2.2, 2.2);
    b.box(Mh.f, 'metal', 0, 9.6, 0, 0.14, 1.2, 0.14, { tint: [0.2, 0.2, 0.2] });
    b.sign(Mh.F, 'МЕТРО', 'neon', 0, 4.5, 0.08, 4.6, 0.9);
    for (const x of [-5.4, -1.6, 1.6, 5.4]) column(b, Mh.F, x, 0.9, 0, 4.9, 0.3, 'marble', [0.9, 0.82, 0.7]);
    b.box(Mh.F, 'marble', 0, 5.1, 0.8, 13, 0.5, 1.9, { tint: [0.9, 0.82, 0.7] });
    b.label('М', -46, -28, 22);
    b.poster(3, Mh.L, 4.0, 1.6, 0.02, 0, 'Metroeingang');
    b.lamp(Mh.F, 0, 3.4, 2.4, GOLD, 18, 14);
    b.within(Mh.zone, () => {
      const g = Mh.f;
      b.sign(g, 'metro', 'mosaic', 0, 2.6, -5.17, 6.4, 2.8);
      for (const s of [-1, 1]) {
        b.box(g, 'marble', s * 1.9, 0.62, -2.2, 0.3, 1.0, 4, { tint: [0.6, 0.5, 0.42] });
        b.solid(g, s * 1.9, -2.2, 0.3, 4, 0, 1.4, { see: true });
      }
      b.box(g, 'metal', 0, 1.3, -0.2, 3.5, 2.3, 0.05, { tint: [0.3, 0.32, 0.3] });
      b.solid(g, 0, -0.2, 3.6, 0.1, 0, 2.6);
      b.sign(g, 'ПРОХОДА НЕТ', 'plate', 0, 1.6, -0.17, 1.6, 0.34);
      b.locker(g, 5.7, 0.12, -3.6, -Math.PI / 2);
      b.locker(g, -5.7, 0.12, -3.6, Math.PI / 2);
      notice(b, g, 6.08, 1.9, 1.4, -Math.PI / 2, 1.8, 1.2, 'СХЕМА ЛИНИЙ');
    });
    // Lichtspielhaus
    const K = hall(b, 76, -26, -Math.PI / 2, {
      w: 28,
      d: 18,
      h: 9,
      mat: 'stone',
      tint: [0.98, 0.86, 0.7],
      name: 'Кинотеатр «Заря»',
      kind: 'culture',
      ped: true,
      plinth: 0.8,
      lit: 0.45,
      front: [
        ...row(7, 28, 1.6, 1.7, 2.8, 'win3', { skip: [2, 3, 4] }),
        { x: 0, y: 0.78, w: 2.4, h: 2.8, k: 'hole' },
        ...row(7, 28, 5.8, 1.7, 2, 'win3'),
      ],
      left: row(3, 18, 5.8, 1.6, 2, 'win3'),
      right: row(3, 18, 5.8, 1.6, 2, 'win3'),
      rooms: [{ x0: -10, x1: 10, z0: -2, z1: 8.7, h: 5, floor: 'terr', wall: 'plaster2', tint: [0.9, 0.76, 0.6], dado: DADO.red }],
      gaps: [{ x0: -1.2, x1: 1.2, z0: 8.7, z1: 9, h: 2.75, door: 'glass', double: true }],
      plan: { y: 0.8, int: 1.3, light: GOLD },
    });
    portico(b, K.F, 14, 0.8, 5.6, 6, 3.2, { mat: 'stone', title: 'КИНОТЕАТР «ЗАРЯ»', tint: [1, 0.9, 0.74] });
    b.label('КИНО', 76, -26, 13, Math.PI / 2);
    b.within(K.zone, () => {
      const g = K.f;
      b.poster(4, g, 6.4, 2.4, -1.98, 0, 'Foyerwand des Lichtspielhauses');
      b.sign(g, 'cosmos', 'mosaic', -1.6, 3.4, -1.97, 8.4, 3.4);
      for (const s of [-1, 1])
        for (const z of [1.6, 6]) {
          b.lathe(
            g,
            'marble',
            s * 6.4,
            z,
            [
              [0.4, 0.8],
              [0.32, 1.2],
              [0.3, 5.4],
              [0.42, 5.8],
            ],
            14,
            [0.62, 0.46, 0.4],
          );
          b.solid(g, s * 6.4, z, 0.64, 0.64, 0, 6);
        }
      b.locker(g, 9.6, 0.8, 0.2, -Math.PI / 2);
      b.prop('sofa_02', g, -9.1, 0.8, 3.6, Math.PI / 2, { s: 1, box: [1.4, 0.8, 0.9] });
      b.prop('marble_bust_01', g, -8.8, 1.95, 7.4, 2.4, { s: 1.4 });
      b.box(g, 'graniteW', -8.8, 1.36, 7.4, 0.7, 1.15, 0.7, { tint: [0.6, 0.55, 0.54] });
      b.solid(g, -8.8, 7.4, 0.7, 0.7, 0, 2.4);
    });
    for (const x of [-11, 11]) b.lamp(K.F, x, 0.9, 4.2, GOLD, 20, 14, { kind: 'accent' });
    // Oeffentlicher Untergang unter der Hauptstrasse
    const U = underpass(b, 22, 4, 9.6, { w: 4, depth: 3.5, run: 6.4 });
    b.within(U.zone, () => {
      const g = U.f;
      b.poster(6, g, -1.98, -1.95, -2.4, Math.PI / 2, 'Öffentlicher Untergang');
      b.sign(g, 'К АРХИВУ', 'street', 1.98, -1.3, 4, 2, 0.34, -Math.PI / 2);
      b.locker(g, 1.66, -3.5, -4.6, -Math.PI / 2);
      b.prop('metal_trash_can', g, 1.6, -3.5, 1, 0.3, { s: 1, box: [0.7, 0.5, 0.9] });
    });
    // Archiv: Vorraum, Gang, Bueros, Aktenraum, letzte Wand
    const y0 = 1.0,
      H = hall(b, 16, -66, 0, {
        w: 66,
        d: 32,
        h: 13,
        mat: 'stone',
        tint: [0.98, 0.84, 0.68],
        name: 'Государственный архив',
        kind: 'culture',
        ped: true,
        plinth: y0,
        plinthMat: 'graniteW',
        lit: 0.3,
        front: [
          ...row(17, 66, 2, 1.7, 3, 'win3', { skip: [7, 8, 9] }),
          { x: 0, y: y0 - 0.02, w: 2.6, h: 3, k: 'hole' },
          ...row(17, 66, 7.4, 1.7, 2.8, 'win3'),
        ],
        right: [...row(6, 32, 2, 1.6, 3, 'win3', { skip: [2] }), { x: -1.5, y: y0 - 0.02, w: 1.7, h: 2.4, k: 'hole' }],
        left: [
          ...row(6, 32, 7.4, 1.6, 2.8, 'win3'),
          { x: -9, y: y0 - 0.02, w: 1.7, h: 2.4, k: 'hole' },
          { x: 1.5, y: y0 - 0.02, w: 1.7, h: 2.4, k: 'hole' },
        ],
        back: row(17, 66, 7.4, 1.7, 2.8, 'win3'),
        rooms: [
          {
            x0: -10,
            x1: 10,
            z0: 3.4,
            z1: 15.7,
            h: 6,
            floor: 'marble',
            wall: 'plaster2',
            tint: [0.86, 0.7, 0.54],
            dado: [0.42, 0.16, 0.14],
          },
          { x0: -32, x1: 32, z0: 0, z1: 3, h: 3.4, floor: 'lino', dado: DADO.green },
          { x0: 12, x1: 22, z0: 3.4, z1: 12, h: 3.2, floor: 'woodF', dado: DADO.ochre },
          { x0: -24, x1: -14, z0: 3.4, z1: 12, h: 3.2, floor: 'woodF', dado: DADO.ochre },
          { x0: -13, x1: 31, z0: -15.4, z1: -0.4, h: 4.4, floor: 'concF', dado: DADO.green },
          {
            x0: -32,
            x1: -13.4,
            z0: -15.4,
            z1: -0.4,
            h: 5.4,
            floor: 'marble',
            wall: 'plaster2',
            tint: [0.7, 0.5, 0.42],
            dado: [0.3, 0.1, 0.1],
          },
        ],
        gaps: [
          { x0: -1.3, x1: 1.3, z0: 15.7, z1: 16, h: 2.95, door: 'glass', double: true },
          { x0: -1, x1: 1, z0: 3, z1: 3.4, h: 2.6 },
          { x0: 15.6, x1: 17.2, z0: 3, z1: 3.4, h: 2.2, door: 'wood' },
          { x0: -19.8, x1: -18.2, z0: 3, z1: 3.4, h: 2.2, door: 'wood' },
          { x0: 24, x1: 25.7, z0: -0.4, z1: 0, h: 2.3, door: 'steel' },
          { x0: -11, x1: -9.3, z0: -0.4, z1: 0, h: 2.3, door: 'steel' },
          { x0: -13.4, x1: -13, z0: -13.6, z1: -11.9, h: 2.3, door: 'steel' },
          { x0: -33, x1: -32, z0: -9.85, z1: -8.15, h: 2.35 },
          { x0: -33, x1: -32, z0: 0.65, z1: 2.35, h: 2.35 },
          // Ostende: Tuer zum Ladehof
          { x0: 32, x1: 33, z0: 0.65, z1: 2.35, h: 2.35 },
        ],
        plan: { y: y0, int: 1.05, light: [1, 0.76, 0.5] },
      });
    portico(b, H.F, 26, y0, 7.4, 8, 4.6, { mat: 'stone', title: 'ГОСУДАРСТВЕННЫЙ АРХИВ', tint: [1, 0.88, 0.72] });
    b.label('ГОСУДАРСТВЕННЫЙ АРХИВ', 16, -72, 14);
    for (const x of [-24, -14, 14, 24]) b.lamp(H.F, x, 0.9, 5.6, x % 24 ? GOLD : [1, 0.3, 0.2], 24, 16, { kind: 'accent' });
    for (const s of [-1, 1]) wallBanner(b, H.F, s * 21, 6.35, 0.05, 11, 0.9, s < 0 ? 'ХРАНИТЬ ВЕЧНО' : 'НАРОД ПОМНИТ');
    b.within(H.zone, () => {
      const g = H.f;
      b.poster(7, g, 9.98, y0 + 1.7, 8, -Math.PI / 2, 'Archivvorraum');
      for (const s of [-1, 1])
        for (const z of [6.4, 12.4]) {
          b.lathe(
            g,
            'marble',
            s * 5.6,
            z,
            [
              [0.44, y0],
              [0.36, y0 + 0.4],
              [0.33, y0 + 5.4],
              [0.48, y0 + 6],
            ],
            16,
            [0.56, 0.4, 0.36],
          );
          b.solid(g, s * 5.6, z, 0.72, 0.72, 0, 7);
        }
      b.box(g, 'woodD', -7, y0 + 0.55, 9.4, 1, 1.1, 4.4, { tint: [0.5, 0.34, 0.24] });
      b.solid(g, -7, 9.4, 1, 4.4, 0, 2.2, { see: true });
      b.prop('sofa_02', g, 8.6, y0, 13.6, -Math.PI / 2, { s: 1, box: [1.4, 0.8, 0.9] });
      b.sign(g, 'emblem', 'relief', 0, y0 + 4.4, 3.44, 2, 2);
      b.locker(g, -9.6, y0, 14.8, Math.PI / 2);
      for (const x of [-28, -10, 8, 28]) b.prop('painted_wooden_bench', g, x, y0, 2.6, Math.PI, { s: 1, box: [1.5, 0.5, 0.9] });
      b.locker(g, 29.4, y0, 0.36, 0);
      b.locker(g, -27, y0, 0.36, 0);
      wallPhone(b, g.sub(9.98, y0, 5.2, -Math.PI / 2), [16, -46], [16, -64.6]);
      guardPlan(b, g.sub(-14.02, y0, 5, -Math.PI / 2));
      desk(b, g, 19, y0, 9.4, 0.1, true);
      shelfRow(b, g, 13, 21, y0, 11.6, Math.PI, 5);
      desk(b, g, -20, y0, 9, -0.1);
      shelfRow(b, g, -23.4, -15, y0, 11.6, Math.PI, 5);
      coats(b, g, -24, y0, 6, Math.PI / 2, 5);
      innerWindow(b, g, 12.02, y0 + 1.7, 7, Math.PI / 2);
      radiator(b, g, -14, y0, 8, -Math.PI / 2);
      for (const [z, a, c] of [
        [-2.9, -8, 22],
        [-5.6, -11, 27],
        [-8.3, -8, 22],
        [-11, -11, 27],
      ] as const)
        shelfRow(b, g, a, c, y0, z, z === -5.6 || z === -11 ? Math.PI : 0, Math.round((c - a) / 1.62));
      b.poster(8, g, 30.98, y0 + 1.65, -9.6, -Math.PI / 2, 'Aktenraum');
      b.locker(g, 30.6, y0, -13.4, -Math.PI / 2);
      b.locker(g, -12.6, y0, -7.4, Math.PI / 2);
      b.prop('wooden_ladder', g, 8, y0, -4.2, 0.6, { s: 1 });
      table(b, g, 26, y0, -13.6, 0.2);
      b.box(g, 'plaster2', -22.7, y0 + 2.7, -15.1, 9, 5.2, 0.5, { tint: [0.5, 0.12, 0.1] });
      b.solid(g, -22.7, -15.1, 9, 0.5, 0, 8);
      b.poster(9, g, -22.7, y0 + 1.85, -14.83, 0, 'Die letzte Archivwand', 1.0, 1.5);
      b.sign(g, 'ДЕЛО № 90', 'gold', -22.7, y0 + 3.6, -14.83, 3.6, 0.6);
      b.lamp(g, -22.7, y0 + 4.2, -12.6, [1, 0.62, 0.4], 16, 11);
      for (const s of [-1, 1]) {
        b.prop('GreenChair_01', g, -22.7 + s * 5.4, y0, -11, -s * 0.8, { s: 1, box: [0.7, 0.7, 0.9] });
        b.lathe(
          g,
          'marble',
          -22.7 + s * 6.4,
          -5,
          [
            [0.44, y0],
            [0.36, y0 + 0.4],
            [0.33, y0 + 4.8],
            [0.48, y0 + 5.4],
          ],
          16,
          [0.5, 0.34, 0.3],
        );
        b.solid(g, -22.7 + s * 6.4, -5, 0.72, 0.72, 0, 7);
      }
      b.locker(g, -15, y0, -0.76, Math.PI);
    });
    b.within(H.zone, () => {
      b.door(H.f, -32.6, y0, -9, Math.PI / 2, 1.7, 2.35, 'steel', { locked: 'exit' });
      // Westtuer des Flurs: der Umweg durch die Registratur
      b.door(H.f, -32.6, y0, 1.5, Math.PI / 2, 1.7, 2.35, 'steel', { locked: 'exit' });
    });
    // Fluchtweg: Rampe, Lichthof, letzte Durchfahrt
    for (const q of [-9, 1.5]) {
      const w = H.L.sub(q, 0, 0);
      b.box(w, 'concrete', 0, y0 / 2, 1.4, 3, y0, 2.8, { tint: [0.6, 0.58, 0.56], skip: 'b' });
      b.walk(w, 0, 1.4, 3, 2.86, y0, y0, 'concrete');
      b.solid(w, 0, 1.4, 3, 2.7, -1, y0 - 0.04, { see: true });
      b.box(w, 'concrete', 0, y0 / 2 - 0.1, 4.5, 3, 0.2, 3.6, { rx: Math.atan2(y0, 3.4), tint: [0.55, 0.53, 0.5] });
      b.walk(w, 0, 4.5, 3, 3.5, y0, 0, 'concrete');
      for (const s of [-1.55, 1.55]) b.solid(w, s, 3.1, 0.1, 6.2, -1, 2.1, { see: true });
      b.lamp(w, 0, 3.4, 1.4, [1, 0.34, 0.2], 14, 12, { group: 'exit' });
      b.box(w, 'glow', 0, 3.6, 0.08, 1.2, 0.12, 0.08, { tint: [1, 0.24, 0.12] });
    }
    fence(
      b,
      [
        [-17.6, -50],
        [-74, -50],
      ],
      'concrete',
      3.2,
    );
    fence(
      b,
      [
        [-74, -50],
        [-74, -94],
      ],
      'concrete',
      3.2,
    );
    fence(
      b,
      [
        [-17.6, -82.4],
        [-17.6, -94],
      ],
      'concrete',
      3.2,
    );
    fence(
      b,
      [
        [-34, -58.6],
        [-34, -82],
      ],
      'concrete',
      3,
    );
    fence(
      b,
      [
        [-52, -94],
        [-52, -62],
      ],
      'concrete',
      3,
    );
    lightMast(b, -43, -91.4, 10.4, 0);
    // Diensttelefon am ersten Haus: es ruft den Posten aus der Durchfahrt weg
    wallPhone(b, b.frame(-78.9, 46.5, Math.PI / 2), [-76.6, 46.4], [-70, 36]);
    b.lamp(b.frame(-78.9, 46.5, Math.PI / 2), 0, 2.4, 0.5, [1, 0.78, 0.5], 6, 6);
    // Deckung vor der Westtuer: Aktenkisten und ein abgestellter Lieferwagen
    crates(b, b.frame(-24.6, -60.4, 0.4), 0, 0);
    crates(b, b.frame(-28.4, -57.4, 1.2), 0, 0);
    const co = new Frame(-63, 0, -54, 0);
    b.flatten(co, 0, 0, 5, 3, 1);
    b.box(co, 'brickR', 0, 1.6, -0.6, 4, 3.2, 0.4, { tint: [0.5, 0.4, 0.36] });
    b.solid(co, 0, -0.6, 4, 0.4, 0, 3.2);
    coats(b, co, 0, 0.1, -0.3, 0, 1);
    // Die Lampe haengt an einem Ausleger auf der Mauer
    b.box(co, 'metal', 0, 3.5, -0.6, 0.07, 0.62, 0.07, { tint: [0.2, 0.2, 0.2] });
    b.box(co, 'metal', 0, 3.78, -0.3, 0.05, 0.05, 0.66, { tint: [0.2, 0.2, 0.2] });
    b.lamp(co, 0, 3.4, 1, [1, 0.74, 0.42], 20, 14, { group: 'exit', kind: 'street' });
    b.lathe(
      co,
      'glow',
      0,
      0.4,
      [
        [0.001, 3.42],
        [0.09, 3.52],
        [0.04, 3.74],
      ],
      10,
      [1, 0.74, 0.42],
    );
    b.exit = { x: -63, y: 0, z: -55.4 + 3.4, r: 2.6 };
    lamps(
      b,
      [
        [-26, -60, 1.57],
        [-26, -84, 1.57],
        [-43, -86, 0],
        [-43, -58, Math.PI],
        [-60, -88, 0],
        [-68, -70, 1.57],
      ],
      { kind: 2, group: 'exit', int: 22 },
    );
    block(b, -84, -30, Math.PI / 2, {
      len: 32,
      style: 'stalin',
      floors: 6,
      tint: [0.92, 0.78, 0.66],
      lit: 0.18,
      entries: [{ bay: 4, num: 1, stair: false }],
    });
    bus(b, -70, 2, 0.02, [0.7, 0.22, 0.14]);
    car(b, 0, 1.6, 0.02, [0.1, 0.1, 0.11], true);
    car(b, 66, -20, Math.PI / 2, [0.1, 0.1, 0.11], true);
    car(b, -36.6, 50, Math.PI / 2, [0.46, 0.42, 0.34]);
    phoneBooth(b, b.frame(-16, 15, Math.PI), 0, 0);
    phoneBooth(b, b.frame(-14.6, 15, Math.PI), 0, 0);
    lampRow(b, [-92, 5.6], [92, 2.2], 7, 9.2, { kind: 1, h: 5, int: 34, range: 21, color: GOLD });
    lampRow(b, [-92, 5.6], [92, 2.2], 7, -9.6, { kind: 1, h: 5, int: 34, range: 21, color: GOLD });
    lamps(
      b,
      [
        [-30, -36, 0.4],
        [10, -40, 0],
        [-30, -16, 1.4],
        [38, -34, -0.8],
      ],
      { kind: 1, h: 4.8, color: WHITEL },
    );
    lamps(
      b,
      [
        [-66, 40, 1],
        [-46, 50, -1],
        [6, 52, 2.6],
        [36, 46, -1],
        [60, 66, 1],
        [28, 66, 0.4],
        [60, -44, 1.4],
      ],
      { kind: 2, int: 22 },
    );
    b.locker(b.frame(51, -42.6, 0), 0, 0, 0);
    tree(b, 48, -30, 7, false);
    perimeter(
      b,
      [
        [-94, 16],
        [-94, 94],
        [-39, 94],
      ],
      'iron',
      2.8,
    );
    perimeter(
      b,
      [
        [-19, 94],
        [94, 94],
        [94, 10],
      ],
      'iron',
      2.8,
    );
    perimeter(
      b,
      [
        [94, -6],
        [94, -60],
      ],
      'iron',
      2.8,
    );
    perimeter(
      b,
      [
        [94, -69],
        [94, -94],
        [-94, -94],
        [-94, -6],
      ],
      'concrete',
      3,
    );
    closedRoad(b, -92, 5.8, Math.PI / 2, 20);
    closedRoad(b, 92, 2.4, -Math.PI / 2, 16);
    closedRoad(b, 91.6, -64.4, -Math.PI / 2, 9);
    closedRoad(b, -29, 92.4, 0, 20);
    tower(b, -128, 92, 1.1);
    tower(b, 136, -20, 1.2);
    tower(b, 60, -170, 1.3);
    for (const [x, z, y, w2, h] of [
      [-124, 10, 1.57, 60, 28],
      [124, 60, 1.57, 60, 30],
      [20, 122, 0, 80, 28],
      [-60, -122, 0, 60, 28],
    ] as const)
      farBlock(b, x, z, y, w2, h, 16, 0.2, [0.4, 0.33, 0.28]);
    quarter(b);
    b.batteries.push({ x: 60, y: 0.4, z: 78 }, { x: -52, y: 0.4, z: 76 }, { x: H.f.px(20, -13.4), y: y0 + 0.4, z: H.f.pz(20, -13.4) });
    b.patrol = [
      at(b, -40, 14),
      at(b, -29, 50),
      at(b, 30, 13),
      at(b, 0, -20),
      at(b, 40, -28),
      at(b, 64, -40),
      at(b, 30, 50),
      at(b, 54, 30),
      at(b, -56, 46),
      at(b, -30, -40),
      at(b, 62, 12),
      at(b, -6, 48),
    ];
    b.watch = [
      at(b, -48, 10),
      at(b, -20, 20),
      at(b, 10, -6),
      at(b, -24, -24),
      at(b, 30, -40),
      at(b, 58, -14),
      at(b, 44, 50),
      at(b, 0, 58),
      at(b, -70, 44),
      at(b, 60, 24),
      at(b, -30, 74),
      at(b, 40, 66),
    ];
  },
};
