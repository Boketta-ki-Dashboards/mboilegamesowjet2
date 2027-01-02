import { ID, MAP_IDS } from '../../src/levels/order';
import { beforeAll, describe, expect, it } from 'vitest';
import { entry, ALL_MAPS } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { DOWN, RISE, type Agent, type StateEvent } from '../../src/gameplay/bureau';
import type { Civilian } from '../../src/gameplay/civilians';
import { GameSession, NO_INPUT, type InputFrame, type SessionOpts } from '../../src/gameplay/session';
import { judge } from '../../src/story/ask';
import { arena, lookAt } from '../helpers/arena';
import { DT } from '../helpers/run';
import { Bot } from '../../src/gameplay/bot';

/** Leere Testwelt: Miliz fern, keine Regie von selbst. Personen werden einzeln hingestellt. */
const make = (o: SessionOpts = {}): GameSession & { ev: StateEvent[] } => {
  const s = arena({ seed: 3, difficulty: 'normal', ...o }) as GameSession & { ev: StateEvent[] };
  s.ev = [];
  s.bus.on('state', (e) => s.ev.push(e));
  s.civ.list = [];
  s.enemy.setStage = () => undefined;
  s.enemy.state = 'DORMANT';
  return s;
};
const tick = (
  s: GameSession,
  t: number,
  f: Partial<InputFrame> | (() => Partial<InputFrame>) = {},
  until: () => boolean = () => false,
): number => {
  let u = 0;
  for (; u < t && !until() && s.state === 'playing'; u += DT) s.tick(DT, { ...NO_INPUT, ...(typeof f === 'function' ? f() : f) });
  return u;
};
const kinds = (s: { ev: StateEvent[] }): string[] => s.ev.map((e) => e.k);
/** Ein Bewohner mit bestimmter Rolle an einem Ort, dem Spieler zugewandt */
const put = (s: GameSession, x: number, z: number, duty: 'informant' | 'citizen' | 'helpful', knows = false): Civilian => {
  const p = s.bureau.cast.take((q) => q.duty === duty)!,
    c = s.civ.agent({ ...p }, { x, y: 0, z });
  Object.assign(c, { role: 'resident', ctl: false, persona: p, yaw: Math.atan2(s.player.x - x, s.player.z - z), t: 600, pose: 'stand' });
  p.knows = knows;
  p.curious = false;
  return c;
};
const officer = (s: GameSession, d = 1.8): Agent => {
  const p = s.player,
    a = s.bureau.recruit({ x: p.x, y: 0, z: p.z - d }, 'approach', null);
  a.called = true;
  s.player.yaw = 0;
  return a;
};
const good = (s: GameSession): 1 | 2 | 3 | 4 =>
  (s.talk!.opts!.findIndex((o) => judge(o, s.bureau.claims, 100, true, s.bureau.scene) === 'good') + 1) as 1 | 2 | 3 | 4;
const answer = (s: GameSession, k: 1 | 2 | 3 | 4): void => {
  tick(s, 0.5);
  s.tick(DT, { ...NO_INPUT, answer: k });
};
const grabbed = (s: GameSession): Agent => {
  const a = officer(s, 1.2);
  s.bureau.seize(a);
  return a;
};

