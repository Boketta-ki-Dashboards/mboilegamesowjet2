import { describe, expect, it } from 'vitest';
import { GameSession, NO_INPUT } from '../../src/gameplay/session';
import { buildLevel } from '../../src/levels/types';
import { entry } from '../../src/levels';
import { DT } from '../helpers/run';

describe('Vorfuehrung der Stadtregel', () => {
  it.each(Array.from({ length: 10 }, (_, i) => i))('Stadt %i: laeuft in den ersten 45 Sekunden sichtbar ab', async (i) => {
    const L = buildLevel(await entry(i + 1)!.load());
    for (const seed of [1, 2]) {
      const s = new GameSession(L, { seed }),
        E = s.enemy,
        D = s.demo!;
      let start = 0,
        end = 0,
        foeSeen = 0,
        civSeen = 0,
        worst = 0,
        near = 99,
        x = E.x,
        z = E.z,
        was = E.state;
      for (let n = 0; n < 60 * 58 && !end; n++) {
        s.tick(DT, NO_INPUT);
        const p = s.player;
        if (D.active && !start) start = s.time;
        if (D.done && !end) end = s.time;
        if (E.state === 'SHOW') {
          if (was === 'SHOW') worst = Math.max(worst, Math.hypot(E.x - x, E.z - z));
          if (L.b.col.los(p.x, p.eye, p.z, E.x, E.y + 1.5, E.z)) foeSeen += DT;
          near = Math.min(near, E.dist(p));
        }
        was = E.state;
        x = E.x;
        z = E.z;
        if (s.civ.list.some((c) => c.role === 'actor' && L.b.col.los(p.x, p.eye, p.z, c.x, c.y + 1.4, c.z))) civSeen += DT;
        expect(s.state).toBe('playing');
      }
      const log = D.log.join(' ');
      expect(start, log).toBeGreaterThan(0);
      expect(end, log).toBeLessThan(47);
      expect(log).toContain('ende');
      expect(log).toContain('beamter:');
      // Er geht wirklich; kein Sprung und kein Auftauchen neben dem Spieler
      expect(worst).toBeLessThan(0.2);
      expect(near).toBeGreaterThan(5);
      // Vom Start aus ist genug davon zu sehen (Wladiwostok: er ist eine Ebene tiefer, das hoert man)
      if (i !== 8) expect(foeSeen, 'Beamter sichtbar').toBeGreaterThan(3);
      expect(civSeen, 'Bewohner sichtbar').toBeGreaterThan(3);
      // Danach geht er zu Fuss davon und bleibt harmlos
      for (let n = 0; n < 60 * 12; n++) s.tick(DT, NO_INPUT);
      expect(['SHOW', 'DORMANT']).toContain(E.state);
    }
  });
  it('mit dem ersten Fund beginnt der Ernst ohne zweiten Beamten', async () => {
    const L = buildLevel(await entry(1)!.load()),
      s = new GameSession(L, { seed: 3 });
    for (let n = 0; n < 60 * 10; n++) s.tick(DT, NO_INPUT);
    expect(s.enemy.state).toBe('SHOW');
    const x = s.enemy.x;
    s.stage = 1;
    s.demo!.end();
    s.enemy.setStage(1, s.enemy.p);
    s.tick(DT, NO_INPUT);
    expect(s.enemy.state).toBe('DISTANT_OBSERVE');
    expect(Math.abs(s.enemy.x - x)).toBeLessThan(0.5);
    expect(s.civ.list.every((c) => c.role !== 'actor')).toBe(true);
  });
});
