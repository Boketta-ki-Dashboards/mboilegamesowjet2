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
  crates,
  fence,
  flagpole,
  garages,
  kiosk,
  monument,
  mosaicWall,
  mound,
  phoneBooth,
  playground,
  roofSlogan,
  sodaMachine,
  spruce,
  streetBanner,
  trash,
  tree,
  utility,
  wallBanner,
  WHITEL,
} from '../../world/kit-props';
import { block, column, hall, portico, row } from '../../world/kit-building';
import { Frame } from '../../world/builder';
import { DADO, notice, stairPoster } from '../../world/kit-interior';
import { closedRoad, coats, farBlock, gapAt, lampRow, lamps, perimeter, shelfRow, table, terminal, underpass } from '../common';
import { quarter } from './quarter';

/** 07 — НОВОСИБИРСК „Die stille Magistrale“. Eine 24 m breite Magistrale teilt die Karte; Querung ebenerdig (exponiert) oder durch die Unterfuehrung (eng). Kuppelbau als Silhouette. */
export const level: LevelDef = {
  num: 7,
  id: 'l07',
  slug: '07-novosibirsk',
  seed: 19760707,
  date: '1. V. 1977 · 23:12',
  city: { de: 'Nowosibirsk', en: 'Novosibirsk', ru: 'Новосибирск' },
  title: { de: 'Die stille Magistrale', en: 'The Silent Avenue', ru: 'Тихая магистраль' },
  mechanicText: {
    de: 'Wechseln die Busse, kannst du in der Menge verschwinden.',
    en: 'When the buses change you can vanish in the crowd.',
    ru: 'Когда люди пересаживаются, можно затеряться в толпе.',
  },
  intro: {
    de: 'Der Vorhang war gefallen. Im Saal saß noch jemand.',
    en: 'The curtain had fallen. Someone still sat in the hall.',
    ru: 'Занавес упал. В зале ещё кто-то сидел.',
  },
  outro: {
    de: 'Im Bus nach Osten schlief ein Mann mit meinem Gesicht.',
    en: 'On the bus heading east slept a man with my face.',
    ru: 'В автобусе на восток спал человек с моим лицом.',
  },
  exitText: {
    de: 'Zur Fernbuspassage im Südosten!',
    en: 'To the coach passage in the south-east!',
    ru: 'К междугородным автобусам на юго-востоке!',
  },
  env: {
    fog: [0.046, 0.062, 0.096],
    fogDensity: 0.0165,
    skyTop: [0.008, 0.012, 0.028],
    skyLow: [0.06, 0.08, 0.125],
    hemiSky: [0.32, 0.44, 0.72],
    hemiGround: [0.2, 0.25, 0.36],
    hemi: 0.6,
    moon: [0.62, 0.76, 1.0],
    moonInt: 0.78,
    moonDir: [-0.45, 0.62, 0.42],
    weather: 'clear',
    precip: 0.12,
    wind: [0.4, 0.1],
    wet: 0,
    snowCover: 0.9,
    groundTex: 'snow_02',
    roadTex: 'asphalt_snow',
    paveTex: 'square_concrete_pavers',
    pathTex: 'snow_field_aerial',
    sat: 0.88,
    tint: [0.92, 0.99, 1.12],
    gain: 1.02,
    ambience: 'amb_city',
    amb2: 'amb_snow',
    echo: 0.55,
    vis: 42,
  },
  civil: 0.8,
  dress: { news: 1, mail: 3, speakers: 2, laundry: 1, props: [['covered_car', 1, [4.4, 1.9, 1.4]]] },
  terrain: { half: 100, drift: 0.42, berm: 0.4, ground: 'snow', pathSurf: 'concrete', roadSurf: 'asphalt' },
  mods: { sight: 1.1 },
  night,
  build(b) {
    b.path('road', 24, [-104, 0], [104, 0]);
    b.path('road', 7, [-60, -10], [-62, -52], [-104, -56]);
    b.path('road', 7, [58, -10], [60, -60], [62, -104]);
    b.path('road', 7, [50, 10], [52, 44], [104, 48]);
    b.path('road', 6, [-50, 10], [-52, 56], [-48, 104]);
    b.path('pave', 5, [-100, -15.5], [100, -15.5]);
    b.path('pave', 5, [-100, 15.5], [100, 15.5]);
    b.plaza('pave', [-38, -18], [38, -18], [38, -44], [-38, -44]);
    b.path('path', 2.4, [-20, 24], [-18, 46], [-32, 66]);
    b.path('path', 2.2, [-18, 46], [14, 52], [40, 44]);
    b.path('path', 2.2, [14, 52], [18, 78], [-6, 88]);
    b.path('path', 2.2, [52, 70], [30, 74], [18, 78]);
    b.path('path', 2.2, [-62, -52], [-84, -74], [-60, -88]);
    b.path('path', 2.2, [44, -40], [44, -72], [58, -78]);
    // Theater mit Kuppel
    const T = hall(b, 0, -68, 0, {
      w: 46,
      d: 26,
      h: 10.5,
      mat: 'plasterG',
      tint: [1, 0.95, 0.88],
      name: 'Театр оперы и балета',
      kind: 'culture',
      ped: true,
      plinth: 1.1,
      plinthMat: 'graniteW',
      lit: 0.4,
      front: [
        ...row(12, 46, 2, 1.7, 3.2, 'win3', { skip: [3, 4, 5, 6, 7, 8] }),
        { x: -3.6, y: 1.08, w: 2, h: 2.9, k: 'hole' },
        { x: 3.6, y: 1.08, w: 2, h: 2.9, k: 'door' },
        ...row(12, 46, 6.8, 1.7, 2.4, 'win3'),
      ],
      left: [...row(5, 26, 6.8, 1.6, 2.4, 'win3'), { x: 6, y: 1.08, w: 1.5, h: 2.3, k: 'hole' }],
      right: row(5, 26, 2, 1.6, 2.8, 'win3'),
      rooms: [
        { x0: -14, x1: 14, z0: 2, z1: 12.7, h: 5.4, floor: 'marble', wall: 'plaster2', tint: [0.9, 0.84, 0.76], dado: [0.44, 0.18, 0.2] },
        { x0: -22.7, x1: -14.35, z0: 2, z1: 9, h: 3.4, floor: 'woodF', dado: DADO.red },
      ],
      gaps: [
        { x0: -4.6, x1: -2.6, z0: 12.7, z1: 13, h: 2.85, door: 'glass', double: true },
        { x0: -14.35, x1: -14, z0: 4, z1: 5.6, h: 2.4 },
        { x0: -23, x1: -22.7, z0: 5.25, z1: 6.75, h: 2.25, door: 'wood' },
      ],
      plan: { y: 1.1, int: 1.4 },
    });
    portico(b, T.F, 24, 1.1, 7, 8, 5, { title: 'ТЕАТР ОПЕРЫ И БАЛЕТА', tint: [1, 0.96, 0.9] });
    const dome: [number, number][] = Array.from({ length: 13 }, (_, i) => {
      const a = (i / 12) * Math.PI * 0.5;
      return [16 * Math.cos(a) + 0.01, 13 + Math.sin(a) * 11];
    });
    b.lathe(
      T.f,
      'plaster2',
      0,
      -4,
      [
        [16.6, 10.5],
        [16.6, 12.6],
        [17, 13],
      ],
      40,
      [0.9, 0.86, 0.8],
    );
    b.lathe(T.f, 'metal', 0, -4, dome, 40, [0.42, 0.46, 0.5]);
    b.lathe(
      T.f,
      'gold',
      0,
      -4,
      [
        [1.2, 24],
        [1, 25.4],
        [0.01, 27],
      ],
      16,
      [0.7, 0.55, 0.25],
    );
    b.label('ТЕАТР', 0, -70, 16);
    b.landmarks.push({ x: 0, z: -30, name: 'СКУЛЬПТУРА' });
    for (const x of [-18, -9, 9, 18]) b.lamp(T.F, x, 0.9, 6.4, [1, 0.88, 0.66], 26, 16, { kind: 'accent' });
    wallBanner(b, T.F, -17.6, 6.0, 0.05, 8, 0.8, '1 МАЯ');
    wallBanner(b, T.F, 17.6, 6.0, 0.05, 8, 0.8, 'СЛАВА КПСС');
    b.spawn = { x: T.L.px(6.0, 6.4), y: 0.4, z: T.L.pz(6.0, 6.4), yaw: -Math.PI / 2 - 0.5 };
    const so = T.L.sub(6, 0, 0);
    b.box(so, 'granite', 0, 0.55, 0.9, 2.4, 1.1, 1.8, { tint: [0.7, 0.7, 0.7], skip: 'b' });
    b.walk(so, 0, 0.9, 2.4, 1.86, 1.1, 1.1, 'stone');
    b.solid(so, 0, 0.9, 2.4, 1.74, -1, 1.06, { see: true });
    for (let i = 0; i < 6; i++)
      b.box(so, 'granite', 0, (1.1 * (6 - i - 0.5)) / 6 / 1, 1.8 + 0.17 + i * 0.34, 2.4, (1.1 * (6 - i)) / 6, 0.34, {
        tint: [0.72, 0.72, 0.72],
        skip: 'b',
      });
    b.walk(so, 0, 1.8 + 1.02, 2.4, 2.08, 1.1, 0, 'stone');
    for (const q of [-1.26, 1.26]) b.solid(so, q, 2, 0.1, 4, -1, 2, { see: true });
    b.lamp(so, 0, 3.8, 1.2, AMBER, 11, 11);
    b.within(T.zone, () => {
      const g = T.f;
      b.sign(g, 'music', 'mosaic', 0, 4.2, 2.03, 11, 4);
      b.poster(1, g, 7.2, 2.7, 2.02, 0, 'Foyer-Infotafel');
      notice(b, g, 9.4, 2.9, 2, 0, 2, 1.2, 'РЕПЕРТУАР');
      for (const s of [-1, 1])
        for (const z of [5, 10]) {
          column(b, g, s * 8.4, z, 1.1, 5.2, 0.34, 'marble', [0.7, 0.62, 0.56]);
        }
      b.locker(g, 13.62, 1.1, 4, -Math.PI / 2);
      b.locker(g, -22.3, 1.1, 3, Math.PI / 2);
      coats(b, g, -18, 1.1, 2.02, 0, 12);
      b.box(g, 'woodD', -18, 1.6, 4, 6, 1, 0.5, { tint: [0.5, 0.36, 0.26] });
      b.solid(g, -18, 4, 6, 0.5, 0, 2.6, { see: true });
      b.prop('sofa_02', g, 12.6, 1.1, 8, -Math.PI / 2, { s: 1, box: [1.4, 0.8, 0.9] });
      b.prop('marble_bust_01', g, -12.6, 2.2, 10.6, 2.4, { s: 1.4 });
      b.box(g, 'graniteW', -12.6, 1.65, 10.6, 0.7, 1.1, 0.7, { tint: [0.6, 0.55, 0.54] });
      b.solid(g, -12.6, 10.6, 0.7, 0.7, 0, 2.8);
    });
    // Platz
    const m = new Frame(0, 0, -30, 0);
    b.flatten(m, 0, 0, 8, 8, 2);
    monument(b, m, 'lenin', { h: 3.6, s: 2.6, text: 'В. И. ЛЕНИН' });
    for (const s of [-1, 1]) {
      const q = new Frame(s * 11, 0, -33, s * -0.35);
      b.flatten(q, 0, 0, 7, 7, 2);
      monument(b, q, s < 0 ? 'worker' : 'kolkhoznitsa', { h: 1.5, s: 1.9, ped: 1, light: false });
    }
    const pb = board(b, 19, -24, -0.5, 'НОВОСТИ', 2.4);
    b.poster(2, pb, 0, 1.5, 0.01, 0, 'Platz nahe dem Denkmal');
    for (let i = 0; i < 5; i++) {
      flagpole(b, -34 + i * 3, -20.4);
      flagpole(b, 22 + i * 3, -20.4);
    }
    for (const [x, z, y] of [
      [-20, -38, 0],
      [20, -38, 0],
      [-28, -30, 1.57],
      [28, -30, -1.57],
    ] as const)
      bench(b, x, z, y);
    sodaMachine(b, b.frame(-33, -42.6, 0), 0, 0);
    sodaMachine(b, b.frame(-32, -42.6, 0), 0, 0);
    kiosk(b, 32, -42, 0, 'МОРОЖЕНОЕ', [0.42, 0.56, 0.66]);
    const Lb = hall(b, 46, -40, -Math.PI / 2, {
      w: 24,
      d: 13,
      h: 7,
      mat: 'brickW',
      tint: [0.86, 0.84, 0.82],
      name: 'Библиотека',
      lit: 0.4,
      front: [...row(6, 24, 0.7, 2.6, 5.4, 'factory', { skip: [2] }), { x: -2, y: 0.08, w: 1.7, h: 2.3, k: 'hole' }],
      right: row(3, 13, 1.4, 1.6, 1.8, 'win3'),
      left: row(3, 13, 1.4, 1.6, 1.8, 'win3'),
      rooms: [
        { x0: -5.4, x1: 1.4, z0: -0.6, z1: 6.1, h: 3.4, floor: 'terr', dado: DADO.blue },
        { x0: 1.75, x1: 11.6, z0: -6.1, z1: 6.1, h: 3.8, floor: 'woodF', dado: DADO.ochre },
      ],
      gaps: [
        { x0: -2.85, x1: -1.15, z0: 6.1, z1: 6.5, h: 2.25, door: 'glass', double: true },
        { x0: 1.4, x1: 1.75, z0: 1.4, z1: 3, h: 2.3 },
        { x0: 11.6, x1: 12, z0: 1.5, z1: 2.7, sill: 0.95, h: 1.35 }, // Fluchtfenster (0.16)
      ],
    });
    b.sign(Lb.F, 'БИБЛИОТЕКА', 'neon', -2, 3.4, 0.06, 6, 0.8);
    b.label('БИБЛИОТЕКА', 46, -40, 11, Math.PI / 2);
    b.lamp(Lb.F, -2, 2.9, 1.3, AMBER, 11, 11);
    b.within(Lb.zone, () => {
      const g = Lb.f;
      b.poster(5, g, -3.4, 1.65, -0.58, 0, 'Bibliotheksvorraum');
      escape(b, g, 11.8, 2.1, 'x');
      b.locker(g, -5, 0.12, 2, Math.PI / 2);
      for (const z of [-4.6, -1.8]) shelfRow(b, g, 3.6, 11, 0.12, z, 0, 5);
      for (const x of [4.4, 8.6]) table(b, g, x, 0.12, 3.4, 0.05);
      b.prop('painted_wooden_bench', g, 0.6, 0.12, 4.6, -Math.PI / 2, { s: 1, box: [1.5, 0.6, 0.9] });
    });
    block(b, -58 + -22, -34, Math.PI / 2, {
      len: 34,
      style: 'stalin',
      floors: 5,
      tint: [0.92, 0.86, 0.8],
      lit: 0.2,
      entries: [{ bay: 4, num: 1, stair: false }],
      shop: { bays: [6, 7], name: 'ГАСТРОНОМ' },
      label: 'Красный пр., 38',
    });
    const Nb = block(b, -40, -84, 0.02, {
      len: 32,
      style: 'brickW',
      floors: 5,
      tint: [0.8, 0.8, 0.84],
      balcTint: [0.5, 0.42, 0.34],
      lit: 0.16,
      entries: [{ bay: 4, num: 1, stair: false }],
    });
    b.locker(Nb.front(9, 0.36), 0, 0, 0);
    block(b, 84, -44, -Math.PI / 2, {
      len: 48,
      style: 'brezh',
      tint: [0.72, 0.78, 0.9],
      balcTint: [0.6, 0.64, 0.7],
      lit: 0.24,
      entries: [
        { bay: 3, num: 1, stair: false },
        { bay: 9, num: 2, stair: false },
      ],
      label: 'Дом 40',
    });
    b.locker(b.frame(52, -79.4, 0.2), 0, 0, 0);
    tree(b, 40, -66, 7);
    tree(b, 70, -20, 7);
    utility(b, b.frame(68, -30, 0), 0, 0);
    for (const z of [-60, -76]) spruce(b, -28, z - 6, 7);
    garages(b, 34, -92, 0, 5);
    // Unterfuehrung
    const U = underpass(b, -20, 0, 13.2, { w: 4.2, depth: 3.6 });
    b.within(U.zone, () => {
      const g = U.f;
      b.poster(4, g, 2.08, -2.0, 2.6, -Math.PI / 2, 'Wandtafel in der Unterführung');
      b.box(g, 'woodD', 2.06, -2.0, 1.2, 0.04, 1.3, 4.6, { tint: [0.4, 0.3, 0.22], skip: '' });
      b.sign(g, 'ВЫХОД К ТЕАТРУ', 'street', -2.07, -1.3, -8, 2.6, 0.34, Math.PI / 2);
      b.sign(g, 'К ЖИЛОМУ МАССИВУ', 'street', 2.07, -1.3, 9, 2.8, 0.34, -Math.PI / 2);
      b.prop('metal_trash_can', g, -1.7, -3.6, 6, 0.4, { s: 1, box: [0.7, 0.5, 0.9] });
      b.prop('painted_wooden_bench', g, -1.75, -3.6, -4, Math.PI / 2, { s: 1.1, box: [1.6, 0.6, 0.9] });
      b.locker(g, -1.76, -3.6, 1.4, Math.PI / 2);
    });
    b.label('ПЕРЕХОД', -20, 0, 10, Math.PI / 2);
    for (const z of [-4.5, 4.5]) for (const x of [-70, 14, 76]) closedLane(x, z);
    function closedLane(x: number, z: number): void {
      b.box(b.frame(x, z), 'flat', 0, 0.03, 0, 3, 0.012, 0.14, { tint: [0.6, 0.6, 0.6] });
    }
    bus(b, 34, 6.4, 0.02, [0.62, 0.2, 0.14]);
    car(b, -44, -6.2, 0.02, [0.12, 0.13, 0.15], true);
    car(b, 6, 7.4, Math.PI, [0.56, 0.5, 0.36]);
    car(b, 74, -7, 0, [0.3, 0.42, 0.44]);
    streetBanner(b, 10, 0, Math.PI / 2, 27, 'ДА ЗДРАВСТВУЕТ 1 МАЯ!', 6.6);
    // Sued: Wohnhoefe, Park, Busbahnhof
    const C = block(b, -12, 32, Math.PI, {
      len: 45,
      style: 'panel',
      floors: 5,
      tint: [0.76, 0.84, 0.96],
      balcTint: [0.34, 0.44, 0.6],
      lit: 0.24,
      entries: [
        { bay: 4, num: 1, stair: false },
        { bay: 10, num: 2, stair: false },
      ],
      label: 'Дом 5',
    });
    b.poster(3, gapAt(C, 7), 0, 1.55, 0, 0, 'Fassade am Wohnhof');
    const E = block(b, -78, 44, Math.PI / 2, {
      len: 52,
      style: 'panel',
      floors: 5,
      tint: [0.8, 0.82, 0.9],
      balcTint: [0.6, 0.44, 0.34],
      lit: 0.2,
      entries: [
        { bay: 4, num: 1, stair: false },
        { bay: 11, num: 2, dado: DADO.green, name: 'Дом 7, подъезд 2' },
      ],
      label: 'Дом 7',
    });
    stairPoster(b, E.doors.get(2)!, E.zones.get(2)!, 7, 2, 'Zweiter Wohnblock, erster Stock');
    block(b, -10, 72, 0.06, {
      len: 34,
      style: 'brickW',
      floors: 5,
      tint: [0.8, 0.8, 0.86],
      lit: 0.18,
      entries: [{ bay: 4, num: 1, dado: DADO.blue, name: 'Дом 9, подъезд 1' }],
      label: 'Дом 9',
    });
    block(b, 34, 90, Math.PI, {
      len: 38,
      style: 'brezh',
      tint: [0.7, 0.76, 0.9],
      lit: 0.2,
      balcTint: [0.62, 0.64, 0.68],
      entries: [{ bay: 5, num: 1, stair: false }],
    });
    roofSlogan(b, C.f.sub(0, 0, 6), C.h + 0.4, 26, 'НАУКУ — НА СЛУЖБУ ЛЮДЯМ');
    playground(b, -40, 40, 0.8);
    for (const [x, z] of [
      [-60, 30],
      [-34, 54],
      [-60, 70],
      [8, 46],
      [28, 30],
      [-28, 76],
    ])
      tree(b, x, z, 7.5);
    for (const [x, z, y] of [
      [-44, 50, 0.6],
      [-24, 58, 2],
    ] as const)
      bench(b, x, z, y);
    mound(b, -36, 60, 1.6, 0.7);
    mound(b, 22, 46, 1.8, 0.8);
    b.locker(E.front(-4, 0.36), 0, 0, 0);
    trash(b, b.frame(-2, 44, 0), 0, 0);
    phoneBooth(b, b.frame(16, 18.6, Math.PI), 0, 0);
    busStop(b, 34, 18.4, Math.PI, 'МАГИСТРАЛЬ', { modern: true });
    const b6 = board(b, 40.6, 18.8, Math.PI, 'АВТОБУС 9', 2);
    b.poster(6, b6, 0, 1.5, 0.01, 0, 'Bushaltestelle an der Magistrale');
    // kleiner Park mit Mauer
    b.mapPolys.push({
      kind: 'park',
      pts: [
        [26, 48],
        [46, 48],
        [46, 70],
        [26, 70],
      ],
    });
    const pw = new Frame(36, 0, 47.6, Math.PI);
    b.flatten(pw, 0, 0, 20, 1.4, 1);
    b.box(pw, 'brickR', 0, 1.05, 0, 19, 2.1, 0.4, { tint: [0.62, 0.52, 0.5] });
    b.box(pw, 'concrete', 0, 2.15, 0, 19.3, 0.14, 0.6, { tint: [0.7, 0.7, 0.72] });
    b.solid(pw, 0, 0, 19, 0.42, -1, 2.1);
    b.mapRect('building', pw, 0, 0, 19, 0.6);
    b.poster(8, pw, -3, 1.3, 0.21, 0, 'Mauer des kleinen Parks');
    fence(
      b,
      [
        [26, 48],
        [26, 62],
      ],
      'iron',
      1.3,
    );
    fence(
      b,
      [
        [46, 48],
        [46, 58],
      ],
      'iron',
      1.3,
    );
    for (const [x, z] of [
      [31, 54],
      [41, 56],
      [34, 64],
      [42, 66],
    ])
      spruce(b, x, z, 6 + b.r() * 2);
    const gz = new Frame(36, 0, 58, 0);
    b.lathe(
      gz,
      'granite',
      0,
      0,
      [
        [2, 0],
        [2, 0.4],
        [1.8, 0.45],
        [1.8, 0.2],
        [0.01, 0.2],
      ],
      20,
      [0.7, 0.7, 0.72],
    );
    b.solid(gz, 0, 0, 3.4, 3.4, 0, 0.8, { see: true });
    lamps(b, [[36, 52, 0]], { kind: 1, h: 3.6, int: 16, range: 12, color: WHITEL });
    terminal(b, 80, 72, Math.PI, {
      w: 18,
      d: 10,
      h: 5.4,
      mat: 'plasterG',
      tint: [0.9, 0.94, 1],
      title: 'АВТОВОКЗАЛ',
      name: 'Fernbuspassage',
      dado: DADO.blue,
    });
    b.label('АВТОВОКЗАЛ', 80, 66, 12);
    // Letztes Plakat an der Nordhaltestelle: davor liegt die Magistrale
    busStop(b, 17, -19.4, 0, 'ТЕАТР', { modern: true });
    const nb = board(b, 9.6, -19.8, 0, 'РЕЙСЫ', 2);
    b.poster(9, nb, 0, 1.5, 0.01, 0, 'Nordhaltestelle am Theaterplatz');
    bus(b, 22, -8.6, Math.PI, [0.3, 0.42, 0.58]);
    fence(
      b,
      [
        [62, 77.6],
        [70.8, 77],
      ],
      'concrete',
      2.6,
    );
    fence(
      b,
      [
        [89.2, 77],
        [99.4, 77],
      ],
      'concrete',
      2.6,
    );
    fence(
      b,
      [
        [62, 77.6],
        [62, 80.2],
      ],
      'concrete',
      2.6,
    );
    // Tor der Linie 8: im Spiel geschlossen, in der Abfahrt offen
    b.solid(b.frame(62, 83.4, Math.PI / 2, b.baseH(62, 83.4)), 0, 0, 6.4, 0.2, 0, 2.6, { see: true });
    fence(
      b,
      [
        [62, 86.6],
        [62, 99],
      ],
      'concrete',
      2.6,
    );
    // Linie 8 steht als bewegliches Fahrzeug bereit (render/film.ts)
    b.solid(b.frame(83.3, 83.8, 0, b.baseH(83.3, 83.8)), 0, 0, 9.2, 2.5, 0, 3);
    bus(b, 70, 56, 0.05, [0.7, 0.62, 0.44]);
    crates(b, b.frame(64, 64, 1), 0, 0);
    b.locker(b.frame(57, 60, -Math.PI / 2), 0, 0, 0);
    b.locker(b.frame(27, 24, Math.PI), 0, 0, 0);
    mosaicWall(b, 66, 30, -0.3, 'cosmos', 7, 3.6);
    lampRow(b, [-96, 0], [96, 0], 7, 13.4, { kind: 0, h: 8.4, int: 52, range: 25, color: COOL }, [2]);
    lampRow(b, [-96, 0], [96, 0], 7, -13.4, { kind: 0, h: 8.4, int: 52, range: 25, color: COOL }, [4]);
    lamps(
      b,
      [
        [-34, -36, 0.8],
        [34, -30, -0.8],
        [-14, -42, 0],
        [14, -42, 0],
      ],
      { kind: 1, h: 4.6, color: WHITEL },
    );
    lamps(
      b,
      [
        [-66, -40, 1.5],
        [-70, -66, 1],
        [54, -56, -1.5],
        [40, -76, 0.5],
        [-40, 26, 2.6],
        [-58, 52, 1.5],
        [-22, 52, 0],
        [6, 56, 3],
        [44, 38, -1.5],
        [22, 82, 3],
        [58, 52, 1.2],
        [84, 54, 2.8],
      ],
      { kind: 2, int: 22 },
    );
    perimeter(b, [
      [-99, -12],
      [-99, -52],
    ]);
    perimeter(b, [
      [-99, -60],
      [-99, -99],
      [58, -99],
    ]);
    perimeter(b, [
      [66, -99],
      [99, -99],
      [99, -12],
    ]);
    perimeter(b, [
      [99, 12],
      [99, 44],
    ]);
    perimeter(b, [
      [99, 52],
      [99, 99],
      [-44, 99],
    ]);
    perimeter(b, [
      [-53, 99],
      [-99, 99],
      [-99, 12],
    ]);
    closedRoad(b, -97, 0, Math.PI / 2, 25, 'РЕМОНТ ПУТИ');
    closedRoad(b, 97, 0, -Math.PI / 2, 25, 'РЕМОНТ ПУТИ');
    closedRoad(b, -97, -56, Math.PI / 2, 8);
    closedRoad(b, 62, -97, 0, 8);
    closedRoad(b, 97, 48, -Math.PI / 2, 8);
    closedRoad(b, -48.4, 97, 0, 9);
    for (const [x, z, y, w, h] of [
      [-128, 40, 1.57, 60, 27],
      [-128, -40, 1.57, 50, 27],
      [130, 20, 1.57, 70, 27],
      [130, -60, 1.57, 60, 16],
      [0, 130, 0, 90, 27],
      [-60, -128, 0, 70, 27],
      [70, -130, 0, 60, 27],
    ] as const)
      farBlock(b, x, z, y, w, h, 14, 0.2, [0.3, 0.34, 0.44]);
    quarter(b);
    b.batteries.push({ x: 40, y: 0.4, z: -86 }, { x: -64, y: 0.4, z: 80 }, { x: 60, y: 0.4, z: 22 });
    b.patrol = [
      at(b, 0, -20),
      at(b, -60, -30),
      at(b, 58, -30),
      at(b, -40, 14),
      at(b, 40, 14),
      at(b, -20, 48),
      at(b, -52, 40),
      at(b, 14, 60),
      at(b, 52, 34),
      at(b, 70, 50),
      at(b, -76, -74),
      at(b, 44, -74),
    ];
    b.watch = [
      at(b, -28, -20),
      at(b, 28, -40),
      at(b, -50, 6),
      at(b, 20, -4),
      at(b, 60, 8),
      at(b, -30, 44),
      at(b, 0, 48),
      at(b, -58, 20),
      at(b, 48, 28),
      at(b, 24, 72),
      at(b, 64, 58),
      at(b, -56, -48),
      at(b, 54, -66),
    ];
  },
};
