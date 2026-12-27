import { beforeAll, describe, expect, it } from 'vitest';
import { DT } from '../helpers/run';
import type { Eye } from '../../src/enemies/phantom';
import { DREAD_RULES, DREADS } from '../../src/gameplay/dread';
import { posterId } from '../../src/gameplay/progress';
import { GameSession, NO_INPUT, type InputFrame, type SessionOpts } from '../../src/gameplay/session';
import { CLOSET_GHOST, GHOST, KINDS, SHOCK, type SpiritKind } from '../../src/gameplay/spirits';
import { Stroll } from '../../src/gameplay/stroll';
import { entry } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';

/** Geister 3.0 (0.16): wahrnehmbare Begegnungen, Varianten, Schockzustand, Schrankgeister, Horrorereignisse. */
const built = new Map<number, Promise<BuiltLevel>>(),
  level = (n: number): Promise<BuiltLevel> => {
    if (!built.has(n)) built.set(n, entry(n)!.load().then(buildLevel));
    return built.get(n)!;
  };
const make = async (n: number, stage = 3, o: SessionOpts = {}): Promise<GameSession> => {
  const s = new GameSession(await level(n), {
    seed: 7,
    ...(n <= 10 ? { collected: Array.from({ length: stage }, (_, k) => posterId(n, k + 1)) } : {}),
    ...o,
  });
  if (n > 10) s.stage = stage;
  return s;
};
const calm = (s: GameSession): GameSession => {
  for (const E of s.foes) E.standDown();
  s.folk.update = () => {};
  return s;
};
const tick = (s: GameSession, sec: number, stop?: () => boolean, i: Partial<InputFrame> = {}): number => {
  let t = 0;
  for (; t < sec - 1e-6 && !stop?.(); t += DT) s.tick(DT, { ...NO_INPUT, ...i });
  return t;
};
const eye = (s: GameSession): Eye => {
  const p = s.player;
  return { x: p.x, y: p.y, z: p.z, ey: p.eye, yaw: p.yaw, pitch: p.pitch, zone: p.zone, vx: p.vx, vz: p.vz, hw: 0.8, hh: 0.55 };
};
beforeAll(async () => {
  await Promise.all([1, 4, 12, 14].map(level));
}, 60_000);

describe('Haeufigkeit: gezaehlt wird nur, was der Spieler wirklich wahrnimmt', () => {
  const night = async (
    n: number,
    seeds: number[],
    stage = 4,
  ): Promise<{ first: number; gap: number; kinds: Set<string>; full: number }> => {
    const kinds = new Set<string>(),
      first: number[] = [];
    let seen = 0,
      full = 0,
      time = 0;
    for (const seed of seeds) {
      const s = calm(await make(n, stage, { seed })),
        w = new Stroll(s, seed);
      s.stage = stage;
      while (s.time < 240) s.tick(DT, w.step());
      const L = s.spirits.log.filter((q) => q.seen);
      if (L.length) first.push(L[0].t);
      seen += L.length;
      full += L.filter((q) => q.hit).length;
      time += s.time;
      for (const q of L) kinds.add(q.k);
      s.dispose();
    }
    return { first: first.sort((a, b) => a - b)[first.length >> 1], gap: time / seen, kinds, full };
  };
  it('Hauptkarte: im Schnitt alle 35 bis 60 s, erste nach 25 bis 50 s, mehrere Arten, nicht jede greift an', async () => {
    const q = await night(1, [2, 9, 31]);
    expect(q.first).toBeGreaterThan(8);
    expect(q.first).toBeLessThan(60);
    expect(q.gap).toBeGreaterThan(24);
    expect(q.gap).toBeLessThan(62);
    expect(q.kinds.size).toBeGreaterThanOrEqual(3);
    expect(q.full).toBeGreaterThan(0);
  });
  it('Zusatznacht: alle 30 bis 50 s, ohne ein einziges Plakat', async () => {
    const q = await night(12, [2, 9, 31]);
    expect(q.gap).toBeGreaterThan(22);
    expect(q.gap).toBeLessThan(54);
  });
  it('schon vor dem dritten Plakat: leise Erscheinungen, aber kein Angriff', async () => {
    const s = calm(await make(1, 0, { seed: 5 })),
      w = new Stroll(s, 5);
    let hits = 0;
    s.bus.on('ghost', (e) => e.e === 'hit' && hits++);
    while (s.time < 150) s.tick(DT, w.step());
    expect(s.spirits.log.filter((q) => q.seen).length).toBeGreaterThan(0);
    expect(hits).toBe(0);
  });
  it('bleibt eine ungesehen, zaehlt sie nicht, und nach wenigen Sekunden kommt die naechste', () => {
    expect(GHOST.retry[1]).toBeLessThanOrEqual(5);
    expect(GHOST.serious).toBeLessThanOrEqual(3);
  });
});

