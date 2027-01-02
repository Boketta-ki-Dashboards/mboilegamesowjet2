import { describe, expect, it } from 'vitest';
import { flash } from '../helpers/flash';
import { arena, arenaWith, buildArena, facePoster, have, lookAt, setEnemy } from '../helpers/arena';
import { DT, idle, press } from '../helpers/run';
import { GameSession, NO_INPUT, type InputFrame } from '../../src/gameplay/session';
import { compose, MOMENTS, type NightDef } from '../../src/gameplay/night';
import { Archive, Crowd, Cutoff, Gusts, Horn, HORN, Prints, STEAM, Sweep, Valve, trackLife } from '../../src/gameplay/rules';
import { GAZE, HIT_TIME } from '../../src/enemies/phantom';
import { gain } from '../../src/gameplay/friend';
import { answerTime, shortText } from '../../src/gameplay/talk';
import { parseSave, SaveStore, freshSave } from '../../src/gameplay/save';
import { LINES, line } from '../../src/story/lines';
import { rng } from '../../src/engine/math';
import { LEVELS, entry } from '../../src/levels';
import { valve, worksBell } from '../../src/world/kit-devices';
import type { Civilian } from '../../src/gameplay/civilians';

const run = (s: GameSession, t: number, until: () => boolean = () => false, f: Partial<InputFrame> = {}): number => {
  let u = 0;
  while (u < t && !until()) {
    s.tick(DT, { ...NO_INPUT, ...f });
    u += DT;
  }
  return u;
};
const civ = (s: GameSession, o: Partial<Civilian>): Civilian => {
  const c: Civilian = {
    id: 500 + s.civ.list.length,
    kind: 'man',
    x: 0,
    y: 0,
    z: -8,
    yaw: 0,
    speed: 0,
    walked: 0,
    pose: 'stand',
    head: 0,
    size: 1,
    tint: 0,
    pace: 1.2,
    flee: false,
    leaving: false,
    t: 99,
    path: [],
    i: 0,
    freeze: 0,
    glance: 9,
    role: 'resident',
    trait: 'quiet',
    act: 'none',
    actT: 0,
    bag: false,
    lean: 0,
    delay: 0,
    ...o,
  };
  s.civ.list.push(c);
  return c;
};
/** Ohne Zufallsbesuch: Bewohner stehen nur dort, wo der Test sie hinstellt. */
const empty = (s: GameSession): GameSession => {
  s.tick(DT, NO_INPUT);
  s.civ.list = [];
  s.civ.target = () => 0;
  s.clock.left = 0;
  return s;
};

describe('Startwert und Vielfalt', () => {
  it('derselbe Startwert ergibt dieselbe Nacht, andere Startwerte andere Varianten', () => {
    const ids = new Set<string>();
    for (let seed = 1; seed < 30; seed++) {
      const a = arena({ seed }),
        b = arena({ seed });
      expect(a.variant.id).toBe(b.variant.id);
      ids.add(a.variant.id);
    }
    expect([...ids].sort()).toEqual(['a', 'b']);
  });
  it('jede Stadt hat eine eigene Hauptregel, zwei Varianten, zwei Wege und einen eigenen Ereignisvorrat', async () => {
    const N: NightDef[] = [];
    for (const l of LEVELS) N.push((await l.load()).night);
    expect(new Set(N.map((n) => n.rule)).size).toBe(10);
    expect(new Set(N.map((n) => n.moments.slice().sort().join())).size).toBe(10);
    for (const n of N) {
      expect(n.variants.length).toBeGreaterThanOrEqual(2);
      expect(n.routes).toHaveLength(2);
      expect(n.moments.every((m) => m in MOMENTS)).toBe(true);
    }
    // Die alte starre Folge ist aufgebrochen: gleiche Stufe, gleiche Nacht, aber je Stadt andere Ereignisse
    const stage4 = N.map((n) => JSON.stringify(compose(n, rng(77))[3]));
    expect(new Set(stage4).size).toBeGreaterThanOrEqual(8);
    expect(JSON.stringify(compose(N[0], rng(1)))).not.toBe(JSON.stringify(compose(N[0], rng(2))));
  });
});

describe('Miliz: Hinweise statt Hellsehen', () => {
  it('geht zur gemeldeten Stelle und nicht zum wirklichen Standort', () => {
    const s = empty(arena({ collected: have(4) }));
    s.player.place(14, 0, 18, 0);
    setEnemy(s, 0, -14, 'PATROL', Math.PI);
    expect(s.enemy.tell('radio', -14, 0, -6)).toBe(true);
    let near = 99;
    run(s, 12, () => {
      near = Math.min(near, Math.hypot(s.enemy.x + 14, s.enemy.z + 6));
      return near < 1.4;
    });
    expect(near).toBeLessThan(1.4);
    expect(s.enemy.hint).toMatchObject({ src: 'radio' });
    expect(s.enemy.hint!.age).toBeGreaterThan(2);
  });
  it('merkt sich Ort, Quelle und Alter; eine eigene Sichtung ersetzt den aelteren Bericht', () => {
    const s = empty(arena({ collected: have(4) }));
    setEnemy(s, 0, -9, 'PATROL');
    s.enemy.tell('radio', 10, 0, 10);
    s.player.place(0, 0, 0, 0);
    run(s, 1);
    expect(s.enemy.hint).toMatchObject({ src: 'sight' });
    expect(Math.hypot(s.enemy.hint!.x, s.enemy.hint!.z)).toBeLessThan(1);
  });
  it('bewegt sich immer zu Fuss: kein Sprung groesser als sein Tempo, in zwei Minuten Spiel', () => {
    for (const seed of [1, 2, 3]) {
      const s = arena({ collected: have(5), seed });
      run(s, 20, () => s.enemy.visible);
      let x = s.enemy.x,
        z = s.enemy.z,
        max = 0;
      for (let t = 0; t < 120 && s.state === 'playing'; t += DT) {
        s.tick(DT, { ...NO_INPUT, mz: -1, lookX: Math.sin(t) * 0.03, sprint: t % 9 < 3 });
        max = Math.max(max, Math.hypot(s.enemy.x - x, s.enemy.z - z));
        x = s.enemy.x;
        z = s.enemy.z;
      }
      // Hoechstens der Taumelschritt einer Blendung oder das Zurechtruecken auf das Wegenetz
      expect(max).toBeLessThan(0.95);
    }
  });
  it('sieht und greift nicht durch eine Geschossdecke', () => {
    const s = empty(
      arenaWith({ collected: have(6) }, {}, (b) => {
        const f = b.frame(-10, -4, 0, 0);
        b.walk(f, 0, 0, 10, 10, 1, 1, 'concrete');
        b.walk(f, 0, 0, 10, 10, 3.2, 3.2, 'concrete');
      }),
    );
    s.player.place(-10, 3.2, -4, 0);
    setEnemy(s, -10, -1.5, 'PATROL');
    s.enemy.y = 1;
    expect(s.enemy.sees(s.view())).toBe(false);
    setEnemy(s, -10, -3.6, 'CHASE');
    s.enemy.y = 1;
    run(s, 0.5);
    expect(s.state).toBe('playing');
  });
  it('bewacht den Ausgang nicht: nach kurzem Aufenthalt zieht er weiter', () => {
    const s = empty(arena({ collected: have(9) }));
    s.player.place(-28, 0, -28, 0);
    setEnemy(s, 0, 20, 'PATROL', Math.PI);
    let stay = 0;
    for (let t = 0; t < 60; t += DT) {
      s.tick(DT, NO_INPUT);
      if (Math.hypot(s.enemy.x, s.enemy.z - 27) < 15) stay += DT;
    }
    expect(stay).toBeLessThan(32);
  });
});

