import type { MotifId } from '../../world/kit-life';

/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */
export const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [
  // Alleeanfang
  ['bank', -45.5, 50.58, 181.8],
  ['strassenschild', -47.9, 50.78, 180.3],
  ['melonen', -43.6, 50.46, 179.2],
  ['zigaretten', -46.46, 49.87, 174.3],
  // Vor den Haeusern
  ['hausnummer', -25.7, 50.97, 180],
  ['rad', -24.55, 50.63, 179.4],
  ['blumenbrett', -29.25, 50.97, 180],
  ['teppichrolle', -22.55, 50.53, 181.2],
  ['schach', -26.75, 50.23, 180.4],
  // Haeuser Ost
  ['hausnummer', 26.31, 50.97, 180],
  ['fassregen', 24.63, 50.56, 180.1],
  ['holzstapel', 27.4, 50.63, 180.8],
  ['schlitten', 28.98, 50.67, 181.8],
  ['eimer', 30.15, 50.63, 181.4],
  // Brunnenplatz West
  ['melonen', -13.6, 16.74, 1.6],
  ['korb', -12.34, 16.53, 0.1],
  ['teetisch', -11.38, 16.65, -0.1],
  ['zeitung', -13.78, 17.97, 2.6],
  // Brunnenplatz Ost
  ['tonkruege', 13.3, 16.72, -0.2],
  ['melonen', 11.65, 16.74, 1.1],
  ['kreidetafel', 10.2, 16.62, -0.4],
  ['handschuh', 12.11, 18.09, 31.3],
  // Obstgasse
  ['melonen', -44.45, 14.4, 91],
  ['packkisten', -44.33, 16.4, 88.7],
  ['sackkarre', -44.48, 12.98, 88.7],
  ['tonkruege', -44.48, 18.25, 88.4],
  // Westgasse
  ['fassregen', -26.59, -8.4, -91.1],
  ['palette', -26.72, -9.62, -90.5],
  ['streu', -26.64, -7.15, -89.4],
  ['eimer', -26.52, -10.92, -91.4],
  // Vor dem Kontor
  ['rad', 43.3, 37.97, -0.3],
  ['bank', 41.3, 38.02, -1],
  ['blumen', 45, 37.89, 0.4],
  // Hinter dem Basar
  ['packkisten', -10.5, -20.87, 180],
  ['sackkarre', -12.88, -20.72, 180.9],
  ['flasche', -13.02, -21.75, 139.3],
  ['konserven', -13.95, -20.57, 181.7],
  // An der Rinne West
  ['eimer', -20.3, -39.4, 1.2],
  ['schacht', -20.64, -37.81, 55.7],
  ['korb', -19.39, -39.44, 1.8],
  ['handschuh', -21.53, -38.27, -26.2],
  // An der Rinne Ost
  ['melonen', 33.8, -24.37, 178],
  ['reifen', 35.35, -24.4, 180.1],
  ['holzstapel', 36.95, -24.2, 180.6],
  ['laterneholz', 38.15, -24.05, 181.2],
  // Faerberhof
  ['korb', -26.56, -49.6, -89.4],
  ['eimer', -26.6, -50.51, -90.2],
  ['tonkruege', -26.75, -48.49, -91.8],
  ['holzstapel', -26.6, -52.01, -91.8],
  // Teehof
  ['schach', -12.1, -41, 181.1],
  ['tonkruege', -13.75, -40.75, 180.3],
  ['blumen', -15.2, -40.52, 178.4],
  ['teetisch', -16.5, -40.67, 178.2],
  ['rad', -18.1, -40.6, 181.7],
  // Brothof
  ['holzstapel', 28.5, -40.6, 179.3],
  ['kohlen', 30.3, -40.82, 179.3],
  ['korb', 27.19, -40.56, 179.1],
  ['sackkarre', 31.68, -40.75, 181.8],
  // Brothof Ost
  ['holzstapel', 49.48, -56.3, -90],
  ['fassregen', 49.41, -57.72, -88.3],
  ['palette', 49.28, -54.6, -91.8],
  // Ostgarten
  ['bank', 49.43, -10.1, -91.6],
  ['melonen', 49.31, -12, -89.2],
  ['schacht', 48.27, -10.84, -150.3],
  ['zeitung', 48.31, -9.48, -115.5],
];
