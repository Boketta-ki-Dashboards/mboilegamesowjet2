import { beforeAll, describe, expect, it } from 'vitest';
import { posterId } from '../../src/gameplay/progress';
import { CAMP, drawn, EAR, FINALE, LANDING, TRAIL } from '../../src/gameplay/pursuit';
import { GameSession, NO_INPUT } from '../../src/gameplay/session';
import { Runner } from '../../src/gameplay/runner';
import { entry } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { arena, arenaWith, have, setEnemy } from '../helpers/arena';

/** Faire Verfolgung (0.17, Auftrag §2): Sichtverlust, Gehoer, kein Belagern, ablesbares Verhalten. */
const DT = 1 / 60;
let odesa: BuiltLevel;
const stand = (seed: number, difficulty: 'easy' | 'normal' | 'hard' = 'normal'): GameSession =>
  new GameSession(odesa, { seed, difficulty, plan: null, quiet: true, mission: { step: 4, v: { ver: 2 } } });
beforeAll(async () => {
  odesa = buildLevel(await entry(14)!.load());
}, 60_000);

describe('Odessa: letztes Ziel am Kran', () => {
  it('ohne Sicht und Hinweis steht kein Beamter laenger als zwoelf Sekunden am Hebel, und die Stelle wird wirklich frei', () => {
    for (const seed of [3, 41, 88]) {
      const s = stand(seed),
        t = s.rounds.targets()[0],
        N = odesa.nav;
      expect(t, 'Ziel am Kranstand').toBeTruthy();
      let far = 0;
      for (let i = 0, b = 0; i < N.size; i += 9) {
        const q = Math.hypot(N.x[i] - t.x, N.z[i] - t.z);
        if (q > b && !odesa.sealed[i]) {
          b = q;
          far = i;
        }
      }
      s.player.place(N.x[far], N.y[far], N.z[far], 0);
      // Beide beginnen am Ziel: die Lage aus dem Spieltest
      s.foes.forEach((E, i) => {
        const k = N.nearest(t.x + (i ? 2 : -2), t.y, t.z, 4);
        Object.assign(E, { x: N.x[k], y: N.y[k], z: N.z[k], state: 'PATROL', wait: 1 });
      });
      const stay = [0, 0],
        most = [0, 0];
      let free = 0;
      for (let k = 0; k < 60 * 150; k++) {
        for (const E of s.foes) E.grace = 1;
        s.tick(DT, { ...NO_INPUT, crouch: true });
        s.foes.forEach((E, i) => {
          const near = Math.hypot(E.x - t.x, E.z - t.z) < CAMP.zone && Math.abs(E.y - t.y) < 3;
          stay[i] = near ? stay[i] + DT : 0;
          most[i] = Math.max(most[i], stay[i]);
        });
        if (!stay[0] && !stay[1]) free += DT;
      }
      // Grenze plus der Weg aus dem Umkreis hinaus
      for (const q of most) expect(q).toBeLessThan(CAMP.stay[1] + 7);
      expect(free, `Start ${seed}`).toBeGreaterThan(150 * 0.6);
    }
  }, 60_000);
  it('ein frischer Hinweis rechtfertigt das Bleiben, ein alter nicht', () => {
    const s = arena({ collected: have(6) }),
      E = s.enemy,
      w = (E as unknown as { w: { targets(): unknown } }).w;
    w.targets = () => [{ x: 0, y: 0, z: 0 }];
    s.player.place(-25, 0, 25, 0);
    setEnemy(s, 1, 1, 'PATROL', 0);
    const seen: string[] = [];
    s.bus.on('enemy', (e) => seen.push(e.e));
    for (let t = 0; t < CAMP.stay[1] + 2; t += DT) {
      Object.assign(E, { grace: 1, wait: 5, hint: { x: 2, y: 0, z: 2, age: 1, src: 'sound' } });
      s.tick(DT, NO_INPUT);
    }
    expect(seen).not.toContain('moveon');
    for (let t = 0; t < 2 && !seen.includes('moveon'); t += DT) {
      Object.assign(E, { grace: 1, wait: 5, hint: { x: 2, y: 0, z: 2, age: 20, src: 'sound' } });
      s.tick(DT, NO_INPUT);
    }
    expect(seen).toContain('moveon');
    expect(E.state).toBe('PATROL');
  });
  it('wer zweimal blendet und die Sicht bricht, wird ihn los', () => {
    let free = 0;
    for (let r = 0; r < 8; r++) {
      const s = stand(400 + r * 53),
        N = odesa.nav,
        g = s.rounds.targets()[0],
        k = N.nearest(g.x, g.y, g.z, 4),
        R = new Runner(s, r, 2);
      s.player.place(N.x[k], N.y[k], N.z[k], 0);
      const f = N.nearest(g.x - 8, g.y, g.z, 5);
      Object.assign(s.foes[0], { x: N.x[f], y: N.y[f], z: N.z[f], state: 'PATROL' });
      s.foes[0].hunts(s.player);
      let calm = 0;
      for (let t = 0; t < 120 && s.state === 'playing' && calm < 4; t += DT) {
        s.tick(DT, R.step());
        calm = s.foes.some((o) => !['patrol', 'return', 'away'].includes(o.mood) && o.hot > 0) ? 0 : calm + DT;
      }
      if (calm >= 4) free++;
    }
    expect(free).toBeGreaterThanOrEqual(4);
  }, 60_000);
});

