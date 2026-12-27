import { describe, expect, it } from 'vitest';
import { LEVELS } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { GameSession, NO_INPUT } from '../../src/gameplay/session';
import { Crowd } from '../../src/gameplay/rules';
import { RIDE } from '../../src/gameplay/film';
import { DT } from '../helpers/run';

const C: BuiltLevel[] = [];
const get = async (n: number): Promise<BuiltLevel> => (C[n] ??= buildLevel(await LEVELS[n - 1].load()));
const make = async (seed = 5): Promise<{ s: GameSession; R: Crowd }> => {
  const s = new GameSession(await get(7), { seed, plan: null });
  s.enemy.grace = 1e9;
  s.player.place(22, 0, 18, 0);
  s.player.y = s.level.b.col.ground(22, 18, 0.6).y;
  return { s, R: s.rule as Crowd };
};
/** Wartet auf einen Wechsel, der wirklich mit dem Bus kommt. */
const call = (s: GameSession, R: Crowd): void => {
  for (let i = 0; i < 12 && !R.bus!.active; i++) {
    R.soon(0);
    s.tick(DT, NO_INPUT);
  }
  expect(R.bus!.active).toBe(true);
};

describe('Linienbus zur Schicht', () => {
  it('kommt ausser Sicht, haelt vor der Haltestelle, erst dann steigen sechs Leute aus, danach faehrt er wieder weg', async () => {
    const { s, R } = await make(),
      B = R.bus!,
      ev: string[] = [];
    s.bus.on('rule', (e) => void ((e.k === 'bus' || e.k === 'crowd') && ev.push(e.k === 'bus' ? 'bus' + e.v : 'crowd')));
    call(s, R);
    const p0 = B.pose();
    expect(Math.hypot(p0.x - s.player.x, p0.z - s.player.z)).toBeGreaterThan(s.level.def.env.vis);
    s.civ.list = [];
    let v = 0,
      jump = 0,
      last = p0;
    for (let t = 0; t < 60 && B.active; t += DT) {
      s.tick(DT, NO_INPUT);
      if (!B.active) break;
      const q = B.pose();
      jump = Math.max(jump, Math.hypot(q.x - last.x, q.z - last.z));
      v = Math.max(v, q.v);
      if (B.state === 'in') expect(s.civ.list.filter((c) => c.role === 'crowd')).toHaveLength(0);
      if (B.state === 'open') expect(Math.hypot(q.x - 28, q.z - 10.3)).toBeLessThan(0.3);
      last = q;
    }
    expect(ev).toEqual(['bus-1', 'crowd', 'bus0', 'bus1']);
    expect(v).toBeLessThan(9);
    expect(jump).toBeLessThan(0.2);
    expect(B.active).toBe(false);
  });
  it('haelt fuer jeden, der im Weg steht, und faehrt danach weiter', async () => {
    const { s, R } = await make(),
      B = R.bus!;
    call(s, R);
    s.player.place(10, s.level.b.baseH(10, 10.3), 10.3, 0);
    let near = 99;
    for (let t = 0; t < 18; t += DT) {
      s.tick(DT, NO_INPUT);
      near = Math.min(near, s.player.x - (B.pose().x + RIDE.bus.L / 2));
    }
    expect([Math.round(s.player.x), Math.round(s.player.z)]).toEqual([10, 10]);
    expect(near).toBeGreaterThan(0.8);
    expect(B.pose().v).toBeLessThan(0.05);
    s.player.place(10, s.level.b.baseH(10, 16), 16, 0);
    let who = '';
    for (let t = 0; t < 14 && B.state === 'in'; t += DT) {
      s.tick(DT, NO_INPUT);
      if (B.held > 3)
        who = s.civ.list
          .filter((c) => B.blocked([c]))
          .map((c) => `${c.role} ${c.act} ${c.ctl}`)
          .join(', ');
    }
    expect(B.state, who).toBe('open');
  });
  it('niemand kann in den stehenden Bus hineinlaufen', async () => {
    const { s, R } = await make(),
      B = R.bus!;
    call(s, R);
    for (let t = 0; t < 30 && B.state !== 'open'; t += DT) s.tick(DT, NO_INPUT);
    s.player.place(28, s.level.b.baseH(28, 13), 13, 0);
    for (let t = 0; t < 2.5; t += DT) s.tick(DT, { ...NO_INPUT, mz: -1 });
    expect(s.player.z).toBeGreaterThan(10.3 + RIDE.bus.w + 0.2);
  });
  it('wer an der Haltestelle gewartet hat, steigt ein: sie bleibt leer zurueck', async () => {
    const { s, R } = await make(),
      B = R.bus!;
    for (let t = 0; t < 1; t += DT) s.tick(DT, NO_INPUT);
    call(s, R);
    for (let t = 0; t < 30 && B.state !== 'open'; t += DT) s.tick(DT, NO_INPUT);
    const [x, z] = B.doorPos,
      c = s.civ.list.find((q) => q.role === 'resident')!;
    Object.assign(c, { x: x + 3, z: z + 3, act: 'none', leaving: false, flee: false });
    // Nur sie wartet hier; seit 0.16 sind insgesamt mehr Leute unterwegs
    s.civ.list = s.civ.list.filter((q) => q === c || Math.hypot(q.x - x, q.z - z) > 8);
    expect(s.civ.board(x, z, 6)).toBe(1);
    for (let t = 0; t < 12 && s.civ.list.includes(c); t += DT) s.tick(DT, NO_INPUT);
    expect(s.civ.list.includes(c)).toBe(false);
  });
});

describe('Die Nacht vergeht', () => {
  it.each([1, 5, 10])('Stadt %i: Kuechen gehen an, Wohnungen gehen aus, der Laden schliesst, nichts springt auf einmal', async (n) => {
    const L = await get(n),
      s = new GameSession(L, { seed: 5, quiet: true }),
      on = (): number[] => L.b.windows.map((_, k) => +s.windowOn(k));
    s.enemy.grace = 1e9;
    const a = on(),
      shops = L.b.lamps.flatMap((l, i) => (l.group === 'shop' ? [i] : []));
    expect(shops.every((i) => s.lampLevel(i) > 0)).toBe(true);
    s.collected.clear();
    const id = 'l' + String(n).padStart(2, '0') + '-p0',
      go = (k: number): GameSession =>
        new GameSession(L, { seed: 5, quiet: true, collected: new Set(Array.from({ length: k }, (_, i) => id + (i + 1))) }),
      late = go(8);
    late.enemy.grace = 1e9;
    late.tick(DT, NO_INPUT);
    const z = L.b.windows.map((_, k) => +late.windowOn(k));
    expect(z.filter((v, k) => v && !a[k]).length).toBeGreaterThan(0);
    expect(z.filter((v, k) => !v && a[k]).length).toBeGreaterThan(L.b.windows.length * 0.15);
    expect(z.filter(Boolean).length).toBeGreaterThan(L.b.windows.length * 0.4);
    for (const i of shops) expect(late.lampLevel(i)).toBe(0);
  });
});
