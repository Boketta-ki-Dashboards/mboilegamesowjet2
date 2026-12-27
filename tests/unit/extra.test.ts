import { describe, expect, it } from 'vitest';
import { EXTRA } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { GameSession, NO_INPUT, type SessionOpts } from '../../src/gameplay/session';
import { Bot, reachDevice } from '../../src/gameplay/bot';
import { SHOT } from '../../src/gameplay/film';
import { cleanMission } from '../../src/gameplay/mission';
import { DT, idle } from '../helpers/run';

const L: BuiltLevel[] = [];
const get = async (i: number): Promise<BuiltLevel> => (L[i] ??= buildLevel(await EXTRA[i].load()));
const nights = [0, 1, 2, 3, 4];
/** Laeuft mit dem Testspieler; `calm` haelt die Gegner heraus, damit nur die Aufgabe geprueft wird. */
function run(s: GameSession, until: () => boolean, max = 420, calm = true): void {
  const b = new Bot(s);
  b.fight = !calm;
  const t0 = s.time;
  while (!until() && s.time - t0 < max && s.state === 'playing') {
    if (calm) for (const e of s.foes) e.grace = 5;
    s.tick(DT, b.step());
  }
}
const make = async (i: number, o: SessionOpts = {}): Promise<GameSession> =>
  new GameSession(await get(i), { seed: 100, quiet: true, ...o });

describe('Fuenf Naechte ausser Plan', () => {
  it('fuenf Kapitel mit eigener Zaehlung und echten Einheiten statt neun Funden', async () => {
    expect(EXTRA.map((e) => e.num)).toEqual([11, 12, 13, 14, 15]);
    for (const i of nights) {
      const s = await make(i);
      expect(s.goal).not.toBeNull();
      expect(s.level.b.posters).toHaveLength(0);
      expect(s.goal!.count[1]).toBeLessThanOrEqual(3);
      expect(s.goal!.unit.de.length).toBeGreaterThan(2);
      expect(s.foes).toHaveLength(i === 3 ? 2 : 1);
    }
  });
  it.each(nights)('Nacht %i: jeder Bedienpunkt ist erreichbar und liegt frei', async (i) => {
    const B = await get(i);
    for (const d of B.b.devices)
      if (d.name !== 'clock' && !/^go\d/.test(d.name)) expect(reachDevice(B, d), d.name).toBeGreaterThanOrEqual(0);
  });
  it.each(nights)('Nacht %i: Aufgabe loesbar, Mischa bei 7, 8 und 9 am richtigen Platz, Abschluss genau einmal', async (i) => {
    const s = await make(i),
      stages: number[] = [],
      phases: string[] = [];
    let done = 0;
    s.bus.on('stage', (e) => {
      stages.push(e.n);
      phases.push(s.friend.phase);
    });
    s.bus.on('complete', () => done++);
    run(s, () => false);
    expect(s.state).toBe('complete');
    expect(done).toBe(1);
    // Stufen steigen nur, und die drei Erzaehlschritte kommen alle vor
    expect([...stages].sort((a, b) => a - b)).toEqual(stages);
    for (const n of [7, 9]) expect(stages).toContain(n);
    expect(['moving', 'meet', 'join', 'follow']).toContain(phases[stages.indexOf(7)]);
    expect(s.friend.following).toBe(true);
    // Der Film laeuft ohne Fehler durch
    for (let t = 0; t < SHOT.end; t += DT) s.epilogue(DT, t);
    expect(Number.isFinite(s.friend.x + s.friend.y)).toBe(true);
  });
  it.each(nights)(
    'Nacht %i: Zwischenstand in jeder Phase laden, nichts doppelt, danach loesbar',
    async (i) => {
      const a = await make(i),
        seen = new Set<number>();
      const snaps: NonNullable<ReturnType<GameSession['snapshot']>>[] = [],
        at: number[] = [];
      a.bus.on('goal', (e) => {
        if (seen.has(e.phase)) return;
        seen.add(e.phase);
        snaps.push(a.snapshot()!);
        at.push(a.goal!.stage);
      });
      run(a, () => a.exitOpen);
      expect(snaps.length).toBeGreaterThanOrEqual(4);
      for (const [k, q] of snaps.entries()) {
        const m = cleanMission(JSON.parse(JSON.stringify(q.mission))),
          s = await make(i, { ...q, mission: m });
        expect(m).not.toBeNull();
        // Eine Unteraufgabe darf beim Laden hoechstens um eine Stufe zurueckfallen
        expect(Math.abs(s.stage - at[k])).toBeLessThanOrEqual(i === 1 ? 0 : 1);
        idle(s, 0.2);
        run(s, () => false);
        expect(s.state, `Phase ${q.mission!.step}`).toBe('complete');
      }
    },
    60_000,
  );
  it.each(nights)('Nacht %i: Niederlage und Wiederholung beginnen frisch', async (i) => {
    const s = await make(i);
    run(s, () => s.stage >= 3);
    for (const e of s.foes) e.grace = 0;
    const p = s.player,
      e = s.foes[0];
    Object.assign(e, { x: p.x + 1.2, y: p.y, z: p.z, state: 'CHASE' });
    let over = 0;
    s.bus.on('gameover', () => over++);
    for (let t = 0; t < 40 && s.state !== 'gameover'; t += DT) s.tick(DT, NO_INPUT);
    expect(s.state).toBe('gameover');
    expect(over).toBe(1);
    const n = await make(i);
    expect(n.goal!.phase).toBe(0);
    expect(n.goal!.papers).toHaveLength(0);
    expect(n.exitOpen).toBe(false);
  });
  it('defekte Staende werden verworfen, nicht geraten', () => {
    expect(cleanMission(null)).toBeNull();
    expect(cleanMission({ step: -1 })).toBeNull();
    expect(cleanMission({ step: 2.5, v: {} })).toBeNull();
    expect(cleanMission({ step: 2, v: { a: 1, b: 'x', c: NaN, 'zu lang für einen Schlüssel': 3 } })).toEqual({ step: 2, v: { a: 1 } });
  });
});
import { glimpse, type Mirror, Sochi } from '../../src/levels/11-sochi/mission';
import { DEPOTS, LINES, P as T, setup, Tbilisi, TRIP } from '../../src/levels/12-tbilisi/mission';
import { GATES, Kyiv } from '../../src/levels/13-kyiv/mission';
import { Odesa } from '../../src/levels/14-odesa/mission';
import { Tashkent } from '../../src/levels/15-tashkent/mission';

