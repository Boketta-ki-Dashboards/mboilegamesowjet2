import { describe, expect, it } from 'vitest';
import { entry } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { beginProbe, PROBES, probeOpts } from '../../src/gameplay/probe';
import { GameSession, NO_INPUT } from '../../src/gameplay/session';
import type { Prague } from '../../src/levels/16-prague/mission';
import { TRACE, type Ordzhonikidze } from '../../src/levels/17-ordzhonikidze/mission';
import type { Grozny } from '../../src/levels/18-grozny/mission';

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
  it('07 er stellt sich vor den Schrank, und die Tuer trifft; 08 das Hindernis steht auf dem Fluchtweg', async () => {
    const s = await open('n07ausbruch'),
      l = [...s.level.b.lockers].sort(
        (a, b) => Math.hypot(a.x - s.player.x, a.z - s.player.z) - Math.hypot(b.x - s.player.x, b.z - s.player.z),
      )[0];
    s.enterLocker(l);
    tick(s, 30, () => s.bursts.chance === true);
    expect(s.bursts.chance).toBe(true);
    s.tick(1 / 60, { ...NO_INPUT, interact: true, sprint: true });
    expect(s.enemy.downed?.k).toBe('fall');
    const q = await open('n08hindernis'),
      o = q.level.b.topples.findIndex((k) => k.kind === 'buffet'),
      d = Math.hypot(q.level.b.topples[o].x - q.player.x, q.level.b.topples[o].z - q.player.z);
    expect(d).toBeLessThan(6.5);
    expect(q.enemy.state).toBe('CHASE');
    expect(q.enemy.dist(q.player)).toBeGreaterThan(3);
  });
  it('09 Prag: die Bahn kommt und stellt sich zwischen Spieler und Streife; 10 Funk; 11 Dampf', async () => {
    const s = await open('n09prag'),
      g = s.goal as Prague,
      E = s.enemy;
    expect(E.dist(s.player)).toBeLessThan(16);
    let hid = false;
    tick(s, 60, () => (hid = g.veil(0, 1.6, 3, s.player.x, 1.6, s.player.z)));
    expect(hid).toBe(true);
    const q = await open('n10funk'),
      o = q.goal as Ordzhonikidze;
    for (const i of [0, 1, 2]) {
      const d = q.level.b.devices.find((k) => k.name === 'welle' + i)!;
      if (o.cfg.waves[i] !== o.cfg.wave) o.use(d);
    }
    expect(o.trace).toBeGreaterThanOrEqual(TRACE.hot);
    const w = await open('n11werk'),
      r = w.goal as Grozny;
    expect(r.state).toBe(2);
    expect(r.task.de).toMatch(/Schaltraum/);
    expect(w.foes).toHaveLength(2);
  });
  it('12 Ankunft beginnt auf der Karte; 13 Missionsende: Ausgang offen, Miliz auf den Fersen, Mischa dabei', async () => {
    const P = PROBES.find((q) => q.id === 'n12ankunft')!;
    expect(P.film).toBe(true);
    const a = await open('n12ankunft'),
      sp = a.level.b.spawn;
    expect(Math.hypot(a.player.x - sp.x, a.player.z - sp.z)).toBeLessThan(1);
    const s = await open('n13abfahrt'),
      e = s.level.b.exit;
    expect(s.exitOpen).toBe(true);
    expect(Math.hypot(s.player.x - e.x, s.player.z - e.z)).toBeLessThan(16);
    tick(s, 3);
    expect(s.state).toBe('playing');
    s.player.place(e.x, e.y, e.z, 0);
    Object.assign(s.friend, { x: e.x + 1, y: e.y, z: e.z });
    tick(s, 0.1);
    expect(s.state).toBe('complete');
    expect(s.late).toBe(true);
    expect(s.friend.absent).toBe(false);
  });
});
