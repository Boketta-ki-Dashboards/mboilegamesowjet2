import { rng, type Rng } from '../engine/math';
import type { CivKind } from './civilians';
import type { Difficulty } from './difficulty';
import type { Deed } from './suspicion';
import type { FolkType } from '../story/street';

/**
 * Besetzung einer Nacht. Vor dem ersten Schritt steht fest, wer hier unterwegs ist und fuer wen er arbeitet. Aussehen, Stimme
 * und Gewohnheiten werden unabhaengig davon ausgelost: Von aussen laesst sich die Rolle nicht ablesen.
 */
export type Duty = 'citizen' | 'helpful' | 'afraid' | 'informant' | 'covert' | 'detective' | 'officer';
export type Prop = 'none' | 'bag' | 'case' | 'paper';
export type VoiceId = 'pendler' | 'informant' | 'frau' | 'informantin' | 'kgb';
export interface Sight {
  x: number;
  y: number;
  z: number;
  /** Laufrichtung in diesem Augenblick */ dx: number;
  dz: number;
  t: number;
}
export interface Persona {
  id: number;
  duty: Duty;
  kind: CivKind;
  voice: VoiceId;
  prop: Prop;
  tint: number;
  size: number;
  pace: number;
  /** Was fuer ein Mensch er ist (street.ts); sagt nichts ueber `duty` */ type?: FolkType;
  /** Fragt von sich aus zurueck; unabhaengig von der Rolle */ curious: boolean;
  // ---- Gedaechtnis fuer die Dauer des Versuchs
  /** Zuletzt wirklich gesehen */ last: Sight | null;
  /** Beobachtete, noch nicht gemeldete Handlungen */ saw: { deed: Deed; at: Sight }[];
  /** Sekunden, die er den Spieler schon im Blick hatte */ eyed: number;
  /** Erkennt den Spieler wieder */ knows: boolean;
  /** Schon gestellte Fragen */ asked: string[];
  met: number;
  calls: number;
  /** Der Spieler hat ihn beim Melden gesehen */ exposed: boolean;
  /** Weiss von Mischas Tod: gesehen, vorbeigekommen oder erzaehlt bekommen */ heard?: boolean;
}
/** Anteil verdeckter Informanten unter den geeigneten Bewohnern. */
export const SHARE: Record<Difficulty, [number, number]> = { easy: [0.06, 0.1], normal: [0.15, 0.25], hard: [0.28, 0.36] };
export const CAST = 24;
const KINDS: CivKind[] = ['miner', 'man', 'woman', 'worker', 'janitor', 'clerk'];
export const isState = (d: Duty): boolean => d === 'informant' || d === 'covert' || d === 'detective' || d === 'officer';
/** Frauenstimme und Frauengestalt gehoeren zusammen. */
export const womanly = (k: CivKind): boolean => k === 'woman' || k === 'clerk';

