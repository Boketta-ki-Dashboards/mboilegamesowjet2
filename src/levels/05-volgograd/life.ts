import type { MotifId } from '../../world/kit-life';

/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */
export const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [
  // Vor dem Archiv
  ['bank', 68.05, -76.58, -1],
  ['korb', 69.41, -76.67, -1.5],
  ['poller', 70.05, -76.75, 1.7],
  ['zigaretten', 67.53, -75.97, 48.5],
  // Westterrasse
  ['gelaender', -30.08, -51.83, -2],
  ['bank', -32.43, -51.58, -1.1],
  ['blumen', -28.03, -51.71, 1.3],
  ['streu', -34.2, -51.5, 0],
  // Suedallee West
  ['bank', -19.78, 77.7, 91.1],
  ['korb', -19.87, 76.34, 91.7],
  ['becher', -19.88, 75.63, 91.6],
  ['flasche', -18.69, 77.49, 47.5],
  // Brunnen
  ['bank', -52.08, 36.45, -169.4],
  ['blumen', -53.73, 36.91, -170.2],
  ['zeitung', -50.74, 35.13, -108.9],
  ['korb', -48.67, 35.86, -168.1],
  // Leninprospekt 4
  ['hausnummer', -50.89, 66.97, 180],
  ['rad', -55.25, 66.63, 178.4],
  ['blumenbrett', -50.1, 66.97, 180],
  ['teppichrolle', -57.25, 66.53, 180.5],
  ['korb', -58.61, 66.67, 180.2],
  // Leninprospekt 5
  ['hausnummer', 62.7, 68.97, 180],
  ['schlitten', 63.48, 68.67, 179.5],
  ['blumenbrett', 66.6, 68.97, 180],
  ['zigaretten', 62.25, 67.34, 233.5],
  // Allee Sued
  ['bank', -19.78, 49.2, 89],
  ['becher', -19.88, 47.85, 91.2],
  ['melonen', -19.65, 46.6, 90.5],
  ['kreidetafel', -19.78, 45.15, 88.5],
  // Pavillon
  ['schach', 32.03, 14.5, -88.6],
  ['bank', 32.38, 16.4, -91.2],
  ['strassenschild', 32.58, 17.9, -89.9],
  ['flasche', 31.03, 16.19, -50.7],
  // Haus 27
  ['hausnummer', 65.68, 15.98, -178.9],
  ['holzstapel', 66.77, 15.61, -178.8],
  ['teetisch', 64.92, 15.58, -179.1],
  ['eimer', 68.27, 15.58, -180.8],
  // Oststrasse
  ['fahrplan', 81.78, -16.1, -89.4],
  ['saeule', 81.28, -13.6, -91.9],
  ['gully', 80.03, -13.8, -72.8],
  ['korb', 81.67, -17.01, -91.7],
  // Schiessbude
  ['aushang', -81.51, -8.19, 5.7],
  ['palette', -82.35, -7.56, 4.6],
  ['fassregen', -80.84, -7.84, 6.2],
  ['reifen', -83.74, -7.42, 6.2],
  // Allee Nord
  ['bank', -19.78, -22.3, 89.8],
  ['blumen', -19.91, -24, 91.2],
  ['zigaretten', -18.54, -23.04, 86.2],
  ['gully', -18.09, -21.82, 94.2],
  // Mosaikwand
  ['werkbank', 34.3, -35.71, -0.4],
  ['eimer', 35.9, -35.83, 0.3],
  ['streu', 37.23, -35.71, 1.7],
  // Restaurierung
  ['packkisten', -51.5, -35.53, -0.1],
  ['sackkarre', -53.12, -35.68, -1.5],
  ['eimer', -49.85, -35.83, -1],
  ['palette', -54.4, -35.63, -1.9],
  // Schatten der Bastion
  ['laterneholz', 22, -45.42, 180.8],
  ['holzstapel', 23.2, -45.57, 181.8],
  ['schacht', 21.55, -47.15, 230.9],
  ['handschuh', 21.91, -46.45, 203.7],
  // Kulturhaus
  ['saeule', -63.78, -86.7, 89.9],
  ['bank', -64.08, -88.45, 91.2],
  ['korb', -64.17, -85.59, 91.6],
  // Archivweg
  ['zeitstapel', 66.45, -76.65, -1],
  ['poller', 67.28, -76.75, -0.4],
  ['zeitung', 66.64, -75.82, -55.7],
];
