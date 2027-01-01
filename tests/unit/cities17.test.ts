import { beforeAll, describe, expect, it } from 'vitest';
import { entry } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { Bot } from '../../src/gameplay/bot';
import { GameSession, NO_INPUT, type SessionOpts } from '../../src/gameplay/session';
import { LINE, Prague, setup as pragueSetup } from '../../src/levels/16-prague/mission';
import { Ordzhonikidze, setup as ordSetup, TRACE } from '../../src/levels/17-ordzhonikidze/mission';
import { Grozny, JETS, setup as groSetup, WORKS } from '../../src/levels/18-grozny/mission';
import { czech, line } from '../../src/story/lines';
import { SHOUT_CS } from '../../src/story/czech';
import { DT, idle } from '../helpers/run';

/** Die drei vollstaendigen Zusatzmissionen aus 0.17, §13: jede mit eigener Mechanik, Alternativen und zwei Fluchtwegen. */
const L: Record<number, BuiltLevel> = {};
beforeAll(async () => {
  for (const n of [16, 17, 18]) L[n] = buildLevel(await entry(n)!.load());
}, 60_000);
const make = (n: number, o: SessionOpts = {}): GameSession => new GameSession(L[n], { seed: 100, quiet: true, ...o });
const dev = (s: GameSession, n: string) => s.level.b.devices.find((q) => q.name === n)!;
const calm = (s: GameSession): void => {
  for (const e of s.foes) e.grace = 5;
};
/** Bedienpunkt benutzen wie im Spiel: Sperrzeit abwarten, dann ausloesen */
const use = (s: GameSession, n: string): boolean => {
  const d = dev(s, n),
    g = s.goal!;
  for (let i = 0; i < 60 * 25 && g.cool[d.id] > 0; i++) {
    calm(s);
    s.tick(DT, NO_INPUT);
  }
  return g.use(d);
};
const wait = (s: GameSession, sec: number): void => {
  for (let t = 0; t < sec; t += DT) {
    calm(s);
    s.tick(DT, NO_INPUT);
  }
};
/** Der Testspieler spielt bis zur Bedingung, die Gegner bleiben draussen */
const play = (s: GameSession, until: () => boolean, max = 700): void => {
  const b = new Bot(s);
  b.fight = false;
  for (const t0 = s.time; !until() && s.time - t0 < max && s.state === 'playing';) {
    calm(s);
    s.tick(DT, b.step());
  }
};

describe('Drei neue Staedte', () => {
  it.each([16, 17, 18])('Stadt %i: mindestens acht Stationen, zwei Ausgaenge, fuenf begehbare Haeuser, eigene Regel', (n) => {
    const s = make(n),
      b = L[n].b;
    expect(s.goal!.count[1]).toBeGreaterThanOrEqual(8);
    expect(b.exits).toHaveLength(2);
    expect(Math.hypot(b.exits[0].x - b.exits[1].x, b.exits[0].z - b.exits[1].z)).toBeGreaterThan(40);
    expect(L[n].def.night.film2).toBeDefined();
    expect(L[n].def.night.film2!.kind).not.toBe(L[n].def.night.film.kind);
    expect(new Set(b.homes.map((h) => b.house(h.zone))).size).toBeGreaterThanOrEqual(2);
    expect(b.zones.length).toBeGreaterThan(8);
    expect(b.homes.length).toBeGreaterThanOrEqual(8);
    // Der laengste Satz an einem Bedienpunkt bleibt kurz genug fuer die Anzeige
    for (const d of b.devices) expect((s.goal!.prompt(d)?.text.de ?? '').length).toBeLessThan(74);
  });
  it.each([
    [16, 0],
    [16, 1],
    [17, 0],
    [17, 1],
    [18, 0],
    [18, 1],
  ])('Stadt %i, Ausgang %i: der Testspieler kommt hinaus, das andere Tor bleibt zu', (n, way) => {
    const s = make(n, { seed: way ? 101 : 102 }),
      g = s.goal!;
    // Welchen Ausgang der Testspieler nimmt, haengt am Startwert; gesucht wird einer, der passt
    play(s, () => g.stage >= 9);
    const other = way === s.goal!.way ? s : make(n, { seed: way ? 102 : 101 });
    if (other !== s) play(other, () => other.goal!.stage >= 9);
    const q = [s, other].find((v) => v.goal!.way === way)!;
    expect(q, 'kein Startwert mit diesem Ausgang').toBeDefined();
    play(q, () => q.exitOpen);
    for (const d of L[n].b.doors.filter((v) => v.locked === 'exit')) expect(q.doorOn[d.id]).toBe((d.way ?? 0) === way);
    play(q, () => false);
    expect(q.state).toBe('complete');
    expect(q.film).toBe(way ? L[n].def.night.film2 : L[n].def.night.film);
    expect(q.goal!.result()!.de.length).toBeGreaterThan(8);
  });
});

