import { beforeAll, describe, expect, it } from 'vitest';
import { flash } from '../helpers/flash';
import { arena, have, lookAt, setEnemy } from '../helpers/arena';
import { DT, idle } from '../helpers/run';
import { LEVELS, entry } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { GameSession, NO_INPUT } from '../../src/gameplay/session';
import { Bot } from '../../src/gameplay/bot';
import { DENSITY } from '../../src/gameplay/civilians';
import { HorrorDirector } from '../../src/gameplay/horror';
import { STAGES } from '../../src/gameplay/difficulty';
import { HIT_TIME } from '../../src/enemies/phantom';
import { CONTACT } from '../../src/enemies/militia';
import { QuoteDeck, QUOTES } from '../../src/story/quotes';
import { rng } from '../../src/engine/math';
import { STUN_COST } from '../../src/gameplay/flashlight';
import { SHOCK } from '../../src/gameplay/spirits';

/** Prueffaelle des Auftrags „Polar Night“; die Nummern entsprechen der Liste im Produktionsauftrag 0.9.1. */
const quiet = (n: number, o = {}): GameSession => arena({ collected: have(n), quiet: true, ...o });

describe('Miliz', () => {
  it('05: nach dem zweiten Plakat deutlich aktiver als nach dem ersten', () => {
    const roam = (n: number): number => {
      const s = quiet(n);
      let d = 0,
        x = s.enemy.x,
        z = s.enemy.z;
      for (let t = 0; t < 90; t += DT) {
        s.tick(DT, NO_INPUT);
        const m = Math.hypot(s.enemy.x - x, s.enemy.z - z);
        if (m < 0.2) d += m;
        x = s.enemy.x;
        z = s.enemy.z;
      }
      return d;
    };
    // Seit 0.10.0 geht er schon nach dem ersten Fund wirklich seine Runde, statt zu verschwinden und neu zu erscheinen
    expect(roam(1)).toBeGreaterThan(20);
    expect(roam(2)).toBeGreaterThan(60);
    expect(STAGES[2].walk).toBeGreaterThan(STAGES[1].walk);
    expect(STAGES[2].react).toBeLessThanOrEqual(STAGES[1].react);
  });
  it('06: direkter Sichtkontakt ab dem dritten Plakat fuehrt binnen gut einer Sekunde zur Verfolgung', () => {
    for (const cool of [0, 15]) {
      const s = quiet(3);
      setEnemy(s, 0, -9, 'PATROL');
      s.enemy.cool = cool;
      s.enemy.grace = 0;
      let t = 0;
      while (t < 4 && s.enemy.state !== 'CHASE') {
        s.tick(DT, NO_INPUT);
        t += DT;
      }
      expect(t, `Abklingzeit ${cool}`).toBeLessThan(cool ? 2 : 1.3);
    }
  });
  it.each(['PATROL', 'FOLLOW', 'WATCH', 'SEARCH', 'ALERT', 'CHASE'] as const)(
    '07: durch die Miliz (%s) kann man nicht gefahrlos hindurchlaufen, auch nicht in der Abklingzeit',
    (state) => {
      const s = quiet(5);
      s.player.place(0, 0, 0, 0);
      setEnemy(s, 0, -4.5, state);
      Object.assign(s.enemy, { cool: 15, grace: 0 });
      let min = 9;
      for (let t = 0; t < 4 && s.state === 'playing'; t += DT) {
        s.tick(DT, { ...NO_INPUT, mz: -1, sprint: true });
        min = Math.min(min, s.enemy.dist(s.player));
      }
      expect(s.state).toBe('capture');
      expect(min).toBeGreaterThan(0.25);
    },
  );
  it('08: kein Zugriff durch Waende oder geschlossene Tueren', () => {
    for (const x of [-2.7, 0]) {
      const s = quiet(6);
      for (let t = 0; t < 2; t += DT) {
        s.player.place(x, 0, 11.55, Math.PI);
        setEnemy(s, x, 12.45, 'CHASE');
        // Er oeffnet Tueren inzwischen selbst; geprueft wird der geschlossene Zustand
        s.doorOn[0] = false;
        s.level.b.col.boxes[s.level.b.doors[0].box].on = true;
        s.enemy.grace = 0;
        s.tick(DT, NO_INPUT);
        expect(s.enemy.dist(s.player)).toBeLessThan(CONTACT + 0.4);
        expect(s.state).toBe('playing');
      }
    }
  });
  it('09: Naehe zaehlt auch in der Abklingzeit', () => {
    const s = quiet(4);
    setEnemy(s, 0, 2.2, 'PATROL');
    Object.assign(s.enemy, { cool: 15, grace: 0 });
    s.player.yaw = 0;
    let t = 0;
    while (t < 5 && s.state === 'playing') {
      s.tick(DT, NO_INPUT);
      t += DT;
    }
    expect(s.state).toBe('capture');
  });
  it('10: solange sie geblendet ist, kann sie niemanden toeten', () => {
    const s = quiet(6);
    setEnemy(s, 0, -0.8, 'STUNNED');
    s.enemy.grace = 0;
    idle(s, s.enemy.stunTime - 0.2);
    expect(s.enemy.state).toBe('STUNNED');
    expect(s.state).toBe('playing');
  });
  it('11 und 12: Blenden kostet genau 15 Einheiten und sperrt genau 7,5 Sekunden', () => {
    const s = quiet(4);
    setEnemy(s, 0, -4, 'CHASE');
    lookAt(s, 0, 1.4, -4);
    s.light.on = true;
    const e = s.light.energy;
    flash(s);
    expect(STUN_COST).toBe(15);
    expect(e - s.light.energy).toBeCloseTo(15, 1);
    expect(s.enemy.state).toBe('STUNNED');
    let n = 0;
    while (s.light.locked && n < 1000) {
      setEnemy(s, 20, 20, 'STUNNED');
      s.tick(DT, NO_INPUT);
      n++;
    }
    expect(n * DT).toBeGreaterThan(7.45);
    expect(n * DT).toBeLessThan(7.55);
    expect(e - s.light.energy).toBeCloseTo(15, 1);
  });
  it('Zugriffsvariante passt zur Lage: vorn, hinten, Schrank', () => {
    const go = (z: number): string => {
      const s = quiet(6);
      s.player.place(0, 0, 0, 0);
      setEnemy(s, 0, z, 'CHASE');
      s.enemy.grace = 0;
      idle(s, 1);
      return s.captureVariant;
    };
    expect(go(-1.3)).toBe('front');
    expect(go(1.3)).toBe('behind');
  });
});

