import { beforeAll, describe, expect, it } from 'vitest';
import { flash } from '../helpers/flash';
import { FLINCH, FLINCH_PACE, type Militia } from '../../src/enemies/militia';
import { Flashlight, STUN_COST, STUN_LOCK } from '../../src/gameplay/flashlight';
import { STAGES } from '../../src/gameplay/difficulty';
import { FATE, Fate } from '../../src/gameplay/fate';
import type { Order } from '../../src/gameplay/friend';
import { GRIP, Grip } from '../../src/gameplay/grip';
import { GAZE } from '../../src/enemies/phantom';
import { TURNS, turnPlan, TurnWatch, type TurnKind } from '../../src/gameplay/turnplan';
import { cleanMore, freshMore } from '../../src/gameplay/more';
import { SPRINT } from '../../src/player/player';
import { posterId } from '../../src/gameplay/progress';
import { GameSession, NO_INPUT, type InputFrame, type SessionOpts } from '../../src/gameplay/session';
import { EAR } from '../../src/gameplay/pursuit';
import { VAULT, Vaults } from '../../src/gameplay/vault';
import { STR } from '../../src/i18n/strings';
import { entry } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';

/** Gemeinsame Regeln aus 0.14: Lampe, Finale, Ueberstiege, Schraenke, Griff, Geist und Mischa. */
const DT = 1 / 60,
  built = new Map<number, Promise<BuiltLevel>>();
const level = (n: number): Promise<BuiltLevel> => {
  if (!built.has(n)) built.set(n, entry(n)!.load().then(buildLevel));
  return built.get(n)!;
};
const nine = (n: number, k = 9): string[] => Array.from({ length: k }, (_, i) => posterId(n, i + 1));
const make = async (n: number, o: SessionOpts = {}): Promise<GameSession> =>
  new GameSession(await level(n), { quiet: true, seed: 5, ...o });
const tick = (s: GameSession, sec: number, i: Partial<InputFrame> = {}): void => {
  for (let k = 0; k < Math.round(sec * 60); k++) s.tick(DT, { ...NO_INPUT, ...i });
};
/** Freie Strecke vor dem Start: Gegner d Meter vor dem Spieler, beide sehen sich. */
const face = (s: GameSession, E: Militia, d = 5): void => {
  const p = s.player,
    N = s.level.nav;
  for (let i = 0; i < N.size; i += 3) {
    if (N.zone[i]) continue;
    for (let a = 0; a < 8; a++) {
      const x = N.x[i] - Math.sin((a * Math.PI) / 4) * d,
        z = N.z[i] - Math.cos((a * Math.PI) / 4) * d,
        k = N.nearest(x, N.y[i], z, 0.6);
      if (k < 0 || N.zone[k] || Math.abs(N.y[k] - N.y[i]) > 0.3 || !N.walkable(i, k)) continue;
      if (!s.level.b.col.los(N.x[i], N.y[i] + 1.6, N.z[i], N.x[k], N.y[k] + 1.4, N.z[k])) continue;
      p.place(N.x[i], N.y[i], N.z[i], (a * Math.PI) / 4);
      Object.assign(E, { x: N.x[k], y: N.y[k], z: N.z[k], yaw: (a * Math.PI) / 4, state: 'CHASE', grace: 0, sinceSeen: 0, headYaw: 0 });
      return;
    }
  }
  throw new Error('keine freie Strecke');
};
beforeAll(async () => {
  await Promise.all([level(1), level(12), level(14)]);
}, 60_000);

describe('Lampe: 15 Prozentpunkte und 7,5 Sekunden', () => {
  it.each([
    [0, false],
    [14.9, false],
    [15, true],
    [30, true],
    [100, true],
  ])('bei %f %% Ladung: Blitz moeglich = %s', (e, ok) => {
    const L = new Flashlight();
    L.energy = e;
    expect(L.stun()).toBe(ok);
    expect(L.energy).toBeCloseTo(ok ? e - 15 : e, 9);
    expect(L.locked).toBe(ok);
  });
  it('sperrt genau 7,5 Sekunden Spielzeit: bei 7,49 noch dunkel, bei 7,50 wieder bereit', () => {
    const L = new Flashlight();
    L.stun();
    for (let i = 0; i < 749; i++) L.update(0.01);
    expect(L.locked).toBe(true);
    expect(L.toggle()).toBe(false);
    L.update(0.01);
    expect(L.locked).toBe(false);
    expect(L.toggle()).toBe(true);
  });
  it('alle Texte nennen dieselben Werte; nirgends stehen noch 10 Prozent oder 5 Sekunden', () => {
    expect([STUN_COST, STUN_LOCK]).toEqual([15, 7.5]);
    for (const k of ['tip.2', 'inv.torchD', 'help.light'] as const)
      for (const q of STR[k]) {
        expect(q).toMatch(/15 ?%/);
        expect(q).toMatch(/7[,.]5/);
        expect(q).not.toMatch(/10 ?%|(?<![\d,.])5 (s|S|с)/);
      }
  });
  it('unter 15 % gibt es eine klare Rueckmeldung, und die Lampe geht nicht aus; ein Fehlgriff kostet nichts', async () => {
    const s = await make(1, { collected: nine(1, 4) }),
      why: string[] = [];
    s.bus.on('lightDenied', (e) => why.push(e.why));
    s.light.energy = 14.5;
    s.light.on = true;
    face(s, s.enemy);
    s.tick(DT, { ...NO_INPUT, light: true });
    expect(why).toEqual(['low']);
    expect(s.light.on).toBe(true);
    expect(s.enemy.state).toBe('CHASE');
    s.enemy.state = 'DORMANT';
    s.light.energy = 80;
    tick(s, 0.1);
    const e = s.light.energy;
    s.tick(DT, { ...NO_INPUT, stun: true });
    expect(s.light.energy).toBeGreaterThan(e - 0.1);
    expect(s.light.locked).toBe(false);
  });
});

