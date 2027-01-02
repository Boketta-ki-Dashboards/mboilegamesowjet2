import type { WorldBuilder } from '../../world/builder';
import { annex, yardWall } from '../../world/kit-annex';
import { farChimney, farRidge, skyline } from '../../world/kit-far';
import { put, street } from '../../world/life';
import { LIFE } from './life';

/** Pumpenhaus mit zwei Austritten und der Wartungshof dahinter: wer Dampf laesst, kommt hier ungesehen fort. */
export function quarter(b: WorldBuilder): void {
  annex(
    b,
    46,
    -30.4,
    0,
    {
      w: 13,
      d: 7.4,
      h: 4.6,
      mat: 'brickR',
      tint: [0.7, 0.58, 0.5],
      name: 'Насосная',
      sign: 'НАСОСНАЯ № 3',
      doors: [
        ['front', -3.6, 'steel'],
        ['back', 3.4, 'steel'],
      ],
      window: ['right', 0.4],
      note: ['ЖУРНАЛ СМЕН', 2.2, 3.36, Math.PI],
      locker: [-5.8, -2.6, Math.PI / 2],
    },
    (g, y) => {
      for (const x of [-1.6, 1.4]) {
        b.rod(g.sub(x, y + 0.75, -0.7, 0), 'mgreen', 0, 0, 0, 0.62, 0.62, 1.4, 16, [0.32, 0.42, 0.38]);
        b.tube(
          g,
          'metal',
          [
            [x, y + 1.4, -0.7],
            [x, 2.5, -0.7],
            [x, 2.6, -3.3],
          ],
          0.14,
          8,
          [0.5, 0.42, 0.34],
        );
        b.solid(g, x, -0.7, 1.4, 1.4, 0, 1.6);
      }
      b.tube(
        g,
        'metal',
        [
          [-6, 2.6, -3.3],
          [6, 2.6, -3.3],
        ],
        0.16,
        8,
        [0.5, 0.42, 0.34],
      );
      put(b, g, 'manometer', -4.2, y, -3.36, 0);
      put(b, g, 'manometer', 4.9, y, -3.36, 0);
      put(b, g, 'werkbank', 4.4, y, 2.7, Math.PI);
      put(b, g, 'eimer', 5.6, y, -1.4, 0.4);
    },
  );
  const f = b.frame(0, 0, 0, 0);
  yardWall(b, f, [39.5, -34.1], [39.5, -50], [{ at: 7.6, w: 2.6 }]);
  yardWall(
    b,
    f,
    [39.5, -50],
    [60.5, -50],
    [
      { at: 7.6, w: 6 },
      { at: 16.4, w: 2.4, low: true },
    ],
  );
  yardWall(
    b,
    f,
    [60.5, -50],
    [60.5, -30.4],
    [
      { at: 6.4, w: 2.4, low: true },
      { at: 13, w: 3 },
    ],
  );
  yardWall(b, f, [60.5, -30.4], [52.6, -30.4]);
  b.locker(b.frame(59.9, -48.6, -Math.PI / 2), 0, 0, 0);
  b.label('РЕМОНТНЫЙ ДВОР', 50, -43, 8);
  farRidge(b, {
    r: 236,
    from: -180,
    to: 180,
    h: (d) => 24 + 9 * Math.sin(d * 0.05 + 1) + 5 * Math.sin(d * 0.16),
    haze: 0.82,
    jag: 2,
    step: 4,
  });
  skyline(b, { r: 150, from: -180, to: 180, h: [11, 22], haze: 0.5, lit: 0.13, roof: 'saw', gap: 0.22 });
  skyline(b, { r: 186, from: -180, to: 180, h: [14, 32], haze: 0.7, lit: 0.06, roof: 'mixed', gap: 0.3 });
  for (const [a, r, h] of [
    [24, 168, 62],
    [31, 174, 70],
    [38, 170, 58],
    [96, 178, 66],
    [-120, 176, 54],
    [-64, 184, 60],
  ] as const)
    farChimney(b, [a, r], h, 0.62);
  street(b, LIFE);
}
