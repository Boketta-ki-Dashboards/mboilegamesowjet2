import type { WorldBuilder } from '../../world/builder';
import { farMast, farRidge } from '../../world/kit-far';
import { farPlant } from '../../world/kit-pripyat';
import { street } from '../../world/life';
import { LIFE } from './life';

/** Fernkulisse: Kiefernwald rundum, im Suedosten das Kraftwerk, Masten; keine hellen Fenster, nirgends. */
export function quarter(b: WorldBuilder): void {
  farRidge(b, { r: 168, from: -180, to: 180, h: (d) => 11 + 2.4 * Math.sin(d * 0.9) + 1.6 * Math.sin(d * 2.3), haze: 0.42, step: 1.2 });
  farRidge(b, { r: 236, from: -180, to: 180, h: (d) => 15 + 3 * Math.sin(d * 0.31) + 1.6 * Math.sin(d * 1.1), haze: 0.72, step: 2 });
  farPlant(b, 128, 214, 0.5);
  farMast(b, [110, 196], 34, 0.56);
  farMast(b, [98, 206], 34, 0.6);
  farMast(b, [146, 204], 34, 0.58);
  street(b, LIFE);
}
