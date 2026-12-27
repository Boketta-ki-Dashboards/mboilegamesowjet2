import type { MotifId } from '../../world/kit-life';

/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */
export const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [
  // Oststufen
  ['gully', 45.7, 0.57, -54.1],
  ['reifen', 44.9, -0.13, 1.8],
  ['fassregen', 43.78, -0.26, -0.4],
  ['korb', 42.94, -0.37, 0.8],
  // Anleger
  ['poller', 30.6, -43.63, -91.1],
  ['tau', 30.23, -44.56, -90.3],
  ['netze', 30.23, -39.4, -89.9],
  ['handschuh', 28.86, -40.23, -95.1],
  // Westtreppe
  ['holzstapel', -65.7, 8.03, 179.2],
  ['kohlen', -63.9, 7.81, 180.4],
  ['schacht', -64.23, 6.56, 228.2],
  // Oberstadt Anfang
  ['bank', -29.2, 35.22, -0.5],
  ['schach', -27.3, 35.57, -1],
  ['blumen', -25.7, 35.09, 1.5],
  ['zeitung', -29.07, 36.62, -62.5],
  // Hof hinter dem Torbogen
  ['fassregen', -32.35, 52.2, 91.9],
  ['rad', -32.43, 53.68, 88.7],
  ['blumenbrett', -32.77, 50.94, 90],
  ['teppichrolle', -32.33, 49.83, 89.4],
  ['schlitten', -32.47, 48.2, 91.6],
  // Hangkante West
  ['bank', -65.7, 35.22, 0.3],
  ['strassenschild', -64.2, 35.02, -1.4],
  ['zigaretten', -65.82, 36.65, -52.9],
  ['melonen', -62.8, 35.35, -0.7],
  // Vor dem Seemann
  ['blumen', -11.91, 27.7, 88.6],
  ['becher', -11.88, 28.75, 89.1],
  ['korb', -11.87, 26.64, 88],
  // Limonadenkiosk
  ['kreidetafel', 12.5, 35.22, -0.3],
  ['packkisten', 10.85, 35.47, -1.2],
  ['flasche', 12.84, 36.69, 48.9],
  ['melonen', 13.95, 35.35, -0.3],
  // Am Pfoertnerhaus
  ['rad', 42.05, 16.6, 91.3],
  ['bank', 42.1, 14.6, 91.2],
  ['zeitung', 43.12, 17.16, 89.7],
  ['eimer', 42.05, 13.05, 89.2],
  // Artel
  ['netze', -63.7, 0.22, 0.2],
  ['boot', -66.3, 0.37, -0.3],
  ['korb', -68.31, -0.07, 0.2],
  // Westwohnhaus
  ['hausnummer', -69.34, 8.37, 180],
  ['holzstapel', -68.3, 8.03, 179.6],
  ['teetisch', -66.75, 7.96, 181.4],
  ['blumenbrett', -62.75, 8.37, 180],
  // Zollhof West
  ['sackkarre', -23.33, 8.7, 90.9],
  ['palette', -23.28, 9.98, 88.6],
  ['fassregen', -23.4, 11.2, 89.6],
  ['schacht', -21.78, 8.71, 46.5],
  // Zollhof Ost
  ['trommel', 37.45, 12.03, -90.8],
  ['packkisten', 37.65, 13.93, -88.7],
  ['reifen', 37.75, 15.68, -90.6],
  ['sicherungskasten', 38.29, 10.89, -90],
  // Kai West
  ['poller', -59.5, -37.75, 180.8],
  ['tau', -58.57, -38.12, 181.7],
  ['netze', -60.73, -38.12, 181.5],
  ['kranhaken', -57.27, -38.02, 178.9],
  // Vor Halle 3
  ['palette', -51.7, -27.93, -1.1],
  ['sackkarre', -52.97, -27.98, -0.4],
  ['gleisbock', -50.55, -28.13, 0.3],
  ['laterneholz', -53.75, -28.28, 0.4],
  // Schuppen Seeseite
  ['boot', -32.45, -39.27, 181.9],
  ['tau', -30.15, -39.12, 178.9],
  ['fassregen', -34.58, -38.94, 180.9],
  ['eimer', -28.95, -38.87, 178.7],
  // Kai Mitte
  ['netze', -9.75, -38.22, 179.8],
  ['poller', -10.98, -37.85, 178.9],
  ['konserven', -11.81, -37.97, 180.5],
  ['handschuh', -8.3, -38.9, 130],
  // Werkstatthof
  ['manometer', -0.97, -32.4, 90],
  ['fassregen', -0.56, -31.77, 88.2],
  ['eimer', -0.63, -33.1, 91.6],
  // Strasse am Kran
  ['gully', 16.28, -15.37, 156.9],
  ['kohlen', 17.28, -14.19, 180.3],
  ['palette', 15.38, -14.17, 181.2],
  ['schacht', 17.84, -15.53, 156.3],
];
