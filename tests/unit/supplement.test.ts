import { describe, expect, it } from 'vitest';
import { entry } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { GameSession, NO_INPUT, type SessionOpts } from '../../src/gameplay/session';
import { posterId } from '../../src/gameplay/progress';
import { BURAN, Buran, Closed, POSTS, Works } from '../../src/gameplay/rules';
import { segDist } from '../../src/engine/math';
import { DT } from '../helpers/run';
import { Dose, DOSE } from '../../src/gameplay/dose';
import { Bot } from '../../src/gameplay/bot';
import { Pripyat, setup, SPOTS } from '../../src/levels/21-pripyat/mission';
import { isExtra } from '../../src/levels/order';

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

describe('Prypjat 1986: die Zone des Schweigens', () => {
  const zone = async (o: SessionOpts = {}): Promise<{ s: GameSession; M: Pripyat }> => {
    const s = new GameSession(await get(21), { seed: 100, quiet: true, ...o });
    return { s, M: s.goal as Pripyat };
  };
  it('vier Stufen mit steigender Folge; die erste erholt, keine toetet, und der Zaehler warnt vor der Gefahr', () => {
    const d = new Dose(SPOTS),
      at = (x: number, z: number, sec: number): number => {
        const was = d.v;
        for (let t = 0; t < sec; t += DT) d.update(DT, x, z, 0);
        return d.v - was;
      };
    d.armed = true;
    // Vom Rand in die Mitte der Allee steigt der Messwert stetig und durchlaeuft alle vier Stufen
    const seen = new Set<number>();
    let last = -1;
    for (let x = 22; x >= 0; x -= 0.5) {
      const k = d.level(x, 45);
      expect(k).toBeGreaterThanOrEqual(last - 1e-9);
      last = k;
      seen.add(Dose.zone(k));
    }
    expect([...seen].sort()).toEqual([1, 2, 3, 4]);
    const quick = at(0, 45, 3),
      near = at(0, 45 + 11, 3),
      edge = at(0, 45 + 14.6, 3);
    expect(quick).toBeGreaterThan(near);
    expect(near).toBeGreaterThan(edge);
    expect(edge).toBeGreaterThan(0);
    // Auch nach einer Minute im Schlimmsten lebt man; die Werte laufen an, nichts geschieht ploetzlich
    at(0, 45, 60);
    expect(d.v).toBe(100);
    expect(d.breath).toBeLessThan(0.6);
    expect(at(60, 0, 30)).toBeLessThan(0);
    const before = d.v;
    d.wash();
    expect(before - d.v).toBeGreaterThan(DOSE.wash * 0.9);
  });
  it('jede Stelle laesst sich umgehen: kein Ziel liegt in Stufe 4, und zu jedem fuehrt ein Weg ohne Stufe 4', async () => {
    const { s, M } = await zone(),
      N = s.level.nav,
      D = M.dose,
      cost = (n: number): number => (D.level(N.x[n], N.z[n]) >= DOSE.edge[2] ? Infinity : 1),
      spawn = s.level.b.spawn;
    for (const d of s.level.b.devices.filter((q) => q.name && !/^tuer/.test(q.name))) {
      expect(Dose.zone(D.level(d.x, d.z) * (d.zone ? 0.45 : 1)), d.name).toBeLessThan(4);
      const at = { x: d.x + Math.sin(d.yaw) * 0.9, z: d.z + Math.cos(d.yaw) * 0.9 },
        p = N.path(spawn.x, spawn.y, spawn.z, at.x, d.y - 1.1, at.z, 400000, cost);
      expect(p, d.name).not.toBeNull();
      for (const q of p!) expect(D.level(q.x, q.z), d.name).toBeLessThan(DOSE.edge[2] + 0.02);
    }
  });
  it('jeder Bedienpunkt ist wirklich zu Fuss zu erreichen: vom Start aus geflutet', async () => {
    const { s } = await zone(),
      N = s.level.nav,
      b = s.level.b,
      seen = new Uint8Array(N.size),
      Q = [N.nearest(b.spawn.x, b.spawn.y, b.spawn.z, 3)];
    seen[Q[0]] = 1;
    for (let i = 0; i < Q.length; i++) N.each(Q[i], (k) => void (seen[k] || ((seen[k] = 1), Q.push(k))));
    for (const d of b.devices) {
      let ok = false;
      for (let i = 0; i < N.size && !ok; i++)
        ok = !!seen[i] && Math.hypot(N.x[i] - d.at.x, N.z[i] - d.at.z) < 0.9 && Math.abs(N.y[i] - (d.at.y - 0.3)) < 0.6;
      expect(ok, d.name).toBe(true);
    }
  });
  it('elf Stationen; Schule und Kulturpalast gehen in beiden Reihenfolgen, Strom auf zwei Wegen, zwei Ausgaenge', async () => {
    for (const [a, b, power, way] of [
      ['tafel', 'kabinett', 'trafo', 'ruf'],
      ['kabinett', 'tafel', 'diesel', 'weiche'],
    ]) {
      const { s, M } = await zone(),
        C = M.cfg,
        dev = (n: string) => s.level.b.devices.find((q) => q.name === n)!,
        use = (n: string): void => {
          M.cool.fill(0);
          expect(M.use(dev(n)), n).toBe(true);
        };
      expect(M.count).toEqual([0, 11]);
      for (const n of [
        'wachbuch',
        'geiger',
        'liste',
        'band' + C.flat,
        a,
        b,
        power,
        'park' + C.park,
        'freq' + C.freq,
        'quelle' + C.source,
        way,
      ])
        use(n);
      expect(M.count).toEqual([11, 11]);
      expect(M.stage).toBe(9);
      expect(M.way).toBe(way === 'ruf' ? 0 : 1);
      expect(M.papers.length).toBeGreaterThanOrEqual(8);
      // Zwischenstand laden ergibt denselben Auftrag
      const t = (await zone({ mission: M.save() })).M;
      expect([t.count, t.way, t.power, t.dose.armed, t.papers.length]).toEqual([M.count, M.way, M.power, true, M.papers.length]);
    }
  });
  it('keine Passanten, keine Ermittler, kein Wagen; hoechstens drei Menschen, und wer fort war, kann verschwunden sein', async () => {
    const s = new GameSession(await get(21), { seed: 5 });
    for (let t = 0; t < 90; t += DT) s.tick(DT, NO_INPUT);
    // Nur Erscheinungen duerfen auftauchen, nie ein Mensch auf der Strasse
    expect(s.civ.list.filter((c) => c.role !== 'shade').map((c) => c.role)).toEqual([]);
    expect(s.bureau.agents).toHaveLength(0);
    expect(s.volga.active).toBe(false);
    for (let k = 1; k < 30; k++) {
      const c = setup(k * 977);
      expect(c.folk).toHaveLength(3);
      expect(c.folk).toContain('photo');
    }
    const M = s.goal as Pripyat;
    M.phase = 3;
    const go = (x: number, z: number, sec: number): void => {
        for (let t = 0; t < sec; t += DT) {
          for (const e of s.foes) e.grace = 5;
          s.player.place(x, 0.2, z, 0);
          s.tick(DT, NO_INPUT);
        }
      },
      N = s.night.souls!,
      k = M.cfg.folk.find((q) => q !== 'photo')!,
      q = N[k]!;
    go(q.x, q.z + 20, 0.5);
    const there = s.civ.list.some((c) => Math.hypot(c.x - q.x, c.z - q.z) < 2);
    go(q.x + 2, q.z + 2, 0.5);
    go(q.x, q.z + 24, 0.5);
    go(q.x, q.z + 20, 0.5);
    expect(there).toBe(true);
    expect(s.civ.list.some((c) => Math.hypot(c.x - q.x, c.z - q.z) < 2)).toBe(false);
  });
  it('Mischa zeigt sich erst nach der letzten Aufzeichnung und geht dann mit', async () => {
    const { s } = await zone();
    expect(s.veiled).toBe(true);
    const b = new Bot(s);
    b.fight = false;
    while (s.time < 900 && s.state === 'playing' && s.stage < 8) {
      for (const e of s.foes) e.grace = 5;
      s.tick(DT, b.step());
      if (s.stage < 7) expect(s.veiled).toBe(true);
    }
    expect(s.stage).toBe(8);
    expect(s.veiled).toBe(false);
  }, 60000);
  it('die ersten Minuten gehoeren der Stille: Bis die Wohnung gefunden ist, gibt es den Unbekannten nicht', async () => {
    const s = new GameSession(await get(21), { seed: 207, difficulty: 'normal' }),
      M = s.goal as Pripyat,
      b = new Bot(s);
    while (s.time < 120 && M.phase < 3) {
      s.tick(DT, b.step());
      expect(s.enemy.visible).toBe(false);
    }
    expect(M.phase).toBe(3);
  }, 30000);
  it('der Unbekannte: geht jedem eingeschalteten Geraet nach, die Lampe irritiert ihn nur kurz, er spricht nie', async () => {
    const s = new GameSession(await get(21), { seed: 8 }),
      M = s.goal as Pripyat,
      E = s.enemy,
      said: string[] = [];
    s.bus.on('line', (e) => e.who === 'miliz' && said.push(e.id));
    M.phase = 5;
    for (let t = 0; t < 1; t += DT) s.tick(DT, NO_INPUT);
    expect(E.visor).toBeGreaterThan(1.3);
    const d = s.level.b.devices.find((q) => q.name === 'diesel')!;
    Object.assign(E, { x: 46, z: 30, y: 0.1 });
    E.state = 'PATROL';
    M.cool.fill(0);
    M.use(d);
    expect(E.lead).toBe('sound');
    const normal = new GameSession(await get(6), { seed: 8 }).enemy;
    expect(E.stunTime).toBeLessThan(normal.stunTime * 0.75);
    E.stun(s.view());
    s.speak('JAG_03', 'miliz', E);
    expect(said).toHaveLength(0);
    expect(isExtra(21)).toBe(true);
  });
});
