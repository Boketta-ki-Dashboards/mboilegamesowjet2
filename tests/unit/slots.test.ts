import { describe, expect, it } from 'vitest';
import { person } from '../../src/gameplay/cast';
import type { Civilian, CivKind } from '../../src/gameplay/civilians';
import { rng } from '../../src/engine/math';
import { assign, models, type SlotLike } from '../../src/render/slots';
import type { CharName } from '../../src/render/characters';

const NAMES: CharName[] = ['man', 'woman', 'worker', 'miner_npc', 'man', 'woman', 'worker', 'woman', 'man', 'agent', 'agent', 'agent'],
  slots = (): SlotLike[] => NAMES.map((name) => ({ id: -1, name })),
  civ = (id: number, kind: CivKind, d: number, agent = false): Civilian =>
    ({
      id,
      kind,
      x: d,
      z: 0,
      role: agent ? 'agent' : 'resident',
      persona: agent ? person(100 + id, rng(id), 'officer') : undefined,
    }) as unknown as Civilian;
const run = (S: SlotLike[], L: Civilian[]): Set<number> => {
  const R = assign(S, L, { x: 0, z: 0 });
  S.forEach((s, i) => (s.id = R.get(i)?.id ?? -1));
  return new Set([...R.values()].map((c) => c.id));
};
describe('Figurenplaetze', () => {
  it('die Naechsten sind immer zu sehen, auch bei weit mehr Leuten als Modellen', () => {
    const r = rng(4),
      kinds: CivKind[] = ['miner', 'man', 'woman', 'worker', 'janitor', 'clerk'];
    for (let k = 0; k < 300; k++) {
      const L = Array.from({ length: 16 }, (_, i) => civ(i, kinds[Math.floor(r() * 6)], 1 + r() * 70)),
        seen = run(slots(), L),
        by = [...L].sort((a, b) => a.x - b.x);
      for (const g of [true, false]) {
        const G = by.filter((c) => (c.kind === 'woman' || c.kind === 'clerk') === g),
          n = g ? 3 : 6;
        // Mit drei Metern Spielraum gegen staendiges Tauschen
        const limit = G[n]?.x ?? 1e9;
        expect(G.slice(0, n).every((c) => seen.has(c.id) || c.x > limit - 3)).toBe(true);
      }
    }
  });
  it('Frau bleibt Frau, Mann bleibt Mann, Ermittler im Mantel nur mit eigenem Modell', () => {
    expect(models(civ(1, 'clerk', 1))).toEqual(['woman']);
    expect(models(civ(1, 'man', 1))).not.toContain('woman');
    expect(models(civ(1, 'man', 1, true))).toEqual(['agent']);
  });
  it('niemand wechselt grundlos das Modell; ein Naeherer verdraengt nur den Fernsten', () => {
    const S = slots(),
      W = [civ(1, 'woman', 20), civ(2, 'woman', 30), civ(3, 'woman', 60)];
    run(S, W);
    const was = S.map((s) => s.id);
    run(S, W);
    expect(S.map((s) => s.id)).toEqual(was);
    const seen = run(S, [...W, civ(4, 'woman', 2)]);
    expect([1, 2, 4].every((i) => seen.has(i))).toBe(true);
    expect(seen.has(3)).toBe(false);
  });
});
