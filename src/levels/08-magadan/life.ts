import type { MotifId } from '../../world/kit-life';

/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */
export const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [
  // Nordhang
  ['hausnummer', -36.34, -71.7, 5.7],
  ['schneezaun', -32.86, -71.61, 7.2],
  ['kohlen', -30.56, -71.72, 6.6],
  ['rad', -28.74, -72.13, 4.6],
  // Uferzaun
  ['netze', -58.74, -30.84, 80.5],
  ['tau', -58.48, -32.42, 81],
  ['poller', -58.69, -33.4, 82.4],
  // Strasse zum Depot
  ['bock', 10.39, 28.85, 84],
  ['streuer', 10.12, 27.82, 83.1],
  ['bank', 10.17, 30.74, 81.4],
  ['korb', 9.91, 32.08, 84.5],
  // Haltestelle
  ['fahrplan', -53.92, 48.67, 26.9],
  ['schneezaun', -52.02, 48, 26.9],
  ['flasche', -51.61, 49.7, 52.8],
  // Hafenstrasse 3
  ['hausnummer', -20.53, 59.97, 180],
  ['schlitten', -18.67, 59.67, 178.8],
  ['holzstapel', -15.75, 59.63, 178.8],
  ['schneezaun', -13.35, 59.53, 180.8],
  ['korb', -21.31, 59.67, 180],
  // Hafenstrasse 11
  ['hausnummer', 34.92, 68.32, -177.1],
  ['rad', 33.84, 68.03, -177.7],
  ['kohlen', 31.98, 67.9, -179.1],
  ['blumenbrett', 29.11, 68.61, -177.1],
  // Depot
  ['reifen', 1.93, 21.61, 174.5],
  ['fassregen', 0.8, 21.6, 173.3],
  ['trommel', -0.42, 21.03, 171.9],
  ['sackkarre', -1.78, 21.22, 172.3],
  // Platz
  ['bank', -4.03, -11.94, -75.5],
  ['saeule', -5.04, -14.73, -74.5],
  ['streu', -5.19, -16.27, -74.1],
  ['zeitung', -5.33, -11.9, -110.3],
  // Kulturhaus
  ['aushang', -10.85, -35.47, 0],
  ['bank', -9.75, -35.08, 0.2],
  ['korb', -8.09, -35.17, 1.1],
  ['zigaretten', -8.12, -33.59, -12.1],
  // Gedeckter Gang
  ['handschuh', 11.85, -43.6, 145.6],
  ['laterneholz', 10.22, -44, 90.1],
  ['eimer', 10.37, -46.6, 88.5],
  // Lieferhof
  ['konserven', 21.28, -65.57, 1.3],
  ['packkisten', 22.93, -65.31, -0.7],
  ['schlitten', 24.65, -65.68, 0.1],
  ['palette', 26.03, -65.47, -0.8],
  // Hinter dem Lager
  ['fassregen', 12.45, -67.27, -88.4],
  ['kohlen', 12.27, -68.59, -89.5],
  ['holzstapel', 12.46, -70.39, -89.8],
  ['leiter', 12.88, -66.44, -88.9],
  // Polizeiwache
  ['schneezaun', -42.84, -29.31, -175.6],
  ['strassenschild', -40.88, -29.18, -177.9],
  ['isolatoren', -39.7, -29.5, -178],
  // Suedhang
  ['hausnummer', 70.16, 32.09, -96.9],
  ['schlitten', 69.95, 31.28, -96.3],
  ['teppichrolle', 69.58, 33.18, -98.1],
  ['schacht', 68.53, 31.64, -95.7],
  // Trasse
  ['schneezaun', 62.51, -52.18, -135.5],
  ['bock', 60.57, -50.16, -136.4],
  ['isolatoren', 59.4, -49.07, -136.4],
  ['gully', 61.58, -52.24, -183.4],
  // Fischmarkt
  ['tau', -38.18, 12.99, 151],
  ['kreidetafel', -39.32, 12.56, 149],
  // Windzaun
  ['schneezaun', 45.53, -17.59, -98.6],
  ['laterneholz', 46, -19.24, -97.7],
];
