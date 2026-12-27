import { beforeAll, describe, expect, it } from 'vitest';
import { entry } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { Bot } from '../../src/gameplay/bot';
import { GameSession } from '../../src/gameplay/session';
import { risky, WATCH_IDS, type WatchEvent, type WatchId } from '../../src/gameplay/surveil';
import { CAR, Volga, type CarMode } from '../../src/gameplay/volga';
import { line, LINES } from '../../src/story/lines';
import { STR } from '../../src/i18n/strings';
import { DT } from '../helpers/run';

const L: Record<number, BuiltLevel> = {};
beforeAll(async () => {
  for (let n = 1; n <= 15; n++) L[n] = buildLevel(await entry(n)!.load());
}, 60000);
/** Testspieler laeuft herum, jede Sekunde wird versucht, genau dieses Ereignis auszuloesen. */
const hunt = (id: WatchId, cities: number[], level = 3): WatchEvent | null => {
  for (const n of cities)
    for (const seed of [100, 107, 114]) {
      const s = new GameSession(L[n], { seed, difficulty: 'normal' }),
        bot = new Bot(s);
      let hit: WatchEvent | null = null;
      s.bus.on('watch', (e) => e.id === id && (hit ??= e));
      s.enemy.setStage = () => undefined;
      while (s.time < 150 && s.state === 'playing' && !hit) {
        s.tick(DT, bot.step());
        if (s.time > 25 && Math.round(s.time * 60) % 30 === 0 && !s.arbiter.now && !s.talk) {
          s.bureau.susp.set(Math.max(s.bureau.susp.v, [0, 0, 25, 45, 65, 85][level]));
          if (id === 'again') s.civ.list.forEach((c) => c.persona?.duty === 'informant' && (c.persona.knows = true));
          s.surveil.force(id);
        }
      }
      s.dispose();
      if (hit) return hit;
    }
  return null;
};
describe('Ueberwachungsereignisse', () => {
  it('fuenfzehn verschiedene; mindestens fuenf sind reine Atmosphaere', () => {
    expect(new Set(WATCH_IDS).size).toBe(15);
    const calm = WATCH_IDS.filter((i) => !risky(i));
    expect(calm.length).toBeGreaterThanOrEqual(5);
    expect(calm.length).toBeLessThan(15);
  });
  it.each(WATCH_IDS.map((i) => [i] as const))('%s tritt im echten Spielverlauf auf', (id) => {
    expect(hunt(id, [10, 1, 4, 7])).not.toBeNull();
  });
  it('die Regie wiederholt nicht: in einer Nacht kommt nichts dreimal, bevor anderes an der Reihe war', () => {
    const s = new GameSession(L[1], { seed: 31, difficulty: 'hard' }),
      bot = new Bot(s),
      n = new Map<string, number>();
    s.bus.on('watch', (e) => !(e.id === 'hush' && e.ref === 1) && !e.id.startsWith('car') && n.set(e.id, (n.get(e.id) ?? 0) + 1));
    while (s.time < 420 && s.state === 'playing') s.tick(DT, bot.step());
    expect(Math.max(0, ...n.values())).toBeLessThanOrEqual(2);
    s.dispose();
  });
});
describe('Schwarzer Wolga', () => {
  const spots = (n: number, k: number): { x: number; y: number; z: number }[] => {
    const N = L[n].nav,
      r: { x: number; y: number; z: number }[] = [];
    for (let i = 137; r.length < k; i = (i * 7919 + 13) % N.size)
      if (!N.zone[i] && !L[n].sealed[i]) r.push({ x: N.x[i], y: N.y[i], z: N.z[i] });
    return r;
  };
  it.each(Array.from({ length: 15 }, (_, i) => i + 1))(
    'Stadt %i: nur auf Strassen, nie im Gebaeude, nie sichtbar aufgetaucht oder verschwunden',
    (n) => {
      const { b } = L[n],
        vis = b.lamps.length ? L[n].def.env.vis : 30;
      let runs = 0;
      // Sotschi hat nur eine kurze Uferstrasse: dort braucht es mehr Standorte, bis der Wagen ungesehen anfahren kann
      for (const at of spots(n, 70))
        for (const mode of ['wait', 'shadow', 'drop'] as CarMode[]) {
          const v = new Volga(L[n], runs + 3),
            p = { ...at, eye: at.y + 1.64, vx: 0, vz: 0 };
          if (!v.start(p, mode)) continue;
          runs++;
          const unseen = (): boolean => {
            const q = v.pose(),
              d = Math.hypot(q.x - p.x, q.z - p.z);
            return d > vis * 1.2 || (d > 12 && !b.col.los(p.x, p.eye, p.z, q.x, b.baseH(q.x, q.z) + 1.4, q.z));
          };
          expect(unseen()).toBe(true);
          let last = v.pose(),
            seen = unseen();
          for (let t = 0; t < 90 && v.active; t += 0.05) {
            v.update(0.05, p, []);
            if (!v.active) break;
            const q = v.pose();
            // Kein Sprung, kein Haus: Mitte, Bug und Heck stehen frei
            expect(Math.hypot(q.x - last.x, q.z - last.z)).toBeLessThan(0.7);
            for (const f of [-1.6, 0, 1.6]) {
              const x = q.x + Math.cos(q.h) * f,
                z = q.z - Math.sin(q.h) * f;
              expect([n, b.col.clear(x, z, 0.8, b.baseH(x, z) + 0.1, 1.3).ok]).toEqual([n, true]);
            }
            last = q;
            seen = unseen();
          }
          if (!v.active) expect(seen).toBe(true);
          if (runs > 7) return;
        }
      expect(runs).toBeGreaterThan(0);
    },
  );
  it('haelt fuer jeden, der im Weg steht, und laesst sich nicht durchlaufen', () => {
    const v = new Volga(L[1], 5),
      far = { x: 12, z: 1, eye: 1.7, vx: 0, vz: 0 };
    let ok = false;
    for (const q of spots(1, 60)) {
      Object.assign(far, { x: q.x, z: q.z, eye: q.y + 1.64 });
      if ((ok = v.start(far, 'wait'))) break;
    }
    expect(ok).toBe(true);
    for (let t = 0; t < 1.5; t += DT) v.update(DT, far, []);
    const q = v.pose(),
      man = { x: q.x + Math.cos(q.h) * 7, z: q.z - Math.sin(q.h) * 7 };
    for (let t = 0; t < 8; t += DT) v.update(DT, far, [man]);
    const e = v.pose();
    expect(e.v).toBeLessThan(0.05);
    expect(Math.hypot(e.x - man.x, e.z - man.z)).toBeGreaterThan(CAR.L / 2 + 0.3);
    const w = { x: e.x + 0.1, z: e.z + 0.1 };
    expect(v.push(w)).toBe(true);
    expect(v.push({ ...w }, 0.31)).toBe(false);
  });
});
describe('Ereignisverwaltung', () => {
  it('nie zwei erzwungene Ereignisse zugleich, ueber viele Minuten echten Spiels in fuenf Staedten', () => {
    let forced = 0;
    for (const n of [1, 6, 9, 10, 14])
      for (const seed of [200, 207]) {
        const s = new GameSession(L[n], { seed, difficulty: 'hard' }),
          bot = new Bot(s);
        bot.wit = 0.3;
        s.bureau.susp.set(60);
        while (s.time < 260 && s.state === 'playing') {
          s.tick(DT, bot.step());
          const on = [!!s.bureau.grab, !!s.bureau.control && !s.bureau.grab, ['SNAP', 'RUSH', 'HIT'].includes(s.ghost.state)].filter(
            Boolean,
          ).length;
          expect(on).toBeLessThanOrEqual(1);
          if (on) forced++;
          // Im Verhoer oder Griff toetet die Miliz nicht
          if (s.bureau.pinned) expect(s.state).toBe('playing');
        }
        s.dispose();
      }
    expect(forced).toBeGreaterThan(60);
  });
});
describe('Texte und Stimmen', () => {
  it('keine Anzeige verraet eine Rolle', () => {
    const S = STR as unknown as Record<string, readonly string[]>;
    expect(S['who.informant']).toEqual(S['who.pendler']);
    for (const [k, v] of Object.entries(S))
      if (k.startsWith('who.') || k.startsWith('prompt.') || k.startsWith('cue.'))
        expect([k, /informant|KGB|КГБ|осведом|Spitzel|informer/i.test(v.join(' '))]).toEqual([k, false]);
  });
  it('drei neue Rollen, mindestens sechzig neue Zeilen, jede in drei Sprachen und ohne lateinische Buchstaben im Russischen', () => {
    const neu = LINES.filter((l) => /^(INF|INW|BUE|FRA|KGB|KMI)_/.test(l.id));
    expect(neu.length).toBeGreaterThanOrEqual(60);
    for (const v of ['kgb', 'informant', 'informantin']) expect(neu.filter((l) => l.voice === v).length).toBeGreaterThan(10);
    for (const l of neu) {
      expect([l.id, /[a-z]/i.test(l.ru)]).toEqual([l.id, false]);
      expect([l.id, l.de.length > 1 && l.en.length > 1]).toEqual([l.id, true]);
    }
    expect(line('KMI_06').voice).toBe('mischa');
  });
});
