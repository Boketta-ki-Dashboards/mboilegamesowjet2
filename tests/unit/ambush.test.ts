import { describe, expect, it } from 'vitest';
import { flash } from '../helpers/flash';
import { arena, have, lookAt } from '../helpers/arena';
import { DT } from '../helpers/run';
import { GameSession, NO_INPUT } from '../../src/gameplay/session';
import { levelIds } from '../../src/gameplay/progress';
import { choose, closets, portals, rooms, type Plan } from '../../src/enemies/plan';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { entry } from '../../src/levels';
import { DIFF } from '../../src/gameplay/difficulty';
import { ROOM_STUN } from '../../src/enemies/militia';

const L: BuiltLevel[] = [];
const get = async (i: number): Promise<BuiltLevel> => (L[i] ??= buildLevel(await entry(i + 1)!.load()));
const cities = Array.from({ length: 10 }, (_, i) => i);
/** Sitzung mit erzwungenem Zimmerhinterhalt; der Spieler steht im Eingang. */
const lurk = (B: BuiltLevel, P: Plan, energy = 80): GameSession => {
  // Dieses Plakat haengt als letztes seiner Dreiergruppe
  const upto = Math.ceil(P.ref / 3) * 3,
    s = new GameSession(B, {
      seed: 3,
      collected: levelIds(B.def.num)
        .slice(0, upto)
        .filter((q) => !q.endsWith('0' + P.ref)),
      quiet: true,
      plan: P,
    });
  s.light.energy = energy;
  s.enemy.force(P);
  s.player.place(P.door.x, P.door.y, P.door.z, Math.atan2(-(P.x - P.door.x), -(P.z - P.door.z)));
  return s;
};
const tick = (s: GameSession, t: number, until: () => boolean = () => false, each: () => void = () => {}): number => {
  let u = 0;
  while (u < t && !until()) {
    s.tick(DT, NO_INPUT);
    each();
    u += DT;
  }
  return u;
};
/** Vom Eingang so weit auf ihn zu, bis er den Spieler bemerkt. */
const enter = (s: GameSession, P: Plan): void => {
  const w = s.level.nav.path(P.door.x, P.door.y, P.door.z, P.x, P.y, P.z, 90000)!;
  for (let i = 1; i < w.length && s.enemy.lurking; i++) {
    const a = w[i - 1],
      n = Math.ceil(Math.hypot(w[i].x - a.x, w[i].z - a.z) / 0.06);
    for (let k = 1; k <= n && s.enemy.lurking; k++) {
      s.player.place(a.x + ((w[i].x - a.x) * k) / n, a.y + ((w[i].y - a.y) * k) / n, a.z + ((w[i].z - a.z) * k) / n, s.player.yaw);
      s.tick(DT, NO_INPUT);
    }
  }
};

describe('Hinterhalte: Auswahl', () => {
  it.each(cities)('Stadt %i hat geeignete Zimmer oder Spinde mit Ausweichmoeglichkeit', async (i) => {
    const B = await get(i),
      R = rooms(B),
      C = closets(B);
    expect(R.length + C.length).toBeGreaterThan(1);
    expect(R.length, 'Zimmer').toBeGreaterThan(0);
    for (const q of R) {
      expect(portals(B, q.zone).length).toBeGreaterThan(0);
      for (const d of portals(B, q.zone)) if (Math.abs(d.y - q.y) < 1.5) expect(Math.hypot(d.x - q.x, d.z - q.z)).toBeGreaterThan(2.9);
    }
    // Zu jedem Spind gibt es einen anderen in Reichweite
    for (const q of C) expect(B.b.lockers.some((l) => l.id !== q.ref && Math.hypot(l.x - q.x, l.z - q.z) < 45)).toBe(true);
  });
  it('hoechstens einer je Versuch, oft keiner, nie zweimal hintereinander dieselbe Stelle', async () => {
    const B = await get(0),
      K = Array.from({ length: 300 }, (_, s) => choose(B, s * 7919));
    const none = K.filter((k) => !k).length;
    expect(none).toBeGreaterThan(70);
    expect(none).toBeLessThan(190);
    expect(new Set(K.map((k) => k?.kind))).toEqual(new Set([undefined, 'room', 'locker']));
    let last = '';
    for (let s = 0; s < 200; s++) {
      const p = choose(B, s * 7919, last);
      if (p) expect(p.key).not.toBe(last);
      last = p?.key ?? last;
    }
  });
});

