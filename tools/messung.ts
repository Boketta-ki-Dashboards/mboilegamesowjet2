/**
 * Vorher/Nachher-Messung ohne Grafik: Wege, Entscheidungen, Zeiten des Testspielers und die Kette der Begegnungen.
 *   npx tsx tools/messung.ts <staedte> <laeufe> [easy|normal|hard] [ausgabe.json]
 * STIL=schleichen|rennen aendert nur die Gangart und die Lampe bei denselben Startwerten; ohne Angabe spielt der Testspieler normal.
 * Laeuft auch mit aelteren Staenden (in einem git worktree), deshalb werden neue Felder nur benutzt, wenn es sie gibt.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { buildLevel } from '../src/levels/types';
import { entry } from '../src/levels/index';
import { Bot, reachDevice } from '../src/gameplay/bot';
import { GameSession, type InputFrame, NO_INPUT } from '../src/gameplay/session';
import type { Difficulty } from '../src/gameplay/difficulty';

const nums = process.argv[2].split(',').flatMap((q) => {
    const [a, b] = q.split('-').map(Number);
    return b ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a];
  }),
  runs = Number(process.argv[3] ?? 6),
  diff = (process.argv[4] ?? 'normal') as Difficulty,
  file = process.argv[5],
  med = (a: number[]): number => [...a].sort((x, y) => x - y)[a.length >> 1] ?? 0,
  out: Record<string, unknown> = file && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
const STIL = process.env.STIL ?? '';
/** Geduckt und ohne Lampe, bis er gejagt wird, oder immer rennend mit Lampe */
function gait(s: GameSession, q: InputFrame, m: { t: number }): InputFrame {
  if (!STIL) return q;
  const E = s.enemy,
    hunt = s.exitOpen || (E.visible && (E.state === 'CHASE' || E.state === 'ALERT')),
    lamp = STIL === 'rennen';
  // Wer schleicht und entdeckt wird, wehrt sich wie sonst auch: Lampe an, rennen
  if (lamp) q.sprint = !!q.mz;
  else if (hunt) return q;
  else [q.sprint, q.crouch] = [false, !!q.mz];
  q.light = s.light.on !== lamp && s.light.cooldown <= 0 && s.time - m.t > 1;
  if (q.light) m.t = s.time;
  return q;
}
for (const n of nums) {
  const L = buildLevel(await entry(n)!.load()),
    N = L.nav,
    b = L.b,
    len = (a: { x: number; y: number; z: number }, q: { x: number; y: number; z: number }): number => {
      const w = N.path(a.x, a.y, a.z, q.x, q.y, q.z, 400000);
      if (!w) return NaN;
      let m = 0;
      for (let i = 1; i < w.length; i++) m += Math.hypot(w[i].x - w[i - 1].x, w[i].y - w[i - 1].y, w[i].z - w[i - 1].z);
      return m;
    };
  /** Kuerzester Weg ueber alle noetigen Handlungen bis zum Ausgang, je Startwert */
  const mission = (seed: number): { m: number; steps: number[] } | null => {
    const s = new GameSession(L, { quiet: true, seed });
    if (!s.goal) return null;
    for (const E of s.foes) E.grace = 1e9;
    const steps: number[] = [];
    let at = { x: s.player.x, y: s.player.y, z: s.player.z };
    for (let k = 0; k < 40 && s.stage < 9; k++) {
      const q = s.goal.next() as { device?: number; x: number; y: number; z: number } | null,
        d = q && q.device !== undefined ? b.devices[q.device] : null,
        i = d ? reachDevice(L, d) : -1,
        to = d ? (i >= 0 ? { x: N.x[i], y: N.y[i], z: N.z[i] } : null) : q ? { x: q.x, y: q.y, z: q.z } : null;
      if (!to) {
        for (let t = 0; t < 60; t++) s.tick(1 / 60, NO_INPUT);
        continue;
      }
      const w = len(at, to);
      if (!Number.isFinite(w)) return null;
      steps.push(Math.round(w));
      at = to;
      s.player.place(to.x, to.y, to.z, 0);
      const was = `${s.goal.phase}|${s.goal.count[0]}|${JSON.stringify(s.goal.save?.() ?? '')}`;
      for (let t = 0; t < 1500 && `${s.goal.phase}|${s.goal.count[0]}|${JSON.stringify(s.goal.save?.() ?? '')}` === was; t++) {
        if (d && t % 30 === 0) s.rule.use(d);
        s.tick(1 / 60, NO_INPUT);
      }
      s.player.place(to.x, to.y, to.z, 0);
      s.tick(1 / 60, NO_INPUT);
    }
    const e = s.stage >= 9 ? len(at, b.exit) : NaN;
    steps.push(Math.round(e));
    s.dispose();
    return { m: steps.reduce((a, q) => a + q, 0), steps };
  };
  const M = [1, 2, 3, 4, 5].map(mission).filter((q) => !!q && Number.isFinite(q.m)) as { m: number; steps: number[] }[];
  const T: number[] = [],
    G: Record<string, number> = {},
    add = (k: string, v = 1): void => void (G[k] = (G[k] ?? 0) + v);
  let ok = 0;
  for (let r = 0; r < runs; r++) {
    const s = new GameSession(L, { seed: 100 + r * 37, difficulty: diff }),
      bot = new Bot(s);
    s.bus.on(
      'state',
      (e) => ['control', 'passed', 'failed', 'grab', 'free', 'report', 'block', 'arrest'].includes(e.k) && add('staat_' + e.k),
    );
    s.bus.on('enemy', (e) => void (e.e === 'chase' && add('jagden')));
    s.bus.on('talk', (e) => {
      if (e.open) add('gespraech_' + e.open.who);
      else add('ende_' + e.how);
    });
    const lamp = { t: -9 };
    let still = 0,
      lx = 0,
      lz = 0;
    while (s.time < 1500 && s.state !== 'gameover' && s.state !== 'complete') {
      s.tick(1 / 60, gait(s, bot.step(), lamp));
      if (s.hidden >= 0 || Math.hypot(s.player.x - lx, s.player.z - lz) > 0.3) [still, lx, lz] = [s.time, s.player.x, s.player.z];
      else if (s.time - still > 60) {
        add('haengt');
        console.log(`   haengt: ${100 + r * 37} bei ${lx.toFixed(1)}, ${s.player.y.toFixed(1)}, ${lz.toFixed(1)} Stufe ${s.stage}`);
        break;
      }
    }
    if (s.state === 'complete') {
      ok++;
      T.push(Math.round(s.time));
    }
    add('zeit', s.time);
    add('fehlerstufen', (s.bureau as { errors?: number }).errors ?? 0);
    add('verdacht_hoechststufe', (s.bureau as unknown as { susp?: { peak?: number } }).susp?.peak ?? 0);
    const c = (s.bureau as unknown as { chain?: Record<string, number> }).chain;
    for (const [k, v] of Object.entries(c ?? {})) add('kette_' + k, v);
    s.dispose();
  }
  const avg = Object.fromEntries(Object.entries(G).map(([k, v]) => [k, Math.round((v / runs) * 100) / 100]));
  out[n] = {
    stadt: L.def.city.de,
    netz: N.size,
    flaeche: Math.round(N.size * N.cell * N.cell),
    geraete: b.devices.length,
    spinde: b.lockers.length,
    weg: M.length
      ? { mittel: Math.round(M.reduce((a, q) => a + q.m, 0) / M.length), stationen: M[0].steps.length, beispiel: M[0].steps }
      : null,
    schwierigkeit: diff,
    laeufe: runs,
    geschafft: ok,
    zeitMitte: med(T),
    je_lauf: avg,
  };
  console.log(n, JSON.stringify(out[n]));
}
if (file) writeFileSync(file, JSON.stringify(out, null, 1) + '\n');
