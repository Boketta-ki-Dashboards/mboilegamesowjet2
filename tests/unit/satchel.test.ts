import { beforeAll, describe, expect, it } from 'vitest';
import { HOMES } from '../../src/gameplay/homes';
import { cleanMore, freshMore } from '../../src/gameplay/more';
import { posterId } from '../../src/gameplay/progress';
import { cleanSack } from '../../src/gameplay/satchel';
import { GameSession, NO_INPUT, type InputFrame } from '../../src/gameplay/session';
import { entry } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { SPRINT, WALK } from '../../src/player/player';
import { LOOT, type LootId } from '../../src/story/homes';
import { FX, ITEM, ITEMS, SLOTS } from '../../src/story/items';
import { STR } from '../../src/i18n/strings';
import { arena, have, setEnemy } from '../helpers/arena';

/** Umhaengetasche und Gegenstaende (Auftrag 0.17, §3 bis §5) */
const DT = 1 / 60,
  tick = (s: GameSession, sec: number, i: Partial<InputFrame> = {}): void => {
    for (let k = 0; k < Math.round(sec * 60); k++) s.tick(DT, { ...NO_INPUT, ...i });
  },
  fresh = (o = {}): GameSession => arena({ quiet: true, plan: null, ...o });
let L1: BuiltLevel;
beforeAll(async () => {
  L1 = buildLevel(await entry(1)!.load());
}, 30_000);

describe('Faecher', () => {
  it('acht Plaetze, eine Batterie zu Beginn, Stapelgrenzen', () => {
    const s = fresh(),
      S = s.sack;
    expect(S.slots).toHaveLength(8);
    expect(S.count('battery')).toBe(1);
    expect(S.add('battery', 4)).toBe(0);
    expect(S.slots.filter((q) => q?.id === 'battery').map((q) => q!.n)).toEqual([3, 2]);
    for (const q of S.slots) if (q) expect(q.n).toBeLessThanOrEqual(ITEM[q.id].max);
  });
  it('volle Tasche: was nicht passt, liegt am Boden und laesst sich tauschen; nichts verschwindet und nichts verdoppelt sich', () => {
    const s = fresh(),
      S = s.sack,
      seen: string[] = [];
    s.bus.on('sack', (e) => seen.push(e.k));
    s.player.place(5, 0, 5, 0);
    S.slots.fill(null);
    for (const id of ['thermos', 'felt', 'pradio', 'protein', 'cell50', 'fuse', 'ration', 'tonic'] as const) expect(S.add(id)).toBe(0);
    S.find('cracker', 2);
    expect(seen).toContain('full');
    expect(S.ground).toHaveLength(1);
    expect(S.ground[0]).toMatchObject({ id: 'cracker', n: 2 });
    expect(Math.hypot(S.ground[0].x - 5, S.ground[0].z - 5)).toBeLessThan(0.7);
    expect(S.lift(0)).toBe(false);
    expect(S.lift(0, 2)).toBe(true);
    expect(S.slots[2]).toEqual({ id: 'cracker', n: 2 });
    expect(S.ground.map((q) => q.id)).toEqual(['pradio']);
    const all = [...S.slots, ...S.ground].filter((q) => q).reduce((a, q) => a + q!.n, 0);
    expect(all).toBe(10);
  });
  it('verschieben, zusammenlegen, ablegen, wieder aufheben', () => {
    const s = fresh(),
      S = s.sack;
    S.slots.fill(null);
    S.slots[0] = { id: 'battery', n: 2 };
    S.slots[5] = { id: 'battery', n: 2 };
    S.slots[6] = { id: 'felt', n: 1 };
    S.move(5, 0);
    expect([S.slots[0], S.slots[5]]).toEqual([
      { id: 'battery', n: 3 },
      { id: 'battery', n: 1 },
    ]);
    S.move(0, 6);
    expect([S.slots[0]?.id, S.slots[6]?.id]).toEqual(['felt', 'battery']);
    S.drop(6);
    expect(S.slots[6]).toBeNull();
    tick(s, 0.1);
    expect(S.lift(0)).toBe(true);
    expect(S.count('battery')).toBe(4);
  });
  it('derselbe Gegenstand liegt nie auf zwei Schnellgriffen', () => {
    const S = fresh().sack;
    S.bind(2, 'battery');
    expect(S.quick).toEqual([null, 'ration', 'battery']);
  });
});

