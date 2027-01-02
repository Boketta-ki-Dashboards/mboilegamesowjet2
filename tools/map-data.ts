/**
 * Lageplan einer Stadt als JSON, zum Zeichnen von oben (tools/map-sheet.py): Boden je Hoehe, Koerper, Spinde, Plakate,
 * Laternen, Runden, Ueberstiege, Beschriftungen. Aufruf: npx tsx tools/map-data.ts <ordner> <stadt...>
 */
import { writeFileSync } from 'node:fs';
import { buildLevel } from '../src/levels/types';
import { entry } from '../src/levels';

const [dir, ...nums] = process.argv.slice(2);
for (const n of nums.map(Number)) {
  const def = await entry(n).load(),
    L = buildLevel(def),
    { b, nav: N } = L,
    r = (v: number): number => Math.round(v * 100) / 100,
    nodes: number[][] = [];
  for (let i = 0; i < N.size; i++) if (!L.sealed[i]) nodes.push([r(N.x[i]), r(N.y[i]), r(N.z[i]), N.zone?.[i] ?? 0]);
  writeFileSync(
    `${dir}/map-${n}.json`,
    JSON.stringify({
      name: def.city.de,
      half: def.terrain.half,
      nodes,
      boxes: b.col.boxes
        .filter((q) => q.on !== false && q.y1 - q.y0 > 0.3)
        .map((q) => [r(q.x), r(q.z), r(q.hx), r(q.hz), r(q.c), r(q.s), r(q.y0), r(q.y1), q.see ? 1 : 0]),
      lockers: b.lockers.map((q) => [r(q.x), r(q.y), r(q.z)]),
      posters: b.posters.map((q) => [r(q.x), r(q.y), r(q.z), r(q.nx), r(q.nz)]),
      lamps: b.lamps.filter((q) => !q.zone).map((q) => [r(q.x), r(q.z)]),
      patrol: b.patrol.map((q) => [r(q.x), r(q.z)]),
      vaults: b.vaults.map((q) => [r(q.x), r(q.z)]),
      labels: b.labels.map((q) => [q.text, q.x, q.z]),
      devices: b.devices.map((q) => [q.name || q.kind, r(q.x), r(q.z)]),
      spawn: [b.spawn.x, b.spawn.z],
      exit: [b.exit.x, b.exit.z],
      paths: b.paths.map((q) => [q.kind, q.w, q.pts]),
    }),
  );
}
process.exit(0);
