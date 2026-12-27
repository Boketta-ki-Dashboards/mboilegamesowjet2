import type { WorldBuilder } from '../../world/builder';
import { annex, yardWall } from '../../world/kit-annex';
import { farChimney, farMast, skyline } from '../../world/kit-far';
import { put, street } from '../../world/life';
import { LIFE } from './life';

/** Laderampe der Grosskueche und ein ausgemusterter Bus mit zwei Tueren als Waermestube. */
export function quarter(b: WorldBuilder): void {
  annex(
    b,
    24,
    37,
    0,
    {
      w: 14,
      d: 8,
      h: 4.4,
      mat: 'brickW',
      tint: [0.72, 0.76, 0.82],
      name: 'Фабрика-кухня',
      sign: 'КУХНЯ · ПРИЁМ',
      doors: [
        ['back', -3.6, 'steel'],
        ['front', 3.8, 'steel'],
      ],
      window: ['left', 0.6],
      floor: 'tile',
      note: ['МЕНЮ НА ВЧЕРА', 0.6, -3.66, 0],
      locker: [6.35, -2.4, -Math.PI / 2],
    },
    (g, y) => {
      b.box(g, 'chrome', -1.8, y + 0.85, 1.6, 4.4, 0.07, 1.0, { tint: [0.6, 0.62, 0.62] });
      b.box(g, 'metal', -1.8, y + 0.42, 1.6, 4.2, 0.8, 0.9, { tint: [0.5, 0.52, 0.52] });
      b.solid(g, -1.8, 1.6, 4.4, 1.0, 0, 0.95, { see: true });
      for (const x of [-3.2, -2.2, -0.8])
        b.lathe(
          g,
          'chrome',
          x,
          1.6,
          [
            [0.3, y + 0.89],
            [0.32, y + 1.25],
            [0.1, y + 1.3],
          ],
          14,
          [0.66, 0.66, 0.64],
        );
      put(b, g, 'konserven', 4.2, y, 3.3, Math.PI);
      put(b, g, 'packkisten', 4.4, y, -3.1, 0);
      put(b, g, 'eimer', -5.8, y, 3.0, 0.3);
      put(b, g, 'sackkarre', -5.6, y, -2.8, 0.2);
    },
  );
  const f = b.frame(0, 0, 0, 0);
  yardWall(b, f, [10.8, 37], [16.9, 37], [{ at: 1.8, w: 2.6 }], { mat: 'brickW', tint: [0.6, 0.62, 0.66] });
  yardWall(
    b,
    f,
    [31.1, 37],
    [49, 37],
    [
      { at: 4, w: 2.4, low: true },
      { at: 11, w: 3.2 },
    ],
    { mat: 'brickW', tint: [0.6, 0.62, 0.66] },
  );
  yardWall(
    b,
    f,
    [-60, 40],
    [-60, 62],
    [
      { at: 5, w: 2.4, low: true },
      { at: 13, w: 3 },
    ],
    { mat: 'brickW', tint: [0.6, 0.62, 0.66] },
  );
  // Begehbarer Bus: Trittstufe 30 cm, vorn und hinten offen
  const B = b.frame(63, 40, 0.04);
  b.within(b.room('Автобус № 8', B, 0, 0, 4.7, 2.4), () => {
    const T: [number, number, number] = [0.6, 0.2, 0.12],
      C: [number, number, number] = [0.8, 0.76, 0.62];
    b.box(B, 'metal', 0, 0.24, 0, 9.2, 0.12, 2.5, { tint: [0.24, 0.24, 0.24] });
    b.walk(B, 0, 0, 9.0, 2.3, 0.3, 0.3, 'metal');
    b.box(B, 'enamel', 0, 2.6, 0, 9.3, 0.12, 2.6, { tint: C });
    const wall = (x0: number, x1: number, z: number): void => {
      const w = x1 - x0,
        c = (x0 + x1) / 2;
      b.box(B, 'enamel', c, 0.72, z, w, 0.9, 0.07, { tint: T });
      b.box(B, 'enamel', c, 2.4, z, w, 0.34, 0.07, { tint: C });
      b.box(B, 'glass', c, 1.7, z, w, 1.06, 0.02, { tint: [0.7, 0.82, 0.86] });
      for (let x = x0; x <= x1 + 0.01; x += w / Math.max(1, Math.round(w / 1.3)))
        b.box(B, 'enamel', x, 1.7, z, 0.07, 1.08, 0.08, { tint: C });
      b.solid(B, c, z, w, 0.12, 0, 1.18, { see: true });
      b.solid(B, c, z, w, 0.08, 1.18, 2.6, { see: true });
    };
    wall(-4.6, 4.6, -1.22);
    wall(-2.4, 2.4, 1.22);
    wall(-4.6, -3.7, 1.22);
    wall(3.7, 4.6, 1.22);
    for (const s of [-1, 1]) {
      b.box(B, 'enamel', s * 4.62, 0.72, 0, 0.08, 0.9, 2.5, { tint: T });
      b.box(B, 'glass', s * 4.62, 1.75, 0, 0.03, 1.16, 2.4, { tint: [0.7, 0.82, 0.86] });
      b.solid(B, s * 4.62, 0, 0.12, 2.5, 0, 2.6, { see: true });
      for (const z of [-0.9, 0.9]) b.cyl(B.sub(s * 3.0, 0.42, z * 1.3, 0), 'flat', 0, 0, 0, 0.44, 0.44, 0.24, 14, [0.05, 0.05, 0.05]);
    }
    for (let i = 0; i < 4; i++) {
      b.box(B, 'leather', -2.2 + i * 1.4, 0.72, -0.8, 0.5, 0.12, 0.74, { tint: [0.34, 0.14, 0.1] });
      b.box(B, 'leather', -2.42 + i * 1.4, 1.02, -0.8, 0.08, 0.6, 0.74, { tint: [0.34, 0.14, 0.1] });
      b.solid(B, -2.2 + i * 1.4, -0.8, 0.5, 0.74, 0.3, 1.2, { see: true });
    }
    b.box(B, 'glow', 0, 2.5, 0, 0.9, 0.05, 0.16, { tint: [1, 0.86, 0.6] });
    b.lamp(B, 0, 2.3, 0, [1, 0.8, 0.52], 7, 8);
  });
  for (const x of [-3.05, 3.05]) b.box(B, 'metal', x, 0.1, 1.5, 1.2, 0.2, 0.5, { tint: [0.3, 0.3, 0.3] });
  b.roofMask(B, 0, 0, 9.2, 2.5, 2.6);
  b.sign(B.sub(0, 0, 1.27), '8 · ВОКЗАЛ', 'dark', 0, 2.42, 0, 2.2, 0.26);
  b.label('АВТОБУС № 8', 63, 40, 7);
  skyline(b, { r: 156, from: -180, to: 180, h: [13, 26], haze: 0.48, lit: 0.17, roof: 'flat', gap: 0.18 });
  skyline(b, { r: 196, from: -180, to: 180, h: [14, 32], haze: 0.7, lit: 0.1, roof: 'mixed', gap: 0.22 });
  for (const [a, r, h] of [
    [-104, 178, 60],
    [-98, 186, 66],
    [84, 184, 58],
  ] as const)
    farChimney(b, [a, r], h, 0.66);
  farMast(b, [152, 200, 0], 88, 0.74);
  street(b, LIFE);
}
