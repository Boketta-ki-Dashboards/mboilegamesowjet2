/**
 * Geht jede Kante des Wegenetzes in 10-cm-Schritten ab: faellt der Boden dazwischen weg oder steht etwas im Weg, bleibt eine
 * Figur dort haengen, obwohl die Wegsuche den Uebergang fuer frei haelt. Aufruf: npx tsx tools/gap-check.ts <stadt ...>
 */
import { entry } from '../src/levels';
import { buildLevel } from '../src/levels/types';

let bad = 0;
for (const n of process.argv.slice(2).map(Number)) {
  const def = await entry(n).load(),
    L = buildLevel(def),
    N = L.nav,
    C = L.b.col,
    hits: { x: number; y: number; z: number; d: number; n: number }[] = [];
  for (let i = 0; i < N.size; i++) {
    if (L.sealed[i]) continue;
    for (let k = 0; k < 8; k++) {
      const m = N.link[i * 8 + k];
      if (m <= i) continue;
      const l = Math.hypot(N.x[m] - N.x[i], N.z[m] - N.z[i]),
        s = Math.ceil(l / 0.1);
      let y = N.y[i];
      for (let j = 1; j <= s; j++) {
        const x = N.x[i] + ((N.x[m] - N.x[i]) * j) / s,
          z = N.z[i] + ((N.z[m] - N.z[i]) * j) / s,
          g = C.ground(x, z, y + 0.05).y,
          d = Math.abs(g - y);
        if (d > 0.42) {
          const h = hits.find((q) => Math.hypot(q.x - x, q.z - z) < 2.5);
          if (h) h.n++;
          else hits.push({ x, y, z, d, n: 1 });
          break;
        }
        y = g;
      }
    }
  }
  console.log(`${n} ${def.city.de}: ${hits.length} Stellen`);
  for (const h of hits) {
    bad++;
    console.log(`   (${h.x.toFixed(1)}, ${h.y.toFixed(1)}, ${h.z.toFixed(1)}) Sprung ${h.d.toFixed(2)} m, ${h.n} Kanten`);
  }
}
process.exit(bad ? 1 : 0);
