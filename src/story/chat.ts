import type { L10n } from '../levels/types';
import type { GameSession } from '../gameplay/session';
import type { Civilian } from '../gameplay/civilians';
import type { DemoAct } from '../gameplay/demo';
import { Alarm, Archive, Buran, Closed, Crowd, Gusts, GUST, Horn, HORN, Prints, Sweep } from '../gameplay/rules';
import { line } from './lines';

/**
 * Freiwillige Gespraeche: Mit E spricht man Bewohner an. Zwei bis drei kurze Saetze, zwei Antworten, eine Reaktion.
 *
 * Jede ortsbezogene Zeile hat eine Bedingung (`true_`), die den wirklichen Spielstand prueft. Trifft sie nicht zu, sagt der
 * Bewohner etwas Neutrales. Wo sich jemand auf den Beamten bezieht, muss er ihn von seinem Platz aus sehen koennen.
 */
const T = (de: string, en: string, ru: string): L10n => ({ de, en, ru });
/** Antworten des Spielers. Sie werden gelesen, nicht gesprochen. */
export const REPLY = {
  yes: T('Ja.', 'Yes.', 'Да.'),
  no: T('Nein.', 'No.', 'Нет.'),
  thanks: T('Danke.', 'Thank you.', 'Спасибо.'),
  what: T('Was soll ich tun?', 'What should I do?', 'Что мне делать?'),
  who: T('Wer?', 'Who?', 'Кто?'),
  go: T('Ich muss weiter.', 'I have to go.', 'Мне пора.'),
  friend: T('Einen Freund.', 'A friend.', 'Друга.'),
  nobody: T('Nein, danke.', 'No, thank you.', 'Нет, спасибо.'),
  where: T('Wo entlang?', 'Which way?', 'Куда идти?'),
  notyet: T('Noch nicht.', 'Not yet.', 'Ещё нет.'),
  dunno: T('Weiß ich nicht.', "I don't know.", 'Не знаю.'),
} as const;
export type Reply = keyof typeof REPLY;

export interface Know {
  s: GameSession;
  c: Civilian;
  /** Sieht der Bewohner den Beamten gerade selbst? */ sees: boolean;
}
type Point = { x: number; z: number } | null;
interface Fact {
  /** Stimmt der Satz jetzt? */ true_: (k: Know) => boolean;
  /** Worauf er dabei zeigt */ at?: (k: Know) => Point;
  gesture?: DemoAct | 'nod' | 'shrug' | 'shake';
}
const always = (): boolean => true,
  dist = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z),
  R = <C>(k: Know, K: new (...a: never[]) => C): C | null => (k.s.rule instanceof K ? k.s.rule : null),
  near = <P extends { x: number; z: number }>(P: P[], c: { x: number; z: number }, max: number): P | null =>
    P.map((q) => ({ q, d: dist(q, c) }))
      .filter((q) => q.d < max)
      .sort((a, b) => a.d - b.d)[0]?.q ?? null,
  foe = (k: Know): Point => (k.sees ? { x: k.s.enemy.x, z: k.s.enemy.z } : null),
  valveAt = (k: Know): Point =>
    near(
      k.s.level.b.devices.filter((d) => d.kind === 'valve'),
      k.c,
      45,
    ),
  /** Naechstes Plakat, das jetzt zaehlt */
  goal = (k: Know): { x: number; y: number; z: number } | null => {
    const p = k.s.player,
      A = k.s.active.map((id) => k.s.spot(id));
    return A.sort((a, b) => dist(a, p) - dist(b, p))[0] ?? null;
  },
  /** Sekunden bis zum naechsten Horn, 0 waehrend es toent */
  hornIn = (k: Know): number => {
    const r = R(k, Horn);
    if (!r) return 99;
    const f = r.phase();
    if (f === 'horn') return 0;
    if (f === 'signal') return r.left();
    return HORN.period - (((r.t % HORN.period) + HORN.period) % HORN.period) - HORN.dur;
  },
  /** Bleibt der Platz des Spielers die naechsten Sekunden ausserhalb des Lichts? */
  darkFor = (k: Know, sec: number): boolean => {
    const r = R(k, Sweep);
    if (!r) return false;
    for (let u = 0; u <= sec; u += 0.5) if (r.ahead(k.s.player.x, k.s.player.z, u, 5)) return false;
    return true;
  };
