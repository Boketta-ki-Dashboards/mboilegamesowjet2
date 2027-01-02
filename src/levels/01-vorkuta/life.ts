import type { MotifId } from '../../world/kit-life';

/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */
export const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [
  // Bastschuhgasse
  ['bank', 20.2, 40.31, 99.9],
  ['korb', 20.33, 41.67, 100.1],
  ['streu', 19.99, 38.54, 98.7],
  ['zigaretten', 20.89, 38.96, 39.2],
  // Platz vor dem Klub
  ['becher', 13.43, -32.55, -90.4],
  ['streuer', 13.72, -33.47, -90],
  // Vor dem Busbahnhof
  ['schneezaun', 87.88, -63.55, 177.6],
  ['strassenschild', 89.83, -63.27, 177.6],
  ['kohlen', 91.19, -63.61, 180.6],
  // Hof Haus 12
  ['bank', -39.55, 55.58, 181.9],
  ['schlitten', -41.17, 55.67, 179.7],
  ['hausnummer', -43.51, 55.97, 180],
  ['korb', -42.16, 55.67, 181.3],
  ['schneezaun', -45.32, 55.53, 180.7],
  // Hof Haus 14
  ['schach', -63.23, 23.55, 90.8],
  ['holzstapel', -63.63, 25.4, 88.1],
  ['schlitten', -63.67, 22.03, 90.5],
  ['eimer', -63.63, 26.9, 91.3],
  ['blumenbrett', -63.97, 19.35, 90],
  // Vor dem Wohnheim
  ['rad', -53.14, -8.68, 49.3],
  ['aushang', -54.19, -8, 48.7],
  ['zigaretten', -51.19, -8.19, 23.3],
  ['streu', -56, -5.24, 49.3],
  ['kohlen', -57, -3.95, 48.1],
  // Heizleitung Nordwest
  ['manometer', -54.12, -36.89, 137],
  ['schacht', -53.16, -37.48, 183.1],
  ['trommel', -55.89, -39.69, 135.5],
  ['handschuh', -52.14, -37.86, 190.5],
  // Kulturhaus West
  ['saeule', -7.7, -49.28, -1.5],
  ['aushang', -3.5, -49.97, 0],
  ['bank', -5.95, -49.58, 1.2],
  ['korb', -4.59, -49.67, -0.7],
  ['zigaretten', -7.69, -48.37, -38.1],
  // Kulturhaus Ost
  ['fahrplan', 25.22, -51.7, 88.1],
  ['streuer', 25.03, -52.64, 90],
  ['schneezaun', 25.47, -54.6, 89.8],
  ['kreidetafel', 25.42, -50.6, 89.3],
  // Leninstrasse
  ['hausnummer', 50.7, -16.8, -92.9],
  ['strassenschild', 50.48, -16.22, -92.1],
  ['gully', 48.73, -21.49, -141.1],
  ['korb', 50.56, -20.08, -92.7],
  ['zeitung', 49.71, -19.71, -122.9],
  // Milchhof
  ['sackkarre', 61.74, 33.1, -113.3],
  ['packkisten', 60.92, 34.51, -115.1],
  ['streu', 60.3, 36.29, -114.3],
  ['eimer', 59.87, 37.55, -115.4],
  // Anlieferung
  ['schneezaun', 68.07, 14.68, 174.8],
  ['schacht', 71.56, 13.26, 117.4],
  ['reifen', 70.18, 14.7, 175.5],
  ['bock', 71.72, 14.94, 177.8],
  // Hof Haus 9
  ['teppichrolle', 5.93, 32.79, -79.2],
  ['schlitten', 5.81, 31.16, -80.1],
  ['fassregen', 6.19, 34.24, -79.9],
  ['hausnummer', 7.02, 36.77, -80.8],
  ['flasche', 5.25, 34.05, -44.2],
  // Hof Haus 3
  ['holzstapel', 63.32, 57.51, -30.4],
  ['rad', 65.04, 58.45, -29.6],
  ['schach', 66.51, 59.71, -27.7],
  ['blumenbrett', 62.25, 56.54, -28.6],
  // Busbahnhof
  ['bank', 61.9, -77.07, 179.5],
  ['fahrplan', 60.35, -76.87, 180.7],
  ['zigaretten', 62.59, -78.46, 245.6],
  ['korb', 59.44, -76.98, 181.3],
  // Garagen Sued
  ['reifen', 5.52, 76.02, -178.1],
  ['werkbank', 3.83, 76.2, -178.5],
  ['laterneholz', 2.55, 76.55, -178.1],
  ['kohlen', 1.43, 76.24, -176.5],
  // Zechenweg
  ['isolatoren', -67.51, -52.4, -61.9],
  ['trommel', -68.6, -53.5, -60],
  ['schneezaun', -66.45, -50.53, -61.1],
  ['bock', -69.06, -55.2, -58.4],
];