describe('Informanten', () => {
  it('melden nur, was sie gesehen haben, und nur den Ort dieses Augenblicks', () => {
    const s = make(),
      c = put(s, 6, 0, 'informant');
    // Hinter seinem Ruecken: nichts
    c.yaw = Math.PI / 2;
    expect(s.bureau.note('stun')).toBe(false);
    expect([s.bureau.susp.v, c.persona!.saw.length]).toEqual([0, 0]);
    c.yaw = -Math.PI / 2;
    expect(s.bureau.note('stun')).toBe(true);
    expect(s.bureau.susp.v).toBe(25);
    expect(c.persona!.saw[0].at).toMatchObject({ x: s.player.x, z: s.player.z });
    const was = { x: s.player.x, z: s.player.z };
    // Der Spieler ist laengst fort: gemeldet wird trotzdem der alte Ort
    s.player.place(-18, 0, -18, 0);
    c.persona!.last = c.persona!.saw[0].at;
    s.bureau.susp.set(45);
    s.bureau.recruit({ x: 14, y: 0, z: 4 }, 'post', null);
    s.bureau.hurry({ job: true });
    tick(s, 40, {}, () => kinds(s).includes('report'));
    expect(kinds(s)).toContain('report');
    expect(Math.hypot(s.bureau.known!.x - was.x, s.bureau.known!.z - was.z)).toBeLessThan(0.5);
    expect(s.bureau.tally.reports).toBe(1);
  });
  it('gewoehnliche Buerger geben nichts weiter', () => {
    const s = make();
    put(s, 4, 0, 'citizen');
    expect(s.bureau.note('stun')).toBe(false);
    expect(s.bureau.susp.v).toBe(0);
  });
  it('gehen zur Telefonzelle, telefonieren sichtbar und melden erst danach', async () => {
    const L = buildLevel(await entry(1)!.load()),
      s = new GameSession(L, { seed: 5, difficulty: 'normal' }),
      ev: StateEvent[] = [],
      T = L.b.spots.find((q) => q.kind === 'phone')!;
    s.bus.on('state', (e) => ev.push(e));
    s.civ.list = [];
    s.enemy.setStage = () => undefined;
    const k = L.nav.nearest(T.x + 7, L.b.baseH(T.x + 7, T.z), T.z, 5);
    s.player.place(L.nav.x[k], L.nav.y[k], L.nav.z[k] + 5, 0);
    const c = put(s, L.nav.x[k], L.nav.z[k], 'informant');
    s.bureau.susp.set(45);
    c.persona!.saw.push({ deed: 'poster', at: { x: s.player.x, y: s.player.y, z: s.player.z, dx: 0, dz: 0, t: 0 } });
    c.persona!.eyed = 3;
    s.bureau.hurry({ job: true });
    s.bureau.agents.length = 0;
    let phoned = 0;
    tick(s, 60, {}, () => {
      if (c.act === 'phone') phoned += DT;
      return ev.some((e) => e.k === 'report');
    });
    expect(phoned).toBeGreaterThan(3);
    expect(Math.hypot(c.x - T.x, c.z - T.z)).toBeLessThan(2.7);
    expect(ev.findIndex((e) => e.k === 'phone')).toBeLessThan(ev.findIndex((e) => e.k === 'report'));
    s.dispose();
  });
});