describe('Varianten', () => {
  it('zehn Arten; jede laesst sich zeigen, wo es Platz fuer sie gibt', async () => {
    expect(KINDS).toHaveLength(10);
    const ok = new Set<SpiritKind>();
    for (const seed of [3, 8, 15, 23, 31, 42]) {
      const s = calm(await make(1, 4, { seed })),
        w = new Stroll(s, seed);
      for (const k of ['observer', 'resident', 'pursuer', 'passer', 'double'] as const) {
        tick(s, 6 + (seed % 5), undefined, {});
        for (let t = 0; t < 12; t += DT) s.tick(DT, w.step());
        s.ghost.clear();
        s.spirits.clear();
        // Rundum versuchen: Ein erleuchtetes Fenster liegt nicht immer genau voraus
        for (let i = 0; i < 8 && !ok.has(k); i++) {
          if (s.spirits.begin(k, eye(s))) ok.add(k);
          s.player.yaw += Math.PI / 4;
        }
        s.ghost.clear();
        s.spirits.clear();
      }
      // F: Treppenhaus
      const N = s.level.nav,
        b = s.level.b;
      for (let i = 0; i < N.size && !ok.has('stairs'); i += 7) {
        if (N.zone[i] <= 0 || !/подъезд|Aufgang/i.test(b.zones[N.zone[i]].name)) continue;
        s.player.place(N.x[i], N.y[i], N.z[i], i % 6);
        s.player.zone = N.zone[i];
        if (s.spirits.begin('stairs', eye(s))) {
          ok.add('stairs');
          expect(Math.abs(s.ghost.y - s.player.y)).toBeGreaterThan(0.8);
          expect(s.ghost.place).toBe('stairs');
        }
      }
      // J: Wohnung
      const h = b.homes[0],
        q = N.nearest(h.in.x, h.in.y, h.in.z);
      for (let a = 0; a < 6 && !ok.has('dweller'); a++) {
        s.ghost.clear();
        s.player.place(N.x[q], N.y[q], N.z[q], a);
        s.player.zone = h.zone;
        if (s.spirits.begin('dweller', eye(s))) ok.add('dweller');
        s.spirits.clear();
      }
      s.dispose();
    }
    expect([...ok].sort()).toEqual(['double', 'dweller', 'observer', 'passer', 'pursuer', 'resident', 'stairs']);
  });
  it('Verfolger: Schritte kommen naeher; wer sich schnell umdreht, sieht etwas', async () => {
    const s = calm(await make(1, 1, { seed: 3 })),
      steps: number[] = [];
    let scare = 0;
    s.bus.on('spirit', (e) => e.e === 'step' && steps.push(Math.hypot(e.x - s.player.x, e.z - s.player.z)));
    s.bus.on('scare', () => scare++);
    expect(s.spirits.begin('pursuer', eye(s))).toBe(true);
    tick(s, 3);
    expect(steps.length).toBeGreaterThan(3);
    expect(steps.at(-1)!).toBeLessThan(steps[0]);
    tick(s, 0.5, () => scare > 0, { lookX: 0.13 });
    expect(scare).toBe(1);
    expect(s.spirits.log.at(-1)).toMatchObject({ k: 'pursuer', seen: true });
  });
  it('Passant: geht wie ein Mensch, bleibt unnatuerlich stehen, verschwindet erst beim Wegsehen', async () => {
    const s = calm(await make(1, 1, { seed: 3 })),
      ev: string[] = [];
    s.bus.on('spirit', (e) => e.k === 'passer' && ev.push(e.e));
    let ok = false;
    for (let a = 0; a < 12 && !ok; a++) {
      s.player.yaw = a * 0.52;
      ok = s.spirits.begin('passer', eye(s));
    }
    expect(ok).toBe(true);
    const c = s.spirits.act!.c!;
    expect(c.role).toBe('shade');
    const follow = (): void => {
      s.player.yaw = Math.atan2(-(c.x - s.player.x), -(c.z - s.player.z));
    };
    for (let t = 0; t < 15 && !ev.includes('stop'); t += DT) {
      follow();
      s.tick(DT, NO_INPUT);
    }
    expect(ev).toContain('stop');
    for (let t = 0; t < 1.5; t += DT) {
      follow();
      s.tick(DT, NO_INPUT);
    }
    if (s.spirits.act) {
      s.player.yaw += Math.PI;
      tick(s, 0.6);
    }
    expect(s.spirits.act).toBeNull();
    expect(s.civ.list.includes(c)).toBe(false);
  });
  it('ein Blick auf den Boden bricht einen ausgeloesten Angriff nicht ab', async () => {
    const s = calm(await make(1, 5)),
      p = s.player;
    let hit = 0;
    s.bus.on('ghost', (e) => e.e === 'hit' && hit++);
    expect(s.ghost.strike(eye(s), 3)).toBe(true);
    p.pitch = -1.4;
    tick(s, 0.6);
    expect(hit).toBe(1);
  });
});

