/**
 * Begegnungen, die wirklich beim Spieler ankommen: npx tsx tools/encounters.ts <staedte> <laeufe> [easy|normal|hard] [ausgabe.json]
 * Gezaehlt wird geeignete Spielzeit (keine Gefahr, kein anderes Ereignis, nicht in einer Wohnung).
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { buildLevel } from '../src/levels/types';
import { entry } from '../src/levels/index';
import { Bot } from '../src/gameplay/bot';
import { GameSession } from '../src/gameplay/session';
import type { Difficulty } from '../src/gameplay/difficulty';
const nums = process.argv[2].split(',').map(Number),
  runs = Number(process.argv[3] ?? 6),
  diff = (process.argv[4] ?? 'normal') as Difficulty,
  file = process.argv[5],
  out: Record<string, unknown> = file && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {},
  med = (a: number[]): number => [...a].sort((x, y) => x - y)[a.length >> 1] ?? NaN;
for (const n of nums) {
  const L = buildLevel(await entry(n)!.load()),
    S: Record<string, number> = {},
    first: number[] = [],
    types = new Set<string>(),
    lines = new Set<string>();
  let calm = 0,
    chase = 0,
    ok = 0,
    time = 0;
  for (let r = 0; r < runs; r++) {
    const s = new GameSession(L, { seed: 500 + r * 53, difficulty: diff }),
      bot = new Bot(s);
    s.bus.on('talk', (e) => {
      if (e.open?.who !== 'ask') return;
      lines.add(e.open.line);
      const t = s.civ.list.find((c) => c.id === e.open!.id)?.persona?.type;
      if (t) types.add(t);
    });
    let last = 0,
      x = 0,
      z = 0;
    while (s.time < 1200 && s.state !== 'gameover' && s.state !== 'complete') {
      s.tick(1 / 60, bot.step());
      if (s.danger) chase += 1 / 60;
      if (s.hidden >= 0 || Math.hypot(s.player.x - x, s.player.z - z) > 0.3) [last, x, z] = [s.time, s.player.x, s.player.z];
      else if (s.time - last > 60) {
        console.log(
          `   haengt ${s.player.x.toFixed(1)}, ${s.player.y.toFixed(1)}, ${s.player.z.toFixed(1)} Stufe ${s.stage} Startwert ${500 + r * 53}`,
        );
        break;
      }
    }
    if (s.state === 'complete') ok++;
    time += s.time;
    const F = s.folk.stats;
    calm += F.calm;
    if (F.first >= 0) first.push(F.first);
    for (const [k, v] of Object.entries(F)) if (k !== 'first' && k !== 'calm') S[k] = (S[k] ?? 0) + v;
    for (const [k, v] of Object.entries(s.bureau.tally))
      if (['reports', 'freed', 'failed'].includes(k)) S['staat_' + k] = (S['staat_' + k] ?? 0) + v;
    s.dispose();
  }
  const per5 = (S.active / calm) * 300;
  console.log(
    `${String(n).padStart(2)} ${L.def.city.de.padEnd(12)} ${ok}/${runs} | erste ${med(first).toFixed(0)} s | je 5 min ${per5.toFixed(1)} (alle ${(calm / S.active).toFixed(0)} s) | Fragen ${S.asked} Nachfragen ${S.questions} Hinweise ${S.tips} gescheitert ${S.failed} | ruhig ${(calm / runs).toFixed(0)} s, Gefahr ${(chase / runs).toFixed(0)} s | Bein ${S.trips} Griff ${S.grabs} gekontert ${S.countered} ausgewichen ${S.dodged} gestuerzt ${S.fallen} Wege ${S.blocks} Zuruf ${S.haste} gezeigt ${S.pointed} Helfer ${S.allies} | Stimmung ${S.moods} | Typen ${types.size} Situationen ${lines.size}`,
  );
  out[n] = {
    stadt: L.def.city.de,
    laeufe: runs,
    geschafft: ok,
    erste: med(first),
    je5min: +per5.toFixed(2),
    ruhig: Math.round(calm / runs),
    gefahr: Math.round(chase / runs),
    dauer: Math.round(time / runs),
    typen: types.size,
    situationen: lines.size,
    ...S,
  };
}
if (file) writeFileSync(file, JSON.stringify(out, null, 1));
