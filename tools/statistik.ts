/**
 * Spielverlaufspruefung (Auftrag 0.16, Abschnitt 23): zwanzig Laeufe je Karte ohne Grafik, mit festen Startwerten und drei
 * Spielweisen. Gezaehlt wird, was beim Spieler wirklich ankommt.
 *   npx tsx tools/statistik.ts <staedte> <laeufe> <ausgabe.json> [easy|normal|hard]
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { Bot } from '../src/gameplay/bot';
import type { Difficulty } from '../src/gameplay/difficulty';
import { GameSession, type InputFrame } from '../src/gameplay/session';
import { Stroll } from '../src/gameplay/stroll';
import { entry } from '../src/levels/index';
import { buildLevel } from '../src/levels/types';

const nums = process.argv[2].split(',').map(Number),
  runs = Number(process.argv[3] ?? 20),
  file = process.argv[4],
  diff = (process.argv[5] ?? 'normal') as Difficulty,
  DT = 1 / 60,
  med = (a: number[]): number => (a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : -1),
  sum = (a: number[]): number => a.reduce((x, y) => x + y, 0);
for (const n of nums) {
  const L = buildLevel(await entry(n)!.load()),
    C: Record<string, number> = {},
    add = (k: string, v = 1): void => void (C[k] = (C[k] ?? 0) + v),
    first: number[] = [],
    times: number[] = [],
    won: number[] = [],
    hunts: number[] = [],
    ghosts = new Map<string, number>(),
    dread = new Set<string>(),
    life = new Set<string>(),
    ends = new Map<string, number>(),
    stuck = new Set<string>();
  // Sind alle Ziele zu Fuss erreichbar? Einmal je Karte, unabhaengig vom Zufall
  const N = L.nav,
    b = L.b,
    reach = (x: number, y: number, z: number): boolean => {
      const k = N.nearest(x, y, z, 1.6);
      return k >= 0 && !!N.path(b.spawn.x, b.spawn.y, b.spawn.z, N.x[k], N.y[k], N.z[k], 400000);
    },
    lost = [
      ...b.posters.filter((q) => !reach(q.x + Math.sin(q.yaw) * 0.9, q.y - 1.4, q.z + Math.cos(q.yaw) * 0.9)).map((q) => 'Plakat ' + q.n),
      ...b.devices.filter((q) => n > 10 && !reach(q.at.x, q.at.y, q.at.z)).map((q) => 'Geraet ' + (q.name || q.kind)),
    ];
  for (let r = 0; r < runs; r++) {
    // Zwoelf von zwanzig zielstrebig mit Lampe, drei ohne jede Blendung, fuenf spazieren vier Minuten
    const style = r % 4 === 3 ? 'geht' : r % 7 === 5 ? 'ohneLampe' : 'ziel',
      seed = 1600 + r * 71,
      s = new GameSession(L, { seed, difficulty: diff }),
      bot = new Bot(s),
      walk = new Stroll(s, seed),
      step = (): InputFrame => (style === 'geht' ? walk.step() : bot.step()),
      cap = style === 'geht' ? 240 : 1200;
    if (style === 'ohneLampe') bot.fight = false;
    let hunt = 0,
      check = false,
      both = 0,
      was = '',
      x = 0,
      z = 0,
      at = 0;
    const search = s.homes.done.size;
    s.bus.on('beam', (e) => add('strahl_' + e.k));
    s.bus.on('ghost', (e) => (e as { e?: string }).e === 'hit' && add('jumpscares'));
    while (s.time < cap && s.state !== 'gameover' && s.state !== 'complete') {
      s.tick(DT, step());
      const E = s.enemy;
      add('zeit', DT);
      if (E.state !== was) {
        if (E.state === 'STUNNED' && was !== 'CAPTURE') add('geblendet');
        was = E.state;
      }
      const H = s.foes.some(
        (q) => q.state === 'CHASE' || q.state === 'STUNNED' || (q.hot > 14 && (q.state === 'FOLLOW' || q.state === 'SEARCH')),
      );
      if (H) hunt += DT;
      else if (hunt > 0) {
        if (hunt > 1.5) hunts.push(hunt);
        hunt = 0;
      }
      const c = s.foes.some((q) => !!q.checking);
      if (c && !check) add('schrankkontrollen');
      check = c;
      // Unfair: zwei Zugriffe zur selben Zeit
      const G = s.ghosting ? 1 : 0,
        B = s.bureau.grab ? 1 : 0,
        X = s.folk.clash?.st === 'wind' ? 1 : 0,
        M = s.foes.some((q) => q.state === 'CHASE' && q.dist(s.player) < 4) ? 1 : 0;
      if (G + B + X > 1 || (G && M)) both += DT;
      if (s.hidden >= 0 || Math.hypot(s.player.x - x, s.player.z - z) > 0.3) [at, x, z] = [s.time, s.player.x, s.player.z];
      else if (s.time - at > 75 && style !== 'geht') {
        stuck.add(`${x.toFixed(0)}/${z.toFixed(0)}`);
        add('haengt');
        break;
      }
    }
    if (hunt > 1.5) hunts.push(hunt);
    if (both > 0.05) add('unfair');
    times.push(s.time);
    if (style !== 'geht') {
      add('versuche');
      if (s.state === 'complete') {
        add('geschafft');
        won.push(s.time);
      } else ends.set(`Stufe ${s.stage}`, (ends.get(`Stufe ${s.stage}`) ?? 0) + 1);
    }
    const F = s.folk.stats,
      Q = s.bureau.chain;
    if (F.first >= 0) first.push(F.first);
    for (const k of [
      'active',
      'asked',
      'questions',
      'tips',
      'failed',
      'calm',
      'trips',
      'countered',
      'dodged',
      'fallen',
      'grabs',
      'blocks',
      'haste',
      'pointed',
      'allies',
      'moods',
    ] as const)
      add(k, F[k]);
    for (const [k, v] of Object.entries(Q)) if (typeof v === 'number') add('kette_' + k, v);
    for (const g of s.spirits.log) {
      ghosts.set(g.k, (ghosts.get(g.k) ?? 0) + 1);
      add('geister');
      if (g.seen) add('geisterGesehen');
    }
    for (const [k, v] of s.dread.count) {
      dread.add(k);
      add('horror', v);
    }
    for (const k of s.everyday.shown) {
      life.add(k);
      add('alltag');
    }
    for (const [k, v] of Object.entries(s.rounds.count)) add('streife_' + k, v);
    add('durchsucht', s.homes.done.size - search);
    s.dispose();
  }
  const out: Record<string, unknown> = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  for (const k of Object.keys(C)) C[k] = Math.round(C[k] * 10) / 10;
  out[n] = {
    stadt: L.def.city.de,
    laeufe: runs,
    spielzeit: Math.round(sum(times) / runs),
    dauerGeschafft: Math.round(med(won)),
    erstes: Math.round(med(first)),
    ohneGespraech: runs - first.length,
    jagden: hunts.length,
    jagdDauer: Math.round(med(hunts) * 10) / 10,
    jagdLaengste: Math.round(Math.max(0, ...hunts)),
    geisterArten: Object.fromEntries(ghosts),
    horrorArten: dread.size,
    alltagArten: [...life],
    ende: Object.fromEntries(ends),
    unerreichbar: lost,
    haenger: [...stuck],
    ...C,
  };
  writeFileSync(file, JSON.stringify(out, null, 1));
  console.log(
    n,
    L.def.city.de,
    `${C.geschafft ?? 0}/${C.versuche}`,
    'je 5 min',
    ((C.active / C.calm) * 300).toFixed(1),
    'Geister alle',
    ((C.zeit ?? 0) / (C.geister || 1)).toFixed(0),
    's',
  );
}