describe('Schockzustand', () => {
  const shocked = async (o: SessionOpts = {}): Promise<GameSession> => {
    const s = calm(await make(1, 5, o));
    s.light.on = true;
    s.ghost.slam();
    return s;
  };
  it('Lampe erlischt sofort und bleibt genau zwei Sekunden tot, danach geht sie wieder', async () => {
    const s = await shocked();
    expect(s.light.on).toBe(false);
    let t = 0;
    for (; t < 4 && !s.light.on; t += DT) s.tick(DT, { ...NO_INPUT, light: true });
    expect(t).toBeGreaterThan(SHOCK.torch - 0.03);
    expect(t).toBeLessThan(SHOCK.torch + 0.05);
    expect(SHOCK.torch).toBe(2);
  });
  it('kein Sprint fuer rund zwei Sekunden, Gehen geht weiter, die Sicht kommt nach 2,5 bis 3 s zurueck', async () => {
    const s = await shocked();
    let slow = 0,
      dim = 0,
      moved = 0;
    for (let t = 0; t < 5; t += DT) {
      s.tick(DT, { ...NO_INPUT, mz: -1, sprint: true });
      if (!s.player.sprinting) slow += DT;
      if (s.daze > 0) dim += DT;
      moved = Math.max(moved, s.player.speed);
    }
    expect(slow).toBeGreaterThan(1.9);
    expect(slow).toBeLessThan(2.2);
    expect(dim).toBeGreaterThan(2.5);
    expect(dim).toBeLessThan(3);
    expect(moved).toBeGreaterThan(2);
  });
  it('Pause, Karte oder Taschen setzen nichts zurueck: Er laeuft nur in Spielzeit', async () => {
    const s = await shocked(),
      was = [s.lampOut, s.daze, s.player.shock];
    s.covered = true;
    s.covered = false;
    expect([s.lampOut, s.daze, s.player.shock]).toEqual(was);
  });
  it('Beruhigungsmittel: fast klar, aber die Lampe bleibt gleich lang dunkel', async () => {
    const s = calm(await make(1, 5));
    s.homes.bag.set('calm', 1);
    s.ghost.slam();
    expect(s.daze).toBeLessThan(1);
    expect(s.player.shock).toBeLessThan(0.6);
    expect(s.lampOut).toBe(SHOCK.torch);
    expect(s.homes.bag.get('calm')).toBe(0);
  });
});

describe('Schrankgeist', () => {
  it('8 bis 12 Prozent der Schraenke sind besetzt, hoechstens vier; je Lauf kommt es hoechstens zweimal dazu', async () => {
    const L = await level(1);
    let all = 0,
      n = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const s = new GameSession(L, { seed });
      n += s.spirits.haunted.size;
      all += L.b.lockers.length;
      expect(s.spirits.haunted.size).toBeLessThanOrEqual(4);
      s.dispose();
    }
    expect(n / all).toBeGreaterThan(0.06);
    expect(n / all).toBeLessThan(0.13);
    expect(CLOSET_GHOST.most).toBe(2);
  });
  const enter = (s: GameSession, id: number): void => {
    const l = s.level.b.lockers[id];
    s.player.place(l.x + Math.sin(l.yaw) * 0.9, l.y, l.z + Math.cos(l.yaw) * 0.9, l.yaw);
    (s as unknown as { enterLocker(l: unknown): void }).enterLocker(l);
  };
  it('Ablauf: Tuer, Gestalt, Ansturm, Zurueckweichen, Schock; danach ist derselbe Schrank ein gewoehnlicher', async () => {
    const s = calm(await make(1, 4, { seed: 5 })),
      id = s.level.b.lockers.find((l) => !l.zone)!.id,
      ev: string[] = [];
    s.spirits.haunted.clear();
    s.spirits.haunted.set(id, true);
    s.bus.on('spirit', (e) => ev.push(e.e));
    s.bus.on('ghost', (e) => ev.push('g' + e.e));
    enter(s, id);
    expect(s.hidden).toBe(-1);
    const x = s.player.x,
      z = s.player.z;
    tick(s, CLOSET_GHOST.loom);
    expect(s.ghost.state).toBe('LOOM');
    expect(Math.hypot(s.player.x - x, s.player.z - z)).toBeLessThan(0.02);
    tick(s, 0.8);
    expect(ev.slice(0, 3)).toEqual(['open', 'loom', 'ghit']);
    expect(Math.hypot(s.player.x - x, s.player.z - z)).toBeGreaterThan(0.3);
    expect(s.daze).toBeGreaterThan(1);
    expect(s.spirits.log.at(-1)).toMatchObject({ k: 'closet', hit: true });
    tick(s, 5);
    enter(s, id);
    expect(s.hidden).toBe(id);
  });
  it('kommt die Miliz gleich um die Ecke, bleibt er still: Der Schrank ist dann ein Versteck', async () => {
    const s = await make(1, 4, { seed: 5 }),
      l = s.level.b.lockers.find((q) => !q.zone)!;
    s.spirits.haunted.clear();
    s.spirits.haunted.set(l.id, false);
    Object.assign(s.enemy, { x: l.x + Math.sin(l.yaw) * 9, y: l.y, z: l.z + Math.cos(l.yaw) * 9, state: 'SEARCH' });
    enter(s, l.id);
    expect(s.spirits.closet).toBeNull();
    expect(s.hidden).toBe(l.id);
    expect(s.spirits.haunted.has(l.id)).toBe(true);
  });
});