describe('Sichtverlust', () => {
  it.each(['easy', 'normal', 'hard'] as const)('%s: nachsetzen, suchen, aufgeben innerhalb der Spannen', (d) => {
    for (const n of [3, 6, 8]) {
      // Eine Wand trennt beide; der Spieler bewegt sich nicht und ist nicht zu hoeren
      const s = arenaWith({ quiet: true, difficulty: d, collected: have(n), plan: null }, {}, (b) =>
          b.solid(b.frame(0, 0, 0, 0), 0, 5, 40, 0.4, 0, 3.4),
        ),
        E = s.enemy;
      s.player.place(-14, 0, 9, 0);
      setEnemy(s, 6, -6, 'CHASE', 0);
      Object.assign(E, { lx: 10, ly: 0, lz: 2, sinceSeen: 0.1, grace: 0 });
      // Keine Abkuerzung: geprueft wird der gerade Ablauf
      (E as unknown as { ambush(): boolean }).ambush = () => false;
      let lost = -1,
        up = -1,
        t = 0;
      const moods = new Set<string>();
      let closet = false;
      for (; t < 60 && up < 0; t += DT) {
        s.tick(DT, { ...NO_INPUT, crouch: true });
        moods.add(E.mood);
        if (E.state === 'LOCKER_INVESTIGATE') closet = true;
        if (lost < 0 && E.state === 'SEARCH') lost = t;
        if (lost >= 0 && E.mood === 'return') up = t;
      }
      const T = TRAIL[d];
      expect(lost, `${d} ${n}: nachgesetzt`).toBeLessThanOrEqual(T.follow[1] + T.ear + 0.3);
      expect(up - lost, `${d} ${n}: gesucht`).toBeGreaterThan(T.search[0] * 0.9);
      expect(up - lost, `${d} ${n}: gesucht`).toBeLessThan(T.search[1] * 1.15 + (closet ? 7 : 0));
      for (const m of ['lastKnown', 'search', 'return']) expect([...moods]).toContain(m);
      expect(E.hot).toBe(0);
    }
  });
  it('im Finale laenger, aber endlich', () => {
    expect(FINALE).toBeGreaterThan(1.2);
    expect(FINALE).toBeLessThan(1.6);
    expect(drawn(TRAIL.normal.search, 9, 1)).toBe(14);
    expect(drawn(TRAIL.normal.search, 0, 0)).toBe(7);
  });
  it('nach einer Blendung hinter zwei Waenden: er prueft den letzten Ort und kennt den wirklichen nicht', () => {
    const s = arenaWith({ quiet: true, collected: have(6), plan: null }, {}, (b) => {
        const f = b.frame(0, 0, 0, 0);
        b.solid(f, 2, 3, 20, 0.4, 0, 3.4);
        b.solid(f, -2, 7, 20, 0.4, 0, 3.4);
      }),
      E = s.enemy;
    s.player.place(6, 0, 0, 0);
    setEnemy(s, 6, -6, 'CHASE');
    E.stun({ x: 6, y: 0, z: 0, vx: 0, vz: 0, zone: 0 });
    // Leise hinter beide Waende
    s.player.place(-8, 0, 10, 0);
    let near = 99,
      back = 99;
    for (let t = 0; t < 14; t += DT) {
      s.tick(DT, { ...NO_INPUT, crouch: true });
      back = Math.min(back, Math.hypot(E.x - 6, E.z));
      near = Math.min(near, Math.hypot(E.lx + 8, E.lz - 10));
    }
    expect(back).toBeLessThan(2);
    // Seine Vermutung ist nie auf den wirklichen Ort gefallen
    expect(near).toBeGreaterThan(8);
  });
});

