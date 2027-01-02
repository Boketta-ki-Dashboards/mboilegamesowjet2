import { describe, expect, it } from 'vitest';
import { entry, ALL_MAPS } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { GameSession, NO_INPUT, type InputFrame } from '../../src/gameplay/session';
import { STAGES } from '../../src/gameplay/difficulty';
import { HOMES } from '../../src/gameplay/homes';
import { HOME } from '../../src/world/kit-home';
import { HOME_TYPES, STORIES, TYPES } from '../../src/world/home-stories';
import { DOCS, LOOT, RIDDLES } from '../../src/story/homes';
import { cleanMore } from '../../src/gameplay/more';
import { isSecret } from '../../src/story/archive';
import { walkHome } from '../../tools/home-check';

const built = new Map<number, BuiltLevel>(),
  level = async (n: number): Promise<BuiltLevel> => {
    if (!built.has(n)) built.set(n, buildLevel(await entry(n)!.load()));
    return built.get(n)!;
  },
  I = (o: Partial<InputFrame> = {}): InputFrame => ({ ...NO_INPUT, ...o }),
  run = (s: GameSession, sec: number, o: Partial<InputFrame> = {}): void => {
    for (let t = 0; t < sec; t += 1 / 60) s.tick(1 / 60, I(o));
  },
  /** Stellt den Spieler vor ein Moebel, mit dem Blick darauf */
  before = (s: GameSession, id: number): void => {
    const q = s.homes.defs[id],
      h = s.homes.list[q.home],
      c = s.level.b.col,
      r = c.resolve(q.x + Math.sin(q.yaw) * (q.front + 0.55), q.z + Math.cos(q.yaw) * (q.front + 0.55), 0.28, h.y);
    s.player.place(r.x, h.y, r.z, Math.atan2(-(q.x - r.x), -(q.z - r.z)));
    s.player.zone = h.zone;
    s.player.pitch = -0.25;
  };

describe('Wohnungen: gebaut, begehbar, eingerichtet', () => {
  it.each(ALL_MAPS.map((q) => q.num))('Stadt %i: jeder Raum, jedes Moebel, jeder Fluchtweg ist erreichbar', async (n) => {
    const L = await level(n),
      { homes, lots, misfit } = L.b;
    expect(misfit).toEqual([]);
    expect(lots.length).toBeGreaterThan(0);
    for (const h of homes) {
      const r = walkHome(L, h);
      expect([n, h.no, r.rooms, r.searches, r.lockers, r.outs, r.nav]).toEqual([n, h.no, [], [], 0, [], []]);
      expect(h.searches.length, `${n}/${h.no}`).toBeGreaterThan(4);
      expect(h.lockers.length, `${n}/${h.no}`).toBeGreaterThan(0);
      // Stube, Kueche und ein Zimmer zum Schlafen
      expect(h.rooms.some((q) => q.k === 'living')).toBe(true);
      expect(h.rooms.some((q) => q.k === 'kitchen')).toBe(true);
    }
    // Jedes bespielbare Wohngeschoss hat mindestens eine Wohnung
    lots.forEach((_, i) => {
      for (const s of [0, 1]) expect(homes.some((h) => h.lot === i && h.storey === s)).toBe(true);
    });
    // Im selben Haus nie zweimal dieselbe
    for (let i = 0; i < lots.length; i++) {
      const K = homes.filter((h) => h.lot === i).map((h) => h.type);
      expect(new Set(K).size).toBe(K.length);
    }
    expect(homes.filter((h) => h.cache?.main && h.cache.search >= 0)).toHaveLength(1);
  });
  it('Umfang: zehn Typen, mindestens acht Grundrisse, mindestens sechzig Gegenstaende', async () => {
    expect(Object.keys(HOME).length).toBeGreaterThanOrEqual(60);
    expect(new Set(Object.values(TYPES).flat()).size).toBe(HOME_TYPES.length);
    for (const t of HOME_TYPES) expect(STORIES.some((s) => s.type === t)).toBe(true);
    const plans = new Set<string>();
    for (const n of [1, 2, 4, 9]) for (const h of (await level(n)).b.homes) plans.add(h.plan);
    expect(plans.size).toBeGreaterThanOrEqual(8);
  });
  it('hinter jedem Geheimregal geht es sichtbar weiter: Nische und Nachbarwohnung haengen zusammen', async () => {
    let n = 0;
    for (const q of ALL_MAPS) {
      const { b } = await level(q.num);
      for (const h of b.homes)
        for (const o of h.outs.filter((k) => k.kind === 'pass')) {
          const mate = b.homes.find((k) => k.lot === h.lot && k.storey === h.storey && k !== h)!,
            P = b.portals.filter((p) => p.to && [p.zone, p.to].includes(h.zone) && [p.zone, p.to].includes(mate.zone));
          expect(P, `${q.num}/${h.no}`).toHaveLength(1);
          const d = b.doors[P[0].door];
          expect([o.id, mate.outs.find((k) => k.kind === 'pass')!.id]).toContain(d.id);
          // Von der Wohnung mit dem Regal aus gesehen zeigt die Oeffnung zur anderen
          const own = b.homes.find((k) => k.zone === P[0].zone)!,
            far = b.homes.find((k) => k.zone === P[0].to)!,
            mid = (k: typeof own): { x: number; z: number } => ({
              x: k.rooms.reduce((a, r) => a + r.x, 0) / k.rooms.length,
              z: k.rooms.reduce((a, r) => a + r.z, 0) / k.rooms.length,
            });
          const [a, c] = [mid(own), mid(far)];
          expect(Math.sin(P[0].yaw) * (c.x - a.x) + Math.cos(P[0].yaw) * (c.z - a.z), `${q.num}/${h.no}: Richtung`).toBeGreaterThan(0);
          n++;
        }
    }
    expect(n).toBeGreaterThan(40);
  }, 60_000);
  it('gleicher Bau bei jedem Laden', async () => {
    const def = await entry(6)!.load(),
      A = buildLevel(def).b,
      B = buildLevel(def).b;
    expect(A.searches.map((q) => [q.kind, q.x, q.z])).toEqual(B.searches.map((q) => [q.kind, q.x, q.z]));
  });
});

