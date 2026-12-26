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
  ['boot', -49.48, 38.5, 90],
  ['tau', -49.63, 40.8, 90.9],
  // Unter der Mauer am Westaufgang
  ['streu', -36.08, 18.9, -88.3],
  ['reifen', -36.15, 20.33, -89.2],
  ['schacht', -37.55, 18.99, -95.6],
  ['flasche', -37.29, 19.96, -60.1],
  // Stellwerk
  ['sicherungskasten', 22.33, 29.8, 90],
  ['trommel', 23.17, 30.75, 88.6],
  ['isolatoren', 22.77, 32.25, 89.8],
  ['manometer', 22.33, 28.96, 90],
  ['gully', 24.56, 29.75, 50.5],
  // Talmauer Mitte
  ['fahrplan', -8.23, 15.4, 91.2],
  ['korb', -8.12, 14.49, 90.4],
  ['zeitung', -7.11, 14.17, 94.6],
  // Tor am Ausgang
  ['bock', 48.93, 34.2, -89.1],
  ['streu', 48.86, 32.53, -89.1],
  ['poller', 49.1, 35.38, -89.4],
  ['laterneholz', 49.13, 31.5, -88.9],
  // Quergasse West: Holz und Regen
  ['leiter', -40.38, 6.43, 0],
  // Vor dem Waerterhaus
  ['kohlen', -60.6, 10.2, 88.3],
  ['schacht', -59.25, 11.37, 134],
  // Westhof: Waschtag
  ['bank', -37.2, -1.98, -1.1],
  ['blumenbrett', -40.7, -2.37, 0],
  ['schlitten', -38.83, -2.07, 1.2],
  ['fassregen', -39.93, -1.96, 1.5],
  ['handschuh', -38.71, -0.6, 45],
  // Unter dem Balkongang
  ['schach', -3.5, -1.23, 0.6],
  ['rad', -5.85, -1.63, 0.1],
  ['hausnummer', -9.46, -1.97, 0],
  ['flasche', -2.79, -0.43, -7.5],
  // Hof hinter der Werkstatt
  ['trommel', 23.9, -1.07, 181.7],
  ['palette', 25.45, -0.77, 180.3],
  ['gully', 24.47, -1.92, 209.1],
  ['sackkarre', 26.73, -0.72, 181.7],
  // Am Unterwerk
  ['isolatoren', 48.88, 18.8, -91.2],
  ['bock', 48.93, 20.4, -90.9],
  ['sicherungskasten', 49.32, 23.15, -90],
  ['gully', 47.05, 23.15, -51.3],
  // Treppenfuss Ost
  ['streu', 23.7, -13.9, 0.8],
  ['bank', 21.92, -13.98, 1.7],
  ['flasche', 26.02, -12.29, 55],
  ['zigaretten', 26.81, -12.86, -17.2],
  // Obere Station
  ['bank', 0.3, -31.58, -1.4],
  ['strassenschild', 1.8, -31.78, -0.8],
  ['korb', 2.66, -31.67, -1.4],
  ['zeitung', -0.92, -30.43, 24.6],
  ['fahrplan', 3.57, -31.78, 0.1],
  // Spannstation aussen
  ['trommel', -42.3, -29.63, 1],
  ['reifen', -43.75, -29.93, 0.1],
  ['palette', -45.15, -29.93, -0.8],
  ['schacht', -43.66, -28.22, 61.7],
  // Aussichtsgrat: Teeplatz
  ['samowar', -14.5, -69.4, -1.7],
  ['bank', -16.1, -69.43, -1.1],
  ['korb', -13.54, -69.52, 0.9],
  ['zigaretten', -15.24, -67.96, 60.5],
];
