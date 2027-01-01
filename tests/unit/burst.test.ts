import { beforeAll, describe, expect, it } from 'vitest';
import { STAGES } from '../../src/gameplay/difficulty';
import { cleanMore } from '../../src/gameplay/more';
import { BURST } from '../../src/gameplay/burst';
import { Lie } from '../../src/gameplay/topple';
import { GameSession, NO_INPUT, type InputFrame } from '../../src/gameplay/session';
import { entry } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { FALL, KINDS, TOPPLE } from '../../src/world/topple';

const DT = 1 / 60,
  ALL = Array.from({ length: 15 }, (_, i) => i + 1),
  L: Record<number, BuiltLevel> = {};
beforeAll(async () => {
  for (const n of ALL) L[n] = buildLevel(await entry(n)!.load());
}, 90_000);
const tick = (s: GameSession, sec: number, stop?: () => boolean, i: Partial<InputFrame> = {}): number => {
  let t = 0;
  for (; t < sec - 1e-6 && !stop?.(); t += DT) s.tick(DT, { ...NO_INPUT, ...i });
  return t;
};
/** Im Schrank `id`, der Beamte `front` Meter davor und `side` Meter daneben */
const closet = (n: number, id: number, front: number, side = 0): GameSession => {
  const s = new GameSession(L[n], { seed: 3, quiet: true }),
    l = s.level.b.lockers[id],
    E = s.enemy,
    sn = Math.sin(l.yaw),
    c = Math.cos(l.yaw);
  s.stage = 5;
  E.setStage(5, STAGES[5]);
  Object.assign(E, { x: 200, z: 200, state: 'PATROL', grace: 1e6 });
  s.player.place(l.x + sn * 0.9, l.y, l.z + c * 0.9, l.yaw);
  s.enterLocker(l);
  tick(s, 1, () => s.lockerPhase === 'in');
  Object.assign(E, {
    x: l.x + sn * front + c * side,
    y: l.y,
    z: l.z + c * front - sn * side,
    yaw: l.yaw + Math.PI,
    state: 'PATROL',
    wait: 60,
    path: [],
    grace: 1e6,
    sighted: true,
  });
  return s;
};
describe('Schrankausbruch', () => {
  it('trifft, wer wirklich im Schwenkbereich steht: Sturz, 2,5 bis 3,5 Sekunden, Tuer beschaedigt', () => {
    const s = closet(1, 0, 1.1),
      E = s.enemy,
      ev: string[] = [];
    s.bus.on('burst', (e) => ev.push(e.hit ? 'treffer' : 'daneben'));
    expect(s.bursts.chance).toBe(true);
    s.tick(DT, { ...NO_INPUT, interact: true, sprint: true });
    expect(ev).toEqual(['treffer']);
    expect(E.state).toBe('STUNNED');
    expect(E.downed?.k).toBe('fall');
    const at = { x: E.x, z: E.z },
      t = tick(s, 6, () => E.state !== 'STUNNED');
    expect(t).toBeGreaterThan(BURST.down[0] - 0.1);
    expect(t).toBeLessThan(BURST.down[1] + 0.1);
    expect(Math.hypot(E.x - at.x, E.z - at.z)).toBeGreaterThan(0.2);
    expect(s.hidden).toBe(-1);
    expect(s.bursts.used.has(0)).toBe(true);
    // Zweites Mal am selben Schrank: gewoehnliches Aussteigen
    const l = s.level.b.lockers[0];
    E.standDown();
    s.player.place(l.x + Math.sin(l.yaw) * 0.9, l.y, l.z + Math.cos(l.yaw) * 0.9, l.yaw);
    s.enterLocker(l);
    tick(s, 1.5, () => s.lockerPhase === 'in');
    expect(s.bursts.able).toBe(false);
    s.tick(DT, { ...NO_INPUT, interact: true, sprint: true });
    expect(ev).toHaveLength(1);
    expect(s.bursts.going).toBeNull();
  });
  it('zu weit, daneben, dahinter oder hinter einer Wand: laut und ohne Wirkung', () => {
    for (const [f, side] of [
      [2.6, 0],
      [1, 1.6],
      [-1, 0],
    ]) {
      const s = closet(1, 0, f, side);
      let loud = 0;
      const old = s.clatter.bind(s);
      s.clatter = (x, y, z, r) => {
        loud = r;
        old(x, y, z, r);
      };
      s.tick(DT, { ...NO_INPUT, interact: true, sprint: true });
      expect(s.enemy.downed).toBeNull();
      expect(loud).toBe(BURST.miss);
      // Die Tuer bleibt heil; der Schrank hat seinen Ausbruch noch
      expect(s.bursts.used.size).toBe(0);
      tick(s, 1);
      expect(s.hidden).toBe(-1);
    }
  });
  it('gewoehnliches E steigt leise aus; Controller und Touch haben eine eigene Taste', () => {
    const a = closet(1, 0, 1.1);
    a.tick(DT, { ...NO_INPUT, interact: true });
    expect(a.enemy.downed).toBeNull();
    const b = closet(1, 0, 1.1);
    b.tick(DT, { ...NO_INPUT, mash: true });
    expect(b.enemy.downed?.k).toBe('fall');
  });
  it('nicht waehrend eines Geisterschranks oder einer Fangszene', () => {
    const s = closet(1, 0, 1.1);
    s.spirits.closet = { id: 0, t: 0, loomed: false };
    expect(s.bursts.chance).toBeNull();
    expect(s.bursts.go()).toBe(false);
    s.spirits.closet = null;
    s.state = 'capture';
    expect(s.bursts.able).toBe(false);
  });
  it('danach jagt er bei Sichtkontakt weiter', () => {
    const s = closet(1, 0, 1.1),
      E = s.enemy;
    E.grace = 0;
    s.tick(DT, { ...NO_INPUT, interact: true, sprint: true });
    tick(s, 5, () => E.state !== 'STUNNED');
    expect(['CHASE', 'SEARCH', 'ALERT']).toContain(E.state);
  });
});