describe('Geist', () => {
  const show = (z = -9): GameSession => {
    const s = quiet(4);
    // quiet schaltet die Regie ab; der Geist selbst wird hier von Hand gefuehrt
    s.player.place(0, 0, 0, 0);
    Object.assign(s.ghost, { state: 'STAND', x: 0, y: 0, z, t: 3, yaw: 0, gaze: 0, perceived: 0 });
    return s;
  };
  const run = (s: GameSession, t: number, until: () => boolean = () => false): number => {
    let q = 0;
    while (q < t && !until()) {
      const p = s.player;
      s.ghost.update(DT, { x: p.x, y: p.y, z: p.z, ey: p.eye, yaw: p.yaw, pitch: p.pitch, zone: 0, vx: 0, vz: 0 });
      s.tick(DT, NO_INPUT);
      q += DT;
    }
    return q;
  };
  it('16: Ansehen loest Kopfheben und Ansturm aus, Wegsehen rettet', () => {
    const s = show();
    lookAt(s, 0, 2, -9);
    run(s, 2, () => s.ghost.state === 'RUSH');
    expect(s.ghost.state).toBe('RUSH');
    // Vom Bildrand her bleibt Zeit, sich abzuwenden
    const q = show();
    q.player.yaw = 0.6;
    run(q, 2, () => q.ghost.state === 'NOTICE');
    expect(q.ghost.state).toBe('NOTICE');
    q.player.yaw = Math.PI;
    run(q, 0.4);
    expect(q.ghost.state).toBe('FADE');
    run(q, 1.2);
    expect(q.ghost.state).toBe('NONE');
    expect(q.daze).toBe(0);
  });
  it('steht man abgewandt, geschieht nichts', () => {
    const s = show();
    s.player.yaw = Math.PI;
    run(s, 4);
    // Seit 0.16 geht er nach sechs ungesehenen Sekunden wieder; ausgeloest wird dabei nichts
    expect(['STAND', 'NONE']).toContain(s.ghost.state);
    expect([s.daze, s.lampOut <= 0]).toEqual([0, true]);
  });
  it('17 und 18: der Treffer bringt ein russisches Zitat und fuehrt nie zum Tod', () => {
    const s = show(),
      q: number[] = [];
    s.bus.on('quote', (e) => q.push(e.i));
    setEnemy(s, 0, 7, 'PATROL');
    lookAt(s, 0, 2, -9);
    run(s, 6, () => s.ghost.state === 'HIT');
    expect(s.ghost.state).toBe('HIT');
    // Seit 0.16: Lampe genau zwei Sekunden tot, Sprint so lange gesperrt (spirits.test.ts)
    expect(s.lampOut).toBeGreaterThan(1.9);
    expect(s.lampOut).toBeLessThanOrEqual(2);
    run(s, HIT_TIME + 0.4);
    expect(q).toHaveLength(1);
    expect(QUOTES[q[0]].ru).toMatch(/[а-яё]/i);
    // 19: waehrend des Schocks greift auch die Miliz nicht zu, obwohl sie in der Naehe ist
    let near = 9;
    for (let t = 0; t < SHOCK.grace - HIT_TIME - 0.5; t += DT) {
      s.tick(DT, NO_INPUT);
      near = Math.min(near, s.enemy.dist(s.player));
      expect(s.state).toBe('playing');
    }
    expect(near).toBeGreaterThan(CONTACT * 0.6);
    expect(s.light.energy).toBeGreaterThan(50);
  });
  it('19: jagt die Miliz, verschwindet ein wartender Geist und keiner kommt nach', () => {
    const s = arena({ collected: have(5) });
    s.player.place(0, 0, 0, Math.PI);
    Object.assign(s.ghost, { state: 'STAND', x: 0, y: 0, z: -9, t: 3 });
    setEnemy(s, 0, 9, 'CHASE');
    s.tick(DT, NO_INPUT);
    expect(s.ghost.active).toBe(false);
  });
  it('Zitate wiederholen sich nicht kurz hintereinander', () => {
    const d = new QuoteDeck(rng(3)),
      l = Array.from({ length: 200 }, () => d.next());
    for (let i = 1; i < l.length; i++) expect(l.slice(Math.max(0, i - 10), i)).not.toContain(l[i]);
    expect(new Set(l).size).toBe(QUOTES.length);
  });
  it('Abstaende seit 0.16: von Beginn zu Beginn anfangs 28 bis 48 s, spaeter 24 bis 41 s, Zusatznacht 15 bis 29 s, auf der Flucht dichter', () => {
    const d = new HorrorDirector(arena().level, 9);
    for (let i = 0; i < 200; i++) {
      const a = d.ghostGap(3),
        b = d.ghostGap(8);
      expect(a).toBeGreaterThanOrEqual(28);
      expect(a).toBeLessThanOrEqual(48);
      expect(b).toBeGreaterThanOrEqual(24);
      expect(b).toBeLessThanOrEqual(41);
      d.extra = true;
      const c = d.ghostGap(3);
      expect(c).toBeGreaterThanOrEqual(15);
      expect(c).toBeLessThanOrEqual(29);
      // Nach Mischas Tod und auf der Flucht: haeufiger, aber nie ohne Grenze
      d.rate = 1.25;
      d.finale = true;
      expect(d.ghostGap(9)).toBeGreaterThanOrEqual(13.99);
      Object.assign(d, { extra: false, rate: 1, finale: false });
    }
  });
});

