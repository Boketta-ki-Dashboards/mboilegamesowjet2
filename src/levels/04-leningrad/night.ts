import type { NightDef } from '../../gameplay/night';

/** Leningrad: Wer zuerst die Bruecke erreicht. Er schliesst aus der Laufrichtung auf die naehere Bruecke und laeuft wirklich hin. */
export const night: NightDef = {
  rule: 'bridges',
  learn: {
    de: 'Er läuft zur Brücke, auf die du zugelaufen bist. Bieg in einen Hof ab und nimm die andere.',
    en: 'He runs for the bridge you were heading to. Turn into a courtyard and take the other one.',
    ru: 'Он бежит к мосту, к которому бежал ты. Сверни во двор и иди к другому.',
  },
  start: { x: -23.5, z: 48, yaw: 0.79 },
  friend: { x: -69.6, z: -61.6, yaw: 0.6 },
  tip: {
    de: 'Durch die Einfahrt und den Hinterhof kommst du ungesehen zum Bahnhof.',
    en: 'Through the archway and the back court you reach the station unseen.',
    ru: 'Через арку и двор к вокзалу пройдёшь незаметно.',
  },
  motto: {
    de: 'Zeig ihm die falsche Brücke.',
    en: 'Show him the wrong bridge.',
    ru: 'Покажи ему не тот мост.',
  },
  demo: {
    // Ein Mann laeuft die Strasse hinunter und biegt in die Einfahrt; der Beamte laeuft in der alten Richtung weiter
    at: [-26, 48],
    wait: 3,
    beats: [
      {
        t: 0,
        who: 0,
        kind: 'man',
        speed: 3.5,
        path: [
          [2, 55],
          [-20, 53.5],
          [-28.2, 48],
          [-28.5, 36],
          [-26, 25],
        ],
        act: 'stop',
        hold: 5,
      },
      {
        t: 2.6,
        who: 'foe',
        speed: 3.6,
        path: [
          [8, 61],
          [-16, 60],
          [-40, 56],
          [-58, 53],
        ],
        act: 'look',
        hold: 3,
      },
    ],
    away: [-80, 50],
  },
  routes: [
    {
      name: { de: 'Über die Straße: kurz und hell', en: 'Across the street: short and bright', ru: 'Через улицу: коротко и светло' },
      via: [
        [-41, -34],
        [-46, -50],
        [-60, -60],
      ],
    },
    {
      name: { de: 'Durch die Hinterhöfe: gedeckt', en: 'Through the back courts: covered', ru: 'Дворами: скрытно' },
      via: [
        [-66, -24],
        [-70, -44],
        [-77, -56],
        [-66, -62],
      ],
    },
  ],
  variants: [
    {
      id: 'a',
      first: [
        [-42, 48],
        [-56, 50],
      ],
      beat: [
        [-30, 47],
        [40, 47],
        [-30, 18],
        [8, 12],
        [-38, -36],
        [10, -44],
      ],
      folk: ['report', 'quiet', 'warn'],
      phase: 0,
    },
    {
      id: 'b',
      first: [
        [4, 50],
        [16, 50],
      ],
      beat: [
        [30, 12],
        [60, -10],
        [-60, 3],
        [38, -44],
        [0, -28],
        [-56, -56],
      ],
      folk: ['quiet', 'warn', 'report'],
      phase: 13,
    },
  ],
  moments: ['curfew', 'gramophone', 'whisper', 'sirenNear', 'steps', 'lamp', 'bell', 'windows'],
  cuts: [
    { x: -38, z: -2 },
    { x: -38, z: -21.5 },
    { x: 36, z: -8 },
    { x: 36, z: -28.5 },
  ],
  haunts: [
    { x: 12, z: 48.6, yaw: 0, pose: 'watch' },
    { x: -34, z: 21, yaw: 1.2, pose: 'smoke' },
    { x: -47, z: -53.6, yaw: 0.6, pose: 'wait' },
  ],
  ending: {
    cam: [
      [-70.4, 1.7, -80.2],
      [-68, 1.8, -80.6],
    ],
    look: [
      [-64, 1.5, -78],
      [-58, 1.6, -77],
    ],
    dur: 6.4,
    friend: 'wave',
    at: { x: -63.4, z: -77.4, yaw: 3.6 },
    glass: 'lights',
  },
};
