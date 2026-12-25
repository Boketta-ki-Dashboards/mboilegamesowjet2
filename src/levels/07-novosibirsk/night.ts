import type { NightDef } from '../../gameplay/night';

/** Nowosibirsk: Die falsche Verfolgung. In der Menge taucht man unter, aber die Menge hat Augen. */
export const night: NightDef = {
  rule: 'crowd',
  learn: {
    de: 'Geh mit den Pendlern, Lampe aus, nicht rennen: Dann übersieht er dich. Aber einer könnte dich verraten.',
    en: 'Walk with the commuters, torch off, no running: he will overlook you. But one of them may give you away.',
    ru: 'Иди с толпой, без фонаря, не беги — и он тебя не заметит. Но кто-то может выдать.',
  },
  start: { x: -24.5, z: -61, yaw: -1.77 },
  friend: { x: 73.6, z: 63.6, yaw: 3.6 },
  tip: {
    de: 'Wenn die Busse wechseln, geh mit. Allein nimmst du besser die Unterführung.',
    en: 'When the buses change, go along. On your own, better take the underpass.',
    ru: 'Когда люди пересаживаются, иди с ними. Один — лучше через переход.',
  },
  motto: {
    de: 'Geh im Takt der Schicht.',
    en: 'Walk in step with the shift.',
    ru: 'Иди в такт смене.',
  },
  demo: {
    // Die Schicht geht geschlossen an ihm vorbei; dem einen, der rennt, sieht er nach
    at: [-16, -42],
    wait: 3,
    beats: [
      {
        t: 0,
        who: 'foe',
        speed: 1.2,
        path: [
          [-10, -37.5],
          [-11, -38.5],
        ],
        act: 'look',
        hold: 4,
      },
      {
        t: 0.5,
        who: 0,
        kind: 'clerk',
        speed: 1.4,
        path: [
          [-36, -44],
          [-35, -44],
        ],
        fx: 'crowd',
      },
      {
        t: 9,
        who: 1,
        kind: 'man',
        speed: 3.4,
        path: [
          [-36, -30],
          [-20, -29],
          [10, -24],
        ],
      },
      { t: 10.5, who: 'foe', speed: 2.2, path: [[-6, -31]], act: 'point', hold: 2.6, face: [8, -24] },
    ],
    away: [30, -34],
  },
  routes: [
    {
      name: { de: 'Mit den Pendlern über den Platz', en: 'With the commuters across the square', ru: 'С толпой через площадь' },
      via: [
        [20, -16],
        [34, 14],
        [54, 38],
        [70, 58],
      ],
    },
    {
      name: { de: 'Durch die Unterführung', en: 'Through the underpass', ru: 'Через подземный переход' },
      via: [
        [-20, -14],
        [-20, 14],
        [12, 50],
        [46, 40],
        [70, 58],
      ],
    },
  ],
  variants: [
    {
      id: 'a',
      first: [
        [-34, -38],
        [-28, -20],
      ],
      beat: [
        [0, -20],
        [58, -30],
        [40, 14],
        [-20, 48],
        [52, 34],
        [-40, 14],
      ],
      folk: ['report', 'quiet', 'warn', 'quiet'],
      phase: 0,
    },
    {
      id: 'b',
      first: [
        [-60, -40],
        [-50, -20],
      ],
      beat: [
        [-60, -30],
        [28, -40],
        [-52, 40],
        [14, 60],
        [66, 50],
        [0, -16],
      ],
      folk: ['quiet', 'report', 'quiet', 'warn'],
      phase: 7,
    },
  ],
  moments: ['radio', 'sirenPass', 'windows', 'gramophone', 'whisper', 'stutter', 'sirenNear'],
  crowd: [
    { from: [28, 13.6], to: [14, -20] },
    { from: [14, -19], to: [33, 14.6] },
    { from: [36, 21], to: [68, 59] },
  ],
  haunts: [
    { x: 33, z: 16.4, yaw: 3.1, pose: 'watch' },
    { x: 36.4, z: 16.2, yaw: 3.3, pose: 'wait' },
    { x: 31.6, z: -39.4, yaw: 0.1, pose: 'stand' },
    { x: 71, z: 60.4, yaw: 3, pose: 'watch' },
  ],
  ending: {
    cam: [
      [74.6, 1.7, 83.4],
      [76.4, 1.8, 84.4],
    ],
    look: [
      [80, 1.5, 80],
      [81.6, 1.7, 81.8],
    ],
    dur: 5.8,
    friend: 'point',
    at: { x: 79.4, z: 81, yaw: -0.9 },
    glass: 'lights',
  },
};
