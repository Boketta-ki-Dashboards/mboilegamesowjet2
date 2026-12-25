import type { NightDef } from '../../gameplay/night';

/** Workuta: Die Spur im Schnee. Geraeumte, helle Wege oder ungesehen durch den Neuschnee, der kurz verraet, wohin man ging. */
export const night: NightDef = {
  rule: 'prints',
  learn: {
    de: 'Rennst du durch frischen Schnee, bleiben tiefe Spuren. Langsame Schritte verwehen bald. Auf Asphalt findet er keine.',
    en: 'Running through fresh snow leaves deep tracks. Slow steps soon blow away. On asphalt he finds none.',
    ru: 'Бежишь по свежему снегу — остаются глубокие следы. Медленные шаги скоро заметёт. На асфальте следов нет.',
  },
  start: { x: -30.5, z: 49.0, yaw: -2.19 },
  friend: { x: 67.2, z: -77.4, yaw: 0.5 },
  tip: {
    de: 'Zwischen den Bussen sieht er dich nicht. Über den Vorplatz bist du schneller.',
    en: 'He can’t see you between the buses. The forecourt is faster.',
    ru: 'Между автобусами он тебя не увидит. Через площадь быстрее.',
  },
  routes: [
    {
      name: { de: 'Vorplatz: kurz und hell', en: 'Forecourt: short and bright', ru: 'Площадь: коротко и светло' },
      via: [
        [52, -62],
        [64, -73],
        [74, -80],
      ],
    },
    {
      name: { de: 'Zwischen den Bussen: gedeckt', en: 'Between the buses: covered', ru: 'Между автобусами: скрытно' },
      via: [
        [60, -56],
        [78, -57],
        [92, -68],
        [81, -80],
      ],
    },
  ],
  variants: [
    {
      id: 'a',
      first: [
        [-12, 12],
        [-26, 10],
      ],
      beat: [
        [-34, 38],
        [-10, 8],
        [40, 28],
        [8, -24],
        [-40, -18],
        [38, -30],
      ],
      folk: ['quiet', 'report', 'warn'],
      phase: 0,
    },
    {
      id: 'b',
      first: [
        [-52, 20],
        [-54, 30],
      ],
      beat: [
        [-54, 30],
        [8, 58],
        [-30, -46],
        [8, -80],
        [40, 28],
        [60, -62],
      ],
      folk: ['report', 'quiet', 'quiet', 'warn'],
      phase: 11,
    },
  ],
  moments: ['sirenPass', 'windows', 'steps', 'clank', 'sector', 'stutter', 'whisper'],
  foreign: [
    [-26, 43],
    [-22.5, 41.5],
    [-19, 39.4],
    [-16, 36.6],
    [-13.4, 34],
    [-12.2, 32.6],
  ],
  haunts: [
    { x: 17.4, z: -5.2, yaw: 0.2, pose: 'watch' },
    { x: -31.5, z: 51.4, yaw: 0.4, pose: 'smoke' },
    { x: 44, z: 22.4, yaw: 2.4, pose: 'wait' },
    { x: 60.8, z: -74.2, yaw: 0, pose: 'watch' },
  ],
  ending: {
    cam: [
      [70, 1.7, -99],
      [77, 2.5, -98.5],
    ],
    look: [
      [74, 1.5, -90],
      [74, 1.9, -86],
    ],
    dur: 6,
    friend: 'wave',
    at: { x: 74, z: -93.6, yaw: 0 },
  },
};
