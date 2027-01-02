import type { MotifId } from '../../world/kit-life';

/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */
export const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [
  // Kolonnade
  ['bank', -4.5, 28.48, -180.5],
  ['korb', -5.86, 28.57, -181.3],
  ['zeitung', -4.05, 26.9, -210.3],
  ['zigaretten', -5.53, 27.62, -243.1],
  // Osttor
  ['poller', 38.8, 10.75, 178.4],
  ['schacht', 36.12, 9.72, 200.3],
  ['strassenschild', 38.02, 10.78, 179.3],
  ['handschuh', 39.01, 9.74, 173.5],
  // Vor dem Pfoertnerhaus
  ['bank', -43.7, 22.52, 1.4],
  ['korb', -45.06, 22.43, -1.5],
  ['fahrplan', -45.97, 22.32, -0.7],
  ['zeitung', -44.5, 23.28, 10],
  // Strandkiosk
  ['strandkorb', -34.45, 43.13, 178.9],
  ['kreidetafel', -35.65, 43.08, 178.2],
  ['melonen', -37.1, 42.96, 180.9],
  ['flasche', -35.27, 42.1, 153],
  ['becher', -38.35, 43.18, 180.3],
  // Umkleiden
  ['strandkorb', 29.55, 43.13, 181.8],
  ['eimer', 28.35, 43.13, 181.5],
  ['korb', 27.44, 43.17, 180.5],
  ['zigaretten', 30.47, 41.24, 167],
  // Garten vor dem Kurfluegel
  ['bank', -29.58, -2.2, 90],
  ['blumen', -29.71, -3.9, 89.7],
  ['schach', -29.23, -5.5, 90.8],
  ['zeitung', -28.47, -2.03, 90.4],
  // Am Gartenhaus
  ['rad', -40.53, 13.95, 89.2],
  ['blumen', -40.61, 15.65, 89.4],
  ['fassregen', -40.45, 16.83, 91.5],
  ['schacht', -39.28, 12.49, 47],
  // Rueckseite Gartenhaus
  ['holzstapel', -48.27, 20.5, -91.3],
  ['leiter', -47.93, 21.17, -90],
  ['boot', -48.67, 17.9, -92],
  ['netze', -48.52, 15.3, -88.6],
  // Terrasse Haupthaus West
  ['bank', -7.1, 0.42, 1.9],
  ['blumen', -5.4, 0.29, -1.1],
  ['teetisch', -10.05, 0.45, 2],
  ['hausnummer', -8.02, 0.03, 0],
  // Terrasse Haupthaus Ost
  ['bank', 14.3, 5.42, -1.3],
  ['blumen', 16, 5.29, 2],
  ['schach', 17.6, 5.77, 0.3],
  ['korb', 18.86, 5.33, 1.2],
  // Gartenmauer Westseite
  ['blumen', 21.51, 21.7, -90.1],
  ['bank', 21.38, 23.4, -89.4],
  ['eimer', 21.43, 24.95, -88.3],
  ['gully', 20.21, 21.3, -110.1],
  ['handschuh', 20.25, 18.2, -27.2],
  // Lieferhof
  ['packkisten', 22.87, 12.1, 91.4],
  ['sackkarre', 22.72, 14.93, 89.1],
  ['palette', 22.77, 16.2, 88.1],
  ['schacht', 24.33, 14.95, 37.6],
  // Speisesaal Eingang
  ['kreidetafel', 42.42, -4.1, 88.6],
  ['rad', 42.37, -2.55, 90],
  ['blumenbrett', 42.03, -5.11, 90],
  ['zigaretten', 43.77, -3.82, 86.8],
  // Kuechenhof
  ['packkisten', 33.7, -12.67, 181.8],
  ['fassregen', 35.28, -12.44, 181.4],
  ['konserven', 32.05, -12.37, 178.4],
  ['eimer', 36.3, -12.37, 180.2],
  ['flasche', 32.59, -14.21, 221.7],
  // Waeschehof
  ['bank', -42.8, -12.42, 178.2],
  ['eimer', -41.25, -12.37, 179.3],
  ['fassregen', -40.22, -12.44, 181.3],
  ['manometer', -43.62, -12.03, 180],
  ['gully', -42.46, -14.25, 233.3],
  // Wohnhaus im Hof
  ['hausnummer', -40.96, -30.07, 0],
  ['schlitten', -38.33, -29.77, -0.3],
  ['rad', -36.7, -29.73, 1.8],
  ['blumenbrett', -33.65, -30.07, 0],
  ['teppichrolle', -32.45, -29.63, 1.6],
  // Hinterhof Mitte
  ['sicherungskasten', 0.3, -12.03, 180],
  ['trommel', 1.25, -12.87, 181],
  ['laterneholz', 2.3, -12.22, 180.9],
  ['reifen', 3.2, -12.57, 178.6],
  // Hinterhof West
  ['kohlen', -18.4, -12.59, 178.7],
  ['leiter', -19.55, -12.03, 180],
  ['palette', -16.8, -12.57, 180.5],
  ['streu', -15.28, -12.49, 180.5],
];
