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
  | { type: 'exit'; at: number };
export interface StageScript {
  n: number;
  phase: 1 | 2 | 3 | 4;
  fx: Fx[];
}
export const SCRIPT: StageScript[] = [
  {
    n: 1,
    phase: 1,
    fx: [
      { type: 'sound', id: 'siren_far', at: 1.4, where: 'far' },
      { type: 'sound', id: 'far_clank_0', at: 7, where: 'far', gain: 0.6 },
    ],
  },
  {
    n: 2,
    phase: 1,
    fx: [
      { type: 'sound', id: 'stage_0', at: 0.5, where: 'none', gain: 0.5 },
      { type: 'glitch', at: 0.9, dur: 0.6, amt: 0.5 },
      { type: 'sound', id: 'step_enemy_0', at: 3.2, where: 'behind', gain: 0.5 },
      { type: 'sound', id: 'step_enemy_1', at: 3.9, where: 'behind', gain: 0.5 },
      { type: 'sound', id: 'step_enemy_2', at: 4.6, where: 'behind', gain: 0.45 },
    ],
  },
  {
    n: 3,
    phase: 2,
    fx: [
      { type: 'sound', id: 'fuse', at: 0.8, where: 'near' },
      { type: 'flicker', at: 1.2, dur: 2.2, frac: 1 },
      { type: 'blackout', at: 3.4, dur: 3.2, frac: 0.6 },
      { type: 'lamp', at: 1.6, dur: 0.7 },
      { type: 'sound', id: 'stage_1', at: 3.4, where: 'none', gain: 0.8 },
    ],
  },
  {
    n: 4,
    phase: 2,
    fx: [
      { type: 'sound', id: 'siren_near', at: 1.5, where: 'far', gain: 0.8 },
      { type: 'approach', at: 2.5, min: 15, max: 30 },
      { type: 'blackout', at: 5, dur: 5, frac: 0.35 },
      { type: 'sound', id: 'knock', at: 9, where: 'behind', gain: 0.6 },
    ],
  },
  {
    n: 5,
    phase: 3,
    fx: [
      { type: 'sound', id: 'stage_2', at: 0.6, where: 'none', gain: 0.8 },
      { type: 'sound', id: 'breath_enemy_0', at: 3, where: 'behind', gain: 0.8 },
      { type: 'approach', at: 5, min: 16, max: 28 },
    ],
  },
  {
    n: 6,
    phase: 3,
    fx: [
      { type: 'voice', id: 'mid6', at: 1.5 },
      { type: 'sound', id: 'gramophone', at: 11, where: 'far', gain: 0.7 },
      { type: 'flicker', at: 2, dur: 1.4, frac: 0.7 },
    ],
  },
  {
    n: 7,
    phase: 3,
    fx: [
      { type: 'dim', at: 1, frac: 0.35 },
      { type: 'sound', id: 'fuse', at: 1, where: 'near' },
      { type: 'sound', id: 'wh_see', at: 5, where: 'behind', gain: 0.9 },
      { type: 'glitch', at: 5, dur: 0.8, amt: 0.7 },
    ],
  },
  {
    n: 8,
    phase: 4,
    fx: [
      { type: 'sound', id: 'stage_0', at: 0.4, where: 'none', gain: 1 },
      { type: 'sound', id: 'siren_near', at: 3, where: 'far', gain: 1 },
      { type: 'approach', at: 4, min: 18, max: 30 },
      { type: 'flicker', at: 3, dur: 1.8, frac: 0.8 },
    ],
  },
  {
    n: 9,
    phase: 4,
    fx: [
      { type: 'exit', at: 0.2 },
      { type: 'voice', id: 'exit', at: 0.9 },
      { type: 'sound', id: 'exit_open', at: 0.4, where: 'none', gain: 1 },
      { type: 'blackout', at: 2.5, dur: 2.5, frac: 0.7 },
      { type: 'sound', id: 'siren_near', at: 4, where: 'far', gain: 1 },
      { type: 'approach', at: 5, min: 24, max: 40 },
    ],
  },
];