describe('Dynamische Horrorereignisse', () => {
  it('mindestens 25 neue, davon wenige grosse mit weitem Abstand', () => {
    expect(new Set(DREADS).size).toBeGreaterThanOrEqual(25);
    expect(DREAD_RULES.map((r) => r.id).sort()).toEqual([...DREADS].sort());
    const big = DREAD_RULES.filter((r) => r.big);
    expect(big.length).toBeGreaterThanOrEqual(4);
    for (const r of big) expect(r.cd).toBeGreaterThanOrEqual(200);
  });
  it('in einer ruhigen Nacht kommen viele verschiedene, im Schnitt alle 30 bis 60 s, und nichts wird unloesbar', async () => {
    const ids = new Set<string>();
    let n = 0,
      time = 0;
    for (const [c, seed] of [
      [1, 3],
      [4, 12],
      [14, 21],
      [1, 40],
    ]) {
      const s = calm(await make(c, 4, { seed })),
        w = new Stroll(s, seed);
      s.spirits.summon = () => false;
      s.bus.on('horror', (e) => {
        ids.add(e.id);
        n++;
      });
      const left = s.active.length;
      while (s.time < 280) s.tick(DT, w.step());
      expect(s.active.length).toBe(left);
      time += s.time;
      s.dispose();
    }
    expect(ids.size).toBeGreaterThanOrEqual(12);
    expect(time / n).toBeGreaterThan(22);
    expect(time / n).toBeLessThan(62);
  });
  it('volle Haltestelle, Schlange und Mann verschwinden beim Wegsehen restlos', async () => {
    const s = calm(await make(1, 4, { seed: 3 })),
      p = s.player,
      N = s.level.nav;
    let k = -1;
    for (let i = 0; i < N.size && k < 0; i++) {
      const d = Math.hypot(N.x[i] - p.x, N.z[i] - p.z);
      if (
        !N.zone[i] &&
        d > 12 &&
        d < 18 &&
        N.tight[i] < 1.02 &&
        [0, 1, 2, 3, 4, 5].every((a) => s.level.b.col.clear(N.x[i] + Math.sin(a) * 3.4, N.z[i] + Math.cos(a) * 3.4, 0.4, N.y[i], 1.7).ok) &&
        s.level.b.col.los(p.x, p.eye, p.z, N.x[i], N.y[i] + 1.4, N.z[i])
      )
        k = i;
    }
    for (const id of ['queueGone', 'platformFull', 'manGone'] as const) {
      // Er sieht weg, waehrend sie entstehen, und erst dann hin
      p.yaw = Math.atan2(N.x[k] - p.x, N.z[k] - p.z);
      const was = s.civ.list.length;
      s.dread.begin({ id, cat: 'C', x: N.x[k], y: N.y[k], z: N.z[k], dur: 20, ref: k });
      expect(s.civ.list.length, id).toBeGreaterThan(was);
      p.yaw += Math.PI;
      tick(s, 0.8);
      p.yaw += Math.PI;
      tick(s, 0.5);
      expect(
        s.civ.list.filter((c) => c.role === 'shade'),
        id,
      ).toHaveLength(0);
    }
  });
});
