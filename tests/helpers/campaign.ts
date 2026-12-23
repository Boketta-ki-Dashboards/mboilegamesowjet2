import { describe, expect, it } from 'vitest';
import { LEVELS } from '../../src/levels';
import { buildLevel } from '../../src/levels/types';
import { Bot } from '../../src/gameplay/bot';
import { GameSession } from '../../src/gameplay/session';
import { exitUnlocked } from '../../src/gameplay/progress';
import { DT } from './run';

/** Vollstaendige Durchlaeufe mit echten Eingaben; auf mehrere Testdateien verteilt, damit sie parallel laufen. */
export function campaign(nums: number[]): void {
  describe.each(nums)('Kapitel %i durchspielen', (n) => {
    const run = (L: ReturnType<typeof buildLevel>, seed: number, enemy: boolean): GameSession => {
      const s = new GameSession(L, { difficulty: 'easy', seed }),
        bot = new Bot(s),
        order: number[] = [];
      s.bus.on('collect', (e) => {
        order.push(e.n);
        // Gruppenregel gilt in jedem Schritt des echten Durchlaufs
        expect(Math.ceil(e.n / 3)).toBe(Math.ceil(order.length / 3));
      });
      if (!enemy) s.enemy.setStage = () => undefined;
      while (s.time < 1500 && s.state !== 'gameover' && s.state !== 'complete') s.tick(DT, bot.step());
      if (s.state === 'complete') expect(exitUnlocked(n, s.collected)).toBe(true);
      return s;
    };
    it('Weg: alle neun Plakate und der Ausgang sind zu Fuss erreichbar', async () => {
      const s = run(buildLevel(await LEVELS[n - 1].load()), 1, false);
      expect([s.state, s.collected.size]).toEqual(['complete', 9]);
    });
    it('mit Verfolger auf Leicht: mindestens einer von vier Durchlaeufen gelingt', async () => {
      const L = buildLevel(await LEVELS[n - 1].load());
      const ok = [100, 107, 114, 121].some((seed) => run(L, seed, true).state === 'complete');
      expect(ok).toBe(true);
    });
  });
}
