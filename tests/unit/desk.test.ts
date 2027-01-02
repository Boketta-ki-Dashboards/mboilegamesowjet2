import { describe, expect, it } from 'vitest';
import { Desk, PATIENCE, type Job } from '../../src/audio/desk';
import { priority, reach } from '../../src/story/tone';
import { SAMPLES } from '../../src/ui/listen';
import { LINES } from '../../src/story/lines';
import G from '../../tools/voice/regie.json';
import { rng } from '../../src/engine/math';

const bench = (): {
  d: Desk;
  log: string[];
  say: (id: string, who: unknown, dur?: number, q?: boolean) => void;
  run: (t: number) => void;
} => {
  const log: string[] = [],
    d = new Desk(() => log.push('schnitt'));
  return {
    d,
    log,
    say: (id, who, dur = 2, q = false): void => {
      const j: Job = { id, who, dur, pri: priority(id, q), begin: () => log.push(id) };
      d.say(j);
    },
    run: (t): void => {
      for (let i = 0; i < t * 60; i++) d.update(1 / 60);
    },
  };
};
describe('Sprecherpult', () => {
  it('ohne Aufnahme erscheint jeder Untertitel sofort, nichts wartet', () => {
    const b = bench();
    b.say('FRAU_01', 1, 0);
    b.say('INF_01', 2, 0);
    b.say('MUR_01', 3, 0);
    expect(b.log).toEqual(['FRAU_01', 'INF_01', 'MUR_01']);
    expect(b.d.now).toBeNull();
  });
  it('Gleichrangiges wartet hoechstens anderthalb Sekunden', () => {
    const b = bench();
    b.say('MUR_01', 1, 1);
    b.say('NOR_02', 2, 1);
    expect(b.log).toEqual(['MUR_01']);
    b.run(1.2);
    expect(b.log).toEqual(['MUR_01', 'NOR_02']);
    b.run(3);
    b.say('MUR_01', 1, 9);
    b.say('NOR_02', 2, 1);
    b.run(PATIENCE - 0.1);
    expect(b.log.at(-1)).toBe('MUR_01');
    b.run(0.2);
    expect(b.log.slice(-2)).toEqual(['schnitt', 'NOR_02']);
  });
  it('Warnung und Gefahr schneiden Nebensaechliches ab, umgekehrt nie', () => {
    const b = bench();
    b.say('KGB_61', 1);
    b.say('WARNUNG_02', 2);
    expect(b.log).toEqual(['KGB_61', 'schnitt', 'WARNUNG_02']);
    b.say('INF_24', 3);
    expect(b.log.length).toBe(3);
    b.say('MILIZ_01', 4);
    expect(b.log.slice(-2)).toEqual(['schnitt', 'MILIZ_01']);
    // Text ohne Aufnahme verdraengt eine laufende Warnung nicht
    b.say('INF_24', 3, 0);
    expect(b.log.at(-1)).toBe('MILIZ_01');
  });
  it('eine Frage an den Spieler kommt sofort, denn die Antwortzeit laeuft', () => {
    const b = bench();
    b.say('MUR_01', 1, 3);
    b.say('KGB_12', 2, 2, true);
    expect(b.log).toEqual(['MUR_01', 'schnitt', 'KGB_12']);
  });
  it('derselbe Mensch laesst seinen Satz ausklingen', () => {
    const b = bench();
    b.say('KGB_32', 1, 1.5);
    b.run(1);
    b.say('KGB_30', 1, 1);
    expect(b.log).toEqual(['KGB_32']);
    b.run(0.7);
    expect(b.log).toEqual(['KGB_32', 'KGB_30']);
  });
  it('nie zwei zugleich, und jede Gefahr wird gehoert: 400 Zufallsfolgen', () => {
    const r = rng(9);
    for (let k = 0; k < 400; k++) {
      let on = 0,
        end = 0,
        t = 0,
        clash = 0;
      const d = new Desk(() => (on = 0)),
        heard = new Set<number>(),
        need: number[] = [];
      for (let i = 0; i < 600; i++) {
        t += 1 / 60;
        if (on && t >= end) on = 0;
        d.update(1 / 60);
        if (r() < 0.04) {
          const l = LINES[Math.floor(r() * LINES.length)],
            dur = 0.6 + r() * 2;
          if (priority(l.id) === 4) need.push(i);
          d.say({
            id: l.id,
            pri: priority(l.id),
            who: Math.floor(r() * 3),
            dur,
            begin: () => {
              if (on) clash++;
              on = 1;
              end = t + dur;
              heard.add(i);
            },
          });
        }
      }
      expect(clash).toBe(0);
      // Hoechstens die eigene Wiederholung oder eine zweite Gefahr kann sie noch ersetzen
      if (need.length === 1 && need[0] < 480) expect(heard.has(need[0])).toBe(true);
    }
  });
});
describe('Tonfall', () => {
  it('Reichweite im Spiel passt zur Sprachregie der Aufnahme', () => {
    const T = G.ton as unknown as Record<string, { zeilen: string[] }>,
      loud = [...T.ruf.zeilen, ...T.scharf.zeilen].sort(),
      soft = [...T.leise.zeilen].sort();
    expect(
      LINES.filter((l) => reach(l.id) === 'loud')
        .map((l) => l.id)
        .sort(),
    ).toEqual(loud);
    expect(
      LINES.filter((l) => reach(l.id) === 'soft')
        .map((l) => l.id)
        .sort(),
    ).toEqual(soft);
  });
  it('der Hoerraum zeigt dieselben acht Proben wie der Export', () => expect(SAMPLES).toEqual(G.proben));
});
