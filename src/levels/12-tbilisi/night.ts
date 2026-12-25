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
  friend: { x: 30, z: -18.6, yaw: 0.2 },
  tip: {
    de: 'Schick die Kabine leer hinauf und nimm die Treppe. Beim zweiten Mal schaut er zuerst auf den Stufen nach.',
    en: 'Send the car up empty and take the stairs. The second time he checks the steps first.',
    ru: 'Отправь кабину пустой, а сам иди по лестнице. Во второй раз он сначала проверит ступени.',
  },
  from: { x: 0, z: -31.5 },
  routes: [
    {
      name: { de: 'Talfahrt, laut', en: 'Ride down, loud', ru: 'Кабиной, громко' },
      via: [
        [-22.5, -26],
        [-16, 34],
      ],
    },
    {
      name: { de: 'Servicetreppe, schmal', en: 'Service stairs, narrow', ru: 'Служебная лестница' },
      via: [
        [-16, -10],
        [-34, 12],
        [-34, 24],
      ],
    },
  ],
  // Treppen: erst die beiden oberen, dann die drei unteren
  cuts: [
    { x: -16, z: -10 },
    { x: 34, z: -10 },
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
        [12, 10],
        [-16, -4],
        [20, 8],
      ],
      folk: ['warn', 'quiet'],
      phase: 0,
    },
    {
      id: 'berg',
      first: [
        [34, -8],
        [10, 6],
      ],
      beat: [
        [0, -24],
        [30, -20],
        [34, 4],
        [-20, 4],
      ],
      folk: ['quiet', 'warn'],
      phase: 9,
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
    crane: { from: [54.6, 2.6, 52], to: [46, 27, 66], look: [57, 1.4, 42], end: [4, 9, -10] },
    fog: 0.4,
  },
};
