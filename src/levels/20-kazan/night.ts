import type { NightDef } from '../../gameplay/night';

const H = Math.PI / 2;
/** Kasan: Die geschlossene Stadt. Zwei von fuenf Kontrollstellen stehen; wer den naechsten Umzug kennt, geht durch die Luecke. */
export const night: NightDef = {
  rule: 'closed',
  learn: {
    de: 'Zwei Schranken sind immer zu. Der Funk sagt, welche als nächste fällt. Dafür geht die älteste auf.',
    en: 'Two barriers are always down. The radio says which one falls next. In return the oldest opens.',
    ru: 'Два шлагбаума всегда закрыты. Рация говорит, какой опустят следующим. Зато самый старый поднимут.',
  },
  start: { x: 41.6, z: 78, yaw: 2.4 },
  friend: { x: 69.4, z: 15.4, yaw: -1.9 },
  tip: {
    de: 'Hör auf den Funk. Und wenn die Straße zu ist, geh durch die Häuser oder über das Kanaleis.',
    en: 'Listen to the radio. And when the street is closed, go through the houses or along the canal ice.',
    ru: 'Слушай рацию. А если улица закрыта, иди домами или по льду канала.',
  },
  demo: {
    // Ein Mann laeuft auf die Schranke der Universitaet zu, der Posten schickt ihn weg, er nimmt den Weg aussen herum
    at: [34, 52],
    wait: 2.5,
    beats: [
      {
        t: 0,
        who: 0,
        kind: 'clerk',
        speed: 1.8,
        path: [
          [34, 62],
          [35.4, 36],
        ],
        act: 'stop',
        hold: 3,
        face: [40, 34],
      },
      {
        t: 15,
        who: 0,
        speed: 2.2,
        path: [
          [34, 24],
          [38, 12],
          [60, 11],
        ],
      },
      {
        t: 6,
        who: 'foe',
        speed: 1.8,
        path: [
          [26, 20],
          [27, 34],
        ],
        act: 'look',
        hold: 6,
      },
    ],
    away: [22, 2],
  },
  posts: [
    {
      x: -34,
      z: -36,
      yaw: 0,
      w: 3.7,
      guard: { x: -34, z: -29.6, yaw: 0 },
      name: { de: 'Kreml', en: 'Kremlin', ru: 'Кремль' },
      call: 'KAS_11',
    },
    {
      x: -7,
      z: 18,
      yaw: 0,
      w: 6,
      guard: { x: -7.4, z: 20.6, yaw: 0 },
      name: { de: 'Baumanstraße', en: 'Bauman street', ru: 'улица Баумана' },
      call: 'KAS_12',
    },
    {
      x: 42,
      z: -24,
      yaw: H,
      w: 4.4,
      guard: { x: 39.4, z: -24, yaw: -H },
      name: { de: 'Schwarzer See', en: 'Black Lake', ru: 'Чёрное озеро' },
      call: 'KAS_13',
    },
    {
      x: -56,
      z: 8,
      yaw: H,
      w: 7.6,
      guard: { x: -52.6, z: 8.6, yaw: H },
      name: { de: 'Kanalbrücke', en: 'Canal bridge', ru: 'мост через Булак' },
      call: 'KAS_14',
    },
    {
      x: 40,
      z: 34,
      yaw: H,
      w: 4.4,
      guard: { x: 37.4, z: 34, yaw: -H },
      name: { de: 'Universität', en: 'University', ru: 'университет' },
      call: 'KAS_15',
    },
  ],
  routes: [
    {
      name: {
        de: 'Spasski-Turm und Hauptstraße: kurz, Laternen',
        en: 'Spasskaya tower and main road: short, lamps',
        ru: 'Спасская башня и главная улица: коротко, фонари',
      },
      via: [
        [-34, -40],
        [-28, -14],
        [-2, 6],
        [40, 8],
        [72, 8],
      ],
    },
    {
      name: {
        de: 'Mauerbruch und Schwarzer See: dunkel, still',
        en: 'Breach in the wall and Black Lake: dark, quiet',
        ru: 'Пролом и Чёрное озеро: темно, тихо',
      },
      via: [
        [-22, -70],
        [18, -72],
        [33, -52],
        [56, -52],
        [82, -40],
        [80, -8],
        [70, 4],
      ],
    },
  ],
  variants: [
    {
      id: 'a',
      first: [
        [26, 40],
        [14, 8],
      ],
      beat: [
        [26, 40],
        [-8, 40],
        [-46, 30],
        [-26, -20],
        [26, -40],
        [60, 9],
        [-68, 10],
      ],
      folk: ['report', 'warn', 'quiet'],
      phase: 2,
    },
    {
      id: 'b',
      first: [
        [24, 60],
        [22, 20],
      ],
      beat: [
        [24, 60],
        [56, 26],
        [30, -20],
        [0, -40],
        [-34, -60],
        [-46, 60],
        [-8, 66],
      ],
      folk: ['quiet', 'report', 'warn'],
      phase: 7,
    },
  ],
  moments: ['bell', 'whisper', 'steps', 'curfew', 'radio', 'drone', 'gramophone', 'windows'],
  haunts: [
    { x: 33.6, z: 74, yaw: -1.4, pose: 'wait' },
    { x: -12.6, z: 52, yaw: 1.57, pose: 'smoke' },
    { x: 48, z: -10, yaw: 0.4, pose: 'stand' },
    { x: -47, z: 20, yaw: -1.57, pose: 'watch' },
    { x: 20.6, z: -46, yaw: 1.57, pose: 'wait' },
  ],
  omens: [
    // Auf dem ersten Umgang des alten Turms steht eine Frau und sieht herab
    {
      id: 'turm',
      near: [-52, -58, 17],
      at: [-70, -67, 12],
      figure: [-69.4, -67.2, 0.9],
      y: 11.45,
      kind: 'woman',
      sound: 'bells_old',
      cue: 'kzTower',
    },
    // Im geschlossenen Zirkus spielt Musik
    { id: 'zirkus', near: [36, -56, 20], at: [56, -70, 3], figure: [47.5, -61.5, 1.0], kind: 'man', sound: 'gramophone', cue: 'kzCircus' },
    // Vor der Universitaet steht einer, der vorhin nicht dort stand
    {
      id: 'student',
      near: [62, 20, 17],
      at: [70, 40, 1.6],
      figure: [73.5, 40.6, Math.PI],
      kind: 'clerk',
      sound: 'gh_inhale',
      cue: 'kzStudent',
    },
    // Schaukelgeraeusch am Schwarzen See, kein Kind weit und breit
    { id: 'see', near: [64, -14, 20], at: [80, -24, 1.4], figure: [82, -26, 1.2], kind: 'woman', sound: 'swing_1', cue: 'kzLake' },
    // Unten im trockenen Kanal geht jemand
    { id: 'bulak', near: [-44, 52, 18], at: [-54, 36, 0], figure: [-54, 31, 0], kind: 'miner', sound: 'step_snow_3', cue: 'kzCanal' },
    // Eine Strassenbahn klingelt, es kommt keine
    { id: 'bahn', near: [29, 20, 18], at: [29, 58, 2], sound: 'tram_bell', cue: 'kzTram' },
  ],
  film: {
    // Die letzte Abfahrt: Der schwarze Wolga, der zehn Staedte lang hinter ihm war, wartet mit offener Tuer
    kind: 'car',
    plate: 'КАЗ 09-76',
    tint: 0x0b0c0e,
    board: [83, 9.8, 0],
    side: -1,
    path: [
      [83, 9.8],
      [91, 9.4],
      [104, 9],
      [120, 6],
      [140, -2],
      [160, -14],
    ],
    gate: { x: 91, z: 9.3, yaw: H, w: 7.4 },
    speed: 8.4,
    crane: { from: [79.6, 2.1, 17], to: [66, 27, 34], look: [84, 1, 9], end: [-20, 6, -44] },
    fog: 0.34,
  },
};
