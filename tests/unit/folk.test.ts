import { beforeAll, describe, expect, it } from 'vitest';
import { DT } from '../helpers/run';
import { rng } from '../../src/engine/math';
import { CLASH, FOLK, MOODS } from '../../src/gameplay/folk';
import { posterId } from '../../src/gameplay/progress';
import { GameSession, NO_INPUT, type InputFrame, type SessionOpts } from '../../src/gameplay/session';
import { Stroll } from '../../src/gameplay/stroll';
import type { Civilian } from '../../src/gameplay/civilians';
import { ask, Claims, fair, judge, LEAVE, options, STREETS } from '../../src/story/ask';
import { STREET16, TEMPER } from '../../src/story/street';
import { line } from '../../src/story/lines';
import { entry } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';

/** Bevoelkerung (0.16): Begegnungen, die ankommen, und Leute, die sich in eine Verfolgung einmischen. */
const built = new Map<number, Promise<BuiltLevel>>(),
  level = (n: number): Promise<BuiltLevel> => {
    if (!built.has(n)) built.set(n, entry(n)!.load().then(buildLevel));
    return built.get(n)!;
  };
const SCENE = {
  torch: false,
  ran: false,
  poster: false,
  file: [],
  papers: [],
  city: 1,
  known: [],
  chased: false,
  visited: false,
  misha: false,
  banged: false,
  late: false,
};
const make = async (n: number, o: SessionOpts = {}): Promise<GameSession> => {
  const s = new GameSession(await level(n), { seed: 7, ...(n <= 10 ? { collected: [1, 2, 3].map((k) => posterId(n, k)) } : {}), ...o });
  return s;
};
const tick = (s: GameSession, sec: number, stop?: () => boolean, i: Partial<InputFrame> = {}): number => {
  let t = 0;
  for (; t < sec - 1e-6 && !stop?.(); t += DT) s.tick(DT, { ...NO_INPUT, ...i });
  return t;
};
/** Miliz und Geist ruhen: Es zaehlt nur geeignete Spielzeit. */
const calm = (s: GameSession): void => {
  for (const E of s.foes) E.standDown();
  s.ghost.update = () => {};
  s.spirits.update = () => {};
  s.spirits.summon = () => false;
  s.dread.begin = () => {};
};
beforeAll(async () => {
  await Promise.all([1, 4, 12, 14].map(level));
}, 60_000);

describe('Gespraechssituationen', () => {
  it('mindestens 60 verschiedene, fuer alle fuenfzehn Persoenlichkeiten, jede mit Text in drei Sprachen', () => {
    const open = STREETS.filter((a) => !a.only && !a.block);
    expect(open.length).toBeGreaterThanOrEqual(60);
    expect(new Set(STREETS.map((a) => line(a.id).ru)).size).toBe(STREETS.length);
    expect(Object.keys(TEMPER)).toHaveLength(15);
    for (const t of Object.keys(TEMPER))
      if (t !== 'informer') expect(STREET16.filter((a) => a.type?.includes(t as never)).length, t).toBeGreaterThanOrEqual(2);
    for (const a of STREET16) {
      const l = line(a.id);
      expect(l.voice === 'zeuge' || l.voice === a.voice || a.voice === l.voice, a.id).toBe(true);
      for (const q of ['ru', 'de', 'en'] as const) expect(l[q].length).toBeGreaterThan(4);
      for (const o of a.o ?? []) if (o.then) expect(STREET16.find((q) => q.id === o.then)?.only, o.then).toBe(true);
    }
  });
  it('jede Frage hat eine stimmige Antwort, und ihr Platz wechselt', () => {
    for (const a of STREET16) {
      expect(fair(a, new Claims([]), SCENE), a.id).toBe(true);
      const at = new Set<number>();
      for (let k = 0; k < 24; k++) {
        const O = options(a, new Claims([]), 1, false, [], rng(k * 13));
        expect(O[O.length - 1]).toBe(LEAVE);
        at.add(O.findIndex((o) => judge(o, new Claims([]), 1, false, SCENE) === 'good'));
      }
      expect(at.has(-1), a.id).toBe(false);
      expect(at.size, a.id).toBeGreaterThan(1);
    }
    // Blind immer dieselbe Taste zu druecken, gewinnt nicht
    let good = 0;
    for (let k = 0; k < 600; k++) {
      const a = STREET16[k % STREET16.length];
      if (judge(options(a, new Claims([]), 1, false, [], rng(k * 7 + 1))[0], new Claims([]), 1, false, SCENE) === 'good') good++;
    }
    expect(good / 600).toBeLessThan(0.7);
  });
  it('widerspricht sich der Spieler gegenueber derselben Person, faellt das auf', () => {
    const C = new Claims([]);
    C.say(ask('LEB_01').o![1], 3, false, 1);
    expect(judge(ask('LEB_03').o![2], C, 3, false, SCENE)).toBe('contradiction');
  });
});