describe('Prag: die letzte Strassenbahn', () => {
  it('jeder Startwert ergibt eine eindeutige, loesbare Aufgabe', () => {
    const tracks = new Set<number>();
    for (let i = 0; i < 80; i++) {
      const c = pragueSetup(i);
      expect(c.boxes.filter((q) => q === c.box)).toHaveLength(1);
      expect(c.hides.filter((q) => q === c.key)).toHaveLength(1);
      expect(pragueSetup(i)).toEqual(c);
      tracks.add(c.track);
    }
    expect(tracks.size).toBe(3);
  });
  it('die Bahn faehrt wirklich: sie nimmt die Sicht, uebertoent Schritte und haelt an beiden Haltestellen', () => {
    const s = make(16),
      g = s.goal as Prague,
      stops = new Set<number>();
    let hid = 0,
      quiet = 0,
      moved = 0,
      last = g.tram.x;
    s.player.place(-40, 0, 13.4, 0);
    for (let t = 0; t < 150; t += DT) {
      calm(s);
      s.tick(DT, NO_INPUT);
      const T = g.tram;
      if (T.state === 'stand') stops.add(T.at);
      if (T.seen && g.veil(-40, 1.6, 2, -40, 1.6, 13.4)) hid++;
      if (g.noise() < 0.5) quiet++;
      if (T.seen && T.v > 0.5) {
        expect(Math.abs(T.x - last)).toBeLessThan(0.3);
        moved++;
      }
      last = T.x;
    }
    expect([...stops].sort()).toEqual([0, 1]);
    expect(moved).toBeGreaterThan(600);
    expect(hid).toBeGreaterThan(20);
    expect(quiet).toBeGreaterThan(20);
    // Ohne Wagen dazwischen ist die Strasse frei einsehbar
    expect(g.veil(60, 1.6, 20, 60, 1.6, 26)).toBe(false);
  });
  it('sie ueberfaehrt niemanden und sperrt die Strecke nicht, wenn jemand stehen bleibt', () => {
    const s = make(16),
      g = s.goal as Prague;
    s.player.place(4, 0, LINE.z[0], 0);
    let min = 99,
      passed = false;
    for (let t = 0; t < 90; t += DT) {
      calm(s);
      s.tick(DT, NO_INPUT);
      const T = g.tram;
      if (T.seen && T.dir > 0) {
        min = Math.min(min, T.dist(s.player.x, s.player.z));
        if (T.x > 20) passed = true;
      }
    }
    expect(s.state).toBe('playing');
    expect(min).toBeGreaterThan(-0.05);
    expect(passed).toBe(true);
  });
  it('Uebergabe nur an der haltenden Bahn; der Trafikant nimmt das Paeckchen immer, verraet es aber', () => {
    const s = make(16, { mission: { step: 5, v: {} } }),
      g = s.goal as Prague;
    wait(s, 0.2);
    expect(g.prompt(dev(s, 'dvere0'))!.ok || g.tram.state === 'stand').toBe(g.tram.state === 'stand' && g.tram.at === 0);
    const told: string[] = [];
    s.enemy.tell = ((src: string) => (told.push(src), true)) as never;
    expect(use(s, 'trafika')).toBe(true);
    expect(told).toEqual(['witness']);
    expect(g.phase).toBe(6);
  });
  it('wer durchs Werkstattfenster steigt, braucht den Schluessel nicht', () => {
    const s = make(16, { mission: { step: 3, v: {} } }),
      g = s.goal as Prague,
      d = dev(s, 'balik');
    wait(s, 0.1);
    expect(g.shut(L[16].b.doors.find((q) => q.locked === 'gate')!.id)).toBe(true);
    s.player.place(d.x, 0.12, d.z + 1.2, 0);
    s.player.zone = d.zone;
    g.update(DT);
    expect(g.phase).toBe(4);
    expect(g.result()!.de).toContain('Fenster');
  });
  it('kein kyrillisches Schild in Prag, und alle ausser Mischa sprechen Tschechisch', () => {
    expect([...new Set(L[16].b.signs.map((q) => q.text).filter((t) => /[А-Яа-яЁё]/.test(t)))]).toEqual([]);
    for (const z of L[16].b.zones) expect(z.name).not.toMatch(/[А-Яа-яЁё]/);
    const s = new GameSession(L[16], { seed: 5 }),
      said: string[] = [];
    s.bus.on('line', (e) => said.push(e.id));
    idle(s, 240);
    for (const id of new Set(said)) {
      const l = line(id);
      if (l.voice !== 'mischa') expect(czech(l, 16), id).toBeTruthy();
      expect(czech(l, 1)).toBeUndefined();
    }
    for (const id of ['stoyat', 'stoy', 'on_zdes', 'podezd', 'vizhu', 'ne_upusti', 'dvor']) expect(SHOUT_CS[id]).toBeTruthy();
  });
});

