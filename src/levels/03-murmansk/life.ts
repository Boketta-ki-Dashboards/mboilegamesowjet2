import type { MotifId } from '../../world/kit-life';

/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */
export const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [
  // Hafenrampe
  ['reifen', 64.87, -22, 91],
  ['bock', 64.72, -23.55, 88.6],
  ['schacht', 66.43, -21.06, 136.3],
  // Oberer Westrand
  ['schlitten', -81.67, 62, 90.5],
  ['kohlen', -81.4, 63.48, 88.2],
  ['eimer', -81.63, 64.88, 88.1],
  ['hausnummer', -81.97, 67.14, 90],
  // Vor dem Hafenamt
  ['bank', 63.58, -51.75, -90.1],
  ['ausweisbrett', 63.97, -54.75, -90],
  ['korb', 63.67, -53.11, -90.6],
  ['zigaretten', 62.31, -50.91, -142.3],
  // Obere Strasse
  ['hausnummer', -30.84, 59.97, 180],
  ['bank', -35.2, 59.58, 179.6],
  ['schlitten', -36.83, 59.67, 180],
  ['blumenbrett', -40.85, 59.97, 180],
  ['korb', -37.81, 59.67, 180.7],
  // Haus 14
  ['hausnummer', 47.55, 60.74, 177.1],
  ['rad', 50.57, 60.55, 175.8],
  ['holzstapel', 52.52, 60.65, 178.9],
  ['zigaretten', 47.56, 59.17, 196.5],
  // Haltestelle oben
  ['fahrplan', 22.4, 40.77, 1.9],
  ['zeitung', 23.43, 42.66, 26.8],
  ['streu', 21.08, 41.05, -1.6],
  ['korb', 23.31, 40.88, -0.9],
  // Hangtreppe
  ['streuer', -3.79, 28.3, 90],
  ['schneezaun', -3.35, 26.25, 89.7],
  ['handschuh', -1.57, 28.85, 107.1],
  ['laterneholz', -3.6, 29.15, 89.4],
  // Haus der Seeleute
  ['aushang', 36.8, 14.08, 92.3],
  ['saeule', 37.53, 14.95, 90.4],
  ['bank', 37.3, 16.72, 90.7],
  ['netze', 37.58, 18.66, 94.2],
  // Platz am Anker
  ['schach', -43.38, 21.8, 92],
  ['becher', -43.83, 23.05, 90.3],
  ['bank', -43.73, 19.9, 91.7],
  ['kreidetafel', -43.73, 18.35, 91],
  // Mittlere Strasse
  ['gully', -52.11, 3.81, -177.8],
  ['schacht', -54.2, 4.11, -222.5],
  ['streu', -53, 4.9, -178.9],
  ['flasche', -52.95, 3.87, -168.7],
  // Mittlere Strasse Ost
  ['fassregen', 47.06, 4.92, -10.5],
  ['palette', 45.84, 4.8, -12.9],
  ['rad', 44.16, 4.26, -9.6],
  ['strassenschild', 42.72, 3.81, -11.3],
  // Netzlager
  ['netze', -50.89, -24.08, 98],
  ['tau', -50.63, -22.5, 98.7],
  ['sackkarre', -51.23, -25.52, 100.5],
  ['eimer', -50.68, -21.28, 100],
  // Stapelhof
  ['packkisten', -21.5, -14.92, 181.3],
  ['trommel', -19.6, -15.12, 179.4],
  ['palette', -18.05, -14.82, 178.7],
  ['konserven', -16.75, -14.62, 179.6],
  // Kai West
  ['poller', -56.46, -52.46, -3.5],
  ['tau', -57.4, -52.12, -0.1],
  ['kranhaken', -55.54, -52.17, 0],
  ['netze', -53.94, -52.02, -0.6],
  // Kai Mitte
  ['poller', -21.18, -51.48, -2.4],
  ['boot', -23.12, -51.02, -3.1],
  ['tau', -25.41, -51.23, -2.7],
  ['fassregen', -26.53, -51.44, -0.9],
  // Funkhaus
  ['isolatoren', 24.1, -22.99, 0.3],
  ['trommel', 25.61, -22.62, 0.3],
  ['kofferradio', 26.95, -23.17, -0.6],
  ['schneezaun', 28.95, -23.09, 2],
  // Kai Ost
  ['poller', 20.5, -51.45, -1.5],
  ['netze', 19.27, -51.08, 1.7],
  ['reifen', 21.43, -51.13, -0.1],
  ['laterneholz', 18.07, -51.48, 1.8],
];