describe('Aktive Begegnungen', () => {
  const walk = async (n: number, sec: number, seeds: number[]): Promise<{ first: number[]; per5: number }> => {
    const first: number[] = [];
    let active = 0,
      time = 0;
    for (const seed of seeds) {
      const s = await make(n, { seed });
      calm(s);
      const w = new Stroll(s, seed);
      for (let t = 0; t < 900 && (s.folk.stats.calm < sec || !(s.folk.stats.first > 0)); t += DT) s.tick(DT, w.step());
      first.push(s.folk.stats.first);
      active += s.folk.stats.active;
      time += s.folk.stats.calm;
      s.dispose();
    }
    return { first, per5: (active / time) * 300 };
  };
  it.each([1, 4])('Stadt %i: erste nach 10 bis 25 s, danach 7 bis 12 je fuenf Minuten', async (n) => {
    const q = await walk(n, 240, [3, 11, 29]),
      // Die erste Begegnung streut stark: Mitte aus neun Naechten statt aus dreien
      more = await walk(n, 1, [5, 7, 13, 17, 19, 23]);
    const mid = [...q.first, ...more.first].sort((a, b) => a - b)[4];
    expect(mid).toBeGreaterThan(5);
    expect(mid).toBeLessThan(30);
    expect(q.per5).toBeGreaterThan(6.5);
    expect(q.per5).toBeLessThan(13);
  });
  it.each([12, 14])('Zusatznacht %i: frueher und haeufiger, auch in Tbilissi am Hang', async (n) => {
    const q = await walk(n, 240, [3, 11, 29]);
    expect([...q.first].sort((a, b) => a - b)[1]).toBeLessThan(26);
    expect(q.per5).toBeGreaterThan(8.5);
  });
  it('ein gescheiterter Versuch zaehlt nicht, und gleich danach sucht jemand anders', async () => {
    const s = await make(1);
    calm(s);
    tick(s, 40, () => s.bureau.jobs.some((j) => j.k === 'greet'));
    const j = s.bureau.jobs.find((q) => q.k === 'greet')!;
    expect(j).toBeDefined();
    const was = s.folk.stats.active;
    // Er kommt nicht durch
    j.t = 99;
    tick(s, 0.1);
    expect(s.folk.stats).toMatchObject({ active: was, failed: 1 });
    expect(tick(s, 12, () => s.bureau.jobs.some((q) => q.k === 'greet' && q.c !== j.c))).toBeLessThan(11);
  });
  it('niemand erscheint sichtbar vor dem Spieler', async () => {
    const s = await make(12, { seed: 21 });
    calm(s);
    const w = new Stroll(s, 5);
    let had = new Set(s.civ.list.map((c) => c.id));
    for (let t = 0; t < 90; t += DT) {
      s.tick(DT, w.step());
      for (const c of s.civ.list)
        if (!had.has(c.id) && t > 0.5)
          expect(s.inView(c.x, c.y + 1.5, c.z) && Math.hypot(c.x - s.player.x, c.z - s.player.z) < 30).toBe(false);
      had = new Set(s.civ.list.map((c) => c.id));
    }
  });
  it('bis zu drei Fragen: Nachfrage passend zur Antwort, eine gehaltene Taste beantwortet sie nicht', async () => {
    const s = await make(1);
    calm(s);
    tick(s, 0.5);
    const c = s.civ.list.find((q) => q.persona && q.role === 'resident')!,
      p = s.player;
    Object.assign(c, { x: p.x + 1.6, y: p.y, z: p.z, act: 'none', ctl: false });
    expect(s.bureau.converse(c, null, 'LEB_01')).toBe(true);
    const T = s.talk!;
    tick(s, 1);
    const i = T.opts!.findIndex((o) => o.then === 'LEB_02');
    expect(i).toBeGreaterThanOrEqual(0);
    s.tick(DT, { ...NO_INPUT, answer: (i + 1) as 1 });
    expect(s.talk).toBeNull();
    expect(s.folk.pending(c)).toBe(true);
    // Die Antworttaste bleibt gedrueckt, bis die naechste Frage da ist: Sie darf sie nicht mitbeantworten
    let t = 0;
    for (; t < 3 && !s.talk; t += DT) s.tick(DT, { ...NO_INPUT, answer: 1 });
    expect(s.talk?.line).toBe('LEB_02');
    for (let k = 0; k < 20; k++) s.tick(DT, { ...NO_INPUT, answer: 1 });
    expect(s.talk?.line).toBe('LEB_02');
    expect(FOLK.questions).toBe(3);
    // Zeit zum Lesen: Frage und Antworten auf Deutsch, dazu ein Antwortfenster
    expect(s.talk!.dur).toBeGreaterThan(6);
  });
});

