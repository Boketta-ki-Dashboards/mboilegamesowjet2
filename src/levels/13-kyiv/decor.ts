import { Frame, type WorldBuilder } from '../../world/builder';
import { D } from '../../world/kit-daily';
import { notice } from '../../world/kit-interior';
import { baseLight } from '../../world/kit-light';
import { wallBanner } from '../../world/kit-props';
import { put } from '../../world/life';

import type { RGB } from '../../world/materials';

/** Lage des Nachtzugs: drittes Gleis, zwischen Insel und Rangierfeld */
export const EXPRESS = { z: -21.6, far: 104, x: [-13, 1.4, 15.8] as const, loco: 27.6 };
/** Uhren auf den Bahnsteigen: x, z, Hoehe; beidseitig ablesbar */
export const CLOCKS: readonly [number, number, number][] = [
  [-6, 4.6, 2.62],
  [2, -14.3, 2.62],
];
/** Baenke auf Bahnsteig 1 und Insel: x, z, Blickrichtung */
export const BENCHES: readonly [number, number, number][] = [
  [-14, 5.4, Math.PI],
  [12, 5.4, Math.PI],
  [-6, -13.2, 0],
  [22, -13.2, 0],
  [-22, -15.6, Math.PI],
];
const CASE: RGB[] = [
  [0.42, 0.24, 0.15],
  [0.2, 0.24, 0.22],
  [0.34, 0.14, 0.12],
  [0.46, 0.38, 0.24],
  [0.16, 0.18, 0.24],
];
/** Gepaeck wartender Reisender: ein paar Koffer und ein Buendel, dicht beieinander */
function bags(b: WorldBuilder, f: Frame, x: number, z: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const w = 0.52 + ((i * 7) % 4) * 0.07,
      h = 0.4 + ((i * 5) % 3) * 0.08,
      q = f.sub(x + ((i % 3) - 1) * 0.5, 0, z + Math.floor(i / 3) * 0.4 + ((i * 3) % 2) * 0.08, i * 0.7);
    b.box(q, 'leather', 0, h / 2 + 0.02, 0, w, h, 0.22, { tint: CASE[(i + Math.round(Math.abs(x))) % 5] });
    b.box(q, 'metal', 0, h + 0.05, 0, 0.16, 0.03, 0.03, { tint: [0.2, 0.18, 0.16] });
  }
  b.solid(f, x, z + 0.12, Math.min(n, 3) * 0.5 + 0.1, 0.6, 0, 0.6, { see: true });
}
/** Ausbau zum belebten Bahnhof des Jahres 1976 (0.16): Kioske, Buffet, Schliessfaecher, Gepaeck, Uhren, Schilder. */
export function station(b: WorldBuilder, zone: number): void {
  const g = new Frame(0, b.baseH(0, 16), 16, 0);
  b.within(zone, () => {
    // Zeitungsstand in der Halle, Oststeite
    const k = g.sub(10.9, 0.12, 2.1, -Math.PI / 2);
    b.box(k, 'woodD', 0, 0.5, 0.1, 2.5, 1.0, 0.8, { tint: [0.5, 0.36, 0.24] });
    b.box(k, 'glass', 0, 1.22, 0.42, 2.4, 0.42, 0.03, { tint: [0.7, 0.8, 0.8] });
    b.box(k, 'woodD', 0, 1.7, -0.3, 2.5, 1.4, 0.06, { tint: [0.4, 0.28, 0.2] });
    for (let i = 0; i < 12; i++)
      b.box(k, 'flat', -1.05 + (i % 6) * 0.42, 1.45 + Math.floor(i / 6) * 0.5, -0.25, 0.32, 0.42, 0.012, {
        rz: ((i * 13) % 5) * 0.012,
        tint: [
          [0.72, 0.68, 0.56],
          [0.5, 0.12, 0.1],
          [0.3, 0.38, 0.5],
          [0.66, 0.6, 0.46],
        ][i % 4] as RGB,
      });
    for (let i = 0; i < 5; i++)
      b.box(k, 'flat', -0.9 + i * 0.42, 1.05, 0.1, 0.36, 0.1 + (i % 3) * 0.05, 0.26, { tint: [0.74, 0.71, 0.62] });
    b.solid(k, 0, 0, 2.5, 1.0, 0, 1.45, { see: true });
    b.sign(k, 'СОЮЗДРУК · ГАЗЕТИ', 'shop', 0, 2.62, -0.24, 2.4, 0.32);
    baseLight(b, k, 0, 2.4, 0.4, [1, 0.84, 0.6], 6, 6);
    // Buffet links der Gleistuer
    const u = g.sub(-6.6, 0.12, -6.3, 0);
    b.box(u, 'woodD', 0, 0.52, 0, 3.0, 1.04, 0.62, { tint: [0.56, 0.4, 0.28] });
    b.box(u, 'metal', 0, 1.06, 0, 3.1, 0.05, 0.72, { tint: [0.7, 0.72, 0.72] });
    b.lathe(
      u,
      'gold',
      -1.05,
      0,
      [
        [0.1, 1.09],
        [0.16, 1.16],
        [0.19, 1.42],
        [0.13, 1.6],
        [0.06, 1.7],
      ],
      12,
      [0.8, 0.62, 0.3],
    );
    for (let i = 0; i < 7; i++)
      b.rod(u, 'glass', -0.4 + (i % 4) * 0.13, 1.15, 0.12 - Math.floor(i / 4) * 0.13, 0.035, 0.03, 0.11, 8, [0.9, 0.7, 0.4]);
    b.box(u, 'glass', 0.85, 1.24, 0, 1.1, 0.32, 0.5, { tint: [0.8, 0.85, 0.85] });
    for (let i = 0; i < 5; i++) b.box(u, 'flat', 0.45 + i * 0.2, 1.12, 0, 0.14, 0.06, 0.24, { tint: [0.62, 0.42, 0.22] });
    b.solid(u, 0, 0, 3.0, 0.72, 0, 1.4, { see: true });
    b.sign(u, 'БУФЕТ', 'shop', 0, 2.5, -0.72, 1.8, 0.36);
    baseLight(b, u, 0, 2.4, 0.5, [1, 0.82, 0.55], 5, 5);
    // Zwei Kronleuchter: Die Halle ist hoch, die Deckenlampen allein erreichen den Boden nicht
    for (const x of [-4.4, 4.4]) {
      b.rod(g, 'metal', x, 5.1, 0.2, 0.02, 0.02, 1.4, 6, [0.4, 0.34, 0.2]);
      b.rod(g, 'gold', x, 4.36, 0.2, 0.5, 0.42, 0.08, 14, [0.6, 0.48, 0.26]);
      for (let i = 0; i < 6; i++)
        b.box(g, 'glow', x + Math.sin(i * 1.047) * 0.42, 4.24, 0.2 + Math.cos(i * 1.047) * 0.42, 0.13, 0.17, 0.13, {
          tint: [1, 0.86, 0.6],
        });
      b.lamp(g, x, 3.95, 0.2, [1, 0.84, 0.58], 26, 15);
    }
    // Schliessfaecher im Gepaecksaal, eine Reihe an der Ostwand
    D[18](b, g.sub(21.28, 0.12, 0.5, -Math.PI / 2), b.r);
    b.solid(g, 21.28, 0.5, 0.56, 2.0, 0, 1.9);
    bags(b, new Frame(g.x, g.y + 0.12, g.z, 0), 5.6, 5.9, 5);
    bags(b, new Frame(g.x, g.y + 0.12, g.z, 0), -5.4, 5.7, 3);
    // Auskunft, Mutter-Kind-Raum, Regeln
    b.sign(g, 'ДОВІДКОВЕ БЮРО', 'plate', 11.56, 3.0, 5.6, 1.6, 0.26, -Math.PI / 2);
    b.sign(g, 'КІМНАТА МАТЕРІ Й ДИТИНИ →', 'plate', 5.6, 3.0, 7.04, 2.4, 0.28, Math.PI);
    b.sign(g, 'ЗАЛ ОЧІКУВАННЯ · ЗАЛ ОЖИДАНИЯ', 'dark', -5.4, 3.5, 7.04, 3.6, 0.34, Math.PI);
    b.sign(g, 'КАМЕРА СХОВУ', 'plate', 11.56, 2.7, -1.5, 1.6, 0.26, -Math.PI / 2);
    b.sign(g, 'ВИХІД У МІСТО', 'dark', 0, 3.0, 7.04, 2.4, 0.32, Math.PI);
    notice(b, g, 8.6, 1.75, 7.05, Math.PI, 1.7, 1.0, 'РОЗКЛАД');
    notice(b, g, 8.6, 1.75, -7.05, 0, 1.4, 0.9, 'ТАРИФИ');
    wallBanner(b, g.sub(0, 0, -7.06, 0), 0, 5.35, 0.02, 9, 0.62, 'СЛАВА ЗАЛІЗНИЧНИКАМ!');
  });
  // ------------------------------------------------ Bahnsteige
  const o = b.frame(0, 0, 0);
  D[19](b, b.frame(-19.6, 6.9, 0.08), b.r);
  b.solid(b.frame(-19.6, 6.9, 0.08), 0, 0, 2.4, 0.96, 0, 1.15, { see: true });
  D[19](b, b.frame(24.5, -16.6, Math.PI + 0.1), b.r);
  b.solid(b.frame(24.5, -16.6, Math.PI + 0.1), 0, 0, 2.4, 0.96, 0, 1.15, { see: true });
  bags(b, o, -16.4, 6.1, 4);
  bags(b, o, 4.6, -12.4, 3);
  bags(b, o, -14.6, -12.6, 5);
  bags(b, o, 36.6, -14.4, 2);
  for (const [x, z, y] of [
    [-24, 7.9, Math.PI],
    [6.6, -16.4, 0],
  ] as const)
    put(b, b.frame(x, z, y), 'fahrplan');
  for (const [x, z, h] of CLOCKS) {
    const f = b.frame(x, z, Math.PI / 2);
    b.box(f, 'metal', 0, h + 0.62, 0, 0.05, 0.36, 0.05, { tint: [0.24, 0.26, 0.26] });
    b.box(f, 'metal', 0, h, 0, 0.9, 0.9, 0.16, { tint: [0.16, 0.18, 0.18] });
  }
  for (const [x, z, t] of [
    [-14, 4.6, 'ПЛАТФОРМА 1'],
    [4, 4.6, 'ВИХІД У МІСТО'],
    [-10, -14.3, 'КОЛІЯ 2 ↔ КОЛІЯ 3'],
    [8, -14.3, 'ОБЕРЕЖНО, ПОЇЗД!'],
    [37, -14.3, 'ОСТАННІЙ ПОЇЗД'],
  ] as const) {
    const f = b.frame(x, z, Math.PI / 2);
    b.box(f, 'enamel', 0, 2.86, 0, 2.7, 0.44, 0.06, { tint: [0.08, 0.14, 0.26] });
    for (const s of [0, Math.PI]) b.sign(f, t, 'dark', 0, 2.86, s ? -0.035 : 0.035, 2.6, 0.38, s);
  }
  for (const x of [-22, -4, 14]) b.sign(b.frame(x, -0.78, 0), 'НЕ ХОДИТИ ПО КОЛІЯХ', 'plate', 0, 1.2, 0.05, 1.5, 0.24);
  // Zwei Tunnelmuender fuer den Nachtzug, wie am Gleis des Vorortzugs
  for (const e of [-1, 1]) {
    const f = b.frame(e * 52.6, EXPRESS.z, 0);
    for (const s of [-1, 1]) b.box(f, 'granite', 0, 2.6, s * 2.9, 6, 5.2, 1.5, { tint: [0.5, 0.5, 0.5] });
    b.solid(f, 0, 0, 6, 7.3, -1, 5.2);
    b.box(f, 'granite', 0, 5.4, 0, 6, 1.4, 7.4, { tint: [0.54, 0.54, 0.54] });
    b.box(f, 'flat', e * 1.6, 2.4, 0, 0.1, 4.8, 4.4, { tint: [0.005, 0.006, 0.008] });
    b.sign(f, e < 0 ? '1902' : 'БЕРЕЖИСЬ ПОЇЗДА', 'plate', -e * 3.05, 5.4, 0, e < 0 ? 0.8 : 2.2, 0.4, (-e * Math.PI) / 2);
  }
  // Der Nachtzug selbst zaehlt nur als Hindernis, wenn er steht
  b.solid(b.frame(4.6, EXPRESS.z, 0), 0, 0, 58, 2.8, 0.5, 3.8, { tag: 'express' });
  b.col.boxes[b.col.boxes.length - 1].on = false;
  // Fuer die Geraeusche des Bahnhofs (audio/director.ts) und den Geist im Abteil
  for (const [x, z] of [
    [-8, 4],
    [6, -14],
    [22, -13],
  ])
    b.spots.push({ kind: 'platform', x, y: 2.6, z, zone: 0 });
  // Auf leeren Bahnsteigbaenken sitzt manchmal jemand, der mit keinem Zug gekommen ist (spirits.ts)
  for (const [x, z, y] of BENCHES) b.riders.push({ x, y: b.baseH(x, z) + 0.02, z, yaw: y });
}