describe('Personenkontrolle', () => {
  it('erfolgreich: zwei bis vier Fragen, Verdacht sinkt um 20, er geht', () => {
    const s = make(),
      a = officer(s);
    s.bureau.susp.set(50);
    tick(s, 4, {}, () => !!s.talk);
    let n = 0;
    while (s.bureau.control && n < 6) {
      tick(s, 4, {}, () => !!s.talk || !s.bureau.control);
      if (!s.talk) break;
      expect([s.talk.who, s.talk.opts!.length]).toEqual(['kgb', 4]);
      n++;
      answer(s, good(s));
    }
    expect(n).toBeGreaterThanOrEqual(2);
    expect(n).toBeLessThanOrEqual(4);
    expect(kinds(s)).toContain('passed');
    expect(s.bureau.tally.passed).toBe(1);
    expect(s.bureau.susp.v).toBeLessThanOrEqual(30);
    expect(a.st).toBe('leave');
    expect(s.bureau.pinned).toBe(false);
  });
  it('waehrend des Verhoers steht der Spieler still und die Miliz kann nicht zugreifen', () => {
    const s = make();
    officer(s);
    tick(s, 4, {}, () => !!s.talk);
    const x = s.player.x,
      z = s.player.z;
    Object.assign(s.enemy, { x: x + 1, y: 0, z, state: 'PATROL' });
    tick(s, 1.5, { mz: -1, sprint: true });
    expect(Math.hypot(s.player.x - x, s.player.z - z)).toBeLessThan(0.05);
    expect(s.state).toBe('playing');
    expect(s.enemy.grace).toBeGreaterThan(0);
  });
  it('zwei Widersprueche: gescheitert, er greift zu', () => {
    const s = make();
    officer(s);
    s.bureau.susp.set(50);
    for (let i = 0; i < 6 && !s.bureau.grab; i++) {
      tick(s, 4, {}, () => !!s.talk || !!s.bureau.grab);
      if (!s.talk) break;
      const O = s.talk.opts!,
        j = O.findIndex((o) => !o.leave && judge(o, s.bureau.claims, 100, true, s.bureau.scene) !== 'good');
      answer(s, (Math.max(0, j) + 1) as 1);
    }
    if (!s.bureau.grab) tick(s, 3, {}, () => !!s.bureau.grab);
    expect(kinds(s)).toContain('failed');
    expect(s.bureau.grab).not.toBeNull();
    expect(s.bureau.tally.failed).toBe(1);
  });
  it('Schweigen gilt als auffaellig, haengt aber nie', () => {
    const s = make();
    officer(s);
    const t = tick(s, 120, {}, () => kinds(s).some((k) => k === 'arrest'));
    expect(t).toBeLessThan(110);
    expect(s.bureau.control).toBeNull();
  });
  it('wegrennen nach dem Anruf: +25, er bleibt stehen und kennt den Spieler', () => {
    const s = make(),
      a = officer(s, 7);
    a.called = false;
    tick(s, 3, {}, () => a.called);
    s.player.yaw = Math.PI;
    tick(s, 3, { mz: -1, sprint: true });
    expect([a.st, a.p.knows]).toEqual(['stand', true]);
    expect(s.bureau.susp.log.map((l) => l.deed)).toContain('flee');
    const at = { x: a.c.x, z: a.c.z };
    tick(s, 6);
    expect(Math.hypot(a.c.x - at.x, a.c.z - at.z)).toBeLessThan(0.7);
  });
  it('beginnt nie, solange die Miliz jagt', () => {
    const s = make();
    Object.assign(s.enemy, { x: -14, y: 0, z: 0, state: 'CHASE' });
    officer(s);
    tick(s, 0.5);
    expect(s.bureau.control).toBeNull();
  });
});