describe('Stadtregeln', () => {
  it('01 Spur: im Neuschnee bleiben Abdruecke, er findet sie und verliert sie auf festem Boden', async () => {
    const def = await entry(1)!.load(),
      { buildLevel } = await import('../../src/levels/types'),
      L = buildLevel(def),
      s = empty(new GameSession(L, { collected: have(4), seed: 3 })),
      R = s.rule as Prints,
      ev: string[] = [];
    s.bus.on('rule', (e) => ev.push(e.k));
    // Eine freie Schneeflaeche ohne Wege suchen
    let at: [number, number] = [0, 0];
    for (let x = -60; x < 60 && !at[0]; x += 3)
      for (let z = -60; z < 80; z += 3)
        if ([0, 3, 6, 9, 12].every((d) => R.fresh(x + d, z) && L.b.col.clear(x + d, z, 0.5, L.b.col.height(x + d, z)).ok)) {
          at = [x, z];
          break;
        }
    s.player.place(at[0], L.b.col.height(...at), at[1], -Math.PI / 2);
    run(s, 4, () => false, { mz: -1 });
    expect(R.tracks.length).toBeGreaterThan(5);
    // Gegangen: flache Abdruecke. Gerannt: tiefe, die mehr als doppelt so lange lesbar bleiben
    expect(R.tracks[0].life).toBe(20);
    expect(trackLife({ sprinting: true, crouch: 0 })).toBe(48);
    expect(trackLife({ sprinting: false, crouch: 1 })).toBeLessThan(20);
    const first = R.tracks[0],
      last = R.tracks[R.tracks.length - 1];
    // Der Spieler ist laengst weg, die Spur bleibt
    s.player.place(at[0] + 60, L.b.col.height(at[0] + 60, at[1]), at[1] + 30, 0);
    setEnemy(s, first.x - 2, first.z, 'PATROL', Math.PI / 2);
    s.enemy.y = first.y;
    s.enemy.hint = null;
    let near = 99;
    run(s, 14, () => {
      near = Math.min(near, Math.hypot(s.enemy.x - last.x, s.enemy.z - last.z));
      return near < 2;
    });
    expect(ev).toContain('trail');
    expect(near).toBeLessThan(2);
    // Nach Ablauf der Zeit ist sie zugeweht
    run(s, 50);
    expect(R.tracks).toHaveLength(0);
  });
  it('02 Ventil: Dampf verdeckt beide, ruft den Beamten und braucht danach eine Pause', () => {
    const s = empty(arenaWith({ collected: have(4) }, { rule: 'valve' }, (b) => valve(b, 0, 2, Math.PI, [0, -4]))),
      R = s.rule as Valve;
    setEnemy(s, 0, -14, 'PATROL', Math.PI);
    s.player.place(0, 0, 0.9, Math.PI);
    lookAt(s, 0, 1.2, 1.74);
    s.tick(DT, NO_INPUT);
    expect(s.focus).toMatchObject({ kind: 'device', ok: true, key: 'prompt.valve' });
    press(s, 'interact');
    expect(R.clouds).toHaveLength(1);
    expect(s.enemy.hint).toMatchObject({ src: 'alarm' });
    run(s, 2);
    setEnemy(s, 0, -13, 'PATROL', 0);
    expect(s.enemy.sees(s.view())).toBe(false);
    s.tick(DT, NO_INPUT);
    expect(s.canSee).toBe(false);
    // Nicht sofort noch einmal
    press(s, 'interact');
    expect(R.clouds).toHaveLength(1);
    run(s, STEAM.dur + 1);
    expect(R.clouds).toHaveLength(0);
    setEnemy(s, 0, -13, 'PATROL', 0);
    expect(s.enemy.sees(s.view())).toBe(true);
  });
  it('03 Horn: waehrend des Signals tragen Schritte kaum, die Sicht bleibt', () => {
    /** Neue Sitzung bis zur gewuenschten Phase; der Beamte wird erst danach hinter den Spieler gestellt. */
    const at = (f: 'quiet' | 'signal' | 'horn'): GameSession => {
      const s = empty(arenaWith({ collected: have(5) }, { rule: 'horn', horn: [0, -20] })),
        R = s.rule as Horn,
        up = s.enemy.update.bind(s.enemy);
      s.enemy.update = () => undefined;
      run(s, HORN.period * 1.1, () => R.phase() === f);
      expect(R.phase()).toBe(f);
      s.enemy.update = up;
      return s;
    };
    const heard = (s: GameSession): boolean => {
      setEnemy(s, 0, 9, 'PATROL', 0);
      s.enemy.hint = null;
      s.player.place(0, 0, 0, 0);
      let h = false;
      s.bus.on('enemy', (e) => (h ||= e.e === 'told'));
      run(s, 1.5, () => h, { mz: -1, sprint: true });
      return h;
    };
    expect(heard(at('quiet'))).toBe(true);
    expect(at('signal').rule.sign()).toMatchObject({ key: 'rule.hornSoon' });
    const s = at('horn');
    expect(s.rule.sign()).toMatchObject({ key: 'rule.horn', good: true });
    expect(heard(s)).toBe(false);
    setEnemy(s, 0, -10, 'PATROL', 0);
    s.player.place(0, 0, 0, 0);
    expect(s.enemy.sees(s.view())).toBe(true);
  });
  it('04/09 Abschneiden: er laeuft zum Engpass in Laufrichtung und bezahlt die Wegzeit', () => {
    const s = empty(
        arenaWith(
          { collected: have(5) },
          {
            rule: 'bridges',
            cuts: [
              { x: -16, z: -6 },
              { x: 16, z: -6 },
            ],
          },
        ),
      ),
      ev: string[] = [];
    s.bus.on('enemy', (e) => ev.push(e.e));
    setEnemy(s, 0, 8, 'CHASE', Math.PI);
    Object.assign(s.enemy, { lx: 6, lz: -4, lvx: 2.6, lvz: 0, sinceSeen: 6 });
    s.player.place(-28, 0, -26, 0);
    const d0 = Math.hypot(16 - s.enemy.x, -6 - s.enemy.z);
    run(s, 20, () => ev.includes('cut'));
    expect(ev).toContain('cut');
    expect(s.rule).toBeInstanceOf(Cutoff);
    const t = run(s, 25, () => Math.hypot(s.enemy.x - 16, s.enemy.z + 6) < 1.2);
    expect(Math.hypot(s.enemy.x - 16, s.enemy.z + 6)).toBeLessThan(1.2);
    expect(t).toBeGreaterThan(d0 / 8);
  });
  it('05 Licht: im Kegel wird man frueher erkannt, aber nur mit freier Sicht', () => {
    const night: Partial<NightDef> = {
        rule: 'sweep',
        beams: [
          {
            src: [0, 14, 20],
            pts: [
              [0, 0],
              [0.1, 0],
            ],
            period: 20,
            r: 5,
          },
        ],
      },
      s = empty(arenaWith({ collected: have(5) }, night)),
      R = s.rule as Sweep;
    s.player.place(0, 0, 0, 0);
    run(s, 0.4);
    const lit = s.enemy.sightRange(s.view());
    expect(R.sign()).toMatchObject({ key: 'rule.beam' });
    s.player.place(12, 0, 0, 0);
    run(s, 0.4);
    expect(lit).toBeGreaterThan(s.enemy.sightRange(s.view()) * 1.8);
    // Hinter der Plakatwand erreicht das Licht niemanden
    expect(R.inside(0, 0, -20.6)).toBe(false);
  });
  it('06 Falscher Alarm: er glaubt ihn einmal, beim zweiten Mal prueft er erst die Abzweigung', () => {
    const s = empty(arenaWith({ collected: have(4) }, { rule: 'alarm' }, (b) => worksBell(b, b.frame(0, 2, Math.PI), [-14, -8], [14, -8]))),
      ev: string[] = [];
    s.bus.on('rule', (e) => ev.push(e.k));
    s.bus.on('enemy', (e) => ev.push(e.e));
    const ring = (): void => {
      s.player.place(0, 0, 0.8, Math.PI);
      lookAt(s, 0, 1.34, 1.88);
      s.tick(DT, NO_INPUT);
      expect(s.focus).toMatchObject({ kind: 'device', key: 'prompt.bell' });
      press(s, 'interact');
      s.player.place(-28, 0, 20, 0);
    };
    const goes = (x: number): number => {
      let m = 99;
      run(s, 14, () => {
        m = Math.min(m, Math.hypot(s.enemy.x - x, s.enemy.z + 8));
        return m < 1.6;
      });
      return m;
    };
    setEnemy(s, 0, -16, 'PATROL', Math.PI);
    ring();
    expect(ev).toContain('believed');
    expect(goes(-14)).toBeLessThan(1.6);
    run(s, 26);
    setEnemy(s, 0, -16, 'PATROL', Math.PI);
    ring();
    expect(ev).toContain('doubted');
    expect(goes(14)).toBeLessThan(1.6);
    expect(ev).not.toContain('doubt');
    run(s, 1.5, () => ev.includes('doubt'));
    expect(ev).toContain('doubt');
  });
  it('07 Menge: gehend und ohne Lampe uebersieht er einen aus der Ferne, rennend nicht', () => {
    const s = empty(arenaWith({ collected: have(4) }, { rule: 'crowd', crowd: [{ from: [-12, 0], to: [12, 0] }] })),
      R = s.rule as Crowd;
    s.player.place(0, 0, 0, 0);
    for (const x of [-1.2, 1.2]) civ(s, { x, z: 0.8, role: 'crowd', freeze: 99 });
    setEnemy(s, 0, -14, 'WATCH');
    s.tick(DT, NO_INPUT);
    expect(R.sign()).toMatchObject({ key: 'rule.crowd', good: true });
    expect(s.enemy.sees(s.view())).toBe(false);
    s.light.on = true;
    s.tick(DT, NO_INPUT);
    expect(R.sign()).toBeNull();
    expect(s.enemy.sees(s.view())).toBe(true);
    // Der Buswechsel bringt mehrere Pendler, die wirklich gehen
    s.civ.list = [];
    s.light.on = false;
    s.enemy.state = 'DORMANT';
    s.enemy.setStage = () => undefined;
    expect(s.civ.shift([-12, 0], [12, 0], 6)).toBe(true);
    const x0 = s.civ.list.map((c) => c.x);
    run(s, 6);
    expect(s.civ.list.filter((c, i) => c.x > x0[i] + 2).length).toBeGreaterThanOrEqual(3);
  });
  it('08 Boeen: eine angekuendigte Gruppe faellt aus, im Dunkeln sinkt seine Sichtweite', () => {
    const s = empty(
        arenaWith({ collected: have(4) }, { rule: 'gusts' }, (b) => {
          for (const g of [0, 1, 2]) b.lamp(b.frame(g * 20 - 20, 0), 0, 5, 0, [1, 1, 1], 30, 9, { group: 'gust' + g });
        }),
      ),
      R = s.rule as Gusts,
      ev: { k: string; g: number }[] = [];
    s.enemy.standDown();
    s.bus.on('rule', (e) => (e.k === 'gust' || e.k === 'gustSign') && ev.push({ k: e.k, g: e.group }));
    run(s, 80, () => R.phase().f === 'dark' && ev.length >= 2);
    const sign = ev.find((e) => e.k === 'gustSign')!,
      dark = ev.find((e) => e.k === 'gust')!;
    expect(dark.g).toBe(sign.g);
    const g = R.phase().g;
    expect(s.lampLevel(g)).toBe(0);
    expect(s.lampLevel((g + 1) % 3)).toBeGreaterThan(0.5);
    s.light.on = false;
    s.player.place(g * 20 - 20, 0, 0, 0);
    run(s, 0.6);
    expect(R.sight()).toBeLessThan(0.7);
    s.player.place(((g + 1) % 3) * 20 - 20, 0, 0, 0);
    run(s, 0.6);
    expect(R.sight()).toBe(1);
  });
  it('10 Archiv: der Wachplan nennt den Weg, der in dieser Nacht laenger unbeobachtet bleibt', async () => {
    const def = await entry(10)!.load(),
      { buildLevel } = await import('../../src/levels/types'),
      L = buildLevel(def),
      seen = new Set<number>();
    for (const seed of [1, 2, 3, 4, 5, 6, 7]) {
      const s = new GameSession(L, { seed, quiet: true }),
        plan = L.b.devices.find((d) => d.kind === 'plan')!;
      let r = -1;
      s.bus.on('rule', (e) => e.k === 'plan' && (r = e.route));
      expect(s.rule.use(plan)).toBe(true);
      expect(r).toBe((s.rule as Archive).quiet);
      seen.add(r);
    }
    expect(seen.size).toBe(2);
  });
});