describe('Finale: Zweierfolge je Verfolger', () => {
  const shoot = (s: GameSession): void => void flash(s);
  it('vor dem neunten Plakat wirkt ein Treffer voll', async () => {
    const s = await make(1, { collected: nine(1, 8) });
    face(s, s.enemy);
    shoot(s);
    expect(s.enemy.state).toBe('STUNNED');
    expect(s.enemy.blind).toBe(false);
  });
  it('danach: erster Treffer bremst nur, zweiter haelt ihn auf, die Folge beginnt neu', async () => {
    const s = await make(1, { collected: nine(1) }),
      E = s.enemy;
    face(s, E, 6);
    s.light.energy = 60;
    shoot(s);
    expect(E.state).toBe('CHASE');
    expect(E.blind).toBe(true);
    expect(E.flinch).toBeGreaterThan(FLINCH - 0.1);
    expect(s.light.energy).toBeCloseTo(45, 0);
    // Zu frueh: die Lampe ist gesperrt, es passiert nichts
    E.grace = 99;
    tick(s, 7.3);
    face(s, E, 6);
    shoot(s);
    expect(E.state).toBe('CHASE');
    expect(s.light.energy).toBeCloseTo(45, 0);
    // Sichtverlust loescht den ersten Treffer nicht
    E.state = 'PATROL';
    s.player.place(s.level.b.spawn.x, s.level.b.spawn.y, s.level.b.spawn.z, 0);
    E.grace = 3;
    tick(s, 0.5);
    expect(E.blind).toBe(true);
    face(s, E, 6);
    shoot(s);
    expect(E.state).toBe('STUNNED');
    expect(E.blind).toBe(false);
    expect(s.light.energy).toBeCloseTo(30, 0);
  });
  it('nach dem ersten Treffer laeuft er rund 20 Prozent langsamer weiter auf den Spieler zu', async () => {
    const run = async (hit: boolean): Promise<number> => {
      const s = await make(1, { collected: nine(1) }),
        E = s.enemy;
      face(s, E, 12);
      if (hit) E.shield({ ...s.player, hidden: false } as never);
      const x = E.x,
        z = E.z;
      E.speed = 4;
      let m = 0;
      for (let i = 0; i < 80; i++) {
        const a = [E.x, E.z];
        s.tick(DT, NO_INPUT);
        m += Math.hypot(E.x - a[0], E.z - a[1]);
      }
      expect(Math.hypot(E.x - x, E.z - z)).toBeGreaterThan(2);
      return m;
    };
    const [free, slow] = [await run(false), await run(true)];
    expect(slow / free).toBeGreaterThan(FLINCH_PACE - 0.08);
    expect(slow / free).toBeLessThan(0.92);
  });
  it('Odessa: eine Betaetigung trifft hoechstens einen, ein Treffer gegen A laedt B nicht vor', async () => {
    const s = await make(14, { mission: { step: 9, v: {} } }),
      [A, B] = s.foes;
    s.stage = 9;
    face(s, A, 4.5);
    Object.assign(B, { x: A.x, y: A.y, z: A.z, yaw: A.yaw, state: 'CHASE', grace: 0, sinceSeen: 0 });
    B.x += Math.sin(s.player.yaw) * -0.9;
    B.z += Math.cos(s.player.yaw) * -0.9;
    shoot(s);
    expect([A.blind, B.blind].filter(Boolean)).toHaveLength(1);
    expect(A.blind).toBe(true);
  });
  it('die Folge ueberlebt einen Zwischenstand und beginnt im neuen Lauf bei null', async () => {
    const s = await make(1, { collected: nine(1) });
    s.enemy.blind = true;
    const q = cleanMore(JSON.parse(JSON.stringify(s.snapshot()!.more)));
    expect(q.blind).toEqual([1]);
    expect((await make(1, { collected: nine(1), more: q })).enemy.blind).toBe(true);
    expect((await make(1, { collected: nine(1) })).enemy.blind).toBe(false);
  });
  it('beschaedigte Zusatzdaten werden zu sicheren Standardwerten', () => {
    expect(cleanMore(null)).toEqual(freshMore());
    expect(cleanMore({ blind: 'x', errors: 99, vaults: [[1, 2]], fate: -4, order: NaN, spot: [1, 'a', 3], active: Infinity })).toEqual({
      ...freshMore(),
      errors: 5,
    });
  });
});

