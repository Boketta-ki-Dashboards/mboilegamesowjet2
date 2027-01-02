import type { MotifId } from '../../world/kit-life';

/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */
export const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [
  // Haus 13
  ['hausnummer', -21.97, 48.6, 90],
  ['bank', -21.58, 47.45, 89.2],
  ['korb', -21.67, 46.09, 89.1],
  ['teppichrolle', -21.53, 44.73, 88.9],
  // Westhof
  ['rad', -34.37, 48.4, -91.7],
  ['kohlen', -34.59, 46.55, -91],
  ['eimer', -34.37, 45.15, -89.5],
  ['bank', -34.42, 43.6, -91.4],
  // Schule vorn
  ['aushang', -76.3, 59.53, 0],
  ['rad', -77.45, 59.87, -1.9],
  ['korb', -75.79, 59.83, 1.8],
  ['zeitung', -75.78, 61.42, -10.4],
  // Schule hinten
  ['kohlen', -71.65, 43.91, 179.2],
  ['fassregen', -70.32, 44.06, 178.7],
  ['packkisten', -73.6, 43.83, 181.4],
  // Universam
  ['kreidetafel', -37.58, -8.4, 88.7],
  ['packkisten', -37.33, -6.75, 89.2],
  ['korb', -37.67, -9.31, 90.6],
  ['flasche', -36.75, -8.02, 58],
  // Kindergarten
  ['blumenbrett', -74.25, -13.61, 5.7],
  ['eimer', -78, -12.89, 6.8],
  ['bank', -79.54, -12.69, 5.6],
  // Kulturpalast
  ['saeule', -16.5, -35.28, 0.5],
  ['aushang', -15.4, -35.97, 0],
  ['korb', -17.61, -35.67, -1.7],
  // Parkrand
  ['bank', -0.5, -56.42, 178.6],
  ['korb', 0.86, -56.33, 179],
  ['flasche', -0.38, -58.05, 186.4],
  ['saeule', 1.97, -56.72, 180.2],
  // Hotel
  ['strassenschild', 35.21, -15.03, 43.2],
  ['korb', 34.68, -14.34, 45.6],
  ['zigaretten', 38.88, -16.87, 44.5],
  // Fernmeldeamt
  ['aushang', 58.17, 18.97, 180],
  ['isolatoren', 57.25, 18.53, 180.7],
  ['trommel', 55.75, 18.13, 181.8],
  // Osthof
  ['teppichrolle', 36.47, 53.05, 90.2],
  ['kohlen', 36.6, 54.9, 90.3],
  ['rad', 36.37, 56.75, 89.4],
  ['hausnummer', 36.03, 51.58, 90],
  // Werkstatt
  ['reifen', 55.93, 48.3, -88.8],
  ['palette', 55.93, 46.9, -91.7],
  ['trommel', 55.63, 49.75, -88.9],
  ['kranhaken', 55.98, 45.5, -91.1],
  // Schwimmhalle
  ['aushang', 55.97, -43.89, -90],
  ['korb', 55.67, -44.61, -91.4],
  ['bank', 55.58, -45.97, -91],
  // Janow
  ['gleisbock', 55.13, 83.5, -88.3],
  ['packkisten', 54.83, 85, -91.5],
  ['fahrplan', 55.28, 86.65, -88.2],
];