describe.each(cities)('Zimmerhinterhalt in Stadt %i', (i) => {
  it('kuendigt sich an, laesst 1,1 s Zeit; geblendet bleibt er im Gebaeude, und der Weg hinaus ist zu schaffen', async () => {
    const B = await get(i);
    for (const P of rooms(B)) {
      const s = lurk(B, P),
        E = s.enemy,
        ev: string[] = [];
      s.bus.on('enemy', (e) => ev.push(e.e));
      expect(E.lurking).toBe(true);
      // Vor der Tuer: von hier aus darf er den Spieler noch nicht bemerken
      s.player.place(P.door.x + (P.door.x - P.x) * 0.0, P.door.y, P.door.z, s.player.yaw);
      const early = tick(s, 4, () => E.lurk !== 'wait');
      enter(s, P);
      if (early > 1.3) expect(ev, 'Vorzeichen').toContain('tell');
      expect(E.lurk, P.key).toBe('turn');
      // Ohne Reaktion: mindestens 1,1 s bis zur Jagd, kein Zugriff vorher
      const wait = tick(s, 3, () => E.state === 'CHASE' || s.state !== 'playing');
      expect(wait).toBeGreaterThan(1.1);
      expect(s.state).toBe('playing');
      // Zweiter Versuch: blenden
      const q = lurk(B, P);
      tick(q, 0.3);
      enter(q, P);
      tick(q, 0.5);
      lookAt(q, q.enemy.x, q.enemy.y + 1.45, q.enemy.z);
      const e0 = q.light.energy;
      flash(q);
      expect(q.enemy.state, P.key).toBe('STUNNED');
      expect(e0 - q.light.energy).toBeCloseTo(15, 0);
      expect(q.tally.stuns).toBe(1);
      const N = B.nav,
        E2 = q.enemy,
        at = { x: E2.x, z: E2.z };
      expect(E2.stunTime, 'eine Sekunde laenger als draussen').toBeCloseTo(DIFF.normal.stun + ROOM_STUN, 5);
      // Der ungluecklichste Fall: der Spieler steht tief im Zimmer und muss an ihm vorbei zur Tuer
      let deep = -1,
        far = -1;
      for (let k = 0; k < N.size; k++) {
        if (N.zone[k] !== P.zone || Math.abs(N.y[k] - P.y) > 0.6 || Math.hypot(N.x[k] - P.x, N.z[k] - P.z) > 4) continue;
        const o = Math.hypot(N.x[k] - P.door.x, N.z[k] - P.door.z);
        if (o > far && B.b.col.los(N.x[k], N.y[k] + 1.6, N.z[k], E2.x, E2.y + 1.6, E2.z)) {
          far = o;
          deep = k;
        }
      }
      q.player.place(N.x[deep], N.y[deep], N.z[deep], 0);
      const D = portals(B, P.zone).sort((c, d) => Math.hypot(c.x - P.x, c.z - P.z) - Math.hypot(d.x - P.x, d.z - P.z))[0],
        out = N.path(N.x[deep], N.y[deep], N.z[deep], D.ox, D.oy, D.oz, 200000)!,
        rest: number[] = [];
      let i = 1;
      for (let t = 0; t < 15 && i < out.length; t += DT) {
        const p = q.player,
          w = out[i];
        if (w.door >= 0 && !q.doorOn[w.door]) (q as unknown as { gate(d: number, o: boolean): void }).gate(w.door, true);
        if (Math.hypot(w.x - p.x, w.z - p.z) < 0.35) {
          i++;
          continue;
        }
        p.yaw = Math.atan2(-(w.x - p.x), -(w.z - p.z));
        q.tick(DT, { ...NO_INPUT, mz: -1, sprint: true });
        if (E2.state === 'STUNNED') rest.push(N.zone[N.nearest(E2.x, E2.y, E2.z, 1.5)]);
        expect(q.state, `${P.key}: Weg an ihm vorbei`).toBe('playing');
      }
      expect(i, `${P.key}: draussen angekommen`).toBe(out.length);
      expect(new Set(rest), `${P.key}: er hat das Gebaeude nicht verlassen`).toEqual(new Set([P.zone]));
      expect(Math.hypot(E2.x - at.x, E2.z - at.z) > 0.2 || E2.state !== 'STUNNED', `${P.key}: getaumelt`).toBe(true);
      expect(q.tally.stuns).toBe(1);
    }
  }, 60_000);
});

