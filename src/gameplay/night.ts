import type { ShuttleDef } from './shuttle';
import type { L10n } from '../levels/types';
import type { Fx } from './stages';
import type { Rng } from '../engine/math';
import type { Demo } from './demo';
import type { Film } from './film';
import type { CivKind } from './civilians';

export type Pt2 = [number, number];
/** Hauptregel einer Stadt. Genau eine je Kapitel; die Umsetzung steht in rules.ts. */
export type RuleId =
  | 'prints'
  | 'valve'
  | 'horn'
  | 'bridges'
  | 'sweep'
  | 'alarm'
  | 'crowd'
  | 'gusts'
  | 'heights'
  | 'archive'
  // Zusatzkampagne
  | 'mirrors'
  | 'cabin'
  | 'platform'
  | 'pair'
  | 'shutters'
  // seit 0.17
  | 'zone'
  | 'buran'
  | 'closed'
  | 'tram'
  | 'waves'
  | 'steam';
/** Gestalt des Gegners: Uniform oder die Arbeitskleidung der Zusatznaechte */
export type Guise =
  | 'militia'
  | 'porter'
  | 'lineman'
  | 'inspector'
  | 'overseer'
  | 'police'
  | 'tracker'
  | 'guard'
  /** Prypjat: Schutzanzug, Gasmaske, alte Lampe; spricht nie */
  | 'unknown';
