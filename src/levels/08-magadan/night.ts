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
  ending: {
    cam: [
      [67.4, 1.7, -87],
      [66.2, 2.5, -87.3],
    ],
    look: [
      [73.6, 1.4, -82.6],
      [75, 1.8, -82.4],
    ],
    dur: 6,
    friend: 'lantern',
    at: { x: 71.6, z: -84.3, yaw: -2.1 },
  },
};