describe('Ordschonikidse: die Stimme der Berge', () => {
  it('Welle, Roehre, Sicherung und Stoersender sind je Startwert eindeutig und verschieden', () => {
    const J = new Set<number>(),
      G = new Set<number>();
    for (let i = 0; i < 80; i++) {
      const c = ordSetup(i);
      expect(new Set(c.waves).size).toBe(3);
      expect(c.waves).toContain(c.wave);
      expect(c.tubes).toContain(c.tube);
      J.add(c.jam);
      G.add(c.guess);
    }
    expect([J.size, G.size]).toEqual([3, 2]);
  });
  it('fremde Wellen verraten den Gegner und den Spieler; die Peilung schickt ihn voraus, nicht zum Spieler', () => {
    const s = make(17, { mission: { step: 1, v: {} } }),
      g = s.goal as Ordzhonikidze,
      E = s.enemy,
      notes: string[] = [];
    s.bus.on('rule', (e) => void (e.k === 'note' && notes.push(e.text.de)));
    wait(s, 0.2);
    const wrong = [0, 1, 2].filter((i) => g.cfg.waves[i] !== g.cfg.wave);
    for (const i of wrong) use(s, 'welle' + i);
    expect(notes.join(' ')).toMatch(/Behördenfunk. Er steht .+\./);
    expect(g.trace).toBeGreaterThan(30);
    use(s, 'welle' + g.cfg.waves.indexOf(g.cfg.wave));
    expect(g.phase).toBe(2);
    expect(g.trace).toBeGreaterThanOrEqual(TRACE.hot);
    const told: [string, number, number][] = [];
    E.tell = ((src: string, x: number, _y: number, z: number) => (told.push([src, x, z]), true)) as never;
    s.player.place(42.5, 0.2, -20, 0);
    wait(s, TRACE.lag + 1);
    expect(told).toHaveLength(1);
    const next = dev(s, 'sich0');
    expect(told[0][0]).toBe('radio');
    expect(Math.hypot(told[0][1] - next.x, told[0][2] - next.z)).toBeLessThan(3);
    expect(Math.hypot(told[0][1] - s.player.x, told[0][2] - s.player.z)).toBeGreaterThan(12);
    // Wer abwartet, verschwindet wieder aus der Peilung
    wait(s, 70);
    expect(g.sign()).toBeNull();
  });
  it('Peilen von oben: jede Hoehe schliesst einen Ort aus, und der Ausguck zeigt die Streife ohne Funk', () => {
    const s = make(17, { mission: { step: 6, v: {} } }),
      g = s.goal as Ordzhonikidze;
    wait(s, 0.2);
    use(s, 'hoch0');
    expect(g.phase).toBe(7);
    expect(g.marks).toHaveLength(2);
    expect(g.marks.map((q) => q.id)).toContain('stoer' + g.cfg.jam);
    use(s, 'hoch1');
    expect(g.marks.map((q) => q.id)).toEqual(['stoer' + g.cfg.jam]);
    wait(s, 40);
    const t = g.trace,
      notes: string[] = [];
    s.bus.on('rule', (e) => void (e.k === 'note' && notes.push(e.text.de)));
    use(s, 'hoch0');
    expect(notes[0]).toMatch(/Von hier oben/);
    expect(g.trace).toBeLessThanOrEqual(t);
    expect(dev(s, 'hoch0').y).toBeGreaterThan(5);
    expect(dev(s, 'hoch1').y).toBeGreaterThan(10);
  });
  it('das linke Ufer bleibt dunkel, bis die Sicherung sitzt; der Steg ist bis zur Kette gesperrt', () => {
    const s = make(17, { mission: { step: 2, v: {} } }),
      g = s.goal as Ordzhonikidze,
      leaf = L[17].b.doors.find((q) => q.locked === 'gate')!.id;
    wait(s, 0.2);
    expect(g.lamp(0, 'west', 1)).toBe(0);
    use(s, 'sich' + ((g.cfg.dead + 1) % 3));
    expect(g.phase).toBe(2);
    use(s, 'sich' + g.cfg.dead);
    expect(g.lamp(0, 'west', 1)).toBe(1);
    expect(g.shut(leaf)).toBe(true);
    g.restore({ step: 5, v: {} });
    expect(g.shut(leaf)).toBe(false);
  });
  it('die letzte Uebertragung geht von beiden Orten; an einem rechnet er mit ihm', () => {
    for (const k of [0, 1]) {
      const s = make(17, { mission: { step: 9, v: {} } }),
        g = s.goal as Ordzhonikidze;
      wait(s, 0.2);
      expect(g.task.de).toMatch(g.cfg.guess ? /rechnet mit dem Pavillon/ : /rechnet mit dem Sendehaus/);
      use(s, 'mikro' + k);
      expect(g.phase).toBe(10);
    }
  });
});

