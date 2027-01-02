import { describe, expect, it } from 'vitest';
import { arena, have, lookAt, setEnemy } from '../helpers/arena';
import { DT, press } from '../helpers/run';
import { GameSession, NO_INPUT } from '../../src/gameplay/session';
import { gain } from '../../src/gameplay/friend';
import { parseSave, freshSave } from '../../src/gameplay/save';
import { collect } from '../../src/gameplay/progress';
import { buildLevel } from '../../src/levels/types';
import { entry } from '../../src/levels';
import { follow } from '../../tools/friend-walk';

/** Ohne Miliz und Bewohner, mit n Funden, neben Mischa. */
const near = (n: number, energy: number, seed = 5): GameSession => {
  const s = arena({ collected: have(n), seed, quiet: true });
  s.enemy.update = () => undefined;
  s.enemy.state = 'DORMANT';
  s.light.energy = energy;
  s.light.on = false;
  beside(s);
  return s;
};
const beside = (s: GameSession): void => {
  s.player.place(s.friend.x + 1.7, 0, s.friend.z, 0);
  lookAt(s, s.friend.x, s.friend.y + 1.35, s.friend.z);
  s.tick(DT, NO_INPUT);
};
const ask = (s: GameSession): void => {
  lookAt(s, s.friend.x, s.friend.y + 1.35, s.friend.z);
  s.tick(DT, NO_INPUT);
  press(s, 'interact');
  for (let i = 0; i < 20; i++) s.tick(DT, NO_INPUT);
};
const say = (s: GameSession, answer: 1 | 2): void => s.tick(DT, { ...NO_INPUT, answer });
/** Zahl der Funde setzen wie nach einem Fund, ohne hinzulaufen. */
const found = (s: GameSession, n: number): void => {
  while (s.collected.size < n) {
    const q = collect(s.num, s.collected, s.active[0]);
    s.collected = q!;
    s.stage = s.collected.size;
    s.friend.setCount(s.stage, false);
  }
};

describe('Mischas zwei Batterien', () => {
  it('0, 6: Start; 7: Treffpunkt; 8, 9: beim Spieler', () => {
    expect([0, 6, 7, 8, 9].map((n) => near(n, 50).friend.phase.replace('follow', 'join'))).toEqual([
      'start',
      'start',
      'meet',
      'join',
      'join',
    ]);
    expect([0, 6, 7].map((n) => near(n, 50).friend.offer)).toEqual([1, 1, 2]);
  });
  it.each([
    [0, 25],
    [18, 43],
    [75, 100],
    [90, 100],
    [100, 100],
  ])('Energie %i ergibt nach der Annahme %i', (from, to) => {
    for (const n of [0, 7]) {
      const s = near(n, from);
      ask(s);
      const g = gain(from);
      expect(s.talk).toMatchObject({ gain: g, a: g ? 'help' : null });
      say(s, 1);
      expect(Math.round(s.light.energy)).toBe(to);
      // Bei 100 % wird nichts verbraucht
      expect(n ? s.friend.second : s.friend.first).toBe(g > 0);
      expect(n ? s.friend.first : s.friend.second).toBe(false);
    }
  });
  it('Ablehnen, Weggehen und Unterbrechen verbrauchen nichts', () => {
    const s = near(2, 30);
    ask(s);
    say(s, 2);
    expect([s.talk, s.friend.first]).toEqual([null, false]);
    ask(s);
    s.player.place(s.friend.x + 9, 0, s.friend.z, 0);
    s.tick(DT, NO_INPUT);
    expect([s.talk, s.friend.first]).toEqual([null, false]);
    beside(s);
    ask(s);
    setEnemy(s, s.friend.x + 6, s.friend.z, 'CHASE');
    s.tick(DT, NO_INPUT);
    expect([s.talk, s.friend.first, Math.round(s.light.energy)]).toEqual([null, false, 30]);
  });
  it('wer die erste auslaesst, bekommt spaeter eine, nicht zwei', () => {
    const s = near(6, 10);
    found(s, 7);
    s.friend.x = s.friend.meetAt.x;
    s.friend.z = s.friend.meetAt.z;
    beside(s);
    ask(s);
    // Ohne erste Uebergabe spricht er nicht von der zweiten Batterie
    expect(s.talk).toMatchObject({ line: 'MISCHA_01', gain: 25 });
    say(s, 1);
    expect([s.friend.first, s.friend.second, Math.round(s.light.energy)]).toEqual([false, true, 35]);
    ask(s);
    expect(s.talk).toBeNull();
    expect(Math.round(s.light.energy)).toBe(35);
  });
  it('beide angenommen: zusammen hoechstens 50, die zweite nennt die erste', () => {
    const s = near(3, 0);
    ask(s);
    say(s, 1);
    s.light.energy = 25;
    found(s, 7);
    s.friend.x = s.friend.meetAt.x;
    s.friend.z = s.friend.meetAt.z;
    beside(s);
    ask(s);
    expect(s.talk).toMatchObject({ line: 'BEG_04' });
    say(s, 1);
    expect(Math.round(s.light.energy)).toBe(50);
  });
  it('die zweite Batterie ist auch unterwegs zu haben, wenn man ihn beim siebten Fund verpasst hat', () => {
    const s = near(6, 40);
    found(s, 8);
    expect(s.friend.phase).toBe('join');
    beside(s);
    ask(s);
    expect(s.talk).toMatchObject({ gain: 25 });
    say(s, 1);
    expect([s.friend.first, s.friend.second]).toEqual([false, true]);
  });
  it('Speichern und Laden erzeugen in keiner Phase eine Batterie', () => {
    for (const n of [3, 6, 7, 8]) {
      const s = near(n, 40);
      ask(s);
      say(s, 1);
      const q = s.snapshot()!,
        raw = JSON.stringify({ ...freshSave(), checkpoint: { level: 1, ...q, time: 9, difficulty: 'easy' } }),
        cp = parseSave(raw).data.checkpoint!,
        t = arena({ ...cp, seed: cp.seed!, quiet: true });
      expect(t.friend.offer).toBe(0);
      expect(Math.round(t.light.energy)).toBe(65);
    }
  });
});

