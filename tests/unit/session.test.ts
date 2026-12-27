import { describe, expect, it } from 'vitest';
import { flash } from '../helpers/flash';
import { STUN_ANGLE, STUN_RANGE } from '../../src/gameplay/flashlight';
import { MapProjection, markers } from '../../src/gameplay/mapmodel';
import { posterId } from '../../src/gameplay/progress';
import { CAPTURE_TIME, type GameSession, NO_INPUT } from '../../src/gameplay/session';
import { arena, facePoster, have, lookAt, setEnemy } from '../helpers/arena';
import { DT, idle, press } from '../helpers/run';

const take = (s: GameSession, n: number): void => {
  facePoster(s, n);
  idle(s, 2 * DT);
  press(s, 'interact');
};
const openLocker = (s: GameSession, x = 12): void => {
  s.player.place(x, 0, 8.6, Math.PI);
  lookAt(s, x, 1.2, 10);
  idle(s, 2 * DT);
  press(s, 'interact');
};

describe('Plakate in der Sitzung', () => {
  it('nur Plakate der aktiven Gruppe lassen sich nehmen', () => {
    const s = arena();
    take(s, 5);
    expect(s.collected.size).toBe(0);
    take(s, 2);
    expect([...s.collected]).toEqual([posterId(1, 2)]);
    take(s, 2);
    expect(s.collected.size).toBe(1);
  });
  it('Stufe, Karte und Ereignisse folgen jedem Fund; Ausgang erst nach 9/9', () => {
    const s = arena(),
      seen: number[] = [],
      maps: string[][] = [];
    let unlocked = 0;
    s.bus.on('stage', (e) => seen.push(e.n));
    s.bus.on('mapUpdated', (e) => maps.push(e.active));
    s.bus.on('exitUnlocked', () => unlocked++);
    s.enemy.d = { ...s.enemy.d, sight: 0 };
    for (const n of [3, 1, 2, 6, 4, 5, 9, 8, 7]) {
      setEnemy(s, 25, 15, 'STUNNED');
      expect(s.exitOpen).toBe(false);
      take(s, n);
    }
    expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(maps[2]).toEqual([posterId(1, 4), posterId(1, 5), posterId(1, 6)]);
    expect(maps[5]).toEqual([posterId(1, 7), posterId(1, 8), posterId(1, 9)]);
    expect(maps[8]).toEqual([]);
    setEnemy(s, 25, 15, 'STUNNED');
    for (let i = 0; i < 20 && !s.exitOpen; i++) {
      setEnemy(s, 25, 15, 'STUNNED');
      idle(s, 0.5);
    }
    expect(unlocked).toBe(1);
    expect(s.exitOpen).toBe(true);
    s.player.place(0, 0, 27, 0);
    idle(s, DT);
    expect(s.state).toBe('complete');
  });
  it('gesperrter Ausgang: weder die Tuer noch das Betreten der Zone beendet das Kapitel', () => {
    const s = arena({ collected: have(8) });
    s.setDoor(1, true, 'player');
    expect(s.doorOn[1]).toBe(false);
    s.player.place(0, 0, 27, 0);
    idle(s, 0.5);
    expect(s.state).toBe('playing');
  });
});

describe('Karte', () => {
  it('Marker liegen exakt auf den projizierten Weltpositionen und wechseln ohne Neuoeffnen', () => {
    const s = arena(),
      P = new MapProjection(s.level.def.terrain.half, 1000);
    const posters = (): string[] =>
      markers(s, P)
        .filter((m) => m.kind === 'poster')
        .map((m) => m.id);
    expect(posters()).toEqual([1, 2, 3].map((n) => posterId(1, n)));
    for (const m of markers(s, P).filter((q) => q.kind === 'poster')) {
      const w = s.spot(m.id),
        [x, z] = P.inverse(m.x, m.y);
      expect(x).toBeCloseTo(w.x, 6);
      expect(z).toBeCloseTo(w.z, 6);
    }
    for (const n of [1, 2, 3]) take(s, n);
    expect(posters()).toEqual([4, 5, 6].map((n) => posterId(1, n)));
    expect(markers(s, P).some((m) => m.kind === 'exit')).toBe(false);
  });
  it('Norden ist oben, Osten rechts, der Pfeil dreht mit', () => {
    const P = new MapProjection(100, 1000);
    expect(P.y(-50)).toBeLessThan(P.y(50));
    expect(P.x(50)).toBeGreaterThan(P.x(-50));
    expect(P.heading(0)).toBeCloseTo(0);
    // Blick nach Osten: yaw = -90 Grad, Pfeil 90 Grad im Uhrzeigersinn
    expect(P.heading(-Math.PI / 2)).toBeCloseTo(Math.PI / 2);
  });
  it('der Ausgang erscheint erst nach der Freischaltung', () => {
    const s = arena({ collected: have(9) }),
      P = new MapProjection(30, 500);
    expect(s.exitOpen).toBe(true);
    expect(markers(s, P).filter((m) => m.kind === 'exit')).toHaveLength(1);
  });
});

