import type { NightDef } from '../../gameplay/night';

export const night: NightDef = {
  rule: 'pair',
  pair: true,
  learn: {
    de: 'Zwei Beamte, ein Funkgerät. Der zweite kennt nur den Ort, den der erste gemeldet hat.',
    en: 'Two officers, one radio. The second only knows the spot the first one reported.',
    ru: 'Двое и одна рация. Второй знает только то место, о котором доложил первый.',
  },
  start: { x: -34, z: 35, yaw: 0.5 },
  friend: { x: 38.6, z: -22, yaw: -1.2 },
  tip: {
    de: 'Blende den, der dich sieht. Dann ist die Leitung tot, und der andere wartet am falschen Tor.',
    en: 'Blind the one who sees you. The line goes dead and the other waits at the wrong gate.',
    ru: 'Ослепи того, кто тебя видит. Рация замолчит, а второй будет ждать не у тех ворот.',
  },
  from: { x: 13, y: 4.6, z: -29.2 },
  routes: [
    {
      name: { de: 'Hofmauer und Kaikante', en: 'Yard wall and quayside', ru: 'Через двор и причал' },
      via: [
        [3, -31],
        [6.5, -38.4],
        [30, -41.6],
      ],
    },
    {
      name: { de: 'Steg, Zollhof, Osttreppe', en: 'Gangway, customs yard, east stairs', ru: 'Мостки, таможня, лестница' },
      via: [
        [13, -11.4],
        [27, -11],
        [30, -21],
      ],
    },
  ],
  cuts: [
    { x: -8, z: 24 },
    { x: -8, z: -8 },
    { x: 27, z: -8 },
    { x: 34, z: -26 },
    { x: -40, z: -22 },
    { x: -56, z: 24 },
  ],
  variants: [
    {
      id: 'kai',
      first: [
        [-8, -20],
        [12, 2],
      ],
      beat: [
        [-20, -24],
        [10, -38],
        [20, 4],
        [-30, 6],
      ],
      folk: ['warn', 'quiet'],
      phase: 0,
    },
    {
      id: 'zoll',
      first: [
        [10, 4],
        [0, 26],
      ],
      beat: [
        [-8, 26],
        [24, 2],
        [-36, -22],
        [4, -23],
      ],
      folk: ['quiet', 'warn'],
      phase: 10,
    },
    {
      id: 'werkstatt',
      first: [
        [6, -23],
        [-30, 4],
      ],
      beat: [
        [4, -34],
        [-20, -42],
        [-56, -22],
        [20, 4],
      ],
      folk: ['warn', 'report'],
      phase: 4,
    },
  ],
  moments: ['steps', 'whisper', 'clank', 'windows', 'sirenFar', 'radio'],
  film: {
    kind: 'ferry',
    plate: 'ЧАЙКА',
    tint: 0x2e4a5e,
    board: [44, -50.6, 0],
    side: 1,
    y: -1.15,
    speed: 5,
    path: [
      [44, -50.6],
      [56, -52.4],
      [74, -60],
      [90, -74],
      [98, -92],
    ],
    crane: { from: [30, 3.4, -44], to: [58, 19, -74], look: [44, 0, -51], end: [38, 2, -34] },
    fog: 0.45,
  },
};
