import type { NightDef } from '../../gameplay/night';

export const night: NightDef = {
  rule: 'tram',
  guise: 'police',
  learn: {
    de: 'Solange die Bahn zwischen euch steht, sieht er dich nicht. Fährt sie, hört er dich auch nicht.',
    en: 'While the tram stands between you, he cannot see you. While it moves, he cannot hear you either.',
    ru: 'Пока трамвай между вами, он тебя не видит. Пока едет — ещё и не слышит.',
  },
  start: { x: 33, z: 45, yaw: -1.5 },
  friend: { x: 30, z: -26.4, yaw: 0.2 },
  tip: {
    de: 'Warte auf die Bahn und geh auf ihrer anderen Seite mit. Sie hält zweimal, jedes Mal eine Viertelminute.',
    en: 'Wait for the tram and walk along on its far side. It stops twice, a quarter of a minute each time.',
    ru: 'Дождись трамвая и иди за ним с другой стороны. Он стоит дважды, по четверти минуты.',
  },
  from: { x: 0, z: 8 },
  routes: [
    {
      name: { de: 'Mit dem letzten Wagen', en: 'On the last tram', ru: 'Последним вагоном' },
      via: [
        [30, 3],
        [44, -4],
      ],
    },
    {
      name: { de: 'Über den Fluss', en: 'Across the river', ru: 'Через реку' },
      via: [
        [8.8, 30],
        [-30, 45],
      ],
    },
  ],
  cuts: [
    { x: -41, z: -19 },
    { x: -1.6, z: -19 },
    { x: 30, z: -19 },
    { x: 8.8, z: 26 },
    { x: 43.4, z: 24 },
    { x: -48, z: 2 },
  ],
  variants: [
    {
      id: 'ufer',
      first: [
        [8.8, 24],
        [20, 44],
      ],
      beat: [
        [-10, 44],
        [20, 44],
        [8.8, 20],
        [0, 4],
      ],
      folk: ['quiet', 'warn'],
      phase: 0,
    },
    {
      id: 'strasse',
      first: [
        [0, 8],
        [30, 8],
      ],
      beat: [
        [-30, 4],
        [28, 12],
        [0, 4],
        [-12, -6],
      ],
      folk: ['warn', 'report'],
      phase: 7,
    },
    {
      id: 'oben',
      first: [
        [-2, -28],
        [-12, -4],
      ],
      beat: [
        [-4, -30],
        [30, -27],
        [14, -12],
        [0, 8],
      ],
      folk: ['quiet', 'report'],
      phase: 3,
    },
  ],
  moments: ['bell', 'windows', 'steps', 'whisper', 'gramophone', 'lamp'],
  film: {
    kind: 'tram',
    plate: 'VOZOVNA',
    tint: 0x9c2f22,
    board: [57.6, -11.6, Math.PI / 2],
    side: -1,
    speed: 7,
    poles: false,
    path: [
      [57.6, -11.6],
      [57.7, -24],
      [60, -38],
      [70, -54],
      [92, -62],
    ],
    crane: { from: [54.4, 2.8, -4], to: [40, 24, 26], look: [57, 1.4, -14], end: [-10, 26, -60] },
    fog: 0.45,
  },
  film2: {
    kind: 'ferry',
    plate: 'VLTAVA',
    tint: 0x4a5148,
    board: [-70.2, 60, Math.PI],
    side: 1,
    speed: 5,
    y: -4.6,
    path: [
      [-70.2, 60],
      [-86, 61],
      [-116, 70],
      [-146, 84],
    ],
    crane: { from: [-64, -0.4, 50], to: [-52, 20, 42], look: [-71, -2, 60], end: [-120, 8, 92] },
    fog: 0.5,
  },
};
