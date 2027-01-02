import { escape } from '../../world/kit-annex';
import type { LevelDef } from '../types';
import { night } from './night';
import { at } from '../types';
import {
  board,
  busStop,
  fence,
  flagpole,
  garages,
  heatPipe,
  honorBoard,
  monument,
  mosaicWall,
  mound,
  obelisk,
  phoneBooth,
  playground,
  roofSlogan,
  sodaMachine,
  streetBanner,
  trash,
  tree,
  truck,
  bus,
  car,
  utility,
  wallBanner,
  AMBER,
  crates,
  drift,
} from '../../world/kit-props';
import { block, hall, portico, row } from '../../world/kit-building';
import { DADO, innerWindow, notice, radiator, stairPoster } from '../../world/kit-interior';
import { breadVan, laundry, milkShop } from '../../world/kit-street';
import { closedRoad, coats, farBlock, gapAt, headframe, lampRow, lamps, perimeter, terminal, yardBenches } from '../common';
import { quarter } from './quarter';

/**
 * 01 — ВОРКУТА „Die verstummte Schicht“. Norden = -z.
 * Sued: Wohnhof mit Spawnblock · Mitte: Platz mit Obelisk · Nord: Kulturhaus · Nordwest: Schachtgasse · Nordost: Busterminal.
 */
