import type { Kyiv } from '../../src/levels/13-kyiv/mission';
import { Crowd } from '../../src/gameplay/rules';
import { describe, expect, it, vi } from 'vitest';
import { flash } from '../helpers/flash';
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
  // Jede neue Szene fuehrt ohne Zutun des Spielers zu dem, was sie zeigen soll
  it.each([
    ['kontrolle', 8, 'control'],
    ['widerspruch', 8, 'control'],
    ['griff', 4, 'grab'],
    ['informant', 40, 'report'],
    ['sperre', 5, 'block'],
    ['erkannt', 8, 'known'],
    ['wolga', 40, 'called'],
    ['alibi', 8, 'control'],
  ] as const)('%s: innerhalb von %i Sekunden geschieht „%s“', async (id, sec, what) => {
    const s = await make(id),
      ev: string[] = [];
    s.bus.on('state', (e) => ev.push(e.k));
    run(s, sec, () => ev.includes(what));
    expect(ev).toContain(what);
    expect(s.state).toBe('playing');
  });
  it('zeitung: E schlaegt die Zeitung auf, der Verdacht sinkt; haendler fragt; Odessa: beide Beamte erfahren es', async () => {
    const z = await make('zeitung');
    run(z, 1);
    expect(z.focus?.kind).toBe('seat');
    const v = z.bureau.susp.v;
    z.tick(DT, { ...NO_INPUT, interact: true });
    run(z, 12);
    expect(z.bureau.reading).toBeGreaterThan(0);
    expect(v - z.bureau.susp.v).toBeGreaterThan(15);
    const h = await make('haendler');
    // Zwischen die Staende gehen
    for (let t = 0; t < 6 && !h.talk; t += DT) h.tick(DT, { ...NO_INPUT, mz: -1 });
    expect(h.talk?.who).toBe('ask');
    const o = await make('dreier'),
      told = o.foes.map((e) => vi.spyOn(e, 'tell'));
    run(o, 30, () => told.every((t) => t.mock.calls.length > 0));
    for (const t of told) expect(t.mock.calls.length).toBeGreaterThan(0);
  });
  it('Wolgograd: jemand wartet am Automaten, sieht her, und der Beamte hoert das Glas', async () => {
    const s = await make('wasser'),
      d = s.level.b.devices.find((q) => q.kind === 'water')!,
      P = s.player;
    for (let t = 0; t < 6; t += DT) s.tick(DT, NO_INPUT);
    const c = s.civ.list.find((v) => Math.hypot(v.x - d.x, v.z - d.z) < 11.5);
    expect(c).toBeDefined();
    // Hingehen, einwerfen, warten
    for (let t = 0; t < 8 && Math.hypot(P.x - d.x, P.z - d.z) > 1.5; t += DT) {
      P.yaw = Math.atan2(-(d.x - P.x), -(d.z - P.z));
      s.tick(DT, { ...NO_INPUT, mz: -1 });
    }
    P.pitch = Math.atan2(d.y - P.eye, 1.3);
    s.tick(DT, NO_INPUT);
    expect(s.focus?.key).toBe('prompt.water');
    s.tick(DT, { ...NO_INPUT, interact: true });
    // Er sieht sich danach sofort um; geprueft wird der Hinweis selbst, nicht was er daraus macht
    const told = vi.spyOn(s.enemy, 'tell');
    let turned = false;
    for (let t = 0; t < 4.6 && s.state === 'playing'; t += DT) {
      s.tick(DT, NO_INPUT);
      // Wer von den Umstehenden sich umsieht, ist gleich; es stehen dort heute mehr Leute als frueher
      turned ||= s.civ.list.some((v) => !!v.at && Math.hypot(v.x - d.x, v.z - d.z) < 14 && Math.hypot(v.at.x - d.x, v.at.z - d.z) < 0.1);
    }
    const heard = told.mock.calls.some(([src, x, , z]) => src === 'sound' && Math.hypot(x - d.x, z - d.z) < 2);
    expect(heard).toBe(true);
    expect(turned).toBe(true);
  });
  it('Nowosibirsk: der Bus faehrt vor, haelt und bringt die Schicht', async () => {
    const s = await make('pendler'),
      seen = new Set<string>();
    for (let t = 0; t < 24; t += DT) {
      s.tick(DT, NO_INPUT);
      seen.add((s.rule as Crowd).bus!.state);
    }
    expect([...seen]).toEqual(expect.arrayContaining(['in', 'open']));
    expect(s.civ.list.filter((c) => c.role === 'crowd').length).toBeGreaterThanOrEqual(3);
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
    expect(await cues('tafel', 4, (s) => use('koffer' + (s.goal as Kyiv).cfg.cases.indexOf((s.goal as Kyiv).cfg.mark))(s))).toContain(
      'flap',
    );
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
  it('0.14: jede neue Szene erreicht ihr Ereignis', async () => {
    const ev = (s: GameSession, k: string): unknown[] => {
        const l: unknown[] = [];
        s.bus.on(k as never, ((e: unknown) => void l.push(e)) as never);
        return l;
      },
      until = (s: GameSession, t: number, ok: () => boolean, f = NO_INPUT): boolean => {
        for (let i = 0; i < t * 60 && !ok(); i++) s.tick(DT, f);
        return ok();
      };
    // Ansprache: binnen 25 Sekunden steht eine Frage mit Frist
    const a = await make('ansprache');
    expect(until(a, 25, () => !!a.talk?.opts)).toBe(true);
    // Schrank ohne Zeugen: er kommt, sucht und findet nicht
    const b = await make('schrank');
    until(b, 0.2, () => false);
    expect(b.focus?.kind).toBe('locker');
    b.tick(DT, { ...NO_INPUT, interact: true });
    expect(until(b, 30, () => b.state === 'gameover')).toBe(false);
    expect(b.hide.mem).toHaveLength(0);
    // Mit Zeugen: derselbe Ablauf endet an der richtigen Tuer
    const c = await make('zeuge');
    until(c, 0.2, () => false);
    expect(c.focus?.kind).toBe('locker');
    c.tick(DT, { ...NO_INPUT, interact: true });
    expect(until(c, 30, () => c.enemy.state === 'LOCKER_INVESTIGATE' || c.state === 'gameover')).toBe(true);
    // Drittes Fenster: hinaus, danach klemmt es
    const d = await make('fenster'),
      jam = ev(d, 'vault');
    until(d, 0.2, () => false);
    expect(d.edge).not.toBeNull();
    d.tick(DT, { ...NO_INPUT, mash: true });
    until(d, 2.5, () => false);
    expect(d.vaults.st.some((q) => q.lock > 25)).toBe(true);
    expect(jam.length).toBeGreaterThan(0);
    // Finale: der erste Treffer bremst nur, der zweite treibt ihn zurueck
    const e = await make('zweitreffer');
    expect(until(e, 6, () => e.enemy.dist(e.player) < 6)).toBe(true);
    const aim = (): void => {
      const E = e.enemy,
        P = e.player;
      P.yaw = Math.atan2(-(E.x - P.x), -(E.z - P.z));
      P.pitch = Math.atan2(E.y + 1.45 - P.eye, Math.hypot(E.x - P.x, E.z - P.z));
    };
    aim();
    flash(e);
    expect(e.enemy.blind).toBe(true);
    expect(e.enemy.state).not.toBe('STUNNED');
    // Umdrehen: nach dem Plakat und einer halben Drehung geschieht etwas
    const g = await make('umdrehen'),
      scare = ev(g, 'scare');
    until(g, 0.3, () => false);
    expect(g.focus?.kind).toBe('poster');
    g.tick(DT, { ...NO_INPUT, interact: true });
    until(g, 1.2, () => false);
    for (let i = 0; i < 120 && !scare.length; i++) g.tick(DT, { ...NO_INPUT, lookX: 0.05 });
    expect(scare.length).toBeGreaterThan(0);
    // Mischa: die Vorwarnung kommt, ohne Hilfe ist er danach fort
    const m = await make('mischatod');
    expect(until(m, 12, () => m.fate.danger)).toBe(true);
    for (let i = 0; i < 60 * 25 && !m.friend.dead && m.state === 'playing'; i++) {
      m.enemy.grace = 1;
      m.tick(DT, NO_INPUT);
    }
    expect(m.friend.dead).toBe(true);
  });
});
