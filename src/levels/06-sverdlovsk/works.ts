import { Frame, type WorldBuilder } from '../../world/builder';
import { hall, row } from '../../world/kit-building';
import { DADO, notice, radiator, railing } from '../../world/kit-interior';
import { bench, board, bus, car, crates, fence, kiosk, rails, spruce, tree, truck, AMBER, SODA, WHITEL } from '../../world/kit-props';
import { timeClock, worksBell } from '../../world/kit-devices';
import { coats, desk, factoryLamp, lamps, shelfRow, table, water } from '../common';
import { put } from '../../world/life';
import { farIset, lancet, trolley, whiteTower } from '../../world/kit-ural';
import type { RGB } from '../../world/materials';

const S = Math.PI / 4;
/** u entlang der Hauptstrasse nach Nordosten, v nach Nordwesten */
const D = (u: number, v: number): [number, number] => [(u - v) * 0.7071, (-u - v) * 0.7071];
/** Stadtteich im Nordwesten: Ufermauer laeuft auf diesen beiden Linien */
export const POND = { x: -61, z: -61, y: -0.85 };
export const pondBase = (x: number, z: number): number => {
  const k = Math.min(POND.x - x, POND.z - z);
  return k <= 0 ? 0 : -2.4 * Math.min(1, k / 1.2);
};

/**
 * Die Werksseite (Nachtrag 0.17, §2): vier Eingaenge, die sich verschieden anfuehlen. Haupttor offen und hell, Gleistor dunkel
 * und weich, Wartungsgang auf Metall, aber verborgen, Passierstelle leise und mit Stempeluhr.
 */