/** Was die Zeugen dieser Nacht tun, falls sie das Abreissen wirklich sehen. Steht fest, bevor man ihnen begegnet. */
export type Trait = 'report' | 'warn' | 'quiet';
/** Eine handgepruefte Begegnungsvariante. Welche gilt, bestimmt der Startwert des Versuchs. */
export interface Variant {
  id: string;
  /** Hier tritt der Beamte nach dem ersten Fund am ehesten ins Licht */ first: Pt2[];
  /** Seine Runde, solange er keinen Hinweis hat */ beat: Pt2[];
  folk: Trait[];
  /** Verschiebt Horn, Lichtkegel, Boeen und Buswechsel (Sekunden) */ phase: number;
}
export interface Route {
  name: L10n;
  via: Pt2[];
  /** Teilstueck von via[from] nach via[from + 1] wird gefahren, Dauer in Sekunden */ ride?: { from: number; sec: number };
}
/** Langsam wandernder Lichtkegel: Mast, Weg am Boden, Umlaufzeit und Radius. */
export interface Beam {
  src: [number, number, number];
  pts: Pt2[];
  period: number;
  r: number;
  /** Takt unabhaengig von der Nachtvariante (Vorfuehrung) */ sync?: boolean;
}
/** Platz, an dem jemand mit einer Absicht steht: Haltestelle, Hauseingang, Werkstor. */
export interface Haunt {
  x: number;
  y?: number;
  z: number;
  yaw: number;
  pose: 'wait' | 'watch' | 'smoke' | 'stand';
}
export interface NightDef {
  rule: RuleId;
  /** Satz, der erscheint, wenn man die Regel zum ersten Mal im Raum erlebt */ learn: L10n;
  /** Mischas Platz in Startnaehe (4 bis 8 begehbare Meter) */ start: { x: number; z: number; yaw: number };
  /** Sein Treffpunkt auf der Ausgangsseite ab dem siebten Fund */ friend: { x: number; z: number; yaw: number };
  /** Kurzer ortsbezogener Rat, wenn man Mischa ein zweites Mal anspricht */ tip: L10n;
  /** Vorfuehrung der Regel in den ersten Sekunden */ demo?: Demo;
  guise?: Guise;
  /** Spiegelflaechen (Sotschi): Mitte, Normale, halbe Breite und Hoehe */ mirrors?: {
    x: number;
    y: number;
    z: number;
    nx: number;
    nz: number;
    w: number;
    h: number;
  }[];
  /** Zweiter, eigenstaendiger Beamter (Odessa, Grosny) */ pair?: boolean;
  /** Aussehen des zweiten, falls er anders gekleidet ist */ guise2?: Guise;
  routes: [Route, Route];
  /** Zusatznacht: Ort der letzten Handlung, ab dem die Fluchtwege gezeichnet werden */ from?: { x: number; y?: number; z: number };
  variants: Variant[];
  /** Vorrat an Zwischenereignissen dieser Stadt, siehe MOMENTS */ moments: string[];
  /** Engpaesse, die der Beamte abschneiden kann (Bruecken, untere Treppen) */ cuts?: { x: number; y?: number; z: number }[];
  beams?: Beam[];
  haunts?: Haunt[];
  /** Belebter Ort: mehr Modelle zugleich (haunt.ts) */ busy?: boolean;
  /** Pendlerstroeme beim Buswechsel */ crowd?: {
    from: Pt2;
    to: Pt2;
    /** kommt mit dem Linienbus an */ bus?: boolean;
    /** Tor dieser Schicht */ gate?: number;
  }[];
  /** Werkstore (Jekaterinburg): Eingaenge, zwischen denen die Schicht wechselt */ gates?: { x: number; z: number; name: L10n }[];
  /** Geraeumte Stadt (Prypjat): keine Passanten, Ermittler, Fahrzeuge und Gespraeche; Mischa erscheint erst am Ende */ deserted?: true;
  /** Plaetze der wenigen, die noch hier sind */ souls?: Partial<
    Record<
      'grandma' | 'tv' | 'window' | 'warner' | 'photo',
      { kind: CivKind; x: number; y?: number; z: number; yaw: number; sit?: boolean }
    >
  >;
  /** Eigene Erscheinungen: wo man sein muss (x, z, Umkreis), wo etwas geschieht (x, z, Hoehe) */ omens?: {
    id: string;
    near: [number, number, number];
    at: [number, number, number];
    figure?: [number, number, number];
    y?: number;
    kind?: CivKind;
    glow?: boolean;
    sound?: string;
    cue?: string;
  }[];
  /** Fenster, in dem im Schlussbild ein Licht angeht, je Ausgang: x, z, Hoehe */ lone?: [number, number, number][];
  /** Kontrollstellen (Kasan): Mitte der Schranke, Platz der Wache, Breite, Name und Funkspruch */ posts?: {
    x: number;
    z: number;
    yaw: number;
    w: number;
    guard: { x: number; z: number; yaw: number };
    name: L10n;
    call: string;
  }[];
  /** Bus, der beim Wechsel wirklich vorfaehrt */ shuttle?: ShuttleDef;
  /** Fremde Fussspur zum Einstieg (Workuta) */ foreign?: Pt2[];
  /** Mast des Signalhorns (Murmansk) */ horn?: Pt2;
  /** Markierter Handlauf (Magadan) */ rail?: Pt2[];
  /** Abfahrt: Fahrzeug, Weg und Fernsicht */ film: Film;
  /** Zweiter, eigener Ausgang mit eigener Abfahrt (b.exits[1]) */ film2?: Film;
}
/**
 * Zwischenereignisse. Fruehere Fassungen spielten in jeder Stadt nach demselben Plakat dieselbe Folge ab; jetzt hat jede
 * Stadt ihren eigenen Vorrat, und der Startwert des Versuchs bestimmt die Reihenfolge.
 */
