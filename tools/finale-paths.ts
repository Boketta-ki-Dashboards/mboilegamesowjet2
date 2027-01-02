// Fluchtwege der letzten Dreiergruppe: Weglaenge und freie Sprintzeit vom jeweils letzten Fund bis in die Ausgangszone,
// fuer alle sechs Reihenfolgen. Aufruf: npx tsx tools/finale-paths.ts [stadt ...]
import { buildLevel, type BuiltLevel } from '../src/levels/types';
import { LEVELS, entry } from '../src/levels/index';
import { standNode } from '../src/levels/validate';
import { SPRINT } from '../src/player/player';

export const ORDERS = [
  [7, 8, 9],
  [7, 9, 8],
  [8, 7, 9],
  [8, 9, 7],
  [9, 7, 8],
  [9, 8, 7],
];
/** Begehbarer Weg vom Standplatz eines Plakats bis zum Rand der Ausgangszone, in Metern. */
export function escape(L: BuiltLevel, n: number): number {
  const N = L.nav,
    q = L.b.posters.find((p) => p.n === n)!,
    k = standNode(L, q.x, q.y, q.z, q.nx, q.nz);
  if (k < 0) return Infinity;
  return N.distance(N.x[k], N.y[k], N.z[k], L.b.exit.x, L.b.exit.y, L.b.exit.z) - L.b.exit.r;
}
if (process.argv[1]?.includes('finale-paths')) {
  const want = process.argv.slice(2).map(Number);
  for (let i = 0; i < LEVELS.length; i++) {
    if (want.length && !want.includes(i + 1)) continue;
    const L = buildLevel(await entry(i + 1)!.load()),
      e = new Map([7, 8, 9].map((n) => [n, escape(L, n)]));
    console.log(
      `${String(i + 1).padStart(2)} ${L.def.city.de.padEnd(12)}`,
      ORDERS.map((o) => `${o.join('-')}: ${e.get(o[2])!.toFixed(0)} m / ${(e.get(o[2])! / SPRINT).toFixed(1)} s`).join(' | '),
    );
  }
}
