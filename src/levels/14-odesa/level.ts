import type { LevelDef } from '../types';
import { at } from '../types';
import { archHouse, block, hall } from '../../world/kit-building';
import { DADO, notice, radiator, railing } from '../../world/kit-interior';
import {
  bench,
  busStop,
  crates,
  fence,
  kiosk,
  loudspeaker,
  monument,
  outdoorStairs,
  phoneBooth,
  rails,
  ship,
  sodaMachine,
  trash,
  truck,
  AMBER,
  COOL,
  WHITEL,
} from '../../world/kit-props';
import { balustrade, leafTree } from '../../world/kit-south';
import { baseLight } from '../../world/kit-light';
import { coats, desk, exitGate, farBlock, lampRow, lamps, perimeter, stock, terrace, water } from '../common';
import { smooth } from '../../engine/math';
import type { RGB } from '../../world/materials';
import { CRANE, Odesa } from './mission';
import { night } from './night';

const H2 = 9,
  H1 = 4.5;
/** Sueden = Oberstadt (9 m), Mitte = Zollhof (4,5 m), Norden = Kai (0 m), dahinter das Meer. */
const base = (_x: number, z: number): number =>
  H1 * smooth(-13.8, -12.6, z) + (H2 - H1) * smooth(18.2, 19.4, z) - 3 * smooth(-46.6, -48.4, z);
