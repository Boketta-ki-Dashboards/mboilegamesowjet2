import { isExtra } from '../../src/levels/order';
import { describe, expect, it } from 'vitest';
import { along, doorAt, kerbside, ride, RIDE, SHOT, travel, type RideKind } from '../../src/gameplay/film';
import { GameSession, NO_INPUT } from '../../src/gameplay/session';
import { levelIds } from '../../src/gameplay/progress';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { entry, ALL_MAPS } from '../../src/levels';
import { DT } from '../helpers/run';

const L: BuiltLevel[] = [];
const get = async (i: number): Promise<BuiltLevel> => (L[i] ??= buildLevel(await entry(i + 1)!.load()));
const cities = Array.from({ length: 10 }, (_, i) => i),
  every = ALL_MAPS.map((q) => q.num - 1),
  /** Jede Abfahrt: Stadt und Ausgang; die drei Staedte seit 0.17 und Prypjat haben zwei */
  rides: [number, 0 | 1][] = [...every.map((i): [number, 0 | 1] => [i, 0]), [15, 1], [16, 1], [17, 1], [20, 1]];
describe('Abfahrtsfilm', () => {
  it('mindestens vier verschiedene Abfahrten, jede Stadt mit eigener Zieltafel', async () => {
    const F = await Promise.all(cities.map(async (i) => (await get(i)).def.night.film));
    expect(new Set(F.map((f) => f.kind)).size).toBeGreaterThanOrEqual(4);
    expect(new Set(F.map((f) => f.plate)).size).toBe(10);
    expect(F[6]).toMatchObject({ kind: 'bus' });
    expect(F[6].plate.startsWith('8')).toBe(true);
  });
  it('faehrt weich an: Weg, Tempo und Raddrehung passen zusammen', async () => {
    const f = (await get(6)).def.night.film;
    let d = 0,
      p = ride(f, 0);
    for (let t = 0; t < SHOT.end; t += 1 / 60) {
      const q = ride(f, t);
      expect(q.d).toBeGreaterThanOrEqual(d - 1e-9);
      expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeLessThan((f.speed / 60) * 1.25);
      expect(Math.abs(Math.atan2(Math.sin(q.h - p.h), Math.cos(q.h - p.h)))).toBeLessThan(0.05);
      d = q.d;
      p = q;
    }
    expect(d).toBeGreaterThan(20);
    expect(travel(-1, 7)).toBe(0);
    // Tuer zu, bevor es losgeht
    for (let t = 0; t < SHOT.end; t += 0.05) if (ride(f, t).d > 0.05) expect(ride(f, t).door).toBeLessThan(0.05);
  });
  it.each(rides)('Stadt %i, Ausgang %i: der Weg ist frei, fuehrt nicht durch Haeuser und nicht uebers Wasser', async (i, way) => {
    const B = await get(i),
      f = way ? B.def.night.film2! : B.def.night.film,
      R = RIDE[f.kind as RideKind],
      c = B.b.col;
    const own = (x: number, z: number): boolean =>
      Math.hypot(x - f.board[0], z - f.board[1]) < R.L / 2 + 2 || (!!f.gate && Math.hypot(x - f.gate.x, z - f.gate.z) < f.gate.w / 2 + 1.6);
    const hits: string[] = [];
    for (let t = SHOT.out; t < SHOT.dark + 0.6; t += 0.1) {
      const p = ride(f, t),
        y = f.y ?? B.b.baseH(p.x, p.z);
      for (const u of [-0.5, -0.25, 0, 0.25, 0.5])
        for (const s of [-1, 1]) {
          const x = p.x + Math.cos(p.h) * R.L * u + Math.sin(p.h) * R.w * s,
            z = p.z - Math.sin(p.h) * R.L * u + Math.cos(p.h) * R.w * s;
          if (own(x, z)) continue;
          for (const b of c.boxes) {
            if (b.y1 < y + 0.5 || b.y0 > y + 2.4 || Math.abs(b.x - x) > 30 || Math.abs(b.z - z) > 30) continue;
            const dx = x - b.x,
              dz = z - b.z,
              lx = dx * b.c - dz * b.s,
              lz = dx * b.s + dz * b.c;
            if (Math.abs(lx) < b.hx && Math.abs(lz) < b.hz)
              hits.push(`${t.toFixed(1)} s: ${x.toFixed(1)}, ${z.toFixed(1)} in ${b.x.toFixed(0)}, ${b.z.toFixed(0)}`);
          }
        }
    }
    expect([...new Set(hits.map((h) => h.replace(/^.*in /, '')))].slice(0, 6), hits[0]).toEqual([]);
    if (f.kind === 'ferry') expect(f.y).toBeLessThan(0);
    // Gleise auf Schwellen und die Fahrbahn einer Bruecke liegen hoechstens eine Handbreit hoeher als der Boden
    else if (i >= 15) expect(Math.abs(f.y ?? 0)).toBeLessThan(0.15);
    else expect(f.y).toBeUndefined();
  });
  it.each(rides)('Stadt %i, Ausgang %i: die Tuer ist vom Ausgang aus zu erreichen, der Film laeuft ohne Fehler durch', async (i, way) => {
    const B = await get(i),
      f = way ? B.def.night.film2! : B.def.night.film,
      s = new GameSession(B, {
        seed: 2,
        // Neun Plakate in der Kampagne, sonst die geloeste Aufgabe der Nacht
        collected: isExtra(B.def.num) ? [] : levelIds(B.def.num),
        quiet: true,
        mission: !isExtra(B.def.num) ? null : i >= 15 ? { step: 40, v: { way } } : { step: i === 11 ? 5 : 4, v: { line: 0, seen: 3 } },
      }),
      e = B.b.exit;
    expect(s.film).toBe(f);
    expect(s.exitOpen).toBe(true);
    // Mischa ist an seiner Seite; allein und nach seinem Tod prueft ein eigener Fall
    Object.assign(s.friend, { x: e.x + 1.2, y: e.y, z: e.z, phase: 'follow' });
    s.player.place(e.x, e.y, e.z, 0);
    s.tick(DT, NO_INPUT);
    expect(s.state).toBe('complete');
    const d = doorAt(f, 1.2);
    expect(Math.hypot(d.x - e.x, d.z - e.z), 'Weg zur Tuer').toBeLessThan(15.5);
    // Die Tuer liegt auf der Seite des Ausgangs
    if (f.kind !== 'truck')
      expect(Math.hypot(d.x - e.x, d.z - e.z)).toBeLessThan(
        Math.hypot(doorAt({ ...f, side: f.side === 1 ? -1 : 1 }, 1.2).x - e.x, doorAt({ ...f, side: f.side === 1 ? -1 : 1 }, 1.2).z - e.z),
      );
    const said: string[] = [];
    s.bus.on('line', (q) => said.push(q.id));
    let foe = 0,
      near = 99;
    s.late = true;
    for (let t = 0; t < SHOT.end; t += DT) {
      s.epilogue(DT, t);
      expect(Number.isFinite(s.friend.x + s.friend.y + s.friend.z)).toBe(true);
      if (s.enemy.visible) {
        foe++;
        expect(t).toBeGreaterThanOrEqual(SHOT.inside - 0.02);
        // Gejagt: Er laeuft bis an die Haltestelle, und erst als das Fahrzeug schon rollt
        if (t > SHOT.out) near = Math.min(near, Math.hypot(s.enemy.x - d.x, s.enemy.z - d.z));
        if (Math.hypot(s.enemy.x - d.x, s.enemy.z - d.z) < 1.6) expect(ride(f, t).d).toBeGreaterThan(0.4);
      }
    }
    // In Prypjat meldet sich am Ende noch einmal der Funk
    expect(said).toEqual(B.def.night.deserted ? ['BEG_08', 'PRI_09'] : ['BEG_08']);
    expect(foe).toBeGreaterThan(100);
    expect(near, 'so nah kommt er').toBeLessThan(5.2);
    // Kamera an der Haltestelle: freier Platz, Blick auf die Tuer
    expect(kerbside(f, B.b, e).ok, 'Kameraplatz').toBe(true);
    expect(s.state).toBe('complete');
  });
  it.each(['allein', 'tot'])('Abfahrt ohne Mischa (%s): leerer Platz, eigener stiller Satz, kein Zuruf', async (how) => {
    const s = new GameSession(await get(0), { collected: levelIds(1), quiet: true, seed: 3 }),
      e = s.level.b.exit,
      heard: string[] = [];
    s.bus.on('line', (q) => heard.push(q.id));
    s.bus.on('notice', (q) => heard.push(q.key));
    if (how === 'tot') s.friend.die();
    else s.friend.command(2);
    s.player.place(e.x, e.y, e.z, 0);
    s.tick(DT, NO_INPUT);
    expect(s.friend.absent).toBe(true);
    heard.length = 0;
    for (let t = 0; t < SHOT.end; t += DT) s.epilogue(DT, t);
    expect(heard).toEqual([how === 'tot' ? 'end.dead' : 'end.alone']);
  });
  it('ungestoerte Flucht: er kommt nur ein paar Schritte heraus; die Tuer des Wagens geht erst beim Naeherkommen auf', async () => {
    const B = await get(0),
      e = B.b.exit,
      s = new GameSession(B, { collected: levelIds(1), quiet: true, seed: 3 }),
      hail: string[] = [];
    s.bus.on('hail', (q) => hail.push(q.kind));
    s.tick(DT, NO_INPUT);
    expect(hail).toEqual([]);
    s.player.place(e.x, e.y, e.z, 0);
    s.tick(DT, NO_INPUT);
    expect(hail).toEqual([B.def.night.film.kind]);
    expect(s.late).toBe(false);
    for (let t = 0; t < SHOT.end; t += DT) s.epilogue(DT, t);
    expect(Math.hypot(s.enemy.x - e.x, s.enemy.z - e.z)).toBeLessThan(4);
  });
  it('die Kurve laeuft durch ihre Wegpunkte', () => {
    const P: [number, number][] = [
      [0, 0],
      [10, 0],
      [16, 8],
    ];
    expect(along(P, 0)).toMatchObject({ x: 0, z: 0 });
    let best = 99;
    for (let d = 0; d < 30; d += 0.1) best = Math.min(best, Math.hypot(along(P, d).x - 10, along(P, d).z));
    expect(best).toBeLessThan(0.15);
  });
});