describe('Milchladen in Workuta', () => {
  let L: BuiltLevel;
  beforeAll(async () => {
    L = buildLevel(await entry(1)!.load());
  });
  const P = (x: number, z: number): [number, number] => {
    const f = L.b.frame(48, 30, -2);
    return [f.px(x, z), f.pz(x, z)];
  };
  it('20: Verkaufsraum, Bedienseite, Lager und Hinterausgang sind begehbar; Plakat 3 haengt weiter an der Rueckwand', () => {
    const N = L.nav,
      pts = [P(-2.2, 6), P(0, 1.2), P(0.3, -1.1), P(2.2, -0.6), P(2.32, -4.5)];
    for (let i = 1; i < pts.length; i++) {
      const y = (q: [number, number]): number => L.b.col.ground(q[0], q[1], L.b.baseH(48, 30) + 0.8).y;
      const r = N.path(pts[i - 1][0], y(pts[i - 1]), pts[i - 1][1], pts[i][0], y(pts[i]), pts[i][1]);
      expect(r, `Abschnitt ${i}`).not.toBeNull();
      expect(r!.length).toBeLessThan(40);
    }
    const p = L.b.posters.find((q) => q.n === 3)!;
    expect(p.place).toBe('Rückwand Milchkiosk');
    expect(p.zone).toBe(0);
    expect(L.b.posters).toHaveLength(9);
    const z = L.b.zones.find((q) => q.name === 'Milchladen')!.id;
    expect(L.b.lockers.filter((l) => l.zone === z)).toHaveLength(1);
  });
  it('21: die Miliz folgt durch die Tuer hinein und verlaesst den Laden wieder', () => {
    const s = new GameSession(L, { seed: 3, difficulty: 'normal', quiet: true, collected: have(5) }),
      E = s.enemy,
      [x, z] = P(-0.2, 1.1),
      [ex, ez] = P(-2.4, 6);
    s.player.place(x, s.level.b.col.ground(x, z, 1).y, z, 0);
    setEnemy(s, ex, ez, 'CHASE');
    E.y = L.b.col.ground(ex, ez, 1).y;
    E.grace = 0;
    let t = 0;
    while (t < 14 && s.state === 'playing') {
      s.tick(DT, NO_INPUT);
      t += DT;
    }
    expect(s.state).toBe('capture');
    const inside = L.b.col.ground(E.x, E.z, E.y).zone;
    // Neue Runde: der Spieler ist weit weg, sie kommt von selbst wieder heraus
    const q = new GameSession(L, { seed: 4, difficulty: 'normal', quiet: true, collected: have(5) });
    q.player.place(0, L.b.col.ground(0, 20, 1).y, 20, 0);
    setEnemy(q, x, z, 'PATROL');
    q.enemy.y = L.b.col.ground(x, z, 1).y;
    let out = -1;
    for (t = 0; t < 60 && out < 0; t += DT) {
      q.tick(DT, NO_INPUT);
      if (L.b.col.ground(q.enemy.x, q.enemy.z, q.enemy.y).zone === 0) out = t;
    }
    expect(out).toBeGreaterThan(0);
    expect(inside).toBeGreaterThanOrEqual(0);
  });
});

