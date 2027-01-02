import { describe, expect, it } from 'vitest';
import { entry } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { GameSession, NO_INPUT, type SessionOpts } from '../../src/gameplay/session';
import { posterId } from '../../src/gameplay/progress';
import { BURAN, Buran, Closed, POSTS, Works } from '../../src/gameplay/rules';
import { segDist } from '../../src/engine/math';
import { DT } from '../helpers/run';

/** Staedte des Nachtrags 0.17: Jekaterinburg, Omsk, Kasan, Prypjat */
const L: Record<number, BuiltLevel> = {},
  get = async (n: number): Promise<BuiltLevel> => (L[n] ??= buildLevel(await entry(n)!.load())),
  make = async (n: number, k: number, o: SessionOpts = {}): Promise<GameSession> =>
    new GameSession(await get(n), {
      seed: 7,
      collected: Array.from({ length: k }, (_, i) => posterId(n, i + 1)),
      ...o,
    }),
  /** Wegstrecke zwischen zwei Punkten am Boden, -1 = kein Weg */
  walk = (B: BuiltLevel, a: [number, number], b: [number, number]): number => {
    const y = (p: [number, number]): number => B.b.baseH(p[0], p[1]) + 0.2,
      p = B.nav.path(a[0], y(a), a[1], b[0], y(b), b[1]);
    return p ? p.reduce((d, q, i) => d + (i ? Math.hypot(q.x - p[i - 1].x, q.z - p[i - 1].z) : 0), 0) : -1;
  };
describe('Jekaterinburg: vier Werkstore', () => {
  it('jedes Tor ist von beiden Seiten begehbar, und jede Schicht geht durch ihr Tor', async () => {
    const B = await get(6),
      n = B.def.night;
    expect(n.gates).toHaveLength(4);
    // Strassenseite und Werksseite jedes Tors: kurzer Weg hindurch, kein Umweg ueber ein anderes
    for (const [a, b] of [
      [
        [8, 2],
        [20, 15],
      ],
      [
        [37.6, -26],
        [46, -14],
      ],
      [
        [-17, 31],
        [-9, 39],
      ],
      [
        [-10.6, 15],
        [15, 40],
      ],
    ] as [[number, number], [number, number]][]) {
      const d = walk(B, a, b),
        air = Math.hypot(a[0] - b[0], a[1] - b[1]);
      expect(d, a.join()).toBeGreaterThan(0);
      expect(d, a.join()).toBeLessThan(air * 1.45 + 3);
    }
    for (const c of n.crowd!) {
      const y = (p: [number, number]): number => B.b.baseH(p[0], p[1]) + 0.2,
        p = B.nav.path(c.from[0], y(c.from), c.from[1], c.to[0], y(c.to), c.to[1])!,
        g = n.gates![c.gate!];
      let m = 99;
      p.forEach((q, i) => i && (m = Math.min(m, segDist(g.x, g.z, p[i - 1].x, p[i - 1].z, q.x, q.z))));
      expect(m, `${c.from.join()} durch ${g.name.de}`).toBeLessThan(c.gate ? 3 : 8);
    }
  });
  it('beim Schichtwechsel kontrolliert er an diesem Tor; die naechste Schicht nimmt ein anderes', async () => {
    const s = await make(6, 4),
      R = s.rule as Works,
      seen: number[] = [];
    s.bus.on('rule', (e) => {
      if (e.k === 'shift') seen.push(e.gate);
    });
    let told = 0;
    for (let t = 0; t < 260; t += DT) {
      // Nur die Regel zaehlt: Der Spieler steht ausser Reichweite im Wohnheim
      s.enemy.grace = 5;
      s.tick(DT, NO_INPUT);
      if (R.flow && s.enemy.lead === 'alarm') {
        told++;
        expect(R.sign()!.key).toBe('rule.shift' + R.flow.gate);
      }
    }
    expect(seen.length).toBeGreaterThanOrEqual(3);
    for (let i = 1; i < seen.length; i++) expect(seen[i]).not.toBe(seen[i - 1]);
    expect(told).toBeGreaterThan(0);
  });
  it('wer ihm waehrend des Wechsels entkommt, schickt ihn zum falschen Tor; sonst stellt er sich an das naheliegende', async () => {
    const s = await make(6, 4),
      R = s.rule as Works,
      E = s.enemy;
    for (let t = 0; t < 6; t += DT) s.tick(DT, NO_INPUT);
    s.player.x = -9;
    s.player.z = 42;
    R.flow = { gate: 2, until: s.time + 12 };
    Object.assign(E, { x: 2, z: 10, sinceSeen: 1 });
    E.state = 'SEARCH';
    R.lost();
    expect(E.lead).toBe('alarm');
    let m = 99;
    for (let t = 0; t < 14; t += DT) {
      s.tick(DT, NO_INPUT);
      m = Math.min(m, Math.hypot(E.x + 12.7, E.z - 35.4));
    }
    expect(m).toBeLessThan(4);
  });
  it('die Stempeluhr ruft die Schicht an das naechste Tor', async () => {
    const s = await make(6, 4),
      R = s.rule as Works,
      d = s.level.b.devices.find((q) => q.kind === 'clock' && q.z < -10)!;
    let g = -1;
    s.bus.on('rule', (e) => {
      if (e.k === 'shift') g = e.gate;
    });
    expect(d).toBeTruthy();
    R.use(d);
    expect(g).toBe(1);
    for (let t = 0; t < 4; t += DT) s.tick(DT, NO_INPUT);
    expect(R.flow?.gate).toBe(1);
    expect(s.civ.list.filter((c) => c.role === 'crowd').length).toBeGreaterThanOrEqual(3);
  });
});

