import { Frame, type WorldBuilder } from '../../world/builder';
import { annex, yardWall } from '../../world/kit-annex';
import { farCrane, farRidge, farShip, lampDot, skyline } from '../../world/kit-far';
import { put, street } from '../../world/life';
import { LIFE } from './life';

/** Netzwerkstatt am Kai: ein Ausgang zum Stapelhof, der andere ins Offene. Das Horn deckt die Schritte, nicht den Schatten. */
export function quarter(b: WorldBuilder): void {
  annex(
    b,
    -12,
    -33.6,
    0,
    {
      w: 14,
      d: 8,
      h: 4.6,
      mat: 'brickR',
      tint: [0.6, 0.52, 0.5],
      roof: 'gable',
      name: 'Такелажная мастерская',
      sign: 'ТАКЕЛАЖ',
      doors: [
        ['front', 3.4, 'wood'],
        ['back', -3.6, 'steel'],
      ],
      window: ['left', 0.4],
      note: ['НЕ ВЕРНУЛСЯ', 5.6, -3.66, 0],
      locker: [6.35, 2.2, -Math.PI / 2],
    },
    (g, y) => {
      put(b, g, 'netze', -5.2, y, 3.0, Math.PI);
      put(b, g, 'tau', -1.6, y, 0.4, 0);
      put(b, g, 'tau', 1.4, y, -2.4, 1);
      put(b, g, 'laterneholz', -5.6, y, -2.8, 0);
      put(b, g, 'werkbank', 1.8, y, 3.2, Math.PI);
      put(b, g, 'boot', -1.2, y, -3.0, 0.05);
    },
  );
  const f = b.frame(0, 0, 0, 0);
  // Stapelhof: eine Mauer trennt Kai und Lager, dazwischen drei verschiedene Wege
  yardWall(
    b,
    f,
    [-38.6, -31.4],
    [-19.1, -31.4],
    [
      { at: 5, w: 3 },
      { at: 13, w: 2.4, low: true },
    ],
  );
  yardWall(
    b,
    f,
    [-4.9, -31.4],
    [16.6, -31.4],
    [
      { at: 5, w: 2.4, low: true },
      { at: 11.4, w: 3.4 },
    ],
  );
  for (const [x, z, h, n] of [
    [-30, -22.4, 2.4, 0],
    [-27.4, -22.6, 1.3, 1],
    [-34, -25, 2.5, 2],
    [1, -26.6, 2.4, 3],
    [3.6, -26.2, 1.2, 4],
  ] as const) {
    const g = b.frame(x, z, 0.06 * (n - 2));
    b.box(g, 'woodG', 0, h / 2, 0, 2.4, h, 1.6, { tint: n % 2 ? [0.5, 0.42, 0.32] : [0.36, 0.42, 0.44] });
    b.solid(g, 0, 0, 2.4, 1.6, 0, h, h < 1.5 ? { see: true } : {});
  }
  farRidge(b, { r: 226, from: -74, to: 74, h: (d) => 26 + 9 * Math.sin(d * 0.06) + 5 * Math.sin(d * 0.19 + 1), haze: 0.8, step: 3 });
  skyline(b, { r: 200, from: -62, to: -10, y: 2, h: [6, 12], haze: 0.76, lit: 0.12, roof: 'flat', gap: 0.3 });
  skyline(b, { r: 152, from: 84, to: 276, y: 8, h: [10, 20], haze: 0.5, lit: 0.13, roof: 'flat', gap: 0.2 });
  skyline(b, { r: 186, from: 80, to: 280, y: 18, h: [11, 24], haze: 0.7, lit: 0.08, roof: 'flat', gap: 0.24 });
  farShip(b, [-24, 128, -2], 74, 0.44);
  farShip(b, [12, 148, -2], 60, 0.58);
  farShip(b, [44, 172, -2], 82, 0.7);
  farCrane(b, [-56, 146, -1], 28, 0.5, true);
  farCrane(b, [-50, 152, -1], 28, 0.54, true);
  farCrane(b, [66, 140, -1], 26, 0.48, true);
  lampDot(b, new Frame(30, 9, -190, 0), 0, 0, 0, 0.4, 0.9, 1);
  street(b, LIFE);
}
