import type { WorldBuilder } from '../../world/builder';
import { farBridge, farChimney, farRidge, foreland, skyline } from '../../world/kit-far';
import { street } from '../../world/life';
import { LIFE } from './life';

/** Fernkulisse: das flache linke Ufer, die Fackeln der Raffinerie im Norden, die Stadt im Osten. */
export function quarter(b: WorldBuilder): void {
  foreland(b, -260, -260, -92, 260, -2.6, 0.3);
  farRidge(b, { r: 240, from: -180, to: 180, h: (d) => 7 + 2 * Math.sin(d * 0.07), haze: 0.9, step: 6 });
  skyline(b, { r: 190, from: -150, to: -40, y: -2, h: [5, 11], haze: 0.62, lit: 0.1, roof: 'old', gap: 0.5 });
  skyline(b, { r: 148, from: -22, to: 200, h: [9, 19], haze: 0.48, lit: 0.16, roof: 'mixed', gap: 0.2 });
  skyline(b, { r: 186, from: -22, to: 200, h: [12, 26], haze: 0.7, lit: 0.09, roof: 'flat', gap: 0.26 });
  for (const [a, r, h] of [
    [8, 170, 46],
    [13, 176, 54],
    [19, 172, 42],
    [64, 182, 50],
  ] as const)
    farChimney(b, [a, r], h, 0.58);
  farBridge(b, -260, -150, -96, -120, -1, 0.66, 7);
  street(b, LIFE);
}
