import { describe, expect, it } from 'vitest';
import { flash as beam } from '../helpers/flash';
import { arenaWith, have, lookAt, setEnemy } from '../helpers/arena';
import { DT } from '../helpers/run';
import { FLINCH, KNOWN, Militia, REEL, ROOM_STUN } from '../../src/enemies/militia';
import { portals, rooms } from '../../src/enemies/plan';
import { EAR, TRAIL } from '../../src/gameplay/pursuit';
import { DIFF, STAGES, type Difficulty } from '../../src/gameplay/difficulty';
import { levelIds } from '../../src/gameplay/progress';
import { GameSession, NO_INPUT, type InputFrame } from '../../src/gameplay/session';
import { VAULT } from '../../src/gameplay/vault';
import { entry } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { SPRINT } from '../../src/player/player';

/** Die sieben Situationen aus dem Auftrag 0.14.1 und die Regeln der Verfolgung. */
const built: Record<number, BuiltLevel> = {};
const level = async (n: number): Promise<BuiltLevel> => (built[n] ??= buildLevel(await entry(n)!.load()));
type Inner = GameSession;
/** Private Teile, die nur die Tests brauchen */
interface Foe {
  go(x: number, y: number, z: number): void;
  walk(v: number, dt: number): void;
  crossing(dt: number): void;
  lost(): void;
  learn(p: unknown): void;
  full: number;
  goal: { x: number; z: number };
  path: { vault?: number }[];
  points: { x: number; z: number }[];
  w: { closed(k: number): boolean; doorLocked(d: number): boolean };
}
const inner = (E: Militia): Foe => E as unknown as Foe;
const gate = (s: GameSession, d: number, o: boolean): void => (s as unknown as { gate(d: number, o: boolean): void }).gate(d, o);
const make = async (n: number, k = 6, difficulty: Difficulty = 'normal'): Promise<Inner> => {
  const s = new GameSession(await level(n), { seed: 4, quiet: true, difficulty, collected: levelIds(n).slice(0, k) });
  s.enemy.grace = 0;
  // Zusatznaechte zaehlen Schritte ihrer Aufgabe statt Plakate
  if (n > 10) {
    s.stage = k;
    s.enemy.setStage(k, STAGES[k]);
  }
  return s;
};
const tick = (s: GameSession, t: number, until: () => boolean = () => false, f: Partial<InputFrame> = {}): number => {
  let u = 0;
  while (u < t - 1e-6 && !until() && s.state === 'playing') {
    s.tick(DT, { ...NO_INPUT, ...f });
    u += DT;
  }
  return u;
};
const zoneAt = (s: GameSession, q: { x: number; y: number; z: number }): number =>
  s.level.nav.zone[s.level.nav.nearest(q.x, q.y, q.z, 1.5)];
