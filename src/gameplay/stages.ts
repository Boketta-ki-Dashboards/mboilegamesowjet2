/** Neun einmalige Eskalationsereignisse, datengetrieben. `at` = Sekunden nach dem Plakat. */
export type Fx =
  | { type: 'sound'; id: string; at: number; gain?: number; where?: 'behind' | 'far' | 'near' | 'none' }
  | { type: 'flicker'; at: number; dur: number; frac: number }
  | { type: 'blackout'; at: number; dur: number; frac: number }
  | { type: 'dim'; at: number; frac: number }
  | { type: 'glitch'; at: number; dur: number; amt: number }
  | { type: 'lamp'; at: number; dur: number }
  | { type: 'voice'; at: number; id: string }
  | { type: 'approach'; at: number; min: number; max: number }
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
  | { type: 'phantom'; at: number };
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
export interface StageScript {
  n: number;
  phase: 1 | 2 | 3 | 4;
  fx: Fx[];
}
export const SCRIPT: StageScript[] = [
  {
    // Sie wissen es
    n: 1,
    phase: 1,
    fx: [
      { type: 'siren', kind: 'far', at: 0.8 },
      { type: 'flicker', at: 1.5, dur: 1.2, frac: 0.3 },
      { type: 'sound', id: 'far_clank_0', at: 9, where: 'far', gain: 0.6 },
    ],
  },
  {
    // Die Beobachtung
    n: 2,
    phase: 1,
    fx: [
      { type: 'sound', id: 'stage_0', at: 0.5, where: 'none', gain: 0.5 },
      { type: 'glitch', at: 0.9, dur: 0.6, amt: 0.5 },
      { type: 'radio', at: 2.2 },
      { type: 'sound', id: 'step_enemy_0', at: 4.2, where: 'behind', gain: 0.5 },
      { type: 'sound', id: 'step_enemy_1', at: 4.9, where: 'behind', gain: 0.5 },
      { type: 'sound', id: 'step_enemy_2', at: 5.6, where: 'behind', gain: 0.45 },
      { type: 'siren', kind: 'pass', at: 12, gain: 0.7 },
    ],
  },
  {
    // Die Jagd beginnt
    n: 3,
    phase: 2,
    fx: [
      { type: 'sound', id: 'fuse', at: 0.8, where: 'near' },
      { type: 'flicker', at: 1.1, dur: 1.6, frac: 1 },
      { type: 'lamp', at: 1.6, dur: 1.1 },
      { type: 'sector', at: 2.7, dur: 16 },
      { type: 'sound', id: 'stage_1', at: 2.7, where: 'none', gain: 0.8 },
      { type: 'siren', kind: 'near', at: 4.5 },
      { type: 'phantom', at: 0 },
    ],
  },
  {
    // Die Strassen werden leer
    n: 4,
    phase: 2,
    fx: [
      { type: 'siren', kind: 'pass', at: 1.2 },
      { type: 'windows', at: 3, frac: 0.25 },
      { type: 'approach', at: 2.5, min: 15, max: 30 },
      { type: 'dim', at: 5, frac: 0.12 },
      { type: 'sound', id: 'knock', at: 10, where: 'behind', gain: 0.6 },
    ],
  },
  {
    // Er hat ein Messer
    n: 5,
    phase: 3,
    fx: [
      { type: 'sound', id: 'stage_2', at: 0.6, where: 'none', gain: 0.8 },
      { type: 'sound', id: 'knife_draw', at: 2.2, where: 'behind', gain: 0.9 },
      { type: 'sound', id: 'breath_enemy_0', at: 3.4, where: 'behind', gain: 0.8 },
      { type: 'approach', at: 5, min: 16, max: 28 },
      { type: 'siren', kind: 'bell', at: 13, gain: 0.7 },
    ],
  },
  {
    // Kein sicherer Ort
    n: 6,
    phase: 3,
    fx: [
      { type: 'voice', id: 'mid6', at: 1.5 },
      { type: 'flicker', at: 2, dur: 1.4, frac: 0.7 },
      { type: 'dim', at: 3.4, frac: 0.22 },
      { type: 'windows', at: 4, frac: 0.3 },
      { type: 'sound', id: 'gramophone', at: 13, where: 'far', gain: 0.7 },
    ],
  },
  {
    // Paranoia
    n: 7,
    phase: 3,
    fx: [
      { type: 'dim', at: 1, frac: 0.25 },
      { type: 'sound', id: 'fuse', at: 1, where: 'near' },
      { type: 'sound', id: 'wh_see', at: 5, where: 'behind', gain: 0.9 },
      { type: 'glitch', at: 5, dur: 0.8, amt: 0.7 },
      { type: 'sound', id: 'step_enemy_3', at: 8, where: 'behind', gain: 0.5 },
      { type: 'sound', id: 'step_enemy_1', at: 8.6, where: 'behind', gain: 0.55 },
      { type: 'sound', id: 'step_enemy_0', at: 9.2, where: 'behind', gain: 0.6 },
    ],
  },
  {
    // Die letzte Warnung
    n: 8,
    phase: 4,
    fx: [
      { type: 'sound', id: 'stage_0', at: 0.4, where: 'none', gain: 1 },
      { type: 'siren', kind: 'plant', at: 1.5 },
      { type: 'flicker', at: 3, dur: 1.8, frac: 0.8 },
      { type: 'windows', at: 4, frac: 0.6 },
      { type: 'approach', at: 5, min: 18, max: 30 },
      { type: 'siren', kind: 'near', at: 9 },
    ],
  },
  {
    // Flucht
    n: 9,
    phase: 4,
    fx: [
      { type: 'exit', at: 0.2 },
      { type: 'voice', id: 'exit', at: 0.9 },
      { type: 'sound', id: 'exit_open', at: 0.4, where: 'none', gain: 1 },
      { type: 'siren', kind: 'final', at: 1.8 },
      { type: 'sector', at: 2.5, dur: 9 },
      { type: 'siren', kind: 'bell', at: 5, gain: 0.8 },
      { type: 'approach', at: 6, min: 24, max: 40 },
    ],
  },
];
