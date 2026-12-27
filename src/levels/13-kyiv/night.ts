import type { NightDef } from '../../gameplay/night';

export const night: NightDef = {
  rule: 'platform',
  busy: true,
  guise: 'inspector',
  learn: {
    de: 'Wer zweimal durch dieselbe Sperre geht, fällt ihm auf. Die Zange hörst du, bevor du ihn siehst.',
    en: 'Pass the same barrier twice and he will notice. You hear the pliers before you see him.',
    ru: 'Кто дважды прошёл одну и ту же калитку, того он запомнит. Щипцы слышно раньше, чем видно его.',
  },
  start: { x: -34, z: 37.4, yaw: 0.7 },
  friend: { x: 5.4, z: 11.4, yaw: 2.6 },
  tip: {
    de: 'Glaub der Tafel nicht und dem Lautsprecher auch nicht. Was von Hand geschrieben ist, stimmt.',
    en: 'Trust neither the board nor the loudspeaker. What is written by hand is right.',
    ru: 'Не верь ни табло, ни диктору. Верно то, что написано от руки.',
  },
  from: { x: -12, y: 3.5, z: -47.2 },
  routes: [
    {
      name: { de: 'Gepäckübergang, hell', en: 'Luggage crossing, bright', ru: 'Переход, светло' },
      via: [
        [34, -44],
        [32, -34],
        [30, -14],
      ],
    },
    {
      name: { de: 'Unterführung, dunkel', en: 'Underpass, dark', ru: 'Тоннель, темно' },
      via: [
        [-44, -44],
        [-36, -38],
        [-34, -14.6],
        [0, -14],
      ],
    },
  ],
  variants: [
    {
      id: 'halle',
      first: [
        [6, 4],
        [-14, 5],
      ],
      beat: [
        [0, 5],
        [18, 5],
        [-10, -14],
        [14, -14],
      ],
      folk: ['warn', 'quiet'],
      phase: 0,
    },
    {
      id: 'gleis',
      first: [
        [-20, 5],
        [20, 4],
      ],
      beat: [
        [10, -14],
        [-20, -14],
        [0, 20],
        [30, 5],
      ],
      folk: ['quiet', 'warn'],
      phase: 8,
    },
    {
      id: 'vorplatz',
      first: [
        [18, 28],
        [-10, 30],
      ],
      beat: [
        [20, 30],
        [0, 16],
        [0, 5],
        [-20, 5],
      ],
      folk: ['warn', 'report'],
      phase: 5,
    },
  ],
  moments: ['stutter', 'whisper', 'steps', 'windows', 'bell', 'radio'],
  film: {
    kind: 'train',
    plate: 'ОДЕСА',
    tint: 0x2c4a38,
    board: [62.4, -7.2, 0],
    side: -1,
    speed: 9,
    path: [
      [62.4, -7.2],
      [80, -7.2],
      [100, -8.6],
      [124, -14],
      [146, -24],
    ],
    crane: { from: [54.4, 2.7, -14.6], to: [66, 24, 26], look: [62, 1.8, -7.6], end: [6, 2, 2] },
    fog: 0.42,
  },
};
