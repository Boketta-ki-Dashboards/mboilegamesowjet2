import type { LevelDef } from '../types';
import { at } from '../types';
import { block, hall, row } from '../../world/kit-building';
import { DADO, radiator } from '../../world/kit-interior';
import {
  bench,
  car,
  fence,
  kiosk,
  loudspeaker,
  outdoorStairs,
  phoneBooth,
  retaining,
  sodaMachine,
  trash,
  tree,
  utility,
  AMBER,
  WHITEL,
} from '../../world/kit-props';
import { awning, carvedBalcony, cypress, leafTree, pillar, vine } from '../../world/kit-south';
import { baseLight } from '../../world/kit-light';
import { coats, desk, exitGate, farBlock, lampRow, lamps, perimeter, table, terrace, water } from '../common';
import { farBridge, farChurch, farMast, farRidge, motherOfGeorgia, skyline } from '../../world/kit-far';
import { put, street } from '../../world/life';
import { LIFE } from './life';
import { cableDrum, toolBoard, workShelf } from '../../world/kit-life';
import { smooth } from '../../engine/math';
import type { Frame, WorldBuilder } from '../../world/builder';
import type { RGB } from '../../world/materials';
import { LINES, Tbilisi, type Side } from './mission';
import { night } from './night';

/** Hoehen: Tal 0, Quergasse 5, Westhof 7,8, Oberhof 10,5, Grat 16. Suedlich der Kaimauer faellt die Stadt zum Fluss ab. */
const H3 = 16,
  H2 = 10.5,
  HW = 7.8,
  H1 = 5,
  WX = -21.6;
