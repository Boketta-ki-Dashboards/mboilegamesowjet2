import type { MotifId } from '../../world/kit-life';

/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */
export const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [
  // Hof hinter dem Torbogen
  ['fassregen', -32.35, 52.2, 88.8],
  ['rad', -32.43, 53.68, 88.9],
  ['blumenbrett', -32.77, 51.04, 90],
  ['teppichrolle', -32.33, 49.83, 89.6],
  ['schlitten', -32.47, 48.2, 90.8],
  // Vor dem Seemann
  ['becher', -9.57, 29.35, -88.4],
  ['korb', -9.58, 30.06, -91.5],
  // Limonadenkiosk
  ['kreidetafel', 13.1, 34.57, 0.1],
  ['flasche', 13.51, 36.17, -48.2],
  ['melonen', 14.55, 34.7, -1.3],
  // Am Pfoertnerhaus
  ['rad', 37.37, 27.2, 88.4],
  ['zeitung', 38.59, 27.59, 134.5],
  ['eimer', 37.37, 28.75, 90.8],
  // Artel
  ['netze', -63.7, 0.22, -2],
  ['boot', -66.3, 0.37, -0.4],
  ['korb', -68.31, -0.07, -0.2],
  // Westwohnhaus
  ['hausnummer', -69.76, 8.37, 180],
  ['holzstapel', -66.8, 8.03, 181.5],
  ['teetisch', -68.65, 7.96, 178.7],
  ['blumenbrett', -62.9, 8.37, 180],
  // Zollhof West
  ['sackkarre', -23.33, 8.7, 88.3],
  ['palette', -23.28, 9.98, 89.4],
  ['fassregen', -23.4, 11.2, 89.8],
  ['schacht', -21.98, 9.99, 146.8],
  // Zollhof Ost
  ['trommel', 37.45, 12.03, -91.7],
  ['packkisten', 37.65, 13.93, -91.8],
  ['reifen', 37.75, 15.68, -91.8],
  ['sicherungskasten', 38.29, 11.36, -90],
  // Kai West
  ['poller', -59.5, -37.75, 180.9],
  ['tau', -58.57, -38.12, 179.7],
  ['netze', -60.73, -38.12, 180.7],
  ['kranhaken', -57.27, -38.02, 181.6],
  // Vor Halle 3
  ['palette', -51.7, -27.93, 1.9],
  ['sackkarre', -52.97, -27.98, -0.6],
  ['gleisbock', -50.55, -28.13, 0],
  ['laterneholz', -53.75, -28.28, -1.1],
  // Schuppen Seeseite
  ['boot', -32.45, -39.27, 181.9],
  ['tau', -30.15, -39.12, 181],
  ['fassregen', -34.58, -38.94, 182],
  ['eimer', -28.95, -38.87, 180.6],
  // Kai Mitte
  ['netze', -9.75, -38.22, 180.5],
  ['poller', -10.98, -37.85, 179.2],
  ['konserven', -11.81, -37.97, 181.7],
  ['handschuh', -7.84, -39.45, 118],
  // Werkstatthof
  ['manometer', -0.97, -32.4, 90],
  ['fassregen', -0.56, -31.77, 91.5],
  ['eimer', -0.63, -33.1, 88.4],
  // Strasse am Kran
  ['gully', 16.28, -15.62, 174.4],
  ['kohlen', 17.28, -14.19, 181.8],
  ['palette', 15.38, -14.17, 180.7],
  ['schacht', 17.71, -15.47, 157.6],
];