describe('Griff und Befreiung', () => {
  it('vier Anschlaege je Sekunde befreien in 1,6 bis 2,2 s; der Beamte faellt, bleibt liegen, steht auf und verfolgt nicht', () => {
    const s = make(),
      a = grabbed(s);
    expect(s.bureau.grab!.g.dur).toBe(3.2);
    let i = 0;
    const t = tick(
      s,
      3,
      () => ({ mash: i++ % 15 === 0 }),
      () => !s.bureau.grab,
    );
    expect(t).toBeGreaterThan(1.6);
    expect(t).toBeLessThan(2.2);
    expect(kinds(s).filter((k) => k === 'tug').length).toBeGreaterThan(5);
    expect([a.st, a.p.knows, s.bureau.tally.freed]).toEqual(['down', true, 1]);
    expect(s.bureau.susp.log.at(-1)!.deed).toBe('breakout');
    // Sofort wieder beweglich
    const x = s.player.x,
      z = s.player.z,
      ax = a.c.x,
      az = a.c.z;
    s.player.yaw = Math.PI;
    tick(s, 1.5, { mz: -1, sprint: true });
    expect(Math.hypot(s.player.x - x, s.player.z - z)).toBeGreaterThan(2);
    expect(a.st).toBe('down');
    tick(s, DOWN + RISE);
    expect(a.st).toBe('stand');
    tick(s, 12);
    expect(Math.hypot(a.c.x - ax, a.c.z - az)).toBeLessThan(1);
  });
  it('Gedrueckthalten zaehlt einmal; mit der Barrierehilfe reicht es', () => {
    const s = make();
    grabbed(s);
    let first = true;
    tick(s, 1.5, () => {
      const f = { mash: first, mashing: true };
      first = false;
      return f;
    });
    expect(s.bureau.grab!.g.pulls).toBe(1);
    expect(s.bureau.grab!.g.fill).toBe(0);
    const q = make();
    grabbed(q);
    first = true;
    tick(q, 2.4, () => {
      const f = { mash: first, mashing: true, assist: true };
      first = false;
      return f;
    });
    expect(q.bureau.grab).toBeNull();
    expect(q.bureau.tally.freed).toBe(1);
  });
  it('misslingt es, haelt er laenger fest und ruft; danach eine letzte, schwerere Gelegenheit, dann Festnahme', () => {
    const s = make();
    grabbed(s);
    tick(s, 5, {}, () => kinds(s).includes('held'));
    expect(kinds(s)).toContain('held');
    expect(s.state).toBe('playing');
    tick(s, 3, {}, () => s.bureau.grab?.round === 2);
    expect(s.bureau.grab!.g.fill).toBe(0);
    tick(s, 4);
    expect(kinds(s)).toContain('arrest');
    expect(s.state).toBe('capture');
  });
  it('die letzte Gelegenheit kann noch gelingen', () => {
    const s = make();
    grabbed(s);
    tick(s, 8, {}, () => s.bureau.grab?.round === 2);
    let i = 0;
    tick(
      s,
      3,
      () => ({ mash: i++ % 10 === 0 }),
      () => !s.bureau.grab,
    );
    expect([s.state, s.bureau.tally.freed]).toEqual(['playing', 1]);
  });
});

describe('Wiedererkennung', () => {
  it('er ruft und zeigt, Miliz in Hoerweite erfaehrt den Ort, er selbst bleibt', () => {
    const s = make(),
      a = s.bureau.recruit({ x: 0, y: 0, z: -9 }, 'stand', null);
    a.p.knows = true;
    a.c.yaw = 0;
    Object.assign(s.enemy, { x: 18, y: 0, z: -14, state: 'PATROL', grace: 0 });
    const told: string[] = [];
    s.enemy.tell = ((k: string) => (told.push(k), true)) as typeof s.enemy.tell;
    tick(s, 2, {}, () => kinds(s).includes('known'));
    expect(kinds(s)).toContain('known');
    expect(a.c.act).toBe('cry');
    expect(told.length).toBeGreaterThan(0);
    expect(a.st).toBe('stand');
  });
  it('der Ersatzmantel verhindert das genau einmal', () => {
    const s = make(),
      a = s.bureau.recruit({ x: 0, y: 0, z: -9 }, 'stand', null);
    a.p.knows = true;
    a.c.yaw = 0;
    s.bureau.papers = ['coat'];
    tick(s, 3);
    expect(kinds(s)).not.toContain('known');
    expect(s.bureau.papers).toEqual([]);
    a.shout = 0;
    tick(s, 2);
    expect(kinds(s)).toContain('known');
  });
});