export function worksFence(b: WorldBuilder): void {
  const at = (u: number): [number, number] => D(u, -16);
  fence(b, [[-6, 92], at(-60)], 'concrete', 2.8);
  fence(b, [at(-60), at(-37.2)], 'concrete', 2.8);
  fence(b, [at(-30.8), at(-19.9)], 'concrete', 2.8);
  fence(b, [at(-16.1), at(-4)], 'concrete', 2.8);
  fence(b, [at(12), at(39.3)], 'concrete', 2.8);
  fence(b, [at(48.7), at(100)], 'concrete', 2.8);
}
export function works(b: WorldBuilder): void {
  railGate(b);
  tunnel(b);
  passGate(b);
  machineHall(b);
  pond(b);
  // Wahrzeichen am Wohnheim, von der Haustuer aus zu sehen
  whiteTower(b, ...D(-93, 23), S + 0.2);
  trolley(b, new Frame(0, 0, 0, S), [-106, -84, -62, -43, -21, -1, 16, 28, 48, 70, 92], [-1.6, 1.6], 6.3);
  farIset(b, -58, 150, 0.5);
}
/** Tor 3: Die Werkbahn biegt von der Strasse ab und verschwindet in der Maschinenhalle. */
function railGate(b: WorldBuilder): void {
  const g = new Frame(...([D(-34, -16)[0], 0, D(-34, -16)[1]] as const), S);
  for (const s of [-1, 1]) {
    b.box(g, 'concrete', s * 2.9, 2.3, 0, 0.5, 4.6, 0.5, { tint: [0.62, 0.6, 0.57] });
    b.solid(g, s * 2.9, 0, 0.5, 0.5, 0, 4.6);
    // Fluegel aus Winkelstahl, nach aussen aufgeschoben
    const q = g.sub(s * 4.1, 0, 1.1, s * 0.5);
    b.box(q, 'metal', 0, 1.35, 0, 2.5, 0.08, 0.06, { tint: [0.3, 0.3, 0.3] });
    b.box(q, 'metal', 0, 2.4, 0, 2.5, 0.08, 0.06, { tint: [0.3, 0.3, 0.3] });
    b.box(q, 'metal', 0, 0.3, 0, 2.5, 0.08, 0.06, { tint: [0.3, 0.3, 0.3] });
    for (let i = 0; i < 7; i++) b.box(q, 'metal', -1.2 + i * 0.4, 1.35, 0, 0.035, 2.1, 0.035, { tint: [0.3, 0.3, 0.3] });
    b.solid(q, 0, 0, 2.5, 0.12, 0, 2.5, { see: true });
  }
  b.box(g, 'metal', 0, 4.5, 0, 6.3, 0.22, 0.26, { tint: [0.28, 0.3, 0.29] });
  b.sign(g.sub(0, 0, 0, Math.PI), 'ВОРОТА 3 · ПУТЬ', 'street', 0, 4.1, 0.16, 2.8, 0.44);
  b.sign(g.sub(0, 0, 0, Math.PI), 'БЕРЕГИСЬ ПОЕЗДА', 'dark', 0, 3.6, 0.16, 2.2, 0.28);
  b.lamp(g, 2.9, 4.5, 0.5, SODA, 10, 9);
  b.label('ВОРОТА 3', g.x + 3, g.z + 3, 9, S);
  rails(b, [D(-50, -2.6), D(-43, -3.6), D(-37.4, -8.4), D(-34.4, -14), [-10.4, 40.6], [-9, 47.6]], true);
  b.path('path', 3, D(-36, -7), D(-34.2, -16), [-10.2, 41], [-9, 47]);
  put(b, g.sub(-4.6, 0, 3.4), 'gleisbock', 0, 0, 0, 0.3);
}
/** Tor 4: niedriger Wartungsgang mit Rohren und Metallrost. Laut, aber niemand sieht hinein. */
function tunnel(b: WorldBuilder): void {
  const [x, z] = D(-18, -22),
    H = hall(b, x, z, S, {
      w: 3.6,
      d: 23.4,
      h: 2.9,
      mat: 'rough',
      tint: [0.62, 0.58, 0.54],
      roofMat: 'sheet',
      name: 'Теплотрасса',
      lit: 0,
      plinth: 0,
      front: [{ x: 0, y: 0.05, w: 1.6, h: 2.25, k: 'hole' }],
      back: [{ x: 0, y: 0.05, w: 1.6, h: 2.25, k: 'hole' }],
      left: [
        { x: -6, y: 1.9, w: 0.9, h: 0.4, k: 'vent' },
        { x: 6, y: 1.9, w: 0.9, h: 0.4, k: 'vent' },
      ],
      rooms: [{ x0: -1.5, x1: 1.5, z0: -11.4, z1: 11.4, h: 2.55, floor: 'metal', wall: 'rough', tint: [0.54, 0.5, 0.46], dado: DADO.none }],
      gaps: [
        { x0: -0.75, x1: 0.75, z0: 11.4, z1: 11.7, h: 2.15, door: 'steel' },
        { x0: -0.75, x1: 0.75, z0: -11.7, z1: -11.4, h: 2.15, door: 'steel' },
      ],
      plan: { lamps: false },
    }),
    g = H.f;
  b.sign(H.B, 'ТЕПЛОТРАССА · ВХОД 4', 'street', 0, 2.55, 0.04, 2.4, 0.34);
  b.sign(H.F, 'ВЫХОД 4', 'plate', 0, 2.5, 0.04, 0.9, 0.24);
  b.lamp(H.B, 0.9, 2.5, 0.8, AMBER, 7, 8);
  b.lamp(H.F, 0.9, 2.5, 0.8, SODA, 7, 8);
  b.within(H.zone, () => {
    for (const y of [0.55, 1.05, 2.2])
      b.tube(
        g,
        'sheet',
        [
          [-1.18, y, -11.1],
          [-1.18, y, 11.1],
        ],
        y > 2 ? 0.12 : 0.19,
        9,
        y > 2 ? [0.5, 0.3, 0.22] : [0.6, 0.57, 0.52],
      );
    b.solid(g, -1.24, 0, 0.52, 22.4, 0, 1.3, { see: true });
    for (const z0 of [-8, 0, 8]) factoryLamp(b, g, 0.2, 2.42, z0, AMBER, 5.5);
    b.prop('power_box_01', g, 1.46, 1.4, 4, -Math.PI / 2, { s: 1 });
    b.sign(g, 'НЕ ШУМЕТЬ: МЕТАЛЛ', 'paper', 1.48, 1.6, -7.4, 0.5, 0.34, -Math.PI / 2);
    b.locker(g, 1.16, 0.12, -2.6, -Math.PI / 2);
  });
}
/** Tor 2: Passierstelle mit Drehkreuz, Garderobe und der Uhr, die die Schicht ruft. Ohne Tuerblaetter: Die Schicht laeuft hindurch. */
function passGate(b: WorldBuilder): void {
  const [x, z] = D(44, -16),
    H = hall(b, x, z, S + Math.PI, {
      w: 9.4,
      d: 7,
      h: 3.7,
      mat: 'brickR',
      tint: [0.72, 0.56, 0.48],
      name: 'Проходная № 2',
      lit: 0.9,
      front: [
        { x: -2.4, y: 0.08, w: 1.7, h: 2.3, k: 'hole' },
        { x: 1.6, y: 1.1, w: 3.6, h: 1.4, k: 'ribbon', lit: true },
      ],
      back: [
        { x: 2.4, y: 0.08, w: 1.7, h: 2.3, k: 'hole' },
        { x: -1.6, y: 1.1, w: 3.6, h: 1.4, k: 'ribbon', lit: true },
      ],
      rooms: [
        { x0: -4.4, x1: -0.3, z0: -3.2, z1: 3.2, h: 2.9, floor: 'lino', dado: DADO.green },
        { x0: 0, x1: 4.4, z0: -3.2, z1: 3.2, h: 2.9, floor: 'lino', dado: DADO.ochre },
      ],
      gaps: [
        { x0: -3.25, x1: -1.55, z0: 3.2, z1: 3.5, h: 2.25 },
        { x0: -3.25, x1: -1.55, z0: -3.5, z1: -3.2, h: 2.25 },
        { x0: -0.3, x1: 0, z0: -2.6, z1: -1.2, h: 2.15, door: 'wood' },
      ],
    }),
    g = H.f;
  b.sign(H.F, 'ПРОХОДНАЯ № 2', 'neon', 0, 3.1, 0.06, 5, 0.56);
  b.sign(H.B, 'ПРОХОДНАЯ № 2', 'dark', 0, 3.05, 0.05, 3.2, 0.34);
  b.label('ПРОХОДНАЯ', x + 4, z + 4, 9, S);
  b.lamp(H.F, -2.4, 2.9, 1.2, AMBER, 10, 11);
  b.lamp(H.B, 2.4, 2.9, 1.2, AMBER, 9, 10);
  b.within(H.zone, () => {
    // Drehkreuz: ein Arm laesst die Haelfte frei
    b.box(g, 'metal', -0.72, 0.62, 0.4, 0.5, 1, 0.9, { tint: [0.34, 0.4, 0.37] });
    b.solid(g, -0.72, 0.4, 0.5, 0.9, 0, 1.3, { see: true });
    b.cyl(g, 'chrome', -1.1, 0.12, 0.4, 0.05, 0.05, 1, 8, [0.6, 0.6, 0.6]);
    for (const a of [0, 2.1, 4.2]) b.box(g.sub(-1.1, 1, 0.4, a), 'chrome', 0.3, 0, 0, 0.56, 0.04, 0.04, { tint: [0.66, 0.66, 0.66] });
    notice(b, g, -4.36, 1.8, 1.6, Math.PI / 2, 1.6, 1, 'ПРОПУСК ПРЕДЪЯВИ');
    desk(b, g, 2.6, 0.12, 1.7, Math.PI, true);
    b.locker(g, 4.05, 0.12, -1.2, -Math.PI / 2);
    coats(b, g, 1.6, 0.12, -3.14, 0, 5);
    radiator(b, g, 2.6, 0.12, 3.16, Math.PI);
  });
  timeClock(b, g.sub(-4.36, 0.12, -1.4, Math.PI / 2), [g.px(-2.6, -2), g.pz(-2.6, -2)], [D(20, -10)[0], D(20, -10)[1]]);
  b.path('path', 2.4, D(43, -7), D(42, -12), D(42, -20), D(38, -28), [44, 8]);
}
/** Mechanische Werkhalle am Ende des Gleises: Drehbaenke in Reihe, Werkzeugausgabe, Meisterbuero, drei Ausgaenge. */
function machineHall(b: WorldBuilder): void {
  const H = hall(b, -8, 54, Math.PI, {
      w: 20,
      d: 14,
      h: 7,
      mat: 'brickR',
      tint: [0.66, 0.52, 0.46],
      roof: 'barrel',
      name: 'Механический цех',
      lit: 0.7,
      front: [
        { x: 1, y: 0.05, w: 4.2, h: 4.2, k: 'hole' },
        { x: -6, y: 1.8, w: 4.6, h: 3.6, k: 'factory', lit: true },
        { x: 7, y: 1.8, w: 3.6, h: 3.6, k: 'factory', lit: true },
      ],
      left: [
        { x: -4.2, y: 1.8, w: 3.6, h: 3.6, k: 'factory', lit: true },
        { x: 2.4, y: 0.08, w: 1.6, h: 2.3, k: 'hole' },
      ],
      right: [{ x: 0, y: 1.8, w: 4, h: 3.6, k: 'factory' }],
      back: [{ x: -7.4, y: 0.08, w: 1.6, h: 2.3, k: 'hole' }, ...row(3, 20, 1.8, 3.4, 3.6, 'factory', { skip: [0], lit: true })],
      rooms: [
        { x0: -9.6, x1: 3.9, z0: -6.6, z1: 6.6, h: 6.4, wall: 'brickR', floor: 'concF', tint: [0.62, 0.54, 0.5], dado: DADO.none },
        { x0: 4.2, x1: 9.6, z0: 0.3, z1: 6.6, h: 3.1, floor: 'metal', wall: 'sheet', tint: [0.58, 0.6, 0.57], dado: DADO.none },
        { x0: 4.2, x1: 9.6, z0: -6.6, z1: 0, h: 3.1, floor: 'lino', dado: DADO.blue },
      ],
      gaps: [
        { x0: -1.1, x1: 3.1, z0: 6.6, z1: 7, h: 4.1 },
        { x0: -10, x1: -9.6, z0: 1.65, z1: 3.15, h: 2.2, door: 'steel' },
        { x0: 3.9, x1: 4.2, z0: 2.4, z1: 4, h: 2.2, door: 'steel' },
        { x0: 3.9, x1: 4.2, z0: -4.2, z1: -2.7, h: 2.15, door: 'wood' },
        { x0: 6.65, x1: 8.15, z0: -7, z1: -6.6, h: 2.2, door: 'steel' },
      ],
      plan: { lamps: false },
    }),
    g = H.f;
  b.sign(H.F, 'МЕХАНИЧЕСКИЙ ЦЕХ', 'neon', 0, 6.1, 0.08, 8, 0.72);
  b.label('МЕХ. ЦЕХ', -8, 54, 11);
  b.lamp(H.F, 1, 4.5, 1.6, SODA, 16, 14);
  rails(b, [
    [-9, 47.2],
    [-9, 58.4],
  ]);
  b.within(H.zone, () => {
    for (const x of [-7, -2.4, 2.2]) for (const z of [-3.6, 3.4]) factoryLamp(b, g, x, 5, z, x < 0 ? WHITEL : SODA, 13);
    factoryLamp(b, g, 7, 2.85, 3.4, AMBER, 7);
    factoryLamp(b, g, 7, 2.85, -3.4, AMBER, 7);
    // Drehbaenke: Bett, Spindelkasten, Futter, Support; zwei Reihen mit Gasse
    for (const [x, z] of [
      [-7.2, -4.6],
      [-7.2, -1.8],
      [-3.6, -4.6],
      [-3.6, -1.8],
      [-7.2, 4.8],
    ] as const) {
      b.box(g, 'mgreen', x, 0.5, z, 2.5, 0.76, 0.62, { tint: [0.42, 0.52, 0.46] });
      b.box(g, 'mgreen', x - 0.88, 1.12, z, 0.7, 0.5, 0.6, { tint: [0.46, 0.56, 0.5] });
      b.box(g, 'metal', x + 0.3, 0.98, z, 0.42, 0.2, 0.7, { tint: [0.34, 0.36, 0.36] });
      b.rod(g.sub(x - 0.42, 1.16, z, 0), 'chrome', 0, 0, 0, 0.15, 0.15, 0.14, 12, [0.5, 0.5, 0.5]);
      b.box(g, 'chrome', x + 0.2, 1.16, z, 1.1, 0.07, 0.07, { tint: [0.62, 0.6, 0.56] });
      b.solid(g, x, z, 2.5, 0.72, 0, 1.4, { see: true });
    }
    // Hallenkran unter dem Dach, Haken ueber dem Gleis
    b.box(g, 'enamel', -2.9, 5.85, 0.6, 13, 0.36, 0.42, { tint: [0.62, 0.42, 0.08] });
    b.rod(g, 'metal', 1, 4.7, 0.6, 0.015, 0.015, 2, 6, [0.2, 0.2, 0.2]);
    b.box(g, 'metal', 1, 3.6, 0.6, 0.2, 0.34, 0.12, { tint: [0.3, 0.26, 0.2] });
    // Flachwagen mit Radsatz auf dem Gleis
    b.box(g, 'woodG', 1, 0.95, -1.4, 2.3, 0.16, 4.4, { tint: [0.5, 0.42, 0.34] });
    b.box(g, 'metal', 1, 0.72, -1.4, 1.7, 0.26, 4.2, { tint: [0.26, 0.26, 0.26] });
    b.solid(g, 1, -1.4, 2.3, 4.4, 0, 1.25, { see: true });
    for (const z of [-2.7, -0.3]) b.disc(g.sub(0.5, 1.42, z, 0.3), 'metal', 0, 0, 0, 0.42, 0.12, 16, [0.36, 0.34, 0.33]);
    worksBell(b, g.sub(3.86, 0.12, 5.3, -Math.PI / 2), [g.px(1, 5.6), g.pz(1, 5.6)], [-14, 34]);
    notice(b, g, 3.86, 2, -0.8, -Math.PI / 2, 2.2, 1.2, 'ПЛАН СМЕНЫ');
    b.locker(g, -9.2, 0.12, -0.2, Math.PI / 2);
    crates(b, g.sub(-8.2, 0.12, 6), 0, 0, 0.2);
    // Werkzeugausgabe
    shelfRow(b, g, 5, 9.2, 0.12, 6.2, Math.PI, 3, 'steel_frame_shelves_01');
    b.prop('bench_vice_01', g, 9, 1, 1.4, -Math.PI / 2, { s: 1.2 });
    b.box(g, 'woodD', 9.1, 0.55, 1.9, 0.8, 0.9, 2.6, { tint: [0.46, 0.34, 0.24] });
    b.solid(g, 9.1, 1.9, 0.8, 2.6, 0, 1.1, { see: true });
    b.locker(g, 5, 0.12, 0.72, 0);
    // Meisterbuero mit Plakat
    b.poster(5, g, 9.57, 1.6, -3.6, -Math.PI / 2, 'Meisterbüro im mechanischen Werk');
    desk(b, g, 5.6, 0.12, -1.2, Math.PI, true);
    table(b, g, 7.6, 0.12, -2.2, 0.2);
  });
  b.path('path', 2.6, [4, 56], [8, 46], [20, 42], [40, 40]);
  b.path('path', 2.2, [-15.4, 62], [-16, 70], [-6, 72]);
  lamps(
    b,
    [
      [5, 47, 0.6],
      [-17.6, 66, 1.2],
    ],
    { kind: 0, color: SODA, int: 26 },
  );
}
/** Stadtteich: gemauertes Ufer, Promenade, Bootsstation und das Haus Sewastjanow als begehbarer Gewerkschaftspalast. */
function pond(b: WorldBuilder): void {
  const { x: X, z: Z, y } = POND;
  water(b, -190, X - 0.3, -190, Z - 0.3, y);
  b.plaza('pave', [-92, Z + 0.2], [X + 0.2, Z + 0.2], [X + 0.2, -92], [X + 6.4, -92], [X + 6.4, Z + 6.4], [-92, Z + 6.4]);
  // Ufermauer mit Gelaender auf beiden Schenkeln, am Ende an die Stadtmauer angeschlossen
  const wall = (f: Frame, L: number): void => {
    b.box(f, 'graniteW', 0, -1.1, 0, L, 2.3, 0.6, { tint: [0.6, 0.58, 0.57] });
    b.box(f, 'concrete', 0, 0.1, 0, L + 0.1, 0.16, 0.76, { tint: [0.68, 0.67, 0.64] });
    b.solid(f, 0, 0, L, 0.5, -3, 1.3, { see: true });
    railing(
      b,
      f,
      [
        [-L / 2 + 0.1, 0.18, 0],
        [L / 2 - 0.1, 0.18, 0],
      ],
      1,
      0.34,
      false,
    );
    for (let q = -L / 2; q <= L / 2 + 0.1; q += 5) {
      b.box(f, 'graniteW', q, 0.72, 0, 0.44, 1.2, 0.44, { tint: [0.64, 0.62, 0.6] });
      b.box(f, 'concrete', q, 1.36, 0, 0.56, 0.1, 0.56, { tint: [0.7, 0.69, 0.66] });
    }
  };
  wall(new Frame(-76.3, 0, Z, 0), 30);
  wall(new Frame(X, 0, -76.3, Math.PI / 2), 30);
  b.mapPolys.push({
    kind: 'fence',
    pts: [
      [-91.3, Z],
      [X, Z],
      [X, -91.3],
    ],
    w: 1,
  });
  // Eisschollen: Ende April bricht es auf
  const o = new Frame(0, y + 0.03, 0, 0);
  for (let i = 0; i < 46; i++) {
    const a = X - 3 - b.r() * 60,
      c = Z - 3 - b.r() * 60,
      r = 0.8 + b.r() * 2.6,
      n = 6 + Math.floor(b.r() * 3),
      p: [number, number, number][] = Array.from({ length: n }, (_, k) => {
        const w = (k / n) * 6.283,
          q = r * (0.7 + b.r() * 0.4);
        return [a + Math.cos(w) * q, 0, c + Math.sin(w) * q];
      }),
      pos = p.flat(),
      idx: number[] = [];
    for (let k = 1; k < n - 1; k++) idx.push(0, k + 1, k);
    b.mesh(
      o,
      'snow',
      pos,
      p.flatMap(() => [0, 1, 0]),
      p.flatMap((v) => [v[0] / 3, v[2] / 3]),
      idx,
      [0.72, 0.78, 0.84],
    );
  }
  sevastyanov(b);
  kiosk(b, -71, Z + 4.9, Math.PI, 'ЛОДКИ', [0.5, 0.66, 0.74]);
  for (const [x, z, w] of [
    [-82, Z + 1.7, Math.PI],
    [-66.4, Z + 1.7, Math.PI],
    [X + 1.7, -70, -Math.PI / 2],
    [X + 1.7, -82, -Math.PI / 2],
  ] as const)
    bench(b, x, z, w);
  lamps(
    b,
    [
      [-86, Z + 3.6, Math.PI],
      [-63, Z + 3.8, Math.PI * 0.75],
      [X + 3.6, -75, -Math.PI / 2],
      [X + 3.6, -88, -Math.PI / 2],
    ],
    { kind: 1, int: 26 },
  );
  const T = board(b, -58.4, -51.6, 0.5, 'ГОРОДСКОЙ ПРУД', 2.2);
  b.sign(T, '← БЕЛАЯ БАШНЯ · ДВОРЕЦ ТРУДА →', 'street', 0, 1.5, 0.03, 1.8, 0.3);
  b.path('path', 2.6, [-62, -46], [-60, -54]);
  b.path('path', 2.4, [-76, -44], [-70, -53]);
  for (const [x, z] of [
    [-84, -47],
    [-73, -49.6],
    [-50.6, -57],
    [-34, -60],
    [-33, -88],
  ])
    (b.r() < 0.5 ? spruce : tree)(b, x, z, 6 + b.r() * 2, true);
  car(b, -50.2, -60.6, -0.5, [0.08, 0.09, 0.1], true);
  bus(b, ...D(-76, -2.9), S, [0.72, 0.62, 0.3]);
  truck(b, 14, 50, 1.2, [0.34, 0.36, 0.3]);
  truck(b, 20.5, 31, -0.7, [0.22, 0.34, 0.38]);
}
function sevastyanov(b: WorldBuilder): void {
  const mint: RGB = [0.62, 0.78, 0.68],
    trim: RGB = [0.97, 0.95, 0.9],
    H = hall(b, -43.4, -76.4, -Math.PI / 2, {
      w: 24,
      d: 11,
      h: 8.6,
      mat: 'plaster2',
      tint: mint,
      name: 'Дворец труда',
      kind: 'culture',
      lit: 0.5,
      front: [
        { x: 2, y: 0.08, w: 1.9, h: 2.5, k: 'hole' },
        { x: -9, y: 0.95, w: 1.3, h: 1.35, k: 'hole' },
      ],
      back: [{ x: 8, y: 0.08, w: 1.5, h: 2.2, k: 'hole' }],
      rooms: [
        { x0: -3, x1: 7, z0: -1.6, z1: 5.2, h: 3.8, floor: 'parq', dado: DADO.red },
        { x0: -11.6, x1: -3.35, z0: -1.6, z1: 5.2, h: 3.2, floor: 'parq', dado: DADO.ochre },
        { x0: -11.6, x1: 7, z0: -5.2, z1: -1.95, h: 3, floor: 'lino', dado: DADO.green },
      ],
      gaps: [
        { x0: 1.1, x1: 2.9, z0: 5.2, z1: 5.5, h: 2.4, door: 'wood', double: true },
        { x0: -3.35, x1: -3, z0: 1.2, z1: 2.7, h: 2.2, door: 'wood' },
        { x0: 4.2, x1: 5.7, z0: -1.95, z1: -1.6, h: 2.2, door: 'wood' },
        { x0: -10.6, x1: -9.1, z0: -1.95, z1: -1.6, h: 2.2, door: 'wood' },
        { x0: -8.75, x1: -7.25, z0: -5.5, z1: -5.2, h: 2.15, door: 'steel' },
        { x0: -9.65, x1: -8.35, z0: 5.2, z1: 5.5, h: 1.35, sill: 0.95 },
      ],
    }),
    F = H.F;
  // Neugotische Haut: Spitzbogen, Zinnenkranz, Eckturm mit Kuppel
  for (let i = 0; i < 9; i++) {
    const x = -10.4 + i * 2.3;
    if (i !== 5 && x < 8.6 && Math.abs(x + 9) > 1.1) lancet(b, F, x, 1.1, 0.95, 1.6, b.r() < 0.6, trim);
    if (x < 8.6) lancet(b, F, x, 4.9, 0.95, 1.7, b.r() < 0.4, trim);
    b.box(F, 'plaster2', x + 1.15, 4.2, 0.08, 0.2, 8.2, 0.16, { tint: trim, skip: 'k' });
  }
  for (const s of [H.L, H.R]) for (const x of [-3.4, 0, 3.4]) lancet(b, s, x, 4.9, 0.95, 1.7, b.r() < 0.4, trim);
  for (const y of [4.25, 8.3]) b.box(F, 'plaster2', 0, y, 0.12, 24.1, 0.26, 0.26, { tint: trim, skip: 'k' });
  for (let i = 0; i < 20; i++) b.box(F, 'plaster2', -11.4 + i * 1.2, 9, -0.1, 0.6, 0.9, 0.3, { tint: trim });
  // Rundturm an der Uferecke
  const q = H.f.sub(10.6, 0, 4.4);
  b.lathe(
    q,
    'plaster2',
    0,
    0,
    [
      [2.9, 0],
      [2.9, 9.6],
      [3.15, 9.7],
      [3.15, 10.2],
      [2.7, 10.25],
    ],
    24,
    mint,
  );
  b.lathe(
    q,
    'sheet',
    0,
    0,
    [
      [2.75, 10.2],
      [2.6, 11.6],
      [1.9, 12.8],
      [0.9, 13.5],
      [0.35, 13.9],
      [0.3, 14.9],
      [0.01, 16.4],
    ],
    24,
    [0.44, 0.52, 0.47],
  );
  b.solid(q, 0, 0, 5.2, 5.2, -1, 10);
  for (let i = 0; i < 7; i++) {
    const a = -0.9 + i * 0.45,
      g = q.sub(Math.sin(a) * 2.9, 0, Math.cos(a) * 2.9, a);
    lancet(b, g, 0, 1.1, 0.7, 1.7, i === 3, trim);
    lancet(b, g, 0, 5, 0.7, 1.9, i % 3 === 1, trim);
  }
  b.sign(F, 'ДВОРЕЦ ТРУДА', 'gold', 2, 3.7, 0.22, 5, 0.44);
  b.lamp(F, 2, 3.1, 1.5, AMBER, 12, 12);
  b.lamp(F, 9, 0.9, 5.4, WHITEL, 20, 17, { kind: 'accent' });
  b.label('ДВОРЕЦ ТРУДА', -43.4, -76.4, 11, Math.PI / 2);
  b.landmarks.push({ x: -43.4, z: -76.4, name: 'ДВОРЕЦ' });
  b.vault('window', new Frame(H.f.x, H.f.y + 0.12, H.f.z, H.f.yaw), -9, 5.35, 0, 1.2, 0.95, 0.9);
  b.within(H.zone, () => {
    const g = H.f;
    b.sign(g, 'steel', 'mosaic', 2, 2.5, -1.57, 5, 2.2);
    b.poster(3, g, 6.97, 1.65, 2.6, -Math.PI / 2, 'Foyer des Gewerkschaftspalasts');
    coats(b, g, -2.97, 0.12, 4.2, Math.PI / 2, 5);
    b.prop('painted_wooden_bench', g, 5.6, 0.12, 4.6, Math.PI, { s: 1.1, box: [1.6, 0.6, 0.6] });
    desk(b, g, -6, 0.12, 3.2, -0.2, true);
    shelfRow(b, g, -11, -4.6, 0.12, -1.3, 0, 3);
    b.locker(g, -11.25, 0.12, 2.6, Math.PI / 2);
    b.locker(g, 6.65, 0.12, -3.6, -Math.PI / 2);
    notice(b, g, -2, 1.8, -5.17, 0, 2.4, 1.2, 'ПРОФСОЮЗНАЯ ЖИЗНЬ');
    radiator(b, g, 4.6, 0.12, 5.16, Math.PI);
  });
  b.path('path', 2.6, [-54, -78], [-49.5, -78.4]);
}