/** Den Spieler mit echten Eingaben einen Weg entlanglaufen lassen; Tueren macht er auf. */
const run = (s: Inner, to: { x: number; y: number; z: number }, max: number, each: () => void = () => {}, sprint = true): boolean => {
  const p = s.player,
    w = s.level.nav.path(p.x, p.y, p.z, to.x, to.y, to.z, 200000)!;
  let i = 1;
  for (let t = 0; t < max && i < w.length && s.state === 'playing'; t += DT) {
    const q = w[i];
    if (q.door >= 0 && !s.doorOn[q.door]) gate(s, q.door, true);
    if (Math.hypot(q.x - p.x, q.z - p.z) < 0.35) {
      i++;
      continue;
    }
    p.yaw = Math.atan2(-(q.x - p.x), -(q.z - p.z));
    s.tick(DT, { ...NO_INPUT, mz: -1, sprint });
    each();
  }
  return i >= w.length;
};
type Room = { x: number; y: number; z: number; zone: number };
/** Staedte ohne Plakatzimmer: der freieste Platz in einem Gebaeude. */
const hall = (B: BuiltLevel): Room => {
  const N = B.nav;
  let best = -1,
    far = 0;
  for (let i = 0; i < N.size; i++) {
    if (!N.zone[i] || N.tight[i] > 1.2 || !portals(B, N.zone[i]).length) continue;
    const free = [0, 1, 2, 3].filter((a) =>
      B.b.col.los(N.x[i], N.y[i] + 1.5, N.z[i], N.x[i] + Math.sin(a * 1.571) * 2.6, N.y[i] + 1.5, N.z[i] + Math.cos(a * 1.571) * 2.6),
    ).length;
    if (free > far) {
      far = free;
      best = i;
    }
  }
  return { x: N.x[best], y: N.y[best], z: N.z[best], zone: N.zone[best] };
};
/** Ein Zimmer dieser Stadt: Beamter in der Mitte auf der Jagd, Spieler davor. */
const inRoom = async (n: number, k = 6): Promise<{ s: Inner; P: Room }> => {
  const B = await level(n),
    P = rooms(B)[0] ?? hall(B),
    s = await make(n, k),
    E = s.enemy;
  Object.assign(E, { x: P.x, y: P.y, z: P.z, state: 'CHASE', t: 0, sinceSeen: 0, grace: 1 });
  // Ein Platz in Reichweite der Lampe mit freier Sicht
  const N = B.nav;
  let best = -1,
    bd = 9;
  for (let i = 0; i < N.size; i++) {
    const d = Math.hypot(N.x[i] - P.x, N.z[i] - P.z);
    if (N.zone[i] !== P.zone || Math.abs(N.y[i] - P.y) > 0.4 || d < 1.6 || d > 3 || Math.abs(d - 2.2) > bd) continue;
    if (!B.b.col.los(N.x[i], N.y[i] + 1.6, N.z[i], P.x, P.y + 1.6, P.z)) continue;
    best = i;
    bd = Math.abs(d - 2.2);
  }
  s.player.place(N.x[best], N.y[best], N.z[best], 0);
  E.yaw = Math.atan2(s.player.x - E.x, s.player.z - E.z);
  return { s, P };
};
const flash = (s: Inner): void => {
  lookAt(s, s.enemy.x, s.enemy.y + 1.45, s.enemy.z);
  s.light.on = true;
  beam(s as unknown as GameSession);
};

