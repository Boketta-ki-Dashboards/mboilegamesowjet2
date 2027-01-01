import type { NightDef } from '../../gameplay/night';

export const night: NightDef = {
  rule: 'waves',
  guise: 'tracker',
  learn: {
    de: 'Jede Sendung zieht eine Linie zu dir. Ist der Balken voll, wartet er schon an deinem nächsten Ziel.',
    en: 'Every transmission draws a line to you. When the bar is full, he is already waiting at your next stop.',
    ru: 'Каждая передача проводит линию к тебе. Когда шкала полна, он уже ждёт у твоей следующей цели.',
  },
  start: { x: 40, z: -41.5, yaw: 2.4 },
  friend: { x: 24, z: 52.5, yaw: 1.2 },
  tip: {
    de: 'Nach dem Funken sofort weg, aber nicht geradewegs zum nächsten Gerät. Warte, bis die Peilung abklingt, oder nimm die andere Brücke.',
    en: 'Get away at once after transmitting, but not straight to the next set. Wait for the trace to fade or take the other bridge.',
    ru: 'После передачи сразу уходи, но не прямо к следующему прибору. Переждёшь пеленг — или иди другим мостом.',
  },
  from: { x: 0, z: 10 },
  routes: [
    {
      name: { de: 'Mit dem Auto über die Südbrücke', en: 'By car across the southern bridge', ru: 'На машине через южный мост' },
      via: [
        [36.8, 30],
        [30, 57],
      ],
    },
    {
      name: { de: 'Mit dem Güterzug', en: 'On the goods train', ru: 'Товарным поездом' },
      via: [
        [36.8, -10],
        [34, -46],
      ],
    },
  ],
  cuts: [
    { x: 0, y: 0.05, z: 10 },
    { x: 0, y: 0.04, z: -42 },
    { x: -22, y: 0, z: -19 },
    { x: -46, y: 0, z: -19 },
    { x: 12.7, y: 0, z: -3 },
    { x: -32, y: 5, z: -41 },
  ],
  variants: [
    {
      id: 'prospekt',
      first: [
        [42.5, -6],
        [36, 10],
      ],
      beat: [
        [42, 20],
        [36, -12],
        [48, -34],
        [20, 10],
      ],
      folk: ['quiet', 'warn'],
      phase: 0,
    },
    {
      id: 'bruecke',
      first: [
        [12.6, 10],
        [42, 10],
      ],
      beat: [
        [-10, 10],
        [14, 24],
        [42, 8],
        [-17, 30],
      ],
      folk: ['report', 'warn'],
      phase: 6,
    },
    {
      id: 'ufer',
      first: [
        [18.4, -20],
        [36, -12],
      ],
      beat: [
        [18.4, -38],
        [13, 6],
        [36, -30],
        [42, 30],
      ],
      folk: ['quiet', 'report'],
      phase: 11,
    },
  ],
  moments: ['stutter', 'steps', 'whisper', 'sector', 'windows', 'lamp'],
  film: {
    kind: 'car',
    plate: 'СОА 19-76',
    tint: 0x6d7a72,
    board: [5.2, 55.6, Math.PI],
    side: 1,
    speed: 9,
    y: 0.06,
    path: [
      [5.2, 55.6],
      [-12, 56],
      [-34, 59],
      [-62, 67],
      [-104, 88],
    ],
    crane: { from: [18, 2.4, 62], to: [34, 20, 40], look: [6, 1, 56], end: [40, 30, -20] },
    fog: 0.4,
  },
  film2: {
    kind: 'train',
    plate: 'ТОВАРНЫЙ',
    tint: 0x4c5a4a,
    board: [33, -62.4, 0],
    side: 1,
    speed: 9,
    y: 0.1,
    path: [
      [33, -62.4],
      [60, -62.4],
      [92, -66],
      [140, -80],
    ],
    crane: { from: [24, 2.2, -57], to: [10, 20, -40], look: [36, 2, -62], end: [0, 30, 10] },
    fog: 0.4,
  },
};
