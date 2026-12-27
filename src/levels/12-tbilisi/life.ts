import type { MotifId } from '../../world/kit-life';

/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */
export const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [
  // Talstrasse: Bank vor dem Haus
  ['bank', -38.1, 49.58, 181.2],
  ['korb', -39.46, 49.67, 180],
  ['hausnummer', -39.04, 49.97, 180],
  ['zigaretten', -37.07, 48.69, 152.5],
  ['zeitung', -37.64, 47.94, 200.1],
  // Weinhaus am Kai
  ['weinfass', 26.4, 49.23, 181.9],
  ['tonkruege', 24.95, 49.68, 178.2],
  ['kreidetafel', 23.65, 49.78, 180.7],
  ['flasche', 24.62, 47.99, 235.6],
  ['korb', 22.74, 49.87, 179.3],
  // Obst vor dem Eingang
  ['melonen', 38.5, 49.66, 181.8],
  ['konserven', 39.95, 49.83, 179.1],
  ['packkisten', 36.5, 49.53, 178.8],
  ['eimer', 41.05, 49.83, 181.5],
  // Bootslager
  ['boot', -47.7, 41.57, -1.4],
  ['netze', -45.1, 41.42, 0.4],
  ['tau', -43.5, 41.42, -0.2],
  // Unter der Mauer am Westaufgang
  ['streu', -36.08, 18.9, -89.8],
  ['reifen', -36.15, 20.33, -91.7],
  ['schacht', -37.53, 19.49, -124.1],
  ['flasche', -36.64, 22.63, -93.8],
  // Stellwerk
  ['sicherungskasten', 22.33, 33.1, 90],
  ['trommel', 23.17, 32.15, 88.6],
  ['isolatoren', 22.77, 30.65, 89.7],
  ['manometer', 22.33, 34.19, 90],
  ['gully', 24.31, 33.41, 158.1],
  // Talmauer Mitte
  ['bank', -5.26, 13.52, 175.3],
  ['fahrplan', -3.72, 13.8, 178.1],
  ['korb', -2.81, 13.73, 179.1],
  ['zeitung', -6.49, 12.14, 115.2],
  ['blumen', -1.75, 13.83, 177.5],
  // Tor am Ausgang
  ['bock', 48.93, 34.2, -90.9],
  ['streu', 48.86, 32.53, -90.2],
  ['poller', 49.1, 35.38, -91],
  ['laterneholz', 49.13, 31.5, -90.9],
  // Quergasse West: Holz und Regen
  ['holzstapel', -40.5, -2.03, -1.9],
  ['fassregen', -41.92, -1.96, 1.3],
  ['leiter', -37.75, -2.37, 0],
  ['eimer', -39, -2.03, -1.9],
  // Vor dem Waerterhaus
  ['kohlen', -54.17, 9.9, -89.6],
  ['rad', -53.95, 8.05, -88.2],
  ['schacht', -55.52, 9, -85.3],
  // Westhof: Waschtag
  ['bank', -26.68, -4.6, 90.8],
  ['blumenbrett', -27.07, -3.6, 90],
  ['schlitten', -26.77, -6.22, 89.4],
  ['fassregen', -26.65, -7.32, 88.4],
  ['handschuh', -26.1, -5.32, 63.5],
  // Unter dem Balkongang
  ['schach', -3.5, -1.23, 1.7],
  ['rad', -5.85, -1.63, -1],
  ['hausnummer', -9.46, -1.97, 0],
  ['flasche', -5.09, -0.71, 27.9],
  // Hof hinter der Werkstatt
  ['trommel', 23.9, -1.07, 178.7],
  ['palette', 25.45, -0.77, 178.5],
  ['gully', 24.49, -2.14, 167.1],
  ['sackkarre', 26.73, -0.72, 181.3],
  // Am Unterwerk
  ['isolatoren', 48.88, 18.8, -90.1],
  ['bock', 48.93, 20.4, -90.4],
  ['sicherungskasten', 49.32, 23.15, -90],
  ['gully', 47.84, 23.15, -59],
  // Treppenfuss Ost
  ['streu', 23.7, -13.9, -1.6],
  ['bank', 21.92, -13.98, 1.9],
  ['flasche', 23.96, -12.96, -21.6],
  ['zigaretten', 26.25, -12.77, -47.9],
  // Obere Station
  ['bank', 0.3, -31.58, 1.7],
  ['strassenschild', 1.8, -31.78, -1.2],
  ['korb', 2.66, -31.67, -1.7],
  ['zeitung', 0, -30.21, 34.4],
  ['fahrplan', 3.57, -31.78, 1.8],
  // Spannstation aussen
  ['trommel', -50.7, -29.63, 0.1],
  ['reifen', -52.15, -29.93, 2],
  ['palette', -53.55, -29.93, 1],
  ['schacht', -51.72, -28.57, -42.1],
  // Aussichtsgrat: Teeplatz
  ['samowar', -14.5, -69.4, -1.1],
  ['bank', -16.1, -69.43, 0.9],
  ['korb', -13.54, -69.52, -0.8],
  ['zigaretten', -15.54, -67.93, -19.7],
];