describe('Durchsuchen', () => {
  it('dauert ein bis drei Sekunden, laesst sich abbrechen und gibt jedes Moebel nur einmal her', async () => {
    for (const v of Object.values(HOMES.time)) {
      expect(v).toBeGreaterThanOrEqual(1);
      expect(v).toBeLessThanOrEqual(3);
    }
    const L = await level(1),
      s = new GameSession(L, { seed: 11, quiet: true }),
      id = s.homes.list[0].searches[1];
    before(s, id);
    run(s, 0.1);
    expect(s.focus).toMatchObject({ kind: 'search', id });
    s.tick(1 / 60, I({ interact: true }));
    run(s, 0.6);
    expect(s.homes.open[id]).toBeGreaterThan(0);
    // Loslaufen bricht ab: zu, nichts genommen
    run(s, 0.1, { mz: 1 });
    expect(s.homes.job).toBeNull();
    expect(s.homes.done.has(id)).toBe(false);
    before(s, id);
    run(s, 0.1);
    s.tick(1 / 60, I({ interact: true }));
    run(s, 3.2);
    expect(s.homes.done.has(id)).toBe(true);
    expect(s.homes.open[id]).toBe(1);
    before(s, id);
    run(s, 0.1);
    expect(s.focus?.kind === 'search' && s.focus.id === id).toBe(false);
  });
  it('jede Wohnung enthaelt einen brauchbaren Fund; sehr Seltenes liegt nie doppelt', async () => {
    const L = await level(1);
    for (let seed = 1; seed <= 40; seed++) {
      const s = new GameSession(L, { seed, quiet: true }),
        all = s.homes.loot.flat().map((q) => q.id),
        epic = all.filter((q) => LOOT[q].rarity === 'epic');
      for (const h of s.homes.list) expect(h.searches.some((i) => s.homes.loot[i].some((q) => q.id !== 'note'))).toBe(true);
      expect(new Set(epic).size).toBe(epic.length);
      expect(epic.length).toBeLessThanOrEqual(3);
      expect(all.filter((q) => q === 'doc').length).toBeGreaterThanOrEqual(1);
    }
  });
  it('Funde wirken und stapeln sich nicht', async () => {
    const L = await level(4),
      s = new GameSession(L, { seed: 3, quiet: true }),
      p = { x: 0, y: 0, z: 0 };
    // Seit 0.17 wandern Batterien und Essen in die Tasche; wann sie wirken, entscheidet der Spieler
    s.light.energy = 20;
    s.homes.give('cell', p);
    s.homes.give('spare', p);
    s.homes.give('cell50', p);
    s.homes.give('food', p);
    expect(s.light.energy).toBe(20);
    expect([s.sack.count('battery'), s.sack.count('cell50'), s.sack.count('ration')]).toEqual([3, 1, 1]);
    s.homes.give('shoes', p);
    expect(s.player.gait.sprint).toBeCloseTo(1.1);
    s.homes.give('shoes', p);
    expect(s.player.gait.sprint).toBeCloseTo(1.1);
    s.homes.give('capacitor', p);
    s.light.energy = 0;
    expect(s.light.stunReady).toBe(true);
    expect(s.light.stun()).toBe(true);
    expect(s.light.energy).toBe(0);
    s.homes.give('coat', p);
    const was = s.bureau.susp.v;
    s.bureau.susp.add('poster', 0);
    expect(s.bureau.susp.v - was).toBeCloseTo(18);
    s.homes.give('forged', p);
    expect(s.bureau.papers).toContain('forged');
    expect(s.homes.bag.get('forged')).toBe(2);
  });
  it('durchsuchte Moebel, Taschen und Dokumente ueberstehen Speichern und Laden', async () => {
    const L = await level(2),
      s = new GameSession(L, { seed: 8, quiet: true }),
      id = s.homes.list[1].searches[0];
    s.homes.done.add(id);
    s.homes.give('spare', { x: 0, y: 0, z: 0 });
    s.homes.give('doc', { x: 0, y: 0, z: 0 }, 'N02');
    const save = cleanMore(JSON.parse(JSON.stringify(s.snapshot()!.more))),
      t = new GameSession(L, { seed: 8, quiet: true, more: save });
    expect(t.homes.done.has(id)).toBe(true);
    expect(t.homes.open[id]).toBe(1);
    expect(t.sack.count('battery')).toBe(2);
    expect(t.homes.docs).toEqual(['N02']);
    // Ein alter Spielstand kennt keine Wohnungen
    expect(cleanMore({ order: 1 }).homes.done).toEqual([]);
  });
  it('Dokumente: eines je Stadt, dazu lose Blaetter; Raetsel haben genau eine Loesung', () => {
    for (let n = 1; n <= 18; n++) expect(DOCS.filter((d) => d.city === n)).toHaveLength(1);
    for (const d of DOCS) expect(isSecret(d.id)).toBe(true);
    for (const R of Object.values(RIDDLES)) {
      expect(R.wrong).toHaveLength(3);
      expect(R.wrong).not.toContain(R.code);
    }
  });
});

