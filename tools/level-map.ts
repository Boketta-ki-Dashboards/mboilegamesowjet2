// Uebersichtskarte eines Levels als PNG (Debug) + Validatorbericht: npx tsx tools/level-map.ts 1 out.png
import sharp from 'sharp';
import { buildLevel } from '../src/levels/types';
import { validateLevel } from '../src/levels/validate';
import { LEVELS } from '../src/levels/index';
const [n, out] = process.argv.slice(2);
const def = await LEVELS[Number(n) - 1].load();
const t0 = performance.now();
const L = buildLevel(def);
const ms = performance.now() - t0;
const r = validateLevel(L);
const S = 5,
  H = def.terrain.half + 6,
  W = 2 * H * S,
  X = (x: number) => ((x + H) * S).toFixed(1);
const b = L.b;
let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W}"><rect width="100%" height="100%" fill="#222"/>`;
for (let i = 0; i < L.nav.size; i += 1) {
  const z = L.nav.zone[i];
  s += `<rect x="${X(L.nav.x[i] - 0.25)}" y="${X(L.nav.z[i] - 0.25)}" width="2.6" height="2.6" fill="${z ? '#3b6' : L.nav.y[i] > 1.5 ? '#567' : '#454f58'}"/>`;
}
const F: Record<string, string> = {
  building: '#a98',
  culture: '#da5',
  road: 'none',
  path: 'none',
  plaza: '#6a6a7a55',
  water: '#247',
  stairs: '#fa0',
  fence: 'none',
  room: '#0f04',
  park: '#2534',
  rail: 'none',
};
for (const p of b.mapPolys) {
  const pts = p.pts.map((q) => X(q[0]) + ',' + X(q[1])).join(' ');
  s +=
    p.w && p.pts.length >= 2 && F[p.kind] === 'none'
      ? `<polyline points="${pts}" fill="none" stroke="${p.kind === 'fence' ? '#f55' : p.kind === 'road' ? '#8886' : '#ccc4'}" stroke-width="${(p.w ?? 1) * S}"/>`
      : `<polygon points="${pts}" fill="${F[p.kind]}" fill-opacity=".7" stroke="#fff6"/>`;
}
for (const l of b.lamps) if (l.int > 0) s += `<circle cx="${X(l.x)}" cy="${X(l.z)}" r="3" fill="#ff8"/>`;
for (const l of b.lockers) s += `<rect x="${X(l.x - 0.6)}" y="${X(l.z - 0.6)}" width="6" height="6" fill="#0ff"/>`;
for (const d of b.doors) s += `<circle cx="${X(d.x)}" cy="${X(d.z)}" r="4" fill="${d.locked ? '#f0f' : '#fa0'}"/>`;
for (const p of b.posters)
  s += `<circle cx="${X(p.x)}" cy="${X(p.z)}" r="9" fill="#e22"/><text x="${X(p.x)}" y="${Number(X(p.z)) + 5}" font-size="13" text-anchor="middle" fill="#fff">${p.n}</text>`;
for (const p of b.watch) s += `<circle cx="${X(p.x)}" cy="${X(p.z)}" r="4" fill="none" stroke="#f8f"/>`;
s += `<circle cx="${X(b.spawn.x)}" cy="${X(b.spawn.z)}" r="8" fill="#4f4"/><circle cx="${X(b.exit.x)}" cy="${X(b.exit.z)}" r="${b.exit.r * S}" fill="none" stroke="#4f4" stroke-width="3"/></svg>`;
if (out) await sharp(Buffer.from(s)).resize(900).png().toFile(out);
console.log(JSON.stringify(r.stats), 'build', ms.toFixed(0) + 'ms', '\nInnen:', r.interiors.join(' | '));
for (const e of r.errors) console.log('FEHLER', e);
for (const e of r.warnings) console.log('warn', e);
