import type { WorldBuilder } from '../../world/builder';
import { farChurch, farRidge, skyline } from '../../world/kit-far';
import { farSpires } from '../../world/kit-kazan';
import { street } from '../../world/life';
import { LIFE } from './life';

/** Fernkulisse: die zugefrorene Kasanka im Norden, Daecher und Tuerme der Altstadt, Kirchen, niedrige Minarette. */
export function quarter(b: WorldBuilder): void {
  farRidge(b, { r: 240, from: -180, to: 180, h: (d) => 9 + 3 * Math.sin(d * 0.06), haze: 0.88, step: 5 });
  skyline(b, { r: 146, from: 30, to: 300, h: [8, 17], haze: 0.48, lit: 0.13, roof: 'old', gap: 0.22 });
  skyline(b, { r: 184, from: 20, to: 330, h: [11, 24], haze: 0.7, lit: 0.08, roof: 'mixed', gap: 0.26 });
  farChurch(b, [118, 158], 30, 0.56);
  farChurch(b, [196, 166], 26, 0.6, true);
  farSpires(
    b,
    [
      [228, 156, 30],
      [244, 164, 27],
      [262, 158, 32],
      [150, 170, 29],
    ],
    0.56,
  );
  street(b, LIFE);
}
