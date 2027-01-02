import { ITEM } from '../../src/story/items';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { arena, arenaWith, have, setEnemy } from '../helpers/arena';
import { DT } from '../helpers/run';
import { CAPTURE_TIME, NO_INPUT, type GameSession, type InputFrame, type SessionOpts } from '../../src/gameplay/session';
import { cleanLoadout, GEAR, mods, NONE, unlockedGear, type Loadout } from '../../src/gameplay/gear';
import { freshSave, parseSave, SaveStore } from '../../src/gameplay/save';
import { SPRINT, WALK } from '../../src/player/player';
import { valve } from '../../src/world/kit-devices';

const L = (body: Loadout['body'], kit: Loadout['kit'] = null): Loadout => ({ body, kit });
const calm = (gear: Loadout, o: SessionOpts = {}): GameSession => {
  const s = arena({ collected: have(3), quiet: true, seed: 4, gear, ...o });
  s.enemy.update = () => undefined;
  s.enemy.state = 'DORMANT';
  s.light.on = false;
  return s;
};
const run = (s: GameSession, t: number, f: Partial<InputFrame> = {}): void => {
  for (let i = 0; i < Math.round(t * 60); i++) s.tick(DT, { ...NO_INPUT, ...f });
};
/** Strecke in zwei Sekunden nach dem Anlauf. */
const pace = (gear: Loadout, f: Partial<InputFrame>): number => {
  const s = calm(gear);
  s.player.place(0, 0, 8, 0);
  run(s, 0.7, f);
  const z = s.player.z;
  run(s, 1.5, f);
  return Math.abs(s.player.z - z) / 1.5;
};

