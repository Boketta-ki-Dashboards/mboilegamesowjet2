import { beforeAll, describe, expect, it } from 'vitest';
import { entry } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import type { Kyiv } from '../../src/levels/13-kyiv/mission';
import { OP_FX, OPS, type Op } from '../../src/levels/13-kyiv/station';
import { EXPRESS } from '../../src/levels/13-kyiv/decor';
import { LIFE16 } from '../../src/gameplay/everyday';
import { GameSession, NO_INPUT } from '../../src/gameplay/session';
import { DT } from '../helpers/run';

/** Bahnhof Kiew (Nachtrag 0.15, Abschnitt 1): sieben Betriebszustaende mit wirklichen Folgen */
let L: BuiltLevel;
beforeAll(async () => {
  L = buildLevel(await entry(13)!.load());
}, 30000);
const make = (at: [number, number, number] = [-30, 34, 0], seed = 5): { s: GameSession; K: Kyiv } => {
  const s = new GameSession(L, { seed });
  s.enemy.update = () => undefined;
  s.enemy.state = 'DORMANT';
  s.folk.update = () => undefined;
  s.spirits.update = () => undefined;
  s.dread.update = () => undefined;
  s.surveil.update = () => undefined;
  const g = L.b.col.ground(at[0], at[1], 1);
  s.player.place(at[0], g.y, at[1], at[2]);
  s.player.zone = g.zone;
  return { s, K: s.goal as Kyiv };
};
const run = (s: GameSession, sec: number, each: () => void = () => undefined): void => {
  for (let t = 0; t < sec && s.state === 'playing'; t += DT) {
    s.tick(DT, NO_INPUT);
    each();
  }
};
const hold = (K: Kyiv, op: Op): void => {
  K.station.set(op);
  K.station.need = 1e9;
};
describe('Bahnhof Kiew', () => {
  it('alle sieben Zustaende kommen in gut sechs Minuten von selbst, keiner zweimal, bevor die anderen dran waren', () => {
    const { s, K } = make();
    s.clock.left = 1e9;
    run(s, 390);
    expect(new Set(K.station.log)).toEqual(new Set(OPS));
    const main = K.station.log.filter((q) => ['zug', 'verspaetung', 'kontrolle', 'stille'].includes(q));
    expect(new Set(main.slice(0, 4)).size).toBe(4);
  }, 40000);
  it('Normalbetrieb: Schlange, Wartende auf Baenken, Traeger mit Karre, Putzfrau; niemand zu viel', () => {
    const { s, K } = make();
    run(s, 12);
    expect(K.station.op).toBe('nacht');
    const C = s.civ.list,
      hall = C.filter((c) => L.b.col.ground(c.x, c.z, c.y + 0.3).zone > 0);
    expect(hall.length).toBeGreaterThanOrEqual(4);
    expect(C.some((c) => c.pose === 'sit')).toBe(true);
    let cart = false;
    run(s, 14, () => (cart ||= C.some((c) => c.tool === 'barrow')));
    expect(cart).toBe(true);
    expect(C.length).toBeLessThanOrEqual(LIFE16.people + 2);
  });
  it('Nachtzug: faehrt ein, steht als Sichtschutz da, vier und mehr steigen aus, Wartende steigen ein, dann ist er fort', () => {
    const { s, K } = make([20, -12, 0]),
      box = L.b.col.boxes.find((q) => q.tag === 'express')!,
      T = K.station;
    run(s, 4);
    T.set('zug');
    expect(T.noise(5, -14)).toBeLessThan(0.2);
    run(s, 6);
    expect(box.on).toBe(false);
    expect(K.parts.find((q) => q.id === 'gast1')!.on).toBe(true);
    let off = 0,
      went = 0;
    const wait = s.civ.list.filter((c) => c.z < -11 && c.z > -19).map((c) => c.id);
    run(s, 8);
    expect(T.train).toBe(2);
    expect(box.on).toBe(true);
    expect(L.b.col.los(0, 1.6, -15, 0, 1.6, -27)).toBe(false);
    run(s, 22, () => {
      off = Math.max(off, s.civ.list.filter((c) => !wait.includes(c.id) && c.z < -11 && c.z > -19.6 && c.x < 18).length);
      went = wait.filter((i) => !s.civ.list.some((c) => c.id === i)).length;
    });
    expect(off).toBeGreaterThanOrEqual(4);
    expect(went).toBeGreaterThanOrEqual(1);
    run(s, 26);
    expect(T.train).toBe(0);
    expect(box.on).toBe(false);
    expect(['umstieg', 'nacht', 'leer']).toContain(T.op);
  });
  it('wer auf dem Gleis steht, wird vom Fahrtwind auf den Bahnsteig gedrueckt', () => {
    const { s, K } = make([0, EXPRESS.z, 0]);
    K.station.set('zug');
    run(s, 11.5);
    expect(Math.abs(s.player.z - EXPRESS.z)).toBeGreaterThan(1.9);
    expect(s.state).toBe('playing');
  });
  it('Verspaetung: Die Tafel klappt um, die Halle fuellt sich, der Kontrolleur geht hinein, und das wahre Gleis faellt einmal', () => {
    const { s, K } = make(),
      said: string[] = [];
    s.bus.on('rule', (e) => e.k === 'note' && said.push(e.text.de));
    run(s, 3);
    K.phase = 3;
    hold(K, 'verspaetung');
    run(s, 20);
    expect(K.parts.find((q) => q.id === 'flap')!.text!.join(' ')).toContain('+45');
    expect(s.civ.list.filter((c) => c.x < -6 && c.z > 14 && c.z < 23).length).toBeGreaterThanOrEqual(4);
    expect(K.beat()!.every(([, z]) => z >= 12)).toBe(true);
    expect(said.join(' ')).toContain(`Das Gleis bleibt ${K.cfg.real}`);
  });
  it('in der Menge sieht der Kontrolleur schlechter; mit Lampe oder im Lauf nicht', () => {
    const { s, K } = make();
    run(s, 3);
    hold(K, 'verspaetung');
    run(s, 14);
    const g = L.b.col.ground(-9.4, 17.6, 1);
    s.player.place(-9.4, g.y, 17.6, 1.5);
    s.player.zone = g.zone;
    run(s, 1.2);
    expect(K.sight(9)).toBeLessThan(0.5);
    expect(K.sign()?.key).toBe('rule.crowd');
    s.light.on = true;
    run(s, 1.6);
    expect(K.sight(9)).toBe(1);
  });
  it('Kontrolle: zwei Beamte besetzen Halle und Bruecke, Unterfuehrung und Gepaeckkeller bleiben frei; danach ziehen sie ab', () => {
    const { s, K } = make([-44, 40, 0]);
    run(s, 2);
    hold(K, 'kontrolle');
    run(s, 25);
    const A = s.bureau.agents.filter((a) => a.post && [2, 26].includes(Math.round(a.c.x)));
    expect(A).toHaveLength(2);
    expect(A.map((a) => Math.round(a.c.x)).sort((a, b) => a - b)).toEqual([2, 26]);
    for (const a of A)
      for (const [x, z] of [
        [-36, 7],
        [38, 13],
      ])
        expect(Math.hypot(a.c.x - x, a.c.z - z)).toBeGreaterThan(8);
    hold(K, 'nacht');
    run(s, 2);
    expect(A.every((a) => !a.post)).toBe(true);
  });
  it('Stille: Alle halten inne und sehen her, die Uhren stehen, Schritte tragen weiter', () => {
    const { s, K } = make([0, 20, 0]);
    run(s, 10);
    hold(K, 'stille');
    run(s, 1.5);
    const C = s.everyday.live.flatMap((q) => q.cast.filter((a) => !a.off).map((a) => a.c)),
      at = C.map((c) => [c.x, c.z]),
      min = K.parts.find((q) => q.id === 'umin0a')!.v;
    expect(C.length).toBeGreaterThanOrEqual(3);
    run(s, 4);
    expect(C.map((c) => [c.x, c.z])).toEqual(at);
    expect(C.every((c) => !c.work)).toBe(true);
    expect(K.parts.find((q) => q.id === 'umin0a')!.v).toBe(min);
    expect(K.noise()).toBeGreaterThan(1.4);
    expect(K.haunt()).toBeLessThan(1);
  });
  it('Leer: Kaum jemand bleibt, halbes Licht, Geister kommen schneller; mit dem Signal endet der Betrieb', () => {
    const { s, K } = make([-44, 40, 0]);
    run(s, 8);
    const n = s.everyday.live.flatMap((q) => q.cast).length;
    hold(K, 'leer');
    run(s, 3);
    expect(s.everyday.live.filter((q) => q.held).flatMap((q) => q.cast).length).toBeLessThanOrEqual(1);
    expect(n).toBeGreaterThan(5);
    expect(OP_FX.leer.lamps).toBeLessThan(0.6);
    expect(OP_FX.leer.ghost).toBeLessThan(1);
    // Nach dem Signal faehrt kein Nachtzug mehr ein: Der Uebergang gehoert dem Spieler
    K.phase = 7;
    K.station.need = 0;
    run(s, 60);
    expect(K.station.train).toBe(0);
    expect(L.b.col.boxes.find((q) => q.tag === 'express')!.on).toBe(false);
  });
});
