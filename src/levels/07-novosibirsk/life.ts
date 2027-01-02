import type { MotifId } from '../../world/kit-life';

/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */
export const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [
  // Nordstrasse
  ['schlitten', -54.05, -77.39, 1.7],
  ['schneezaun', -51.97, -77.29, 0.5],
  ['eimer', -49.97, -77.43, 2.6],
  ['holzstapel', -48.47, -77.46, 0.5],
  // Tanzplatz
  ['bank', 21.29, 52.25, -162.5],
  ['becher', 24.33, 51.41, -162.9],
  ['flasche', 20.56, 51.12, -135.8],
  ['korb', 25.01, 51.2, -164],
  // Suedrand
  ['reifen', -25.33, 79.5, 5.4],
  ['kohlen', -23.83, 79.44, 2.4],
  ['fassregen', -22.52, 79.21, 2.2],
  ['laterneholz', -21.81, 78.94, 4.9],
  // Theaterplatz West
  ['saeule', -23.72, -56.25, -90.1],
  ['bank', -23.42, -58, -90.6],
  ['korb', -23.33, -59.36, -89.1],
  ['zeitung', -24.47, -57.45, -123.1],
  // Theaterplatz Ost
  ['blumen', 23.29, -56.9, 89.2],
  ['aushang', 23.03, -55.93, 90],
  ['becher', 23.32, -57.95, 89.1],
  ['zigaretten', 25.08, -56.61, 39.5],
  // Rotes Prospekt
  ['hausnummer', -72.97, -33.8, 90],
  ['schlitten', -72.67, -33.02, 88.3],
  ['streu', -72.5, -34.72, 88.5],
  ['rad', -72.63, -31.4, 91.4],
  // Bibliothek
  ['zeitstapel', 39.16, -34.35, -89.2],
  ['bank', 39.08, -35.9, -90.5],
  ['fahrplan', 39.28, -31.9, -89.4],
  ['korb', 39.17, -37.26, -89.3],
  // Haus 40
  ['hausnummer', 77.97, -46.15, -90],
  ['blumenbrett', 77.97, -48.8, -90],
  ['schlitten', 77.67, -45.37, -91.1],
  ['holzstapel', 77.63, -47.25, -89.4],
  // Linie 8
  ['fahrplan', 18.2, -10.07, 180.6],
  ['flasche', 18.91, -11.49, 135.8],
  ['streuer', 20.65, -9.88, 180],
  ['gully', 20.6, -11.1, 196.7],
  // Unterfuehrung Sued
  ['kreidetafel', -26.5, 25.58, 179.5],
  ['zeitung', -25.68, 24.6, 161.7],
  ['handschuh', -26.96, 24.24, 167],
  // Hof Haus 5
  ['schach', -16.2, 38.77, -0.2],
  ['teppichrolle', -18.1, 38.47, -1.1],
  ['schneezaun', -13.85, 38.47, -1.1],
  ['eimer', -19.65, 38.37, 0.8],
  // Laderampe
  ['packkisten', 29, 46.72, 179.8],
  ['sackkarre', 30.63, 46.87, 179.2],
  ['palette', 31.9, 46.82, 178.7],
  ['konserven', 33.2, 47.02, 180.2],
  // Kuechenhof
  ['fassregen', 39.2, 37.65, 0.1],
  ['kohlen', 40.53, 37.8, 0.3],
  ['eimer', 38.17, 37.57, -1.8],
  ['korb', 41.74, 37.53, -0.6],
  // Waermebus
  ['reifen', 66.11, 54.37, -177.9],
  ['bank', 67.77, 54.44, -175.7],
  ['zigaretten', 66.9, 53.26, -154.6],
  ['becher', 69.12, 54.47, -176.6],
  // Haus 7
  ['hausnummer', -71.97, 28.59, 90],
  ['rad', -71.63, 27.5, 89.5],
  ['holzstapel', -71.63, 25.55, 91.2],
  ['schlitten', -71.67, 23.98, 88.2],
  // Haus 9
  ['blumenbrett', -8.76, 65.88, -176.6],
  ['hausnummer', -5.34, 65.68, -176.6],
  ['laterneholz', -6.98, 65.59, -176.3],
  ['streu', -4.33, 65.15, -175],
  // Busbahnhof
  ['kontrolluhr', 70.97, 68.57, -90],
  ['fahrplan', 70.78, 69.65, -88.3],
  ['bank', 70.58, 71.2, -90.9],
];
