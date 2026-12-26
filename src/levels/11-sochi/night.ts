import type { NightDef } from '../../gameplay/night';

const D = Math.SQRT1_2;
export const night: NightDef = {
  rule: 'mirrors',
  guise: 'porter',
  learn: {
    de: 'Im Spiegel sieht er um die Ecke. Ein zugezogener Vorhang nimmt ihm das Bild, aber die Ringe klirren.',
    en: 'In the mirror he can see around the corner. A drawn curtain blocks it, but the rings clatter.',
    ru: 'В зеркале он видит за угол. Задёрнутая штора мешает, но кольца звенят.',
  },
  start: { x: -31.5, z: 33.5, yaw: 0.9 },
  friend: { x: 45.4, z: 10.4, yaw: 0.3 },
  tip: {
    de: 'Der Portier schaut mehr in die Spiegel als in den Flur. Über den Balkon sieht er dich nicht.',
    en: 'The porter watches the mirrors more than the corridor. He can’t see you on the balcony.',
    ru: 'Портье смотрит в зеркала чаще, чем в коридор. На балконе он тебя не видит.',
  },
  from: { x: 13, y: 3.3, z: -2.6 },
  routes: [
    {
      name: { de: 'Speisesaal, hell', en: 'Dining hall, bright', ru: 'Столовая, светло' },
      via: [
        [33.4, -1.4],
        [38, 8],
      ],
    },
    {
      name: { de: 'leeres Becken, offen', en: 'Empty pool, exposed', ru: 'Пустой бассейн' },
      via: [
        [0, 4],
        [-13, 16],
        [10, 16],
      ],
    },
  ],
  mirrors: [
    // Zwei Winkelspiegel je Geschoss gegenueber der Halle, dazu je einer am Flurende
    { x: -0.62, y: 1.72, z: -6.98, nx: -D, nz: D, w: 0.62, h: 0.62 },
    { x: 0.62, y: 1.72, z: -6.98, nx: D, nz: D, w: 0.62, h: 0.62 },
    { x: -0.62, y: 4.82, z: -6.98, nx: -D, nz: D, w: 0.62, h: 0.62 },
    { x: 0.62, y: 4.82, z: -6.98, nx: D, nz: D, w: 0.62, h: 0.62 },
    { x: -21.96, y: 1.72, z: -6, nx: 1, nz: 0, w: 0.75, h: 0.75 },
    { x: -21.96, y: 4.82, z: -6, nx: 1, nz: 0, w: 0.75, h: 0.75 },
  ],
  variants: [
    {
      id: 'flur',
      first: [
        [4, 6],
        [-10, 8],
      ],
      beat: [
        [0, -3],
        [-14, -6],
        [14, -6],
        [33, -4],
      ],
      folk: ['warn', 'quiet'],
      phase: 0,
    },
    {
      id: 'garten',
      first: [
        [14, 8],
        [-18, 10],
      ],
      beat: [
        [0, 4],
        [30, -6],
        [-20, 8],
        [10, -6],
      ],
      folk: ['quiet', 'warn'],
      phase: 11,
    },
  ],
  moments: ['lamp', 'whisper', 'steps', 'windows', 'gramophone', 'stutter'],
  film: {
    kind: 'bus',
    plate: 'СОЧИ',
    tint: 0xc9b98a,
    board: [58.6, 9.4, Math.PI / 2],
    side: -1,
    speed: 7,
    path: [
      [58.6, 9.4],
      [58.6, -3],
      [60, -16],
      [67, -30],
      [84, -40],
    ],
    crane: { from: [54.4, 2.8, 20], to: [62, 27, -46], look: [58, 1.6, 6], end: [2, 4, -4] },
    fog: 0.45,
  },
};
