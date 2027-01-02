import { describe, expect, it } from 'vitest';
import { curve, FLIGHTS, pose } from '../../src/gameplay/flights';
import { entry } from '../../src/levels';
import { buildLevel } from '../../src/levels/types';

/** Ankunftsfahrten (Auftrag 0.17, 15.5/15.6): eigener Weg je Stadt, nie durch Haus, Mauer oder Boden */
describe('Ankunftsfahrten', () => {
  it('achtzehn verschiedene Wege, keiner eine Kopie', () => {
    expect(Object.keys(FLIGHTS)).toHaveLength(18);
    const P = Object.values(FLIGHTS).map((f) => JSON.stringify(f.path));
    expect(new Set(P).size).toBe(18);
  });
  it.each(Array.from({ length: 18 }, (_, i) => i + 1))(
    'Stadt %i: freie Fahrt, freie Schleife, freier Uebergang zum Startplatz',
    async (n) => {
      const { b } = buildLevel(await entry(n)!.load()),
        f = FLIGHTS[n],
        g = b.col.ground(b.spawn.x, b.spawn.z, b.spawn.y + 0.5, 2).y,
        eye: [number, number, number] = [b.spawn.x, g + 1.62, b.spawn.z],
        hits: string[] = [];
      const test = (p: readonly number[], where: string, m = 0.4): void => {
        for (const q of b.col.boxes) {
          if (!q.on || q.soft || p[1] > q.y1 + m * 0.6 || p[1] < q.y0 - m) continue;
          const dx = p[0] - q.x,
            dz = p[2] - q.z;
          if (dx * dx + dz * dz > (q.r + m) ** 2) continue;
          if (Math.abs(dx * q.c - dz * q.s) < q.hx + m && Math.abs(dx * q.s + dz * q.c) < q.hz + m)
            hits.push(`${where}: ${p.map((v) => v.toFixed(1)).join(', ')} in ${q.x.toFixed(0)}, ${q.z.toFixed(0)} bis ${q.y1.toFixed(0)}`);
        }
        const h = b.baseH(p[0], p[2]);
        if (p[1] < h + 0.9) hits.push(`${where}: Boden bei ${p.map((v) => v.toFixed(1)).join(', ')}, Gelaende ${h.toFixed(1)}`);
      };
      for (let u = 0; u <= 1; u += 0.004) test(curve(f.path, u), 'Fahrt ' + u.toFixed(2));
      for (let t = f.dur; t < f.dur + 20; t += 0.25) test(pose(f, t).at, 'Schleife');
      const end = pose(f, f.dur + 5).at;
      for (let u = 0; u <= 1; u += 0.05)
        test(
          end.map((v, i) => v + (eye[i] - v) * u),
          'Uebergang ' + u.toFixed(2),
          0.22,
        );
      expect(hits.slice(0, 5)).toEqual([]);
      // Startet wirklich als Uebersicht und endet beim Spieler
      expect(f.path[0][1] - g).toBeGreaterThan(15);
      expect(Math.hypot(end[0] - eye[0], end[2] - eye[2])).toBeLessThan(8);
      // Ruhig: kein Sprung, auch nicht am Uebergang zur Schleife
      let p = pose(f, 0).at;
      for (let t = 1 / 60; t < f.dur + 15; t += 1 / 60) {
        const q = pose(f, t).at;
        expect(Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])).toBeLessThan(0.75);
        p = q;
      }
    },
  );
});
