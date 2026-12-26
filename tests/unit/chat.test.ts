import { describe, expect, it } from 'vitest';
import { have, lookAt } from '../helpers/arena';
import { DT, press } from '../helpers/run';
import { GameSession, NO_INPUT } from '../../src/gameplay/session';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { LEVELS } from '../../src/levels';
import { FACTS, fits, holds, opening, reaction, REPLY } from '../../src/story/chat';
import { LINES, line } from '../../src/story/lines';
import dialogs from '../../docs/auftraege/DIALOGE_78.json';
import { Alarm, Gusts, Horn, Sweep } from '../../src/gameplay/rules';
import type { Civilian } from '../../src/gameplay/civilians';

const L: BuiltLevel[] = [];
const get = async (n: number): Promise<BuiltLevel> => (L[n] ??= buildLevel(await LEVELS[n - 1].load()));
const sit = async (n: number, k = 0, seed = 2): Promise<GameSession> => {
  const s = new GameSession(await get(n), { seed, collected: have(k, n), plan: null });
  s.enemy.update = () => undefined;
  s.enemy.state = 'DORMANT';
  return s;
};
const tick = (s: GameSession, t: number): void => {
  for (let i = 0; i < t * 60; i++) s.tick(DT, NO_INPUT);
};
/** Einen Bewohner frei neben den Spieler stellen. */
const beside = (s: GameSession, kind: Civilian['kind'] = 'woman', d = 1.8): Civilian => {
  const c = s.civ.actor(kind, { x: s.player.x, y: s.player.y, z: s.player.z });
  const p = s.player,
    col = s.level.b.col;
  Object.assign(c, { role: 'resident', t: 99, act: 'none' });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 6.283,
      x = p.x + Math.sin(a) * d,
      z = p.z + Math.cos(a) * d;
    if (!col.clear(x, z, 0.3, p.y).ok || !col.los(p.x, p.eye, p.z, x, p.y + 1.35, z, '', false)) continue;
    Object.assign(c, { x, z, y: col.ground(x, z, p.y).y });
    break;
  }
  s.civ.list = [c];
  return c;
};
const ask = (s: GameSession, c: Civilian): void => {
  lookAt(s, c.x, c.y + 1.35 * c.size, c.z);
  s.tick(DT, NO_INPUT);
  expect(s.focus?.kind).toBe('civ');
  press(s, 'interact');
};
const know = (s: GameSession, c: Civilian, sees = false): Parameters<typeof opening>[0] => ({ s, c, sees });

describe('Dialogbestand', () => {
  it('die 78 Zeilen des Auftrags 0.11 unveraendert, dazu die neuen von 0.13, jede ID einmal', () => {
    expect(new Set(LINES.map((l) => l.id)).size).toBe(LINES.length);
    const J = new Map((dialogs.lines as { id: string; ru: string; de: string; voice: string }[]).map((l) => [l.id, l]));
    const old = LINES.filter((l) => J.has(l.id));
    expect(old).toHaveLength(78);
    for (const l of old) expect(l).toMatchObject({ ru: J.get(l.id)!.ru, de: J.get(l.id)!.de, voice: J.get(l.id)!.voice });
    expect(old.reduce((n, l) => n + l.ru.length, 0)).toBe(1692);
    expect(LINES.length - old.length).toBeGreaterThanOrEqual(60);
  });
  it('jede Bedingung gehoert zu einer wirklichen Zeile, jede Antwort hat drei Sprachen', () => {
    for (const id of Object.keys(FACTS)) expect(() => line(id)).not.toThrow();
    for (const r of Object.values(REPLY)) expect([r.de, r.en, r.ru].every((q) => q.length > 1)).toBe(true);
  });
});