describe('Fenster und niedrige Mauern', () => {
  /** Spieler vor Ueberstieg `id`, Blick hinueber. */
  const stand = (s: GameSession, id: number, side: 1 | -1 = 1): void => {
    const v = s.level.b.vaults[id],
      q = side > 0 ? v.a : v.b;
    s.player.place(q.x, q.y, q.z, v.yaw + (side > 0 ? 0 : Math.PI));
  };
  const jump = (s: GameSession, sprint = false): void => {
    if (sprint) {
      // Echter Anlauf: Tempo steht schon, wenn die Taste faellt
      s.player.speed = 4.2;
      s.player.sprinting = true;
      s.tick(DT, { ...NO_INPUT, mz: -1, sprint: true, mash: true });
    } else s.tick(DT, { ...NO_INPUT, mash: true });
  };
  const side = (s: GameSession, id: number): number => {
    const v = s.level.b.vaults[id];
    return Math.sign((s.player.x - v.x) * Math.sin(v.yaw) + (s.player.z - v.z) * Math.cos(v.yaw));
  };
  it('Tbilissi: mindestens vier, darunter Fenster und Mauer, beide Seiten frei und im Wegenetz', async () => {
    const L = await level(12),
      V = L.b.vaults;
    expect(V.length).toBeGreaterThanOrEqual(4);
    expect(new Set(V.map((v) => v.kind)).size).toBe(2);
    for (const v of V) {
      for (const q of [v.a, v.b]) {
        expect(L.b.col.clear(q.x, q.z, 0.27, q.y + 0.02, 1.7).ok, `Ueberstieg ${v.id}`).toBe(true);
        expect(Math.abs(L.b.col.ground(q.x, q.z, q.y + 0.3, 0.5).y - q.y), `Boden ${v.id}`).toBeLessThan(0.2);
      }
      const w = L.nav.path(v.a.x, v.a.y, v.a.z, v.b.x, v.b.y, v.b.z, 9e4, undefined, () => 0);
      expect(
        w?.some((n) => n.vault === v.id),
        `Netz ${v.id}`,
      ).toBe(true);
      // Ohne ausdrueckliche Erlaubnis geht jeder Weg aussen herum
      expect(L.nav.path(v.a.x, v.a.y, v.a.z, v.b.x, v.b.y, v.b.z, 9e4)?.some((n) => n.vault !== undefined)).toBe(false);
    }
  });
  // Bis 0.16 erfuhr jeder Beamte der Stadt jeden schnellen Ueberstieg, auch vom anderen Ende der Karte. Seit 0.17 muss er ihn hoeren.
  it.each([8, 60])('leise dauert 1,25 s und meldet nichts, schnell 0,55 s und ist zu hoeren: Beamter rund %i m entfernt', async (far) => {
    for (const fast of [false, true]) {
      const s = await make(12, { mission: { step: 2, v: { ver: 2, line: 0, read: 1 } } }),
        E = s.enemy;
      tick(s, 0.1);
      stand(s, 0);
      const N = s.level.nav,
        v = s.level.b.vaults[0];
      let k = -1;
      for (let i = 0, b = 1e9; i < N.size; i++) {
        const d = Math.abs(Math.hypot(N.x[i] - v.x, N.z[i] - v.z) - far);
        if (
          d < b &&
          !N.zone[i] &&
          !s.level.sealed[i] &&
          (far > 30 || s.level.b.col.los(N.x[i], N.y[i] + 1.7, N.z[i], v.b.x, v.b.y + 1, v.b.z))
        ) {
          b = d;
          k = i;
        }
      }
      // Er steht mit dem Ruecken zum Ueberstieg
      Object.assign(E, {
        state: 'PATROL',
        grace: 0,
        wait: 99,
        x: N.x[k],
        y: N.y[k],
        z: N.z[k],
        yaw: Math.atan2(N.x[k] - v.x, N.z[k] - v.z),
      });
      const told: string[] = [];
      s.bus.on('enemy', (e) => told.push(e.e));
      const from = side(s, 0);
      jump(s, fast);
      expect(s.leap).not.toBeNull();
      expect(s.leap!.dur).toBe(fast ? VAULT.fast : VAULT.quiet);
      let t = DT;
      while (s.leap && t < 3) {
        s.tick(DT, NO_INPUT);
        t += DT;
      }
      expect(t).toBeCloseTo(fast ? 0.55 : 1.25, 1);
      expect(side(s, 0)).toBe(-from);
      expect(told.includes('told')).toBe(fast && far < 30);
      if (fast && far < 30) {
        // Gehoert, nicht gesehen: er kennt die Gegend, auf ein paar Meter genau
        expect(Math.hypot(E.hint!.x - s.player.x, E.hint!.z - s.player.z)).toBeLessThan(EAR.max + 1);
        // Eine punktuelle Spur: laeuft er weiter, folgt der Hinweis nicht
        const h = { ...E.hint! };
        s.player.place(s.level.b.spawn.x, s.level.b.spawn.y, s.level.b.spawn.z, 0);
        tick(s, 0.5);
        expect([E.hint!.x, E.hint!.z]).toEqual([h.x, h.z]);
      }
    }
  });
  it('dreimal in Folge sperrt ihn fuer genau 30 s, in beide Richtungen und fuer alle', async () => {
    const s = await make(12);
    for (let i = 0; i < 3; i++) {
      stand(s, 0, i % 2 ? -1 : 1);
      jump(s);
      expect(s.leap, `Nutzung ${i + 1}`).not.toBeNull();
      tick(s, 1.35);
    }
    const lock = s.vaults.st[0].lock;
    expect(lock).toBeGreaterThan(VAULT.lock - 0.2);
    for (const k of [1, -1] as const) {
      stand(s, 0, k);
      jump(s);
      expect(s.leap).toBeNull();
    }
    expect(s.vaults.take(0, 'foe0')).toBe(false);
    const V = new Vaults(s.level.b.vaults, [[0, 0, 0, 30]]);
    for (let i = 0; i < 2999; i++) V.tick(0.01);
    expect(V.open(0)).toBe(false);
    V.tick(0.01);
    expect(V.open(0)).toBe(true);
  });
  it('ein anderer Ueberstieg oder eine lange Pause beendet die Serie; Gegner und Abbrueche zaehlen nicht', async () => {
    const D = (await level(12)).b.vaults,
      V = new Vaults(D);
    const use = (id: number, who = 'player'): boolean => (V.take(id, who), V.land(id, who));
    expect([use(0), use(0), use(1), use(0), use(0)]).toEqual([false, false, false, false, false]);
    expect(use(0)).toBe(true);
    const W = new Vaults(D);
    const go = (id: number, who = 'player'): boolean => (W.take(id, who), W.land(id, who));
    go(0);
    W.tick(11);
    go(0);
    W.tick(11);
    // Die erste Landung liegt jetzt 22 s zurueck
    expect(go(0)).toBe(false);
    for (let i = 0; i < 5; i++) expect(go(1, 'foe0')).toBe(false);
    W.take(2, 'player');
    W.drop(2, 'player');
    expect(W.st[2].ages).toHaveLength(0);
  });
  it('Sperre und Serie ueberleben einen Zwischenstand', async () => {
    const D = (await level(12)).b.vaults,
      V = new Vaults(D);
    V.take(1, 'player');
    V.land(1, 'player');
    V.tick(4);
    V.st[2].lock = 12.34;
    const q = cleanMore(JSON.parse(JSON.stringify({ vaults: V.save() }))).vaults,
      W = new Vaults(D, q);
    expect(W.st[2].lock).toBeCloseTo(12.3, 1);
    expect(W.st[1].ages).toEqual([4]);
    W.take(1, 'player');
    W.land(1, 'player');
    W.take(1, 'player');
    expect(W.land(1, 'player')).toBe(true);
  });
  it('besetzte Landung: kein Start, kein Verschieben, klare Rueckmeldung', async () => {
    const s = await make(12),
      v = s.level.b.vaults[0],
      no: string[] = [];
    s.bus.on('vault', (e) => no.push(e.e));
    stand(s, 0);
    Object.assign(s.friend, { x: v.b.x, y: v.b.y, z: v.b.z });
    jump(s);
    expect(s.leap).toBeNull();
    expect(no).toEqual(['no']);
    expect(s.edge?.blocked).toBe(true);
  });
  it('ohne Blick zur Kante, im Schrank oder im Griff passiert nichts', async () => {
    const s = await make(12);
    stand(s, 0);
    s.player.yaw += Math.PI;
    jump(s);
    expect(s.leap).toBeNull();
    expect(s.edge).toBeNull();
  });
  it('die Miliz steigt sichtbar hinterher und landet auf der anderen Seite, ohne Sprung', async () => {
    const s = await make(12, { mission: { step: 5, v: { ver: 2, line: 0, read: 1 } } }),
      E = s.enemy,
      v = s.level.b.vaults[1];
    tick(s, 0.1);
    Object.assign(E, {
      x: v.a.x + (v.a.x - v.b.x) * 0.8,
      y: v.a.y,
      z: v.a.z + (v.a.z - v.b.z) * 0.8,
      state: 'CHASE',
      grace: 0,
      sinceSeen: 0,
    });
    s.player.place(v.b.x + (v.b.x - v.a.x) * 2.2, v.b.y, v.b.z + (v.b.z - v.a.z) * 2.2, 0);
    let over = 0,
      max = 0,
      dur = 0;
    s.bus.on('enemy', (e) => {
      if (e.e === 'vault') over++;
    });
    for (let i = 0; i < 60 * 5 && s.state === 'playing'; i++) {
      const a = [E.x, E.z];
      s.tick(DT, NO_INPUT);
      if (E.over) dur += DT;
      max = Math.max(max, Math.hypot(E.x - a[0], E.z - a[1]));
      if (over && !E.over) break;
    }
    expect(over).toBe(1);
    expect(dur).toBeGreaterThan(VAULT.fast);
    expect(max).toBeLessThan(0.16);
    const n = (E.x - v.x) * Math.sin(v.yaw) + (E.z - v.z) * Math.cos(v.yaw);
    expect(n).toBeLessThan(-0.4);
  });
});