describe('Situation 1: im Zimmer blenden und daneben stehen bleiben', () => {
  it.each([1, 4, 6, 10, 12, 13])(
    'Stadt %i: er bleibt, taumelt sichtbar, erholt sich eine Sekunde spaeter und jagt sofort weiter',
    async (n) => {
      const { s, P } = await inRoom(n),
        E = s.enemy,
        ev: string[] = [];
      s.bus.on('enemy', (e) => ev.push(e.e));
      flash(s);
      expect(E.state).toBe('STUNNED');
      expect(ev).toContain('reel');
      expect(E.stunTime).toBeCloseTo(DIFF.normal.stun + ROOM_STUN, 5);
      const a = { x: E.x, z: E.z };
      let steps = 0,
        last = a,
        max = 0;
      const t = tick(s, 6, () => {
        const m = Math.hypot(E.x - last.x, E.z - last.z);
        max = Math.max(max, m);
        if (m > 0.004) steps++;
        last = { x: E.x, z: E.z };
        if (E.state === 'STUNNED') expect(zoneAt(s, E)).toBe(P.zone);
        return E.state !== 'STUNNED';
      });
      expect(t).toBeCloseTo(DIFF.normal.stun + ROOM_STUN, 1);
      // Taumeln ueber viele Bilder, kein Sprung
      expect(steps).toBeGreaterThan(10);
      expect(max).toBeLessThan(0.08);
      expect(E.state, 'keine Ruhephase').toBe('CHASE');
      // Wer jetzt immer noch danebensteht, wird gestellt
      tick(s, 3);
      expect(s.state).not.toBe('playing');
    },
  );
  it('draussen bleibt die Betaeubung bei der bisherigen Dauer', async () => {
    const s = arenaWith({ quiet: true, collected: have(6) }, {});
    s.enemy.grace = 0;
    setEnemy(s, 0, -4, 'CHASE');
    flash(s);
    expect(s.enemy.state).toBe('STUNNED');
    expect(s.enemy.stunTime).toBeCloseTo(DIFF.normal.stun, 5);
    expect(tick(s, 6, () => s.enemy.state !== 'STUNNED')).toBeCloseTo(DIFF.normal.stun, 1);
    expect(s.enemy.state).toBe('CHASE');
  });
  it('das Nachbild schuetzt auf Entfernung, nicht in der Naehe', () => {
    const s = arenaWith({ quiet: true, collected: have(6) }, {}),
      E = s.enemy;
    setEnemy(s, 0, -4, 'PATROL');
    const v = { ...s.view(), lit: 1, lightOn: true, crouch: 0 };
    const free = E.sightRange(v);
    E.dazzle = 4;
    expect(E.sightRange(v)).toBeCloseTo(free * 0.42, 5);
    expect(E.sightRange({ ...v, lit: 0.4 })).toBeCloseTo(KNOWN, 5);
    for (const [d, seen] of [
      [4, true],
      [KNOWN - 0.2, true],
      [free * 0.6, false],
    ] as const) {
      setEnemy(s, 0, -d, 'PATROL');
      expect(E.sees({ ...v, lit: 1 }), `${d.toFixed(1)} m`).toBe(seen);
    }
  });
  it('durch eine Wand erkennt er ihn auch aus zwei Metern nicht', () => {
    const s = arenaWith({ quiet: true, collected: have(6) }, {}, (b) => b.solid(b.frame(0, 0, 0, 0), 0, -2, 12, 0.3, 0, 3)),
      E = s.enemy;
    s.enemy.grace = 0;
    setEnemy(s, 0, -3.2, 'CHASE');
    E.stun({ x: 9, y: 0, z: -9, vx: 0, vz: 0, zone: 0 });
    tick(s, E.stunTime + 0.05);
    expect(E.state).toBe('SEARCH');
    expect(Math.hypot(E.lx - 9, E.lz + 9)).toBeLessThan(0.1);
  });
});

describe('Situation 2: blenden und durch eine Tuer fluechten', () => {
  it.each([1, 6, 10, 13])('Stadt %i: er verlaesst das Gebaeude nicht von selbst und sucht am letzten bekannten Ort', async (n) => {
    const { s, P } = await inRoom(n),
      E = s.enemy,
      D = portals(s.level, P.zone).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0];
    flash(s);
    const at = { x: E.lx, z: E.lz };
    const seen: number[] = [];
    run(s, { x: D.ox, y: D.oy, z: D.oz }, E.stunTime - 0.2, () => seen.push(E.state === 'STUNNED' ? zoneAt(s, E) : -1));
    expect(new Set(seen.filter((q) => q >= 0))).toEqual(new Set([P.zone]));
    // Lautlos ausser Reichweite: ab hier weiss er nichts Neues mehr
    s.player.place(s.level.b.spawn.x, s.level.b.spawn.y, s.level.b.spawn.z, 0);
    const heard = { x: E.lx, z: E.lz };
    tick(s, 3, () => E.state === 'SEARCH');
    expect(E.state).toBe('SEARCH');
    const goal = inner(E).points[0];
    // Der letzte Ort ist dort, wo er ihn sah oder laufen hoerte, hoechstens in Laufrichtung verlaengert
    const near = Math.min(Math.hypot(goal.x - at.x, goal.z - at.z), Math.hypot(goal.x - heard.x, goal.z - heard.z));
    expect(near).toBeLessThan(10.5);
    expect(s.state).toBe('playing');
  });
  it('eine Tuer haelt ihn auf der Jagd nicht mehr auf', async () => {
    const s = await make(1),
      E = s.enemy,
      F = inner(E),
      N = s.level.nav,
      d = s.level.b.doors.find((q) => !q.locked && N.nearest(q.x + Math.sin(q.yaw) * 4, q.y, q.z + Math.cos(q.yaw) * 4, 1) >= 0)!,
      a = N.nearest(d.x + Math.sin(d.yaw) * 4, d.y, d.z + Math.cos(d.yaw) * 4, 1),
      b = N.nearest(d.x - Math.sin(d.yaw) * 4, d.y, d.z - Math.cos(d.yaw) * 4, 1.5);
    const time = (open: boolean): number => {
      gate(s, d.id, open);
      Object.assign(E, { x: N.x[a], y: N.y[a], z: N.z[a], state: 'CHASE', speed: 4 });
      F.go(N.x[b], N.y[b], N.z[b]);
      let t = 0;
      for (; t < 12 && Math.hypot(E.x - N.x[b], E.z - N.z[b]) > 0.6; t += DT) F.walk(4, DT);
      return t;
    };
    const free = time(true);
    expect(free).toBeLessThan(12);
    expect(time(false) - free).toBeLessThan(0.25);
  });
});

