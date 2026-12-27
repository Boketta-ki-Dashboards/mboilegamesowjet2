export type Difficulty = 'easy' | 'normal' | 'hard';
export interface DiffMods {
  sight: number;
  speed: number;
  react: number;
  search: number;
  /** Volle Blendung im Freien; in Gebaeuden kommt eine Sekunde dazu */ stun: number;
  drain: number;
  stamina: number;
  hint: boolean;
  /** Nur Erkundung: ausser Atem laesst er von einer fruehen Jagd ab, statt weiterzusuchen */ gentle: boolean;
  /** Wie oft er nach dem Verlust der Spur den anderen Ausgang nimmt; bei einem schon bekannten Fluchtweg immer */ cut: number;
  /** Ladung einer gefundenen Batterie. Seit ein Treffer 15 statt 10 kostet, reicht sie wieder fuer drei. */ cell: number;
}
export const DIFF: Record<Difficulty, DiffMods> = {
  easy: {
    sight: 0.75,
    speed: 0.92,
    react: 1.6,
    search: 0.75,
    stun: 2.8,
    drain: 0.6,
    stamina: 1.4,
    hint: true,
    gentle: true,
    cut: 0.25,
    cell: 50,
  },
  normal: { sight: 1, speed: 1, react: 1, search: 1.25, stun: 2.2, drain: 1, stamina: 1, hint: false, gentle: false, cut: 0.5, cell: 45 },
  hard: {
    sight: 1.2,
    speed: 1.05,
    react: 0.68,
    search: 1.75,
    stun: 1.8,
    drain: 1.35,
    stamina: 0.85,
    hint: false,
    gentle: false,
    cut: 0.75,
    cell: 38,
  },
};
/** Stufenwerte 0..9 nach gesammelten Plakaten. */
export interface StageParams {
  walk: number;
  chase: number;
  sight: number;
  /** Sekunden ungestoerten Blickkontakts auf mittlerer Entfernung, bis er reagiert */ react: number;
  lose: number;
  search: number;
  follow: number;
  seenLocker: number;
  hearing: number;
  knife: boolean;
  /** Sekunden Vollsprint, danach geht ihm kurz die Luft aus (er wird langsamer, bricht aber nicht ab) */ tire: number;
  /** Bedraengungsradius: so nah wird er immer aufmerksam, auch in einer Abklingzeit */ near: number;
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
  near: number,
): StageParams => ({ walk, chase, sight, react, lose, search, follow, seenLocker, hearing, knife, tire, near });
export const STAGES: StageParams[] = [
  S(0, 0, 0, 9, 0, 0, 99, 0, 0, false, 0, 0),
  S(1.35, 3.3, 28, 0.9, 1.2, 6, 30, 3, 0.5, false, 6, 5.5),
  S(1.6, 3.55, 26, 0.7, 1.5, 8, 22, 3.6, 0.8, false, 8, 8),
  S(1.7, 3.78, 20, 0.5, 1.9, 10, 25, 4, 0.9, false, 10, 9),
  S(1.8, 3.86, 21, 0.46, 2.1, 12, 22, 4.2, 1.0, false, 12, 9),
  S(1.9, 3.95, 22, 0.42, 2.4, 14, 19, 4.5, 1.05, true, 14, 9.5),
  S(2.0, 4.02, 23, 0.39, 2.7, 16, 17, 5, 1.1, true, 16, 10),
  // Im Finale bremst der erste Blitz nur noch; dafuer wird er ab Stufe 7 kaum noch schneller
  S(2.1, 4.03, 24, 0.36, 3.0, 18, 15, 6, 1.15, true, 18, 10),
  S(2.2, 4.04, 26, 0.32, 3.3, 20, 13, 6.5, 1.25, true, 21, 10.5),
  S(2.35, 4.05, 27, 0.3, 3.6, 20, 11, 7, 1.3, true, 24, 11),
];
