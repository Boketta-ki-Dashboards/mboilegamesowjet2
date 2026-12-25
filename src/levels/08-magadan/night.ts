import type { NightDef } from '../../gameplay/night';

/** Magadan: Wenn die Lichter ausgehen. Die Boe kuendigt an, welche Lampengruppe faellt; im Dunkeln wechselt man die Seite. */
export const night: NightDef = {
  rule: 'gusts',
  learn: {
    de: 'Wo der Schnee aufwirbelt, geht gleich das Licht aus. Dann sieht er schlecht, aber er horcht.',
    en: 'Where the snow whips up, the lamps go out next. Then he sees badly, but he listens.',
    ru: 'Где взвился снег, там погаснет свет. Он плохо видит, но слушает.',
  },
  start: { x: -58, z: 52.5, yaw: 0.38 },
  friend: { x: 67.4, z: -69.8, yaw: 0.4 },
  tip: {
    de: 'Folg dem Handlauf mit den roten Marken. Den findest du auch im Dunkeln.',
    en: 'Follow the handrail with the red marks. You can find it even in the dark.',
    ru: 'Иди вдоль поручня с красными метками. Его и в темноте найдёшь.',
  },
  demo: {
    // Die Kabel singen, Schnee zieht quer, dann gehen hier die Lampen aus; er bleibt stehen und horcht
    at: [-46, 50],
    wait: 2.5,
    beats: [
      {
        t: 0,
        who: 0,
        kind: 'miner',
        speed: 1.3,
        path: [
          [-34, 40],
          [-41.5, 47.5],
        ],
        act: 'brace',
        hold: 11,
        face: [-50, 56],
      },
      {
        t: 1,
        who: 'foe',
        speed: 1.6,
        path: [
          [-29, 28],
          [-31.5, 37],
        ],
        act: 'look',
        hold: 9,
      },
      {
        t: 3.5,
        who: 1,
        kind: 'man',
        path: [
          [-60, 60],
          [-58.5, 60],
        ],
        speed: 1,
        fx: 'dark',
        face: [-46, 52],
      },
      {
        t: 17,
        who: 0,
        speed: 1.4,
        path: [
          [-52, 57],
          [-64, 59],
        ],
      },
    ],
    away: [-24, 12],
  },
  routes: [
    {
      name: { de: 'Die Straße hinauf: kurz, Laternen', en: 'Up the road: short, lamps', ru: 'По дороге: коротко, фонари' },
      via: [
        [52, -50],
        [62, -58],
        [72, -69],
      ],
    },
    {
      name: { de: 'Am Handlauf: länger, dunkel', en: 'Along the handrail: longer, dark', ru: 'Вдоль поручня: дольше, темно' },
      via: [
        [34, -48],
        [36, -60],
        [48, -69],
        [62, -70.4],
      ],
    },
  ],
  variants: [
    {
      id: 'a',
      first: [
        [-36, 44],
        [-29, 36],
      ],
      beat: [
        [-36, 44],
        [14, 48],
        [24, 8],
        [44, -20],
        [-8, -10],
        [60, -52],
      ],
      folk: ['quiet', 'warn'],
      phase: 3,
    },
    {
      id: 'b',
      first: [
        [-24, 52],
        [-12, 54],
      ],
      beat: [
        [-20, 14],
        [-54, -20],
        [56, 24],
        [14, -44],
        [-26, -42],
        [66, -54],
      ],
      folk: ['warn', 'report', 'quiet'],
      phase: 19,
    },
  ],
  moments: ['drone', 'clank', 'whisper', 'steps', 'sirenFar', 'dim', 'bell'],
  rail: [
    [26, -42],
    [30, -50],
    [35, -58],
    [42, -65],
    [50, -69.6],
    [58, -71],
    [65, -71.4],
  ],
  haunts: [
    { x: -58.8, z: 54.6, yaw: 0, pose: 'wait' },
    { x: 1.8, z: -34, yaw: 0, pose: 'smoke' },
  ],
  film: {
    kind: 'truck',
    plate: 'МГ 08-75',
    tint: 0x55604e,
    board: [64.6, -85.4, Math.PI],
    side: 1,
    path: [
      [64.6, -85.4],
      [57.2, -86.3],
      [47, -87.6],
      [34, -86.6],
      [18, -84],
    ],
    speed: 6.4,
    crane: { from: [75, 2.7, -87.4], to: [94, 25, -106], look: [63, 1.6, -85.6], end: [50, 6, -58] },
    gate: { x: 57.2, z: -86.4, yaw: Math.PI / 2, w: 5.6 },
    fog: 0.4,
  },
};