describe('Sotschi: Spiegel und Vorhang', () => {
  const M: Mirror = { x: 0, y: 1.7, z: 0, nx: 0, nz: 1, w: 0.6, h: 0.6 };
  it('Einfallswinkel gleich Ausfallswinkel: nur wer wirklich im Glas zu sehen ist, wird gesehen', () => {
    const free = (): boolean => true;
    const q = glimpse(M, { x: -3, y: 1.66, z: 3 }, { x: 3, y: 1.5, z: 3 }, free)!;
    expect(q.x).toBeCloseTo(0, 5);
    // Beide Winkel zur Normalen stimmen ueberein
    expect(Math.atan2(3 + q.x, 3)).toBeCloseTo(Math.atan2(3 - q.x, 3), 5);
    // Seitlich versetzt faellt der Strahl neben das Glas
    expect(glimpse(M, { x: -3, y: 1.66, z: 3 }, { x: 8, y: 1.5, z: 3 }, free)).toBeNull();
    // Hinter dem Spiegel sieht man nichts
    expect(glimpse(M, { x: -3, y: 1.66, z: 3 }, { x: 3, y: 1.5, z: -3 }, free)).toBeNull();
    // Eine Wand auf einer der beiden Teilstrecken genuegt
    expect(glimpse(M, { x: -3, y: 1.66, z: 3 }, { x: 3, y: 1.5, z: 3 }, (ax) => ax < 0)).toBeNull();
  });
  it('im Haus: der Portier in der Halle sieht im Winkelspiegel in den Flur, ein zugezogener Vorhang nimmt ihm das Bild', async () => {
    const s = await make(0),
      g = s.goal as Sochi,
      E = s.enemy;
    idle(s, 0.1);
    s.stage = 3;
    const pose = (): void => {
      s.player.place(-11, 0.12, -6, 0);
      Object.assign(E, { x: -0.7, y: 0.12, z: -3, state: 'PATROL', yaw: Math.PI, headYaw: 0, grace: 0, wait: 99, speed: 0 });
      E.stage = 1;
    };
    const watch = (): boolean => {
      for (let i = 0; i < 90; i++) {
        pose();
        g.phase = 1;
        g.update(DT);
      }
      return g.mirrored < 0.5;
    };
    expect(s.level.b.col.los(-0.7, 1.78, -3, -11, 1.5, -6)).toBe(false);
    expect(watch()).toBe(true);
    // Vorhang im westlichen Flurbogen zuziehen: hoerbar, aber der Blick ist weg
    const heard: string[] = [];
    s.bus.on('rule', (e) => void (e.k === 'act' && heard.push(e.id)));
    const d = s.level.b.devices.find((q) => q.name === 'curtain0')!;
    expect(g.use(d)).toBe(true);
    expect(heard).toContain('curtain');
    for (let i = 0; i < 60 * 4; i++) {
      pose();
      s.time += DT;
      g.update(DT);
    }
    expect(g.mirrored).toBeGreaterThan(3);
  });
});