describe('Benutzen', () => {
  it('Batterie: erst nach dem Wechsel, 38 Punkte, nie bei voller Lampe', () => {
    const s = fresh();
    s.light.energy = 99;
    expect(s.sack.use('battery')).toBe(false);
    expect(s.sack.count('battery')).toBe(1);
    s.light.energy = 30;
    tick(s, DT, { quick: 1 });
    expect(s.sack.act?.id).toBe('battery');
    expect(s.sack.count('battery')).toBe(1);
    tick(s, ITEM.battery.use + 0.1);
    expect(s.sack.count('battery')).toBe(0);
    expect(s.light.energy).toBeGreaterThan(30 + FX.battery.normal - 2);
    expect(s.light.energy).toBeLessThanOrEqual(30 + FX.battery.normal + 0.01);
    for (const v of Object.values(FX.battery)) {
      expect(v).toBeGreaterThanOrEqual(35);
      expect(v).toBeLessThanOrEqual(40);
    }
  });
  it('ein Griff unterbricht, der Gegenstand bleibt', () => {
    const s = fresh();
    s.light.energy = 20;
    s.sack.use('battery');
    tick(s, 0.4);
    s.daze = 1;
    tick(s, 0.1);
    expect(s.sack.act).toBeNull();
    expect(s.sack.count('battery')).toBe(1);
  });
  it('Zahlentasten gehoeren im Gespraech den Antworten', () => {
    const s = fresh();
    s.light.energy = 20;
    // Die Eingabe trennt beides (engine/input.ts); kommt beides an, geht die Antwort vor und der Griff kostet nichts doppelt
    s.sack.update(DT, { ...NO_INPUT, quick: 0, answer: 1 });
    expect(s.sack.act).toBeNull();
  });
  it('Wirkungen laufen ab, erneuern sich und addieren sich nicht', () => {
    const s = fresh(),
      S = s.sack,
      p = s.player;
    S.add('tonic', 2);
    S.add('protein');
    S.use('tonic');
    tick(s, ITEM.tonic.use + 0.05);
    expect(p.boost.sprint).toBeCloseTo(FX.tonic.sprint, 5);
    tick(s, 5);
    const left = S.fx.get('tonic')!;
    S.use('tonic');
    tick(s, ITEM.tonic.use + 0.05);
    expect(S.fx.get('tonic')!).toBeGreaterThan(left);
    expect(S.fx.get('tonic')!).toBeLessThanOrEqual(FX.tonic.t);
    S.use('protein');
    tick(s, ITEM.protein.use + 0.05);
    // Der staerkere zaehlt, nicht die Summe
    expect(p.boost.sprint).toBeCloseTo(Math.max(FX.tonic.sprint, FX.protein.speed), 5);
    expect(p.boost.walk).toBeCloseTo(FX.protein.speed, 5);
    tick(s, 20);
    expect([p.boost.sprint, p.boost.walk, p.boost.drain]).toEqual([1, 1, 1]);
    expect(S.fx.size).toBe(0);
  });
  it('mit Ausruestung zusammen hoechstens 18 Prozent', () => {
    const s = fresh({ gear: { body: 'lauf', kit: null } }),
      p = s.player;
    s.sack.add('tonic');
    s.sack.use('tonic');
    tick(s, ITEM.tonic.use + 0.05);
    expect(p.gait.sprint * p.boost.sprint).toBeCloseTo(FX.cap, 5);
    expect(SPRINT * p.gait.sprint * p.boost.sprint).toBeLessThan(5.4);
    expect(WALK * p.gait.walk * p.boost.walk).toBeLessThan(3.6);
  });
  it('Ration hilft sofort und danach beim Erholen; Filzsohlen daempfen Schritte; Tee nimmt dem Schock die Haelfte', () => {
    const s = fresh(),
      p = s.player;
    for (const id of ['ration', 'felt', 'thermos'] as const) s.sack.add(id);
    p.stamina = 0.1;
    s.sack.use('ration');
    tick(s, ITEM.ration.use + 0.05);
    expect(p.stamina).toBeGreaterThan(0.6);
    expect(p.boost.regen).toBe(FX.ration.regen);
    s.sack.use('felt');
    tick(s, ITEM.felt.use + 0.05);
    expect(s.sack.hush).toBe(FX.felt.steps);
    expect(s.sack.brave).toBe(1);
    s.sack.use('thermos');
    tick(s, ITEM.thermos.use + 0.05);
    expect(s.sack.brave).toBe(FX.thermos.shock);
  });
});