describe('Fahndung', () => {
  it('wer einen kennt, bleibt an seinem Ort und blockiert die uebrige Stadt nicht; nie mehr als drei zugleich', () => {
    const s = make(),
      a = grabbed(s);
    let i = 0;
    tick(
      s,
      3,
      () => ({ mash: i++ % 10 === 0 }),
      () => !s.bureau.grab,
    );
    tick(s, DOWN + RISE + 1);
    expect(a.st).toBe('stand');
    expect(s.bureau.room).toBe(s.bureau.susp.level >= 5);
    Object.assign(a.c, { x: s.player.x + 45, z: s.player.z });
    expect(s.bureau.room).toBe(true);
    for (let k = 0; k < 2; k++) s.bureau.recruit({ x: 10 + k * 3, y: 0, z: 10 }, 'post', null);
    expect(s.bureau.room).toBe(false);
  });
  it('ab Stufe 4 steht voraus an einer Engstelle ein Posten, nie im Blick aufgetaucht', async () => {
    const L = buildLevel(await entry(10)!.load());
    let got = 0;
    for (const seed of [100, 107, 114, 121]) {
      const s = new GameSession(L, { seed, difficulty: 'normal' }),
        bot = new Bot(s);
      s.enemy.setStage = () => undefined;
      while (s.time < 150 && s.state === 'playing') {
        s.bureau.susp.set(Math.max(66, s.bureau.susp.v));
        const n = s.bureau.agents.length;
        s.tick(DT, bot.step());
        const a = s.bureau.agents.at(-1);
        if (s.bureau.agents.length > n && a?.post && s.bureau.passages.some((w) => w.x === a.post!.x && w.z === a.post!.z)) {
          got++;
          expect(s.inView(a.c.x, a.c.y + 1.4, a.c.z)).toBe(false);
          expect(Math.hypot(a.c.x - s.player.x, a.c.z - s.player.z)).toBeGreaterThan(15);
        }
      }
      s.dispose();
    }
    expect(got).toBeGreaterThan(0);
  });
  it('einer Jagd entkommen und nicht mehr gesehen: Der Verdacht sinkt um zwoelf', () => {
    const s = make();
    s.bureau.susp.set(50);
    // Seit 0.16 kommen auch in ruhigen Sekunden Leute auf ihn zu; hier geht es nur um das Vergessen
    s.folk.update = () => {};
    Object.assign(s.enemy, { x: 26, y: 0, z: 26, state: 'CHASE' });
    s.tick(DT, NO_INPUT);
    s.enemy.state = 'DORMANT';
    tick(s, 16);
    expect(s.bureau.susp.log.map((l) => l.deed)).toEqual(['escaped']);
  });
});

describe('Im Weg stehen', () => {
  const blocked = (s: GameSession, duty: 'citizen' | 'informant' = 'citizen'): Civilian => {
    const c = put(s, 2, -4, duty);
    // Kein Durchkommen neben ihm: Die Stelle selbst gibt der Test vor
    s.bureau.blockWay(c, { x: 0, y: 0, z: -4, nx: 0, nz: 1 });
    tick(s, 2, {}, () => c.act === 'block');
    expect(c.act).toBe('block');
    return c;
  };
  it('er wird nicht durchlaufen; Leertaste schiebt ihn in 0,8 Sekunden zur Seite, langsam, und kostet Verdacht nur mit Zeugen', () => {
    const s = make(),
      c = blocked(s, 'informant');
    s.player.yaw = 0;
    tick(s, 3, { mz: -1 });
    expect(s.player.z).toBeGreaterThan(c.z + 0.5);
    const z = s.player.z,
      x = c.x;
    s.tick(DT, { ...NO_INPUT, mz: -1, mash: true });
    const t = tick(s, 2, { mz: -1 }, () => !s.bureau.shove);
    expect(t).toBeGreaterThan(0.6);
    expect(t).toBeLessThan(1);
    expect(Math.abs(c.x - x)).toBeGreaterThan(0.6);
    expect(z - s.player.z).toBeLessThan(1.6);
    expect(kinds(s)).toEqual(expect.arrayContaining(['block', 'shove', 'clear']));
    expect(s.bureau.susp.log.map((l) => l.deed)).toContain('shove');
    tick(s, 1.5, { mz: -1 });
    expect(s.player.z).toBeLessThan(-5);
    expect(s.bureau.tally.blocks).toBe(1);
  });
  it('mit E ansprechen: Eine gute Antwort macht den Weg frei', () => {
    const s = make(),
      c = blocked(s);
    s.player.yaw = 0;
    s.player.place(0, 0, -2.2, 0);
    lookAt(s, c.x, c.y + 1.35 * c.size, c.z);
    tick(s, 0.1);
    s.tick(DT, { ...NO_INPUT, interact: true });
    expect(s.talk).toMatchObject({ who: 'ask' });
    answer(s, good(s));
    expect(s.bureau.jobs.some((j) => j.k === 'block')).toBe(false);
    expect(kinds(s)).toContain('clear');
  });
  it('wer wartet, kommt auch durch: Nach spaetestens 20 Sekunden geht er von allein', () => {
    const s = make(),
      c = blocked(s);
    tick(s, 20);
    expect(c.act).not.toBe('block');
  });
});

