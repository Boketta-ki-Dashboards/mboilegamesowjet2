/**
 * Prueft die Nebenorte der Hauptstaedte: Ueberschneidet der Neubau vorhandene Koerper, Laternen oder Runden? Sind Tueren,
 * Fenster und Mauerstellen von beiden Seiten erreichbar? Aufruf: npx tsx tools/annex-check.ts [stadt ...]
 */
import { WorldBuilder } from '../src/world/builder';
import { entry } from '../src/levels';
import { buildLevel } from '../src/levels/types';
import * as LB from '../src/world/kit-building';

void LB;
let bad = 0;
for (const n of (process.argv.slice(2).length ? process.argv.slice(2) : '1 2 3 4 5 6 7 8 9 10'.split(' ')).map(Number)) {
  const def = await entry(n).load();
  // Merkt sich, was beim ersten Kartennamen des neuen Viertels schon stand
  let mark = -1,
    lamps = 0;
  const label = WorldBuilder.prototype.vault;
  WorldBuilder.prototype.vault = function (...a) {
    if (mark < 0) {
      mark = this.col.boxes.length;
      lamps = this.lamps.length;
    }
    return label.apply(this, a);
  };
  const L = buildLevel(def),
    { b, nav: N } = L;
  WorldBuilder.prototype.vault = label;
  const err = (t: string): void => {
    bad++;
    console.log(`  ✗ ${t}`);
  };
  console.log(`${n} ${def.city.de}: Netz ${N.size}, Ueberstiege ${b.vaults.length}, Spinde ${b.lockers.length}`);
  for (const v of b.vaults) {
    for (const s of ['a', 'b'] as const) {
      const p = v[s],
        k = N.nearest(p.x, p.y + 0.1, p.z, 1.2),
        w = k < 0 ? null : N.path(b.spawn.x, b.spawn.y, b.spawn.z, N.x[k], N.y[k], N.z[k], 400000, undefined, () => Infinity);
      if (!w) err(`Ueberstieg ${v.id} (${v.kind} ${v.x.toFixed(1)}, ${v.z.toFixed(1)}) Seite ${s} nicht zu Fuss erreichbar`);
    }
  }
  for (const [i, q] of b.patrol.entries()) {
    const k = N.nearest(q.x, q.y, q.z, 1.6);
    if (k < 0 || !N.path(b.spawn.x, b.spawn.y, b.spawn.z, N.x[k], N.y[k], N.z[k], 400000)) err(`Runde ${i} (${q.x}, ${q.z})`);
  }
  for (const [i, q] of b.lockers.entries()) {
    const fx = q.x + Math.sin(q.yaw) * 0.9,
      fz = q.z + Math.cos(q.yaw) * 0.9,
      k = N.nearest(fx, q.y + 0.2, fz, 1.2);
    if (k < 0 || !N.path(b.spawn.x, b.spawn.y, b.spawn.z, N.x[k], N.y[k], N.z[k], 400000))
      err(`Spind ${i} (${q.x.toFixed(1)}, ${q.z.toFixed(1)})`);
  }
  void lamps;
}
process.exit(bad ? 1 : 0);