describe('Ablenken', () => {
  const ready = (): GameSession => {
    const s = fresh({ collected: have(5) });
    s.sack.add('cracker', 3);
    s.player.place(0, 0, 5, 0);
    s.enemy.grace = 0;
    return s;
  };
  it('der Knallkoerper fliegt, liegt, knallt spaeter und bleibt in der Welt', () => {
    const s = ready(),
      E: { k: string; z?: number; t: number }[] = [];
    s.bus.on('sack', (e) => E.push({ k: e.k, z: 'z' in e ? e.z : undefined, t: s.time }));
    s.sack.use('cracker');
    tick(s, 3);
    const d = E.find((e) => e.k === 'done')!,
      b = E.find((e) => e.k === 'bang')!;
    expect(b.t - d.t).toBeGreaterThan(1.2);
    expect(b.z!).toBeLessThan(1.5);
    expect(s.sack.count('cracker')).toBe(2);
  });
  it('durch eine Wand fliegt er nicht', () => {
    const s = ready();
    // Plakatwand bei z = -20
    s.player.place(2, 0, -18.5, 0);
    let z = 0;
    s.bus.on('sack', (e) => e.k === 'bang' && (z = e.z));
    s.sack.use('cracker');
    tick(s, 3);
    expect(z).toBeGreaterThan(-20);
  });
  it('ohne Sicht geht er nachsehen, aus der Naehe mit Sicht zuckt er nur, und dieselbe Stelle wirkt immer schlechter', () => {
    const s = ready(),
      E = s.enemy;
    setEnemy(s, -14, -6, 'PATROL', Math.PI);
    expect(E.decoy(4, 0, -4, FX.cracker.loud, 1, true)).toBe('gone');
    expect(E.state).toBe('FOLLOW');
    expect([E.lx, E.lz]).toEqual([4, -4]);
    setEnemy(s, 0, 1, 'CHASE');
    s.tick(DT, NO_INPUT);
    expect(E.decoy(6, 0, 1, FX.cracker.loud, 1, true)).toBe('jolt');
    expect(E.state).toBe('CHASE');
    expect(E.jolt).toBeLessThan(0.5);
    expect(FX.cracker.fade[0]).toBe(1);
    expect(FX.cracker.fade[1]).toBeLessThan(0.7);
    expect(FX.cracker.fade[2]).toBeLessThan(0.25);
    let n = 0;
    for (let i = 0; i < 300; i++) {
      setEnemy(s, -14, -6, 'PATROL', Math.PI);
      if (E.decoy(4, 0, -4, FX.cracker.loud, FX.cracker.fade[2], true) !== 'none') n++;
    }
    expect(n / 300).toBeLessThan(0.25);
  });
  it('das Radio wartet, spielt, lockt ihn an und wird von ihm ausgeschaltet', () => {
    const s = ready(),
      E = s.enemy,
      seen: [string, number][] = [];
    let at = 99;
    s.bus.on('sack', (e) => {
      seen.push([e.k, s.time]);
      if (e.k === 'radioOff') at = Math.hypot(E.x - 10, E.z + 5.5);
    });
    s.sack.add('pradio');
    s.player.place(10, 0, -5, 0);
    setEnemy(s, -8, 2, 'PATROL', Math.PI);
    Object.assign(E, { wait: 60 });
    s.sack.use('pradio');
    tick(s, 1.1);
    s.player.place(24, 0, 20, 0);
    tick(s, 16, { crouch: true });
    const on = seen.find((q) => q[0] === 'radio')!,
      off = seen.find((q) => q[0] === 'radioOff')!;
    expect(on[1]).toBeGreaterThan(FX.pradio.wait);
    expect(off[1] - on[1]).toBeLessThan(FX.pradio.t - 1);
    expect(at).toBeLessThan(2.2);
  });
});