/** Wahrheitsbedingungen je Zeile. Zeilen ohne Eintrag sind allgemein und stimmen immer. */
export const FACTS: Record<string, Fact> = {
  WARNUNG_01: { true_: (k) => k.sees && dist(k.s.enemy, k.c) < 32 && k.s.stage >= 1, at: foe, gesture: 'point' },
  WARNUNG_02: { true_: (k) => k.s.stage >= 1 && k.sees && k.s.enemy.sees(k.s.view()) },
  WOR_01: {
    true_: (k) => (R(k, Prints)?.tracks.filter((t) => dist(t, k.c) < 13).length ?? 0) > 4,
    gesture: 'point',
    at: (k) => R(k, Prints)?.tracks.at(-4) ?? null,
  },
  WOR_03: { true_: (k) => (R(k, Prints)?.follower ?? 1e9) < 30 },
  NOR_01: { true_: (k) => !!valveAt(k), at: valveAt, gesture: 'point' },
  NOR_02: { true_: (k) => !!valveAt(k) },
  MUR_01: {
    true_: (k) => R(k, Horn)?.phase() === 'signal',
    at: (k) => ({ x: k.s.night.horn![0], z: k.s.night.horn![1] }),
    gesture: 'point',
  },
  MUR_02: { true_: (k) => hornIn(k) > 0 && hornIn(k) < 7 },
  MUR_03: { true_: (k) => hornIn(k) < 4 },
  LEN_02: {
    // Er steht wirklich an einer Bruecke, und zwar an der, die dem Spieler am naechsten liegt; der Bewohner sieht ihn dort
    true_: (k) => {
      const C = (k.s.night.cuts ?? []).map((q) => ({ x: q.x, z: q.z })),
        b = C.sort((a, q) => dist(a, k.s.player) - dist(q, k.s.player))[0];
      return k.sees && !!b && dist(k.s.enemy, b) < 9;
    },
    at: foe,
    gesture: 'point',
  },
  LEN_03: { true_: (k) => viaYard(k) },
  WOL_01: { true_: (k) => !!beamNear(k), at: (k) => beamNear(k), gesture: 'point' },
  WOL_02: { true_: (k) => k.c.kind !== 'clerk' },
  // Nur wenn der Lichtkreis in den naechsten Sekunden wirklich nicht herkommt und der Beamte nicht zusieht
  WOL_03: { true_: (k) => darkFor(k, 4.5) && !k.s.enemy.sees(k.s.view()), gesture: 'nod' },
  SWE_01: { true_: (k) => (R(k, Alarm)?.ago ?? 1e9) < 25 || k.s.clanked < 25 },
  SWE_02: {
    true_: (k) => k.sees && k.s.enemy.state === 'FOLLOW' && (k.s.enemy.lead === 'alarm' || k.s.enemy.lead === 'sound'),
    at: foe,
    gesture: 'point',
  },
  SWE_03: { true_: (k) => R(k, Alarm)?.uses.some((u) => u > 0) ?? false, gesture: 'shake' },
  NOW_02: { true_: (k) => !!R(k, Crowd) && k.s.civ.list.filter((q) => q.role === 'crowd' && dist(q, k.c) < 9).length >= 2 },
  NOW_03: { true_: (k) => k.s.light.on && k.s.lampOut <= 0 },
  MAG_01: { true_: (k) => R(k, Gusts)?.phase().f === 'sign' },
  MAG_02: {
    true_: (k) => {
      const q = R(k, Gusts)?.phase();
      return !!q && (q.f === 'sign' || (q.f === 'calm' && GUST.period - GUST.sign - GUST.dur - q.u < 7));
    },
  },
  MAG_03: { true_: (k) => (k.s.night.rail ?? []).some((q) => dist({ x: q[0], z: q[1] }, k.c) < 40) || R(k, Gusts)?.phase().f === 'dark' },
  WLA_01: { true_: (k) => (goal(k)?.y ?? -99) > k.s.player.y + 3.2 },
  // „Unten herum“ stimmt nur, wenn er tiefer steht und gerade den Engpass ansteuert
  WLA_02: {
    true_: (k) => k.sees && k.s.enemy.y < k.s.player.y - 2 && (k.s.enemy.state === 'AMBUSH' || k.s.enemy.state === 'CHASE'),
    at: foe,
    gesture: 'point',
  },
  MOS_01: { true_: (k) => !(R(k, Archive)?.planRead ?? true) },
  MOS_02: { true_: always, gesture: 'nod' },
  TBI_01: { true_: (k) => !!k.s.goal?.fact('cabinDown') },
  TBI_03: { true_: (k) => !!k.s.goal?.fact('bell') },
  KIE_03: { true_: (k) => !!k.s.goal?.fact('mixup') },
  ODE_01: { true_: (k) => k.s.foes.length > 1 },
  ODE_02: {
    true_: (k) =>
      k.s.foes.length > 1 && k.s.foes.some((e) => e.visible && e.dist(k.s.player) < 26 && (e.state === 'FOLLOW' || e.state === 'CHASE')),
  },
  ODE_03: { true_: (k) => !!k.s.goal?.fact('atGate'), at: (k) => k.s.level.b.exit, gesture: 'point' },
  SOC_02: { true_: (k) => !!k.s.goal?.fact('mirror') },
  TAS_02: { true_: (k) => !!k.s.goal?.fact('closing') },
  TAS_03: { true_: (k) => !!k.s.goal?.fact('awning') },
  KAS_01: { true_: (k) => (R(k, Closed)?.on.length ?? 0) > 1 },
  KAS_02: { true_: (k) => R(k, Closed)?.due !== null && R(k, Closed)?.due === 0 },
  KAS_03: { true_: always, gesture: 'shake' },
  KAS_04: { true_: always, gesture: 'nod' },
  OMS_01: { true_: (k) => R(k, Buran)?.weather().f === 'wind' },
  OMS_02: { true_: (k) => (R(k, Buran)?.weather().s ?? 0) > 0.2 },
  OMS_03: { true_: (k) => (R(k, Buran)?.follower ?? 1e9) < 20, at: foe, gesture: 'point' },
  OMS_04: { true_: always, gesture: 'nod' },
  PRA_11: { true_: (k) => !!k.s.goal?.fact('tram') },
  PRA_12: { true_: (k) => !!k.s.goal?.fact('tram') && k.s.foes.some((e) => e.visible) },
  PRA_13: { true_: always, gesture: 'shake' },
  ORD_11: { true_: always },
  ORD_12: { true_: (k) => k.s.foes.some((e) => e.visible), at: foe, gesture: 'point' },
  ORD_13: { true_: (k) => (k.s.num === 17 ? k.s.player.y < 3 : true) },
  GRO_11: { true_: (k) => !!k.s.goal?.fact('loud') },
  GRO_12: { true_: (k) => !!k.s.goal?.fact('steam') },
  GRO_13: { true_: always, gesture: 'shake' },
  FRAU_02: { true_: always, gesture: 'nod' },
  PENDLER_04: { true_: always, gesture: 'shrug' },
};
/** Fuehrt der wirkliche kuerzeste Weg zum naechsten Plakat durch eine Hofeinfahrt? */
function viaYard(k: Know): boolean {
  const g = goal(k),
    p = k.s.player,
    Y = [
      { x: -28.5, z: 38 },
      { x: -7, z: 38 },
    ];
  if (!g) return false;
  const w = k.s.level.nav.path(p.x, p.y, p.z, g.x, g.y - 1.5, g.z, 200000);
  if (!w) return false;
  for (let i = 1; i < w.length; i++)
    for (const y of Y) {
      const a = w[i - 1],
        b = w[i],
        l = (b.x - a.x) ** 2 + (b.z - a.z) ** 2 || 1,
        t = Math.max(0, Math.min(1, ((y.x - a.x) * (b.x - a.x) + (y.z - a.z) * (b.z - a.z)) / l));
      if (Math.hypot(a.x + (b.x - a.x) * t - y.x, a.z + (b.z - a.z) * t - y.z) < 4) return true;
    }
  return false;
}
function beamNear(k: Know): Point {
  const r = R(k, Sweep);
  if (!r) return null;
  return near(
    (k.s.night.beams ?? []).map((_, i) => r.beam(i)),
    k.c,
    46,
  );
}
export const holds = (id: string, k: Know): boolean => FACTS[id]?.true_(k) ?? true;

