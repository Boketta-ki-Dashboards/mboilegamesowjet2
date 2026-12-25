import { describe, expect, it } from 'vitest';
import { beginProbe, probeOpts, PROBES } from '../../src/gameplay/probe';
import { GameSession, NO_INPUT } from '../../src/gameplay/session';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { entry } from '../../src/levels';
import { DT } from '../helpers/run';

const L: BuiltLevel[] = [];
const make = async (id: string): Promise<GameSession> => {
  const p = PROBES.find((q) => q.id === id)!;
  L[p.level] ??= buildLevel(await entry(p.level)!.load());
  const s = new GameSession(L[p.level], probeOpts(p));
  beginProbe(p, s);
  return s;
};
const run = (s: GameSession, t: number, until: () => boolean = () => false): number => {
  let u = 0;
  while (u < t && !until() && s.state === 'playing') {
    s.tick(DT, NO_INPUT);
    u += DT;
  }
  return u;
};
describe('Spieltest-Szenen', () => {
  it.each(PROBES.map((p) => p.id))('%s: beginnt reproduzierbar an einem freien, erreichbaren Ort', async (id) => {
    const p = PROBES.find((q) => q.id === id)!,
      a = await make(id),
      b = await make(id),
      N = a.level.nav,
      k = N.nearest(a.player.x, a.player.y, a.player.z, 1.2);
    expect(k).toBeGreaterThanOrEqual(0);
    expect(a.collected.size).toBe(p.posters);
    run(a, 1);
    run(b, 1);
    expect([a.player.x, a.enemy.x, a.enemy.state, a.friend.x]).toEqual([b.player.x, b.enemy.x, b.enemy.state, b.friend.x]);
  });
  it('die Kernregeln der Zusatznaechte zeigen sich in ihrer Szene von selbst', async () => {
    const cues = async (id: string, t: number, pre?: (s: GameSession) => void): Promise<string[]> => {
      const s = await make(id),
        L2: string[] = [];
      s.bus.on('rule', (e) => void (e.k === 'act' && e.cue && L2.push(e.cue)));
      pre?.(s);
      run(s, t);
      return L2;
    };
    // Spiegel: der Portier entdeckt einen, der stehen bleibt
    expect(await cues('spiegel', 9)).toContain('mirror');
    const use = (n: string) => (s: GameSession) => {
      s.tick(DT, NO_INPUT);
      expect(s.goal!.use(s.level.b.devices.find((d) => d.name === n)!)).toBe(true);
    };
    expect(await cues('kabine', 45, use('call0low'))).toContain('cabinBell');
    expect(await cues('tafel', 4, use('flap'))).toContain('flap');
    // Doppelstreife: rueckwaerts gehen, bis der Funkspruch kommt
    const d = await make('doppel'),
      said: string[] = [];
    d.bus.on('rule', (e) => void (e.k === 'act' && said.push(e.cue)));
    for (let t = 0; t < 9 && !said.includes('report'); t += DT) d.tick(DT, { ...NO_INPUT, mz: t > 2.6 ? 1 : 0 });
    expect(said).toContain('report');
    expect(await cues('kran', 13, use('left'))).toContain('crate');
    expect(await cues('gitter', 60)).toContain('stick');
  }, 30_000);
  it('geist: der direkte Blick trifft, geistrand: Abwenden rettet', async () => {
    const s = await make('geist');
    run(s, 6, () => s.ghost.state === 'HIT');
    expect(s.ghost.state).toBe('HIT');
    const q = await make('geistrand');
    run(q, 6, () => q.ghost.state === 'NOTICE');
    expect(q.ghost.state).toBe('NOTICE');
    q.player.yaw += 1.4;
    run(q, 1, () => q.ghost.state === 'FADE');
    expect(q.ghost.state).toBe('FADE');
  });
  it('passant: jemand kommt gelaufen und fragt', async () => {
    const s = await make('passant');
    run(s, 25, () => !!s.talk);
    expect(s.talk?.who).toBe('commuter');
  });
  it('zimmer und spind: er wartet, kuendigt sich an und bemerkt den Spieler nicht vorzeitig', async () => {
    for (const id of ['zimmer', 'spind']) {
      const s = await make(id);
      let tells = 0;
      s.bus.on('enemy', (e) => e.e === 'tell' && tells++);
      run(s, 6);
      expect(s.enemy.lurking, id).toBe(true);
      expect(tells, id).toBeGreaterThan(0);
    }
  });
  it('bus: Mischa ist nach wenigen Sekunden dabei', async () => {
    const s = await make('bus');
    run(s, 8, () => s.friend.phase === 'follow');
    expect(s.friend.phase).toBe('follow');
    expect(s.exitOpen).toBe(true);
  });
});