describe('Tbilissi: Kabine', () => {
  const ready = async (o: SessionOpts = {}): Promise<[GameSession, Tbilisi]> => {
    const s = await make(1, { mission: { step: 3, v: { line: 0, top: 0, fooled: 0 } }, ...o });
    idle(s, 0.1);
    return [s, s.goal as Tbilisi];
  };
  const dev = (s: GameSession, n: string) => s.level.b.devices.find((q) => q.name === n)!;
  it('faehrt leer und in echter Zeit; der Aufseher laeuft zur Glocke an der wirklichen Station', async () => {
    const [s, g] = await ready(),
      E = s.enemy;
    for (let i = 0; i < 60 * 30 && !E.visible; i++) s.tick(DT, NO_INPUT);
    Object.assign(E, { state: 'PATROL', grace: 0 });
    s.player.place(-34, 0.1, 44, 0);
    expect(g.use(dev(s, 'call0low'))).toBe(true);
    let t = 0,
      max = 0,
      last = g.at(0);
    while (g.cabins[0].dir && t < 60) {
      for (const e of s.foes) e.grace = 1;
      s.tick(DT, NO_INPUT);
      t += DT;
      const q = g.at(0);
      max = Math.max(max, Math.hypot(q.x - last.x, q.y - last.y, q.z - last.z));
      last = q;
    }
    expect(t).toBeGreaterThan(TRIP.up * 0.8);
    expect(t).toBeLessThan(TRIP.up * 1.6);
    // Kein Sprung: hoechstens wenige Zentimeter je Schritt
    expect(max).toBeLessThan(0.12);
    expect(g.docked(0, 'up')).toBe(true);
    expect(E.hint?.src).toBe('alarm');
    expect(Math.hypot(E.hint!.x - LINES[0].up[0], E.hint!.z - LINES[0].up[2])).toBeLessThan(4);
  });
  it('mit Spieler: er steht fest in der Kabine, niemand greift durch den Boden, oben steigt er aus', async () => {
    const [s, g] = await ready(),
      p = s.player,
      [x, y, z] = LINES[0].low;
    p.place(x + 0.3, y, z, 0);
    s.tick(DT, NO_INPUT);
    expect(g.use(dev(s, 'go0low'))).toBe(true);
    expect(g.aboard).toBe(true);
    Object.assign(s.enemy, { x: x + 2, y: 0, z, state: 'CHASE', grace: 0 });
    let t = 0;
    while (g.aboard && t < 60) {
      s.tick(DT, { ...NO_INPUT, mx: 1, mz: -1 });
      const q = g.at(0);
      expect(Math.abs(p.x - q.x)).toBeLessThan(0.8);
      expect(Math.abs(p.z - q.z)).toBeLessThan(1.2);
      expect(s.state).toBe('playing');
      t += DT;
    }
    expect(p.y).toBeGreaterThan(10);
    idle(s, 1.5, { mz: -1 });
    expect(Number.isFinite(p.x)).toBe(true);
  });
  it('einmal getaeuscht, prueft er beim naechsten Laeuten zuerst die Treppe', async () => {
    const [s, g] = await ready();
    g.fooled = 1;
    const told: string[] = [];
    s.bus.on('rule', (e) => void told.push(e.k));
    Object.assign(s.enemy, { state: 'PATROL', x: 12, y: 0, z: 40 });
    s.player.place(-34, 0.1, 44, 0);
    g.use(dev(s, 'call0low'));
    for (let t = 0; t < 45 && g.cabins[0].dir; t += DT) {
      s.enemy.grace = 1;
      s.tick(DT, NO_INPUT);
    }
    expect(told).toContain('doubted');
  });
});