describe('Bewohner', () => {
  const withTenant = async (kind?: string): Promise<{ s: GameSession; T: GameSession['homes']['folk'][number] }> => {
    const L = await level(1);
    for (let seed = 1; seed < 200; seed++) {
      const s = new GameSession(L, { seed }),
        T = s.homes.folk.find((q) => !kind || q.kind === kind);
      if (!T) continue;
      s.enemy.grace = 1e6;
      s.player.place(T.home.in.x, T.home.y, T.home.in.z, 0);
      s.player.zone = T.home.zone;
      s.tick(1 / 60, I());
      const c = T.c!,
        N = L.nav;
      let k = -1,
        bd = 9;
      for (let i = 0; i < N.size; i++) {
        const d = Math.hypot(N.x[i] - c.x, N.z[i] - c.z);
        if (N.zone[i] === T.home.zone && d > 1.3 && d < bd && L.b.col.los(N.x[i], T.home.y + 1.6, N.z[i], c.x, c.y + 1.25, c.z)) {
          bd = d;
          k = i;
        }
      }
      s.player.place(N.x[k], T.home.y, N.z[k], Math.atan2(-(c.x - N.x[k]), -(c.z - N.z[k])));
      s.player.zone = T.home.zone;
      return { s, T };
    }
    throw new Error('kein Bewohner ' + kind);
  };
  it('spricht den Fremden an; die Antworten stehen nicht immer am selben Platz', async () => {
    const seen = new Set<string>();
    for (let i = 0; i < 6; i++) {
      const { s, T } = await withTenant();
      (s.homes as unknown as { r: () => number }).r = Math.random;
      run(s, 2);
      expect(s.talk?.who).toBe('home');
      expect(s.talk!.opts).toHaveLength(4);
      seen.add(s.talk!.opts!.map((o) => o.t.de).join());
      // Seit 0.17 dauert ein Gespraech zwei bis vier Stufen; danach steht fest, wie er sich verhaelt
      for (let n = 0; n < 4 && !T.fate; n++) {
        if (s.talk) s.tick(1 / 60, I({ answer: 1 }));
        run(s, 1.4);
      }
      expect(T.asked).toBe(true);
      expect(T.fate).not.toBe('');
      expect(T.steps).toBeLessThanOrEqual(4);
    }
    expect(seen.size).toBeGreaterThan(1);
  });
  it('wer trotz Aufforderung bleibt, dem wird die Miliz gerufen', async () => {
    const { s, T } = await withTenant('informant');
    s.stage = 2;
    let called = 0;
    s.bus.on('witness', () => called++);
    T.asked = true;
    T.mood = 2;
    run(s, HOMES.leave + HOMES.call + 1);
    expect(T.mood).toBe(3);
    expect(called).toBe(1);
  });
  it('Diebstahl faellt auf und kostet Vertrauen', async () => {
    const { s, T } = await withTenant('babuschka');
    T.asked = true;
    T.mood = 1;
    const id = T.home.searches.find(
      (i) => s.homes.defs[i].kind !== 'secret' && Math.hypot(s.homes.defs[i].x - T.c!.x, s.homes.defs[i].z - T.c!.z) < 4,
    )!;
    expect(id).toBeDefined();
    before(s, id);
    run(s, 0.1);
    s.homes.start(id);
    expect(T.thefts).toBe(1);
    expect(T.mood).toBe(2);
    expect(s.bureau.susp.v).toBeGreaterThan(0);
  });
});