describe('Tueren', () => {
  it('faellt die Tuer zu, waehrend er im Rahmen steht, stoesst er sie wieder auf', async () => {
    const s = await make(9),
      E = s.enemy,
      F = inner(E),
      N = s.level.nav,
      d = s.level.b.doors[0],
      a = N.nearest(d.x, d.y, d.z, 0.6),
      b = [...Array(N.size).keys()].find(
        (k) => Math.hypot(N.x[k] - d.x, N.z[k] - d.z) > 8 && Math.abs(N.y[k] - d.y) < 0.5 && !F.w.closed(k),
      )!;
    expect(N.door[a]).toBe(d.id);
    gate(s, d.id, false);
    Object.assign(E, { x: N.x[a], y: N.y[a], z: N.z[a], state: 'CHASE', speed: 2 });
    F.go(N.x[b], N.y[b], N.z[b]);
    for (let t = 0; t < 2; t += DT) F.walk(4, DT);
    expect(s.doorOn[d.id]).toBe(true);
    expect(Math.hypot(E.x - d.x, E.z - d.z)).toBeGreaterThan(3);
  });
});

describe('Situation 3: blenden und sich erfolgreich verstecken', () => {
  it.each([1, 5, 9])('Stadt %i: wer waehrend der Blendung ungesehen einsteigt, bleibt unentdeckt', async (n) => {
    const s = await make(n, 4),
      E = s.enemy,
      l = s.level.b.lockers.find((q) => {
        const x = q.x + Math.sin(q.yaw) * 4,
          z = q.z + Math.cos(q.yaw) * 4;
        return (
          s.level.nav.nearest(x, q.y, z, 1) >= 0 &&
          s.level.b.col.los(x, q.y + 1.6, z, q.x + Math.sin(q.yaw) * 0.7, q.y + 1.4, q.z + Math.cos(q.yaw) * 0.7)
        );
      })!,
      f = (d: number): { x: number; y: number; z: number } => ({ x: l.x + Math.sin(l.yaw) * d, y: l.y, z: l.z + Math.cos(l.yaw) * d });
    s.player.place(f(1.2).x, l.y, f(1.2).z, l.yaw);
    Object.assign(E, { ...f(4), state: 'CHASE', yaw: l.yaw + Math.PI, sinceSeen: 0 });
    // Auf Verdacht prueft er seit 0.16 manchmal einen Schrank; Anteil und Grenzen stehen in pursuit.test.ts
    (E as unknown as { roll(): boolean }).roll = () => false;
    E.stun(s.view());
    tick(s, 0.6);
    (s as unknown as { enterLocker(l: unknown): void }).enterLocker(l);
    expect(s.hidden).toBe(l.id);
    // Er sucht nach der Blendung in der Naehe, kennt die Tuer aber nicht
    let grab = 0;
    s.bus.on('capture', () => grab++);
    tick(s, 14, () => {
      expect(E.state).not.toBe('LOCKER_INVESTIGATE');
      return false;
    });
    expect(grab).toBe(0);
    expect(s.state).toBe('playing');
  });
});

