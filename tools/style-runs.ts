// Zwei Spielweisen im Vergleich, gleiche Stadt und gleiche Startwerte: npx tsx tools/style-runs.ts <stadt> [laeufe]
// riskant: Lampe an, immer rennen, gerade Wege. vorsichtig: gehen, Lampe aus, Lichtkegel abwarten, bei Gefahr rennen.
import { buildLevel } from '../src/levels/types';
import { LEVELS } from '../src/levels/index';
import { GameSession, type InputFrame } from '../src/gameplay/session';
import { Bot } from '../src/gameplay/bot';
import { Archive, Sweep } from '../src/gameplay/rules';

const n = Number(process.argv[2]),
  runs = Number(process.argv[3] ?? 6),
  L = buildLevel(await LEVELS[n - 1].load());
export type Style = 'riskant' | 'vorsichtig';
function shape(s: GameSession, f: InputFrame, style: Style, mem: { t: number }): InputFrame {
  const E = s.enemy,
    hunt = E.visible && (E.state === 'CHASE' || E.state === 'ALERT');
  if (style === 'riskant') {
    if (f.mz) f.sprint = true;
    if (!s.light.on && !f.light && s.light.cooldown <= 0 && s.time - mem.t > 1) {
      f.light = true;
      mem.t = s.time;
    }
    return f;
  }
  if (hunt || s.exitOpen) return f;
  f.sprint = false;
  f.light = false;
  if (s.light.on && s.time - mem.t > 1) {
    f.light = true;
    mem.t = s.time;
  }
  // Wandernde Lichter abwarten
  const R = s.rule instanceof Sweep ? s.rule : s.rule instanceof Archive ? s.rule.beamRule : null;
  if (R && f.mz) {
    const w = s.player.forward(),
      x = s.player.x + w[0] * 4,
      z = s.player.z + w[2] * 4;
    for (let i = 0; i < (s.night.beams?.length ?? 0); i++) {
      const q = R.beam(i),
        now = Math.hypot(q.x - s.player.x, q.z - s.player.z),
        next = Math.hypot(q.x - x, q.z - z);
      if (now > q.r && next < q.r + 2.5) f.mz = 0;
    }
  }
  return f;
}
for (const style of ['riskant', 'vorsichtig'] as Style[]) {
  const sum = { ok: 0, t: 0, chase: 0, wit: 0, veil: 0, near: 0, stun: 0, esc: 0 };
  let diary: string[] = [];
  for (let k = 0; k < runs; k++) {
    const s = new GameSession(L, { difficulty: 'normal', seed: 500 + k * 11 }),
      bot = new Bot(s),
      mem = { t: -9 },
      log: string[] = [],
      say = (m: string): void => void log.push(`${s.time.toFixed(0).padStart(4)} s  ${s.collected.size}/9  ${m}`);
    bot.sprint = style === 'riskant';
    s.bus.on('enemy', (e) => {
      if (e.e === 'chase') {
        sum.chase++;
        say(`Jagd beginnt (Hinweis: ${s.enemy.lead ?? 'Sicht'}), Abstand ${s.enemy.dist(s.player).toFixed(0)} m`);
      } else if (e.e === 'lost') say('Er verliert die Sicht und sucht');
      else if (e.e === 'told') say(`Er bekommt einen Hinweis (${s.enemy.lead})`);
      else if (e.e === 'stunned') say('Geblendet');
    });
    s.bus.on('rule', (e) => {
      if (e.k !== 'print' && e.k !== 'learn') say('Regel: ' + e.k);
    });
    s.bus.on('witness', () => {
      sum.wit++;
      say('Ein Zeuge bemerkt den Spieler');
    });
    s.bus.on('collect', (e) => say(`Plakat ${e.id.slice(-1)}`));
    s.bus.on('capture', (e) => say('Gefasst: ' + e.kind));
    s.bus.on('complete', () => say('Entkommen'));
    while (s.time < 1500 && s.state !== 'gameover' && s.state !== 'complete') {
      s.tick(1 / 60, shape(s, bot.step(), style, mem));
      if (s.sign?.good) sum.veil += 1 / 60;
      else if (s.sign) sum.near += 1 / 60;
    }
    if (s.state === 'complete') sum.ok++;
    sum.t += s.time;
    sum.stun += s.tally.stuns;
    sum.esc += s.tally.escapes;
    if (k === 0) diary = log;
    s.dispose();
  }
  const m = (v: number): string => (v / runs).toFixed(1);
  console.log(
    `${L.def.city.de}, ${style}: ${sum.ok}/${runs} entkommen, Zeit ${m(sum.t)} s, Jagden ${m(sum.chase)}, Zeugen ${m(sum.wit)}, durch die Regel geschuetzt ${m(sum.veil)} s, durch die Regel gefaehrdet ${m(sum.near)} s, Blendungen ${m(sum.stun)}, knapp entkommen ${m(sum.esc)}`,
  );
  if (process.argv.includes('--tagebuch')) console.log(diary.map((q) => '   ' + q).join('\n'));
}