describe('Wohnungen in der Verfolgung', () => {
  it('die Miliz folgt durch die Wohnungstuer bis ins letzte Zimmer', async () => {
    for (const n of [1, 6, 14]) {
      const L = await level(n),
        s = new GameSession(L, { seed: 4, quiet: true, plan: null }),
        h = L.b.homes.find((q) => q.storey === 1)!,
        r = h.rooms.find((q) => q.k === 'bed') ?? h.rooms[h.rooms.length - 1],
        N = L.nav,
        d = L.b.doors[h.door];
      let k = -1,
        bd = 1e9;
      for (let i = 0; i < N.size; i++)
        if (N.zone[i] === h.zone && Math.hypot(N.x[i] - r.x, N.z[i] - r.z) < bd) [k, bd] = [i, Math.hypot(N.x[i] - r.x, N.z[i] - r.z)];
      s.player.place(N.x[k], h.y, N.z[k], 0);
      s.player.zone = h.zone;
      const out = N.nearest(
          d.x + Math.sin(d.yaw) * 1.2 * (h.side === 'r' ? -1 : 1),
          h.y,
          d.z + Math.cos(d.yaw) * 1.2 * (h.side === 'r' ? -1 : 1),
          1.5,
        ),
        E = s.enemy;
      s.stage = 5;
      E.setStage(5, STAGES[5]);
      Object.assign(E, { x: N.x[out], y: N.y[out], z: N.z[out], state: 'CHASE', grace: 0, lx: s.player.x, ly: s.player.y, lz: s.player.z });
      let near = 99;
      for (let t = 0; t < 16 && s.state === 'playing'; t += 1 / 60) {
        s.tick(1 / 60, I());
        near = Math.min(near, E.dist(s.player));
      }
      expect([n, near < 1.6]).toEqual([n, true]);
      expect(s.doorOn[h.door]).toBe(true);
    }
  });
  it('verschlossene Wohnungen sind immer auch anders erreichbar, und die Miliz hat Schluessel', async () => {
    let seen = 0;
    for (const n of [1, 2, 7, 9, 12, 15]) {
      const L = await level(n);
      for (let seed = 1; seed < 12; seed++) {
        const s = new GameSession(L, { seed, quiet: true });
        for (const i of s.homes.locked) {
          seen++;
          const h = s.homes.list[i];
          expect(h.outs.some((o) => o.kind !== 'pass')).toBe(true);
          expect(s.homes.shut(h.door)).toBe(true);
          // Nur eine je Haus: die Nachbarwohnung bleibt offen
          expect([...s.homes.locked].filter((q) => s.homes.list[q].lot === h.lot)).toHaveLength(1);
        }
      }
    }
    expect(seen).toBeGreaterThan(10);
  });
  it('von innen laesst sich eine verschlossene Wohnung ohne Schluessel oeffnen', async () => {
    const L = await level(19);
    let n = 0;
    for (let seed = 1; seed < 30 && n < 3; seed++) {
      const s = new GameSession(L, { seed, quiet: true });
      for (const i of s.homes.locked) {
        const h = s.homes.list[i],
          D = L.b.doors[h.door],
          r = h.rooms[0],
          k = L.nav.nearest(D.x + (r.x - D.x) * 0.4, D.y, D.z + (r.z - D.z) * 0.4, 1.5);
        if (L.nav.zone[k] !== h.zone) continue;
        Object.assign(s.player, { x: L.nav.x[k], y: L.nav.y[k], z: L.nav.z[k], zone: h.zone });
        expect(s.homes.latch(h.door)).toBe(true);
        const keys = s.homes.bag.get('key') ?? 0;
        expect(s.homes.door(h.door)).toBe(true);
        for (let t = 0; t < 90 && s.homes.job; t++) s.tick(1 / 60, I());
        expect(s.doorOn[h.door]).toBe(true);
        expect(s.homes.shut(h.door)).toBe(false);
        expect(s.homes.bag.get('key') ?? 0).toBe(keys);
        n++;
      }
    }
    expect(n).toBeGreaterThan(1);
  });
  it('ein Buecherregal ist erst nach dem Verschieben ein Weg, dann fuer alle', async () => {
    const L = await level(1),
      s = new GameSession(L, { seed: 2, quiet: true }),
      d = L.b.doors.find((q) => q.style === 'shelf')!;
    expect(s.homes.hiddenShelf(d.id)).toBe(true);
    s.homes.reveal(d.id);
    expect(L.b.doors.filter((q) => q.style === 'shelf').every((q) => !s.homes.hiddenShelf(q.id))).toBe(true);
  });
  it('Mischa kommt in jede offene Wohnung und wieder hinaus', async () => {
    const L = await level(1),
      N = L.nav,
      h = L.b.homes[0],
      p = N.path(L.b.spawn.x, L.b.spawn.y, L.b.spawn.z, h.in.x, h.in.y, h.in.z, 200000);
    expect(p).not.toBeNull();
    expect(p!.some((q) => q.door === h.door)).toBe(true);
  });
});

