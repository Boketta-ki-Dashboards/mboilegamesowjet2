import { beforeAll, describe, expect, it } from 'vitest';
import { beat, BURNING, cues, FLATS, STAGE, T, tale, type Beat } from '../../src/gameplay/menustory';
import { CAR } from '../../src/gameplay/volga';
import { entry } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';

/** Menuegeschichte (Auftrag 0.17, §16): Ablauf, Varianten, Wege */
const base = tale(0),
  seeds = Array.from({ length: 200 }, (_, i) => i);
describe('Hauptmenue: die Geschichte', () => {
  let L: BuiltLevel;
  beforeAll(async () => {
    L = buildLevel(await entry(1)!.load());
  });
  it('erster Durchlauf: Ablauf und Zeiten wie im Auftrag', () => {
    const at = (t: number): Beat => beat(base, t);
    expect(at(4).car.active).toBe(false);
    expect(at(10).car.v).toBeGreaterThan(3);
    expect(at(16).car.v).toBe(0);
    expect(Math.hypot(at(16).car.x - STAGE.stop.x, at(16).car.z - STAGE.stop.z)).toBeLessThan(0.1);
    // 16 bis 23: zwei Tueren, zwei Maenner, ein Blick nach oben
    expect(at(18.2).car.doorR > 0.9 && at(18.2).car.doorL > 0.9).toBe(true);
    expect(at(20.9).car.doorR + at(20.9).car.doorL).toBeLessThan(0.05);
    expect(at(21).men.every((m) => m.on)).toBe(true);
    expect(at(21.5).men[0].up).toBeGreaterThan(0.8);
    // 23 bis 35: zur Tuer, hinein
    expect(at(29.6).door).toBeGreaterThan(0.9);
    expect(at(34.5).men.some((m) => m.on)).toBe(false);
    expect(at(35).door).toBe(0);
    // 35 bis 48: Licht wandert nach oben
    expect(at(35).stairs).toEqual([0, 0, 0, 0]);
    expect(at(36).stairs).toEqual([1, 0, 0, 0]);
    expect(at(41).stairs).toEqual([1, 1, 0, 0]);
    expect(at(46).stairs).toEqual([1, 1, 1, 0]);
    // 48 bis 60: Wohnung, Schatten, ein anderes Fenster, Wagen steht noch
    expect(at(47).flat).toBe(0);
    expect(at(49).flat).toBe(1);
    expect(at(52).shade).toBeGreaterThan(0);
    expect(at(57).burning.filter((v) => !v)).toHaveLength(1);
    expect(at(60).car.active).toBe(true);
  });
  it('jede Variante kommt vor, und die Uebergaenge sind versteckt', () => {
    const S = seeds.slice(1).map(tale);
    for (const k of ['stay', 'leave', 'watcher', 'phone', 'curtain', 'blackout'] as const) {
      expect(
        S.some((s) => s[k]),
        k,
      ).toBe(true);
      expect(
        S.some((s) => !s[k]),
        'ohne ' + k,
      ).toBe(true);
    }
    expect(new Set(S.map((s) => s.flat)).size).toBe(FLATS.length);
    for (const s of S) {
      expect(s.len).toBeLessThan(80);
      expect(beat(s, s.len - 0.05).fade).toBeGreaterThan(0.95);
      expect(beat(s, 0).fade).toBe(1);
      expect(beat(s, 8).fade).toBe(0);
      const a = beat(s, s.len).cam,
        b = beat(s, 0).cam;
      expect(Math.hypot(a.at[0] - b.at[0], a.at[2] - b.at[2])).toBeLessThan(0.05);
    }
  });
  it('niemand springt: Wagen, Maenner und Kamera bewegen sich stetig', () => {
    for (const n of seeds.slice(0, 40)) {
      const S = tale(n);
      let was = beat(S, 0);
      for (let t = 0.05; t < S.len; t += 0.05) {
        const q = beat(S, t),
          at = `Startwert ${n}, Sekunde ${t.toFixed(2)}`;
        if (q.car.active && was.car.active) expect(Math.hypot(q.car.x - was.car.x, q.car.z - was.car.z), at).toBeLessThan(0.36);
        q.men.forEach(
          (m, i) =>
            m.on && was.men[i].on && expect(Math.hypot(m.x - was.men[i].x, m.z - was.men[i].z), `${at}, Mann ${i}`).toBeLessThan(0.11),
        );
        expect(Math.hypot(...q.cam.at.map((v, i) => v - was.cam.at[i])), at).toBeLessThan(0.05);
        was = q;
      }
    }
  });
  it('faehrt und geht um alles herum, was dort steht; die Kamera hat freien Platz', () => {
    const solid = (x: number, z: number, y0: number, y1: number, r: number): string | null => {
      for (const q of L.b.col.boxes) {
        if (!q.on || q.y0 > y1 || q.y1 < y0 || q.y1 - q.y0 < 0.1) continue;
        const dx = x - q.x,
          dz = z - q.z;
        if (Math.abs(dx * q.c - dz * q.s) < q.hx + r && Math.abs(dx * q.s + dz * q.c) < q.hz + r)
          return `${q.x.toFixed(1)}, ${q.z.toFixed(1)}`;
      }
      return null;
    };
    for (const S of [
      base,
      ...seeds
        .filter((n) => n && tale(n).leave)
        .slice(0, 2)
        .map(tale),
    ])
      for (let t = 0; t < S.len; t += 0.1) {
        const B = beat(S, t),
          c = B.car;
        if (c.active)
          for (const f of [-CAR.L / 2, -1, 1, CAR.L / 2])
            expect(solid(c.x + Math.cos(c.h) * f, c.z - Math.sin(c.h) * f, 0.3, 1.4, CAR.w - 0.1), `Wagen ${t.toFixed(1)}`).toBeNull();
        B.men.forEach((m, i) => {
          if (m.on && m.bow < 0.1 && m.z < STAGE.door.z - 0.35)
            expect(solid(m.x, m.z, 0.5, 1.7, 0.16), `Mann ${i}, ${t.toFixed(1)}`).toBeNull();
        });
        expect(solid(B.cam.at[0], B.cam.at[2], B.cam.at[1] - 0.2, B.cam.at[1] + 0.2, 0.3), `Kamera ${t.toFixed(1)}`).toBeNull();
      }
  });
  it('alle Fenster und die Haustuer gibt es wirklich; die gewaehlten Wohnungen sind vorher dunkel', () => {
    const near = (P: { x: number; y: number; z: number }[], x: number, y: number): boolean =>
      P.some((p) => Math.abs(p.z - STAGE.door.z) < 0.4 && Math.hypot(p.x - x, p.y - y) < 0.35);
    for (const y of STAGE.stairs) expect(near(L.b.panes, STAGE.stairX, y)).toBe(true);
    for (const f of FLATS) {
      expect(near(L.b.panes, f.x, f.y), `${f.x}, ${f.y}`).toBe(true);
      expect(near(L.b.windows, f.x, f.y), `${f.x}, ${f.y} brennt schon`).toBe(false);
    }
    for (const f of BURNING) expect(near(L.b.windows, f.x, f.y)).toBe(true);
    expect(L.b.doors.some((d) => Math.hypot(d.x - STAGE.door.x, d.z - STAGE.door.z) < 0.3)).toBe(true);
  });
  it('Geraeusche liegen im Durchlauf und passen zum Bild', () => {
    for (const n of seeds.slice(0, 60)) {
      const S = tale(n),
        C = cues(S);
      expect(C.every((c) => c.at >= 0 && c.at < S.len)).toBe(true);
      expect(C.some((c) => c.id === 'phone')).toBe(S.phone);
      expect(C.filter((c) => c.id === 'relay')).toHaveLength(FLATS[S.flat].floor);
      for (const c of C.filter((q) => q.id === 'car_open'))
        expect(beat(S, c.at + 0.7).car.doorR + beat(S, c.at + 0.7).car.doorL).toBeGreaterThan(0.5);
    }
    expect(T.stop).toBeLessThan(T.out);
  });
});
