import { describe, expect, it } from 'vitest';
import { entry } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { GameSession, NO_INPUT, type SessionOpts } from '../../src/gameplay/session';
import { posterId } from '../../src/gameplay/progress';
import { Works } from '../../src/gameplay/rules';
import { segDist } from '../../src/engine/math';
import { DT } from '../helpers/run';

/** Staedte des Nachtrags 0.17: Jekaterinburg, Omsk, Kasan, Prypjat */
const L: Record<number, BuiltLevel> = {},
  get = async (n: number): Promise<BuiltLevel> => (L[n] ??= buildLevel(await entry(n)!.load())),
  make = async (n: number, k: number, o: SessionOpts = {}): Promise<GameSession> =>
    new GameSession(await get(n), {
      seed: 7,
      collected: Array.from({ length: k }, (_, i) => posterId(n, i + 1)),
      ...o,
    }),
  /** Wegstrecke zwischen zwei Punkten am Boden, -1 = kein Weg */
  walk = (B: BuiltLevel, a: [number, number], b: [number, number]): number => {
    const y = (p: [number, number]): number => B.b.baseH(p[0], p[1]) + 0.2,
      p = B.nav.path(a[0], y(a), a[1], b[0], y(b), b[1]);
    return p ? p.reduce((d, q, i) => d + (i ? Math.hypot(q.x - p[i - 1].x, q.z - p[i - 1].z) : 0), 0) : -1;
  };
describe('Jekaterinburg: vier Werkstore', () => {
  it('jedes Tor ist von beiden Seiten begehbar, und jede Schicht geht durch ihr Tor', async () => {
    const B = await get(6),
      n = B.def.night;
    expect(n.gates).toHaveLength(4);
    // Strassenseite und Werksseite jedes Tors: kurzer Weg hindurch, kein Umweg ueber ein anderes
    for (const [a, b] of [
      [
        [8, 2],
        [20, 15],
      ],
      [
        [37.6, -26],
        [46, -14],
      ],
      [
        [-17, 31],
        [-9, 39],
      ],
      [
        [-10.6, 15],
        [15, 40],
      ],
    ] as [[number, number], [number, number]][]) {
      const d = walk(B, a, b),
        air = Math.hypot(a[0] - b[0], a[1] - b[1]);
      expect(d, a.join()).toBeGreaterThan(0);
      expect(d, a.join()).toBeLessThan(air * 1.45 + 3);
    }
    for (const c of n.crowd!) {
      const y = (p: [number, number]): number => B.b.baseH(p[0], p[1]) + 0.2,
        p = B.nav.path(c.from[0], y(c.from), c.from[1], c.to[0], y(c.to), c.to[1])!,
        g = n.gates![c.gate!];
      let m = 99;
      p.forEach((q, i) => i && (m = Math.min(m, segDist(g.x, g.z, p[i - 1].x, p[i - 1].z, q.x, q.z))));
      expect(m, `${c.from.join()} durch ${g.name.de}`).toBeLessThan(c.gate ? 3 : 8);
    }
  });
  it('beim Schichtwechsel kontrolliert er an diesem Tor; die naechste Schicht nimmt ein anderes', async () => {
    const s = await make(6, 4),
      R = s.rule as Works,
      seen: number[] = [];
    s.bus.on('rule', (e) => {
      if (e.k === 'shift') seen.push(e.gate);
    });
    let told = 0;
    for (let t = 0; t < 260; t += DT) {
      // Nur die Regel zaehlt: Der Spieler steht ausser Reichweite im Wohnheim
      s.enemy.grace = 5;
      s.tick(DT, NO_INPUT);
      if (R.flow && s.enemy.lead === 'alarm') {
        told++;
        expect(R.sign()!.key).toBe('rule.shift' + R.flow.gate);
      }
    }
    expect(seen.length).toBeGreaterThanOrEqual(3);
    for (let i = 1; i < seen.length; i++) expect(seen[i]).not.toBe(seen[i - 1]);
    expect(told).toBeGreaterThan(0);
  });
  it('wer ihm waehrend des Wechsels entkommt, schickt ihn zum falschen Tor; sonst stellt er sich an das naheliegende', async () => {
    const s = await make(6, 4),
      R = s.rule as Works,
      E = s.enemy;
    for (let t = 0; t < 6; t += DT) s.tick(DT, NO_INPUT);
    s.player.x = -9;
    s.player.z = 42;
    R.flow = { gate: 2, until: s.time + 12 };
    Object.assign(E, { x: 2, z: 10, sinceSeen: 1 });
    E.state = 'SEARCH';
    R.lost();
    expect(E.lead).toBe('alarm');
    let m = 99;
    for (let t = 0; t < 14; t += DT) {
      s.tick(DT, NO_INPUT);
      m = Math.min(m, Math.hypot(E.x + 12.7, E.z - 35.4));
    }
    expect(m).toBeLessThan(4);
  });
  it('die Stempeluhr ruft die Schicht an das naechste Tor', async () => {
    const s = await make(6, 4),
      R = s.rule as Works,
      d = s.level.b.devices.find((q) => q.kind === 'clock' && q.z < -10)!;
    let g = -1;
    s.bus.on('rule', (e) => {
      if (e.k === 'shift') g = e.gate;
    });
    expect(d).toBeTruthy();
    R.use(d);
    expect(g).toBe(1);
    for (let t = 0; t < 4; t += DT) s.tick(DT, NO_INPUT);
    expect(R.flow?.gate).toBe(1);
    expect(s.civ.list.filter((c) => c.role === 'crowd').length).toBeGreaterThanOrEqual(3);
  });
});
