import type { LevelDef } from '../types';
import { at } from '../types';
import { block, hall } from '../../world/kit-building';
import { DADO, notice } from '../../world/kit-interior';
import { bench, busStop, car, kiosk, loudspeaker, phoneBooth, sodaMachine, trash, truck, AMBER, WHITEL } from '../../world/kit-props';
import { awning, leafTree, pillar, stall } from '../../world/kit-south';
import { baseLight } from '../../world/kit-light';
import { desk, exitGate, farBlock, lampRow, lamps, perimeter, table } from '../common';
import { farDome, farRidge, skyline } from '../../world/kit-far';
import { put, street } from '../../world/life';
import { smooth } from '../../engine/math';
import { Frame, type WorldBuilder } from '../../world/builder';
import { LIFE } from './life';
import type { RGB } from '../../world/materials';
import { night } from './night';
import { Tashkent } from './mission';

const BLUE: RGB = [0.16, 0.36, 0.66],
  CREAM: RGB = [0.86, 0.78, 0.6],
  ROW = [-18, -6, 6, 18];
/** Sonnenschutz vor der Fassade: Gitter aus Rauten, typisch fuer die Stadt nach dem Wiederaufbau. */
function panjara(b: WorldBuilder, f: Frame, x: number, y: number, z: number, w: number, h: number, tint: RGB = CREAM): void {
  const n = Math.round(w / 0.9),
    m = Math.round(h / 0.9),
    a = w / n,
    c = h / m,
    l = Math.hypot(a, c);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++)
      for (const s of [-1, 1])
        b.box(f, 'plaster2', x - w / 2 + (i + 0.5) * a, y + (j + 0.5) * c, z, l, 0.07, 0.09, {
          rz: s * Math.atan2(c, a),
          tint,
          skip: 'lr',
        });
  for (const q of [0, h]) b.box(f, 'plaster2', x, y + q, z, w + 0.1, 0.12, 0.16, { tint });
  for (const q of [-w / 2, w / 2]) b.box(f, 'plaster2', x + q, y + h / 2, z, 0.12, h, 0.16, { tint });
}
/** Kachelband: weisse Sterne auf Blau, als Relief aus kleinen Flaechen. */
function tiles(b: WorldBuilder, f: Frame, x: number, y: number, z: number, w: number, h: number): void {
  b.box(f, 'enamel', x, y, z, w, h, 0.04, { tint: BLUE });
  const n = Math.round(w / h);
  for (let i = 0; i < n; i++) {
    const q = x - w / 2 + ((i + 0.5) * w) / n;
    for (const r of [0, Math.PI / 4]) b.box(f, 'enamel', q, y, z + 0.025, h * 0.46, h * 0.46, 0.012, { rz: r, tint: [0.88, 0.88, 0.82] });
    b.box(f, 'enamel', q, y, z + 0.034, h * 0.2, h * 0.2, 0.012, { rz: Math.PI / 4, tint: BLUE });
  }
}
/** Trockene Bewaesserungsrinne noerdlich des Basars: ueberall zu queren, geduckt eine Deckung. */
const ARYK = { z: -34.6, w: 2.9, h: 1.05 };
const base = (x: number, z: number): number =>
  -ARYK.h * (1 - smooth(0.8, ARYK.w, Math.abs(z - ARYK.z))) * smooth(-44.6, -40, x) * smooth(49.6, 45, x);