describe('Stun', () => {
  const aim = (d: number, off = 0): GameSession => {
    const s = arena({ collected: have(5) });
    s.player.place(0, 0, 0, 0);
    setEnemy(s, 0, -d, 'CHASE');
    lookAt(s, Math.sin(off) * d, 1.45, -Math.cos(off) * d);
    return s;
  };
  it('trifft im Kegel und in Reichweite: -15 %, Lampe aus, 7,5 s Sperre, Figur taumelt zurueck und steht', () => {
    const s = aim(5),
      sec = flash(s, 'light');
    // Seit 0.16: gut eine Sekunde im Kegel, ein Tastendruck allein genuegt nicht
    expect(sec).toBeGreaterThan(1.05);
    expect(sec).toBeLessThan(1.25);
    expect(s.stuns).toBe(1);
    expect(s.light.energy).toBeCloseTo(85, 0);
    expect(s.light.on).toBe(false);
    expect(s.enemy.state).toBe('STUNNED');
    // Seit 0.14.1 taumelt er sichtbar aus dem Licht: hoechstens einen Meter, weg vom Spieler, danach steht er still
    const a = { x: s.enemy.x, z: s.enemy.z };
    idle(s, 1);
    const b = { x: s.enemy.x, z: s.enemy.z };
    expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeGreaterThan(0.3);
    expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThan(1);
    expect(s.enemy.dist(s.player)).toBeGreaterThan(Math.hypot(a.x - s.player.x, a.z - s.player.z) + 0.3);
    idle(s, 1);
    expect(s.enemy.state).toBe('STUNNED');
    expect(Math.hypot(s.enemy.x - b.x, s.enemy.z - b.z)).toBeLessThan(0.05);
    press(s, 'light');
    expect(s.light.on).toBe(false);
  });
  it('ausser Reichweite oder ausserhalb des Kegels schaltet F nur das Licht', () => {
    for (const s of [aim(STUN_RANGE + 1), aim(5, STUN_ANGLE + 0.1)]) {
      press(s, 'light');
      expect(s.stuns).toBe(0);
      expect(s.light.on).toBe(true);
      expect(s.light.energy).toBeGreaterThan(99.9);
    }
  });
  it('die reine Stun-Taste verbraucht ohne Ziel nichts', () => {
    const s = aim(STUN_RANGE + 2);
    press(s, 'stun');
    expect(s.light.energy).toBe(100);
    expect(s.light.on).toBe(false);
  });
  it('durch Waende wirkt der Stun nicht', () => {
    const s = arena({ collected: have(5) });
    s.player.place(-2.7, 0, 10, Math.PI);
    setEnemy(s, -2.7, 14, 'CHASE');
    lookAt(s, -2.7, 1.45, 14);
    press(s, 'light');
    expect(s.stuns).toBe(0);
  });
  it('unter 10 % verhindert die Energie den Stun', () => {
    const s = aim(5);
    s.light.energy = 9;
    press(s, 'stun');
    expect(s.stuns).toBe(0);
    expect(s.light.energy).toBe(9);
    expect(s.enemy.state).not.toBe('STUNNED');
  });
});

describe('Schrank', () => {
  it('ungesehen betreten: sicher, Suche endet, Verlassen funktioniert', () => {
    const s = arena({ collected: have(5) });
    openLocker(s);
    expect(s.hidden).toBe(0);
    setEnemy(s, 0, 0, 'PATROL');
    idle(s, 60);
    expect(s.state).toBe('playing');
    expect(s.enemy.state).not.toBe('CHASE');
    s.enemy.state = 'STUNNED';
    s.enemy.t = 0;
    press(s, 'interact');
    idle(s, 0.6);
    expect(s.hidden).toBe(-1);
    expect(s.level.b.col.clear(s.player.x, s.player.z, 0.25, 0).ok).toBe(true);
  });
  it('zu spaet, vor den Augen des Verfolgers: herausgezogen', () => {
    const s = arena({ collected: have(6) });
    s.player.place(12, 0, 8.6, Math.PI);
    lookAt(s, 12, 1.2, 10);
    setEnemy(s, 12, 5.5, 'CHASE');
    idle(s, DT);
    press(s, 'interact');
    expect(s.enemy.state).toBe('LOCKER_INVESTIGATE');
    idle(s, 6);
    expect(s.captureKind).toBe('locker');
    expect(s.state).toBe('gameover');
  });
  it('im Schrank gibt es weder Licht noch Stun noch Bewegung', () => {
    const s = arena({ collected: have(5) });
    openLocker(s);
    idle(s, 1);
    const { x, z } = s.player;
    idle(s, 1, { mx: 1, mz: -1, light: true });
    expect(s.light.on).toBe(false);
    expect(s.light.energy).toBe(100);
    expect([s.player.x, s.player.z]).toEqual([x, z]);
  });
  it('hunderte Ein- und Ausstiege hinterlassen keinen falschen Zustand', () => {
    const s = arena();
    for (let i = 0; i < 100; i++) {
      openLocker(s, i % 2 ? 12 : -12);
      expect(s.hidden).toBe(i % 2 ? 0 : 1);
      idle(s, 0.9);
      press(s, 'interact');
      idle(s, 0.5);
      expect(s.hidden).toBe(-1);
      expect(s.lockerPhase).toBe('none');
    }
  });
});

