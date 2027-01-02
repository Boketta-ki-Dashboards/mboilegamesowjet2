import { beforeAll, describe, expect, it } from 'vitest';
import { rng } from '../../src/engine/math';
import { CALL } from '../../src/gameplay/calls';
import { cleanMore } from '../../src/gameplay/more';
import { GameSession, NO_INPUT, type InputFrame } from '../../src/gameplay/session';
import type { Tenant } from '../../src/gameplay/homes';
import { entry } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { ask, Claims, fair, judge, pick, STREETS, TALKS, topicOf, type Scene } from '../../src/story/ask';
import { TENANTS, type TenantKind } from '../../src/story/homes';
import { line } from '../../src/story/lines';
import { REACT17, STREET17 } from '../../src/story/street17';
import { BASE, OUTCOME, STAGES17 } from '../../src/story/tenants17';

const DT = 1 / 60,
  L: Record<number, BuiltLevel> = {};
const SCENE: Scene = {
  torch: true,
  ran: true,
  poster: false,
  file: [],
  papers: [],
  city: 1,
  known: [],
  chased: false,
  visited: true,
  misha: true,
  banged: true,
  late: true,
};
beforeAll(async () => {
  for (const n of [1, 4, 6]) L[n] = buildLevel(await entry(n)!.load());
}, 60_000);
const tick = (s: GameSession, sec: number, stop?: () => boolean, i: Partial<InputFrame> = {}): number => {
  let t = 0;
  for (; t < sec - 1e-6 && !stop?.(); t += DT) s.tick(DT, { ...NO_INPUT, ...i });
  return t;
};
const calm = (s: GameSession): GameSession => {
  for (const E of s.foes) E.standDown();
  s.ghost.update = () => {};
  s.spirits.update = () => {};
  s.spirits.summon = () => false;
  s.dread.begin = () => {};
  return s;
};

