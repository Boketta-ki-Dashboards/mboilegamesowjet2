import type { NightDef } from '../../gameplay/night';

/** Wladiwostok: Die Abkuerzung. Von oben sieht man, ob er sich an der unteren Treppe aufstellt; er zahlt dieselbe Wegzeit. */
export const night: NightDef = {
  rule: 'heights',
  learn: {
    de: 'Er stellt sich unten an die Treppe. Sieh über die Brüstung, bevor du hinuntergehst.',
    en: 'He takes up position at the foot of the stairs. Look over the parapet before you go down.',
    ru: 'Он встаёт у подножия лестницы. Глянь через парапет, прежде чем спускаться.',
  },
  start: { x: -16, z: -57, yaw: 0.38 },
  friend: { x: -66.6, z: 50.6, yaw: 1.4 },
  tip: {
    de: 'Hinter Lager 7 führt ein Gang bis zum Tor. Über den Kai bist du schneller.',
    en: 'A lane behind warehouse 7 leads to the gate. The quay is faster.',
    ru: 'За складом 7 есть проход до ворот. По причалу быстрее.',
  },
  routes: [
    {
      name: { de: 'Über den Kai: schnell, offen', en: 'Along the quay: fast, open', ru: 'По причалу: быстро, открыто' },
      via: [
        [-40, 60],
        [-58, 57],
        [-69, 55],
      ],
    },
    {
      name: { de: 'Hinter Lager 7: gedeckt', en: 'Behind warehouse 7: covered', ru: 'За складом 7: скрытно' },
      via: [
        [-27.4, 46],
        [-31, 41.4],
        [-51, 41.4],
        [-62, 49],
      ],
    },
  ],
  variants: [
    {
      id: 'a',
      first: [
        [-24, -46],
        [-30, -56],
      ],
      beat: [
        [-40, -56],
        [20, -14],
        [-30, -22],
        [-30, 24],
        [20, 56],
        [30, 14],
      ],
      folk: ['quiet', 'report', 'warn'],
      phase: 0,
    },
    {
      id: 'b',
      first: [
        [20, -48],
        [24, -56],
      ],
      beat: [
        [40, -62],
        [67, -44],
        [-69, -6],
        [65, 36],
        [-40, 56],
        [0, -36],
      ],
      folk: ['warn', 'quiet', 'quiet'],
      phase: 12,
    },
  ],
  moments: ['bell', 'steps', 'windows', 'sirenPass', 'lamp', 'drone', 'curfew'],
  cuts: [
    { x: -30, y: 10.1, z: -29.4 },
    { x: 24, y: 10.1, z: -29.4 },
    { x: 6, y: 5.1, z: 11 },
    { x: 36, y: 5.1, z: 11 },
    { x: -24, y: 0.1, z: 51 },
    { x: 32, y: 0.1, z: 51 },
  ],
  haunts: [
    { x: 33.6, y: 10, z: -21.4, yaw: 3.1, pose: 'watch' },
    { x: 5, z: 53, yaw: 0.2, pose: 'smoke' },
  ],
  ending: {
    cam: [
      [-79, 1.7, 59.6],
      [-80.6, 2.6, 58],
    ],
    look: [
      [-72, 1.6, 55],
      [-62, 4.4, 50],
    ],
    dur: 6,
    friend: 'nod',
    at: { x: -74.2, z: 57, yaw: -1.2 },
  },
};