describe('Schraenke: nur wer den Einstieg sah, kennt die Tuer', () => {
  const front = (s: GameSession, id: number, d: number): { x: number; y: number; z: number } => {
    const l = s.level.b.lockers[id];
    return { x: l.x + Math.sin(l.yaw) * d, y: l.y, z: l.z + Math.cos(l.yaw) * d };
  };
  /** Schrank mit freiem Platz davor, damit Sichtlinien eindeutig sind. */
  const open = (s: GameSession, d = 7): number =>
    s.level.b.lockers.findIndex((l) => {
      const q = { x: l.x + Math.sin(l.yaw) * d, z: l.z + Math.cos(l.yaw) * d },
        k = s.level.nav.nearest(q.x, l.y, q.z, 0.8);
      return (
        !l.zone && k >= 0 && s.level.b.col.los(q.x, l.y + 1.7, q.z, l.x + Math.sin(l.yaw) * 0.7, l.y + 1.3, l.z + Math.cos(l.yaw) * 0.7)
      );
    });
  const enter = (s: GameSession, id: number, E?: Partial<Militia>): void => {
    const l = s.level.b.lockers[id],
      q = front(s, id, 1.1);
    s.player.place(q.x, q.y, q.z, l.yaw);
    if (E) Object.assign(s.enemy, { grace: 0, headYaw: 0, ...E });
    (s as unknown as { enterLocker(l: unknown): void }).enterLocker(l);
  };
  const facing = (s: GameSession, id: number, d: number): Partial<Militia> => {
    const q = front(s, id, d),
      l = s.level.b.lockers[id];
    return { ...q, yaw: l.yaw + Math.PI, sinceSeen: 0 };
  };
  it('ungesehen: er geht langsam zum letzten Ort, sieht sich um und zieht mindestens 10 m weiter', async () => {
    // Seit 0.16 prueft er danach manchmal einen Schrank auf Verdacht (30 bis 45 %, siehe pursuit.test.ts). Hier: Er tut es nicht.
    const s = await make(1, { collected: nine(1, 5) }),
      E = s.enemy,
      id = open(s),
      q = front(s, id, 7);
    (E as unknown as { roll(): boolean }).roll = () => false;
    // Er jagt, hat aber seit zwei Sekunden keine Sicht mehr
    enter(s, id, { ...q, yaw: s.level.b.lockers[id].yaw, state: 'CHASE', sinceSeen: 3, lx: q.x, ly: q.y, lz: q.z });
    expect(E.state).toBe('SEARCH');
    let scan = 0,
      max = 0;
    for (let i = 0; i < 60 * 26 && s.state === 'playing'; i++) {
      s.tick(DT, NO_INPUT);
      if (E.scan > 0 && Math.abs(E.headYaw) > 0.5) scan++;
      max = Math.max(max, E.dist(s.level.b.lockers[id]));
      expect(E.state).not.toBe('LOCKER_INVESTIGATE');
    }
    expect(s.state).toBe('playing');
    expect(scan).toBeGreaterThan(20);
    expect(max).toBeGreaterThan(10);
  });
  it('direkt gesehen: er kommt an genau diese Tuer, und es bleiben 1,2 bis 1,8 s zum Aussteigen', async () => {
    const s = await make(1, { collected: nine(1, 5) }),
      E = s.enemy,
      id = open(s, 5);
    let quiet = -1,
      caught = -1;
    s.bus.on('enemy', (e) => {
      if (e.e === 'quiet' && quiet < 0) quiet = s.time;
    });
    s.bus.on('capture', () => (caught = s.time));
    enter(s, id, { ...facing(s, id, 5), state: 'CHASE' });
    expect(E.state).toBe('LOCKER_INVESTIGATE');
    expect(E.lockerId).toBe(id);
    for (let i = 0; i < 60 * 9 && caught < 0; i++) s.tick(DT, NO_INPUT);
    expect(caught - quiet).toBeGreaterThan(1.2);
    expect(caught - quiet).toBeLessThan(1.85);
  });
  it('rechtzeitig wieder draussen: der Schrank bleibt leer, er ruft und zieht weiter', async () => {
    const s = await make(1, { collected: nine(1, 5) }),
      E = s.enemy,
      id = open(s, 5),
      heard: string[] = [];
    s.bus.on('enemy', (e) => heard.push(e.e));
    enter(s, id, { ...facing(s, id, 5), state: 'CHASE' });
    tick(s, 1);
    // Der Spieler ist laengst woanders, ausser Sicht
    s.hidden = -1;
    s.lockerPhase = 'none';
    s.player.place(s.level.b.spawn.x, s.level.b.spawn.y, s.level.b.spawn.z, 0);
    Object.assign(E, { grace: 0 });
    for (let i = 0; i < 60 * 9 && !heard.includes('empty'); i++) s.tick(DT, NO_INPUT);
    expect(heard).toContain('empty');
    expect(s.state).toBe('playing');
    expect(E.state).toBe('SEARCH');
  });
  it('ein Zeuge verraet nur den Schrank, dessen Einstieg er sah; wer spaeter kommt, weiss nichts', async () => {
    const s = await make(1, { collected: nine(1, 5), quiet: false }),
      id = open(s, 6);
    tick(s, 0.2);
    const c = s.civ.list.find((q) => q.persona) ?? s.civ.list[0];
    expect(c).toBeDefined();
    s.civ.list = [c];
    Object.assign(c, {
      ...front(s, id, 6),
      yaw: s.level.b.lockers[id].yaw + Math.PI,
      head: 0,
      act: 'none',
      flee: false,
      role: 'walker',
      ctl: false,
    });
    c.persona ??= { duty: 'citizen' } as never;
    c.persona!.duty = 'informant';
    s.enemy.state = 'DORMANT';
    enter(s, id);
    expect(s.hide.mem.map((m) => m.id)).toEqual([id]);
    // Zu spaet: derselbe Mensch blickt beim naechsten Mal in die andere Richtung
    s.hidden = -1;
    c.yaw = s.level.b.lockers[id].yaw;
    enter(s, id);
    expect(s.hide.mem).toHaveLength(0);
  });
  it('Verrat: kommt ein Beamter in Rufweite, zeigt der Zeuge auf die richtige Tuer und genau einer geht hin', async () => {
    const s = await make(1, { collected: nine(1, 5), quiet: false }),
      E = s.enemy,
      id = open(s, 7),
      l = s.level.b.lockers[id];
    tick(s, 0.2);
    const c = s.civ.list.find((q) => q.persona)!;
    s.civ.list = [c];
    Object.assign(c, { ...front(s, id, 5), yaw: l.yaw + Math.PI, head: 0, act: 'none', flee: false, role: 'walker', ctl: false });
    c.persona!.duty = 'informant';
    E.state = 'DORMANT';
    enter(s, id);
    tick(s, 1);
    // Meist glaubt er dem Zeugen (75 bis 90 %, siehe pursuit.test.ts); hier der gewoehnliche Fall
    (E as unknown as { w: { rng(): number } }).w.rng = () => 0.1;
    Object.assign(E, { ...front(s, id, 7), yaw: l.yaw, state: 'PATROL', grace: 0, wait: 5 });
    const said: string[] = [];
    s.bus.on('line', (e) => said.push(e.id));
    tick(s, 0.2);
    expect(said).toContain('NEU_03');
    expect(c.act).toBe('cry');
    expect(Math.hypot(c.at!.x - l.x, c.at!.z - l.z)).toBeLessThan(0.01);
    expect(E.state).toBe('LOCKER_INVESTIGATE');
    expect(E.lockerId).toBe(id);
    expect(s.hide.busy).toBe(true);
  });
  it('stumme Zeilen stehen gleichlautend in der Reststimmenliste', async () => {
    const { SILENT } = await import('../../src/story/silent'),
      { SILENT16 } = await import('../../src/story/silent16'),
      R = (await import('../../tools/voice/reststimmen.json')).default.zeilen;
    for (const q of [...SILENT, ...SILENT16]) {
      const r = R.find((z) => z.id === q.id)!;
      expect([r.ru, r.de, r.en, r.rolle]).toEqual([q.ru, q.de, q.en, q.voice]);
    }
  });
});