describe('Wohnungen: Schreckmomente', () => {
  it('wer in einer Wohnung bleibt, erlebt binnen einer Minute etwas; verschiedene Momente, und alles raeumt sich wieder auf', async () => {
    const seen = new Set<string>();
    let calm = 0,
      n = 0;
    for (const [city, seed] of [
      [1, 3],
      [7, 11],
      [12, 5],
      [15, 21],
    ]) {
      const s = new GameSession(await level(city), { seed });
      for (const E of s.foes) E.standDown();
      s.ghost.update = s.spirits.update = () => {};
      s.dread.begin = () => {};
      s.bus.on('home', (e) => {
        if (e.k === 'scare') {
          seen.add(e.id);
          n++;
        }
      });
      const h = s.homes.list.find((q) => q.type === 'uncanny' || q.type === 'empty') ?? s.homes.list[0],
        c = h.rooms.find((q) => q.k === 'living')!,
        r = s.level.b.col.resolve(c.x, c.z, 0.28, h.y);
      s.player.place(r.x, h.y, r.z, 0);
      s.player.zone = h.zone;
      const before = n;
      // Er sieht sich langsam um
      run(s, 60, { lookX: 0.004 });
      if (n === before) calm++;
      if (s.homes.scare) run(s, 35, { lookX: 0.004 });
      expect(s.state).toBe('playing');
      s.dispose();
    }
    expect(calm).toBe(0);
    expect(seen.size).toBeGreaterThan(3);
  });
});
