import { describe, expect, it } from 'vitest';
import { DIFF, STAGES } from '../../src/gameplay/difficulty';
import { compose } from '../../src/gameplay/night';
import { rng } from '../../src/engine/math';
import { LEVELS } from '../../src/levels';
import { arena, have, setEnemy } from '../helpers/arena';
import { DT, idle } from '../helpers/run';

describe('Verfolgergestalt', () => {
  it('bleibt vor dem ersten Plakat vollstaendig fern', () => {
    const s = arena();
    idle(s, 120);
    expect(s.enemy.state).toBe('DORMANT');
    expect(s.state).toBe('playing');
  });
  it('erscheint nie im Nahbereich, nie am Ausgang', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const s = arena({ collected: have(3), seed });
      let ok = true;
      s.bus.on('enemy', (e) => {
        if (e.e === 'spawn') ok = Math.hypot(e.x - s.player.x, e.z - s.player.z) >= 14.9 && Math.hypot(e.x, e.z - 27) >= 18;
      });
      idle(s, 12);
      expect(ok).toBe(true);
    }
  });
  it('sieht nur mit freier Sichtlinie und im Sichtkegel', () => {
    const s = arena({ collected: have(5) });
    s.player.place(0, 0, 0, 0);
    s.light.on = true;
    setEnemy(s, 0, -8, 'PATROL');
    expect(s.enemy.sees(s.view())).toBe(true);
    s.enemy.yaw += Math.PI;
    expect(s.enemy.sees(s.view())).toBe(false);
    s.player.place(-2.7, 0, 10, 0);
    setEnemy(s, -2.7, 16, 'PATROL');
    expect(s.enemy.sees(s.view())).toBe(false);
  });
  it('Licht macht sichtbarer, Ducken unauffaelliger', () => {
    const s = arena({ collected: have(5) }),
      v = s.view(),
      R = (o: object): number => s.enemy.sightRange({ ...v, ...o });
    expect(R({ lightOn: true })).toBeGreaterThan(R({ lightOn: false }));
    expect(R({ crouch: 1 })).toBeLessThan(R({ crouch: 0 }));
  });
  it('Jagd beginnt mit Vorwarnung (ALERT) und fuehrt zum Zugriff, wenn man stehen bleibt', () => {
    const s = arena({ collected: have(6) }),
      ev: string[] = [];
    s.bus.on('enemy', (e) => ev.push(e.e));
    s.player.place(0, 0, 0, 0);
    setEnemy(s, 0, -14, 'PATROL');
    idle(s, 14);
    expect(ev.indexOf('alert')).toBeGreaterThanOrEqual(0);
    expect(ev.indexOf('chase')).toBeGreaterThan(ev.indexOf('alert'));
    expect(s.state).toBe('gameover');
  });
  it('Sprint ist schneller als jede Jagdstufe auf Normal', () => {
    const s = arena();
    s.player.place(-28, 0, 0, -Math.PI / 2);
    idle(s, 3, { mz: -1, sprint: true });
    expect(s.player.speed).toBeGreaterThan(Math.max(...STAGES.map((q) => q.chase)) * DIFF.normal.speed);
  });
  it('oeffnet Tueren, statt hindurchzugehen', () => {
    const s = arena({ collected: have(6) });
    s.player.place(0, 0, 17, 0);
    setEnemy(s, 0, 8, 'CHASE');
    let through = false;
    for (let i = 0; i < 60 * 8 && s.state === 'playing'; i++) {
      const z0 = s.enemy.z;
      // Er sah ihn durch die Tuer laufen; durch die geschlossene Tuer weiss er nur diesen Ort
      Object.assign(s.enemy, { sinceSeen: 0, lx: 0, ly: 0, lz: 17 });
      idle(s, DT);
      if (z0 < 12 && s.enemy.z >= 12 && Math.abs(s.enemy.x) < 0.8 && !s.doorOn[0]) through = true;
    }
    expect(through).toBe(false);
    expect(s.doorOn[0]).toBe(true);
  });
  it('sucht nie hinter dem gesperrten Ausgang und berechnet dorthin keine Wege', () => {
    const s = arena({ collected: have(6) }),
      N = s.level.nav,
      path = N.path.bind(N);
    let calls = 0,
      behind = 0;
    N.path = (...a) => {
      calls++;
      if (a[5] > 24.2) behind++;
      return path(...a);
    };
    try {
      s.player.place(-25, 0, -25, 0);
      setEnemy(s, 0, 20, 'CHASE', 0);
      s.enemy.lx = 0;
      s.enemy.lz = 23;
      s.enemy.sinceSeen = 9;
      idle(s, 60);
    } finally {
      N.path = path;
    }
    expect(behind).toBe(0);
    expect(calls).toBeLessThan(80);
  });
  it('gibt nach Sichtverlust auf: Jagd -> Suche -> Patrouille', () => {
    const s = arena({ collected: have(5) }),
      st = new Set<string>();
    s.player.place(-15, 0, 28, 0);
    setEnemy(s, 0, 0, 'CHASE', 0);
    s.enemy.lx = 10;
    s.enemy.lz = -10;
    s.enemy.sinceSeen = 5;
    for (let i = 0; i < 60 * 60; i++) {
      idle(s, DT);
      st.add(s.enemy.state);
    }
    expect([...st]).toEqual(expect.arrayContaining(['CHASE', 'SEARCH', 'PATROL']));
    expect(s.state).toBe('playing');
  });
});

describe('Eskalation', () => {
  it('neun Stufen mit Ereignissen in jeder Stadt; der Ausgang gehoert nur zu Stufe 9', async () => {
    for (const l of LEVELS) {
      const def = await l.load();
      for (const seed of [1, 2, 3]) {
        const S = compose(def.night, rng(seed));
        expect(S).toHaveLength(9);
        for (const q of S) expect(q.length).toBeGreaterThan(0);
        expect(S.map((q) => q.some((f) => f.type === 'exit'))).toEqual([...Array(8).fill(false), true]);
        // Der Geist kann ab dem dritten Fund erscheinen, die Fluchtwege werden beim sechsten sichtbar
        expect(S[2].some((f) => f.type === 'phantom')).toBe(true);
        expect(S[5].some((f) => f.type === 'routes')).toBe(true);
      }
    }
  });
  it('Jagdtempo und Sicht nehmen ab Stufe 3 stetig zu', () => {
    for (let i = 4; i <= 9; i++) {
      expect(STAGES[i].chase).toBeGreaterThan(STAGES[i - 1].chase);
      expect(STAGES[i].sight).toBeGreaterThan(STAGES[i - 1].sight);
      expect(STAGES[i].react).toBeLessThan(STAGES[i - 1].react);
    }
  });
});