describe('Bewohner ansprechen', () => {
  it.each(Array.from({ length: 10 }, (_, i) => i + 1))('Stadt %i: mindestens vier von fuenf Bewohner reagieren auf E', async (n) => {
    const s = await sit(n);
    // Kontrollen sind ein eigener Test; hier geht es um das Ansprechen selbst
    s.bureau.update = () => undefined;
    let tried = 0,
      ok = 0;
    for (let r = 0; r < 14; r++) {
      tick(s, 6);
      for (const c of [...s.civ.list]) {
        if (c.role === 'actor' || c.delay > 0) continue;
        // Spieler vor den Bewohner stellen, wo Platz ist
        const col = s.level.b.col,
          p = s.player;
        let placed = false;
        for (let i = 0; i < 12 && !placed; i++) {
          const a = c.yaw + (i % 2 ? -1 : 1) * i * 0.27,
            x = c.x + Math.sin(a) * 1.9,
            z = c.z + Math.cos(a) * 1.9;
          if (!col.clear(x, z, 0.32, c.y).ok || !col.los(x, c.y + 1.64, z, c.x, c.y + 1.3, c.z, '', false)) continue;
          p.place(x, col.ground(x, z, c.y).y, z, 0);
          placed = true;
        }
        if (!placed) continue;
        tried++;
        lookAt(s, c.x, c.y + 1.35 * c.size, c.z);
        s.tick(DT, NO_INPUT);
        press(s, 'interact');
        if (s.talk?.id === c.id || c.act === 'chat') ok++;
        // Weitergehen beendet das Gespraech ohne Folgen
        const E = s.level.b.exit;
        p.place(E.x, E.y, E.z, 0);
        tick(s, 0.1);
        expect(s.talk).toBeNull();
      }
    }
    expect(tried).toBeGreaterThan(4);
    expect(ok / tried).toBeGreaterThanOrEqual(0.8);
  });
  it('ein Gespraech: Zeile, zwei Antworten, passende Reaktion, danach geht er weiter', async () => {
    const s = await sit(10),
      c = beside(s),
      said: string[] = [];
    // Ohne Rolle: die Gespraeche aus 0.11
    c.persona = undefined;
    s.bus.on('line', (e) => said.push(e.id));
    ask(s, c);
    expect(s.talk).toMatchObject({ who: 'civ', line: 'MOS_01', a: 'yes', b: 'no' });
    tick(s, 1);
    s.tick(DT, { ...NO_INPUT, answer: 1 });
    expect(s.talk).toBeNull();
    tick(s, 7);
    expect(said).toEqual(['MOS_01', 'MOS_02', 'MOS_03']);
    expect(c.act).toBe('none');
    // Beim zweiten Mal wiederholt sie sich nicht
    ask(s, c);
    expect(said.at(-1)).not.toBe('MOS_01');
  });
  it('Weggehen bricht ohne Strafe ab, Gefahr loest das Gespraech auf und verhindert neue', async () => {
    const s = await sit(1),
      c = beside(s);
    ask(s, c);
    s.player.place(s.player.x + 12, s.player.y, s.player.z, 0);
    tick(s, 0.1);
    expect([s.talk, c.act, s.state]).toEqual([null, 'none', 'playing']);
    const q = await sit(1),
      d = beside(q);
    Object.assign(q.enemy, { state: 'CHASE', x: q.player.x + 9, y: q.player.y, z: q.player.z });
    lookAt(q, d.x, d.y + 1.3, d.z);
    q.tick(DT, NO_INPUT);
    expect(q.focus?.kind).not.toBe('civ');
  });
  it('Maenner sprechen nie eine Frauenzeile und umgekehrt', async () => {
    for (let n = 1; n <= 10; n++) {
      const s = await sit(n);
      for (const kind of ['woman', 'man', 'miner', 'worker', 'clerk'] as const) {
        const c = beside(s, kind),
          o = opening(know(s, c));
        if (!o) continue;
        expect(fits(o.line, c)).toBe(true);
        for (const a of [1, 2] as const) for (const id of reaction(know(s, c), o.topic, a)) expect(fits(id, c)).toBe(true);
      }
    }
  });
});