describe('Grosny: das schwarze Feuer', () => {
  it('Marke, Schluesselweite und Akte sind je Startwert eindeutig; beide Anfangszustaende kommen vor', () => {
    const Z = new Set<number>();
    for (let i = 0; i < 80; i++) {
      const c = groSetup(i);
      expect(c.badges.filter((q) => q === c.badge)).toHaveLength(1);
      expect(c.sizes).toContain(c.size);
      expect(c.files).toContain('21');
      Z.add(c.state);
    }
    expect([...Z].sort()).toEqual([1, 2]);
  });
  it('drei Betriebszustaende veraendern Wege, Blicke und Laerm', () => {
    const s = make(18),
      g = s.goal as Grozny,
      G = L[18].b.doors.filter((q) => q.locked === 'gate').map((q) => q.id);
    wait(s, 0.2);
    const jets = (): boolean[] => JETS.map((_, i) => g.shut(G[1 + i])),
      q = JETS[0],
      through = (): boolean => g.veil(q.x - 5, 1.6, q.z + 1.7, q.x + 5, 1.6, q.z + 1.7);
    while (g.state !== 1) use(s, 'ventil0');
    expect(jets()).toEqual([true, true, false, false]);
    expect(through()).toBe(true);
    use(s, 'ventil1');
    expect(g.state).toBe(2);
    expect(jets()).toEqual([false, false, true, true]);
    expect(through()).toBe(false);
    use(s, 'ventil0');
    expect(g.state).toBe(0);
    expect(jets()).toEqual([false, false, false, false]);
    expect(g.noise()).toBeGreaterThan(1);
    use(s, 'ventil0');
    let loud = 0,
      still = 0;
    for (let t = 0; t < WORKS.period; t += 0.5) {
      wait(s, 0.5);
      if (g.noise() < 0.5) loud += 0.5;
      else still += 0.5;
    }
    expect(loud).toBeGreaterThan(WORKS.loud - 2);
    expect(still).toBeGreaterThan(15);
  });
  it('die zweite Streife kommt nur auf Anruf und geht wieder', () => {
    const s = make(18, { mission: { step: 5, v: { st: 1 } } }),
      E = s.foes[1];
    wait(s, 20);
    expect(E.state).toBe('DORMANT');
    s.player.place(-52, 0, -60, 0);
    expect(use(s, 'schalter')).toBe(true);
    for (let t = 0; t < WORKS.lag + 1; t += DT) s.tick(DT, NO_INPUT);
    expect(E.state).not.toBe('DORMANT');
    for (let t = 0; t < WORKS.call + 60 && E.state !== 'DORMANT'; t += DT) {
      calm(s);
      s.tick(DT, NO_INPUT);
    }
    expect(E.state).toBe('DORMANT');
  });
  it('nie beide zugleich auf den Fersen: einer bricht ab und stellt sich an einen Engpass', () => {
    const s = make(18, { mission: { step: 6, v: { st: 1 } } }),
      g = s.goal as Grozny,
      p = s.player,
      [A, B] = s.foes;
    p.place(18, 0, 4, 0);
    wait(s, 0.3);
    (g as unknown as { called: number }).called = 60;
    let max = 0,
      run = 0;
    for (let t = 0; t < 9; t += DT) {
      // Beide werden in die Jagd gezwungen, solange keiner ausweicht
      if (run === 0)
        for (const [E, x] of [
          [A, 16],
          [B, 20],
        ] as const)
          if (E.state !== 'AMBUSH') Object.assign(E, { x, y: 0, z: 10, state: 'CHASE', grace: 0 });
      p.place(18, 0, 4, 0);
      g.update(DT);
      const both = A.state === 'CHASE' && B.state === 'CHASE';
      run = 0;
      max = both ? max + DT : max;
      if (!both) break;
    }
    expect(max).toBeLessThan(3.2);
    expect([A.state, B.state]).toContain('AMBUSH');
  });
  it('zwei Abkuerzungen zaehlen: ueber die Mauer statt Drehkreuz, durch die Zaunluecke statt Tunnel', () => {
    const s = make(18, { mission: { step: 1, v: { st: 2 } } }),
      g = s.goal as Grozny;
    wait(s, 0.2);
    s.player.place(-29, 0, -36, 0);
    s.player.zone = 0;
    wait(s, 0.1);
    expect(g.phase).toBe(2);
    g.restore({ step: 3, v: { st: 2 } });
    s.player.place(30, 0, -26, 0);
    wait(s, 0.1);
    expect(g.phase).toBe(5);
    expect(g.task.de).toMatch(/Block drei/);
  });
});