describe('Mischa und Papiere', () => {
  it('Mischa steht einmal je Kapitel fuer den Spieler ein, nur wenn er danebensteht', () => {
    const s = make(),
      fail = (): void => {
        officer(s);
        for (let i = 0; i < 6 && (s.bureau.control || i === 0); i++) {
          tick(s, 5, {}, () => !!s.talk || !!s.bureau.grab);
          if (!s.talk) break;
          const O = s.talk.opts!,
            j = O.findIndex((o) => !o.leave && judge(o, s.bureau.claims, 100, true, s.bureau.scene) !== 'good');
          answer(s, (Math.max(0, j) + 1) as 1);
        }
        tick(s, 4, {}, () => !s.bureau.control);
      };
    Object.defineProperty(s.friend, 'following', { get: () => true });
    s.friend.x = s.player.x + 1.5;
    s.friend.z = s.player.z;
    s.friend.update = () => undefined as never;
    fail();
    expect(kinds(s)).toContain('alibi');
    expect(kinds(s)).toContain('passed');
    expect(s.bureau.grab).toBeNull();
    s.bureau.agents.splice(0).forEach((a) => s.civ.remove(a.c));
    tick(s, 8);
    fail();
    expect(kinds(s).filter((k) => k === 'alibi')).toHaveLength(1);
    expect(s.bureau.alibi).toBe(true);
  });
  it('das Empfehlungsschreiben beendet eine Kontrolle und ist danach weg', () => {
    const s = make();
    s.bureau.papers = ['letter'];
    officer(s);
    tick(s, 4, {}, () => !!s.talk);
    const i = s.talk!.opts!.findIndex((o) => o.show === 'letter');
    expect(i).toBeGreaterThanOrEqual(0);
    answer(s, (i + 1) as 1);
    tick(s, 3, {}, () => !s.bureau.control);
    expect(kinds(s)).toContain('passed');
    expect(s.bureau.papers).toEqual([]);
  });
});

describe('Staedte', () => {
  const L: Record<number, BuiltLevel> = {};
  beforeAll(async () => {
    for (const n of MAP_IDS) L[n] = buildLevel(await entry(n)!.load());
  }, 60000);
  // Prypjat ist geraeumt: dort gibt es keine Ermittler
  it.each(ALL_MAPS.map((q) => q.num).filter((n) => n !== ID.pripyat))(
    'Stadt %i: alle Posten stehen frei auf begehbarem Boden, Engstellen gibt es genug',
    (n) => {
      const s = new GameSession(L[n], { seed: 2 }),
        { nav: N, sealed, b } = L[n];
      expect(s.bureau.prof.posts.length).toBeGreaterThan(0);
      for (const q of s.bureau.prof.posts) {
        const y = q.y ?? b.baseH(q.x, q.z),
          k = N.nearest(q.x, y + 0.2, q.z, 2);
        expect([n, q.x, q.z, k >= 0 && !sealed[k]]).toEqual([n, q.x, q.z, true]);
        expect([n, q.x, q.z, Math.abs(N.y[k] - y) < 1]).toEqual([n, q.x, q.z, true]);
      }
      expect(s.bureau.passages.length).toBeGreaterThan(5);
      s.dispose();
    },
  );
});
