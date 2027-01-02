import { Frame, type WorldBuilder } from '../../world/builder';
import { annex, yardWall } from '../../world/kit-annex';
import { railing } from '../../world/kit-interior';
import { outdoorStairs } from '../../world/kit-props';
import { farCrane, farRidge, foreland, farShip, lampDot, skyline } from '../../world/kit-far';
import { put, street } from '../../world/life';
import { LIFE } from './life';

/** Werkstatt an der Hangkante: vorn die Gasse, hinten ein Balkon mit eigener Treppe zum Hafen, am Posten vorbei. */
export function quarter(b: WorldBuilder): void {
  const Y = 5;
  annex(
    b,
    51.8,
    33.4,
    0,
    {
      w: 8.4,
      d: 7.8,
      h: 4.2,
      mat: 'stone',
      tint: [0.6, 0.56, 0.52],
      roof: 'gable',
      name: 'Лодочная мастерская',
      sign: 'МОТОРЫ',
      doors: [
        ['back', -1.8, 'wood'],
        ['front', 0, 'steel'],
      ],
      window: ['left', 0.4],
      note: ['ЗАБРАТЬ ДО ПЯТНИЦЫ', 2.2, -3.56, 0],
      locker: [3.55, 2.6, -Math.PI / 2],
    },
    (g, y) => {
      put(b, g, 'werkbank', -2.6, y, 3.1, Math.PI);
      put(b, g, 'tau', 2.2, y, -1.8, 0);
      put(b, g, 'laterneholz', -3.2, y, -2.8, 0);
      put(b, g, 'netze', 2.6, y, 0.4, -Math.PI / 2);
    },
  );
  // Balkon ueber der Stuetzmauer, Treppe nach Westen an der Wand hinunter
  const g = new Frame(51.8, 0, 40.1, 0),
    M: [number, number, number] = [0.34, 0.36, 0.36];
  b.box(g, 'metal', 0, Y - 0.08, 0.1, 2.8, 0.12, 4.9, { tint: M });
  b.walk(g, 0, 0.1, 2.6, 5.2, Y + 0.02, Y + 0.02, 'metal');
  b.solid(g, 0, 1.2, 2.6, 2.6, Y - 0.3, Y - 0.08, { see: true });
  railing(
    b,
    g,
    [
      [1.35, Y, -0.6],
      [1.35, Y, 2.5],
    ],
    1.0,
    0.5,
    false,
  );
  b.solid(g, 1.38, 0.9, 0.1, 3.2, Y - 0.2, Y + 1.05, { see: true });
  railing(
    b,
    g,
    [
      [-1.35, Y, 2.5],
      [1.35, Y, 2.5],
    ],
    1.0,
    0.5,
    false,
  );
  b.solid(g, 0, 2.52, 2.7, 0.1, Y - 0.2, Y + 1.05, { see: true });
  for (const z of [0.9, 2.3])
    for (const x of [-1.2, 1.2]) {
      b.box(g, 'metal', x, Y / 2, z, 0.14, Y, 0.14, { tint: M });
      b.solid(g, x, z, 0.2, 0.2, 0, Y - 0.3, { see: true });
    }
  outdoorStairs(b, 50.5 - 4.8, 41.7, -Math.PI / 2, 1.7, 9.6, 0, Y, 'metal', 'metal');
  b.solid(new Frame(48.9, 0, 41.7, 0), 0, 0, 3.2, 1.7, -1, 3.0, { see: true });
  // Gelaender vor der Hangkante: neben der Werkstatt laeuft das Gelaende flach aus, dort ginge es sonst hinter die Mauer
  for (const [x0, x1] of [
    [40.5, 50.4],
    [53.2, 56.8],
  ]) {
    const h = new Frame((x0 + x1) / 2, Y, 38.05, 0),
      w = x1 - x0;
    railing(
      b,
      h,
      [
        [-w / 2, 0, 0],
        [w / 2, 0, 0],
      ],
      1.0,
      0.6,
      false,
    );
    b.solid(h, 0, 0, w, 0.12, -1, 1.05, { see: true });
  }
  for (const x of [-1.38, 1.38]) {
    railing(
      b,
      g,
      [
        [x, Y, -2.05],
        [x, Y, -0.2],
      ],
      1.0,
      0.6,
      false,
    );
    b.solid(g, x, -1.1, 0.1, 1.9, Y - 1.4, Y + 1.05, { see: true });
  }
  // Unter dem Lauf ist zu, solange man dort nicht stehen kann
  b.solid(new Frame(44.9, 0, 41.7, 0), 0, 0, 4.2, 1.7, -1, 0.95, { see: true });
  b.lamp(g, 0, Y + 2.6, 0.6, [1, 0.78, 0.5], 8, 10);
  b.box(g, 'metal', 1.3, Y + 1.4, 0.2, 0.07, 2.8, 0.07, { tint: M });
  b.box(g, 'glow', 1.0, Y + 2.7, 0.2, 0.3, 0.14, 0.2, { tint: [1, 0.84, 0.6] });
  b.label('БАЛКОН', 47, 42, 7);
  const f = b.frame(0, 0, 0, 0),
    T = { mat: 'stone' as const, tint: [0.56, 0.52, 0.48] as [number, number, number] };
  yardWall(b, f, [-11, -38.6], [-11, -26], [{ at: 4.6, w: 2.4, low: true }], T);
  yardWall(b, f, [47, 24], [56, 24], [{ at: 3.2, w: 2.6 }], T);
  yardWall(
    b,
    f,
    [3, 30],
    [20.8, 30],
    [
      { at: 4, w: 2.4, low: true },
      { at: 10.6, w: 3 },
    ],
    T,
  );
  // Der Kai war eine einzige offene Flaeche ohne Deckung: drei Lagermauern brechen die Sicht, jede mit einer niedrigen Stelle (0.16)
  yardWall(b, f, [-61, 44.6], [-61, 51.4], [{ at: 2.6, w: 2.4, low: true }], T);
  yardWall(b, f, [-41, 54.8], [-41, 61.6], [{ at: 2.2, w: 2.4, low: true }], T);
  yardWall(b, f, [22, 54], [22, 61], [{ at: 2.4, w: 2.4, low: true }], T);
  b.locker(b.frame(-61.56, 45.6, -Math.PI / 2), 0, 0, 0);
  b.locker(b.frame(-40.44, 60.7, Math.PI / 2), 0, 0, 0);
  // Die vier Hangstufen laufen beiderseits der Karte weiter
  for (const s of [-1, 1])
    for (const [z0, z1, y] of [
      [-190, -40.4, 14.7],
      [-40.4, -0.4, 9.7],
      [-0.4, 39.6, 4.7],
      [39.6, 68, -0.3],
    ])
      foreland(b, s * 91.6, z0, s * 210, z1, y);
  foreland(b, -91.6, -190, 91.6, -91.6, 14.7);
  farRidge(b, { r: 216, from: 96, to: 264, h: (d) => 20 + 8 * Math.sin(d * 0.07) + 4 * Math.sin(d * 0.21), haze: 0.8, step: 3 });
  skyline(b, {
    r: 150,
    from: -84,
    to: 84,
    y: (d) => 18 + 5 * Math.sin(d * 0.06),
    h: [9, 18],
    haze: 0.48,
    lit: 0.14,
    roof: 'mixed',
    gap: 0.24,
  });
  skyline(b, {
    r: 184,
    from: -86,
    to: 86,
    y: (d) => 34 + 8 * Math.sin(d * 0.05 + 1),
    h: [8, 18],
    haze: 0.68,
    lit: 0.1,
    roof: 'flat',
    gap: 0.34,
  });
  skyline(b, { r: 206, from: 120, to: 240, y: 4, h: [5, 11], haze: 0.76, lit: 0.12, roof: 'flat', gap: 0.44 });
  farShip(b, [168, 132, -2], 72, 0.46);
  farShip(b, [204, 156, -2], 58, 0.6);
  farShip(b, [140, 168, -2], 66, 0.68);
  for (const [a, r] of [
    [122, 132],
    [128, 140],
    [226, 136],
    [232, 146],
  ] as const)
    farCrane(b, [a, r, -1], 27, 0.5, true);
  lampDot(b, new Frame(-36, 8, 178, 0), 0, 0, 0, 0.42, 0.9, 1);
  street(b, LIFE);
}
