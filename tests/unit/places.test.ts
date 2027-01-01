import { describe, expect, it } from 'vitest';
import { entry } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { SPOTS } from '../../src/world/place-spots';
import { THEMES } from '../../src/world/places';
import { GameSession } from '../../src/gameplay/session';

/** Nebenorte und zusaetzliche Fluchtwege (Nachtrag 0.15, Abschnitt 2 und 3): zaehlbar, erreichbar, benutzbar. */
/** Stand 0.14.1: Ueberstiege und Verstecke je Karte */
const BEFORE: [number, number][] = [
  [3, 14],
  [3, 18],
  [3, 11],
  [4, 11],
  [4, 10],
  [3, 13],
  [3, 13],
  [4, 10],
  [3, 13],
  [4, 18],
  [4, 16],
  [5, 16],
  [4, 14],
  [5, 15],
  [6, 14],
];
const walk = (L: BuiltLevel, a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }, vault = false): number => {
  const N = L.nav,
    k = N.nearest(b.x, b.y + 0.1, b.z, 1.3);
  if (k < 0) return -1;
  const w = N.path(a.x, a.y, a.z, N.x[k], N.y[k], N.z[k], 400000, undefined, vault ? () => 1 : () => Infinity);
  if (!w) return -1;
  let d = 0;
  for (let i = 1; i < w.length; i++) d += Math.hypot(w[i].x - w[i - 1].x, w[i].z - w[i - 1].z);
  return d;
};
describe('Nebenorte und Fluchtwege 0.16', () => {
  for (let n = 1; n <= 18; n++)
    it(`Stadt ${n}: zwei Orte mit zwei Tueren, Fenster, Mauern, Verstecken und Durchsuchbarem`, async () => {
      const def = await entry(n)!.load(),
        L = buildLevel(def),
        b = L.b;
      expect(b.places).toHaveLength(2);
      expect(SPOTS[n].map((q) => q.id)).toEqual(b.places.map((q) => q.id));
      let more = 0,
        hide = 0;
      for (const P of b.places) {
        expect(P.doors, P.id).toHaveLength(2);
        expect(P.vaults.length, P.id + ' Ueberstiege').toBeGreaterThanOrEqual(2);
        expect(
          P.vaults.filter((i) => b.vaults[i].kind === 'window'),
          P.id,
        ).toHaveLength(1);
        expect(P.lockers.length, P.id + ' Verstecke').toBe(2);
        expect(P.searches.length, P.id + ' Durchsuchbares').toBeGreaterThanOrEqual(1);
        more += P.vaults.length;
        hide += P.lockers.length;
        // Der Innenraum ist von beiden Tueren her zu erreichen, ohne zu klettern
        expect(walk(L, b.spawn, P.in), P.id + ' innen').toBeGreaterThan(0);
        for (const i of P.vaults)
          for (const s of [b.vaults[i].a, b.vaults[i].b]) expect(walk(L, b.spawn, s), `${P.id} Ueberstieg ${i}`).toBeGreaterThan(0);
        for (const i of P.lockers) {
          const q = b.lockers[i];
          expect(
            walk(L, b.spawn, { x: q.x + Math.sin(q.yaw) * 0.9, y: q.y + 0.1, z: q.z + Math.cos(q.yaw) * 0.9 }),
            `${P.id} Versteck ${i}`,
          ).toBeGreaterThan(0);
        }
        for (const i of P.searches) {
          const q = b.searches[i];
          expect(q.home).toBe(-1);
          expect(
            walk(L, b.spawn, { x: q.x + Math.sin(q.yaw) * (q.front + 0.5), y: q.y, z: q.z + Math.cos(q.yaw) * (q.front + 0.5) }),
            `${P.id} ${q.kind}`,
          ).toBeGreaterThan(0);
        }
        // Es lohnt sich: durchs Haus ist es kuerzer als aussen herum
        const D = P.doors.map((i) => b.doors[i]),
          out = D.map((d) => {
            const s = Math.hypot(d.x + Math.sin(d.yaw) - P.x, d.z + Math.cos(d.yaw) - P.z) > Math.hypot(d.x - P.x, d.z - P.z) ? 1 : -1;
            return { x: d.x + Math.sin(d.yaw) * s * 1.2, y: d.y + 0.1, z: d.z + Math.cos(d.yaw) * s * 1.2 };
          });
        expect(walk(L, out[0], out[1]), P.id + ' durchs Haus').toBeLessThan(16);
      }
      expect(more).toBeGreaterThanOrEqual(4);
      expect(more).toBeLessThanOrEqual(8);
      expect(hide).toBeGreaterThanOrEqual(3);
      expect(hide).toBeLessThanOrEqual(6);
      // Die drei Staedte seit 0.17 haben kein Vorher; fuer sie gilt derselbe Zuwachs ueber dem damaligen Mittel
      const [v0, l0] = BEFORE[n - 1] ?? [4, 15];
      expect(b.vaults.length - v0).toBeGreaterThanOrEqual(6);
      expect(b.lockers.length - l0).toBeGreaterThanOrEqual(6);
      // Alles, was die Miliz ablaeuft, und jedes Plakat bleiben erreichbar
      for (const q of [
        ...b.patrol,
        ...b.posters.map((p) => ({ x: p.x + Math.sin(p.yaw) * 0.8, y: p.y - 1.4, z: p.z + Math.cos(p.yaw) * 0.8 })),
      ])
        expect(walk(L, b.spawn, q), `${q.x.toFixed(1)}, ${q.z.toFixed(1)}`).toBeGreaterThanOrEqual(0);
    });
  it('dreissig verschiedene Orte mit eigener Geschichte, keiner doppelt', () => {
    const T = Object.values(THEMES);
    expect(T).toHaveLength(30);
    for (const k of ['name', 'story', 'sign', 'note'] as const)
      expect(new Set(T.map((q) => q[k])).size, k).toBeGreaterThanOrEqual(k === 'note' ? 28 : 30);
    const used = Object.values(SPOTS).flat();
    expect(new Set(used.map((q) => q.id)).size).toBe(30);
  });
  it('in jedem Nebenort liegt etwas, und eine Suche dort verlangt keinen Bewohner', async () => {
    const L = buildLevel(await entry(4)!.load()),
      s = new GameSession(L, { seed: 77 } as never);
    for (const P of L.b.places) {
      expect(
        P.searches.some((i) => s.homes.loot[i].length > 0),
        P.id,
      ).toBe(true);
      expect(() => s.homes.start(P.searches[0])).not.toThrow();
    }
  });
  it.each(Array.from({ length: 18 }, (_, i) => i + 1))(
    'Stadt %i: keine Hofmauer laeuft durch einen Raum oder vor eine Haustuer',
    async (n) => {
      const { b } = buildLevel(await entry(n)!.load());
      for (const q of SPOTS[n])
        for (const [s, len] of [
          [-1, q.left[0]],
          [1, q.right[0]],
        ])
          for (let t = 0.6; t < len; t += 0.3) {
            const x = q.x + s * (q.w / 2 + t) * Math.cos(q.yaw),
              z = q.z - s * (q.w / 2 + t) * Math.sin(q.yaw),
              y = b.baseH(x, z);
            if (t < len - 0.4) expect(b.col.ground(x, z, y + 0.6).zone, `${q.id} bei ${t.toFixed(1)} m`).toBe(0);
            expect(
              b.doors.some((d) => Math.hypot(d.x - x, d.z - z) < 0.9 && Math.abs(d.y - y) < 1.5),
              `${q.id}: Tuer bei ${t.toFixed(1)} m`,
            ).toBe(false);
          }
    },
  );
});
