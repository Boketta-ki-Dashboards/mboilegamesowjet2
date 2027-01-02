import type { WorldBuilder } from '../../world/builder';
import { annex, yardWall } from '../../world/kit-annex';
import { farBridge, farChimney, farRidge, foreland, skyline } from '../../world/kit-far';
import { put, street } from '../../world/life';
import { LIFE } from './life';

/** Bastion unter der Terrasse: zwei Lichtschatten, eine Mauer dazwischen; vom Sockel aus sieht man den Suchkegel wandern. */
export function quarter(b: WorldBuilder): void {
  annex(
    b,
    -52,
    -42.8,
    0,
    {
      w: 11,
      d: 7,
      h: 4.2,
      mat: 'stone',
      tint: [0.8, 0.74, 0.66],
      name: 'Мастерская мозаики',
      sign: 'РЕСТАВРАЦИЯ',
      doors: [
        ['front', 2.6, 'wood'],
        ['right', -1.4, 'steel'],
      ],
      window: ['left', 0.2],
      note: ['ИМЯ НЕ ЧИТАЕТСЯ', -3.4, -3.16, 0],
      locker: [-4.85, 2.0, Math.PI / 2],
    },
    (g, y) => {
      // Auf dem Tisch ein halbes Gesicht aus Mosaiksteinen
      b.box(g, 'woodD', -0.6, y + 0.78, -0.6, 2.6, 0.06, 1.3, { tint: [0.5, 0.38, 0.26] });
      for (const x of [-1.7, 0.5]) b.box(g, 'woodD', x, y + 0.38, -0.6, 0.1, 0.76, 1.1, { tint: [0.44, 0.33, 0.22] });
      for (let i = 0; i < 60; i++) {
        const a = b.r() * 6.28,
          r = 0.1 + b.r() * 0.42;
        b.box(g, 'enamel', -0.6 + Math.cos(a) * r * 1.5, y + 0.82, -0.6 + Math.sin(a) * r, 0.07, 0.02, 0.07, {
          ry: a,
          tint: i % 3 ? [0.62, 0.42, 0.3] : [0.2, 0.3, 0.42],
        });
      }
      b.solid(g, -0.6, -0.6, 2.6, 1.3, 0, 0.9, { see: true });
      put(b, g, 'eimer', 3.6, y, 2.4, 0.2);
      put(b, g, 'werkbank', -3.4, y, 2.8, Math.PI);
      put(b, g, 'leiter', 2.6, y, -3.1, 0);
      put(b, g, 'packkisten', 4.2, y, -2.7, 0);
    },
  );
  const f = b.frame(0, 0, 0, 0),
    T = { mat: 'stone' as const, tint: [0.7, 0.65, 0.58] as [number, number, number] };
  yardWall(
    b,
    f,
    [11, -45],
    [52, -45],
    [
      { at: 6, w: 2.4, low: true },
      { at: 16, w: 3.2 },
      { at: 27, w: 2.4, low: true },
      { at: 36, w: 2.6 },
    ],
    T,
  );
  yardWall(
    b,
    f,
    [-45.6, -45],
    [-20, -45],
    [
      { at: 5, w: 3 },
      { at: 15, w: 2.4, low: true },
    ],
    T,
  );
  // Blinder Sockel im Schatten: von hier ueberblickt man den Kegel
  const g = b.frame(33, -47.6, 0);
  b.box(g, 'graniteW', 0, 0.5, 0, 3.4, 1.0, 1.6, { tint: [0.6, 0.58, 0.54] });
  b.box(g, 'graniteW', 0, 1.7, -0.3, 1.6, 1.5, 0.9, { tint: [0.56, 0.54, 0.5] });
  b.solid(g, 0, 0, 3.4, 1.6, 0, 1.0, { see: true });
  b.solid(g, 0, -0.3, 1.6, 0.9, 1, 2.4);
  // Vorland: oben die Terrasse, unten die Stadt; nach Osten faellt es zum Strom ab
  foreland(b, -240, -240, 240, -98.6, b.baseH(0, -96) - 0.3);
  for (const s of [-1, 1]) {
    foreland(b, s * 98.6, -98.6, s * 240, -53, b.baseH(s * 90, -90) - 0.3);
    foreland(b, s * 98.6, -53, s * 240, 240, -0.4);
  }
  farRidge(b, { r: 240, from: 40, to: 150, h: (d) => 7 + 2 * Math.sin(d * 0.11), haze: 0.84, step: 4 });
  skyline(b, { r: 152, from: 158, to: 400, h: [10, 20], haze: 0.48, lit: 0.13, roof: 'flat', gap: 0.2 });
  skyline(b, { r: 188, from: 154, to: 404, h: [12, 28], haze: 0.7, lit: 0.08, roof: 'mixed', gap: 0.26 });
  skyline(b, { r: 214, from: 46, to: 146, h: [5, 10], haze: 0.8, lit: 0.08, roof: 'old', gap: 0.5 });
  farBridge(b, 168, 66, 214, 40, 9, 0.68, 6);
  for (const [a, r, h] of [
    [-52, 184, 54],
    [-46, 190, 60],
    [196, 180, 50],
  ] as const)
    farChimney(b, [a, r], h, 0.68);
  street(b, LIFE);
}