describe('Wohnungen', () => {
  it('Funde passen zum Moebel, jede Nacht bietet Knallkoerper und Sicherung, und die Verteilung haengt nur am Startwert', () => {
    const hit: Record<string, number> = {},
      all: Record<string, number> = {};
    for (let seed = 1; seed <= 30; seed++) {
      const s = new GameSession(L1, { seed, plan: null }),
        flat = s.homes.loot.flatMap((l, i) => l.map((q) => [q.id, s.homes.defs[i].kind] as [LootId, string]));
      expect(
        flat.some(([id]) => id === 'cracker'),
        `Start ${seed}`,
      ).toBe(true);
      expect(
        flat.some(([id]) => id === 'fuse'),
        `Start ${seed}`,
      ).toBe(true);
      for (const [id, k] of flat) {
        all[id] = (all[id] ?? 0) + 1;
        if (
          (id === 'food' && (k === 'kitchen' || k === 'fridge')) ||
          (id === 'cell' && ['tools', 'night', 'desk', 'dresser', 'coats', 'books'].includes(k))
        )
          hit[id] = (hit[id] ?? 0) + 1;
      }
      if (seed < 4) expect(new GameSession(L1, { seed, plan: null }).homes.loot).toEqual(s.homes.loot);
    }
    expect(hit.food / all.food).toBeGreaterThan(0.45);
    expect(hit.cell / all.cell).toBeGreaterThan(0.6);
    // Alltaegliches bleibt haeufiger als Seltenes
    expect(all.cell + all.food).toBeGreaterThan((all.protein ?? 0) + (all.pradio ?? 0) + (all.thermos ?? 0));
  });
  it('durchsucht bleibt durchsucht: nach Speichern und Laden liegt nichts doppelt', () => {
    const s = new GameSession(L1, { seed: 4, plan: null }),
      i = s.homes.loot.findIndex((l) => l.some((q) => q.id === 'cell')),
      q = s.homes.defs[i];
    (s.homes as unknown as { finish(k: number): void }).finish(q.id);
    const n = s.sack.count('battery');
    expect(n).toBeGreaterThan(1);
    const t = new GameSession(L1, { seed: 4, plan: null, more: cleanMore(JSON.parse(JSON.stringify(s.snapshot()!.more))) });
    expect(t.sack.count('battery')).toBe(n);
    expect(t.homes.loot[i]).toEqual([]);
    expect(t.homes.done.has(q.id)).toBe(true);
  });
  it('Sicherungskasten: in jeder Stadt erreichbar, schaltet Licht ein, oeffnet eine Wohnung und haelt Geister fern', () => {
    const s = new GameSession(L1, { seed: 4, plan: null }),
      B = L1.b.devices.filter((d) => d.kind === 'fusebox');
    expect(B.length).toBeGreaterThanOrEqual(1);
    const d = B[0],
      k = L1.nav.nearest(d.x + Math.sin(d.yaw) * 0.9, d.y - 1.4, d.z + Math.cos(d.yaw) * 0.9, 1.2);
    expect(k).toBeGreaterThanOrEqual(0);
    expect(L1.sealed[k]).toBe(0);
    expect(s.sack.plug(d.id)).toBe(false);
    s.sack.add('fuse');
    const lamp = L1.b.lamps.findIndex((l) => l.group === 'fuse' + d.id);
    expect(s.homes.lamp.get(lamp)).toBe(0);
    expect(s.sack.plug(d.id)).toBe(true);
    expect(s.homes.lamp.get(lamp)).toBe(1);
    expect(s.sack.lit(d.x + 5, d.y, d.z)).toBe(true);
    expect(s.sack.lit(d.x + 40, d.y, d.z)).toBe(false);
    expect(s.sack.plug(d.id)).toBe(false);
    expect(HOMES.supply).toBeGreaterThan(0);
  });
});

describe('Spielstand', () => {
  it('Staende von vor 0.17 bekommen eine Tasche, und die alte Reservebatterie liegt darin', () => {
    const old = JSON.parse(JSON.stringify(freshMore())) as Record<string, unknown>;
    delete old.sack;
    (old.homes as { bag: [string, number][] }).bag = [
      ['spare', 2],
      ['key', 1],
    ];
    const s = new GameSession(L1, { seed: 1, more: cleanMore(old), plan: null, collected: [posterId(1, 1)] });
    expect(s.sack.count('battery')).toBe(3);
    expect(s.homes.bag.get('key')).toBe(1);
    expect(s.homes.bag.get('spare')).toBeUndefined();
  });
  it('beschaedigte Werte werden gerade gerueckt', () => {
    const q = cleanSack({
      slots: [['battery', 99], ['gold', 3], null, ['felt', -2]],
      quick: ['x', 'battery'],
      fx: [
        ['tonic', 900],
        ['hm', 1],
      ],
      ground: [
        ['ration', 1, NaN, 0, 0],
        ['ration', 9, 1, 0, 2],
      ],
    });
    expect(q.slots).toHaveLength(SLOTS);
    expect(q.slots[0]).toEqual(['battery', 3]);
    expect(q.slots[1]).toBe(0);
    expect(q.slots[3]).toEqual(['felt', 1]);
    expect(q.quick).toEqual([0, 'battery', 0]);
    expect(q.fx).toEqual([['tonic', FX.tonic.t]]);
    expect(q.ground[1]).toEqual(['ration', 2, 1, 0, 2]);
  });
});

it('alle Gegenstaende sind dreisprachig beschriftet und im Fundverzeichnis', () => {
  for (const id of ITEMS) {
    for (const l of ['de', 'en', 'ru'] as const) expect(ITEM[id].name[l] && ITEM[id].effect[l] && ITEM[id].text[l]).toBeTruthy();
    expect(ITEM[id].label.length).toBeGreaterThan(2);
  }
  for (const id of ['tonic', 'protein', 'cracker', 'pradio', 'felt', 'thermos', 'fuse'] as LootId[]) expect(LOOT[id].name.de).toBeTruthy();
  for (const k of ['sack.full', 'bag.help', 'prompt.fusebox', 'a.quick1'] as const) expect(STR[k]).toHaveLength(3);
});
