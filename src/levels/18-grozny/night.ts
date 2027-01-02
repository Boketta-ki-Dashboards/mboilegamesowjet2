import type { NightDef } from '../../gameplay/night';

export const night: NightDef = {
  rule: 'steam',
  guise: 'guard',
  pair: true,
  guise2: 'militia',
  learn: {
    de: 'Dampf sperrt Wege und Blicke. An den Ventilständen stellst du um, wo er austritt.',
    en: 'Steam blocks paths and sight. At the valve stands you choose where it escapes.',
    ru: 'Пар перекрывает проходы и обзор. На вентильных стойках ты выбираешь, где он идёт.',
  },
  start: { x: -47, z: -59, yaw: 2.6 },
  friend: { x: -20, z: 40.5, yaw: 1.4 },
  tip: {
    de: 'Lauf, wenn der Kompressor dröhnt, und bleib stehen, wenn er schweigt. Ganz abstellen heißt: freie Wege, aber jeder hört dich.',
    en: 'Run while the compressor roars and stand still when it stops. Shutting it all down means clear paths, but everyone hears you.',
    ru: 'Беги, пока гудит компрессор, и замри, когда он смолкнет. Полная остановка: пути свободны, но тебя слышат все.',
  },
  from: { x: -10, z: 41 },
  routes: [
    {
      name: { de: 'Mit dem Güterzug', en: 'On the goods train', ru: 'Товарным поездом' },
      via: [
        [18, 9],
        [14, -38],
      ],
    },
    {
      name: { de: 'Im Arbeiterbus', en: 'On the workers’ bus', ru: 'Вахтовым автобусом' },
      via: [
        [-16, 41],
        [-29, 41],
      ],
    },
  ],
  cuts: [
    { x: -33.4, z: 7 },
    { x: 18, z: -4 },
    { x: 18, z: 22 },
    { x: 27, z: -28 },
    { x: -22, z: 22 },
    { x: -28, z: -30 },
  ],
  variants: [
    {
      id: 'strasse',
      first: [
        [18, 9],
        [18, 32],
      ],
      beat: [
        [18, 9],
        [-24, 9],
        [18, -20],
        [44, 9],
      ],
      folk: ['quiet', 'warn'],
      phase: 0,
    },
    {
      id: 'werk',
      first: [
        [18, -20],
        [-26, -14],
      ],
      beat: [
        [18, 9],
        [-26, -12],
        [4, 9],
        [8, -38],
      ],
      folk: ['warn', 'report'],
      phase: 15,
    },
    {
      id: 'teestube',
      first: [
        [44, 9],
        [8, -38],
      ],
      beat: [
        [36, 12],
        [18, 30],
        [-24, 6],
        [18, -6],
      ],
      folk: ['quiet', 'report'],
      phase: 27,
    },
  ],
  moments: ['stutter', 'steps', 'lamp', 'whisper', 'sector', 'sirenFar'],
  film: {
    kind: 'train',
    plate: 'НЕФТЬ',
    tint: 0x5a3a2a,
    board: [9, -56.4, 0],
    side: 1,
    speed: 9,
    y: 0.1,
    path: [
      [9, -56.4],
      [44, -56.4],
      [80, -58],
      [130, -68],
    ],
    crane: { from: [0, 2.2, -51.5], to: [-16, 22, -34], look: [12, 2, -56], end: [-20, 30, 20] },
    fog: 0.5,
  },
  film2: {
    kind: 'bus',
    plate: 'ВАХТА',
    tint: 0x9a5a24,
    board: [-41.4, 41, -Math.PI / 2],
    side: -1,
    speed: 7,
    path: [
      [-41.4, 41],
      [-41.8, 52],
      [-44, 64],
      [-54, 76],
      [-76, 92],
    ],
    crane: { from: [-36, 2.4, 49], to: [-24, 22, 30], look: [-41, 1.4, 41], end: [10, 28, -10] },
    fog: 0.5,
  },
};
