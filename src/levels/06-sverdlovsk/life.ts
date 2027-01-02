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
  ['bank', -51.24, 52.98, -135.8],
  ['rad', -52.62, 54.43, -136.5],
  ['zigaretten', -52.94, 52.11, -178.5],
  ['hausnummer', -49.88, 52.17, -135],
  ['korb', -53.56, 55.42, -135.8],
  // Arbeiterstadt
  ['schach', -30.71, -30.43, 46.5],
  ['teppichrolle', -32.26, -29.3, 44.8],
  ['blumenbrett', -30, -32.18, 45],
  ['hausnummer', -28.43, -33.75, 45],
  ['eimer', -33.43, -28.27, 43.9],
  // Laden
  ['melonen', -23.69, 3.11, 136.7],
  ['kreidetafel', -24.81, 2.18, 133.6],
  ['packkisten', -25.79, 0.83, 136.2],
  ['flasche', -21.36, 3.2, 120],
  // Westtor
  ['strassenschild', -75.22, 9.32, 136.1],
  ['fahrplan', -76.92, 7.62, 134.1],
  ['zeitung', -74.15, 8.15, 96.4],
  ['gully', -75.09, 7.71, 67.2],
  // Haus 6
  ['schlitten', -37.57, -70.5, 89.7],
  ['holzstapel', -37.53, -68.93, 91.9],
  ['rad', -37.53, -72.12, 90.3],
  ['hausnummer', -37.87, -69.68, 90],
  // Klubhof
  ['saeule', 21.72, -41.63, 45.6],
  ['aushang', 20.41, -41.3, 45],
  ['bank', 19.95, -40.29, 45.6],
  ['korb', 22.23, -42.69, 45.6],
  // Trambogen
  ['gleisbock', 21.45, -6.41, -134.3],
  ['bock', 20.49, -5.53, -134.2],
  ['schacht', 21.26, -7.98, -88.5],
  // Depot Nord
  ['gleisbock', 53.05, -12.57, 181.3],
  ['reifen', 52, -12.77, 180.3],
  ['trommel', 50.55, -13.07, 180.7],
  ['sackkarre', 49.23, -12.72, 181.9],
  // Depot Sued
  ['werkbank', 48.15, -2.1, 0.7],
  ['eimer', 46.55, -2.23, 1],
  ['isolatoren', 49.9, -2.13, 0],
  ['palette', 45.25, -2.03, -2],
  // Stempelstelle
  ['kontrolluhr', 62.03, -39.65, -135],
  ['ausweisbrett', 61.21, -38.84, -135],
  ['korb', 62.49, -40.54, -134.1],
  ['zigaretten', 60.93, -40.88, -200.2],
  // Werkstor
  ['ausweisbrett', 83.82, 18.56, -90],
  ['streu', 83.35, 22.22, -88.5],
  ['bock', 83.43, 23.9, -88.4],
  ['poller', 83.6, 19.07, -89],
  // Giesserei
  ['kohlen', 25.5, 58.41, -180],
  ['palette', 27.1, 58.43, -179],
  ['trommel', 23.85, 58.13, -181.3],
  ['sackkarre', 28.38, 58.48, -181.6],
  ['manometer', 32.1, 58.97, -180],
  // Schrottplatz
  ['reifen', 55.81, 55.1, -31.5],
  ['fassregen', 54.91, 54.41, -30.9],
  ['palette', 53.8, 53.89, -31],
  ['kranhaken', 52.62, 53.12, -31.9],
  // Werksweg
  ['isolatoren', 20.18, 32.85, -38.7],
  ['schacht', 19.71, 34.35, -13.7],
  ['laterneholz', 21.64, 33.76, -39.6],
  ['konserven', 19.29, 31.97, -38.2],
  // Maschinenhalle
  ['palette', 2.57, 54.75, 90.3],
  ['kranhaken', 2.52, 56.15, 90.5],
  ['trommel', 2.87, 57.6, 88.4],
  ['fassregen', 2.45, 58.88, 89.5],
  // Gleistor
  ['gleisbock', -22.01, 43.9, -136],
  ['streuer', -22.36, 44.73, -135],
  ['poller', -21.44, 43.5, -133],
  // Palast
  ['aushang', -48.93, -77.7, -90],
  ['blumen', -49.19, -78.55, -89.7],
  ['strassenschild', -49.12, -77.05, -88.9],
  ['zigaretten', -49.93, -76.99, -61.1],
  // Palasthof
  ['kohlen', -37.3, -76, 88.9],
  ['holzstapel', -37.53, -74.2, 89.5],
  ['eimer', -37.53, -77.4, 89.9],
  // Passierstelle
  ['ausweisbrett', 31.66, -32.12, 45],
  ['rad', 31.09, -31.06, 44.7],
  ['korb', 32.24, -32.27, 43],
  ['zeitung', 33.27, -31.21, -3.8],
];