interface Topic {
  open: string;
  a: Reply;
  b: Reply;
  /** Erste zutreffende Zeile gilt; die zweite Liste ergaenzt einen Tipp */ onA: string[];
  onB: string[];
}
/** Gespraeche je Stadt (1 bis 10, Zusatzkampagne 11 bis 15). Reihenfolge = Vorliebe, die Bedingungen entscheiden. */
const CITY: Record<number, Topic[]> = {
  1: [
    { open: 'WOR_01', a: 'yes', b: 'no', onA: ['WOR_02'], onB: ['WOR_03', 'WOR_02'] },
    { open: 'WOR_02', a: 'thanks', b: 'who', onA: [], onB: ['WARNUNG_01', 'WOR_03'] },
  ],
  2: [{ open: 'NOR_01', a: 'yes', b: 'no', onA: ['NOR_02', 'NOR_03'], onB: ['NOR_03'] }],
  3: [
    { open: 'MUR_01', a: 'what', b: 'thanks', onA: ['MUR_02', 'MUR_03'], onB: ['MUR_02'] },
    { open: 'MUR_02', a: 'what', b: 'thanks', onA: ['MUR_03'], onB: [] },
    { open: 'MUR_03', a: 'thanks', b: 'who', onA: [], onB: ['WARNUNG_02'] },
  ],
  4: [{ open: 'LEN_01', a: 'yes', b: 'no', onA: ['LEN_02', 'LEN_03'], onB: ['FRAU_02'] }],
  5: [
    { open: 'WOL_01', a: 'what', b: 'go', onA: ['WOL_03', 'WOL_02'], onB: ['WOL_02'] },
    { open: 'WOL_02', a: 'thanks', b: 'go', onA: ['WOL_03'], onB: [] },
  ],
  6: [
    { open: 'SWE_01', a: 'yes', b: 'no', onA: ['SWE_02', 'SWE_03'], onB: ['SWE_02'] },
    { open: 'SWE_03', a: 'thanks', b: 'who', onA: [], onB: ['SWE_02'] },
  ],
  7: [{ open: 'NOW_01', a: 'yes', b: 'no', onA: ['NOW_02', 'NOW_03'], onB: ['NOW_03', 'FRAU_02'] }],
  8: [
    { open: 'MAG_01', a: 'yes', b: 'what', onA: ['MAG_02'], onB: ['MAG_03', 'MAG_02'] },
    { open: 'MAG_02', a: 'what', b: 'thanks', onA: ['MAG_03'], onB: [] },
    { open: 'MAG_03', a: 'thanks', b: 'go', onA: [], onB: [] },
  ],
  9: [
    { open: 'WLA_01', a: 'yes', b: 'no', onA: ['WLA_02', 'WLA_03'], onB: ['WLA_02'] },
    { open: 'WLA_03', a: 'thanks', b: 'who', onA: [], onB: ['WLA_02'] },
  ],
  10: [
    { open: 'MOS_01', a: 'yes', b: 'no', onA: ['MOS_02', 'MOS_03'], onB: ['MOS_03'] },
    { open: 'MOS_02', a: 'thanks', b: 'who', onA: ['MOS_03'], onB: ['MOS_03'] },
  ],
  11: [
    { open: 'SOC_01', a: 'thanks', b: 'who', onA: ['SOC_03'], onB: ['SOC_02', 'SOC_03'] },
    { open: 'SOC_02', a: 'what', b: 'nobody', onA: ['SOC_03'], onB: [] },
  ],
  12: [
    { open: 'TBI_01', a: 'dunno', b: 'where', onA: ['TBI_02'], onB: ['TBI_02'] },
    { open: 'TBI_03', a: 'thanks', b: 'where', onA: [], onB: ['TBI_02'] },
    { open: 'TBI_02', a: 'thanks', b: 'go', onA: [], onB: [] },
  ],
  13: [
    { open: 'KIE_01', a: 'yes', b: 'notyet', onA: ['KIE_02', 'KIE_03'], onB: ['KIE_02'] },
    { open: 'KIE_02', a: 'thanks', b: 'what', onA: [], onB: ['KIE_03'] },
  ],
  14: [
    { open: 'ODE_01', a: 'who', b: 'thanks', onA: ['ODE_02', 'ODE_03'], onB: ['ODE_03'] },
    { open: 'ODE_02', a: 'where', b: 'go', onA: ['ODE_03'], onB: [] },
  ],
  15: [
    { open: 'TAS_01', a: 'friend', b: 'nobody', onA: ['TAS_03', 'TAS_02'], onB: ['TAS_02'] },
    { open: 'TAS_03', a: 'thanks', b: 'go', onA: [], onB: [] },
  ],
  16: [
    { open: 'PRA_11', a: 'yes', b: 'no', onA: ['PRA_12', 'PRA_13'], onB: ['PRA_13'] },
    { open: 'PRA_12', a: 'thanks', b: 'who', onA: [], onB: ['PRA_13'] },
    { open: 'PRA_13', a: 'dunno', b: 'thanks', onA: [], onB: [] },
  ],
  20: [
    { open: 'KAS_02', a: 'thanks', b: 'where', onA: [], onB: ['KAS_01'] },
    { open: 'KAS_01', a: 'where', b: 'thanks', onA: ['KAS_03'], onB: [] },
    { open: 'KAS_03', a: 'who', b: 'go', onA: [], onB: [] },
    { open: 'KAS_04', a: 'yes', b: 'who', onA: [], onB: [] },
  ],
  19: [
    { open: 'OMS_03', a: 'what', b: 'thanks', onA: ['OMS_02'], onB: [] },
    { open: 'OMS_01', a: 'what', b: 'thanks', onA: ['OMS_02'], onB: [] },
    { open: 'OMS_02', a: 'thanks', b: 'go', onA: ['OMS_04'], onB: [] },
    { open: 'OMS_04', a: 'yes', b: 'who', onA: [], onB: [] },
  ],
  17: [
    { open: 'ORD_11', a: 'yes', b: 'no', onA: ['ORD_12', 'ORD_13'], onB: ['ORD_13'] },
    { open: 'ORD_12', a: 'where', b: 'thanks', onA: ['ORD_13'], onB: [] },
    { open: 'ORD_13', a: 'thanks', b: 'who', onA: [], onB: ['ORD_12'] },
  ],
  18: [
    { open: 'GRO_11', a: 'yes', b: 'what', onA: ['GRO_12'], onB: ['GRO_13'] },
    { open: 'GRO_12', a: 'thanks', b: 'where', onA: [], onB: ['GRO_13'] },
    { open: 'GRO_13', a: 'dunno', b: 'thanks', onA: [], onB: [] },
  ],
};
/** Allgemeine Gespraeche fuer jede Stadt. */
const ANY: Topic[] = [
  { open: 'WARNUNG_01', a: 'thanks', b: 'who', onA: [], onB: [] },
  { open: 'WARNUNG_02', a: 'thanks', b: 'who', onA: [], onB: [] },
  { open: 'FRAU_01', a: 'friend', b: 'nobody', onA: ['FRAU_02'], onB: ['FRAU_02'] },
  { open: 'PENDLER_01', a: 'notyet', b: 'dunno', onA: ['PENDLER_02'], onB: ['PENDLER_04'] },
  { open: 'PENDLER_03', a: 'notyet', b: 'dunno', onA: ['PENDLER_02'], onB: ['PENDLER_04'] },
];
/** Wer kann welche Aufnahme sprechen? */
export const female = (c: Civilian): boolean => c.kind === 'woman' || c.kind === 'clerk',
  fits = (id: string, c: Civilian): boolean => (line(id).voice === 'frau') === female(c),
  farewell = (c: Civilian): string => (female(c) ? 'FRAU_02' : 'PENDLER_04');

