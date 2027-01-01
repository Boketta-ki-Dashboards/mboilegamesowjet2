import { describe, expect, it } from 'vitest';
import { arenaWith, have, lookAt, setEnemy } from '../helpers/arena';
import { flash } from '../helpers/flash';
import { DT } from '../helpers/run';
import { DIFF, STAGES } from '../../src/gameplay/difficulty';
import { BEAM, BEATS, beats, CLOSET, CAMP, RAGE } from '../../src/gameplay/pursuit';
import { GameSession, NO_INPUT, type InputFrame } from '../../src/gameplay/session';
import { entry } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { rng } from '../../src/engine/math';
import { posterId } from '../../src/gameplay/progress';
import { SPRINT } from '../../src/player/player';

/** Miliz 2.0 (0.16): gespeicherte Verfolgung, Wut, strategische Streife, Schrankkontrollen. */
const built = new Map<number, Promise<BuiltLevel>>(),
  level = (n: number): Promise<BuiltLevel> => {
    if (!built.has(n)) built.set(n, entry(n)!.load().then(buildLevel));
    return built.get(n)!;
  };
const tick = (s: GameSession, sec: number, stop?: () => boolean, i: Partial<InputFrame> = {}): number => {
  let t = 0;
  for (; t < sec - 1e-6 && !stop?.(); t += DT) s.tick(DT, { ...NO_INPUT, ...i });
  return t;
};
const field = (): GameSession => {
  const s = arenaWith({ quiet: true, collected: have(6) }, {});
  s.enemy.grace = 0;
  return s;
};

describe('Blenden: gehaltener Strahl', () => {
  it('nach 0,25 s wehrt er ab und wird langsamer, nach 1,1 s ist er geblendet', () => {
    const s = field(),
      E = s.enemy,
      ev: [string, number][] = [];
    setEnemy(s, 0, -6, 'CHASE');
    E.speed = 4;
    lookAt(s, 0, 1.45, -6);
    s.bus.on('enemy', (e) => ev.push([e.e, s.time]));
    const t0 = s.time,
      sec = flash(s);
    expect(sec).toBeGreaterThan(BEAM.full - 0.02);
    expect(sec).toBeLessThan(BEAM.full + 0.08);
    expect(ev.find((q) => q[0] === 'squint')![1] - t0).toBeCloseTo(BEAM.react, 1);
    expect(E.state).toBe('STUNNED');
    expect(s.light.energy).toBeCloseTo(85, 1);
    // Bis zur Blendung kam er weniger weit als ungebremst
    expect(E.dist(s.player)).toBeGreaterThan(6 - 4 * BEAM.full + 0.6);
  });
  it('verliert der Strahl sein Ziel, kostet das keine Energie, und erst nach einer kurzen Pause geht es wieder', () => {
    const s = field(),
      k: string[] = [];
    s.bus.on('beam', (e) => k.push(e.k));
    setEnemy(s, 0, -5, 'CHASE');
    lookAt(s, 0, 1.45, -5);
    s.light.on = true;
    const e = s.light.energy;
    s.tick(DT, { ...NO_INPUT, stun: true });
    tick(s, 0.3);
    s.player.yaw += 1.5;
    tick(s, 1, () => !s.beam);
    expect(k).toEqual(['on', 'miss']);
    expect(e - s.light.energy).toBeLessThan(0.4);
    expect(s.light.locked).toBe(false);
    expect(s.enemy.state).not.toBe('STUNNED');
    setEnemy(s, 0, -5, 'CHASE');
    lookAt(s, 0, 1.45, -5);
    s.tick(DT, { ...NO_INPUT, stun: true });
    expect(s.beam).toBeNull();
  });
  it('Grundwerte: 2,2 s draussen und 3,2 s drinnen auf Standard', () => {
    expect(DIFF.normal.stun).toBe(2.2);
    expect([BEAM.full, BEAM.react]).toEqual([1.1, 0.25]);
  });
});

