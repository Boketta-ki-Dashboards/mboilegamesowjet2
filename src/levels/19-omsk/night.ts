import type { NightDef } from '../../gameplay/night';

/** Omsk: Der Atem Sibiriens. Drei Wetterphasen; der Sturm nimmt beiden die Sicht, und er fegt die Spuren fort. */
export const night: NightDef = {
  rule: 'buran',
  learn: {
    de: 'Wird der Wind lauter, kommt der Sturm. Dann sieht er nur ein paar Schritte weit, und deine Spuren verwehen.',
    en: 'When the wind grows louder, the storm is coming. Then he sees only a few steps, and your tracks blow away.',
    ru: 'Ветер крепчает — идёт буран. Тогда он видит на пару шагов, а следы заметает.',
  },
  start: { x: -3.4, z: 70, yaw: -0.5 },
  friend: { x: -38.6, z: -70.4, yaw: 1.6 },
  tip: {
    de: 'Über das Eis geht es nur im Sturm. Halt dich an die Laternen der Brücke.',
    en: 'Cross the ice only in the storm. Keep to the lamps on the bridge.',
    ru: 'По льду — только в буран. Держись фонарей на мосту.',
  },
  demo: {
    // Ein Mann stapft durch den Neuschnee, der Beamte folgt der Spur, dann zieht der Sturm durch und sie ist weg
    at: [4, 64],
    wait: 2.5,
    beats: [
      {
        t: 0,
        who: 0,
        kind: 'man',
        speed: 1.7,
        path: [
          [2, 78],
          [2.6, 66],
          [10, 60],
          [22, 60],
        ],
        act: 'stop',
        hold: 2,
        face: [34, 60],
      },
      {
        t: 7,
        who: 'foe',
        speed: 2,
        path: [
          [1, 84],
          [2.4, 70],
        ],
        act: 'kneel',
        hold: 3.2,
        fx: 'storm',
      },
      {
        t: 19,
        who: 'foe',
        speed: 1.7,
        path: [
          [2.8, 65],
          [7, 61],
        ],
        act: 'look',
        hold: 4,
      },
      {
        t: 14,
        who: 0,
        speed: 2.4,
        path: [
          [34, 60],
          [60, 60],
        ],
      },
    ],
    away: [-8, 30],
  },
  routes: [
    {
      name: {
        de: 'Durch das Tobolsker Tor: kurz, Laternen',
        en: 'Through the Tobolsk gate: short, lamps',
        ru: 'Через Тобольские ворота: коротко, фонари',
      },
      via: [
        [-18, -56],
        [-31, -64],
        [-41, -74],
      ],
    },
    {
      name: { de: 'Hinter den Garagen: länger, dunkel', en: 'Behind the garages: longer, dark', ru: 'За гаражами: дольше, темно' },
      via: [
        [-2, -72],
        [-12, -87],
        [-32, -87],
        [-41, -79],
      ],
    },
  ],
  variants: [
    {
      id: 'a',
      first: [
        [-9, 48],
        [2, 40],
      ],
      beat: [
        [-9, 48],
        [-28, 30],
        [26, 14],
        [52, 60],
        [-9, -20],
        [52, -36],
      ],
      folk: ['warn', 'quiet', 'report'],
      phase: 6,
    },
    {
      id: 'b',
      first: [
        [20, 60],
        [12, 40],
      ],
      beat: [
        [30, 60],
        [50, 10],
        [-9, 20],
        [-50, 8],
        [-20, -50],
        [26, -44],
      ],
      folk: ['quiet', 'report', 'warn'],
      phase: 64,
    },
  ],
  moments: ['clank', 'whisper', 'steps', 'sirenFar', 'lamp', 'drone', 'bell', 'windows'],
  haunts: [
    { x: -5, z: 71.4, yaw: -1.57, pose: 'wait' },
    { x: -33.4, z: 24, yaw: 1.5, pose: 'smoke' },
    { x: 26, z: -47.6, yaw: 0, pose: 'stand' },
    { x: -5.4, z: -14, yaw: -1.57, pose: 'wait' },
  ],
  film: {
    // Aerosani der Post: Propellerschlitten ueber den zugefrorenen Irtysch, unter der Bruecke hindurch
    kind: 'sled',
    plate: 'ПОЧТА · ТАРА',
    tint: 0xa8412c,
    board: [-62, -77, Math.PI],
    side: -1,
    path: [
      [-62, -77],
      [-68.5, -75],
      [-73.4, -67],
      [-74, -54],
      [-74, -34],
      [-74, -14],
      [-75, 8],
      [-77, 34],
    ],
    speed: 9.5,
    crane: { from: [-52, 1.6, -70], to: [-38, 24, -58], look: [-64, -0.6, -74], end: [-74, -2, -24] },
    gate: { x: -74, z: -61.5, yaw: 0, w: 5.6 },
    fog: 0.55,
  },
};