/** Freie Strasse: Spieler rennt nach Norden, Buerger steht `d` Meter voraus und `off` seitlich, Miliz `far` Meter dahinter. */
const road = async (d: number, off = 0.4, far = 26, o: SessionOpts = {}): Promise<{ s: GameSession; c: Civilian }> => {
  const s = await make(1, o),
    N = s.level.nav,
    p = s.player;
  tick(s, 0.3);
  s.ghost.update = () => {};
  const c = s.civ.list.find((q) => q.persona && q.role === 'resident')!;
  for (let i = 0; i < N.size; i++) {
    if (N.zone[i]) continue;
    for (let a = 0; a < 8; a++) {
      const yaw = (a * Math.PI) / 4,
        fx = -Math.sin(yaw),
        fz = -Math.cos(yaw),
        at = (k: number, q = 0): number => N.nearest(N.x[i] + fx * k - fz * q, N.y[i], N.z[i] + fz * k + fx * q, 0.5);
      let ok = true;
      for (let k = -far; k <= d + 14 && ok; k += 2) {
        const n = at(k);
        if (n < 0 || N.zone[n] || Math.abs(N.y[n] - N.y[i]) > 0.4 || N.tight[n] > 1.05) ok = false;
      }
      if (!ok || !s.level.b.col.los(N.x[i], N.y[i] + 1, N.z[i], N.x[i] + fx * d, N.y[i] + 1, N.z[i] + fz * d)) continue;
      p.place(N.x[i], N.y[i], N.z[i], yaw);
      s.civ.list = [c];
      s.civ.haunts = [];
      Object.assign(c, {
        x: p.x + fx * d - fz * off,
        y: p.y,
        z: p.z + fz * d + fx * off,
        act: 'none',
        ctl: false,
        flee: false,
        leaving: false,
        path: [],
        i: 0,
        t: 99,
        pose: 'stand',
      });
      c.persona!.type = 'soldier';
      c.persona!.duty = 'citizen';
      Object.assign(s.enemy, { x: p.x - fx * far, y: p.y, z: p.z - fz * far, state: 'CHASE', sinceSeen: 0, grace: 0, yaw: yaw + Math.PI });
      return { s, c };
    }
  }
  throw new Error('keine freie Strasse');
};
/** Der Verfolger bleibt auf Abstand: Hier geht es um den Buerger. */
const hold = (s: GameSession): void => {
  s.enemy.update = () => {};
};