describe('Gespraeche auf der Strasse (0.17)', () => {
  it('Umfang: 60 Einstiege, 120 Antworten, 50 Nachfragen, 40 Reaktionen, jede Stadt mit eigener Frage', () => {
    const open = STREET17.filter((a) => !a.only),
      more = STREET17.filter((a) => a.only);
    expect(open.length).toBeGreaterThanOrEqual(60);
    expect(more.length).toBeGreaterThanOrEqual(50);
    expect(STREET17.reduce((n, a) => n + (a.o?.length ?? 0), 0)).toBeGreaterThanOrEqual(120 + 50 * 2);
    const R = Object.values(REACT17).flatMap((k) => [...k.m, ...k.f]);
    expect(R.length).toBeGreaterThanOrEqual(40);
    expect(new Set(R.map((id) => line(id).ru)).size).toBe(R.length);
    // Kein Satz doppelt, auch keine Antwort doppelt in derselben Frage
    expect(new Set(STREETS.map((a) => line(a.id).ru)).size).toBe(STREETS.length);
    const texts = STREET17.flatMap((a) => a.o!.map((o) => o.t.ru));
    expect(new Set(texts).size / texts.length).toBeGreaterThan(0.93);
    for (const a of STREET17) {
      const l = line(a.id);
      for (const q of ['ru', 'de', 'en'] as const) expect(l[q]?.length, a.id + q).toBeGreaterThan(3);
      expect(new Set(a.o!.map((o) => o.t.de)).size).toBe(3);
      for (const o of a.o!) {
        for (const q of ['ru', 'de', 'en'] as const) expect(o.t[q], a.id).toBeTruthy();
        if (o.then) expect(ask(o.then)?.only, o.then).toBe(true);
        if (o.re) expect(line(o.re), o.re).toBeDefined();
      }
    }
    for (const q of more)
      expect(
        open.some((a) => a.o!.some((o) => o.then === q.id)),
        q.id,
      ).toBe(true);
    for (let c = 1; c <= 18; c++)
      expect(open.filter((a) => a.topic === 'city' && a.when!({ ...SCENE, city: c })).length, 'Stadt ' + c).toBe(1);
  });
  it('fair: jede Frage hat eine stimmige Antwort, auch wenn vorher eine andere Geschichte erzaehlt wurde', () => {
    for (const a of STREET17) expect(fair(a, new Claims([]), { ...SCENE, papers: [] }), a.id).toBe(true);
    // Nachfragen passen zur Antwort, die zu ihnen gefuehrt hat
    for (const a of STREET17)
      for (const o of a.o!) {
        if (!o.then) continue;
        const C = new Claims([]);
        C.say(o, 7, false, 1);
        expect(
          ask(o.then)!.o!.some((q) => judge(q, C, 7, false, SCENE) === 'good'),
          `${a.id} -> ${o.then}`,
        ).toBe(true);
      }
  });
  it('Verlauf: die letzten zwoelf kommen nicht wieder, der Bus hoechstens einmal, nie zweimal dasselbe Thema', () => {
    for (let k = 1; k <= 40; k++) {
      const past: string[] = [],
        r = rng(k * 31);
      for (let i = 0; i < 26; i++) {
        const v = (['pendler', 'frau', 'informant', 'informantin'] as const)[Math.floor(r() * 4)],
          a = pick(STREETS, v, { ...SCENE, city: 1 + (k % 15) }, [], r, false, new Claims([]), undefined, past);
        if (!a) continue;
        expect(past.slice(-TALKS.last)).not.toContain(a.id);
        const q = topicOf(a.id);
        if (q) expect(past.slice(-TALKS.topics).map(topicOf)).not.toContain(q);
        past.push(a.id);
      }
      expect(past.length).toBeGreaterThan(14);
      expect(past.filter((id) => topicOf(id) === 'bus').length).toBeLessThanOrEqual(1);
    }
  });
  it('Rueckfragen nur mit Grund: wer nichts gehoert hat, fragt nicht danach', () => {
    const R = STREET17.filter((a) => a.topic === 'recall' && !a.only);
    expect(R.length).toBeGreaterThanOrEqual(3);
    for (const a of R) {
      expect(a.when!({ ...SCENE, known: [] })).toBe(false);
      expect(['home:here', 'reason:friend', 'goal:friend', 'reason:shift'].some((k) => a.when!({ ...SCENE, known: [k] }))).toBe(true);
    }
  });
  it('wer daneben steht und hinsehen kann, hoert mit; wer hinter der Wand steht, nicht', () => {
    const s = calm(new GameSession(L[1], { seed: 3 })),
      B = s.bureau as unknown as { overheard(c: unknown, o: unknown): void },
      P = (tick(s, 1), s.civ.list.find((k) => k.persona)!);
    s.civ.list.splice(0, 99, P);
    while (s.civ.list.length < 3) s.civ.list.push({ ...P, persona: { ...P.persona!, id: 900 + s.civ.list.length } });
    const [a, b, c] = s.civ.list;
    Object.assign(a, { x: 0, z: 0, y: s.level.b.baseH(0, 0) });
    Object.assign(b, { x: a.x + 3, z: a.z, y: a.y });
    Object.assign(c, { x: a.x + 40, z: a.z, y: a.y });
    const free = s.level.b.col.los(a.x, a.y + 1.5, a.z, b.x, b.y + 1.5, b.z);
    B.overheard(a, { t: { de: 'x', en: 'x', ru: 'x' }, say: { reason: 'friend' } });
    expect(s.bureau.sceneOf(b.persona!.id).known.includes('reason:friend')).toBe(free);
    expect(s.bureau.sceneOf(c.persona!.id).known).toEqual([]);
  });
});

