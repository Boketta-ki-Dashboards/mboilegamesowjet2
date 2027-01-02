import { describe, expect, it } from 'vitest';
import { LEVELS, entry } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { GameSession, NO_INPUT } from '../../src/gameplay/session';
import { STAGES } from '../../src/gameplay/difficulty';
import { WATER } from '../../src/gameplay/things';
import { DAILY, SCENES } from '../../src/world/daily';
import { DT } from '../helpers/run';

const C: BuiltLevel[] = [];
const get = async (n: number): Promise<BuiltLevel> => (C[n] ??= buildLevel(await entry(n)!.load()));
const nums = LEVELS.map((l) => l.num);
/** Stellt den Spieler vor ein Ding und laesst ihn hinsehen. */
const face = (s: GameSession, q: { x: number; y: number; z: number; yaw: number }, d = 1.2): void => {
  const x = q.x + Math.sin(q.yaw) * d,
    z = q.z + Math.cos(q.yaw) * d,
    P = s.player,
    g = s.level.b.col.ground(x, z, q.y, 0.9);
  P.place(x, g.y, z, Math.atan2(-(q.x - x), -(q.z - z)));
  P.zone = g.zone;
  P.pitch = Math.atan2(q.y - P.eye, d);
};
const quiet = async (n: number): Promise<GameSession> => {
  const s = new GameSession(await get(n), { seed: 5, quiet: true });
  s.enemy.grace = 1e9;
  return s;
};

describe('Fuenfzig Alltagsgegenstaende', () => {
  it('alle fuenfzig stehen im Spiel, jeder mit eigener Nummer und eigenem Namen', async () => {
    expect(DAILY.map((d) => d.id)).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
    expect(new Set(DAILY.map((d) => d.name)).size).toBe(50);
    const seen = new Set<number>();
    for (const n of nums) for (const p of (await get(n)).b.daily) seen.add(p.id);
    expect([...seen].sort((a, b) => a - b)).toEqual(DAILY.map((d) => d.id));
  });
  it.each(nums)('Stadt %i: Hof, Eingang und Betrieb sind vollstaendig, dazu ein belebter Raum', async (n) => {
    const P = (await get(n)).b.daily;
    for (const s of SCENES[n]) for (const id of s.ids) expect(P.some((p) => p.id === id && p.scene === s.kind)).toBe(true);
    expect(new Set(P.map((p) => p.scene))).toEqual(new Set(['hof', 'eingang', 'betrieb', 'innen']));
  });
  it.each(nums)('Stadt %i: nichts verstellt Plakate, Schraenke, Tueren oder Wege', async (n) => {
    const { b } = await get(n);
    for (const p of b.daily) {
      const R = DAILY[p.id - 1].size[0] / 2,
        near = (q: { x: number; y: number; z: number }): number => (Math.abs(q.y - p.y) > 2.6 ? 99 : Math.hypot(q.x - p.x, q.z - p.z));
      for (const q of b.posters) expect(near(q)).toBeGreaterThan(R + 0.6);
      for (const q of b.lockers) expect(near(q)).toBeGreaterThan(R + 0.5);
      for (const q of b.doors) expect(near(q)).toBeGreaterThan(R + 0.4);
    }
    // Wegpunkte der Streife bleiben frei
    for (const q of [...b.patrol, ...b.watch])
      for (const p of b.daily) expect(p.zone || Math.hypot(q.x - p.x, q.z - p.z) > DAILY[p.id - 1].size[1] / 2 + 0.5).toBeTruthy();
  });
  it.each(nums)('Stadt %i: vor jedes Ding kann man zu Fuss treten', async (n) => {
    const { b, nav, sealed } = await get(n);
    for (const p of b.daily) {
      const d = DAILY[p.id - 1].size[1] / 2 + 0.8,
        k = nav.nearest(p.x + Math.sin(p.yaw) * d, p.y + 0.2, p.z + Math.cos(p.yaw) * d, 2.5);
      expect([p.id, k >= 0 && !sealed[k]]).toEqual([p.id, true]);
    }
  });
  it('jeder bedienbare Gegenstand zeigt seine Aufforderung aus der Naehe', async () => {
    let k = 0;
    for (const n of nums) {
      const s = await quiet(n);
      for (const d of s.level.b.devices.filter((q) => ['water', 'arrow', 'radio'].includes(q.kind))) {
        face(s, d);
        s.tick(DT, NO_INPUT);
        expect([n, d.kind, s.focus?.kind, s.focus?.key]).toEqual([n, d.kind, 'device', 'prompt.' + d.kind]);
        k++;
      }
    }
    expect(k).toBeGreaterThanOrEqual(6);
  });
});