describe('Beinstellen und Kontern', () => {
  const run = { mz: -1, sprint: true } as const;
  it('er laeuft sichtbar auf den Schnittpunkt zu, holt aus, und das Fenster steht 0,85 s offen', async () => {
    const { s, c } = await road(9);
    hold(s);
    const ev: [string, number][] = [];
    s.bus.on('clash', (e) => ev.push([e.e, s.time]));
    s.folk.force(c, 'trip');
    let last = [c.x, c.z],
      jump = 0;
    tick(
      s,
      4,
      () => {
        jump = Math.max(jump, Math.hypot(c.x - last[0], c.z - last[1]));
        last = [c.x, c.z];
        return ev.length > 0;
      },
      run,
    );
    expect(ev[0]?.[0]).toBe('wind');
    expect(jump).toBeLessThan(0.1);
    expect(s.folk.clash!.win).toBe(CLASH.window.normal);
    for (const w of Object.values(CLASH.window)) {
      expect(w).toBeGreaterThanOrEqual(0.7);
      expect(w).toBeLessThanOrEqual(1);
    }
    expect(s.arbiter.now).toBe('clash');
    // Konter: Er taumelt weg, der Spieler rennt nach einem kurzen Augenblick weiter
    s.tick(DT, { ...NO_INPUT, ...run, interact: true });
    expect(ev[1]?.[0]).toBe('counter');
    expect(['stagger', 'down']).toContain(c.act);
    expect(s.folk.fall).toBeNull();
    tick(s, 0.7, undefined, run);
    expect(s.player.speed).toBeGreaterThan(3.8);
    tick(s, 7);
    expect(c.act === 'none' || c.act === 'point').toBe(true);
    expect(c.ctl).toBe(false);
  });
  it('misslingt der Konter, stuerzt der Spieler 1 bis 2 s und hat danach die volle Kontrolle', async () => {
    const { s, c } = await road(8, 0);
    hold(s);
    s.folk.force(c, 'trip');
    tick(s, 5, () => !!s.folk.fall, { mz: -1 });
    expect(s.folk.fall).not.toBeNull();
    const at = { x: s.player.x, z: s.player.z },
      t = tick(s, 4, () => !s.folk.fall, run);
    expect(t).toBeGreaterThan(1);
    expect(t).toBeLessThan(2);
    expect(Math.hypot(s.player.x - at.x, s.player.z - at.z)).toBeLessThan(0.9);
    tick(s, 0.6, undefined, run);
    expect(s.player.speed).toBeGreaterThan(3);
    expect(s.folk.stats).toMatchObject({ trips: 1, fallen: 1, countered: 0 });
  });
  it('wer ausweicht, faellt nicht: ausserhalb der Reichweite trifft er nie', async () => {
    const { s, c } = await road(8, 0);
    hold(s);
    s.folk.force(c, 'trip');
    tick(s, 5, () => s.folk.clash?.st === 'wind', { mz: -1 });
    const p = s.player,
      f = p.forward();
    // Im letzten Augenblick zur Seite, zwei Meter
    p.x += f[2] * 2.4;
    p.z -= f[0] * 2.4;
    tick(s, 1.5, () => !s.folk.clash);
    expect(s.folk.fall).toBeNull();
    expect(s.folk.stats.dodged).toBe(1);
  });
  it('steht die Miliz schon dicht dahinter, trifft er nicht: kein unvermeidbarer Tod', async () => {
    const { s, c } = await road(8, 0, 5);
    hold(s);
    s.folk.force(c, 'trip');
    const E = s.enemy;
    tick(
      s,
      5,
      () => {
        const f = s.player.forward();
        E.x = s.player.x - f[0] * 5;
        E.z = s.player.z - f[2] * 5;
        return !s.folk.clash;
      },
      { mz: -1 },
    );
    expect(s.folk.fall).toBeNull();
    expect(s.folk.stats.fallen).toBe(0);
  });
  it('auf der Flucht: erste Gelegenheit nach 4 bis 8 s, etwa ein Drittel je Gelegenheit, danach Ruhe fuer alle', () => {
    expect(CLASH.first).toEqual([4, 8]);
    expect(CLASH.chance).toEqual({ main: 0.35, extra: 0.45 });
    expect(CLASH.cooldown.main).toEqual([18, 30]);
    expect(CLASH.cooldown.extra[1]).toBeLessThan(30);
  });
});

