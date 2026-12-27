import type { WorldBuilder } from '../../world/builder';
import { annex, yardWall } from '../../world/kit-annex';
import { outdoorStairs } from '../../world/kit-props';
import { farChimney, farTower, skyline } from '../../world/kit-far';
import { put, street } from '../../world/life';
import { LIFE } from './life';

/** Ladehof des Archivs: Tuer am Ostende des Gangs, zweiter Kopierraum, Rampe, zwei Mauern zur Strasse. */
export function quarter(b: WorldBuilder): void {
  // Stufen vom Archivgang (1 m hoch) in den Hof
  outdoorStairs(b, 50.2, -64.5, Math.PI / 2, 2.2, 2.6, 0, 1.0, 'granite', 'stone');
  annex(
    b,
    61,
    -64,
    0,
    {
      w: 11,
      d: 8,
      h: 4.4,
      mat: 'brickW',
      tint: [0.8, 0.68, 0.54],
      name: 'Копировальный цех',
      sign: 'КОПИЯ · 2',
      doors: [
        ['left', -0.4, 'steel'],
        ['front', 3.2, 'steel'],
      ],
      window: ['back', 2.6],
      floor: 'lino',
      note: ['ВТОРОЙ ЭКЗЕМПЛЯР', -1.4, -3.66, 0],
      locker: [4.85, -1.0, -Math.PI / 2],
    },
    (g, y) => {
      // Zwei Kopierpressen, auf der zweiten liegt noch ein Bogen
      for (const x of [-1.4, 1.8]) {
        b.box(g, 'mgreen', x, y + 0.5, 0.6, 1.5, 1.0, 0.9, { tint: [0.34, 0.4, 0.36] });
        b.box(g, 'metal', x, y + 1.06, 0.6, 1.56, 0.08, 0.96, { tint: [0.5, 0.52, 0.5] });
        b.cyl(g.sub(x + 0.92, y + 1.0, 0.6, 0), 'chrome', 0, 0, 0, 0.2, 0.2, 0.05, 12, [0.6, 0.6, 0.58]);
        b.solid(g, x, 0.6, 1.5, 0.9, 0, 1.12, { see: true });
      }
      b.box(g, 'flat', 1.8, y + 1.11, 0.55, 0.42, 0.006, 0.58, { ry: 0.2, tint: [0.84, 0.8, 0.68] });
      put(b, g, 'zeitstapel', -4.6, y, 3.1, 0.2);
      put(b, g, 'zeitstapel', -4.4, y, -3.0, 1.2);
      put(b, g, 'packkisten', 0.6, y, 3.3, Math.PI);
      put(b, g, 'sackkarre', 4.6, y, 1.4, 2.8);
    },
  );
  const f = b.frame(0, 0, 0, 0),
    T = { mat: 'brickW' as const, tint: [0.66, 0.56, 0.46] as [number, number, number] };
  yardWall(
    b,
    f,
    [49.2, -50.4],
    [76, -50.4],
    [
      { at: 3.6, w: 2.4, low: true },
      { at: 12, w: 4 },
      { at: 20.6, w: 2.4, low: true },
    ],
    T,
  );
  yardWall(b, f, [76, -50.4], [76, -81], [{ at: 7.4, w: 7.4 }], T);
  yardWall(b, f, [76, -81], [49.2, -81], [{ at: 10, w: 2.4, low: true }], T);
  b.label('ПОГРУЗКА', 62, -56, 8);
  b.locker(b.frame(74.9, -78.6, -Math.PI / 2), 0, 0, 0);
  skyline(b, { r: 150, from: -180, to: 180, h: [16, 27], haze: 0.44, lit: 0.17, roof: 'mixed', gap: 0.1 });
  skyline(b, { r: 188, from: -180, to: 180, h: [18, 36], haze: 0.66, lit: 0.11, roof: 'flat', gap: 0.16 });
  for (const [a, r, h] of [
    [-22, 200, 118],
    [68, 216, 108],
    [172, 208, 112],
    [-112, 212, 104],
  ] as const)
    farTower(b, [a, r], h, 0.68);
  for (const [a, r, h] of [
    [104, 186, 60],
    [110, 192, 64],
  ] as const)
    farChimney(b, [a, r], h, 0.66);
  street(b, LIFE);
}
