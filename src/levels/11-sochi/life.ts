import type { MotifId } from '../../world/kit-life';

/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */
export const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [
  // Vor dem Pfoertnerhaus
  ['bank', -43.7, 22.52, 1.1],
  ['korb', -45.06, 22.43, 1.2],
  ['fahrplan', -45.97, 22.32, -0.9],
  ['zeitung', -45.03, 23.98, -3.3],
  // Strandkiosk
  ['melonen', -30.2, 39.51, 179.3],
  ['flasche', -30.86, 37.86, 140.4],
  ['becher', -28.95, 39.73, 178.2],
  // Garten vor dem Kurfluegel
  ['bank', -29.58, -2.2, 90.5],
  ['blumen', -29.71, -3.9, 88.1],
  ['schach', -29.23, -5.5, 91],
  ['zeitung', -28.24, -2.35, 112.6],
  // Am Gartenhaus
  ['rad', -40.53, 13.95, 88.8],
  ['blumen', -40.61, 15.65, 90],
  ['fassregen', -40.45, 16.83, 89.9],
  ['schacht', -39.69, 12.3, 55.5],
  // Rueckseite Gartenhaus
  ['holzstapel', -48.27, 20.5, -89.3],
  ['leiter', -47.93, 21.63, -90],
  ['boot', -48.67, 17.9, -90.6],
  ['netze', -48.52, 15.3, -89.2],
  // Terrasse Haupthaus West
  ['bank', -7.1, 0.42, 1],
  ['blumen', -5.4, 0.29, 0.8],
  ['teetisch', -10.05, 0.45, -1.1],
  ['hausnummer', -7.77, 0.03, 0],
  // Terrasse Haupthaus Ost
  ['bank', 7.55, 0.42, -0.8],
  ['blumen', 5.85, 0.29, -0.5],
  ['korb', 10.11, 0.33, 1.7],
  // Gartenmauer Westseite
  ['blumen', 21.51, 21.7, -88.8],
  ['bank', 21.38, 23.4, -89.5],
  ['eimer', 21.43, 24.95, -88.5],
  ['gully', 20.54, 21.27, -106.4],
  ['handschuh', 19.75, 22.33, -102.7],
  // Lieferhof
  ['packkisten', 22.87, 12.1, 90.2],
  ['sackkarre', 22.72, 14.93, 91.2],
  ['palette', 22.77, 16.2, 88.1],
  ['schacht', 23.83, 15.97, 138.1],
  // Speisesaal Eingang
  ['kreidetafel', 32.55, 2.42, 1.4],
  ['rad', 31, 2.37, -1.4],
  ['zigaretten', 32.86, 3.57, -41.5],
  // Kuechenhof
  ['packkisten', 33.7, -12.67, 180.5],
  ['fassregen', 35.28, -12.44, 179.6],
  ['konserven', 32.05, -12.37, 180.1],
  ['eimer', 36.3, -12.37, 180.1],
  ['flasche', 31.61, -14.02, 138.9],
  // Waeschehof
  ['bank', -42.8, -12.42, 180],
  ['eimer', -41.25, -12.37, 179.7],
  ['fassregen', -40.22, -12.44, 180.8],
  ['manometer', -43.99, -12.03, 180],
  ['gully', -43, -13.67, 158.4],
  // Wohnhaus im Hof
  ['hausnummer', -40.96, -30.07, 0],
  ['schlitten', -38.33, -29.77, -0.4],
  ['rad', -36.7, -29.73, -0.2],
  ['blumenbrett', -33.65, -30.07, 0],
  ['teppichrolle', -32.45, -29.63, -0.2],
  // Hinterhof Mitte
  ['sicherungskasten', 0.3, -12.03, 180],
  ['trommel', 1.25, -12.87, 179.2],
  ['laterneholz', 2.3, -12.22, 180.5],
  ['reifen', 3.2, -12.57, 179.4],
  // Hinterhof West
  ['kohlen', -18.4, -12.59, 178.7],
  ['leiter', -19.29, -12.03, 180],
  ['palette', -16.8, -12.57, 181.6],
  ['streu', -15.28, -12.49, 180],
];
