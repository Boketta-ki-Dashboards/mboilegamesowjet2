import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { freshSave, owns, parseSave, SaveStore } from '../../src/gameplay/save';
import { GameSession } from '../../src/gameplay/session';
import { entry } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { charmGeo } from '../../src/render/charmkit';
import { dress, GLOVES } from '../../src/render/gloves';
import { handShape } from '../../src/render/hands';
import { ARCHIVED, PLAYABLE } from '../../src/levels/order';
import { findable, FREE, PIECES, prizes } from '../../src/story/collection';

/** Sammlung (Auftrag 0.17, §6) */
const levels = new Map<number, BuiltLevel>(),
  store = (raw: string | null = null): { st: SaveStore; mem: Map<string, string> } => {
    const mem = new Map<string, string>();
    if (raw) mem.set('vorkuta1976.save', raw);
    return {
      st: new SaveStore({
        getItem: (k) => mem.get(k) ?? null,
        setItem: (k, v) => void mem.set(k, v),
        removeItem: (k) => void mem.delete(k),
      }),
      mem,
    };
  };
beforeAll(async () => {
  for (const n of [1, 10, 14]) levels.set(n, buildLevel(await entry(n)!.load()));
}, 60_000);

describe('Umfang', () => {
  it('fuenf freie Anhaenger, fuenf freie Handschuhe, je mindestens zwoelf zu finden, jede Stadt mit eigenem Stueck, nichts unerreichbar', () => {
    for (const k of ['charm', 'glove'] as const) {
      const L = PIECES.filter((p) => p.kind === k);
      expect(L.filter((p) => p.rarity === 'free')).toHaveLength(5);
      expect(L.filter((p) => p.rarity === 'rare' || p.rarity === 'epic').length).toBeGreaterThanOrEqual(12);
    }
    for (const n of PLAYABLE)
      expect(
        findable(n).some((p) => p.city === n),
        `Stadt ${n}`,
      ).toBe(true);
    // Nichts haengt an einer archivierten Karte
    for (const p of PIECES) expect(ARCHIVED, p.id).not.toContain(p.city);
    expect(prizes(20)).toEqual(['c20', 'g20']);
    expect(prizes(21)).toEqual(['c21']);
    expect(findable(21).map((p) => p.id)).not.toContain('c-riesenrad');
    expect(new Set(PIECES.map((p) => p.id)).size).toBe(PIECES.length);
    for (const p of PIECES) for (const l of ['de', 'en', 'ru'] as const) expect(p.name[l] && p.text[l]).toBeTruthy();
  });
  it('jedes Stueck hat ein eigenes Netz in richtiger Groesse', () => {
    for (const p of PIECES) {
      if (p.kind === 'glove') {
        expect(GLOVES[p.id], p.id).toBeTruthy();
        continue;
      }
      const g = charmGeo(p.id)!;
      expect(g, p.id).toBeTruthy();
      g.computeBoundingBox();
      const B = g.boundingBox!;
      // Haengt vollstaendig unter dem Ring und bleibt kleiner als fuenf Zentimeter
      expect(B.max.y, p.id).toBeLessThan(0.004);
      expect(B.min.y, p.id).toBeGreaterThan(-0.072);
      expect(B.max.x - B.min.x, p.id).toBeLessThan(0.05);
      // Der Zilant ist das Prunkstueck und darf mehr
      expect(g.attributes.position.count / 3, p.id).toBeLessThan(p.id === 'c20' ? 3200 : 2200);
    }
  });
  it('Handschuhe lassen sich wechseln und wieder ausziehen, die nackte Hand bleibt unversehrt', () => {
    const m = handShape('').children[0] as THREE.Mesh,
      g = m.geometry,
      P = (g.attributes.position.array as Float32Array).slice(),
      C = (g.attributes.color.array as Float32Array).slice(),
      a = new THREE.Vector3(0, 1, 0),
      b = new THREE.Vector3(0, 0, 1);
    for (const id of Object.keys(GLOVES)) {
      dress(g, id, a, b);
      expect(g.attributes.color.array, id).not.toEqual(C);
    }
    dress(g, '', a, b);
    expect(g.attributes.position.array).toEqual(P);
    expect(g.attributes.color.array).toEqual(C);
  });
});
describe('Finden und behalten', () => {
  it('das Stueck der Stadt liegt in jeder Nacht aus, bis man es hat; danach nie wieder', () => {
    for (const [n, L] of levels)
      for (let seed = 1; seed < 12; seed++) {
        const s = new GameSession(L, { seed, owned: [], plan: null }),
          got = s.homes.loot.flat().filter((q) => q.id === 'piece');
        for (const p of findable(n).filter((q) => q.city))
          expect(
            got.map((q) => q.doc),
            `${n}/${seed}`,
          ).toContain(p.id);
        expect(new Set(got.map((q) => q.doc)).size).toBe(got.length);
        const all = findable(n).map((p) => p.id),
          t = new GameSession(L, { seed, owned: all, plan: null });
        expect(t.homes.loot.flat().some((q) => q.id === 'piece')).toBe(false);
        // Die uebrigen Funde haengen nicht davon ab, was man schon hat
        expect(s.homes.loot.map((l) => l.filter((q) => q.id !== 'piece'))).toEqual(t.homes.loot);
      }
  });
  it('sofort gespeichert, nie doppelt, uebersteht Neuladen, Neustart der Kampagne und neue Kapitel', () => {
    const { st, mem } = store();
    expect(st.piece('c-lampe')).toBe(true);
    expect(st.piece('c-lampe')).toBe(false);
    expect(st.piece('c-stern')).toBe(false);
    expect(st.piece('gibtsnicht')).toBe(false);
    const q = store(mem.get('vorkuta1976.save')!).st;
    expect(q.data.collection).toMatchObject({ own: ['c-lampe'], fresh: ['c-lampe'] });
    q.seen('c-lampe');
    expect(q.data.collection.fresh).toEqual([]);
    q.wear('charm', 'c-lampe');
    q.wear('glove', 'g-leder');
    q.resetCampaign();
    expect(q.data.collection).toEqual({ own: ['c-lampe'], fresh: [], charm: 'c-lampe', glove: 'g-leder' });
  });
  it('tragen laesst sich nur, was einem gehoert; ablegen geht immer', () => {
    const { st } = store();
    for (const id of FREE) expect(owns(st.data, id)).toBe(true);
    expect(st.wear('glove', 'g-rot')).toBe(false);
    expect(st.wear('glove', 'c-stern')).toBe(false);
    expect(st.wear('glove', 'g-wolle')).toBe(true);
    expect(st.wear('glove', '')).toBe(true);
    expect(st.data.collection.glove).toBe('');
  });
  it('alte Spielstaende: das gewaehlte Andenken haengt weiter an der Lampe, alles andere bleibt erhalten', () => {
    const o = freshSave() as unknown as Record<string, unknown>;
    delete o.collection;
    Object.assign(o, { completed: [1, 2], secrets: ['N01'], extra: { completed: [11, 12], stats: {}, checkpoint: null, charm: 12 } });
    const d = parseSave(JSON.stringify(o)).data;
    expect(d.collection).toEqual({ own: [], fresh: [], charm: 'c12', glove: '' });
    expect([d.completed, d.extra.completed, d.secrets]).toEqual([[1, 2], [11, 12], ['N01']]);
    expect(
      parseSave(JSON.stringify({ ...d, collection: { own: ['c-uhr', 'c-stern', 5, 'x'], fresh: ['c-zug'], charm: 'c-zug', glove: 7 } }))
        .data.collection,
    ).toEqual({
      own: ['c-uhr'],
      fresh: [],
      charm: '',
      glove: '',
    });
  });
});