describe('Geist: Blick, Abwenden, Treffer', () => {
  /** Geist 9 m vor dem Spieler; yaw/pitch in Grad relativ zum Geist. */
  const face = (yaw: number, pitch = 0, z = -9): GameSession => {
    const s = empty(arena({ collected: have(5) }));
    s.enemy.state = 'DORMANT';
    s.enemy.setStage = () => undefined;
    s.enemy.update = () => undefined;
    s.player.place(0, 0, 0, (yaw * Math.PI) / 180);
    s.player.pitch = (pitch * Math.PI) / 180;
    Object.assign(s.ghost, { state: 'STAND', x: 0, y: 0, z, t: 2, gaze: 0, perceived: 0, life: 60 });
    return s;
  };
  const until = (s: GameSession, st: string, max = 4): number => run(s, max, () => s.ghost.state === st);
  it('direkter Blick: nach 0,10 bis 0,16 s entschieden, hoechstens 0,2 s spaeter im Gesicht', () => {
    for (const z of [-3, -6, -9, -14, -18])
      for (const a of [0, 6, 11]) {
        const s = face(a, 0, z),
          t = until(s, 'SNAP');
        expect(t).toBeGreaterThan(0.1);
        expect(t).toBeLessThan(0.165);
        const u = until(s, 'HIT');
        expect(u, `${z} m, ${a} Grad`).toBeGreaterThanOrEqual(0.12);
        // Ziel 0,20 s, dazu hoechstens zwei Simulationsschritte
        expect(u, `${z} m, ${a} Grad`).toBeLessThanOrEqual(0.2 + 2 * DT + 1e-9);
      }
  });
  it('die Zeiten haengen nicht von der Bildrate ab: 30, 60 und 120 Bilder je Sekunde', () => {
    for (const fps of [30, 60, 120]) {
      const s = face(3);
      let acc = 0,
        frames = 0;
      // Wie in der Anwendung: gezeichnet wird je Bild, gerechnet in festen Schritten
      while (s.ghost.state !== 'HIT' && frames < 400) {
        acc += 1 / fps;
        while (acc >= DT - 1e-9) {
          s.tick(DT, NO_INPUT);
          acc -= DT;
        }
        frames++;
      }
      expect(frames / fps).toBeGreaterThan(0.24);
      expect(frames / fps).toBeLessThan(0.42);
    }
  });
  it('nach der Entscheidung hilft Wegsehen nicht mehr, eine Wand oder geschlossene Tuer schon', () => {
    const s = face(0);
    until(s, 'SNAP');
    s.player.yaw = Math.PI;
    until(s, 'HIT', 1);
    expect(s.ghost.state).toBe('HIT');
    // Hinter der Rueckwand (z = -20) steht er im Freien nicht mehr
    const c = face(0);
    until(c, 'RUSH');
    c.player.place(0, 0, -21.6, Math.PI);
    run(c, 1);
    expect(c.ghost.notes.at(-1)?.why).toBe('Deckung');
    expect(c.daze).toBe(0);
  });
  it('vom Rand 0,65 bis 1,1 s mit Warnung; hinter 45 Grad gar nicht', () => {
    for (const a of [14, 22, 34, 43]) {
      const s = face(a),
        t = until(s, 'NOTICE');
      expect(t, 'die Warnung kommt frueh').toBeLessThan(0.2);
      const u = t + until(s, 'SNAP');
      expect(u, `${a} Grad`).toBeGreaterThan(0.62);
      expect(u, `${a} Grad`).toBeLessThan(1.15);
    }
    expect(until(face(58), 'NOTICE', 6)).toBeGreaterThan(5.9);
  });
  it('vom Rand in die Mitte geblickt gilt sofort die kurze Frist', () => {
    const s = face(40);
    until(s, 'NOTICE');
    s.player.yaw = 0;
    expect(until(s, 'SNAP')).toBeLessThan(0.165);
  });
  it('den Blick leicht zu senken hilft wenig; nur die Beine im Bild ist kein direkter Blick', () => {
    for (const p of [-15, -25]) expect(until(face(0, p), 'SNAP')).toBeLessThan(0.2);
    const t = until(face(0, -38), 'SNAP');
    expect(t).toBeGreaterThan(0.5);
    expect(t).toBeLessThan(1.4);
  });
  it('hinter der Kamera, ausserhalb eines schmalen Hochformats, hinter Tuer oder Wand geschieht nichts', () => {
    expect(until(face(180), 'NOTICE', 6)).toBeGreaterThan(5.9);
    const s = face(38);
    s.fov.w = 0.45;
    expect(until(s, 'NOTICE', 6)).toBeGreaterThan(5.9);
    // Im Hochformat wirkt die Mitte unveraendert
    const h = face(4);
    h.fov.w = 0.3;
    h.fov.h = 0.62;
    expect(until(h, 'SNAP')).toBeLessThan(0.165);
    // Tuer 0 liegt bei z = 12, seitlich schliessen Waende an
    expect(until(face(180, 0, 16), 'SNAP', 3)).toBeGreaterThan(2.9);
  });
  it('waehrend Karte oder Gespraech laeuft keine Frist', () => {
    const s = face(0);
    s.covered = true;
    expect(until(s, 'SNAP', 3)).toBeGreaterThan(2.9);
    s.covered = false;
    expect(until(s, 'SNAP')).toBeLessThan(0.165);
  });
  it('am Rand bewusst abgewandt oder in Deckung: er loest sich auf; kurzes Zucken reicht nicht', () => {
    const s = face(40);
    until(s, 'NOTICE');
    s.player.yaw = GAZE.turn + 0.05;
    run(s, 0.12);
    s.player.yaw = (40 * Math.PI) / 180;
    run(s, 0.05);
    expect(s.ghost.state).toBe('NOTICE');
    s.player.yaw = GAZE.turn + 0.05;
    expect(until(s, 'FADE', 1)).toBeLessThan(0.4);
    const c = face(40);
    until(c, 'NOTICE');
    c.player.place(0, 0, -21.5, Math.PI);
    expect(until(c, 'FADE', 1)).toBeLessThan(0.4);
  });
  it('an der Grenze bleiben die Zustaende ruhig (Hysterese)', () => {
    const s = face(40);
    until(s, 'NOTICE');
    let flips = 0,
      was = s.ghost.state;
    for (let i = 0; i < 90; i++) {
      s.player.yaw = 1.14 + Math.sin(i * 1.7) * 0.07;
      s.tick(DT, NO_INPUT);
      if (s.ghost.state !== was) flips++;
      was = s.ghost.state;
    }
    // Hoechstens einmal: er loest sich auf und verschwindet dann
    expect(flips).toBeLessThanOrEqual(2);
  });
  it('waehrend des Treffers bleiben Blick und Gehen beim Spieler; rennen kann er erst nach dem Schock', () => {
    const s = face(0);
    until(s, 'HIT');
    const y = s.player.yaw,
      x = s.player.x,
      z = s.player.z;
    s.tick(DT, { ...NO_INPUT, mz: -1, sprint: true, lookX: 0.1 });
    expect(Math.abs(s.player.yaw - y)).toBeCloseTo(0.1, 2);
    expect(s.player.sprinting).toBe(false);
    run(s, HIT_TIME);
    expect(s.ghost.active).toBe(false);
    run(s, 0.5, () => false, { mz: -1, sprint: true });
    // Seit 0.16 nimmt der Schock den Sprint, nicht das Gehen (spirits.test.ts)
    expect(Math.hypot(s.player.x - x, s.player.z - z)).toBeGreaterThan(1);
    // Bild und Atem klingen in wenigen Sekunden ab, die Lampe kommt gleich wieder
    run(s, 5);
    expect([s.daze, s.lampOut <= 0]).toEqual([0, true]);
  });
  it('ein Treffer nahe der Miliz endet nicht in einer Kette aus Schreck und Festnahme', () => {
    const s = empty(arena({ collected: have(6) }));
    s.player.place(0, 0, 0, 0);
    Object.assign(s.ghost, { state: 'SNAP', x: 0, y: 0, z: -4, t: 0 });
    setEnemy(s, 0, 5, 'CHASE', Math.PI);
    run(s, 2, () => s.ghost.state === 'HIT' || !s.ghost.active);
    let ghosts = 0;
    s.bus.on('ghost', (e) => e.e === 'appear' && ghosts++);
    run(s, 8);
    expect(s.state).toBe('playing');
    expect(ghosts).toBe(0);
  });
  it('bleibt er ungesehen, wird der Grund festgehalten und ein sichtbarer Platz gewaehlt', () => {
    const s = empty(arena({ collected: have(5) }));
    s.enemy.update = () => undefined;
    s.enemy.state = 'DORMANT';
    s.player.place(0, 0, 0, 0);
    s.ghost.misses = 2;
    const e = { x: 0, y: 0, z: 0, ey: 1.64, yaw: 0, pitch: 0, zone: 0, vx: 0, vz: 0, hw: 0.9, hh: 0.62 };
    expect(s.ghost.appear(e)).toBe(true);
    expect(s.ghost.onScreen(e)).toBe(true);
    const h = face(180);
    run(h, 9);
    expect(h.ghost.notes.map((n) => n.why)).toContain('nie im Bild');
  });
});

