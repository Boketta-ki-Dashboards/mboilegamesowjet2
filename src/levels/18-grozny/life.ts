import type { MotifId } from '../../world/kit-life';

/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */
export const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [
  // Brotladen
  ['korb', -59.6, -39.83, 180.2],
  ['packkisten', -61.06, -40.17, 179.5],
  ['melonen', -63.06, -40.04, 181.4],
  ['kreidetafel', -64.51, -39.92, 180.6],
  // Vor Haus 9
  ['bank', -46.52, -20.95, -88.7],
  ['teetisch', -46.54, -22.55, -88.1],
  ['zeitung', -47.97, -21.51, -148.3],
  ['hausnummer', -46.13, -21.68, -90],
  // Vor Haus 13
  ['schach', -61.1, -6.77, 181.3],
  ['rad', -63, -6.37, 181.9],
  ['blumen', -64.7, -6.29, 178.5],
  ['zigaretten', -60.15, -7.27, 128.3],
  // Vor Haus 21
  ['samowar', -47.79, 42.2, -90.7],
  ['fassregen', -47.79, 41.13, -90.5],
  ['bank', -47.77, 39.65, -91],
  ['eimer', -47.72, 38.1, -91.9],
  // Teestube
  ['teetisch', -44.3, -15.55, -1.3],
  ['melonen', -42.8, -15.45, 0.7],
  ['samowar', -41.3, -15.55, 0],
  ['becher', -40.35, -15.68, -0.9],
  // Denkmal
  ['blumen', -36.44, -50.4, -91.7],
  ['bank', -36.57, -52.1, -91.2],
  ['handschuh', -37.92, -51.63, -106.9],
  // Umkleide
  ['ausweisbrett', -43.3, 16.97, -180],
  ['aushang', -44.26, 16.97, -180],
  ['handschuh', -44.06, 15.24, -205.3],
  ['rad', -39.9, 16.63, -180.2],
  // Werkstor innen
  ['kontrolluhr', -30.49, 1.97, -180],
  ['aushang', -31.47, 1.97, -180],
  ['schacht', -30.38, -0.01, -138.6],
  ['gully', -31.3, 0.82, -169.9],
  // Kompressorhalle Front
  ['trommel', 0.3, -5.13, -1.3],
  ['manometer', 1.52, -5.97, 0],
  ['palette', -1.25, -5.43, 0.8],
  ['eimer', -2.55, -5.63, 1.7],
  ['sicherungskasten', 2.95, -5.97, 0],
  // Gleise
  ['gleisbock', -19.1, -28.77, 181.2],
  ['poller', -18.42, -28.65, 180.1],
  ['streu', -17.37, -28.89, 178.3],
  // Nordhof
  ['gleisbock', 12.85, -47.48, 1.4],
  ['trommel', 14.05, -46.98, -1.9],
  ['reifen', 15.5, -47.28, 0],
  ['kohlen', 17, -47.25, 1.7],
  // Hallenstrasse
  ['palette', 22.13, 1.6, -88.8],
  ['sackkarre', 22.18, 0.33, -89.7],
  ['isolatoren', 22.23, -0.9, -91.8],
  ['reifen', 22.13, -2.25, -88.8],
  // Schlosserei
  ['werkbank', 32.7, 16.51, 180.1],
  ['leiter', 31.76, 16.97, 180],
  ['eimer', 31.1, 16.63, 179.2],
  ['packkisten', 36.65, 16.33, 180.5],
  // Archiv
  ['zeitstapel', -7.5, 23.66, 180.1],
  ['aushang', -8.6, 23.97, 180],
  ['bank', -5.95, 23.58, 182],
  // Suedhof
  ['korb', 6.1, 35.48, -0.4],
  ['fassregen', 5.26, 35.6, -0.8],
  ['sackkarre', 6.98, 35.67, 0.5],
  ['palette', 8.26, 35.72, 0.8],
  // Block drei Hof
  ['trommel', 34.1, -24.13, 0.5],
  ['handschuh', 33.32, -23.28, -50.2],
  ['manometer', 33.28, -24.97, 0],
  ['schacht', 34.5, -23, -47.9],
  // Tanklager
  ['manometer', 48.03, 30, 90],
  ['poller', 48.25, 29.12, 91.8],
  ['leiter', 48.03, 27.04, 90],
  ['reifen', 48.57, 28.19, 89],
];
