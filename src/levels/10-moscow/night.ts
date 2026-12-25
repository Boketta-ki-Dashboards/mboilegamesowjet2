import type { NightDef } from '../../gameplay/night';

/** Moskau: Die letzte Akte. Zwei vertraute Mittel, Licht und Umlenken, und ein Wachplan, der den ruhigeren Weg verraet. */
export const night: NightDef = {
  rule: 'archive',
  learn: {
    de: 'Das Telefon im Vorraum ruft ihn weg. Und im Büro hängt der Wachplan.',
    en: 'The telephone in the lobby calls him away. And the guard schedule hangs in the office.',
    ru: 'Телефон в вестибюле его уведёт. А в кабинете висит график обхода.',
  },
  start: { x: -62.5, z: 49.5, yaw: -0.23 },
  friend: { x: -10, z: -68.4, yaw: 3.0 },
  tip: {
    de: 'Durch den Hof ist es kurz, aber da wandert das Licht. Die Registratur ist der Umweg.',
    en: 'The yard is short, but the light sweeps it. The registry is the long way round.',
    ru: 'Через двор коротко, но там ходит луч. Через регистратуру — в обход.',
  },
  routes: [
    {
      name: { de: 'Durch den Hof: kurz, im Licht', en: 'Across the yard: short, in the light', ru: 'Через двор: коротко, на свету' },
      via: [
        [-22, -75],
        [-31, -54],
        [-44, -55],
        [-60, -54],
      ],
    },
    {
      name: { de: 'Durch die Registratur: Umweg', en: 'Through the registry: detour', ru: 'Через регистратуру: в обход' },
      via: [
        [4, -64.6],
        [-14, -64.6],
        [-21, -64.6],
        [-31, -54],
      ],
    },
  ],
  variants: [
    {
      id: 'a',
      first: [
        [-8, 40],
        [-20, 30],
      ],
      beat: [
        [-30, 20],
        [30, 20],
        [60, -10],
        [-30, -20],
        [16, -40],
        [40, -64.6],
      ],
      folk: ['report', 'quiet', 'warn'],
      phase: 0,
    },
    {
      id: 'b',
      first: [
        [-40, 44],
        [-30, 50],
      ],
      beat: [
        [10, 60],
        [-20, -10],
        [50, -30],
        [0, -40],
        [-6, -64.6],
        [70, 30],
      ],
      folk: ['warn', 'report', 'quiet'],
      phase: 14,
    },
  ],
  moments: ['radio', 'gramophone', 'whisper', 'sirenPass', 'curfew', 'bell', 'stutter', 'sirenNear'],
  beams: [
    {
      src: [-43, 12, -92],
      pts: [
        [-26, -56],
        [-40, -54],
        [-50, -57],
      ],
      period: 19,
      r: 5,
    },
  ],
  haunts: [
    { x: -20, z: 13, yaw: 0, pose: 'watch' },
    { x: 52, z: -30, yaw: 1.4, pose: 'smoke' },
  ],
  ending: {
    cam: [
      [-56.6, 1.65, -51],
      [-55.4, 2.1, -50.8],
    ],
    look: [
      [-63, 1.6, -53.7],
      [-62.4, 1.9, -53.9],
    ],
    dur: 7,
    friend: 'nod',
    at: { x: -65.2, z: -52.6, yaw: 1.35 },
  },
};
