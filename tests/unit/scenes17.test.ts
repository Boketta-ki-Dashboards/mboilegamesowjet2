import { describe, expect, it } from 'vitest';
import { entry } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { beginProbe, PROBES, probeOpts } from '../../src/gameplay/probe';
import { GameSession, NO_INPUT } from '../../src/gameplay/session';

const built = new Map<number, BuiltLevel>();
const open = async (id: string): Promise<GameSession> => {
  const P = PROBES.find((q) => q.id === id)!;
  if (!built.has(P.level)) built.set(P.level, buildLevel(await entry(P.level)!.load()));
  const s = new GameSession(built.get(P.level)!, { difficulty: 'normal', owned: [], ...probeOpts(P) });
  beginProbe(P, s);
  return s;
};
const tick = (s: GameSession, sec: number, stop?: () => boolean): void => {
  for (let t = 0; t < sec && !stop?.(); t += 1 / 60) s.tick(1 / 60, NO_INPUT);
};
describe('Testszenen 0.17: jede stellt her, was sie verspricht', () => {
  it('Nummern lueckenlos, Kennungen einmalig', () => {
    const N = PROBES.filter((q) => q.no17).map((q) => q.no17!);
    expect(N).toEqual(Array.from({ length: N.length }, (_, i) => i + 1));
    expect(new Set(PROBES.map((q) => q.id)).size).toBe(PROBES.length);
  });
  it('01 Kran: beide Streifen nahe am Ziel, und der Platz wird wieder frei', async () => {
    const s = await open('n01kran'),
      t = s.rounds.targets()[0],
      near = (): boolean => s.foes.some((e) => e.visible && Math.hypot(e.x - t.x, e.z - t.z) < 9);
    expect(near()).toBe(true);
    s.player.place(s.level.b.spawn.x, s.level.b.spawn.y, s.level.b.spawn.z, 0);
    tick(s, 45, () => !near());
    expect(near()).toBe(false);
  });
  it('02 Wolga: der Wagen kommt und beobachtet', async () => {
    const s = await open('n02wolga');
    expect(s.surveil.car.active && s.surveil.car.mode).toBe('watch');
  });
  it('03 Rentner fragt; 04 jemand geht zum Telefon', async () => {
    const s = await open('n03rentner');
    tick(s, 6, () => !!s.talk);
    expect(s.talk?.who).toBe('home');
    const q = await open('n04anruf');
    tick(q, 6, () => q.homes.folk.some((T) => T.calling));
    expect(q.homes.folk.some((T) => T.calling)).toBe(true);
  });
  it('05 Sammlerstueck liegt vor dem Spieler; 06 die Tasche ist gefuellt', async () => {
    const s = await open('n05sammler');
    tick(s, 0.3);
    expect(s.focus?.kind).toBe('search');
    expect(s.homes.loot[s.focus!.id].some((q) => q.id === 'piece')).toBe(true);
    const q = await open('n06tasche');
    expect(q.sack.slots.filter(Boolean).length).toBe(8);
  });
});
