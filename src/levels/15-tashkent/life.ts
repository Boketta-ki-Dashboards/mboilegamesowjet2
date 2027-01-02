import type { MotifId } from '../../world/kit-life';

/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */
export const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [
  // Suedweg
  ['gully', 0.55, 48.76, 153.5],
  ['korb', 1.06, 50.67, 180.7],
  ['becher', 0.05, 50.68, 178.4],
  ['schacht', 1.3, 49.39, 150.9],
  // Alleeanfang
  ['bank', -45.5, 50.58, 178.6],
  ['strassenschild', -47.9, 50.78, 180],
  ['melonen', -43.6, 50.46, 180.5],
  ['zigaretten', -46.81, 49.63, 194.6],
  // Vor den Haeusern
  ['hausnummer', -25.7, 50.97, 180],
  ['rad', -24.55, 50.63, 178.1],
  ['blumenbrett', -29.25, 50.97, 180],
  ['teppichrolle', -22.55, 50.53, 178.5],
  ['schach', -26.75, 50.23, 179.7],
  // Haeuser Ost
  ['hausnummer', 26.31, 50.97, 180],
  ['fassregen', 24.63, 50.56, 179.9],
  ['holzstapel', 27.4, 50.63, 179.1],
  ['schlitten', 28.98, 50.67, 181.3],
  ['eimer', 30.15, 50.63, 180.4],
  // Brunnenplatz West
  ['melonen', -13.6, 16.74, 0.3],
  ['korb', -12.34, 16.53, 0.1],
  ['teetisch', -11.38, 16.65, 1.1],
  ['zeitung', -14.74, 18.5, -7.1],
  // Brunnenplatz Ost
  ['tonkruege', 13.3, 16.72, 1],
  ['melonen', 11.65, 16.74, -1.3],
  ['kreidetafel', 10.2, 16.62, -1.3],
  ['handschuh', 12.78, 18.06, -18.6],
  // Obstgasse
  ['melonen', -44.45, 14.4, 88.2],
  ['packkisten', -44.33, 16.4, 89.3],
  ['sackkarre', -44.48, 12.98, 88.5],
  ['tonkruege', -44.48, 18.25, 88],
  // Westgasse
  ['fassregen', -26.59, -8.4, -89.7],
  ['palette', -26.72, -9.62, -89.4],
  ['streu', -26.64, -7.15, -89.4],
  ['eimer', -26.52, -10.92, -88.8],
  // Vor dem Kontor
  ['rad', 37.2, 50.63, 179.9],
  ['bank', 39.2, 50.58, 179.2],
  ['blumen', 35.5, 50.71, 179.6],
  ['aushang', 42.3, 50.97, 180],
  // Hinter dem Basar
  ['packkisten', -10.5, -20.87, 180.5],
  ['sackkarre', -12.88, -20.72, 178.7],
  ['flasche', -13.79, -21.33, 245.8],
  ['konserven', -13.95, -20.57, 180.8],
  // An der Rinne West
  ['eimer', -18.65, -30.03, 0.3],
  ['schacht', -19.38, -28.32, 62.4],
  ['korb', -17.74, -30.07, 0.8],
  ['handschuh', -15.73, -28.62, 36.4],
  // An der Rinne Ost
  ['melonen', 33.8, -24.37, 178.1],
  ['reifen', 35.35, -24.4, 179.3],
  ['holzstapel', 36.95, -24.2, 179.3],
  ['laterneholz', 38.15, -24.05, 178.3],
  // Faerberhof
  ['korb', -26.56, -49.6, -90.8],
  ['eimer', -26.6, -50.51, -90.1],
  ['tonkruege', -26.75, -48.49, -89.2],
  ['holzstapel', -26.6, -52.01, -88.3],
  // Teehof
  ['schach', -12.1, -41, 180.3],
  ['tonkruege', -13.75, -40.75, 181.1],
  ['blumen', -15.2, -40.52, 181.5],
  ['teetisch', -16.5, -40.67, 180.2],
  ['rad', -18.1, -40.6, 181.4],
  // Brothof
  ['holzstapel', 28.5, -40.6, 178.2],
  ['kohlen', 30.3, -40.82, 178.1],
  ['korb', 27.19, -40.56, 180.9],
  ['sackkarre', 31.68, -40.75, 181.5],
  // Brothof Ost
  ['holzstapel', 49.48, -56.3, -88.6],
  ['fassregen', 49.41, -57.72, -89.3],
  ['palette', 49.28, -54.6, -89.8],
  // Ostgarten
  ['bank', 36.18, -10.52, 85.5],
  ['melonen', 36.44, -12.4, 85.2],
  ['schacht', 37.4, -11.87, 103.9],
  ['zeitung', 37.63, -10.72, 40.8],
];