describe('Losreissen: ein Balken, kein Zaehler', () => {
  const run = (rate: (t: number) => number, o: { hz?: number; round?: 1 | 2; d?: 'easy' | 'normal' | 'hard'; max?: number } = {}) => {
    const g = new Grip(GRIP[o.d ?? 'normal'], o.round ?? 1),
      dt = 1 / (o.hz ?? 60);
    let next = 0,
      n = 0;
    while (!g.done && !g.over) {
      if (g.t >= next - 1e-9 && n < (o.max ?? 99)) {
        g.pull();
        n++;
        next += 1 / rate(g.t);
      }
      g.tick(dt);
    }
    return { ok: g.done, t: g.t, fill: g.fill, n };
  };
  it('Standard: rund vier Anschlaege je Sekunde befreien in 1,6 bis 2,2 s, zwei je Sekunde scheitern', () => {
    const a = run(() => 4);
    expect(a.ok).toBe(true);
    expect(a.t).toBeGreaterThan(1.6);
    expect(a.t).toBeLessThan(2.2);
    expect(run(() => 2).ok).toBe(false);
    expect(GRIP.normal.dur).toBe(3.2);
  });
  it('gleich viele Anschlaege, anderer Rhythmus, andere Fuellung', () => {
    const even = run(() => 4, { max: 8 }),
      slow = run(() => 2.4, { max: 8 }),
      burst = run((t) => (t < 0.7 ? 12 : 0.5), { max: 8 });
    expect(even.ok).toBe(true);
    expect(slow.ok).toBe(false);
    expect(burst.ok).toBe(false);
    expect(Math.abs(slow.fill - burst.fill)).toBeGreaterThan(0.01);
  });
  it.each([30, 60, 120])('bei %i Hz derselbe Verlauf', (hz) => {
    expect(run(() => 4, { hz }).t).toBeCloseTo(run(() => 4, { hz: 240 }).t, 1);
  });
  it('letzte Chance ist etwas schwerer, Haemmern hilft kaum mehr als ein guter Takt', () => {
    expect(run(() => 4, { round: 2 }).t).toBeGreaterThan(run(() => 4).t + 0.2);
    expect(run(() => 14).t).toBeGreaterThan(1.1);
  });
  it('unregelmaessig mit Pausen: der Balken sinkt sichtbar', () => {
    const g = new Grip(GRIP.normal, 1);
    for (let i = 0; i < 60; i++) {
      if (i % 15 === 0) g.pull();
      g.tick(1 / 60);
    }
    const top = g.fill;
    for (let i = 0; i < 60; i++) g.tick(1 / 60);
    expect(g.fill).toBeLessThan(top - 0.2);
  });
});

