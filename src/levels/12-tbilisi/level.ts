import type { LevelDef } from '../types';
import { at } from '../types';
import { block, hall, row } from '../../world/kit-building';
import { DADO, notice, radiator } from '../../world/kit-interior';
import { bench, car, fence, kiosk, loudspeaker, phoneBooth, sodaMachine, trash, tree, utility, AMBER, WHITEL } from '../../world/kit-props';
import { awning, carvedBalcony, cypress, leafTree, pillar, vine } from '../../world/kit-south';
import { baseLight } from '../../world/kit-light';
import { coats, desk, exitGate, farBlock, lampRow, lamps, perimeter, table, terrace } from '../common';
import { cableDrum, MOTIFS, toolBoard, workShelf } from '../../world/kit-life';
import { smooth } from '../../engine/math';
import type { Frame, WorldBuilder } from '../../world/builder';
import type { RGB } from '../../world/materials';
import { LINES, Tbilisi, type Side } from './mission';
import { night } from './night';

const H2 = 10.5,
  H1 = 5;
const base = (_x: number, z: number): number => H2 - (H2 - H1) * smooth(-15.4, -14.2, z) - H1 * smooth(16.6, 17.8, z);
const WALL: [number, number, number] = [0.72, 0.6, 0.48];
/** Georgisch oben, Russisch darunter: so standen Wegweiser in der Stadt. */
function duo(
  b: WorldBuilder,
  f: Frame,
  ka: string,
  ru: string,
  x: number,
  y: number,
  z: number,
  w: number,
  ry = 0,
  style: 'plate' | 'street' | 'shop' = 'plate',
): void {
  const h = w * 0.19;
  b.sign(f, ka, style, x, y + h * 0.52, z, w, h, ry);
  b.sign(f, ru, style, x, y - h * 0.5, z, w, h * 0.86, ry);
}
/** Bahnsteig mit Kabinenplatz: Gelaender, Signalpfosten, Hebel in der Kabine. */
function dock(b: WorldBuilder, i: number, s: Side): void {
  const [x, y, z] = LINES[i][s],
    f = b.frame(x, z, 0, y);
  b.flatten(f, 1.4, 0, 6, 6.5, 2);
  for (const [cx, cz, w, d] of [
    [-1.2, 0, 0.12, 3.2],
    [0, -1.62, 2.5, 0.12],
    [0, 1.62, 2.5, 0.12],
  ] as const) {
    b.box(f, 'metal', cx, 1.0, cz, Math.max(w, 0.06), 0.06, Math.max(d, 0.06), { tint: [0.62, 0.56, 0.2] });
    b.box(f, 'metal', cx, 0.5, cz, Math.max(w, 0.05), 0.05, Math.max(d, 0.05), { tint: [0.62, 0.56, 0.2] });
    b.solid(f, cx, cz, w, d, -0.5, 1.1, { see: true });
  }
  for (const [cx, cz] of [
    [-1.2, -1.62],
    [-1.2, 1.62],
    [1.22, -1.62],
    [1.22, 1.62],
  ] as const)
    b.box(f, 'metal', cx, 0.55, cz, 0.08, 1.1, 0.08, { tint: [0.62, 0.56, 0.2] });
  b.solid(f, 1.22, 0, 0.14, 3.1, -0.5, 1.2, { see: true, tag: `dock${i}${s}` });
  b.box(f, 'concrete', 0, 0.012, 0, 2.3, 0.02, 3.1, { tint: [0.36, 0.36, 0.36] });
  // Hebel an der Westwand der Kabine, Steuerpult draussen
  b.use(`go${i}${s}`, f, -0.9, 1.3, 0, Math.PI / 2);
  const p = f.sub(2.9, 0, -2.3, 0);
  b.box(p, 'mgreen', 0, 0.62, 0, 0.42, 1.24, 0.3, { tint: [0.5, 0.56, 0.5] });
  b.sign(p, String(i + 1), 'plate', 0, 0.8, 0.156, 0.22, 0.24);
  b.solid(p, 0, 0, 0.42, 0.3, 0, 1.3, { see: true });
  b.use(`call${i}${s}`, p, 0, 1.12, 0.17, 0);
  // Tragseilbock mit Umlenkscheibe
  const q = s === 'low' ? 1 : -1;
  for (const k of [-1, 1]) {
    b.tube(
      f,
      'mgreen',
      [
        [k * 1.7, 0, q * 2.6],
        [k * 0.5, 5.2, q * 2.2],
      ],
      0.12,
      6,
      [0.36, 0.42, 0.4],
    );
    b.solid(f, k * 1.7, q * 2.6, 0.3, 0.3, 0, 4, { see: true });
  }
  b.box(f, 'mgreen', 0, 5.2, q * 2.2, 1.5, 0.2, 0.3, { tint: [0.36, 0.42, 0.4] });
  b.cyl(f, 'metal', 0, 4.75, q * 2.0, 0.55, 0.55, 0.1, 18, [0.3, 0.3, 0.3]);
  baseLight(b, f, 1.6, 2.9, 2.4, s === 'low' ? WHITEL : [1, 0.7, 0.42], s === 'low' ? 13 : 8, 10);
}
export const level: LevelDef = {
  num: 12,
  id: 'l12',
  slug: '12-tbilisi',
  date: '21. August 1976, 00:50',
  seed: 1976121,
  city: { de: 'Tbilissi', en: 'Tbilisi', ru: 'Тбилиси' },
  title: { de: 'Die letzte Gondel', en: 'The Last Gondola', ru: 'Последняя кабина' },
  mechanicText: {
    de: 'Die Kabine fährt wirklich. Er hört, wo sie ankommt.',
    en: 'The car really runs. He hears where it arrives.',
    ru: 'Кабина действительно едет. Он слышит, куда она пришла.',
  },
  intro: {
    de: 'Nach dem Gewitter hing eine Kabine über den Höfen. Leer.',
    en: 'After the storm a cable car hung above the courtyards. Empty.',
    ru: 'После грозы над дворами висела кабина. Пустая.',
  },
  outro: {
    de: 'Oben läutete die Glocke noch einmal. Die Kabine stand längst still.',
    en: 'Up there the bell rang once more. The car had long stopped.',
    ru: 'Наверху ещё раз ударил колокол. Кабина давно стояла.',
  },
  exitText: {
    de: 'Zum Nachtwagen am Osttor der Talstation!',
    en: 'To the night car at the lower station’s east gate!',
    ru: 'К ночной машине у восточных ворот нижней станции!',
  },
  env: {
    fog: [0.078, 0.07, 0.074],
    fogDensity: 0.0165,
    skyTop: [0.024, 0.024, 0.042],
    skyLow: [0.115, 0.095, 0.092],
    hemiSky: [0.46, 0.44, 0.5],
    hemiGround: [0.26, 0.2, 0.15],
    hemi: 0.52,
    moon: [0.7, 0.72, 0.82],
    moonInt: 0.4,
    moonDir: [0.5, 0.62, 0.46],
    weather: 'mist',
    precip: 0.3,
    wind: [0.5, 0.2],
    wet: 0.95,
    snowCover: 0,
    groundTex: 'cobblestone_floor_04',
    roadTex: 'asphalt_02',
    paveTex: 'cobblestone_floor_04',
    pathTex: 'concrete_pavers',
    sat: 0.96,
    tint: [1.04, 1.0, 0.95],
    gain: 1.12,
    ambience: 'amb_city',
    echo: 0.55,
    vis: 32,
  },
  civil: 0.7,
  terrain: { half: 60, base, drift: 0.05, berm: 0, ground: 'stone', pathSurf: 'stone', roadSurf: 'wet' },
  night,
  mission: (h, n, v, s) => new Tbilisi(h, n, v, s),
  build(b) {
    b.path('road', 7, [-50, 46], [49, 46]);
    b.path('road', 7, [57.6, 66], [57.6, 34], [60, 20], [70, 4], [90, -4]);
    b.plaza('pave', [-28, 24], [14, 24], [14, 41], [-28, 41]);
    b.path('pave', 2.6, [-34, 40], [-34, 24]);
    b.path('pave', 3.2, [12, 32], [12, 24]);
    b.path('pave', 2.6, [40, 42], [40, 24]);
    b.path('pave', 3, [-40, 8], [-16, 7], [12, 11], [40, 10]);
    b.path('pave', 2.6, [-16, 6], [-16, -8]);
    b.path('pave', 2.8, [34, 10], [34, -8]);
    b.path('pave', 3, [-34, -21], [0, -23], [34, -19]);
    terrace(
      b,
      17.2,
      -56,
      56,
      0,
      H1,
      [
        { x: -34, w: 2.2 },
        { x: 12, w: 3.2 },
        { x: 40, w: 2.6 },
      ],
      'stone',
      WALL,
      true,
    );
    terrace(
      b,
      -14.8,
      -56,
      56,
      H1,
      H2,
      [
        { x: -16, w: 2.6 },
        { x: 34, w: 3 },
      ],
      'stone',
      WALL,
      true,
    );
    // ------------------------------------------------ Talstation: hell, offen, ueberdacht
    for (const i of [0, 1]) for (const s of ['low', 'up'] as Side[]) dock(b, i, s);
    const T = b.frame(-8, 36.4, 0, 0);
    for (const x of [-16, -8, 0, 8, 16]) for (const z of [-2.6, 2.6]) pillar(b, T, x, z, 4.4, 0.22, 'plaster2', [0.86, 0.8, 0.68]);
    b.box(T, 'concrete', 0, 4.55, 0, 36, 0.3, 7.6, { tint: [0.8, 0.76, 0.68] });
    b.box(T, 'plaster2', 0, 5.0, 3.7, 36, 0.8, 0.2, { tint: [0.86, 0.8, 0.68] });
    b.roofMask(T, 0, 0, 36, 7.6, 4.4);
    b.sign(T, 'საბაგირო', 'neon', -7, 5.55, 3.75, 6.4, 0.9);
    b.sign(T, 'КАНАТНАЯ ДОРОГА', 'neon', 5.4, 5.5, 3.75, 9.4, 0.7);
    duo(b, T, 'ქვედა სადგური', 'НИЖНЯЯ СТАНЦИЯ', 0, 3.6, 2.8, 2.6);
    for (const x of [-12, -4, 4, 12]) {
      b.box(T, 'enamel', x, 4.3, 0, 1.5, 0.12, 0.3, { tint: [0.8, 0.8, 0.76] });
      b.box(T, 'glow', x, 4.22, 0, 1.4, 0.05, 0.2, { tint: [1, 0.92, 0.72] });
      b.lamp(T, x, 4.0, 0, WHITEL, 17, 12);
    }
    b.mapRect('culture', T, 0, 0, 36, 7.6);
    b.label('НИЖНЯЯ СТАНЦИЯ', -8, 36.4, 10);
    // Schaltkasten an der Rueckwand des Stellwerks
    const K = hall(b, 20, 31.6, -Math.PI / 2, {
      w: 6.4,
      d: 4.6,
      h: 3.6,
      mat: 'stone',
      tint: [0.9, 0.8, 0.68],
      name: 'x',
      lit: 0.8,
      front: [
        { x: -1.6, y: 1.1, w: 1.6, h: 1.4, k: 'win3', lit: true },
        { x: 1.7, y: 0.1, w: 1, h: 2.2, k: 'door' },
      ],
    });
    const kf = K.F.sub(0.15, 0, 0.02);
    b.box(kf, 'mgreen', 0, 1.42, 0.08, 1.15, 1.1, 0.16, { tint: [0.52, 0.56, 0.5] });
    b.sign(kf, 'დენი · ТОК', 'plate', 0, 2.1, 0.17, 0.9, 0.18);
    b.sign(kf, '1', 'plate', -0.28, 1.82, 0.17, 0.2, 0.2);
    b.sign(kf, '2', 'plate', 0.28, 1.82, 0.17, 0.2, 0.2);
    b.use('line0', kf, -0.28, 1.4, 0.18, 0);
    b.use('line1', kf, 0.28, 1.4, 0.18, 0);
    baseLight(b, kf, 0, 2.7, 0.6, AMBER, 4, 8);
    kiosk(b, 29, 37, Math.PI, 'პური · ХЛЕБ', [0.62, 0.44, 0.24]);
    sodaMachine(b, b.frame(-25.6, 42.2, Math.PI), 0, 0);
    phoneBooth(b, b.frame(28, 41.4, Math.PI), 0, 0);
    for (const [x, z, y] of [
      [-20, 41.6, Math.PI],
      [-6, 41.6, Math.PI],
      [8, 41.6, Math.PI],
      [-14, 33.2, 0],
    ] as const)
      bench(b, x, z, y);
    car(b, -10, 49, 0.02, [0.34, 0.42, 0.36]);
    car(b, 30, 48.8, 0.03, [0.6, 0.55, 0.42]);
    const houses: [number, number, number, number, number, RGB, RGB][] = [
      [-36, 55, Math.PI, 26, 3, [0.92, 0.74, 0.56], [0.34, 0.46, 0.44]],
      [-4, 55.6, Math.PI, 30, 3, [0.8, 0.84, 0.78], [0.44, 0.34, 0.26]],
      [30, 55.2, Math.PI, 26, 2, [0.94, 0.82, 0.6], [0.36, 0.4, 0.52]],
      // Mittlere Hoefe
      [-1, -7, 0, 21, 2, [0.9, 0.7, 0.6], [0.34, 0.48, 0.5]],
      [-34, -7.4, 0, 21, 2, [0.86, 0.82, 0.66], [0.46, 0.34, 0.24]],
      [48, -4, -Math.PI / 2, 19, 2, [0.82, 0.76, 0.72], [0.34, 0.46, 0.42]],
      // Oberhof
      [-44, -38, 0, 19, 2, [0.8, 0.72, 0.62], [0.4, 0.42, 0.36]],
      [44, -38, 0, 22, 2, [0.76, 0.76, 0.7], [0.42, 0.34, 0.28]],
    ];
    houses.forEach(([x, z, yaw, len, floors, t, wood], i) => {
      const H = block(b, x, z, yaw, {
          len,
          d: 10,
          style: 'old',
          floors,
          tint: t,
          lit: 0.26,
          back: true,
          entries:
            i === 0 || i === 3 || i === 5
              ? [{ bay: i === 0 ? 4 : i === 3 ? 5 : 2, num: i + 1, dado: DADO.blue, name: 'Подъезд ' + (i + 1), light: true }]
              : [],
        }),
        F = H.front(0, 0.02),
        n = Math.max(1, Math.floor(len / 12));
      for (let k = 0; k < n; k++)
        for (let j = 1; j < floors; j++)
          carvedBalcony(
            b,
            F,
            -len / 2 + ((k + 0.5) * len) / n + (i % 2 ? 0.8 : -0.8),
            0.9 + j * 3.5,
            Math.min(7.4, len / n - 2),
            1.45,
            2.5,
            wood,
          );
    });
    // Enge Gasse mit Laeden zwischen Mauer und Haus
    awning(b, b.frame(-10, 50.3, Math.PI), 0, 3.0, 0, 4.4, 1.5, [0.5, 0.14, 0.12]);
    b.sign(b.frame(-10, 50.56, Math.PI), 'ღვინო · ВИНО', 'shop', 0, 3.3, 0.02, 3.4, 0.5);
    // ------------------------------------------------ Mittlere Ebene
    const S = hall(b, 24, 4, 0, {
      w: 12,
      d: 8.4,
      h: 4.4,
      mat: 'stone',
      tint: [0.9, 0.78, 0.64],
      roof: 'gable',
      name: 'Мастерская',
      lit: 0.6,
      front: [
        { x: -2.4, y: 0.08, w: 1.5, h: 2.2, k: 'hole' },
        { x: 2.4, y: 1.1, w: 3.4, h: 1.7, k: 'factory', lit: true },
      ],
      back: row(3, 12, 1.4, 1.5, 1.4, 'win3'),
      right: [{ x: 0, y: 0.08, w: 1.4, h: 2.2, k: 'hole' }],
      rooms: [{ x0: -5.7, x1: 5.7, z0: -3.9, z1: 3.9, h: 3.2, floor: 'concF', dado: DADO.green }],
      gaps: [
        { x0: -3.15, x1: -1.65, z0: 3.9, z1: 4.2, h: 2.15, door: 'wood' },
        { x0: 5.7, x1: 6, z0: -0.7, z1: 0.7, h: 2.15, door: 'steel' },
      ],
    });
    duo(b, S.F, 'სახელოსნო', 'МАСТЕРСКАЯ', -2.4, 3.0, 0.05, 2.4);
    b.lamp(S.F, -2.4, 2.6, 1.1, AMBER, 9, 10);
    b.within(S.zone, () => {
      const g = S.f;
      const q = g.sub(2.4, 0, -3.86);
      b.box(q, 'mgreen', 0, 1.55, 0.09, 1.6, 1.3, 0.18, { tint: [0.46, 0.52, 0.48] });
      for (const x of [-0.45, 0, 0.45]) {
        b.box(q, 'enamel', x, 1.5, 0.2, 0.16, 0.34, 0.05, { tint: [0.82, 0.8, 0.74] });
        if (x) b.cyl(q, 'enamel', x, 1.5, 0.24, 0.032, 0.03, 0.12, 10, [0.9, 0.88, 0.82]);
      }
      b.sign(q, 'ПРЕДОХРАНИТЕЛИ', 'plate', 0, 2.1, 0.19, 1.3, 0.18);
      b.use('panel', q, 0, 1.5, 0.26, 0);
      baseLight(b, q, 0, 2.45, 0.3, [1, 0.8, 0.5], 5, 6);
      b.prop('old_drill_press', g, -4.8, 0.12, -3.2, 0.4, { s: 1, box: [0.7, 0.7, 1.7] });
      b.prop('bench_vice_01', g, -1.4, 0.98, -3.2, 0, { s: 1 });
      b.box(g, 'woodD', -1.4, 0.5, -3.3, 2.6, 0.9, 0.8, { tint: [0.5, 0.4, 0.3] });
      b.solid(g, -1.4, -3.3, 2.6, 0.8, 0, 1.0, { see: true });
      // Der Raum aus dem Pausenbild: Regal und Trommel an der Suedwand, daneben bleibt der Durchgang frei
      b.locker(g, -5.35, 0.12, 1.2, Math.PI / 2);
      workShelf(b, g, 5.05, 0.12, 2.8, -Math.PI / 2, 1);
      cableDrum(b, g, 3.5, 0.12, 2.5, 2.6);
      b.solid(g, 3.5, 2.5, 1.0, 1.0, 0, 0.95, { see: true });
      toolBoard(b, g, 2.0, 1.72, 3.88, Math.PI, '12');
      MOTIFS.eimer.make(b, g.sub(1.25, 0.12, 3.6, Math.PI), b.r);
      MOTIFS.isolatoren.make(b, g.sub(-3.9, 0.12, 3.3, Math.PI), b.r);
      b.solid(g, -3.9, 3.3, 1.0, 0.6, 0, 0.6, { see: true });
      // Dunkler Abrieb, wo gearbeitet und gegangen wird; nie als harte Flaeche
      for (let i = 0; i < 26; i++) {
        const t = i / 25,
          x = -2.4 + 1.0 * t + (b.r() - 0.5) * 0.9,
          z = 3.4 - 5.6 * t + (b.r() - 0.5) * 0.7;
        b.box(g, 'flat', x, 0.1215 + i * 0.0001, z, 0.3 + b.r() * 0.5, 0.002, 0.2 + b.r() * 0.4, {
          tint: [0.115, 0.11, 0.1],
          ry: b.r() * 3,
        });
      }
      for (let i = 0; i < 7; i++)
        b.box(g, 'flat', -4.4 + (b.r() - 0.5) * 0.9, 0.1245, -2.4 + (b.r() - 0.5) * 0.5, 0.35, 0.002, 0.3, {
          tint: [0.05, 0.047, 0.042],
          ry: b.r() * 3,
        });
      // Arbeitsinsel in der Mitte: man geht auf beiden Seiten vorbei
      MOTIFS.werkbank.make(b, g.sub(0.9, 0.12, -0.2, 0.08), b.r);
      b.solid(g, 0.9, -0.2, 1.7, 0.7, 0, 1.0, { see: true });
      b.prop('painted_wooden_chair_01', g, 0.6, 0.12, -1.05, 0.5, { s: 1 });
      b.lamp(g, 0.9, 2.3, -0.2, AMBER, 5, 6);
      MOTIFS.sackkarre.make(b, g.sub(4.9, 0.12, -2.2, -Math.PI / 2), b.r);
      b.solid(g, 4.9, -2.2, 0.7, 0.7, 0, 1.4, { see: true });
      MOTIFS.palette.make(b, g.sub(4.6, 0.12, -3.3, 0.1), b.r);
      b.solid(g, 4.6, -3.3, 1.2, 0.8, 0, 0.5, { see: true });
      // Lichtstreifen unter der Stahltuer
      b.box(g, 'glow', 5.86, 0.128, 0, 0.1, 0.004, 1.2, { tint: [0.75, 0.56, 0.32] });
    });
    const W = hall(b, -44, 8, Math.PI / 2, {
      w: 7.4,
      d: 5.6,
      h: 3.4,
      mat: 'brickW',
      tint: [0.86, 0.78, 0.66],
      roof: 'gable',
      name: 'Сторожка',
      lit: 0.8,
      front: [
        { x: -1.9, y: 0.08, w: 1.4, h: 2.2, k: 'hole' },
        { x: 1.5, y: 1.1, w: 1.8, h: 1.3, k: 'win3', lit: true },
      ],
      left: [{ x: 0, y: 1.1, w: 1.4, h: 1.3, k: 'win3' }],
      rooms: [{ x0: -3.4, x1: 3.4, z0: -2.5, z1: 2.5, h: 2.7, floor: 'woodF', dado: DADO.blue }],
      gaps: [{ x0: -2.55, x1: -1.25, z0: 2.5, z1: 2.8, h: 2.15, door: 'wood' }],
    });
    duo(b, W.F, 'დარაჯი', 'СТОРОЖ', -1.9, 2.75, 0.05, 1.5);
    b.lamp(W.F, -1.9, 2.5, 1.0, AMBER, 8, 9);
    b.within(W.zone, () => {
      const g = W.f;
      desk(b, g, 1.7, 0.12, -1.7, 0, true);
      b.use('drawer', g, 1.55, 1.0, -1.42, 0);
      coats(b, g, -3.4, 0.12, -0.6, Math.PI / 2, 3);
      b.locker(g, 3.05, 0.12, 1.3, -Math.PI / 2);
      notice(b, g, -1, 1.7, -2.48, 0, 1.2, 0.9, 'ГРАФИК');
      radiator(b, g, 1.5, 0.12, 2.46, Math.PI);
    });
    vine(b, b.frame(-20, 2, 0), 0, 0, 7, 5);
    table(b, b.frame(-20, 2, 0), 0, 0, 0, 0.2, 2);
    vine(b, b.frame(-2, 4.6, 0), 0, 0, 6, 4.4);
    bench(b, -2, 4.4, 0);
    for (const [x, z] of [
      [4, 13.6],
      [-26, 13.4],
      [20, 13.4],
      [44, 13],
      [-52, -2],
    ] as const)
      leafTree(b, x, z, 6.4 + b.r() * 1.6);
    // Trennmauern bilden Hoefe; jeder hat zwei Auswege
    fence(
      b,
      [
        [-27.5, 16],
        [-27.5, 5],
      ],
      'concrete',
      2.2,
    );
    fence(
      b,
      [
        [-27.5, 1.6],
        [-27.5, -2],
      ],
      'concrete',
      2.2,
    );
    fence(
      b,
      [
        [-8.6, 16],
        [-8.6, 9.6],
      ],
      'concrete',
      2.2,
    );
    fence(
      b,
      [
        [-8.6, 5],
        [-8.6, -1.6],
      ],
      'concrete',
      2.2,
    );
    fence(
      b,
      [
        [14, 5.6],
        [14, -1.6],
      ],
      'concrete',
      2.2,
    );
    for (const [x, z, w] of [
      [-14, -0.6, 7],
      [6, -0.4, 6],
    ] as const) {
      // Waescheleinen quer ueber die Hoefe
      const g = b.frame(x, z, 0);
      b.tube(
        g,
        'flat',
        [
          [-w / 2, 2.5, 0],
          [0, 2.32, 0],
          [w / 2, 2.5, 0],
        ],
        0.012,
        4,
        [0.2, 0.2, 0.2],
      );
      for (let i = 0; i < 5; i++)
        b.box(g, 'cloth', -w / 2 + 0.9 + (i * (w - 1.8)) / 4, 1.95, 0, 0.7, 0.75, 0.02, {
          tint: i % 2 ? [1.5, 1.45, 1.35] : [0.5, 0.62, 0.8],
        });
    }
    b.locker(b.frame(-52, 12, Math.PI / 2), 0, 0, 0);
    b.locker(b.frame(17.4, -9, 0), 0, 0, 0);
    b.locker(b.frame(47, 14.8, Math.PI), 0, 0, 0);
    utility(b, b.frame(8, 14.6, Math.PI), 0, 0);
    // ------------------------------------------------ Oberhof: dunkel
    const U = hall(b, 0, -35, 0, {
      w: 16,
      d: 6,
      h: 4.4,
      mat: 'plaster',
      tint: [0.78, 0.68, 0.56],
      name: 'x',
      lit: 0.12,
      front: [...row(4, 16, 1.2, 1.7, 1.8, 'win3', { skip: [2] }), { x: 2, y: 0.1, w: 1.2, h: 2.3, k: 'door' }],
    });
    duo(b, U.F, 'ზედა სადგური', 'ВЕРХНЯЯ СТАНЦИЯ', 0, 3.6, 0.05, 3.6);
    b.label('ВЕРХНЯЯ СТАНЦИЯ', 0, -35, 10);
    const br = U.F.sub(-2.1, 0, 0.02);
    b.box(br, 'metal', 0, 1.15, 0.1, 0.7, 1.1, 0.2, { tint: [0.4, 0.42, 0.4] });
    b.sign(br, 'ТОРМОЗ', 'plate', 0, 1.95, 0.08, 0.8, 0.2);
    b.use('brake', br, 0, 1.35, 0.26, 0);
    baseLight(b, br, 0, 2.5, 0.35, [1, 0.42, 0.26], 9, 9);
    for (const [x, z] of [
      [-14, -22],
      [-34, -30],
      [12, -30],
      [34, -30],
      [-6, -19],
    ] as const)
      tree(b, x, z, 6.5, false);
    for (const [x, z] of [
      [-52, -26],
      [-52, -20],
      [52, -26],
      [52, -20],
      [14, -36],
      [-15, -36],
    ] as const)
      cypress(b, x, z, 7.5);
    for (const [x, z, y] of [
      [-9, -27, 0],
      [8, -27, 0],
      [28, -30, -1.2],
    ] as const)
      bench(b, x, z, y);
    b.locker(b.frame(10, -33.2, 0), 0, 0, 0);
    b.locker(b.frame(-30, -34, 0.3), 0, 0, 0);
    b.locker(b.frame(50, -18.4, -Math.PI / 2), 0, 0, 0);
    trash(b, b.frame(6, -26, 0), 0, 0);
    loudspeaker(b, -10, -20, 0.4);
    loudspeaker(b, 18, 33, Math.PI);
    // Seile ueber den Daechern: je zwei Tragseile auf der wirklichen Fahrlinie
    LINES.forEach((_, i) => {
      const P = (u: number): [number, number, number] => {
        const { low: a, up: c } = LINES[i],
          w = smooth(0, 1, u) * 0.35 + u * 0.65;
        return [a[0] + (c[0] - a[0]) * w, a[1] + (c[1] - a[1]) * w + Math.sin(Math.PI * w) * 5.4 + 3.95, a[2] + (c[2] - a[2]) * w];
      };
      const o = b.frame(0, 0, 0, 0);
      for (const dx of [-0.12, 0.12])
        b.tube(
          o,
          'flat',
          Array.from({ length: 21 }, (_, k) => {
            const q = P(k / 20);
            return [q[0] + dx, q[1], q[2]] as [number, number, number];
          }),
          0.022,
          4,
          [0.08, 0.08, 0.09],
        );
    });
    // Drahtseile quer ueber die Strasse mit Lampen
    for (const x of [-28, 4, 36]) {
      const g = b.frame(x, 46, 0);
      b.tube(
        g,
        'flat',
        [
          [0, 6.4, -6],
          [0, 5.9, 0],
          [0, 6.4, 4],
        ],
        0.015,
        4,
        [0.1, 0.1, 0.1],
      );
      b.lathe(
        g,
        'enamel',
        0,
        0,
        [
          [0.3, 5.5],
          [0.08, 5.72],
          [0.03, 5.9],
        ],
        12,
        [0.2, 0.26, 0.24],
      );
      b.box(g, 'glow', 0, 5.48, 0, 0.18, 0.06, 0.18, { tint: [1, 0.78, 0.46] });
      b.lamp(g, 0, 5.2, 0, AMBER, 26, 16, { cone: true });
    }
    lampRow(b, [-46, 10], [46, 11], 6, 3, { kind: 1, h: 3.4, int: 18, range: 13, color: WHITEL });
    lamps(
      b,
      [
        [-18.4, -12, 0],
        [36.4, -12, 0],
        [-36, 21, 0],
        [14.4, 21, 0],
        [42.2, 21, 0],
      ],
      { kind: 1, h: 3.2, int: 16, range: 11, color: AMBER },
    );
    lamps(
      b,
      [
        [-8, -24, 0],
        [30, -22, 0],
        [-38, -23, 0],
      ],
      { kind: 1, h: 3.4, int: 12, range: 12, color: AMBER, group: 'flick' },
    );
    // Wegweiser
    for (const [x, z, y, ka, ru] of [
      [-31, 26, 0.3, 'კიბე', '← ЛЕСТНИЦА'],
      [16, 26.4, -0.2, 'ეზო', 'ДВОР ↑'],
      [36, 40, 0.2, 'გასასვლელი', 'ВЫХОД →'],
      [-12.8, -8.6, 0, 'სადგური', 'СТАНЦИЯ ↑'],
    ] as const) {
      const g = b.frame(x, z, y);
      b.box(g, 'metal', 0, 1.1, 0, 0.06, 2.2, 0.06, { tint: [0.4, 0.42, 0.42] });
      duo(b, g, ka, ru, 0, 1.95, 0.04, 1.5, 0, 'street');
      b.solid(g, 0, 0, 0.16, 0.16, 0, 2.2, { see: true });
    }
    exitGate(b, 49.5, 46, -Math.PI / 2, { title: 'ВЫХОД · გასასვლელი', mat: 'stone', tint: [0.86, 0.74, 0.6], w: 4.4, h: 3.8 });
    perimeter(
      b,
      [
        [49.5, 42.75],
        [49.5, 16],
      ],
      'concrete',
      2.8,
    );
    perimeter(
      b,
      [
        [49.5, 49.25],
        [49.5, 62],
      ],
      'concrete',
      2.8,
    );
    perimeter(
      b,
      [
        [-50.4, 60],
        [-50.4, 18],
      ],
      'concrete',
      2.8,
    );
    perimeter(
      b,
      [
        [-55, 16.6],
        [-55, -14],
      ],
      'concrete',
      2.8,
    );
    perimeter(
      b,
      [
        [55, 16.6],
        [55, -14],
      ],
      'concrete',
      2.8,
    );
    perimeter(
      b,
      [
        [-55, -15.6],
        [-55, -44],
        [55, -44],
        [55, -15.6],
      ],
      'concrete',
      2.8,
    );
    b.solid(b.frame(-50.4, 46, 0), 0, 0, 0.6, 9, -1, 4, { see: true });
    for (const [x0, x1] of [
      [-50.6, -48.6],
      [-23.4, -18.6],
      [10.6, 17.4],
      [42.6, 49.7],
    ])
      perimeter(
        b,
        [
          [x0, 51.4],
          [x1, 51.4],
        ],
        'concrete',
        2.8,
      );
    // Haenge mit Lichtern ringsum
    for (const [x, z, y, w, h] of [
      [-30, -66, 0.1, 44, 20],
      [24, -70, -0.1, 50, 26],
      [92, 20, 1.5, 46, 16],
      [-86, 10, 1.6, 50, 20],
      [-20, 84, 3.1, 60, 14],
    ] as const)
      farBlock(b, x, z, y, w, h, 12, 0.2, [0.42, 0.34, 0.28]);
    b.spawn = { x: -42, y: 0.3, z: 46, yaw: -Math.PI / 2 };
    b.landmarks.push({ x: -8, z: 36, name: 'КАНАТНАЯ' }, { x: 0, z: -35, name: 'ВЕРХ' });
    b.batteries.push({ x: 40, y: H1 + 0.3, z: 6 }, { x: -44, y: H2 + 0.3, z: -26 }, { x: 34, y: 0.3, z: 30 });
    b.patrol = [
      at(b, -10, 45),
      at(b, 20, 45),
      at(b, 12, 28),
      at(b, 12, 11),
      at(b, -16, 7),
      at(b, -36, 8),
      at(b, 38, 10),
      at(b, 30, -6),
      at(b, 30, -21),
      at(b, 4, -26),
      at(b, -20, -22),
      at(b, -16, -4),
      at(b, -30, 24),
    ];
    b.watch = [
      at(b, 0, 40),
      at(b, 30, 44),
      at(b, -30, 40),
      at(b, 8, 9),
      at(b, -20, 10),
      at(b, 32, 4),
      at(b, 0, -20),
      at(b, -30, -24),
      at(b, 40, -24),
      at(b, 44, 34),
    ];
  },
};
