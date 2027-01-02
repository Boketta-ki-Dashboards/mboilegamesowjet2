import { angDiff, rng, type Rng } from '../engine/math';

/** Umdrehplan einer Nacht (0.14): bei welchem abgerissenen Plakat beim Umdrehen etwas dasteht. */
export type TurnKind = 'none' | 'one' | 'few' | 'alternate' | 'all';
/** Verteilung in Prozent */
export const TURNS: [TurnKind, number][] = [
  ['none', 10],
  ['one', 35],
  ['few', 25],
  ['alternate', 20],
  ['all', 10],
];
export interface TurnPlan {
  kind: TurnKind;
  /** Positionen 1 bis 9 in der wirklichen Sammelreihenfolge */ at: ReadonlySet<number>;
}
/** Eigener Zufallsstrom: derselbe Startwert ergibt denselben Plan, und keine andere Zufallsfolge verschiebt sich. */
export function turnPlan(seed: number, force?: TurnKind): TurnPlan {
  const r = rng((seed ^ 0x2d0b19) >>> 0);
  r();
  let k = r() * 100,
    kind: TurnKind = 'all';
  for (const [n, w] of TURNS) {
    if (k < w) {
      kind = n;
      break;
    }
    k -= w;
  }
  kind = force ?? kind;
  const at = new Set<number>(),
    pick = (): number => 1 + Math.floor(r() * 9);
  if (kind === 'one') at.add(pick());
  else if (kind === 'few') {
    const n = 2 + Math.floor(r() * 3);
    // Unregelmaessig: nie einfach jedes zweite
    while (at.size < n) at.add(pick());
  } else if (kind === 'alternate') for (let i = 1 + Math.floor(r() * 2); i <= 9; i += 2) at.add(i);
  else if (kind === 'all') for (let i = 1; i <= 9; i++) at.add(i);
  return { kind, at };
}
export type Scare = 'ear' | 'crack' | 'dash' | 'full';
interface Armed {
  n: number;
  /** Blickrichtung zur Plakatwand beim Abreissen */ wall: number;
  /** so weit muss er sich wirklich abgewandt haben */ need: number;
  t: number;
}
/** Wartet nach dem Abreissen auf eine echte Drehung. Hoechstens ein Ereignis je Plakat, nichts Altes wird nachgeholt. */
export class TurnWatch {
  readonly plan: TurnPlan;
  armed: Armed | null = null;
  readonly fired: { n: number; k: Scare }[] = [];
  private r: Rng;
  constructor(seed: number, force?: TurnKind) {
    this.plan = turnPlan(seed, force);
    this.r = rng((seed ^ 0x71c3a5) >>> 0);
  }
  /** Plakat Nummer `n` dieser Nacht ist abgerissen; `wall` = Blick auf die Wand. */
  arm(n: number, wall: number): void {
    // Ein nicht eingeloestes Ereignis des vorigen Plakats verfaellt
    this.armed = this.plan.at.has(n) ? { n, wall, need: ((65 + this.r() * 35) * Math.PI) / 180, t: 0 } : null;
  }
  /** Hat er sich jetzt wirklich umgedreht? Zeitablauf allein loest nie aus. */
  update(dt: number, yaw: number, free: boolean): Armed | null {
    const A = this.armed;
    if (!A) return null;
    A.t += dt;
    if (A.t > 25) {
      this.armed = null;
      return null;
    }
    if (!free || Math.abs(angDiff(A.wall, yaw)) < A.need) return null;
    this.armed = null;
    return A;
  }
  /** Welche Form? `room` = freie Strecke voraus in Metern, `door` = eine geschlossene Tuer ist im Bild, `full` = voller Treffer erlaubt */
  choose(n: number, o: { room: number; door: boolean; full: boolean }): Scare {
    const L: [Scare, number][] = [
        ['full', o.full && o.room > 2.6 ? 0.34 : 0],
        ['dash', o.room > 4 ? 0.3 : 0],
        ['crack', o.door ? 0.22 : 0],
        ['ear', 0.2],
      ],
      last = this.fired.at(-1)?.k;
    let k = this.r() * L.reduce((a, [q, w]) => a + (q === last ? w * 0.35 : w), 0),
      out: Scare = 'ear';
    for (const [q, w] of L) {
      const v = q === last ? w * 0.35 : w;
      if (k < v) {
        out = q;
        break;
      }
      k -= v;
    }
    this.fired.push({ n, k: out });
    return out;
  }
}
