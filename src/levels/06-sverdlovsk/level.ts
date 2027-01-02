import { gateBadge, planBanner } from '../../world/kit-street';
import type { LevelDef } from '../types';
import { looseSheet, timeClock, worksBell } from '../../world/kit-devices';
import { night } from './night';
import { at } from '../types';
import {
  AMBER,
  bench,
  board,
  bus,
  car,
  chimney,
  crates,
  fence,
  flagpole,
  garages,
  heatPipe,
  monument,
  mosaicWall,
  phoneBooth,
  rails,
  roofSlogan,
  SODA,
  streetBanner,
  trash,
  tree,
  truck,
  utility,
  WHITEL,
} from '../../world/kit-props';
import { block, hall, row } from '../../world/kit-building';
import { Frame } from '../../world/builder';
import { DADO, innerWindow, notice, radiator } from '../../world/kit-interior';
import { closedRoad, coats, desk, exitGate, factoryLamp, farBlock, lampRow, lamps, perimeter, shelfRow, stock, table } from '../common';
import { quarter } from './quarter';
import { pondBase, works, worksFence } from './works';

const Q = -Math.PI / 4; // Hauptstrasse laeuft diagonal von Suedwest nach Nordost
/** 06 — СВЕРДЛОВСК „Die zweite Schicht“. Diagonale Achse zwischen konstruktivistischem Arbeiterviertel (Nordwest) und Werk (Suedost). Untergruende klingen stark verschieden. */
export const level: LevelDef = {
  num: 6,
  id: 'l06',
  slug: '06-sverdlovsk',
  seed: 19760606,
  date: '4. IV. 1977 · 23:12',
  city: { de: 'Swerdlowsk', en: 'Sverdlovsk', ru: 'Свердловск' },
  title: { de: 'Die zweite Schicht', en: 'The Second Shift', ru: 'Вторая смена' },
  mechanicText: {
    de: 'Vier Werkstore. Wo die Schicht wechselt, kontrolliert er. Metall trägt weit, Linoleum schweigt.',
    en: 'Four works gates. Where the shift changes, he checks passes. Metal carries far, linoleum is silent.',
    ru: 'Четверо ворот. Где смена, там он проверяет пропуска. Металл гремит, линолеум молчит.',
  },
  intro: {
    de: 'Im Wohnheim war mein Bett gemacht. Neunmal.',
    en: 'My bed in the dormitory was made. Nine times.',
    ru: 'В общежитии моя кровать была застелена. Девять раз.',
  },
  outro: {
    de: 'Die Schicht ist übergeben, sagte jemand mit meiner Stimme.',
    en: 'The shift is handed over, said someone in my voice.',
    ru: 'Смена сдана, сказал кто-то моим голосом.',
  },
  exitText: { de: 'Zum Werkstor im Osten!', en: 'To the works gate in the east!', ru: 'К заводским воротам на востоке!' },
  env: {
    fog: [0.068, 0.068, 0.074],
    fogDensity: 0.0235,
    skyTop: [0.016, 0.015, 0.02],
    skyLow: [0.104, 0.084, 0.076],
    hemiSky: [0.38, 0.38, 0.45],
    hemiGround: [0.2, 0.17, 0.15],
    hemi: 0.48,
    moon: [0.52, 0.52, 0.62],
    moonInt: 0.2,
    moonDir: [0.5, 0.7, -0.4],
    weather: 'sleet',
    precip: 0.8,
    wind: [1.6, -0.7],
    wet: 0.75,
    snowCover: 0.16,
    groundTex: 'gravel_floor',
    roadTex: 'asphalt_02',
    paveTex: 'concrete_pavers',
    pathTex: 'brown_mud_02',
    sat: 0.82,
    tint: [1.02, 0.98, 1.0],
    gain: 1.08,
    ambience: 'amb_rain',
    amb2: 'amb_industry',
    echo: 0.5,
    vis: 32,
  },
  civil: 0.6,
  dress: {
    mail: 2,
    speakers: 3,
    props: [
      ['Barrel_01', 4, [0.6, 0.6, 0.9]],
      ['covered_car', 1, [4.4, 1.9, 1.4]],
    ],
  },
  terrain: { half: 92, base: pondBase, drift: 0.16, berm: 0, ground: 'gravel', pathSurf: 'concrete', roadSurf: 'asphalt' },
  mods: { hearing: 0.98, sight: 0.86 },
  night,
  build(b) {
    const D = (u: number, v: number): [number, number] => [(u - v) * 0.7071, (-u - v) * 0.7071]; // u entlang der Diagonale nach NO, v nach NW
    b.path('road', 11, D(-122, 0), D(122, 0));
    b.path('pave', 3.4, D(-110, 7.6), D(110, 7.6));
    b.path('pave', 3.4, D(-110, -7.6), D(110, -7.6));
    b.path('road', 6, D(-30, 0), D(-34, 60), [-92, 2]);
    b.path('road', 6, D(34, 0), D(36, 40), [-22, -92]);
    b.path('road', 7, D(6, -2), D(4, -34), [40, 40], [62, 20], [74, 14]);
    b.path('path', 2.4, D(-34, 34), D(0, 36), D(34, 34));
    b.path('path', 2.2, D(0, 36), D(0, 62), [-62, -46]);
    b.path('path', 2.4, [40, 40], [34, 66], [10, 76]);
    b.plaza('pave', D(-16, 12), D(16, 12), D(16, 30), D(-16, 30));
    const f0 = (u: number, v: number, y = 0): Frame => {
      const [x, z] = D(u, v);
      return new Frame(x, 0, z, y);
    };
    const S = Math.PI / 4; // Front Richtung Strasse (Suedosten) = +45 Grad
    const [hx, hz] = D(-62, 21);
    const W = hall(b, hx, hz, S, {
      w: 34,
      d: 13,
      h: 9.6,
      mat: 'plaster2',
      tint: [0.84, 0.8, 0.72],
      name: 'Общежитие № 9',
      lit: 0.3,
      front: [
        ...row(4, 34, 1.5, 6.6, 1.5, 'ribbon', { skip: [1] }),
        { x: -4.2, y: 0.08, w: 1.6, h: 2.3, k: 'hole' },
        ...row(4, 34, 4.6, 7, 1.5, 'ribbon'),
        ...row(4, 34, 7.4, 7, 1.4, 'ribbon'),
      ],
      back: [
        ...row(5, 34, 1.5, 4.6, 1.4, 'ribbon', { skip: [4] }),
        ...row(5, 34, 4.6, 4.6, 1.4, 'ribbon'),
        { x: 13.4, y: 0.08, w: 1.5, h: 2.2, k: 'hole' },
      ],
      left: [{ x: 0, y: 1.4, w: 1.6, h: 7, k: 'factory' }],
      right: [{ x: 0, y: 1.4, w: 1.6, h: 7, k: 'factory' }],
      rooms: [
        { x0: -7, x1: -1.4, z0: -1.2, z1: 6.2, h: 3, floor: 'tile', dado: DADO.green },
        { x0: -16.6, x1: 16.6, z0: -3.6, z1: -1.2, h: 2.8, floor: 'lino', dado: DADO.green },
        { x0: 2, x1: 9, z0: -0.85, z1: 6.2, h: 2.8, floor: 'woodF', dado: DADO.ochre },
      ],
      gaps: [
        { x0: -5, x1: -3.4, z0: 6.2, z1: 6.5, h: 2.25, door: 'wood', double: true },
        { x0: 4.6, x1: 6.1, z0: -1.2, z1: -0.85, h: 2.15, door: 'wood' },
        { x0: -14.15, x1: -12.65, z0: -6.5, z1: -3.6, h: 2.15, door: undefined },
      ],
    });
    b.door(W.f, -13.4, 0.12, -6.35, 0, 1.5, 2.15, 'steel');
    b.sign(W.F, 'ОБЩЕЖИТИЕ', 'neon', -4.2, 3.35, 0.06, 5, 0.74);
    b.lamp(W.F, -4.2, 2.8, 1.3, AMBER, 10, 11);
    b.label('ОБЩЕЖИТИЕ', W.f.x, W.f.z, 11, -S);
    b.spawn = { x: W.F.px(-3.2, 5.4), y: 0.3, z: W.F.pz(-3.2, 5.4), yaw: S + Math.PI - 0.7 };
    b.within(W.zone, () => {
      const g = W.f;
      b.poster(1, g, 0.2, 1.6, -1.22, Math.PI, 'Wohnheimflur');
      for (let i = 0; i < 7; i++)
        if (i !== 3) {
          b.box(g, 'woodD', -14.6 + i * 4.8, 1.15, -3.57, 0.95, 2.06, 0.05, { tint: [0.5, 0.34, 0.24] });
          b.sign(g, String(101 + i), 'plate', -14.6 + i * 4.8, 1.75, -3.54, 0.18, 0.1);
        }
      for (const z of [0.6, 3.6]) {
        b.prop('old_bed_frame', g, 3, 0.12, z, 0, { s: 1, box: [0.9, 1.9, 0.7] });
        b.prop('old_bed_frame', g, 8, 0.12, z, 0, { s: 1, box: [0.9, 1.9, 0.7] });
      }
      b.locker(g, 5.4, 0.12, 5.85, Math.PI);
      b.locker(g, 16.2, 0.12, -2.4, -Math.PI / 2);
      notice(b, g, -7, 1.8, 2, Math.PI / 2, 1.8, 1.1, 'ГРАФИК ДЕЖУРСТВ');
      desk(b, g, -2.6, 0.12, 0.6, Math.PI / 2, true);
      radiator(b, g, -5.6, 0.12, -1.18, 0);
      innerWindow(b, g, 7.4, 1.9, 6.2, Math.PI);
    });
    const c1 = D(-4, 50);
    block(b, c1[0], c1[1], S, {
      len: 44,
      style: 'constr',
      floors: 5,
      tint: [0.8, 0.78, 0.74],
      lit: 0.2,
      entries: [{ bay: 3, num: 1, stair: false }],
      label: 'Городок рабочих',
    });
    // 0,9 m weiter als frueher: Die Hausecke ragte in den Saal des Werksklubs
    const c2 = D(58.9, 25);
    const B2 = block(b, c2[0], c2[1], S, {
      len: 40,
      style: 'constr',
      floors: 4,
      tint: [0.86, 0.74, 0.62],
      lit: 0.22,
      entries: [{ bay: 4, num: 1, stair: false }],
    });
    void B2;
    const c3 = D(-66, 62);
    block(b, c3[0], c3[1], S + Math.PI / 2, {
      len: 32,
      style: 'brickR',
      floors: 5,
      tint: [0.74, 0.62, 0.56],
      balcTint: [0.42, 0.44, 0.46],
      lit: 0.14,
      entries: [{ bay: 4, num: 1, stair: false }],
    });
    const c4 = D(56, 66);
    const V = block(b, c4[0], c4[1], S - Math.PI / 2, {
      len: 32,
      style: 'brickR',
      floors: 5,
      tint: [0.7, 0.6, 0.56],
      lit: 0.16,
      entries: [{ bay: 5, num: 1, dado: DADO.ochre, name: 'Дом 6, подъезд 1' }],
      label: 'Дом 6',
    });
    b.locker(V.front(-8, 0.36), 0, 0, 0);
    // Werkskulturhaus mit Rundturm an der Diagonale
    const [kx, kz] = D(32, 22);
    const DK = hall(b, kx, kz, S, {
      w: 22,
      d: 14,
      h: 8.2,
      mat: 'plaster2',
      tint: [0.82, 0.72, 0.62],
      name: 'Клуб завода',
      kind: 'culture',
      lit: 0.4,
      front: [
        { x: -6, y: 0.9, w: 7, h: 6.4, k: 'factory', lit: true },
        { x: 1.4, y: 0.08, w: 1.7, h: 2.3, k: 'hole' },
        { x: 7, y: 4.6, w: 6, h: 1.6, k: 'ribbon', lit: true },
      ],
      left: row(2, 14, 1.4, 3.4, 1.5, 'ribbon'),
      right: row(2, 14, 4.6, 3.4, 1.5, 'ribbon'),
      rooms: [{ x0: -3.4, x1: 6.4, z0: -2, z1: 6.7, h: 4, floor: 'terr', dado: DADO.red }],
      gaps: [{ x0: 0.55, x1: 2.25, z0: 6.7, z1: 7, h: 2.25, door: 'glass', double: true }],
    });
    b.lathe(
      DK.f,
      'plaster2',
      11,
      4,
      [
        [3.6, 0],
        [3.6, 10.8],
        [3.3, 10.8],
      ],
      24,
      [0.82, 0.72, 0.62],
    );
    b.lathe(
      DK.f,
      'plaster2',
      11,
      4,
      [
        [3.6, 10.8],
        [0.01, 10.85],
      ],
      24,
      [0.6, 0.56, 0.5],
    );
    b.solid(DK.f, 11.6, 4, 5.4, 6.4, -1, 10.8);
    b.sign(DK.F, 'КЛУБ УРАЛМАША', 'neon', 0, 7.55, 0.06, 10, 0.9);
    b.label('КЛУБ', kx, kz, 12, -S);
    b.poster(2, DK.F, 5.1, 1.6, 0.02, 0, 'Wand des Werksklubs');
    b.lamp(DK.F, 1.4, 2.9, 1.4, AMBER, 11, 11);
    b.lamp(DK.F, 5, 0.8, 4, WHITEL, 14, 12, { kind: 'accent' });
    b.within(DK.zone, () => {
      const g = DK.f;
      b.sign(g, 'steel', 'mosaic', 1.4, 2.5, -1.97, 6, 2.7);
      b.locker(g, 6, 0.12, 0.6, -Math.PI / 2);
      b.prop('painted_wooden_bench', g, -2.4, 0.12, 1.6, Math.PI / 2, { s: 1.1, box: [1.6, 0.6, 0.9] });
      coats(b, g, -3.4, 0.12, 4.6, Math.PI / 2, 7);
    });
    const wm = f0(0, 21, S);
    b.flatten(wm, 0, 0, 7, 7, 2);
    monument(b, wm, 'worker', { h: 2.8, s: 2.1, text: 'УРАЛ — ФРОНТУ' });
    b.landmarks.push({ x: wm.x, z: wm.z, name: 'РАБОЧИЙ' });
    for (const s of [-1, 1]) {
      const q = D(s * 11, 28);
      flagpole(b, q[0], q[1], S);
    }
    const [sx, sz] = D(-24, 16);
    const Sh = hall(b, sx, sz, S, {
      w: 9,
      d: 8,
      h: 4,
      mat: 'brickR',
      tint: [0.7, 0.6, 0.54],
      roof: 'gable',
      name: 'Хлебный магазин',
      lit: 0.8,
      front: [
        { x: -2, y: 0.8, w: 3, h: 1.9, k: 'shop', lit: true },
        { x: 1.8, y: 0.08, w: 1.5, h: 2.2, k: 'hole' },
      ],
      left: [{ x: 1.8, y: 1.2, w: 1.4, h: 1.4, k: 'win3' }],
      rooms: [{ x0: -4.2, x1: 4.2, z0: -3.7, z1: 3.7, h: 2.9, floor: 'tile', wall: 'tileW', dado: DADO.none }],
      gaps: [{ x0: 1.05, x1: 2.55, z0: 3.7, z1: 4, h: 2.15, door: 'glass' }],
    });
    b.sign(Sh.F, 'ХЛЕБ', 'neon', -1.8, 3.35, 0.06, 2.6, 0.7);
    b.within(Sh.zone, () => {
      const g = Sh.f;
      b.box(g, 'woodD', -1, 0.62, -1.2, 5.6, 1, 0.7, { tint: [0.6, 0.45, 0.3] });
      b.solid(g, -1, -1.2, 5.6, 0.7, 0, 1.4, { see: true });
      b.prop('CashRegister_01', g, 0.8, 1.12, -1.2, 0, { s: 1 });
      b.prop('Shelf_01', g, -2, 0.12, -3.4, 0, { s: 1.2, box: [1.4, 0.4, 1.8] });
      b.prop('Shelf_01', g, 0.4, 0.12, -3.4, 0, { s: 1.2, box: [1.4, 0.4, 1.8] });
      b.prop('russian_food_cans_01', g, -2, 1.12, -1.2, 0.4, { s: 1.4 });
    });
    // Strassenbahn
    rails(b, [D(-120, 1.6), D(120, 1.6)], false);
    rails(b, [D(-120, -1.6), D(120, -1.6)], false);
    const tr = D(40, 1.6);
    bus(b, tr[0], tr[1], S, [0.66, 0.2, 0.14], true);
    const [wx, wz] = D(-8, 11.6);
    const Wt = hall(b, wx, wz, S, {
      w: 7.4,
      d: 3.4,
      h: 3,
      mat: 'woodG',
      tint: [0.56, 0.66, 0.58],
      name: 'Трамвайный павильон',
      lit: 0.8,
      front: [
        { x: 0, y: 0.05, w: 3.6, h: 2.4, k: 'hole' },
        { x: -2.8, y: 1.1, w: 1, h: 1.1, k: 'win' },
        { x: 2.8, y: 1.1, w: 1, h: 1.1, k: 'win' },
      ],
      rooms: [{ x0: -3.5, x1: 3.5, z0: -1.5, z1: 1.4, h: 2.6, floor: 'woodF', wall: 'woodG', tint: [0.6, 0.66, 0.6], dado: DADO.none }],
      gaps: [{ x0: -1.8, x1: 1.8, z0: 1.4, z1: 1.7, h: 2.3 }],
    });
    b.sign(Wt.F, 'УРАЛМАШ', 'street', 0, 2.72, 0.04, 2.4, 0.36);
    b.poster(6, Wt.R, 0, 1.6, 0.02, 0, 'Straßenbahnwartehäuschen');
    b.lamp(Wt.R, 0, 2.7, 1.2, AMBER, 11, 11);
    b.lathe(
      Wt.R,
      'glow',
      0,
      0.2,
      [
        [0.001, 2.62],
        [0.08, 2.7],
        [0.06, 2.8],
      ],
      8,
      AMBER,
    );
    b.lamp(Wt.B, 0, 2.7, 1.2, AMBER, 9, 10);
    b.within(Wt.zone, () => {
      b.box(Wt.f, 'woodG', 0, 0.55, -1.2, 6.4, 0.07, 0.42, { tint: [0.6, 0.5, 0.4] });
      b.solid(Wt.f, 0, -1.2, 6.4, 0.42, 0, 0.8, { see: true });
    });
    // Werk
    const fb = D(-4, -16),
      fc = D(12, -16);
    worksFence(b);
    for (const p of [fb, fc]) {
      const g = new Frame(p[0], 0, p[1], S);
      b.box(g, 'brickR', 0, 1.9, 0, 1, 3.8, 1, { tint: [0.64, 0.54, 0.5] });
      b.solid(g, 0, 0, 1, 1, 0, 3.8);
      b.lathe(
        g,
        'glow',
        0,
        0,
        [
          [0.001, 3.8],
          [0.17, 3.95],
          [0.14, 4.15],
          [0.001, 4.2],
        ],
        10,
        SODA,
      );
      b.lamp(g, 0, 3.9, 0.8, SODA, 14, 13);
    }
    streetBanner(b, (fb[0] + fc[0]) / 2, (fb[1] + fc[1]) / 2, S + Math.PI, 13, 'УРАЛЬСКИЙ ЗАВОД', 5.4);
    const H = hall(b, 26, 70, -Math.PI / 2 - Math.PI / 2, {
      w: 40,
      d: 22,
      h: 8.4,
      mat: 'brickR',
      tint: [0.6, 0.52, 0.5],
      roof: 'saw',
      name: 'Литейный цех',
      lit: 0.5,
      front: [...row(6, 40, 1.8, 4.4, 5, 'factory', { skip: [1], lit: true }), { x: -10, y: 0.05, w: 4.4, h: 4.6, k: 'hole' }],
      left: [...row(3, 22, 1.8, 4, 4.6, 'factory', { skip: [1] }), { x: 0, y: 0.08, w: 1.6, h: 2.3, k: 'hole' }],
      back: row(6, 40, 1.8, 4.4, 5, 'factory'),
      rooms: [
        { x0: -19.6, x1: 8.6, z0: -10.6, z1: 10.6, h: 7.8, wall: 'brickR', floor: 'concF', tint: [0.58, 0.53, 0.5], dado: DADO.none },
        { x0: 9, x1: 19.6, z0: 2.4, z1: 10.6, h: 3.2, floor: 'lino', dado: DADO.blue },
        { x0: 9, x1: 19.6, z0: -10.6, z1: 2, h: 5, floor: 'metal', wall: 'sheet', tint: [0.56, 0.56, 0.54], dado: DADO.none },
      ],
      gaps: [
        { x0: -12.2, x1: -7.8, z0: 10.6, z1: 11, h: 4.5 },
        { x0: -20, x1: -19.6, z0: -0.8, z1: 0.8, h: 2.25, door: 'steel' },
        { x0: 8.6, x1: 9, z0: 5, z1: 6.6, h: 2.2, door: 'wood' },
        { x0: 8.6, x1: 9, z0: -6, z1: -3.6, h: 2.8 },
      ],
      plan: { lamps: false },
    });
    b.label('ЛИТЕЙНЫЙ ЦЕХ', 26, 70, 13);
    b.within(H.zone, () => {
      const g = H.f;
      for (const x of [-14, -5, 4]) for (const z of [-5, 5]) factoryLamp(b, g, x, 6, z, SODA, 17);
      factoryLamp(b, g, 14.3, 4.4, -4, AMBER, 12);
      b.box(g, 'plaster2', 14.3, 3.27, 6.5, 0.8, 0.06, 0.2, { tint: [0.4, 0.4, 0.4] });
      b.box(g, 'glow', 14.3, 3.22, 6.5, 0.6, 0.05, 0.14, { tint: AMBER });
      b.lamp(g, 14.3, 2.95, 6.5, AMBER, 8, 10);
      notice(b, g, 2, 2, -10.57, 0, 3, 1.5, 'СМЕННОЕ ЗАДАНИЕ');
      b.poster(4, g, 4.6, 1.7, -10.57, 0, 'Schwarzes Brett der Werkhalle');
      for (const x of [-15, -9]) {
        b.lathe(
          g,
          'rust',
          x,
          -5,
          [
            [1.4, 0.1],
            [1.5, 2.6],
            [1.1, 3.4],
            [0.6, 3.8],
            [0.6, 7.6],
          ],
          16,
          [0.42, 0.34, 0.3],
        );
        b.solid(g, x, -5, 2.6, 2.6, 0, 4);
        b.box(g, 'glow', x, 1.1, -3.52, 0.8, 0.5, 0.05, { tint: [1, 0.35, 0.1] });
        b.lamp(g, x, 1.3, -2.8, [1, 0.4, 0.14], 11, 9);
      }
      for (const [x, z] of [
        [-3, 0],
        [3, 4],
        [-3, 6.5],
      ]) {
        b.prop('old_drill_press', g, x, 0.12, z, b.r() * 6, { s: 1.15, box: [0.95, 0.95, 2] });
      }
      crates(b, g.sub(-17, 0.12, 8), 0, 0, 0.6);
      crates(b, g.sub(6, 0.12, -8.6), 0, 0, 1.6);
      b.locker(g, 6.6, 0.12, 9.9, Math.PI);
      b.locker(g, -19.2, 0.12, -6, Math.PI / 2);
      for (const [x, z] of [
        [12, 5],
        [15.6, 8],
      ])
        table(b, g, x, 0.12, z, 0.1);
      b.prop('painted_wooden_cabinet', g, 18.8, 0.12, 9.9, Math.PI, { s: 1.1, box: [1, 0.5, 1.1] });
      stock(b, g, 16.6, 2.75, 0);
      b.locker(g, 10.2, 0.12, 2.8, 0);
      for (const x of [12, 16.5]) {
        b.box(g, 'metal', x, 0.9, -6, 2.4, 1.6, 1.4, { tint: [0.3, 0.36, 0.33] });
        b.solid(g, x, -6, 2.4, 1.4, 0, 1.7);
      }
      b.box(g, 'enamel', -5.6, 6.9, 0, 27, 0.4, 0.5, { tint: [0.45, 0.32, 0.08] });
    });
    const Hz = hall(b, 60, 34, Math.PI / 2 + 0.3, {
      w: 7,
      d: 4.6,
      h: 3,
      mat: 'brickW',
      tint: [0.7, 0.7, 0.68],
      name: 'Тепловой узел',
      lit: 0.4,
      front: [
        { x: 1, y: 0.05, w: 1.6, h: 2.2, k: 'hole' },
        { x: -2, y: 1.6, w: 1.4, h: 0.7, k: 'vent' },
      ],
      rooms: [{ x0: -3.2, x1: 3.2, z0: -2, z1: 2, h: 2.6, floor: 'metal', dado: DADO.ochre }],
      gaps: [{ x0: 0.2, x1: 1.8, z0: 2, z1: 2.3, h: 2.15, door: 'steel' }],
    });
    b.poster(7, Hz.B, 0.2, 1.55, 0.02, 0, 'Heizungsunterstand');
    b.lamp(Hz.F, 1, 2.5, 0.9, SODA, 9, 10);
    b.within(Hz.zone, () => {
      const g = Hz.f;
      b.tube(
        g,
        'sheet',
        [
          [-2.8, 0.6, -1.6],
          [2.8, 0.6, -1.6],
        ],
        0.24,
        10,
        [0.6, 0.55, 0.5],
      );
      b.solid(g, 0, -1.65, 6.4, 0.6, 0, 1, { see: true });
      b.prop('power_box_01', g, -3.18, 1.5, 0.4, Math.PI / 2, { s: 1 });
      b.locker(g, -1.8, 0.12, 1.6, Math.PI);
    });
    heatPipe(
      b,
      [
        [64, 38],
        [72, 52],
        [74, 88],
      ],
      0.9,
    );
    heatPipe(
      b,
      [
        [57, 30],
        [44, 20],
      ],
      3.6,
    );
    const Ad = hall(b, 72, -22, -Math.PI / 2, {
      w: 30,
      d: 11,
      h: 6.6,
      mat: 'plaster2',
      tint: [0.76, 0.74, 0.72],
      name: 'Заводоуправление',
      lit: 0.78,
      front: [
        ...row(5, 30, 1.4, 4.2, 1.5, 'ribbon', { skip: [2] }),
        { x: 0, y: 0.08, w: 1.7, h: 2.3, k: 'hole' },
        ...row(5, 30, 4.2, 4.6, 1.5, 'ribbon'),
      ],
      left: [{ x: 0, y: 1.4, w: 2, h: 1.4, k: 'win3' }],
      back: [{ x: -13, y: 0.08, w: 1.5, h: 2.2, k: 'hole' }],
      rooms: [
        { x0: -3, x1: 3, z0: -0.8, z1: 5.2, h: 3, floor: 'terr', dado: DADO.blue },
        { x0: -14.6, x1: 14.6, z0: -3.4, z1: -0.8, h: 2.8, floor: 'lino', dado: DADO.blue },
        { x0: 6, x1: 13, z0: -0.45, z1: 5.2, h: 2.8, floor: 'woodF', dado: DADO.ochre },
      ],
      gaps: [
        { x0: -0.85, x1: 0.85, z0: 5.2, z1: 5.5, h: 2.25, door: 'glass', double: true },
        { x0: 8.4, x1: 9.9, z0: -0.8, z1: -0.45, h: 2.15, door: 'wood' },
        { x0: 12.25, x1: 13.75, z0: -5.5, z1: -3.4, h: 2.15 },
      ],
    });
    b.door(Ad.f, 13, 0.12, -5.35, 0, 1.5, 2.15, 'steel');
    b.sign(Ad.F, 'ЗАВОДОУПРАВЛЕНИЕ', 'gold', 0, 3.4, 0.05, 7, 0.55);
    b.lamp(Ad.F, 0, 2.9, 1.3, AMBER, 10, 11);
    b.within(Ad.zone, () => {
      const g = Ad.f;
      b.poster(8, g, -9, 1.6, -0.82, Math.PI, 'Verwaltungsflur');
      b.locker(g, -14.2, 0.12, -2.1, Math.PI / 2);
      desk(b, g, 9.6, 0.12, 2.8, 0.1, true);
      shelfRow(b, g, 6.6, 9, 0.12, 4.9, Math.PI, 2);
      for (let i = 0; i < 6; i++) {
        b.box(g, 'woodD', -12.4 + i * 4.8 - (i > 2 ? 0.6 : 0), 1.15, -3.37, 0.95, 2.06, 0.05, { tint: [0.5, 0.36, 0.26] });
      }
      b.prop('painted_wooden_bench', g, -2.4, 0.12, 1.6, Math.PI / 2, { s: 1, box: [1.5, 0.6, 0.9] });
    });
    const E = exitGate(b, 84, 14, -Math.PI / 2, { title: 'ВОРОТА 1', mat: 'brickR', tint: [0.62, 0.5, 0.46] });
    gateBadge(b, E, 0, 6.1, 0, 1.7);
    fence(
      b,
      [
        [84, -36],
        [84, 10.4],
      ],
      'concrete',
      2.8,
    );
    fence(
      b,
      [
        [84, 17.8],
        [84, 91],
      ],
      'concrete',
      2.8,
    );
    // Die Tafel am Tor bleibt Wegweiser; das letzte Plakat haengt auf der Strassenbahnseite des Zauns
    const eb = board(b, 80.6, 20.8, -Math.PI / 2 - 0.4, 'ПРИКАЗЫ', 2.2);
    b.sign(eb, 'ВОРОТА 1 →', 'arrow', 0, 1.5, 0.03, 1.6, 0.46);
    const lb = board(b, ...D(26, 11.6), S + Math.PI, 'РАБОЧИЙ', 2.2);
    b.poster(9, lb, 0, 1.5, 0.01, 0, 'Tafel an der Straßenbahn');
    // Glocke am Eingang der Giesserei, Stempeluhr an der Verwaltung, zweite Glocke am Klub
    worksBell(b, H.R.sub(-5.4, 0, 0.02), [H.R.px(-5.4, 2), H.R.pz(-5.4, 2)], [34, 40]);
    timeClock(b, Ad.F.sub(3.2, 0, 0.03), [Ad.F.px(1, 2.4), Ad.F.pz(1, 2.4)], [62, 16]);
    // Zwei lose Bleche: an das erste stoesst jemand zum Einstieg, das zweite kann man vor dem zweiten Plakat selbst schlagen
    looseSheet(b, -59.6, 48.4, 0.72, [-58.4, 49.8], [-46, 52]);
    looseSheet(b, -40.4, 14.2, -0.6, [-41, 15.4], [-34, 20]);
    worksBell(b, DK.F.sub(-6.4, 0, 0.03), [DK.F.px(-6.4, 2.4), DK.F.pz(-6.4, 2.4)], [D(-4, 14)[0], D(-4, 14)[1]]);
    b.label('ВОРОТА 1', 78, 10, 10);
    fence(
      b,
      [
        [84, -36],
        [91, -36],
      ],
      'concrete',
      2.8,
    );
    truck(b, 50, 26, 0.5, [0.24, 0.28, 0.3]);
    truck(b, 54, 52, 2.6);
    crates(b, b.frame(44, 30, 0.5), 0, 0);
    crates(b, b.frame(20, 48, 0.2), 0, 0);
    garages(b, -44, 66, Math.PI + 0.1, 5);
    garages(b, 60, 80, 0, 4);
    mosaicWall(b, 56, 4, -0.2, 'steel', 6, 3.2);
    roofSlogan(b, b.frame(26, 70, Math.PI).sub(0, 0, 10), 10.8, 24, 'УРАЛ КУЁТ ПОБЕДУ');
    phoneBooth(b, f0(-40, 13, S), 0, 0);
    car(b, ...D(-50, 8.6), S, [0.2, 0.26, 0.34], true);
    car(b, ...D(16, -5), S, [0.5, 0.42, 0.3]);
    for (const [u, v] of [
      [-30, 26],
      [-14, 38],
      [16, 38],
      [26, 46],
      [-40, 44],
      [-84, 40],
      [10, 74],
      [-20, 70],
    ]) {
      const q = D(u, v);
      tree(b, q[0], q[1], 7, b.r() < 0.6);
    }
    for (const u of [-8, 8]) {
      const q = D(u, 27.4);
      bench(b, q[0], q[1], S);
    }
    trash(b, f0(-18, 13), 0, 0);
    utility(b, f0(44, 48, S), 0, 0);
    planBanner(b, W.F, 8, 6.6, 0.05, 11, 1.5, 'ПЯТИЛЕТКЕ КАЧЕСТВА|РАБОЧУЮ ГАРАНТИЮ');
    b.locker(f0(20.5, 12.4, S), 0, 0, 0);
    b.locker(b.frame(38, 57.8, Math.PI), 0, 0, 0);
    lampRow(b, D(-108, 0), D(-4, 0), 4, 8.8, { int: 30 });
    lampRow(b, D(14, 0), D(110, 0), 4, 8.8, { int: 30 });
    lampRow(b, D(-100, 0), D(100, 0), 5, -8.8, { int: 26 }, [2]);
    lamps(
      b,
      [
        [...D(-34, 40), 0],
        [...D(2, 60), 1],
        [...D(36, 52), 2],
        [...D(-60, 44), 3],
      ] as [number, number, number][],
      { kind: 2 },
    );
    lamps(
      b,
      [
        [44, 44, 2],
        [66, 26, -1.2],
        [36, 58.3, 0],
        [74, 2, -1.4],
        [62, -30, 0.8],
        [8, 50, 0.6],
      ],
      { kind: 0, color: SODA, int: 34 },
    );
    perimeter(
      b,
      [
        [-91, 6],
        [-91, 91],
        [91, 91],
      ],
      'concrete',
      2.8,
    );
    perimeter(
      b,
      [
        [91, -80],
        [91, -91],
        [-3.45, -91],
      ],
      'concrete',
      2.8,
    );
    perimeter(
      b,
      [
        [-26, -91],
        [-60.6, -91],
      ],
      'concrete',
      2.8,
    );
    perimeter(
      b,
      [
        [91, -36],
        [91, -80],
      ],
      'concrete',
      2.8,
    );
    perimeter(
      b,
      [
        [-91, -60.6],
        [-91, -2],
      ],
      'concrete',
      2.8,
    );
    closedRoad(b, -89, 1.8, Math.PI / 2, 7);
    closedRoad(b, -22, -89, 0, 7);
    closedRoad(b, 86.6, -86.6, Q + Math.PI, 15);
    closedRoad(b, -85, 85, S, 15);
    chimney(b, 104, 60, 74, 3);
    chimney(b, 112, 40, 84, 3.2);
    for (const [x, z, y, w, h] of [
      [-124, 40, 1.57, 60, 18],
      [-60, -124, 0, 60, 18],
      [40, -124, 0, 70, 27],
      [126, -30, 1.57, 70, 20],
      [20, 128, 0, 80, 16],
    ] as const)
      farBlock(b, x, z, y, w, h, 14, 0.14, [0.3, 0.28, 0.28]);
    quarter(b);
    works(b);
    b.batteries.push({ x: 48, y: 0.4, z: 78 }, { x: D(74, 50)[0], y: 0.4, z: D(74, 50)[1] }, { x: 44, y: 0.4, z: 8 });
    b.patrol = [D(-60, 6), D(0, 14), D(50, 8), D(0, 36), D(-40, 40), D(34, 36), [40, 40], [62, 22], [34, 62], [68, -4], [60, 46]].map(
      ([x, z]) => at(b, x, z),
    );
    b.watch = [
      D(-26, 6),
      D(12, 12),
      D(74, 8),
      D(-20, 34),
      D(20, 32),
      D(-46, 30),
      [30, 34],
      [52, 40],
      [70, 10],
      [50, 14],
      [40, 54],
      [12, 52],
      D(-84, 8),
    ].map(([x, z]) => at(b, x, z));
  },
};
