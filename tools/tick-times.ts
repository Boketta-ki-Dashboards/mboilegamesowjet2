// Rechenzeit der Simulation je Schritt: Mittel, 99 % und die schlimmsten Schritte samt Zustand der Miliz.
//   npx tsx tools/tick-times.ts <stadt,stadt> [sekunden] [startwert]
import { buildLevel } from '../src/levels/types';
import { entry } from '../src/levels/index';
import { Bot } from '../src/gameplay/bot';
import { GameSession } from '../src/gameplay/session';

const [list = '1,10,13', sec = '150', seed = '137'] = process.argv.slice(2);
for (const n of list.split(',').map(Number)) {
  const L = buildLevel(await entry(n)!.load()),
    s = new GameSession(L, { seed: Number(seed), difficulty: 'normal' }),
    bot = new Bot(s),
    T: number[] = [],
    W: [number, string][] = [];
  while (s.time < Number(sec) && s.state === 'playing') {
    const f = bot.step(),
      t = performance.now();
    s.tick(1 / 60, f);
    const d = performance.now() - t;
    // Die ersten Sekunden uebersetzt node noch
    if (s.time > 8) {
      T.push(d);
      W.push([d, `${s.time.toFixed(1)} s ${s.enemy.state}`]);
    }
  }
  T.sort((a, b) => a - b);
  W.sort((a, b) => b[0] - a[0]);
  const q = (p: number): string => T[Math.min(T.length - 1, Math.floor(T.length * p))].toFixed(2);
  console.log(
    `${n} ${L.def.city.de}: ${T.length} Schritte, Mittel ${(T.reduce((a, b) => a + b, 0) / T.length).toFixed(3)} ms, 99 % ${q(0.99)}, 99,9 % ${q(0.999)}, Spitze ${q(1)} | ${W.slice(
      0,
      5,
    )
      .map(([d, w]) => `${d.toFixed(1)} (${w})`)
      .join(', ')}`,
  );
  s.dispose();
}
process.exit(0);