describe('Umwerfbare Hindernisse', () => {
  const reach = (B: BuiltLevel): number => {
    const N = B.nav,
      seen = new Uint8Array(N.size),
      q = [N.nearest(B.b.spawn.x, B.b.spawn.y, B.b.spawn.z)];
    seen[q[0]] = 1;
    for (let i = 0; i < q.length; i++)
      for (let k = 0; k < 8; k++) {
        const m = N.link[q[i] * 8 + k];
        if (m >= 0 && !seen[m]) {
          seen[m] = 1;
          q.push(m);
        }
      }
    return q.length;
  };
  it('zehn Arten; fuenf bis neun je Hauptkarte, vier bis acht je Zusatzkarte, nie vor einem Pflichtziel', () => {
    expect(KINDS).toHaveLength(10);
    const kinds = new Set<string>();
    for (const n of ALL) {
      const b = L[n].b,
        q = b.topples.length;
      expect(q, 'Stadt ' + n).toBeGreaterThanOrEqual(n > 10 ? 4 : 5);
      expect(q, 'Stadt ' + n).toBeLessThanOrEqual(n > 10 ? 8 : 9);
      for (const o of b.topples) {
        kinds.add(o.kind);
        const mx = o.x + Math.sin(o.yaw) * (o.reach / 2),
          mz = o.z + Math.cos(o.yaw) * (o.reach / 2);
        for (const k of [...b.posters, ...b.devices, ...b.lockers, ...b.portals])
          if (Math.abs(k.y - o.y) < 2) expect(Math.hypot(k.x - mx, k.z - mz), `${n}/${o.id}`).toBeGreaterThan(1.4);
        expect(TOPPLE[o.kind].delay).toBeGreaterThanOrEqual(1.5);
        expect(TOPPLE[o.kind].delay).toBeLessThanOrEqual(4);
      }
    }
    expect(kinds.size).toBeGreaterThanOrEqual(8);
  });
  it('alle gefallen: jeder Ort bleibt erreichbar, fuer Spieler, Mischa, Leute und Miliz', () => {
    for (const n of ALL) {
      const B = L[n],
        before = reach(B),
        s = new GameSession(B, { seed: 2, quiet: true, more: cleanMore({ topple: B.b.topples.map(() => 1) }) }),
        N = B.nav,
        b = B.b;
      expect(reach(B)).toBe(before);
      for (const t of [...b.posters.map((k) => ({ ...k, y: k.y - 1.45 })), b.exit])
        expect(N.path(b.spawn.x, b.spawn.y, b.spawn.z, t.x, t.y, t.z, 200000), `${n}`).not.toBeNull();
      for (let i = 0; i < b.topples.length; i++) {
        const q = b.topples[i];
        // Man kann wirklich darueber: von einer Seite zur anderen laufen
        const T = TOPPLE[q.kind],
          z = (T.d * 0.35 + q.reach) / 2 + 0.15,
          W = (side: number): [number, number] => [
            q.x + Math.cos(q.yaw) * side + Math.sin(q.yaw) * z,
            q.z - Math.sin(q.yaw) * side + Math.cos(q.yaw) * z,
          ],
          k = N.nearest(W(-T.w / 2 - 0.75)[0], q.y, W(-T.w / 2 - 0.75)[1], 1.2),
          m = N.nearest(W(T.w / 2 + 0.75)[0], q.y, W(T.w / 2 + 0.75)[1], 1.2);
        s.player.place(N.x[k], N.y[k], N.z[k], Math.atan2(-(N.x[m] - N.x[k]), -(N.z[m] - N.z[k])));
        let over = -99;
        for (let t = 0; t < 4; t += DT) {
          s.player.update(DT, { ...NO_INPUT, mz: -0.55 } as never, b.col);
          over = Math.max(over, s.topples.local(i, s.player.x, s.player.z).side);
        }
        // Drueben angekommen: auf der anderen Seite der Bretter
        expect(over, `${n}/${i} ${q.kind}`).toBeGreaterThan(T.w / 2 + 0.25);
      }
      // Ein neuer Lauf raeumt wieder auf
      const f = new GameSession(B, { seed: 2, quiet: true });
      expect(f.topples.any).toBe(false);
      expect(b.topples.every((q) => b.col.boxes[q.box].on)).toBe(true);
    }
  }, 60_000);
  /** Spieler vor dem Hindernis, Beamter auf der einen Seite in der Jagd */
  const scene = (n: number, i: number, gap = 7): { s: GameSession; side: (x: number, z: number) => number } | null => {
    const s = new GameSession(L[n], { seed: 5, quiet: true }),
      q = s.level.b.topples[i],
      T = TOPPLE[q.kind],
      N = L[n].nav,
      mid = T.d + 0.55,
      W = (side: number): number =>
        N.nearest(q.x + Math.cos(q.yaw) * side + Math.sin(q.yaw) * mid, q.y, q.z - Math.sin(q.yaw) * side + Math.cos(q.yaw) * mid, 1.2),
      a = W(-gap),
      c = W(T.w / 2 + 0.2);
    if (a < 0 || c < 0) return null;
    const w = N.path(N.x[a], N.y[a], N.z[a], N.x[c], N.y[c], N.z[c], 5000);
    let l = 0;
    for (let k = 1; w && k < w.length; k++) l += Math.hypot(w[k].x - w[k - 1].x, w[k].z - w[k - 1].z);
    if (!w || l > gap + 3) return null;
    s.stage = 6;
    s.enemy.setStage(6, STAGES[6]);
    s.player.place(N.x[c], N.y[c], N.z[c], Math.atan2(-(q.x - N.x[c]), -(q.z - N.z[c])));
    s.player.zone = q.zone;
    Object.assign(s.enemy, {
      x: N.x[a],
      y: N.y[a],
      z: N.z[a],
      yaw: 0,
      state: 'CHASE',
      sighted: true,
      grace: 0,
      lx: s.player.x,
      ly: s.player.y,
      lz: s.player.z,
      sinceSeen: 0,
      path: [],
      repath: 0,
    });
    return { s, side: (x, z) => s.topples.local(i, x, z).side };
  };
  it('E wirft um; die Jagd verliert dadurch Zeit, und danach ist der Weg wieder frei', () => {
    let n = 0;
    const lost: number[] = [];
    for (const c of ALL)
      for (let i = 0; i < L[c].b.topples.length && n < 24; i++) {
        const run = (use: boolean): number => {
          const o = scene(c, i);
          if (!o) return -1;
          const { s } = o,
            q = s.level.b.topples[i];
          if (use) {
            if (!s.topples.push(i)) return -1;
            tick(s, FALL + 0.1);
            expect(s.topples.st[i]).toBe(Lie.Fallen);
            expect(s.level.b.col.boxes[q.box].on).toBe(false);
          } else tick(s, FALL + 0.1);
          // Der Spieler ist weitergelaufen; gemessen wird, wann der Beamte an dieser Stelle vorbei ist
          const T = TOPPLE[q.kind],
            from = Math.sign(o.side(s.enemy.x, s.enemy.z)) || -1;
          s.enemy.grace = 1e6;
          const N = s.level.nav,
            g = N.nearest(
              q.x - Math.cos(q.yaw) * from * 6 + Math.sin(q.yaw) * (T.d + 0.5),
              q.y,
              q.z + Math.sin(q.yaw) * from * 6 + Math.cos(q.yaw) * (T.d + 0.5),
              2.5,
            );
          if (g < 0) return -1;
          s.player.place(N.x[g], N.y[g], N.z[g], 0);
          s.player.zone = N.zone[g];
          return tick(s, 20, () => {
            Object.assign(s.enemy, { lx: s.player.x, ly: s.player.y, lz: s.player.z, sinceSeen: 0 });
            if (s.enemy.state !== 'CHASE') Object.assign(s.enemy, { state: 'CHASE' });
            return o.side(s.enemy.x, s.enemy.z) * -from > T.w / 2 + 0.5;
          });
        };
        const a = run(false),
          b = run(true);
        if (a < 0 || b < 0 || a > 6) continue;
        n++;
        lost.push(b - a);
        expect(b, `${c}/${i}`).toBeLessThan(19);
      }
    expect(n).toBeGreaterThan(10);
    lost.sort((p, q) => p - q);
    console.log('Zeitverlust der Miliz in Sekunden', lost.map((v) => v.toFixed(1)).join(' '));
    expect(lost[Math.floor(lost.length / 2)]).toBeGreaterThan(0.9);
    expect(lost[Math.floor(lost.length / 2)]).toBeLessThan(5);
  }, 60_000);
  it('faellt es auf ihn, taumelt er; faellt es neben Mischa oder Leute, geht es nicht', () => {
    const o = scene(1, 0)!,
      { s } = o,
      q = s.level.b.topples[0],
      z = q.reach * 0.6;
    Object.assign(s.enemy, {
      x: q.x + Math.sin(q.yaw) * z,
      z: q.z + Math.cos(q.yaw) * z,
      y: q.y,
      grace: 1e6,
      state: 'PATROL',
      wait: 9,
      path: [],
    });
    Object.assign(s.friend, { x: q.x + Math.sin(q.yaw) * z, z: q.z + Math.cos(q.yaw) * z, y: q.y });
    expect(s.topples.push(0)).toBe(false);
    Object.assign(s.friend, { x: 300, z: 300 });
    expect(s.topples.push(0)).toBe(true);
    tick(s, FALL + 0.1);
    expect(s.enemy.downed?.k).toBe('stagger');
    // Nicht noch einmal
    expect(s.topples.push(0)).toBe(false);
  });
  it('Zustand ueberlebt das Speichern', () => {
    const s = new GameSession(L[1], { seed: 5, quiet: true });
    s.topples.st[1] = Lie.Cleared;
    s.topples.st[2] = Lie.Fallen;
    s.bursts.used.add(3);
    const t = new GameSession(L[1], { seed: 5, quiet: true, more: cleanMore({ topple: s.topples.pack(), burst: [...s.bursts.used] }) });
    expect(t.topples.st.slice(0, 3)).toEqual([0, 2, 1]);
    expect(t.topples.any).toBe(true);
    expect(t.bursts.used.has(3)).toBe(true);
    new GameSession(L[1], { seed: 5, quiet: true });
  });
});
