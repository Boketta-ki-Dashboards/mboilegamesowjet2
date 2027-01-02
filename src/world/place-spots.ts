import type { ThemeId } from './places';

/**
 * Plaetze der Nebenorte 0.16, zwei je Stadt. Gesucht mit tools/place-find.ts: frei von Strassen, Laufwegen der Aufgaben und
 * vorhandenen Dingen, die Hofmauern enden an wirklichen Hauswaenden. Wer durchs Haus, durchs Fenster oder ueber die Mauer geht,
 * spart den Umweg.
 */
export interface Spot {
  id: ThemeId;
  x: number;
  z: number;
  yaw: number;
  w: number;
  d: number;
  /** Hofmauer am Giebel: Laenge und Lage der niedrigen Stelle (Abstand vom Haus; negativ = keine) */ left: [number, number];
  right: [number, number];
}
const Q = Math.PI / 4,
  H = Math.PI / 2,
  s = (id: ThemeId, x: number, z: number, yaw: number, w: number, d: number, left: [number, number], right: [number, number]): Spot => ({
    id,
    x,
    z,
    yaw,
    w,
    d,
    left,
    right,
  });
export const SPOTS: Record<number, Spot[]> = {
  1: [s('trocken', -17, -8, Q, 6.8, 6.2, [3.5, 1.5], [3.95, 1.5]), s('kessel', -18.5, -56, 0, 7.6, 6.6, [3.5, 1.5], [3.5, 1.5])],
  2: [s('waerme', -27, -45, H, 7.6, 6.6, [10.7, 1.8], [3.95, 1.5]), s('proben', 60, 9, H, 6.8, 6.2, [5.3, 1.6], [8, 1.6])],
  3: [s('netzhaus', 39, -16.5, -Q, 7.6, 6.6, [5.75, 1.6], [6.2, 1.6]), s('fisch', -52.5, 25.5, Q, 7.6, 6.6, [6.2, 1.6], [7.1, 1.6])],
  4: [s('buecher', -20, 23.5, H, 7.6, 6.6, [4.4, 1.5], [10.25, 1.8]), s('klavier', -26, -44, 0, 7.6, 6.6, [3.95, 1.5], [10.7, 1.8])],
  5: [s('tischler', 50.5, 38.5, Q, 7.6, 6.6, [4.85, 1.5], [10.7, 1.8]), s('boote', -39.5, -72.5, Q, 7.6, 6.6, [10.7, 1.8], [3.5, 1.5])],
  6: [s('werkzeug', -67.5, 16.5, 0, 7.6, 6.6, [9.8, 1.8], [8, 1.6]), s('ecke', -1.5, 76.5, 0, 7.6, 6.6, [10.25, 1.8], [3.5, 1.5])],
  7: [s('uhren', -9.5, -23, Q, 7.6, 6.6, [7.1, 1.6], [7.55, 1.6]), s('foto', 32.5, 26.5, Q, 6.8, 6.2, [5.3, 1.6], [7.1, 1.6])],
  8: [s('geologen', -4, -28, H, 6.2, 5.8, [7.55, 1.6], [4.4, 1.5]), s('funk', 54.5, 44, 0, 7.6, 6.6, [10.25, 1.8], [10.25, 1.8])],
  9: [s('taucher', 51, -28.5, Q, 7.6, 6.6, [6.2, 1.6], [7.1, 1.6]), s('tee', -27, 7.5, Q, 6.8, 6.2, [5.75, 1.6], [6.65, 1.6])],
  10: [s('schuster', 6, 40.5, H, 7.6, 6.6, [7.1, 1.6], [3.5, 1.5]), s('requisite', 24, -21, H, 7.6, 6.6, [4.85, 1.5], [3.95, 1.5])],
  11: [s('verleih', 38.5, 23.5, H, 7.6, 6.6, [6.65, 1.6], [8.45, 2.7]), s('kueche', 10, -30.5, H, 7.6, 6.6, [6.2, 1.6], [7.55, 1.6])],
  12: [s('brot', -4, 26, 0, 7.6, 6.6, [9.8, 1.8], [7.55, 1.6]), s('teppich', -23.5, -58, H, 7.6, 6.6, [7.55, 1.6], [8, 1.6])],
  13: [s('buffet', -21.5, 31, H, 6.8, 6.2, [6.5, 1.6], [3.5, 1.5]), s('bahnmeister', 32.5, -51.5, 0, 6.2, 5.8, [5.3, 1.6], [4.4, 1.5])],
  14: [s('wein', -33, -6, Q, 6.8, 6.2, [5.3, 1.6], [6.2, 1.6]), s('segel', 46.5, 25.5, 0, 7.6, 6.6, [5.3, 1.6], [4.4, 1.5])],
  15: [s('toepfer', -38, -20, 0, 6.8, 6.2, [3.5, 1.5], [8.45, 2.7]), s('garkueche', 19, 29.5, 0, 6.2, 5.8, [6.5, 1.6], [6.65, 1.6])],
  16: [s('buecher', 5, -35.5, H, 7.6, 6.6, [8.45, 1.5], [8.45, 1.5]), s('foto', -61, 18.5, 0, 7.6, 6.6, [6.65, 1.5], [4.4, 1.5])],
  17: [s('funk', -61, -23.5, 0, 7.6, 6.6, [4.85, 1.5], [9.35, 1.5]), s('uhren', 57.5, 60.5, H, 7.6, 6.6, [3.5, 1.5], [10.25, 1.5])],
  18: [s('proben', 54.5, -1, 0, 7.6, 6.6, [6.65, 1.5], [7.55, 1.5]), s('garkueche', 39.5, 39.5, 0, 7.6, 6.6, [8, 2.7], [9.35, 1.5])],
  19: [s('walenki', 72, 28.5, 0, 7.6, 6.6, [9.8, 1.5], [7.55, 1.5]), s('wetter', -67.5, -49.5, H, 7.6, 6.6, [8, 1.5], [8, 1.5])],
  20: [s('druckerei', -36, 30, Q, 7.6, 6.6, [4.4, 1.5], [8, 1.5]), s('teestube', 13.5, 46.5, H, 7.6, 6.6, [3.5, 1.5], [7.55, 1.5])],
  21: [
    s('messtrupp', 33.5, -19, -Q, 7.6, 6.6, [8.9, 1.5], [9.35, 1.5]),
    s('gartenhaus', -77.5, 26, 0, 7.6, 6.6, [10.25, 1.5], [4.85, 1.5]),
  ],
};
