import { beforeAll, describe, expect, it } from 'vitest';
import { LEVELS } from '../../src/levels';
import { type BuiltLevel, buildLevel } from '../../src/levels/types';
import { validateLevel } from '../../src/levels/validate';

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
});