describe('Verfolgung bleibt nach der Blendung gespeichert', () => {
  it('merkt sich Zustand, Ort, Richtung, Gebaeude, Tuer und Druck', () => {
    const s = field(),
      E = s.enemy;
    setEnemy(s, 0, -4, 'CHASE');
    tick(s, 0.3);
    E.mark(1, 0, 2, 9);
    const p = s.view();
    E.stun(p);
    expect(E.memory).toMatchObject({ state: 'CHASE', at: { x: p.x, z: p.z }, way: { x: 1, z: 2 } });
    expect(E.memory!.press).toBeGreaterThan(0.3);
  });
  it('mit Sicht jagt er sofort weiter, zwei Sekunden lang zehn Prozent schneller', () => {
    const s = field(),
      E = s.enemy,
      free = (E as unknown as { full: number }).full,
      ev: string[] = [];
    s.bus.on('enemy', (e) => ev.push(e.e));
    setEnemy(s, 0, -5.5, 'CHASE');
    E.stun(s.view());
    tick(s, 5, () => E.state !== 'STUNNED');
    expect(E.state).toBe('CHASE');
    expect(ev).toContain('rage');
    expect(E.rage).toBeCloseTo(RAGE.time, 1);
    expect((E as unknown as { full: number }).full / free).toBeCloseTo(RAGE.speed, 2);
    // Ausserhalb des Albtraums bleibt der Sprint die Obergrenze
    expect((E as unknown as { full: number }).full).toBeLessThanOrEqual(SPRINT + 1e-9);
    // Kein Aufschaukeln: noch eine Wut verlaengert nur, sie verstaerkt nicht
    E.rage = RAGE.time;
    expect((E as unknown as { full: number }).full / free).toBeCloseTo(RAGE.speed, 2);
    E.grace = 99;
    s.player.place(0, 0, 40, 0);
    tick(s, RAGE.time + 0.1);
    expect(E.rage).toBe(0);
    expect((E as unknown as { full: number }).full).toBeCloseTo(free, 5);
  });
  it('ohne Sicht geht er zum letzten gesehenen Ort und nicht auf Streife', () => {
    const s = field(),
      E = s.enemy;
    setEnemy(s, 0, -4, 'CHASE');
    E.stun({ x: 6, y: 0, z: 6, vx: 0, vz: 0, zone: 0 });
    s.player.place(-24, 0, 24, 0);
    tick(s, 5, () => E.state !== 'STUNNED');
    expect(E.state).toBe('SEARCH');
    const q = (E as unknown as { points: { x: number; z: number }[] }).points[0];
    expect(Math.hypot(q.x - 6, q.z - 6)).toBeLessThan(0.5);
  });
  it('hoert er ihn waehrend der Blendung wegrennen, sucht er dort; schleicht der Spieler, bleibt es beim letzten Blick', () => {
    for (const loud of [true, false]) {
      const s = field(),
        E = s.enemy;
      setEnemy(s, 0, -4, 'CHASE');
      E.stun(s.view());
      s.player.place(-9, 0, -4, 0);
      if (loud) E.hear(-9, 0, -4, 16, s.view());
      s.player.place(-24, 0, 24, 0);
      E.grace = 0;
      tick(s, 5, () => E.state !== 'STUNNED');
      const q = (E as unknown as { points: { x: number; z: number }[] }).points[0];
      // Gehoert, nicht gesehen: seit 0.17 auf ein paar Meter genau
      if (loud) expect(Math.hypot(q.x + 9, q.z + 4)).toBeLessThan(3);
      else expect(Math.hypot(q.x, q.z)).toBeLessThan(4);
    }
  });
});

