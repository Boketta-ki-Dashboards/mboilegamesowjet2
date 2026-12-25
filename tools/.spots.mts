import { buildLevel } from '../src/levels/types'; import { LEVELS } from '../src/levels/index';
for (const n of (process.argv.slice(2).map(Number).length ? process.argv.slice(2).map(Number) : [1,2,3,4,5,6,7,8,9,10])) {
  const L = buildLevel(await LEVELS[n - 1].load()), b = L.b, N = L.nav, S = b.spawn, c = b.col, out: string[] = [];
  const C: { k: number; s: number; d: number; l: number }[] = [];
  for (let k = 0; k < N.size; k++) { const e = Math.hypot(N.x[k] - S.x, N.z[k] - S.z); if (e < 3.4 || e > 7.6 || Math.abs(N.y[k] - S.y) > 0.9 || N.door[k] >= 0 || L.sealed[k]) continue;
    if (!c.los(S.x, S.y + 1.6, S.z, N.x[k], N.y[k] + 1.5, N.z[k])) continue; const d = N.distance(S.x, S.y, S.z, N.x[k], N.y[k], N.z[k]); if (d < 4 || d > 8) continue;
    const l = Math.min(...b.lamps.filter((q) => q.int > 5).map((q) => Math.hypot(q.x - N.x[k], q.z - N.z[k]))), a = Math.abs((Math.atan2(-(N.x[k] - S.x), -(N.z[k] - S.z)) - (S.yaw ?? 0) + Math.PI * 5) % (Math.PI * 2) - Math.PI);
    C.push({ k, d, l, s: N.tight[k] * 1.4 - l * 0.12 - Math.abs(a - 0.5) * 0.9 }); }
  C.sort((a, b) => b.s - a.s); const seen: number[] = [];
  for (const q of C) { if (seen.some((j) => Math.hypot(N.x[j] - N.x[q.k], N.z[j] - N.z[q.k]) < 1.6)) continue; seen.push(q.k); out.push(`(${N.x[q.k].toFixed(1)},${N.z[q.k].toFixed(1)}) Weg ${q.d.toFixed(1)} Lampe ${q.l.toFixed(1)} eng ${N.tight[q.k].toFixed(2)} Zone ${N.zone[q.k]}`); if (out.length > 5) break; }
  console.log(n, 'Start', S.x, S.z, 'yaw', (S.yaw ?? 0).toFixed(2), 'zone', b.zones[S.zone ?? 0]?.name ?? 0, '| Exit', b.exit.x.toFixed(0), b.exit.z.toFixed(0), '\n   ' + out.join('\n   '));
}
