import type { NightDef } from '../../gameplay/night';

export const night: NightDef = {
  rule: 'cabin',
  guise: 'lineman',
  learn: {
    de: 'Wo die Kabine ankommt, läutet es. Der Aufseher läuft zur Glocke, nicht zu dir.',
    en: 'The bell rings wherever the car arrives. The lineman runs to the bell, not to you.',
    ru: 'Где приходит кабина, там звонит колокол. Смотритель бежит на звонок, а не к тебе.',
  },
  start: { x: -34.5, z: 45.5, yaw: 1.6 },
  friend: { x: 27, z: -21.4, yaw: 0.2 },
  tip: {
    de: 'Schick die Kabine leer hinauf und nimm die Treppe. Beim zweiten Mal schaut er zuerst auf den Stufen nach.',
    en: 'Send the car up empty and take the stairs. The second time he checks the steps first.',
    ru: 'Отправь кабину пустой, а сам иди по лестнице. Во второй раз он сначала проверит ступени.',
  },
  from: { x: 47, z: -58.6 },
  routes: [
    {
      name: { de: 'Talfahrt, laut', en: 'Ride down, loud', ru: 'Кабиной, громко' },
      via: [
        [36, -49],
        [30, -26],
      ],
    },
    {
      name: { de: 'Servicetreppe und Hinterhof', en: 'Service stairs and back yard', ru: 'Служебная лестница и двор' },
      via: [
        [36, -40],
        [34, -8],
        [33, 10],
      ],
    },
  ],
  // Treppen: erst die drei zum Oberhof, dann die drei zur Quergasse
  cuts: [
    { x: -16, z: -10 },
    { x: 34, z: -10 },
    { x: -46, z: -8 },
    { x: -34, z: 24 },
    { x: 12, z: 24 },
    { x: 40, z: 24 },
  ],
  variants: [
    {
      id: 'hof',
      first: [
        [12, 30],
        [0, 8],
      ],
      beat: [
        [0, 38],
        [12, 11],
        [-16, 7],
        [20, 10],
      ],
      folk: ['warn', 'quiet'],
      phase: 0,
    },
    {
      id: 'berg',
      first: [
        [34, 6],
        [10, 6],
      ],
      beat: [
        [0, -24],
        [30, -20],
        [34, 4],
        [-20, 10],
      ],
      folk: ['quiet', 'warn'],
      phase: 9,
    },
    {
      id: 'west',
      first: [
        [-36, 12],
        [-20, 9],
      ],
      beat: [
        [-40, 14],
        [-30, 1],
        [-10, 45],
        [12, 11],
      ],
      folk: ['warn', 'report'],
      phase: 4,
    },
  ],
  moments: ['stutter', 'whisper', 'steps', 'windows', 'clank', 'lamp'],
  film: {
    kind: 'car',
    plate: 'ТБИЛИСИ',
    tint: 0x8d9a86,
    board: [57.4, 44.4, Math.PI / 2],
    side: -1,
    speed: 8,
    path: [
      [57.4, 44.4],
      [57.6, 34],
      [60, 20],
      [68, 6],
      [82, -2],
    ],
    crane: { from: [54.6, 2.6, 52], to: [44, 25, 74], look: [57, 1.4, 42], end: [-6, 24, -60] },
    fog: 0.4,
  },
};