describe('Strategische Streife', () => {
  it('Ausgangswerte 35/20/15/10/20, verschoben nach Fortschritt, Verdacht und Schwierigkeit, Summe 100', () => {
    expect(BEATS).toEqual({ mission: 35, shortcut: 20, building: 15, closet: 10, free: 20 });
    expect(beats({ stage: 4, suspicion: 2, indoors: false, d: 'normal' })).toEqual(BEATS);
    const late = beats({ stage: 8, suspicion: 4, indoors: false, d: 'hard' }),
      easy = beats({ stage: 2, suspicion: 0, indoors: false, d: 'easy' });
    expect(late.mission).toBeGreaterThan(45);
    expect(easy.mission).toBeLessThan(20);
    for (const w of [late, easy]) expect(Object.values(w).reduce((a, b) => a + b, 0)).toBeCloseTo(100, 6);
  });
  it.each([1, 7, 12])('Stadt %i: die Anteile stimmen, jeder Ort ist erreichbar, und ein bewachtes Ziel wird danach frei', async (n) => {
    const L = await level(n),
      s = new GameSession(L, {
        quiet: true,
        seed: 3,
        ...(n <= 10 ? { collected: Array.from({ length: 4 }, (_, i) => posterId(n, i + 1)) } : {}),
      }),
      E = s.enemy,
      R = rng(77),
      N = L.nav;
    if (n > 10) s.stage = 4;
    const w = beats({ stage: s.stage, suspicion: s.bureau.susp.level, indoors: false, d: 'normal' });
    let bad = 0;
    for (let i = 0; i < 1500; i++) {
      const k = Math.floor(R() * N.size);
      if (N.zone[k] || L.sealed[k]) continue;
      Object.assign(E, { x: N.x[k], y: N.y[k], z: N.z[k] });
      const q = s.rounds.next(E, R);
      if (!q || i % 25) continue;
      if (N.nearest(q.at.x, q.at.y, q.at.z, 3) < 0) bad++;
      expect(Math.hypot(q.at.x - L.b.exit.x, q.at.z - L.b.exit.z) > 14 || q.k !== 'mission').toBe(true);
    }
    expect(bad).toBe(0);
    const C = s.rounds.count,
      all = Object.values(C).reduce((a, b) => a + b, 0);
    for (const k of ['mission', 'shortcut', 'building', 'closet', 'free'] as const)
      expect(Math.abs((C[k] / all) * 100 - w[k]), `${k}: ${((C[k] / all) * 100).toFixed(1)} statt ${w[k].toFixed(1)}`).toBeLessThan(9);
    // Nach dem Besuch meidet er die Stelle
    const T = s.rounds.targets()[0];
    s.rounds.left(E, T);
    for (let i = 0; i < 400; i++) {
      const q = s.rounds.next(E, R);
      if (q) expect(Math.hypot(q.at.x - T.x, q.at.z - T.z)).toBeGreaterThan(q.k === 'building' ? 0 : 12);
    }
    for (const d of ['easy', 'normal', 'hard'] as const) expect(CAMP.rest[d][0]).toBeGreaterThan(CAMP.stay[1] * 1.5);
  });
  it('er geht wirklich zu Fuss hin: kein Sprung, und er bleibt hoechstens rund zwoelf Sekunden am Ziel', async () => {
    const L = await level(1),
      s = new GameSession(L, { quiet: true, seed: 11, collected: Array.from({ length: 4 }, (_, i) => posterId(1, i + 1)) }),
      E = s.enemy;
    s.player.place(L.b.spawn.x, L.b.spawn.y, L.b.spawn.z, 0);
    const N = L.nav,
      T = s.rounds.targets()[0],
      k = Array.from({ length: N.size }, (_, q) => q).find(
        (q) =>
          !N.zone[q] &&
          !L.sealed[q] &&
          Math.abs(Math.hypot(N.x[q] - T.x, N.z[q] - T.z) - 13) < 1 &&
          N.distance(N.x[q], N.y[q], N.z[q], T.x, T.y, T.z) < 22,
      )!;
    Object.assign(E, { x: N.x[k], y: N.y[k], z: N.z[k], state: 'PATROL', grace: 0, wait: 0.05, hint: null, cool: 0 });
    (E as unknown as { w: { plot(): unknown } }).w.plot = () => ({ k: 'mission', at: T });
    (E as unknown as { roll(): boolean }).roll = () => false;
    (E as unknown as { planned(): void }).planned = () => {};
    (E as unknown as { ambush(): boolean }).ambush = () => false;
    (E as unknown as { flank(): boolean }).flank = () => false;
    let last = { x: E.x, z: E.z },
      jump = 0,
      still = 0;
    tick(s, 40, () => {
      jump = Math.max(jump, Math.hypot(E.x - last.x, E.z - last.z));
      last = { x: E.x, z: E.z };
      if (Math.hypot(E.x - T.x, E.z - T.z) < 4 && E.speed < 0.2) still += DT;
      return s.state !== 'playing' || (still > 1 && E.speed > 0.5);
    });
    expect(jump).toBeLessThan(0.12);
    expect(still).toBeGreaterThan(1);
    expect(still).toBeLessThan(CAMP.stay[1] + 3.5);
  });
});

