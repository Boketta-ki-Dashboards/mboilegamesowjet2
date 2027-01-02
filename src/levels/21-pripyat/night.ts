import type { NightDef } from '../../gameplay/night';

const H = Math.PI / 2;
/** Prypjat 1986: geraeumte Stadt. Was hier zaehlt, ist Stille, Messwert und Weg; der Unbekannte geht dem Laerm nach. */
export const night: NightDef = {
  rule: 'zone',
  guise: 'unknown',
  deserted: true,
  learn: {
    de: 'Je schneller es klickt, desto kürzer darfst du bleiben. Geh zurück, wo es ruhig war, oder nimm einen anderen Weg.',
    en: 'The faster it clicks, the less time you have. Go back to where it was quiet, or take another way.',
    ru: 'Чем чаще щёлкает, тем меньше у тебя времени. Вернись туда, где было тихо, или иди другим путём.',
  },
  // Mischa wartet hinter dem Kontrollpunkt und zeigt sich erst, wenn die letzte Aufzeichnung gefunden ist
  start: { x: 15.4, z: 99.4, yaw: 2.6 },
  friend: { x: 5.2, z: 84, yaw: 2.9 },
  tip: {
    de: 'Schalt nichts ein, was du nicht brauchst. Er kommt zu jedem Geräusch.',
    en: 'Turn nothing on that you do not need. He comes to every sound.',
    ru: 'Не включай лишнего. Он идёт на любой звук.',
  },
  from: { x: 0, z: 62 },
  routes: [
    {
      name: {
        de: 'Räumungsbus im Südwesten: über die Straße, am Depot belastet',
        en: 'Evacuation bus in the south-west: by road, contaminated near the depot',
        ru: 'Автобус на юго-западе: по дороге, у колонны фонит',
      },
      via: [
        [-14, 75],
        [-50, 75],
        [-74, 76],
        [-92, 79],
      ],
    },
    {
      name: {
        de: 'Güterzug in Janow: durch die Gärten und über die Gleise',
        en: 'Goods train at Yaniv: through the gardens and across the tracks',
        ru: 'Товарный в Янове: через сады и по путям',
      },
      via: [
        [14, 75],
        [36, 78],
        [52, 87],
        [86, 90],
      ],
    },
  ],
  variants: [
    {
      id: 'a',
      first: [
        [-40, 10],
        [30, 14],
      ],
      beat: [
        [-44, 30],
        [-20, 12],
        [0, -14],
        [44, 14],
        [46, 60],
        [-8, -62],
        [-74, 12],
      ],
      folk: ['quiet', 'quiet', 'quiet'],
      phase: 0,
    },
    {
      id: 'b',
      first: [
        [44, 30],
        [-30, -10],
      ],
      beat: [
        [46, 36],
        [20, -12],
        [-30, -28],
        [-46, 20],
        [-46, 66],
        [30, -62],
        [70, 14],
      ],
      folk: ['quiet', 'quiet', 'quiet'],
      phase: 9,
    },
  ],
  moments: ['steps', 'whisper', 'clank', 'drone', 'gramophone', 'dim'],
  souls: {
    grandma: { kind: 'woman', x: -26.4, z: 57.4, yaw: -H, sit: true },
    tv: { kind: 'man', x: -24.6, z: 41.4, yaw: Math.PI, sit: true },
    window: { kind: 'woman', x: -79.6, z: 57.2, yaw: 0 },
    warner: { kind: 'janitor', x: -46, z: -3, yaw: H },
    photo: { kind: 'man', x: -76.4, z: -17.6, yaw: 0.5, sit: true },
  },
  omens: [
    // Am Riesenrad steht jemand und sieht herueber
    { id: 'rad', near: [-14, -62, 26], at: [-25, -74, 2], figure: [-25, -74.6, 0.1], kind: 'woman', sound: 'swing_0', cue: 'zswing' },
    // Auf dem Dach des Hotels
    { id: 'dach', near: [14, -8, 24], at: [42, -14, 20], figure: [43.4, -12, -H], y: 23.6, kind: 'man', sound: 'sheet_flap_0' },
    // Im leeren Klassenzimmer geht das Licht an
    { id: 'klasse', near: [-72, 68, 20], at: [-64, 54, 2], glow: true, sound: 'fuse', cue: 'klasse' },
    // Am Ende des Schulflurs
    {
      id: 'flur',
      near: [-72, 47, 15],
      at: [-92, 46.4, 1.6],
      figure: [-92.6, 46.4, H],
      kind: 'clerk',
      sound: 'step_stone_2',
      cue: 'zsteps',
    },
    // Ein Radio in einer leeren Wohnung
    { id: 'radio', near: [30, 46, 22], at: [32, 40, 4], sound: 'gramophone', cue: 'zradio' },
    // Telefon im leeren Hotel
    { id: 'telefon', near: [44, 2, 20], at: [48, -14, 1], sound: 'phone_ring', cue: 'zphone' },
    // Schritte im Treppenhaus
    { id: 'treppe', near: [-28, 52, 12], at: [-32, 52, 5], sound: 'step_stone_1', cue: 'stairs' },
    // Spiegelbild in der Scheibe des Kaufhauses, hinter dem niemand steht
    { id: 'scheibe', near: [-26, -8, 16], at: [-35, -10, 1.6], figure: [-37.6, -11, H], kind: 'man', sound: 'gh_inhale' },
  ],
  lone: [
    [-68.5, 15.25, 16.2],
    [-55.4, 22.25, 32.75],
  ],
  film: {
    // Der letzte Raeumungsbus
    kind: 'bus',
    plate: 'ЭВАКУАЦИЯ',
    tint: 0xb9a23a,
    board: [-102.6, 84, H],
    side: 1,
    path: [
      [-102.6, 84],
      [-102.9, 74],
      [-103.1, 60],
      [-102.9, 30],
      [-102.7, 4],
      [-104, -40],
    ],
    gate: { x: -103.1, z: 68, yaw: 0, w: 7.4 },
    speed: 16,
    // Die Kamera bleibt am Strassenrand zurueck: der Bus zieht vorbei, hinten das Riesenrad, rechts geht ein Licht an
    stay: { look: [-74, 9, -20], until: 13.4 },
    crane: { from: [-92.6, 1.9, 36], to: [-88, 33, 52], look: [-74, 9, -20], end: [-52, 9, -70] },
    fog: 0.42,
  },
  film2: {
    // Gueterzug ueber die Weiche nach Westen
    kind: 'train',
    plate: 'ЯНОВ — ЗИМОВИЩЕ',
    tint: 0x4a5a48,
    board: [88, 97.6, 0],
    side: -1,
    y: 0.12,
    path: [
      [88, 97.6],
      [100, 97.6],
      [116, 97.2],
      [134, 96],
      [156, 93],
    ],
    speed: 8,
    crane: { from: [84, 2.2, 92], to: [62, 30, 74], look: [92, 1.6, 97], end: [-34, 10, -50] },
    fog: 0.34,
  },
};
