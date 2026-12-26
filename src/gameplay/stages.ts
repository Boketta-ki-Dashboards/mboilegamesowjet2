/** Bausteine der Eskalation, datengetrieben. `at` = Sekunden nach dem Plakat. Die Folge je Versuch stellt night.ts zusammen. */
export type Fx =
  | { type: 'sound'; id: string; at: number; gain?: number; where?: 'behind' | 'far' | 'near' | 'none' }
  | { type: 'flicker'; at: number; dur: number; frac: number }
  | { type: 'blackout'; at: number; dur: number; frac: number }
  | { type: 'dim'; at: number; frac: number }
  | { type: 'glitch'; at: number; dur: number; amt: number }
  | { type: 'lamp'; at: number; dur: number }
  | { type: 'voice'; at: number; id: string }
  | { type: 'exit'; at: number }
  /** Sirene mit eigenem Weg durch die Stadt, siehe SIRENS */
  | { type: 'siren'; at: number; kind: SirenKind; gain?: number }
  /** Funkgeraet der Miliz */
  | { type: 'radio'; at: number }
  /** Ein Teil des Viertels verliert den Strom (alle Leuchten einer Himmelsrichtung) */
  | { type: 'sector'; at: number; dur: number }
  /** Bewohner loeschen das Licht */
  | { type: 'windows'; at: number; frac: number }
  /** Ab jetzt kann der Geist erscheinen */
  | { type: 'phantom'; at: number }
  /** Hinweis auf die beiden Fluchtwege */
  | { type: 'routes'; at: number };
export type SirenKind = 'far' | 'near' | 'pass' | 'plant' | 'bell' | 'final';
/**
 * Sirenen: Anfangs- und Endentfernung in Metern, Winkelweg in Radiant, Dauer in Sekunden. Bis 0.9.0 kamen alle aus fester
 * Entfernung von 34 m; jetzt faehrt jede ihren eigenen Weg durch Strassen und Hinterhoefe.
 */
export const SIRENS: Record<SirenKind, { from: number; to: number; arc: number; dur: number }> = {
  far: { from: 78, to: 66, arc: 0.5, dur: 17 },
  near: { from: 72, to: 26, arc: 0.6, dur: 11 },
  pass: { from: 58, to: 52, arc: 2.5, dur: 10 },
  plant: { from: 85, to: 85, arc: 0, dur: 12 },
  bell: { from: 42, to: 42, arc: 0, dur: 9 },
  final: { from: 48, to: 34, arc: 0.9, dur: 26 },
};