describe('Wasserautomat, Pfeil und Radio', () => {
  it('Kopeke liegt bereit, E wirft sie ein, Wasser steigt, das Glas klirrt und jemand sieht her', async () => {
    // In knapp der Haelfte der Naechte steht dort jemand; geprueft wird eine davon (Startwert seit 0.17 neu, das Wegenetz hat sich geaendert)
    const s = new GameSession(await get(10), { seed: 3, plan: null }),
      d = s.level.b.devices.find((q) => q.kind === 'water')!,
      part = (id: string) => s.things.find((p) => p.id === id + d.id)!,
      cues: string[] = [];
    s.bus.on('rule', (e) => void (e.k === 'act' && cues.push(e.id)));
    s.enemy.grace = 1e9;
    // Kommt man in die Naehe, wartet dort schon jemand
    face(s, d, 16);
    for (let t = 0; t < 12 && !s.civ.list.some((v) => Math.hypot(v.x - d.x, v.z - d.z) < 11.5); t += DT) s.tick(DT, NO_INPUT);
    const c = s.civ.list.find((v) => Math.hypot(v.x - d.x, v.z - d.z) < 11.5)!;
    expect(c).toBeDefined();
    expect(part('coin').on).toBe(true);
    face(s, d);
    s.tick(DT, NO_INPUT);
    s.tick(DT, { ...NO_INPUT, interact: true });
    expect(part('coin').on).toBe(false);
    let mid = 0;
    for (let t = 0; t < WATER.clink + 0.2; t += DT) {
      s.tick(DT, NO_INPUT);
      if (Math.abs(t - 2.3) < DT) mid = part('glass').v;
    }
    expect(mid).toBeGreaterThan(0.3);
    expect(mid).toBeLessThan(0.7);
    expect(part('glass').v).toBe(1);
    expect(cues).toEqual(['coin', 'water_fill', 'coin']);
    // Jemand in der Naehe sieht her; wer, haengt davon ab, wer gerade dort steht
    expect(s.civ.list.some((v) => v.at?.x === d.x && v.at?.z === d.z)).toBe(true);
    expect(c.persona).toBeDefined();
    // Einmal je Lauf und ohne jede Belohnung
    s.tick(DT, NO_INPUT);
    expect(s.focus?.id === d.id && s.focus?.kind === 'device').toBe(false);
    expect(s.collected.size).toBe(0);
  });
  it('das Klirren lockt einen Beamten in Hoerweite an, einen fernen nicht', async () => {
    for (const [far, on] of [
      [9, true],
      [40, false],
    ] as const) {
      const s = await quiet(5),
        d = s.level.b.devices.find((q) => q.kind === 'water')!,
        E = s.enemy;
      s.stage = 3;
      E.setStage(3, STAGES[3]);
      Object.assign(E, { x: d.x + far, y: d.y, z: d.z, state: 'PATROL', grace: 0, stage: 3 });
      face(s, d);
      s.tick(DT, NO_INPUT);
      s.tick(DT, { ...NO_INPUT, interact: true });
      for (let t = 0; t < 1; t += DT) s.tick(DT, NO_INPUT);
      s.player.place(s.level.b.spawn.x, s.level.b.spawn.y, s.level.b.spawn.z, 0);
      Object.assign(E, { x: d.x + far, z: d.z, state: 'PATROL', grace: 0 });
      let heard = false;
      for (let t = 0; t < WATER.clink + 0.3; t += DT) {
        s.tick(DT, NO_INPUT);
        heard ||= E.hint?.src === 'sound' && Math.hypot(E.hint.x - d.x, E.hint.z - d.z) < 6;
      }
      expect([far, heard]).toEqual([far, on]);
    }
  });
  it('der Pfeil laesst sich hin- und herstellen, das Radio einmal einschalten', async () => {
    const s = await quiet(6),
      a = s.level.b.devices.find((q) => q.kind === 'arrow')!,
      p = s.things.find((q) => q.id === 'arrow' + a.id)!;
    face(s, a);
    for (const v of [1, 0, 1]) {
      s.tick(DT, NO_INPUT);
      s.tick(DT, { ...NO_INPUT, interact: true });
      expect(p.v).toBe(v);
    }
    const t = await quiet(3),
      r = t.level.b.devices.find((q) => q.kind === 'radio')!;
    face(t, r, 0.9);
    t.tick(DT, NO_INPUT);
    t.tick(DT, { ...NO_INPUT, interact: true });
    expect(t.things.find((q) => q.id === 'radio' + r.id)!.v).toBe(1);
    t.tick(DT, NO_INPUT);
    expect(t.focus?.key).not.toBe('prompt.radio');
  });
});