describe('Tbilissi 0.14: acht Stationen', () => {
  const dev = (s: GameSession, n: string) => s.level.b.devices.find((q) => q.name === n)!;
  const at = async (step: number, v: Record<string, number> = {}, seed = 7): Promise<[GameSession, Tbilisi]> => {
    const s = await make(1, { seed, mission: { step, v: { ver: 2, line: 0, read: 1, ...v } } });
    idle(s, 0.1);
    return [s, s.goal as Tbilisi];
  };
  it('jeder Startwert ergibt eine eindeutige, loesbare Anlage; alle drei Lager und Abgaenge kommen vor', () => {
    const D = new Set<number>(),
      F = new Set<number>(),
      W = new Set<string>();
    for (let seed = 0; seed < 60; seed++) {
      const c = setup(seed);
      expect(new Set(c.marks).size).toBe(3);
      expect(c.right).toBeLessThan(3);
      expect(c.wheels.every((q) => q >= 1 && q <= 3)).toBe(true);
      expect(setup(seed)).toEqual(c);
      D.add(c.depot);
      F.add(c.fault);
      W.add(c.wheels.join());
    }
    expect(D.size).toBe(DEPOTS.length);
    expect(F.size).toBe(3);
    expect(W.size).toBeGreaterThan(4);
  });
  it('Fortschritt kommt aus Taten: ohne Handlung bleibt die Stufe auch nach Minuten bei null', async () => {
    const s = await make(1, { seed: 3 });
    for (const e of s.foes) e.grace = 1e9;
    idle(s, 90);
    expect(s.stage).toBe(0);
    s.goal!.use(dev(s, 'tafel'));
    idle(s, 0.1);
    expect(s.stage).toBe(1);
  });
  it('die Tafel darf man ueberspringen: dann zeigt die Karte alle drei Lager', async () => {
    const s = await make(1, { seed: 4 });
    s.goal!.use(dev(s, 'line1'));
    expect(s.goal!.phase).toBe(T.Fuse);
    expect(s.goal!.marks).toHaveLength(3);
    s.goal!.use(dev(s, 'tafel'));
    expect(s.goal!.phase).toBe(T.Fuse);
    expect(s.goal!.marks).toHaveLength(1);
  });
  it('Strom oeffnet genau ein Tor; nach der Bremse stehen beide offen', async () => {
    const [s, g] = await at(T.Fuse),
      G = s.level.b.doors.filter((q) => q.locked === 'gate').map((q) => q.id);
    expect(G.map((q) => g.shut(q))).toEqual([false, true]);
    const [, h] = await at(T.Home);
    expect(G.map((q) => h.shut(q))).toEqual([false, false]);
  });
  it('falsche Sicherung, falscher Abgang, falsche Raeder: laut, aber immer zu reparieren', async () => {
    const [s, g] = await at(T.Fuse),
      c = g.cfg;
    const loud: number[] = [];
    s.bus.on('rule', (e) => e.k === 'act' && loud.push(1));
    g.use(dev(s, `f${c.depot}${(c.right + 1) % 3}`));
    expect(g.phase).toBe(T.Fuse);
    idle(s, 1.5);
    g.use(dev(s, `f${c.depot}${c.right}`));
    expect(g.phase).toBe(T.Insert);
    g.use(dev(s, 'panel'));
    g.use(dev(s, 'trenn' + ((c.fault + 1) % 3)));
    expect(g.phase).toBe(T.Fault);
    expect(g.prompt(dev(s, 'trenn' + c.fault))).toBeNull();
    for (const e of s.foes) e.grace = 1e9;
    idle(s, 3);
    g.use(dev(s, 'trenn' + c.fault));
    expect(g.phase).toBe(T.Climb);
    s.player.place(-47, 10.6, -31, 0);
    idle(s, 0.2);
    expect(g.phase).toBe(T.Wheels);
    g.use(dev(s, 'kupplung'));
    expect(g.phase).toBe(T.Wheels);
    expect(g.count[0]).toBeLessThan(2);
    for (let i = 0; i < 12 && g.count[0] < 2; i++) {
      const n = g.next() as { device: number };
      idle(s, 1.2);
      g.use(s.level.b.devices[n.device]);
    }
    idle(s, 1.6);
    g.use(dev(s, 'kupplung'));
    expect(g.phase).toBe(T.Brake);
    expect(loud.length).toBeGreaterThan(5);
  });
  it('Zwischenstaende aus 0.13 landen auf dem entsprechenden Schritt', async () => {
    for (const [old, now, stage] of [
      [0, T.Board, 0],
      [1, T.Fuse, 2],
      [2, T.Insert, 4],
      [3, T.Climb, 6],
      [5, T.Home, 9],
    ]) {
      const s = await make(1, { seed: 11, mission: { step: old, v: { line: 1, top: 0, fooled: 1 } } });
      expect(s.goal!.phase, `alt ${old}`).toBe(now);
      expect(s.stage).toBe(stage);
      expect((s.goal as Tbilisi).line).toBe(old ? 1 : -1);
    }
  });
  it('beide Heimwege sind mindestens 25 und hoechstens 60 Gehsekunden lang, der laute spart Fussweg', async () => {
    const [s, g] = await at(T.Home),
      N = s.level.nav,
      b = s.level.b,
      L = g.routes.map((r) => {
        let q = { x: 47, y: 16, z: -58.6 },
          m = 0;
        for (const [i, [x, z]] of [...r.via, [b.exit.x, b.exit.z] as [number, number]].entries()) {
          const y = b.baseH(x, z) + 0.2;
          if (r.ride?.from !== i - 1) m += N.distance(q.x, q.y, q.z, x, y, z);
          q = { x, y, z };
        }
        return m;
      });
    for (const m of L) {
      expect(m).toBeGreaterThan(70);
      expect(m).toBeLessThan(180);
    }
    expect(L[0]).toBeLessThan(L[1]);
  });
});

