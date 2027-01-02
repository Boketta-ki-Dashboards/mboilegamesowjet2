import type { Duty } from './cast';
import type { Level } from './suspicion';
import type { WatchId } from './surveil';

/**
 * Wie der Staat in jeder Stadt arbeitet. Hier stehen nur Orte und Eigenheiten; das Verhalten selbst ist ueberall dasselbe
 * (bureau.ts). Die Regel der Stadt aus night.ts bleibt davon unberuehrt.
 */
export interface Post {
  x: number;
  y?: number;
  z: number;
  yaw: number;
  /** Ab dieser Verdachtsstufe besetzt */ min: Level;
  /** Kontrollstelle: Abstand, ab dem er anspricht */ check?: number;
  /** Fragt auch Unverdaechtige */ strict?: true;
  /** Beobachter mit Fernsicht (Treppen, Balkone, Fenster) */ far?: number;
  duty?: Duty;
}
export interface StateProfile {
  /** Dichte 0..1 innerhalb der Spanne des Schwierigkeitsgrads */ dense: number;
  posts: Post[];
  /** Raeume, in denen man nichts zu suchen hat */ closed?: RegExp;
  /** Bewachte Orte: Mitte und Radius. Wer dort mit Lampe herumsteht, faellt auf */ guarded?: [number, number, number][];
  /** Weitere Engstellen: Ort und Laufrichtung */ narrow?: [number, number, number, number][];
  /** Informanten lesen Spuren im Schnee */ tracks?: true;
  /** Beobachter hinter beleuchteten Fenstern */ windows?: true;
  /** Verdeckte Mitarbeiter gehen in der Menge mit */ crowd?: true;
  /** Laengere, seltenere Kontrollen */ long?: true;
  /** Ermittler und Miliz tauschen Sichtungen aus */ share?: true;
  /** Zwei Ermittler arbeiten zusammen */ team?: true;
  /** Verdeckte Mitarbeiter fragen als Haendler oder Personal */ guise?: 'trader' | 'staff';
  /** Mittlere Zahl der Auftritte des schwarzen Wagens je Nacht */ car: number;
  /** Strassen (Reihenfolge im Bauplan), auf denen Bahn oder Bus verkehren */ noCar?: number[];
  /** Ereignisse, die zu dieser Stadt gehoeren (surveil.ts) */ likes?: WatchId[];
  /** Feste Plaetze verdeckter Mitarbeiter unter den Bewohnern: x, z, Blickrichtung */ plants?: [number, number, number][];
}
const PROFILE: Record<number, StateProfile> = {
  // Beobachter an beleuchteten Fenstern, Informanten lesen die Fussspuren
  1: {
    dense: 0.45,
    tracks: true,
    windows: true,
    guarded: [[0, -14, 12]],
    posts: [
      { x: 13, z: -43, yaw: 0, min: 2 },
      { x: 46, z: -46, yaw: -0.6, min: 3 },
      { x: -24, z: 2, yaw: 1.6, min: 4 },
    ],
    likes: ['watcher', 'curtain'],
    car: 1.6,
  },
  // Werkstore: Wer hinein will, wird nach der Schicht gefragt
  2: {
    dense: 0.4,
    closed: /Проходная|Ремонтный цех|Трубный|Раздевалка/,
    posts: [
      { x: 46.4, z: 35.4, yaw: -1.2, min: 1, check: 6, strict: true },
      { x: 47, z: -14, yaw: 0, min: 2, check: 6 },
      { x: 60, z: -58, yaw: 0.4, min: 3, check: 6 },
    ],
    likes: ['check'],
    car: 1,
  },
  // Hafen: Fahrkarte und Reiseziel
  3: {
    dense: 0.5,
    closed: /склад/,
    posts: [
      { x: 38, z: -47, yaw: -1.5, min: 1, check: 6.5, strict: true },
      { x: -44, z: -44, yaw: 0.2, min: 2, check: 6 },
      { x: 66, z: 8, yaw: -1.2, min: 3 },
    ],
    likes: ['carWait', 'check'],
    car: 1.2,
  },
  // Zivilbeamte an Bruecken, Kanaelen und Hoefen
  4: {
    dense: 0.6,
    posts: [
      { x: -36, z: 4, yaw: 0, min: 1, check: 5 },
      { x: 38, z: -31, yaw: 3.1, min: 2, check: 5 },
      { x: 2, z: 4, yaw: 0.2, min: 3 },
      { x: -9, z: 36, yaw: 0, min: 3 },
    ],
    likes: ['cross', 'crack', 'lamp'],
    car: 1.4,
  },
  // Denkmaeler und Plaetze unter Beobachtung
  5: {
    dense: 0.5,
    guarded: [
      [-30, -39, 15],
      [0, -20, 12],
      [0, 36, 10],
    ],
    posts: [
      { x: -20, z: -31, yaw: 0.3, min: 1, far: 34 },
      { x: 26, z: -31, yaw: 0, min: 2 },
      { x: 12, y: 3.6, z: -60, yaw: 0, min: 3, far: 34 },
    ],
    likes: ['lamp', 'reader'],
    car: 1.6,
  },
  // Werksausweise, Haltestelle der Strassenbahn
  6: {
    dense: 0.6,
    closed: /цех|Тепловой узел|Заводоуправление/,
    posts: [
      { x: 57, z: 31, yaw: -1.2, min: 1, check: 6, strict: true },
      { x: 62, z: -22, yaw: -1.5, min: 2, check: 6 },
      { x: -8, z: -8, yaw: 0.8, min: 3 },
    ],
    likes: ['reader', 'booth'],
    noCar: [0],
    plants: [
      [61.4, -20, -1.5],
      [40, 34, 0.6],
    ],
    car: 1.2,
  },
  // Ermittler in der Pendlergruppe
  7: {
    dense: 0.75,
    crowd: true,
    posts: [
      { x: 24, z: -17, yaw: 0.2, min: 2 },
      { x: 52, z: 36, yaw: -2.4, min: 3, check: 5 },
      { x: -22, z: 16, yaw: 1.5, min: 3 },
    ],
    likes: ['badge', 'again'],
    noCar: [0],
    car: 1.8,
  },
  // Selten, dafuer lang und unangenehm
  8: {
    dense: 0.1,
    long: true,
    posts: [{ x: 41, z: -36, yaw: 0.3, min: 2, check: 7 }],
    likes: ['lamp', 'carShadow'],
    car: 0.8,
  },
  // Beobachter auf den Treppenabsaetzen, Kontrolle am Hafen
  9: {
    dense: 0.55,
    posts: [
      { x: 8, y: 10, z: -34, yaw: 0, min: 1, far: 40 },
      { x: -20, y: 5, z: 14, yaw: 0, min: 2, far: 36 },
      { x: -38, z: 58, yaw: 1.5, min: 1, check: 6, strict: true },
    ],
    likes: ['watcher', 'radio'],
    car: 0.8,
  },
  // Hoechste Dichte: mehrere Ermittler, Dienstwagen, abgestimmte Kontrollen
  10: {
    dense: 1,
    team: true,
    closed: /архив/i,
    guarded: [[-6, -26, 13]],
    posts: [
      { x: -14, z: 12, yaw: 3.1, min: 1 },
      { x: 4, z: -20, yaw: 0, min: 1, far: 30 },
      { x: 55, z: -34, yaw: 0.4, min: 2, check: 5.5 },
      { x: -44, z: -18, yaw: 0.8, min: 2, check: 5.5 },
    ],
    likes: ['carWait', 'carShadow', 'check'],
    car: 2.6,
  },
  // Zivile Mitarbeiter im Sanatorium
  11: {
    dense: 0.6,
    guise: 'staff',
    posts: [
      { x: -4, z: 3, yaw: 0, min: 1, duty: 'covert' },
      { x: 30, z: -2, yaw: 0.3, min: 2, check: 5 },
      { x: 12, z: 25, yaw: 3.1, min: 3 },
    ],
    likes: ['crack', 'ring', 'reader'],
    car: 1,
  },
  // Beobachtung von oben, Kontrollen an den Stationen
  12: {
    dense: 0.5,
    posts: [
      { x: -2, z: 38, yaw: 0, min: 1, check: 5 },
      { x: 6, y: 10.5, z: -23, yaw: 0, min: 2, far: 36 },
      { x: 20, y: 5, z: 6, yaw: 0, min: 2, far: 32 },
    ],
    likes: ['watcher', 'radio'],
    car: 1,
  },
  // Dokumentenkontrolle am Bahnhof
  13: {
    dense: 0.6,
    posts: [
      { x: 5, z: 27.5, yaw: 0.2, min: 1, check: 6, strict: true },
      { x: 12, z: -11.6, yaw: -1.5, min: 2, check: 5 },
      { x: -20, z: 32, yaw: 0.6, min: 3 },
    ],
    likes: ['check', 'reader'],
    car: 1,
  },
  // Ermittler und beide Milizbeamte tauschen Sichtungen aus
  14: {
    dense: 0.5,
    share: true,
    posts: [
      { x: 14, z: 6, yaw: 0, min: 1 },
      { x: -14, z: -40, yaw: 1.5, min: 2, check: 5.5 },
      { x: 4, z: 34, yaw: -1.2, min: 3 },
    ],
    likes: ['radio', 'hush'],
    car: 0.8,
  },
  // Vermeintliche Haendler fragen auf dem Markt
  15: {
    dense: 0.8,
    guise: 'trader',
    // Zwischen den Marktstaenden
    narrow: [
      [0, 14, 0, 1],
      [-14, 20, 1, 0],
      [16, 8, 1, 0],
      [29, 10, 0, 1],
    ],
    posts: [
      { x: 0, z: 20, yaw: 0, min: 1, duty: 'covert' },
      { x: 30, z: 2, yaw: 1.5, min: 2, check: 5.5 },
      { x: -20, z: 30, yaw: 1.4, min: 3 },
    ],
    likes: ['hush', 'badge'],
    car: 0.8,
  },
  // Maenner in Zivil an den Haltestellen und am Ufer; die Volga kommt selten ueber das Pflaster
  16: {
    dense: 0.65,
    windows: true,
    closed: /Vozovna|Měnírna/,
    narrow: [
      [8.8, 28, 0, 1],
      [-41, -18, 0, 1],
      [43.4, 28, 0, 1],
    ],
    posts: [
      { x: 2.4, z: 13.6, yaw: 3.1, min: 1 },
      { x: -40, z: 3.4, yaw: 0, min: 2, check: 5.5 },
      { x: -2, z: -29.5, yaw: 0, min: 2, far: 26 },
      { x: 14, z: 47, yaw: 3.1, min: 3, check: 5.5 },
    ],
    likes: ['reader', 'booth', 'watcher'],
    car: 0.7,
  },
  // Ein Ermittler mit Kopfhoerern; Posten an den Bruecken, der Dienstwagen faehrt den Prospekt ab
  17: {
    dense: 0.7,
    closed: /Радиоцентр/,
    guarded: [[-36, -58, 11]],
    narrow: [
      [-22, -19, 0, 1],
      [-46, -19, 0, 1],
      [18.4, -24, 0, 1],
    ],
    posts: [
      { x: 14.6, z: 13, yaw: 1.6, min: 1 },
      { x: 34, z: -46, yaw: 0, min: 2, check: 5.5 },
      { x: -15, z: 13.4, yaw: -1.6, min: 2, far: 30 },
      { x: 46, z: 58, yaw: 3.1, min: 3, check: 5.5 },
    ],
    likes: ['radio', 'watcher', 'carWait'],
    car: 1.6,
  },
  // Werkschutz statt Spitzel: wenige Zivile an der Strasse, dafuer bewachtes Tor und gesperrte Anlagen
  18: {
    dense: 0.55,
    guise: 'staff',
    closed: /Блок|Архив|Компрессорная/,
    guarded: [[42, -24, 10]],
    narrow: [
      [18, -30, 0, 1],
      [-28, -30, 0, 1],
      [-22, 20, 0, 1],
    ],
    posts: [
      { x: -44.6, z: 11, yaw: -1.6, min: 1, check: 5 },
      { x: -25, z: 4.4, yaw: 1.6, min: 2, far: 28 },
      { x: 21, z: 5, yaw: -1.6, min: 2 },
      { x: -56.4, z: -40, yaw: 1.6, min: 3, check: 5.5 },
    ],
    likes: ['badge', 'watcher', 'carShadow'],
    car: 1.2,
  },
  // Omsk: Kontrolle an der Brueckenauffahrt, Spitzel im Flussbahnhof, Informanten lesen Spuren
  19: {
    dense: 0.55,
    tracks: true,
    windows: true,
    posts: [
      { x: -36, z: -29, yaw: 1.6, min: 1, check: 6 },
      { x: 18, z: 33, yaw: 3.1, min: 2 },
      { x: -37, z: -66, yaw: -1.2, min: 3, check: 6, strict: true },
      { x: -33, z: 18, yaw: 1.5, min: 2, far: 30 },
    ],
    likes: ['watcher', 'curtain', 'carWait'],
    car: 1.3,
  },
  // Kasan: Die Kontrollstellen stellt die Regel der Stadt; dazu Spitzel, Fensterbeobachter und der schwarze Wagen
  20: {
    dense: 0.8,
    windows: true,
    share: true,
    guise: 'trader',
    closed: /Серый дом|Совет Министров/,
    guarded: [[63, -35, 9]],
    posts: [{ x: -4, z: 47, yaw: -1.5, min: 3, far: 32 }],
    likes: ['watcher', 'carShadow', 'carWait', 'curtain', 'radio'],
    car: 2.6,
  },
};
export const profile = (n: number): StateProfile => PROFILE[n] ?? { dense: 0.5, posts: [], car: 0 };