describe('Milchladen in Workuta', () => {
  it('Klappe hoch, Kiste weg: beide Durchgaenge werden breiter, das Plakat an der Rueckwand bleibt erreichbar', async () => {
    const s = await quiet(1),
      { col, devices, posters } = s.level.b;
    for (const kind of ['hatch', 'push'] as const) {
      const d = devices.find((q) => q.kind === kind)!,
        p = s.things.find((q) => q.id === kind + d.id)!,
        x0 = [p.x, p.z];
      expect(col.boxes[d.box![0]].on).toBe(true);
      face(s, d, 1.1);
      s.tick(DT, NO_INPUT);
      expect(s.focus?.key).toBe('prompt.' + kind);
      s.tick(DT, { ...NO_INPUT, interact: true });
      for (let t = 0; t < 0.8; t += DT) s.tick(DT, NO_INPUT);
      expect(p.v).toBe(1);
      expect(col.boxes[d.box![0]].on).toBe(false);
      if (kind === 'push') {
        expect(col.boxes[d.box![1]].on).toBe(true);
        expect(Math.hypot(p.x - x0[0], p.z - x0[1])).toBeCloseTo(0.75, 2);
      }
    }
    // Neue Nacht: alles steht wieder an seinem Platz
    const t = await quiet(1),
      d = devices.find((q) => q.kind === 'push')!;
    expect([col.boxes[d.box![0]].on, col.boxes[d.box![1]].on]).toEqual([true, false]);
    const P = posters.find((q) => q.n === 3)!;
    t.player.place(P.x + P.nx * 1.2, t.level.b.baseH(P.x, P.z), P.z + P.nz * 1.2, Math.atan2(P.nx, P.nz));
    t.tick(DT, NO_INPUT);
    expect(t.focus?.kind).toBe('poster');
  });
});

describe('Bus der Linie 8', () => {
  it('man steigt vorn ein, geht durch und zur Mitteltuer wieder hinaus', async () => {
    const s = await quiet(7),
      q = s.level.b.daily.find((p) => p.id === 20)!,
      c = Math.cos(q.yaw),
      n = Math.sin(q.yaw),
      at = (lx: number, lz: number): [number, number] => [q.x + lx * c + lz * n, q.z - lx * n + lz * c],
      P = s.player,
      go = (lx: number, lz: number, max = 6): boolean => {
        const [x, z] = at(lx, lz);
        for (let t = 0; t < max; t += DT) {
          if (Math.hypot(P.x - x, P.z - z) < 0.25) return true;
          P.yaw = Math.atan2(-(x - P.x), -(z - P.z));
          s.tick(DT, { ...NO_INPUT, mz: -1 });
        }
        return false;
      };
    const [x, z] = at(3.75, 2.6);
    P.place(x, s.level.b.col.ground(x, z, q.y + 0.5).y, z, 0);
    expect(go(3.75, 0.4)).toBe(true);
    expect(P.y - q.y).toBeCloseTo(0.42, 1);
    expect(go(0, 0.35)).toBe(true);
    expect(P.y - q.y).toBeCloseTo(0.42, 1);
    expect(go(0, 2.6)).toBe(true);
    expect(P.y - q.y).toBeLessThan(0.25);
  });
});
