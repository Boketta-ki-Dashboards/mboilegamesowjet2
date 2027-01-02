import { ID, MAP_IDS } from '../../src/levels/order';
import { beforeAll, describe, expect, it } from 'vitest';
import { entry } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { LIFE16 } from '../../src/gameplay/everyday';
import { GameSession, NO_INPUT } from '../../src/gameplay/session';
import { Stroll } from '../../src/gameplay/stroll';
import { EVERYDAY, REGION } from '../../src/story/everyday';
import { STR } from '../../src/i18n/strings';
import { DT } from '../helpers/run';

/** Alltag der Staedte (Nachtrag 0.15, Abschnitt 2) */
const L: Record<number, BuiltLevel> = {};
beforeAll(async () => {
  for (const n of [1, 4, 5, 8]) L[n] = buildLevel(await entry(n)!.load());
}, 40000);
const calm = (n: number, seed = 7): GameSession => {
  const s = new GameSession(L[n], { seed });
  s.enemy.grace = 1e9;
  s.enemy.update = () => undefined;
  s.enemy.state = 'DORMANT';
  s.folk.update = () => undefined;
  s.spirits.update = () => undefined;
  s.dread.update = () => undefined;
  s.surveil.update = () => undefined;
  s.bureau.update = () => undefined;
  s.dir.update = () => undefined as never;
  return s;
};
describe('Alltagsszenen', () => {
  it('sechzig Szenen, drei je bewohnter Stadt, keine gleicht einer anderen', () => {
    // Prypjat ist geraeumt: dort spielt niemand Alltag
    expect(EVERYDAY).toHaveLength(60);
    for (const n of MAP_IDS.filter((q) => q !== ID.pripyat)) expect(EVERYDAY.filter((q) => q.city === n)).toHaveLength(3);
    expect(new Set(EVERYDAY.map((q) => q.id)).size).toBe(60);
    // Auch der Ablauf wiederholt sich nicht: Personen, Taetigkeiten und Dinge zusammen sind ueberall anders
    const print = EVERYDAY.map((q) => JSON.stringify([q.cast, q.things, q.ride?.plate]));
    expect(new Set(print).size).toBe(60);
    for (const q of EVERYDAY) for (const l of ['de', 'en', 'ru'] as const) expect(q.name[l].length, q.id).toBeGreaterThan(8);
  });
  it('jede Stadt hat drei eigene Klaenge der Gegend mit Untertitel', () => {
    for (const n of MAP_IDS) {
      expect(REGION[n]).toHaveLength(3);
      for (const q of REGION[n]) expect(STR).toHaveProperty(['cue.r.' + q[3]]);
    }
    expect(new Set(Object.values(REGION).map((q) => q.map((v) => v[0]).join())).size).toBeGreaterThanOrEqual(13);
  });
  it('wer durch die Stadt geht, trifft auf alle drei; nichts entsteht vor seinen Augen', () => {
    for (const n of [1, 5]) {
      const seen = new Set<string>();
      const all = EVERYDAY.filter((q) => q.city === n).length;
      for (const seed of [3, 4, 5, 6, 7, 8, 9]) {
        // Drei Naechte sind Pflicht, weitere nur, bis jede Szene einmal vorkam
        if (seed > 5 && seen.size === all) break;
        const s = calm(n, seed),
          w = new Stroll(s, seed),
          had = new Set(s.civ.list.map((c) => c.id));
        while (s.time < 200 && s.state === 'playing') {
          s.tick(DT, w.step());
          for (const A of s.everyday.live)
            for (const { c } of A.cast)
              if (!had.has(c.id)) {
                had.add(c.id);
                // Aussteigende kommen aus der Tuer; alle anderen stehen schon da, bevor man sie sieht
                if (A.q.at !== 'road') expect(s.inView(c.x, c.y + 1.4, c.z), A.q.id).toBe(false);
              }
          expect(s.civ.list.length).toBeLessThanOrEqual(LIFE16.people + 6);
        }
        s.everyday.shown.forEach((q) => seen.add(q));
        s.dispose();
      }
      expect([...seen].sort()).toEqual(
        EVERYDAY.filter((q) => q.city === n)
          .map((q) => q.id)
          .sort(),
      );
    }
  }, 60000);
  it('die Arbeit geht voran: Kisten wandern, Holz wird gehackt, der Laerm verdeckt Schritte', () => {
    const s = calm(8),
      E = s.everyday,
      Q = E.list.find((q) => q.id === 'brennholz')!,
      P = L[8].b.places[0],
      f = { x: P.x + Math.sin(P.yaw) * 22, z: P.z + Math.cos(P.yaw) * 22 };
    s.player.place(f.x, L[8].b.baseH(f.x, f.z), f.z, P.yaw + Math.PI);
    expect(E.begin(Q)).toBe(true);
    const A = E.live[0],
      acts = new Set<string>();
    for (let t = 0; t < 30; t += DT) {
      s.tick(DT, NO_INPUT);
      for (const a of A.cast) if (a.c.work) acts.add(a.c.work);
    }
    expect(acts.has('chop')).toBe(true);
    expect(acts.has('lift')).toBe(true);
    expect(E.hush(A.f.x, A.f.z)).toBe(LIFE16.mask);
    expect(E.hush(A.f.x + 60, A.f.z)).toBe(1);
  });
  it('wer herantritt, wird bemerkt und kann reden; danach geht die Arbeit weiter', () => {
    const s = calm(1),
      E = s.everyday,
      P = L[1].b.places[1],
      x = P.x + Math.sin(P.yaw) * 24,
      z = P.z + Math.cos(P.yaw) * 24;
    s.player.place(x, L[1].b.baseH(x, z), z, P.yaw + Math.PI);
    expect(E.begin(E.list.find((q) => q.id === 'kohle')!)).toBe(true);
    const a = E.live[0].cast[0],
      c = a.c;
    s.tick(DT, NO_INPUT);
    expect(c.ctl).toBe(true);
    s.player.place(c.x + Math.sin(P.yaw) * 1.8, c.y, c.z + Math.cos(P.yaw) * 1.8, P.yaw);
    for (let t = 0; t < 0.5; t += DT) s.tick(DT, NO_INPUT);
    expect(c.ctl).toBe(false);
    expect(c.work ?? null).toBeNull();
    s.player.place(x, L[1].b.baseH(x, z), z, P.yaw + Math.PI);
    for (let t = 0; t < 1; t += DT) s.tick(DT, NO_INPUT);
    expect(c.ctl).toBe(true);
  });
  it('kommt eine Verfolgung vorbei, werden alle zu gewoehnlichen Bewohnern', () => {
    const s = calm(1),
      E = s.everyday,
      P = L[1].b.places[0],
      x = P.x + Math.sin(P.yaw) * 20,
      z = P.z + Math.cos(P.yaw) * 20;
    s.player.place(x, L[1].b.baseH(x, z), z, P.yaw + Math.PI);
    expect(E.begin(E.list.find((q) => q.id === 'schicht')!)).toBe(true);
    const who = E.live[0].cast.map((a) => a.c);
    Object.assign(s.enemy, { state: 'CHASE', x: x + 3, z, y: s.player.y });
    s.tick(DT, NO_INPUT);
    expect(E.live).toHaveLength(0);
    for (const c of who) expect([c.ctl, c.work, c.tool]).toEqual([false, null, null]);
  });
  it('das Fahrzeug der Stadt kommt ungesehen, haelt, laesst aussteigen und verschwindet ungesehen', () => {
    const s = calm(5),
      E = s.everyday,
      Q = E.list.find((q) => q.ride)!,
      N = L[5].nav;
    let ok = false;
    for (let i = 97; i < N.size && !ok; i += 1777) {
      if (N.zone[i] || L[5].sealed[i]) continue;
      s.player.place(N.x[i], N.y[i], N.z[i], (i % 6) + 0.2);
      ok = E.begin(Q) && E.settle();
    }
    expect(ok).toBe(true);
    const p = s.player,
      see = (): boolean => {
        const q = E.ride!.pose(),
          d = Math.hypot(q.x - p.x, q.z - p.z);
        return d < L[5].def.env.vis && L[5].b.col.los(p.x, p.eye, p.z, q.x, L[5].b.baseH(q.x, q.z) + 1.6, q.z);
      };
    expect(see()).toBe(false);
    let off = 0,
      last = true;
    for (let t = 0; t < 90 && E.ride; t += DT) {
      last = see();
      s.tick(DT, NO_INPUT);
      off = Math.max(off, E.live.find((A) => A.q === Q)?.cast.length ?? 0);
    }
    expect(off).toBe(Q.cast.length);
    expect(E.ride).toBeNull();
    expect(last).toBe(false);
  });
});