describe('Schrankkontrollen', () => {
  const share = (k: 'routine' | 'suspicious' | 'told', lv: 'easy' | 'normal' | 'hard', covered = false): number => {
    const s = field(),
      E = s.enemy,
      I = E as unknown as {
        roll(id: number, k: string): boolean;
        checked: Map<number, number>;
        w: { rng: () => number; level: string; covered: () => boolean };
      };
    I.w.rng = rng(5);
    I.w.level = lv;
    I.w.covered = () => covered;
    let n = 0;
    for (let i = 0; i < 6000; i++) {
      I.checked.clear();
      if (I.roll(0, k)) n++;
    }
    return n / 6000;
  };
  it.each([
    ['routine', 0.08, 0.12],
    ['suspicious', 0.3, 0.45],
    ['told', 0.75, 0.9],
  ] as const)('%s: Anteil zwischen %f und %f auf jeder Schwierigkeit', (k, lo, hi) => {
    for (const d of ['easy', 'normal', 'hard'] as const) {
      const p = share(k, d);
      expect(p).toBeGreaterThan(lo - 0.02);
      expect(p).toBeLessThan(hi + 0.02);
    }
    expect(share(k, 'hard')).toBeGreaterThan(share(k, 'easy'));
    expect(share(k, 'normal', true)).toBeLessThan(share(k, 'normal') * 0.4);
  });
  it('ein Wurf je Besuch: derselbe Schrank wird eine halbe Minute lang nicht noch einmal ausgelost', () => {
    const s = field(),
      E = s.enemy,
      I = E as unknown as { roll(id: number, k: string): boolean; w: { rng: () => number } };
    let calls = 0;
    I.w.rng = () => (calls++, 0.999);
    for (let i = 0; i < 100; i++) expect(I.roll(3, 'routine')).toBe(false);
    expect(calls).toBe(1);
    expect(E.knows(3)).toBe(true);
    setEnemy(s, 20, 20, 'PATROL');
    E.grace = 99;
    s.player.place(0, 0, 0, 0);
    tick(s, CLOSET.again + 0.5);
    expect(E.knows(3)).toBe(false);
  });
  it('Ablauf: naehern, langsamer, umsehen, stehen, greifen, oeffnen, hineinsehen, schliessen', async () => {
    const L = await level(1),
      s = new GameSession(L, { quiet: true, seed: 5, collected: Array.from({ length: 5 }, (_, i) => posterId(1, i + 1)) }),
      E = s.enemy,
      l = L.b.lockers.find((q) => !q.zone && L.nav.nearest(q.x + Math.sin(q.yaw) * 6, q.y, q.z + Math.cos(q.yaw) * 6, 1) >= 0)!,
      ev: string[] = [],
      part: string[] = [];
    s.bus.on('enemy', (e) => ev.push(e.e));
    s.player.place(L.b.spawn.x, L.b.spawn.y, L.b.spawn.z, 0);
    Object.assign(E, { x: l.x + Math.sin(l.yaw) * 6, y: l.y, z: l.z + Math.cos(l.yaw) * 6, state: 'PATROL', grace: 9 });
    expect(E.toLocker(l.id)).toBe(true);
    let far = 0,
      near = 0,
      head = [9, -9],
      open = 0;
    tick(s, 20, () => {
      const d = Math.hypot(E.x - l.x, E.z - l.z),
        c = E.checking;
      if (d > 4.2) far = Math.max(far, E.speed);
      else if (d < 1.9 && E.speed > 0.1 && !part.length) near = near || E.speed;
      if (c && E.speed < 0.3 && part[part.length - 1] !== c.part) part.push(c.part);
      if (c?.part === 'look') head = [Math.min(head[0], E.headYaw), Math.max(head[1], E.headYaw)];
      if (s.peek.id === l.id && s.peek.t > 0) open += DT;
      return E.state !== 'LOCKER_INVESTIGATE';
    });
    expect(near).toBeLessThan(far);
    expect(part).toEqual(['look', 'still', 'reach', 'open']);
    expect(head[0]).toBeLessThan(-0.4);
    expect(head[1]).toBeGreaterThan(0.4);
    expect(ev.filter((q) => ['quiet', 'closeup', 'handle', 'peek', 'empty'].includes(q))).toEqual([
      'quiet',
      'closeup',
      'handle',
      'peek',
      'empty',
    ]);
    expect(open).toBeGreaterThan(0.9);
    expect(E.state).toBe('SEARCH');
  });
  it('sitzt der Spieler darin, wird er entdeckt; steigt er vorher aus, bleibt der Schrank leer', async () => {
    const L = await level(1),
      l = L.b.lockers.find((q) => !q.zone && L.nav.nearest(q.x + Math.sin(q.yaw) * 6, q.y, q.z + Math.cos(q.yaw) * 6, 1) >= 0)!;
    for (const stay of [true, false]) {
      const s = new GameSession(L, { quiet: true, seed: 5, collected: Array.from({ length: 5 }, (_, i) => posterId(1, i + 1)) }),
        E = s.enemy;
      s.player.place(l.x + Math.sin(l.yaw), l.y, l.z + Math.cos(l.yaw), l.yaw);
      E.state = 'DORMANT';
      (s as unknown as { enterLocker(l: unknown): void }).enterLocker(l);
      tick(s, 1.2);
      Object.assign(E, { x: l.x + Math.sin(l.yaw) * 6, y: l.y, z: l.z + Math.cos(l.yaw) * 6, state: 'PATROL', grace: 0 });
      E.toLocker(l.id);
      if (!stay) {
        tick(s, 1);
        s.hidden = -1;
        s.lockerPhase = 'none';
        s.player.place(L.b.spawn.x, L.b.spawn.y, L.b.spawn.z, 0);
      }
      tick(s, 14, () => s.state !== 'playing' || E.state === 'SEARCH');
      expect(s.state).toBe(stay ? 'capture' : 'playing');
      if (stay) expect(s.captureKind).toBe('locker');
    }
  });
  it('ungesehen versteckt: der eigene Schrank wird nur in der Minderheit der Faelle geprueft', async () => {
    const L = await level(1);
    let hit = 0,
      all = 0;
    for (let seed = 1; seed <= 36; seed++) {
      const s = new GameSession(L, { quiet: true, seed, collected: Array.from({ length: 5 }, (_, i) => posterId(1, i + 1)) }),
        E = s.enemy,
        l = L.b.lockers.filter((q) => !q.zone)[seed % 4],
        q = { x: l.x + Math.sin(l.yaw) * 6, z: l.z + Math.cos(l.yaw) * 6 };
      if (L.nav.nearest(q.x, l.y, q.z, 1) < 0) continue;
      s.player.place(l.x + Math.sin(l.yaw), l.y, l.z + Math.cos(l.yaw), l.yaw);
      Object.assign(E, { ...q, y: l.y, yaw: l.yaw, headYaw: 0, state: 'CHASE', sinceSeen: 3, lx: q.x, ly: l.y, lz: q.z, grace: 0 });
      (s as unknown as { enterLocker(l: unknown): void }).enterLocker(l);
      if (E.state !== 'SEARCH') continue;
      all++;
      if ((E as unknown as { points: { locker: number }[] }).points.some((p) => p.locker === l.id)) hit++;
    }
    expect(all).toBeGreaterThan(20);
    expect(hit / all).toBeGreaterThan(0.1);
    expect(hit / all).toBeLessThan(0.55);
    expect(STAGES.length).toBe(10);
  });
});