describe('Nach der Blendung und Spindschreck', () => {
  it('solange er geblendet ist, wird der Spieler im einzigen Weg weder geschoben noch gegriffen; danach geht die Jagd weiter', async () => {
    const B = await get(0),
      P = rooms(B)[0],
      s = lurk(B, P);
    enter(s, P);
    // Der Spieler stellt sich in die Tuer und bleibt dort
    s.player.place(P.door.x, P.door.y, P.door.z, 0);
    s.enemy.stun(s.view());
    s.light.energy = 40;
    const x = s.player.x,
      z = s.player.z,
      zone = B.nav.zone[B.nav.nearest(s.enemy.x, s.enemy.y, s.enemy.z, 1.5)];
    tick(s, s.enemy.stunTime - 0.1);
    expect(s.enemy.state).toBe('STUNNED');
    expect(s.state).toBe('playing');
    expect(Math.hypot(s.player.x - x, s.player.z - z)).toBeLessThan(0.05);
    expect(B.nav.zone[B.nav.nearest(s.enemy.x, s.enemy.y, s.enemy.z, 1.5)]).toBe(zone);
    // Er steht frei vor ihm: keine Ruhephase, kein Weg ins Freie
    tick(s, 0.3);
    expect(s.enemy.state).toBe('CHASE');
  });
  it('ohne freie Sicht sucht er im Gebaeude weiter, statt hinauszugehen', async () => {
    const B = await get(0),
      P = rooms(B)[0],
      s = lurk(B, P);
    enter(s, P);
    s.enemy.stun(s.view());
    const known = { x: s.enemy.lx, z: s.enemy.lz };
    // Lautlos weit weg, hinter vielen Waenden
    s.player.place(B.b.spawn.x, B.b.spawn.y, B.b.spawn.z, 0);
    s.player.crouch = 1;
    tick(s, s.enemy.stunTime + 0.1);
    expect(s.enemy.state).toBe('SEARCH');
    tick(s, 5, () => s.enemy.state !== 'SEARCH');
    expect(Math.hypot(s.enemy.x - known.x, s.enemy.z - known.z)).toBeLessThan(14);
  });
  it('ohne Energie bleibt ein laengerer Moment, um zu laufen', async () => {
    const B = await get(0),
      P = rooms(B)[0],
      s = lurk(B, P, 4);
    enter(s, P);
    // Bemerkt er die leere Lampe schon vorher, gibt er die Stelle auf; hier steht der Spieler bereits vor ihm
    if (s.enemy.lurk === 'turn') expect(tick(s, 4, () => s.enemy.state === 'CHASE')).toBeGreaterThan(2.1);
    else expect(s.enemy.state).toBe('PATROL');
  });
  it.each([0, 4, 8])('besetzter Spind in Stadt %i: Vorzeichen, Schreck, Zeit zum Reagieren, kein automatischer Tod', async (i) => {
    const B = await get(i);
    for (const P of closets(B).slice(0, 4)) {
      const s = new GameSession(B, { seed: 5, collected: levelIds(B.def.num).slice(0, 4), quiet: true, plan: P }),
        ev: string[] = [];
      s.bus.on('enemy', (e) => ev.push(e.e));
      s.enemy.force(P);
      s.player.place(P.x + 6, P.y, P.z, 0);
      expect(s.enemy.closed).toBe(true);
      tick(s, 4);
      expect(ev).toContain('tell');
      expect(s.enemy.state).toBe('CLOSET');
      s.player.place(P.x, P.y, P.z, 0);
      const l = B.b.lockers[P.ref];
      lookAt(s, l.x, l.y + 1.2, l.z);
      s.tick(DT, { ...NO_INPUT, interact: true });
      tick(s, 0.2);
      expect(s.hidden).toBe(-1);
      expect(ev).toContain('burst');
      const t = tick(s, 3, () => s.enemy.state === 'CHASE' || s.state !== 'playing');
      expect(t).toBeGreaterThan(0.9);
      expect(s.state).toBe('playing');
    }
  });
  it('andere Spinde bleiben verlaesslich, und er war dafuer wirklich unterwegs', async () => {
    const B = await get(0),
      P = closets(B)[0],
      s = new GameSession(B, { seed: 5, collected: levelIds(1).slice(0, 4), quiet: true, plan: P }),
      E = s.enemy;
    const N = B.nav;
    let far = 0;
    for (let k = 1; k < N.size; k += 7)
      if (
        N.zone[k] === 0 &&
        N.distance(N.x[k], N.y[k], N.z[k], P.x, P.y, P.z) < 45 &&
        Math.hypot(N.x[k] - B.b.spawn.x, N.z[k] - B.b.spawn.z) > 45
      ) {
        far = k;
        break;
      }
    Object.assign(E, { x: N.x[far], y: N.y[far], z: N.z[far], state: 'PATROL', t: 0, sinceSeen: 60 });
    s.player.place(B.b.spawn.x, B.b.spawn.y, B.b.spawn.z, 0);
    let max = 0,
      x = E.x,
      z = E.z;
    tick(
      s,
      70,
      () => E.closed,
      () => {
        if (!E.closed) max = Math.max(max, Math.hypot(E.x - x, E.z - z));
        x = E.x;
        z = E.z;
      },
    );
    expect(E.closed || E.plan === null).toBe(true);
    expect(max).toBeLessThan(1);
  });
  it('nach einem Geist beginnt kein Hinterhalt, und waehrend der Benommenheit springt niemand heraus', () => {
    const s = arena({ collected: have(5), quiet: true });
    const P: Plan = { kind: 'locker', ref: 0, x: 12, y: 0, z: 9.1, door: { x: 12, y: 0, z: 9.1 }, zone: 0, key: 'locker0' };
    s.enemy.force(P);
    s.player.place(12, 0, 8.6, 0);
    s.daze = 4;
    tick(s, 3);
    expect(s.enemy.closed).toBe(true);
    s.daze = 0;
    tick(s, 3, () => !s.enemy.closed);
    expect(s.enemy.closed).toBe(false);
  });
});