describe('Omsk: drei Wetterphasen', () => {
  const at = async (f: 'calm' | 'wind' | 'storm', k = 4): Promise<{ s: GameSession; R: Buran }> => {
    const s = await make(19, k, { quiet: true }),
      R = s.rule as Buran;
    R.force(f, -7);
    s.player.place(-9, 0.2, 46, 0);
    s.player.zone = 0;
    return { s, R };
  };
  it('laufen in fester Folge: ruhig, Wind, Sturm, Abklingen, und jede wird angesagt', async () => {
    const s = await make(19, 4, { quiet: true }),
      R = s.rule as Buran,
      seen: string[] = [];
    s.bus.on('rule', (e) => {
      if (e.k === 'weather') seen.push(e.f);
    });
    R.force('calm');
    for (let t = 0; t < Buran.period + 20; t += DT) {
      for (const e of s.foes) e.grace = 5;
      s.tick(DT, NO_INPUT);
    }
    expect(seen.slice(0, 4)).toEqual(['wind', 'storm', 'ease', 'calm']);
  });
  it('ruhig: er sieht weit; Wind: Schritte gehen unter; Sturm: Sicht und Gehoer fast weg, ausser unter einer Laterne', async () => {
    const a = await at('calm'),
      b = await at('wind'),
      c = await at('storm');
    expect(a.R.sight()).toBeGreaterThan(1);
    expect(b.R.noise()).toBeLessThan(a.R.noise() * 0.85);
    expect(c.R.noise()).toBeLessThan(0.35);
    Object.assign(c.s, { litCache: 0.1 });
    const dark = c.R.sight();
    Object.assign(c.s, { litCache: 1.6 });
    expect(dark).toBeLessThan(0.4);
    expect(c.R.sight()).toBeGreaterThan(dark * 1.7);
    // Auf Entfernung sieht im Sturm niemand mehr etwas, nah schon
    expect(c.R.veil(0, 1.6, 0, 20, 1.6, 0)).toBe(true);
    expect(c.R.veil(0, 1.6, 0, 7, 1.6, 0)).toBe(false);
    expect(a.R.veil(0, 1.6, 0, 20, 1.6, 0)).toBe(false);
    // Im Haus gilt das alles nicht
    c.s.player.zone = 3;
    expect([c.R.sight(), c.R.noise(), c.R.veil(0, 1.6, 0, 20, 1.6, 0)]).toEqual([1, 1, false]);
  });
  it('er liest Spuren nur aus der Naehe, und der Sturm fegt sie in Sekunden fort', async () => {
    const lay = (q: { s: GameSession; R: Buran }): void => {
      for (let i = 0; i < 6; i++) q.R.tracks.push({ x: -52, y: q.s.level.b.baseH(-52, 0), z: -4 + i * 0.8, t: q.s.time, life: 48 });
    };
    const a = await at('calm'),
      c = await at('storm');
    for (const q of [a, c]) lay(q);
    for (let t = 0; t < 9; t += DT) for (const q of [a, c]) q.R.update(DT);
    expect(a.R.tracks.length).toBe(6);
    expect(c.R.tracks.length).toBe(0);
    // Steht er weiter weg als ein paar Schritte, bemerkt er nichts
    const E = a.s.enemy,
      y = a.s.level.b.baseH(-52, 0),
      look = (z: number): string | null => {
        Object.assign(E, { x: -52, y, z, lead: null });
        E.state = 'PATROL';
        for (let i = 0; i < 40; i++) a.R.update(DT);
        return E.lead;
      };
    expect(look(BURAN.reach + 2)).toBeNull();
    expect(look(BURAN.reach - 2)).toBe('prints');
  });
  it('neun Plakate in sechs verschiedenen Gegenden, zwei Wege zum Ausgang, eine eigene Abfahrt', async () => {
    const B = await get(19),
      P = B.b.posters;
    expect(P).toHaveLength(9);
    expect(new Set(P.map((p) => `${Math.round(p.x / 45)},${Math.round(p.z / 45)}`)).size).toBeGreaterThanOrEqual(6);
    expect(P.filter((p) => p.zone > 0).length).toBeGreaterThanOrEqual(4);
    expect(B.def.night.film.kind).toBe('sled');
    for (const r of B.def.night.routes)
      for (let i = 1; i < r.via.length; i++) expect(walk(B, r.via[i - 1], r.via[i]), r.name.de).toBeGreaterThan(0);
  });
});

