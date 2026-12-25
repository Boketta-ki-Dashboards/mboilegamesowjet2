/** Testspieler durch die Zusatznaechte: npx tsx tools/extra-runs.ts <kapitel> <laeufe> [easy|normal|hard] [ruhig]; FROM=<erster Lauf> teilt die Arbeit auf */
import { EXTRA } from '../src/levels';
import { buildLevel } from '../src/levels/types';
import { Bot } from '../src/gameplay/bot';
import { GameSession } from '../src/gameplay/session';
import type { Difficulty } from '../src/gameplay/difficulty';

const [n, runs, diff, quiet] = [
    Number(process.argv[2]),
    Number(process.argv[3] ?? 6),
    (process.argv[4] ?? 'normal') as Difficulty,
    !!process.argv[5],
  ],
  e = EXTRA.find((q) => q.num === n)!,
  L = buildLevel(await e.load());
const from = Number(process.env.FROM ?? 0);
let ok = 0;
for (let i = from; i < from + runs; i++) {
  const s = new GameSession(L, { seed: 100 + i * 37, difficulty: diff, quiet }),
    bot = new Bot(s),
    log: string[] = [];
  let chases = 0;
  s.bus.on('goal', (q) => log.push(`${q.phase}@${Math.round(s.time)}`));
  s.bus.on('enemy', (q) => void (q.e === 'chase' && chases++));
  bot.fight = !quiet;
  if (quiet) for (const E of s.foes) E.grace = 1e9;
  while (s.time < 1100 && s.state !== 'gameover' && s.state !== 'complete') s.tick(1 / 60, bot.step());
  if (s.state === 'complete') ok++;
  const p = s.player;
  console.log(
    `${100 + i * 37}: ${s.state === 'complete' ? 'entkommen' : s.state === 'gameover' ? 'gefasst' : 'HAENGT'} nach ${Math.round(s.time)} s, Stufe ${s.stage}, Jagden ${chases}, Blendungen ${s.stuns}, Schritte ${log.join(' ')}${s.state === 'complete' ? '' : ` bei ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)} · ${s.enemy.state}`}, Mischa ${s.friend.phase}`,
  );
}
console.log(`${e.city.de} ${diff}: ${ok} von ${runs}`);