export function person(id: number, r: Rng, duty: Duty): Persona {
  const kind = duty === 'officer' || duty === 'detective' ? 'man' : KINDS[Math.floor(r() * KINDS.length)],
    w = womanly(kind),
    q = r();
  return {
    id,
    duty,
    kind,
    voice:
      duty === 'officer' || duty === 'detective' ? 'kgb' : w ? (r() < 0.5 ? 'frau' : 'informantin') : r() < 0.5 ? 'pendler' : 'informant',
    prop: duty === 'officer' || duty === 'detective' ? 'case' : q < 0.3 ? 'bag' : q < 0.42 ? 'paper' : q < 0.52 && !w ? 'case' : 'none',
    tint: r(),
    size: (kind === 'woman' ? 0.92 : 0.97) + r() * 0.07,
    pace: kind === 'woman' ? 0.75 + r() * 0.2 : 0.95 + r() * 0.35,
    curious: r() < 0.55,
    last: null,
    saw: [],
    eyed: 0,
    knows: false,
    asked: [],
    met: 0,
    calls: 0,
    exposed: false,
  };
}
const TYPES: Record<CivKind, FolkType[]> = {
  miner: ['factory', 'drunk', 'suspicious', 'pensioner'],
  man: ['official', 'student', 'pensioner', 'soldier', 'nervous', 'kind'],
  woman: ['babushka', 'kind', 'nervous', 'babushka'],
  worker: ['suspicious', 'railman', 'factory', 'conductor'],
  janitor: ['janitor'],
  misha: ['kind'],
  clerk: ['shopgirl', 'kind', 'shopgirl', 'babushka'],
};
const VOICE: Partial<Record<FolkType, [VoiceId, VoiceId]>> = {
  suspicious: ['informant', 'informantin'],
  janitor: ['informant', 'informantin'],
  conductor: ['informant', 'informantin'],
  official: ['informant', 'informantin'],
  soldier: ['informant', 'informantin'],
  shopgirl: ['informantin', 'informantin'],
};
/** Persoenlichkeit mit eigenem Wuerfel, damit Aussehen und Rollen aelterer Startwerte gleich bleiben. */
function character(p: Persona, seed: number): Persona {
  const r = rng(seed ^ 0x51e7 ^ (p.id * 7919)),
    L = TYPES[p.kind],
    w = womanly(p.kind);
  p.type = p.duty === 'informant' && r() < 0.5 ? 'informer' : L[Math.floor(r() * L.length)];
  if (p.type !== 'informer') p.voice = VOICE[p.type]?.[w ? 1 : 0] ?? (w ? 'frau' : 'pendler');
  return p;
}
/** Wer in dieser Nacht unterwegs ist. `dense` verschiebt den Anteil innerhalb der Spanne (Moskau oben, Magadan unten). */
export class Cast {
  readonly all: Persona[];
  private busy = new Set<number>();
  private i = 0;
  constructor(seed: number, d: Difficulty, dense = 0.5) {
    const r = rng(seed ^ 0x3c8b),
      [a, b] = SHARE[d],
      share = a + (b - a) * Math.min(1, Math.max(0, dense * 0.6 + r() * 0.4)),
      n = Math.round(CAST * share),
      covert = d === 'easy' ? 0 : dense > 0.8 || d === 'hard' ? 2 : 1,
      D: Duty[] = [];
    for (let i = 0; i < n; i++) D.push('informant');
    for (let i = 0; i < covert; i++) D.push('covert');
    while (D.length < CAST) D.push((['citizen', 'helpful', 'afraid', 'citizen'] as const)[D.length % 4]);
    // Fisher-Yates mit dem Startwert der Nacht
    for (let i = D.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [D[i], D[j]] = [D[j], D[i]];
    }
    this.all = D.map((q, i) => person(i, r, q)).map((p) => character(p, seed));
  }
  /** Naechste Person, die gerade nicht auf der Strasse ist. */
  /** Wie viele Personen der Nacht gerade nirgends stehen */
  get spare(): number {
    return this.all.length - this.busy.size;
  }
  take(prefer?: (p: Persona) => boolean): Persona | null {
    const free = (p: Persona): boolean => !this.busy.has(p.id);
    let p = prefer ? this.all.find((q) => free(q) && prefer(q)) : undefined;
    for (let k = 0; !p && k < this.all.length; k++) {
      const q = this.all[(this.i + k) % this.all.length];
      if (free(q)) {
        p = q;
        this.i = (q.id + 1) % this.all.length;
      }
    }
    if (!p) return null;
    this.busy.add(p.id);
    return p;
  }
  /** Wer nicht mehr auf der Strasse ist, kann spaeter wiederkommen. */
  sync(L: readonly { persona?: Persona }[]): void {
    this.busy = new Set(L.flatMap((c) => (c.persona && c.persona.id < CAST ? [c.persona.id] : [])));
  }
  free(p: Persona | undefined): void {
    if (p) this.busy.delete(p.id);
  }
}