export const level: LevelDef = {
  num: 1,
  id: 'l01',
  slug: '01-vorkuta',
  seed: 19760101,
  date: '14. XII. 1976 · 23:12',
  city: { de: 'Workuta', en: 'Vorkuta', ru: 'Воркута' },
  title: { de: 'Die verstummte Schicht', en: 'The Silent Shift', ru: 'Смолкшая смена' },
  mechanicText: {
    de: 'Folge der Karte [M]. Drei Plakate zuerst.',
    en: 'Follow the map [M]. Three posters first.',
    ru: 'Следуйте карте [M]. Сначала три плаката.',
  },
  intro: {
    de: 'Das Radio sprach meinen Namen nicht aus. Aber es meinte mich.\nNeun Anschläge sind verschwunden. Die Nachtschicht ist nicht mehr heraufgekommen.',
    en: 'The radio did not say my name. But it meant me.\nNine posters are missing. The night shift never came back up.',
    ru: 'Радио не назвало моего имени. Но оно говорило обо мне.\nДевять плакатов исчезли. Ночная смена не поднялась.',
  },
  outro: {
    de: 'Der Bus fuhr ohne Fahrer. Auf jedem Sitz lag Kohlenstaub.',
    en: 'The bus drove without a driver. There was coal dust on every seat.',
    ru: 'Автобус шёл без водителя. На каждом сиденье лежала угольная пыль.',
  },
  exitText: { de: 'Zum Busterminal im Nordosten!', en: 'To the bus terminal in the north-east!', ru: 'К автовокзалу на северо-востоке!' },
  env: {
    fog: [0.052, 0.066, 0.09],
    fogDensity: 0.021,
    skyTop: [0.012, 0.016, 0.026],
    skyLow: [0.075, 0.088, 0.115],
    hemiSky: [0.34, 0.44, 0.62],
    hemiGround: [0.2, 0.23, 0.29],
    hemi: 0.62,
    moon: [0.5, 0.62, 0.85],
    moonInt: 0.42,
    moonDir: [0.45, 0.75, 0.4],
    weather: 'snow',
    precip: 1,
    wind: [0.9, 0.35],
    wet: 0,
    snowCover: 1,
    groundTex: 'snow_02',
    roadTex: 'asphalt_snow',
    paveTex: 'concrete_pavers',
    pathTex: 'snow_field_aerial',
    sat: 0.82,
    tint: [0.95, 1.0, 1.08],
    gain: 1,
    ambience: 'amb_snow',
    echo: 0.25,
    vis: 34,
  },
  civil: 1,
  dress: {
    news: 1,
    mail: 3,
    speakers: 3,
    props: [
      ['old_tyre', 2, [0.7, 0.7, 0.3]],
      ['covered_car', 1, [4.4, 1.9, 1.4]],
    ],
  },
  terrain: { half: 100, drift: 0.55, berm: 0.42, ground: 'snow', pathSurf: 'concrete', roadSurf: 'snow' },
  // Erstes Kapitel: Spuren lesen kann er, dafuer sieht und hoert er etwas schlechter als spaeter
  mods: { hearing: 0.9, sight: 0.88 },
  night,
  build(b) {
    // ---------- Wege zuerst (Hoehen und Boden leiten sich daraus ab)
    b.path('road', 7, [-104, -4], [-52, -2], [-8, 4], [34, 8], [104, 12]);
    b.path('road', 6, [-24, 2], [-48, -26], [-78, -50], [-104, -62]);
    b.path('road', 6.5, [36, 8], [38, -34], [50, -62], [72, -72], [104, -78]);
    b.path('path', 2.6, [-38, 54], [-34, 38], [-22, 24], [-10, 8]);
    b.path('path', 2.2, [-34, 38], [-54, 30], [-56, 8], [-52, 0]);
    b.path('path', 2, [-22, 24], [-4, 34], [8, 58], [30, 66]);
    b.path('path', 2, [-54, 30], [-58, 48], [-46, 54], [-16, 54], [8, 58]);
    b.path('path', 2.2, [30, 66], [44, 48], [40, 28], [36, 10]);
    b.path('path', 2, [8, 4], [22, 22], [40, 28]);
    b.path('path', 1.8, [30, 66], [36, 82], [16, 86], [-20, 82]);
    b.path('path', 2.2, [-48, -26], [-34, -40], [-16, -48], [-6, -44]);
    b.path('path', 2, [50, -62], [40, -72], [10, -80], [-20, -74], [-34, -40]);
    b.plaza('pave', [-14, -42], [28, -42], [28, -4], [-14, -6]);
    // ---------- Wohnhof
    const A = block(b, -34, 62, Math.PI, {
      len: 58,
      style: 'panel',
      tint: [0.86, 0.9, 0.94],
      balcTint: [0.36, 0.52, 0.55],
      lit: 0.26,
      entries: [
        { bay: 3, num: 1, stair: false, light: false },
        { bay: 9, num: 2, dado: DADO.green, name: 'Дом 12, подъезд 2' },
        { bay: 14, num: 3, stair: false },
      ],
      label: 'Дом 12',
    });
    const sp = A.doors.get(2)!;
    b.spawn = { x: sp.px(-1.6, 9.5), y: sp.y + 0.1, z: sp.pz(-1.6, 9.5), yaw: sp.yaw + 0.12 };
    stairPoster(b, sp, A.zones.get(2)!, 1, 0, 'Schwarzes Brett, Haus 12');
    b.within(A.zones.get(2)!, () => notice(b, sp, -1.75, 2.35, -0.32 - 2.18, Math.PI / 2, 0.9, 0.3, 'ОБЪЯВЛЕНИЯ'));
    const B = block(b, -70, 24, Math.PI / 2, {
      len: 48,
      style: 'brickW',
      tint: [0.82, 0.8, 0.76],
      balcTint: [0.6, 0.42, 0.3],
      lit: 0.14,
      entries: [
        { bay: 4, num: 1, dado: DADO.blue, flats: 1, name: 'Дом 14, подъезд 1' },
        { bay: 11, num: 2, stair: false, light: false },
      ],
      label: 'Дом 14',
    });
    stairPoster(b, B.doors.get(1)!, B.zones.get(1)!, 4, 2, 'Haus 14, erster Stock');
    const C = block(b, 13, 36, -Math.PI / 2 + 0.16, {
      len: 38,
      style: 'plaster',
      tint: [0.9, 0.78, 0.62],
      floors: 4,
      balcTint: [0.45, 0.5, 0.4],
      lit: 0.2,
      entries: [{ bay: 6, num: 1, stair: false }],
      label: 'Дом 9',
    });
    playground(b, -28, 36, 0.4);
    laundry(b, b.frame(-7, 45, 0.5), 5);
    yardBenches(b, [
      [-41, 47, 2.6],
      [-14, 40, -1.2],
      [-48, 38, 0.8],
    ]);
    for (const [x, z, h] of [
      [-44, 32, 7],
      [-18, 46, 8],
      [-10, 26, 7.5],
      [-50, 18, 6.5],
      [-34, 14, 7],
      [-60, 46, 6],
      [2, 20, 7],
    ])
      tree(b, x, z, h);
    garages(b, -2, 80, Math.PI + 0.06, 6);
    garages(b, -40, 90, 0, 7);
    b.locker(A.front(-7.2, 0.36), 0, 0, 0);
    b.locker(b.frame(-61.5, 41, Math.PI / 2), 0, 0, 0);
    trash(b, b.frame(-46, 50, 0), 0, 0);
    utility(b, b.frame(-9, 50, 0), 0, 0, -0.4);
    phoneBooth(b, b.frame(-17, 9.5, Math.PI - 0.1), 0, 0);
    car(b, -46, 8.5, 0.1, [0.5, 0.46, 0.34]);
    car(b, -2, 12, -0.12, [0.22, 0.3, 0.36], true);
    drift(b, A.front(6, 0), 0, 0, 14, 0.5);
    drift(b, B.front(4, 0), 0, 0, 12, 0.55);
    // ---------- Nachbarhof Ost: Kiosk, Breschnewka, Waermetrasse
    const D = block(b, 74, 46, -Math.PI / 2 - 0.5, {
      len: 30,
      style: 'brezh',
      tint: [0.74, 0.8, 0.88],
      balcTint: [0.7, 0.72, 0.74],
      lit: 0.22,
      entries: [
        { bay: 2, num: 1, stair: false },
        { bay: 6, num: 2, stair: false },
      ],
      label: 'Дом 3',
    });
    void D;
    roofSlogan(b, D.f.sub(0, 0, 6), D.h + 0.4, 22, 'СЛАВА ШАХТЁРАМ!');
    roofSlogan(b, B.f.sub(0, 0, 6), B.h + 0.4, 26, 'НАША РОДИНА — СССР');
    wallBanner(b, C.front(-9.5, 0.03), 0, 6.1, 0, 6.4, 0.85, 'МИР. ТРУД. МАЙ.');
    const { K, f: ms } = milkShop(b, 48, 30, -2.0);
    b.poster(3, K, 0.4, 1.5, 0.02, 0, 'Rückwand Milchkiosk');
    heatPipe(
      b,
      [
        [22, 74],
        [44, 70],
      ],
      0.9,
    );
    heatPipe(
      b,
      [
        [44, 70],
        [44, 62],
      ],
      3.1,
      0.34,
    );
    heatPipe(
      b,
      [
        [44, 62],
        [64, 66],
        [96, 74],
      ],
      0.9,
    );
    const bd = board(b, 40.5, 65.5, -2.2, 'СТЕНД', 2.4);
    b.poster(7, bd, 0, 1.48, 0.01, 0, 'Durchgang unter der Wärmetrasse');
    b.locker(b.frame(33, 74.2, Math.PI - 0.15), 0, 0, 0);
    tree(b, 56, 58, 7);
    tree(b, 26, 50, 7.5);
    tree(b, 58, 22, 6.5);
    mound(b, 50, 40, 1.6, 0.7);
    mound(b, 30, 34, 1.3, 0.6);
    car(b, 56, 36, 1.0, [0.45, 0.14, 0.1]);
    b.prop('covered_car', b.frame(28, 57, 0.5), 0, 0, 0, 0, { s: 1, box: [1.9, 4.4, 1.4] });
    // ---------- Platz: Obelisk, Lenin, Kulturhaus
    const ob = b.frame(0, -14);
    b.flatten(ob, 0, 0, 8, 8, 2);
    obelisk(b, ob, 10.5, 'ГЕРОЯМ ТРУДА');
    b.landmarks.push({ x: 0, z: -14, name: 'ОБЕЛИСК' });
    const wl = b.frame(-11.4, -16, Math.PI / 2);
    b.box(wl, 'graniteW', 0, 1.05, 0, 9, 2.1, 0.45, { tint: [0.6, 0.55, 0.54] });
    b.box(wl, 'granite', 0, 2.16, 0, 9.3, 0.12, 0.65, { tint: [0.75, 0.75, 0.75] });
    b.solid(wl, 0, 0, 9, 0.45, 0, 2.1);
    b.sign(wl, 'ШАХТЁРСКАЯ СЛАВА', 'gold', -1.6, 1.5, 0.235, 4.6, 0.55);
    b.poster(2, wl, 2.9, 1.25, 0.232, 0, 'Gedenkmauer am Obelisken');
    b.mapRect('building', wl, 0, 0, 9, 0.6);
    const le = b.frame(15, -33);
    b.flatten(le, 0, 0, 7, 7, 2);
    monument(b, le, 'lenin', { h: 2.8, s: 2.25, text: 'ЛЕНИН' });
    const mi = b.frame(20, -10, 0.2);
    b.flatten(mi, 0, 0, 7, 7, 2);
    monument(b, mi, 'miner', { h: 1.4, s: 1.7, ped: 1, text: 'ШАХТЁРУ' });
    const y0 = 0.64,
      H = hall(b, 7, -60, 0, {
        w: 36,
        d: 20,
        h: 9.4,
        mat: 'plasterY',
        tint: [1, 0.93, 0.78],
        name: 'Дворец культуры',
        kind: 'culture',
        ped: true,
        plinth: y0,
        lit: 0.4,
        front: [
          ...row(9, 36, 1.6, 1.5, 2.4, 'win3', { skip: [3, 4, 5] }),
          { x: 0, y: y0 - 0.02, w: 2.6, h: 2.8, k: 'hole' as const },
          { x: -4, y: 1.6, w: 1.4, h: 2.4, k: 'win3' as const, lit: true },
          { x: 4, y: 1.6, w: 1.4, h: 2.4, k: 'win3' as const, lit: true },
          ...row(9, 36, 5.6, 1.5, 2.2, 'win3'),
        ],
        left: row(4, 20, 5.6, 1.4, 2.2, 'win3'),
        right: row(4, 20, 5.6, 1.4, 2.2, 'win3'),
        back: [...row(8, 36, 1.6, 1.4, 1.8, 'win3', { skip: [5] }), { x: 6.75, y: 0.6, w: 1.4, h: 2.2, k: 'hole' as const }],
        rooms: [
          { x0: -9, x1: 9, z0: -1.5, z1: 9.7, h: 5.2, wall: 'plaster2', floor: 'terr', tint: [0.92, 0.84, 0.68], dado: [0.62, 0.36, 0.28] },
          { x0: 9.35, x1: 15.5, z0: 1, z1: 9.7, h: 3.2, floor: 'lino', dado: DADO.blue },
          { x0: -7.6, x1: 9, z0: -5.2, z1: -1.85, h: 3, floor: 'lino', dado: DADO.ochre },
        ],
        gaps: [
          { x0: -1.3, x1: 1.3, z0: 9.7, z1: 10, h: 2.8, door: 'glass', double: true },
          { x0: 9, x1: 9.35, z0: 4, z1: 5.4, h: 2.2, door: 'wood' },
          { x0: 5, x1: 6.4, z0: -1.85, z1: -1.5, h: 2.2, door: 'wood' },
          { x0: -7.45, x1: -6.05, z0: -10, z1: -5.2, h: 2.2 },
        ],
        plan: { y: y0 },
      });
    const hf = H.f;
    b.door(hf, -6.75, y0, -9.85, 0, 1.4, 2.15, 'steel');
    portico(b, H.F, 17, y0, 5.4, 6, 3.6, { title: 'ДВОРЕЦ КУЛЬТУРЫ ШАХТЁРОВ', tint: [1, 0.94, 0.8] });
    b.box(H.B, 'concrete', 6.75, 0.28, 0.9, 2.2, 0.56, 1.8, { tint: [0.6, 0.6, 0.58] });
    b.walk(H.B, 6.75, 0.8, 2.2, 1.6, 0.56, 0.56, 'concrete');
    b.walk(H.B, 6.75, 2.5, 2.2, 1.9, 0.56, 0, 'concrete');
    b.solid(H.B, 6.75, 0.8, 2.2, 1.56, -1, 0.53, { see: true });
    for (const q of [-1.14, 1.14]) {
      b.solid(H.B, 6.75 + q, 1.7, 0.08, 3.4, -1, 1.3, { see: true });
      b.box(H.B, 'metal', 6.75 + q, 0.95, 1.7, 0.04, 0.04, 3.4, { tint: [0.3, 0.32, 0.33] });
    }
    b.box(H.B, 'concrete', 6.75, 0.24, 2.5, 2.2, 0.06, 1.95, { rx: 0.29, tint: [0.55, 0.55, 0.53] });
    b.label('ДК ШАХТЁРОВ', 7, -61, 13);
    b.within(H.zone, () => {
      b.sign(hf, 'miners', 'mosaic', -1.5, y0 + 2.5, -1.47, 8.6, 3.9);
      b.poster(5, hf, 3.85, y0 + 1.6, -1.49, 0, 'Foyer, neben dem Mosaik');
      b.prop('marble_bust_01', hf, -7.8, y0 + 1.15, 0.4, 0.5, { s: 1.5 });
      b.box(hf, 'graniteW', -7.8, y0 + 0.55, 0.4, 0.7, 1.15, 0.7, { tint: [0.6, 0.55, 0.54] });
      b.solid(hf, -7.8, 0.4, 0.7, 0.7, 0, 2.6);
      for (const s of [-1, 1]) {
        for (const z of [2, 6.6]) {
          b.lathe(
            hf,
            'plaster2',
            s * 5.2,
            z,
            [
              [0.36, 0],
              [0.3, 0.3],
              [0.28, 4.8],
              [0.4, 5.2],
            ],
            14,
            [0.94, 0.88, 0.74],
            0,
            6.2832,
            y0,
          );
          b.solid(hf, s * 5.2, z, 0.6, 0.6, 0, 6);
        }
        innerWindow(b, hf, s * 6.7, y0 + 2.1, 9.7, Math.PI, 1.6, 2.2);
        radiator(b, hf, s * 6.7, y0, 9.7, Math.PI);
      }
      b.prop('sofa_02', hf, -8.1, y0, 6, Math.PI / 2, { s: 1, box: [1.4, 0.8, 0.9] });
      b.prop('painted_wooden_bench', hf, 8.3, y0, 7.6, -Math.PI / 2, { s: 1.1, box: [1.5, 0.6, 0.9] });
      b.locker(hf, 8.65, y0, 0.6, -Math.PI / 2);
      coats(b, hf, 15.5, y0, 6, -Math.PI / 2, 9);
      b.box(hf, 'woodD', 12, y0 + 0.5, 3.4, 4.6, 1.0, 0.5, { tint: [0.55, 0.4, 0.28] });
      b.solid(hf, 12, 3.4, 4.6, 0.5, 0, 1.7, { see: true });
      b.sign(hf, 'ГАРДЕРОБ', 'shop', 9.36, y0 + 2.5, 4.65, 1.4, 0.3, Math.PI / 2);
      b.sign(hf, 'ГАРДЕРОБ', 'shop', 8.99, y0 + 2.5, 4.65, 1.4, 0.3, -Math.PI / 2);
      notice(b, hf, -9, y0 + 1.8, 3.2, Math.PI / 2, 2, 1.2, 'РЕПЕРТУАР');
      b.prop('wooden_bookshelf_worn', hf, -3, y0, -4.85, 0, { s: 1, box: [1.2, 0.5, 1.8] });
      crates(b, hf.sub(1.5, y0, -4.6), 0, 0, 0.1);
      b.locker(hf, 8.6, y0, -3.5, -Math.PI / 2);
    });
    for (const s of [-1, 1]) {
      flagpole(b, 7 + s * 13.5, -41, 0);
      flagpole(b, 7 + s * 16, -41, 0);
    }
    b.sign(H.F, 'emblem', 'relief', -14.6, 5.0, 0.03, 0.01, 0.01);
    wallBanner(b, H.F, -14, 5.05, 0.03, 5.6, 0.8, 'НАРОД И ПАРТИЯ ЕДИНЫ');
    wallBanner(b, H.F, 14, 5.05, 0.03, 5.6, 0.8, 'СЛАВА ТРУДУ!');
    for (const x of [-13, -5, 5, 13]) {
      b.lamp(H.F, x, 0.8, 4.6, [1, 0.82, 0.58], 16, 13, { kind: 'accent' });
      b.box(H.F, 'metal', x, 0.35, 4.9, 0.4, 0.3, 0.25, { tint: [0.1, 0.1, 0.1], rx: -0.7 });
    }
    mosaicWall(b, 31.5, -24, -Math.PI / 2, 'cosmos', 6.4, 3.4);
    sodaMachine(b, b.frame(24, -40.6, 0), 0, 0);
    sodaMachine(b, b.frame(25.1, -40.6, 0), 0, 0);
    yardBenches(b, [
      [-6, -34, 0.6],
      [6, -7, Math.PI],
      [24, -28, -Math.PI / 2],
      [-6, -6.6, Math.PI],
    ]);
    streetBanner(b, 34.5, -4, 0.05, 11, 'РЕШЕНИЯ XXV СЪЕЗДА — В ЖИЗНЬ!');
    const E1 = block(b, 58, -22, -Math.PI / 2 - 0.05, {
      len: 40,
      style: 'stalin',
      floors: 4,
      tint: [0.98, 0.86, 0.68],
      lit: 0.2,
      entries: [{ bay: 9, num: 1, stair: false }],
      shop: { bays: [2, 6], name: 'ГАСТРОНОМ' },
      label: 'ул. Ленина, 2',
    });
    b.locker(E1.front(9.6, 0.36), 0, 0, 0);
    b.sign(E1.front(12.5, 0.04), 'ПОЧТА', 'shop', 0, 2.9, 0, 2.6, 0.5);
    b.sign(E1.front(-18.4, 0.04), 'УЛ. ЛЕНИНА, 2', 'street', 0, 3.1, 0, 1.9, 0.36);
    busStop(b, 44, -4, -Math.PI / 2 - 0.05, 'ПЛ. ЛЕНИНА', { mosaic: true });
    // ---------- Schachtgasse Nordwest
    headframe(b, -84, -78, 0.6, 32);
    const hb = honorBoard(b, -52, -41, 0.72, 'НАШИ ПЕРЕДОВИКИ', 5);
    b.poster(6, hb.sub(0, 0, -0.275, Math.PI), 0, 1.62, 0.0, 0, 'Rückseite der Werksanzeige');
    fence(
      b,
      [
        [-34, -18],
        [-42, -25.4],
      ],
      'concrete',
      2.4,
    );
    fence(
      b,
      [
        [-53, -35.6],
        [-62, -44],
        [-70, -58],
      ],
      'concrete',
      2.4,
    );
    const W1 = hall(b, -28, -24, -0.86, {
      w: 11,
      d: 7.5,
      h: 3.3,
      mat: 'brickR',
      tint: [0.72, 0.68, 0.66],
      roof: 'gable',
      name: 'Дворницкая',
      lit: 0.6,
      front: [
        { x: -2.6, y: 0.08, w: 1.4, h: 2.2, k: 'hole' },
        { x: 1.4, y: 1.1, w: 1.5, h: 1.3, k: 'win3' },
      ],
      back: [{ x: 0, y: 1.2, w: 1.3, h: 1.2, k: 'win3' }],
      right: [{ x: 0, y: 1.2, w: 1.2, h: 1.2, k: 'win' }],
      rooms: [
        { x0: -5.2, x1: 0.4, z0: -3.4, z1: 3.45, h: 2.75, floor: 'concF', dado: DADO.ochre },
        { x0: 0.65, x1: 5.2, z0: -3.4, z1: 3.45, h: 2.75, floor: 'concF', dado: DADO.green },
      ],
      gaps: [
        { x0: -3.3, x1: -1.9, z0: 3.45, z1: 3.75, h: 2.15, door: 'wood' },
        { x0: 0.4, x1: 0.65, z0: -2.6, z1: -1.2, h: 2.1, door: 'wood' },
        { x0: 1, x1: 2.2, z0: -3.75, z1: -3.4, sill: 0.95, h: 1.35 }, // Fluchtfenster (0.16)
      ],
    });
    b.within(W1.zone, () => {
      const f = W1.f;
      b.poster(8, f, 3.2, 1.6, -3.38, 0, 'Hausmeisterkammer, Rückwand');
      escape(b, f, 1.6, -3.58, 'z');
      b.locker(f, 4.85, 0.12, 1.6, -Math.PI / 2);
      b.prop('rusted_spade_01', f, -5, 0.12, 2.4, 1.2, { s: 1 });
      b.prop('wooden_ladder', f, -4.7, 0.12, -2.4, 0.4, { s: 1 });
      b.prop('steel_frame_shelves_01', f, -1.6, 0.12, -3.1, 0, { s: 1, box: [1, 0.5, 1.8] });
      b.prop('metal_jug', f, -0.4, 0.12, -3.0, 0, { s: 1 });
      b.prop('old_bed_frame', f, 1.9, 0.12, 2.5, Math.PI / 2, { s: 1, box: [0.9, 1.9, 0.7] });
      b.prop('WoodenTable_01', f, -4.4, 0.12, 0.3, Math.PI / 2, { s: 1, box: [1.2, 0.6, 0.8] });
      b.prop('russian_food_cans_01', f, -4.4, 0.88, 0.3, 0, { s: 1.3 });
      radiator(b, f, 0.4, 0.12, 1.5, -Math.PI / 2, 7);
      coats(b, f, -1.4, 0.12, 3.44, Math.PI, 4);
    });
    b.lamp(W1.F, -2.6, 2.6, 0.7, AMBER, 9, 10);
    quarter(b);
    b.batteries.push({ x: W1.f.px(-4.1, 0.8), y: W1.f.y + 0.6, z: W1.f.pz(-4.1, 0.8) });
    block(b, -66, -14, 2.42, {
      len: 26,
      style: 'brickR',
      tint: [0.75, 0.68, 0.64],
      floors: 5,
      lit: 0.1,
      entries: [{ bay: 3, num: 1, stair: false }],
      label: 'Общежитие',
    });
    truck(b, -62, -30, 2.4);
    breadVan(b, 47.5, -43, -Math.PI / 2 + 0.03);
    b.locker(b.frame(-73.5, -52.5, 0.72 + Math.PI), 0, 0, 0);
    crates(b, b.frame(-40, -36, 0.7), 0, 0);
    streetBanner(b, -38, -14, 0.86, 8, 'УГОЛЬ — РОДИНЕ!', 5.2);
    tree(b, -20, -36, 7);
    tree(b, -26, -56, 8);
    tree(b, -44, -58, 7);
    mound(b, -58, -50, 1.7, 0.8);
    // ---------- Terminal Nordost
    terminal(b, 74, -88, 0.0, {
      w: 17,
      d: 9.5,
      h: 4.8,
      mat: 'brickW',
      tint: [0.8, 0.82, 0.84],
      title: 'АВТОВОКЗАЛ',
      name: 'Busterminal',
      dado: DADO.blue,
    });
    b.label('АВТОВОКЗАЛ', 74, -84, 12);
    // Zwei Reihen abgestellter Busse bilden eine Gasse zum Seiteneingang
    bus(b, 86, -75.4, 0.02, [0.6, 0.42, 0.2]);
    bus(b, 78, -61.4, 0.03, [0.34, 0.44, 0.5]);
    bus(b, 89.6, -61.8, -0.02, [0.62, 0.3, 0.18]);
    bus(b, 73.4, -66.6, 0.02, [0.5, 0.52, 0.46]);
    busStop(b, 61.2, -75.6, 0, 'ПОСАДКА', { modern: true });
    // Letztes Plakat an der Fahrplantafel der Auffahrt, einen Strassenzug vor dem Terminal
    const rb = board(b, 45.4, -54.6, 0.9, 'РЕЙСЫ', 2.4);
    b.poster(9, rb, 0, 1.5, 0.01, 0, 'Fahrplantafel an der Auffahrt');
    // Der Bus der Abfahrt steht als bewegliches Fahrzeug hinter dem Terminal (render/film.ts); hier nur sein Koerper
    b.solid(b.frame(74.8, -97.6, 0, b.baseH(74.8, -97.6)), 0, 0, 9.2, 2.5, 0, 3);
    fence(
      b,
      [
        [56, -84],
        [66, -84.6],
      ],
      'concrete',
      2.4,
    );
    fence(
      b,
      [
        [82, -84.6],
        [90.1, -85.25],
      ],
      'concrete',
      2.4,
    );
    // Tor der Abfahrt: bleibt im Spiel zu
    b.solid(b.frame(93.3, -85.5, 0.08, b.baseH(93.3, -85.5)), 0, 0, 6.4, 0.2, 0, 2.6, { see: true });
    fence(
      b,
      [
        [96.5, -85.75],
        [99.4, -86],
      ],
      'concrete',
      2.6,
    );
    fence(
      b,
      [
        [56, -84],
        [54, -99],
      ],
      'concrete',
      2.4,
    );
    b.locker(b.frame(57.6, -81.2, 0.4), 0, 0, 0);
    lampRow(b, [52, -66], [98, -78], 4, 5, { int: 24 });
    // ---------- Beleuchtung, Rand, Silhouetten
    lampRow(b, [-96, -4], [-14, 3], 5, -5.2, {}, [3]);
    lampRow(b, [36, 8], [96, 12], 4, 5.4);
    lampRow(b, [38, 2], [40, -48], 3, 5);
    lampRow(b, [-30, -6], [-84, -54], 4, 4.8, { kind: 2 });
    lamps(
      b,
      [
        [-30, 48, 2.6],
        [-52, 20, 1.2],
        [-12, 32, -1],
        [20, 58, 0.4],
        [42, 46, -1.6],
      ],
      { kind: 2, int: 20 },
    );
    lamps(
      b,
      [
        [-12, -38, 0.7],
        [27, -7, -2.4],
        [27, -38, -0.7],
        [-10, -8, 2.3],
      ],
      { kind: 1 },
    );
    b.lamp(b.frame(8, 70), 0, 2.6, 0, AMBER, 10, 10);
    perimeter(b, [
      [-99, -8],
      [-99, 99],
      [99, 99],
      [99, 16],
    ]);
    perimeter(b, [
      [99, 8],
      [99, -74],
    ]);
    perimeter(b, [
      [99, -82],
      [99, -99],
      [-99, -99],
      [-99, -66],
    ]);
    perimeter(b, [
      [-99, -58],
      [-99, 0],
    ]);
    closedRoad(b, -97, -4, Math.PI / 2, 8);
    closedRoad(b, 97, 12, -Math.PI / 2, 8);
    closedRoad(b, -97, -60, 0.95, 9, 'ШАХТА · ПРОХОД ЗАПРЕЩЁН');
    closedRoad(b, 97, -78, -Math.PI / 2, 8);
    for (const [x, z, y, w, h] of [
      [-125, 40, 1.5, 50, 15],
      [-122, -30, 1.6, 44, 15],
      [120, 60, 1.4, 48, 27],
      [124, -10, 1.6, 52, 15],
      [40, 122, 0, 60, 15],
      [-40, 124, 0.05, 66, 27],
      [110, -118, 0.6, 40, 15],
      [20, -122, 0.02, 64, 15],
      [-50, -120, 0.1, 40, 24],
    ] as const)
      farBlock(b, x, z, y, w, h);
    b.batteries.push(
      { x: C.front(3, 1.4).x, y: 0.4, z: C.front(3, 1.4).z },
      { x: 60, y: 0.4, z: -81 },
      // Unter der Theke des Milchladens
      { x: ms.px(-0.75, -0.62), y: ms.y + 0.5, z: ms.pz(-0.75, -0.62) },
    );
    b.patrol = [
      at(b, -34, 38),
      at(b, -54, 30),
      at(b, -10, 8),
      at(b, 8, 58),
      at(b, 40, 28),
      at(b, 8, -24),
      at(b, 38, -30),
      at(b, -40, -18),
      at(b, -30, -46),
      at(b, 8, -80),
      at(b, 60, -68),
      at(b, -80, -4),
    ];
    b.watch = [
      at(b, -52, 6),
      at(b, -12, 12),
      at(b, 2, 48),
      at(b, 34, 20),
      at(b, 26, -30),
      at(b, -20, -44),
      at(b, -44, -20),
      at(b, 44, -48),
      at(b, 60, 18),
      at(b, -56, 44),
      at(b, 22, 72),
      at(b, 80, -80),
      at(b, -8, -46),
    ];
    void gapAt;
  },
};