describe('Zugriff und Neustart', () => {
  it('Beruehrung loest die Sequenz genau einmal aus und endet nach fester Zeit', () => {
    const s = arena({ collected: have(5) });
    let caps = 0,
      over = 0;
    s.bus.on('capture', () => caps++);
    s.bus.on('gameover', () => over++);
    s.player.place(0, 0, 0, 0);
    setEnemy(s, 0, -0.8, 'CHASE');
    idle(s, DT);
    expect(s.state).toBe('capture');
    expect(s.snapshot()).toBeNull();
    // Eingaben sind waehrenddessen wirkungslos
    idle(s, CAPTURE_TIME - 0.1, { mz: -1, light: true, interact: true, stun: true });
    expect(s.state).toBe('capture');
    expect(s.player.z).toBe(0);
    idle(s, 0.3);
    expect([s.state, caps, over]).toEqual(['gameover', 1, 1]);
  });
  it('durch eine geschlossene Tuer kann nicht zugegriffen werden', () => {
    const s = arena({ collected: have(5) });
    s.player.place(0, 0, 11.6, 0);
    setEnemy(s, 0, 12.45, 'CHASE');
    idle(s, DT);
    expect(s.state).toBe('playing');
  });
  it('Neustart ist vollstaendig frisch, auch die Tueren', () => {
    const a = arena({ collected: have(9) });
    expect(a.doorOn[1]).toBe(true);
    a.setDoor(0, true, 'player');
    a.dispose();
    const s = arena();
    expect(s.collected.size).toBe(0);
    expect(s.stage).toBe(0);
    expect(s.light.energy).toBe(100);
    expect(s.enemy.state).toBe('DORMANT');
    expect(s.doorOn).toEqual([false, false]);
    expect(s.level.b.doors.map((d) => s.level.b.col.boxes[d.box].on)).toEqual([true, true]);
  });
  it('20 Neustarts mit gleichem Startwert laufen identisch', () => {
    const run = (): string => {
      const s = arena({ collected: have(4), seed: 9 });
      for (let i = 0; i < 600; i++) s.tick(DT, { ...NO_INPUT, mz: -0.4, lookX: 0.004 });
      const r = [s.player.x, s.player.z, s.enemy.x, s.enemy.z, s.enemy.state].join();
      s.dispose();
      return r;
    };
    const first = run();
    for (let i = 0; i < 20; i++) expect(run()).toBe(first);
  });
});

describe('Bewegung', () => {
  it('Strecke haengt nicht von der Bildrate ab', () => {
    const walk = (hz: number): number => {
      const s = arena();
      s.player.place(-15, 0, 0, -Math.PI / 2);
      for (let i = 0; i < 5 * hz; i++) s.tick(1 / hz, { ...NO_INPUT, mz: -1 });
      return s.player.x + 15;
    };
    const d = [30, 60, 120].map(walk);
    expect(Math.max(...d) - Math.min(...d)).toBeLessThan(0.35);
    expect(d[1]).toBeGreaterThan(12);
  });
  it('von einer Podestkante gestiegen steckt niemand fest', () => {
    // 0.9.0: genau auf der Kante war jede Bewegung gesperrt (Kulturhaus in Workuta, rechts neben den Saeulen)
    const s = arena({ quiet: true });
    s.level.b.solid(s.level.b.frame(0, 0, 0, 0), -5, 5, 4, 4, -1, 0.42, { see: true });
    try {
      for (const [mx, mz] of [
        [1, 0],
        [0, 1],
        [0, -1],
      ]) {
        s.player.place(-3, 0, 5, 0);
        idle(s, 1.5, { mx, mz });
        expect(Math.hypot(s.player.x + 3, s.player.z - 5)).toBeGreaterThan(1);
      }
    } finally {
      s.level.b.col.boxes[s.level.b.col.boxes.length - 1].on = false;
    }
  });
  it('kein Durchtunneln duenner Tueren, auch beim Sprint mit 20 Hz', () => {
    const s = arena();
    s.player.place(0, 0, 8, Math.PI);
    for (let i = 0; i < 80; i++) s.tick(1 / 20, { ...NO_INPUT, mz: -1, sprint: true });
    expect(s.player.z).toBeLessThan(12);
  });
  it('Tueren lassen sich oeffnen und schliessen, aber nicht auf den Spieler', () => {
    const s = arena();
    s.player.place(0, 0, 10.3, Math.PI);
    idle(s, 2 * DT);
    press(s, 'interact');
    expect(s.doorOn[0]).toBe(true);
    s.player.place(0, 0, 12, Math.PI);
    s.setDoor(0, false, 'player');
    expect(s.doorOn[0]).toBe(true);
    s.player.place(0, 0, 14, 0);
    s.setDoor(0, false, 'player');
    expect(s.doorOn[0]).toBe(false);
  });
});
