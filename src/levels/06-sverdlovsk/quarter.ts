import type { WorldBuilder } from '../../world/builder';
import { annex, yardWall } from '../../world/kit-annex';
import { rails } from '../../world/kit-props';
import { farChimney, farRidge, skyline } from '../../world/kit-far';
import { put, street } from '../../world/life';
import { LIFE } from './life';

/** Strassenbahnhalle neben der Stempelstelle: durch das Depot oder ueber den Blechzaun, beides klingt verschieden. */
export function quarter(b: WorldBuilder): void {
  annex(
    b,
    49,
    -7.4,
    0,
    {
      w: 19,
      d: 9.6,
      h: 5.4,
      mat: 'brickR',
      tint: [0.66, 0.5, 0.42],
      roof: 'gable',
      name: 'Трамвайное депо',
      sign: 'ДЕПО № 1',
      doors: [
        ['front', -6.6, 'steel'],
        ['back', 6.4, 'steel'],
        ['right', -2.6, 'steel'],
      ],
      window: ['left', -2.0],
      note: ['ПОСЛЕДНИЙ РЕЙС', 4.4, 4.46, Math.PI],
      locker: [8.85, 3.6, -Math.PI / 2],
    },
    (g, y) => {
      rails(b, [
        [g.px(-9, 0.6), g.pz(-9, 0.6)],
        [g.px(9, 0.6), g.pz(9, 0.6)],
      ]);
      // Ausgeschlachteter Triebwagen: Deckung in Laengsrichtung, an beiden Enden kommt man vorbei
      b.box(g, 'enamel', 1, y + 0.95, 0.6, 9.4, 1.1, 2.1, { tint: [0.5, 0.14, 0.1] });
      b.box(g, 'enamel', 1, y + 1.95, 0.6, 9.4, 0.9, 2.06, { tint: [0.74, 0.68, 0.5] });
      for (const s of [-1, 1])
        for (let i = 0; i < 7; i++) b.box(g, 'winDark', -2.8 + i * 1.26, y + 1.95, 0.6 + s * 1.04, 0.94, 0.66, 0.03, { uv: 5 });
      b.box(g, 'metal', 1, y + 2.46, 0.6, 9.2, 0.14, 1.9, { tint: [0.4, 0.4, 0.38] });
      // Stirnseiten: Frontscheibe, Scheinwerfer, Liniennummer
      for (const s of [-1, 1]) {
        const e = g.sub(1 + s * 4.72, y, 0.6, (s * Math.PI) / 2);
        b.box(e, 'winDark', 0, 1.95, 0, 1.6, 0.76, 0.04, { uv: 5 });
        b.cyl(e.sub(0, 0.95, 0.03, 0), 'chrome', 0, 0, 0, 0.14, 0.14, 0.06, 12, [0.7, 0.7, 0.64]);
        b.sign(e, '3 · ДЕПО', 'dark', 0, 2.42, 0.03, 0.9, 0.18);
        b.box(e, 'metal', 0, 0.36, 0.06, 2.0, 0.18, 0.12, { tint: [0.24, 0.24, 0.24] });
      }
      for (const x of [-2.4, 4.4]) b.cyl(g.sub(x, y + 0.3, 0.6, 0), 'metal', 0, 0, 0, 0.32, 0.32, 1.7, 12, [0.2, 0.2, 0.2]);
      b.solid(g, 1, 0.6, 9.4, 2.1, 0, 2.6);
      put(b, g, 'werkbank', -3.6, y, -4.1, 0);
      put(b, g, 'trommel', 2.4, y, -3.7, 0.2);
      put(b, g, 'sicherungskasten', 0.6, y, -4.46, 0);
      put(b, g, 'reifen', -8.2, y, 3.8, 0.4);
      put(b, g, 'eimer', -5.2, y, 3.9, 0);
    },
  );
  const f = b.frame(0, 0, 0, 0),
    T = { mat: 'corr' as const, tint: [0.46, 0.5, 0.48] as [number, number, number], h: 2.2 };
  yardWall(b, f, [58.6, -10.4], [66, -10.4], [{ at: 2.6, w: 2.4, low: true }], T);
  yardWall(b, f, [39.4, -10.4], [33.4, -10.4], [{ at: 1.6, w: 2.6 }], T);
  yardWall(b, f, [58.6, 0], [66, 0], [{ at: 2, w: 3 }], T);
  yardWall(b, f, [-10, -20], [-10, -34], [{ at: 4, w: 2.4, low: true }], { mat: 'brickR' });
  farRidge(b, { r: 236, from: -180, to: 180, h: (d) => 14 + 6 * Math.sin(d * 0.05) + 3 * Math.sin(d * 0.17), haze: 0.84, step: 4 });
  skyline(b, { r: 146, from: -180, to: 180, h: [10, 20], haze: 0.46, lit: 0.13, roof: 'saw', gap: 0.2 });
  skyline(b, { r: 182, from: -180, to: 180, h: [12, 27], haze: 0.68, lit: 0.08, roof: 'mixed', gap: 0.26 });
  for (const [a, r, h] of [
    [58, 160, 46],
    [66, 168, 54],
    [142, 164, 50],
    [150, 172, 58],
    [-78, 180, 44],
  ] as const)
    farChimney(b, [a, r], h, 0.6);
  street(b, LIFE);
}