const WARM: [number, number, number] = [0.84, 0.72, 0.54];
export const level: LevelDef = {
  num: 14,
  id: 'l14',
  slug: '14-odesa',
  date: '18. September 1976, 02:05',
  seed: 1976141,
  city: { de: 'Odessa', en: 'Odesa', ru: 'Одесса' },
  title: { de: 'Zwei am Hafen', en: 'Two at the Harbour', ru: 'Двое в порту' },
  mechanicText: {
    de: 'Sie sind zu zweit. Aber keiner von beiden weiß alles.',
    en: 'There are two of them. But neither knows everything.',
    ru: 'Их двое. Но ни один не знает всего.',
  },
  intro: {
    de: 'Der eine folgte mir. Der andere wartete schon am Tor.',
    en: 'One followed me. The other was already waiting at the gate.',
    ru: 'Один шёл за мной. Другой уже ждал у ворот.',
  },
  outro: {
    de: 'Vom Wasser aus standen sie zum ersten Mal nebeneinander.',
    en: 'From the water, for the first time, they stood side by side.',
    ru: 'С воды было видно: впервые они стояли рядом.',
  },
  exitText: { de: 'Durch das Kaitor zum Boot!', en: 'Through the quay gate to the boat!', ru: 'Через ворота причала к катеру!' },
  env: {
    fog: [0.068, 0.074, 0.078],
    fogDensity: 0.0175,
    skyTop: [0.018, 0.024, 0.036],
    skyLow: [0.1, 0.1, 0.1],
    hemiSky: [0.42, 0.46, 0.52],
    hemiGround: [0.26, 0.22, 0.16],
    hemi: 0.52,
    moon: [0.72, 0.74, 0.78],
    moonInt: 0.42,
    moonDir: [-0.5, 0.6, -0.5],
    weather: 'mist',
    precip: 0.25,
    wind: [0.7, -0.4],
    wet: 0.35,
    snowCover: 0,
    groundTex: 'cobblestone_floor_04',
    roadTex: 'asphalt_02',
    paveTex: 'square_concrete_pavers',
    pathTex: 'concrete_pavers',
    sat: 0.92,
    tint: [1.03, 1.0, 0.95],
    gain: 1.12,
    ambience: 'amb_sea',
    amb2: 'amb_industry',
    echo: 0.45,
    vis: 32,
  },
  civil: 0.35,
  terrain: { half: 62, base, drift: 0.05, berm: 0, ground: 'stone', pathSurf: 'stone', roadSurf: 'asphalt' },
  mods: { sight: 0.92, hearing: 0.95 },
  night,
  mission: (h, n, v, s) => new Odesa(h, n, v, s),
  build(b) {
    b.path('road', 7, [-56, 40], [56, 40]);
    b.path('pave', 5, [-8, 38], [-8, 20]);
    b.plaza('pave', [-16, 22], [2, 22], [2, 34], [-16, 34]);
    b.path('road', 6, [-52, 4], [52, 4]);
    b.path('pave', 4, [-8, 16], [-8, -11]);
    b.path('pave', 2.6, [27, 14], [27, -11]);
    b.path('road', 7, [-50, -24], [38, -24]);
    b.plaza('pave', [-50, -46], [41, -46], [41, -40], [-50, -40]);
    terrace(
      b,
      18.8,
      -56,
      56,
      H1,
      H2,
      [
        { x: -8, w: 6 },
        { x: 40, w: 2.4 },
      ],
      'stone',
      WARM,
    );
    terrace(
      b,
      -13.2,
      -56,
      56,
      0,
      H1,
      [
        { x: -8, w: 6 },
        { x: 27, w: 2.6 },
        { x: -40, w: 2.4 },
      ],
      'stone',
      WARM,
    );
    // Uebergang: Steg von der Oberstadt ueber den Zollhof hinweg, Abstieg direkt am Kai
    const B0 = b.frame(20, 0, 0, 0);
    b.box(B0, 'concrete', 0, H2 - 0.16, 3.2, 3, 0.3, 32.4, { tint: [0.66, 0.6, 0.5] });
    b.walk(B0, 0, 3.2, 3, 32.6, H2, H2, 'concrete');
    b.solid(B0, 0, 2.8, 2.8, 30.6, H2 - 0.32, H2 - 0.04, { see: true });
    for (const s of [-1, 1]) {
      railing(
        b,
        B0,
        [
          [s * 1.42, H2, -13],
          [s * 1.42, H2, 18.6],
        ],
        1.0,
        0.5,
        false,
      );
      b.solid(B0, s * 1.46, 2.9, 0.1, 31.6, H2 - 0.2, H2 + 1.05, { see: true });
    }
    for (const z of [12, 0, -10]) {
      b.box(B0, 'stone', 0, (H2 + H1) / 2 - 0.2, z, 1.4, H2 - H1, 1.2, { tint: WARM });
      b.solid(B0, 0, z, 1.4, 1.2, H1 - 1, H2 - 0.3);
    }
    outdoorStairs(b, 20, -13 - 8.8, Math.PI, 2.6, 17.6, 0, H2, 'granite', 'stone');
    for (const s of [-1, 1]) b.box(B0, 'stone', s * 1.5, 3.4, -17.6, 0.3, 6.8, 9, { tint: WARM });
    // Unter dem Lauf ist zu, solange man nicht stehen kann
    b.solid(B0, 0, -27.6, 2.6, 5.4, -1, 0.9, { see: true });
    // ------------------------------------------------ Oberstadt
    archHouse(b, -34, 50, Math.PI, {
      len: 30,
      d: 10,
      gap: -3,
      style: 'old',
      floors: 3,
      tint: [0.94, 0.78, 0.56],
      lit: 0.24,
      entries: [{ bay: 2, num: 4, stair: false }],
    });
    block(b, 6, 50, Math.PI, {
      len: 34,
      d: 10,
      style: 'old',
      floors: 3,
      tint: [0.88, 0.84, 0.72],
      lit: 0.22,
      entries: [{ bay: 3, num: 6, dado: DADO.ochre, name: 'Подъезд 6' }],
    });
    block(b, 42, 50, Math.PI, {
      len: 26,
      d: 10,
      style: 'old',
      floors: 2,
      tint: [0.9, 0.7, 0.58],
      lit: 0.24,
      entries: [{ bay: 2, num: 8, stair: false }],
    });
    monument(b, b.frame(-8, 30, 0), 'sailor', { h: 2.2, s: 1.7, text: 'МОРЯКАМ-ЧЕРНОМОРЦАМ' });
    b.landmarks.push({ x: -8, z: 30, name: 'МОРЯК' });
    balustrade(
      b,
      [
        [-54, 20.4],
        [-11.6, 20.4],
      ],
      0.95,
      [0.82, 0.74, 0.6],
    );
    balustrade(
      b,
      [
        [-4.4, 20.4],
        [18, 20.4],
      ],
      0.95,
      [0.82, 0.74, 0.6],
    );
    balustrade(
      b,
      [
        [22, 20.4],
        [38.2, 20.4],
      ],
      0.95,
      [0.82, 0.74, 0.6],
    );
    for (let i = 0; i < 8; i++) if (i !== 3) leafTree(b, -46 + i * 13, 34.6, 6.6 + b.r() * 1.4, [0.15, 0.18, 0.08]);
    for (const [x, z, y] of [
      [-20, 23, 0],
      [4, 23, 0],
      [30, 23, 0],
    ] as const)
      bench(b, x, z, y);
    kiosk(b, 14, 33, Math.PI, 'ПИВО · ВОДЫ', [0.36, 0.5, 0.5]);
    sodaMachine(b, b.frame(-24, 34, Math.PI), 0, 0);
    phoneBooth(b, b.frame(26, 34, Math.PI), 0, 0);
    busStop(b, -2, 35.4, Math.PI, 'МОРВОКЗАЛ');
    // ------------------------------------------------ Zollhof mit durchgehender Halle
    const Z = hall(b, 4, -4, 0, {
      w: 26,
      d: 11,
      h: 5.4,
      mat: 'brick',
      tint: [0.86, 0.72, 0.56],
      roof: 'gable',
      name: 'Таможня',
      kind: 'culture',
      label: 'ТАМОЖНЯ',
      lit: 0.5,
      front: [
        { x: -6, y: 0.06, w: 3, h: 3, k: 'hole' },
        { x: 6, y: 1.3, w: 2, h: 2, k: 'win3', lit: true },
        { x: 10, y: 1.3, w: 2, h: 2, k: 'win3' },
        { x: 1, y: 1.3, w: 2, h: 2, k: 'win3', lit: true },
      ],
      left: [{ x: 2, y: 0.06, w: 2, h: 2.4, k: 'hole' }],
      right: [{ x: 0, y: 0.06, w: 2.4, h: 2.6, k: 'hole' }],
      back: [-9, -3, 3, 9].map((x) => ({ x, y: 1.3, w: 2, h: 2, k: 'win3' as const })),
      rooms: [{ x0: -12.6, x1: 12.6, z0: -5.1, z1: 5.1, h: 4, floor: 'concF', dado: DADO.green }],
      gaps: [
        { x0: -7.5, x1: -4.5, z0: 5.1, z1: 5.5, h: 3 },
        { x0: -13, x1: -12.6, z0: -3, z1: -1, h: 2.3, door: 'steel' },
        { x0: 12.6, x1: 13, z0: -1.2, z1: 1.2, h: 2.6 },
      ],
    });
    b.sign(Z.F, 'МИТНИЦЯ · ТАМОЖНЯ', 'neon', 3, 4.5, 0.06, 7.4, 0.6);
    b.lamp(Z.F, -6, 3.4, 1.3, AMBER, 12, 12);
    b.within(Z.zone, () => {
      const g = Z.f;
      for (const [x, z] of [
        [-1.5, -1.6],
        [3.6, 1.2],
        [8.4, -1.8],
      ] as const) {
        b.box(g, 'woodD', x, 0.62, z, 3.4, 0.9, 1.2, { tint: [0.5, 0.4, 0.3] });
        b.box(g, 'metal', x, 1.1, z, 3.5, 0.06, 1.3, { tint: [0.5, 0.52, 0.52] });
        b.solid(g, x, z, 3.4, 1.2, 0, 1.15, { see: true });
        b.box(g, 'leather', x - 0.6, 1.28, z, 0.7, 0.28, 0.46, { ry: 0.3, tint: [0.32, 0.2, 0.14] });
      }
      stock(b, g, -11.8, 3.4, Math.PI / 2);
      stock(b, g, 6, -4.7, 0);
      desk(b, g, 11, 0.12, 3.8, Math.PI, true);
      coats(b, g, 1.5, 0.12, -5.06, 0, 4);
      b.locker(g, -12.25, 0.12, 0.8, Math.PI / 2);
      b.locker(g, 12.25, 0.12, -4, -Math.PI / 2);
      notice(b, g, -9.6, 1.9, 5.06, Math.PI, 1.8, 1.2, 'ДОСМОТР');
      radiator(b, g, -3, 0.12, -5.06, 0);
    });
    block(b, -38, 11, 0, {
      len: 26,
      d: 9,
      style: 'plaster',
      floors: 2,
      tint: [0.84, 0.76, 0.62],
      lit: 0.14,
      entries: [{ bay: 2, num: 2, stair: false }],
    });
    fence(
      b,
      [
        [-24, -11],
        [-24, -2],
      ],
      'concrete',
      2.3,
    );
    fence(
      b,
      [
        [-24, 7.6],
        [-24, 17],
      ],
      'concrete',
      2.3,
    );
    truck(b, 44, 9, 0.2, [0.36, 0.32, 0.22]);
    crates(b, b.frame(36, -7.6, 0.4), 0, 0);
    crates(b, b.frame(48, -6, 1.2), 0, 0);
    // ------------------------------------------------ Kai: zwei Hallen, Kran, Kisten
    const shed = (x: number, z: number, w: number, d: number, yaw: number, no: string, t: RGB, mark: number): void => {
      const H = hall(b, x, z, yaw, {
        w,
        d,
        h: 6.2,
        mat: 'brickR',
        tint: t,
        roof: 'barrel',
        name: 'x',
        lit: 0.2,
        front: [
          { x: -w * 0.25, y: 0, w: 4, h: 4.2, k: 'gate' },
          { x: w * 0.25, y: 3.4, w: 3, h: 1.2, k: 'factory' },
        ],
        label: `СКЛАД ${no}`,
      });
      b.sign(H.F, `СКЛАД ${no}`, 'neon', w * 0.25, 5.2, 0.06, 3.6, 0.6);
      b.lamp(H.F, 0, 4.6, 1.6, COOL, 13, 13);
      const f = H.F.sub(w * 0.06, 0, 0.03);
      b.box(f, 'enamel', 0, 1.65, 0.02, 1.3, 1.3, 0.04, { tint: [0.84, 0.8, 0.68] });
      b.use('mark' + mark, f, 0, 1.6, 0.08, 0);
      baseLight(b, f, 0, 2.7, 0.4, [1, 0.82, 0.55], 6, 7);
    };
    shed(-34, -34, 22, 9, 0, '3', [0.78, 0.62, 0.52], 0);
    shed(-4, -33.6, 14, 8, Math.PI, '7', [0.66, 0.6, 0.54], 1);
    rails(b, [
      [-50, -43],
      [40, -43],
    ]);
    rails(b, [
      [-50, -27.6],
      [-44, -27.4],
    ]);
    // Kran: Portal ueber dem Kai
    const K = b.frame(CRANE.x, CRANE.z, 0, 0);
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        b.tube(
          K,
          'mpaint',
          [
            [sx * 2.4, 0, sz * 2.4],
            [sx * 1.1, 8, sz * 1.1],
            [sx * 0.9, CRANE.top, sz * 0.9],
          ],
          0.2,
          6,
          [0.5, 0.36, 0.12],
        );
        b.solid(K, sx * 2.35, sz * 2.35, 0.5, 0.5, 0, 6, { see: true });
      }
    for (const y of [4, 8, 12])
      for (const s of [-1, 1]) {
        const r = 2.4 - y * 0.12;
        b.box(K, 'mpaint', 0, y, s * r, r * 2, 0.16, 0.16, { tint: [0.5, 0.36, 0.12] });
        b.box(K, 'mpaint', s * r, y, 0, 0.16, 0.16, r * 2, { tint: [0.5, 0.36, 0.12] });
      }
    // Steuerpult mit zwei Hebeln
    const P = b.frame(11.6, -27.6, 0, 0);
    b.box(P, 'mgreen', 0, 0.62, 0, 1.5, 1.24, 0.4, { tint: [0.46, 0.5, 0.44] });
    b.sign(P, '← МОРЕ', 'plate', -0.4, 0.92, 0.21, 0.66, 0.16);
    b.sign(P, 'СКЛАД →', 'plate', 0.4, 0.92, 0.21, 0.66, 0.16);
    b.solid(P, 0, 0, 1.5, 0.4, 0, 1.25, { see: true });
    b.use('left', P, -0.4, 1.3, 0.12, 0);
    b.use('right', P, 0.4, 1.3, 0.12, 0);
    baseLight(b, P, 0, 2.7, 0.3, [1, 0.8, 0.5], 7, 8);
    b.sign(b.frame(9.6, -27.7, 0), 'КРАН № 2', 'street', 0, 2.1, 0, 1.3, 0.3);
    b.box(b.frame(9.6, -27.74, 0), 'metal', 0, 1.05, 0, 0.06, 2.1, 0.06, { tint: [0.4, 0.42, 0.42] });
    // Vier Kisten in zwei Reihen, zwischen ihnen Platz zum Vorbeigehen
    for (const [i, x, z, y] of [
      [0, 5.6, -39.6, 0],
      [1, 9.4, -40.2, 0.1],
      [2, -13.6, -26.6, 0.2],
      [3, -17.6, -27.2, -0.1],
    ] as const) {
      const f = b.frame(x, z, y, 0);
      b.solid(f, 0, 0, 2.2, 1.6, 0, 1.9);
      b.use('crate' + i, f, 0, 1.3, 0.86, 0);
    }
    // Sperren: Kiste vor dem Tor, zwei Ablagen; jede laesst daneben mindestens 2,6 m frei
    const [gx, gz] = CRANE.gate;
    b.barrier(b.frame(gx, gz, 0, 0), 0, 0, 3.4, 3.2, 0, 2.7);
    b.barrier(b.frame(CRANE.left[0], CRANE.left[1], 0, 0), 0, 0, 3.4, 3.2, 0, 2.7);
    b.barrier(b.frame(CRANE.right[0], CRANE.right[1], 0, 0), 0, 0, 3.4, 3.2, 0, 2.7);
    // Hof vor dem Tor: Mauer mit zwei Oeffnungen, eine zur Kaikante, eine zur Hallengasse; davor steht die Last
    fence(
      b,
      [
        [31, -46.2],
        [31, -31.8],
      ],
      'concrete',
      2.6,
    );
    fence(
      b,
      [
        [31, -28.2],
        [31, -13.6],
      ],
      'concrete',
      2.6,
    );
    fence(
      b,
      [
        [16.6, -36.8],
        [27, -36.8],
      ],
      'mesh',
      2.1,
    );
    fence(
      b,
      [
        [16.6, -24.4],
        [18.4, -24.4],
      ],
      'mesh',
      2.1,
    );
    fence(
      b,
      [
        [21.6, -24.4],
        [27, -24.4],
      ],
      'mesh',
      2.1,
    );
    const xg = exitGate(b, 40, -36, Math.PI / 2 - Math.PI, { title: 'ПРИЧАЛ 2', mat: 'brickR', tint: [0.74, 0.6, 0.5], w: 4.2, h: 3.6 });
    void xg;
    fence(
      b,
      [
        [40, -32.85],
        [40, -13.6],
      ],
      'concrete',
      2.6,
    );
    fence(
      b,
      [
        [40, -39.15],
        [40, -46],
      ],
      'concrete',
      2.6,
    );
    fence(
      b,
      [
        [40, -46],
        [31, -46],
      ],
      'iron',
      1.2,
    );
    // Taue, Poller, Netze
    for (let x = -46; x < 40; x += 9) {
      const f = b.frame(x, -45.6, 0, 0);
      b.lathe(
        f,
        'metal',
        0,
        0,
        [
          [0.24, 0],
          [0.16, 0.2],
          [0.16, 0.5],
          [0.3, 0.62],
          [0.22, 0.76],
          [0.02, 0.8],
        ],
        12,
        [0.2, 0.2, 0.2],
      );
      b.solid(f, 0, 0, 0.5, 0.5, 0, 0.8, { see: true });
      if (x % 2)
        b.tube(
          f,
          'cloth',
          Array.from(
            { length: 26 },
            (_, i) =>
              [Math.cos(i * 0.7) * (0.5 + i * 0.008), 0.04 + Math.floor(i / 9) * 0.06, 1 + Math.sin(i * 0.7) * (0.5 + i * 0.008)] as [
                number,
                number,
                number,
              ],
          ),
          0.035,
          5,
          [0.9, 0.76, 0.5],
        );
    }
    fence(
      b,
      [
        [-52.4, -46.4],
        [40, -46.4],
      ],
      'iron',
      1.05,
    );
    water(b, -190, 190, -190, -47.4, -1.3);
    for (let x = -52; x < 58; x += 6.2) b.box(b.frame(x, -47.2, 0, 0), 'concrete', 0, -0.9, 0, 6.1, 1.9, 1.2, { tint: [0.6, 0.58, 0.52] });
    ship(b, -24, -1.5, -66, 0.06, 1.1, [0.1, 0.07, 0.06]);
    truck(b, -26, -20, 0.04, [0.3, 0.34, 0.36]);
    for (const [x, z, y] of [
      [-49, -20, Math.PI / 2],
      [3.6, -16, 0],
      [37.6, -15.4, Math.PI],
      [-18, 9.4, Math.PI],
    ] as const)
      b.locker(b.frame(x, z, y), 0, 0, 0);
    b.locker(b.frame(-46, 22.6, 0), 0, 0, 0);
    b.locker(b.frame(52.2, 0, -Math.PI / 2), 0, 0, 0);
    trash(b, b.frame(-14, 22.4, 0), 0, 0);
    loudspeaker(b, -14, -18, 0);
    loudspeaker(b, 10, 14, 0);
    lampRow(b, [-48, 35.6], [48, 35.6], 6, -2, { kind: 1, h: 4.4, int: 22, color: WHITEL, range: 14 });
    lampRow(b, [-46, 0.4], [46, 0.4], 5, 0, { kind: 2, int: 20 });
    lampRow(b, [-46, -19.4], [14, -19.4], 4, 0, { color: COOL, int: 26 });
    lamps(
      b,
      [
        [-24, -44.6, 0],
        [2, -44.6, 0],
        [18, -44.6, 0],
        [35.6, -28, Math.PI / 2],
        [-12.4, 14, 0],
        [-3.6, -16.6, 0],
      ],
      { kind: 2, int: 18, range: 13 },
    );
    perimeter(
      b,
      [
        [-52, 46.6],
        [-52, -46.4],
      ],
      'concrete',
      2.8,
    );
    perimeter(
      b,
      [
        [55, 46.6],
        [55, -13.2],
      ],
      'concrete',
      2.8,
    );
    // Luecken zwischen den Haeusern; hinter dem Torbogen liegt ein Hof mit zwei Zugaengen
    for (const [x0, x1] of [
      [-56, -48.4],
      [22.4, 29.6],
      [54.4, 56],
    ])
      perimeter(
        b,
        [
          [x0, 46.2],
          [x1, 46.2],
        ],
        'concrete',
        2.8,
      );
    perimeter(
      b,
      [
        [-49.4, 46],
        [-49.4, 58.6],
        [-10.6, 58.6],
        [-10.6, 46],
      ],
      'concrete',
      2.8,
    );
    for (const [x, z, y, w, h] of [
      [-30, 76, 3.1, 60, 18],
      [40, 78, 3.1, 50, 22],
      [94, 0, 1.57, 60, 20],
      [-92, 10, 1.57, 60, 24],
    ] as const)
      farBlock(b, x, z, y, w, h, 12, 0.18, [0.42, 0.36, 0.3]);
    b.spawn = { x: -40, y: H2 + 0.3, z: 38, yaw: -Math.PI / 2 };
    b.label('ВЕРХНИЙ ГОРОД', 20, 38, 9);
    b.label('ПРИЧАЛ', -10, -42, 10);
    b.batteries.push({ x: 46, y: H1 + 0.3, z: -8 }, { x: -46, y: 0.3, z: -40 }, { x: 34, y: H2 + 0.3, z: 27 });
    b.patrol = [
      at(b, -30, 38),
      at(b, 20, 38),
      at(b, -8, 26),
      at(b, -20, 4),
      at(b, 12, 8),
      at(b, 40, 4),
      at(b, 27, -8),
      at(b, -30, -23),
      at(b, 0, -22),
      at(b, 10, -42),
      at(b, -30, -42),
      at(b, 26, -30),
      at(b, 8, -4, H1 + 0.12),
    ];
    b.watch = [
      at(b, 10, 28),
      at(b, -30, 26),
      at(b, 34, 26),
      at(b, -30, 0),
      at(b, 28, 8),
      at(b, 48, 0),
      at(b, -44, -24),
      at(b, 12, -18),
      at(b, 26, -40),
      at(b, -8, -42),
      at(b, 34, -20),
      at(b, -4, -16),
    ];
  },
};