export const MOMENTS: Record<string, Fx[]> = {
  sirenFar: [{ type: 'siren', kind: 'far', at: 1.5 }],
  sirenPass: [{ type: 'siren', kind: 'pass', at: 3, gain: 0.8 }],
  sirenNear: [{ type: 'siren', kind: 'near', at: 5 }],
  plant: [{ type: 'siren', kind: 'plant', at: 4 }],
  bell: [{ type: 'siren', kind: 'bell', at: 6, gain: 0.7 }],
  stutter: [
    { type: 'sound', id: 'fuse', at: 1, where: 'near' },
    { type: 'flicker', at: 1.2, dur: 1.5, frac: 0.7 },
  ],
  sector: [
    { type: 'sound', id: 'fuse', at: 1.6, where: 'far', gain: 0.8 },
    { type: 'sector', at: 2, dur: 15 },
  ],
  windows: [{ type: 'windows', at: 3, frac: 0.28 }],
  curfew: [
    { type: 'windows', at: 2.5, frac: 0.55 },
    { type: 'sound', id: 'knock', at: 7, where: 'behind', gain: 0.55 },
  ],
  steps: [
    { type: 'sound', id: 'step_enemy_0', at: 4.2, where: 'behind', gain: 0.5 },
    { type: 'sound', id: 'step_enemy_1', at: 4.9, where: 'behind', gain: 0.5 },
    { type: 'sound', id: 'step_enemy_2', at: 5.6, where: 'behind', gain: 0.45 },
  ],
  whisper: [
    { type: 'sound', id: 'wh_see', at: 5, where: 'behind', gain: 0.8 },
    { type: 'glitch', at: 5, dur: 0.8, amt: 0.6 },
  ],
  gramophone: [{ type: 'sound', id: 'gramophone', at: 7, where: 'far', gain: 0.7 }],
  clank: [
    { type: 'sound', id: 'far_clank_0', at: 3, where: 'far', gain: 0.8 },
    { type: 'sound', id: 'far_clank_2', at: 4.4, where: 'far', gain: 0.7 },
  ],
  lamp: [
    { type: 'lamp', at: 1.6, dur: 1 },
    { type: 'sound', id: 'fuse', at: 1.5, where: 'near', gain: 0.6 },
  ],
  dim: [{ type: 'dim', at: 2, frac: 0.2 }],
  radio: [
    { type: 'radio', at: 2 },
    { type: 'radio', at: 9 },
  ],
  drone: [
    { type: 'sound', id: 'stage_0', at: 0.6, where: 'none', gain: 0.6 },
    { type: 'glitch', at: 0.9, dur: 0.5, amt: 0.4 },
  ],
};
/** Feste Bausteine, auf denen die Kampagne aufbaut; alles andere kommt aus dem Vorrat der Stadt. */
const FIXED: Partial<Record<number, Fx[]>> = {
  1: [
    { type: 'siren', kind: 'far', at: 1.2, gain: 0.8 },
    { type: 'radio', at: 4.5 },
  ],
  3: [
    { type: 'phantom', at: 0 },
    { type: 'sound', id: 'stage_1', at: 1.4, where: 'none', gain: 0.7 },
  ],
  5: [{ type: 'sound', id: 'knife_draw', at: 2.2, where: 'behind', gain: 0.8 }],
  6: [
    { type: 'voice', id: 'mid6', at: 1.5 },
    { type: 'routes', at: 8 },
  ],
  8: [{ type: 'sound', id: 'stage_0', at: 0.4, where: 'none', gain: 0.9 }],
  9: [
    { type: 'exit', at: 0.2 },
    { type: 'sound', id: 'exit_open', at: 0.4, where: 'none', gain: 1 },
    { type: 'voice', id: 'exit', at: 0.9 },
    { type: 'siren', kind: 'final', at: 1.8 },
  ],
};
/** Zusatznaechte: keine Durchsagen ueber Plakate, dafuer dieselbe Dramaturgie der letzten Schritte. */
const FIXED_EXTRA: Partial<Record<number, Fx[]>> = {
  3: [{ type: 'phantom', at: 0 }],
  7: [{ type: 'routes', at: 6 }],
  8: [{ type: 'sound', id: 'stage_0', at: 0.4, where: 'none', gain: 0.9 }],
  9: [
    { type: 'exit', at: 0.2 },
    { type: 'sound', id: 'exit_open', at: 0.4, where: 'none', gain: 1 },
  ],
};
/** Ereignisfolge eines Versuchs: Stufe 1 bis 9, je Stufe hoechstens zwei Zwischenereignisse aus dem Stadtvorrat. */
export function compose(N: NightDef, r: Rng, extra = false): Fx[][] {
  const bag: string[] = [];
  let last = '';
  const draw = (): string => {
    if (!bag.length) {
      bag.push(...N.moments);
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      if (bag[bag.length - 1] === last) bag.unshift(bag.pop()!);
    }
    return (last = bag.pop()!);
  };
  return Array.from({ length: 9 }, (_, i) => {
    const n = i + 1,
      out: Fx[] = [...((extra ? FIXED_EXTRA : FIXED)[n] ?? [])],
      // Ruhige und dichte Stufen wechseln sich ab; die Endflucht bleibt frei von Zusatzereignissen
      k = n === 9 ? 0 : extra ? n % 2 : n === 1 || n === 6 ? 1 : r() < 0.4 ? 2 : 1,
      shift = r() * 4;
    for (let q = 0; q < k; q++) for (const f of MOMENTS[draw()]) out.push({ ...f, at: f.at + shift + q * 9 });
    return out;
  });
}
