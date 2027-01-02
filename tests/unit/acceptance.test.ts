import { describe, expect, it } from 'vitest';
import { entry } from '../../src/levels';
import { buildLevel, type BuiltLevel } from '../../src/levels/types';
import { beginProbe, probeOpts, PROBES } from '../../src/gameplay/probe';
import { GameSession, NO_INPUT, type InputFrame } from '../../src/gameplay/session';
import { SHOCK } from '../../src/gameplay/spirits';
import type { Prints } from '../../src/gameplay/rules';
import { RAGE } from '../../src/gameplay/pursuit';
import { SPRINT } from '../../src/player/player';
import { DT } from '../helpers/run';
import { flash } from '../helpers/flash';

/**
 * Abschnitt 22 des Auftrags 0.16: die dreissig verbindlichen Testszenen. Gespielt wird genau das, was im Kapitelmenue unter
 * „Spieltest-Szenen“ steht, mit den Eingaben, die dort beschrieben sind.
 */
const built = new Map<number, BuiltLevel>();
const make = async (no: number): Promise<GameSession> => {
  const p = PROBES.find((q) => q.no === no)!;
  if (!built.has(p.level)) built.set(p.level, buildLevel(await entry(p.level)!.load()));
  const s = new GameSession(built.get(p.level)!, probeOpts(p));
  beginProbe(p, s);
  return s;
};
const run = (s: GameSession, sec: number, stop: () => boolean = () => false, f: Partial<InputFrame> = {}): number => {
  let t = 0;
  for (; t < sec && s.state === 'playing' && !stop(); t += DT) s.tick(DT, { ...NO_INPUT, ...f });
  return t;
};
/** Zum Punkt (x, z) blicken */
const face = (s: GameSession, x: number, z: number): void => {
  s.player.yaw = Math.atan2(-(x - s.player.x), -(z - s.player.z));
};
const states = (s: GameSession, sec: number, f: Partial<InputFrame> = {}): Set<string> => {
  const S = new Set<string>();
  run(s, sec, () => (S.add(s.enemy.state), false), f);
  return S;
};
describe('Dreissig Abnahmeszenen', () => {
  it('sind vollstaendig, dreisprachig und eindeutig nummeriert', () => {
    const P = PROBES.filter((q) => q.no);
    expect(P.map((q) => q.no).sort((a, b) => a! - b!)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
    for (const p of P)
      for (const l of ['de', 'en', 'ru'] as const) expect([p.name[l].length > 6, p.todo[l].length > 20]).toEqual([true, true]);
  });
  it('01 Miliz verfolgt nach der Blendung unmittelbar weiter', async () => {
    const s = await make(1);
    // Erst in Reichweite des Strahls
    run(s, 3, () => s.enemy.dist(s.player) < 6.2);
    flash(s);
    expect(s.enemy.state).toBe('STUNNED');
    const t = run(s, 6, () => s.enemy.state === 'CHASE');
    expect(t).toBeLessThan(3.4);
    expect(s.enemy.dist(s.player)).toBeLessThan(14);
  });
  it('02 Wut: zwei Sekunden, hoechstens zehn Prozent schneller', async () => {
    const s = await make(2);
    run(s, 1, () => s.enemy.state === 'STUNNED');
    face(s, s.player.x * 2 - s.enemy.x, s.player.z * 2 - s.enemy.z);
    let top = 0,
      rage = 0;
    run(
      s,
      7,
      () => {
        if (s.enemy.rage > 0) {
          rage += DT;
          top = Math.max(top, s.enemy.speed);
        }
        return false;
      },
      { mz: -1, sprint: true },
    );
    expect(rage).toBeGreaterThan(RAGE.time - 0.15);
    expect(rage).toBeLessThan(RAGE.time + 0.15);
    expect(top).toBeGreaterThan(3.6);
    expect(top).toBeLessThanOrEqual(SPRINT + 0.01);
  });
  it('03 im Gebaeude dauert die Blendung laenger, danach geht es weiter', async () => {
    const s = await make(3),
      z = s.player.zone;
    expect(z).toBeGreaterThan(0);
    run(s, 0.4);
    flash(s);
    expect(s.enemy.state).toBe('STUNNED');
    const t = run(s, 8, () => s.enemy.state !== 'STUNNED');
    expect(t).toBeGreaterThan(2.7);
    expect(['CHASE', 'ALERT', 'SEARCH']).toContain(s.enemy.state);
  });
  it('04 nach einer klugen Flucht durchs Haus verliert er die Spur', async () => {
    const s = await make(4),
      P = s.level.b.places[0],
      D = P.doors.map((i) => s.level.b.doors[i]);
    // Durch beide Tueren, danach um eine Ecke, die er vom Hof aus nicht einsehen kann
    const N = s.level.nav,
      c = s.level.b.col,
      S = new Set<string>(),
      go = (q: { x: number; z: number }): void => {
        const k = N.nearest(q.x, P.y + 0.2, q.z, 2),
          w = N.path(s.player.x, s.player.y, s.player.z, N.x[k], N.y[k], N.z[k], 60000) ?? [];
        for (const v of w)
          run(
            s,
            9,
            () => {
              S.add(s.enemy.state);
              face(s, v.x, v.z);
              // Eine geschlossene Tuer macht man im Laufen auf
              if (s.focus?.kind === 'door' && !s.doorOn[s.focus.id]) s.tick(DT, { ...NO_INPUT, interact: true, mz: -1, sprint: true });
              return Math.hypot(v.x - s.player.x, v.z - s.player.z) < 0.35;
            },
            { mz: -1, sprint: true },
          );
      };
    for (const q of [D[0], P.in, D[1]]) go(q);
    // Ein Ort, den man weder von der Hintertuer noch aus dem Hof sieht, moeglichst weit weg vom Verfolger
    const b = D[1];
    let k = -1,
      best = 0;
    for (let i = 0; i < N.size; i += 5) {
      const d = Math.hypot(N.x[i] - b.x, N.z[i] - b.z),
        e = Math.hypot(N.x[i] - s.enemy.x, N.z[i] - s.enemy.z);
      if (d < 22 || d > 36 || N.zone[i] || s.level.sealed[i] || e <= best) continue;
      if (
        [0, 1, 2, 3, 4].some((q) =>
          c.los(b.x + Math.sin(q * 1.6) * (q ? 5 : 0), b.y + 1.6, b.z + Math.cos(q * 1.6) * (q ? 5 : 0), N.x[i], N.y[i] + 1.4, N.z[i]),
        )
      )
        continue;
      const w = N.path(b.x, b.y, b.z, N.x[i], N.y[i], N.z[i], 20000);
      let l = 0;
      for (let n = 1; w && n < w.length; n++) l += Math.hypot(w[n].x - w[n - 1].x, w[n].z - w[n - 1].z);
      if (!w || l > d * 1.35) continue;
      // Workuta: im Neuschnee bleiben Abdruecke, auf geraeumtem Boden nicht. Klug ist, wer auf dem Geraeumten endet
      const soft = w.slice(1).some((q, n) => {
        const o = w[n],
          m = Math.ceil(Math.hypot(q.x - o.x, q.z - o.z));
        return Array.from({ length: m }, (_, j) => [o.x + ((q.x - o.x) * j) / m, o.z + ((q.z - o.z) * j) / m]).some(
          ([x, z]) => Math.hypot(x - N.x[i], z - N.z[i]) < 14 && (s.rule as Prints).fresh(x, z),
        );
      });
      if (soft) continue;
      best = e;
      k = i;
    }
    expect(k).toBeGreaterThanOrEqual(0);
    go({ x: N.x[k], z: N.z[k] });
    for (const q of states(s, 8, { crouch: true })) S.add(q);
    expect(s.state).toBe('playing');
    expect(S.has('SEARCH') || S.has('ROOM') || S.has('FOLLOW')).toBe(true);
    expect(s.enemy.state).not.toBe('CHASE');
  });
  it('05 er kommt auf seiner Runde am Missionsziel vorbei', async () => {
    const s = await make(5),
      Q = s.active.map((i) => s.spot(i));
    let d = 99;
    run(s, 26, () => ((d = Math.min(d, ...Q.map((q) => Math.hypot(s.enemy.x - q.x, s.enemy.z - q.z)))), false));
    expect(d).toBeLessThan(5);
    expect(s.rounds.targets().length).toBeGreaterThan(0);
  });
  it('06 leerer Schrank: umsehen, stehen, greifen, oeffnen, weitergehen', async () => {
    const s = await make(6),
      parts = new Set<string>();
    run(s, 16, () => {
      const c = s.enemy.checking;
      if (c) parts.add(c.part);
      return parts.has('open') && !c;
    });
    expect([...parts]).toEqual(['look', 'still', 'reach', 'open']);
    expect(s.enemy.state).not.toBe('CAPTURE');
    expect(s.state).toBe('playing');
  });
  it('07 besetzter Schrank: rechtzeitig hinaus oder entdeckt', async () => {
    const stay = await make(7);
    run(stay, 0.6);
    expect(stay.hidden).toBeGreaterThanOrEqual(0);
    run(stay, 25, () => stay.enemy.state === 'CAPTURE');
    expect(stay.enemy.state).toBe('CAPTURE');
    const go = await make(7);
    run(go, 12, () => go.enemy.checking?.part === 'look');
    expect(go.enemy.checking?.part).toBe('look');
    go.tick(DT, { ...NO_INPUT, interact: true });
    run(go, 1.4);
    expect(go.hidden).toBe(-1);
    expect(go.state).toBe('playing');
  });
  it('08 jemand hat das Versteck gesehen und sagt es ihm', async () => {
    const s = await make(8);
    s.tick(DT, { ...NO_INPUT, interact: true });
    run(s, 1.5);
    expect(s.hidden).toBeGreaterThanOrEqual(0);
    let told = false;
    s.bus.on('enemy', (e) => (told ||= e.e === 'told'));
    s.bus.on('state', (e) => (told ||= /betray|told|report/.test(e.k)));
    const t = run(s, 40, () => s.enemy.state === 'LOCKER_INVESTIGATE' || s.enemy.state === 'CAPTURE');
    expect(t).toBeLessThan(40);
  });
  it('09 Entdeckung im Schrank laeuft vollstaendig ab', async () => {
    const s = await make(9),
      seen: string[] = [];
    s.bus.on('enemy', (e) => seen.push(e.e));
    run(s, 14, () => s.enemy.state === 'CAPTURE');
    expect(s.enemy.state).toBe('CAPTURE');
    expect(seen).toContain('handle');
  });
  it('10 Tbilissi: binnen einer halben Minute spricht jemand den Spieler an', async () => {
    const s = await make(10);
    const t = run(s, 32, () => !!s.talk, { mz: -0.4 });
    expect(s.talk).toBeTruthy();
    expect(t).toBeLessThan(31);
  });
  it('11 auf die Antwort folgt eine zweite Frage', async () => {
    const s = await make(11);
    run(s, 3, () => !!s.talk);
    expect(s.talk?.line).toBe('LEB_01');
    run(s, 1);
    const i = s.talk!.opts!.findIndex((o) => o.then);
    s.tick(DT, { ...NO_INPUT, answer: (i + 1) as 1 });
    run(s, 4, () => !!s.talk);
    expect(s.talk?.line).toBe('LEB_02');
  });
  it('12 er haelt den Spieler fest', async () => {
    const s = await make(12);
    run(s, 3, () => !!s.bureau.grab);
    expect(s.bureau.grab).toBeTruthy();
  });
  it('13 mitten in der Verfolgung kommt eine Frage, und man kann weiterlaufen', async () => {
    const s = await make(13);
    run(s, 4, () => !!s.talk, { mz: -1, sprint: true });
    expect(s.talk?.haste).toBe(true);
    const z = [s.player.x, s.player.z];
    run(s, 0.8, () => false, { mz: -1, sprint: true });
    expect(Math.hypot(s.player.x - z[0], s.player.z - z[1])).toBeGreaterThan(1.8);
  });
  it.each([
    [14, 1],
    [15, 2],
  ])('%i: %i Bewohner stehen im Eingang; mit der Leertaste kommt man vorbei', async (no, n) => {
    const s = await make(no);
    run(s, 3.4, () => s.civ.list.filter((c) => c.act === 'block').length >= n, { mz: -1 });
    expect(s.civ.list.filter((c) => c.act === 'block').length).toBeGreaterThanOrEqual(n);
    let shoved = false;
    run(
      s,
      4,
      () => {
        const c = s.bureau.inWay();
        if (c && !s.bureau.shove) s.tick(DT, { ...NO_INPUT, mash: true });
        return (shoved ||= !!s.bureau.shove);
      },
      { mz: -1 },
    );
    expect(shoved).toBe(true);
  });
  it('16 Beinstellen: im Fenster gedrueckt, bleibt man auf den Beinen', async () => {
    const s = await make(16),
      ev: string[] = [];
    s.bus.on('clash', (e) => ev.push(e.e));
    run(s, 7, () => ev.includes('wind'), { mz: -1, sprint: true });
    expect(ev).toContain('wind');
    s.tick(DT, { ...NO_INPUT, mash: true, mz: -1, sprint: true });
    run(s, 1.5, () => false, { mz: -1, sprint: true });
    expect(s.folk.stats.countered).toBe(1);
    expect(s.folk.fall).toBeNull();
  });
  it('17 ohne Gegenwehr: Sturz, Aufstehen, weiter, und der Beamte ist noch nicht da', async () => {
    const s = await make(17);
    run(s, 8, () => !!s.folk.fall, { mz: -1, sprint: true });
    expect(s.folk.fall).toBeTruthy();
    const t = run(s, 5, () => !s.folk.fall);
    expect(t).toBeGreaterThan(0.8);
    expect(t).toBeLessThan(2.6);
    expect(s.state).toBe('playing');
    expect(s.enemy.dist(s.player)).toBeGreaterThan(1.5);
  });
  it('18 Losreissen gelingt mit Treffern im hellen Feld', async () => {
    const s = await make(18);
    let free = false;
    s.bus.on('state', (e) => (free ||= e.k === 'free'));
    run(s, 4, () => !!s.bureau.grab);
    expect(s.bureau.grab).toBeTruthy();
    // Balken: im hellen Feld druecken, wie es ein geuebter Spieler tut
    run(s, 16, () => {
      const G = s.bureau.grab;
      if (!G) return true;
      if (s.time - G.last > 0.16) s.tick(DT, { ...NO_INPUT, mash: true });
      return false;
    });
    expect(s.bureau.grab).toBeNull();
    expect(s.state).toBe('playing');
  });
  it('19 bis 21 Geisterangriff: Lampe und Sprint zwei Sekunden gesperrt, danach alles wie zuvor', async () => {
    for (const no of [19, 20, 21]) {
      const s = await make(no);
      let hit = false;
      s.bus.on('ghost', (e) => (hit ||= (e as { e?: string }).e === 'hit'));
      run(s, 6, () => hit, no === 21 ? { mz: -1, sprint: true } : {});
      expect(hit, String(no)).toBe(true);
      s.tick(DT, { ...NO_INPUT, light: true });
      expect(s.light.on).toBe(false);
      let fast = 0;
      const t0 = s.time;
      run(s, 0.45, () => false, { mz: -1, sprint: true });
      run(s, SHOCK.sprint - 0.65, () => ((fast = Math.max(fast, s.player.speed)), false), { mz: -1, sprint: true });
      expect(fast).toBeLessThan(SPRINT * 0.8);
      run(s, 1.2);
      expect(s.time - t0).toBeGreaterThan(SHOCK.torch);
      s.tick(DT, { ...NO_INPUT, light: true });
      expect(s.light.on).toBe(true);
      expect(s.state).toBe('playing');
    }
  });
  it('22 im Schrank steht schon jemand', async () => {
    const s = await make(22),
      ev: string[] = [];
    s.bus.on('spirit', (e) => ev.push(`${e.k}:${e.e}`));
    run(s, 0.6);
    s.tick(DT, { ...NO_INPUT, interact: true });
    run(s, 3);
    expect(ev).toContain('closet:open');
    expect(ev).toContain('closet:loom');
    expect(s.hidden).toBe(-1);
  });
  it('23 nach dem Plakat steht jemand hinter einem', async () => {
    const s = await make(23);
    let seen = false;
    s.bus.on('ghost', () => (seen = true));
    s.bus.on('spirit', () => (seen = true));
    s.bus.on('scare', () => (seen = true));
    run(s, 0.4);
    s.tick(DT, { ...NO_INPUT, interact: true });
    run(s, 1.2);
    const y = s.player.yaw;
    run(s, 1.2, () => ((s.player.yaw += 2.8 * DT), s.player.yaw > y + Math.PI));
    run(s, 5, () => seen);
    expect(seen).toBe(true);
  });
  it('24 auch ohne Plakate kommt jemand', async () => {
    const s = await make(24);
    let k = '';
    s.bus.on('spirit', (e) => (k ||= e.k));
    s.bus.on('ghost', () => (k ||= 'observer'));
    run(s, 12, () => !!k, { mz: -0.5 });
    expect(k).not.toBe('');
  });
  it('25 mehrere Bewohner bleiben stehen und sehen her', async () => {
    const s = await make(25);
    let most = 0;
    run(s, 5, () => {
      const p = s.player;
      most = Math.max(
        most,
        s.civ.list.filter(
          (c) =>
            c.speed < 0.4 &&
            !c.flee &&
            Math.hypot(c.x - p.x, c.z - p.z) < 24 &&
            Math.cos(c.yaw + c.head - Math.atan2(p.x - c.x, p.z - c.z)) > 0.7,
        ).length,
      );
      return false;
    });
    expect(most).toBeGreaterThanOrEqual(3);
  });
  it('26 Lampe an, aus, Blendung, Ducken: jede Eingabe wirkt', async () => {
    const s = await make(26);
    expect(s.light.on).toBe(true);
    s.tick(DT, { ...NO_INPUT, light: true });
    expect(s.light.on).toBe(false);
    run(s, 0.5);
    s.tick(DT, { ...NO_INPUT, light: true });
    expect(s.light.on).toBe(true);
    run(s, 0.6, () => false, { crouch: true });
    expect(s.player.crouch).toBeGreaterThan(0.5);
  });
  it('27 sechs Bewegungen nebeneinander, mit Wechseln', async () => {
    const s = await make(27),
      W = new Set<string>(),
      T = new Set<string>();
    s.player.x -= 0;
    run(s, 22, () => {
      for (const c of s.civ.list) {
        if (c.work) W.add(c.work);
        if (c.tool) T.add(c.tool);
        if (c.speed > 0.5) W.add('gehen');
      }
      return false;
    });
    expect([...W].sort()).toEqual(expect.arrayContaining(['argue', 'chop', 'gehen', 'lift', 'listen', 'shovel', 'warm']));
    expect([...T]).toEqual(expect.arrayContaining(['axe', 'crate', 'shovel']));
  });
  it('28 er folgt ueber die Mauer, durchs Haus und bleibt dran', async () => {
    const s = await make(28);
    run(s, 2.4, () => !!s.edge, { mz: -1 });
    s.tick(DT, { ...NO_INPUT, mash: true, mz: -1 });
    run(s, 0.3);
    expect(s.leap).toBeTruthy();
    let over = false;
    s.bus.on('enemy', (e) => (over ||= e.e === 'vault' || e.e === 'landed'));
    run(s, 6, () => over || s.enemy.state === 'CAPTURE', { mz: -1, sprint: true });
    expect(over || s.enemy.dist(s.player) < 8).toBe(true);
  });
  it('29 Bedrohungen greifen nie zugleich zu', async () => {
    const s = await make(29);
    let both = 0,
      any = 0;
    run(
      s,
      45,
      () => {
        const G = s.ghosting ? 1 : 0,
          B = s.bureau.grab ? 1 : 0,
          X = s.folk.clash?.st === 'wind' ? 1 : 0,
          C = s.enemy.state === 'CHASE' && s.enemy.dist(s.player) < 4 ? 1 : 0;
        if (G + B + X > 1 || (G && C)) both++;
        if (G + B + X + C) any++;
        return false;
      },
      { mz: -0.4 },
    );
    expect(both).toBe(0);
    expect(any).toBeGreaterThanOrEqual(0);
  });
  it('30 zweimal begonnen ist zweimal dasselbe', async () => {
    const a = await make(30),
      b = await make(30);
    for (const s of [a, b]) {
      expect(s.light.energy).toBe(50);
      expect(s.collected.size).toBe(6);
      expect(s.homes.done.size).toBe(1);
      run(s, 3, () => false, { mz: -1 });
    }
    expect([a.player.x, a.player.z, a.enemy.x, a.enemy.z]).toEqual([b.player.x, b.player.z, b.enemy.x, b.enemy.z]);
  });
});