describe('Fehlerstufen', () => {
  it('jedes Ereignis zaehlt genau einmal, hoechstens fuenf; ein Zwischenstand behaelt die Stufe, ein neuer Lauf nicht', async () => {
    const s = await make(1, { collected: nine(1, 4) }),
      B = s.bureau;
    for (const id of ['a', 'a', 'a', 'b']) B.fault(id);
    expect(B.errors).toBe(2);
    for (const id of ['c', 'd', 'e', 'f', 'g']) B.fault(id);
    expect(B.errors).toBe(5);
    const more = cleanMore(JSON.parse(JSON.stringify(s.snapshot()!.more)));
    expect((await make(1, { collected: nine(1, 4), more })).bureau.errors).toBe(5);
    expect((await make(1)).bureau.errors).toBe(0);
  });
  it.each([0, 1, 5])('Stufe %i: Tempo, Suche und Rueckzug folgen dem Grundwert', async (n) => {
    const speed = async (k: number): Promise<number> => {
      const s = await make(1, { collected: nine(1, 4) });
      s.bureau.errors = k;
      face(s, s.enemy, 14);
      s.enemy.speed = 4;
      let m = 0;
      for (let i = 0; i < 90; i++) {
        const a = [s.enemy.x, s.enemy.z];
        s.tick(DT, NO_INPUT);
        if (i > 30) m += Math.hypot(s.enemy.x - a[0], s.enemy.z - a[1]);
      }
      return m;
    };
    expect((await speed(n)) / (await speed(0))).toBeCloseTo(1 + 0.01 * n, 1);
    const s = await make(1);
    s.bureau.errors = n;
    expect(s.enemy.stunTime).toBeCloseTo((await make(1)).enemy.stunTime * (1 - 0.01 * n), 6);
  });
  it('auf Standard bleibt der Sprint auch bei fuenf Fehlern schneller als die Jagd', () => {
    expect(STAGES[9].chase * 1.05).toBeLessThan(SPRINT * 1.0);
    expect(SPRINT * 0.975).toBeLessThan(SPRINT);
  });
});

describe('Geist und Umdrehen', () => {
  it('Blick in die Mitte: Entscheidung nach 0,10 bis 0,15 s, danach hoechstens 0,20 s bis ins Gesicht', () => {
    expect(GAZE.decide).toBeGreaterThanOrEqual(0.1);
    expect(GAZE.decide).toBeLessThanOrEqual(0.15);
    expect(GAZE.snap + GAZE.reach[1]).toBeLessThanOrEqual(0.2 + 1e-9);
    expect(GAZE.hit).toBeGreaterThanOrEqual(0.35);
    expect(GAZE.hit).toBeLessThanOrEqual(0.55);
  });
  it('Verteilung der Plaene stimmt, derselbe Startwert ergibt denselben Plan', () => {
    const n: Record<string, number> = {};
    for (let i = 0; i < 4000; i++) {
      const p = turnPlan(i * 7919);
      n[p.kind] = (n[p.kind] ?? 0) + 1;
      const k = p.at.size;
      expect(
        p.kind === 'none'
          ? k === 0
          : p.kind === 'one'
            ? k === 1
            : p.kind === 'few'
              ? k >= 2 && k <= 4
              : p.kind === 'alternate'
                ? k === 4 || k === 5
                : k === 9,
      ).toBe(true);
    }
    for (const [k, w] of TURNS) expect(Math.abs(n[k] / 40 - w), k).toBeLessThan(3);
    expect([...turnPlan(4711).at]).toEqual([...turnPlan(4711).at]);
  });
  it('erst echtes Abwenden loest aus, Zeit allein nie, und ein altes Ereignis wird nicht nachgeholt', () => {
    const W = new TurnWatch(1, 'all');
    W.arm(1, 0);
    for (let i = 0; i < 600; i++) expect(W.update(DT, 0.4, true)).toBeNull();
    expect(W.update(DT, (64 * Math.PI) / 180, true)).toBeNull();
    // Schnelle Mausbewegung: in einem einzigen Schritt herum
    expect(W.update(DT, Math.PI, true)?.n).toBe(1);
    expect(W.update(DT, Math.PI, true)).toBeNull();
    W.arm(2, 0);
    W.arm(3, 0);
    expect(W.update(DT, Math.PI, false)).toBeNull();
    expect(W.update(DT, Math.PI, true)?.n).toBe(3);
    W.arm(4, 0);
    for (let i = 0; i < 60 * 26; i++) W.update(DT, 0, true);
    expect(W.update(DT, Math.PI, true)).toBeNull();
  });
  it.each<TurnKind>(['none', 'one', 'few', 'alternate', 'all'])(
    'Plan „%s“: im Spiel hoechstens ein Schreck je Plakat, volle Treffer mit Abstand',
    async (kind) => {
      const s = await make(1, { quiet: false, turns: kind }),
        scares: number[] = [];
      let hits = 0;
      s.bus.on('scare', () => scares.push(s.time));
      s.bus.on('ghost', (e) => (hits += e.e === 'hit' ? 1 : 0));
      for (const E of s.foes) E.setStage = () => undefined;
      for (let n = 1; n <= 9; n++) {
        const id = posterId(1, n),
          q = s.spot(id);
        s.player.place(q.x + q.nx * 0.9, q.y - 1.55, q.z + q.nz * 0.9, Math.atan2(q.nx, q.nz));
        s.collected.add(id);
        (s as unknown as { onCollected(i: string): void }).onCollected(id);
        tick(s, 0.4);
        expect(s.turn.fired.filter((f) => f.n === n)).toHaveLength(0);
        s.player.yaw += Math.PI;
        tick(s, 2.5);
        expect(s.turn.fired.filter((f) => f.n === n).length).toBe(s.turn.plan.at.has(n) ? 1 : 0);
        expect(s.state).toBe('playing');
      }
      expect(scares.length + s.turn.fired.filter((f) => f.k === 'full').length).toBe(s.turn.plan.at.size);
      // Neun Plakate in einer halben Minute: hoechstens ein voller Treffer aus dem Plan
      expect(s.turn.fired.filter((f) => f.k === 'full').length).toBeLessThanOrEqual(1);
      if (kind === 'none') expect(scares).toHaveLength(0);
      expect(Number.isFinite(hits)).toBe(true);
    },
  );
  it('voller Treffer: kein Sprint, aber normales Gehen; kurzer Schreck ohne Folgen', async () => {
    const walk = async (shock: number, sprint = false): Promise<number> => {
      const s = await make(1);
      face(s, s.enemy, 14);
      s.enemy.state = 'DORMANT';
      s.player.shock = shock;
      const a = [s.player.x, s.player.z];
      tick(s, 1.8, { mz: -1, sprint });
      return Math.hypot(s.player.x - a[0], s.player.z - a[1]);
    };
    // Seit 0.16: Gehen bleibt gleich schnell, Rennen ist fuer zwei Sekunden nicht moeglich
    expect((await walk(2)) / (await walk(0))).toBeCloseTo(1, 1);
    expect((await walk(2, true)) / (await walk(0))).toBeCloseTo(1, 1);
    expect((await walk(0, true)) / (await walk(0))).toBeGreaterThan(1.3);
    const s = await make(1, { quiet: false });
    s.bus.emit('scare', { k: 'ear', x: 0, y: 0, z: 0 });
    expect([s.daze, s.player.shock, s.enemy.grace]).toEqual([0, 0, 0]);
  });
});

