import type { WorldBuilder } from '../../world/builder';
import { annex, yardWall } from '../../world/kit-annex';
import { DADO } from '../../world/kit-interior';
import { farChurch, farMast, skyline } from '../../world/kit-far';
import { put, street } from '../../world/life';
import { LIFE } from './life';

/** Waschkueche am Kanal: an der Westbruecke steht der Posten, durch den Dampf der Kessel kommt man an ihm vorbei. */
export function quarter(b: WorldBuilder): void {
  annex(
    b,
    -42.6,
    8.4,
    0,
    {
      w: 12,
      d: 7,
      h: 4.2,
      mat: 'plasterY',
      tint: [0.86, 0.74, 0.54],
      name: 'Прачечная',
      sign: 'ПРАЧЕЧНАЯ',
      doors: [
        ['front', -3.4, 'wood'],
        ['back', 3.2, 'wood'],
      ],
      window: ['left', 0.2],
      floor: 'tile',
      dado: DADO.none,
      wall: 'tileW',
      note: ['ОЧЕРЕДЬ', 0.4, 3.16, Math.PI],
      locker: [5.35, 1.8, -Math.PI / 2],
    },
    (g, y) => {
      for (const x of [-4, -1.8]) {
        b.cyl(g, 'chrome', x, y + 0.55, -2.3, 0.62, 0.66, 1.0, 14, [0.5, 0.42, 0.32]);
        b.cyl(g, 'flat', x, y + 1.02, -2.3, 0.56, 0.56, 0.03, 14, [0.5, 0.54, 0.54]);
        b.solid(g, x, -2.3, 1.3, 1.3, 0, 1.2, { see: true });
      }
      for (const z of [0.2, 1.3]) {
        b.tube(
          g,
          'flat',
          [
            [-0.6, 2.3, z],
            [4.6, 2.3, z],
          ],
          0.012,
          4,
          [0.3, 0.3, 0.3],
        );
        for (let i = 0; i < 3; i++) {
          b.box(g, 'cloth', 0.4 + i * 1.6, 1.62, z, 1.3, 1.3, 0.02, { tint: i % 2 ? [0.9, 1.0, 1.2] : [1.5, 1.46, 1.32] });
          b.solid(g, 0.4 + i * 1.6, z, 1.3, 0.05, 0.9, 2.3, { soft: true });
        }
      }
      put(b, g, 'korb', 4.4, y, -2.4, 0.3);
      put(b, g, 'eimer', 0.2, y, -2.7, 0);
    },
  );
  const f = b.frame(0, 0, 0, 0);
  yardWall(b, f, [-51.4, 8.4], [-48.7, 8.4]);
  yardWall(
    b,
    f,
    [-36.5, 8.4],
    [-20.4, 8.4],
    [
      { at: 3, w: 2.4, low: true },
      { at: 8.4, w: 3 },
    ],
  );
  // Hof an der Fontanka: Mauer mit Toroeffnung oestlich des Lagerhauses
  yardWall(
    b,
    f,
    [29.6, 19],
    [52.8, 19],
    [
      { at: 5, w: 2.4, low: true },
      { at: 13, w: 3.4 },
    ],
  );
  yardWall(
    b,
    f,
    [-2, 25],
    [14.2, 25],
    [
      { at: 6, w: 2.4, low: true },
      { at: 11, w: 3 },
    ],
  );
  skyline(b, { r: 142, from: -180, to: 180, h: [13, 19], haze: 0.4, lit: 0.15, roof: 'old', gap: 0.08 });
  skyline(b, { r: 176, from: -180, to: 180, h: [14, 24], haze: 0.64, lit: 0.09, roof: 'old', gap: 0.12 });
  farChurch(b, [-14, 178, 0], 52, 0.6);
  farChurch(b, [118, 172, 0], 38, 0.62);
  farMast(b, [38, 196, 0], 64, 0.7);
  street(b, LIFE);
}