describe('Passant und Zeuge', () => {
  const talk = (): GameSession => {
    const s = empty(arena({ collected: have(1), seed: 4 }));
    s.enemy.update = () => undefined;
    s.enemy.state = 'DORMANT';
    s.player.place(0, 0, 0, 0);
    const c = civ(s, {
      z: -9,
      role: 'commuter',
      path: [
        { x: 0, y: 0, z: -9 },
        { x: 0, y: 0, z: 0 },
      ],
      i: 1,
      pose: 'walk',
    });
    s.runner = c;
    s.clock.left = 2;
    return s;
  };
  it('ein Laeufer haelt auf etwa zwei Metern seitlich an und fragt; der Spieler behaelt Blick und Bewegung', () => {
    const s = talk(),
      ev: string[] = [];
    s.bus.on('line', (e) => ev.push(e.id));
    run(s, 8, () => !!s.talk);
    expect(s.talk).toMatchObject({
      who: 'commuter',
      a: 'A',
      b: 'B',
      dur: answerTime(s.talk!.line, [shortText('A'), shortText('B')], 'normal'),
    });
    expect(ev[0]).toMatch(/^PENDLER_0[13]$/);
    const c = s.civ.list[0],
      d = Math.hypot(c.x, c.z);
    expect(d).toBeGreaterThan(1.2);
    expect(d).toBeLessThan(2.7);
    const yaw = s.player.yaw;
    s.tick(DT, { ...NO_INPUT, lookX: 0.2, mz: -1 });
    expect(s.player.yaw).not.toBe(yaw);
  });
  it('Annehmen, Ablehnen, Zeitablauf und Weggehen beenden das Gespraech jeweils genau einmal', () => {
    const end = (f: (s: GameSession) => void): [string[], string[]] => {
      const s = talk(),
        how: string[] = [],
        said: string[] = [];
      s.bus.on('talk', (e) => how.push(e.how));
      run(s, 8, () => !!s.talk);
      s.bus.on('line', (e) => said.push(e.id));
      run(s, 0.4);
      f(s);
      run(s, 9);
      expect(s.talk).toBeNull();
      return [how, said];
    };
    expect(end((s) => s.tick(DT, { ...NO_INPUT, answer: 1 }))).toEqual([['open', 'a'], ['PENDLER_02']]);
    expect(end((s) => s.tick(DT, { ...NO_INPUT, answer: 2 }))).toEqual([['open', 'b'], ['PENDLER_02']]);
    expect(end(() => undefined)).toEqual([['open', 'time'], ['PENDLER_04']]);
    expect(end((s) => s.player.place(0, 0, 16, 0))[0]).toEqual(['open', 'left']);
  });
  it('E antwortet waehrend der Ansprache und oeffnet nicht die Taschen', () => {
    const s = talk();
    let inv = 0;
    s.bus.on('inventory', () => inv++);
    run(s, 8, () => !!s.talk);
    s.player.pitch = 0.9;
    press(s, 'interact');
    expect(inv).toBe(0);
    run(s, 0.5);
    press(s, 'interact');
    expect(s.talk).toBeNull();
    expect(inv).toBe(0);
  });
  it('bei unmittelbarer Gefahr loest sich das Gespraech sofort auf', () => {
    const s = talk(),
      how: string[] = [];
    s.bus.on('talk', (e) => how.push(e.how));
    run(s, 8, () => !!s.talk);
    setEnemy(s, 0, 8, 'CHASE', Math.PI);
    s.tick(DT, NO_INPUT);
    expect(how).toEqual(['open', 'danger']);
    expect(s.talk).toBeNull();
  });
  const wit = (o: Partial<Civilian>, extra: (s: GameSession) => void = () => {}): { s: GameSession; ev: string[] } => {
    const s = empty(arena({ collected: have(3) })),
      ev: string[] = [];
    s.enemy.setStage = () => undefined;
    civ(s, { x: -4, z: -12, yaw: Math.PI, trait: 'report', ...o });
    facePoster(s, 4);
    setEnemy(s, -20, 16, 'PATROL', 0);
    s.enemy.hint = null;
    extra(s);
    s.bus.on('line', (e) => ev.push(e.id));
    s.tick(DT, NO_INPUT);
    press(s, 'interact');
    expect(s.collected.size).toBe(4);
    return { s, ev };
  };
  it('mit Sicht: er haelt inne, zeigt, ruft; der Beamte erfaehrt nur die beobachtete Stelle', () => {
    const { s, ev } = wit({});
    const c = s.civ.list[0],
      at = { x: s.player.x, z: s.player.z };
    expect(c.act).toBe('notice');
    // Schon um die Ecke, bevor der Hinweis ankommt
    s.player.place(26, 0, 18, 0);
    run(s, 3, () => c.act === 'point');
    expect(c.act).toBe('point');
    expect(ev.some((e) => e.startsWith('ZEUGE'))).toBe(true);
    expect(s.enemy.hint).toMatchObject({ src: 'witness' });
    expect(Math.hypot(s.enemy.hint!.x - at.x, s.enemy.hint!.z - at.z)).toBeLessThan(5);
  });
  it('ohne Sicht: abgewandt, hinter einer Wand oder zu weit weg meldet niemand etwas', () => {
    for (const o of [
      { yaw: 0, x: -4, z: -10 },
      { x: -4, z: -26 },
      { x: 26, z: 14 },
    ]) {
      const { s, ev } = wit(o);
      run(s, 3);
      expect(ev.filter((e) => e.startsWith('ZEUGE'))).toEqual([]);
      expect(s.enemy.hint?.src).not.toBe('witness');
    }
  });
  it('manche wenden sich ab, einer warnt; keiner davon verraet den Spieler', () => {
    const q = wit({ trait: 'quiet' });
    run(q.s, 3);
    expect(q.ev).toEqual([]);
    const w = wit({ trait: 'warn' });
    run(w.s, 3);
    // Er sagt etwas, aber eine Warnung vor dem Beamten nur, wenn der wirklich da ist
    expect(w.ev.length).toBeGreaterThan(0);
    expect(w.ev.some((e) => e.startsWith('ZEUGE'))).toBe(false);
    for (const { s } of [q, w]) expect(s.enemy.hint?.src).not.toBe('witness');
  });
  it('auf jeder Karte laesst sich der Fluchtweg einzeichnen: fester Anfang, und jeder Weg endet an seinem Ausgang', async () => {
    const { buildLevel } = await import('../../src/levels/types'),
      { ALL_MAPS } = await import('../../src/levels');
    for (const q of ALL_MAPS) {
      const { b, def, nav: N } = buildLevel(await q.load()),
        from = def.night.from ?? b.posters.find((p) => p.n === 9);
      expect(from, `${q.num}: Anfang`).toBeTruthy();
      def.night.routes.forEach((r, i) => {
        const e = b.exits[i] ?? b.exit,
          at = (x: number, y: number, z: number): number => N.nearest(x, y, z, 2.5),
          v = r.via[r.via.length - 1],
          k = at(v[0], b.baseH(v[0], v[1]) + 0.2, v[1]),
          m = at(e.x, e.y, e.z);
        expect(k >= 0 && m >= 0, `${q.num}/${i}`).toBe(true);
        expect(N.distance(N.x[k], N.y[k], N.z[k], N.x[m], N.y[m], N.z[m]), `${q.num}/${i}: letztes Stueck`).toBeLessThan(95);
      });
    }
  }, 60_000);
  it('hoechstens zwei Ansprachen je Kapitel, mindestens 45 s auseinander, keine in der Endflucht', async () => {
    const { buildLevel } = await import('../../src/levels/types'),
      { Bot } = await import('../../src/gameplay/bot'),
      L = buildLevel(await entry(7)!.load());
    for (const seed of [11, 12]) {
      const s = new GameSession(L, { difficulty: 'easy', seed }),
        bot = new Bot(s),
        at: number[] = [];
      let asked = 0;
      s.bus.on('talk', (e) => {
        // Bewohner mit einer eigenen Frage und Kontrollen zaehlen gesondert (state.test, bureau.test)
        if (e.open?.who === 'ask') asked++;
        // Wer bei Bewohnern klingelt oder eintritt, hat das Gespraech selbst gesucht (who 'home', seit 0.17)
        else if (e.open && !['friend', 'kgb', 'home'].includes(e.open.who)) {
          at.push(s.time);
          expect(s.stage).toBeLessThan(9);
        }
      });
      while (s.time < 420 && s.state === 'playing') s.tick(DT, bot.step());
      expect(at.length).toBeLessThanOrEqual(2);
      if (at[1]) expect(at[1] - at[0]).toBeGreaterThanOrEqual(45);
      // Seit 0.16 spricht die Stadt den Spieler alle 25 bis 45 Sekunden an (folk.test.ts misst den Takt); eine Flut wird es nie
      expect(asked).toBeLessThanOrEqual(420 / 45 + 1);
    }
  });
});