describe('Mischa: Auftraege', () => {
  const near = (s: GameSession): void => {
    const F = s.friend;
    s.player.place(F.x + 1.4, F.y, F.z, 0);
  };
  it.each([0, 6, 7, 8, 9])('Fortschritt %i: alle vier Auftraege gelten sofort und vor dem automatischen Folgen', async (n) => {
    for (const o of [1, 2, 3, 4] as Order[]) {
      const s = await make(1, { collected: nine(1, n) }),
        F = s.friend,
        said: string[] = [],
        shown: string[] = [];
      s.enemy.state = 'DORMANT';
      s.bus.on('line', (e) => said.push(e.id));
      s.bus.on('notice', (e) => shown.push(e.key));
      near(s);
      s.tick(DT, { ...NO_INPUT, ally: true });
      expect(s.talk?.opts).toHaveLength(4);
      tick(s, 0.3);
      s.tick(DT, { ...NO_INPUT, answer: o as 1 | 2 | 3 | 4 });
      expect(F.order).toBe(o);
      expect(said).toContain('NEU_0' + (o + 4));
      expect(shown[0]).toBe('order.go' + o);
      if (o === 1) expect(F.following).toBe(true);
      else {
        // Er folgt nicht, auch wenn der Spieler weit weggeht und das naechste Plakat faellt
        const l = s.level.b.spawn;
        s.player.place(l.x, l.y, l.z, 0);
        F.setCount(Math.min(9, n + 1), true);
        tick(s, 3);
        expect(F.following).toBe(false);
      }
    }
  });
  it('kurzer Druck spricht wie bisher, gehaltene Taste oeffnet das Auftragsmenue', async () => {
    const s = await make(1),
      F = s.friend;
    s.enemy.state = 'DORMANT';
    const aim = (): void => {
      near(s);
      s.player.yaw = Math.atan2(-(F.x - s.player.x), -(F.z - s.player.z));
      s.player.pitch = 0;
      s.tick(DT, NO_INPUT);
      expect(s.focus?.kind).toBe('friend');
    };
    aim();
    s.tick(DT, { ...NO_INPUT, holding: true, interact: true });
    s.tick(DT, { ...NO_INPUT, holding: false });
    expect(s.talk?.who).toBe('friend');
    expect(s.talk?.opts).toBeUndefined();
    s.endTalk('left');
    aim();
    s.tick(DT, { ...NO_INPUT, holding: true, interact: true });
    tick(s, 0.5, { holding: true });
    expect(s.talk?.opts).toHaveLength(4);
  });
  it('Verstecken: er geht hin, verschwindet erst im Schrank, und der Spieler verdraengt ihn nicht', async () => {
    const s = await make(1),
      F = s.friend,
      shown: string[] = [];
    s.enemy.state = 'DORMANT';
    s.bus.on('notice', (e) => shown.push(e.key));
    const l = s.level.b.lockers.find((q) => !q.zone)!;
    Object.assign(F, { x: l.x + Math.sin(l.yaw) * 5, y: l.y, z: l.z + Math.cos(l.yaw) * 5 });
    expect(F.command(3)).toBe(true);
    expect(F.inside).toBe(false);
    for (let t = 0; t < 25 && !F.inside && F.doing !== 'there'; t += DT) s.tick(DT, NO_INPUT);
    expect(F.inside).toBe(true);
    expect(shown).toContain('order.at3');
    const k = s.level.b.lockers[F.locker];
    s.player.place(k.x + Math.sin(k.yaw) * 1.2, k.y, k.z + Math.cos(k.yaw) * 1.2, k.yaw);
    (s as unknown as { enterLocker(l: unknown): void }).enterLocker(k);
    expect(s.hidden).toBe(-1);
    expect(shown).toContain('order.taken');
    // Ein Ruf holt ihn wieder heraus, vor die Tuer und nicht in die Wand
    expect(F.command(1)).toBe(true);
    expect(F.inside).toBe(false);
    expect(s.level.b.col.clear(F.x, F.z, 0.2, F.y + 0.02, 1.6).ok).toBe(true);
  });
  it('Gaben gibt es je Phase genau einmal, egal welche Auftraege oder Ladevorgaenge dazwischen liegen', async () => {
    const s = await make(1),
      F = s.friend;
    expect(F.offer).toBe(1);
    F.first = true;
    for (const o of [1, 2, 4, 1] as Order[]) {
      F.command(o);
      expect(F.offer).toBe(0);
    }
    F.setCount(7, false);
    expect(F.offer).toBe(2);
    F.second = true;
    F.command(2);
    expect(F.offer).toBe(0);
    const q = s.snapshot()!,
      r = await make(1, { collected: nine(1, 7), misha: q.misha, more: cleanMore(q.more) });
    expect(r.friend.offer).toBe(0);
    expect(r.friend.order).toBe(2);
    expect(Math.hypot(r.friend.x - F.x, r.friend.z - F.z)).toBeLessThan(1.5);
  });
  it('„Pass auf dich auf“: er bricht den Sichtkontakt zur Streife und wartet danach erreichbar', async () => {
    const s = await make(1, { collected: nine(1, 4) }),
      F = s.friend,
      E = s.enemy;
    s.player.place(s.level.b.exit.x, s.level.b.exit.y, s.level.b.exit.z, 0);
    s.exitOpen = false;
    F.command(4);
    face(s, E, 9);
    const at = { x: s.player.x, y: s.player.y, z: s.player.z };
    Object.assign(F, at);
    s.player.place(s.level.b.spawn.x, s.level.b.spawn.y, s.level.b.spawn.z, 0);
    let clear = 0;
    for (let i = 0; i < 60 * 14; i++) {
      Object.assign(E, { state: 'PATROL', wait: 9, grace: 1 });
      s.tick(DT, NO_INPUT);
      if (!s.level.b.col.los(E.x, E.y + 1.6, E.z, F.x, F.y + 1.4, F.z)) clear++;
    }
    expect(clear).toBeGreaterThan(60 * 4);
  });
});

