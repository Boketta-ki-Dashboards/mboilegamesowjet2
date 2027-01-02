import { beforeAll, describe, expect, it } from 'vitest';
import { LEVELS } from '../../src/levels';
import { type BuiltLevel, buildLevel } from '../../src/levels/types';
import { standNode, validateLevel } from '../../src/levels/validate';
import { GameSession, NO_INPUT } from '../../src/gameplay/session';
import { posterId } from '../../src/gameplay/progress';
import { SPRINT } from '../../src/player/player';
import { checkNight } from '../../tools/night-check';
import { ORDERS, escape } from '../../tools/finale-paths';
import { MapProjection, markers } from '../../src/gameplay/mapmodel';

describe.each(LEVELS.map((l, i) => [i + 1, l] as const))('Kapitel %i', (_n, entry) => {
  let L: BuiltLevel;
  beforeAll(async () => {
    L = buildLevel(await entry.load());
  });
  it('besteht die Pruefung: Plakate an Waenden und erreichbar, Schraenke, Innenraeume, gesperrter Ausgang', () => {
    const r = validateLevel(L);
    expect(r.errors).toEqual([]);
    expect(r.warnings).toEqual([]);
    expect(r.reach).toHaveLength(9);
    expect(r.interiors.length).toBeGreaterThanOrEqual(2);
    expect(r.stats.lockers).toBeGreaterThanOrEqual(6);
  });
  it('zeichnet keine ungueltigen Flaechen: alle Punkte und Normalen sind Zahlen', () => {
    for (const [k, B] of L.b.batches) {
      expect(B.pos.every(Number.isFinite), k).toBe(true);
      expect(B.nor.every(Number.isFinite), k).toBe(true);
    }
  });
  it('Stadtkonfiguration: Mischa, Geraete, zwei Fluchtwege und zwei Varianten sind am Ort pruefbar', () => {
    const r = checkNight(L);
    expect(r.errors).toEqual([]);
    expect(r.routes.length).toBeGreaterThanOrEqual(2);
    expect(L.def.night.variants.length).toBeGreaterThanOrEqual(2);
    const Q = L.def.night.variants.map((v) => JSON.stringify([v.first, v.beat, v.folk]));
    expect(new Set(Q).size).toBe(Q.length);
  });
  it('alle sechs Reihenfolgen der letzten Dreiergruppe: Karte, Zaehler, Weg ins Freie und genau ein Abschluss', () => {
    const e = new Map([7, 8, 9].map((n) => [n, escape(L, n) / SPRINT])),
      N = L.nav,
      ids = Array.from({ length: 9 }, (_, i) => posterId(L.def.num, i + 1));
    // Der guenstigste letzte Fund braucht 8 bis 17 Sekunden freien Sprint, nie wieder zwei
    expect(Math.min(...e.values())).toBeGreaterThanOrEqual(8);
    expect(Math.min(...e.values())).toBeLessThanOrEqual(17);
    for (const [k, o] of ORDERS.entries()) {
      const s = new GameSession(L, { collected: ids.slice(0, 6), seed: 40 + k, difficulty: 'easy' }),
        P = new MapProjection(L.def.terrain.half, 1000),
        onMap = (): number[] =>
          markers(s, P)
            .filter((m) => m.kind === 'poster')
            .map((m) => Number(m.id.slice(-1)))
            .sort();
      let done = 0;
      s.bus.on('complete', () => done++);
      s.enemy.grace = 1e9;
      const left = [7, 8, 9];
      expect(onMap()).toEqual(left);
      for (const n of o) {
        const q = L.b.posters.find((p) => p.n === n)!,
          v = standNode(L, q.x, q.y, q.z, q.nx, q.nz);
        s.player.place(N.x[v], N.y[v], N.z[v], Math.atan2(-(q.x - N.x[v]), -(q.z - N.z[v])));
        s.player.pitch = Math.atan2(q.y - s.player.eye, Math.hypot(q.x - N.x[v], q.z - N.z[v]));
        expect(s.exitOpen).toBe(false);
        for (let i = 0; i < 90 && !s.collected.has(posterId(L.def.num, n)); i++) s.tick(1 / 60, { ...NO_INPUT, interact: i % 30 === 5 });
        expect(s.collected.has(posterId(L.def.num, n)), `Plakat ${n} in Folge ${o.join('-')}`).toBe(true);
        left.splice(left.indexOf(n), 1);
        expect(onMap()).toEqual(left);
        expect(markers(s, P).some((m) => m.kind === 'exit')).toBe(left.length === 0);
      }
      for (let i = 0; i < 20; i++) s.tick(1 / 60, NO_INPUT);
      expect(s.exitOpen).toBe(true);
      // Gehaltenes E im Ausgang loest nichts doppelt aus
      s.player.place(L.b.exit.x, L.b.exit.y, L.b.exit.z, 0);
      const t0 = s.time;
      for (let i = 0; i < 120; i++) s.tick(1 / 60, { ...NO_INPUT, interact: true });
      expect(done).toBe(1);
      expect(s.time - t0).toBeLessThan(0.1);
    }
  });
});
