import type { MotifId } from '../../world/kit-life';

/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */
export const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [
  // Alleeanfang
  ['bank', -49.43, 35.6, 90.8],
  ['kreidetafel', -49.43, 37.15, 91.4],
  ['zigaretten', -47.92, 35.6, 115.9],
  ['strassenschild', -49.63, 38.2, 91],
  // Vorplatz West
  ['schach', -17.7, 24.27, 0.1],
  ['becher', -18.95, 23.82, 0.5],
  ['streuer', -16.49, 23.53, 0],
  ['eimer', -19.85, 23.87, -1],
  // Vorplatz Mitte
  ['kofferradio', 5.05, 23.85, -1.7],
  ['korb', 5.96, 23.83, 1.7],
  ['fahrplan', 6.87, 23.72, -1.5],
  ['handschuh', 3.6, 25.22, 9.5],
  // Vorplatz Ost
  ['rad', 25.8, 32.52, -0.5],
  ['zeitung', 26.54, 33.96, -20.1],
  ['flasche', 24.86, 33.18, -55.1],
  ['poller', 24.52, 32.4, 1.6],
  // Rampe Gepaeck
  ['sackkarre', 33.57, 28.52, -1.9],
  ['packkisten', 31.95, 28.67, 1.6],
  ['schacht', 35.73, 29.85, -0.7],
  // Ostecke Vorplatz
  ['palette', 46.07, 24.1, 90.2],
  ['trommel', 46.37, 25.65, 91.1],
  ['leiter', 45.53, 24.91, 90],
  ['reifen', 46.07, 27.1, 88.8],
  // Bahnsteig 1 West
  ['sackkarre', -21.3, 7.98, 181.8],
  ['kontrolluhr', -20.2, 8.47, 180],
  ['zigaretten', -21.16, 6.62, 233.3],
  ['handschuh', -20.73, 7.46, 192.4],
  // Bahnsteig 1 Mitte
  ['korb', -9.26, 8.17, 181.9],
  ['zeitung', -7.22, 6.66, 225.3],
  ['eimer', -10.17, 8.13, 178.8],
  ['packkisten', -11.82, 7.83, 180.8],
  // Bahnsteig 1 Ost
  ['palette', 49.28, 7.75, -91.1],
  ['fassregen', 49.41, 6.53, -90.8],
  ['sicherungskasten', 49.82, 8.71, -90],
  ['gully', 47.87, 8.98, -46.4],
  // Insel Mitte
  ['korb', 8.33, -25.4, 88.3],
  ['zeitung', 9.04, -25.81, 78.1],
  ['eimer', 8.37, -26.31, 88.7],
  ['zigaretten', 9.57, -26.47, 63.4],
  // Insel Ost
  ['sackkarre', 49.33, -15.6, -91.1],
  ['schach', 49.08, -17.02, -91.9],
  ['handschuh', 47.88, -16.48, -146.8],
  ['kontrolluhr', 49.82, -19.9, -90],
  // Rangierfeld
  ['gleisbock', -18.5, -27.97, 179.9],
  ['schacht', -18.92, -29.48, 120.3],
  ['kohlen', -17.25, -28.19, 181.6],
  ['trommel', -15.6, -28.47, 178.7],
  // Rangierfeld Mitte
  ['gleisbock', 7.4, -27.97, 178.7],
  ['palette', 6.25, -28.17, 180.2],
  ['bock', 4.6, -28.02, 182],
  ['laterneholz', 3.45, -27.82, 178.1],
  // Wegwaerterplatz
  ['holzstapel', -14.4, -40.83, 0.5],
  ['rad', -16.35, -40.83, 0.8],
  ['teetisch', -12.85, -40.76, 1.5],
  ['fassregen', -17.82, -40.76, -0.5],
  // Hangweg West
  ['bank', -29.8, -40.78, -1.9],
  ['blumenbrett', -30.85, -41.17, 0],
  ['hausnummer', -29.05, -41.17, 0],
  ['schlitten', -28.17, -40.87, 0.9],
  // Hangweg Mitte
  ['teppichrolle', 4.3, -40.73, -0.5],
  ['holzstapel', 2.35, -40.83, 2],
  ['blumen', 6, -40.91, 0.7],
  ['kreidetafel', 0.85, -40.78, -0.7],
  // Hangweg Ost
  ['hausnummer', 33.6, -57.47, 0],
];