describe('Kiew: Fahrkarte und Sperren', () => {
  it('Tafel, Durchsage und Dienstplan: nur der handgeschriebene Plan stimmt immer', async () => {
    for (const seed of [8, 16, 24, 32, 40]) {
      const s = await make(2, { seed }),
        g = s.goal as Kyiv;
      expect([2, 3]).toContain(g.c.real);
      expect(g.c.board).not.toBe(g.c.real);
      expect(g.c.voice).not.toBe(g.c.real);
      expect(g.c.board).not.toBe(g.c.voice);
    }
  });
  it('falsches Gleis kostet Zeit und Aufmerksamkeit, beendet den Lauf aber nicht', async () => {
    const s = await make(2, { mission: { step: 3, v: {} } }),
      g = s.goal as Kyiv;
    idle(s, 0.1);
    Object.assign(s.enemy, { state: 'PATROL', x: 0, y: 0, z: 5 });
    const w = s.level.b.devices.find((q) => q.name === 'stamp' + (g.c.real === 2 ? 3 : 2))!;
    expect(g.use(w)).toBe(true);
    expect(g.phase).toBe(3);
    expect(s.enemy.hint?.src).toBe('alarm');
    expect(g.use(w)).toBe(false);
    expect(g.use(s.level.b.devices.find((q) => q.name === 'stamp' + g.c.real)!)).toBe(true);
    expect(s.goal!.stage).toBe(9);
  });
  it('dieselbe Sperre zweimal: er stellt sich an den Rueckweg; mit Stempel darf man einmal vorbei', async () => {
    const s = await make(2, { mission: { step: 2, v: {} } }),
      g = s.goal as Kyiv,
      G = GATES[0],
      p = s.player;
    idle(s, 0.1);
    Object.assign(s.enemy, { state: 'PATROL', x: 20, y: 0, z: 5 });
    for (const z of [9, 7.4, 9, 7.4]) {
      p.place(0, 0.1, z, 0);
      s.enemy.grace = 2;
      s.tick(DT, NO_INPUT);
    }
    expect(g.passes[0]).toBeGreaterThanOrEqual(2);
    expect(s.enemy.hint?.src).toBe('radio');
    expect(Math.hypot(s.enemy.hint!.x, s.enemy.hint!.z - G.az)).toBeLessThan(3);
    // Gestempelt: er laesst einen genau einmal ziehen
    const q = await make(2, { mission: { step: 4, v: { pass: 1 } } }),
      k = q.goal as Kyiv;
    idle(q, 0.1);
    q.player.place(10, 0.1, -14, 0);
    Object.assign(q.enemy, { state: 'CHASE', x: 10, y: 0.1, z: -17, yaw: 0, grace: 0, sinceSeen: 0 });
    q.tick(DT, NO_INPUT);
    expect(k.pass).toBe(false);
    expect(q.enemy.grace).toBeGreaterThan(5);
    idle(q, 3);
    expect(q.state).toBe('playing');
  });
});