const CLAY: RGB = [0.8, 0.66, 0.48];
/** Lehmmauer; `gaps` sind Durchgaenge als Abstand vom Anfang und Breite, niedrig = Uebersteigstelle. */
function clay(b: WorldBuilder, a: [number, number], c: [number, number], gaps: { at: number; w: number; low?: boolean }[] = []): void {
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]),
    ux = (c[0] - a[0]) / L,
    uz = (c[1] - a[1]) / L,
    yaw = Math.atan2(-uz, ux);
  let s = 0;
  const part = (p: number, q: number, h: number): void => {
    if (q - p < 0.05) return;
    const m = (p + q) / 2,
      f = b.frame(a[0] + ux * m, a[1] + uz * m, yaw);
    b.box(f, 'plaster2', 0, h / 2 - 0.3, 0, q - p, h + 0.6, 0.44, { tint: CLAY });
    b.box(f, 'plaster2', 0, h + 0.03, 0, q - p + 0.02, 0.1, 0.54, { tint: [0.68, 0.55, 0.4] });
    b.solid(f, 0, 0, q - p, 0.46, -1.5, h, h < 1.5 ? { see: true } : {});
    b.mapPolys.push({
      kind: 'fence',
      pts: [
        [a[0] + ux * p, a[1] + uz * p],
        [a[0] + ux * q, a[1] + uz * q],
      ],
      w: h < 1.5 ? 0.6 : 1,
    });
  };
  for (const g of [...gaps].sort((p, q) => p.at - q.at)) {
    part(s, g.at, 2.7);
    if (g.low) {
      part(g.at, g.at + g.w, 0.96);
      b.vault('wall', b.frame(a[0] + ux * (g.at + g.w / 2), a[1] + uz * (g.at + g.w / 2), yaw), 0, 0, 0, Math.min(1.8, g.w), 0.96);
    } else {
      // Holzsturz ueber dem Durchgang
      const f = b.frame(a[0] + ux * (g.at + g.w / 2), a[1] + uz * (g.at + g.w / 2), yaw);
      b.box(f, 'woodD', 0, 2.62, 0, g.w + 0.7, 0.18, 0.5, { tint: [0.46, 0.34, 0.24] });
      for (const k of [-1, 1]) b.box(f, 'woodD', k * (g.w / 2 + 0.06), 1.3, 0, 0.12, 2.6, 0.5, { tint: [0.46, 0.34, 0.24] });
    }
    s = g.at + g.w;
  }
  part(s, L, 2.7);
}
/** Faerberhof: Bottiche und Leinen mit gefaerbten Bahnen; vier davon tragen eine Kerbborte. */
function dyeYard(b: WorldBuilder): void {
  clay(b, [-45, -40], [-26, -40], [{ at: 11, w: 2.4 }]);
  clay(
    b,
    [-26, -40],
    [-26, -62],
    [
      { at: 14.6, w: 2.4 },
      { at: 5, w: 2.4, low: true },
    ],
  );
  b.label('БОЯУ · КРАСИЛЬНЯ', -36, -51, 8);
  b.landmarks.push({ x: -36, z: -51, name: 'КРАСИЛЬНЯ' });
  const C: RGB[] = [
    [0.5, 0.08, 0.07],
    [0.06, 0.13, 0.36],
    [0.5, 0.34, 0.05],
    [0.05, 0.26, 0.16],
    [0.3, 0.06, 0.24],
  ];
  for (const [i, x, z] of [
    [0, -41.6, -44.6],
    [1, -39.0, -44.2],
    [2, -41.8, -47.4],
    [3, -29.4, -58.6],
    [4, -31.9, -59.4],
  ] as const) {
    const g = b.frame(x, z, i);
    b.rod(g, 'woodG', 0, 0.45, 0, 0.92, 1.02, 0.9, 16, [0.5, 0.38, 0.26]);
    for (const y of [0.2, 0.7]) b.rod(g, 'metal', 0, y, 0, 1.0, 1.02, 0.06, 16, [0.2, 0.2, 0.2]);
    b.rod(g, 'flat', 0, 0.86, 0, 0.88, 0.88, 0.04, 16, C[i]);
    b.solid(g, 0, 0, 1.8, 1.8, 0, 0.95, { see: true });
  }
  // Trockengestelle: Bahnen nehmen die Sicht, man geht hindurch
  for (const [x, z, w, k] of [
    [-36, -54.4, 9, 0],
    [-33.6, -45.6, 7, 2],
    [-39.6, -59.4, 7, 1],
  ] as const) {
    const g = b.frame(x, z, 0);
    b.tube(
      g,
      'woodG',
      [
        [-w / 2, 2.6, 0],
        [w / 2, 2.6, 0],
      ],
      0.045,
      5,
      [0.44, 0.34, 0.24],
    );
    for (const s of [-1, 1]) {
      b.box(g, 'woodG', (s * w) / 2, 1.3, 0, 0.1, 2.6, 0.1, { tint: [0.44, 0.34, 0.24] });
      b.solid(g, (s * w) / 2, 0, 0.14, 0.14, 0, 2.6, { see: true });
    }
    for (let i = 0; i < Math.round(w / 1.8); i++) {
      const c = -w / 2 + 0.95 + i * 1.8;
      b.box(g, 'cloth', c, 1.55, 0, 1.6, 2.0, 0.02, { tint: C[(i + k) % 5].map((v) => 0.25 + v * 2) as RGB });
      b.solid(g, c, 0, 1.6, 0.05, 0.55, 2.5, { soft: true });
    }
  }
  // Vier Musterbahnen an der Nordwand
  for (let i = 0; i < 4; i++) {
    const g = b.frame(-42.6 + i * 3.4, -61.7, 0);
    b.box(g, 'woodD', 0, 2.36, 0.06, 1.7, 0.08, 0.1, { tint: [0.4, 0.3, 0.2] });
    b.use('borte' + i, g, 0, 1.3, 0.22, 0);
    if (i % 2 === 0) baseLight(b, g, 1.7, 2.6, 0.7, AMBER, 7, 7);
  }
  b.locker(b.frame(-44.4, -56.4, Math.PI / 2), 0, 0, 0);
}
/** Teehof: Teestube, zwei Sitzpodeste unter Maulbeerbaeumen, Siegeltafel der Zuenfte. */
function teaYard(b: WorldBuilder): void {
  clay(
    b,
    [-22, -40],
    [7, -40],
    [
      { at: 12, w: 2.6 },
      { at: 23.4, w: 2.4, low: true },
    ],
  );
  clay(b, [-22, -40], [-22, -62], [{ at: 8, w: 2.4 }]);
  clay(b, [7, -40], [7, -62], [{ at: 15.6, w: 2.4 }]);
  b.label('ЧОЙХОНА', -8, -48, 8);
  b.landmarks.push({ x: -8, z: -54, name: 'ЧОЙХОНА' });
  const H = hall(b, -9, -56, 0, {
      w: 14,
      d: 8,
      h: 4.3,
      mat: 'plasterY',
      tint: [0.96, 0.84, 0.62],
      name: 'Чойхона',
      lit: 0.7,
      front: [
        { x: 0, y: 0.08, w: 1.8, h: 2.4, k: 'hole' },
        { x: -4, y: 0.95, w: 2.4, h: 1.6, k: 'win3', lit: true },
        { x: 4, y: 0.95, w: 2.4, h: 1.6, k: 'win3', lit: true },
      ],
      right: [{ x: -0.6, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }],
      rooms: [{ x0: -6.7, x1: 6.7, z0: -3.7, z1: 3.7, h: 3.2, floor: 'woodF', dado: DADO.blue }],
      gaps: [
        { x0: -0.9, x1: 0.9, z0: 3.7, z1: 4, h: 2.35, door: 'wood' },
        { x0: 6.7, x1: 7, z0: -0.05, z1: 1.25, sill: 0.95, h: 1.35 },
      ],
    }),
    f = H.f;
  tiles(b, H.F, 0, 3.7, 0.06, 13.4, 0.5);
  for (const x of [-5.6, -1.9, 1.9, 5.6]) pillar(b, H.F, x, 1.9, 3.1, 0.13, 'woodD', [0.5, 0.36, 0.24]);
  b.box(H.F, 'woodD', 0, 3.2, 1.1, 12, 0.14, 2.2, { tint: [0.44, 0.32, 0.22] });
  b.roofMask(H.F, 0, 1.1, 12, 2.2, 3.1);
  b.sign(H.F, 'ЧОЙХОНА · ЧАЙХАНА', 'shop', 0, 2.78, 0.05, 3.2, 0.36);
  b.lamp(H.F, 0, 2.8, 1.6, AMBER, 10, 11);
  b.within(H.zone, () => {
    b.vault('window', new Frame(f.x, f.y + 0.12, f.z, 0), 6.85, 0.6, Math.PI / 2, 1.2, 0.95, 0.9);
    b.box(f, 'woodD', -1.6, 1.75, -3.66, 2.9, 1.7, 0.05, { tint: [0.44, 0.32, 0.22] });
    b.use('siegel', f, -1.6, 1.6, -3.6, 0);
    baseLight(b, f, -1.6, 2.9, -3.0, [1, 0.8, 0.5], 6, 6);
    table(b, f, -4.6, 0.12, 1.4, 0.1, 2);
    table(b, f, 3.4, 0.12, -1.2, 1.5, 2);
    b.box(f, 'woodD', 4.8, 0.6, -3.0, 3, 1.0, 0.7, { tint: [0.5, 0.36, 0.24] });
    b.solid(f, 4.8, -3.0, 3, 0.7, 0, 1.15, { see: true });
    put(b, f, 'samowar', -5.6, 0.12, -3.1, 0);
    put(b, f, 'tonkruege', 1.4, 0.12, -3.2, 0);
    put(b, f, 'kofferradio', 5.4, 1.1, -3.0, 0);
    b.locker(f, -6.35, 0.12, -1.0, Math.PI / 2);
  });
  for (const [x, z, y] of [
    [-16.4, -46.2, 0.05],
    [1.4, -46.6, -0.08],
  ] as const) {
    // Tapchan: Holzpodest mit Teppich, an drei Seiten ein niedriges Gelaender
    const g = b.frame(x, z, y);
    b.box(g, 'woodD', 0, 0.4, 0, 2.8, 0.1, 2.2, { tint: [0.52, 0.36, 0.24] });
    for (const s of [-1, 1])
      for (const t of [-1, 1]) b.box(g, 'woodD', s * 1.3, 0.2, t * 1.0, 0.12, 0.4, 0.12, { tint: [0.46, 0.32, 0.2] });
    b.box(g, 'cloth', 0, 0.47, 0, 2.5, 0.03, 1.9, { tint: [0.7, 0.18, 0.14] });
    for (const [cx, cz, w, d] of [
      [0, -1.05, 2.8, 0.06],
      [-1.36, 0, 0.06, 2.1],
      [1.36, 0, 0.06, 2.1],
    ] as const)
      b.box(g, 'woodD', cx, 0.68, cz, w, 0.36, d, { tint: [0.5, 0.35, 0.22] });
    b.box(g, 'woodD', 0, 0.62, 0.1, 0.9, 0.05, 0.6, { tint: [0.56, 0.4, 0.26] });
    b.solid(g, 0, 0, 2.8, 2.2, 0, 0.85, { see: true });
    leafTree(b, x + 2.6, z - 2.2, 6.4, [0.14, 0.19, 0.08]);
  }
}
/** Brothof: Lehmoefen an drei Ausgaben, Backstube, Handrad fuer die beiden Osttore. */
function breadYard(b: WorldBuilder): void {
  clay(
    b,
    [11, -40],
    [50, -40],
    [
      { at: 9, w: 2.6 },
      { at: 32.4, w: 2.4, low: true },
    ],
  );
  clay(b, [11, -40], [11, -62], [{ at: 8, w: 2.4 }]);
  b.label('НОНВОЙХОНА · ХЛЕБ', 30, -46, 8);
  b.landmarks.push({ x: 30, z: -50, name: 'ХЛЕБ' });
  const H = hall(b, 27, -57.4, 0, {
      w: 12,
      d: 7,
      h: 4.0,
      mat: 'plasterY',
      tint: [0.92, 0.78, 0.56],
      name: 'Пекарня',
      lit: 0.8,
      front: [
        { x: 3.4, y: 0.08, w: 1.6, h: 2.4, k: 'hole' },
        { x: -2.6, y: 0.95, w: 2.4, h: 1.5, k: 'win3', lit: true },
      ],
      left: [{ x: 0.6, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }],
      rooms: [{ x0: -5.7, x1: 5.7, z0: -3.2, z1: 3.2, h: 3, floor: 'concF', dado: DADO.none, wall: 'tileW' }],
      gaps: [
        { x0: 2.6, x1: 4.2, z0: 3.2, z1: 3.5, h: 2.3, door: 'wood' },
        { x0: -6, x1: -5.7, z0: -0.05, z1: 1.25, sill: 0.95, h: 1.35 },
      ],
    }),
    f = H.f;
  b.lamp(H.F, 3.4, 2.9, 1.0, AMBER, 8, 9);
  b.within(H.zone, () => {
    b.vault('window', new Frame(f.x, f.y + 0.12, f.z, 0), -5.85, 0.6, -Math.PI / 2, 1.2, 0.95, 0.9);
    for (const x of [-3.6, -1.2]) {
      b.lathe(
        f,
        'plaster2',
        x,
        -2.2,
        [
          [1.0, 0.1],
          [1.05, 0.7],
          [0.7, 1.15],
          [0.5, 1.2],
        ],
        14,
        CLAY,
      );
      b.rod(f, 'glow', x, 1.14, -2.2, 0.46, 0.46, 0.04, 14, [1, 0.4, 0.12]);
      b.solid(f, x, -2.2, 2, 2, 0, 1.2, { see: true });
      b.lamp(f, x, 1.7, -2.2, [1, 0.5, 0.2], 6, 6);
    }
    table(b, f, 2.4, 0.12, -1.4, 0, 0);
    for (let i = 0; i < 5; i++) b.rod(f, 'cloth', 1.96 + i * 0.22, 0.95, -1.4 + (i % 2) * 0.24, 0.13, 0.15, 0.06, 10, [1.1, 0.72, 0.34]);
    put(b, f, 'korb', 4.9, 0.12, -2.6, 0.4);
    b.locker(f, 5.35, 0.12, 0.2, -Math.PI / 2);
  });
  // Drei Ausgaben, jede mit eigenem Ofen und Nummer
  for (const [i, x, z] of [
    [0, 15.6, -57.6],
    [1, 38.4, -57.8],
    [2, 38.6, -45.4],
  ] as const) {
    const g = b.frame(x, z, i === 2 ? Math.PI : 0);
    b.box(g, 'woodG', 0, 0.45, 0, 2.6, 0.9, 0.8, { tint: [0.56, 0.44, 0.3] });
    b.box(g, 'woodD', 0, 0.92, 0, 2.7, 0.05, 0.9, { tint: [0.64, 0.48, 0.32] });
    b.solid(g, 0, 0, 2.6, 0.8, 0, 1, { see: true });
    awning(
      b,
      g,
      0,
      2.7,
      -0.9,
      3.2,
      1.8,
      (
        [
          [0.62, 0.16, 0.12],
          [0.14, 0.3, 0.5],
          [0.66, 0.48, 0.12],
        ] as RGB[]
      )[i],
    );
    for (const s of [-1, 1]) b.box(g, 'woodG', s * 1.5, 1.35, 0.6, 0.07, 2.7, 0.07, { tint: [0.4, 0.33, 0.25] });
    b.sign(g, `ОКНО ${i + 1}`, 'shop', 0, 2.3, 0.62, 1.3, 0.34);
    for (let k = 0; k < 6; k++)
      b.rod(g, 'cloth', -0.9 + (k % 3) * 0.32, 0.98 + Math.floor(k / 3) * 0.06, -0.1, 0.13, 0.15, 0.06, 10, [1.1, 0.72, 0.34]);
    b.use('bote' + i, g, 0.6, 1.1, 0.44, 0);
    baseLight(b, g, 0, 2.6, 0.2, AMBER, 8, 8);
  }
  // Handrad an der Ostmauer: zwei Ketten, zwei Tore
  const R = b.frame(49.6, -50.4, -Math.PI / 2);
  b.box(R, 'mgreen', 0, 1.25, 0.05, 2.6, 1.5, 0.1, { tint: [0.3, 0.38, 0.36] });
  b.sign(R, 'ВОРОТА', 'plate', 0, 2.24, 0.12, 1.2, 0.26);
  b.sign(R, 'СВЕТ', 'plate', -0.7, 0.72, 0.12, 0.7, 0.18);
  b.sign(R, 'НАВЕС', 'plate', 0.7, 0.72, 0.12, 0.7, 0.18);
  b.use('radA', R, -0.7, 1.2, 0.16, 0);
  b.use('radB', R, 0.7, 1.2, 0.16, 0);
  baseLight(b, R, 0, 2.7, 0.5, [1, 0.8, 0.5], 8, 8);
  b.locker(b.frame(12, -60.8, 0), 0, 0, 0);
}
/** Marktkontor: Modell des Basars mit den acht Gittern. */
function office(b: WorldBuilder): void {
  const H = hall(b, 41, 33.6, 0, {
      w: 10,
      d: 8,
      h: 4,
      mat: 'plasterY',
      tint: [0.94, 0.86, 0.68],
      name: 'Контора рынка',
      lit: 0.8,
      front: [
        { x: -2.4, y: 0.08, w: 1.6, h: 2.4, k: 'hole' },
        { x: 1.8, y: 0.95, w: 2.6, h: 1.6, k: 'win3', lit: true },
      ],
      left: [{ x: 0.6, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }],
      rooms: [{ x0: -4.7, x1: 4.7, z0: -3.7, z1: 3.7, h: 3, floor: 'woodF', dado: DADO.ochre }],
      gaps: [
        { x0: -3.2, x1: -1.6, z0: 3.7, z1: 4, h: 2.3, door: 'wood' },
        { x0: -5, x1: -4.7, z0: -0.05, z1: 1.25, sill: 0.95, h: 1.35 },
      ],
    }),
    f = H.f;
  b.sign(H.F, 'КОНТОРА РЫНКА', 'shop', -2.4, 2.86, 0.05, 2.6, 0.34);
  b.lamp(H.F, -2.4, 2.7, 1.0, AMBER, 9, 10);
  b.label('КОНТОРА', 41, 33.6, 8);
  b.landmarks.push({ x: 41, z: 34, name: 'КОНТОРА' });
  b.within(H.zone, () => {
    b.vault('window', new Frame(f.x, f.y + 0.12, f.z, 0), -4.85, 0.6, -Math.PI / 2, 1.2, 0.95, 0.9);
    // Modelltisch: vier Zeilen, acht Tore, daneben Brunnen und Kolonnade
    const g = f.sub(1.0, 0.12, -1.8);
    b.box(g, 'woodD', 0, 0.78, 0, 2.6, 0.06, 1.7, { tint: [0.54, 0.4, 0.27] });
    for (const x of [-1.15, 1.15])
      for (const z of [-0.7, 0.7]) b.box(g, 'woodD', x, 0.38, z, 0.08, 0.76, 0.08, { tint: [0.48, 0.34, 0.24] });
    b.box(g, 'plaster2', 0, 0.82, 0, 2.4, 0.02, 1.5, { tint: [0.7, 0.62, 0.46] });
    for (let i = 0; i < 5; i++) b.rod(g.sub(-0.8 + i * 0.4, 0.9, -0.05, 0), 'plaster2', 0, 0, 0, 0.17, 0.19, 0.12, 8, [0.86, 0.8, 0.66]);
    for (const x of [-0.72, -0.24, 0.24, 0.72]) for (const z of [-0.42, 0.34]) b.box(g, 'chrome', x, 0.88, z, 0.2, 0.09, 0.02);
    b.rod(g, 'enamel', 0, 0.85, 0.58, 0.1, 0.1, 0.04, 8, BLUE);
    b.solid(g, 0, 0, 2.6, 1.7, 0, 0.9, { see: true });
    b.use('modell', g, 0, 1.05, 0.88, 0);
    baseLight(b, g, 0, 2.5, 0.2, [1, 0.82, 0.54], 7, 7);
    desk(b, f, -3.4, 0.12, -2.6, 0, true);
    b.locker(f, 4.35, 0.12, 2.4, -Math.PI / 2);
    put(b, f, 'zeitstapel', 4.2, 0.12, -3.2, 0.3);
    put(b, f, 'ausweisbrett', 2.6, 0.12, 3.66, Math.PI);
  });
}
export const level: LevelDef = {
  num: 15,
  id: 'l15',
  slug: '15-tashkent',
  date: '2. Oktober 1976, 00:35',
  seed: 1976151,
  city: { de: 'Taschkent', en: 'Tashkent', ru: 'Ташкент' },
  title: { de: 'Der Markt schließt', en: 'The Market Is Closing', ru: 'Базар закрывается' },
  mechanicText: {
    de: 'Der Markt wird kleiner, solange du darin bist.',
    en: 'The market shrinks while you are inside.',
    ru: 'Базар сжимается, пока ты внутри.',
  },
  intro: {
    de: 'Jemand schlug zweimal auf Blech. Dann war ein Weg weniger da.',
    en: 'Someone rapped twice on tin. Then there was one path less.',
    ru: 'Кто-то дважды ударил по жести. И одним проходом стало меньше.',
  },
  outro: {
    de: 'Der Markt war zu. Nur ein Gitter ging langsam wieder hoch.',
    en: 'The market was shut. Only one shutter slowly rose again.',
    ru: 'Базар был закрыт. Лишь одна решётка медленно поднялась снова.',
  },
  exitText: {
    de: 'Durch das Osttor zum Trolleybus 4!',
    en: 'Through the east gate to trolleybus 4!',
    ru: 'Через восточные ворота к троллейбусу 4!',
  },
  env: {
    fog: [0.088, 0.074, 0.06],
    fogDensity: 0.0135,
    skyTop: [0.022, 0.026, 0.052],
    skyLow: [0.13, 0.1, 0.078],
    hemiSky: [0.5, 0.46, 0.46],
    hemiGround: [0.32, 0.25, 0.17],
    hemi: 0.54,
    moon: [0.86, 0.82, 0.72],
    moonInt: 0.58,
    moonDir: [0.46, 0.66, 0.4],
    weather: 'clear',
    precip: 0,
    wind: [0.4, 0.2],
    wet: 0.05,
    snowCover: 0,
    groundTex: 'gravel_floor',
    roadTex: 'asphalt_02',
    paveTex: 'square_concrete_pavers',
    pathTex: 'concrete_pavers',
    sat: 1.0,
    tint: [1.06, 1.0, 0.92],
    gain: 1.12,
    ambience: 'amb_city',
    echo: 0.4,
    vis: 34,
  },
  civil: 1.2,
  terrain: { half: 70, base, drift: 0.05, berm: 0, ground: 'gravel', pathSurf: 'stone', roadSurf: 'asphalt' },
  mods: { sight: 0.84, hearing: 0.88 },
  night,
  mission: (h, n, v, s) => new Tashkent(h, n, v, s),
  build(b) {
    b.path('road', 7, [-56, 46], [49, 46]);
    b.path('road', 8, [57.6, 62], [57.6, -8], [58.4, -24], [66, -42], [84, -56]);
    b.plaza('pave', [-24, 20], [24, 20], [24, 41], [-24, 41]);
    b.plaza('pave', [-26, -20], [26, -20], [26, 16], [-26, 16]);
    b.path('pave', 5, [28, 18], [42, 9], [49, 9]);
    b.path('pave', 4, [28, -2], [39, -4], [40, -18]);
    b.path('pave', 4, [39, -4], [42, 8]);
    b.path('pave', 4, [-46, 40], [-34, 20], [-29, -2]);
    b.path('pave', 3.4, [-29, -2], [-29, -27], [29.2, -27], [29.2, -2]);
    b.path('pave', 3, [29, -27], [45, -27], [45, -10], [42, 4]);
    b.path('pave', 3, [-44, -38], [49, -38]);
    b.path('pave', 2.6, [-32.8, -27], [-32.8, -44]);
    b.path('pave', 2.6, [-8.6, -27], [-8.6, -46]);
    b.path('pave', 2.6, [21.4, -27], [21.4, -46]);
    b.path('pave', 2.4, [-24, -39], [-24, -61]);
    b.path('pave', 2.4, [9, -39], [9, -61]);
    for (const [x0, x1] of [[-42, 48]])
      b.box(b.frame((x0 + x1) / 2, ARYK.z, 0, 0), 'flat', 0, -ARYK.h + 0.03, 0, x1 - x0, 0.02, 0.7, { tint: [0.04, 0.06, 0.07] });
    for (const x of [-32.8, -8.6, 21.4, 45]) {
      // Bohlen ueber der Rinne: hier geht es trocken hinueber
      const g = b.frame(x, ARYK.z, 0, 0);
      b.box(g, 'woodG', 0, 0.02, 0, 2.6, 0.1, 6, { tint: [0.5, 0.4, 0.3] });
      b.walk(g, 0, 0, 2.6, 6.2, 0.07, 0.07, 'wood');
      b.solid(g, 0, 0, 2.5, 4.4, -1.6, -0.06, { see: true });
    }
    dyeYard(b);
    teaYard(b);
    breadYard(b);
    office(b);
    // ------------------------------------------------ Ueberdachter Basar
    const M = b.frame(0, -2, 0, 0),
      W = 52,
      D = 36;
    b.mapRect('culture', M, 0, 0, W, D);
    b.label('БОЗОР · БАЗАР', 0, -2, 12);
    // Dach aus fuenf flachen Tonnen, dazwischen Oberlichter
    for (let i = 0; i < 5; i++) {
      const x = -W / 2 + (i + 0.5) * (W / 5),
        w = W / 5;
      for (let k = 0; k < 6; k++) {
        const a = -1 + k / 3,
          c = -1 + (k + 1) / 3,
          y = (q: number): number => 5.4 + 1.5 * Math.sqrt(Math.max(0, 1 - q * q * 0.95));
        b.quad(
          M,
          'corr',
          [x + (a * w) / 2, y(a), D / 2],
          [x + (c * w) / 2, y(c), D / 2],
          [x + (c * w) / 2, y(c), -D / 2],
          [x + (a * w) / 2, y(a), -D / 2],
          { tint: [0.46, 0.44, 0.4] },
        );
        b.quad(
          M,
          'plaster2',
          [x + (a * w) / 2, y(a) - 0.05, -D / 2],
          [x + (c * w) / 2, y(c) - 0.05, -D / 2],
          [x + (c * w) / 2, y(c) - 0.05, D / 2],
          [x + (a * w) / 2, y(a) - 0.05, D / 2],
          { tint: [0.6, 0.56, 0.46] },
        );
      }
      for (const s of [-1, 1]) {
        const f = M.sub(x, 0, (s * D) / 2, s > 0 ? 0 : Math.PI);
        b.prism(
          f,
          'plaster2',
          [
            [-w / 2, 4.6],
            [w / 2, 4.6],
            [w / 2, 5.5],
            [w * 0.3, 6.5],
            [0, 6.9],
            [-w * 0.3, 6.5],
            [-w / 2, 5.5],
          ],
          -0.15,
          0.02,
          { tint: CREAM },
        );
        tiles(b, f, 0, 5.2, 0.06, w - 0.6, 0.6);
      }
    }
    b.roofMask(M, 0, 0, W, D, 5);
    // Seitenwaende mit je einer Oeffnung, die nie geschlossen wird
    for (const s of [-1, 1]) {
      for (const [z0, z1] of [
        [-D / 2, -2.2],
        [2.2, D / 2],
      ] as const) {
        b.box(M, 'plaster2', (s * W) / 2, 2.4, (z0 + z1) / 2, 0.3, 4.8, z1 - z0, { tint: CREAM });
        b.solid(M, (s * W) / 2, (z0 + z1) / 2, 0.3, z1 - z0, 0, 5);
      }
      b.box(M, 'plaster2', (s * W) / 2, 4.1, 0, 0.3, 1.4, 4.4, { tint: CREAM });
      const f = M.sub((s * W) / 2, 0, 0, (s * Math.PI) / 2);
      b.sign(f, 'ВСЕГДА ОТКРЫТО', 'plate', 0, 3.75, 0.17, 2, 0.3);
      tiles(b, f, -9.4, 2.6, 0.17, 7, 0.7);
      tiles(b, f, 9.4, 2.6, 0.17, 7, 0.7);
      panjara(b, f, -9.4, 0.6, 0.2, 7, 1.5);
      panjara(b, f, 9.4, 0.6, 0.2, 7, 1.5);
    }
    // Stirnseiten: vier Tore je Seite mit Rollgittern, dazwischen Mauerpfeiler
    for (const s of [1, -1]) {
      const z = s > 0 ? D / 2 : -D / 2;
      let x0 = -W / 2;
      for (const x of [...ROW, W / 2 + 2.3]) {
        const x1 = x - 2.3;
        b.box(M, 'plaster2', (x0 + x1) / 2, 2.4, z, x1 - x0, 4.8, 0.4, { tint: CREAM });
        b.solid(M, (x0 + x1) / 2, z, x1 - x0, 0.4, 0, 5);
        if (x < W / 2) b.box(M, 'plaster2', x, 3.95, z, 4.6, 1.7, 0.4, { tint: CREAM });
        x0 = x + 2.3;
      }
      for (const x of ROW) {
        b.barrier(M.sub(x, 0, z, 0), 0, 0, 4.6, 0.3, 0, 3);
        const f = M.sub(x, 0, z + s * 0.21, s > 0 ? 0 : Math.PI);
        tiles(b, f, 0, 3.6, 0.02, 4.4, 0.42);
      }
    }
    // Zwischen den Zeilen stehen Staende Ruecken an Ruecken; in der Mitte bleibt ein Quergang
    const cl: RGB[] = [
      [0.62, 0.16, 0.12],
      [0.14, 0.3, 0.5],
      [0.66, 0.48, 0.12],
      [0.16, 0.38, 0.26],
    ];
    for (const [k, x] of [-12, 0, 12].entries())
      for (const [z0, z1] of [
        [-15.4, -3],
        [3, 14.6],
      ] as const) {
        b.box(M, 'woodG', x, 1.2, (z0 + z1) / 2, 0.12, 2.4, z1 - z0, { tint: [0.46, 0.38, 0.28] });
        b.solid(M, x, (z0 + z1) / 2, 0.14, z1 - z0, 0, 2.4);
        for (let z = z0 + 1.6; z < z1 - 0.8; z += 3.1)
          for (const s of [-1, 1]) stall(b, M, x + s * 1.15, z, (s * Math.PI) / 2, cl[(k + Math.round(z) + (s > 0 ? 1 : 0) + 40) % 4], 2.6);
      }
    for (const s of [-1, 1])
      for (const [z0, z1] of [
        [-15.4, -3.4],
        [3.4, 14.6],
      ] as const)
        for (let z = z0 + 1.6; z < z1 - 0.8; z += 3.1) stall(b, M, s * 24.6, z, (-s * Math.PI) / 2, cl[(Math.round(z) + 41) % 4], 2.6);
    for (const x of [-12, 0, 12]) for (const z of [-2.4, 2.4]) pillar(b, M, x, z, 5.4, 0.26, 'plaster2', CREAM);
    // Innenbrunnen am Schnittpunkt der Quergaenge
    b.lathe(
      M,
      'plaster2',
      0,
      0,
      [
        [1.05, 0],
        [1.05, 0.5],
        [0.95, 0.54],
        [0.88, 0.46],
        [0.88, 0.12],
      ],
      8,
      CREAM,
    );
    b.rod(M, 'flat', 0, 0.36, 0, 0.88, 0.88, 0.02, 8, [0.05, 0.12, 0.16]);
    b.lathe(
      M,
      'enamel',
      0,
      0,
      [
        [0.2, 0.3],
        [0.1, 0.9],
        [0.34, 1.02],
        [0.02, 1.06],
      ],
      8,
      BLUE,
    );
    b.solid(M, 0, 0, 1.9, 1.9, 0, 0.9, { see: true, ry: 0.39 });
    // Paketausgabe mitten in jeder Zeile
    ROW.forEach((x, i) => {
      const f = M.sub(x, 0, -8, 0);
      b.box(f, 'woodD', 0, 0.45, -0.3, 1.5, 0.9, 0.7, { tint: [0.56, 0.42, 0.3] });
      b.box(f, 'woodD', 0, 0.92, -0.3, 1.6, 0.05, 0.8, { tint: [0.66, 0.5, 0.36] });
      b.solid(f, 0, -0.3, 1.5, 0.7, 0, 1, { see: true });
      b.use('row' + i, f, 0, 1.2, 0.08, 0);
      b.sign(f, `РЯД ${i + 1}`, 'plate', 0, 0.55, 0.07, 0.8, 0.22);
      for (const z of [-8, 8]) {
        const q = M.sub(x, 0, z, 0);
        b.cyl(q, 'flat', 0, 5.2, 1.2, 0.012, 0.012, 2.2, 4, [0.1, 0.1, 0.1], false);
        b.lathe(
          q,
          'enamel',
          0,
          1.2,
          [
            [0.34, 4.0],
            [0.1, 4.18],
            [0.04, 4.3],
          ],
          12,
          [0.2, 0.28, 0.24],
        );
        b.box(q, 'glow', 0, 3.98, 1.2, 0.18, 0.06, 0.18, { tint: [1, 0.8, 0.5] });
        b.lamp(q, 0, 3.8, 1.2, AMBER, 15, 12, { cone: true, group: i === 2 && z > 0 ? 'flick' : '' });
      }
    });
    for (const [x, z, y] of [
      [-23.4, -16.8, 0],
      [23.4, -16.8, 0],
      [13.2, 16.6, Math.PI],
    ] as const)
      b.locker(M, x, 0, z, y);
    // ------------------------------------------------ Platz mit trockenem Brunnen
    const F = b.frame(0, 31, 0, 0);
    b.lathe(
      F,
      'plaster2',
      0,
      0,
      [
        [4.4, 0],
        [4.4, 0.55],
        [4.1, 0.6],
        [3.9, 0.5],
        [3.9, 0.1],
      ],
      8,
      CREAM,
    );
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) * (Math.PI / 4);
      tiles(b, F.sub(Math.sin(a) * 4.08, 0, Math.cos(a) * 4.08, a), 0, 0.3, 0.02, 2.9, 0.36);
    }
    b.lathe(
      F,
      'enamel',
      0,
      0,
      [
        [0.9, 0.06],
        [0.5, 0.3],
        [0.3, 1.2],
        [1.4, 1.5],
        [1.5, 1.62],
        [0.2, 1.56],
        [0.16, 2.3],
        [0.02, 2.4],
      ],
      12,
      BLUE,
    );
    b.quad(F, 'tileW', [-3.9, 0.09, 3.9], [3.9, 0.09, 3.9], [3.9, 0.09, -3.9], [-3.9, 0.09, -3.9], { tint: [0.4, 0.56, 0.7] });
    b.solid(F, 0, 0, 7.4, 7.4, 0, 0.7, { see: true, ry: 0.4 });
    b.landmarks.push({ x: 0, z: 31, name: 'ФОНТАН' });
    // Haendlerin mit Stoffen
    const T = b.frame(9.6, 28.4, 0, 0);
    b.box(T, 'woodG', 0, 0.42, -0.5, 2.6, 0.84, 0.9, { tint: [0.5, 0.4, 0.3] });
    b.solid(T, 0, -0.5, 2.6, 0.9, 0, 0.9, { see: true });
    for (let i = 0; i < 7; i++)
      // Stoffballen liegen der Tiefe nach nebeneinander
      b.disc(
        T,
        'cloth',
        -1 + i * 0.33,
        0.94,
        -0.5,
        0.1,
        0.7,
        12,
        [
          [1.2, 0.3, 0.2],
          [0.3, 0.6, 1.2],
          [1.3, 1.0, 0.3],
          [0.3, 0.9, 0.5],
        ][i % 4] as RGB,
      );
    awning(b, T, 0, 2.7, -1.2, 3.2, 1.7, [0.6, 0.18, 0.3]);
    for (const s of [-1, 1]) b.box(T, 'woodG', s * 1.5, 1.35, -1.1, 0.07, 2.7, 0.07, { tint: [0.4, 0.33, 0.25] });
    b.use('trader', T, 0.5, 1.05, 0.02, 0);
    baseLight(b, T, 0, 2.4, 0.2, AMBER, 9, 9);
    // Zwei Zugaenge: links bunte Markisen, rechts der Saeulengang
    for (let i = 0; i < 4; i++) {
      const f = b.frame(-31, 30 - i * 5, Math.PI / 2, 0);
      awning(b, f, 0, 3, -1.4, 4.4, 2.6, cl[i]);
      for (const s of [-1, 1])
        for (const z of [-1.3, 1.1]) b.box(f, 'woodG', s * 2.1, 1.3, z, 0.07, 2.6, 0.07, { tint: [0.4, 0.33, 0.25] });
      if (i % 2) stall(b, f, 0, -1.6, 0, cl[(i + 1) % 4], 2.4);
    }
    const C = b.frame(31, 24, 0, 0);
    for (let i = 0; i < 6; i++) for (const s of [-1.9, 1.9]) pillar(b, C, s, -12 + i * 4.4, 4.2, 0.26, 'plaster2', [0.9, 0.84, 0.7]);
    b.box(C, 'concrete', 0, 4.35, -1, 5.2, 0.3, 25, { tint: CREAM });
    for (const s of [-1, 1]) tiles(b, C.sub(s * 2.62, 0, -1, (s * Math.PI) / 2), 0, 4.35, 0, 24, 0.34);
    b.roofMask(C, 0, -1, 5.2, 25, 4.2);
    for (let i = 0; i < 3; i++) b.lamp(C, 0, 3.9, -9 + i * 8, WHITEL, 12, 11);
    // ------------------------------------------------ Tauschstelle am Osttor
    const K = kiosk(b, 40, -21, 0, 'КАССА · ПАТТА', [0.2, 0.44, 0.6]);
    baseLight(b, K, 0, 2.7, 1.5, AMBER, 8, 9);
    exitGate(b, 50, 9, -Math.PI / 2, { title: 'ТРОЛЛЕЙБУС 4', mat: 'plasterY', tint: [0.94, 0.86, 0.66], w: 4.4, h: 3.8 });
    busStop(b, 47, 16.4, -Math.PI / 2, 'ЧОРСУ БОЗОРИ', { modern: true });
    for (const x of [-20, 6]) {
      const f = b.frame(x, 41.4, 0, 0);
      b.sign(f, 'ТОШКЕНТ · ТАШКЕНТ', 'street', 0, 2.2, 0.02, 2.2, 0.4);
      b.box(f, 'metal', 0, 1.1, 0, 0.07, 2.2, 0.07, { tint: [0.5, 0.52, 0.52] });
    }
    // Aryki: schmale Rinnen am Strassenrand, darueber Trittplatten
    for (const z of [42, 50]) {
      const f = b.frame(-4, z, 0, 0);
      for (const s of [-1, 1]) b.box(f, 'concrete', 0, 0.05, s * 0.36, 100, 0.12, 0.14, { tint: [0.7, 0.66, 0.56] });
      b.box(f, 'flat', 0, 0.012, 0, 100, 0.02, 0.58, { tint: [0.05, 0.06, 0.07] });
      for (let x = -46; x < 50; x += 12) b.box(f, 'concrete', x, 0.1, 0, 1.6, 0.06, 0.9, { tint: [0.74, 0.7, 0.6] });
    }
    // ------------------------------------------------ Haeuser mit Sonnengittern, Maulbeerbaeume
    for (const [x, z, y, len, fl, t] of [
      [-34, 56, Math.PI, 30, 4, [0.92, 0.84, 0.68]],
      [2, 56, Math.PI, 34, 4, [0.86, 0.86, 0.8]],
      [36, 56, Math.PI, 26, 4, [0.94, 0.8, 0.64]],
      [-50, 4, Math.PI / 2, 36, 4, [0.9, 0.86, 0.74]],
    ] as [number, number, number, number, number, RGB][]) {
      const H = block(b, x, z, y, {
        len,
        d: 10,
        style: 'plaster',
        floors: fl,
        tint: t,
        lit: 0.24,
        entries:
          x === 2
            ? [{ bay: 3, num: 2, dado: DADO.blue, name: 'Подъезд 2' }]
            : x === -50
              ? [{ bay: 5, num: 5, dado: DADO.ochre, name: 'Подъезд 5' }]
              : [],
      });
      const f = H.front(0, 0.5);
      for (let i = 0; i < Math.floor(len / 8); i++)
        panjara(b, f, -len / 2 + 5 + i * 8, 3.9, 0, 5.2, 5.4, i % 2 ? CREAM : [0.62, 0.74, 0.8]);
    }
    for (const [x, z] of [
      [-18, 38],
      [18, 38],
      [-20, 24],
      [20, 24],
      [47.6, 24],
      [-40, 30],
      [-38, -14],
      [34, -14],
      [0, -29.6],
      [-20, -29.6],
      [15, -29.6],
      [-38, -30],
      [36, -30],
    ] as const)
      leafTree(b, x, z, 6.6 + b.r() * 1.6, [0.14, 0.19, 0.08]);
    for (const [x, z, y] of [
      [-8, 38.4, 0],
      [8, 38.4, 0],
      [-7, 24.6, Math.PI],
      [36, 20, -Math.PI / 2],
    ] as const)
      bench(b, x, z, y);
    sodaMachine(b, b.frame(-14, 22, Math.PI), 0, 0);
    phoneBooth(b, b.frame(24, 40, 0), 0, 0);
    truck(b, 4, -24.4, 0.04, [0.3, 0.42, 0.5]);
    car(b, -30, 44.4, 0.02, [0.7, 0.66, 0.52]);
    trash(b, b.frame(-4, 21.6, 0), 0, 0);
    b.locker(b.frame(-33, -22, 0.2), 0, 0, 0);
    b.locker(b.frame(44.6, -10, -Math.PI / 2), 0, 0, 0);
    b.locker(b.frame(44, 24, -Math.PI / 2), 0, 0, 0);
    b.locker(b.frame(-42.8, 22, Math.PI / 2), 0, 0, 0);
    notice(b, b.frame(-27, -1.4, -Math.PI / 2), 6, 1.7, -0.8, 0, 1.4, 1, 'ҚОИДА');
    loudspeaker(b, -16, 34, 0);
    loudspeaker(b, 34, -4, 0);
    // Nordostmauer mit zwei Toren: Handrad im Brothof
    for (const [x0, x1] of [
      [26.1, 27.4],
      [31.0, 43.2],
      [46.8, 50],
    ]) {
      const g = b.frame((x0 + x1) / 2, -23.6, 0);
      b.box(g, 'plaster2', 0, 1.5, 0, x1 - x0, 3.2, 0.44, { tint: CLAY });
      b.solid(g, 0, 0, x1 - x0, 0.46, -1, 3.2);
      b.mapPolys.push({
        kind: 'fence',
        pts: [
          [x0, -23.6],
          [x1, -23.6],
        ],
        w: 1.2,
      });
    }
    b.box(b.frame(26.2, -21.8, 0), 'plaster2', 0, 1.5, 0, 0.4, 3.2, 3.8, { tint: CLAY });
    b.solid(b.frame(26.2, -21.8, 0), 0, 0, 0.42, 3.8, -1, 3.2);
    for (const [x, t] of [
      [45, 'СВЕТ'],
      [29.2, 'НАВЕС'],
    ] as const) {
      b.barrier(b.frame(x, -23.6, 0), 0, 0, 3.6, 0.3, 0, 3);
      const g = b.frame(x, -23.6, Math.PI);
      b.box(g, 'plaster2', 0, 3.4, 0, 4.4, 0.5, 0.6, { tint: CREAM });
      b.sign(g, t, 'plate', 0, 3.42, 0.32, 1.2, 0.28);
      baseLight(b, g, 1.2, 3.3, 0.8, AMBER, x > 40 ? 12 : 5, 9);
    }
    // Stoffbahnen ueber dem gedeckten Umweg an der Ostseite
    for (let i = 0; i < 4; i++) awning(b, b.frame(29.2, -20.4 + i * 4.4, 0, 0), 0, 3, -1.4, 4.2, 2.8, cl[i]);
    lampRow(b, [-46, 41.2], [46, 41.2], 6, 0.4, { kind: 1, h: 4.4, int: 22, color: WHITEL, range: 14 });
    lamps(
      b,
      [
        [-13, 28, 0],
        [14, 33, 0],
        [-33, 8, Math.PI / 2],
        [-33, -12, Math.PI / 2],
        [36, -6, 0],
        [46, 4.4, 0],
        [-12, -23.4, 0],
        [18, -23.4, 0],
        [36, 13, 0],
        [-36, -38.8, 0],
        [-12, -38.8, 0],
        [15, -38.8, 0],
        [40, -38.8, 0],
        [-24, -52, Math.PI / 2],
        [9, -52, Math.PI / 2],
        [-3, -50, 0],
        [26, -49, 0],
      ],
      { kind: 1, h: 3.6, int: 17, range: 13, color: AMBER },
    );
    perimeter(
      b,
      [
        [50, 5.7],
        [50, -62.4],
        [-45, -62.4],
        [-45, -13.6],
      ],
      'concrete',
      2.6,
    );
    perimeter(
      b,
      [
        [50, 12.3],
        [50, 51],
      ],
      'concrete',
      2.6,
    );
    perimeter(
      b,
      [
        [-45, 21.8],
        [-45, 32],
        [-56, 32],
        [-56, 51],
      ],
      'concrete',
      2.6,
    );
    for (const [x0, x1] of [
      [-56.2, -48.6],
      [-19.4, -14.6],
      [19.5, 23.4],
      [48.6, 50.2],
    ] as const)
      perimeter(
        b,
        [
          [x0, 51.4],
          [x1, 51.4],
        ],
        'concrete',
        2.6,
      );
    for (const [x, z, y, w, h] of [
      [-34, -84, 0, 44, 14],
      [96, 10, 1.5, 60, 20],
      [-98, 20, 1.57, 50, 18],
      [-20, 92, 3.1, 60, 18],
    ] as const)
      farBlock(b, x, z, y, w, h, 12, 0.2, [0.44, 0.38, 0.3]);
    // Drei Tiefen: niedrige Altstadt, Kuppeln der Medrese, dahinter die Tschimgan-Berge im Dunst
    farRidge(b, {
      r: 230,
      from: -80,
      to: 96,
      h: (d) => 34 + 13 * Math.sin(d * 0.05 + 0.4) + 7 * Math.sin(d * 0.15 + 1) + 3 * Math.sin(d * 0.37),
      haze: 0.78,
      jag: 3,
      step: 2.4,
    });
    skyline(b, { r: 100, from: -70, to: 74, h: [4, 8], haze: 0.24, lit: 0.12, roof: 'flat', gap: 0.12 });
    skyline(b, { r: 134, from: -80, to: 84, h: [8, 19], haze: 0.44, lit: 0.1, roof: 'mixed', gap: 0.16 });
    skyline(b, { r: 120, from: 104, to: 252, h: [9, 20], haze: 0.42, lit: 0.1, roof: 'flat', gap: 0.12 });
    farDome(b, [12, 118, 0], 15, 0.36);
    farDome(b, [18, 122, 0], 11, 0.38);
    farDome(b, [-42, 140, 0], 17, 0.5);
    street(b, LIFE);
    b.spawn = { x: -42, y: 0.3, z: 39.4, yaw: -Math.PI / 2 };
    b.batteries.push(
      { x: 38, y: 0.3, z: -26 },
      { x: -38, y: 0.3, z: -6 },
      { x: 48, y: 0.3, z: 41 },
      { x: -43, y: 0.3, z: -42 },
      { x: 48, y: 0.3, z: -60 },
    );
    b.patrol = [
      at(b, 0, 21),
      at(b, -18, 8),
      at(b, -6, -1),
      at(b, 6, 8),
      at(b, 18, -1),
      at(b, 30, -2),
      at(b, 36, -27),
      at(b, -2, -28),
      at(b, -29, -12),
      at(b, -30, 4),
      at(b, 28, 20),
      at(b, 0, 38),
      at(b, -24, -44),
      at(b, -8, -44),
      at(b, 9, -56),
      at(b, 26, -48),
    ];
    b.watch = [
      at(b, -10, 24),
      at(b, 12, 24),
      at(b, 34, 4),
      at(b, -30, 12),
      at(b, 20, -27),
      at(b, -18, -1),
      at(b, 40, 16),
      at(b, -24, 38),
      at(b, 24, 34),
      at(b, -24, -25),
      at(b, -34, -48),
      at(b, 0, -38),
      at(b, 34, -48),
      at(b, 46, -30),
    ];
  },
};
