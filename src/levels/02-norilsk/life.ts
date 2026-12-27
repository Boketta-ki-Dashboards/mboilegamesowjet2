import type { MotifId } from '../../world/kit-life';

/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */
export const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [
  // Rohrtrasse Nord
  ['schneezaun', -76.52, -72.91, 4.1],
  ['isolatoren', -78.66, -72.7, 5.4],
  ['bock', -80.26, -72.59, 7.5],
  ['kohlen', -81.98, -72.24, 4.9],
  // Werksstrasse
  ['gully', 72.61, 22.44, -33.1],
  ['schacht', 71.23, 22.24, 19],
  ['streu', 69.93, 20.39, -6.9],
  ['poller', 68.91, 20, -9.2],
  // Vor Tor 4
  ['laterneholz', 50.1, -83.7, -0.9],
  ['reifen', 49.2, -83.35, -1],
  ['eimer', 48, -83.56, 1.4],
  ['bank', 46.45, -83.52, -0.9],
  // Kantine
  ['bank', -52.83, 57.64, 93.4],
  ['kreidetafel', -52.76, 59.18, 94.1],
  ['korb', -52.8, 60.1, 90.9],
  ['zigaretten', -51.58, 56.8, 39.4],
  ['packkisten', -52.39, 61.54, 94.3],
  // Hof Haus 7
  ['schlitten', -71.67, 9.83, 88.8],
  ['hausnummer', -71.97, 13.51, 90],
  ['schneezaun', -71.53, 11.9, 89.4],
  ['holzstapel', -71.63, 14.75, 92],
  // Hof Haus 9
  ['schach', -49.7, -27.23, -1.6],
  ['blumenbrett', -45.4, -27.97, 0],
  ['streu', -48.03, -27.5, 1.1],
  ['eimer', -51.15, -27.63, -0.6],
  ['kohlen', -46.4, -27.4, -1],
  // Kulturhaus
  ['saeule', -17.09, -23.41, 86.9],
  ['aushang', -17.85, -20.13, 88.9],
  ['bank', -17.43, -21.67, 89.3],
  ['korb', -17.44, -25.28, 90],
  ['zeitung', -16.11, -23.9, 123.4],
  // Haus 11
  ['hausnummer', -38.05, -69.97, 0],
  ['schlitten', -38.83, -69.67, 0.4],
  ['teppichrolle', -36.9, -69.53, 0],
  ['rad', -40.45, -69.63, -1.7],
  // Rohrbruecke
  ['manometer', -41.27, -69.97, 0],
  ['isolatoren', -42.45, -69.53, 1.9],
  ['trommel', -43.95, -69.13, 0.4],
  ['handschuh', -41.25, -68.54, -60.4],
  ['schacht', -40.52, -68.61, -22],
  // Pumpenhaus
  ['manometer', 48.15, -26.67, 0],
  ['eimer', 47.45, -26.33, 1.3],
  ['palette', 49.05, -26.13, 1.4],
  ['streuer', 45, -26.67, 0],
  // Wartungshof
  ['werkbank', 40.2, -40.2, 92],
  ['trommel', 40.57, -38.35, 88.8],
  ['fassregen', 40.15, -37.08, 91.2],
  ['reifen', 40.27, -35.95, 89.2],
  ['sackkarre', 40.22, -34.77, 91.9],
  // Werksweg
  ['schneezaun', 66.53, -53.5, -88.4],
  ['gleisbock', 66.63, -55.35, -92],
  ['bock', 66.58, -51.15, -89.8],
  ['laterneholz', 66.78, -56, -91],
  // Halle 2
  ['packkisten', 69.3, -39.33, -0.8],
  ['kohlen', 71.25, -39.4, -0.1],
  ['palette', 72.85, -39.43, 0.3],
  // Pforte
  ['ausweisbrett', 24.38, 9.88, -87.1],
  ['kontrolluhr', 24.43, 10.89, -87.1],
  ['zigaretten', 22.76, 7.68, -147.2],
  ['korb', 24, 8.27, -89.1],
  // Sinterhalle
  ['sackkarre', 58.38, 31.92, -175],
  ['palette', 59.65, 31.79, -175.8],
  ['reifen', 57.21, 31.94, -176.9],
  ['gully', 56.85, 30.55, -173.9],
  ['trommel', 55.74, 31.73, -174.6],
  // Hof Haus 5
  ['hausnummer', -11.68, 67.65, -173.1],
  ['holzstapel', -13.87, 67.57, -173.6],
  ['schlitten', -15.43, 67.8, -172.5],
  ['flasche', -11.95, 66.56, -119],
  ['blumenbrett', -18.05, 68.41, -173.1],
  // Platz
  ['bank', -15.57, 14.41, 139.2],
  ['becher', -16.65, 13.59, 140.7],
  ['strassenschild', -17.35, 13.11, 137.3],
  ['streu', -18.13, 12.06, 138.2],
];
