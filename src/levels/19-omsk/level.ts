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
  heatPipe,
  kiosk,
  mound,
  rails,
  ship,
  SODA,
  spruce,
  trash,
  tree,
  truck,
  utility,
  WHITEL,
} from '../../world/kit-props';
import { block, hall, portico, row } from '../../world/kit-building';
import { Frame } from '../../world/builder';
import { DADO, innerWindow, notice, radiator, stairPoster } from '../../world/kit-interior';
import { closedRoad, coats, desk, exitGate, factoryLamp, lampRow, lamps, perimeter, shelfRow, stock, table } from '../common';
import { smooth } from '../../engine/math';
import { bridge, fireTower, fishTent, genius, hummocks, ice, izba, spire, tobolskGate } from '../../world/kit-omsk';
import { trolley } from '../../world/kit-ural';

const BED = -2.5;
/** Die Stadt liegt eben, im Westen faellt das Ufer zum zugefrorenen Irtysch ab */
const base = (x: number): number => BED * (1 - smooth(-64, -54, x));
const H = Math.PI / 2;
/** 19 — ОМСК «Дыхание Сибири». Breite Hauptstrasse mit Strassenbahn, Holzhausviertel, Neubauten, Irtysch-Eis und die grosse Bruecke. */
export const level: LevelDef = {
  num: 19,
  id: 'l19',
  slug: '19-omsk',
  seed: 19761208,
  date: '8. XII. 1976 · 23:12',
  city: { de: 'Omsk', en: 'Omsk', ru: 'Омск' },
  title: { de: 'Der Atem Sibiriens', en: 'The Breath of Siberia', ru: 'Дыхание Сибири' },
  mechanicText: {
    de: 'Ruhe, Wind, Schneesturm. Im Sturm sieht niemand weit, und der Wind nimmt deine Spuren mit.',
    en: 'Calm, wind, blizzard. In the storm nobody sees far, and the wind takes your tracks with it.',
    ru: 'Тишина, ветер, буран. В буран никто не видит далеко, а ветер уносит следы.',
  },
  intro: {
    de: 'Die Bahn hielt, weil der Fahrer den Weg nicht mehr sah. Er sagte, es sei Omsk.',
    en: 'The tram stopped because the driver could no longer see the way. He said it was Omsk.',
    ru: 'Трамвай встал: вожатый больше не видел пути. Сказал, что это Омск.',
  },
  outro: {
    de: 'Auf dem Eis blieb keine Spur von mir. Auch keine, die hinführte.',
    en: 'No track of mine was left on the ice. Not even the one leading there.',
    ru: 'На льду не осталось моих следов. Даже тех, что вели туда.',
  },
  exitText: {
    de: 'Zum Schlittenhof der Post im Nordwesten!',
    en: 'To the postal sled yard in the north-west!',
    ru: 'На почтовый двор, к аэросаням, на северо-западе!',
  },
  env: {
    fog: [0.058, 0.07, 0.088],
    fogDensity: 0.0172,
    skyTop: [0.008, 0.012, 0.02],
    skyLow: [0.072, 0.086, 0.108],
    hemiSky: [0.36, 0.44, 0.58],
    hemiGround: [0.2, 0.23, 0.28],
    hemi: 0.5,
    moon: [0.52, 0.62, 0.82],
    moonInt: 0.3,
    moonDir: [-0.6, 0.62, 0.34],
    weather: 'blizzard',
    precip: 1,
    wind: [4.6, 1.5],
    wet: 0.05,
    snowCover: 1,
    groundTex: 'snow_02',
    roadTex: 'asphalt_snow',
    paveTex: 'concrete_pavers',
    pathTex: 'snow_field_aerial',
    sat: 0.84,
    tint: [0.96, 1.0, 1.06],
    gain: 1.1,
    ambience: 'amb_snow',
    echo: 0.26,
    vis: 40,
  },
  civil: 0.95,
  dress: {
    mail: 2,
    speakers: 3,
    laundry: 1,
    props: [
      ['Barrel_01', 4, [0.6, 0.6, 0.9]],
      ['covered_car', 2, [4.4, 1.9, 1.4]],
    ],
  },
  terrain: { half: 92, base, drift: 0.5, berm: 0.3, ground: 'snow', pathSurf: 'snow', roadSurf: 'snow' },
  mods: { sight: 0.94, hearing: 0.95 },
  night,
  build(b) {
    // Hauptstrasse in Nord-Sued-Richtung, Bruecke im Westen, Querstrassen
    b.path('road', 11, [-14, -95], [-14, 95]);
    b.path('pave', 3.2, [-6.2, -92], [-6.2, 92]);
    b.path('pave', 3.2, [-21.8, -92], [-21.8, 92]);
    b.path('road', 8, [-38, -34], [95, -34]);
    b.path('road', 6, [-8, 60], [50, 60], [88, 60]);
    b.path('path', 2.6, [-22, 46], [-34, 46], [-48, 44], [-51, 8], [-50, -22], [-40, -30]);
    b.path('path', 2.4, [-8, 30], [14, 30], [44, 30], [50, 14], [50, -30]);
    b.path('path', 2.2, [-20, -56], [-34, -66], [-42, -75]);
    b.path('path', 2, [-8, -72], [-12, -87], [-34, -87]);
    b.path('path', 2, [34, -44], [34, -52], [58, -54], [60, -34]);
    b.path('path', 2, [50, 60], [52, 44], [44, 30]);
    b.plaza('pave', [14, 10], [44, 10], [44, 28], [14, 28]);

    // ---------------------------------------------------------------- Start: Haltestelle, an der die Bahn nicht weiterfaehrt
    const St = busStop(b, -3, 74, -H, 'ОМСК-ЮЖНЫЙ', { mosaic: true, tint: [0.6, 0.72, 0.78] });
    b.poster(1, St, -0.1, 1.6, 0.012, 0, 'Haltestelle im Süden', 0.56, 0.84);
    b.spawn = { x: -4.6, y: 0.3, z: 77, yaw: 0.25 };
    rails(
      b,
      [
        [-15.7, -96],
        [-15.7, 96],
      ],
      false,
    );
    rails(
      b,
      [
        [-12.3, -96],
        [-12.3, 96],
      ],
      false,
    );
    bus(b, -12.3, 80, H, [0.72, 0.18, 0.13], true);
    trolley(b, new Frame(-14, 0, 0, H), [-84, -62, -43, -22, 0, 22, 42, 52, 70, 88], [-1.7, 1.7], 6.1);
    board(b, -4.4, 84.5, -H - 0.3, 'ВАГОН ДАЛЬШЕ НЕ ИДЁТ', 2.2);

    // ---------------------------------------------------------------- Feuerwache mit Wachturm
    const Fw = hall(b, 4, 12, -H, {
      w: 17,
      d: 11,
      h: 6.4,
      mat: 'brickR',
      tint: [0.72, 0.5, 0.42],
      name: 'Пожарная часть № 1',
      lit: 0.6,
      front: [
        { x: -5, y: 0.05, w: 3.6, h: 3.6, k: 'hole' },
        { x: -0.4, y: 0.05, w: 3.6, h: 3.6, k: 'gate' },
        { x: 5.4, y: 0.08, w: 1.5, h: 2.3, k: 'hole' },
        ...row(5, 17, 4.5, 1.1, 1.4, 'old', { lit: true }),
      ],
      back: [{ x: -5.2, y: 0.08, w: 1.5, h: 2.2, k: 'hole' }, ...row(4, 17, 4.5, 1.1, 1.4, 'old')],
      left: row(2, 11, 4.5, 1.1, 1.4, 'old'),
      right: row(2, 11, 1.4, 1.1, 1.5, 'old'),
      rooms: [
        { x0: -8.1, x1: 2.6, z0: -5.1, z1: 5.1, h: 4.3, floor: 'concF', dado: DADO.ochre },
        { x0: 2.9, x1: 8.1, z0: -5.1, z1: 5.1, h: 3, floor: 'lino', dado: DADO.red },
      ],
      gaps: [
        { x0: -6.8, x1: -3.2, z0: 5.1, z1: 5.5, h: 3.5 },
        { x0: 4.65, x1: 6.15, z0: 5.1, z1: 5.5, h: 2.25, door: 'wood' },
        { x0: 2.6, x1: 2.9, z0: -3.4, z1: -1.9, h: 2.2, door: 'wood' },
        { x0: 4.45, x1: 5.95, z0: -5.5, z1: -5.1, h: 2.15, door: 'steel' },
      ],
      plan: { lamps: false },
    });
    b.sign(Fw.F, 'ПОЖАРНАЯ ЧАСТЬ', 'gold', -2.6, 4.02, 0.06, 7, 0.5);
    b.label('КАЛАНЧА', 4, 16, 12);
    fireTower(b, 5.4, 24.2, 0.3);
    b.lamp(Fw.F, -5, 3.7, 1.5, AMBER, 15, 14);
    b.lamp(Fw.F, 5.4, 2.8, 1.2, AMBER, 8, 9);
    b.within(Fw.zone, () => {
      const g = Fw.f;
      for (const x of [-5.4, -0.2]) factoryLamp(b, g, x, 3.9, 0, AMBER, 12);
      factoryLamp(b, g, 5.5, 2.8, 0, AMBER, 7);
      // Loeschwagen hinter dem geschlossenen Tor
      truck(b, g.px(0.2, 0.4), g.pz(0.2, 0.4), g.yaw - H, [0.66, 0.1, 0.07]);
      b.poster(5, g, -8.07, 1.65, -2.6, H, 'Wagenhalle der Feuerwache');
      b.locker(g, -7.4, 0.12, -4.75, 0);
      for (let i = 0; i < 5; i++) {
        b.rod(g.sub(-7.9, 1.7, 0.4 + i * 0.5, 0), 'metal', 0, 0, 0, 0.02, 0.02, 0.1, 5, [0.3, 0.3, 0.3]);
        b.box(g, 'cloth', -7.86, 1.2, 0.4 + i * 0.5, 0.16, 0.9, 0.34, { tint: [0.34, 0.3, 0.2] });
        b.lathe(
          g,
          'enamel',
          -7.9,
          0.4 + i * 0.5,
          [
            [0.16, 1.86],
            [0.13, 1.95],
            [0.01, 2.04],
          ],
          10,
          [0.7, 0.5, 0.1],
        );
      }
      coats(b, g, 3.3, 0.12, 2.4, H, 4);
      desk(b, g, 6.4, 0.12, 2.6, -0.3, true);
      notice(b, g, 8.07, 1.8, -1, -H, 1.8, 1.1, 'ГРАФИК ДЕЖУРСТВ');
      b.locker(g, 7.6, 0.12, -4.4, -H);
      b.prop('old_bed_frame', g, 4, 0.12, -4, 0, { s: 1, box: [0.9, 1.9, 0.7] });
    });

    // ---------------------------------------------------------------- Ljubinski-Prospekt: alte Kaufmannshaeuser mit Laden
    block(b, 1.4, -14, -H, {
      len: 32,
      style: 'old',
      floors: 3,
      tint: [0.94, 0.82, 0.64],
      lit: 0.34,
      shop: { bays: [2, 5], name: 'ГАСТРОНОМ' },
      entries: [{ bay: 8, num: 1, stair: false }],
      label: 'ул. Ленина',
    });
    block(b, -29.4, -8, H, {
      len: 32,
      style: 'old',
      floors: 2,
      tint: [0.74, 0.84, 0.82],
      lit: 0.3,
      entries: [{ bay: 4, num: 1, stair: false }],
    });
    block(b, -29.6, 66, H, {
      len: 30,
      style: 'plaster',
      floors: 3,
      tint: [0.92, 0.8, 0.66],
      balcTint: [0.5, 0.44, 0.38],
      lit: 0.3,
      entries: [{ bay: 4, num: 1, stair: false }],
    });

    // ---------------------------------------------------------------- Dramentheater am Platz
    const T = hall(b, 30, -5, 0, {
      w: 26,
      d: 15,
      h: 9,
      mat: 'plaster2',
      tint: [0.94, 0.86, 0.74],
      name: 'Драматический театр',
      kind: 'culture',
      lit: 0.55,
      front: [
        { x: 0, y: 0.08, w: 1.9, h: 2.6, k: 'hole' },
        { x: -3.4, y: 1, w: 1.3, h: 2.6, k: 'old', lit: true },
        { x: 3.4, y: 1, w: 1.3, h: 2.6, k: 'old', lit: true },
        ...[-10.6, -7.6, 7.6, 10.6].map((x) => ({ x, y: 1, w: 1.5, h: 2.4, k: 'old' as const, lit: true })),
        ...[-10.6, -7.6, -3.4, 0, 3.4, 7.6, 10.6].map((x) => ({ x, y: 5.2, w: 1.5, h: 2.4, k: 'old' as const, lit: x > 0 })),
      ],
      back: [{ x: -9, y: 0.08, w: 1.5, h: 2.2, k: 'hole' }, ...row(5, 26, 5.2, 1.4, 2, 'old')],
      left: row(3, 15, 1.2, 1.4, 2.2, 'old'),
      right: [{ x: -3, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }, ...row(3, 15, 5.2, 1.4, 2.2, 'old')],
      rooms: [
        { x0: -6, x1: 6, z0: -1, z1: 7.1, h: 4.6, floor: 'terr', dado: DADO.red },
        { x0: 6.35, x1: 12.6, z0: -1, z1: 7.1, h: 3.4, floor: 'parq', dado: DADO.ochre },
        { x0: -12.6, x1: 12.6, z0: -7.1, z1: -1.35, h: 3.4, floor: 'woodF', dado: DADO.green },
      ],
      gaps: [
        { x0: -0.9, x1: 0.9, z0: 7.1, z1: 7.5, h: 2.5, door: 'glass', double: true },
        { x0: 6, x1: 6.35, z0: 3, z1: 4.6, h: 2.3, door: 'wood' },
        { x0: -4.4, x1: -2.8, z0: -1.35, z1: -1, h: 2.3, door: 'wood' },
        { x0: 9.6, x1: 11.1, z0: -1.35, z1: -1, h: 2.3, door: 'wood' },
        { x0: 8.25, x1: 9.75, z0: -7.5, z1: -7.1, h: 2.15, door: 'steel' },
        { x0: 12.6, x1: 13, z0: 2.35, z1: 3.65, h: 1.35, sill: 0.95 },
      ],
    });
    portico(b, T.F.sub(0, 0, 0), 8.6, 0.24, 4.6, 4, 2.4, { title: 'ДРАМАТИЧЕСКИЙ ТЕАТР', tint: [0.97, 0.93, 0.84], emblem: false });
    genius(b, T.f.sub(0, 0, 6.6), 9.5, 1.3);
    b.label('ДРАМТЕАТР', 30, -5, 12);
    b.landmarks.push({ x: 30, z: 2, name: 'ТЕАТР' });
    b.lamp(T.F, -9, 0.8, 4.6, WHITEL, 20, 17, { kind: 'accent' });
    b.lamp(T.F, 9, 0.8, 4.6, WHITEL, 20, 17, { kind: 'accent' });
    b.vault('window', new Frame(T.f.x, T.f.y + 0.12, T.f.z, T.f.yaw), 12.8, 3, H, 1.2, 0.95, 0.9);
    b.within(T.zone, () => {
      const g = T.f;
      b.sign(g, 'peace', 'mosaic', 1.6, 2.7, -0.97, 4.4, 2.4);
      b.poster(6, g, 12.57, 1.65, 5, -H, 'Garderobe des Dramentheaters');
      coats(b, g, 9.4, 0.12, -0.9, 0, 8);
      b.box(g, 'woodD', 9.6, 0.6, 1.6, 4.6, 1, 0.6, { tint: [0.5, 0.34, 0.22] });
      b.solid(g, 9.6, 1.6, 4.6, 0.6, 0, 1.2, { see: true });
      b.locker(g, 12.2, 0.12, 0.4, -H);
      b.locker(g, -12.2, 0.12, -6.5, H);
      for (const x of [-4.8, 4.6]) b.prop('painted_wooden_bench', g, x, 0.12, 6.4, Math.PI, { s: 1.1, box: [1.6, 0.6, 0.6] });
      radiator(b, g, -3.6, 0.12, 7.06, Math.PI);
      // Hinterbuehne: Kulissen, Versatzstuecke
      for (let i = 0; i < 4; i++)
        b.box(g, 'woodD', -10.6 + i * 0.7, 1.5, -1.8 - i * 0.12, 1.9, 2.7, 0.06, {
          tint: [0.3 + i * 0.08, 0.3, 0.26 + i * 0.05],
          ry: 0.14,
        });
      b.solid(g, -9.6, -2, 4, 0.9, 0, 2.6);
      crates(b, g.sub(-2, 0.12, -6.3), 0, 0, 0.3);
      b.box(g, 'rugWine', 3.6, 1.7, -6.9, 7, 3.2, 0.08, { tint: [0.8, 0.5, 0.5] });
      table(b, g, 2, 0.12, -4, 0.3);
    });
    for (const x of [16.5, 42.5]) flagpole(b, x, 27);
    bench(b, 20, 24, Math.PI);
    bench(b, 38, 24, Math.PI);
    board(b, 15, 13, H + 0.3, 'АФИША', 2.4);

    // ---------------------------------------------------------------- Flussbahnhof mit Nadel
    const Rv = hall(b, -41, 27, H, {
      w: 24,
      d: 11,
      h: 5.6,
      mat: 'graniteW',
      tint: [0.82, 0.84, 0.84],
      name: 'Речной вокзал',
      kind: 'culture',
      lit: 0.9,
      front: [...row(6, 24, 0.9, 3.2, 3.6, 'factory', { skip: [2], lit: true }), { x: -2, y: 0.08, w: 1.9, h: 2.5, k: 'hole' }],
      back: [...row(6, 24, 0.9, 3.2, 3.6, 'factory', { skip: [3] }), { x: 2, y: 0.08, w: 1.7, h: 2.4, k: 'hole' }],
      left: [{ x: 0, y: 1.3, w: 2.6, h: 1.7, k: 'ribbon' }],
      right: [{ x: 2, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }],
      rooms: [
        { x0: -11.6, x1: 4, z0: -5.1, z1: 5.1, h: 4.6, floor: 'terr', dado: DADO.none },
        { x0: 4.3, x1: 11.6, z0: -5.1, z1: 5.1, h: 3, floor: 'lino', dado: DADO.blue },
      ],
      gaps: [
        { x0: -2.9, x1: -1.1, z0: 5.1, z1: 5.5, h: 2.4, door: 'glass', double: true },
        { x0: -2.8, x1: -1.2, z0: -5.5, z1: -5.1, h: 2.3, door: 'glass' },
        { x0: 4, x1: 4.3, z0: -3.6, z1: -2.1, h: 2.2, door: 'wood' },
        { x0: 11.6, x1: 12, z0: -2.65, z1: -1.35, h: 1.35, sill: 0.95 },
      ],
    });
    b.sign(Rv.F, 'РЕЧНОЙ ВОКЗАЛ', 'neon', 0, 4.95, 0.08, 8.4, 0.8);
    spire(b, Rv.f.sub(-4, 0, 0), 5.7, 14);
    b.label('РЕЧНОЙ ВОКЗАЛ', -41, 27, 12, -H);
    b.landmarks.push({ x: -41, z: 31, name: 'ВОКЗАЛ' });
    b.lamp(Rv.F, -2, 2.9, 1.6, AMBER, 13, 13);
    b.lamp(Rv.B, 2, 2.9, 1.4, AMBER, 9, 11);
    b.vault('window', new Frame(Rv.f.x, Rv.f.y + 0.12, Rv.f.z, Rv.f.yaw), 11.8, -2, H, 1.2, 0.95, 0.9);
    b.within(Rv.zone, () => {
      const g = Rv.f;
      b.sign(g, 'sea', 'mosaic', -11.57, 2.5, 0, 5.4, 2.6, H);
      b.poster(3, g, 3.97, 1.7, 2, -H, 'Wartesaal des Flussbahnhofs');
      for (const z of [-3, 0.4, 3.4])
        for (const x of [-8.6, -5.4]) b.prop('painted_wooden_bench', g, x, 0.12, z, Math.PI, { s: 1.15, box: [1.7, 0.6, 0.6] });
      b.sign(g, 'НАВИГАЦИЯ ЗАКРЫТА', 'board', 3.96, 2.6, -0.4, 1.8, 0.9, -H);
      b.locker(g, -11.2, 0.12, 4, H);
      b.locker(g, 11.2, 0.12, 3.8, -H);
      desk(b, g, 7.4, 0.12, 2, 0.2, true);
      shelfRow(b, g, 5.4, 9.6, 0.12, 4.8, Math.PI, 2);
      radiator(b, g, -8, 0.12, 5.06, Math.PI);
      innerWindow(b, g, 7.6, 1.9, 5.1, Math.PI);
    });
    bench(b, -48.6, 34, -H);
    bench(b, -48.6, 20, -H);

    // ---------------------------------------------------------------- Bruecke ueber den Irtysch
    b.path('road', 8, [-42, -34], [-36, -34]);
    const Br = new Frame(-43, 0, -34, -H);
    bridge(b, Br, { ramp: 15, len: 36, w: 8, top: 1.7, bed: BED, piers: [24.4, 38.4], lamps: [18, 32, 46] });
    closedRoad(b, -87.4, -34, H, 8, 'МОСТ ЗАКРЫТ');
    b.solid(new Frame(-87.6, 1.7, -34, H), 0, 0, 8.6, 0.6, 0, 2.6, { see: true });
    b.label('ЛЕНИНГРАДСКИЙ МОСТ', -66, -38.6, 10);
    b.landmarks.push({ x: -60, z: -34, name: 'МОСТ' });
    // Unter der Bruecke: Feuertonne, Decken, Plakat am Pfeiler
    const Up = new Frame(-67.4, BED, -34, 0);
    b.poster(7, Up, 0.84, 1.6, 1.6, H, 'Brückenpfeiler auf dem Eis');
    b.prop('Barrel_01', Up, 3.6, 0, 1.4, 0.3, { s: 1, box: [0.6, 0.6, 0.9] });
    b.box(Up, 'glow', 3.6, 0.9, 1.4, 0.4, 0.06, 0.4, { tint: [1, 0.42, 0.12] });
    b.lamp(Up, 3.6, 1.3, 1.4, [1, 0.5, 0.2], 13, 12);
    b.locker(new Frame(-59.6, BED, -36, -H), 0, 0, 0);
    crates(b, Up.sub(4.4, 0, -2.4), 0, 0, 0.5);

    // ---------------------------------------------------------------- Auf dem Eis
    for (const [x, z, rx, rz] of [
      [-76, 0, 8, 11],
      [-79, 40, 7, 9],
      [-74, -50, 7, 7],
      [-72, 66, 6, 8],
      [-83, -18, 5, 8],
    ])
      ice(b, x, z, rx, rz, BED + 0.13);
    fishTent(b, -75, 14, 1.9, BED, [0.34, 0.4, 0.3]);
    fishTent(b, -80, 22, 1.2, BED, [0.5, 0.42, 0.3]);
    fishTent(b, -70.4, -10, 2.4, BED, [0.3, 0.36, 0.44]);
    ship(b, -79, BED + 0.3, 56, H + 0.12, 0.5, [0.16, 0.18, 0.2]);
    b.solid(new Frame(-79, BED, 56, H + 0.12), 0, 0, 27, 6.4, -1, 5);
    b.solid(new Frame(-79, BED, 56, H + 0.12), 0, 0, 17, 4, -1, 3);
    b.locker(new Frame(-74.2, BED, 54, H), 0, 0, 0);
    hummocks(b, -90.4, -62, -90.4, 92, base);
    hummocks(b, -91, 91.2, -57, 91.2, base);
    // Zaun des Posthofs quer ueber das Eis; durch das Tor fahren im Film die Aerosani
    fence(
      b,
      [
        [-46, -61.5],
        [-71, -61.5],
      ],
      'picket',
      2,
    );
    fence(
      b,
      [
        [-77, -61.5],
        [-91, -61.5],
      ],
      'picket',
      2,
    );

    b.solid(new Frame(-74, BED, -61.5, 0), 0, 0, 6.2, 0.3, 0, 2.4);
    // ---------------------------------------------------------------- Ausgang: Schlittenhof der Post
    exitGate(b, -46, -76, H, { title: 'ПОЧТА · АЭРОСАНИ', mat: 'brickR', tint: [0.66, 0.52, 0.46] });
    fence(
      b,
      [
        [-46, -61.5],
        [-46, -72.4],
      ],
      'concrete',
      2.6,
    );
    fence(
      b,
      [
        [-46, -79.6],
        [-46, -91],
      ],
      'concrete',
      2.6,
    );
    b.label('АЭРОСАНИ', -40, -76, 10, -H);
    b.lamp(new Frame(-55, 0, -84, 0), 0, 4, 0, SODA, 20, 18, { kind: 'accent' });
    tobolskGate(b, -28, -61, 0.95);
    b.label('ТОБОЛЬСКИЕ ВОРОТА', -28, -61, 9);
    const nb = board(b, -3.6, -52, -H - 0.2, 'ТРАМВАЙ · СЕВЕР', 2.2);
    b.poster(9, nb, 0, 1.5, 0.01, 0, 'Tafel an der nördlichen Haltestelle');
    garages(b, -24, -80, Math.PI, 5);

    // ---------------------------------------------------------------- Neubauviertel im Nordosten
    const Wn = block(b, 34, -64, 0, {
      len: 44,
      style: 'brickW',
      floors: 5,
      tint: [0.86, 0.84, 0.8],
      balcTint: [0.4, 0.5, 0.56],
      lit: 0.34,
      entries: [
        { bay: 3, num: 1, dado: DADO.blue, name: 'ул. Нефтезаводская, 9' },
        { bay: 10, num: 2, stair: false },
      ],
      label: 'ул. Нефтезаводская, 9',
    });
    stairPoster(b, Wn.doors.get(1)!, Wn.zones.get(1)!, 8, 2, 'Treppenhaus im Neubau');
    block(b, 78, -62, -H, {
      len: 38,
      style: 'panel',
      floors: 5,
      tint: [0.78, 0.8, 0.82],
      balcTint: [0.52, 0.42, 0.34],
      lit: 0.3,
      entries: [{ bay: 5, num: 1, stair: false }],
    });
    b.locker(Wn.back(-12, 0.36), 0, 0, 0);
    kiosk(b, 12, -43.4, 0, 'МОЛОКО', [0.7, 0.78, 0.84]);

    // ---------------------------------------------------------------- Werkstatt und Heizwerk im Osten
    const Ws = hall(b, 73, 2, -H, {
      w: 28,
      d: 17,
      h: 7.4,
      mat: 'brickR',
      tint: [0.64, 0.52, 0.48],
      roof: 'saw',
      name: 'Ремонтные мастерские',
      lit: 0.6,
      front: [{ x: -7, y: 0.05, w: 4.4, h: 4.2, k: 'hole' }, ...row(4, 28, 1.8, 4, 4, 'factory', { skip: [1], lit: true })],
      left: [{ x: 3, y: 0.08, w: 1.5, h: 2.3, k: 'hole' }],
      right: [
        { x: -4, y: 1.8, w: 4, h: 3.6, k: 'factory' },
        { x: 4.6, y: 0.95, w: 1.3, h: 1.35, k: 'hole' },
      ],
      back: row(4, 28, 1.8, 4, 4, 'factory'),
      rooms: [
        { x0: -13.6, x1: 5.4, z0: -8.1, z1: 8.1, h: 6.6, wall: 'brickR', floor: 'concF', tint: [0.6, 0.54, 0.5], dado: DADO.none },
        { x0: 5.8, x1: 13.6, z0: -1, z1: 8.1, h: 3.2, floor: 'metal', wall: 'sheet', tint: [0.56, 0.58, 0.56], dado: DADO.none },
        { x0: 5.8, x1: 13.6, z0: -8.1, z1: -1.3, h: 3.2, floor: 'lino', dado: DADO.ochre },
      ],
      gaps: [
        { x0: -9.2, x1: -4.8, z0: 8.1, z1: 8.5, h: 4.1 },
        { x0: -14, x1: -13.6, z0: 2.25, z1: 3.75, h: 2.25, door: 'steel' },
        { x0: 5.4, x1: 5.8, z0: 2, z1: 3.6, h: 2.3, door: 'steel' },
        { x0: 5.4, x1: 5.8, z0: -5.4, z1: -3.9, h: 2.2, door: 'wood' },
        { x0: 9, x1: 10.5, z0: -1.3, z1: -1, h: 2.2, door: 'wood' },
        // Offenes Fenster der Meisterstube: schneller Ausstieg nach Sueden
        { x0: 13.6, x1: 14, z0: -5.25, z1: -3.95, h: 1.35, sill: 0.95 },
      ],
      plan: { lamps: false },
    });
    b.vault('window', new Frame(Ws.f.x, Ws.f.y + 0.12, Ws.f.z, Ws.f.yaw), 13.8, -4.6, H, 1.2, 0.95, 0.9);
    b.sign(Ws.F, 'РЕМОНТНЫЕ МАСТЕРСКИЕ', 'neon', 2, 6.5, 0.08, 9.4, 0.7);
    b.label('МАСТЕРСКИЕ', 73, 2, 12, -H);
    b.lamp(Ws.F, -7, 4.6, 1.8, SODA, 17, 15);
    b.within(Ws.zone, () => {
      const g = Ws.f;
      for (const x of [-10, -3.4, 3]) for (const z of [-4, 4]) factoryLamp(b, g, x, 5.2, z, x < -6 ? WHITEL : SODA, 13);
      factoryLamp(b, g, 9.6, 2.95, 4, AMBER, 8);
      factoryLamp(b, g, 9.6, 2.95, -4.6, AMBER, 8);
      truck(b, g.px(-1, -2), g.pz(-1, -2), g.yaw + 0.08, [0.3, 0.34, 0.26]);
      b.box(g, 'metal', -11, 0.55, -7.4, 4.4, 0.9, 1, { tint: [0.3, 0.34, 0.33] });
      b.solid(g, -11, -7.4, 4.4, 1, 0, 1.2, { see: true });
      b.prop('bench_vice_01', g, -9.6, 1, -7.4, 0.2, { s: 1.2 });
      b.prop('old_tyre', g, 4.4, 0.12, 7, 0.4, { s: 1.1 });
      b.prop('old_tyre', g, 3.6, 0.4, 7.2, 1.4, { s: 1.1 });
      b.prop('old_drill_press', g, -12.6, 0.12, 6.4, 0.6, { s: 1.15, box: [0.95, 0.95, 2] });
      crates(b, g.sub(4, 0.12, -6.8), 0, 0, 0.6);
      b.locker(g, -13.2, 0.12, -2.4, H);
      notice(b, g, 5.38, 2, -0.6, -H, 2, 1.2, 'НАРЯД НА РЕМОНТ');
      b.poster(4, g, 13.57, 1.65, 4.6, -H, 'Kesselraum der Werkstätten');
      // Kessel mit Feuerloch
      b.lathe(
        g,
        'rust',
        12,
        0.9,
        [
          [0.9, 0.1],
          [0.95, 1.8],
          [0.6, 2.3],
          [0.26, 2.5],
          [0.26, 3.2],
        ],
        14,
        [0.42, 0.34, 0.3],
      );
      b.solid(g, 12, 0.9, 1.8, 1.8, 0, 2.6);
      b.box(g, 'glow', 11.06, 0.8, 0.9, 0.05, 0.4, 0.5, { tint: [1, 0.35, 0.1] });
      b.lamp(g, 10.4, 0.9, 0.9, [1, 0.42, 0.16], 9, 8);
      stock(b, g, 7, 7.2, 0);
      b.locker(g, 6.2, 0.12, -7.4, H);
      desk(b, g, 11.6, 0.12, -6, 0.1, true);
      table(b, g, 8.6, 0.12, -3.6, 0.3);
    });
    heatPipe(
      b,
      [
        [60, 20],
        [56, 32],
        [26, 36],
        [12, 36],
      ],
      1,
    );
    heatPipe(
      b,
      [
        [84, 20],
        [86, 50],
      ],
      1,
    );
    truck(b, 56, -6, 0.3, [0.26, 0.32, 0.36]);
    crates(b, b.frame(54, 12, 0.4), 0, 0);

    // ---------------------------------------------------------------- Holzhausviertel im Suedosten
    const Iz = izba(b, 22, 51, 0, {
      w: 11,
      d: 8.4,
      tint: [0.46, 0.38, 0.32],
      trim: [0.62, 0.78, 0.92],
      lit: 0.8,
      name: 'Изба Петровых',
      back: [{ x: 3.4, y: 0.08, w: 1.4, h: 2.15, k: 'hole' }],
      rooms: [
        { x0: 1.6, x1: 5.2, z0: -3.9, z1: 3.9, h: 2.7, floor: 'woodF', wall: 'woodG', tint: [0.62, 0.52, 0.42], dado: DADO.none },
        { x0: -5.2, x1: 1.3, z0: -3.9, z1: 3.9, h: 2.7, floor: 'woodF', wall: 'woodG', tint: [0.7, 0.6, 0.5], dado: DADO.none },
      ],
      gaps: [
        { x0: 3.3, x1: 4.7, z0: 3.9, z1: 4.2, h: 2.1, door: 'wood' },
        { x0: -4.1, x1: -2.7, z0: -4.2, z1: -3.9, h: 2.1, door: 'wood' },
        { x0: 1.3, x1: 1.6, z0: -1, z1: 0.5, h: 2.1, door: 'wood' },
      ],
    });
    b.lamp(Iz.F, 4, 2.6, 1, AMBER, 7, 9);
    b.within(Iz.zone, () => {
      const g = Iz.f;
      // Russischer Ofen
      b.box(g, 'plaster2', -0.2, 0.95, -2.7, 1.7, 1.7, 1.9, { tint: [0.95, 0.94, 0.9] });
      b.box(g, 'plaster2', 0, 2.25, -2.9, 0.9, 0.95, 1, { tint: [0.95, 0.94, 0.9] });
      b.box(g, 'glow', -1.07, 0.75, -2.7, 0.04, 0.34, 0.5, { tint: [1, 0.4, 0.12] });
      b.solid(g, -0.2, -2.7, 1.7, 1.9, 0, 2.7);
      b.lamp(g, -1.7, 0.9, -2.7, [1, 0.48, 0.2], 7, 7);
      table(b, g, -3.4, 0.12, 2, 0.1);
      b.prop('old_bed_frame', g, -4.5, 0.12, -1, 0, { s: 1, box: [0.9, 1.9, 0.7] });
      b.box(g, 'rugRed', -2.4, 0.125, -0.2, 2.6, 0.02, 1.7);
      b.locker(g, 0.9, 0.12, 3.3, -H);
      coats(b, g, 1.64, 0.12, 2.6, H, 3);
      for (let i = 0; i < 12; i++)
        b.rod(g.sub(5, 0.2 + (i % 4) * 0.17, -3.4 + Math.floor(i / 4) * 0.2, 0), 'woodD', 0, 0, 0, 0.07, 0.07, 0.4, 7, [0.6, 0.46, 0.34]);
    });
    for (const [x, z, y, t] of [
      [39, 50.4, 0.03, [0.42, 0.46, 0.42]],
      [62, 50, -0.04, [0.52, 0.42, 0.34]],
      [79, 50.6, 0.05, [0.4, 0.4, 0.44]],
      [14, 71.4, Math.PI + 0.04, [0.5, 0.4, 0.3]],
      [31, 72, Math.PI - 0.05, [0.4, 0.42, 0.38]],
      [48, 71.6, Math.PI + 0.02, [0.54, 0.44, 0.34]],
      [66, 72.2, Math.PI - 0.03, [0.44, 0.38, 0.34]],
    ] as const)
      izba(b, x, z, y, {
        w: 8.6 + b.r() * 1.8,
        tint: [...t] as [number, number, number],
        trim: (
          [
            [0.66, 0.8, 0.92],
            [0.92, 0.9, 0.84],
            [0.5, 0.72, 0.62],
          ] as [number, number, number][]
        )[Math.floor(b.r() * 3)],
        lit: 0.55,
      });
    // Hofzaeune mit Luecken, Holzschuppen mit dem zweiten Plakat
    for (const [x0, x1, z] of [
      [27.6, 33.6, 55],
      [44.6, 48, 55],
      [67.6, 73.6, 55],
      [36.4, 42.6, 66.6],
      [53.6, 60.4, 66.6],
    ])
      fence(
        b,
        [
          [x0, z],
          [x1, z],
        ],
        'picket',
        1.7,
      );
    const Sh = hall(b, 57.6, 82, Math.PI, {
      w: 7,
      d: 5,
      h: 2.9,
      mat: 'woodG',
      tint: [0.5, 0.44, 0.38],
      roof: 'gable',
      name: 'Дровяной сарай',
      lit: 0,
      plinth: 0.2,
      front: [{ x: -1.4, y: 0.05, w: 1.7, h: 2.2, k: 'hole' }],
      rooms: [{ x0: -3.2, x1: 3.2, z0: -2.2, z1: 2.2, h: 2.5, floor: 'woodF', wall: 'woodG', tint: [0.5, 0.44, 0.38], dado: DADO.none }],
      gaps: [{ x0: -2.25, x1: -0.55, z0: 2.2, z1: 2.5, h: 2.1 }],
      plan: { lamps: false },
    });
    b.poster(2, Sh.F, 1.7, 1.55, 0.02, 0, 'Holzschuppen im Hinterhof');
    b.lamp(Sh.F, -1.4, 2.5, 0.9, AMBER, 9, 10);
    b.within(Sh.zone, () => {
      const g = Sh.f;
      b.locker(g, 2.6, 0.12, -1.7, 0);
      for (let i = 0; i < 24; i++)
        b.rod(
          g.sub(-2.9 + (i % 8) * 0.16, 0.2 + Math.floor(i / 8) * 0.17, -1.9, 0),
          'woodD',
          0,
          0,
          0,
          0.075,
          0.075,
          0.5,
          7,
          [0.6, 0.46, 0.34],
        );
      b.solid(g, -2.3, -1.9, 1.6, 0.6, 0, 0.9, { see: true });
    });
    for (const [x, z] of [
      [20, 82],
      [38, 84],
      [84, 78],
      [70, 84],
    ])
      crates(b, b.frame(x, z, b.r() * 3), 0, 0);

    // ---------------------------------------------------------------- Licht, Baeume, Autos, Raender
    lampRow(b, [-14, -92], [-14, 92], 9, 7.6, { int: 28 });
    lampRow(b, [-14, -92], [-14, 92], 9, -7.6, { int: 26 });
    lampRow(b, [-30, -34], [90, -34], 7, 5, { int: 26 });
    lamps(
      b,
      [
        [-48, 42, -H],
        [-48, 10, -H],
        [-47, -14, -H],
        [18, 30.6, 0],
        [44, 32, 0],
        [-38, -68.6, 0.6],
        [-16.4, -61.4, 0.6],
        [34, -47, 0],
        [64, -50, 0.4],
      ] as [number, number, number][],
      { kind: 1, int: 24 },
    );
    lamps(
      b,
      [
        [30, 62.6, Math.PI],
        [56, 62.6, Math.PI],
        [82, 57, 0],
        [12, 57, 0],
        [52, 40, -H],
        [53, -16, -H],
      ] as [number, number, number][],
      { kind: 2, int: 24 },
    );
    for (const [x, z] of [
      [-46, 62],
      [-50, 74],
      [-47, 2],
      [-40, -18],
      [-44, -50],
      [-36, 12],
      [12, 44],
      [56, 42],
      [88, 34],
      [14, -26.6],
      [52, -24],
      [8, -60],
      [62, -84],
      [24, -84],
      [-36, 84],
      [86, 66],
    ])
      (b.r() < 0.55 ? spruce : tree)(b, x, z, 6 + b.r() * 2.4, true);
    for (const [x, z, r] of [
      [-24, 44, 1.9],
      [10, -40, 2],
      [46, -40, 1.8],
      [-4, 50, 1.7],
      [84, 56, 2],
      [-56, 64, 2.2],
      [-57, -10, 2],
      [40, 60.6, 0.1],
    ])
      if (r > 1) mound(b, x, z, r, 0.8);
    car(b, -18.6, 34, H, [0.3, 0.4, 0.46]);
    car(b, -9.4, -66, H, [0.62, 0.56, 0.4]);
    car(b, 24, -38, 0.05, [0.5, 0.16, 0.12]);
    car(b, 46, -30.4, Math.PI, [0.1, 0.11, 0.12], true);
    truck(b, 74, -38.4, 0.03, [0.34, 0.38, 0.4]);
    bus(b, -18.3, -46, H, [0.8, 0.7, 0.34]);
    trash(b, b.frame(-3, 62, 0), 0, 0);
    utility(b, b.frame(58, -44, 0), 0, 0);
    perimeter(
      b,
      [
        [-46, -91],
        [-24, -91],
      ],
      'concrete',
      2.6,
    );
    perimeter(
      b,
      [
        [-4, -91],
        [91, -91],
        [91, -41],
      ],
      'concrete',
      2.6,
    );
    perimeter(
      b,
      [
        [91, -27],
        [91, 91],
        [-4, 91],
      ],
      'concrete',
      2.6,
    );
    perimeter(
      b,
      [
        [-24, 91],
        [-58, 91],
      ],
      'concrete',
      2.6,
    );
    perimeter(
      b,
      [
        [-91, -61.5],
        [-91, -91],
        [-46, -91],
      ],
      'concrete',
      2.6,
    );
    fence(
      b,
      [
        [-24, -91],
        [-20, -91],
      ],
      'concrete',
      2.6,
    );
    fence(
      b,
      [
        [-8, -91],
        [-4, -91],
      ],
      'concrete',
      2.6,
    );
    fence(
      b,
      [
        [-24, 91],
        [-20, 91],
      ],
      'concrete',
      2.6,
    );
    fence(
      b,
      [
        [-8, 91],
        [-4, 91],
      ],
      'concrete',
      2.6,
    );
    closedRoad(b, -14, -89.6, 0, 12);
    closedRoad(b, -14, 89.6, Math.PI, 12);
    closedRoad(b, 88.6, -34, -H, 9);
    quarter(b);
    b.batteries.push({ x: 84, y: 0.4, z: 84 }, { x: -79, y: BED + 0.4, z: 30 }, { x: 56, y: 0.4, z: -80 });
    b.patrol = [
      [-9, 48],
      [-28, 44],
      [-50, 10],
      [-9, 0],
      [26, 20],
      [52, 30],
      [30, 60],
      [66, 60],
      [52, -20],
      [30, -36],
      [-9, -44],
      [-26, -46],
      [34, -49],
    ].map(([x, z]) => at(b, x, z));
    b.watch = [
      [-20, 60],
      [0, 56],
      [-34, 44],
      [-50, 30],
      [-48, -8],
      [14, 32],
      [46, 20],
      [40, 62],
      [74, 62],
      [56, -24],
      [14, -38],
      [-20, -40],
      [-4, -66],
      [-70, 4],
      [-68, -24],
    ].map(([x, z]) => at(b, x, z));
  },
};