describe('Situation 4: Flucht ueber drei Fenster hintereinander', () => {
  it('die neuen Zeiten: Spieler 0,55 und 1,25 s, Miliz 0,60 s, Mischa unveraendert', () => {
    expect(VAULT).toMatchObject({ fast: 0.55, quiet: 1.25, foe: 0.6, pal: 0.8, walker: 1.45, series: 3, lock: 30 });
  });
  it.each([1, 2, 8, 10, 14, 15])('Stadt %i: sie steigt ohne Halt hinterher und laeuft danach sofort weiter', async (n) => {
    const s = await make(n),
      E = s.enemy,
      F = inner(E),
      N = s.level.nav,
      V = s.level.b.vaults.slice(0, 3);
    expect(V.length).toBe(3);
    for (const v of V) {
      const l = Math.hypot(v.a.x - v.b.x, v.a.z - v.b.z),
        ux = (v.b.x - v.a.x) / l,
        uz = (v.b.z - v.a.z) / l,
        a = N.nearest(v.a.x - ux * 2.4, v.a.y, v.a.z - uz * 2.4, 1.6),
        b = N.nearest(v.b.x + ux * 2.4, v.b.y, v.b.z + uz * 2.4, 1.6);
      if (a < 0 || b < 0) continue;
      Object.assign(E, { x: N.x[a], y: N.y[a], z: N.z[a], state: 'CHASE', speed: 4, over: null, yaw: Math.atan2(ux, uz) });
      s.vaults.st[v.id].lock = 0;
      F.go(N.x[b], N.y[b], N.z[b]);
      if (!F.path.some((q) => q.vault !== undefined)) continue;
      let over = 0,
        slow = 0,
        t = 0,
        after = -1;
      for (; t < 8 && Math.hypot(E.x - N.x[b], E.z - N.z[b]) > 0.6; t += DT) {
        const was = !!E.over;
        if (E.over) {
          F.crossing(DT);
          over += DT;
        } else F.walk(4, DT);
        if (was && !E.over) after = 0;
        if (after >= 0 && !E.over) after += DT;
        if (!E.over && E.speed < 1.6) slow += DT;
      }
      expect(over, `Ueberstieg ${v.id}`).toBeCloseTo(VAULT.foe, 1);
      expect(slow, `Ueberstieg ${v.id}: Halt davor oder danach`).toBeLessThan(0.1);
      expect(t).toBeLessThan(8);
    }
  });
  it('nach drei Landungen klemmt derselbe Ueberstieg 30 Sekunden, fuer beide Seiten', async () => {
    const s = await make(12);
    for (let i = 0; i < 3; i++) {
      s.vaults.take(0, 'player');
      s.vaults.land(0, 'player');
    }
    expect(s.vaults.st[0].lock).toBe(VAULT.lock);
    expect(s.vaults.take(0, 'foe0')).toBe(false);
  });
});