describe('Nur wahre Hinweise', () => {
  it('LEN_02: nur wenn er wirklich an der naechsten Bruecke steht und sie ihn sieht', async () => {
    const s = await sit(4, 3),
      c = beside(s),
      b = s.night.cuts![0];
    Object.assign(s.enemy, { x: 60, z: 60, state: 'PATROL' });
    expect(holds('LEN_02', know(s, c, true))).toBe(false);
    const near = [...s.night.cuts!].sort(
      (p, q) => Math.hypot(p.x - s.player.x, p.z - s.player.z) - Math.hypot(q.x - s.player.x, q.z - s.player.z),
    )[0];
    Object.assign(s.enemy, { x: near.x, z: near.z });
    expect(holds('LEN_02', know(s, c, true))).toBe(true);
    expect(holds('LEN_02', know(s, c, false)), 'nicht gesehen').toBe(false);
    void b;
  });
  it('WOL_03: „jetzt geht’s“ gilt nur, wenn der Lichtkreis wirklich wegbleibt', async () => {
    const s = await sit(5, 6),
      c = beside(s, 'man'),
      r = s.rule as Sweep;
    let yes = 0;
    s.player.place(-13, s.player.y, -41, 0);
    for (let t = 0; t < 60; t += 0.5) {
      s.time = t;
      if (!holds('WOL_03', know(s, c))) continue;
      yes++;
      for (let u = 0; u <= 4; u += 0.25) {
        s.time = t + u;
        for (let i = 0; i < s.night.beams!.length; i++) expect(Math.hypot(r.beam(i).x + 13, r.beam(i).z + 41)).toBeGreaterThan(r.beam(i).r);
      }
      s.time = t;
    }
    expect(yes).toBeGreaterThan(5);
  });
  it('SWE_02 und SWE_03: nur nach wirklichem Alarm', async () => {
    const s = await sit(6, 3),
      c = beside(s, 'man');
    Object.assign(s.enemy, { state: 'PATROL', x: s.player.x + 10, z: s.player.z });
    expect([holds('SWE_01', know(s, c)), holds('SWE_02', know(s, c, true)), holds('SWE_03', know(s, c))]).toEqual([false, false, false]);
    (s.rule as Alarm).use(s.level.b.devices[0]);
    expect(holds('SWE_01', know(s, c))).toBe(true);
    expect(holds('SWE_03', know(s, c))).toBe(true);
    expect(s.enemy.state).toBe('FOLLOW');
    expect([holds('SWE_02', know(s, c, true)), holds('SWE_02', know(s, c, false))]).toEqual([true, false]);
  });
  it('MUR und MAG folgen dem wirklichen Takt', async () => {
    const s = await sit(3),
      c = beside(s, 'worker'),
      h = s.rule as Horn;
    for (let t = 0; t < 40; t += 0.5) {
      s.time = t;
      expect(holds('MUR_01', know(s, c))).toBe(h.phase() === 'signal');
      if (holds('MUR_02', know(s, c))) {
        s.time = t + 7;
        const soon = h.phase() !== 'quiet';
        s.time = t + 4;
        expect(soon || h.phase() !== 'quiet').toBe(true);
      }
    }
    const q = await sit(8),
      d = beside(q, 'man'),
      g = q.rule as Gusts;
    for (let t = 0; t < 68; t += 0.5) {
      q.time = t;
      if (!holds('MAG_02', know(q, d))) continue;
      let dark = false;
      for (let u = 0; u <= 12; u += 0.5) {
        q.time = t + u;
        dark ||= g.phase().f === 'dark';
      }
      expect(dark).toBe(true);
    }
  });
  it('WLA_02: „unten herum“ nur, wenn er tiefer steht und den Weg abschneidet', async () => {
    const s = await sit(9, 4),
      c = beside(s, 'man');
    Object.assign(s.enemy, { state: 'AMBUSH', y: s.player.y - 5 });
    expect(holds('WLA_02', know(s, c, true))).toBe(true);
    Object.assign(s.enemy, { y: s.player.y });
    expect(holds('WLA_02', know(s, c, true))).toBe(false);
    Object.assign(s.enemy, { y: s.player.y - 5, state: 'PATROL' });
    expect(holds('WLA_02', know(s, c, true))).toBe(false);
  });
});