describe('Mischa', () => {
  const near = (energy: number, o = {}): GameSession => {
    const s = empty(arena({ collected: have(2), ...o }));
    s.enemy.update = () => undefined;
    s.enemy.state = 'DORMANT';
    s.light.energy = energy;
    s.light.on = false;
    const F = s.friend;
    s.player.place(F.x + 1.7, 0, F.z, 0);
    lookAt(s, F.x, F.y + 1.35, F.z);
    s.tick(DT, NO_INPUT);
    return s;
  };
  const ask = (s: GameSession): void => {
    lookAt(s, s.friend.x, s.friend.y + 1.35, s.friend.z);
    s.tick(DT, NO_INPUT);
    expect(s.focus?.kind).toBe('friend');
    press(s, 'interact');
    run(s, 0.4);
  };
  it('gibt am Start bis zu 25 Punkte und zeigt den wirklichen Zugewinn vorher', () => {
    expect([gain(18), gain(80), gain(100), gain(49.6)]).toEqual([25, 20, 0, 25]);
    const s = near(18);
    ask(s);
    expect(s.talk).toMatchObject({ who: 'friend', a: 'help', gain: 25 });
    s.tick(DT, { ...NO_INPUT, answer: 1 });
    expect(Math.round(s.light.energy)).toBe(43);
    expect([s.friend.first, s.friend.second]).toEqual([true, false]);
    const t = near(80);
    ask(t);
    expect(t.talk).toMatchObject({ gain: 20 });
    t.tick(DT, { ...NO_INPUT, answer: 1 });
    expect(Math.round(t.light.energy)).toBe(100);
  });
  it('bei 100 bleibt die Hilfe erhalten, bei „Später“ auch', () => {
    const s = near(100);
    ask(s);
    expect(s.talk).toMatchObject({ line: 'MISCHA_05', a: null });
    s.tick(DT, { ...NO_INPUT, answer: 1 });
    run(s, 6);
    expect([s.friend.first, s.light.energy]).toEqual([false, 100]);
    s.light.energy = 30;
    ask(s);
    s.tick(DT, { ...NO_INPUT, answer: 2 });
    expect([s.friend.first, Math.round(s.light.energy)]).toEqual([false, 30]);
    ask(s);
    s.tick(DT, { ...NO_INPUT, answer: 1 });
    expect([s.friend.first, Math.round(s.light.energy)]).toEqual([true, 55]);
  });
  it('keine doppelte Belohnung: beim zweiten Mal nur ein Rat', () => {
    const s = near(10),
      h: string[] = [];
    ask(s);
    s.tick(DT, { ...NO_INPUT, answer: 1 });
    s.bus.on('hint', (e) => h.push(e.key));
    s.light.energy = 5;
    ask(s);
    expect(s.talk).toBeNull();
    expect(h).toEqual(['friend.tip']);
    expect(Math.round(s.light.energy)).toBe(5);
  });
  it('die Lampensperre bleibt nach der Annahme bestehen', () => {
    const s = near(60);
    s.light.cooldown = 4;
    ask(s);
    s.tick(DT, { ...NO_INPUT, answer: 1 });
    expect(s.light.cooldown).toBeGreaterThan(3);
  });
  it('Speichern und Laden halten die Nutzung fest, ein neuer Versuch setzt sie zurueck', () => {
    const s = near(40, { collected: have(3), seed: 99 });
    ask(s);
    s.tick(DT, { ...NO_INPUT, answer: 1 });
    const q = s.snapshot()!;
    expect(q).toMatchObject({ misha: { phase: 'start', first: true, second: false, met: true }, seed: 99 });
    const raw = JSON.stringify({ ...freshSave(), checkpoint: { level: 1, ...q, time: 12, difficulty: 'easy' } }),
      cp = parseSave(raw).data.checkpoint!;
    expect(cp).toMatchObject({ misha: { phase: 'start', first: true, second: false, met: true }, seed: 99 });
    const L = new GameSession(buildArena(), { ...cp, seed: cp.seed! });
    expect([L.friend.first, L.friend.second, L.variant.id, Math.round(L.light.energy)]).toEqual([true, false, s.variant.id, 65]);
    expect(arena({ seed: 100 }).friend.first).toBe(false);
  });
  it('alte Spielstaende ohne die neuen Felder laden mit sicheren Standardwerten', () => {
    const old = JSON.stringify({
      ...freshSave(),
      unlocked: [1, 2, 3],
      checkpoint: { level: 2, collected: have(3, 2), batteries: [0], time: 80, difficulty: 'easy' },
    });
    expect(parseSave(old).data.checkpoint).toMatchObject({
      level: 2,
      seed: null,
      energy: 100,
      misha: { phase: 'start', first: false, second: false, met: false },
      tally: { stuns: 0, escapes: 0, talks: 0 },
    });
    // Bis 0.10.0 gab es einen Vorrat zu 50 Punkten: war er verbraucht, gilt das fuer beide neuen
    const used = JSON.parse(old) as { checkpoint: Record<string, unknown> };
    used.checkpoint.helped = true;
    expect(parseSave(JSON.stringify(used)).data.checkpoint!.misha).toMatchObject({ first: true, second: true, met: true });
  });
  it('wer nach der Hilfe den aelteren Kontrollpunkt laedt, bekommt sie nicht zweimal', () => {
    const m = new Map<string, string>(),
      st = new SaveStore({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) });
    st.checkpoint({
      level: 1,
      collected: have(3),
      batteries: [],
      time: 1,
      difficulty: 'easy',
      seed: 1,
      energy: 40,
      misha: { phase: 'start', first: false, second: false, met: false },
      tally: { stuns: 0, escapes: 0, talks: 0, feat: 0, items: 0 },
      gear: { body: null, kit: null },
      spent: { spare: false, vest: false },
    });
    st.helped(1, 65, { phase: 'start', first: true, second: false, met: true });
    expect(st.data.checkpoint).toMatchObject({ misha: { first: true, second: false }, energy: 65 });
  });
  it('steht nie im Weg und ist kein Schutz', () => {
    const s = near(50),
      F = s.friend;
    s.player.place(F.x + 3, 0, F.z, Math.PI / 2);
    run(s, 2.2, () => false, { mz: -1 });
    expect(s.player.x).toBeLessThan(F.x + 0.6);
    const q = arena({ collected: have(5) });
    q.player.place(q.friend.x + 1.2, 0, q.friend.z, 0);
    setEnemy(q, q.friend.x + 2, q.friend.z, 'CHASE');
    run(q, 3, () => q.state === 'capture');
    expect(q.state).toBe('capture');
  });
});