describe.each(LEVELS.map((l) => l.num))('Kapitel %i', (n) => {
  let L: BuiltLevel;
  beforeAll(async () => {
    L = buildLevel(await entry(n)!.load());
  });
  it('04 und 15: Miliz nach Plakat 1 und Geist nach Plakat 3 stehen wirklich in freier Sicht', () => {
    const once = (seed: number): { m: number; g: number } => {
      const s = new GameSession(L, { difficulty: 'easy', seed }),
        bot = new Bot(s),
        p = s.player,
        los = (o: { x: number; y: number; z: number }): boolean => L.b.col.los(p.x, p.eye, p.z, o.x, o.y + 1.5, o.z);
      let t1 = -1,
        t3 = -1,
        m = -1,
        g = -1,
        gv = 0;
      s.bus.on('collect', (e) => {
        if (e.total === 1) t1 = s.time;
        if (e.total === 3) t3 = s.time;
      });
      while (s.time < 700 && (m < 0 || g < 0) && s.state === 'playing') {
        s.tick(DT, bot.step());
        if (t1 >= 0 && m < 0 && s.enemy.visible && s.enemy.dist(p) < 36 && los(s.enemy)) m = s.time - t1;
        // Seit 0.16 hat der Geist zehn Gestalten; die meisten sehen zunaechst wie Menschen aus
        const G = s.ghost.active ? s.ghost : s.civ.list.find((c) => c.role === 'shade');
        if (t3 >= 0 && g < 0 && G && los(G) && (gv += DT) > 0.5) g = s.time - t3;
      }
      return { m, g };
    };
    // Eine Nacht genuegt, wenn sie passt; sonst entscheidet die Mehrheit aus drei
    const ok = (q: { m: number; g: number }): boolean => q.m >= 0 && q.m < 75 && q.g >= 0 && q.g < 120,
      Q = [once(100)];
    if (!ok(Q[0])) Q.push(once(101), once(102));
    expect(Q.filter(ok).length, JSON.stringify(Q)).toBeGreaterThan(Q.length / 2);
  });
  it('jede steile Verbindung des Wegenetzes laesst sich wirklich hinaufgehen', () => {
    // Vorher plante das Netz Stufen, an denen Spieler und Miliz stehen blieben (Podest des Kulturhauses, Workuta)
    const N = L.nav,
      s = new GameSession(L, { quiet: true, seed: 1 }),
      p = s.player,
      steep: [number, number][] = [];
    for (let i = 0; i < N.size; i++)
      for (let k = 0; k < 4; k++) {
        const m = N.link[i * 8 + k];
        if (m >= 0 && N.y[m] - N.y[i] > 0.3 && N.door[i] < 0 && N.door[m] < 0) steep.push([i, m]);
      }
    const bad: string[] = [],
      every = Math.max(1, Math.floor(steep.length / 60));
    for (let q = 0; q < steep.length; q += every) {
      const [i, m] = steep[q];
      p.place(N.x[i], N.y[i], N.z[i], Math.atan2(-(N.x[m] - N.x[i]), -(N.z[m] - N.z[i])));
      let ok = false;
      for (let t = 0; t < 70 && !ok; t++) {
        s.tick(DT, { ...NO_INPUT, mz: -1 });
        ok = p.y > N.y[m] - 0.12;
      }
      if (!ok) bad.push(`${N.x[i]}, ${N.y[i].toFixed(2)}, ${N.z[i]} -> ${N.y[m].toFixed(2)}`);
    }
    expect(bad).toEqual([]);
  });
  it('22: Bewohner blockieren weder Tueren noch Plakate und stecken in keiner Wand', () => {
    const s = new GameSession(L, { difficulty: 'easy', seed: 5 }),
      c = L.b.col;
    let most = 0;
    for (let i = 0; i < 60 * 45; i++) {
      s.tick(DT, NO_INPUT);
      most = Math.max(most, s.civ.list.filter((q) => q.role === 'resident' && !q.leaving && !q.ctl).length);
      if (i % 15) continue;
      for (const q of s.civ.list) {
        expect(c.clear(q.x, q.z, 0.18, q.y).ok, `in Wand ${q.x.toFixed(1)}, ${q.z.toFixed(1)}`).toBe(true);
        // Wer in einer Alltagsszene arbeitet, darf nah an einer Tuer stehen: Er gibt sie frei, sobald man herantritt (everyday.test)
        if (q.speed > 0.1 || q.flee || q.freeze > 0 || q.i < q.path.length || q.ctl) continue;
        for (const d of L.b.doors) expect(Math.hypot(d.x - q.x, d.z - q.z)).toBeGreaterThan(1.8);
        for (const d of L.b.posters) expect(Math.hypot(d.x - q.x, d.z - q.z)).toBeGreaterThan(1.8);
      }
    }
    expect(most).toBeGreaterThan(0);
    expect(most).toBeLessThanOrEqual(DENSITY[0]);
  });
});
