import { escape } from '../../world/kit-annex';
import { gateBadge, planBanner } from '../../world/kit-street';
import type { LevelDef } from '../types';
import { valve } from '../../world/kit-devices';
import { night } from './night';
import { at } from '../types';
import {
  bench,
  board,
  busStop,
  chimney,
  crates,
  drift,
  fence,
  flagpole,
  garages,
  heatPipe,
  honorBoard,
  monument,
  mosaicWall,
  mound,
  roofSlogan,
  SODA,
  sodaMachine,
  streetBanner,
  trash,
  truck,
  utility,
  bus,
  car,
  AMBER,
} from '../../world/kit-props';
import { block, hall, row } from '../../world/kit-building';
import { DADO, innerWindow, notice, radiator } from '../../world/kit-interior';
import { closedRoad, coats, desk, exitGate, factoryLamp, farBlock, gapAt, lampRow, lamps, perimeter, stock, table } from '../common';
import { quarter } from './quarter';

/** 02 — НОРИЛЬСК „Die Schornsteine“. West: Windschutzhoefe · Mitte: Werksplatz · Ost: Werk hinter der Pforte. Werkslicht wechselt im 22-Sekunden-Takt. */
export const level: LevelDef = {
  num: 2,
  id: 'l02',
  slug: '02-norilsk',
  seed: 19760202,
  date: '3. I. 1977 · 23:12',
  city: { de: 'Norilsk', en: 'Norilsk', ru: 'Норильск' },
  title: { de: 'Die Schornsteine', en: 'The Chimneys', ru: 'Трубы' },
  mechanicText: {
    de: 'Dampf verdeckt euch beide. Sein Zischen ruft ihn herbei.',
    en: 'Steam hides you both. Its hiss calls him over.',
    ru: 'Пар скрывает вас обоих. Шипение его зовёт.',
  },
  intro: {
    de: 'Der Zug hielt, obwohl hier nie ein Gleis lag.',
    en: 'The train stopped, though no track was ever laid here.',
    ru: 'Поезд остановился, хотя рельсов здесь никогда не было.',
  },
  outro: {
    de: 'Das Tor zählte mich mit. Es zählte bis zehn.',
    en: 'The gate counted me. It counted to ten.',
    ru: 'Ворота посчитали меня. Они досчитали до десяти.',
  },
  exitText: {
    de: 'Zum äußeren Werktor im Nordosten!',
    en: 'To the outer works gate in the north-east!',
    ru: 'К внешним воротам завода на северо-востоке!',
  },
  env: {
    fog: [0.085, 0.074, 0.064],
    fogDensity: 0.024,
    skyTop: [0.022, 0.019, 0.018],
    skyLow: [0.13, 0.1, 0.072],
    hemiSky: [0.42, 0.4, 0.42],
    hemiGround: [0.24, 0.2, 0.17],
    hemi: 0.52,
    moon: [0.62, 0.54, 0.46],
    moonInt: 0.24,
    moonDir: [-0.5, 0.7, 0.3],
    weather: 'flurry',
    precip: 0.7,
    wind: [2.6, 0.9],
    wet: 0,
    snowCover: 0.72,
    groundTex: 'snow_field_aerial',
    roadTex: 'asphalt_snow',
    paveTex: 'square_concrete_pavers',
    pathTex: 'gravel_floor',
    sat: 0.86,
    tint: [1.07, 1.0, 0.92],
    gain: 1.02,
    ambience: 'amb_industry',
    amb2: 'amb_blizz',
    echo: 0.4,
    vis: 32,
  },
  civil: 0.6,
  dress: {
    mail: 2,
    speakers: 3,
    laundry: 1,
    props: [
      ['Barrel_01', 4, [0.6, 0.6, 0.9]],
      ['old_tyre', 2, [0.7, 0.7, 0.3]],
    ],
  },
  terrain: { half: 95, drift: 0.4, berm: 0.36, ground: 'snow', pathSurf: 'concrete', roadSurf: 'snow' },
  mods: { hearing: 1.1 },
  night,
  build(b) {
    b.path('road', 7, [-99, 38], [-40, 34], [-6, 22], [10, 6], [14, -60], [18, -99]);
    b.path('road', 6, [30, 10], [44, 2], [48, -46], [66, -74]);
    b.path('road', 5, [44, 2], [54, 22], [84, 26]);
    b.path('path', 2.6, [-58, 52], [-44, 34], [-46, 8], [-50, -14], [-34, -24], [-16, -30], [10, -26]);
    b.path('path', 2, [-46, 8], [-24, 4], [-8, 18]);
    b.path('path', 2, [-50, -14], [-74, -18], [-78, -46], [-56, -64], [-22, -66], [12, -62]);
    b.path('path', 2.2, [48, -30], [62, -26]);
    b.plaza('pave', [-30, 12], [4, 2], [4, 30], [-26, 38]);
    const C = hall(b, -64, 63, Math.PI + 0.05, {
      w: 22,
      d: 12,
      h: 4.6,
      mat: 'brickW',
      tint: [0.78, 0.72, 0.64],
      name: 'Столовая № 9',
      lit: 0.55,
      roof: 'flat',
      label: 'СТОЛОВАЯ',
      front: [
        { x: -6.5, y: 0.8, w: 7, h: 2.3, k: 'shop', lit: true },
        { x: 0, y: 0.08, w: 1.5, h: 2.2, k: 'hole' },
        { x: 6.5, y: 0.8, w: 7, h: 2.3, k: 'shop', lit: false },
      ],
      back: row(5, 22, 1.4, 1.5, 1.5, 'win3', { skip: [1] }).concat([{ x: 7.2, y: 0.08, w: 1.4, h: 2.2, k: 'hole' }]),
      left: [{ x: 0, y: 1.4, w: 1.5, h: 1.4, k: 'win3' }],
      right: [{ x: 0, y: 1.4, w: 1.5, h: 1.4, k: 'win3' }],
      rooms: [
        { x0: -10.6, x1: 4.2, z0: -2.4, z1: 5.7, h: 3.4, floor: 'tile', dado: DADO.blue },
        { x0: -10.6, x1: 10.6, z0: -5.7, z1: -2.75, h: 2.9, floor: 'lino', dado: DADO.ochre },
        { x0: 4.55, x1: 10.6, z0: -2.4, z1: 5.7, h: 3.2, floor: 'tile', wall: 'tileW', dado: DADO.none },
      ],
      gaps: [
        { x0: -0.75, x1: 0.75, z0: 5.7, z1: 6, h: 2.15, door: 'glass', double: true },
        { x0: -4, x1: -2.5, z0: -2.75, z1: -2.4, h: 2.15, door: 'wood' },
        { x0: 4.2, x1: 4.55, z0: 0, z1: 1.5, h: 2.15 },
        { x0: -7.9, x1: -6.5, z0: -6, z1: -5.7, h: 2.15, door: 'steel' },
      ],
      plan: { int: 0.8 },
    });
    const f = C.f;
    b.spawn = { x: C.F.px(3, 8), y: 0.3, z: C.F.pz(3, 8), yaw: C.F.yaw + 0.25 };
    b.within(C.zone, () => {
      b.poster(1, f, 3.4, 1.6, -5.68, 0, 'Kantinenflur');
      for (const [x, z] of [
        [-8.6, 3.4],
        [-5.2, 3.6],
        [-8.6, 0.2],
        [-5.0, 0.4],
        [-1.6, 3.2],
      ])
        table(b, f, x, 0.12, z, b.r() * 0.3);
      b.box(f, 'enamel', 0.6, 0.6, -1.6, 6.2, 0.95, 0.7, { tint: [0.6, 0.62, 0.6] });
      b.box(f, 'metal', 0.6, 1.1, -1.6, 6.3, 0.05, 0.85, { tint: [0.6, 0.6, 0.6] });
      b.solid(f, 0.6, -1.6, 6.2, 0.7, 0, 1.6, { see: true });
      b.prop('CashRegister_01', f, 3.0, 1.13, -1.6, 0.2, { s: 1 });
      b.prop('metal_jug', f, -1.4, 1.13, -1.6, 0.4, { s: 0.7 });
      notice(b, f, -10.6, 1.8, 1.8, Math.PI / 2, 1.6, 1, 'МЕНЮ');
      innerWindow(b, f, -7, 1.9, 5.7, Math.PI, 2, 1.7);
      radiator(b, f, -7, 0.12, 5.7, Math.PI, 14);
      b.locker(f, -9.9, 0.12, -5.3, 0);
      b.locker(f, 10.2, 0.12, -4.2, -Math.PI / 2);
      stock(b, f, 9.9, 3.4, -Math.PI / 2);
      b.box(f, 'metal', 7.2, 0.6, 5, 3, 0.95, 0.8, { tint: [0.55, 0.55, 0.55] });
      b.solid(f, 7.2, 5, 3, 0.8, 0, 1.2, { see: true });
      coats(b, f, 7.5, 0.12, -2.77, Math.PI, 6);
    });
    b.sign(C.F, 'СТОЛОВАЯ', 'neon', -6.4, 3.85, 0.05, 5.4, 0.8);
    b.lamp(C.F, 0, 2.8, 1.2, AMBER, 9, 10);
    // Wohnhoefe mit Windschutzwaenden
    const H1 = block(b, -78, 6, Math.PI / 2, {
      len: 42,
      style: 'brickR',
      tint: [0.76, 0.62, 0.54],
      lit: 0.2,
      balc: false,
      entries: [
        { bay: 3, num: 1, stair: false },
        { bay: 9, num: 2, dado: DADO.ochre, name: 'Windhof, Aufgang 2' },
      ],
      label: 'Дом 7',
    });
    b.poster(3, gapAt(H1, 6), 0, 1.55, 0, 0, 'Hauswand am Windhof');
    b.locker(H1.front(3, 0.36), 0, 0, 0);
    const H2 = block(b, -52, -34, 0.0, {
      len: 38,
      style: 'panel',
      floors: 5,
      tint: [0.74, 0.72, 0.7],
      balcTint: [0.5, 0.36, 0.28],
      lit: 0.16,
      entries: [{ bay: 5, num: 1, stair: false }],
      label: 'Дом 9',
    });
    block(b, -24, -14, -Math.PI / 2 - 0.02, {
      len: 26,
      style: 'panel',
      floors: 9,
      tint: [0.66, 0.66, 0.68],
      balcTint: [0.4, 0.42, 0.44],
      lit: 0.2,
      entries: [{ bay: 4, num: 1, stair: false }],
    });
    fence(
      b,
      [
        [-72, -15.5],
        [-72, -28],
      ],
      'concrete',
      3.4,
    );
    fence(
      b,
      [
        [-32, -33],
        [-24, -28.6],
      ],
      'concrete',
      3.4,
    );
    block(b, -38, -76, Math.PI, {
      len: 46,
      style: 'brickW',
      floors: 5,
      tint: [0.7, 0.68, 0.66],
      lit: 0.12,
      entries: [
        { bay: 4, num: 1, stair: false },
        { bay: 10, num: 2, dado: DADO.green, name: 'Дом 11, подъезд 2' },
      ],
      label: 'Дом 11',
    });
    heatPipe(
      b,
      [
        [-92, -30],
        [-74, -44],
      ],
      0.9,
    );
    heatPipe(
      b,
      [
        [-74, -44],
        [-60, -52],
      ],
      3.2,
    );
    heatPipe(
      b,
      [
        [-60, -52],
        [-20, -54],
        [-18, -58],
      ],
      0.9,
    );
    for (const [x, z] of [
      [-58, 0],
      [-60, -8],
      [-40, -8],
    ])
      mound(b, x, z, 1.8, 0.8);
    garages(b, -80, -76, 0.1, 4);
    drift(b, H1.front(-10, 0), 0, 0, 14, 0.8, 1.5);
    drift(b, H2.front(0, 0), 0, 0, 20, 0.7, 1.4);
    trash(b, b.frame(-44, -20, 0), 0, 0);
    bench(b, -52, -6, 0.3);
    car(b, -40, 22, 0.1, [0.4, 0.4, 0.38]);
    utility(b, b.frame(-66, -20, 0), 0, 0);
    b.locker(b.frame(-69.6, -46.6, Math.PI / 2 - 0.6), 0, 0, 0);
    block(b, -14, 74, Math.PI + 0.12, {
      len: 45,
      style: 'panel',
      floors: 5,
      tint: [0.7, 0.68, 0.7],
      balcTint: [0.34, 0.42, 0.46],
      lit: 0.14,
      entries: [
        { bay: 3, num: 1, stair: false },
        { bay: 10, num: 2, stair: false },
      ],
      label: 'Дом 5',
    });
    garages(b, 10, 58, -Math.PI / 2, 5);
    mound(b, -36, 62, 2, 0.9);
    mound(b, -28, 52, 1.6, 0.8);
    // Werksplatz
    const m = b.frame(-10, 18, 0.35);
    b.flatten(m, 0, 0, 7, 7, 2);
    monument(b, m, 'worker', { h: 2.6, s: 2.0, ped: 1, text: 'РАБОЧЕМУ' });
    b.landmarks.push({ x: -10, z: 18, name: 'РАБОЧИЙ' });
    const hb = honorBoard(b, -22, 30, 2.8, 'ЛЮДИ ТРУДА', 6);
    b.poster(2, hb, 2.95 - 0.1, 1.62, 0.01, 0, 'Arbeiterehrentafel');
    flagpole(b, -28, 14, 0);
    flagpole(b, -28.8, 17, 0);
    streetBanner(b, -34, 32, 1.62, 9, 'НИКЕЛЬ — РОДИНЕ!');
    busStop(b, -2, 34, Math.PI - 0.2, 'ЗАВОД', { modern: true });
    bus(b, -22, 41, -0.1, [0.28, 0.4, 0.42]);
    sodaMachine(b, b.frame(-5, 7, Math.PI * 0.05), 0, 0);
    const K = hall(b, -6, -48, 0.08, {
      w: 30,
      d: 14,
      h: 8.4,
      mat: 'concrete',
      tint: [0.82, 0.78, 0.74],
      name: 'ДК «Металлург»',
      kind: 'culture',
      lit: 0.3,
      front: [...row(8, 30, 0.7, 2.6, 6.2, 'factory', { skip: [0, 1, 2] }), { x: -13, y: 0.08, w: 1.5, h: 2.2, k: 'hole' }],
      left: [{ x: 0, y: 1.2, w: 2, h: 1.5, k: 'win3' }],
      back: [...row(7, 30, 1.2, 1.7, 1.6, 'win3', { skip: [1] }), { x: 9.6, y: 0.08, w: 1.4, h: 2.2, k: 'hole' }],
      rooms: [
        { x0: -14.6, x1: -5, z0: -6.7, z1: 6.7, h: 3.6, floor: 'terr', dado: DADO.red },
        { x0: -4.6, x1: 6, z0: -2, z1: 6.7, h: 5.2, floor: 'terr', wall: 'plaster2', dado: DADO.none },
      ],
      gaps: [
        { x0: -13.75, x1: -12.25, z0: 6.7, z1: 7, h: 2.15, door: 'wood', double: true },
        { x0: -5, x1: -4.6, z0: 1, z1: 2.6, h: 2.3 },
        { x0: -10.3, x1: -8.9, z0: -7, z1: -6.7, h: 2.15, door: 'steel' },
      ],
    });
    b.sign(K.F, 'steel', 'mosaic', -7.4, 4.4, 0.04, 8.6, 5.2);
    b.sign(K.F, 'ДК МЕТАЛЛУРГ', 'neon', 6, 7.75, 0.06, 10, 1);
    b.label('ДК «МЕТАЛЛУРГ»', -6, -48, 12, -0.08);
    b.poster(6, K.F, -10.9, 1.6 - 0.05, 0.03, 0, 'Seiteneingang des Kulturhauses', 0.62, 0.9);
    b.lamp(K.F, -13, 2.7, 1.2, AMBER, 9, 9);
    for (const x of [-8, 6]) b.lamp(K.F, x, 0.7, 4, [1, 0.74, 0.44], 14, 12, { kind: 'accent' });
    b.within(K.zone, () => {
      const g = K.f;
      b.prop('sofa_02', g, -13.8, 0.12, -3, Math.PI / 2, { s: 1, box: [1.4, 0.8, 0.9] });
      b.locker(g, -14.2, 0.12, 0.6, Math.PI / 2);
      notice(b, g, -14.6, 1.8, 3.4, Math.PI / 2, 1.8, 1.1, 'КРУЖКИ');
      for (const z of [0, 3.4]) b.prop('painted_wooden_bench', g, 0.5, 0.12, z, 0, { s: 1.2, box: [1.7, 0.6, 0.9] });
      b.sign(g, 'ТИШИНА', 'slogan', 0.7, 3.6, -1.96, 4, 0.7);
      b.prop('marble_bust_01', g, 5.2, 1.1, 0.4, -0.7, { s: 1.3 });
      b.box(g, 'graniteW', 5.2, 0.6, 0.4, 0.6, 1.0, 0.6, { tint: [0.6, 0.55, 0.54] });
      b.solid(g, 5.2, 0.4, 0.6, 0.6, 0, 2);
    });
    // Werksgrenze mit Pfoertnerloge
    fence(
      b,
      [
        [26, 94],
        [27, 17.8],
      ],
      'concrete',
      2.8,
    );
    fence(
      b,
      [
        [28.4, 1.6],
        [27, -22],
      ],
      'concrete',
      2.8,
    );
    fence(
      b,
      [
        [25.4, -58],
        [24, -94],
      ],
      'concrete',
      2.8,
    );
    const G = hall(b, 27.6, 9.6, -Math.PI / 2 + 0.05, {
      w: 15,
      d: 6.4,
      h: 3.5,
      mat: 'brickW',
      tint: [0.72, 0.7, 0.66],
      name: 'Проходная',
      lit: 0.8,
      front: [
        { x: 4.6, y: 0.08, w: 1.5, h: 2.2, k: 'hole' },
        { x: -2, y: 1.1, w: 3, h: 1.3, k: 'win3', lit: true },
      ],
      back: [
        { x: -4.6, y: 0.08, w: 1.5, h: 2.2, k: 'hole' },
        { x: 2, y: 1.1, w: 3, h: 1.3, k: 'win3', lit: true },
      ],
      rooms: [
        { x0: 2.6, x1: 7.1, z0: -2.9, z1: 2.9, h: 2.8, floor: 'lino', dado: DADO.green },
        { x0: -7.1, x1: 2.25, z0: -2.9, z1: 2.9, h: 2.8, floor: 'lino', dado: DADO.blue },
      ],
      gaps: [
        { x0: 3.85, x1: 5.35, z0: 2.9, z1: 3.2, h: 2.15, door: 'wood' },
        { x0: 3.85, x1: 5.35, z0: -3.2, z1: -2.9, h: 2.15, door: 'wood' },
        { x0: 2.25, x1: 2.6, z0: -0.7, z1: 0.8, h: 2.15, door: 'wood' },
      ],
    });
    b.sign(G.F, 'ПРОХОДНАЯ', 'neon', 0, 3.05, 0.05, 5.6, 0.7);
    b.lamp(G.F, 4.6, 2.7, 1, AMBER, 9, 10);
    b.lamp(G.B, -4.6, 2.7, 1, SODA, 9, 10);
    b.within(G.zone, () => {
      const g = G.f;
      b.poster(4, g, -2.6, 1.6, -2.88, 0, 'Pförtnerloge');
      desk(b, g, 0.6, 0.12, 1.9, Math.PI, true);
      b.locker(g, -6.7, 0.12, 0.6, Math.PI / 2);
      b.prop('steel_frame_shelves_01', g, -4.8, 0.12, 2.55, Math.PI, { s: 1, box: [1, 0.5, 1.8] });
      b.prop('wall_clock', g, -0.8, 2.3, -2.87, 0, { s: 1 });
      b.prop('old_bed_frame', g, -5.6, 0.12, -2.1, Math.PI / 2, { s: 1, box: [0.9, 1.9, 0.7] });
      for (const x of [6.2, 6.7]) {
        b.cyl(g, 'chrome', x, 0.12, 0, 0.05, 0.05, 0.95, 8, [0.6, 0.6, 0.6]);
      }
      b.solid(g, 6.6, 0, 0.9, 0.1, 0, 1, { see: true });
      b.sign(g, 'ПРЕДЪЯВИ ПРОПУСК', 'slogan', 4.85, 2.45, 2.88, 2.6, 0.34, Math.PI);
    });
    // Werk
    const w = hall(b, 66, 42, Math.PI + 0.06, {
      w: 34,
      d: 20,
      h: 7.4,
      mat: 'brickR',
      tint: [0.6, 0.52, 0.48],
      roof: 'saw',
      name: 'Ремонтный цех',
      lit: 0.45,
      front: [...row(5, 34, 1.6, 4.2, 4.2, 'factory', { skip: [2], lit: true }), { x: 0, y: 0.05, w: 4, h: 4.2, k: 'hole' }],
      back: row(6, 34, 1.8, 3.6, 3.6, 'factory'),
      left: [...row(2, 20, 1.8, 3.4, 3.6, 'factory')],
      right: [
        { x: -4, y: 0.08, w: 1.5, h: 2.2, k: 'hole' },
        { x: 4, y: 1.8, w: 3.4, h: 3.6, k: 'factory' },
      ],
      rooms: [{ x0: -16.6, x1: 16.6, z0: -9.6, z1: 9.6, h: 6.8, wall: 'brickR', floor: 'concF', tint: [0.6, 0.56, 0.52], dado: DADO.none }],
      gaps: [
        { x0: -2, x1: 2, z0: 9.6, z1: 10, h: 4.1 },
        { x0: 16.6, x1: 17, z0: 3.3, z1: 4.7, h: 2.15, door: 'steel' },
      ],
      plan: { lamps: false },
    });
    b.within(w.zone, () => {
      const g = w.f;
      for (const [x, z, q] of [
        [-11, -4, ''],
        [-11, 5, 'flick'],
        [0, 0, ''],
        [11, -4, 'flick'],
        [11, 5, ''],
      ] as const)
        factoryLamp(b, g, x, 5.4, z, SODA, 18, q);
      for (const x of [-9, -3, 4, 10]) {
        b.prop('old_drill_press', g, x, 0.12, -6.8, b.r(), { s: 1.1, box: [0.9, 0.9, 2] });
      }
      for (const [x, z] of [
        [-12, 1],
        [7, 2],
      ]) {
        b.box(g, 'metal', x, 0.55, z, 3.4, 0.85, 1.1, { tint: [0.3, 0.34, 0.33] });
        b.prop('bench_vice_01', g, x + 1, 0.98, z, 0.3, { s: 1.2 });
        b.solid(g, x, z, 3.4, 1.1, 0, 1.3, { see: true });
      }
      for (const x of [-6, 6]) {
        b.box(g, 'metal', x, 3.4, 0, 0.4, 6.6, 0.4, { tint: [0.35, 0.36, 0.36] });
        b.solid(g, x, 0, 0.4, 0.4, 0, 6);
      }
      b.box(g, 'enamel', 0, 5.9, 0, 33, 0.35, 0.5, { tint: [0.45, 0.32, 0.08] });
      notice(b, g, -12.5, 2, -9.58, 0, 2.6, 1.4, 'НАШ ЦЕХ');
      b.poster(5, g, -10.4, 1.7, -9.57, 0, 'Werkstatt-Anschlagtafel');
      b.locker(g, 13, 0.12, -9.2, 0);
      b.locker(g, 14.1, 0.12, -9.2, 0);
      crates(b, g.sub(13, 0.12, 6.5), 0, 0, 0.4);
      crates(b, g.sub(-14.4, 0.12, 7), 0, 0, 1.2);
      b.prop('hand_truck', g, 2.8, 0.12, -7.6, 0.5, { s: 1 });
      b.sign(g, 'СОБЛЮДАЙ ТЕХНИКУ БЕЗОПАСНОСТИ', 'slogan', 4, 4.6, -9.55, 8, 0.8);
    });
    planBanner(b, w.F, 8.6, 6.5, 0.05, 9, 1.5, 'ПЛАН ПЯТИЛЕТКИ|ВЫПОЛНИМ ДОСРОЧНО!');
    // Rohrgang: ueberdachte Metallgalerie
    const P = hall(b, 34, -40, 0, {
      w: 4.6,
      d: 36,
      h: 3.6,
      mat: 'corr',
      tint: [0.5, 0.48, 0.46],
      roof: 'barrel',
      name: 'Трубный коридор',
      lit: 0.5,
      plinth: 0.4,
      front: [{ x: 0, y: 0.05, w: 2, h: 2.4, k: 'hole' }],
      back: [{ x: 0, y: 0.05, w: 2, h: 2.4, k: 'hole' }],
      left: row(7, 36, 1.5, 2.2, 1, 'factory'),
      right: row(7, 36, 1.5, 2.2, 1, 'factory'),
      rooms: [{ x0: -2, x1: 2, z0: -17.6, z1: 17.6, h: 3.1, wall: 'sheet', floor: 'metal', tint: [0.6, 0.58, 0.55], dado: DADO.none }],
      gaps: [
        { x0: -1, x1: 1, z0: 17.6, z1: 18, h: 2.35 },
        { x0: -1, x1: 1, z0: -18, z1: -17.6, h: 2.35 },
      ],
      plan: { lamps: false },
    });
    b.within(P.zone, () => {
      const g = P.f;
      for (let i = 0; i < 5; i++) {
        const z = -14 + i * 7;
        b.box(g, 'metal', 0, 2.98, z, 0.3, 0.1, 0.3, { tint: [0.1, 0.1, 0.1] });
        b.box(g, 'glow', 0, 2.9, z, 0.18, 0.08, 0.18, { tint: SODA });
        b.lamp(g, 0, 2.75, z, SODA, 6, 8, { group: i % 2 ? 'flick' : '' });
      }
      for (const [y, r] of [
        [2.55, 0.22],
        [2.05, 0.15],
        [0.45, 0.17],
      ])
        b.tube(
          g,
          'sheet',
          [
            [-1.72, y, -17.5],
            [-1.72, y, 17.5],
          ],
          r,
          9,
          [0.55, 0.5, 0.45],
        );
      b.solid(g, -1.8, 0, 0.45, 35, 0, 1.2, { see: true });
      b.poster(7, g, 1.98, 1.6, -4.6, -Math.PI / 2, 'Überdachter Rohrgang');
      b.locker(g, 1.66, 0.12, 4.4, -Math.PI / 2);
    });
    const U = hall(b, 71, -22, -Math.PI / 2 - 0.04, {
      w: 12,
      d: 7.5,
      h: 3.4,
      mat: 'brickW',
      tint: [0.68, 0.7, 0.7],
      name: 'Раздевалка',
      lit: 0.5,
      front: [
        { x: -3.6, y: 0.08, w: 1.5, h: 2.2, k: 'hole' },
        { x: 2, y: 1.5, w: 4, h: 0.9, k: 'ribbon', lit: true },
      ],
      back: [{ x: 0, y: 1.6, w: 5, h: 0.8, k: 'ribbon' }],
      rooms: [{ x0: -5.6, x1: 5.6, z0: -3.4, z1: 3.4, h: 2.9, floor: 'tile', wall: 'tileW', dado: DADO.none }],
      gaps: [
        { x0: -4.35, x1: -2.85, z0: 3.4, z1: 3.75, h: 2.15, door: 'steel' },
        { x0: 3.2, x1: 4.4, z0: -3.75, z1: -3.4, sill: 0.95, h: 1.35 }, // Fluchtfenster (0.16)
      ],
    });
    b.sign(U.F, 'РАЗДЕВАЛКА', 'shop', 2, 2.9, 0.04, 2.8, 0.4);
    b.lamp(U.F, -3.6, 2.7, 0.9, SODA, 8, 9, { group: 'flick' });
    b.within(U.zone, () => {
      const g = U.f;
      for (let i = 0; i < 4; i++) b.locker(g, -1.6 + i * 1.06, 0.12, -3.05, 0);
      b.poster(8, g, 5.58, 1.6, 1.2, -Math.PI / 2, 'Umkleideraum');
      escape(b, g, 3.8, -3.58, 'z');
      b.prop('painted_wooden_bench', g, 1.6, 0.12, 0.6, 0, { s: 1.2, box: [1.7, 0.6, 0.6] });
      coats(b, g, 2.6, 0.12, 3.4, Math.PI, 8);
    });
    const Z2 = hall(b, 74, -52, -Math.PI / 2, {
      w: 24,
      d: 14,
      h: 11,
      mat: 'corr',
      tint: [0.42, 0.4, 0.4],
      roof: 'gable',
      name: 'x',
      lit: 0.3,
      front: [{ x: 0, y: 0, w: 5, h: 5, k: 'gate' }, ...row(4, 24, 6.6, 3, 2, 'factory', { lit: true })],
      label: 'ЦЕХ № 2',
    });
    truck(b, 52, -14, 1.4, [0.34, 0.3, 0.2]);
    truck(b, 40, 26, 0.2);
    crates(b, b.frame(56, -34, 0.3), 0, 0);
    crates(b, b.frame(40, 34, 1), 0, 0);
    b.locker(b.frame(56.6, 24.5, Math.PI + 0.1), 0, 0, 0);
    heatPipe(
      b,
      [
        [34, 92],
        [36, 62],
        [42, 30],
      ],
      4.2,
      0.5,
      2,
    );
    heatPipe(
      b,
      [
        [84, -4],
        [60, -4],
        [40, -12],
      ],
      4.2,
      0.5,
      2,
    );
    mosaicWall(b, 41, -6, Math.PI / 2 - 0.2, 'steel', 5, 3);
    const E = exitGate(b, 68, -84, 0.0, { title: 'ВЫХОД · ВОРОТА 4', mat: 'brickR', tint: [0.6, 0.5, 0.46] });
    gateBadge(b, E, 0, 6.1, 0, 1.7);
    fence(
      b,
      [
        [24, -84.2],
        [64.2, -84],
      ],
      'concrete',
      2.8,
    );
    fence(
      b,
      [
        [71.8, -84],
        [94.6, -84],
      ],
      'concrete',
      2.8,
    );
    // Die Tafel am Tor bleibt Wegweiser; das letzte Plakat haengt an der Wand von Halle 2
    const pb = board(b, 63.4, -81.4, 0.5, 'ОБЪЯВЛЕНИЯ', 2.4);
    b.sign(pb, 'ВОРОТА 4 →', 'arrow', 0, 1.5, 0.03, 1.7, 0.5);
    b.poster(9, Z2.F, 9.4, 1.6, 0.03, 0, 'Wand von Halle 2');
    b.lamp(Z2.F, 9.4, 2.9, 1.1, SODA, 9, 9);
    valve(b, 56.2, -61.4, 1.2, [62.4, -68]);
    valve(b, -50.4, 26.4, 2.6, [-45.4, 22]);
    valve(b, 44.6, -20.4, -1.2, [47.6, -26]);
    // Die Leitung der Vorfuehrung; danach laesst sie sich genauso benutzen
    valve(b, -58.4, 50.4, -2.0, [-54.4, 46.4]);
    void E;
    b.label('ВОРОТА 4', 68, -80, 11);
    lampRow(b, [-94, 38], [-40, 34], 3, 5, { group: '' });
    lampRow(b, [12, 0], [15, -88], 5, -5, { color: SODA });
    for (const [x, z, y, g] of [
      [40, 8, 1, ''],
      [52, -8, -1.5, 'flick'],
      [44, -24, 1.4, ''],
      [53, -40, -1.4, 'flick'],
      [58, -62, -0.7, ''],
      [76, -72, 0.4, 'flick'],
      [60, 18, 2.8, ''],
      [84, 22, 2.8, 'flick'],
      [38, 46, 1.4, 'flick'],
      [30, -20, 0.4, 'flick'],
    ] as const)
      lamps(b, [[x, z, y]], { kind: 0, color: SODA, group: g, int: 36, range: 21 });
    lamps(
      b,
      [
        [-48, 14, 0.4],
        [-62, -4, 1.2],
        [-42, -22, 2.4],
        [-76, -34, 0.4],
        [-50, -62, 0.4],
        [-14, -62, 0.2],
      ],
      { kind: 2, int: 20 },
    );
    lamps(
      b,
      [
        [-26, 34, 2.4],
        [2, 8, -1],
        [-26, 10, 1],
      ],
      { kind: 1 },
    );
    perimeter(
      b,
      [
        [-94, 34],
        [-94, -94],
        [94, -94],
        [94, 94],
        [-94, 94],
        [-94, 43],
      ],
      'concrete',
      2.8,
    );
    closedRoad(b, -92.5, 38.5, Math.PI / 2, 8);
    closedRoad(b, 17.6, -92, 0, 6, 'ПРОЕЗД ЗАКРЫТ');
    for (const [x, z, h] of [
      [112, -46, 96],
      [124, -10, 112],
      [108, 24, 88],
      [40, -124, 80],
    ] as const)
      chimney(b, x, z, h, 3.4);
    for (const [x, z, y, w, h] of [
      [-122, 0, 1.6, 60, 27],
      [-60, -120, 0, 60, 27],
      [-118, 70, 1.5, 40, 15],
      [-40, 122, 0, 70, 15],
      [70, 126, 0, 70, 22],
      [130, 70, 1.5, 50, 26],
    ] as const)
      farBlock(b, x, z, y, w, h, 14, 0.14, [0.3, 0.28, 0.27]);
    roofSlogan(b, b.frame(66, 42, Math.PI + 0.06).sub(0, 0, 9), 10, 20, 'ДАДИМ МЕТАЛЛ!');
    quarter(b);
    b.batteries.push({ x: 58, y: 0.5, z: 47 }, { x: -86, y: 0.4, z: -62 }, { x: 45, y: 0.4, z: -72 });
    b.patrol = [
      at(b, -46, 8),
      at(b, -50, -14),
      at(b, -20, -28),
      at(b, -10, 28),
      at(b, 12, -20),
      at(b, 46, 0),
      at(b, 48, -40),
      at(b, 34, -62),
      at(b, 54, 22),
      at(b, -60, -62),
      at(b, 60, -70),
    ];
    b.watch = [
      at(b, -36, 30),
      at(b, -56, 14),
      at(b, -14, 4),
      at(b, 10, -44),
      at(b, -40, -12),
      at(b, 42, -16),
      at(b, 56, -56),
      at(b, 38, 18),
      at(b, 80, 22),
      at(b, -74, -36),
      at(b, 18, 24),
      at(b, 30, -64),
    ];
  },
};