describe('Abschluss', () => {
  it('der Ausgang loest genau einmal aus, stoppt die Uhr und raeumt Gefahren und Gespraeche ab', () => {
    const s = arena({ collected: have(9) });
    let n = 0;
    s.bus.on('complete', () => n++);
    s.player.place(0, 0, 25.2, Math.PI);
    setEnemy(s, 0, 22, 'CHASE', 0);
    s.enemy.grace = 9;
    run(s, 3, () => s.state === 'complete', { mz: -1 });
    expect([s.state, n]).toEqual(['complete', 1]);
    const t = s.time;
    run(s, 2, () => false, { interact: true, mz: -1 });
    expect([n, s.time, s.enemy.visible, s.ghost.active, s.talk]).toEqual([1, t, false, false, null]);
  });
  it('zaehlt nur gemessene Werte: Blendungen und knapp abgeschuettelte Jagden', () => {
    const s = empty(arena({ collected: have(5) }));
    s.player.place(0, 0, 0, 0);
    setEnemy(s, 0, -4, 'CHASE');
    s.enemy.grace = 5;
    s.light.on = true;
    lookAt(s, s.enemy.x, 1.45, s.enemy.z);
    s.tick(DT, NO_INPUT);
    flash(s, 'light');
    expect(s.tally.stuns).toBe(1);
    s.enemy.state = 'PATROL';
    idle(s, 0.1);
    expect(s.tally.escapes).toBe(1);
    idle(s, 0.5);
    expect(s.tally.escapes).toBe(1);
  });
});