export interface Opening {
  line: string;
  a: Reply;
  b: Reply;
  topic: Topic;
}
/** Womit antwortet dieser Bewohner jetzt? null: Er hat alles gesagt und verabschiedet sich nur noch. */
export function opening(k: Know): Opening | null {
  const said = k.c.said ?? [],
    ok = (t: Topic): boolean => fits(t.open, k.c) && !said.includes(t.open) && holds(t.open, k),
    // Eine wirkliche Gefahr geht vor, dann der Ort, dann Alltaegliches
    t = [...ANY.slice(0, 2), ...(CITY[k.s.num] ?? []), ...ANY.slice(2)].find(ok);
  if (!t || said.length > 4) return null;
  return { line: t.open, a: t.a, b: t.b, topic: t };
}
/** Reaktion auf die Antwort: hoechstens zwei zutreffende Saetze. */
export function reaction(k: Know, t: Topic, answer: 1 | 2): string[] {
  const said = k.c.said ?? [],
    L = (answer === 1 ? t.onA : t.onB).filter((id) => fits(id, k.c) && !said.includes(id) && holds(id, k));
  return L.length ? L.slice(0, 2) : [answer === 1 && !female(k.c) ? 'PENDLER_02' : farewell(k.c)];
}
export const gestureOf = (id: string, k: Know): { gesture?: Fact['gesture']; at: Point } => ({
  gesture: FACTS[id]?.gesture,
  at: FACTS[id]?.at?.(k) ?? null,
});
