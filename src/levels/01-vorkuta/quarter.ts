import type { WorldBuilder } from '../../world/builder';
import { annex, yardWall } from '../../world/kit-annex';
import { DADO } from '../../world/kit-interior';
import { farChimney, farRidge, skyline } from '../../world/kit-far';
import { put, street } from '../../world/life';
import { LIFE } from './life';

/** Hinterhof des Milchladens: geraeumte Anlieferung ohne Spuren, Kuehlhaus mit zweitem Ausgang, zwei Mauern zum Uebersteigen. */
export function quarter(b: WorldBuilder): void {
  const f = b.frame(48, 30, -2.0);
  yardWall(b, f, [3.4, -2.5], [9, -2.5]);
  yardWall(b, f, [-9, -2.5], [-3.4, -2.5]);
  yardWall(b, f, [9, -2.5], [9, -14.5], [{ at: 4.4, w: 2.4, low: true }]);
  yardWall(b, f, [-9, -2.5], [-9, -8.4], [{ at: 1.4, w: 2.2, low: true }]);
  yardWall(b, f, [9, -14.5], [-4.6, -14.5], [{ at: 1.6, w: 4.2 }]);
  // Geraeumte Spur: fester Belag, auf dem kein Abdruck bleibt
  b.path('pave', 3.4, [f.px(5, -4.5), f.pz(5, -4.5)], [f.px(5.2, -20), f.pz(5.2, -20)], [66, 20]);
  annex(
    b,
    f.px(-7.2, -11.6),
    f.pz(-7.2, -11.6),
    -2.0,
    {
      w: 6.4,
      d: 6,
      mat: 'brickW',
      tint: [0.74, 0.8, 0.86],
      name: 'Молочный склад',
      sign: 'ХОЛОДИЛЬНИК',
      doors: [
        ['right', 0.4, 'steel'],
        ['back', 0.8, 'steel'],
      ],
      window: ['left', 0.2],
      floor: 'tile',
      dado: DADO.none,
      wall: 'tileW',
      light: [0.86, 0.95, 1],
      note: ['НАКЛАДНАЯ', -1.6, 2.66, Math.PI],
    },
    (g, y) => {
      // Drei Kannen sind abgefuellt und beschriftet, fuer Haeuser, die auf keinem Plan stehen
      for (const [x, z] of [
        [-2.4, -2.1],
        [-1.7, -2.3],
        [-2.2, -1.4],
      ] as const) {
        b.lathe(
          g,
          'chrome',
          x,
          z,
          [
            [0.22, y],
            [0.24, y + 0.36],
            [0.13, y + 0.5],
            [0.15, y + 0.62],
          ],
          12,
          [0.7, 0.72, 0.72],
        );
        b.solid(g, x, z, 0.44, 0.44, 0, 0.8, { see: true });
      }
      put(b, g, 'packkisten', 1.6, y, 2.1, Math.PI);
      put(b, g, 'sackkarre', -0.4, y, -2.3, 0.3);
    },
  );
  b.locker(f, 8.5, 0, -9.6, -Math.PI / 2);
  farRidge(b, { r: 236, from: -180, to: 180, h: (d) => 8 + 4 * Math.sin(d * 0.06) + 2 * Math.sin(d * 0.21), haze: 0.84, step: 4 });
  skyline(b, { r: 156, from: -180, to: 180, h: [9, 17], haze: 0.52, lit: 0.12, roof: 'flat', gap: 0.24 });
  skyline(b, { r: 190, from: -180, to: 180, h: [10, 22], haze: 0.72, lit: 0.07, roof: 'saw', gap: 0.4 });
  for (const [a, r, h] of [
    [-38, 176, 44],
    [-34, 180, 52],
    [64, 184, 48],
    [128, 178, 40],
  ] as const)
    farChimney(b, [a, r], h, 0.66);
  street(b, LIFE);
}
