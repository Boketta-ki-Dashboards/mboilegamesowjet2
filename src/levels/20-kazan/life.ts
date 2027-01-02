import type { MotifId } from '../../world/kit-life';

/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */
export const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [
  // Ring
  ['fahrplan', 39.58, 84.5, -91.6],
  ['bank', 39.38, 82.95, -90.3],
  ['korb', 39.47, 85.41, -90],
  ['streu', 39.31, 86.55, -90.8],
  // Universitaet
  ['aushang', 50, 47.97, 180],
  ['rad', 51.15, 47.63, 178.1],
  ['zigaretten', 50.52, 46.19, 117.1],
  ['zeitung', 49.78, 46.08, 177.6],
  // Hinter der Universitaet
  ['kohlen', 60.25, 62.6, -0.7],
  ['fassregen', 58.93, 62.45, -1.2],
  ['eimer', 61.65, 62.37, -1.2],
  ['packkisten', 57.35, 62.67, 1.1],
  // Baumanstrasse Mitte
  ['saeule', -14.68, 32.25, 91.1],
  ['kreidetafel', -14.98, 33.55, 89.6],
  ['korb', -15.07, 30.39, 91.4],
  ['flasche', -14.34, 31.29, 120.3],
  // Passage
  ['aushang', -14.47, 47.35, 90],
  ['blumenbrett', -14.47, 48.2, 90],
  ['bank', -14.08, 43.95, 89.1],
  ['zigaretten', -13.01, 43.85, 47.4],
  // Baumanstrasse Sued
  ['kreidetafel', 2.98, 74.2, -91.8],
  ['packkisten', 2.73, 72.55, -88.9],
  ['rad', 3.03, 75.75, -88.1],
  ['hausnummer', 3.37, 79.36, -90],
  // Kai
  ['schlitten', -35.83, 48.38, -89.8],
  ['packkisten', -36.17, 46.65, -91.4],
  ['laterneholz', -35.72, 45.3, -89.8],
  // Tatarenviertel Nord
  ['holzstapel', -74.63, -4.1, 88.2],
  ['schlitten', -74.67, -2.52, 89],
  ['rad', -74.63, -6.05, 88.2],
  ['eimer', -74.63, -7.6, 89.7],
  // Tatarenviertel Sued
  ['holzstapel', -75.03, 71.9, 91.9],
  ['schneezaun', -74.93, 69.5, 90.9],
  ['fassregen', -74.96, 67.58, 88.9],
  ['kohlen', -74.81, 73.7, 90.9],
  // Baeckerei
  ['packkisten', -74.53, 28.3, 89.7],
  ['korb', -74.87, 29.76, 90.8],
  ['kreidetafel', -74.78, 30.67, 91.9],
  // Sportsaal Hof
  ['reifen', 18.07, 26.45, 91.3],
  ['kohlen', 18.1, 24.95, 90.2],
  ['eimer', 17.87, 23.55, 91.3],
  // Gastronom
  ['packkisten', 12.7, 0.67, -1.1],
  ['kreidetafel', 14.35, 0.42, 0.6],
  ['flasche', 11.05, 1.75, -36.1],
  ['korb', 9.59, 0.33, -0.5],
  // Ministerrat
  ['strassenschild', -46.1, -69.28, -1.7],
  ['streuer', -48.5, -69.47, 0],
  ['poller', -45.32, -69.25, -1],
  // Kathedrale
  ['holzstapel', -63.13, -44.95, 91.8],
  ['schacht', -61.99, -46.56, 114.7],
  ['streu', -63, -43.22, 91],
  // Nordhof
  ['teppichrolle', 9.47, -37.7, 89.1],
  ['schlitten', 9.33, -39.33, 88.7],
  ['bank', 9.42, -40.95, 91.8],
  ['hausnummer', 9.03, -36.44, 90],
  // Garagen
  ['reifen', 6.2, -68.57, 181.9],
  ['fassregen', 7.33, -68.44, 181.4],
  ['holzstapel', 4.6, -68.37, 180.2],
  // Graues Haus
  ['strassenschild', 61.6, -35.78, -0.1],
  ['poller', 62.38, -35.75, -0.7],
  ['zigaretten', 61.49, -33.88, -11.5],
  // Zirkus
  ['saeule', 44.3, -54.08, 1.9],
  ['korb', 43.19, -54.47, 0.3],
  ['bank', 46.05, -54.38, 1.4],
];