describe('Kasan: die geschlossene Stadt', () => {
  const calm = (s: GameSession, sec: number): void => {
    for (let t = 0; t < sec; t += DT) {
      for (const e of s.foes) e.grace = 5;
      s.tick(DT, NO_INPUT);
    }
  };
  it('zwei Stellen stehen, jede knappe Minute zieht eine um, und der Funk sagt vorher wohin', async () => {
    const s = await make(20, 3),
      R = s.rule as Closed,
      log: string[] = [],
      said: string[] = [];
    s.bus.on('rule', (e) => e.k === 'post' && e.phase !== 'report' && log.push(e.phase + e.n));
    s.bus.on('line', (e) => said.push(e.id));
    calm(s, 0.2);
    const first = [...R.on];
    expect(first).toHaveLength(POSTS.active);
    calm(s, 230);
    const calls = log.filter((q) => q.startsWith('call')).map((q) => q.slice(4)),
      moves = log.filter((q) => q.startsWith('move')).map((q) => q.slice(4));
    expect(moves.length).toBeGreaterThanOrEqual(3);
    // Was angesagt wurde, kommt auch, in derselben Reihenfolge
    expect(calls.slice(0, moves.length)).toEqual(moves);
    expect(said.filter((q) => /^KAS_1[1-5]$/.test(q)).length).toBe(calls.length);
    expect(R.on).toHaveLength(2);
    // Die feste Reihenfolge laesst sich lernen: nach fuenf Umzuegen von vorn
    expect(new Set(R.order).size).toBe(5);
  });
  it('die Schranke sperrt wirklich, und zu jeder Zeit bleibt alles Wichtige erreichbar', async () => {
    const s = await make(20, 0),
      B = s.level,
      R = s.rule as Closed,
      N = B.nav,
      shut = (d: number): boolean => d >= 0 && (B.b.doors[d].locked === 'gate' ? !s.doorOn[d] : B.b.doors[d].locked === 'exit'),
      reach = (): Set<number> => {
        const seen = new Set<number>([N.nearest(B.b.spawn.x, B.b.spawn.y, B.b.spawn.z)]);
        for (const i of seen)
          for (let k = 0; k < 8; k++) {
            const m = N.link[i * 8 + k];
            if (m >= 0 && !shut(N.door[m])) seen.add(m);
          }
        return seen;
      };
    for (let a = 0; a < 5; a++)
      for (let c = a + 1; c < 5; c++) {
        R.on = [a, c];
        (R as unknown as { set(): void }).set();
        const ok = reach();
        for (const p of B.b.posters) {
          const q = [...ok].some((i) => Math.hypot(N.x[i] - p.x, N.z[i] - p.z) < 1.9 && Math.abs(N.y[i] + 1.5 - p.y) < 1.4);
          expect(q, `Plakat ${p.n} bei Posten ${a}, ${c}`).toBe(true);
        }
        for (const i of [a, c]) {
          const p = B.def.night.posts![i],
            mid = N.nearest(p.x, B.b.baseH(p.x, p.z) + 0.2, p.z, 0.8);
          expect(mid < 0 || !ok.has(mid) || N.door[mid] < 0, `Stelle ${i}`).toBe(true);
        }
      }
  }, 60000);
  it('ein Posten meldet, wer lange in seinem Blick steht, und laeuft ihm nicht nach', async () => {
    const s = await make(20, 3),
      R = s.rule as Closed;
    calm(s, 0.2);
    const g = R.guards()[0];
    let rep = 0;
    s.bus.on('rule', (e) => {
      if (e.k === 'post' && e.phase === 'report') rep++;
    });
    const v = s.bureau.susp.v,
      q = s.level.nav.nearest(g.x + Math.sin(g.yaw) * 5, s.level.b.baseH(g.x, g.z) + 0.2, g.z + Math.cos(g.yaw) * 5, 3);
    for (let t = 0; t < POSTS.fill + 1.5; t += DT) {
      s.player.place(s.level.nav.x[q], s.level.nav.y[q], s.level.nav.z[q], 0);
      calm(s, DT / 2);
    }
    expect(rep).toBe(1);
    expect(s.bureau.susp.v).toBeGreaterThan(v);
    expect(R.guards()).toHaveLength(2);
  });
  it('zur Flucht ruecken die Trupps ab: hoechstens eine Stelle bleibt, beide Wege hinaus sind begehbar', async () => {
    const s = await make(20, 9),
      R = s.rule as Closed;
    calm(s, 0.3);
    expect(R.on).toHaveLength(1);
    for (const r of s.night.routes)
      for (let i = 1; i < r.via.length; i++) expect(walk(s.level, r.via[i - 1], r.via[i]), `${r.name.de} ${i}`).toBeGreaterThan(0);
    expect(s.night.film.kind).toBe('car');
  });
});
