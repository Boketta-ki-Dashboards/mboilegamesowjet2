// Karte um den Start jeder Stadt (Ausschnitt 80 x 80 m): begehbar, Neuschnee, Wege, Plakate, Geraete, Laternen.
// Aufruf: npx tsx tools/spawn-maps.ts <ausgabe.png> [spalten] [stadt[:x:z:groesse] ...]
import sharp from 'sharp';
import { buildLevel } from '../src/levels/types';
import { LEVELS, entry } from '../src/levels/index';

const [out, cols = '4', ...pick] = process.argv.slice(2),
  Q = (pick.length ? pick : Array.from({ length: LEVELS.length }, (_, i) => String(i + 1))).map((s) => s.split(':').map(Number)),
  px = 620,
  tiles: { input: Buffer; left: number; top: number }[] = [];
for (const [i, [n, cx, cz, sz]] of Q.entries()) {
  const L = buildLevel(await entry(n)!.load()),
    { b, nav: N } = L,
    S = b.spawn,
    size = sz || 80,
    e = [Math.sin(S.yaw ?? 0), Math.cos(S.yaw ?? 0)],
    x0 = (cx ?? S.x - e[0] * 18) - size / 2,
    z0 = (cz ?? S.z - e[1] * 18) - size / 2,
    k = px / size,
    img = Buffer.alloc(px * px * 3, 22),
    X = (x: number): number => (x - x0) * k,
    m = b.mask,
    set = (x: number, y: number, c: number[]): void => {
      if (x < 0 || y < 0 || x >= px || y >= px) return;
      const o = (Math.floor(y) * px + Math.floor(x)) * 3;
      [img[o], img[o + 1], img[o + 2]] = c;
    };
  for (let j = 0; j < N.size; j++) {
    const x = X(N.x[j]),
      y = (N.z[j] - z0) * k;
    if (x < -5 || y < -5 || x > px + 5 || y > px + 5) continue;
    const a = Math.floor((N.x[j] - m.x0) / m.cell),
      d = Math.floor((N.z[j] - m.z0) / m.cell),
      o = (d * m.n + a) * 4,
      path = a >= 0 && d >= 0 && a < m.n && d < m.n && (m.data[o] > 90 || m.data[o + 1] > 90 || m.data[o + 2] > 90),
      h = Math.max(-30, Math.min(40, N.y[j] * 6)),
      c = N.zone[j] ? [150 + h, 110 + h, 60] : path ? [95 + h, 100 + h, 112 + h] : [185 + h * 0.6, 195 + h * 0.6, 210 + h * 0.6];
    for (let u = 0; u < k * 0.5; u++) for (let v = 0; v < k * 0.5; v++) set(x + u - k / 4, y + v - k / 4, c);
  }
  const t: string[] = [],
    dot = (x: number, z: number, c: string, l: string, r = 5): void => {
      if (Math.abs(x - x0 - size / 2) > size / 2 || Math.abs(z - z0 - size / 2) > size / 2) return;
      t.push(
        `<circle cx="${X(x)}" cy="${(z - z0) * k}" r="${r}" fill="${c}"/><text x="${X(x) + 7}" y="${(z - z0) * k + 4}" fill="${c}" font-size="13" font-weight="bold" stroke="#000" stroke-width="2.5" paint-order="stroke">${l}</text>`,
      );
    };
  for (let g = Math.ceil(x0 / 10) * 10; g < x0 + size; g += 10)
    t.push(
      `<line x1="${X(g)}" x2="${X(g)}" y1="0" y2="${px}" stroke="#f0f" stroke-opacity=".25"/><text x="${X(g) + 2}" y="11" fill="#f6f" font-size="11">${g}</text>`,
    );
  for (let g = Math.ceil(z0 / 10) * 10; g < z0 + size; g += 10)
    t.push(
      `<line y1="${(g - z0) * k}" y2="${(g - z0) * k}" x1="0" x2="${px}" stroke="#f0f" stroke-opacity=".25"/><text x="2" y="${(g - z0) * k - 2}" fill="#f6f" font-size="11">${g}</text>`,
    );
  for (const q of b.col.boxes) {
    if (Math.abs(q.x - x0 - size / 2) > size * 0.8 || Math.abs(q.z - z0 - size / 2) > size * 0.8) continue;
    const P = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([u, v]) => [q.x + u * q.hx * q.c + v * q.hz * q.s, q.z - u * q.hx * q.s + v * q.hz * q.c]);
    t.push(
      `<polygon points="${P.map((p) => `${X(p[0]).toFixed(1)},${((p[1] - z0) * k).toFixed(1)}`).join(' ')}" fill="rgba(200,60,20,.35)" stroke="#e63" stroke-width="1"/>`,
    );
  }
  b.lamps.forEach((q) => q.int > 3 && dot(q.x, q.z, '#ffb000', '', 3));
  b.lockers.forEach((q) => dot(q.x, q.z, '#3b3', 's' + q.id, 3));
  b.doors.forEach((q) => dot(q.x, q.z, '#c60', '', 3));
  b.devices.forEach((q) => dot(q.x, q.z, '#f0f', q.kind + q.id, 5));
  b.spots.forEach((q) => dot(q.x, q.z, '#0cc', q.kind, 3));
  b.posters.forEach((q) => dot(q.x, q.z, '#e22', 'P' + q.n, 6));
  dot(b.exit.x, b.exit.z, '#0f0', 'EXIT', 7);
  dot(L.def.night.start.x, L.def.night.start.z, '#36f', 'M', 5);
  dot(L.def.night.friend.x, L.def.night.friend.z, '#36f', 'M2', 5);
  t.push(`<path d="M${X(S.x)} ${(S.z - z0) * k} L${X(S.x - e[0] * 6)} ${(S.z - e[1] * 6 - z0) * k}" stroke="#000" stroke-width="4"/>`);
  dot(S.x, S.z, '#000', 'START', 7);
  t.push(
    `<text x="40" y="${px - 8}" fill="#ff0" font-size="17" font-weight="bold" stroke="#000" stroke-width="3" paint-order="stroke">${n} ${L.def.city.de}</text>`,
  );
  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}">${t.join('')}</svg>`);
  tiles.push({
    input: await sharp(img, { raw: { width: px, height: px, channels: 3 } })
      .composite([{ input: svg }])
      .png()
      .toBuffer(),
    left: (i % Number(cols)) * (px + 4),
    top: Math.floor(i / Number(cols)) * (px + 4),
  });
}
const rows = Math.ceil(Q.length / Number(cols));
await sharp({ create: { width: Number(cols) * (px + 4), height: rows * (px + 4), channels: 3, background: '#000' } })
  .composite(tiles)
  .png()
  .toFile(out);