describe('Bewohner (0.17)', () => {
  const home = (s: GameSession, kind: TenantKind, phone = true): Tenant => {
    const T = s.homes.folk.find((q) => !phone || s.homes.calls.of(q.home) >= 0)!;
    Object.assign(T, { kind, mood: 0, asked: false, trust: 0, steps: 0, said: [], fate: '' });
    s.homes.folk.splice(0, s.homes.folk.length, T);
    (s.homes as unknown as { appear(t: Tenant): void }).appear(T);
    const c = T.c!,
      N = s.level.nav;
    // Der Spieler steht in Sicht, aber nicht im Weg
    let k = -1,
      bd = 9;
    for (let i = 0; i < N.size; i++) {
      const d = Math.hypot(N.x[i] - c.x, N.z[i] - c.z);
      if (N.zone[i] === T.home.zone && d > 1.3 && d < bd && s.level.b.col.los(N.x[i], T.home.y + 1.6, N.z[i], c.x, c.y + 1.25, c.z))
        [bd, k] = [d, i];
    }
    s.player.place(N.x[k], T.home.y, N.z[k], Math.atan2(-(c.x - N.x[k]), -(c.z - N.z[k])));
    s.player.zone = T.home.zone;
    return T;
  };
  it('zehn Wesen mit eigenem Verhalten, zwei bis vier Gespraechsstufen', () => {
    const K = Object.keys(TENANTS).length ? (Object.keys(BASE) as TenantKind[]) : [];
    expect(K.length).toBeGreaterThanOrEqual(8);
    expect(new Set(K.map((k) => JSON.stringify(OUTCOME[k]))).size).toBe(K.length);
    expect(STAGES17.door.o.map((o) => o.t.ru)).toEqual([
      'Я ищу одного человека.',
      'Простите, ошибся квартирой.',
      'Прячусь от милиции.',
      'Мне срочно нужна помощь.',
    ]);
    const steps = new Set<number>(),
      fates: Partial<Record<TenantKind, Set<string>>> = {};
    for (const k of K)
      for (let i = 0; i < 14; i++) {
        const s = calm(new GameSession(L[1], { seed: 1 + i })),
          T = home(s, k),
          r = rng(i * 17 + k.length);
        for (let n = 0; n < 6 && !T.fate; n++) {
          tick(s, 6, () => !!s.talk || !!T.fate);
          tick(s, 0.3);
          if (s.talk) s.tick(DT, { ...NO_INPUT, answer: (1 + Math.floor(r() * s.talk.opts!.length)) as 1 });
          tick(s, 0.1);
        }
        tick(s, 1.5);
        expect(T.fate, k).not.toBe('');
        steps.add(T.steps);
        (fates[k] ??= new Set()).add(T.fate);
      }
    for (const n of [1, 2, 3]) expect(steps.has(n)).toBe(true);
    expect(Math.max(...steps)).toBeLessThanOrEqual(4);
    // Ueberzeugte Anhaenger helfen nie, Gleichgueltige rufen nie an
    for (const f of ['hide', 'gift', 'tea', 'warn', 'open', 'exit']) expect(fates.loyal!.has(f)).toBe(false);
    expect(fates.idle!.has('call') || fates.idle!.has('shout')).toBe(false);
    expect(fates.babuschka!.size + fates.helper!.size).toBeGreaterThan(5);
  }, 60_000);
  it('Telefon: hinsehen, hingehen, abheben, waehlen, sprechen; erst danach weiss es die Miliz', () => {
    const s = calm(new GameSession(L[1], { seed: 2 })),
      T = home(s, 'pensioner'),
      seen: string[] = [];
    let called = 0;
    s.bus.on('witness', () => called++);
    T.asked = true;
    (s.homes as unknown as { phone(t: Tenant): void }).phone(T);
    let t = 0;
    for (; t < 25 && T.calling; t += DT) {
      if (seen[seen.length - 1] !== T.calling.st) seen.push(T.calling.st);
      expect(called).toBe(0);
      s.tick(DT, NO_INPUT);
    }
    expect(seen).toEqual(['eye', 'go', 'lift', 'dial', 'speak']);
    expect(t).toBeGreaterThan(CALL.eye + CALL.lift + CALL.dial + CALL.speak);
    expect(called).toBe(1);
    // Was gemeldet ist, bleibt gemeldet
    const n = s.bureau.tally.reports;
    (s.homes as unknown as { smashed(i: number): void }).smashed(s.homes.calls.of(T.home));
    expect(s.bureau.tally.reports).toBe(n);
  });
  it('das Telefon laesst sich in jeder Phase zerstoeren; dann kommt die Meldung nicht durch', () => {
    for (const at of ['eye', 'go', 'lift', 'dial', 'speak'] as const) {
      const s = calm(new GameSession(L[1], { seed: 2 })),
        T = home(s, 'babuschka');
      let called = 0,
        noise = 0;
      s.bus.on('witness', () => called++);
      const id = s.homes.calls.of(T.home);
      T.asked = true;
      (s.homes as unknown as { phone(t: Tenant): void }).phone(T);
      tick(s, 20, () => T.calling?.st === at);
      expect(T.calling?.st).toBe(at);
      const old = s.clatter.bind(s);
      s.clatter = (x, y, z, r) => {
        noise = Math.max(noise, r);
        old(x, y, z, r);
      };
      const q = s.homes.calls.front(id, 0.9);
      s.player.place(q.x, T.home.y, q.z, Math.atan2(Math.sin(s.homes.calls.phones[id].yaw), Math.cos(s.homes.calls.phones[id].yaw)));
      s.player.zone = T.home.zone;
      s.homes.smash(id);
      // Loslassen bricht ab
      tick(s, 0.3, undefined, { holding: true });
      s.tick(DT, { ...NO_INPUT, holding: false });
      expect(s.homes.job).toBeNull();
      expect(s.homes.calls.broken.has(id)).toBe(false);
      s.homes.smash(id);
      tick(s, CALL.rip + 0.2, undefined, { holding: true });
      expect(s.homes.calls.broken.has(id)).toBe(true);
      expect(T.calling).toBeNull();
      expect(T.trust).toBeLessThan(0);
      tick(s, 12);
      expect([at, called]).toEqual([at, 0]);
      expect(s.homes.pack().phones).toContain(id);
      const t = new GameSession(L[1], { seed: 2, more: cleanMore({ homes: s.homes.pack() }) });
      expect(t.homes.calls.broken.has(id)).toBe(true);
    }
  }, 60_000);
  it('von jedem Sitzplatz jeder Wohnung fuehrt ein Weg zum Apparat', () => {
    for (const n of [1, 4, 6]) {
      const s = new GameSession(L[n], { seed: 1 });
      s.homes.folk.length = 0;
      for (const h of s.homes.list)
        for (const q of h.seats) {
          const k = s.homes.calls.of(h);
          if (k < 0) continue;
          const c = s.civ.tenant('man', q, 99),
            C = s.homes.calls.begin(k);
          let e = '';
          for (let t = 0; t < 60 && !['lift', 'lost', 'cut'].includes(e); t += DT) e = s.homes.calls.step(C, c, DT);
          expect([n, h.no, q.room, e]).toEqual([n, h.no, q.room, 'lift']);
          s.civ.remove(c);
        }
    }
  }, 60_000);
  it('ohne eigenes Telefon geht ein Rentner zum Nachbarn oder ruft laut; unbemerkt zerstoert meldet niemand etwas', () => {
    const s = calm(new GameSession(L[1], { seed: 2 })),
      T = home(s, 'pensioner'),
      id = s.homes.calls.of(T.home);
    T.asked = true;
    (s.homes as unknown as { smashed(i: number): void }).smashed(id);
    expect(T.mood).toBe(2);
    tick(s, 2.5);
    expect(T.calling ? T.calling.phone !== id : T.fate === 'shout').toBe(true);
    // Leere Wohnung: laut, aber ohne Zeugen
    const u = calm(new GameSession(L[1], { seed: 2 }));
    u.homes.folk.length = 0;
    const v = u.bureau.susp.v;
    (u.homes as unknown as { smashed(i: number): void }).smashed(id);
    tick(u, 10);
    expect(u.bureau.tally.reports).toBe(0);
    expect(u.bureau.susp.v).toBeLessThanOrEqual(v);
  });
  it('er erinnert sich: nach einem Diebstahl ruft er beim Wiedersehen sofort an, nach Hilfe laesst er ihn ein', () => {
    for (const [trust, want] of [
      [-5, 3],
      [5, 4],
    ] as const) {
      const s = calm(new GameSession(L[1], { seed: 2 })),
        T = home(s, 'worker');
      Object.assign(T, { asked: true, trust, away: true, mood: 1 });
      tick(s, 1);
      expect(T.mood).toBe(want);
    }
  });
});

