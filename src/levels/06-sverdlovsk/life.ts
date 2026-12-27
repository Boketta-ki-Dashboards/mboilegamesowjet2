import type { MotifId } from '../../world/kit-life';

/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */
export const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [
  // Ringstrasse Nord
  ['gully', 44.32, -57.93, 93.1],
  ['streu', 43.04, -57.9, 46.4],
  ['reifen', 44.32, -59.07, 43.6],
  ['bock', 45.31, -60.27, 46.4],
  // Hinter dem Wohnheim
  ['holzstapel', -71.58, 56.55, 43.3],
  ['kohlen', -72.69, 57.98, 46.4],
  ['schlitten', -70.49, 55.4, 44.9],
  ['eimer', -69.64, 54.6, 45.7],
  // Suedtor
  ['poller', 59.77, 38, 17.1],
  ['strassenschild', 60.51, 37.74, 16.1],
  ['handschuh', 60.22, 39.71, 27.3],
  ['korb', 61.36, 37.59, 18.8],
  // Wohnheim
  ['bank', -59.67, 39.75, 44.7],
  ['rad', -61.11, 41.13, 44.7],
  ['zigaretten', -58.35, 40.91, 36.2],
  ['hausnummer', -59.3, 38.83, 45],
  ['korb', -62.1, 42.07, 46],
  // Arbeiterstadt
  ['schach', -30.71, -30.43, 43.1],
  ['teppichrolle', -32.26, -29.3, 45],
  ['blumenbrett', -30, -32.19, 45],
  ['hausnummer', -30.5, -31.68, 45],
  ['eimer', -33.43, -28.27, 46.6],
  // Laden
  ['melonen', -23.69, 3.11, 135.1],
  ['kreidetafel', -24.81, 2.18, 133],
  ['packkisten', -25.79, 0.83, 136.2],
  ['flasche', -23.2, 2.3, 87.5],
  // Westtor
  ['strassenschild', -75.22, 9.32, 134.9],
  ['fahrplan', -76.92, 7.62, 134.9],
  ['zeitung', -74.59, 8.58, 83.4],
  ['gully', -74.35, 7.83, 174.1],
  // Haus 6
  ['schlitten', -17.22, -72.7, 118.5],
  ['holzstapel', -16.48, -71.31, 116.1],
  ['rad', -17.91, -74.17, 117.4],
  // Klubhof
  ['saeule', 21.72, -41.63, 43.6],
  ['aushang', 19.22, -40.11, 45],
  ['bank', 20.27, -40.61, 44.8],
  ['korb', 22.23, -42.69, 43.8],
  // Trambogen
  ['gleisbock', 22.61, -24.24, -44.2],
  ['streuer', 22.18, -25.15, -45],
  ['schacht', 21.8, -23.49, 24.2],
  // Depot Nord
  ['gleisbock', 44.7, -21.34, 45.4],
  ['reifen', 44.1, -20.46, 45.7],
  ['trommel', 45.91, -21.84, 46.5],
  ['sackkarre', 43.24, -19.66, 43.4],
  // Depot Sued
  ['werkbank', 48.15, -2.1, -1.4],
  ['eimer', 46.55, -2.23, 0.5],
  ['isolatoren', 49.9, -2.13, -1.4],
  ['palette', 45.25, -2.03, 0.4],
  // Stempelstelle
  ['kontrolluhr', 62.03, -39.65, -135],
  ['ausweisbrett', 61.45, -39.08, -135],
  ['korb', 62.49, -40.54, -134],
  ['zigaretten', 59.79, -40.58, -71.1],
  // Werkstor
  ['ausweisbrett', 83.82, 19.5, -90],
  ['streu', 83.35, 18.58, -88.9],
  ['bock', 83.43, 21.45, -90.8],
  ['poller', 83.6, 22.63, -88.3],
  // Giesserei
  ['kohlen', 25.5, 58.41, -181.8],
  ['palette', 27.1, 58.43, -179.4],
  ['trommel', 23.85, 58.13, -181.6],
  ['sackkarre', 28.38, 58.48, -178.8],
  ['manometer', 32.1, 58.97, -180],
  // Schrottplatz
  ['reifen', 55.81, 55.1, -31],
  ['fassregen', 54.91, 54.41, -29.2],
  ['palette', 53.8, 53.89, -32.1],
  ['kranhaken', 52.62, 53.12, -33],
  // Werksweg
  ['isolatoren', 25, 26.79, 126.8],
  ['schacht', 25.54, 25.71, 164.3],
  ['laterneholz', 24.25, 26.16, 124.2],
  ['konserven', 25.63, 27.87, 124.7],
];
