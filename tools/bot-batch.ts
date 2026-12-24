// Viele Laeufe des Testspielers mit Auswertung: npx tsx tools/bot-batch.ts <stadt> <versuche> <schwierigkeit> [ab-startwert]
import { buildLevel } from '../src/levels/types';
import { LEVELS } from '../src/levels/index';
import { GameSession } from '../src/gameplay/session';
import { Bot } from '../src/gameplay/bot';
import type { Difficulty } from '../src/gameplay/difficulty';
const n = Number(process.argv[2]),
  tries = Number(process.argv[3] ?? 6),
  diff = (process.argv[4] ?? 'normal') as Difficulty,
  s0 = Number(process.argv[5] ?? 100),
  L = buildLevel(await LEVELS[n - 1].load());
let ok = 0,
  hung = 0;
const sum = { t: 0, chase: 0, ghost: 0, hit: 0, sight: 0, talk: 0, wit: 0, told: 0, rule: 0, escapes: 0 },
  why: string[] = [];
for (let k = 0; k < tries; k++) {
  const seed = s0 + k * 7,
    s = new GameSession(L, { difficulty: diff, seed }),
    bot = new Bot(s);
  let first = 0,
    lastT = 0,
    lx = 0,
    lz = 0,
    how = '';
  s.bus.on('enemy', (e) => {
    if (e.e === 'chase') sum.chase++;
    if (e.e === 'told') sum.told++;
  });
  s.bus.on('look', () => (first ||= s.time));
  s.bus.on('ghost', (e) => {
    if (e.e === 'notice') sum.ghost++;
    if (e.e === 'hit') sum.hit++;
  });
  s.bus.on('talk', (e) => e.how === 'open' && sum.talk++);
  s.bus.on('witness', () => sum.wit++);
  s.bus.on('rule', (e) => e.k !== 'print' && sum.rule++);
  s.bus.on('capture', (e) => (how = `${e.kind}@${s.collected.size}/9 t${s.time.toFixed(0)}`));
  while (s.time < 1500 && s.state !== 'gameover' && s.state !== 'complete') {
    s.tick(1 / 60, bot.step());
    if (s.hidden >= 0 || Math.hypot(s.player.x - lx, s.player.z - lz) > 0.3) {
      lastT = s.time;
      lx = s.player.x;
      lz = s.player.z;
    } else if (s.time - lastT > 25) {
      how = `HAENGT ${s.player.x.toFixed(1)},${s.player.y.toFixed(1)},${s.player.z.toFixed(1)} bei ${s.collected.size}/9`;
      hung++;
      break;
    }
  }
  if (s.state === 'complete') ok++;
  else why.push(`#${seed} ${how || 'Zeit'}`);
  sum.t += s.time;
  sum.sight += first;
  sum.escapes += s.tally.escapes;
  s.dispose();
}
const m = (v: number): string => (v / tries).toFixed(1);
console.log(
  `${n} ${L.def.city.de} ${diff}: ${ok}/${tries} geschafft${hung ? `, ${hung} HAENGT` : ''} | Zeit ${m(sum.t)} s, erste Sichtung ${m(sum.sight)} s, Jagden ${m(sum.chase)}, knapp entkommen ${m(sum.escapes)}, Hinweise ${m(sum.told)}, Zeugen ${m(sum.wit)}, Gespraeche ${m(sum.talk)}, Geist bemerkt ${m(sum.ghost)} / Treffer ${m(sum.hit)}, Regelereignisse ${m(sum.rule)}`,
);
if (why.length) console.log('   ', why.join(' | '));