describe('Sprachmanifest', () => {
  it('jede Zeile hat Stimme, russischen Text und Untertitel; Kennungen sind eindeutig', () => {
    expect(new Set(LINES.map((l) => l.id)).size).toBe(LINES.length);
    for (const l of LINES) {
      expect(l.ru).toMatch(/[А-Яа-яЁё]/);
      expect(l.de.length * l.en.length).toBeGreaterThan(0);
    }
    expect(line('PENDLER_01').ru).toBe('Слушайте, последний автобус уже ушёл?');
    expect(() => line('XX')).toThrow();
  });
});

describe('Gangzyklus', () => {
  it('haelt den Standfuss am Boden fest und wechselt nie beide Fuesse zugleich ab', async () => {
    const { legAt, contact } = await import('../../src/animations/rig');
    for (const [run, step] of [
      [0, 0.76],
      [1, 1.5],
    ] as const) {
      const at = (u: number) => legAt(Math.PI / 2 + u * Math.PI, step, run),
        x0 = at(0).x;
      for (let i = 0; i < 40; i++) {
        const u = (contact(run) * i) / 40,
          q = at(u);
        expect(q.down).toBe(true);
        // Ort des Fusses in der Welt = Ort im Koerper + zurueckgelegter Weg
        expect(q.x + step * u).toBeCloseTo(x0, 6);
      }
      // Kein Sprung zwischen Schwung und Aufsetzen
      expect(Math.abs(at(1.9999).x - at(2).x)).toBeLessThan(0.002);
      expect(Math.abs(at(0.9999).x - at(1.0001).x)).toBeLessThan(0.002);
    }
  });
});
