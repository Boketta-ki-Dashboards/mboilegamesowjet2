import type { NightDef } from '../../gameplay/night';

export const night: NightDef = {
  rule: 'shutters',
  guise: 'overseer',
  learn: {
    de: 'Zwei Schläge mit dem Stock, dann kommt das Gitter. Er schließt nur, wo niemand steht.',
    en: 'Two raps of the stick, then the shutter comes down. He only closes where nobody stands.',
    ru: 'Два удара палкой — и опускается решётка. Он закрывает только там, где никого нет.',
  },
  start: { x: -35, z: 39, yaw: 1.4 },
  friend: { x: 38.4, z: 10.6, yaw: -1.2 },
  tip: {
    de: 'Die Öffnungen an den Seiten bleiben immer auf. Merk dir, welches Gitter schon unten ist.',
    en: 'The side openings always stay open. Remember which shutters are already down.',
    ru: 'Боковые проёмы открыты всегда. Запоминай, какие решётки уже опущены.',
  },
  from: { x: 48.2, z: -50.4 },
  routes: [
    {
      name: { de: 'Helles Nordosttor', en: 'Bright northeast gate', ru: 'Светлые ворота' },
      via: [
        [21.4, -38],
        [45, -27],
        [44, -4],
      ],
    },
    {
      name: { de: 'Umweg unter den Stoffbahnen', en: 'Detour under the awnings', ru: 'Обход под навесами' },
      via: [
        [21.4, -38],
        [29.2, -26],
        [29, -4],
        [31, 14],
      ],
    },
  ],
  variants: [
    {
      id: 'markt',
      first: [
        [0, 20],
        [-14, 20],
      ],
      beat: [
        [-18, 8],
        [6, 8],
        [18, -10],
        [0, 26],
      ],
      folk: ['warn', 'quiet'],
      phase: 0,
    },
    {
      id: 'hof',
      first: [
        [14, 20],
        [30, 0],
      ],
      beat: [
        [30, -4],
        [-6, -10],
        [-30, -4],
        [10, 24],
      ],
      folk: ['quiet', 'warn'],
      phase: 7,
    },
    {
      id: 'mahalla',
      first: [
        [-20, 24],
        [-29, 4],
      ],
      beat: [
        [-29, -12],
        [0, -38],
        [24, -38],
        [-6, 8],
      ],
      folk: ['warn', 'report'],
      phase: 12,
    },
  ],
  moments: ['steps', 'whisper', 'clank', 'windows', 'lamp', 'gramophone'],
  film: {
    kind: 'bus',
    plate: '4 · ЧОРСУ',
    tint: 0x2e6f8a,
    poles: true,
    board: [57.6, 9, Math.PI / 2],
    side: -1,
    speed: 7,
    path: [
      [57.6, 9],
      [57.6, -8],
      [58.4, -24],
      [64, -40],
      [76, -52],
    ],
    crane: { from: [54, 2.8, 21], to: [50, 25, 44], look: [57, 1.6, 6], end: [4, 1.5, 8] },
    fog: 0.4,
  },
};
