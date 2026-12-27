import type { MotifId } from '../../world/kit-life';

/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */
export const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [
  // Boulevard Mitte
  ['bank', -19.22, 50.75, -90],
  ['korb', -19.13, 49.39, -89.7],
  ['zeitung', -20.59, 53.9, -146.6],
  ['handschuh', -20.9, 51.73, -25.8],
  // Nordostecke
  ['gully', 59.65, -34.62, 32.6],
  ['streu', 58.31, -32.37, 88.5],
  ['poller', 58.12, -34.19, 86.8],
  ['flasche', 59.62, -32.57, 121.8],
  // Suedstrasse
  ['rad', 31.77, 78, 90],
  ['holzstapel', 31.77, 79.95, 90.2],
  ['hausnummer', 31.43, 79.14, 90],
  ['eimer', 31.77, 81.45, 88.8],
  // Boulevard 9
  ['bank', -63.3, 68.58, 178.5],
  ['hausnummer', -64.64, 68.97, 180],
  ['zeitung', -64.21, 67.72, 117.7],
  ['korb', -61.94, 68.67, 179.1],
  ['schlitten', -60.95, 68.67, 181.5],
  // Boulevard 7
  ['schach', -50, 32.27, 0.9],
  ['blumenbrett', -53.4, 31.53, 0],
  ['rad', -48.1, 31.87, -0.7],
  ['hausnummer', -50.82, 31.53, 0],
  // Gorkistrasse 14
  ['hausnummer', 4, 33.03, 0],
  ['teppichrolle', 2.85, 33.47, -1.9],
  ['streu', 4.92, 33.49, 0.3],
  ['holzstapel', 0.9, 33.37, 1.3],
  // Haus 16
  ['hausnummer', 72.97, 36.86, -90],
  ['schlitten', 72.67, 34.23, -88.8],
  ['blumenbrett', 72.97, 37.65, -90],
  ['gully', 71.28, 34.34, -30.4],
  // Haus 5
  ['rad', 7.7, 68.63, 181.9],
  ['fassregen', 9.18, 68.56, 181],
  ['eimer', 6.15, 68.63, 181],
  ['zigaretten', 9.03, 67.41, 236.2],
  // Limonade
  ['becher', 42.2, 45.18, 23.7],
  ['flasche', 43.48, 46.63, 74.5],
  ['kreidetafel', 43.07, 44.93, 20.8],
  ['korb', 41.55, 45.46, 21.2],
  // Metro
  ['saeule', -42.45, -35.22, 181.6],
  ['fahrplan', -43.75, -34.72, 181.8],
  ['zeitung', -41.06, -36.13, 167.6],
  ['poller', -44.58, -34.75, 178.3],
  ['streuer', -48.11, -34.53, 180],
  // Denkmal
  ['bank', -6.3, -49.58, 0.3],
  ['blumen', -4.6, -49.71, 1.4],
  ['korb', -3.54, -49.67, 0.7],
  ['zigaretten', -6.18, -47.75, 20.3],
  // Kino
  ['saeule', 58.22, -23.55, 89.7],
  ['bank', 57.85, -21.81, 89.8],
  // Archivtreppe
  ['poller', 19.23, -49.75, 0.7],
  ['strassenschild', 20.01, -49.78, -0.9],
  ['gully', 18.92, -48.84, -55.4],
  ['streu', 21.29, -49.5, -1.3],
  // Ladehof
  ['zeitstapel', 61.2, -68.34, 178.3],
  ['sackkarre', 60.13, -68.52, 181.2],
  ['palette', 58.85, -68.57, 181.6],
  ['trommel', 57.3, -68.87, 181.7],
  // Hof vor der Rampe
  ['bock', 57.5, -59.58, -0.2],
  ['laterneholz', 56.35, -59.78, 1.8],
  ['schacht', 57.9, -58.18, 47.9],
  // Unterfuehrung
  ['zeitung', 32.47, -12.1, -21.4],
  ['handschuh', 32.7, -10.89, 11.6],
  ['kofferradio', 33.37, -12.63, -16.8],
  // Hof Haus 4
  ['hausnummer', -69.43, 0.71, -178.9],
  ['holzstapel', -68.33, 0.35, -179.7],
  ['eimer', -70.13, 0.38, -178.5],
  ['schlitten', -66.76, 0.35, -177.1],
];
