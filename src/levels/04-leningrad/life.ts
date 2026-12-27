import type { MotifId } from '../../world/kit-life';

/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */
export const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [
  // Kanal Ost
  ['gelaender', 59.7, 4.03, -181.6],
  ['bank', 57.35, 3.78, -179.1],
  ['zeitung', 57.68, 1.94, -143],
  ['poller', 61.33, 3.95, -178.7],
  // Theatergarten
  ['bank', 5.04, -28.35, 4.6],
  ['blumen', 6.72, -28.63, 3.4],
  ['becher', 7.77, -28.7, 5.9],
  ['korb', 8.47, -28.75, 6.8],
  // Suedseite Ost
  ['hausnummer', 38.81, 69.97, 180],
  ['fassregen', 40.37, 69.56, 178.5],
  ['rad', 41.85, 69.63, 178.2],
  ['schacht', 40.83, 68.81, 172.5],
  // Prospekt West
  ['bank', -39.8, 44.42, -1.1],
  ['zeitung', -40.64, 45.17, -31.1],
  ['gully', -39.62, 45.56, 10.3],
  ['hausnummer', -42.96, 44.03, 0],
  ['korb', -38.44, 44.33, 0.2],
  // Prospekt Mitte
  ['saeule', 13.25, 44.72, 0.7],
  ['fahrplan', 10.75, 44.22, 0.8],
  ['zigaretten', 12.26, 45.64, -15.4],
  ['strassenschild', 9.7, 44.22, 1.8],
  // Prospekt Ost
  ['rad', 47.7, 44.37, -1.6],
  ['hausnummer', 48.87, 44.03, 0],
  ['becher', 46.35, 44.32, 1.9],
  ['gully', 47.09, 46.17, -62],
  // Suedseite
  ['blumenbrett', -20.2, 69.97, 180],
  ['hausnummer', -22.51, 69.97, 180],
  ['korb', -21.16, 69.67, 181.1],
  ['teppichrolle', -19.05, 69.53, 179],
  // Hof 9
  ['holzstapel', -1.53, 19.75, 90.9],
  ['rad', -1.53, 21.7, 90],
  ['fassregen', -1.46, 23.17, 89.9],
  ['schach', -1.13, 26.35, 88.8],
  ['eimer', -1.53, 27.8, 89.9],
  // Waschhof
  ['korb', -43.55, 12.23, 1.7],
  ['eimer', -42.64, 12.27, -1.6],
  ['fassregen', -41.61, 12.35, -0.6],
  ['holzstapel', -40.19, 12.27, -0.6],
  ['schacht', -43.3, 12.98, -62.7],
  // Kanal Sued
  ['poller', -28.31, 2.52, -175.9],
  ['gelaender', -26.68, 2.45, -175.5],
  ['flasche', -27.12, 1.62, -156.8],
  ['handschuh', -27.91, 1.45, -152.8],
  // Kanal Mitte
  ['poller', 7.95, -0.74, -173.8],
  ['gelaender', 6.33, -0.52, -174.8],
  ['korb', 4.61, -0.52, -175],
  ['zigaretten', 7.74, -2.59, -136.4],
  // Druckerei
  ['zeitstapel', 23.83, 6.08, 3],
  ['sackkarre', 22.77, 6.34, 5.3],
  ['palette', 25.14, 6.21, 4.7],
  ['aushang', 27.94, 5.45, 4.4],
  // Osthof
  ['holzstapel', 38.05, 31.63, 181.8],
  ['schlitten', 36.47, 31.67, 178.4],
  ['kohlen', 35, 31.41, 179.1],
  ['leiter', 32.35, 31.97, 180],
  // Theater
  ['saeule', -8.05, -56.28, -0.1],
  ['bank', -9.8, -56.58, -0.3],
  ['blumen', -11.5, -56.71, 0.5],
  ['korb', -12.56, -56.67, 0.1],
  // Theater Seite
  ['leiter', 23.03, -58.37, 90],
  ['packkisten', 23.67, -59.75, 90.9],
  ['laterneholz', 23.22, -61.1, 90.1],
  ['kreidetafel', 23.42, -61.9, 89.3],
  // Archivgasse
  ['zeitstapel', 55.66, -44.4, -89.8],
  ['sackkarre', 55.48, -42.42, -90.1],
  ['gully', 54.17, -44.44, -60.3],
  ['rad', 55.63, -40.9, -88.8],
  // Bahnhof
  ['fahrplan', -60.66, -49.66, 176.9],
  ['sackkarre', -59.57, -49.89, 176.9],
  ['bank', -62.2, -49.95, 178],
  ['kontrolluhr', -57.11, -49.26, 176.6],
];
