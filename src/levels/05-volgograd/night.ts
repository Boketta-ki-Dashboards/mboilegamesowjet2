import type { NightDef } from '../../gameplay/night';

/** Wolgograd: Der offene Platz. Langsam wanderndes Licht streicht ueber die Stufen; im Kegel sieht er Bewegung frueher. */
export const night: NightDef = {
  rule: 'sweep',
  learn: {
    de: 'Im wandernden Licht sieht er dich von weitem. Warte hinter einem Sockel, bis es vorbei ist.',
    en: 'In the moving light he sees you from afar. Wait behind a plinth until it has passed.',
    ru: 'В движущемся луче тебя видно издалека. Пережди за постаментом.',
  },
  start: { x: -61.5, z: 27.5, yaw: 1.08 },
  friend: { x: 66.4, z: -73.8, yaw: 0.9 },
  tip: {
    de: 'Zähl mit, wann das Licht oben kehrtmacht. Der Weg am Pavillon ist länger, aber dunkel.',
    en: 'Count when the light turns at the top. The way past the pavilion is longer but dark.',
    ru: 'Считай, когда луч поворачивает. Мимо павильона дольше, но темно.',
  },
  motto: {
    de: 'Überquere den Platz hinter dem Licht.',
    en: 'Cross the square behind the light.',
    ru: 'Пересеки площадь вслед за лучом.',
  },
  demo: {
    // Der Lichtkreis erfasst einen Passanten, der Posten dreht sich sichtbar zu ihm; im Schatten der Mauer geschieht nichts
    at: [-48, 24],
    wait: 2.5,
    beats: [
      {
        t: 0,
        who: 'foe',
        speed: 1.4,
        path: [
          [-36, 30],
          [-38.5, 29],
        ],
        act: 'look',
        hold: 2,
      },
      {
        t: 0.5,
        who: 0,
        kind: 'man',
        speed: 1.35,
        path: [
          [-45, 9],
          [-50, 14],
          [-47.5, 24],
        ],
        act: 'brace',
        hold: 4.5,
        fx: 'whistle',
      },
      { t: 5, who: 'foe', speed: 2.3, path: [[-43.5, 27.5]], act: 'point', hold: 3, face: [-47.5, 24] },
      {
        t: 15,
        who: 0,
        speed: 1.6,
        path: [
          [-44, 32],
          [-30, 34],
        ],
      },
    ],
    away: [-22, 34],
  },
  routes: [
    {
      name: {
        de: 'Über die Freitreppe: kurz, im Licht',
        en: 'Up the great stairs: short, in the light',
        ru: 'По лестнице: коротко, на свету',
      },
      via: [
        [0, -49],
        [0, -58],
        [34, -70],
        [64, -74],
      ],
    },
    {
      name: { de: 'Am Pavillon vorbei: gedeckt', en: 'Past the pavilion: covered', ru: 'Мимо павильона: скрытно' },
      via: [
        [24, -33],
        [52, -47.6],
        [74, -47],
        [74, -56],
      ],
    },
  ],
  variants: [
    {
      id: 'a',
      first: [
        [-28, -30],
        [-24, -14],
      ],
      beat: [
        [0, 10],
        [-44, 30],
        [0, -36],
        [44, 4],
        [0, -64],
        [50, -66],
      ],
      folk: ['quiet', 'warn'],
      phase: 0,
    },
    {
      id: 'b',
      first: [
        [-50, 8],
        [-50, -6],
      ],
      beat: [
        [-60, 10],
        [0, 60],
        [60, -34],
        [-40, -30],
        [-50, -70],
        [60, 50],
      ],
      folk: ['report', 'quiet', 'quiet'],
      phase: 17,
    },
  ],
  moments: ['drone', 'sirenFar', 'gramophone', 'bell', 'whisper', 'dim', 'sirenPass'],
  beams: [
    {
      src: [0, 21, -92],
      pts: [
        [-40, -40],
        [-13, -41],
        [0, -47],
        [13, -41],
        [40, -40],
      ],
      period: 26,
      r: 6,
    },
    {
      src: [0, 21, -92],
      pts: [
        [44, -64],
        [8, -66],
        [-8, -66],
        [-44, -64],
      ],
      period: 26,
      r: 6,
    },
    // Kleiner Suchscheinwerfer ueber dem ersten Hof: hier lernt man die Regel, bevor es auf den grossen Platz geht
    {
      src: [-34.5, 8.4, 20.5],
      pts: [
        [-51, 12],
        [-47.5, 24],
        [-52, 38],
        [-54, 52],
      ],
      period: 21,
      r: 4.2,
      sync: true,
    },
  ],
  haunts: [
    { x: 57, z: -43.4, yaw: 0.2, pose: 'watch' },
    { x: 24, z: -26.4, yaw: 3.1, pose: 'stand' },
  ],
  ending: {
    cam: [
      [80.5, 1.7, -96],
      [81.6, 2.4, -96.6],
    ],
    look: [
      [74.4, 1.6, -87.4],
      [56, 6, -92],
    ],
    dur: 6.8,
    friend: 'door',
    at: { x: 75.8, z: -88.4, yaw: 2.6 },
  },
};
