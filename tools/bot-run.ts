// Kompletter Durchlauf eines Levels durch den Testspieler: npx tsx tools/bot-run.ts <level> [versuche] [difficulty]
import { buildLevel } from '../src/levels/types';
import { LEVELS } from '../src/levels/index';
import { GameSession } from '../src/gameplay/session';
import { Bot } from '../src/gameplay/bot';
import type { Difficulty } from '../src/gameplay/difficulty';
const n = Number(process.argv[2]),
  tries = Number(process.argv[3] ?? 3),
  diff = (process.argv[4] ?? 'normal') as Difficulty;
const def = await LEVELS[n - 1].load(),
  L = buildLevel(def);
for (let k = 0; k < tries; k++) {
  const s = new GameSession(L, { difficulty: diff, seed: 100 + k * 7 });
  const bot = new Bot(s),
    ev: string[] = [],
    st: Record<string, number> = {};
  let near = 1e9;
  s.bus.on('collect', (e) => ev.push(`P${e.n}@${s.time.toFixed(0)}`));
  s.bus.on('enemy', (e) => {
    if (e.e === 'chase') ev.push('chase' + s.time.toFixed(0));
  });
  s.bus.on('look', () => ev.push('look'));
  s.bus.on('stun', () => ev.push('STUN'));
  s.bus.on('capture', (e) => ev.push('CAPTURE:' + e.kind + s.time.toFixed(0)));
  const t0 = performance.now();
  let lastT = 0,
    lx = 0,
    lz = 0;
  while (s.time < 1500 && s.state !== 'gameover' && s.state !== 'complete') {
    s.tick(1 / 60, bot.step());
    st[s.enemy.state] = (st[s.enemy.state] ?? 0) + 1 / 60;
    if (s.enemy.visible) near = Math.min(near, s.enemy.dist(s.player));
    // Echter Stillstand: 20 s ohne 0,3 m Bewegung, ausserhalb eines Schranks
    if (s.hidden >= 0 || Math.hypot(s.player.x - lx, s.player.z - lz) > 0.3) {
      lastT = s.time;
      lx = s.player.x;
      lz = s.player.z;
    } else if (s.time - lastT > 20) {
      ev.push(`HAENGT@${s.player.x.toFixed(1)},${s.player.y.toFixed(1)},${s.player.z.toFixed(1)} ziel ${s.active}`);
      break;
    }
  }
  console.log(
    `#${k} ${s.state} t=${s.time.toFixed(0)}s ${s.collected.size}/9 bat=${s.light.energy.toFixed(0)} cpu=${(performance.now() - t0).toFixed(0)}ms near=${near.toFixed(1)}`,
    ev.join(' '),
  );
  console.log(
    '   ',
    Object.entries(st)
      .map(([a, v]) => `${a}:${v.toFixed(0)}`)
      .join(' '),
  );
  s.dispose();
}
