import type { LevelDef } from '../types';
import { at } from '../types';
import { night } from './night';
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
  flagpole,
  garages,
  kiosk,
  monument,
  mound,
  phoneBooth,
  rails,
  SODA,
  spruce,
  tree,
  truck,
  utility,
  WHITEL,
} from '../../world/kit-props';
import { block, hall, portico, row } from '../../world/kit-building';
import { Frame } from '../../world/builder';
import { DADO, innerWindow, notice, radiator } from '../../world/kit-interior';
import { closedRoad, coats, desk, exitGate, lampRow, lamps, perimeter, shelfRow, table } from '../common';
import { smooth } from '../../engine/math';
import { ice, izba } from '../../world/kit-omsk';
import { lancet, trolley } from '../../world/kit-ural';
import {
  bellTower,
  canal,
  checkpoint,
  circus,
  domes,
  echoArch,
  footbridge,
  kremlinWall,
  mosque,
  roundTower,
  soyembika,
  spasskaya,
} from '../../world/kit-kazan';

const H = Math.PI / 2,
  /** Kremlhuegel und Bett des Bulak-Kanals */ HILL = 3.4,
  BED = -2.35,
  CX = -58;
const base = (x: number, z: number): number => {
  const d = Math.hypot(Math.max(0, x + 17), Math.max(0, z + 35)),
    hill = HILL * (1 - smooth(0.6, 9.4, d)),
    k = (1 - smooth(3.7, 4.3, Math.abs(x - CX))) * smooth(-12, -4, z) * (1 - smooth(76, 85, z));
  return hill + BED * k;
};
/** 20 — КАЗАНЬ «Последняя ночь». Geheimes Nachspiel: Kreml auf dem Huegel, Kanal, Altstadt, Schwarzer See, Universitaet. */
export const level: LevelDef = {
  num: 20,
  id: 'l20',
  slug: '20-kazan',
  seed: 19761231,
  date: '31. XII. 1976 · 23:12',
  city: { de: 'Kasan', en: 'Kazan', ru: 'Казань' },
  title: { de: 'Die letzte Nacht', en: 'The Last Night', ru: 'Последняя ночь' },
  mechanicText: {
    de: 'Die geschlossene Stadt: Zwei Kontrollstellen stehen immer, und sie ziehen um. Hör, wohin.',
    en: 'The closed city: two checkpoints are always up, and they move. Listen where to.',
    ru: 'Закрытый город: два поста стоят всегда, и они переходят. Слушай куда.',
  },
  intro: {
    de: 'Auf dem Fahrplan stand keine Stadt mehr. Ich stieg trotzdem aus.',
    en: 'There was no city left on the timetable. I got off all the same.',
    ru: 'В расписании городов больше не было. Я всё равно вышел.',
  },
  outro: {
    de: 'Er hielt mir die Tür auf. „Steigen Sie ein“, sagte er. „Wir sind fertig mit Ihnen.“',
    en: 'He held the door open for me. “Get in,” he said. “We have finished with you.”',
    ru: 'Он открыл мне дверь. «Садитесь, — сказал он. — Мы с вами закончили».',
  },
  exitText: {
    de: 'Zum Kontrollposten im Osten! Dort steht ein Wagen.',
    en: 'To the checkpoint in the east! There is a car waiting.',
    ru: 'К восточному КПП! Там ждёт машина.',
  },
  env: {
    fog: [0.06, 0.066, 0.084],
    fogDensity: 0.0178,
    skyTop: [0.006, 0.008, 0.018],
    skyLow: [0.066, 0.074, 0.104],
    hemiSky: [0.34, 0.4, 0.56],
    hemiGround: [0.17, 0.18, 0.24],
    hemi: 0.48,
    moon: [0.6, 0.68, 0.9],
    moonInt: 0.4,
    moonDir: [0.36, 0.66, 0.5],
    weather: 'snow',
    precip: 0.2,
    wind: [0.5, 0.2],
    wet: 0.5,
    snowCover: 0.86,
    groundTex: 'snow_02',
    roadTex: 'asphalt_snow',
    paveTex: 'cobblestone_floor_04',
    pathTex: 'snow_field_aerial',
    sat: 0.88,
    tint: [0.97, 0.99, 1.07],
    gain: 1.12,
    ambience: 'amb_snow',
    amb2: 'amb_city',
    echo: 0.44,
    vis: 38,
  },
  civil: 0.8,
  dress: {
    mail: 2,
    speakers: 4,
    laundry: 1,
    props: [
      ['Barrel_01', 3, [0.6, 0.6, 0.9]],
      ['covered_car', 1, [4.4, 1.9, 1.4]],
    ],
  },
  terrain: { half: 92, base, drift: 0.3, berm: 0.18, ground: 'snow', pathSurf: 'stone', roadSurf: 'snow' },
  mods: { sight: 0.9, hearing: 0.96 },
  night,
  build(b) {
    b.path('road', 10, [30, -95], [30, 95]);
    b.path('pave', 3, [23.4, -92], [23.4, 92]);
    b.path('pave', 3, [36.6, -92], [36.6, 92]);
    b.path('road', 8.4, [-95, 8], [95, 8]);
    b.path('pave', 2.6, [-40, 2.4], [76, 2.4]);
    b.path('pave', 2.6, [-40, 13.6], [76, 13.6]);
    b.path('pave', 9, [-8, -18], [-8, 94]);
    b.path('path', 2.6, [-48, -12], [-48, 90]);
    b.path('path', 2.6, [-68, -18], [-68, 90]);
    b.path('path', 2.4, [-16, -70], [0, -84], [22, -84]);
    b.path('path', 2.4, [-14, -70], [22, -70]);
    b.path('path', 2.2, [34, -52], [72, -52], [84, -40], [80, -6], [74, 4]);
    b.path('path', 2.2, [42, -24], [50, -22], [56, -33], [80, -33]);
    b.path('path', 2.2, [50, -22], [50, -6], [64, 2]);
    b.path('pave', 4, [-34, -32], [-34, -60]);
    b.path('path', 2.6, [-34, -56], [-60, -56], [-62, -60]);
    b.path('path', 2.4, [-34, -58], [-19, -70]);
    b.plaza('pave', [-46, -31], [-4, -31], [-4, -13], [-46, -13]);
    b.plaza('pave', [43, 22], [82, 22], [82, 44], [43, 44]);

    // ---------------------------------------------------------------- Start: Ring der Strassenbahn im Suedosten
    const St = busStop(b, 41.4, 82, -H, 'КОЛЬЦО', { mosaic: true, tint: [0.56, 0.7, 0.66] });
    void St;
    b.spawn = { x: 39.6, y: 0.3, z: 76, yaw: 0.5 };
    rails(
      b,
      [
        [28.3, -96],
        [28.3, 96],
      ],
      false,
    );
    rails(
      b,
      [
        [31.7, -96],
        [31.7, 96],
      ],
      false,
    );
    bus(b, 31.7, 66, H, [0.6, 0.16, 0.12], true);
    trolley(b, new Frame(30, 0, 0, H), [-86, -64, -44, -18, -2, 20, 46, 60, 76, 90], [-1.7, 1.7], 5.6);

    // ---------------------------------------------------------------- Kreml
    for (const [a, c] of [
      [
        [-91, -36],
        [-38.8, -36],
      ],
      [
        [-29.2, -36],
        [-18, -36],
      ],
      [
        [-18, -36],
        [-18, -68.2],
      ],
      [
        [-18, -71.8],
        [-18, -91],
      ],
    ] as [[number, number], [number, number]][])
      kremlinWall(b, a, c, 5.4, HILL);
    roundTower(b, -18, -36, HILL, 3.6, 8.4);
    roundTower(b, -62, -36, HILL, 3.4, 8);
    spasskaya(b, -34, -36, 0, HILL);
    checkpoint(b, -34, -36, 0, 3.7, 1);
    b.label('КРЕМЛЬ', -52, -64, 14);
    // Mauerbruch im Osten: Geruest und Schutt, offen und dunkel
    for (const s of [-1, 1]) {
      const g = new Frame(-18, HILL, -70 + s * 1.9, 0);
      for (let i = 0; i < 4; i++)
        b.box(g, 'graniteW', (b.r() - 0.5) * 1.6, 0.3 + i * 0.5, s * 0.2, 0.9 + b.r() * 0.6, 0.5, 0.7, {
          tint: [0.86, 0.85, 0.82],
          ry: b.r(),
        });
    }
    b.lamp(new Frame(-16, 0, -74, 0), 0, 4.4, 0, SODA, 9, 12);
    soyembika(b, -72, -72, HILL);
    b.label('СЮЮМБИКЕ', -72, -72, 10);
    const nb = board(b, -61.6, -64.6, 0.9, 'ЕҢ СОҢГЫ ТӨН', 2.2);
    b.poster(9, nb, 0, 1.5, 0.01, 0, 'Am Fuß des Söyembikä-Turms');
    const Ca = hall(b, -70, -49, H, {
      w: 18,
      d: 13,
      h: 7.4,
      mat: 'plaster2',
      tint: [0.96, 0.95, 0.92],
      name: 'Архив в соборе',
      kind: 'culture',
      lit: 0.2,
      front: [{ x: 0, y: 0.08, w: 1.9, h: 2.6, k: 'hole' }],
      back: [],
      left: [{ x: 0, y: 0.08, w: 1.5, h: 2.2, k: 'hole' }],
      rooms: [
        { x0: -8.6, x1: 8.6, z0: -1.2, z1: 6.1, h: 6.4, floor: 'terr', wall: 'plaster2', tint: [0.72, 0.68, 0.6], dado: DADO.none },
        { x0: -8.6, x1: 8.6, z0: -6.1, z1: -1.6, h: 3.4, floor: 'tile', dado: DADO.ochre },
      ],
      gaps: [
        { x0: -0.9, x1: 0.9, z0: 6.1, z1: 6.5, h: 2.5, door: 'wood', double: true },
        { x0: 4, x1: 5.5, z0: -1.6, z1: -1.2, h: 2.3, door: 'wood' },
        { x0: -6, x1: -4.5, z0: -1.6, z1: -1.2, h: 2.3, door: 'wood' },
        { x0: -9, x1: -8.6, z0: -0.75, z1: 0.75, h: 2.15, door: 'steel' },
      ],
    });
    domes(b, Ca.f, 7.5);
    for (const S of [Ca.F, Ca.L, Ca.R])
      for (const x of [-5.6, 5.6]) if (Math.abs(x) < (S === Ca.F ? 9 : 6.4)) lancet(b, S, x, 2.6, 1, 2.4, false, [0.88, 0.87, 0.84]);
    b.lamp(Ca.F, 0, 3.2, 1.6, AMBER, 10, 12);
    b.within(Ca.zone, () => {
      const g = Ca.f;
      // Ausgeraeumt und mit Regalen vollgestellt, wie viele Kirchen damals
      for (const x of [-6.4, -2.6, 2.6, 6.4]) shelfRow(b, g, x - 1.3, x + 1.3, 0.12, 1.4, 0, 2);
      shelfRow(b, g, -7.6, 3, 0.12, -5.6, 0, 6);
      desk(b, g, 6.4, 0.12, -3.6, -0.4, true);
      b.locker(g, 8.2, 0.12, 4.6, -H);
      b.locker(g, -8.2, 0.12, -4, H);
      crates(b, g.sub(-7, 0.12, 4.8), 0, 0, 0.3);
      b.sign(g, 'АРХИВ. ВЫНОС ЗАПРЕЩЁН', 'board', 0, 2.8, -1.17, 2.6, 0.7);
    });
    const Pa = hall(b, -40, -76, 0, {
      w: 34,
      d: 13,
      h: 8.4,
      mat: 'plaster2',
      tint: [0.9, 0.84, 0.62],
      name: 'Совет Министров ТАССР',
      kind: 'culture',
      lit: 0.34,
      ped: true,
      front: [
        { x: 0, y: 0.08, w: 1.9, h: 2.5, k: 'hole' },
        ...[-14.4, -11, -7.6, 7.6, 11, 14.4].map((x) => ({ x, y: 1.2, w: 1.5, h: 2, k: 'old' as const })),
        ...[-14.4, -11, -7.6, -4, 4, 7.6, 11, 14.4].map((x) => ({ x, y: 4.9, w: 1.5, h: 2.1, k: 'old' as const, lit: x === 11 })),
      ],
      left: [{ x: 3.2, y: 0.08, w: 1.5, h: 2.2, k: 'hole' }],
      right: [{ x: -2, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }],
      back: [],
      rooms: [
        { x0: -5, x1: 5, z0: -1, z1: 6.1, h: 4, floor: 'terr', dado: DADO.red },
        { x0: -16.6, x1: 16.6, z0: -4, z1: -1.35, h: 3.2, floor: 'parq', dado: DADO.red },
        { x0: 7, x1: 16.6, z0: -1, z1: 6.1, h: 3.2, floor: 'parq', dado: DADO.ochre },
      ],
      gaps: [
        { x0: -0.9, x1: 0.9, z0: 6.1, z1: 6.5, h: 2.4, door: 'wood', double: true },
        { x0: -0.9, x1: 0.9, z0: -1.35, z1: -1, h: 2.4 },
        { x0: 10, x1: 11.5, z0: -1.35, z1: -1, h: 2.2, door: 'wood' },
        { x0: -17, x1: -16.6, z0: -3.95, z1: -2.45, h: 2.15, door: 'steel' },
        { x0: 16.6, x1: 17, z0: 1.35, z1: 2.65, h: 1.35, sill: 0.95 },
      ],
    });
    portico(b, Pa.F, 9, 0.24, 4.2, 4, 2.2, { title: 'СОВЕТ МИНИСТРОВ', tint: [0.97, 0.94, 0.86], emblem: true });
    b.vault('window', new Frame(Pa.f.x, Pa.f.y + 0.12, Pa.f.z, Pa.f.yaw), 16.8, 2, H, 1.2, 0.95, 0.9);
    b.within(Pa.zone, () => {
      const g = Pa.f;
      b.poster(4, g, -12, 1.65, -1.37, Math.PI, 'Flur des Ministerrats im Kreml');
      b.sign(g, 'МИНИСТРЛАР СОВЕТЫ', 'gold', 0, 3.1, -3.96, 4, 0.5);
      b.locker(g, 16.2, 0.12, -2.6, -H);
      b.locker(g, -4.6, 0.12, 5.4, H);
      desk(b, g, 13.6, 0.12, 2.6, 0.2, true);
      shelfRow(b, g, 8, 12, 0.12, 5.8, Math.PI, 2);
      for (let i = 0; i < 6; i++)
        b.box(g, 'woodD', -14.4 + i * 4.4 + (i > 2 ? 2 : 0), 1.15, -3.97, 0.95, 2.06, 0.05, { tint: [0.5, 0.34, 0.24] });
      radiator(b, g, 3, 0.12, 6.06, Math.PI);
      b.box(g, 'rugRed', 0, 0.125, -2.6, 30, 0.02, 1.3);
    });
    // Platz vor dem Kreml: Denkmal fuer Mussa Dschalil (1966)
    const Dz = b.frame(-20, -23, 0.5);
    b.flatten(Dz, 0, 0, 6, 6, 3);
    monument(b, Dz, 'worker', { h: 1.4, s: 2.2, ped: 1, text: 'МУСА ҖӘЛИЛ' });
    for (const x of [-44, -6]) flagpole(b, x, -16);
    lamps(
      b,
      [
        [-44, -28, 0.6],
        [-8, -28, -0.6],
        [-26, -15, 0],
        [-34, -47, 0],
        [-50, -58, 0],
        [-26, -62, 0.8],
      ] as [number, number, number][],
      { kind: 1, int: 24 },
    );

    // ---------------------------------------------------------------- Bulak-Kanal mit zwei Bruecken
    canal(b, CX, -6, 78, 4, BED, [
      [3.4, 12.6],
      [48, 52],
    ]);
    footbridge(b, CX, 8, 4, 9, BED, true);
    footbridge(b, CX, 50, 4, 3.4, BED);
    checkpoint(b, -56, 8, H, 7.6, 1);
    for (const z of [-3, 15, 28, 40, 58, 70]) ice(b, CX, z, 3.4, 5 + b.r() * 2, BED + 0.1);
    const Un = new Frame(CX, BED, 8, 0);
    b.poster(6, new Frame(CX - 3.98, BED, 9.4, H), 0, 1.5, 0, 0, 'Kanalmauer unter der Brücke');
    b.lamp(Un, 2.6, 1.1, -1.6, [1, 0.5, 0.22], 9, 10);
    b.prop('Barrel_01', Un, 2.8, 0, -2, 0.3, { s: 0.9, box: [0.6, 0.6, 0.8] });
    b.label('ПРОТОК БУЛАК', CX, 32, 9, H);

    // ---------------------------------------------------------------- Altstadt der Tataren westlich des Kanals
    mosque(b, -80, 50, H);
    b.label('МӘРҖАНИ МӘЧЕТЕ', -80, 50, 9);
    const Bk = izba(b, -79.4, 27, H, {
      w: 11,
      d: 8.4,
      tint: [0.3, 0.46, 0.38],
      trim: [0.95, 0.93, 0.8],
      lit: 0.9,
      name: 'Икмәк йорты',
      back: [{ x: 3.4, y: 0.08, w: 1.4, h: 2.15, k: 'hole' }],
      rooms: [
        { x0: 0.4, x1: 5.2, z0: -3.9, z1: 3.9, h: 2.7, floor: 'woodF', wall: 'woodG', tint: [0.72, 0.66, 0.5], dado: DADO.none },
        { x0: -5.2, x1: 0.1, z0: -3.9, z1: 3.9, h: 2.7, floor: 'woodF', wall: 'woodG', tint: [0.66, 0.58, 0.46], dado: DADO.none },
      ],
      gaps: [
        { x0: 3.3, x1: 4.7, z0: 3.9, z1: 4.2, h: 2.1, door: 'wood' },
        { x0: -4.1, x1: -2.7, z0: -4.2, z1: -3.9, h: 2.1, door: 'wood' },
        { x0: 0.1, x1: 0.4, z0: -2.6, z1: -1.1, h: 2.1, door: 'wood' },
      ],
    });
    b.sign(Bk.F, 'ИКМӘК · ХЛЕБ', 'shop', -1.6, 3.0, 0.16, 3, 0.44);
    b.lamp(Bk.F, 4, 2.6, 1, AMBER, 8, 10);
    b.within(Bk.zone, () => {
      const g = Bk.f;
      b.poster(3, g, 0.43, 1.6, 1.4, H, 'Tatarische Bäckerei');
      b.box(g, 'woodD', 2.4, 0.62, 0.6, 2.6, 1, 0.6, { tint: [0.56, 0.42, 0.28] });
      b.solid(g, 2.4, 0.6, 2.6, 0.6, 0, 1.2, { see: true });
      b.prop('Shelf_01', g, 1.4, 0.12, -3.6, 0, { s: 1.2, box: [1.4, 0.4, 1.8] });
      for (let i = 0; i < 5; i++)
        b.lathe(
          g,
          'woodD',
          1.5 + i * 0.42,
          0.55,
          [
            [0.01, 1.12],
            [0.16, 1.14],
            [0.14, 1.24],
            [0.01, 1.27],
          ],
          10,
          [0.8, 0.54, 0.28],
        );
      // Backofen
      b.box(g, 'plaster2', -4, 1, 2.6, 2, 1.8, 2.2, { tint: [0.95, 0.93, 0.88] });
      b.box(g, 'glow', -2.97, 0.8, 2.6, 0.04, 0.36, 0.6, { tint: [1, 0.4, 0.12] });
      b.solid(g, -4, 2.6, 2, 2.2, 0, 2.7);
      b.lamp(g, -2.2, 1, 2.6, [1, 0.5, 0.2], 8, 8);
      b.locker(g, -1, 0.12, -3.5, 0);
      table(b, g, -3.6, 0.12, -0.6, 0.1);
    });
    for (const [x, z, t, q] of [
      [-79, -6, [0.34, 0.42, 0.5], [0.94, 0.9, 0.72]],
      [-79.4, 70, [0.44, 0.36, 0.3], [0.62, 0.82, 0.74]],
      [-79, 83, [0.3, 0.44, 0.36], [0.95, 0.92, 0.84]],
    ] as [number, number, [number, number, number], [number, number, number]][])
      izba(b, x, z, H, { w: 9.4, tint: t, trim: q, lit: 0.6 });
    fence(
      b,
      [
        [-74.6, 0],
        [-74.6, 3],
      ],
      'picket',
      1.7,
    );
    fence(
      b,
      [
        [-74.6, 61],
        [-74.6, 64.6],
      ],
      'picket',
      1.7,
    );

    // ---------------------------------------------------------------- Baumanstrasse
    const Ch = hall(b, 9, 25, -H, {
      w: 20,
      d: 17,
      h: 9,
      mat: 'brickR',
      tint: [0.74, 0.46, 0.38],
      name: 'Спортзал университета',
      kind: 'culture',
      lit: 0.5,
      front: [{ x: -4, y: 0.08, w: 1.9, h: 2.6, k: 'hole' }],
      back: [{ x: -5, y: 0.08, w: 1.6, h: 2.3, k: 'hole' }],
      left: [{ x: 3, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }],
      rooms: [
        { x0: -9.6, x1: 9.6, z0: -3.6, z1: 8.1, h: 7.8, floor: 'woodF', wall: 'plaster2', tint: [0.8, 0.74, 0.62], dado: DADO.green },
        { x0: -9.6, x1: 9.6, z0: -8.1, z1: -4, h: 3.2, floor: 'lino', dado: DADO.blue },
      ],
      gaps: [
        { x0: -4.9, x1: -3.1, z0: 8.1, z1: 8.5, h: 2.5, door: 'wood', double: true },
        { x0: 2, x1: 3.5, z0: -4, z1: -3.6, h: 2.3, door: 'wood' },
        { x0: 4.25, x1: 5.75, z0: -8.5, z1: -8.1, h: 2.2, door: 'steel' },
        { x0: -10, x1: -9.6, z0: 2.35, z1: 3.65, h: 1.35, sill: 0.95 },
      ],
    });
    b.vault('window', new Frame(Ch.f.x, Ch.f.y + 0.12, Ch.f.z, Ch.f.yaw), -9.8, 3, H, 1.2, 0.95, 0.9);
    for (const x of [-8, 0, 3.6, 7.4]) lancet(b, Ch.F, x, 3, 1.1, 3, b.r() < 0.6, [0.9, 0.7, 0.6]);
    for (const x of [-6, 0, 6]) lancet(b, Ch.R, x, 3, 1.1, 3, b.r() < 0.5, [0.9, 0.7, 0.6]);
    b.sign(Ch.F, 'СПОРТЗАЛ КГУ', 'shop', -4, 3.3, 0.1, 3.2, 0.44);
    b.label('СПОРТЗАЛ', 9, 25, 10);
    b.lamp(Ch.F, -4, 3.1, 1.5, AMBER, 11, 12);
    b.within(Ch.zone, () => {
      const g = Ch.f;
      // Turnhalle in der alten Kirche: Korb vor der uebertuenchten Wand, Sprossenwand, Matten
      b.poster(1, g, 9.57, 1.7, 2.4, -H, 'Turnhalle in der alten Kirche');
      for (let i = 0; i < 14; i++) b.box(g, 'woodD', -9.5, 0.3 + i * 0.19, 6, 0.05, 0.04, 2.2, { tint: [0.7, 0.5, 0.3] });
      for (const s of [-1, 1]) b.box(g, 'woodD', -9.5, 1.5, 6 + s * 1.1, 0.1, 2.9, 0.06, { tint: [0.6, 0.42, 0.26] });
      b.box(g, 'flat', 4, 3.4, -3.5, 1.7, 1.1, 0.05, { tint: [0.86, 0.84, 0.78] });
      b.tube(
        g,
        'metal',
        Array.from({ length: 13 }, (_, i): [number, number, number] => [
          4 + Math.cos(i * 0.5236) * 0.23,
          3.05,
          -3.16 + Math.sin(i * 0.5236) * 0.23,
        ]),
        0.012,
        5,
        [0.8, 0.3, 0.14],
      );
      for (let i = 0; i < 4; i++) b.box(g, 'leather', 7.6, 0.2 + i * 0.12, 7, 2, 0.12, 1.2, { tint: [0.3, 0.36, 0.28], ry: i * 0.04 });
      b.solid(g, 7.6, 7, 2, 1.2, 0, 0.7, { see: true });
      b.locker(g, -9.2, 0.12, -5.4, H);
      b.locker(g, 9.2, 0.12, -6.6, -H);
      for (let i = 0; i < 6; i++) b.box(g, 'metal', -6 + i * 0.62, 1.05, -7.86, 0.58, 1.84, 0.4, { tint: [0.36, 0.44, 0.48] });
      b.solid(g, -4.4, -7.86, 3.8, 0.4, 0, 2);
      b.prop('painted_wooden_bench', g, 0.6, 0.12, -7.4, 0, { s: 1.1, box: [1.6, 0.6, 0.6] });
    });
    bellTower(b, 4, 43, -H);
    b.label('КОЛОКОЛЬНЯ', 4, 43, 10);
    checkpoint(b, -7, 18, 0, 6, -1);
    fence(
      b,
      [
        [-14.9, 18],
        [-13, 18],
      ],
      'mesh',
      2.3,
    );
    fence(
      b,
      [
        [-3.3, 18],
        [0.3, 18],
      ],
      'mesh',
      2.3,
    );
    block(b, -21.4, 24, H, {
      len: 21,
      style: 'old',
      floors: 3,
      tint: [0.8, 0.86, 0.94],
      lit: 0.34,
      entries: [{ bay: 5, num: 1, stair: false }],
      shop: { bays: [1, 3], name: 'КИТАПЛАР · КНИГИ' },
    });
    const Ps = hall(b, -25, 50, H, {
      w: 24,
      d: 21,
      h: 8,
      mat: 'plaster2',
      tint: [0.92, 0.8, 0.7],
      name: 'Пассаж',
      lit: 0.7,
      front: [
        { x: -2, y: 0.08, w: 2.6, h: 3, k: 'hole' },
        ...[-9.4, -6, 5, 8.6].map((x) => ({ x, y: 0.7, w: 2.6, h: 2.4, k: 'shop' as const, lit: true })),
        ...row(7, 24, 4.8, 1.3, 2, 'old', { lit: true }),
      ],
      back: [{ x: 2, y: 0.08, w: 2, h: 2.6, k: 'hole' }, ...row(6, 24, 4.8, 1.3, 2, 'old')],
      left: [],
      right: [],
      rooms: [
        { x0: -4, x1: 0.6, z0: -10.1, z1: 10.1, h: 6.6, floor: 'tile', wall: 'plaster2', tint: [0.86, 0.8, 0.7], dado: DADO.none },
        { x0: 1, x1: 11.6, z0: 1, z1: 10.1, h: 3.2, floor: 'woodF', dado: DADO.ochre },
        { x0: -11.6, x1: -4.4, z0: -10.1, z1: -1, h: 3.2, floor: 'lino', dado: DADO.green },
      ],
      gaps: [
        { x0: -3.3, x1: -0.7, z0: 10.1, z1: 10.5, h: 2.9 },
        { x0: -3, x1: -1, z0: -10.5, z1: -10.1, h: 2.5, door: 'glass', double: true },
        { x0: 0.6, x1: 1, z0: 4.6, z1: 6.1, h: 2.3, door: 'glass' },
        { x0: -4.4, x1: -4, z0: -6.4, z1: -4.9, h: 2.3, door: 'wood' },
      ],
    });
    b.sign(Ps.F, 'ПАССАЖ', 'neon', -2, 3.9, 0.1, 4.6, 0.8);
    b.label('ПАССАЖ', -25, 50, 12, -H);
    b.lamp(Ps.F, -2, 3.3, 1.6, AMBER, 13, 13);
    b.lamp(Ps.B, 2, 2.9, 1.4, AMBER, 8, 10);
    b.within(Ps.zone, () => {
      const g = Ps.f;
      b.poster(5, g, 11.57, 1.65, 7, -H, 'Kostümladen im Passage-Kaufhaus');
      for (const z of [-7, -2, 3, 7.6]) {
        b.lathe(
          g,
          'glow',
          -1.7,
          z,
          [
            [0.001, 5],
            [0.24, 5.2],
            [0.24, 5.5],
            [0.001, 5.7],
          ],
          10,
          AMBER,
        );
        b.rod(g, 'metal', -1.7, 6.2, z, 0.014, 0.014, 1, 5, [0.2, 0.2, 0.2]);
      }
      // Schaufensterpuppen in Festtracht
      for (const [x, z, t] of [
        [4, 8.6, [0.6, 0.12, 0.14]],
        [7, 8.6, [0.14, 0.36, 0.3]],
        [9.6, 8.6, [0.7, 0.54, 0.16]],
      ] as [number, number, [number, number, number]][]) {
        b.lathe(
          g.sub(x, 0.12, z, 0),
          'cloth',
          0,
          0,
          [
            [0.36, 0.1],
            [0.3, 0.5],
            [0.16, 1],
            [0.24, 1.35],
            [0.08, 1.52],
            [0.01, 1.54],
          ],
          12,
          t,
        );
        b.lathe(
          g.sub(x, 0.12, z, 0),
          'flat',
          0,
          0,
          [
            [0.06, 1.5],
            [0.11, 1.62],
            [0.1, 1.76],
            [0.01, 1.84],
          ],
          10,
          [0.86, 0.78, 0.68],
        );
        b.solid(g, x, z, 0.5, 0.5, 0, 1.9, { see: true });
      }
      b.box(g, 'woodD', 6, 0.62, 3, 5, 1, 0.7, { tint: [0.5, 0.34, 0.22] });
      b.solid(g, 6, 3, 5, 0.7, 0, 1.2, { see: true });
      b.prop('CashRegister_01', g, 8, 1.12, 3, 0, { s: 1 });
      b.locker(g, 11.2, 0.12, 1.7, -H);
      b.locker(g, -11.2, 0.12, -2, H);
      crates(b, g.sub(-9.6, 0.12, -8.6), 0, 0, 0.3);
      desk(b, g, -6.6, 0.12, -8, 0.1, true);
      innerWindow(b, g, 3, 1.9, 10.1, Math.PI);
    });
    const Wn = block(b, -23.6, 76, H, {
      len: 26,
      style: 'old',
      floors: 3,
      tint: [0.94, 0.86, 0.66],
      lit: 0.3,
      entries: [{ bay: 5, num: 1, dado: DADO.ochre, name: 'ул. Баумана, 9' }],
      label: 'ул. Баумана, 9',
    });
    void Wn;
    block(b, 9.4, 70, -H, {
      len: 32,
      style: 'old',
      floors: 3,
      tint: [0.78, 0.9, 0.84],
      lit: 0.32,
      shop: { bays: [3, 5], name: 'ТАТАРСКАЯ КУХНЯ' },
      entries: [{ bay: 9, num: 1, stair: false }],
    });
    block(b, 10, -7, 0, {
      len: 24,
      style: 'stalin',
      floors: 4,
      tint: [0.9, 0.82, 0.68],
      lit: 0.36,
      shop: { bays: [1, 3], name: 'ГАСТРОНОМ' },
      entries: [{ bay: 5, num: 1, stair: false }],
      label: 'ул. Куйбышева',
    });

    // ---------------------------------------------------------------- Universitaet mit Platz; Zaun, Tor und Kontrollstelle im Westen
    const Uv = hall(b, 62, 55, Math.PI, {
      w: 36,
      d: 14,
      h: 8.6,
      mat: 'plaster2',
      tint: [0.98, 0.97, 0.94],
      name: 'Университет',
      kind: 'culture',
      lit: 0.4,
      front: [
        { x: 0, y: 0.08, w: 2, h: 2.6, k: 'hole' },
        ...[-15, -11.6, -8.2, 8.2, 11.6, 15].map((x) => ({ x, y: 1.1, w: 1.5, h: 2.2, k: 'old' as const, lit: x > 10 })),
        ...[-15, -11.6, -8.2, 8.2, 11.6, 15].map((x) => ({ x, y: 5, w: 1.5, h: 2.1, k: 'old' as const, lit: x < -14 })),
      ],
      back: [{ x: -13, y: 0.08, w: 1.5, h: 2.2, k: 'hole' }, ...row(6, 36, 5, 1.5, 2.1, 'old')],
      left: [{ x: 1, y: 1.4, w: 1.4, h: 2, k: 'old' }],
      right: [{ x: -3, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }],
      rooms: [
        { x0: -6, x1: 6, z0: -1.4, z1: 6.6, h: 4.4, floor: 'terr', dado: DADO.none },
        { x0: -17.6, x1: 17.6, z0: -4.4, z1: -1.75, h: 3.2, floor: 'lino', dado: DADO.blue },
        { x0: 7, x1: 17.6, z0: -1.4, z1: 6.6, h: 3.6, floor: 'woodF', dado: DADO.ochre },
      ],
      gaps: [
        { x0: -1, x1: 1, z0: 6.6, z1: 7, h: 2.5, door: 'wood', double: true },
        { x0: -1, x1: 1, z0: -1.75, z1: -1.4, h: 2.5 },
        { x0: 13.4, x1: 14.9, z0: -1.75, z1: -1.4, h: 2.2, door: 'wood' },
        { x0: 12.25, x1: 13.75, z0: -7, z1: -4.4, h: 2.15, door: 'steel' },
        { x0: 17.6, x1: 18, z0: 2.35, z1: 3.65, h: 1.35, sill: 0.95 },
      ],
    });
    portico(b, Uv.F, 13, 0.24, 5.4, 6, 2.4, { title: 'УНИВЕРСИТЕТ', tint: [1, 0.98, 0.95], emblem: false });
    b.label('УНИВЕРСИТЕТ', 62, 55, 12);
    b.landmarks.push({ x: 62, z: 46, name: 'КГУ' });
    b.vault('window', new Frame(Uv.f.x, Uv.f.y + 0.12, Uv.f.z, Uv.f.yaw), 17.8, 3, H, 1.2, 0.95, 0.9);
    b.lamp(Uv.F, -11, 0.7, 4, WHITEL, 18, 16, { kind: 'accent' });
    b.lamp(Uv.F, 11, 0.7, 4, WHITEL, 18, 16, { kind: 'accent' });
    b.within(Uv.zone, () => {
      const g = Uv.f;
      b.poster(2, g, -10, 1.65, -1.77, Math.PI, 'Flur der Universität');
      for (let i = 0; i < 4; i++) {
        // Hoersaal: ansteigende Baenke
        b.box(g, 'woodD', 12.4, 0.5 + i * 0.1, 5.6 - i * 1.4, 7, 0.08, 0.4, { tint: [0.56, 0.38, 0.22] });
        b.box(g, 'woodD', 12.4, 0.3, 5.9 - i * 1.4, 7, 0.5, 0.06, { tint: [0.46, 0.3, 0.18] });
        if (i) b.solid(g, 12.4, 5.7 - i * 1.4, 7, 0.6, 0, 0.9, { see: true });
      }
      b.box(g, 'flat', 12.3, 2, -1.36, 4.4, 1.5, 0.05, { tint: [0.06, 0.12, 0.09] });
      b.sign(g, 'XII съезд: 8 ≠ 9', 'dark', 12.3, 2.1, -1.32, 2.2, 0.4);
      b.locker(g, -17.2, 0.12, -3, H);
      b.locker(g, 5.6, 0.12, 5.8, -H);
      notice(b, g, 5.97, 1.9, 2, -H, 2, 1.2, 'РАСПИСАНИЕ');
      coats(b, g, -5.96, 0.12, 2, H, 7);
      b.sign(g, 'УКУ ЙОРТЫ', 'gold', 0, 3.5, -1.36, 3, 0.4);
    });
    const Lm = b.frame(62, 31, 0);
    b.flatten(Lm, 0, 0, 7, 7, 2);
    monument(b, Lm, 'lenin', { h: 1.6, s: 1.7, ped: 1, text: 'ВОЛОДЯ УЛЬЯНОВ' });
    b.landmarks.push({ x: 62, z: 31, name: 'СТУДЕНТ' });
    fence(
      b,
      [
        [40, 17.4],
        [40, 31.4],
      ],
      'iron',
      2,
    );
    fence(
      b,
      [
        [40, 36.6],
        [40, 62],
        [44, 62],
      ],
      'iron',
      2,
    );
    fence(
      b,
      [
        [40, 17.4],
        [62, 17.4],
      ],
      'iron',
      2,
    );
    fence(
      b,
      [
        [67, 17.4],
        [76, 17.4],
      ],
      'iron',
      2,
    );
    checkpoint(b, 40, 34, H, 4.4, -1);
    for (const [x, z] of [
      [48, 26],
      [76, 26],
      [50, 40],
      [74, 40],
    ])
      bench(b, x, z, x < 60 ? H : -H);
    block(b, 66, 82, Math.PI, {
      len: 42,
      style: 'brezh',
      floors: 5,
      tint: [0.84, 0.82, 0.78],
      balcTint: [0.44, 0.54, 0.5],
      lit: 0.34,
      entries: [{ bay: 4, num: 1, stair: false }],
    });

    // ---------------------------------------------------------------- Schwarzer See: Park, Bogen, das graue Haus
    fence(
      b,
      [
        [42, -3],
        [42, -21.4],
      ],
      'iron',
      2,
    );
    fence(
      b,
      [
        [42, -26.6],
        [42, -49],
      ],
      'iron',
      2,
    );
    fence(
      b,
      [
        [42, -3],
        [59, -3],
      ],
      'iron',
      2,
    );
    fence(
      b,
      [
        [67, -3],
        [76, -3],
      ],
      'iron',
      2,
    );
    checkpoint(b, 42, -24, H, 4.4, 1);
    ice(b, 62, -17, 9, 7, 0.1);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * 6.283,
        g = new Frame(62 + Math.cos(a) * 9.6, 0, -17 + Math.sin(a) * 7.6, -a);
      b.box(g, 'graniteW', 0, 0.1, 0, 0.5, 0.26, 2.9, { tint: [0.5, 0.5, 0.52] });
    }
    echoArch(b, 48.6, -13, 0.9);
    b.label('ЧЁРНОЕ ОЗЕРО', 62, -17, 11);
    const Kg = hall(b, 63, -42, 0, {
      w: 32,
      d: 12,
      h: 10.5,
      mat: 'graniteW',
      tint: [0.56, 0.56, 0.58],
      name: 'Серый дом',
      lit: 0.24,
      front: [
        { x: -4, y: 0.08, w: 1.8, h: 2.5, k: 'hole' },
        ...row(9, 32, 1.3, 1.3, 1.7, 'win3', { skip: [3] }),
        ...row(9, 32, 4.4, 1.3, 1.7, 'win3'),
        ...row(9, 32, 7.5, 1.3, 1.7, 'win3'),
      ],
      back: [{ x: -11, y: 0.08, w: 1.5, h: 2.2, k: 'hole' }, ...row(9, 32, 4.4, 1.3, 1.7, 'win3')],
      left: row(2, 12, 4.4, 1.3, 1.7, 'win3'),
      right: row(2, 12, 4.4, 1.3, 1.7, 'win3'),
      rooms: [
        { x0: -7, x1: 0, z0: -0.6, z1: 5.6, h: 3.2, floor: 'terr', dado: DADO.green },
        { x0: -15.6, x1: 15.6, z0: -3.4, z1: -0.95, h: 2.9, floor: 'parq', dado: DADO.green },
        { x0: 3, x1: 12, z0: -0.6, z1: 5.6, h: 2.9, floor: 'parq', dado: DADO.ochre },
      ],
      gaps: [
        { x0: -4.9, x1: -3.1, z0: 5.6, z1: 6, h: 2.4, door: 'wood', double: true },
        { x0: -4.9, x1: -3.1, z0: -0.95, z1: -0.6, h: 2.3 },
        { x0: 5, x1: 6.5, z0: -0.95, z1: -0.6, h: 2.2, door: 'wood' },
        { x0: 10.25, x1: 11.75, z0: -6, z1: -3.4, h: 2.15, door: 'steel' },
      ],
    });
    b.label('СЕРЫЙ ДОМ', 63, -42, 10);
    b.lamp(Kg.F, -4, 3, 1.5, [0.9, 0.95, 1], 11, 12);
    b.within(Kg.zone, () => {
      const g = Kg.f;
      b.poster(8, g, 11.97, 1.65, 2.6, -H, 'Dienstzimmer im grauen Haus');
      desk(b, g, 7.4, 0.12, 3, 0.1, true);
      shelfRow(b, g, 4, 9, 0.12, 5.3, Math.PI, 3);
      b.locker(g, 11.5, 0.12, 0.1, 0);
      b.locker(g, -15.2, 0.12, -2.2, H);
      b.prop('painted_wooden_bench', g, -6.5, 0.12, 2.4, H, { s: 1.1, box: [1.6, 0.6, 0.6] });
      for (let i = 0; i < 6; i++)
        b.box(g, 'leather', -13 + i * 4.6 + (i > 2 ? 1 : 0), 1.15, -3.37, 1, 2.1, 0.06, { tint: [0.2, 0.13, 0.1] });
      notice(b, g, -6.96, 1.9, 4, H, 1.6, 1, 'ПРОПУСКНОЙ РЕЖИМ');
      radiator(b, g, 2, 0.12, -1.0, Math.PI);
    });

    // ---------------------------------------------------------------- Zirkus und Neubauten im Norden
    circus(b, 60, -73, Math.PI * 1.5 + 0.3);
    b.label('ЦИРК', 60, -73, 12);
    const Ts = busStop(b, 39.8, -60, -H, 'ЦИРК', { tint: [0.7, 0.74, 0.76] });
    b.poster(7, Ts, -0.1, 1.6, 0.012, 0, 'Haltestelle am Zirkus', 0.56, 0.84);
    const Nb = block(b, 3, -52, H, {
      len: 32,
      style: 'brickW',
      floors: 5,
      tint: [0.84, 0.82, 0.78],
      balcTint: [0.5, 0.36, 0.3],
      lit: 0.3,
      entries: [{ bay: 5, num: 1, dado: DADO.blue, name: 'ул. Дзержинского, 4' }],
      label: 'ул. Дзержинского, 4',
    });
    b.locker(Nb.back(9, 0.36), 0, 0, 0);
    garages(b, 6, -79, 0, 4);

    // ---------------------------------------------------------------- Ausgang: Kontrollposten im Osten, dahinter wartet der Wagen
    exitGate(b, 76, 8, -H, { title: 'КПП ВОСТОК', mat: 'graniteW', tint: [0.66, 0.66, 0.68], w: 5 });
    fence(
      b,
      [
        [76, 17.4],
        [76, 11.9],
      ],
      'concrete',
      2.8,
    );
    fence(
      b,
      [
        [76, 4.1],
        [76, -3],
      ],
      'concrete',
      2.8,
    );
    fence(
      b,
      [
        [76, -3],
        [91, -3],
      ],
      'concrete',
      2.8,
    );
    fence(
      b,
      [
        [76, 17.4],
        [91, 17.4],
      ],
      'concrete',
      2.8,
    );
    b.label('КПП ВОСТОК', 70, 12, 9);

    // ---------------------------------------------------------------- Licht, Baeume, Fahrzeuge, Raender
    lampRow(b, [30, -92], [30, 92], 8, 7, { int: 27 });
    lampRow(b, [30, -92], [30, 92], 8, -7, { int: 24 }, [3]);
    lampRow(b, [-48, 8], [74, 8], 7, 6, { int: 26 });
    lampRow(b, [-90, 8], [-64, 8], 2, 6, { int: 22 });
    lamps(
      b,
      [
        [-13.6, 36, H],
        [-1.4, 58, -H],
        [-13.6, 66, H],
        [-2, 82, -H],
        [-13.4, 0, H],
      ] as [number, number, number][],
      { kind: 1, int: 24 },
    );
    lamps(
      b,
      [
        [-66, -10, -H],
        [-66, 22, -H],
        [-66, 44, -H],
        [-66, 74, -H],
        [-50, -4, H],
        [-50, 30, H],
        [-50, 62, H],
        [-50, 82, H],
      ] as [number, number, number][],
      { kind: 2, int: 22 },
    );
    lamps(
      b,
      [
        [46, -30, 0.4],
        [56, -7, 0],
        [78, -22, -H],
        [80, -46, 0.5],
        [14, -70, 0],
        [18, -33, 0.3],
        [47, 20.4, 0],
        [78, 44, -H],
        [52, 66, 0],
        [46, 80, 0],
      ] as [number, number, number][],
      { kind: 1, int: 22 },
    );
    for (const [x, z] of [
      [46, -38],
      [52, -28],
      [74, -10],
      [82, -18],
      [46, -7],
      [72, -28],
      [40.4, 46],
      [80, 30],
      [46, 24],
      [78, 62],
      [-44, 20],
      [-42, 36],
      [-44, 52],
      [-40, 84],
      [-42, 66],
      [-44, -8],
      [-86, 14],
      [-86, 38],
      [-72, 62],
      [-88, -14],
      [-54, -44],
      [-46, -66],
      [-24, -50],
      [-56, -80],
      [-82, -60],
      [-26, -82],
      [16, -36],
      [-8, -40],
      [-10, -58],
      [16, -88],
      [20, -60],
    ] as [number, number][])
      (b.r() < 0.4 ? spruce : tree)(b, x, z, 5.6 + b.r() * 2.4, b.r() < 0.5);
    for (const [x, z] of [
      [-40, 4],
      [20, 50],
      [18, 84],
      [44, 70],
      [-70, 86],
    ])
      mound(b, x, z, 1.7, 0.7);
    kiosk(b, 18.6, 17.6, Math.PI, 'ГАЗЕТЛАР', [0.5, 0.62, 0.6]);
    phoneBooth(b, b.frame(-12.8, -8.6, 0), 0, 0);
    car(b, 22, -1, 0.02, [0.5, 0.52, 0.56]);
    car(b, 52, 13.4, Math.PI, [0.44, 0.16, 0.14]);
    car(b, -40, -19, 0.5, [0.1, 0.1, 0.12], true);
    truck(b, 24, -58, H, [0.3, 0.34, 0.28]);
    car(b, -70.4, 12.6, 0.1, [0.62, 0.6, 0.5]);
    crates(b, b.frame(-36, 64, 0.4), 0, 0);
    crates(b, b.frame(20, 36, 1.1), 0, 0);
    utility(b, b.frame(-36, 40, 0), 0, 0);
    board(b, -4, -10, 0.3, 'АФИША · ПЛАКАТ', 2.4);
    perimeter(
      b,
      [
        [36.4, -91],
        [91, -91],
        [91, 5.6],
      ],
      'concrete',
      2.6,
    );
    // Tor der Arsker Strasse: im Spiel zu, in der Abfahrt offen
    b.solid(b.frame(91, 9.3, H, b.baseH(91, 9.3)), 0, 0, 7.4, 0.2, 0, 2.6, { see: true });
    perimeter(
      b,
      [
        [91, 13],
        [91, 91],
        [36.4, 91],
      ],
      'concrete',
      2.6,
    );
    perimeter(
      b,
      [
        [23.6, -91],
        [-91, -91],
        [-91, 2],
      ],
      'concrete',
      2.6,
    );
    perimeter(
      b,
      [
        [-91, 14],
        [-91, 91],
        [-14, 91],
      ],
      'concrete',
      2.6,
    );
    perimeter(
      b,
      [
        [-2, 91],
        [23.6, 91],
      ],
      'concrete',
      2.6,
    );
    closedRoad(b, 30, -89.4, 0, 13);
    closedRoad(b, 30, 89.4, Math.PI, 13);
    closedRoad(b, -8, 89.4, Math.PI, 12);
    closedRoad(b, -89.2, 8, H, 11);
    quarter(b);
    b.batteries.push({ x: 20.4, y: 0.4, z: -52 }, { x: -86, y: 0.4, z: 62 }, { x: 84, y: 0.4, z: 66 });
    b.patrol = [
      [26, 52],
      [24, 12],
      [-8, 30],
      [-8, 62],
      [-46, 40],
      [-46, 0],
      [-24, -22],
      [-44, -56],
      [14, -36],
      [26, -46],
      [34, -12],
      [52, 12],
      [66, 24],
      [-68, 20],
      [70, -33],
    ].map(([x, z]) => at(b, x, z));
    b.watch = [
      [24, 70],
      [22, 26],
      [-12, 46],
      [-4, 62],
      [-46, 56],
      [-46, 16],
      [-38, -24],
      [-10, -20],
      [-30, -52],
      [-56, -58],
      [18, -66],
      [26, -34],
      [40, 4],
      [70, 40],
      [-66, 34],
      [-66, 60],
      [80, -28],
      [48, -50],
    ].map(([x, z]) => at(b, x, z));
  },
};
