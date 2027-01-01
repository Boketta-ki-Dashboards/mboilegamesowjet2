import type { MotifId } from '../../world/kit-life';

/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */
export const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [
  // Brotladen am Prospekt
  ['korb', 32.73, -42.7, 90.6],
  ['kreidetafel', 32.82, -41.79, 90.3],
  ['packkisten', 33.07, -40.14, 90.4],
  ['bank', 32.82, -38.04, 91.5],
  // Vor Haus 8
  ['zeitung', 33.81, -31.33, 90.9],
  ['zigaretten', 34.29, -32.73, 147.4],
  // Radioklub Hof
  ['trommel', 21.13, -5.75, -89.4],
  ['isolatoren', 21.53, -4.25, -90.7],
  ['sicherungskasten', 21.97, -5.2, -90],
  ['leiter', 21.97, -6.42, -90],
  // Hof Nord
  ['holzstapel', 23.7, -16.37, 178.5],
  ['kohlen', 25.5, -16.59, 181.6],
  ['eimer', 26.9, -16.37, 181.2],
  ['blumenbrett', 29.5, -16.03, 180],
  // Fotoatelier
  ['rad', 33.45, 17.65, 88.3],
  ['zeitung', 34.29, 18.05, 68.8],
  ['becher', 33.4, 19, 88.6],
  // Hof Sued
  ['teppichrolle', 16.62, 34.4, 89.6],
  ['samowar', 16.6, 36, 89],
  ['schach', 16.92, 32.5, 88.3],
  ['fassregen', 16.6, 37.08, 90.1],
  // Garagen
  ['reifen', 24.7, 49.92, -1.4],
  ['eimer', 23.5, 49.72, 1.9],
  ['kohlen', 26.2, 49.95, 1.9],
  // Apotheke
  ['samowar', 52.56, 37.6, -88.2],
  ['bank', 52.58, 39.2, -90.2],
  ['aushang', 52.97, 42.3, -90],
  // Theater
  ['aushang', 53.97, -14.39, -90],
  ['blumen', 53.71, -11.7, -88.3],
  ['becher', 53.68, -9.3, -88.8],
  // Gastronom
  ['packkisten', 52.33, -34.2, -92],
  ['sackkarre', 52.48, -35.83, -88],
  ['korb', 52.67, -32.74, -88.6],
  ['flasche', 51.49, -33.36, -125],
  // Werkstatt Hof
  ['rad', -35.65, 1.37, 0.5],
  ['kofferradio', -37.2, 1.35, -0.9],
  ['palette', -33.9, 1.57, -0.3],
  ['trommel', -38.55, 1.87, -0.3],
  // Slobodka
  ['holzstapel', -44.37, -2.8, -89.4],
  ['fassregen', -44.44, -1.37, -88.2],
  ['korb', -44.33, -0.54, -88.9],
  ['blumenbrett', -44.03, -5.8, -90],
  // Slobodka Sued
  ['schach', -54.1, 41.57, -1],
  ['eimer', -55.55, 41.17, 0.1],
  ['hausnummer', -53.03, 40.83, 0],
  ['leiter', -52.5, 40.83, 0],
  // Museumshof
  ['streu', -37.49, 30.2, -91.5],
  ['schacht', -38.82, 29.31, -95.8],
  ['blumen', -37.29, 31.68, -88.4],
  // Uferstrasse West
  ['tau', -24.23, 2.3, 89],
  ['poller', -24.6, 3.23, 89],
  ['boot', -24.08, -0.9, 89.6],
  ['netze', -24.23, -3.5, 88.8],
  // Bergrettung
  ['leiter', -50.4, -39.97, 0],
  ['tau', -49.05, -39.38, 1.9],
  ['holzstapel', -47.45, -39.63, -1.5],
  ['schlitten', -45.87, -39.67, 0.8],
  // Sendehaus
  ['trommel', -41.5, -62.13, 1.7],
  ['isolatoren', -40, -62.53, 1.3],
  ['sicherungskasten', -42.62, -62.97, 0],
  ['manometer', -36.1, -62.97, 0],
  // Unterer Kai
  ['tau', 21.38, -7, -89.2],
  ['eimer', 21.63, -3.25, -91.9],
  ['netze', 21.38, -9.95, -91.7],
];
