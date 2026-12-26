import type { NightDef } from '../../gameplay/night';

/** Swerdlowsk: Der falsche Alarm. Glocke und Stempeluhr rufen ihn weg; beim zweiten Mal traut er der Sache nicht. */
export const night: NightDef = {
  rule: 'alarm',
  learn: {
    de: 'Die Werksglocke lockt ihn zu ihrem Eingang. Zweimal derselbe Trick, und er prüft erst die Abzweigung.',
    en: 'The works bell draws him to its entrance. Use the same trick twice and he checks the junction first.',
    ru: 'Заводской звонок уводит его ко входу. Второй раз он сперва проверит развилку.',
  },
  start: { x: -54, z: 43, yaw: 2.71 },
  friend: { x: 78.4, z: 8.2, yaw: -1.2 },
  tip: {
    de: 'Lock ihn mit der Stempeluhr weg. Und lauf nicht über Metall.',
    en: 'Lure him off with the time clock. And don’t run on metal.',
    ru: 'Отвлеки его табельными часами. И не бегай по металлу.',
  },
  demo: {
    // Jemand stoesst im Vorbeigehen an ein Blech, der Beamte geht zur Quelle statt zu ihm
    at: [-46, 50],
    wait: 3,
    beats: [
      {
        t: 0,
        who: 0,
        kind: 'man',
        speed: 1.7,
        path: [
          [-46, 60],
          [-58, 50.2],
        ],
        act: 'work',
        hold: 0.7,
        face: [-59.6, 48.4],
        fx: 'clank',
      },
      {
        t: 11,
        who: 0,
        speed: 2.7,
        path: [
          [-66, 60],
          [-74, 68],
        ],
      },
      {
        t: 9,
        who: 'foe',
        speed: 2.5,
        path: [
          [-40, 56],
          [-57.2, 51],
        ],
        act: 'look',
        hold: 3.4,
      },
    ],
    away: [-34, 70],
  },
  routes: [
    {
      name: { de: 'Werkstraße an der Bahn: schnell, laut', en: 'Works road by the tram: fast, loud', ru: 'Вдоль трамвая: быстро, шумно' },
      via: [
        [30, 34],
        [56, 24],
        [76, 15],
      ],
    },
    {
      name: { de: 'Hinter der Verwaltung: leise', en: 'Behind the offices: quiet', ru: 'За управлением: тихо' },
      via: [
        [62, -44],
        [81, -44],
        [81, -20],
        [80, 4],
      ],
    },
  ],
  variants: [
    {
      id: 'a',
      first: [
        [-52, 30],
        [-34, 16],
      ],
      beat: [
        [40, 40],
        [62, 22],
        [34, 62],
        [68, -4],
        [-4, 10],
        [-46, 18],
      ],
      folk: ['warn', 'quiet', 'report'],
      phase: 0,
    },
    {
      id: 'b',
      first: [
        [-20, 6],
        [-30, -8],
      ],
      beat: [
        [60, 46],
        [30, 34],
        [-20, -8],
        [50, 14],
        [-40, 40],
        [12, 52],
      ],
      folk: ['quiet', 'report', 'quiet'],
      phase: 15,
    },
  ],
  moments: ['clank', 'plant', 'stutter', 'lamp', 'steps', 'bell', 'sector', 'radio'],
  haunts: [
    { x: -17.2, z: 4.6, yaw: 0.9, pose: 'watch' },
    { x: 20, z: 55.6, yaw: 0, pose: 'smoke' },
    { x: 61.4, z: -20, yaw: -1.5, pose: 'wait' },
  ],
  film: {
    kind: 'tram',
    plate: '3 · ВОКЗАЛ',
    tint: 0xa03426,
    board: [90.4, 18.6, Math.PI / 2],
    side: -1,
    path: [
      [90.4, 18.6],
      [90.4, 8],
      [90.8, -4],
      [93.6, -16],
      [100, -28],
      [110, -38],
    ],
    speed: 7,
    crane: { from: [86.6, 2.5, 27], to: [114, 25, 32], look: [90.2, 1.8, 13], end: [64, 0, 0] },

    fog: 0.4,
  },
};
