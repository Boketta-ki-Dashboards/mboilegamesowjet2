import type { LevelDef } from '../types';
import { at } from '../types';
import { block, hall } from '../../world/kit-building';
import { DADO, notice, radiator, railing } from '../../world/kit-interior';
import {
  bench,
  car,
  fence,
  kiosk,
  loudspeaker,
  outdoorStairs,
  phoneBooth,
  rails,
  sodaMachine,
  trash,
  AMBER,
  COOL,
  WHITEL,
} from '../../world/kit-props';
import { leafTree, pillar } from '../../world/kit-south';
import { baseLight } from '../../world/kit-light';
import { coats, desk, exitGate, farBlock, lampRow, lamps, perimeter, stock, water } from '../common';
import { smooth } from '../../engine/math';
import type { RGB } from '../../world/materials';
import { Kyiv } from './mission';
import { night } from './night';

/** Unterfuehrung bei x = -36: Rampe im Sueden und Norden, dazwischen 2,7 m tief unter den Gleisen. */
const TUN = { x: -36, w: 2.6, h: 2.7 };
/** Stufen zur Insel: das Gelaende liegt darunter, sonst ragt die Boeschung durch die Treppe. */
const STEP = { x0: -33.35, x1: -28.05, z0: -16.1, z1: -13.1 };
const base = (x: number, z: number): number => {
  if (x > TUN.x && x < STEP.x1 + 0.2 && z > STEP.z0 - 0.2 && z < STEP.z1 + 0.2)
    return -TUN.h + (Math.max(0, x - STEP.x0) / (STEP.x1 - STEP.x0)) * (TUN.h + 0.02) - 0.3;
  const m = smooth(TUN.w + 1.1, TUN.w, Math.abs(x - TUN.x));
  if (m <= 0) return -2.4 * smooth(-38.5, -40.5, z);
  const d = smooth(19, 8.5, z) * smooth(-32.5, -22, z);
  return -TUN.h * d * m - 2.4 * smooth(-38.5, -40.5, z);
};
const CHEST: RGB = [0.12, 0.17, 0.08];
export const level: LevelDef = {
  num: 13,
  id: 'l13',
  slug: '13-kyiv',
  date: '4. September 1976, 01:28',
  seed: 1976131,
  city: { de: 'Kiew', en: 'Kyiv', ru: 'Киев' },
  title: { de: 'Der falsche Bahnsteig', en: 'The Wrong Platform', ru: 'Не та платформа' },
  mechanicText: {
    de: 'Eine Fahrkarte, vier Gleise, zwei Lügen.',
    en: 'One ticket, four tracks, two lies.',
    ru: 'Один билет, четыре пути, две лжи.',
  },
  intro: {
    de: 'Die Bahnhofsuhr sprang zurück. Der Zug nicht.',
    en: 'The station clock jumped back. The train did not.',
    ru: 'Вокзальные часы прыгнули назад. Поезд — нет.',
  },
  outro: {
    de: 'Im Spiegel des letzten Wagens stand der Kontrolleur. Er sah auf die Uhr.',
    en: 'In the mirror of the last carriage stood the inspector. He was looking at the clock.',
    ru: 'В зеркале последнего вагона стоял контролёр. Он смотрел на часы.',
  },
  exitText: {
    de: 'Zum letzten Zug am Ostende der Insel!',
    en: 'To the last train at the island’s east end!',
    ru: 'К последнему поезду на восточном конце!',
  },
  env: {
    fog: [0.042, 0.058, 0.098],
    fogDensity: 0.0165,
    skyTop: [0.01, 0.018, 0.05],
    skyLow: [0.06, 0.082, 0.14],
    hemiSky: [0.36, 0.44, 0.64],
    hemiGround: [0.18, 0.18, 0.2],
    hemi: 0.54,
    moon: [0.6, 0.7, 0.95],
    moonInt: 0.3,
    moonDir: [0.3, 0.7, 0.5],
    weather: 'rain',
    precip: 0.45,
    wind: [0.6, 0.3],
    wet: 1,
    snowCover: 0,
    groundTex: 'gravel_floor',
    roadTex: 'asphalt_02',
    paveTex: 'concrete_pavers',
    pathTex: 'concrete_pavers',
    sat: 0.96,
    tint: [0.96, 0.99, 1.08],
    gain: 1.12,
    ambience: 'amb_rain',
    amb2: 'amb_city',
    echo: 0.5,
    vis: 32,
  },
  civil: 0.5,
  terrain: { half: 62, base, drift: 0.03, berm: 0, ground: 'gravel', pathSurf: 'stone', roadSurf: 'wet' },
  night,
  mission: (h, n, v, s) => new Kyiv(h, n, v, s),
  build(b) {
    b.path('road', 8, [-60, 46], [60, 46]);
    b.path('pave', 5, [-50, 37], [50, 37]);
    b.plaza('pave', [-24, 24], [24, 24], [24, 35], [-24, 35]);
    b.plaza('pave', [-30, 0.4], [44, 0.4], [44, 8.6], [-30, 8.6]);
    b.plaza('pave', [-28, -19], [48, -19], [48, -9.6], [-28, -9.6]);
    b.path('pave', 4.4, [-36, 36], [-36, 18]);
    b.path('pave', 3, [-36, -31], [-34, -33.6], [44, -33.6], [46, -14]);
    // ------------------------------------------------ Empfangsgebaeude
    const S = hall(b, 0, 16, 0, {
      w: 44,
      d: 15,
      h: 7.6,
      mat: 'plasterY',
      tint: [0.86, 0.9, 0.78],
      frame: [0.76, 0.76, 0.7],
      plinthMat: 'granite',
      name: 'Вокзал',
      kind: 'culture',
      label: 'ВОКЗАЛ',
      lit: 0.5,
      front: [
        ...[-18.4, -14.2, 14.2, 18.4].map((x) => ({ x, y: 1.1, w: 2, h: 3.2, k: 'tall' as const, lit: x < 0 })),
        ...[-8.4, -4.8, 4.8, 8.4].map((x) => ({ x, y: 1.0, w: 2.2, h: 4.8, k: 'tall' as const, lit: true })),
        { x: 0, y: 0.08, w: 2.6, h: 2.5, k: 'hole' },
      ],
      back: [
        ...[-8.4, -5, 5, 8.4].map((x) => ({ x, y: 1.0, w: 2.2, h: 4.8, k: 'tall' as const, lit: true })),
        { x: 0, y: 0.08, w: 4.4, h: 2.7, k: 'hole' },
        { x: -17, y: 0.08, w: 2.2, h: 2.4, k: 'hole' },
        { x: 14, y: 1.1, w: 1.6, h: 1.8, k: 'win3' },
      ],
      left: [{ x: 0, y: 1.1, w: 1.8, h: 2.8, k: 'tall' }],
      right: [{ x: 0, y: 1.1, w: 1.8, h: 2.8, k: 'tall' }],
      plan: { int: 1.5, light: [1, 0.84, 0.6] },
      rooms: [
        { x0: -11.6, x1: 11.6, z0: -7.1, z1: 7.1, h: 5.8, floor: 'terr', wall: 'tileW', dado: DADO.none, tint: [0.8, 0.88, 0.84] },
        { x0: -21.6, x1: -12, z0: -0.4, z1: 7.1, h: 3.1, floor: 'lino', dado: DADO.blue },
        { x0: 12, x1: 21.6, z0: -7.1, z1: 7.1, h: 3.4, floor: 'concF', dado: DADO.green },
      ],
      gaps: [
        { x0: -1.3, x1: 1.3, z0: 7.1, z1: 7.5, h: 2.4, door: 'glass', double: true },
        { x0: -2.2, x1: 2.2, z0: -7.5, z1: -7.1, h: 2.7 },
        { x0: -12, x1: -11.6, z0: 3, z1: 4.1, h: 2.2, door: 'wood' },
        { x0: 11.6, x1: 12, z0: -2.4, z1: -0.6, h: 2.4 },
        { x0: 16.9, x1: 19.1, z0: -7.5, z1: -7.1, h: 2.4 },
      ],
    });
    b.sign(S.F, 'КИЇВ', 'neon', 0, 6.7, 0.08, 5, 1.1);
    b.sign(S.B, 'КИЇВ · КИЕВ', 'neon', 0, 6.5, 0.08, 7, 0.9);
    b.lamp(S.F, 0, 3.3, 1.6, AMBER, 14, 13);
    b.within(S.zone, () => {
      const g = S.f;
      for (const x of [-7, 7]) for (const z of [-3, 3]) pillar(b, g, x, z, 5.9, 0.34, 'marble', [0.78, 0.8, 0.74]);
      // Tafel an der Westwand der Halle, Uhr ueber dem Ausgang zu den Gleisen
      const w = g.sub(-11.56, 0, -2.6, Math.PI / 2);
      b.use('flap', w, 0, 1.55, 0.06, 0);
      b.sign(w, 'ВІДПРАВЛЕННЯ · ОТПРАВЛЕНИЕ', 'plate', 0, 4.42, 0.05, 3.6, 0.3);
      b.box(w, 'metal', 0, 1.0, 0.24, 1.4, 0.08, 0.4, { tint: [0.4, 0.42, 0.42] });
      b.lamp(w, 0, 3.6, 2.2, COOL, 7, 9);
      const c = g.sub(0, 0, -7.06);
      b.device('use', c, 0, 4.15, 0.07, 0);
      b.devices[b.devices.length - 1].name = 'clock';
      b.sign(c, 'ДО ПОЇЗДІВ · К ПОЕЗДАМ', 'dark', 0, 3.0, 0.05, 3.4, 0.34);
      // Schalterfront: drei Fenster zum Schalterraum
      for (const [i, z] of [
        [1, 0.9],
        [2, 5.6],
      ] as const) {
        const q = g.sub(-11.57, 0, z, Math.PI / 2);
        b.box(q, 'woodD', 0, 1.75, 0.02, 1.2, 1.3, 0.05, { tint: [0.6, 0.42, 0.28] });
        b.box(q, 'winLit', 0, 1.75, 0.05, 1, 1.05, 0.02, { uv: 8, tint: [0.9, 0.7, 0.42], skip: 'tblrk' });
        b.box(q, 'marble', 0, 1.08, 0.18, 1.3, 0.05, 0.34, { tint: [0.7, 0.7, 0.66] });
        b.sign(q, `КАСА ${i}`, 'shop', 0, 2.6, 0.05, 1.1, 0.26);
      }
      for (const [x, z, r] of [
        [-3.6, 1.2, 0],
        [3.6, 1.2, 0],
        [-3.6, 4.4, Math.PI],
        [3.6, 4.4, Math.PI],
        [7.4, -5.4, -0.6],
      ] as const)
        b.prop('painted_wooden_bench', g, x, 0.12, z, r, { s: 1.25, box: [1.7, 0.6, 0.9] });
      b.box(g, 'leather', 14.2, 0.26, -5.6, 0.66, 0.26, 0.42, { ry: 0.2, tint: [0.36, 0.22, 0.14] });
      b.box(g, 'leather', 14.2, 0.51, -5.6, 0.56, 0.24, 0.36, { ry: -0.1, tint: [0.2, 0.22, 0.2] });
      b.use('ticket', g, 14.2, 0.7, -5.6, 0);
      for (const [x, z, s] of [
        [-4.6, 5.2, 0],
        [4.8, 5.3, 1],
        [9.8, 5.8, 2],
      ] as const)
        for (let k = 0; k <= s; k++)
          b.box(g, 'leather', x, 0.24 + k * 0.26, z, 0.62 - k * 0.08, 0.24, 0.34, {
            ry: k * 0.3 + x,
            tint: k % 2 ? [0.36, 0.22, 0.14] : [0.24, 0.2, 0.18],
          });
      b.locker(g, 11.25, 0.12, 4.6, -Math.PI / 2);
      sodaMachine(b, g.sub(-10.9, 0.12, -6.2, Math.PI / 2), 0, 0);
      // Schalterraum mit dem handgeschriebenen Dienstplan
      desk(b, g, -14, 0.12, 5.6, Math.PI, true);
      desk(b, g, -18, 0.12, 5.6, Math.PI);
      b.box(g, 'woodD', -21.56, 1.7, 2.6, 0.05, 1.3, 1.6, { tint: [0.5, 0.36, 0.26] });
      for (let i = 0; i < 7; i++) b.box(g, 'flat', -21.52, 2.2 - i * 0.16, 2.6, 0.01, 0.012, 1.2, { tint: [0.2, 0.2, 0.3] });
      b.box(g, 'flat', -21.53, 1.7, 2.6, 0.012, 1.15, 1.4, { tint: [0.82, 0.78, 0.64] });
      b.use('roster', g, -21.5, 1.65, 2.6, Math.PI / 2);
      baseLight(b, g.sub(-21.4, 0, 2.6, Math.PI / 2), 0, 2.6, 0.3, [1, 0.8, 0.5], 4, 6);
      coats(b, g, -16.6, 0.12, -0.36, 0, 4);
      b.locker(g, -12.36, 0.12, 6.2, -Math.PI / 2);
      radiator(b, g, -17, 0.12, 7.06, Math.PI);
      // Gepaeck: Regale, Waage, Karren; die Rampe fuehrt ans Gleis
      for (let i = 0; i < 3; i++) stock(b, g, 14 + i * 2.6, 6.4, 0);
      b.prop('hand_truck', g, 14.4, 0.12, 0.4, 0.8, { s: 1, box: [0.6, 0.6, 1.1] });
      for (let i = 0; i < 9; i++)
        b.box(g, 'leather', 20.4 + (i % 3) * 0.06, 0.26 + Math.floor(i / 3) * 0.27, -4 + (i % 3) * 0.8, 0.7, 0.25, 0.5, {
          ry: i,
          tint: i % 2 ? [0.34, 0.2, 0.13] : [0.2, 0.22, 0.2],
        });
      b.solid(g, 20.6, -3.2, 0.9, 2.6, 0, 1, { see: true });
      b.locker(g, 21.25, 0.12, 3.4, -Math.PI / 2);
      notice(b, g, 12.03, 1.7, 3.4, Math.PI / 2, 1.5, 1, 'БАГАЖ');
    });
    // Hallensperre: zwei Gelaender lassen einen schmalen Durchgang
    for (const s of [-1, 1]) {
      const f = b.frame(s * 3.2, 8.2, 0);
      railing(
        b,
        f,
        [
          [-1.6, 0, 0],
          [1.6, 0, 0],
        ],
        1.0,
        0.4,
        false,
      );
      b.solid(f, 0, 0, 3.4, 0.14, 0, 1.1, { see: true });
    }
    // ------------------------------------------------ Bahnsteige und Gleise
    for (const z of [-2.6, -7.2, -21.6, -26.2])
      rails(b, [
        [-62, z],
        [62, z],
      ]);
    for (const [x0, x1, z] of [
      [-29, 43, 0.2],
      [-27, 48, -9.4],
      [-27, 48, -19.2],
    ] as const)
      b.box(b.frame((x0 + x1) / 2, z, 0), 'concrete', 0, 0.04, 0, x1 - x0, 0.1, 0.34, { tint: [0.86, 0.84, 0.76] });
    rails(b, [
      [62, -7.2],
      [80, -7.2],
      [100, -8.6],
      [124, -14],
    ]);
    // Zaeune zwischen den Gleisen: hinueber geht es nur durch die Unterfuehrung oder ueber den Gepaeckuebergang
    for (const [x0, x1] of [
      [-31, 25.4],
      [34.6, 48],
    ] as const)
      fence(
        b,
        [
          [x0, -4.9],
          [x1, -4.9],
        ],
        'mesh',
        1.7,
      );
    fence(
      b,
      [
        [-31, -23.9],
        [48, -23.9],
      ],
      'mesh',
      1.7,
    );
    fence(
      b,
      [
        [-31, 9.4],
        [-31, -12.6],
      ],
      'mesh',
      1.8,
    );
    fence(
      b,
      [
        [-31, -16.6],
        [-31, -29.6],
      ],
      'mesh',
      1.8,
    );
    for (let i = 0; i < 7; i++) b.box(b.frame(30, -0.6 - i * 1.4, 0), 'woodG', 0, 0.09, 0, 8, 0.1, 1.2, { tint: [0.4, 0.34, 0.28] });
    const G = b.frame(30, 3.4, 0);
    for (const s of [-1, 1]) {
      b.box(G, 'enamel', s * 4.3, 0.6, 0, 0.16, 1.2, 0.16, { tint: s > 0 ? [0.8, 0.8, 0.74] : [0.7, 0.14, 0.1] });
      b.solid(G, s * 4.3, 0, 0.2, 0.2, 0, 1.2, { see: true });
    }
    b.sign(b.frame(25.2, 3.6, 0), 'БАГАЖ · ПЕРЕХОД', 'plate', 0, 2.0, 0, 1.6, 0.26);
    b.box(b.frame(25.2, 3.56, 0), 'metal', 0, 1, 0, 0.06, 2, 0.06, { tint: [0.4, 0.42, 0.42] });
    // Bahnsteigdaecher auf Gussstuetzen
    for (const [z, x0, x1] of [
      [4.6, -24, 20],
      [-14.3, -20, 40],
    ] as const) {
      const f = b.frame((x0 + x1) / 2, z, 0),
        w = x1 - x0;
      for (let x = -w / 2 + 2; x <= w / 2 - 1; x += 8) {
        b.lathe(
          f,
          'mgreen',
          x,
          0,
          [
            [0.2, 0],
            [0.12, 0.4],
            [0.09, 2.6],
            [0.16, 3.2],
          ],
          10,
          [0.36, 0.44, 0.38],
        );
        b.solid(f, x, 0, 0.28, 0.28, 0, 3.3);
        for (const s of [-1, 1])
          b.tube(
            f,
            'mgreen',
            [
              [x, 2.6, 0],
              [x, 3.1, s * 1.0],
              [x, 3.35, s * 2.4],
            ],
            0.05,
            5,
            [0.36, 0.44, 0.38],
          );
      }
      for (const s of [-1, 1])
        b.quad(
          f,
          'corr',
          [-w / 2, 3.35, s < 0 ? 0 : 2.9],
          [w / 2, 3.35, s < 0 ? 0 : 2.9],
          [w / 2, s < 0 ? 3.7 : 3.35, s < 0 ? -2.9 : 0],
          [-w / 2, s < 0 ? 3.7 : 3.35, s < 0 ? -2.9 : 0],
          { tint: [0.4, 0.42, 0.42] },
        );
      b.box(f, 'sheet', 0, 3.42, 0, w, 0.08, 5.8, { tint: [0.42, 0.44, 0.44] });
      b.roofMask(f, 0, 0, w, 5.8, 3.3);
      for (let x = -w / 2 + 6; x < w / 2; x += 8) {
        b.box(f, 'glow', x, 3.3, 0, 1.2, 0.06, 0.16, { tint: [0.86, 0.95, 1] });
        b.lamp(f, x, 3.1, 0, COOL, 13, 11);
      }
    }
    for (const [x, z, y] of [
      [-14, 5.4, Math.PI],
      [12, 5.4, Math.PI],
      [-6, -13.2, 0],
      [22, -13.2, 0],
      [-22, -15.6, Math.PI],
    ] as const)
      bench(b, x, z, y);
    // Stempelsaeulen an vier Gleisen; 2 und 3 stehen auf der Insel
    for (const [i, x, z, y] of [
      [1, 8, 1.4, Math.PI],
      [2, -10, -10.6, Math.PI],
      [3, 10, -18, 0],
      [4, 14, -31.6, Math.PI],
    ] as const) {
      const f = b.frame(x, z, 0);
      b.box(f, 'metal', 0, 0.55, 0, 0.16, 1.1, 0.16, { tint: [0.36, 0.4, 0.42] });
      b.box(f, 'mpaint', 0, 1.25, 0, 0.34, 0.42, 0.24, { tint: [0.7, 0.2, 0.14] });
      b.sign(f, String(i), 'plate', 0, 1.98, 0.14, 0.56, 0.56, 0);
      b.sign(f, String(i), 'plate', 0, 1.98, -0.14, 0.56, 0.56, Math.PI);
      b.box(f, 'metal', 0, 1.7, 0, 0.06, 0.5, 0.06, { tint: [0.36, 0.4, 0.42] });
      b.box(f, 'enamel', 0, 1.98, 0, 0.62, 0.62, 0.24, { tint: [0.1, 0.16, 0.3] });
      b.solid(f, 0, 0, 0.36, 0.28, 0, 1.5, { see: true });
      b.use('stamp' + i, f, 0, 1.28, y ? -0.15 : 0.15, y);
      baseLight(b, f, 0, 2.5, 0, [1, 0.8, 0.5], 5, 6);
    }
    // Abgestellte Waggons: Deckung zwischen den Gleisen
    for (const [x, z, t] of [
      [-14, -26.2, [0.3, 0.18, 0.14]],
      [2, -26.2, [0.2, 0.26, 0.22]],
      [30, -26.2, [0.32, 0.2, 0.14]],
      [-40, -2.6, [0.2, 0.28, 0.24]],
    ] as [number, number, RGB][]) {
      const f = b.frame(x, z, 0);
      b.box(f, 'corr', 0, 2.1, 0, 12, 2.6, 2.8, { tint: t });
      b.box(f, 'metal', 0, 0.7, 0, 12.4, 0.2, 2.6, { tint: [0.14, 0.14, 0.15] });
      b.box(f, 'corr', 0, 3.5, 0, 12.3, 0.16, 3, { tint: [0.3, 0.3, 0.3] });
      for (const q of [-4.6, -3, 3, 4.6])
        for (const s of [-1, 1]) b.cyl(f.sub(q, 0.46, s * 0.76, 0), 'metal', 0, 0, 0, 0.45, 0.45, 0.12, 14, [0.2, 0.2, 0.2]);
      b.box(f, 'woodG', 0, 2.0, 1.42, 2.2, 2.2, 0.08, { tint: [t[0] * 1.3, t[1] * 1.3, t[2] * 1.3] });
      b.solid(f, 0, 0, 12, 2.8, 0, 3.6);
    }
    // ------------------------------------------------ Unterfuehrung
    const U = b.frame(TUN.x, 0, 0, 0);
    for (const s of [-1, 1]) {
      const wallAt = (z0: number, z1: number): void => {
        const f = b.frame(TUN.x + s * (TUN.w + 0.75), (z0 + z1) / 2, 0, 0);
        b.box(f, 'tileW', 0, -1.35, 0, 1.5, 2.9, z1 - z0, { tint: [0.74, 0.8, 0.8] });
        b.box(f, 'granite', 0, 0.14, 0, 1.6, 0.12, z1 - z0, { tint: [0.6, 0.6, 0.6] });
        b.solid(f, 0, 0, 1.5, z1 - z0, -3, 0.2);
        b.solid(f, s * 0.1, 0, 0.2, z1 - z0, 0, 1.15, { see: true });
        if (z0 > -1 || z1 < -27)
          railing(
            b,
            f,
            [
              [0, 0.2, -(z1 - z0) / 2],
              [0, 0.2, (z1 - z0) / 2],
            ],
            0.95,
            0.5,
            false,
          );
      };
      wallAt(-0.4, 19);
      if (s < 0) wallAt(-32, -0.4);
      else {
        wallAt(-13.2, -0.4);
        wallAt(-32, -16.0);
      }
    }
    b.box(U, 'concrete', 0, -0.17, -14, 8.6, 0.34, 27.6, { tint: [0.56, 0.56, 0.54] });
    b.solid(U, 0, -14, 5.4, 27.6, -0.34, 0.6);
    b.box(U, 'tileW', 0, 0.35, -0.3, 8.6, 0.9, 0.3, { tint: [0.6, 0.7, 0.72] });
    b.sign(U, 'ПЕРЕХІД · ПЕРЕХОД', 'dark', 0, 0.36, -0.13, 4, 0.5);
    b.roofMask(U, 0, -14, 8.6, 27.6, -0.4);
    for (const z of [-3, -10, -20, -26]) {
      b.box(U, 'glow', 0, -0.38, z, 1.1, 0.05, 0.18, { tint: [0.9, 1, 0.86] });
      b.lamp(U, 0, -0.6, z, [0.86, 1, 0.8], 9, 9, z === -20 ? { group: 'flick' } : {});
    }
    // Wangen links und rechts der Stufen
    for (const z of [STEP.z0 - 0.35, STEP.z1 + 0.35]) {
      b.box(b.frame(-30.2, z, 0, 0), 'granite', 0, -1.2, 0, 5.2, 2.6, 0.7, { tint: [0.6, 0.6, 0.6] });
      b.solid(b.frame(-30.2, z, 0, 0), 0, 0, 5.2, 0.7, -3, 0.12);
      b.solid(b.frame(-30.2, z, 0, 0), 0, 0, 5.2, 0.12, 0, 1.0, { see: true });
    }
    outdoorStairs(b, -30.7, -14.6, -Math.PI / 2, 2.6, 5.3, -TUN.h, 0.02, 'granite', 'stone');
    b.locker(b.frame(-38.2, -11, Math.PI / 2, -TUN.h), 0, 0, 0);
    b.sign(b.frame(-31.4, 20.6, 0.2), 'НА ПЕРОНИ ↓', 'arrow', 0, 1.9, 0, 1.7, 0.4);
    // ------------------------------------------------ Vorplatz und Kastanienallee
    for (let i = 0; i < 9; i++) leafTree(b, -48 + i * 12, 40.8, 7.4 + b.r() * 1.4, CHEST);
    for (let i = 0; i < 6; i++) leafTree(b, -30 + i * 12, 52.4, 7.6 + b.r(), CHEST);
    kiosk(b, 28, 31, Math.PI, 'ГАЗЕТИ', [0.36, 0.44, 0.56]);
    kiosk(b, -14, 33, Math.PI, 'КАВА · КОФЕ', [0.5, 0.36, 0.26]);
    phoneBooth(b, b.frame(20, 26.4, 0), 0, 0);
    phoneBooth(b, b.frame(21.6, 26.4, 0), 0, 0);
    car(b, 10, 43.6, 0.02, [0.5, 0.48, 0.36]);
    car(b, -20, 48.4, Math.PI, [0.2, 0.24, 0.3], true);
    for (const [x, z, y] of [
      [-8, 34, 0],
      [6, 34, 0],
      [40, 34, 0],
    ] as const)
      bench(b, x, z, y);
    trash(b, b.frame(3.8, 24.6, 0), 0, 0);
    b.locker(b.frame(27, 13, Math.PI / 2), 0, 0, 0);
    b.locker(b.frame(-27, 24.4, 0), 0, 0, 0);
    b.locker(b.frame(44, -17.6, 0), 0, 0, 0);
    b.locker(b.frame(-10, -30.6, Math.PI), 0, 0, 0);
    loudspeaker(b, -8, 6.6, 0);
    loudspeaker(b, 16, -12.4, 0);
    loudspeaker(b, 14, 34.4, 0);
    // Seitliche Abschluesse des Gebaeudes: vorn und hinten bleiben getrennt
    fence(
      b,
      [
        [-22, 12],
        [-32.4, 12],
      ],
      'iron',
      2.1,
    );
    fence(
      b,
      [
        [22, 12],
        [50, 12],
      ],
      'iron',
      2.1,
    );
    b.sign(b.frame(36, 11.9, 0), 'СЛУЖБОВИЙ ВХІД', 'plate', 0, 1.6, 0.06, 1.7, 0.26);
    block(b, -44, 60, Math.PI, { len: 26, d: 10, style: 'stalin', floors: 4, tint: [0.92, 0.84, 0.66], lit: 0.22, entries: [] });
    block(b, 6, 60.6, Math.PI, { len: 34, d: 10, style: 'stalin', floors: 5, tint: [0.84, 0.86, 0.76], lit: 0.2, entries: [] });
    block(b, 48, 60, Math.PI, { len: 22, d: 10, style: 'stalin', floors: 4, tint: [0.94, 0.8, 0.62], lit: 0.24, entries: [] });
    // Fluss im Norden, dahinter die Hoehen
    water(b, -190, 190, -190, -41, -1.5);
    for (let x = -58; x < 60; x += 6.2) b.box(b.frame(x, -38.4, 0, 0), 'granite', 0, -0.8, 0, 6.1, 1.9, 1.2, { tint: [0.6, 0.6, 0.6] });
    fence(
      b,
      [
        [-50, -37.2],
        [50, -37.2],
      ],
      'iron',
      1.1,
    );
    lampRow(b, [-46, 41], [50, 41], 6, 2.2, { kind: 1, h: 4.6, int: 24, color: WHITEL, range: 15 });
    lamps(
      b,
      [
        [-32.2, 27, -Math.PI / 2],
        [-24, -32, 0],
        [0, -32, 0],
        [24, -32, 0],
        [42, -31, 0],
        [38, 6.8, 0],
      ],
      { kind: 2, int: 18, range: 13 },
    );
    exitGate(b, 50, -11.6, -Math.PI / 2, { title: 'ДО ОСТАННЬОГО ПОЇЗДА', mat: 'brickW', tint: [0.8, 0.82, 0.76], w: 4.6, h: 3.8 });
    perimeter(
      b,
      [
        [50, -8.25],
        [50, 56],
      ],
      'concrete',
      2.6,
    );
    perimeter(
      b,
      [
        [50, -14.95],
        [50, -38],
      ],
      'concrete',
      2.6,
    );
    perimeter(
      b,
      [
        [-50, 56],
        [-50, -38],
      ],
      'concrete',
      2.6,
    );
    b.solid(b.frame(0, 55.2, 0), 0, 0, 100, 0.6, -1, 3, { see: true });
    for (const [x, z, y, w, h] of [
      [-50, -92, 0, 60, 24],
      [30, -96, 0.05, 70, 30],
      [92, 40, 1.57, 50, 24],
      [-92, 20, 1.57, 60, 22],
    ] as const)
      farBlock(b, x, z, y, w, h, 12, 0.16, [0.34, 0.36, 0.42]);
    b.spawn = { x: -42, y: 0.3, z: 38, yaw: -Math.PI / 2 };
    b.landmarks.push({ x: 0, z: 16, name: 'ВОКЗАЛ' });
    b.label('ОСТРІВНА ПЛАТФОРМА', 10, -14.3, 9);
    b.label('ТОННЕЛЬ', -36, -8, 9);
    b.batteries.push({ x: 40, y: 0.3, z: 5 }, { x: -36, y: -2.4, z: -4 }, { x: 36, y: 0.3, z: -34 });
    b.patrol = [
      at(b, 0, 5),
      at(b, 16, 5),
      at(b, 30, 2),
      at(b, 30, -13),
      at(b, 10, -14),
      at(b, -14, -14),
      at(b, -24, -14),
      at(b, -20, 5),
      at(b, 0, 27),
      at(b, 0, 16, 0.12),
      at(b, 17, 14, 0.12),
      at(b, 40, -14),
    ];
    b.watch = [
      at(b, -8, 4),
      at(b, 22, 6),
      at(b, 34, -12),
      at(b, 0, -12.4),
      at(b, -20, -12),
      at(b, 6, 20, 0.12),
      at(b, -30, 34),
      at(b, 24, 28),
      at(b, 0, -34),
      at(b, 40, -30),
    ];
  },
};