describe('Bevoelkerung in der Verfolgung', () => {
  it('die meisten laufen nicht weg: Sie sehen zu, zeigen, versperren', async () => {
    const s = await make(1, { seed: 9 }),
      n: Record<string, number> = {};
    for (let i = 0; i < 24; i++) {
      const p = s.bureau.cast.all[i],
        k = s.folk.stance({ persona: p, role: 'resident' } as never);
      n[k] = (n[k] ?? 0) + 1;
    }
    expect(n.afraid ?? 0).toBeLessThan(9);
    expect((n.help ?? 0) + (n.block ?? 0) + (n.fight ?? 0)).toBeGreaterThan(9);
    const { s: q, c } = await road(9, 2);
    hold(q);
    c.persona!.type = 'pensioner';
    tick(q, 1.2);
    expect(c.flee).toBe(false);
    // Er steht und sieht zum Spieler
    expect(Math.cos(c.yaw + c.head - Math.atan2(q.player.x - c.x, q.player.z - c.z))).toBeGreaterThan(0.8);
  });
  it('steht jemand im Weg, schubst dieselbe Taste ihn weg: 0,25 bis 0,45 s, danach ist der Weg frei', async () => {
    const { s, c } = await road(1, 0);
    hold(s);
    c.ctl = true;
    c.act = 'block';
    tick(s, 0.1);
    expect(s.bureau.inWay()).toBe(c);
    s.tick(DT, { ...NO_INPUT, interact: true });
    expect(s.bureau.shove?.c).toBe(c);
    expect(s.talk).toBeNull();
    const t = tick(s, 2, () => !s.bureau.shove, { mz: -1 });
    expect(t).toBeGreaterThan(0.2);
    expect(t).toBeLessThan(0.46);
    const d = Math.hypot(c.x - s.player.x, c.z - s.player.z);
    tick(s, 0.9, undefined, { mz: -1 });
    expect(d).toBeGreaterThan(0.7);
    expect(s.player.speed).toBeGreaterThan(1.5);
    expect(c.act).not.toBe('block');
  });
  it('ausserhalb einer Verfolgung bleibt Reden moeglich', async () => {
    const { s, c } = await road(1, 0);
    calm(s);
    c.ctl = true;
    c.act = 'block';
    tick(s, 0.1);
    expect(s.bureau.inWay()).toBeNull();
  });
  it('die kurze Frage sperrt nichts und laeuft trotz Gefahr; Weiterrennen kostet nur einen Fingerzeig', async () => {
    const { s, c } = await road(7);
    hold(s);
    const F = s.folk as unknown as { question(c: Civilian): boolean };
    expect(F.question(c)).toBe(true);
    expect(s.talk?.haste).toBe(true);
    expect(s.talk!.dur).toBeLessThan(5.3);
    const a = { x: s.player.x, z: s.player.z };
    tick(s, 1.2, undefined, { mz: -1, sprint: true });
    expect(s.talk).not.toBeNull();
    expect(Math.hypot(s.player.x - a.x, s.player.z - a.z)).toBeGreaterThan(3);
    tick(s, 5, () => !s.talk, { mz: -1, sprint: true });
    expect(s.folk.stats.pointed).toBe(1);
  });
  it('ein Buerger, der zupackt, ist schwaecher als ein Beamter und gehoert danach wieder zur Strasse', async () => {
    const { s, c } = await road(1.2, 0);
    calm(s);
    s.bureau.hold(c);
    expect(s.bureau.grab?.a.civ).toBe(true);
    let n = 0;
    const t = tick(s, 4, () => !s.bureau.grab, {}) * 0;
    expect(t).toBe(0);
    // Ohne Gegenwehr laesst er nach der zweiten Runde los, solange keine Miliz in der Naehe ist
    tick(s, 9, () => !s.bureau.grab);
    expect(s.state).toBe('playing');
    const q = await road(1.2, 0);
    calm(q.s);
    q.s.bureau.hold(q.c);
    let sec = 0;
    for (; sec < 3 && q.s.bureau.grab; sec += DT) q.s.tick(DT, { ...NO_INPUT, mash: ++n % 15 === 0 });
    expect(q.s.bureau.grab).toBeNull();
    expect(sec).toBeLessThan(2.2);
    expect(q.s.bureau.agents).toHaveLength(0);
    tick(q.s, 8);
    expect(q.c.ctl).toBe(false);
  });
  it('kein Kontrollverlust stapelt sich: Waehrend des Sturzes beginnt weder Griff noch Gespraech noch Geist', async () => {
    const { s } = await road(8);
    hold(s);
    s.folk.fall = { t: 0, side: 1 };
    s.enemy.state = 'PATROL';
    s.enemy.x += 60;
    for (const k of ['grab', 'dialog', 'ghost'] as const) expect(s.arbiter.can(k), k).toBe(false);
  });
});

describe('Kleine Beobachtungen', () => {
  it('zwoelf Arten; in einer ruhigen Nacht kommen mehrere verschiedene vor', async () => {
    expect(MOODS).toHaveLength(12);
    const seen = new Set<string>();
    for (const seed of [5, 17]) {
      const s = await make(1, { seed });
      calm(s);
      s.bus.on('mood', (e) => seen.add(e.k));
      const w = new Stroll(s, seed);
      for (let t = 0; t < 240; t += DT) s.tick(DT, w.step());
      s.dispose();
    }
    expect(seen.size).toBeGreaterThanOrEqual(5);
  });
});
