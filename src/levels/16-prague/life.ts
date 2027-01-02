import type { MotifId } from '../../world/kit-life';

/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */
export const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [
  // Kavarna am Laubengang
  ['kreidetafel', 26.7, 15.38, 179.5],
  ['bank', 22.45, 15.38, 180.1],
  ['zeitung', 26.08, 14.59, 220.2],
  ['zigaretten', 26.76, 14.08, 183.1],
  ['becher', 19.3, 15.48, 180.1],
  // Lebensmittel
  ['packkisten', 14.75, 15.13, 180.8],
  ['korb', 17.86, 15.47, 179.9],
  ['konserven', 21.47, 15.43, 178],
  ['eimer', 25.27, 15.43, 178.1],
  // Vor Haus 12
  ['zeitung', -40.83, 14.37, 231.7],
  // Pfandhaus
  ['rad', -19.48, -1.2, 90.2],
  ['kreidetafel', -19.43, -2.75, 91.7],
  ['schacht', -18.51, -0.11, 77.5],
  ['gully', -17.59, -0.06, 96.9],
  // Hof hinter dem Pfandhaus
  ['kohlen', -38.82, -18.77, 90.1],
  ['holzstapel', -39.05, -16.97, 89.3],
  ['leiter', -39.39, -17.86, 90],
  ['eimer', -39.05, -20.17, 88.8],
  ['fassregen', -38.97, -21.19, 90.4],
  // Mittelhof
  ['trommel', -18.98, -11, 88.3],
  ['reifen', -19.28, -12.45, 89.9],
  ['palette', -19.28, -13.85, 91.7],
  ['laterneholz', -19.63, -14.85, 90.3],
  // Osthof
  ['teppichrolle', 23.95, -9.07, 180.9],
  ['rad', 21.95, -8.97, 181.3],
  ['fassregen', 20.48, -9.04, 179.1],
  ['blumenbrett', 17.95, -8.63, 180],
  ['schlitten', 19.38, -8.93, 180.9],
  // Osthof Mauer
  ['holzstapel', 1.92, -19.55, 90.9],
  ['kohlen', 2.14, -17.75, 90.7],
  ['schacht', 2.65, -21.18, 97.7],
  ['streu', 2.04, -16.12, 91.1],
  // Uferhof West
  ['rad', -41.8, 38.48, 178.7],
  ['blumenbrett', -42.94, 38.82, 180],
  ['bank', -39.8, 38.43, 181.3],
  ['hausnummer', -40.93, 38.82, 180],
  // Uferhof Mitte
  ['holzstapel', -4.1, 25.17, 1.6],
  ['eimer', -5.6, 25.17, 1.3],
  ['korb', -2.79, 25.13, 1.4],
  ['teppichrolle', -7.15, 25.27, -1.2],
  // Uferhof Ost
  ['packkisten', 26.3, 26.47, -1.3],
  ['sackkarre', 24.67, 26.32, 0.4],
  ['palette', 28.15, 26.37, 1.3],
  ['flasche', 27.34, 27.17, -8.2],
  // Oberstadt Gasse
  ['hausnummer', -41.33, -33.6, -90],
  ['bank', -41.72, -34.75, -89.5],
  ['blumenbrett', -41.33, -37.8, -90],
  ['zigaretten', -43.39, -33.83, -39.3],
  // Oberstadt Ost
  ['rad', 23.65, -32.63, -0.5],
  ['hausnummer', 20.94, -32.97, 0],
  ['kohlen', 25.5, -32.4, 1],
  ['korb', 22.29, -32.67, 1.3],
  // Kirchplatz
  ['bank', -6.9, -45.58, -1.5],
  ['blumen', -3.4, -45.71, 0.2],
  ['zeitung', -8.12, -44.99, -53.1],
  ['streu', -1.93, -45.5, -0.7],
  // Remise Vorplatz
  ['trommel', -60, -4.13, 0.2],
  ['reifen', -61.45, -4.43, 1.4],
  ['eimer', -58.65, -4.63, 1.3],
  ['manometer', -63.95, -4.97, 0],
  ['handschuh', -59.12, -3.3, 32.6],
  // Umformer
  ['sicherungskasten', 44.43, -23.1, 90],
  ['isolatoren', 44.87, -23.95, 89.7],
  ['schacht', 45.89, -23.61, 134.4],
  // Uferweg
  ['boot', 0.4, 39.92, -0.3],
  ['tau', -1.9, 39.77, 0.9],
  ['netze', -5.3, 39.77, 1.6],
  ['poller', -6.53, 39.4, 0.4],
];
