import type { LevelDef } from '../types';
import { handrail } from '../../world/kit-devices';
import { night } from './night';
import { at } from '../types';
import {
  AMBER,
  bench,
  board,
  bus,
  busStop,
  car,
  crane,
  crates,
  fence,
  flagpole,
  garages,
  monument,
  mosaicWall,
  mound,
  retaining,
  ship,
  spruce,
  trash,
  tree,
  truck,
  utility,
  wallBanner,
  WHITEL,
} from '../../world/kit-props';
import { block, hall, row } from '../../world/kit-building';
import { DADO, innerWindow, notice, radiator, stairPoster } from '../../world/kit-interior';
import { closedRoad, coats, desk, factoryLamp, farBlock, lamps, perimeter, shelfRow, table, terminal, water } from '../common';
import { smooth } from '../../engine/math';
import { quarter } from './quarter';

/** Hang steigt von der Bucht (Westen, 0 m) nach Osten auf 11 m, mit zwei sanften Stufen. */
const base = (x: number, z: number): number => {
  const t = x + z * 0.18;
  return 5.2 * smooth(-44, -8, t) + 5.8 * smooth(14, 56, t) + (x < -66 ? -2.6 * smooth(-66, -69, x) : 0);
};
/** 08 — МАГАДАН „An der letzten Laterne“. Kleine Haeuser am Hang, eine gewundene Hauptstrasse, Inseln aus Lampenlicht. Boeen lassen die Lampen flackern. */
export const level: LevelDef = {
  num: 8,
  id: 'l08',
  slug: '08-magadan',
  seed: 19760808,
  date: '17. X. 1977 · 23:12',
  city: { de: 'Magadan', en: 'Magadan', ru: 'Магадан' },
  title: { de: 'An der letzten Laterne', en: 'By the Last Lamp', ru: 'У последнего фонаря' },
  mechanicText: {
    de: 'Von Laterne zu Laterne. Kündigt sich eine Böe an, flackert das Licht.',
    en: 'From lamp to lamp. When a gust announces itself, the light will flicker.',
    ru: 'От фонаря к фонарю. Когда идёт порыв ветра, свет мигает.',
  },
  intro: {
    de: 'Endstation, sagte der Fahrer. Ich hatte keinen Fahrer gesehen.',
    en: 'Last stop, said the driver. I had seen no driver.',
    ru: 'Конечная, сказал водитель. Водителя я не видел.',
  },
  outro: {
    de: 'Hinter mir erloschen die Laternen, eine nach der anderen, höflich.',
    en: 'Behind me the lamps went out one after another, politely.',
    ru: 'Позади один за другим вежливо гасли фонари.',
  },
  exitText: {
    de: 'Zur Ausfahrtsstation oben im Nordosten!',
    en: 'To the departure station up in the north-east!',
    ru: 'К станции отправления наверху, на северо-востоке!',
  },
  env: {
    fog: [0.044, 0.05, 0.06],
    fogDensity: 0.0285,
    skyTop: [0.008, 0.01, 0.014],
    skyLow: [0.058, 0.062, 0.072],
    hemiSky: [0.28, 0.34, 0.44],
    hemiGround: [0.15, 0.16, 0.18],
    hemi: 0.46,
    moon: [0.45, 0.52, 0.66],
    moonInt: 0.16,
    moonDir: [-0.7, 0.6, 0.1],
    weather: 'blizzard',
    precip: 0.75,
    wind: [4.2, 1.2],
    wet: 0.2,
    snowCover: 0.62,
    groundTex: 'snow_03',
    roadTex: 'brown_mud_02',
    paveTex: 'concrete_pavers',
    pathTex: 'gravel_floor',
    sat: 0.8,
    tint: [1.0, 1.0, 1.02],
    gain: 1.12,
    ambience: 'amb_snow',
    amb2: 'amb_sea',
    echo: 0.2,
    vis: 27,
  },
  civil: 0.4,
  dress: {
    mail: 1,
    speakers: 2,
    laundry: 1,
    props: [
      ['Barrel_01', 5, [0.6, 0.6, 0.9]],
      ['old_tyre', 2, [0.7, 0.7, 0.3]],
    ],
  },
  terrain: { half: 90, base, drift: 0.5, berm: 0.24, ground: 'snow', pathSurf: 'concrete', roadSurf: 'gravel' },
  mods: { sight: 0.9 },
  night,
  build(b) {
    b.path('road', 6.5, [-94, 60], [-62, 58], [-34, 44], [-22, 18], [-2, 6], [22, 8], [40, -10], [44, -40], [66, -62], [94, -68]);
    b.path('road', 5.5, [-22, 18], [-46, 4], [-56, -24], [-50, -60]);
    b.path('path', 2.4, [-34, 44], [-14, 54], [14, 48], [30, 28], [22, 8]);
    b.path('path', 2.2, [14, 48], [30, 62], [58, 60]);
    b.path('path', 2.2, [-2, 6], [-8, -18], [-24, -40], [-50, -46]);
    b.path('path', 2.2, [-8, -18], [16, -30], [44, -34]);
    b.path('path', 2.2, [30, 28], [56, 24], [70, 4], [62, -24], [48, -36]);
    b.path('path', 2, [16, -30], [10, -58], [-14, -72]);
    b.plaza('pave', [-12, -14], [10, -14], [8, -30], [-14, -30]);
    // Start: beleuchtete Haltestelle
    const S = busStop(b, -58, 52.6, 0, 'КОНЕЧНАЯ', { mosaic: true, tint: [0.56, 0.7, 0.72] });
    b.poster(1, S, -0.1, 1.6, 0.012, 0, 'Haltestellen-Aushang', 0.56, 0.84);
    b.spawn = { x: -56.6, y: base(-56.6, 56) + 0.4, z: 56, yaw: -0.5 };
    bus(b, -72, 59.6, 0.06, [0.5, 0.46, 0.3]);
    b.flatten(b.frame(-58, 55), 0, 0, 10, 5, 3);
    // Kulturhaus mit kleinem Platz
    const K = hall(b, -2, -42, 0, {
      w: 24,
      d: 13,
      h: 7,
      mat: 'plasterB',
      tint: [0.82, 0.9, 0.86],
      name: 'Дом культуры «Горняк»',
      kind: 'culture',
      ped: true,
      lit: 0.5,
      front: [
        ...row(7, 24, 1.3, 1.4, 2, 'win3', { skip: [3] }),
        { x: 0, y: 0.08, w: 1.8, h: 2.4, k: 'hole' },
        ...row(7, 24, 4.4, 1.4, 1.6, 'win3'),
      ],
      back: [...row(5, 24, 1.3, 1.4, 1.6, 'win3', { skip: [4] }), { x: 9.4, y: 0.08, w: 1.5, h: 2.2, k: 'hole' }],
      left: row(2, 13, 1.3, 1.3, 1.8, 'win3'),
      right: row(2, 13, 1.3, 1.3, 1.8, 'win3'),
      rooms: [
        { x0: -5, x1: 5, z0: -1, z1: 6.2, h: 3.6, floor: 'terr', dado: DADO.red },
        { x0: -11.6, x1: -5.35, z0: -6.2, z1: 6.2, h: 3.4, floor: 'woodF', dado: DADO.ochre },
      ],
      gaps: [
        { x0: -0.9, x1: 0.9, z0: 6.2, z1: 6.5, h: 2.35, door: 'wood', double: true },
        { x0: -5.35, x1: -5, z0: 2, z1: 3.6, h: 2.2 },
        { x0: -10.15, x1: -8.65, z0: -6.5, z1: -6.2, h: 2.15, door: 'steel' },
      ],
    });
    b.sign(K.F, 'ДОМ КУЛЬТУРЫ', 'gold', 0, 3.6, 0.05, 6.4, 0.7);
    b.star(K.F, 'enamel', 0, 5.6, 0.04, 0.7, 0.14, [0.66, 0.06, 0.05]);
    b.label('ДК', -2, -42, 13);
    b.poster(2, K.F, 5.14, 1.65, 0.02, 0, 'Wand des Kulturhauses');
    b.lamp(K.F, 0, 3, 1.4, AMBER, 13, 12);
    b.within(K.zone, () => {
      const g = K.f;
      b.sign(g, 'peace', 'mosaic', 0, 2.3, -0.97, 5.4, 2.4);
      b.poster(5, g, 4.98, 1.6, 2.4, -Math.PI / 2, 'Gemeindefoyer');
      b.locker(g, 4.6, 0.12, 5.2, -Math.PI / 2);
      for (const z of [-4, -1.6, 0.8]) b.prop('painted_wooden_bench', g, -8.4, 0.12, z, Math.PI, { s: 1.2, box: [1.8, 0.6, 0.6] });
      b.box(g, 'woodD', -8.4, 0.35, 4.9, 5.4, 0.5, 1.8, { tint: [0.5, 0.36, 0.26] });
      b.solid(g, -8.4, 4.9, 5.4, 1.8, 0, 0.6, { see: true });
      b.prop('Television_01', g, -8.4, 0.6, 5, Math.PI, { s: 1.1 });
      coats(b, g, -5, 0.12, 5, Math.PI / 2, 4);
    });
    const m = b.frame(-1, -21, 0);
    b.flatten(m, 0, 0, 7, 7, 2);
    monument(b, m, 'miner', { h: 1.8, s: 1.8, ped: 1, text: 'ТРУЖЕНИКАМ СЕВЕРА' });
    b.landmarks.push({ x: -1, z: -21, name: 'РАБОЧИЙ' });
    for (const x of [-10, 8]) flagpole(b, x, -31.5);
    bench(b, -9, -18, 0.6);
    bench(b, 7, -18, -0.6);
    // Kleine Wohnhaeuser am Hang
    const A = block(b, -20, 66, Math.PI, {
      len: 26,
      style: 'plaster',
      floors: 3,
      tint: [0.92, 0.76, 0.58],
      balcTint: [0.4, 0.46, 0.42],
      lit: 0.3,
      entries: [{ bay: 3, num: 1, stair: false }],
      label: 'ул. Морская, 3',
    });
    b.poster(3, A.front(-A.w / 2 + 3.2 * 5, 0.02), 0, 1.55, 0, 0, 'Wohnblockeingang');
    const B = block(b, 42, 74, Math.PI + 0.05, {
      len: 32,
      style: 'brickW',
      floors: 4,
      tint: [0.78, 0.78, 0.76],
      balcTint: [0.5, 0.36, 0.3],
      lit: 0.22,
      entries: [{ bay: 4, num: 1, dado: DADO.blue, name: 'Hanghaus 11' }],
      label: 'ул. Морская, 11',
    });
    stairPoster(b, B.doors.get(1)!, B.zones.get(1)!, 7, 2, 'Blockflur im Hanghaus');
    block(b, 76, 34, -Math.PI / 2 - 0.12, {
      len: 26,
      style: 'plaster',
      floors: 3,
      tint: [0.7, 0.8, 0.74],
      lit: 0.24,
      entries: [{ bay: 3, num: 1, stair: false }],
    });
    block(b, -34, -78, 0.1, {
      len: 32,
      style: 'plaster',
      floors: 3,
      tint: [0.8, 0.72, 0.66],
      lit: 0.2,
      entries: [{ bay: 3, num: 1, stair: false }],
    });
    block(b, 24, -72, 0.02, {
      len: 22,
      style: 'brickR',
      floors: 3,
      tint: [0.66, 0.56, 0.52],
      lit: 0.18,
      entries: [{ bay: 2, num: 1, stair: false }],
    });
    b.locker(A.front(-10, 0.36), 0, 0, 0);
    b.locker(b.frame(66.8, 20.4, -Math.PI / 2 + 0.3), 0, 0, 0);
    // Depot
    const D = hall(b, 0, 28, Math.PI - 0.12, {
      w: 20,
      d: 12,
      h: 5,
      mat: 'corr',
      tint: [0.46, 0.42, 0.4],
      roof: 'barrel',
      name: 'Депо',
      lit: 0.4,
      plinth: 0.5,
      front: [
        { x: -5, y: 0.05, w: 4, h: 3.8, k: 'hole' },
        { x: 3.6, y: 0, w: 4, h: 3.8, k: 'gate' },
      ],
      back: [{ x: 7, y: 0.08, w: 1.5, h: 2.2, k: 'hole' }],
      left: [{ x: 0, y: 1.8, w: 3, h: 1.4, k: 'factory' }],
      rooms: [{ x0: -9.6, x1: 9.6, z0: -5.7, z1: 5.7, h: 4.6, wall: 'sheet', floor: 'concF', tint: [0.56, 0.54, 0.52], dado: DADO.none }],
      gaps: [
        { x0: -7, x1: -3, z0: 5.7, z1: 6, h: 3.8 },
        { x0: -7.75, x1: -6.25, z0: -6, z1: -5.7, h: 2.15, door: 'steel' },
      ],
      plan: { lamps: false },
    });
    b.sign(D.F, 'ДЕПО', 'neon', 0, 4.35, 0.08, 2.6, 0.7);
    b.label('ДЕПО', 0, 28, 12);
    b.lamp(D.F, -5, 4, 1.4, AMBER, 13, 12);
    b.within(D.zone, () => {
      const g = D.f;
      for (const x of [-5, 4]) factoryLamp(b, g, x, 3.9, 0, AMBER, 13, 'gust');
      b.poster(4, g, 9.57, 1.7, 1.4, -Math.PI / 2, 'Depot');
      b.prop('old_tyre', g, 8, 0.12, -4.6, 0.4, { s: 1 });
      b.prop('old_tyre', g, 7, 0.4, -4.8, 1.4, { s: 1 });
      b.box(g, 'metal', 1, 0.55, -4.9, 4, 0.85, 1, { tint: [0.3, 0.34, 0.33] });
      b.solid(g, 1, -4.9, 4, 1, 0, 1.2, { see: true });
      b.prop('bench_vice_01', g, 2.4, 0.98, -4.9, 0.2, { s: 1.2 });
      crates(b, g.sub(-8.4, 0.12, -1.6), 0, 0, 1.4);
      b.locker(g, 5.4, 0.12, -5.35, 0);
      b.prop('wooden_ladder', g, -1.6, 0.12, -4.8, 0.3, { s: 1 });
      notice(b, g, 9.58, 1.9, -1.4, -Math.PI / 2, 2, 1.2, 'НАРЯД');
    });
    {
      const g = D.f.sub(3.4, 0.12, 1.4);
      const tf = { x: g.x, z: g.z };
      // Er steht in der Halle: gehoert zu ihrem Raum, sonst fehlt er, sobald man nicht hinaussieht
      b.within(D.zone, () => truck(b, tf.x, tf.z, D.f.yaw + Math.PI / 2, [0.3, 0.26, 0.18]));
    }
    // Bucht im Westen: Lagerzone
    water(b, -170, -69, -140, 140, -1.2);
    for (let z = -86; z < 88; z += 6.2)
      b.box(b.frame(-68.8, z, Math.PI / 2, 0), 'concrete', 0, -0.9, 0, 6.1, 2.1, 1.4, { tint: [0.52, 0.53, 0.54] });
    fence(
      b,
      [
        [-67.4, -88],
        [-67.4, 52],
      ],
      'iron',
      1.1,
    );
    crane(b, -78, -20, Math.PI / 2 + 0.2, 18, [0.4, 0.2, 0.1]);
    ship(b, -100, -1.4, 20, Math.PI / 2 - 0.1, 0.9);
    const L = hall(b, -40, -22, -Math.PI / 2 + 0.06, {
      w: 14,
      d: 8,
      h: 3.6,
      mat: 'woodG',
      tint: [0.66, 0.6, 0.54],
      roof: 'gable',
      name: 'Контора склада № 9',
      lit: 0.6,
      front: [
        { x: -4, y: 0.08, w: 1.5, h: 2.2, k: 'hole' },
        { x: 2, y: 1.2, w: 1.6, h: 1.2, k: 'win3', lit: true },
        { x: 5, y: 1.2, w: 1.4, h: 1.2, k: 'win3' },
      ],
      back: [{ x: 4.6, y: 0.08, w: 1.5, h: 2.2, k: 'hole' }],
      rooms: [
        { x0: -6.6, x1: -0.4, z0: -3.7, z1: 3.7, h: 2.8, floor: 'woodF', wall: 'woodG', tint: [0.7, 0.64, 0.56], dado: DADO.none },
        { x0: 0, x1: 6.6, z0: -3.7, z1: 3.7, h: 2.8, floor: 'woodF', wall: 'woodG', tint: [0.7, 0.64, 0.56], dado: DADO.none },
      ],
      gaps: [
        { x0: -4.75, x1: -3.25, z0: 3.7, z1: 4, h: 2.15, door: 'wood' },
        { x0: -0.4, x1: 0, z0: 0.4, z1: 1.9, h: 2.15, door: 'wood' },
        { x0: -5.35, x1: -3.85, z0: -4, z1: -3.7, h: 2.15, door: 'wood' },
      ],
    });
    b.sign(L.F, 'СКЛАД № 9', 'shop', 1, 2.95, 0.04, 2.6, 0.4);
    b.lamp(L.F, -4, 2.6, 1, AMBER, 9, 10);
    b.within(L.zone, () => {
      const g = L.f;
      b.poster(8, g, 6.58, 1.6, -1, -Math.PI / 2, 'Kleines Lagerbüro');
      desk(b, g, 3.4, 0.12, -2.3, 0.1, true);
      b.locker(g, 0.36, 0.12, -2.2, Math.PI / 2);
      shelfRow(b, g, 2, 6, 0.12, 3.4, Math.PI, 3, 'steel_frame_shelves_01');
      table(b, g, -2.2, 0.12, -1.6, 0.2);
      innerWindow(b, g, 2, 1.8, 3.7, Math.PI, 1.5, 1.2);
      radiator(b, g, -6.6, 0.12, 1, Math.PI / 2, 8);
      crates(b, g.sub(-5.6, 0.12, -1), 0, 0, 0.4);
    });
    crates(b, b.frame(-58, -36, 0.4), 0, 0);
    crates(b, b.frame(-60, 10, 1.2), 0, 0);
    truck(b, -60, -8, 1.5, [0.2, 0.3, 0.26]);
    garages(b, -58, -76, 0.4, 3);
    b.locker(b.frame(-55, -52.5, Math.PI + 0.3), 0, 0, 0);
    // Windschutzzaun mit Tafel, Hangmauern
    fence(
      b,
      [
        [26, -16],
        [36, -24.6],
      ],
      'picket',
      2.2,
    );
    fence(
      b,
      [
        [50, 10],
        [58, 4],
      ],
      'picket',
      2.2,
    );
    const wb = board(b, 33.6, 1.0, -0.6, 'ВНИМАНИЕ', 2.2);
    b.poster(6, wb, 0, 1.5, 0.01, 0, 'Windschutzzaun mit Tafel');
    fence(
      b,
      [
        [27.6, 4.2],
        [31.6, 1.7],
      ],
      'picket',
      2.2,
    );
    retaining(
      b,
      [
        [52, -6],
        [54, -20],
      ],
      6.6,
      9.4,
      'graniteW',
      true,
    );
    mosaicWall(b, -28, -8, 0.7, 'sea', 5.6, 3);
    utility(b, b.frame(20, 20, 0), 0, 0);
    trash(b, b.frame(10, 57, 0), 0, 0);
    car(b, -40, 52, 0.5, [0.32, 0.36, 0.34]);
    car(b, 30, 2.4, 0.7, [0.5, 0.2, 0.14]);
    for (const [x, z] of [
      [-6, 60],
      [18, 60],
      [40, 44],
      [60, 48],
      [54, -4],
      [30, -44],
      [0, -62],
      [-20, -58],
      [70, -30],
      [10, 14],
      [-30, 28],
      [-12, 40],
    ])
      (b.r() < 0.45 ? spruce : tree)(b, x, z, 5.5 + b.r() * 2, true);
    for (const [x, z] of [
      [-24, 52],
      [36, 16],
      [-40, -52],
      [56, -44],
    ])
      mound(b, x, z, 1.7, 0.8);
    const t = terminal(b, 74, -78, 0, {
      w: 15,
      d: 9,
      h: 4.4,
      mat: 'woodG',
      tint: [0.72, 0.64, 0.56],
      roof: 'gable',
      title: 'ТРАССА',
      name: 'Ausfahrtsstation',
      dado: DADO.green,
    });
    void t;
    // Letztes Plakat an der Kurve, wo Strasse und Handlauf sich trennen
    const cb = board(b, 38.6, -50.2, 0.7, 'ПУРГА', 2.2);
    b.poster(9, cb, 0, 1.5, 0.01, 0, 'Sturmtafel an der Kurve');
    handrail(b, night.rail!);
    b.label('СТАНЦИЯ «ТРАССА»', 72, -73, 11);
    fence(
      b,
      [
        [58, -73.6],
        [66.4, -73.6],
      ],
      'concrete',
      2.4,
    );
    fence(
      b,
      [
        [81.6, -73.6],
        [89.4, -73.6],
      ],
      'concrete',
      2.4,
    );
    fence(
      b,
      [
        [58, -73.6],
        [57.4, -83.6],
      ],
      'concrete',
      2.4,
    );
    b.solid(b.frame(57.2, -86.4, Math.PI / 2, b.baseH(57.2, -86.4)), 0, 0, 5.6, 0.2, -1, 2.6, { see: true });
    b.solid(b.frame(64.6, -85.4, 0, b.baseH(64.6, -85.4)), 0, 0, 7, 2.3, 0, 2.6);
    truck(b, 84, -84.6, 0.1, [0.3, 0.34, 0.3]);
    b.locker(b.frame(54, -57.6, 0.9), 0, 0, 0);
    wallBanner(b, K.F, -7.6, 3.6, 0.05, 6, 0.6, 'СЕВЕР ПОКОРЁН ЛЮДЬМИ');
    // Laterneninseln
    const L2: [number, number, number][] = [
      [-46, 55, 2.4],
      [-29, 34, 1.4],
      [-16, 9, 0.4],
      [6, 11.6, Math.PI],
      [26, 12, 2.6],
      [45, -14, -1.4],
      [40, -38, 1.5],
      [58, -52, 0.8],
      [80, -60, 3.0],
      [-12, 56, 3],
      [20, 44, 2.4],
      [32, 57, 0.4],
      [58, 26, 3],
      [66, -8, -1.5],
      [18, -34, 0.3],
      [-20, -34, 2.2],
      [-50, -4, 1.4],
      [-50, -40, 1.5],
      [-8, 0, 3],
      [6, -54, 0.4],
      [-28, -64, 0],
    ];
    // Drei Lampengruppen entlang des Hangs: unten, Mitte, oben. Die Boe trifft immer eine ganze Gruppe
    for (const [x, z, y] of L2) {
      const g = x < -14 ? 0 : x < 30 && z > -40 ? 1 : 2;
      lamps(b, [[x, z, y]], { kind: 2, int: 30, range: 17, group: 'gust' + g, h: 5.4 });
    }
    lamps(
      b,
      [
        [-12, -16, 0.8],
        [9, -30, -0.8],
      ],
      { kind: 1, color: WHITEL, h: 4 },
    );
    perimeter(
      b,
      [
        [-67, 63],
        [-89, 63],
        [-89, 89],
        [89, 89],
        [89, -64],
      ],
      'concrete',
      2.6,
    );
    perimeter(
      b,
      [
        [89, -72],
        [89, -89],
        [-67.4, -89],
      ],
      'concrete',
      2.6,
    );
    perimeter(
      b,
      [
        [-67.4, 52],
        [-89, 52],
      ],
      'iron',
      1.4,
    );
    // Die Strasse endet an der Kaikante; dahinter liegt schon die Bucht
    closedRoad(b, -66.2, 57.5, Math.PI / 2, 11);
    fence(
      b,
      [
        [-67.4, 63.2],
        [-67.4, 89],
      ],
      'iron',
      1.1,
    );
    closedRoad(b, 87, -67.6, -Math.PI / 2, 9, 'ДАЛЬШЕ ДОРОГИ НЕТ');
    for (const [x, z, y, w, h] of [
      [120, 40, 1.57, 60, 12],
      [124, -30, 1.57, 50, 15],
      [20, 122, 0, 60, 12],
      [30, -120, 0, 70, 12],
    ] as const)
      farBlock(b, x, z, y, w, h, 12, 0.1);
    quarter(b);
    b.batteries.push({ x: 58, y: 9, z: 66 }, { x: -20, y: 4, z: -66 }, { x: -60, y: 0.4, z: 30 });
    b.patrol = [
      at(b, -36, 44),
      at(b, -20, 14),
      at(b, 14, 48),
      at(b, 24, 8),
      at(b, 44, -20),
      at(b, 60, -52),
      at(b, -8, -10),
      at(b, -26, -42),
      at(b, -54, -20),
      at(b, 56, 24),
      at(b, 14, -44),
      at(b, -50, -56),
    ];
    b.watch = [
      at(b, -26, 40),
      at(b, -6, 12),
      at(b, 30, 18),
      at(b, 42, -28),
      at(b, 12, -20),
      at(b, -36, -44),
      at(b, -52, 16),
      at(b, 26, 52),
      at(b, 62, 14),
      at(b, 66, -54),
      at(b, 4, -50),
      at(b, -60, -40),
    ];
  },
};
