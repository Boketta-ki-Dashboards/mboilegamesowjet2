import type { Frame, WorldBuilder } from './builder';
import type { RGB } from './materials';

/** Kleine Schirmleuchte ueber einem Bedienpunkt. */
export function baseLight(b: WorldBuilder, f: Frame, x: number, y: number, z: number, c: RGB, int: number, range: number): void {
  b.lathe(
    f,
    'enamel',
    x,
    z,
    [
      [0.15, 0],
      [0.05, 0.09],
      [0.03, 0.13],
    ],
    10,
    [0.12, 0.2, 0.17],
    0,
    6.2832,
    y,
  );
  b.box(f, 'glow', x, y - 0.01, z, 0.09, 0.04, 0.09, { tint: c });
  b.lamp(f, x, y - 0.1, z + 0.12, c, int, range, { kind: 'accent' });
}
