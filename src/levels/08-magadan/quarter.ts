import type { WorldBuilder } from '../../world/builder';
import { annex, yardWall } from '../../world/kit-annex';
import { railing } from '../../world/kit-interior';
import { farRidge, farShip, skyline } from '../../world/kit-far';
import { put, street } from '../../world/life';
import { LIFE } from './life';

/** Lieferhof hinter dem Kulturhaus: gedeckter Gang gegen die Boeen, Handlauf und Draht verraten den naechsten Stoss. */
export function quarter(b: WorldBuilder): void {
  annex(
    b,
    15,
    -56.4,
    0,
    {
      w: 12,
      d: 7,
      h: 4.2,
      mat: 'woodG',
      tint: [0.5, 0.46, 0.42],
      roof: 'gable',
      name: 'Склад ОРС',
      sign: 'СКЛАД ОРС',
      doors: [
        ['front', -3.6, 'wood'],
        ['back', 3.4, 'steel'],
      ],
      window: ['right', 0.2],
      floor: 'woodF',
      note: ['НЕ ВЫДАВАТЬ', 1.2, 3.16, Math.PI],
      locker: [-5.35, -2.0, Math.PI / 2],
    },
    (g, y) => {
      put(b, g, 'konserven', -1.6, y, -2.9, 0);
      put(b, g, 'packkisten', 3.8, y, 2.4, Math.PI);
      put(b, g, 'kohlen', 5.0, y, -2.4, 0.2);
      put(b, g, 'laterneholz', -4.8, y, 2.7, 0);
      put(b, g, 'schlitten', 0.6, y, -0.4, 0.5);
    },
  );
  // Gedeckter Gang vom Kulturhaus: Dach, eine Bretterwand gegen den Westwind, Handlauf auf der offenen Seite
  const x = 11.4;
  for (let i = 0; i < 4; i++) {
    const z = -50.6 + i * 4.4,
      g = b.frame(x, z, 0);
    b.box(g, 'corr', 0, 2.7, 0, 3.4, 0.08, 4.5, { tint: [0.4, 0.42, 0.42], rz: 0.05 });
    b.roofMask(g, 0, 0, 3.4, 4.5, 2.6);
    b.box(g, 'woodG', -1.5, 1.25, 0, 0.08, 2.5, 4.4, { tint: [0.44, 0.38, 0.32] });
    b.solid(g, -1.5, 0, 0.16, 4.4, -1, 2.6);
    for (const s of [-1.5, 1.5]) b.box(g, 'woodD', s, 1.3, -2.1, 0.13, 2.7, 0.13, { tint: [0.36, 0.28, 0.2] });
    railing(
      b,
      g,
      [
        [1.5, 0, -2.1],
        [1.5, 0, 2.2],
      ],
      0.95,
      1.1,
    );
    if (i % 2) b.lamp(g, 0, 2.4, 0, [1, 0.76, 0.46], 6, 8);
  }
  b.label('КРЫТЫЙ ХОД', x, -42, 7);
  const f = b.frame(0, 0, 0, 0),
    T = { mat: 'woodG' as const, tint: [0.42, 0.38, 0.34] as [number, number, number], cap: [0.4, 0.36, 0.32] as [number, number, number] };
  yardWall(
    b,
    f,
    [21, -56.4],
    [36, -56.4],
    [
      { at: 3, w: 2.4, low: true },
      { at: 9, w: 3 },
    ],
    T,
  );
  yardWall(
    b,
    f,
    [9, -56.4],
    [-9.6, -56.4],
    [
      { at: 6, w: 2.4, low: true },
      { at: 12.6, w: 3 },
    ],
    T,
  );
  yardWall(b, f, [-20, -2], [-20, 12], [{ at: 5.4, w: 2.4, low: true }], T);
  farRidge(b, {
    r: 220,
    from: 0,
    to: 200,
    h: (d) => 48 + 16 * Math.sin(d * 0.045) + 8 * Math.sin(d * 0.14 + 1),
    haze: 0.76,
    jag: 2.4,
    step: 3,
  });
  farRidge(b, { r: 226, from: -60, to: 0, h: (d) => 40 + 12 * Math.sin(d * 0.07) + 6 * Math.sin(d * 0.2), haze: 0.8, step: 3 });
  farRidge(b, { r: 236, from: 220, to: 300, h: (d) => 18 + 6 * Math.sin(d * 0.1), haze: 0.86, step: 3 });
  skyline(b, {
    r: 140,
    from: -20,
    to: 178,
    y: (d) => 6 + 6 * Math.sin((d + 20) * 0.016),
    h: [8, 16],
    haze: 0.44,
    lit: 0.13,
    roof: 'flat',
    gap: 0.26,
  });
  skyline(b, { r: 172, from: -16, to: 172, y: 20, h: [8, 17], haze: 0.62, lit: 0.09, roof: 'flat', gap: 0.4 });
  farShip(b, [-96, 168, -3], 62, 0.7);
  farShip(b, [-74, 190, -3], 48, 0.8);
  street(b, LIFE);
}
