/**
 * Sucht Dinge der Aussenwelt, die in einem begehbaren Raum stehen: Laternen, Autos, Hofmauern. Sie waeren nur zu sehen, solange man
 * hinaussieht, und versperren trotzdem den Weg.   npx tsx tools/room-check.ts [stadt ...]
 */
import { entry } from '../src/levels';
import { buildLevel } from '../src/levels/types';

const list = process.argv.slice(2).length ? process.argv.slice(2).map(Number) : Array.from({ length: 18 }, (_, i) => i + 1);
for (const n of list) {
  const { b } = buildLevel(await entry(n)!.load()),
    at = new Map<string, { n: number; x: number; y: number; z: number; zone: number; mats: Set<string> }>();
  for (const q of b.batches.values()) {
    if (q.zone) continue;
    for (let i = 0; i < q.idx.length; i += 3) {
      const mid = (k: number): number => (q.pos[q.idx[i] * 3 + k] + q.pos[q.idx[i + 1] * 3 + k] + q.pos[q.idx[i + 2] * 3 + k]) / 3,
        [x, y, z] = [mid(0), mid(1), mid(2)],
        g = b.col.ground(x, z, y + 0.2, 0.05);
      if (!g.zone || y - g.y > 2.1 || y - g.y < 0.08) continue;
      // Einen halben Meter weiter muss auf allen Seiten noch derselbe Raum sein, sonst ist es die Aussenwand
      if (
        ![
          [0.5, 0],
          [-0.5, 0],
          [0, 0.5],
          [0, -0.5],
        ].every(([dx, dz]) => b.col.ground(x + dx, z + dz, y + 0.2, 0.05).zone === g.zone)
      )
        continue;
      const k = `${g.zone}|${Math.round(x / 3)}|${Math.round(z / 3)}`,
        e = at.get(k) ?? { n: 0, x, y, z, zone: g.zone, mats: new Set<string>() };
      e.n++;
      e.mats.add(q.mat);
      at.set(k, e);
    }
  }
  const R = [...at.values()].filter((e) => e.n >= 15).sort((p, q) => q.n - p.n);
  console.log(n, R.length ? 'pruefen' : 'in Ordnung');
  for (const e of R)
    console.log(
      `   ${b.zones[e.zone].name} ${e.x.toFixed(1)}, ${e.y.toFixed(1)}, ${e.z.toFixed(1)}: ${e.n} Dreiecke ${[...e.mats].join(', ')}`,
    );
}