describe('Situation 5: Treppen und Stockwerke', () => {
  it.each([1, 3, 5, 9, 10, 11, 12, 15])('Stadt %i: sie nimmt Treppen, Tueren und enge Stellen fast ohne Zeitverlust', async (n) => {
    const s = await make(n),
      E = s.enemy,
      F = inner(E),
      W = F.w,
      N = s.level.nav,
      up = [...Array(N.size).keys()].filter((k) => N.zone[k] > 0 && Math.abs(N.y[k]) > 1.5 && !W.closed(k)),
      all = [...Array(N.size).keys()].filter((k) => !W.closed(k));
    expect(up.length).toBeGreaterThan(0);
    let done = 0,
      ideal = 0,
      real = 0;
    for (let i = 0; i < 60 && done < 22; i++) {
      const a = up[(i * 7919) % up.length],
        b = all[(i * 104729 + 13) % all.length],
        w = N.path(N.x[a], N.y[a], N.z[a], N.x[b], N.y[b], N.z[b], 200000);
      if (!w || w.length < 3 || w.some((q) => q.door >= 0 && W.doorLocked(q.door))) continue;
      let l = 0;
      for (let k = 1; k < w.length; k++) l += Math.hypot(w[k].x - w[k - 1].x, w[k].z - w[k - 1].z);
      if (l < 8 || l > 70) continue;
      for (const d of s.level.b.doors) if (!d.locked) gate(s, d.id, false);
      Object.assign(E, { x: N.x[a], y: N.y[a], z: N.z[a], state: 'CHASE', speed: 2, over: null, stuck: 0, doorT: 0 });
      F.go(N.x[b], N.y[b], N.z[b]);
      let t = 0;
      for (; t < 40 && !(Math.hypot(N.x[b] - E.x, N.z[b] - E.z) < 0.7 && Math.abs(N.y[b] - E.y) < 1); t += DT) {
        if (E.over) F.crossing(DT);
        else F.walk(4, DT);
      }
      expect(t, `${n}: ${N.x[a]},${N.y[a].toFixed(1)},${N.z[a]} nach ${N.x[b]},${N.z[b]}`).toBeLessThan(l / 4 + 2);
      done++;
      ideal += l / 4;
      real += t;
    }
    expect(done).toBeGreaterThan(2);
    expect(real / ideal).toBeLessThan(1.08);
  });
});

describe('Situation 6: Finale mit beiden Treffern', () => {
  it('der erste Treffer bremst nur, der zweite betaeubt; im Gebaeude eine Sekunde laenger', async () => {
    const { s, P } = await inRoom(1, 9),
      E = s.enemy;
    s.exitOpen = true;
    expect(s.stage).toBe(9);
    flash(s);
    expect(E.state).toBe('CHASE');
    expect(E.flinch).toBeGreaterThan(FLINCH - 0.1);
    expect(s.light.cooldown).toBeGreaterThan(7.4);
    // Abstand halten, bis die Lampe wieder bereit ist
    E.grace = 1;
    s.light.cooldown = 0;
    flash(s);
    expect(E.state).toBe('STUNNED');
    expect(E.stunTime).toBeCloseTo(DIFF.normal.stun + ROOM_STUN, 5);
    tick(s, E.stunTime - 0.1, () => {
      expect(zoneAt(s, E)).toBe(P.zone);
      return false;
    });
    expect(E.state).toBe('STUNNED');
  });
});