describe('Schwarzer Wolga (0.17)', () => {
  /** Stellt Wagen und Spieler auf freie Flaeche */
  const scene = (mode: 'watch' | 'wait'): { s: GameSession; C: GameSession['surveil']['car'] } => {
    for (let seed = 1; seed < 30; seed++) {
      const s = calm(new GameSession(L[1], { seed })),
        C = s.surveil.car;
      s.stage = 2;
      const W = (C as unknown as { lanes: { p: { x: number; z: number }[]; a: number; b: number }[] }).lanes[seed % 4],
        w = W.p[Math.floor((W.a + W.b) / 2)];
      s.player.place(w.x + 6, s.level.b.baseH(w.x + 6, w.z + 6), w.z + 6, 0);
      for (let k = 0; k < 10 && !C.active; k++) s.surveil.bring(mode);
      if (!C.active) continue;
      tick(s, 30, () => C.state === 'stand');
      if (C.state !== 'stand') continue;
      const q = C.pose();
      for (const [a, b] of [
        [9, 3],
        [12, -4],
        [7, 5],
        [10, 0],
      ]) {
        const x = q.x + Math.cos(q.h) * a + Math.sin(q.h) * b,
          z = q.z - Math.sin(q.h) * a + Math.cos(q.h) * b;
        s.player.place(x, s.level.b.baseH(x, z), z, 0);
        if (C.spies(s.player)) return { s, C };
      }
    }
    throw new Error('kein Wagen');
  };
  it('beobachtet wirklich: meldet nur Auffaelliges in seinem Blickfeld, hoechstens einmal je Halt, mit der letzten Stelle', () => {
    const { s, C } = scene('watch');
    let told = 0;
    const E = s.foes.find((e) => e.visible) ?? s.enemy;
    Object.defineProperty(E, 'visible', { value: true });
    const old = E.tell.bind(E);
    E.tell = ((k: 'radio', ...q: [number, number, number]) => {
      if (k === 'radio') told++;
      old(k, ...q);
    }) as typeof E.tell;
    const spy = s.surveil as unknown as { spying(dt: number): void };
    // Ruhig dastehen ist nicht verdaechtig
    for (let i = 0; i < 40; i++) spy.spying(0.2);
    expect(C.told).toBe(false);
    s.player.sprinting = true;
    for (let i = 0; i < 12; i++) spy.spying(0.2);
    expect(C.told).toBe(true);
    s.player.sprinting = false;
    tick(s, 3);
    expect(told).toBe(1);
    // Hinter dem Wagen sieht ihn niemand
    const q = C.pose();
    C.told = false;
    s.player.place(q.x - Math.cos(q.h) * 9, s.player.y, q.z + Math.sin(q.h) * 9, 0);
    s.player.sprinting = true;
    expect(C.spies(s.player)).toBe(false);
  });
  it('die harmlose Variante meldet nie', () => {
    const { s, C } = scene('wait');
    s.player.sprinting = true;
    for (let i = 0; i < 60; i++) (s.surveil as unknown as { spying(dt: number): void }).spying(0.2);
    expect(C.told).toBe(false);
    expect(s.bureau.agents.some((a) => a.visit)).toBe(false);
  });
  it('nach einem Anruf kommt er auf der Strasse zum gemeldeten Haus; der Ermittler sieht nach und faehrt wieder', () => {
    let ok = 0;
    for (const n of [1, 4, 6])
      for (let seed = 1; seed < 5; seed++) {
        const s = calm(new GameSession(L[n], { seed })),
          h = s.homes.list[0],
          C = s.surveil.car;
        s.player.place(h.in.x, h.y, h.in.z, 0);
        s.player.zone = h.zone;
        s.surveil.summon({ x: h.in.x, y: h.y, z: h.in.z });
        tick(s, 40, () => C.active);
        if (!C.active) continue;
        let x = C.pose().x,
          z = C.pose().z,
          leap = 0;
        const T = tick(s, 70, () => {
          const q = C.pose();
          leap = Math.max(leap, Math.hypot(q.x - x, q.z - z));
          [x, z] = [q.x, q.z];
          return s.bureau.agents.some((a) => a.visit);
        });
        expect(leap).toBeLessThan(0.6);
        expect(T).toBeGreaterThan(2);
        const A = s.bureau.agents.find((a) => a.visit);
        if (!A) continue;
        expect(A.visit).toBeDefined();
        const near = { d: 99 };
        tick(s, 130, () => {
          near.d = Math.min(near.d, Math.hypot(A.c.x - A.visit!.x, A.c.z - A.visit!.z));
          return A.st === 'leave';
        });
        expect(A.st).toBe('leave');
        if (near.d < 3) ok++;
      }
    expect(ok).toBeGreaterThanOrEqual(4);
  }, 60_000);
});
