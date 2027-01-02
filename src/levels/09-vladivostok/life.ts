import type { MotifId } from '../../world/kit-life';

/** Strassenleben: [Motiv, x, z, Drehung in Grad]. Gesetzt mit tools/life-place.ts aus den Szenen in tools/life-spec.ts. */
export const LIFE: readonly (readonly [MotifId, number, number, number?])[] = [
  // Serpentine
  ['streuer', 55.82, -39.77, 0],
  ['schacht', 54.98, -37.67, -37.9],
  // Unterer Hang
  ['holzstapel', -50.37, 45.05, -88.4],
  ['kohlen', -50.59, 46.85, -91.9],
  ['fassregen', -50.44, 48.18, -91.9],
  ['schlitten', -50.33, 49.28, -89.6],
  // Hafenplatz
  ['bank', -1.42, 45.6, -90.6],
  ['korb', -1.33, 49.21, -90.7],
  ['zigaretten', -2.2, 44.77, -83.2],
  ['zeitung', -3.02, 47.44, -45.9],
  // Swetlanskaja 20
  ['hausnummer', -52.48, -68.08, 1.1],
  ['bank', -50.22, -67.73, -0.5],
  ['zeitung', -51.66, -67.12, -37.5],
  ['korb', -51.88, -67.79, -0.6],
  ['rad', -48.22, -67.82, 3],
  // Swetlanskaja 24
  ['hausnummer', 9.08, -71.87, -1.1],
  ['blumenbrett', 5.53, -71.94, -1.1],
  ['saeule', 8.16, -71.2, -0.5],
  ['zigaretten', 9.12, -69.62, 59.9],
  // Obere Terrasse
  ['gelaender', 31.65, -57.75, -7.7],
  ['kreidetafel', 29.73, -57.75, -6.3],
  ['melonen', 28.28, -57.81, -9.4],
  ['flasche', 33.39, -56.38, 57],
  // Denkmalplatz
  ['bank', -5.36, -24.87, -5.6],
  ['schach', -7.29, -24.77, -9.2],
  ['becher', -4.01, -24.79, -7.9],
  ['blumen', -8.81, -25.46, -8],
  // Ostterrasse
  ['fahrplan', 44.16, -9.82, -165.7],
  ['strassenschild', 45.19, -10.05, -167.4],
  ['fassregen', 43.11, -9.82, -168.6],
  ['gully', 44.19, -10.79, -197.9],
  // Durchgangshof
  ['holzstapel', -43.5, -18.37, 178.2],
  ['teppichrolle', -45.45, -18.47, 180.6],
  ['eimer', -47, -18.37, 181.2],
  ['rad', -48.55, -18.37, 179.6],
  // Mitteltreppe
  ['streu', 8.77, 7.85, 89],
  ['schacht', 9.56, 8.84, 126.2],
  ['laterneholz', 8.5, 6.83, 90.8],
  ['handschuh', 9.96, 6.79, 147.4],
  // Markthof
  ['packkisten', -35.85, 14.67, 3.3],
  ['konserven', -37.52, 14.45, 1.5],
  ['sackkarre', -38.58, 14.66, 3.8],
  ['kohlen', -39.95, 14.8, 4.3],
  // Ozeanski 9
  ['hausnummer', 21.17, 24.2, -90],
  ['teetisch', 20.76, 23.45, -91.7],
  ['blumenbrett', 21.17, 25.22, -90],
  ['fassregen', 20.76, 25.73, -91.5],
  // Bootswerkstatt
  ['boot', 43.95, 21.73, 179.2],
  ['tau', 41.65, 21.88, 180.1],
  ['werkbank', 37.25, 22.01, 180.2],
  ['reifen', 35.55, 21.93, 181.4],
  // Lager 7
  ['palette', -39.5, 52.47, 0.5],
  ['sackkarre', -40.77, 52.42, 1.8],
  ['trommel', -37.95, 52.77, 0.6],
  ['kranhaken', -41.95, 52.42, -1.8],
  // Hafenbuero
  ['poller', 10.2, 51.85, 0.6],
  ['netze', 8.97, 52.22, 0.7],
  ['ausweisbrett', 11.2, 51.63, 0],
  ['tau', 12.03, 52.22, -0.8],
  // Kai Ost
  ['poller', 34.23, 48.95, 91.9],
  ['netze', 34.6, 47.72, 91.8],
  ['boot', 34.75, 45.12, 91.1],
  ['isolatoren', 34.45, 42.77, 89.5],
  // Kai West
  ['poller', -19.7, 59.85, 177.2],
  ['tau', -18.76, 59.5, 179.4],
  ['fassregen', -20.45, 59.64, 180.1],
  ['kranhaken', -17.46, 59.63, 178.6],
];