describe('Verfolgung', () => {
  it('Geduld nach Sichtverlust (0.17): Standard 4-7 s nachsetzen und 7-14 s suchen, Erkundung kuerzer, Albtraum laenger', () => {
    expect(TRAIL.normal).toMatchObject({ follow: [4, 7], search: [7, 14] });
    for (const k of ['follow', 'search'] as const)
      for (const i of [0, 1] as const) {
        expect(TRAIL.easy[k][i]).toBeLessThan(TRAIL.normal[k][i]);
        expect(TRAIL.hard[k][i]).toBeGreaterThan(TRAIL.normal[k][i]);
      }
  });
  it('verliert er ihn hinter einer Ecke, laeuft er in die letzte Laufrichtung, nicht zum wirklichen Ort', () => {
    // Wand quer: der Spieler laeuft nach +x hinter sie und wird dann lautlos nach -x versetzt
    const s = arenaWith({ quiet: true, collected: have(6) }, {}, (b) => b.solid(b.frame(0, 0, 0, 0), 4, -4, 16, 0.4, 0, 3)),
      E = s.enemy;
    E.grace = 0;
    s.player.place(-6, 0, -1, 0);
    setEnemy(s, -8, 6, 'CHASE');
    Object.assign(s.player, { vx: 4, vz: 0 });
    s.enemy.update(DT, { ...s.view(), vx: 4, vz: 0 }, false);
    expect(E.sinceSeen).toBe(0);
    const at = { x: E.lx, z: E.lz };
    s.player.place(-14, 0, -12, 0);
    let ahead = -99,
      wrong = 99;
    for (let t = 0; t < 2.2; t += DT) {
      E.update(DT, { ...s.view(), hidden: false, lit: 0 }, false);
      ahead = Math.max(ahead, E.x);
      wrong = Math.min(wrong, Math.hypot(E.x + 14, E.z + 12));
    }
    expect(ahead).toBeGreaterThan(at.x + 1);
    expect(wrong).toBeGreaterThan(8);
  });
  it('Schritte hinter der Ecke fuehren ihn weiter, ohne dass er langsamer wird', () => {
    const s = arenaWith({ quiet: true, collected: have(6) }, {}),
      E = s.enemy;
    setEnemy(s, 0, -10, 'CHASE');
    Object.assign(E, { sinceSeen: 3, grace: 0, lx: 0, lz: 0 });
    E.hear(5, 0, -6, 13, s.view());
    expect(E.state).toBe('CHASE');
    // Seit 0.17 hoert er ohne Sicht nur die Gegend, nicht den Punkt; nah und bei freier Linie weiterhin genau
    expect(Math.hypot(E.lx - 5, E.lz + 6)).toBeLessThan(EAR.max);
  });
  it('kennt er den Fluchtweg schon, laeuft er gleich ans andere Ende', () => {
    const s = arenaWith({ quiet: true, collected: have(6) }, {}),
      E = s.enemy,
      F = inner(E);
    setEnemy(s, 0, -6, 'CHASE');
    Object.assign(E, { lx: 0, ly: 0, lz: 4, sinceSeen: 3 });
    F.lost();
    expect(E.state).toBe('SEARCH');
    E.sinceSeen = 5;
    F.learn({ x: 14, y: 0, z: 2 });
    setEnemy(s, 0, -6, 'CHASE');
    Object.assign(E, { lx: 1, ly: 0, lz: 5, sinceSeen: 3 });
    F.lost();
    expect(E.state).toBe('AMBUSH');
    expect(Math.hypot(F.goal.x - 14, F.goal.z - 2)).toBeLessThan(1);
  });
  it('auf heisser Spur genuegt ein Blick aus der Naehe; ohne Spur stutzt er zuerst', () => {
    const go = (hot: number): string => {
      const s = arenaWith({ quiet: true, collected: have(6) }, {}),
        E = s.enemy;
      s.player.place(0, 0, 0, 0);
      setEnemy(s, 0, -4.5, 'SEARCH');
      Object.assign(E, { hot, grace: 0, aware: 0 });
      E.update(DT, { ...s.view(E), lit: 1 }, false);
      return E.state;
    };
    expect(go(10)).toBe('CHASE');
    expect(go(0)).toBe('SEARCH');
  });
  it('kein Rueckzug mitten in der Jagd, ausser in der Erkundung', () => {
    const go = (difficulty: Difficulty): string => {
      const s = arenaWith({ quiet: true, collected: have(2), difficulty }, {}),
        E = s.enemy;
      setEnemy(s, 0, -9, 'CHASE');
      Object.assign(E, { winded: true, breath: 0.1, grace: 0 });
      E.update(DT, { ...s.view(E), lit: 1 }, false);
      return E.state;
    };
    expect(go('normal')).toBe('CHASE');
    expect(go('hard')).toBe('CHASE');
    expect(go('easy')).toBe('RETREAT');
  });
  it('ausser im Albtraum bleibt jede Gangart unter dem Sprint des Spielers', async () => {
    for (const d of ['easy', 'normal'] as const)
      for (const k of [3, 6, 9]) {
        const s = await make(1, k, d);
        expect(inner(s.enemy).full).toBeLessThan(SPRINT);
      }
  });
  it('das Taumeln ist kuerzer als jede Blendung', () => {
    for (const d of Object.values(DIFF)) expect(REEL).toBeLessThan(d.stun);
  });
});
