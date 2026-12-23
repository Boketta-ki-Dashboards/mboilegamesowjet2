export type Difficulty = 'easy' | 'normal' | 'hard';
export interface DiffMods {
  sight: number;
  speed: number;
  react: number;
  search: number;
  stun: number;
  drain: number;
  stamina: number;
  hint: boolean;
}
export const DIFF: Record<Difficulty, DiffMods> = {
  easy: { sight: 0.75, speed: 0.92, react: 1.6, search: 0.7, stun: 2.4, drain: 0.6, stamina: 1.4, hint: true },
  normal: { sight: 1, speed: 1, react: 1, search: 1, stun: 1.8, drain: 1, stamina: 1, hint: false },
  hard: { sight: 1.2, speed: 1.05, react: 0.68, search: 1.35, stun: 1.5, drain: 1.35, stamina: 0.85, hint: false },
};
/** Stufenwerte 0..9 nach gesammelten Plakaten. */
export interface StageParams {
  walk: number;
  chase: number;
  sight: number;
  react: number;
  lose: number;
  search: number;
  follow: number;
  seenLocker: number;
  hearing: number;
  knife: boolean;
  /** Sekunden, nach denen eine Jagd ohne Zugriff abbricht */ tire: number;
}
const S = (
  walk: number,
  chase: number,
  sight: number,
  react: number,
  lose: number,
  search: number,
  follow: number,
  seenLocker: number,
  hearing: number,
  knife: boolean,
  tire: number,
): StageParams => ({ walk, chase, sight, react, lose, search, follow, seenLocker, hearing, knife, tire });
export const STAGES: StageParams[] = [
  S(0, 0, 0, 9, 0, 0, 99, 0, 0, false, 0),
  S(1.35, 3.1, 24, 1.6, 1.2, 6, 30, 3, 0.5, false, 5),
  S(1.5, 3.3, 22, 1.4, 1.4, 7, 24, 3.4, 0.7, false, 6),
  S(1.6, 3.6, 18, 1.1, 1.6, 9, 26, 3.8, 0.8, false, 12),
  S(1.7, 3.7, 19, 1.0, 1.8, 11, 23, 4, 0.9, false, 15),
  S(1.8, 3.82, 20, 0.9, 2.1, 13, 20, 4.2, 1.0, true, 19),
  S(1.9, 3.92, 21, 0.8, 2.4, 15, 17, 4.4, 1.1, true, 23),
  S(2.0, 4.0, 23, 0.7, 2.9, 18, 15, 6.5, 1.15, true, 28),
  S(2.1, 4.1, 25, 0.6, 3.3, 20, 13, 7, 1.25, true, 34),
  S(2.3, 4.2, 27, 0.5, 3.6, 20, 11, 7, 1.3, true, 40),
];
