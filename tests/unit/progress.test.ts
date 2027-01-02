import { describe, expect, it } from 'vitest';
import { activeBatch, activeMarkers, canCollect, collect, exitUnlocked, levelIds, posterId, sanitize } from '../../src/gameplay/progress';

const permutations = <T>(a: T[]): T[][] =>
  a.length < 2 ? [a] : a.flatMap((x, i) => permutations([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r]));

describe('3-6-9-Regel', () => {
  it('jede Reihenfolge innerhalb der Gruppen (6x6x6 = 216) fuehrt zum Ausgang', () => {
    const P = permutations([1, 2, 3]);
    let runs = 0;
    for (const a of P)
      for (const b of P)
        for (const c of P) {
          const order = [...a, ...b.map((n) => n + 3), ...c.map((n) => n + 6)];
          let have: Set<string> = new Set();
          order.forEach((n, i) => {
            expect(activeMarkers(1, have)).toHaveLength(3 - (i % 3));
            expect(exitUnlocked(1, have)).toBe(false);
            const next = collect(1, have, posterId(1, n));
            expect(next).not.toBeNull();
            have = next!;
          });
          expect(have.size).toBe(9);
          expect(activeMarkers(1, have)).toEqual([]);
          expect(exitUnlocked(1, have)).toBe(true);
          runs++;
        }
    expect(runs).toBe(216);
  });
  it('die Karte zeigt 3, dann genau die naechsten 3, dann die letzten 3', () => {
    const ids = levelIds(4);
    expect(activeMarkers(4, new Set())).toEqual(ids.slice(0, 3));
    expect(activeMarkers(4, new Set(ids.slice(0, 2)))).toEqual([ids[2]]);
    expect(activeMarkers(4, new Set(ids.slice(0, 3)))).toEqual(ids.slice(3, 6));
    expect(activeMarkers(4, new Set(ids.slice(0, 6)))).toEqual(ids.slice(6, 9));
  });
  it('gesperrte, doppelte und fremde Plakate zaehlen nicht', () => {
    const one = collect(1, new Set(), posterId(1, 1))!;
    expect(collect(1, one, posterId(1, 1))).toBeNull();
    expect(collect(1, one, posterId(1, 4))).toBeNull();
    expect(collect(1, one, posterId(2, 2))).toBeNull();
    expect(collect(1, one, 'unsinn')).toBeNull();
    expect(one.size).toBe(1);
  });
  it('collect veraendert die uebergebene Menge nicht', () => {
    const a = new Set<string>();
    collect(1, a, posterId(1, 1));
    expect(a.size).toBe(0);
  });
  it('sanitize entfernt Dubletten und fremde IDs', () => {
    expect([...sanitize(3, ['l03-p01', 'l03-p01', 'l01-p02', 'x', 'l03-p10'])]).toEqual(['l03-p01']);
  });
  it('activeBatch bleibt bei Luecken auf der ersten unvollstaendigen Gruppe', () => {
    const ids = levelIds(1);
    expect(activeBatch(1, new Set([ids[0], ids[1], ids[4], ids[5]]))).toBe(0);
    expect(canCollect(1, new Set([ids[0], ids[1], ids[4]]), ids[5])).toBe(false);
  });
});