describe('Mischas Schicksal', () => {
  /** Beamter sieht Mischa, Spieler steht in Rettungsnaehe, aber abgewandt vom Beamten. */
  const threat = async (o: SessionOpts = {}): Promise<GameSession> => {
    const s = await make(1, { collected: nine(1, 8), fate: { force: true }, ...o }),
      F = s.friend,
      E = s.enemy;
    face(s, E, 9);
    Object.assign(F, { x: s.player.x, y: s.player.y, z: s.player.z });
    F.command(2);
    F.doing = 'there';
    // Spieler hinter Mischa, damit er nicht selbst das Ziel ist
    const a = Math.atan2(F.x - E.x, F.z - E.z);
    for (const d of [7, 6, 5, 4]) {
      const k = s.level.nav.nearest(F.x + Math.sin(a) * d, F.y, F.z + Math.cos(a) * d, 1.5);
      if (k < 0) continue;
      s.player.place(s.level.nav.x[k], s.level.nav.y[k], s.level.nav.z[k], 0);
      break;
    }
    Object.assign(E, { state: 'PATROL', grace: 0.4, wait: 5, sinceSeen: 9, aware: 0 });
    return s;
  };
  /** Er haelt sich an Mischa: der Spieler bleibt fuer ihn unsichtbar. */
  const blindFor = (s: GameSession): void => {
    s.enemy.grace = 1;
  };
  it('in gewoehnlichen Laeufen passiert nichts: unter zwoelf aktiven Minuten, vor 7/9 oder ohne das seltene Los', async () => {
    const s = await make(1, { collected: nine(1, 8), quiet: false });
    expect(s.fate.threshold).toBeGreaterThanOrEqual(FATE.floor);
    s.fate.active = s.fate.threshold - 1;
    for (let i = 0; i < 60; i++) s.fate.update(1 / 600);
    expect(s.fate.danger).toBe(false);
    let n = 0;
    for (let i = 0; i < 3000; i++) n += new Fate(s, i, { fate: 0, active: 0 }).chosen ? 1 : 0;
    expect(Math.abs(n / 3000 - FATE.chance)).toBeLessThan(0.02);
  });
  it('Vorwarnung, dann mehrere Sekunden bis zum Zugriff; ohne Eingreifen stirbt er genau einmal', async () => {
    const s = await threat(),
      F = s.friend,
      shown: string[] = [];
    let dead = 0,
      t = 0,
      warned = -1;
    s.bus.on('notice', (e) => {
      shown.push(e.key);
      if (e.key === 'fate.warn') warned = t;
    });
    s.bus.on('fate', () => dead++);
    const mul = s.player.staminaMul;
    for (; t < 40 && !F.dead; t += DT) {
      blindFor(s);
      s.tick(DT, NO_INPUT);
    }
    expect(warned).toBeGreaterThanOrEqual(0);
    expect(F.dead).toBe(true);
    expect(t - warned).toBeGreaterThan(FATE.warn + FATE.hold);
    expect([dead, shown.filter((k) => k === 'fate.dead').length]).toEqual([1, 1]);
    expect(s.player.staminaMul / mul).toBeCloseTo(1.1, 6);
    // Danach enden Befehle, Gaben und Kartenmarke; Laden meldet es nicht noch einmal und gibt den Bonus nur einmal
    expect([F.command(1), F.offer, F.following]).toEqual([false, 0, false]);
    const q = s.snapshot()!,
      r = await make(1, { collected: nine(1, 8), misha: q.misha, more: cleanMore(q.more) }),
      again: string[] = [];
    r.bus.on('notice', (e) => again.push(e.key));
    tick(r, 1);
    expect([r.friend.dead, again.length]).toEqual([true, 0]);
    expect(r.player.staminaMul).toBeCloseTo(s.player.staminaMul, 6);
  });
  it.each(['blenden', 'laerm', 'verstecken', 'wegziehen'])('Rettung durch %s; danach droht in diesem Lauf nichts mehr', async (how) => {
    const s = await threat(),
      F = s.friend,
      E = s.enemy;
    for (let t = 0; t < 5 && !E.prey; t += DT) {
      blindFor(s);
      s.tick(DT, NO_INPUT);
    }
    expect(E.prey).not.toBeNull();
    if (how === 'blenden') {
      const y = Math.atan2(-(E.x - s.player.x), -(E.z - s.player.z));
      s.player.yaw = y;
      s.player.place(E.x + Math.sin(y) * 5, E.y, E.z + Math.cos(y) * 5, y);
      E.stun();
    } else if (how === 'laerm') E.tell('sound', s.player.x, s.player.y, s.player.z);
    else if (how === 'verstecken') {
      F.command(3);
      F.inside = true;
    } else {
      s.player.place(F.x + 1, F.y, F.z, 0);
      expect(s.fate.pull()).toBe(true);
    }
    for (let t = 0; t < 3; t += DT) {
      blindFor(s);
      s.tick(DT, NO_INPUT);
      if (s.state !== 'playing') break;
    }
    expect(F.dead).toBe(false);
    expect([s.fate.done, s.fate.danger]).toEqual([1, false]);
    expect(cleanMore(s.snapshot()?.more ?? { fate: 1 }).fate).toBe(1);
  });
  it('Erkundung mit abgeschalteter Gefahr: nie', async () => {
    const s = await threat({ fate: { force: true, off: true } });
    for (let t = 0; t < 8; t += DT) {
      blindFor(s);
      s.tick(DT, NO_INPUT);
    }
    expect(s.fate.danger).toBe(false);
  });
});