const up = (e: number, z: number): number => 1 - smooth(e - 0.6, e + 0.6, z);
const base = (x: number, z: number): number => {
  const w = 1 - smooth(WX - 0.6, WX + 0.6, x),
    k = (HW - H1) * w,
    q = x > -18.6 && x < 10.6 ? 53.4 : 62;
  return H1 * up(17.2, z) + k * up(6, z) + (H2 - H1 - k) * up(-14.8, z) + (H3 - H2) * up(-46, z) - 5 * smooth(q, q + 1.2, z);
};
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
  b.rod(f, 'metal', 0, 4.75, q * 2.0, 0.55, 0.55, 0.1, 18, [0.3, 0.3, 0.3]);
  baseLight(b, f, 1.6, 2.9, 2.4, s === 'low' ? WHITEL : [1, 0.7, 0.42], s === 'low' ? 13 : 8, 10);
}
/** Kaimauer am Fluss: die eine offene Seite des Talplatzes. */
function quay(b: WorldBuilder): void {
  retaining(
    b,
    [
      [-18.4, 52.4],
      [10.4, 52.4],
    ],
    -5,
    0,
    'stone',
    true,
    WALL,
  );
  water(b, -120, 120, 60, 104, -4.6);
  // Gegenufer: Mauer, dahinter Haeuser im Dunst und die Bruecke flussaufwaerts
  b.box(b.frame(0, 104, 0, 0), 'far', 0, -2.4, 0, 260, 5.4, 1, { tint: [0.34, 0, 0], skip: 'b' });
  skyline(b, { x: 0, z: 0, r: 122, from: 128, to: 236, h: [7, 17], haze: 0.42, lit: 0.13, roof: 'old', gap: 0.06 });
  skyline(b, { x: 0, z: 0, r: 160, from: 122, to: 242, y: 6, h: [9, 26], haze: 0.68, lit: 0.07, roof: 'mixed', gap: 0.04 });
  farBridge(b, -64, 62, -52, 116, 2.6, 0.4, 5);
}
/** Waerterhaus und Lager: drei moegliche Fundorte der Sicherung, alle im Westen der Stadt. */
function depot(b: WorldBuilder, k: number, x: number, z: number, yaw: number, ka: string, ru: string, zone: string): void {
  const W = hall(b, x, z, yaw, {
    w: 7.4,
    d: 5.6,
    h: 3.4,
    mat: k === 1 ? 'plaster' : k === 2 ? 'stone' : 'brickW',
    tint: k === 1 ? [0.78, 0.7, 0.58] : [0.86, 0.78, 0.66],
    roof: 'gable',
    name: zone,
    lit: 0.8,
    front: [
      { x: -1.9, y: 0.08, w: 1.4, h: 2.2, k: 'hole' },
      { x: 1.5, y: 1.1, w: 1.8, h: 1.3, k: 'win3', lit: true },
    ],
    left: [{ x: 0, y: 1.1, w: 1.4, h: 1.3, k: 'win3' }],
    rooms: [{ x0: -3.4, x1: 3.4, z0: -2.5, z1: 2.5, h: 2.7, floor: k === 2 ? 'concF' : 'woodF', dado: k === 1 ? DADO.green : DADO.blue }],
    gaps: [{ x0: -2.55, x1: -1.25, z0: 2.5, z1: 2.8, h: 2.15, door: 'wood' }],
  });
  duo(b, W.F, ka, ru, -1.9, 2.75, 0.05, 1.7);
  b.sign(W.F, 'АБВ'[k], 'plate', 0.2, 2.4, 0.05, 0.5, 0.56);
  b.lamp(W.F, -1.9, 2.5, 1.0, AMBER, 8, 9);
  b.within(W.zone, () => {
    const g = W.f;
    // Drei Sicherungen in einem offenen Faecherkasten: gleiche Groesse, verschiedene Zeichen
    const q = g.sub(1.2, 0, -2.44);
    b.box(q, 'woodD', 0, 1.42, 0.1, 1.5, 0.72, 0.2, { tint: [0.5, 0.36, 0.24] });
    b.box(q, 'flat', 0, 1.42, 0.205, 1.36, 0.58, 0.01, { tint: [0.7, 0.64, 0.5] });
    for (const i of [0, 1, 2]) {
      b.box(q, 'woodD', (i - 1) * 0.44, 1.27, 0.27, 0.36, 0.03, 0.14, { tint: [0.46, 0.33, 0.22] });
      b.use(`f${k}${i}`, q, (i - 1) * 0.44, 1.34, 0.27, 0);
    }
    b.sign(q, 'ЗАПАСНЫЕ', 'plate', 0, 1.86, 0.21, 0.9, 0.16);
    baseLight(b, q, 0, 2.4, 0.4, [1, 0.8, 0.5], 5, 6);
    b.locker(g, 3.05, 0.12, 1.3, -Math.PI / 2);
    if (k === 0) {
      desk(b, g, -0.9, 0.12, -1.8, 0, true);
      coats(b, g, -3.4, 0.12, -0.9, Math.PI / 2, 3);
      put(b, g, 'kontrolluhr', 0.3, 0.12, 2.48, Math.PI);
      put(b, g, 'teetisch', 1.9, 0.12, 1.9, Math.PI);
    } else if (k === 1) {
      put(b, g, 'holzstapel', -1.6, 0.12, -2.2, 0);
      put(b, g, 'kohlen', -2.6, 0.12, -0.6, Math.PI / 2);
      put(b, g, 'schlitten', 1.4, 0.12, 1.9, 0.2);
      put(b, g, 'leiter', -0.2, 0.12, -2.46, 0);
    } else {
      put(b, g, 'netze', -1.9, 0.12, -1.8, 0.2);
      put(b, g, 'tau', 1.7, 0.12, 1.7, 0);
      put(b, g, 'eimer', -3.0, 0.12, 0.6, Math.PI / 2);
    }
    radiator(b, g, 1.5, 0.12, 2.46, Math.PI);
  });
}
/** Unterwerk am Ostende der Quergasse: Sicherungsfeld, drei Abgaenge mit Anzeigen, offenes Hinterfenster. */
function substation(b: WorldBuilder): void {
  const E = hall(b, 47, 3, -Math.PI / 2, {
    w: 10,
    d: 7,
    h: 4.6,
    mat: 'brickR',
    tint: [0.8, 0.7, 0.62],
    name: 'Подстанция',
    lit: 0.5,
    front: [
      { x: -2.6, y: 0.08, w: 1.5, h: 2.2, k: 'hole' },
      { x: 2.2, y: 1.3, w: 2.6, h: 1.6, k: 'factory', lit: true },
    ],
    left: [{ x: 0.6, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }],
    rooms: [{ x0: -4.7, x1: 4.7, z0: -3.2, z1: 3.2, h: 3.6, floor: 'concF', dado: DADO.green }],
    gaps: [
      { x0: -3.35, x1: -1.85, z0: 3.2, z1: 3.5, h: 2.15, door: 'steel' },
      { x0: -5, x1: -4.7, z0: -0.05, z1: 1.25, sill: 0.95, h: 1.35 },
    ],
  });
  duo(b, E.F, 'ქვესადგური', 'ПОДСТАНЦИЯ', -2.6, 3.0, 0.05, 2.4);
  b.lamp(E.F, -2.6, 2.6, 1.1, WHITEL, 9, 10, { group: 'he' });
  b.within(E.zone, () => {
    const g = E.f,
      q = g.sub(-0.6, 0, -3.18);
    b.box(q, 'mgreen', 0, 1.5, 0.12, 1.5, 1.5, 0.24, { tint: [0.46, 0.52, 0.48] });
    for (const x of [-0.45, 0, 0.45]) {
      b.box(q, 'enamel', x, 1.5, 0.26, 0.16, 0.34, 0.05, { tint: [0.82, 0.8, 0.74] });
      if (x) b.rod(q, 'enamel', x, 1.5, 0.3, 0.032, 0.03, 0.12, 10, [0.9, 0.88, 0.82]);
    }
    b.sign(q, 'ПРЕДОХРАНИТЕЛИ', 'plate', 0, 2.1, 0.25, 1.3, 0.18);
    b.use('panel', q, 0, 1.5, 0.32, 0);
    baseLight(b, q, 0, 2.6, 0.4, [1, 0.8, 0.5], 5, 6);
    // Drei Abgaenge: Zeiger und Lampe zeigen den Kurzschluss, der Trennschalter sitzt darunter
    for (const i of [0, 1, 2]) {
      const h = g.sub(1.4 + i * 1.15, 0, -3.18);
      b.box(h, 'mgreen', 0, 1.1, 0.2, 0.95, 2.2, 0.4, { tint: [0.38, 0.44, 0.42] });
      b.solid(h, 0, 0.2, 0.95, 0.4, 0, 2.2);
      b.sign(h, String(i + 1), 'plate', 0, 2.02, 0.405, 0.24, 0.24);
      b.rod(h, 'enamel', 0, 1.7, 0.4, 0.17, 0.17, 0.02, 14, [0.9, 0.88, 0.8]);
      b.use('trenn' + i, h, 0, 1.12, 0.44, 0);
    }
    for (const x of [-3.6, -2.2]) {
      // Transformatoren hinter einem Gitter
      b.box(g, 'mpaint', x, 0.85, -2.3, 1.0, 1.4, 1.2, { tint: [0.42, 0.44, 0.42] });
      for (let k = 0; k < 5; k++) b.box(g, 'metal', x - 0.4 + k * 0.2, 0.8, -1.62, 0.05, 1.1, 0.12, { tint: [0.3, 0.32, 0.32] });
      for (const s of [-0.25, 0.25]) b.rod(g, 'enamel', x + s, 1.75, -2.3, 0.07, 0.05, 0.4, 8, [0.6, 0.36, 0.24]);
      b.solid(g, x, -2.2, 1.1, 1.5, 0, 1.9, { see: true });
    }
    b.spots.push({ kind: 'hum', x: g.px(-2.9, -2), y: g.y + 1, z: g.pz(-2.9, -2), zone: b.zone });
    b.locker(g, 4.35, 0.12, 1.9, -Math.PI / 2);
    put(b, g, 'isolatoren', 1.0, 0.12, 2.7, Math.PI);
    put(b, g, 'sicherungskasten', 2.6, 0.12, 3.18, Math.PI);
    put(b, g, 'sackkarre', -0.5, 0.12, 2.7, Math.PI);
    b.vault('window', g.sub(0, 0.12, 0), -4.85, 0.6, -Math.PI / 2, 1.2, 0.95, 0.9);
  });
}
/** Spannstation am Westende des Oberhofs: offene Maschinenhalle mit zwei Seilraedern. */
function tension(b: WorldBuilder): void {
  const M = hall(b, -48.5, -34.5, 0, {
    w: 15,
    d: 8,
    h: 5.4,
    mat: 'stone',
    tint: [0.84, 0.74, 0.6],
    name: 'Натяжная станция',
    lit: 0.4,
    front: [
      { x: -4.6, y: 1.3, w: 3, h: 2, k: 'factory', lit: true },
      { x: 0.6, y: 0.08, w: 3.4, h: 3.2, k: 'hole' },
      { x: 5.2, y: 1.3, w: 2.4, h: 2, k: 'factory' },
    ],
    right: [{ x: -1.6, y: 0.08, w: 1.4, h: 2.2, k: 'hole' }],
    rooms: [{ x0: -7.2, x1: 7.2, z0: -3.7, z1: 3.7, h: 4.4, floor: 'concF', dado: DADO.green }],
    gaps: [
      { x0: -1.1, x1: 2.3, z0: 3.7, z1: 4, h: 3.15 },
      { x0: 7.2, x1: 7.5, z0: 0.9, z1: 2.3, h: 2.15, door: 'steel' },
    ],
  });
  duo(b, M.F, 'დამჭიმი სადგური', 'НАТЯЖНАЯ СТАНЦИЯ', 0.6, 4.1, 0.05, 4);
  b.lamp(M.F, 0.6, 3.6, 1.4, AMBER, 11, 12);
  b.within(M.zone, () => {
    const g = M.f;
    for (const [i, x] of [
      [0, -3.4],
      [1, -0.2],
    ]) {
      // Lagerbock; das Rad selbst ist ein bewegliches Teil. Die Marke am Rahmen steht oben
      for (const s of [-1, 1])
        b.tube(
          g,
          'mgreen',
          [
            [x + s * 1.0, 0.12, -3.3],
            [x + s * 0.12, 1.86, -3.34],
          ],
          0.09,
          6,
          [0.36, 0.42, 0.4],
        );
      b.box(g, 'enamel', x, 3.24, -3.42, 0.2, 0.26, 0.06, { tint: [0.9, 0.86, 0.7] });
      b.sign(g, 'ЛП'[i], 'plate', x + 0.42, 3.24, -3.38, 0.26, 0.26);
      b.solid(g, x, -3.2, 2.5, 0.8, 0, 3.2, { see: true });
      b.use('rad' + i, g.sub(x, 0, -2.2), 0, 1.1, 0.1, 0);
      const c = g.sub(x, 0, -2.3);
      b.box(c, 'mgreen', 0, 0.5, 0, 0.44, 1.0, 0.36, { tint: [0.5, 0.56, 0.5] });
      b.solid(c, 0, 0, 0.44, 0.36, 0, 1.05, { see: true });
    }
    const k = g.sub(2.9, 0, -3.5);
    b.box(k, 'mpaint', 0, 0.8, 0.2, 0.9, 1.6, 0.4, { tint: [0.6, 0.3, 0.22] });
    b.solid(k, 0, 0.2, 0.9, 0.4, 0, 1.6);
    b.sign(k, 'ПУСК', 'plate', 0, 1.44, 0.41, 0.5, 0.2);
    b.use('kupplung', k, 0, 1.05, 0.44, 0);
    baseLight(b, k, 0, 2.7, 0.8, WHITEL, 9, 9);
    b.lamp(g, -1.8, 3.9, -0.6, WHITEL, 13, 11);
    b.box(g, 'glow', -1.8, 4.1, -0.6, 1.3, 0.05, 0.2, { tint: [1, 0.92, 0.72] });
    b.locker(g, 6.85, 0.12, -1.4, -Math.PI / 2);
    put(b, g, 'werkbank', -6.6, 0.12, 0.6, Math.PI / 2);
    put(b, g, 'trommel', 5.6, 0.12, -2.7, 0.1);
    put(b, g, 'eimer', -6.7, 0.12, 2.6, Math.PI / 2);
    put(b, g, 'manometer', 5.1, 0.12, -3.68, 0);
    put(b, g, 'packkisten', 4.6, 0.12, 2.9, Math.PI);
  });
}
/** Grat mit Aussichtsterrasse: Pavillon, Fernrohr, Bremsmast. */
function lookout(b: WorldBuilder): void {
  const P = b.frame(-4, -62, 0, H3);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.39;
    pillar(b, P, Math.sin(a) * 3.1, Math.cos(a) * 3.1, 3, 0.18, 'plaster2', [0.86, 0.8, 0.68]);
  }
  b.rod(P, 'plaster2', 0, 3.2, 0, 3.6, 3.6, 0.36, 16, [0.84, 0.78, 0.66]);
  b.rod(P, 'roof', 0, 4.0, 0, 3.7, 0.3, 1.3, 16, [0.5, 0.3, 0.22]);
  b.roofMask(P, 0, 0, 6.4, 6.4, 3.2);
  b.lamp(P, 0, 2.7, 0, AMBER, 9, 9);
  table(b, P, 0, 0, 0, 0.3, 2);
  // Bremsmast: der hoechste Punkt der Anlage, von der Treppe aus an der roten Lampe zu erkennen
  const M = b.frame(47, -61, 0, H3);
  b.box(M, 'concrete', 0, 0.12, 0, 2.2, 0.24, 2.2, { tint: [0.6, 0.58, 0.54] });
  for (const x of [-0.5, 0.5])
    for (const z of [-0.5, 0.5])
      b.tube(
        M,
        'mgreen',
        [
          [x * 1.5, 0.2, z * 1.5],
          [x * 0.5, 6.6, z * 0.5],
        ],
        0.06,
        5,
        [0.36, 0.42, 0.4],
      );
  for (const y of [1.6, 3.2, 4.8]) b.box(M, 'mgreen', 0, y, 0, 1.4 - y * 0.12, 0.07, 1.4 - y * 0.12, { tint: [0.34, 0.4, 0.38] });
  b.rod(M, 'metal', 0, 6.7, 0, 0.8, 0.8, 0.14, 16, [0.3, 0.3, 0.3]);
  b.solid(M, 0, 0, 1.6, 1.6, 0, 6, { see: true });
  const br = M.sub(0, 0, 0.86);
  b.box(br, 'metal', 0, 1.15, 0.1, 0.7, 1.1, 0.2, { tint: [0.4, 0.42, 0.4] });
  b.sign(br, 'ТОРМОЗ', 'plate', 0, 1.95, 0.08, 0.8, 0.2);
  b.use('brake', br, 0, 1.35, 0.26, 0);
  baseLight(b, br, 0, 2.5, 0.5, [1, 0.42, 0.26], 9, 11);
  // Niedrige Gartenmauer zwischen Aussicht und Osttreppe: aussen herum oder drueber
  lowWall(b, [28, -46.8], [28, -54.6]);
  lowWall(b, [28, -57.4], [28, -69.4]);
  b.vault('wall', b.frame(28, -51.4, Math.PI / 2, H3), 0, 0, 0, 1.8, 0.96);
}
/** Bruchsteinmauer, huefthoch, oben abgewetztes Holz an der Uebersteigstelle. */
function lowWall(b: WorldBuilder, a: [number, number], c: [number, number]): void {
  const L = Math.hypot(c[0] - a[0], c[1] - a[1]),
    f = b.frame((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, Math.atan2(-(c[1] - a[1]), c[0] - a[0]));
  b.box(f, 'stone', 0, 0.3, 0, L, 1.2, 0.42, { tint: [0.7, 0.6, 0.5] });
  b.box(f, 'concrete', 0, 0.93, 0, L + 0.04, 0.08, 0.5, { tint: [0.6, 0.57, 0.52] });
  b.solid(f, 0, 0, L, 0.44, -1, 0.97, { see: true });
  b.mapPolys.push({ kind: 'fence', pts: [a, c], w: 0.8 });
}
/** Hoelzerner Gang vor dem Haus an der Quergasse: Weg vom Westhof ueber die Koepfe der Leute zur Ostgasse. */
function gallery(b: WorldBuilder): void {
  const x0 = WX - 0.4,
    x1 = 10,
    z = -1.1,
    f = b.frame((x0 + x1) / 2, z, 0, 0),
    L = x1 - x0,
    wood: RGB = [0.6, 0.5, 0.36];
  b.box(f, 'woodG', 0, HW - 0.07, 0, L, 0.14, 1.9, { tint: wood });
  b.walk(f, 0, 0, L + 0.3, 1.9, HW, HW, 'wood');
  b.solid(f, 0.4, 0, L - 0.8, 1.9, HW - 0.2, HW - 0.04, { see: true });
  // Wange der Stuetzmauer unter dem Anfang
  b.box(b.frame(WX, z, 0, 0), 'brickW', 0, (H1 + HW) / 2 - 0.6, 0, 0.7, HW - H1 + 1, 2.2, { tint: [0.62, 0.52, 0.42] });
  b.solid(b.frame(WX, z, 0, 0), 0, 0, 0.8, 2.2, H1 - 1, HW - 0.08);
  for (const s of [-1, 1]) {
    const lo = s < 0 ? -L / 2 + 11.4 : -L / 2 + 0.8;
    // Zum Haus hin ist der Gang erst ab der Fassade geschuetzt, vorn durchgehend
    b.solid(f, (lo + L / 2) / 2, s * 0.92, L / 2 - lo, 0.08, HW, HW + 1.05, { see: true });
    b.box(f, 'woodG', (lo + L / 2) / 2, HW + 1.0, s * 0.92, L / 2 - lo, 0.08, 0.1, { tint: wood });
    if (s < 0) {
      b.solid(f, -L / 2 + 6.1, -0.92, 10.6, 0.08, HW, HW + 1.05, { see: true });
      b.box(f, 'woodG', -L / 2 + 6.1, HW + 1.0, -0.92, 10.6, 0.08, 0.1, { tint: wood });
    }
    for (let x = -L / 2 + 1; x < L / 2; x += 0.42) b.box(f, 'woodG', x, HW + 0.5, s * 0.92, 0.05, 0.92, 0.05, { tint: wood });
  }
  for (let x = -L / 2 + 1; x <= L / 2 - 0.2; x += 4.9) {
    // Pfosten tragen Boden und Dach; die Gasse darunter bleibt frei
    b.box(f, 'woodG', x, (H1 + HW + 2.7) / 2 - 0.1, 0.88, 0.16, HW + 2.7 - H1 + 0.2, 0.16, { tint: wood });
    b.solid(f, x, 0.88, 0.2, 0.2, H1 - 0.5, HW + 2.7, { see: true });
    for (const s of [-1, 1]) b.box(f, 'woodG', x + s * 0.42, HW + 2.35, 0.88, 0.9, 0.07, 0.07, { tint: wood, rz: s * -0.7 });
  }
  b.box(f, 'roof', 0, HW + 2.8, 0.1, L + 0.5, 0.1, 2.5, { tint: [0.5, 0.3, 0.22], rx: 0.1 });
  b.roofMask(f, 0, 0, L, 2.4, HW + 2.7);
  // Treppe hinab zur Ostgasse; der Lauf zeigt nach Osten
  outdoorStairs(b, x1 + 2.8, z, Math.PI / 2, 1.7, 5.6, H1, HW, 'woodG', 'wood');
  b.mapRect('stairs', f, 0, 0, L, 1.9);
  for (const x of [-9, 6]) b.lamp(f, x, HW + 2.3, 0.4, AMBER, 7, 8, { group: 'he' });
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
  terrain: { half: 78, base, drift: 0.05, berm: 0, ground: 'stone', pathSurf: 'stone', roadSurf: 'wet' },
  mods: { sight: 0.86, hearing: 0.9 },
  night,
  mission: (h, n, v, s) => new Tbilisi(h, n, v, s),
  build(b) {
    b.path('road', 7, [-50, 46], [49, 46]);
    b.path('road', 7, [57.6, 66], [57.6, 34], [60, 20], [70, 4], [90, -4]);
    b.plaza('pave', [-28, 24], [14, 24], [14, 41], [-28, 41]);
    b.path('pave', 2.6, [-34, 40], [-34, 24]);
    b.path('pave', 3.2, [12, 32], [12, 24]);
    b.path('pave', 2.6, [40, 42], [40, 24]);
    // Quergasse vom Waerterhaus im Westen bis zum Unterwerk im Osten
    b.path('pave', 3.4, [-60, 13.4], [-40, 14], [-16, 10], [12, 11.4], [42, 11]);
    b.path('pave', 2.4, [-52, 5], [-46, 1], [-24, 1.4]);
    b.path('pave', 2.2, [-46, 1], [-46, -9]);
    b.path('pave', 2.6, [-16, 6], [-16, -8]);
    b.path('pave', 2.8, [34, 10], [34, -8]);
    b.path('pave', 3, [-46, -20], [-20, -22], [0, -23], [34, -19]);
    b.path('pave', 2.2, [-26, -34], [-30, -24], [-44, -28]);
    b.path('pave', 2.6, [36, -34], [34, -19]);
    b.path('pave', 2.8, [-26, -48], [-14, -56], [14, -56], [44, -57], [36, -49]);
    b.plaza('pave', [38, -66], [55, -66], [55, -54], [38, -54]);
    b.plaza('pave', [-9, -67], [1, -67], [1, -57], [-9, -57]);
    terrace(
      b,
      17.2,
      -72,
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
    // Westhang: eine Stufe mehr, schmale Hoefe
    terrace(
      b,
      6,
      -72,
      WX,
      H1,
      HW,
      [
        { x: -52, w: 2.2, run: 4.8 },
        { x: -27, w: 2, run: 4.8 },
      ],
      'brickW',
      [0.62, 0.52, 0.42],
      true,
    );
    terrace(b, -14.8, -72, WX, HW, H2, [{ x: -46, w: 2.2 }], 'brickW', [0.62, 0.52, 0.42], true);
    terrace(
      b,
      -14.8,
      WX,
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
    for (const [z0, z1] of [
      [6, -0.05],
      [-2.15, -14.8],
    ])
      retaining(
        b,
        [
          [WX, z0],
          [WX, z1],
        ],
        H1,
        HW,
        'brickW',
        true,
        [0.62, 0.52, 0.42],
      );
    gallery(b);
    terrace(
      b,
      -46,
      -60,
      60,
      H2,
      H3,
      [
        { x: -26, w: 2.2 },
        { x: 36, w: 2.8 },
      ],
      'stone',
      [0.6, 0.52, 0.44],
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
    // Schichttafel: drei Lager, je eine gruene Lampe (Ersatzteile) und eine rote (Posten)
    const A = b.frame(-13, 41.9, 0, 0);
    for (const x of [-1.25, 1.25]) {
      b.box(A, 'metal', x, 1.15, 0, 0.09, 2.3, 0.09, { tint: [0.3, 0.33, 0.33] });
      b.solid(A, x, 0, 0.14, 0.14, 0, 2.3, { see: true });
    }
    b.box(A, 'mgreen', 0, 1.5, 0, 2.5, 1.5, 0.08, { tint: [0.4, 0.46, 0.44] });
    b.solid(A, 0, 0, 2.5, 0.12, 0.7, 2.3);
    b.box(A, 'metal', 0, 2.34, 0.14, 2.8, 0.05, 0.5, { tint: [0.24, 0.26, 0.26], rx: 0.16 });
    b.use('tafel', A, 0, 1.45, 0.1, 0);
    baseLight(b, A, 0, 2.3, 0.9, WHITEL, 1.5, 6);
    kiosk(b, 29, 37, Math.PI, 'პური · ХЛЕБ', [0.62, 0.44, 0.24]);
    sodaMachine(b, b.frame(-25.6, 42.2, Math.PI), 0, 0);
    phoneBooth(b, b.frame(28, 41.4, Math.PI), 0, 0);
    for (const [x, z, y] of [
      [-20, 41.6, Math.PI],
      [-4, 41.6, Math.PI],
      [8, 41.6, Math.PI],
      [-14, 33.2, 0],
    ] as const)
      bench(b, x, z, y);
    car(b, -10, 49, 0.02, [0.34, 0.42, 0.36]);
    car(b, 30, 48.8, 0.03, [0.6, 0.55, 0.42]);
    const houses: [number, number, number, number, number, RGB, RGB][] = [
      [-36, 55, Math.PI, 26, 3, [0.92, 0.74, 0.56], [0.34, 0.46, 0.44]],
      [30, 55.2, Math.PI, 26, 2, [0.94, 0.82, 0.6], [0.36, 0.4, 0.52]],
      // Mittlere Hoefe
      [-1, -7, 0, 21, 2, [0.9, 0.7, 0.6], [0.34, 0.48, 0.5]],
      [-35.2, -7.4, 0, 15.4, 2, [0.86, 0.82, 0.66], [0.46, 0.34, 0.24]],
      // Oberhof
      [51, -38, 0, 15, 2, [0.76, 0.76, 0.7], [0.42, 0.34, 0.28]],
      // Hinter dem Grat
      [-36, -76, 0, 20, 2, [0.8, 0.72, 0.62], [0.4, 0.42, 0.36]],
      [52, -75.5, 0, 20, 2, [0.86, 0.74, 0.6], [0.36, 0.4, 0.5]],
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
            i === 0 || i === 2 || i === 3
              ? [{ bay: i === 0 ? 4 : i === 2 ? 5 : 3, num: i + 1, dado: DADO.blue, name: 'Подъезд ' + (i + 1), light: true }]
              : [],
        }),
        F = H.front(0, 0.02),
        n = Math.max(1, Math.floor(len / 12));
      // Vor dem Haus an der Quergasse laeuft der Balkongang
      if (i === 2) return;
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
    awning(b, b.frame(26, 50.3, Math.PI), 0, 3.0, 0, 4.4, 1.5, [0.5, 0.14, 0.12]);
    b.sign(b.frame(26, 50.16, Math.PI), 'ღვინო · ВИНО', 'shop', 0, 3.3, 0.02, 3.4, 0.5);
    quay(b);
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
      left: [{ x: -1.4, y: 0.95, w: 1.3, h: 1.35, k: 'hole' }],
      rooms: [{ x0: -5.7, x1: 5.7, z0: -3.9, z1: 3.9, h: 3.2, floor: 'concF', dado: DADO.green }],
      gaps: [
        { x0: -3.15, x1: -1.65, z0: 3.9, z1: 4.2, h: 2.15, door: 'wood' },
        { x0: 5.7, x1: 6, z0: -0.7, z1: 0.7, h: 2.15, door: 'steel' },
        { x0: -6, x1: -5.7, z0: -2.05, z1: -0.75, sill: 0.95, h: 1.35 },
      ],
    });
    duo(b, S.F, 'სახელოსნო', 'МАСТЕРСКАЯ', -2.4, 3.0, 0.05, 2.4);
    b.lamp(S.F, -2.4, 2.6, 1.1, AMBER, 9, 10);
    b.within(S.zone, () => {
      const g = S.f;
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
      put(b, g, 'eimer', 1.25, 0.12, 3.6, Math.PI);
      put(b, g, 'isolatoren', -3.9, 0.12, 3.3, Math.PI);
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
      put(b, g, 'werkbank', 0.9, 0.12, -0.2, 0.08);
      b.prop('painted_wooden_chair_01', g, 0.6, 0.12, -1.05, 0.5, { s: 1 });
      b.lamp(g, 0.9, 2.3, -0.2, AMBER, 5, 6);
      put(b, g, 'sackkarre', 4.9, 0.12, -2.2, -Math.PI / 2);
      put(b, g, 'palette', 4.6, 0.12, -3.3, 0.1);
      // Lichtstreifen unter der Stahltuer
      b.box(g, 'glow', 5.86, 0.128, 0, 0.1, 0.004, 1.2, { tint: [0.75, 0.56, 0.32] });
    });
    depot(b, 0, -64, 11, Math.PI / 2, 'დარაჯი', 'СТОРОЖ', 'Сторожка');
    depot(b, 1, -61, -7.4, 0, 'საწყობი', 'КАПТЁРКА', 'Каптёрка');
    depot(b, 2, -44.6, 31.4, Math.PI / 2, 'ნავსადგომი', 'ЛОДОЧНАЯ', 'Лодочная');
    substation(b);
    tension(b);
    lookout(b);
    // Tore an den Treppen: Strom auf dem Hang oeffnet sie
    b.barrier(b.frame(-34, 15.8, 0, H1), 0, 0, 2.3, 0.16, 0, 2.3);
    b.barrier(b.frame(40, 15.8, 0, H1), 0, 0, 2.7, 0.16, 0, 2.3);
    for (const [x, w] of [
      [-34, 2.3],
      [40, 2.7],
    ])
      for (const s of [-1, 1]) {
        const g = b.frame(x + (s * (w + 0.4)) / 2, 15.8, 0, H1);
        b.box(g, 'stone', 0, 1.3, 0, 0.42, 2.6, 0.42, { tint: WALL });
        b.solid(g, 0, 0, 0.42, 0.42, 0, 2.6);
        // Anschluss an die Bruestung, damit man nicht um den Pfeiler greift
        b.box(g, 'stone', 0, 1.0, 0.85, 0.3, 2.0, 1.3, { tint: WALL });
        b.solid(g, 0, 0.85, 0.32, 1.4, 0, 2.0);
      }
    vine(b, b.frame(-15, 3.2, 0), 0, 0, 6, 4.4);
    table(b, b.frame(-14.4, 3.2, 0), 0, 0, 0, 0.2, 2);
    vine(b, b.frame(-2, 4.6, 0), 0, 0, 6, 4.4);
    bench(b, -2, 4.4, 0);
    for (const [x, z] of [
      [4, 13.6],
      [-41, 1.6],
      [20, 13.4],
      [44, 13],
      [-69, 1.5],
    ] as const)
      leafTree(b, x, z, 6.4 + b.r() * 1.6);
    // Trennmauern bilden Hoefe; jeder hat zwei Auswege
    for (const p of [
      [
        [-8.6, 16],
        [-8.6, 13.4],
      ],
      [
        [-8.6, 8],
        [-8.6, 0.4],
      ],
      [
        [14, 3.4],
        [14, -0.4],
      ],
      [
        [-48.6, 6],
        [-48.6, 4],
      ],
      [
        [-48.6, -1],
        [-48.6, -14.4],
      ],
    ] as [number, number][][])
      fence(b, p, 'concrete', 2.2);
    // Westhof: huefthohe Mauer zwischen Lager und Waeschehof
    lowWall(b, [-48.6, -1], [-48.6, 4]);
    b.vault('wall', b.frame(-48.6, 1.5, Math.PI / 2, HW), 0, 0, 0, 1.8, 0.96);
    // Oberhof: Gartenmauer mit Durchlass im Norden
    lowWall(b, [-20, -15.6], [-20, -29.4]);
    b.vault('wall', b.frame(-20, -22, Math.PI / 2, H2), 0, 0, 0, 1.8, 0.96);
    b.vault('window', b.frame(18.15, 2.6, Math.PI / 2, H1 + 0.12), 0, 0, 0, 1.2, 0.95, 0.9);
    for (const [x, z, w] of [
      [-37, 0.6, 7],
      [5, 1.6, 6],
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
    b.locker(b.frame(-45, 16, Math.PI), 0, 0, 0);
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
    for (const [x, z] of [
      [-14, -19],
      [-52, -21],
      [12, -30],
      [27, -30],
      [-34, -56],
      [-20, -64],
      [20, -64],
    ] as const)
      tree(b, x, z, 6.5, false);
    for (const [x, z] of [
      [-57, -24],
      [-57, -19],
      [52, -26],
      [52, -20],
      [14, -36],
      [-14, -36],
      [-9, -67],
      [1, -67],
      [23, -68],
    ] as const)
      cypress(b, x, z, 7.5);
    for (const [x, z, y] of [
      [-9, -27, 0],
      [8, -27, 0],
      [28, -30, -1.2],
    ] as const)
      bench(b, x, z, y);
    b.locker(b.frame(10, -33.2, 0), 0, 0, 0);
    b.locker(b.frame(-32, -21.4, 0.3), 0, 0, 0);
    b.locker(b.frame(31, -66, 0), 0, 0, 0);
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
    for (const p of [
      [
        [-70.5, 16.6],
        [-70.5, -14],
      ],
      [
        [55, 16.6],
        [55, -14],
      ],
      [
        [-59.6, -15.6],
        [-59.6, -45.4],
      ],
      [
        [59.6, -15.6],
        [59.6, -45.4],
      ],
      [
        [-36, -46.8],
        [-36, -70],
        [58, -70],
        [58, -46.8],
      ],
    ] as [number, number][][])
      perimeter(b, p, 'concrete', 2.8);
    b.solid(b.frame(-50.4, 46, 0), 0, 0, 0.6, 9, -1, 4, { see: true });
    for (const [x0, x1] of [
      [-50.6, -48.6],
      [-22.6, -18.2],
      [10.2, 17.4],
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
    // Mittlere Tiefe: Haeuser, die noch Wand und Fenster haben
    for (const [x, z, y, w, h] of [
      [-88, -4, 1.5, 34, 13],
      [-74, -30, 0.7, 26, 12],
      [78, -34, -0.9, 30, 12],
      [92, 20, 1.5, 40, 15],
      [-72, 40, 1.5, 40, 12],
    ] as const)
      farBlock(b, x, z, y, w, h, 12, 0.2, [0.42, 0.34, 0.28]);
    // Ferne: Hangzeilen, der dunkle Ruecken von Sololaki und darauf das Standbild
    const hill = (d: number): number =>
      25 + 18 * Math.exp(-(((d - 8) / 21) ** 2)) - 6 * Math.exp(-(((d + 34) / 16) ** 2)) + 6 * Math.exp(-(((d + 64) / 22) ** 2));
    farRidge(b, { r: 132, from: -112, to: 104, h: hill, haze: 0.34, jag: 2.2, step: 1.6 });
    farRidge(b, { r: 185, from: -120, to: 112, h: (d) => 48 + 12 * Math.sin(d * 0.06 + 1) + 5 * Math.sin(d * 0.17), haze: 0.8, step: 4 });
    skyline(b, { r: 104, from: -58, to: -20, y: 14, h: [6, 12], haze: 0.24, lit: 0.17, roof: 'old', gap: 0.1 });
    skyline(b, { r: 104, from: 4, to: 62, y: 14, h: [5, 11], haze: 0.24, lit: 0.17, roof: 'old', gap: 0.16 });
    skyline(b, { r: 118, from: 62, to: 120, y: 2, h: [9, 24], haze: 0.36, lit: 0.12, roof: 'mixed' });
    skyline(b, { r: 118, from: -126, to: -62, y: 2, h: [8, 18], haze: 0.34, lit: 0.13, roof: 'old' });
    farChurch(b, [28, 122, 22], 13, 0.28, true);
    farChurch(b, [-84, 112, 12], 14, 0.3, true);
    farMast(b, [-52, 150, 40], 34, 0.52);
    motherOfGeorgia(b, 18, 41.5, -128, 27, -0.12, 0.4);
    street(b, LIFE);
    b.spawn = { x: -42, y: 0.3, z: 46, yaw: -Math.PI / 2 };
    b.landmarks.push(
      { x: -8, z: 36, name: 'КАНАТНАЯ' },
      { x: 47, z: 3, name: 'ПОДСТАНЦИЯ' },
      { x: -48, z: -34, name: 'НАТЯЖНАЯ' },
      { x: 46, z: -62, name: 'ГРАТ' },
    );
    b.batteries.push(
      { x: 38, y: H1 + 0.3, z: 6 },
      { x: -55, y: H2 + 0.3, z: -27 },
      { x: 34, y: 0.3, z: 30 },
      { x: -26, y: H3 + 0.3, z: -60 },
    );
    b.patrol = [
      at(b, -10, 45),
      at(b, 20, 45),
      at(b, 12, 28),
      at(b, 12, 11),
      at(b, -16, 8),
      at(b, -44, 14),
      at(b, -40, 1),
      at(b, 38, 11),
      at(b, 30, -6),
      at(b, 30, -21),
      at(b, 4, -26),
      at(b, -28, -20),
      at(b, -40, -26),
      at(b, -10, -56),
      at(b, 34, -52),
      at(b, -30, 24),
    ];
    b.watch = [
      at(b, 0, 40),
      at(b, 30, 44),
      at(b, -30, 40),
      at(b, 8, 9),
      at(b, -20, 10),
      at(b, -56, 12),
      at(b, 32, 4),
      at(b, 0, -20),
      at(b, -30, -24),
      at(b, 40, -24),
      at(b, 44, 34),
      at(b, 8, -52),
      at(b, 38, -50),
    ];
  },
};