describe('Mischa als Begleiter', () => {
  it('es zaehlt nur die Anzahl der Funde, nicht welches Plakat zuletzt kam', () => {
    for (const order of [
      [7, 8],
      [9, 7],
      [8, 9],
    ]) {
      const s = near(6, 50);
      for (const [i, n] of order.entries()) {
        s.collected = collect(s.num, s.collected, `n01p0${n}`) ?? s.collected;
        if (s.collected.size !== 7 + i) s.collected = collect(s.num, s.collected, s.active[0])!;
        s.friend.setCount(s.collected.size, false);
        expect(s.friend.phase).toBe(i ? 'join' : 'moving');
      }
    }
  });
  it('loest weder Geraeusche noch Entdeckung aus und ist kein Schutz', () => {
    const s = arena({ collected: have(8), seed: 4, quiet: true });
    let heard = 0;
    s.enemy.update = () => undefined;
    const hear = s.enemy.hear.bind(s.enemy);
    s.enemy.hear = (...a) => {
      heard++;
      hear(...a);
    };
    for (let i = 0; i < 60 * 6; i++) s.tick(DT, NO_INPUT);
    expect(heard).toBe(0);
    const q = arena({ collected: have(8), seed: 4, quiet: true });
    q.friend.phase = 'follow';
    q.player.place(q.friend.x + 1.2, 0, q.friend.z, 0);
    setEnemy(q, q.friend.x + 2, q.friend.z, 'CHASE');
    for (let i = 0; i < 180 && q.state === 'playing'; i++) q.tick(DT, NO_INPUT);
    expect(q.state).toBe('capture');
  });
  it('macht Platz, wenn der Spieler in einem engen Gang umdreht', () => {
    const s = arena({ collected: have(8), seed: 4, quiet: true }),
      F = s.friend;
    s.enemy.update = () => undefined;
    s.enemy.state = 'DORMANT';
    for (let i = 0; i < 60 * 14 && F.phase !== 'follow'; i++) s.tick(DT, NO_INPUT);
    expect(F.phase).toBe('follow');
    const p = s.player,
      x = p.x,
      z = p.z;
    p.yaw = Math.atan2(-(F.x - x), -(F.z - z));
    for (let i = 0; i < 90; i++) s.tick(DT, { ...NO_INPUT, mz: -1 });
    expect(Math.hypot(p.x - x, p.z - z)).toBeGreaterThan(2.5);
  });
  // Mit echten Eingaben auf den echten Karten: beide Fluchtwege, zwei Reihenfolgen
  it.each(Array.from({ length: 10 }, (_, i) => i))(
    'Stadt %i: kommt mit bis zum Ausgang',
    async (i) => {
      const L = buildLevel(await entry(i + 1)!.load());
      for (const [w, o] of [
        [0, [7, 8, 9]],
        [1, [9, 7, 8]],
      ] as const) {
        const r = follow(L, w, [...o]);
        expect(r.second, 'zweite Batterie nach dem 8. Fund').toBe(true);
        expect(r.toMeet).toBeLessThan(75);
        expect(r.toJoin).toBeLessThan(45);
        expect(r.lag, 'laenger abgehaengt').toBeLessThan(4);
        expect(r.end).toBeLessThan(6);
        expect(r.snaps).toBe(0);
      }
    },
    60_000,
  );
});
