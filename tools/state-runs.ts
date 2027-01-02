// Wie oft begegnet man dem Staat? npx tsx tools/state-runs.ts <stadt,stadt> <versuche> <schwierigkeit> [ab-startwert]
import { buildLevel } from '../src/levels/types';
import { entry } from '../src/levels/index';
import { GameSession } from '../src/gameplay/session';
import { Bot } from '../src/gameplay/bot';
import type { Difficulty } from '../src/gameplay/difficulty';
const tries = Number(process.argv[3] ?? 6),
  diff = (process.argv[4] ?? 'normal') as Difficulty,
  s0 = Number(process.argv[5] ?? 100);
for (const n of process.argv[2].split(',').map(Number)) {
  const L = buildLevel(await entry(n)!.load()),
    K: Record<string, number> = {},
    end: string[] = [];
  let t = 0,
    ok = 0,
    peak = 0,
    lv = 0;
  for (let k = 0; k < tries; k++) {
    const s = new GameSession(L, { difficulty: diff, seed: s0 + k * 7 }),
      bot = new Bot(s);
    // Unachtsamer Spieler: WIT=0.2 HANDS=2.5
    bot.wit = Number(process.env.WIT ?? bot.wit);
    bot.hands = Number(process.env.HANDS ?? bot.hands);
    let by = '';
    s.bus.on('state', (e) => {
      K[e.k] = (K[e.k] ?? 0) + 1;
      if (e.k === 'arrest') by = 'festgenommen';
    });
    s.bus.on('capture', () => (by ||= 'gefasst'));
    let still = 0,
      lx = 0,
      lz = 0;
    while (s.time < 1500 && s.state !== 'gameover' && s.state !== 'complete') {
      s.tick(1 / 60, bot.step());
      if (s.hidden >= 0 || s.bureau.pinned || Math.hypot(s.player.x - lx, s.player.z - lz) > 0.3) {
        still = s.time;
        lx = s.player.x;
        lz = s.player.z;
      } else if (s.time - still > 30) {
        by = `HAENGT ${lx.toFixed(1)},${s.player.y.toFixed(1)},${lz.toFixed(1)} ${s.bureau.agents.map((a) => a.st)} ${s.talk?.who ?? ''}`;
        break;
      }
    }
    if (s.state === 'complete') ok++;
    else end.push(`#${s0 + k * 7} ${by || 'Zeit'} ${s.collected.size}/9`);
    t += s.time;
    peak += s.bureau.tally.peak;
    lv += s.bureau.susp.max;
    s.dispose();
  }
  const o = Object.entries(K)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${k} ${(v / tries).toFixed(1)}`);
  console.log(
    `${n} ${L.def.city.de} ${diff}: ${ok}/${tries}, ${(t / tries).toFixed(0)} s, Stufe ${(peak / tries).toFixed(1)} (${(lv / tries).toFixed(0)}) | ${o.join(', ')}${end.length ? ' | ' + end.join('; ') : ''}`,
  );
}