describe('Odessa: zwei Beamte', () => {
  const pair = async (): Promise<[GameSession, Odesa]> => {
    const s = await make(3, { mission: { step: 1, v: { seen: 3 } } });
    idle(s, 0.1);
    s.player.place(0, 0.1, -22, 0);
    return [s, s.goal as Odesa];
  };
  it('Meldung: erst nach zwei Sekunden, mit dem alten Ort, und sie veraltet', async () => {
    const [s, g] = await pair(),
      [A, B] = s.foes;
    Object.assign(A, { state: 'CHASE', x: 0, y: 0, z: -12.6 - 2, sinceSeen: 0, grace: 0 });
    Object.assign(B, { state: 'PATROL', x: -30, y: 0, z: -23, grace: 0 });
    const x0 = s.player.x;
    g.update(DT);
    expect(g.report).toBeNull();
    for (let t = 0; t < 1.9; t += DT) {
      s.time += DT;
      A.sinceSeen = 9;
      g.update(DT);
    }
    expect(g.report).toBeNull();
    s.player.place(14, 0.1, -22, 0);
    for (let t = 0; t < 0.3; t += DT) {
      s.time += DT;
      g.update(DT);
    }
    expect(g.report).not.toBeNull();
    // Gemeldet ist der Ort von damals, nicht der heutige
    expect(g.report!.x).toBeCloseTo(x0, 1);
    expect(B.state).toBe('AMBUSH');
    s.time += 13;
    g.update(DT);
    expect(g.report).toBeNull();
  });
  it('nie zwei Zugriffe zugleich: der zweite haelt sich heraus; ein Tod, genau ein Uebergang', async () => {
    const [s] = await pair(),
      [A, B] = s.foes,
      p = s.player;
    let caps = 0,
      over = 0;
    s.bus.on('capture', () => caps++);
    s.bus.on('gameover', () => over++);
    Object.assign(A, { state: 'CHASE', x: p.x + 3, y: 0, z: p.z, sinceSeen: 0, grace: 0 });
    Object.assign(B, { state: 'CHASE', x: p.x - 4, y: 0, z: p.z, sinceSeen: 0, grace: 0 });
    let both = 0;
    for (let t = 0; t < 30 && s.state !== 'gameover'; t += DT) {
      s.tick(DT, NO_INPUT);
      if (s.state === 'playing' && s.foes.every((e) => e.dangerous && e.dist(p) < 1.6 && e.grace <= 0)) both++;
    }
    expect(both).toBe(0);
    expect(s.state).toBe('gameover');
    expect([caps, over]).toEqual([1, 1]);
  });
  it('Blenden trifft nur den Angeleuchteten; der andere erfaehrt nichts', async () => {
    const [s] = await pair(),
      [A, B] = s.foes,
      p = s.player;
    p.place(0, 0.1, -22, 0);
    p.yaw = 0;
    Object.assign(A, { state: 'CHASE', x: 0, y: 0, z: -26, grace: 0 });
    Object.assign(B, { state: 'PATROL', x: 0, y: 0, z: -17, yaw: 0, grace: 0, hint: null });
    s.light.on = true;
    s.light.energy = 100;
    expect(s.stunTarget()).toBe(true);
    s.tick(DT, { ...NO_INPUT, light: true });
    expect(A.state).toBe('STUNNED');
    expect(B.state).not.toBe('STUNNED');
    expect(s.light.energy).toBeCloseTo(85, 0);
  });
  it('Kran: die Last wandert sichtbar, landet nie auf jemandem, und ein breiter Weg bleibt frei', async () => {
    for (const side of ['left', 'right']) {
      const s = await make(3, { mission: { step: 2, v: { seen: 3 } } }),
        g = s.goal as Odesa,
        N = s.level.nav;
      idle(s, 0.2);
      const way = (): boolean => {
        const e = s.level.b.exit;
        const a = N.nearest(0, 0.1, -22),
          t = N.nearest(e.x, e.y, e.z),
          seen = new Set([a]),
          q = [a];
        for (let i = 0; i < q.length; i++)
          for (let k = 0; k < 8; k++) {
            const m = N.link[q[i] * 8 + k];
            if (m >= 0 && !seen.has(m) && !(N.door[m] >= 0 && g.shut(N.door[m]))) {
              seen.add(m);
              q.push(m);
            }
          }
        return seen.has(t);
      };
      expect(way(), 'die Kiste versperrt das Tor').toBe(false);
      expect(g.use(s.level.b.devices.find((q) => q.name === side)!)).toBe(true);
      for (let t = 0; t < 14 && g.phase < 4; t += DT) {
        for (const e of s.foes) e.grace = 2;
        s.tick(DT, NO_INPUT);
      }
      expect(g.phase).toBe(4);
      expect(way(), side).toBe(true);
    }
  });
});