describe('Ausruestung', () => {
  it('ein Gegenstand je Kapitel, zwei Plaetze, Text und Wert passen zusammen', () => {
    // Der Gegenstand des achten Kapitels gehoert seit dem Nachtrag 0.17 zu Omsk (19) statt Magadan
    expect(GEAR.map((g) => g.level)).toEqual([1, 2, 3, 4, 5, 6, 7, 19, 9, 10]);
    expect(new Set(GEAR.map((g) => g.id)).size).toBe(10);
    expect(mods(NONE)).toEqual({
      stamina: 1,
      walk: 1,
      sprint: 1,
      steps: 1,
      handling: 1,
      hold: 1,
      regen: 0,
      drain: 1,
      spare: false,
      compass: false,
      vest: false,
    });
    for (const g of GEAR) {
      const pct = /([+−])(\d+) %/.exec(g.effect.de);
      if (!pct) continue;
      const m = mods({ body: g.slot === 'body' ? g.id : null, kit: g.slot === 'kit' ? g.id : null }),
        want = 1 + (pct[1] === '+' ? 1 : -1) * (Number(pct[2]) / 100),
        v = [m.stamina, m.walk, m.sprint, m.steps, m.handling, m.drain].filter((q) => q !== 1);
      if (g.id !== 'reserve') for (const q of v) expect(q).toBeCloseTo(want, 5);
    }
  });
  it('nur Freigeschaltetes laesst sich waehlen, am richtigen Platz und nie doppelt', () => {
    expect(cleanLoadout({ body: 'lunge', kit: 'weste' }, [1])).toEqual(L('lunge'));
    expect(cleanLoadout({ body: 'weste', kit: 'lunge' }, [1, 10])).toEqual(NONE);
    expect(cleanLoadout({ body: 'quatsch', kit: 3 }, [1, 2, 3])).toEqual(NONE);
  });
  it('Gehen, Sprint, Ausdauer, Erholung und Lampe aendern sich genau wie beschrieben', () => {
    expect(pace(L('wander'), { mz: -1 }) / WALK).toBeCloseTo(1.12, 2);
    expect(pace(L('wander'), { mz: -1, sprint: true }) / SPRINT).toBeCloseTo(1, 2);
    expect(pace(L('lauf'), { mz: -1, sprint: true }) / SPRINT).toBeCloseTo(1.1, 2);
    expect(pace(L('lauf'), { mz: -1 }) / WALK).toBeCloseTo(1, 2);
    const drain = (g: Loadout): number => {
      const s = calm(g);
      s.player.place(0, 0, 8, 0);
      run(s, 1, { mz: -1, sprint: true });
      return 1 - s.player.stamina;
    };
    expect(drain(NONE) / drain(L('lunge'))).toBeCloseTo(1.1, 2);
    const back = (g: Loadout): number => {
      const s = calm(g);
      s.player.place(0, 0, 8, 0);
      run(s, 1.2, { mz: -1, sprint: true });
      const a = s.player.stamina;
      let t = 0;
      while (s.player.stamina <= a + 1e-9 && t < 3) {
        s.tick(DT, NO_INPUT);
        t += DT;
      }
      return t;
    };
    expect(back(NONE) - back(L('atem'))).toBeCloseTo(0.4, 1);
    const lamp = (g: Loadout): number => {
      const s = calm(g);
      s.light.on = true;
      run(s, 10);
      return 100 - s.light.energy;
    };
    expect(lamp(L(null, 'huelle')) / lamp(NONE)).toBeCloseTo(0.9, 2);
  });
  it('Sohlen und Handschuhe: der Beamte bekommt genau den kleineren Radius gemeldet', () => {
    const heard = (g: Loadout, f: (s: GameSession) => void): number => {
      const s = calm(g),
        R: number[] = [];
      s.enemy.hear = (_x, _y, _z, r) => void R.push(r);
      f(s);
      return Math.max(...R);
    };
    const walk = (s: GameSession): void => {
        s.player.place(0, 0, 8, 0);
        run(s, 1.5, { mz: -1 });
      },
      door = (s: GameSession): void => s.setDoor(0, true, 'player');
    expect(heard(L('sohlen'), walk) / heard(NONE, walk)).toBeCloseTo(0.85, 3);
    expect(heard(L(null, 'handschuhe'), door) / heard(NONE, door)).toBeCloseTo(0.8, 3);
  });
  it('Haltezeit am Ventil: loslassen bricht ab, Handschuhe verkuerzen um ein Fuenftel', () => {
    const time = (g: Loadout): number => {
      const s = arenaWith({ collected: have(2), quiet: true, gear: g }, { rule: 'valve' }, (b) => valve(b, 3, 0, 0, [8, 0]));
      s.enemy.update = () => undefined;
      s.enemy.state = 'DORMANT';
      const d = s.level.b.devices[0],
        x = d.x + Math.sin(d.yaw) * 1.1,
        z = d.z + Math.cos(d.yaw) * 1.1;
      s.player.place(x, 0, z, Math.atan2(-(d.x - x), -(d.z - z)));
      s.player.pitch = Math.atan2(d.y - s.player.eye, 1.1);
      s.tick(DT, { ...NO_INPUT, holding: false });
      expect(s.focus?.kind).toBe('device');
      let used = 0;
      s.bus.on('rule', (e) => e.k === 'use' && used++);
      s.tick(DT, { ...NO_INPUT, interact: true, holding: true });
      run(s, 0.4, { holding: true });
      s.tick(DT, { ...NO_INPUT, holding: false });
      expect([used, s.hold]).toEqual([0, null]);
      s.tick(DT, { ...NO_INPUT, interact: true, holding: true });
      let t = 0;
      while (!used && t < 3) {
        s.tick(DT, { ...NO_INPUT, holding: true });
        t += DT;
      }
      return t;
    };
    const a = time(NONE);
    expect(a).toBeCloseTo(0.9, 1);
    expect(time(L(null, 'handschuhe')) / a).toBeCloseTo(0.8, 1);
  });
  it('Reservebatterie: seit 0.17 eine Ersatzbatterie mehr zu Beginn, nie bei voller Lampe, uebersteht das Laden ohne Verdopplung', () => {
    const s = calm(L(null, 'reserve'));
    expect(s.sack.count('battery')).toBe(2);
    expect(calm(L(null, null)).sack.count('battery')).toBe(1);
    s.light.energy = 100;
    s.tick(DT, { ...NO_INPUT, spare: true });
    expect(s.sack.act).toBeNull();
    s.light.energy = 20;
    for (let k = 0; k < 2; k++) {
      s.tick(DT, { ...NO_INPUT, spare: true });
      for (let t = 0; t < ITEM.battery.use + 0.1; t += DT) s.tick(DT, NO_INPUT);
    }
    expect(s.light.energy).toBeGreaterThan(90);
    expect(s.sack.count('battery')).toBe(0);
    const q = s.snapshot()!,
      cp = parseSave(JSON.stringify({ ...freshSave(), completed: [1, 2, 3], checkpoint: { level: 1, ...q, time: 5, difficulty: 'easy' } }))
        .data.checkpoint!,
      t = arena({ ...cp, seed: cp.seed!, quiet: true });
    expect([t.gear.kit, t.sack.count('battery')]).toEqual(['reserve', 0]);
  });
  it('Schutzweste: ein Griff geht ins Leere, drei Sekunden Luft, der zweite zaehlt; im Schrank hilft sie nicht', () => {
    const s = arena({ collected: have(5), quiet: true, gear: L(null, 'weste') });
    s.player.place(0, 0, 0, 0);
    setEnemy(s, 0, -0.8, 'CHASE');
    let caps = 0,
      vest = 0;
    s.bus.on('capture', () => caps++);
    s.bus.on('vest', () => vest++);
    run(s, 0.3);
    expect([s.state, vest, caps, s.spent.vest]).toEqual(['playing', 1, 0, true]);
    run(s, 2.6);
    expect(s.state).toBe('playing');
    run(s, 8);
    expect([s.state === 'playing', vest]).toEqual([false, 1]);
    expect(caps).toBe(1);
    run(s, CAPTURE_TIME);
    const q = arena({ collected: have(5), quiet: true, gear: L(null, 'weste') });
    (q as unknown as { enemyEvent(e: string, o: object): void }).enemyEvent('capture', { kind: 'locker' });
    expect([q.state, q.spent.vest]).toEqual(['capture', false]);
  });
  it('alte Spielstaende: Gegenstaende abgeschlossener Kapitel sind rueckwirkend da, Zeiten bleiben', () => {
    const old = parseSave(
      JSON.stringify({
        schemaVersion: 3,
        unlocked: [1, 2, 3],
        completed: [1, 2],
        current: 3,
        archive: [],
        stats: { 1: { best: 333, runs: 2, deaths: 1 } },
        playTime: 900,
      }),
    ).data;
    expect(unlockedGear(old.completed).map((g) => g.id)).toEqual(['lunge', 'wander']);
    expect(old.stats[1]).toEqual({ best: 333, geared: 0, badge: false, runs: 2, deaths: 1 });
    expect(old.gear).toEqual(NONE);
  });
  it('Zeiten mit Ausruestung getrennt, Abzeichen nur fuer eine verbesserte Wiederholung', () => {
    const m = new Map<string, string>(),
      st = new SaveStore({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) });
    st.complete(1, 400);
    expect(st.data.stats[1]).toMatchObject({ best: 400, geared: 0, badge: false, runs: 1 });
    st.equip(L('lunge', 'weste'));
    expect(st.data.gear).toEqual(L('lunge'));
    st.complete(1, 300, st.data.gear);
    expect(st.data.stats[1]).toMatchObject({ best: 400, geared: 300, badge: false, runs: 2 });
    st.complete(1, 350);
    expect(st.data.stats[1]).toMatchObject({ best: 350, geared: 300, badge: true, runs: 3 });
  });
});

describe('Geschuetzter Sprachablauf', () => {
  it('startet nur von Hand, sendet nur mit Umgebungsfreigabe und Obergrenze', () => {
    const y = readFileSync('.github/workflows/voice.yml', 'utf8');
    expect(y).toMatch(/on:\n {2}workflow_dispatch:/);
    expect(y).not.toMatch(/^ {2}(push|pull_request|schedule|workflow_run):/m);
    expect(y).toContain('environment: stimmen');
    expect(y).toContain('default: trockenlauf');
    expect(y.split('ELEVENLABS_API_KEY:')).toHaveLength(2);
    expect(y).toContain('--max-chars "$MAX"');
    const all = readFileSync('src/audio/audio.ts', 'utf8') + readFileSync('src/app.ts', 'utf8');
    expect(all).not.toMatch(/elevenlabs|VITE_/i);
  });
});
