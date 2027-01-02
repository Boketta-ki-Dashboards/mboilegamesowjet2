import type { MotifId } from '../../world/kit-life';

/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */
export const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [
  // Kastanienallee
  ['gully', -10.5, 39.27, 181.3],
  ['korb', -9.99, 40.87, 180.9],
  ['becher', -11, 40.88, 180.9],
  ['poller', -9.35, 40.95, 180.7],
  // Uferweg Ost
  ['gelaender', 40.5, -41.03, 1],
  ['streu', 38.38, -40.71, -1],
  ['eimer', 42.4, -40.83, -1.9],
  ['flasche', 40.85, -40.19, 66.1],
  // Alleeanfang
  ['bank', -41.5, 33.22, 1.6],
  ['kreidetafel', -43.05, 33.22, 0.9],
  ['zigaretten', -40.39, 34.79, 3.4],
  ['strassenschild', -44.1, 33.02, 1.4],
  // Vorplatz West
  ['schach', -18.8, 24.27, 0.3],
  ['becher', -20.05, 23.82, 1.7],
  ['streuer', -16, 23.53, 0],
  ['eimer', -20.95, 23.87, 1.7],
  // Vorplatz Mitte
  ['kofferradio', 5.05, 23.85, -1.4],
  ['korb', 5.96, 23.83, -0.5],
  ['fahrplan', 6.87, 23.72, -1.5],
  ['handschuh', 3.14, 24.63, -4.8],
  // Vorplatz Ost
  ['rad', 25.8, 32.52, -0.6],
  ['zeitung', 26.39, 33.66, -27.4],
  ['flasche', 25.9, 34.1, -25.9],
  ['poller', 24.52, 32.4, -1.6],
  // Rampe Gepaeck
  ['sackkarre', 29.98, 26.8, -89.7],
  ['packkisten', 29.83, 25.17, -90.1],
  ['schacht', 29.26, 27.3, -69.8],
  // Ostecke Vorplatz
  ['palette', 46.07, 24.1, 91.6],
  ['trommel', 46.37, 25.65, 90.3],
  ['leiter', 45.53, 21.55, 90],
  ['reifen', 46.07, 27.1, 91.8],
  // Bahnsteig 1 West
  ['sackkarre', -21.3, 7.98, 181.7],
  ['kontrolluhr', -20.1, 8.47, 180],
  ['zigaretten', -20.41, 7.2, 190.3],
  ['handschuh', -20.91, 6.62, 143],
  // Bahnsteig 1 Mitte
  ['korb', -9.26, 8.17, 179.1],
  ['zeitung', -8.99, 6.27, 210.5],
  ['eimer', -10.17, 8.13, 178],
  ['packkisten', -11.82, 7.83, 178.7],
  // Bahnsteig 1 Ost
  ['palette', 49.28, 7.75, -91],
  ['fassregen', 49.41, 6.53, -90.9],
  ['sicherungskasten', 49.82, 8.83, -90],
  ['gully', 47.98, 7.85, -134],
  // Insel Mitte
  ['korb', 8.33, -25.4, 88.2],
  ['zeitung', 9.8, -26.28, 64.2],
  ['eimer', 8.37, -26.31, 89.2],
  ['zigaretten', 10.26, -25.68, 95.5],
  // Insel Ost
  ['sackkarre', 49.33, -15.6, -91.7],
  ['schach', 49.08, -17.02, -89.2],
  ['handschuh', 47.88, -15.99, -119.1],
  ['kontrolluhr', 49.82, -19.9, -90],
  // Rangierfeld
  ['gleisbock', -18.5, -27.97, 180.1],
  ['schacht', -17.76, -28.85, 240.4],
  ['kohlen', -16.8, -28.19, 179.9],
  ['trommel', -15.15, -28.47, 181.3],
  // Rangierfeld Mitte
  ['gleisbock', 7.4, -27.97, 178.5],
  ['palette', 6.25, -28.17, 180.2],
  ['bock', 4.6, -28.02, 179.7],
  ['laterneholz', 3.45, -27.82, 180],
  // Wegwaerterplatz
  ['holzstapel', -14.4, -40.83, -1],
  ['rad', -16.35, -40.83, 1.3],
  ['teetisch', -12.85, -40.76, -1.4],
  ['fassregen', -17.82, -40.76, 1],
  // Hangweg West
  ['bank', -29.8, -40.78, 0.2],
  ['blumenbrett', -28.68, -41.17, 0],
  ['hausnummer', -27.09, -41.17, 0],
  ['schlitten', -31.42, -40.87, -1.6],
  // Hangweg Mitte
  ['teppichrolle', 5.4, -46.93, 0.6],
  ['holzstapel', 7.35, -47.03, -0.1],
  ['blumen', 3.7, -47.11, -1.9],
  ['kreidetafel', 8.85, -46.98, 0.4],
  // Hangweg Ost
  ['schach', 29.6, -40.43, 1.2],
  ['rad', 27.7, -40.83, 2],
  ['hausnummer', 28.39, -41.17, 0],
  ['konserven', 26.15, -40.83, -1.2],
  ['holzstapel', 24.65, -40.83, 0],
  ['eimer', 23.15, -40.83, 0.9],
];
