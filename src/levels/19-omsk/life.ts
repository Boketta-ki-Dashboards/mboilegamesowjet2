import type { MotifId } from '../../world/kit-life';

/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */
export const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [
  // Haltestelle Sued
  ['fahrplan', -1.55, 64.48, 178.6],
  ['bank', 0, 64.28, 180.2],
  ['korb', 1.36, 64.37, 178.8],
  ['streu', 2.49, 64.21, 180.1],
  // Holzgasse West
  ['holzstapel', 27.57, 67.45, 175.7],
  ['schlitten', 29.15, 67.57, 178.2],
  ['eimer', 30.32, 67.59, 175.7],
  ['rad', 31.87, 67.67, 177.2],
  // Holzgasse Ost
  ['holzstapel', 60.62, 54.32, -0.7],
  ['schneezaun', 58.22, 54.32, -2],
  ['fassregen', 62.04, 54.45, -1.4],
  ['laterneholz', 62.78, 54.25, -1.1],
  // Hinterhof
  ['holzstapel', 45.59, 76.02, 2.2],
  ['kohlen', 47.4, 76.21, 2.6],
  ['schlitten', 48.87, 75.91, -0.7],
  ['eimer', 50.04, 75.93, -0.8],
  // Feuerwache
  ['poller', -1.75, 10.5, -88.6],
  ['aushang', -1.53, 9.61, -90],
  ['bank', -1.92, 11.78, -89.6],
  ['eimer', -1.87, 13.33, -91.1],
  // Gastronom
  ['kreidetafel', -5.02, -12, -90.8],
  ['packkisten', -5.27, -10.35, -88.3],
  ['korb', -4.93, -8.89, -90.2],
  ['flasche', -6.26, -12.51, -103.1],
  // Kaufmannshaus
  ['hausnummer', -23.37, -7.8, 90],
  ['zeitung', -22.18, -9.04, 112.8],
  ['rad', -23.03, -6.65, 88.6],
  ['zigaretten', -21.39, -8.63, 95.4],
  // Flussbahnhof
  ['fahrplan', -38.85, 39.22, -0.2],
  ['aushang', -43.15, 39.03, 0],
  ['bank', -41.15, 39.42, 1.1],
  ['korb', -42.51, 39.33, 1],
  // Uferseite
  ['bank', -51.8, 29.47, 95.6],
  ['schneezaun', -51.95, 27.02, 96.5],
  ['poller', -52.32, 25.31, 93.3],
  // Theaterplatz
  ['saeule', 22.4, 3.22, 0.4],
  ['aushang', 21.4, 2.53, 0],
  ['blumenbrett', 19.6, 2.53, 0],
  ['zigaretten', 22.89, 4.34, 39.8],
  // Hinter dem Theater
  ['packkisten', 29.95, -13.17, 179.7],
  ['kohlen', 31.9, -13.09, 181.9],
  ['streuer', 28.9, -12.53, 180],
  ['eimer', 33.3, -12.87, 180.1],
  // Mastskaja
  ['palette', 63.93, 2.2, -91.3],
  ['trommel', 63.63, 0.65, -88.1],
  ['reifen', 63.93, 3.6, -88.9],
  ['kranhaken', 63.98, -0.8, -89.9],
  // Mastskaja Nord
  ['kohlen', 73.15, -12.59, -180.7],
  ['fassregen', 74.47, -12.44, -178.6],
  ['sackkarre', 75.47, -12.52, -180.7],
  // Neubau Hof
  ['teppichrolle', 36.65, -57.53, 0.5],
  ['schlitten', 38.27, -57.67, -1.5],
  ['hausnummer', 37.55, -57.97, 0],
  ['bank', 39.9, -57.58, 0.6],
  // Neubau Ost
  ['hausnummer', 71.97, -61.7, -90],
  ['korb', 71.67, -60.94, -89.6],
  ['streu', 71.51, -59.8, -89.6],
  ['rad', 71.63, -58.03, -89],
  // Garagen
  ['reifen', -23.7, -76.48, -1.7],
  ['holzstapel', -25.3, -76.68, 1.1],
  ['fassregen', -22.58, -76.6, 1.8],
  // Posthof
  ['strassenschild', -45.63, -66.5, 91.4],
  ['streuer', -45.82, -65.76, 90],
  ['bock', -45.43, -67.9, 88.6],
];
