import type { NightDef } from '../../gameplay/night';

/** Norilsk: Das Ventil. Dampf nimmt beiden die Sicht, sein Zischen ruft den Beamten zur Quelle. */
export const night: NightDef = {
  rule: 'valve',
  learn: {
    de: 'Das Ventil macht Dampf. Darin sieht dich niemand, aber das Zischen lockt ihn an.',
    en: 'The valve makes steam. Nobody sees you inside it, but the hiss draws him in.',
    ru: 'Вентиль даёт пар. В нём тебя не видно, но шипение его привлечёт.',
  },
  start: { x: -64, z: 53, yaw: -2.37 },
  friend: { x: 62.6, z: -78.6, yaw: 0.7 },
  tip: {
    de: 'Dreh das Ventil auf und geh hindurch. Oder nimm den Wartungsgang hinter Halle 2.',
    en: 'Open the valve and walk through. Or take the service lane behind hall 2.',
    ru: 'Открой вентиль и иди сквозь пар. Или по проходу за вторым цехом.',
  },
  demo: {
    // Ein Arbeiter oeffnet eine Leitung: die Sicht reisst ab, Stiefel kommen zum Geraeusch, er selbst ist laengst weg
    at: [-60, 49],
    wait: 3,
    beats: [
      {
        t: 0,
        who: 0,
        kind: 'worker',
        speed: 1.5,
        path: [
          [-70.5, 45],
          [-60.2, 50.9],
        ],
        act: 'work',
        hold: 1.4,
        face: [-58.4, 50.4],
        fx: 'steam',
      },
      {
        t: 6.2,
        who: 0,
        speed: 2.9,
        path: [
          [-64, 54.6],
          [-73, 53.5],
          [-79, 50],
        ],
      },
      {
        t: 4.5,
        who: 'foe',
        speed: 2.5,
        path: [
          [-40, 38],
          [-48, 41],
          [-55.6, 47.6],
        ],
        act: 'look',
        hold: 3,
      },
    ],
    away: [-30, 34],
  },
  routes: [
    {
      name: { de: 'Werkstraße: kurz, offen', en: 'Works road: short, open', ru: 'Заводская улица: коротко, открыто' },
      via: [
        [60, -56],
        [64, -72],
        [67.5, -80],
      ],
    },
    {
      name: { de: 'Wartungsgang: lang, gedeckt', en: 'Service lane: long, covered', ru: 'Проход: длинно, скрытно' },
      via: [
        [72, -37],
        [87, -42],
        [87, -66],
        [76, -78],
      ],
    },
  ],
  variants: [
    {
      id: 'a',
      first: [
        [-36, 30],
        [-28, 36],
      ],
      beat: [
        [-46, 8],
        [-20, -28],
        [12, -20],
        [46, 0],
        [48, -40],
        [60, -62],
      ],
      folk: ['quiet', 'warn', 'report'],
      phase: 0,
    },
    {
      id: 'b',
      first: [
        [-14, 4],
        [-20, 14],
      ],
      beat: [
        [-10, 28],
        [-50, -14],
        [54, 22],
        [34, -62],
        [84, -30],
        [48, -20],
      ],
      folk: ['report', 'quiet'],
      phase: 9,
    },
  ],
  moments: ['plant', 'clank', 'stutter', 'sirenFar', 'dim', 'radio', 'gramophone', 'lamp'],
  haunts: [
    { x: -2, z: 31.8, yaw: 3, pose: 'watch' },
    { x: -61.4, z: 53.6, yaw: 0.1, pose: 'smoke' },
    { x: 33.6, z: 7.6, yaw: 1.4, pose: 'wait' },
  ],
  film: {
    kind: 'truck',
    plate: 'НР 19-76',
    tint: 0x4a5a4a,
    board: [54.4, -88.2, Math.PI],
    side: 1,
    path: [
      [54.4, -88.2],
      [48, -88.8],
      [40, -88.8],
      [26, -89.2],
      [8, -88.6],
    ],
    // Langsam: Das Bild endet, bevor er die Werksmauer erreicht
    speed: 4.5,
    crane: { from: [64.5, 2.7, -91], to: [84, 24, -106], look: [54, 1.6, -88.4], end: [44, 0, -62] },

    fog: 0.4,
  },
};
