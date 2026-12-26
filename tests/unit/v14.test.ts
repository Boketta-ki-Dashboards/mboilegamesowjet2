import { beforeAll, describe, expect, it } from 'vitest';
import { FLINCH, FLINCH_PACE, type Militia } from '../../src/enemies/militia';
import { Flashlight, STUN_COST, STUN_LOCK } from '../../src/gameplay/flashlight';
import { cleanMore, freshMore } from '../../src/gameplay/more';
import { posterId } from '../../src/gameplay/progress';
import { GameSession, NO_INPUT, type InputFrame, type SessionOpts } from '../../src/gameplay/session';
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
const make = async (n: number, o: SessionOpts = {}): Promise<GameSession> => new GameSession(await level(n), { quiet: true, seed: 5, ...o });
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
  const shoot = (s: GameSession): void => s.tick(DT, { ...NO_INPUT, stun: true });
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