describe('Hoeren ist nicht sehen', () => {
  it('hinter einer Wand liegt er daneben, aus der Naehe bei freier Linie nicht, und viele Schritte mitteln den Fehler nicht weg', () => {
    const s = arenaWith({ quiet: true, collected: have(6), plan: null }, {}, (b) => b.solid(b.frame(0, 0, 0, 0), 0, 5, 30, 0.4, 0, 3.4)),
      E = s.enemy;
    setEnemy(s, 0, 0, 'CHASE', 0);
    const off: number[] = [];
    for (let i = 0; i < 6; i++) {
      Object.assign(E, { sinceSeen: 3, grace: 0 });
      E.hear(0, 0, 10, 40, { ...s.view(), hidden: false });
      off.push(Math.hypot(E.lx, E.lz - 10));
    }
    expect(Math.min(...off)).toBeGreaterThan(0.8);
    expect(Math.max(...off)).toBeLessThanOrEqual(EAR.max + 1);
    expect(Math.max(...off) - Math.min(...off)).toBeLessThan(0.05);
    E.hear(2, 0, -2, 40, { ...s.view(), hidden: false });
    expect([E.lx, E.lz]).toEqual([2, -2]);
  });
  it('mehrere schnelle Ueberstiege ausser Hoerweite verraten nichts', async () => {
    const L = buildLevel(await entry(12)!.load()),
      s = new GameSession(L, { quiet: true, seed: 5, plan: null, collected: [1, 2, 3, 4].map((k) => posterId(12, k)) }),
      E = s.enemy,
      N = L.nav;
    s.stage = 6;
    for (const v of L.b.vaults.slice(0, 3)) {
      let k = 0;
      for (let i = 0, b = 0; i < N.size; i += 5) {
        const q = Math.hypot(N.x[i] - v.x, N.z[i] - v.z);
        if (q > b && !L.sealed[i]) {
          b = q;
          k = i;
        }
      }
      Object.assign(E, { x: N.x[k], y: N.y[k], z: N.z[k], state: 'PATROL', grace: 0, wait: 99, hint: null });
      expect(E.dist(v)).toBeGreaterThan(LANDING * 1.5);
      s.player.place(v.a.x, v.a.y, v.a.z, Math.atan2(-(v.x - v.a.x), -(v.z - v.a.z)));
      s.tick(DT, NO_INPUT);
      for (let t = 0; t < 1.2; t += DT) s.tick(DT, { ...NO_INPUT, sprint: true, mz: -1, interact: t < DT });
      expect(E.hint, `Ueberstieg ${v.id}`).toBeNull();
    }
  }, 30_000);
});