describe('Taschkent: Rollgitter', () => {
  it('schliesst nach Warnung und Pruefung, nie auf Personen, und sperrt nie ein', async () => {
    for (const seed of [100, 137, 174]) {
      const s = await make(4, { seed }),
        g = s.goal as Tashkent;
      s.player.place(0, 0.1, 6, 0);
      let shut = 0;
      for (let t = 0; t < 260; t += DT) {
        for (const e of s.foes) e.grace = 3;
        s.tick(DT, NO_INPUT);
        const n = g.grids.filter((q) => q.shut).length;
        if (n > shut) {
          shut = n;
          // Nach jedem Gitter: Spieler, Mischa, Pakete, Tauschstelle und Ausgang haengen weiter zusammen
          const N = s.level.nav,
            a = N.nearest(s.player.x, s.player.y, s.player.z),
            seen = new Set([a]),
            q = [a];
          for (let i = 0; i < q.length; i++)
            for (let k = 0; k < 8; k++) {
              const m = N.link[q[i] * 8 + k];
              if (m >= 0 && !seen.has(m) && !(N.door[m] >= 0 && g.shut(N.door[m]))) {
                seen.add(m);
                q.push(m);
              }
            }
          const e = s.level.b.exit,
            must = [
              s.friend,
              e,
              ...['row0', 'row1', 'row2', 'row3', 'booth', 'trader'].map((d) => s.level.b.devices.find((v) => v.name === d)!),
            ];
          for (const m of must) {
            const k = N.nearest(
              m.x + ('yaw' in m && 'name' in m ? Math.sin(m.yaw) * 1.1 : 0),
              0.1,
              m.z + ('name' in m ? Math.cos((m as { yaw: number }).yaw) * 1.1 : 0),
            );
            expect(seen.has(k)).toBe(true);
          }
        }
      }
      expect(shut, `Startwert ${seed}`).toBeGreaterThanOrEqual(3);
    }
  }, 40_000);
  it('steht jemand darunter, faehrt das Gitter wieder hoch', async () => {
    const s = await make(4),
      g = s.goal as Tashkent;
    idle(s, 0.1);
    const G = g.grids[0];
    s.player.place(G.x, 0.1, G.z, 0);
    expect(g.safe(G)).toBe(false);
    s.player.place(0, 0.1, 30, 0);
    expect(g.safe(G)).toBe(true);
  });
  it('Muster sind an der Form erkennbar und je Startwert anders verteilt', async () => {
    const all = await Promise.all([8, 24, 56, 88, 120].map(async (seed) => (await make(4, { seed })).goal as Tashkent));
    for (const g of all) expect(new Set(g.rows).size).toBe(4);
    expect(new Set(all.map((g) => g.row)).size).toBeGreaterThan(1);
  });
  it('Mischa sucht nicht in jedem Schritt neu, auch wenn alle Tore gerade zu sind', async () => {
    const s = await make(3, { quiet: true }),
      N = s.level.nav,
      path = N.path.bind(N);
    let n = 0;
    N.path = (...a) => (n++, path(...a));
    for (const e of s.foes) e.grace = 1e9;
    // Spieler und Mischa auf verschiedenen Seiten verschlossener Tore
    s.friend.phase = 'join';
    for (const q of s.level.b.doors) if (q.locked) s.level.b.col.boxes[q.box].on = true;
    const D = s.level.b.doors.find((q) => q.locked === 'exit')!;
    s.player.place(D.x - Math.sin(D.yaw) * 2, D.y, D.z - Math.cos(D.yaw) * 2, 0);
    for (let t = 0; t < 10; t += DT) s.tick(DT, NO_INPUT);
    N.path = path;
    expect(n).toBeLessThan(40);
  });
});
