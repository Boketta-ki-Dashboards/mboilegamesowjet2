import { describe, expect, it } from 'vitest';
import { rng } from '../../src/engine/math';
import { Cast, CAST, isState } from '../../src/gameplay/cast';
import { Suspicion } from '../../src/gameplay/suspicion';
import { ask, CHECK, Claims, judge, options, pick, POOL, STREET, type Opt, type Scene, type Slot } from '../../src/story/ask';
import { line, LINES } from '../../src/story/lines';

const S: Scene = {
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

describe('Verdacht', () => {
  it('Grundwerte des Auftrags, Grenzen 0 bis 100 und fuenf Stufen', () => {
    const s = new Suspicion('normal');
    for (const [d, v] of [
      ['odd', 10],
      ['contradiction', 30],
      ['abrupt', 35],
      ['flee', 60],
      ['shove', 75],
      ['credible', 65],
      ['passed', 45],
      ['restricted', 60],
      ['stun', 85],
      ['breakout', 100],
      ['poster', 100],
    ] as const) {
      s.add(d, 0);
      expect([d, s.v]).toEqual([d, v]);
    }
    expect(s.max).toBe(100);
    const lv = [0, 19, 20, 39, 40, 59, 60, 79, 80, 100].map((v) => {
      s.set(v);
      return s.level;
    });
    expect(lv).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
    s.set(0);
    s.add('credible', 0);
    expect(s.v).toBe(0);
  });
  it('sinkt in der Menge und hinter der Zeitung schnell, unbeobachtet langsam, waehrend einer Jagd gar nicht', () => {
    const run = (o: Partial<Parameters<Suspicion['calm']>[1]>, sec = 30): number => {
      const s = new Suspicion('normal');
      s.set(80);
      for (let t = 0; t < sec; t += 0.1) s.calm(0.1, { watched: false, crowd: false, paper: false, hunted: false, loud: false, ...o });
      return 80 - s.v;
    };
    expect(run({ hunted: true })).toBe(0);
    expect(run({ watched: true })).toBe(0);
    expect(run({})).toBeGreaterThan(4);
    expect(run({ crowd: true })).toBeGreaterThan(run({}) * 3);
    expect(run({ paper: true })).toBeGreaterThan(run({ crowd: true }));
  });
});

describe('Besetzung', () => {
  it('Informanten: Standard 15 bis 25 Prozent, Erkundung weniger, Albtraum mehr; jede Nacht anders, gleicher Startwert gleich', () => {
    const share = (d: 'easy' | 'normal' | 'hard', dense: number): number[] =>
      Array.from({ length: 120 }, (_, i) => new Cast(i * 37 + 1, d, dense).all.filter((p) => p.duty === 'informant').length / CAST);
    for (const dense of [0, 0.5, 1]) {
      for (const v of share('normal', dense)) {
        expect(v).toBeGreaterThanOrEqual(0.145);
        expect(v).toBeLessThanOrEqual(0.255);
      }
      expect(Math.max(...share('easy', dense))).toBeLessThan(0.13);
      expect(Math.min(...share('hard', dense))).toBeGreaterThan(0.25);
    }
    const a = new Cast(5, 'normal').all.map((p) => p.duty),
      b = new Cast(5, 'normal').all.map((p) => p.duty),
      c = new Cast(6, 'normal').all.map((p) => p.duty);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });
  it('von aussen ist die Rolle nicht ablesbar: gleiche Gestalten, Stimmen, Taschen und Neugier in beiden Gruppen', () => {
    const G = { state: [] as string[], folk: [] as string[] };
    for (let i = 0; i < 300; i++)
      for (const p of new Cast(i, 'normal').all) G[isState(p.duty) ? 'state' : 'folk'].push(...[p.kind, p.voice, p.prop, 'c' + +p.curious]);
    const f = (L: string[], k: string): number => L.filter((q) => q === k).length / (L.length / 4);
    for (const k of new Set([...G.state, ...G.folk])) expect(Math.abs(f(G.state, k) - f(G.folk, k))).toBeLessThan(0.06);
  });
  it('niemand steht doppelt auf der Strasse; wer geht, kann wiederkommen und behaelt sein Gedaechtnis', () => {
    const c = new Cast(9, 'normal'),
      P = Array.from({ length: CAST }, () => c.take()!);
    expect(new Set(P.map((p) => p.id)).size).toBe(CAST);
    expect(c.take()).toBeNull();
    P[3].knows = true;
    c.free(P[3]);
    expect(c.take()).toBe(P[3]);
    expect(P[3].knows).toBe(true);
  });
});

describe('Gespraeche und Aussagengedaechtnis', () => {
  it('mindestens dreissig neue Situationen, jede mit Aufnahmezeile in drei Sprachen und vier Antworten', () => {
    expect(STREET.length).toBeGreaterThanOrEqual(30);
    expect(LINES.filter((l) => /^(INF|INW|BUE|FRA|KGB|KMI)_/.test(l.id)).length).toBeGreaterThanOrEqual(60);
    for (const a of [...STREET, ...CHECK]) {
      const l = line(a.id);
      expect([a.id, l.voice]).toEqual([a.id, a.voice]);
      const O = options(a, new Claims(), 1, a.voice === 'kgb', [], rng(3));
      expect(O).toHaveLength(4);
      expect(new Set(O.map((o) => o.t.de)).size).toBe(4);
      for (const o of O) for (const k of ['de', 'en', 'ru'] as const) expect(o.t[k].length).toBeGreaterThan(1);
    }
  });
  it('keine Taste ist immer richtig: auf jedem der drei Plaetze steht mal eine falsche Antwort', () => {
    for (const a of [...STREET, ...CHECK]) {
      const wrong = [0, 0, 0],
        right = [0, 0, 0];
      for (let i = 0; i < 90; i++) {
        const C = new Claims(),
          off = a.voice === 'kgb',
          r = rng(i * 7 + 1);
        // Der Spieler hat zum selben Thema schon etwas erzaehlt
        if (a.slot) C.say({ t: POOL.job.none, say: { [a.slot]: Object.keys(POOL[a.slot])[i % 3] } }, 1, off, 0);
        options(a, C, 1, off, [], r)
          .slice(0, 3)
          .forEach((o, k) => (judge(o, C, 1, off, { ...S, torch: true, ran: true, poster: true }) === 'good' ? right : wrong)[k]++);
      }
      for (const k of [0, 1, 2]) {
        expect([a.id, k, wrong[k] > 5]).toEqual([a.id, k, true]);
        expect([a.id, k, right[k] > 5]).toEqual([a.id, k, true]);
      }
    }
  });
  it('wer von der Nachtschicht erzaehlt und spaeter keine Arbeit hat, wird erwischt, aber nur von jemandem, der es weiss', () => {
    const C = new Claims(),
      shift: Opt = { t: POOL.reason.shift, say: { reason: 'shift' } },
      none: Opt = { t: POOL.job.none, say: { job: 'none' }, tone: 'odd' };
    C.say(shift, 7, false, 10);
    expect(judge(none, C, 7, false, S)).toBe('contradiction');
    expect(judge(none, C, 8, false, S)).toBe('odd');
    // Der Ermittler weiss es erst, wenn der Informant gemeldet hat
    expect(judge(none, C, 99, true, S)).toBe('odd');
    C.hand(7);
    expect(judge(none, C, 99, true, S)).toBe('contradiction');
    // Dieselbe Aussage noch einmal ist glaubwuerdig
    expect(judge(shift, C, 99, true, S)).toBe('good');
  });
  it('zu jeder offenen Frage gibt es immer eine stimmige Antwort und nach einer Aussage auch eine falsche', () => {
    const slots = Object.keys(POOL) as Slot[],
      r = rng(11);
    for (let run = 0; run < 400; run++) {
      const C = new Claims();
      for (let k = 0; k < 8; k++) {
        const slot = slots[Math.floor(r() * slots.length)],
          a = CHECK.find((q) => q.slot === slot)!,
          O = options(a, C, 1, true, [], r),
          good = O.filter((o) => judge(o, C, 1, true, S) === 'good');
        expect(good.length).toBeGreaterThan(0);
        if (C.own(slot)) expect(O.some((o) => judge(o, C, 1, true, S) === 'contradiction')).toBe(true);
        // Aufmerksamer Spieler: bleibt bei seiner Geschichte
        C.say(good[Math.floor(r() * good.length)], 1, true, k);
      }
    }
  });
  it('bestreiten, was der andere gesehen hat, ist ein Widerspruch; sonst nur auffaellig', () => {
    const o = ask('BUE_05').o!.find((q) => q.deny === 'ran')!;
    expect(judge(o, new Claims(), 1, false, { ...S, ran: true })).toBe('contradiction');
    expect(judge(o, new Claims(), 1, false, S)).toBe('odd');
  });
  it('Papiere geben eine zusaetzliche Antwort, nie eine Pflicht', () => {
    for (const p of ['pass', 'ticket', 'letter'] as const) {
      const a = p === 'ticket' ? ask('KGB_18') : ask('KGB_11'),
        O = options(a, new Claims(), 1, true, [p], rng(4));
      expect(O.filter((q) => q.show === p)).toHaveLength(1);
      expect(O).toHaveLength(4);
      expect(O.some((q) => !q.show && judge(q, new Claims(), 1, true, S) === 'good')).toBe(true);
    }
  });
  it('eine ganze Nacht lang laesst jede gestellte Frage eine stimmige Antwort zu', () => {
    for (let run = 0; run < 300; run++) {
      const r = rng(run * 13 + 5),
        C = new Claims(),
        asked: string[] = [];
      for (let k = 0; k < 9; k++) {
        const voice = (['informant', 'informantin', 'pendler', 'frau', 'kgb'] as const)[Math.floor(r() * 5)],
          off = voice === 'kgb',
          s = {
            ...S,
            ran: r() < 0.5,
            torch: r() < 0.5,
            poster: r() < 0.5,
            city: 1 + Math.floor(r() * 15),
            file: C.list.flatMap((c) => [c.slot, `${c.slot}:${c.value}`]),
          },
          a = pick(off ? CHECK : STREET, voice, s, asked, r, false, C);
        if (!a) continue;
        asked.push(a.id);
        const O = options(a, C, 1, off, [], r, r() < 0.5),
          good = O.filter((o) => judge(o, C, 1, true, s) === 'good');
        expect([a.id, good.length > 0]).toEqual([a.id, true]);
        C.say(good[Math.floor(r() * good.length)], 1, true, k);
      }
    }
  });
  it('Fragen passen zur Lage: Nach der Lampe fragt nur, wer sie sehen kann, nach der Akte nur ein Ermittler mit Akte', () => {
    const r = rng(2);
    for (let i = 0; i < 300; i++) {
      expect(['BUE_04', 'BUE_05']).not.toContain(pick(STREET, 'pendler', S, [], r)!.id);
      expect(['KGB_19', 'KGB_20', 'KGB_21', 'KGB_22', 'KGB_17', 'KGB_15', 'KGB_24']).not.toContain(pick(CHECK, 'kgb', S, [], r)!.id);
    }
    const seen = new Set(
      Array.from(
        { length: 400 },
        () => pick(CHECK, 'kgb', { ...S, file: ['home', 'home:far', 'reason', 'reason:shift'], ran: true, city: 3 }, [], r)!.id,
      ),
    );
    for (const id of ['KGB_21', 'KGB_19', 'KGB_17', 'KGB_24']) expect(seen.has(id)).toBe(true);
  });
});
